// Student & Authentication API Router: /api/*
// Supports Google OAuth 2.0 (PKCE S256), Password Login/Signup/Logout, 4-Step Registration,
// D1 Cloud Progress Sync, and Immutable Server-Receipted Submissions.

import {
  ApiError,
  MAX_STATE_BYTES,
  MAX_SUBMISSION_BYTES,
  OAUTH_STATE_TTL_SECONDS,
  buildCookie,
  clearCookie,
  constantTimeEqual,
  cookieValue,
  courseAccessStatus,
  createSession,
  ensureInstructorAccount,
  errorResponse,
  getCourseSettings,
  getInstructorEmails,
  getOptionalSessionUser,
  hashPassword,
  isApprovedCourseUser,
  isConfiguredInstructorEmail,
  isInstructorUser,
  isValidEmail,
  isValidUsername,
  jsonResponse,
  logAudit,
  methodNotAllowed,
  normalizeEmail,
  normalizeUsername,
  nowSec,
  oauthCookieName,
  pkceS256,
  randomToken,
  readJsonBody,
  requireAuthenticatedUser,
  requireDatabase,
  revokeCurrentSession,
  sanitizeDisplayName,
  sanitizeReturnPath,
  sanitizeStudentId,
  serializeUser,
  sha256Hex,
  structuredLog,
  verifyEnrollmentCodeIfRequired,
  verifyPassword,
} from "../_shared/auth.js";

const API_PREFIX = "/api";
// Accept any extensible unit slug (e.g. m01-ai-architect, m08-web-apis, capstone, all)
const UNIT_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function routeOf(request) {
  const pathname = new URL(request.url).pathname.replace(/\/+$/, "");
  if (!pathname.startsWith(`${API_PREFIX}/`)) return "";
  return pathname.slice(API_PREFIX.length + 1);
}

function assertSameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return;
  const expected = new URL(request.url).origin;
  if (origin !== expected) {
    throw new ApiError(403, "cross_origin_rejected", "跨來源請求已被拒絕。");
  }
}

function redirectWithHeaders(url, headersObj = {}) {
  const headers = new Headers({
    Location: url,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    ...headersObj,
  });
  return new Response(null, { status: 302, headers });
}

function nextUrlForUser(user, env, requestedReturn) {
  // Both instructor and approved students land on the unified course workspace (/course),
  // unless an explicit return path (e.g. /teacher/ or /workshop?id=...) was requested.
  if (isInstructorUser(user, env)) {
    return requestedReturn || "/course";
  }
  const access = courseAccessStatus(user);
  if (access === "approved") {
    return requestedReturn && !requestedReturn.startsWith("/teacher")
      ? requestedReturn
      : "/course";
  }
  if (access === "registration_required" || access === "pending_approval") {
    return "/register";
  }
  return `/account?access=${encodeURIComponent(access)}`;
}

