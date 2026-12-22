// Instructor-Only Management & Live Classroom API: /teacher/api/*
// Every route is server-side gated by requireInstructor(context).

import {
  ApiError,
  courseAccessStatus,
  errorResponse,
  generateEnrollmentCode,
  getCourseSettings,
  hashPassword,
  hmacHex,
  isValidEmail,
  isValidUsername,
  jsonResponse,
  logAudit,
  methodNotAllowed,
  normalizeEmail,
  normalizeEnrollmentCode,
  normalizeUsername,
  nowSec,
  readJsonBody,
  requireDatabase,
  requireInstructor,
  sanitizeDisplayName,
  sanitizeStudentId,
  serializeUser,
  structuredLog,
} from "../../_shared/auth.js";

const API_PREFIX = "/teacher/api";
const UNIT_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function routeOf(request) {
  const pathname = new URL(request.url).pathname.replace(/\/+$/, "");
  if (!pathname.startsWith(`${API_PREFIX}/`)) return "";
  return pathname.slice(API_PREFIX.length + 1);
}

function assertSameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return;
  if (origin !== new URL(request.url).origin) {
    throw new ApiError(403, "cross_origin_rejected", "跨來源請求已被拒絕。");
  }
}

function parseStateSafe(raw) {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw);
    return obj && typeof obj === "object" ? obj : null;
  } catch {
    return null;
  }
}

// Compute dynamic student progress summary across ANY number of units & exercises (extensible!)
function summarizeStudentState(state) {
  const s = state && typeof state === "object" ? state : {};
  const checks = s.checks && typeof s.checks === "object" ? s.checks : (s.reading && typeof s.reading === "object" ? s.reading : {});
  const fills = s.fills && typeof s.fills === "object" ? s.fills : {};
  const qa = s.qa && typeof s.qa === "object" ? s.qa : {};
  const bebras = s.bebras && typeof s.bebras === "object" ? s.bebras : {};
  const labs = s.labs && typeof s.labs === "object" ? s.labs : (s.drills && typeof s.drills === "object" ? s.drills : {});
  const wrongBook = Array.isArray(s.wrongBook) ? s.wrongBook : [];
  const units = s.units && typeof s.units === "object" ? s.units : (s.chapters && typeof s.chapters === "object" ? s.chapters : {});
  const unitMeta = s.unitMeta && typeof s.unitMeta === "object" ? s.unitMeta : {};

  let readingDone = 0;
  let readingCorrect = 0;
  for (const val of Object.values(checks)) {
    if (val && typeof val === "object") {
      if (val.answered !== undefined || val.selected !== undefined || val.pick !== undefined) readingDone += 1;
      if (val.correct === true || val.ok === true) readingCorrect += 1;
    }
  }

  let fillsPassed = 0;
  for (const val of Object.values(fills)) {
    if (val && typeof val === "object" && val.passed === true) fillsPassed += 1;
  }

  let qaAnswered = 0;
  for (const val of Object.values(qa)) {
    if (val && typeof val === "object" && String(val.text || "").trim().length >= 4) qaAnswered += 1;
  }

  let bebrasDone = 0;
  let bebrasCorrect = 0;
  for (const val of Object.values(bebras)) {
    if (val && typeof val === "object") {
      if (val.selected !== undefined || val.pick !== undefined || (val.note && String(val.note).trim())) bebrasDone += 1;
      if (val.correct === true || val.ok === true) bebrasCorrect += 1;
    }
  }

  let drillsAttempted = 0;
  let drillsPassed = 0;
  for (const val of Object.values(labs)) {
    if (val && typeof val === "object") {
      if (Number(val.attempts || 0) > 0 || val.passed || (val.code && String(val.code).trim())) {
        drillsAttempted += 1;
      }
      if (val.passed === true) drillsPassed += 1;
    }
  }

  const totalItems = Math.max(1, Number(s.totalCatalogItems || 0) || Object.keys(units).length * 10 || 1);
  const unitPcts = Object.values(units).map((v) => Number(v || 0)).filter((n) => Number.isFinite(n));
  const masteryPct =
    Number.isFinite(Number(s.overallPct))
      ? Math.max(0, Math.min(100, Math.round(Number(s.overallPct))))
      : unitPcts.length
        ? Math.round(unitPcts.reduce((a, b) => a + b, 0) / unitPcts.length)
        : Math.min(100, Math.round(((readingCorrect + fillsPassed + qaAnswered + bebrasCorrect + drillsPassed) / totalItems) * 100));

  return {
    readingDone,
    readingCorrect,
    fillsPassed,
    qaAnswered,
    bebrasDone,
    bebrasCorrect,
    drillsAttempted,
    drillsPassed,
    wrongCount: wrongBook.length,
    masteryPct,
    unitPct: units,
    unitMeta,
  };
}

