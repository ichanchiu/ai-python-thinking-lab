// Public capabilities probe: GET /sync-capabilities
import { getCourseSettings, jsonResponse, requireDatabase, structuredLog } from "./_shared/auth.js";

export async function onRequestGet(context) {
  try {
    const db = requireDatabase(context.env);
    const settings = await getCourseSettings(db);
    const googleEnabled = Boolean(
      String(context.env.GOOGLE_CLIENT_ID || "").trim() &&
      String(context.env.GOOGLE_CLIENT_SECRET || "").trim(),
    );
    return jsonResponse({
      available: true,
      platform: "cloudflare-pages-d1",
      authentication: googleEnabled ? "google-and-password" : "password",
      googleEnabled,
      passwordEnabled: true,
      logoutMethod: "POST",
      enrollmentOpen: settings.enrollmentOpen,
      requireEnrollmentCode: settings.requireEnrollmentCode,
      autoApprove: settings.autoApprove,
      allowStudentSlides: settings.allowStudentSlides,
      endpoints: {
        googleStart: "/api/auth/google/start",
        login: "/api/auth/login",
        signup: "/api/auth/signup",
        logout: "/api/auth/logout",
        password: "/api/auth/password",
        session: "/api/session",
        register: "/api/register",
        submissions: "/api/submissions",
        teacherStatus: "/teacher/api/status",
      },
    });
  } catch (err) {
    structuredLog("error", "capabilities_error", {
      message: err instanceof Error ? err.message : String(err),
    });
    return jsonResponse({ available: false, googleEnabled: false, passwordEnabled: false }, 503);
  }
}