// ============================================================
// 1. GOOGLE OAUTH 2.0 (PKCE S256 + State Cookie)
// ============================================================
async function handleGoogleStart(context) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const db = requireDatabase(context.env);
  const clientId = String(context.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = String(context.env.GOOGLE_CLIENT_SECRET || "").trim();
  const origin = new URL(context.request.url).origin;

  if (!clientId || !clientSecret) {
    return redirectWithHeaders(`${origin}/account.html?error=google_not_configured`);
  }

  const reqUrl = new URL(context.request.url);
  const intent = reqUrl.searchParams.get("intent") === "instructor" ? "instructor" : "login";
  const returnTo = sanitizeReturnPath(
    reqUrl.searchParams.get("return"),
    intent === "instructor" ? "/teacher/" : "/course",
  );

  const state = randomToken(24);
  const stateHash = await sha256Hex(state);
  const nonce = randomToken(16);
  const codeVerifier = randomToken(32);
  const codeChallenge = await pkceS256(codeVerifier);
  const now = nowSec();
  const expiresAt = now + OAUTH_STATE_TTL_SECONDS;

  await db
    .prepare(
      `INSERT INTO lp_oauth_states (state_hash, nonce, code_verifier, return_to, intent, expires_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    )
    .bind(stateHash, nonce, codeVerifier, returnTo, intent, expiresAt)
    .run();

  // Opportunistic cleanup of old OAuth states
  await db.prepare("DELETE FROM lp_oauth_states WHERE expires_at < ?1").bind(now - 3600).run();

  const redirectUri = `${origin}/api/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("nonce", nonce);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  const oauthCookie = buildCookie(context.request, oauthCookieName(context.request), state, OAUTH_STATE_TTL_SECONDS);
  return redirectWithHeaders(authUrl.toString(), { "Set-Cookie": oauthCookie });
}

async function handleGoogleCallback(context) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const db = requireDatabase(context.env);
  const reqUrl = new URL(context.request.url);
  const origin = reqUrl.origin;
  const clearOauth = clearCookie(context.request, oauthCookieName(context.request));

  const oauthError = reqUrl.searchParams.get("error");
  if (oauthError) {
    return redirectWithHeaders(`${origin}/account.html?error=google_cancelled`, {
      "Set-Cookie": clearOauth,
    });
  }

  const code = String(reqUrl.searchParams.get("code") || "").trim();
  const state = String(reqUrl.searchParams.get("state") || "").trim();
  const cookieState = cookieValue(context.request, oauthCookieName(context.request));

  if (!code || !state || !cookieState || !constantTimeEqual(state, cookieState)) {
    return redirectWithHeaders(`${origin}/account.html?error=oauth_state_mismatch`, {
      "Set-Cookie": clearOauth,
    });
  }

  const stateHash = await sha256Hex(state);
  const now = nowSec();
  const saved = await db
    .prepare(
      `SELECT state_hash, code_verifier, return_to, intent, expires_at, consumed_at
       FROM lp_oauth_states WHERE state_hash = ?1`,
    )
    .bind(stateHash)
    .first();

  if (!saved || saved.consumed_at !== null || now > Number(saved.expires_at)) {
    return redirectWithHeaders(`${origin}/account.html?error=oauth_expired`, {
      "Set-Cookie": clearOauth,
    });
  }

  await db
    .prepare("UPDATE lp_oauth_states SET consumed_at = ?1 WHERE state_hash = ?2")
    .bind(now, stateHash)
    .run();

  const clientId = String(context.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = String(context.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) {
    return redirectWithHeaders(`${origin}/account.html?error=google_not_configured`, {
      "Set-Cookie": clearOauth,
    });
  }

  const redirectUri = `${origin}/api/auth/google/callback`;
  const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: saved.code_verifier,
    }),
  });

  if (!tokenResp.ok) {
    structuredLog("error", "google_token_exchange_failed", { status: tokenResp.status });
    return redirectWithHeaders(`${origin}/account.html?error=google_token_failed`, {
      "Set-Cookie": clearOauth,
    });
  }
  const tokenJson = await tokenResp.json();
  if (!tokenJson.access_token) {
    return redirectWithHeaders(`${origin}/account.html?error=google_token_failed`, {
      "Set-Cookie": clearOauth,
    });
  }

  const userInfoResp = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!userInfoResp.ok) {
    return redirectWithHeaders(`${origin}/account.html?error=google_userinfo_failed`, {
      "Set-Cookie": clearOauth,
    });
  }
  const profile = await userInfoResp.json();
  const googleSub = String(profile.sub || "").trim();
  const email = normalizeEmail(profile.email);
  const emailVerified = profile.email_verified === true;
  const googleName = sanitizeDisplayName(profile.name) || email.split("@")[0];

  if (!googleSub || !email || !emailVerified) {
    return redirectWithHeaders(`${origin}/account.html?error=google_unverified_email`, {
      "Set-Cookie": clearOauth,
    });
  }

  let user;

  if (isConfiguredInstructorEmail(email, context.env)) {
    user = await ensureInstructorAccount(db, context.env, {
      email,
      googleSubject: googleSub,
      displayName: googleName,
    });
    structuredLog("info", "instructor_google_login", { userId: user.user_id, email });
  } else {
    // Student Google account lookup by stable Google subject first
    user = await db
      .prepare("SELECT * FROM lp_users WHERE google_subject = ?1")
      .bind(googleSub)
      .first();

    if (!user) {
      // Check if an existing password student with the exact verified email exists -> link safely
      const byEmail = await db
        .prepare("SELECT * FROM lp_users WHERE email = ?1 AND role = 'student'")
        .bind(email)
        .first();
      if (byEmail) {
        const nextProvider = byEmail.password_hash ? "both" : "google";
        await db
          .prepare(
            `UPDATE lp_users SET google_subject = ?1, auth_provider = ?2, last_seen_at = ?3
             WHERE user_id = ?4`,
          )
          .bind(googleSub, nextProvider, now, byEmail.user_id)
          .run();
        user = await db.prepare("SELECT * FROM lp_users WHERE user_id = ?1").bind(byEmail.user_id).first();
      } else {
        const userId = crypto.randomUUID();
        await db
          .prepare(
            `INSERT INTO lp_users (
              user_id, email, google_subject, auth_provider, display_name,
              role, registration_status, approval_status, created_at, last_seen_at
            ) VALUES (?1, ?2, ?3, 'google', ?4, 'student', 'pending', 'pending', ?5, ?5)`,
          )
          .bind(userId, email, googleSub, googleName, now)
          .run();
        await logAudit(db, userId, "google_created", userId, "Created via Google Sign-In");
        user = await db.prepare("SELECT * FROM lp_users WHERE user_id = ?1").bind(userId).first();
      }
    }
  }

  const session = await createSession(db, context.request, user.user_id, now);
  const dest = nextUrlForUser(user, context.env, saved.return_to);

  const headers = new Headers({
    Location: `${origin}${dest}`,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  });
  headers.append("Set-Cookie", clearOauth);
  headers.append("Set-Cookie", session.cookieHeader);
  return new Response(null, { status: 302, headers });
}