// ============================================================
// 1. STATUS & OVERVIEW KPIs (Dynamic across all registered units!)
// ============================================================
async function handleStatus(context, db, instructor) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const settings = await getCourseSettings(db);
  const weekCutoff = nowSec() - 7 * 24 * 60 * 60;

  const usersRes = await db
    .prepare(
      `SELECT u.user_id, u.registration_status, u.approval_status, u.last_seen_at,
              st.state_json, st.updated_at AS state_updated_at
       FROM lp_users u
       LEFT JOIN lp_course_state st ON st.user_id = u.user_id
       WHERE u.role = 'student'`,
    )
    .all();

  const subCountRow = await db.prepare("SELECT COUNT(*) AS cnt FROM lp_submissions").first();

  let pending = 0;
  let approved = 0;
  let rejected = 0;
  let revoked = 0;
  let activeWeek = 0;
  let totalMastery = 0;
  let needsAttention = 0;
  const unitSums = {};
  const unitTitles = {};

  for (const r of usersRes.results || []) {
    const status = courseAccessStatus({ ...r, role: "student" });
    if (status === "pending_approval" || status === "registration_required") pending += 1;
    else if (status === "approved") {
      approved += 1;
      if (Number(r.last_seen_at || 0) >= weekCutoff || Number(r.state_updated_at || 0) >= weekCutoff) {
        activeWeek += 1;
      }
      const sum = summarizeStudentState(parseStateSafe(r.state_json));
      totalMastery += sum.masteryPct;
      if (sum.wrongCount >= 5 || (sum.masteryPct < 20 && Number(r.last_seen_at || 0) < weekCutoff)) {
        needsAttention += 1;
      }
      for (const [uid, pct] of Object.entries(sum.unitPct || {})) {
        unitSums[uid] = (unitSums[uid] || 0) + Number(pct || 0);
        if (sum.unitMeta?.[uid]) unitTitles[uid] = sum.unitMeta[uid];
      }
    } else if (status === "rejected") rejected += 1;
    else if (status === "revoked") revoked += 1;
  }

  const avgMastery = approved > 0 ? Math.round(totalMastery / approved) : 0;
  const unitHeatmap = Object.keys(unitSums)
    .sort()
    .map((uid) => ({
      unitId: uid,
      chapterId: uid,
      title: unitTitles[uid] || uid,
      avgPct: approved > 0 ? Math.round(unitSums[uid] / approved) : 0,
    }));

  return jsonResponse({
    instructor: serializeUser(instructor),
    settings: {
      enrollmentOpen: settings.enrollmentOpen,
      requireEnrollmentCode: settings.requireEnrollmentCode,
      autoApprove: settings.autoApprove,
      allowStudentSlides: settings.allowStudentSlides,
      enrollmentCodeConfigured: settings.enrollmentCodeConfigured,
      enrollmentCodeHint: settings.enrollmentCodeHint,
    },
    counts: {
      totalStudents: (usersRes.results || []).length,
      pending,
      approved,
      rejected,
      revoked,
      activeWeek,
      needsAttention,
      submissionsTotal: Number(subCountRow?.cnt || 0),
    },
    cohort: {
      avgMastery,
      unitHeatmap,
      chapterHeatmap: unitHeatmap,
    },
  });
}

