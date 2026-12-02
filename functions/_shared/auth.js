// Shared cryptographic, session, password, Google OAuth, and D1 helpers
// Telearn Learn Python Platform (Cloudflare Pages Functions + D1)

export const SESSION_COOKIE_PROD = "__Host-lp_session";
export const SESSION_COOKIE_DEV = "lp_session";
export const OAUTH_COOKIE_PROD = "__Host-lp_oauth";
export const OAUTH_COOKIE_DEV = "lp_oauth";

export const SESSION_IDLE_SECONDS = 14 * 24 * 60 * 60; // 14 days
export const SESSION_ABSOLUTE_SECONDS = 30 * 24 * 60 * 60; // 30 days
export const SESSION_TOUCH_INTERVAL_SECONDS = 300; // 5 minutes
export const OAUTH_STATE_TTL_SECONDS = 600; // 10 minutes
export const MAX_STATE_BYTES = 524288; // 512 KiB
export const MAX_SUBMISSION_BYTES = 262144; // 256 KiB

const PBKDF2_ITERATIONS = 100000;
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class ApiError extends Error {
  constructor(status, code, message, extra = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function structuredLog(level, event, details = {}) {
  const payload = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...details,
  });
  if (level === "error") console.error(payload);
  else console.log(payload);
}

export function nowSec() {
  return Math.floor(Date.now() / 1000);
}

export function isHttpsRequest(request) {
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return true;
  }
}

export function sessionCookieName(request) {
  return isHttpsRequest(request) ? SESSION_COOKIE_PROD : SESSION_COOKIE_DEV;
}

export function oauthCookieName(request) {
  return isHttpsRequest(request) ? OAUTH_COOKIE_PROD : OAUTH_COOKIE_DEV;
}

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, noarchive",
    ...extraHeaders,
  });
  return new Response(JSON.stringify(body), { status, headers });
}

export function errorResponse(err) {
  if (err instanceof ApiError) {
    return jsonResponse(
      {
        error: err.code,
        message: err.message,
        ...(err.extra || {}),
      },
      err.status,
    );
  }
  structuredLog("error", "unhandled_api_error", {
    message: err instanceof Error ? err.message : String(err),
  });
  return jsonResponse(
    {
      error: "internal_error",
      message: "伺服器處理請求時發生異常，請稍後再試。",
    },
    500,
  );
}

export function methodNotAllowed(allowed) {
  return jsonResponse(
    { error: "method_not_allowed", message: `僅支援 ${allowed.join(", ")}` },
    405,
    { Allow: allowed.join(", ") },
  );
}

export function requireDatabase(env) {
  if (!env || !env.COURSE_DB) {
    throw new ApiError(503, "db_unavailable", "課程資料庫尚未連線。");
  }
  return env.COURSE_DB;
}

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

export function normalizeEnrollmentCode(value) {
  return String(value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidEmail(value) {
  const v = normalizeEmail(value);
  return v.length >= 5 && v.length <= 160 && EMAIL_RE.test(v);
}

export function isValidUsername(value) {
  const v = normalizeUsername(value);
  return USERNAME_RE.test(v);
}

export function sanitizeDisplayName(value) {
  const clean = String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 60);
  return clean;
}

export function sanitizeStudentId(value) {
  const clean = String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 40);
  return clean || null;
}

export function sanitizeReturnPath(raw, fallback = "/student.html") {
  const str = String(raw || "").trim();
  if (!str || !str.startsWith("/") || str.startsWith("//") || str.includes("\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(str, "https://learn-python.telearn.best");
    if (parsed.origin !== "https://learn-python.telearn.best") return fallback;
    if (parsed.pathname === "/account.html" || parsed.pathname === "/register.html") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return fallback;
  }
}

export function randomBytes(length) {
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  return buf;
}

export function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function randomToken(byteLen = 32) {
  return toBase64Url(randomBytes(byteLen));
}

export async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

export async function pkceS256(verifier) {
  const data = new TextEncoder().encode(String(verifier));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toBase64Url(new Uint8Array(digest));
}

export async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(String(message)));
  return toHex(new Uint8Array(sig));
}