// ============================================================
// 2. PASSWORD AUTH: SIGNUP / LOGIN / LOGOUT / CHANGE PASSWORD
// ============================================================
async function handlePasswordSignup(context) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const db = requireDatabase(context.env);
  const body = await readJsonBody(context.request, 16384);

  const rawIdentifier = String(body.email || body.username || "").trim();
  const password = String(body.password || "");
  const displayName = sanitizeDisplayName(body.displayName);
  const studentId = sanitizeStudentId(body.studentId);
  const enrollmentCode = String(body.enrollmentCode || "");

  if (!displayName || displayName.length < 1) {
    throw new ApiError(400, "invalid_display_name", "請輸入顯示姓名或暱稱。");
  }
  if (password.length < 8 || password.length > 128) {
    throw new ApiError(400, "weak_password", "密碼長度至少需要 8 個字元。");
  }

  let email;
  let username = null;
  if (rawIdentifier.includes("@")) {
    if (!isValidEmail(rawIdentifier)) {
      throw new ApiError(400, "invalid_email", "請輸入有效的 Email 格式，或改用純英文數字帳號。");
    }
    email = normalizeEmail(rawIdentifier);
  } else {
    if (!isValidUsername(rawIdentifier)) {
      throw new ApiError(
        400,
        "invalid_username",
        "帳號需為 3–32 字元的英文小寫、數字、點（.）、底線（_）或連字號（-）。",
      );
    }
    username = normalizeUsername(rawIdentifier);
    email = `${username}@student.telearn.local`;
  }

  if (isConfiguredInstructorEmail(email, context.env)) {
    throw new ApiError(403, "reserved_instructor_email", "此信箱保留給授權課程講師，請直接登入。");
  }

  const settings = await verifyEnrollmentCodeIfRequired(db, context.env, enrollmentCode);

  const dupEmail = await db
    .prepare("SELECT user_id FROM lp_users WHERE email = ?1 OR (?2 IS NOT NULL AND username = ?2)")
    .bind(email, username)
    .first();
  if (dupEmail) {
    throw new ApiError(409, "account_exists", "此帳號或 Email 已被註冊，請直接登入。");
  }

  if (studentId) {
    const dupSid = await db
      .prepare("SELECT user_id FROM lp_users WHERE student_id = ?1")
      .bind(studentId)
      .first();
    if (dupSid) {
      throw new ApiError(409, "student_id_in_use", "此學號／班級代號已被使用，請確認後再試。");
    }
  }

  const now = nowSec();
  const userId = crypto.randomUUID();
  const pwHash = await hashPassword(password);
  const approvalStatus = settings.autoApprove ? "approved" : "pending";

  await db
    .prepare(
      `INSERT INTO lp_users (
        user_id, email, username, password_hash, auth_provider,
        display_name, student_id, role, registration_status, approval_status,
        approval_submitted_at, approval_decided_at, created_at, last_seen_at, registered_at
      ) VALUES (?1, ?2, ?3, ?4, 'password', ?5, ?6, 'student', 'active', ?7, ?8, ?9, ?8, ?8, ?8)`,
    )
    .bind(
      userId,
      email,
      username,
      pwHash,
      displayName,
      studentId,
      approvalStatus,
      now,
      settings.autoApprove ? now : null,
    )
    .run();

  await logAudit(
    db,
    userId,
    settings.autoApprove ? "password_signup_auto_approved" : "password_signup_pending",
    userId,
    `Password signup (${username || email})`,
  );

  const user = await db.prepare("SELECT * FROM lp_users WHERE user_id = ?1").bind(userId).first();
  const session = await createSession(db, context.request, userId, now);
  structuredLog("info", "student_password_signup", { userId, approvalStatus });

  return jsonResponse(
    {
      ok: true,
      user: serializeUser(user),
      accessStatus: courseAccessStatus(user),
      nextUrl: nextUrlForUser(user, context.env),
    },
    201,
    { "Set-Cookie": session.cookieHeader },
  );
}