// ============================================================
// 2. ROSTER LIST
// ============================================================
async function handleRoster(context, db) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const rows = await db
    .prepare(
      `SELECT u.user_id, u.email, u.username, u.auth_provider, u.display_name, u.student_id,
              u.role, u.registration_status, u.approval_status, u.approval_submitted_at,
              u.approval_decided_at, u.approval_note, u.created_at, u.last_seen_at,
              st.state_json, st.revision, st.updated_at AS state_updated_at,
              (SELECT COUNT(*) FROM lp_submissions sub WHERE sub.user_id = u.user_id) AS submission_count
       FROM lp_users u
       LEFT JOIN lp_course_state st ON st.user_id = u.user_id
       WHERE u.role = 'student'
       ORDER BY
         CASE u.approval_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 WHEN 'rejected' THEN 2 ELSE 3 END,
         u.last_seen_at DESC`,
    )
    .all();

  const roster = (rows.results || []).map((r) => {
    const progress = summarizeStudentState(parseStateSafe(r.state_json));
    return {
      userId: r.user_id,
      email: r.email,
      username: r.username,
      authProvider: r.auth_provider,
      displayName: r.display_name,
      studentId: r.student_id,
      registrationStatus: r.registration_status,
      approvalStatus: r.approval_status,
      accessStatus: courseAccessStatus({ ...r, role: "student" }),
      approvalNote: r.approval_note,
      createdAt: r.created_at,
      lastSeenAt: r.last_seen_at,
      stateUpdatedAt: r.state_updated_at,
      revision: Number(r.revision || 0),
      submissionCount: Number(r.submission_count || 0),
      progress,
    };
  });

  return jsonResponse({ roster });
}

// ============================================================
// 3. LIVE CLASS PULSE (Dynamic for any extensible unit slug!)
// ============================================================
async function handlePulse(context, db) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const reqUrl = new URL(context.request.url);
  const unitId = String(reqUrl.searchParams.get("unit") || reqUrl.searchParams.get("chapter") || "").trim().toLowerCase();
  if (!unitId || !UNIT_ID_RE.test(unitId)) {
    throw new ApiError(400, "invalid_unit", "請提供有效的主題單元代碼。");
  }

  const rows = await db
    .prepare(
      `SELECT u.user_id, u.display_name, st.state_json, st.updated_at
       FROM lp_users u
       LEFT JOIN lp_course_state st ON st.user_id = u.user_id
       WHERE u.role = 'student' AND u.registration_status = 'active' AND u.approval_status = 'approved'`,
    )
    .all();

  const totalApproved = (rows.results || []).length;
  const readingStats = {};
  const bebrasStats = {};
  const drillStats = {};
  let syncedCount = 0;
  let unitSum = 0;

  const belongsToUnit = (rec) => {
    const tag = String(rec.unitId || rec.chapter || "").toLowerCase();
    return !tag || tag === unitId;
  };

  for (const r of rows.results || []) {
    const st = parseStateSafe(r.state_json);
    if (!st) continue;
    syncedCount += 1;
    const unitMap = st.units || st.chapters || {};
    unitSum += Number(unitMap[unitId] || 0);

    for (const [rid, rec] of Object.entries(st.checks || st.reading || {})) {
      if (!rec || typeof rec !== "object" || !belongsToUnit(rec)) continue;
      if (!readingStats[rid]) readingStats[rid] = { id: rid, title: rec.title || rid, attempted: 0, correct: 0 };
      readingStats[rid].attempted += 1;
      if (rec.correct || rec.ok) readingStats[rid].correct += 1;
    }

    for (const [bid, rec] of Object.entries(st.bebras || {})) {
      if (!rec || typeof rec !== "object" || !belongsToUnit(rec)) continue;
      if (!bebrasStats[bid]) bebrasStats[bid] = { id: bid, title: rec.title || bid, attempted: 0, correct: 0, notes: 0 };
      bebrasStats[bid].attempted += 1;
      if (rec.correct || rec.ok) bebrasStats[bid].correct += 1;
      if (rec.note && String(rec.note).trim()) bebrasStats[bid].notes += 1;
    }

    for (const [did, rec] of Object.entries(st.labs || st.drills || {})) {
      if (!rec || typeof rec !== "object" || !belongsToUnit(rec)) continue;
      if (!drillStats[did]) drillStats[did] = { id: did, title: rec.title || did, attempted: 0, passed: 0 };
      if (Number(rec.attempts || 0) > 0 || rec.passed) drillStats[did].attempted += 1;
      if (rec.passed) drillStats[did].passed += 1;
    }
  }

  return jsonResponse({
    unitId,
    chapter: unitId,
    generatedAt: nowSec(),
    totalApproved,
    syncedCount,
    avgUnitPct: syncedCount > 0 ? Math.round(unitSum / syncedCount) : 0,
    avgChapterPct: syncedCount > 0 ? Math.round(unitSum / syncedCount) : 0,
    reading: Object.values(readingStats),
    bebras: Object.values(bebrasStats),
    drills: Object.values(drillStats),
  });
}

