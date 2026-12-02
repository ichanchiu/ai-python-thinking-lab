-- Telearn 得能教育｜運算思維 × Python × AI 學院
-- Cloudflare D1 Schema (Dual Auth: Google OAuth + Password, Approval LMS, Cloud Sync, Submissions)

CREATE TABLE IF NOT EXISTS lp_users (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  username TEXT UNIQUE,
  google_subject TEXT UNIQUE,
  password_hash TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'password' CHECK (auth_provider IN ('google', 'password', 'both')),
  display_name TEXT NOT NULL,
  student_id TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'instructor')),
  registration_status TEXT NOT NULL DEFAULT 'pending' CHECK (registration_status IN ('pending', 'active', 'revoked')),
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected', 'revoked')),
  approval_submitted_at INTEGER,
  approval_decided_at INTEGER,
  approval_decided_by TEXT,
  approval_note TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  registered_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_lp_users_role_status ON lp_users (role, approval_status, registration_status);
CREATE INDEX IF NOT EXISTS idx_lp_users_last_seen ON lp_users (last_seen_at DESC);

CREATE TABLE IF NOT EXISTS lp_auth_sessions (
  session_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES lp_users(user_id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  idle_expires_at INTEGER NOT NULL,
  absolute_expires_at INTEGER NOT NULL,
  revoked_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_lp_sessions_user ON lp_auth_sessions (user_id, revoked_at);

CREATE TABLE IF NOT EXISTS lp_oauth_states (
  state_hash TEXT PRIMARY KEY,
  nonce TEXT NOT NULL,
  code_verifier TEXT NOT NULL,
  return_to TEXT,
  intent TEXT NOT NULL DEFAULT 'login',
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER
);

CREATE TABLE IF NOT EXISTS lp_course_settings (
  settings_id INTEGER PRIMARY KEY CHECK (settings_id = 1),
  enrollment_open INTEGER NOT NULL DEFAULT 1 CHECK (enrollment_open IN (0, 1)),
  require_enrollment_code INTEGER NOT NULL DEFAULT 0 CHECK (require_enrollment_code IN (0, 1)),
  auto_approve INTEGER NOT NULL DEFAULT 0 CHECK (auto_approve IN (0, 1)),
  allow_student_slides INTEGER NOT NULL DEFAULT 0 CHECK (allow_student_slides IN (0, 1)),
  enrollment_code_hmac TEXT,
  enrollment_code_hint TEXT,
  updated_at INTEGER NOT NULL,
  updated_by TEXT
);

INSERT OR IGNORE INTO lp_course_settings (
  settings_id, enrollment_open, require_enrollment_code, auto_approve, allow_student_slides, updated_at
) VALUES (1, 1, 0, 0, 0, unixepoch());

CREATE TABLE IF NOT EXISTS lp_course_state (
  user_id TEXT PRIMARY KEY REFERENCES lp_users(user_id) ON DELETE CASCADE,
  state_json TEXT NOT NULL CHECK (json_valid(state_json) AND length(CAST(state_json AS BLOB)) <= 524288),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS lp_submissions (
  submission_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES lp_users(user_id) ON DELETE CASCADE,
  chapter_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'chapter' CHECK (kind IN ('chapter', 'capstone', 'drill')),
  title TEXT NOT NULL,
  summary_json TEXT NOT NULL CHECK (json_valid(summary_json)),
  snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json) AND length(CAST(snapshot_json AS BLOB)) <= 262144),
  score_pct INTEGER,
  teacher_score INTEGER,
  teacher_feedback TEXT,
  graded_at INTEGER,
  graded_by TEXT,
  submitted_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lp_submissions_user ON lp_submissions (user_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_lp_submissions_chapter ON lp_submissions (chapter_id, submitted_at DESC);

CREATE TABLE IF NOT EXISTS lp_approval_audit (
  audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_id TEXT,
  note TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lp_audit_user ON lp_approval_audit (user_id, created_at DESC);