async function handlePasswordLogin(context) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const db = requireDatabase(context.env);
  const body = await readJsonBody(context.request, 16384);

  const rawId = String(body.identifier || body.email || body.username || "").trim();
  const password = String(body.password || "");
  const requestedReturn = sanitizeReturnPath(body.returnTo, "");

  if (!rawId || !password) {
    throw new ApiError(400, "missing_credentials", "請輸入帳號／Email 與密碼。");
  }

  const normalized = rawId.toLowerCase();
  const instructorEmails = getInstructorEmails(context.env);
  const primaryInstructorEmail = normalizeEmail(context.env.INSTRUCTOR_EMAIL) || Array.from(instructorEmails)[0] || "";
  const configuredInstructorPassword = String(context.env.INSTRUCTOR_PASSWORD || "");
  const now = nowSec();

  // Check Instructor Password Login for ANY configured instructor email (or 'instructor'/'teacher' alias)
  const matchedInstructorEmail = instructorEmails.has(normalized)
    ? normalized
    : (normalized === "instructor" || normalized === "teacher") && primaryInstructorEmail
      ? primaryInstructorEmail
      : "";

  if (matchedInstructorEmail) {
    const existingInst = await db
      .prepare("SELECT * FROM lp_users WHERE email = ?1")
      .bind(matchedInstructorEmail)
      .first();

    let verified = false;
    if (existingInst?.password_hash) {
      verified = await verifyPassword(password, existingInst.password_hash);
    }
    if (!verified && configuredInstructorPassword.length >= 8) {
      verified = constantTimeEqual(password, configuredInstructorPassword);
    }
    if (!verified) {
      throw new ApiError(401, "invalid_credentials", "講師帳號或密碼錯誤。");
    }

    const instructor = await ensureInstructorAccount(db, context.env, {
      email: matchedInstructorEmail,
      passwordHash: existingInst?.password_hash || (await hashPassword(password)),
    });
    const session = await createSession(db, context.request, instructor.user_id, now);
    structuredLog("info", "instructor_password_login", { userId: instructor.user_id, email: matchedInstructorEmail });

    return jsonResponse(
      {
        ok: true,
        user: serializeUser(instructor),
        accessStatus: "approved",
        nextUrl: nextUrlForUser(instructor, context.env, requestedReturn),
      },
      200,
      { "Set-Cookie": session.cookieHeader },
    );
  }

  // Regular student lookup by email or username
  const user = await db
    .prepare("SELECT * FROM lp_users WHERE email = ?1 OR username = ?1")
    .bind(normalized)
    .first();

  if (!user || !user.password_hash) {
    throw new ApiError(
      401,
      "invalid_credentials",
      user && user.google_subject
        ? "此帳號是使用 Google 登入建立的，請改點「使用 Google 帳號登入」。"
        : "帳號或密碼不正確。",
    );
  }

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) {
    throw new ApiError(401, "invalid_credentials", "帳號或密碼不正確。");
  }

  if (courseAccessStatus(user) === "revoked") {
    throw new ApiError(403, "account_revoked", "此帳號的課程權限已被停用，請洽講師。");
  }

  const session = await createSession(db, context.request, user.user_id, now);
  structuredLog("info", "student_password_login", { userId: user.user_id });

  return jsonResponse(
    {
      ok: true,
      user: serializeUser(user),
      accessStatus: courseAccessStatus(user),
      nextUrl: nextUrlForUser(user, context.env, requestedReturn),
    },
    200,
    { "Set-Cookie": session.cookieHeader },
  );
}