// ============================================================
// 4. SINGLE STUDENT INSPECTOR
// ============================================================
async function handleStudentDetail(context, db, userId) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const user = await db
    .prepare("SELECT * FROM lp_users WHERE user_id = ?1 AND role = 'student'")
    .bind(userId)
    .first();
  if (!user) throw new ApiError(404, "student_not_found", "找不到該學生帳號。");

  const stateRow = await db
    .prepare("SELECT state_json, revision, updated_at FROM lp_course_state WHERE user_id = ?1")
    .bind(userId)
    .first();
  const state = parseStateSafe(stateRow?.state_json);

  const subRes = await db
    .prepare(
      `SELECT submission_id, chapter_id, kind, title, summary_json, snapshot_json,
              score_pct, teacher_score, teacher_feedback, graded_at, submitted_at
       FROM lp_submissions WHERE user_id = ?1 ORDER BY submitted_at DESC LIMIT 40`,
    )
    .bind(userId)
    .all();

  const auditRes = await db
    .prepare(
      `SELECT action, actor_id, note, created_at FROM lp_approval_audit
       WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 20`,
    )
    .bind(userId)
    .all();

  return jsonResponse({
    student: serializeUser(user),
    progress: summarizeStudentState(state),
    state,
    revision: Number(stateRow?.revision || 0),
    stateUpdatedAt: stateRow?.updated_at || null,
    submissions: (subRes.results || []).map((r) => ({
      submissionId: r.submission_id,
      chapterId: r.chapter_id,
      kind: r.kind,
      title: r.title,
      summary: parseStateSafe(r.summary_json) || {},
      snapshot: parseStateSafe(r.snapshot_json) || {},
      scorePct: r.score_pct,
      teacherScore: r.teacher_score,
      teacherFeedback: r.teacher_feedback,
      gradedAt: r.graded_at,
      submittedAt: r.submitted_at,
    })),
    audit: auditRes.results || [],
  });
}