export function constantTimeEqual(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  const enc = new TextEncoder();
  const ba = enc.encode(sa);
  const bb = enc.encode(sb);
  const maxLen = Math.max(ba.length, bb.length, 1);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ba[i % ba.length] || 0) ^ (bb[i % bb.length] || 0);
  }
  return diff === 0;
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(password)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(derived))}`;
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 300000) return false;
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (saltHex.length !== 32 || expectedHex.length !== 64) return false;
  try {
    const salt = fromHex(saltHex);
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(String(password)),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const derived = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
      keyMaterial,
      256,
    );
    return constantTimeEqual(toHex(new Uint8Array(derived)), expectedHex);
  } catch {
    return false;
  }
}

export function cookieValue(request, name) {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

export function buildCookie(request, name, value, maxAgeSeconds) {
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttpsRequest(request)) attrs.push("Secure");
  return attrs.join("; ");
}

export function clearCookie(request, name) {
  return buildCookie(request, name, "", 0);
}

export function courseAccessStatus(user) {
  if (!user) return "signin_required";
  if (user.role === "instructor") return "approved";
  if (user.registration_status === "revoked" || user.approval_status === "revoked") {
    return "revoked";
  }
  if (user.registration_status !== "active") {
    return "registration_required";
  }
  if (user.approval_status === "approved") return "approved";
  if (user.approval_status === "rejected") return "rejected";
  return "pending_approval";
}

export function isApprovedCourseUser(user) {
  return courseAccessStatus(user) === "approved";
}

export function getInstructorEmails(env) {
  const out = new Set();
  const sources = [env?.INSTRUCTOR_EMAIL, env?.INSTRUCTOR_EMAILS];
  for (const src of sources) {
    if (!src) continue;
    for (const part of String(src).split(/[\s,;]+/)) {
      const clean = normalizeEmail(part);
      if (clean && clean.includes("@")) out.add(clean);
    }
  }
  return out;
}

export function isConfiguredInstructorEmail(email, env) {
  const clean = normalizeEmail(email);
  if (!clean) return false;
  return getInstructorEmails(env).has(clean);
}

export function isInstructorUser(user, env) {
  if (!user || user.role !== "instructor") return false;
  if (user.registration_status === "revoked" || user.approval_status === "revoked") return false;
  const allowlist = getInstructorEmails(env);
  if (allowlist.size > 0 && !allowlist.has(normalizeEmail(user.email))) return false;
  return true;
}

export function serializeUser(user) {
  if (!user) return null;
  return {
    userId: user.user_id,
    email: user.email,
    username: user.username || null,
    displayName: user.display_name,
    studentId: user.student_id || null,
    role: user.role,
    authProvider: user.auth_provider,
    registrationStatus: user.registration_status,
    approvalStatus: user.approval_status,
    approvalNote: user.approval_note || null,
    accessStatus: courseAccessStatus(user),
    hasPassword: Boolean(user.password_hash),
    hasGoogle: Boolean(user.google_subject),
    createdAt: user.created_at,
    lastSeenAt: user.last_seen_at,
  };
}

export async function getCourseSettings(db) {
  const row = await db
    .prepare(
      `SELECT enrollment_open, require_enrollment_code, auto_approve, allow_student_slides,
              enrollment_code_hmac, enrollment_code_hint, updated_at
       FROM lp_course_settings WHERE settings_id = 1`,
    )
    .first();
  if (!row) {
    return {
      enrollmentOpen: true,
      requireEnrollmentCode: false,
      autoApprove: false,
      allowStudentSlides: false,
      enrollmentCodeConfigured: false,
      enrollmentCodeHint: null,
      enrollmentCodeHmac: null,
      updatedAt: nowSec(),
    };
  }
  return {
    enrollmentOpen: Number(row.enrollment_open) === 1,
    requireEnrollmentCode: Number(row.require_enrollment_code) === 1,
    autoApprove: Number(row.auto_approve) === 1,
    allowStudentSlides: Number(row.allow_student_slides) === 1,
    enrollmentCodeConfigured: Boolean(row.enrollment_code_hmac),
    enrollmentCodeHint: row.enrollment_code_hint || null,
    enrollmentCodeHmac: row.enrollment_code_hmac || null,
    updatedAt: Number(row.updated_at || 0),
  };
}

export async function createSession(db, request, userId, now = nowSec()) {
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const idleExpires = now + SESSION_IDLE_SECONDS;
  const absExpires = now + SESSION_ABSOLUTE_SECONDS;
  await db
    .prepare(
      `INSERT INTO lp_auth_sessions (session_hash, user_id, created_at, last_seen_at, idle_expires_at, absolute_expires_at)
       VALUES (?1, ?2, ?3, ?3, ?4, ?5)`,
    )
    .bind(tokenHash, userId, now, idleExpires, absExpires)
    .run();
  await db
    .prepare("UPDATE lp_users SET last_seen_at = ?1 WHERE user_id = ?2")
    .bind(now, userId)
    .run();
  return {
    token,
    cookieHeader: buildCookie(request, sessionCookieName(request), token, SESSION_IDLE_SECONDS),
  };
}

export async function getOptionalSessionUser(request, db, options = {}) {
  const token = cookieValue(request, sessionCookieName(request));
  if (!token || token.length > 128 || !BASE64URL_RE.test(token)) return null;
  const tokenHash = await sha256Hex(token);
  const now = nowSec();
  const row = await db
    .prepare(
      `SELECT u.user_id, u.email, u.username, u.google_subject, u.password_hash, u.auth_provider,
              u.display_name, u.student_id, u.role, u.registration_status, u.approval_status,
              u.approval_submitted_at, u.approval_decided_at, u.approval_note,
              u.created_at, u.last_seen_at, u.registered_at,
              s.last_seen_at AS session_last_seen_at, s.idle_expires_at, s.absolute_expires_at, s.revoked_at
       FROM lp_auth_sessions s
       JOIN lp_users u ON u.user_id = s.user_id
       WHERE s.session_hash = ?1`,
    )
    .bind(tokenHash)
    .first();

  if (!row) return null;
  if (row.revoked_at !== null && row.revoked_at !== undefined) return null;
  if (now > Number(row.idle_expires_at) || now > Number(row.absolute_expires_at)) return null;

  if (options.touch !== false && now - Number(row.session_last_seen_at) >= SESSION_TOUCH_INTERVAL_SECONDS) {
    const nextIdle = Math.min(now + SESSION_IDLE_SECONDS, Number(row.absolute_expires_at));
    await db
      .prepare(
        `UPDATE lp_auth_sessions SET last_seen_at = ?1, idle_expires_at = ?2
         WHERE session_hash = ?3 AND revoked_at IS NULL`,
      )
      .bind(now, nextIdle, tokenHash)
      .run();
    await db
      .prepare("UPDATE lp_users SET last_seen_at = ?1 WHERE user_id = ?2")
      .bind(now, row.user_id)
      .run();
  }
  return { ...row, sessionHash: tokenHash };
}

export async function requireAuthenticatedUser(request, db, options = {}) {
  const user = await getOptionalSessionUser(request, db, options);
  if (!user) {
    throw new ApiError(401, "unauthenticated", "請先登入課程帳號。");
  }
  const status = courseAccessStatus(user);
  if (status === "revoked") {
    throw new ApiError(403, "account_revoked", "此帳號的課程權限已被停用，請洽講師。");
  }
  if (options.requireApproved && status !== "approved") {
    const codeMap = {
      registration_required: "registration_required",
      pending_approval: "course_approval_pending",
      rejected: "course_approval_rejected",
    };
    const msgMap = {
      registration_required: "請先完成學生資料報到後再進入課程。",
      pending_approval: "您的帳號正在等待講師審核通過。",
      rejected: "您的申請尚未通過核准，若有疑問請洽講師。",
    };
    throw new ApiError(403, codeMap[status] || "forbidden", msgMap[status] || "尚無課程存取權限。");
  }
  return user;
}

export async function requireInstructor(context) {
  const db = requireDatabase(context.env);
  const user = await requireAuthenticatedUser(context.request, db, {
    requireApproved: true,
    touch: true,
  });
  if (!isInstructorUser(user, context.env)) {
    throw new ApiError(403, "instructor_required", "此頁面與操作僅限授權講師使用。");
  }
  return user;
}

export async function revokeCurrentSession(request, db, now = nowSec()) {
  const token = cookieValue(request, sessionCookieName(request));
  if (token && token.length <= 128 && BASE64URL_RE.test(token)) {
    const tokenHash = await sha256Hex(token);
    await db
      .prepare(
        `UPDATE lp_auth_sessions SET revoked_at = COALESCE(revoked_at, ?1)
         WHERE session_hash = ?2`,
      )
      .bind(now, tokenHash)
      .run();
  }
  return clearCookie(request, sessionCookieName(request));
}

export async function ensureInstructorAccount(db, env, details = {}) {
  const allowlist = getInstructorEmails(env);
  if (allowlist.size === 0) {
    throw new ApiError(503, "instructor_not_configured", "尚未設定講師信箱（INSTRUCTOR_EMAIL / INSTRUCTOR_EMAILS）。");
  }
  const primaryEmail = normalizeEmail(env.INSTRUCTOR_EMAIL) || Array.from(allowlist)[0];
  const email = normalizeEmail(details.email) || primaryEmail;
  if (!allowlist.has(email)) {
    throw new ApiError(403, "instructor_required", "此信箱不在授權講師名單中。");
  }
  const now = nowSec();
  let existing = await db
    .prepare("SELECT * FROM lp_users WHERE email = ?1")
    .bind(email)
    .first();

  if (!existing) {
    const userId = crypto.randomUUID();
    const fallbackName = email.split("@")[0] || "Telearn 課程講師";
    const displayName = sanitizeDisplayName(details.displayName) || fallbackName;
    const provider = details.googleSubject ? "google" : "password";
    await db
      .prepare(
        `INSERT INTO lp_users (
          user_id, email, username, google_subject, password_hash, auth_provider,
          display_name, student_id, role, registration_status, approval_status,
          approval_submitted_at, approval_decided_at, created_at, last_seen_at, registered_at
        ) VALUES (?1, ?2, NULL, ?3, ?4, ?5, ?6, NULL, 'instructor', 'active', 'approved', ?7, ?7, ?7, ?7, ?7)`,
      )
      .bind(
        userId,
        email,
        details.googleSubject || null,
        details.passwordHash || null,
        provider,
        displayName,
        now,
      )
      .run();
    return db.prepare("SELECT * FROM lp_users WHERE user_id = ?1").bind(userId).first();
  }

  // Ensure role/status and optionally link Google subject or update provider
  const nextGoogle = details.googleSubject || existing.google_subject || null;
  const nextPass = details.passwordHash || existing.password_hash || null;
  const nextProvider = nextGoogle && nextPass ? "both" : nextGoogle ? "google" : "password";
  const nextName =
    existing.display_name && existing.display_name !== "Telearn 課程講師"
      ? existing.display_name
      : sanitizeDisplayName(details.displayName) || existing.display_name || email.split("@")[0];

  await db
    .prepare(
      `UPDATE lp_users
       SET role = 'instructor',
           registration_status = 'active',
           approval_status = 'approved',
           google_subject = ?1,
           password_hash = ?2,
           auth_provider = ?3,
           display_name = ?4,
           last_seen_at = ?5
       WHERE user_id = ?6`,
    )
    .bind(nextGoogle, nextPass, nextProvider, nextName, now, existing.user_id)
    .run();

  return db.prepare("SELECT * FROM lp_users WHERE user_id = ?1").bind(existing.user_id).first();
}

export async function logAudit(db, userId, action, actorId = null, note = null) {
  await db
    .prepare(
      `INSERT INTO lp_approval_audit (user_id, action, actor_id, note, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
    .bind(userId, action, actorId, note ? String(note).slice(0, 240) : null, nowSec())
    .run();
}