async function handleLogout(context) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const db = requireDatabase(context.env);
  const clearHeader = await revokeCurrentSession(context.request, db);
  return jsonResponse({ ok: true, signedOut: true }, 200, { "Set-Cookie": clearHeader });
}

async function handleChangePassword(context) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const db = requireDatabase(context.env);
  const user = await requireAuthenticatedUser(context.request, db);
  const body = await readJsonBody(context.request, 8192);

  const currentPassword = String(body.currentPassword || "");
  const newPassword = String(body.newPassword || "");

  if (newPassword.length < 8 || newPassword.length > 128) {
    throw new ApiError(400, "weak_password", "新密碼長度至少需要 8 個字元。");
  }

  if (user.password_hash) {
    const valid = await verifyPassword(currentPassword, user.password_hash);
    if (!valid) {
      throw new ApiError(401, "invalid_current_password", "目前的密碼輸入不正確。");
    }
  }

  const nextHash = await hashPassword(newPassword);
  const nextProvider = user.google_subject ? "both" : "password";
  await db
    .prepare("UPDATE lp_users SET password_hash = ?1, auth_provider = ?2 WHERE user_id = ?3")
    .bind(nextHash, nextProvider, user.user_id)
    .run();
  await logAudit(db, user.user_id, "password_updated", user.user_id, "Self-service password update");

  return jsonResponse({ ok: true, message: "密碼已更新完成。" });
}