// ============================================================
// 5. ACCESS DECISIONS: APPROVE / REJECT / REVOKE
// ============================================================
async function handleDecision(context, db, instructor, userId, action) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const body = await readJsonBody(context.request, 4096);
  const note = body.note ? String(body.note).trim().slice(0, 200) : null;

  const target = await db
    .prepare("SELECT * FROM lp_users WHERE user_id = ?1 AND role = 'student'")
    .bind(userId)
    .first();
  if (!target) throw new ApiError(404, "student_not_found", "找不到該學生帳號。");

  const now = nowSec();
  if (action === "approve") {
    await db
      .prepare(
        `UPDATE lp_users
         SET registration_status = 'active',
             registered_at = COALESCE(registered_at, ?1),
             approval_status = 'approved',
             approval_decided_at = ?1,
             approval_decided_by = ?2,
             approval_note = ?3
         WHERE user_id = ?4`,
      )
      .bind(now, instructor.user_id, note, userId)
      .run();
  } else if (action === "reject") {
    await db
      .prepare(
        `UPDATE lp_users
         SET approval_status = 'rejected',
             approval_decided_at = ?1,
             approval_decided_by = ?2,
             approval_note = ?3
         WHERE user_id = ?4`,
      )
      .bind(now, instructor.user_id, note, userId)
      .run();
  } else if (action === "revoke") {
    await db
      .prepare(
        `UPDATE lp_users
         SET registration_status = 'revoked',
             approval_status = 'revoked',
             approval_decided_at = ?1,
             approval_decided_by = ?2,
             approval_note = ?3
         WHERE user_id = ?4`,
      )
      .bind(now, instructor.user_id, note, userId)
      .run();
    await db
      .prepare("UPDATE lp_auth_sessions SET revoked_at = COALESCE(revoked_at, ?1) WHERE user_id = ?2")
      .bind(now, userId)
      .run();
  }

  await logAudit(db, userId, `instructor_${action}`, instructor.user_id, note);
  structuredLog("info", "instructor_student_decision", {
    actor: instructor.user_id,
    target: userId,
    action,
  });

  const updated = await db.prepare("SELECT * FROM lp_users WHERE user_id = ?1").bind(userId).first();
  return jsonResponse({ ok: true, student: serializeUser(updated) });
}

// ============================================================
// 6. INSTRUCTOR QUICK-CREATE STUDENT & RESET PASSWORD
// ============================================================
async function handleCreateStudent(context, db, instructor) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const body = await readJsonBody(context.request, 8192);

  const displayName = sanitizeDisplayName(body.displayName);
  const rawIdentifier = String(body.identifier || body.email || body.username || "").trim();
  const studentId = sanitizeStudentId(body.studentId);
  const password = String(body.password || "");

  if (!displayName) throw new ApiError(400, "invalid_display_name", "請輸入學生顯示姓名。");
  if (password.length < 8 || password.length > 128) {
    throw new ApiError(400, "weak_password", "初始密碼至少需要 8 個字元。");
  }

  let email;
  let username = null;
  if (rawIdentifier.includes("@")) {
    if (!isValidEmail(rawIdentifier)) throw new ApiError(400, "invalid_email", "Email 格式不正確。");
    email = normalizeEmail(rawIdentifier);
  } else {
    if (!isValidUsername(rawIdentifier)) {
      throw new ApiError(400, "invalid_username", "帳號需為 3–32 字元的英文小寫、數字或 . _ -。");
    }
    username = normalizeUsername(rawIdentifier);
    email = `${username}@student.telearn.local`;
  }

  const dup = await db
    .prepare("SELECT user_id FROM lp_users WHERE email = ?1 OR (?2 IS NOT NULL AND username = ?2)")
    .bind(email, username)
    .first();
  if (dup) throw new ApiError(409, "account_exists", "此帳號或 Email 已存在。");

  if (studentId) {
    const dupSid = await db.prepare("SELECT user_id FROM lp_users WHERE student_id = ?1").bind(studentId).first();
    if (dupSid) throw new ApiError(409, "student_id_in_use", "此學號／班級代號已被使用。");
  }

  const now = nowSec();
  const userId = crypto.randomUUID();
  const pwHash = await hashPassword(password);

  await db
    .prepare(
      `INSERT INTO lp_users (
        user_id, email, username, password_hash, auth_provider,
        display_name, student_id, role, registration_status, approval_status,
        approval_submitted_at, approval_decided_at, approval_decided_by,
        created_at, last_seen_at, registered_at
      ) VALUES (?1, ?2, ?3, ?4, 'password', ?5, ?6, 'student', 'active', 'approved', ?7, ?7, ?8, ?7, ?7, ?7)`,
    )
    .bind(userId, email, username, pwHash, displayName, studentId, now, instructor.user_id)
    .run();

  await logAudit(db, userId, "instructor_created_student", instructor.user_id, "Direct enrollment");
  const created = await db.prepare("SELECT * FROM lp_users WHERE user_id = ?1").bind(userId).first();
  return jsonResponse({ ok: true, student: serializeUser(created) }, 201);
}

