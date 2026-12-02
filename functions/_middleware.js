// Fail-closed edge authorization middleware for learn-python.telearn.best
// Mirrors ichan.tw/investment_management security boundary on Cloudflare Pages Functions.

import {
  courseAccessStatus,
  getCourseSettings,
  getOptionalSessionUser,
  isInstructorUser,
  jsonResponse,
  requireDatabase,
  structuredLog,
} from "./_shared/auth.js";

const PUBLIC_PAGES = new Set([
  "/account",
  "/account.html",
  "/login",
  "/register",
  "/register.html",
  "/privacy",
  "/privacy.html",
  "/sync-capabilities",
]);

const PUBLIC_ASSETS = new Set([
  "/platform.css",
  "/course-shell.js",
  "/account.js",
  "/register.js",
  "/favicon.ico",
  "/robots.txt",
]);

function normalizePath(request) {
  const decoded = decodeURIComponent(new URL(request.url).pathname);
  if (decoded.includes("%") || decoded.includes("\\")) throw new URIError("Ambiguous path");
  const pathname = new URL(decoded, new URL(request.url).origin).pathname;
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

function wantsHtml(request) {
  return (
    (request.method === "GET" || request.method === "HEAD") &&
    String(request.headers.get("Accept") || "").includes("text/html")
  );
}

function redirectTo(request, pathname, params = {}) {
  const origin = new URL(request.url).origin;
  const target = new URL(pathname, origin);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") target.searchParams.set(k, String(v));
  }
  return new Response(null, {
    status: 303,
    headers: {
      Location: target.toString(),
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, noarchive",
    },
  });
}

function withPrivateHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Robots-Tag", "noindex, noarchive");
  const vary = headers.get("Vary") || "";
  if (!vary.split(",").some((v) => v.trim().toLowerCase() === "cookie")) {
    headers.set("Vary", vary ? `${vary}, Cookie` : "Cookie");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function onRequest(context) {
  let pathname;
  try {
    pathname = normalizePath(context.request);
  } catch {
    return new Response("Invalid path", { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  // Friendly /login alias -> /account.html
  if (pathname === "/login") {
    return redirectTo(context.request, "/account.html");
  }

  // API endpoints authenticate themselves explicitly
  if (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/teacher/api" ||
    pathname.startsWith("/teacher/api/")
  ) {
    return context.next();
  }

  // Public pages & onboarding assets
  if (PUBLIC_PAGES.has(pathname) || PUBLIC_ASSETS.has(pathname) || pathname.startsWith("/assets/")) {
    const res = await context.next();
    if (PUBLIC_PAGES.has(pathname)) {
      const headers = new Headers(res.headers);
      headers.set("Cache-Control", "private, no-store");
      headers.set("X-Robots-Tag", "noindex, noarchive");
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    }
    return res;
  }

  // Static/HTML routes only allow GET/HEAD
  if (context.request.method !== "GET" && context.request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" },
    });
  }

  try {
    const db = requireDatabase(context.env);
    const user = await getOptionalSessionUser(context.request, db, { touch: true });
    const access = courseAccessStatus(user);
    const isInstructor = isInstructorUser(user, context.env);

    // Root entry smart redirect
    if (pathname === "/") {
      if (!user) return redirectTo(context.request, "/account");
      if (isInstructor) return redirectTo(context.request, "/teacher/");
      if (access === "approved") return redirectTo(context.request, "/student");
      if (access === "registration_required" || access === "pending_approval") {
        return redirectTo(context.request, "/register");
      }
      return redirectTo(context.request, "/account", { access });
    }

    // Instructor-only area: /teacher/*
    if (pathname === "/teacher" || pathname.startsWith("/teacher/")) {
      if (!user) {
        if (wantsHtml(context.request)) {
          return redirectTo(context.request, "/account", {
            access: "instructor_signin_required",
            return: "/teacher/",
          });
        }
        return jsonResponse({ error: "unauthenticated", message: "請先登入講師帳號。" }, 401);
      }
      if (!isInstructor) {
        if (wantsHtml(context.request)) {
          return redirectTo(context.request, "/account", { access: "instructor_required" });
        }
        return jsonResponse({ error: "instructor_required", message: "僅限課程講師存取。" }, 403);
      }
      // /teacher/deck.html -> /deck (clean root URL so ./assets/ resolve cleanly without Pretty-URL loops)
      if (pathname === "/teacher/deck.html" || pathname === "/teacher/deck") {
        return redirectTo(context.request, "/deck");
      }
      // Serve /teacher/ directly (Cloudflare Pages serves teacher/index.html cleanly without 308 loop)
      if (pathname === "/teacher") {
        const teacherIndex = await context.env.ASSETS.fetch(
          new Request(new URL("/teacher/", context.request.url).toString(), { method: context.request.method, headers: context.request.headers }),
        );
        return withPrivateHeaders(teacherIndex);
      }
      const res = await context.next();
      return withPrivateHeaders(res);
    }

    // Instructor 54-slide deck (/deck, /deck.html, /index.html):
    // Instructor always allowed; approved students only if allowStudentSlides is enabled
    if (pathname === "/deck" || pathname === "/deck.html" || pathname === "/index.html") {
      if (!user) {
        if (wantsHtml(context.request)) {
          return redirectTo(context.request, "/account", {
            access: "signin_required",
            return: "/deck",
          });
        }
        return jsonResponse({ error: "unauthenticated" }, 401);
      }
      if (!isInstructor) {
        const settings = await getCourseSettings(db);
        if (access !== "approved") {
          return redirectTo(context.request, "/register");
        }
        if (!settings.allowStudentSlides) {
          return redirectTo(context.request, "/student", { notice: "slides_instructor_only" });
        }
      }
      // Fetch root "/" from ASSETS so Cloudflare Pages returns index.html with 200 OK (avoiding /index.html -> / 308 loop!)
      const deckAsset = await context.env.ASSETS.fetch(
        new Request(new URL("/", context.request.url).toString(), { method: context.request.method, headers: context.request.headers }),
      );
      return withPrivateHeaders(deckAsset);
    }

    // All remaining course pages & JS assets (/student, /handouts, /curriculum.js, /practice_bank.js, etc.)
    if (!user) {
      if (wantsHtml(context.request)) {
        const reqUrl = new URL(context.request.url);
        return redirectTo(context.request, "/account", {
          access: "signin_required",
          return: `${reqUrl.pathname}${reqUrl.search}`,
        });
      }
      return jsonResponse({ error: "unauthenticated", message: "請先登入課程帳號。" }, 401);
    }

    if (access !== "approved") {
      if (wantsHtml(context.request)) {
        if (access === "registration_required" || access === "pending_approval") {
          return redirectTo(context.request, "/register");
        }
        return redirectTo(context.request, "/account", { access });
      }
      return jsonResponse({ error: access, message: "帳號尚未核准進入課程。" }, 403);
    }

    const res = await context.next();
    return withPrivateHeaders(res);
  } catch (err) {
    structuredLog("error", "middleware_failure", {
      path: pathname,
      message: err instanceof Error ? err.message : String(err),
    });
    if (wantsHtml(context.request)) {
      return redirectTo(context.request, "/account.html", { access: "service_unavailable" });
    }
    return jsonResponse({ error: "service_unavailable", message: "權限驗證服務暫時無法使用。" }, 503);
  }
}