// ============================================================
// 3. STEP-2 STUDENT REGISTRATION (Google or Pending Accounts)
// ============================================================
async function handleRegisterProfile(context) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const db = requireDatabase(context.env);
  const user = await requireAuthenticatedUser(context.request, db);

  if (isInstructorUser(user, context.env)) {
    return jsonResponse({ ok: true, user: serializeUser(user), nextUrl: "/teacher/index.html" });
  }

  const body = await readJsonBody(context.request, 8192);
  const displayName = sanitizeDisplayName(body.displayName);
  const studentId = sanitizeStudentId(body.studentId);
  const enrollmentCode = String(body.enrollmentCode || "");

  if (!displayName) {
    throw new ApiError(400, "invalid_display_name", "請填寫您的課堂顯示姓名。");
  }

  const settings = await verifyEnrollmentCodeIfRequired(db, context.env, enrollmentCode);

  if (studentId) {
    const dup = await db
      .prepare("SELECT user_id FROM lp_users WHERE student_id = ?1 AND user_id <> ?2")
      .bind(studentId, user.user_id)
      .first();
    if (dup) {
      throw new ApiError(409, "student_id_in_use", "此學號／班級代號已被其他同學登記，請向講師確認。");
    }
  }

  const now = nowSec();
  const nextApproval =
    user.approval_status === "approved"
      ? "approved"
      : settings.autoApprove
        ? "approved"
        : "pending";

  await db
    .prepare(
      `UPDATE lp_users
       SET display_name = ?1,
           student_id = ?2,
           registration_status = 'active',
           registered_at = COALESCE(registered_at, ?3),
           approval_status = ?4,
           approval_submitted_at = COALESCE(approval_submitted_at, ?3),
           approval_decided_at = CASE WHEN ?4 = 'approved' THEN COALESCE(approval_decided_at, ?3) ELSE NULL END,
           approval_note = CASE WHEN ?4 = 'pending' THEN NULL ELSE approval_note END,
           last_seen_at = ?3
       WHERE user_id = ?5`,
    )
    .bind(displayName, studentId, now, nextApproval, user.user_id)
    .run();

  await logAudit(
    db,
    user.user_id,
    nextApproval === "approved" ? "profile_registered_approved" : "profile_registered_pending",
    user.user_id,
    `Profile submitted (${displayName})`,
  );

  const updated = await db
    .prepare("SELECT * FROM lp_users WHERE user_id = ?1")
    .bind(user.user_id)
    .first();

  return jsonResponse({
    ok: true,
    user: serializeUser(updated),
    accessStatus: courseAccessStatus(updated),
    nextUrl: nextUrlForUser(updated, context.env),
  });
}