async function handleResetStudentPassword(context, db, instructor, userId) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const body = await readJsonBody(context.request, 4096);
  const newPassword = String(body.newPassword || "");
  if (newPassword.length < 8 || newPassword.length > 128) {
    throw new ApiError(400, "weak_password", "新密碼長度至少需要 8 個字元。");
  }

  const target = await db
    .prepare("SELECT * FROM lp_users WHERE user_id = ?1 AND role = 'student'")
    .bind(userId)
    .first();
  if (!target) throw new ApiError(404, "student_not_found", "找不到該學生帳號。");

  const now = nowSec();
  const nextHash = await hashPassword(newPassword);
  const nextProvider = target.google_subject ? "both" : "password";

  await db
    .prepare("UPDATE lp_users SET password_hash = ?1, auth_provider = ?2 WHERE user_id = ?3")
    .bind(nextHash, nextProvider, userId)
    .run();
  await db
    .prepare("UPDATE lp_auth_sessions SET revoked_at = COALESCE(revoked_at, ?1) WHERE user_id = ?2")
    .bind(now, userId)
    .run();
  await logAudit(db, userId, "instructor_reset_password", instructor.user_id, "Password reset by instructor");

  return jsonResponse({ ok: true, message: "已重設密碼並登出該學生舊有裝置。" });
}

// ============================================================
// 7. GRADE SUBMISSION
// ============================================================
async function handleGradeSubmission(context, db, instructor, submissionId) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const body = await readJsonBody(context.request, 8192);
  const score = body.score === null || body.score === "" || body.score === undefined
    ? null
    : Math.max(0, Math.min(100, Math.round(Number(body.score))));
  const feedback = body.feedback ? String(body.feedback).trim().slice(0, 1000) : null;

  const existing = await db
    .prepare("SELECT submission_id FROM lp_submissions WHERE submission_id = ?1")
    .bind(submissionId)
    .first();
  if (!existing) throw new ApiError(404, "submission_not_found", "找不到該筆繳交紀錄。");

  const now = nowSec();
  await db
    .prepare(
      `UPDATE lp_submissions
       SET teacher_score = ?1, teacher_feedback = ?2, graded_at = ?3, graded_by = ?4
       WHERE submission_id = ?5`,
    )
    .bind(score, feedback, now, instructor.user_id, submissionId)
    .run();

  return jsonResponse({ ok: true, submissionId, teacherScore: score, teacherFeedback: feedback, gradedAt: now });
}

// ============================================================
// 8. SETTINGS & ENROLLMENT CODE
// ============================================================
async function handleSettings(context, db, instructor) {
  if (context.request.method === "GET") {
    const s = await getCourseSettings(db);
    return jsonResponse({
      enrollmentOpen: s.enrollmentOpen,
      requireEnrollmentCode: s.requireEnrollmentCode,
      autoApprove: s.autoApprove,
      allowStudentSlides: s.allowStudentSlides,
      enrollmentCodeConfigured: s.enrollmentCodeConfigured,
      enrollmentCodeHint: s.enrollmentCodeHint,
    });
  }
  if (context.request.method !== "POST") return methodNotAllowed(["GET", "POST"]);
  assertSameOrigin(context.request);
  const body = await readJsonBody(context.request, 4096);
  const current = await getCourseSettings(db);

  const enrollmentOpen =
    typeof body.enrollmentOpen === "boolean" ? (body.enrollmentOpen ? 1 : 0) : current.enrollmentOpen ? 1 : 0;
  const requireEnrollmentCode =
    typeof body.requireEnrollmentCode === "boolean"
      ? body.requireEnrollmentCode
        ? 1
        : 0
      : current.requireEnrollmentCode
        ? 1
        : 0;
  const autoApprove =
    typeof body.autoApprove === "boolean" ? (body.autoApprove ? 1 : 0) : current.autoApprove ? 1 : 0;
  const allowStudentSlides =
    typeof body.allowStudentSlides === "boolean"
      ? body.allowStudentSlides
        ? 1
        : 0
      : current.allowStudentSlides
        ? 1
        : 0;

  await db
    .prepare(
      `UPDATE lp_course_settings
       SET enrollment_open = ?1,
           require_enrollment_code = ?2,
           auto_approve = ?3,
           allow_student_slides = ?4,
           updated_at = ?5,
           updated_by = ?6
       WHERE settings_id = 1`,
    )
    .bind(enrollmentOpen, requireEnrollmentCode, autoApprove, allowStudentSlides, nowSec(), instructor.user_id)
    .run();

  const updated = await getCourseSettings(db);
  return jsonResponse({
    ok: true,
    settings: {
      enrollmentOpen: updated.enrollmentOpen,
      requireEnrollmentCode: updated.requireEnrollmentCode,
      autoApprove: updated.autoApprove,
      allowStudentSlides: updated.allowStudentSlides,
      enrollmentCodeConfigured: updated.enrollmentCodeConfigured,
      enrollmentCodeHint: updated.enrollmentCodeHint,
    },
  });
}