export function generateEnrollmentCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b) => alphabet[b & 31]).join("");
  return `PY-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export async function verifyEnrollmentCodeIfRequired(db, env, suppliedCode) {
  const settings = await getCourseSettings(db);
  if (!settings.enrollmentOpen) {
    throw new ApiError(403, "enrollment_closed", "目前暫停開放新學生註冊，請洽講師。");
  }
  if (!settings.requireEnrollmentCode) return settings;
  if (!settings.enrollmentCodeHmac) {
    throw new ApiError(503, "enrollment_code_unset", "講師尚未產生課程代碼，請洽講師。");
  }
  const secret = String(env.COURSE_AUTH_SECRET || "");
  if (secret.length < 16) {
    throw new ApiError(503, "auth_secret_missing", "系統加密金鑰尚未設定。");
  }
  const normalized = normalizeEnrollmentCode(suppliedCode);
  if (!normalized) {
    throw new ApiError(400, "enrollment_code_required", "請輸入講師提供的課程代碼。");
  }
  const digest = await hmacHex(secret, normalized);
  if (!constantTimeEqual(digest, settings.enrollmentCodeHmac)) {
    throw new ApiError(403, "enrollment_code_rejected", "課程代碼不正確或已更新，請向講師確認。");
  }
  return settings;
}

export async function readJsonBody(request, maxBytes = MAX_STATE_BYTES) {
  const lenHeader = Number(request.headers.get("Content-Length") || 0);
  if (Number.isFinite(lenHeader) && lenHeader > maxBytes) {
    throw new ApiError(413, "payload_too_large", "傳送資料量超過系統上限。");
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    throw new ApiError(413, "payload_too_large", "傳送資料量超過系統上限。");
  }
  if (!text.trim()) return {};
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not_object");
    }
    return parsed;
  } catch {
    throw new ApiError(400, "invalid_json", "請求格式不是有效的 JSON 物件。");
  }
}