// ============================================================
// 4. CLOUD PROGRESS SYNC: GET / PUT /api/session
// ============================================================
async function handleSession(context) {
  if (context.request.method !== "GET" && context.request.method !== "PUT") {
    return methodNotAllowed(["GET", "PUT"]);
  }
  const db = requireDatabase(context.env);
  const settings = await getCourseSettings(db);

  if (context.request.method === "GET") {
    const user = await getOptionalSessionUser(context.request, db, { touch: true });
    if (!user) {
      return jsonResponse({
        authenticated: false,
        user: null,
        accessStatus: "signin_required",
        settings: {
          enrollmentOpen: settings.enrollmentOpen,
          requireEnrollmentCode: settings.requireEnrollmentCode,
          autoApprove: settings.autoApprove,
          allowStudentSlides: settings.allowStudentSlides,
        },
      });
    }

    const accessStatus = courseAccessStatus(user);
    let state = null;
    let revision = 0;
    let stateUpdatedAt = null;
    let submissions = [];

    if (accessStatus === "approved") {
      const stateRow = await db
        .prepare("SELECT state_json, revision, updated_at FROM lp_course_state WHERE user_id = ?1")
        .bind(user.user_id)
        .first();
      if (stateRow) {
        try {
          state = JSON.parse(stateRow.state_json);
        } catch {
          state = null;
        }
        revision = Number(stateRow.revision || 0);
        stateUpdatedAt = Number(stateRow.updated_at || 0);
      }

      const subRows = await db
        .prepare(
          `SELECT submission_id, chapter_id, kind, title, summary_json, score_pct,
                  teacher_score, teacher_feedback, graded_at, submitted_at
           FROM lp_submissions WHERE user_id = ?1 ORDER BY submitted_at DESC LIMIT 50`,
        )
        .bind(user.user_id)
        .all();
      submissions = (subRows.results || []).map((r) => ({
        submissionId: r.submission_id,
        chapterId: r.chapter_id,
        kind: r.kind,
        title: r.title,
        summary: (() => {
          try {
            return JSON.parse(r.summary_json);
          } catch {
            return {};
          }
        })(),
        scorePct: r.score_pct,
        teacherScore: r.teacher_score,
        teacherFeedback: r.teacher_feedback,
        gradedAt: r.graded_at,
        submittedAt: r.submitted_at,
      }));
    }

    return jsonResponse({
      authenticated: true,
      user: serializeUser(user),
      accessStatus,
      isInstructor: isInstructorUser(user, context.env),
      state,
      revision,
      updatedAt: stateUpdatedAt,
      submissions,
      settings: {
        enrollmentOpen: settings.enrollmentOpen,
        requireEnrollmentCode: settings.requireEnrollmentCode,
        autoApprove: settings.autoApprove,
        allowStudentSlides: settings.allowStudentSlides,
      },
    });
  }

  // PUT /api/session — save synced student learning progress (supports full state OR non-destructive patch)
  assertSameOrigin(context.request);
  const user = await requireAuthenticatedUser(context.request, db, { requireApproved: true });
  const body = await readJsonBody(context.request, MAX_STATE_BYTES);

  const hasPatch = body.patch && typeof body.patch === "object" && !Array.isArray(body.patch);
  const hasState = body.state && typeof body.state === "object" && !Array.isArray(body.state);
  if (!hasPatch && !hasState) {
    throw new ApiError(400, "invalid_state", "同步狀態格式不正確。");
  }

  const now = nowSec();
  const existing = await db
    .prepare("SELECT state_json, revision FROM lp_course_state WHERE user_id = ?1")
    .bind(user.user_id)
    .first();

  let prevState = {};
  if (existing && existing.state_json) {
    try {
      const parsed = JSON.parse(existing.state_json);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) prevState = parsed;
    } catch {}
  }

  let nextState;
  if (hasPatch) {
    nextState = { ...prevState, ...body.patch };
  } else {
    nextState = { ...body.state };
    // Never let a stale /course tab overwrite a newer /lab colabNotebook!
    if (prevState.colabNotebook) {
      const prevT = Date.parse(prevState.colabNotebook.updatedAt || "") || 0;
      const inT = Date.parse(nextState.colabNotebook?.updatedAt || "") || 0;
      if (!nextState.colabNotebook || prevT > inT) {
        nextState.colabNotebook = prevState.colabNotebook;
      }
    }
  }

  const stateJson = JSON.stringify(nextState);
  if (new TextEncoder().encode(stateJson).length > MAX_STATE_BYTES) {
    throw new ApiError(413, "state_too_large", "學習進度資料超過 512 KiB 上限。");
  }

  let nextRevision = 1;
  if (existing) {
    nextRevision = Number(existing.revision || 0) + 1;
    await db
      .prepare(
        `UPDATE lp_course_state SET state_json = ?1, revision = ?2, updated_at = ?3
         WHERE user_id = ?4`,
      )
      .bind(stateJson, nextRevision, now, user.user_id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO lp_course_state (user_id, state_json, revision, updated_at)
         VALUES (?1, ?2, 1, ?3)`,
      )
      .bind(user.user_id, stateJson, now)
      .run();
  }

  return jsonResponse({
    ok: true,
    revision: nextRevision,
    updatedAt: now,
  });
}

// ============================================================
// 5. FORMAL SERVER-RECEIPTED SUBMISSIONS: GET/POST /api/submissions
// ============================================================
function makeReceiptId() {
  const d = new Date();
  const ymd =
    String(d.getUTCFullYear()) +
    String(d.getUTCMonth() + 1).padStart(2, "0") +
    String(d.getUTCDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => alphabet[b & 31]).join("");
  return `LP-${ymd}-${suffix}`;
}

async function handleSubmissions(context) {
  if (context.request.method !== "GET" && context.request.method !== "POST") {
    return methodNotAllowed(["GET", "POST"]);
  }
  const db = requireDatabase(context.env);
  const user = await requireAuthenticatedUser(context.request, db, { requireApproved: true });

  if (context.request.method === "GET") {
    const rows = await db
      .prepare(
        `SELECT submission_id, chapter_id, kind, title, summary_json, score_pct,
                teacher_score, teacher_feedback, graded_at, submitted_at
         FROM lp_submissions WHERE user_id = ?1 ORDER BY submitted_at DESC LIMIT 60`,
      )
      .bind(user.user_id)
      .all();
    return jsonResponse({
      submissions: (rows.results || []).map((r) => ({
        submissionId: r.submission_id,
        chapterId: r.chapter_id,
        kind: r.kind,
        title: r.title,
        summary: (() => {
          try {
            return JSON.parse(r.summary_json);
          } catch {
            return {};
          }
        })(),
        scorePct: r.score_pct,
        teacherScore: r.teacher_score,
        teacherFeedback: r.teacher_feedback,
        gradedAt: r.graded_at,
        submittedAt: r.submitted_at,
      })),
    });
  }

  assertSameOrigin(context.request);
  const body = await readJsonBody(context.request, MAX_SUBMISSION_BYTES);
  const unitId = String(body.unitId || body.chapterId || "general").trim().toLowerCase();
  const kind = ["chapter", "capstone", "drill", "assignment", "ai-collab"].includes(body.kind)
    ? (body.kind === "assignment" || body.kind === "ai-collab" ? "chapter" : body.kind)
    : "chapter";
  const title = sanitizeDisplayName(body.title) || `作業繳交 (${unitId})`;

  if (!UNIT_ID_RE.test(unitId)) {
    throw new ApiError(400, "invalid_unit", "無效的主題單元代碼。");
  }

  const summary = body.summary && typeof body.summary === "object" ? body.summary : {};
  if (body.kind) summary.submissionKind = body.kind;
  const snapshot = body.snapshot && typeof body.snapshot === "object" ? body.snapshot : {};
  const scorePct = Number.isFinite(Number(body.scorePct))
    ? Math.max(0, Math.min(100, Math.round(Number(body.scorePct))))
    : null;

  const summaryJson = JSON.stringify(summary);
  const snapshotJson = JSON.stringify(snapshot);
  if (new TextEncoder().encode(snapshotJson).length > MAX_SUBMISSION_BYTES) {
    throw new ApiError(413, "submission_too_large", "繳交內容超過上限。");
  }

  const submissionId = makeReceiptId();
  const now = nowSec();
  await db
    .prepare(
      `INSERT INTO lp_submissions (
        submission_id, user_id, chapter_id, kind, title, summary_json, snapshot_json, score_pct, submitted_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    )
    .bind(submissionId, user.user_id, unitId, kind, title, summaryJson, snapshotJson, scorePct, now)
    .run();

  structuredLog("info", "submission_recorded", { userId: user.user_id, submissionId, unitId });

  return jsonResponse(
    {
      ok: true,
      receipt: {
        submissionId,
        unitId,
        chapterId: unitId,
        kind: body.kind || kind,
        title,
        summary,
        scorePct,
        submittedAt: now,
      },
    },
    201,
  );
}

// ============================================================
// ROUTER ENTRYPOINT
// ============================================================
export async function onRequest(context) {
  try {
    const route = routeOf(context.request);
    switch (route) {
      case "auth/google/start":
        return await handleGoogleStart(context);
      case "auth/google/callback":
        return await handleGoogleCallback(context);
      case "auth/signup":
        return await handlePasswordSignup(context);
      case "auth/login":
        return await handlePasswordLogin(context);
      case "auth/logout":
        return await handleLogout(context);
      case "auth/password":
        return await handleChangePassword(context);
      case "register":
        return await handleRegisterProfile(context);
      case "session":
        return await handleSession(context);
      case "submissions":
        return await handleSubmissions(context);
      default:
        return jsonResponse({ error: "not_found", message: "找不到對應的 API 路徑。" }, 404);
    }
  } catch (err) {
    return errorResponse(err);
  }
}