async function handleEnrollmentCode(context, db, instructor) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);
  const secret = String(context.env.COURSE_AUTH_SECRET || "");
  if (secret.length < 16) {
    throw new ApiError(503, "auth_secret_missing", "系統尚未設定 COURSE_AUTH_SECRET。");
  }
  const body = await readJsonBody(context.request, 4096);
  const custom = String(body.code || "").trim();
  const displayCode = custom ? custom.toUpperCase() : generateEnrollmentCode();
  const normalized = normalizeEnrollmentCode(displayCode);
  if (normalized.length < 4 || normalized.length > 32) {
    throw new ApiError(400, "invalid_code", "課程代碼需為 4–32 位英數字。");
  }
  const digest = await hmacHex(secret, normalized);
  const hint = normalized.slice(-4);

  await db
    .prepare(
      `UPDATE lp_course_settings
       SET enrollment_code_hmac = ?1, enrollment_code_hint = ?2, updated_at = ?3, updated_by = ?4
       WHERE settings_id = 1`,
    )
    .bind(digest, hint, nowSec(), instructor.user_id)
    .run();

  return jsonResponse({ ok: true, code: displayCode, hint });
}

// ============================================================
// 9. CSV CLASS REPORT EXPORT
// ============================================================
function csvCell(val) {
  const str = String(val ?? "");
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

async function handleExportCsv(context, db) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const rows = await db
    .prepare(
      `SELECT u.display_name, u.student_id, u.email, u.username, u.auth_provider,
              u.approval_status, u.last_seen_at, st.state_json,
              (SELECT COUNT(*) FROM lp_submissions sub WHERE sub.user_id = u.user_id) AS submission_count
       FROM lp_users u
       LEFT JOIN lp_course_state st ON st.user_id = u.user_id
       WHERE u.role = 'student'
       ORDER BY u.display_name ASC`,
    )
    .all();

  const header = [
    "顯示姓名",
    "學號/代號",
    "Email/帳號",
    "登入方式",
    "審核狀態",
    "總精熟度(%)",
    "投影片識讀答對",
    "思考挑戰完成",
    "投影片實作通關",
    "錯題本題數",
    "作業繳交次數",
    "最後活躍時間(UTC)",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows.results || []) {
    const p = summarizeStudentState(parseStateSafe(r.state_json));
    const lastIso = r.last_seen_at ? new Date(Number(r.last_seen_at) * 1000).toISOString() : "";
    lines.push(
      [
        r.display_name,
        r.student_id || "",
        r.username || r.email,
        r.auth_provider,
        r.approval_status,
        p.masteryPct,
        p.readingCorrect,
        p.bebrasDone,
        p.drillsPassed,
        p.wrongCount,
        r.submission_count || 0,
        lastIso,
      ]
        .map(csvCell)
        .join(","),
    );
  }

  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="telearn-python-roster-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, noarchive",
    },
  });
}

// ============================================================
// 8. INSTRUCTOR SELF-RESET TEACHING/DEMO PROGRESS (NEVER TOUCHES STUDENTS)
// ============================================================
async function handleResetOwnProgress(context, db, instructor) {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"]);
  assertSameOrigin(context.request);

  const now = nowSec();
  const existing = await db
    .prepare("SELECT state_json, revision FROM lp_course_state WHERE user_id = ?1")
    .bind(instructor.user_id)
    .first();

  const prev = parseStateSafe(existing?.state_json) || {};
  const cleanState = {
    version: 3,
    xp: 0,
    lastSlide: 0,
    checks: {},
    fills: {},
    qa: {},
    bebras: {},
    labs: {},
    assignments: {},
    wrongBook: [],
    overallPct: 0,
    units: {},
    updatedAt: new Date(now * 1000).toISOString(),
    ...(prev.colabNotebook ? { colabNotebook: prev.colabNotebook } : {}),
  };

  const stateJson = JSON.stringify(cleanState);
  let nextRevision = 1;
  if (existing) {
    nextRevision = Number(existing.revision || 0) + 1;
    await db
      .prepare(
        `UPDATE lp_course_state SET state_json = ?1, revision = ?2, updated_at = ?3
         WHERE user_id = ?4`,
      )
      .bind(stateJson, nextRevision, now, instructor.user_id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO lp_course_state (user_id, state_json, revision, updated_at)
         VALUES (?1, ?2, 1, ?3)`,
      )
      .bind(instructor.user_id, stateJson, now)
      .run();
  }

  await logAudit(db, instructor.user_id, "instructor_reset_own_progress", instructor.user_id, "Reset instructor teaching demo progress");
  structuredLog("info", "instructor_reset_own_progress", { userId: instructor.user_id, revision: nextRevision });

  return jsonResponse({
    ok: true,
    revision: nextRevision,
    updatedAt: now,
    message: "已清空講師帳號的雲端與本機教學作答紀錄（不影響任何學員資料）。",
  });
}

// ============================================================
// ROUTER ENTRYPOINT
// ============================================================
export async function onRequest(context) {
  try {
    const instructor = await requireInstructor(context);
    const db = requireDatabase(context.env);
    const route = routeOf(context.request);

    if (route === "status") return await handleStatus(context, db, instructor);
    if (route === "roster") return await handleRoster(context, db);
    if (route === "pulse") return await handlePulse(context, db);
    if (route === "settings") return await handleSettings(context, db, instructor);
    if (route === "enrollment-code") return await handleEnrollmentCode(context, db, instructor);
    if (route === "export.csv") return await handleExportCsv(context, db);
    if (route === "students/create") return await handleCreateStudent(context, db, instructor);
    if (route === "self/reset-progress") return await handleResetOwnProgress(context, db, instructor);

    const decisionMatch = route.match(/^students\/([^/]+)\/(approve|reject|revoke)$/);
    if (decisionMatch) {
      return await handleDecision(context, db, instructor, decisionMatch[1], decisionMatch[2]);
    }

    const resetPwMatch = route.match(/^students\/([^/]+)\/reset-password$/);
    if (resetPwMatch) {
      return await handleResetStudentPassword(context, db, instructor, resetPwMatch[1]);
    }

    const studentMatch = route.match(/^students\/([^/]+)$/);
    if (studentMatch) {
      return await handleStudentDetail(context, db, studentMatch[1]);
    }

    const gradeMatch = route.match(/^submissions\/([^/]+)\/grade$/);
    if (gradeMatch) {
      return await handleGradeSubmission(context, db, instructor, gradeMatch[1]);
    }

    return jsonResponse({ error: "not_found", message: "找不到對應的講師 API 路徑。" }, 404);
  } catch (err) {
    return errorResponse(err);
  }
}
