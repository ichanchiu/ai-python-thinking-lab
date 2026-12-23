// Shared Cloud Shell & Account/Sync Client for learn-python.telearn.best
// Works seamlessly on Cloudflare Pages + D1, and degrades cleanly to local-only when opened statically.
(function (global) {
  "use strict";

  const SIGNOUT_BROADCAST_KEY = "telearn-lp-signout-v1";
  const RETURN_PATH_KEY = "telearn-lp-return-v1";

  let capabilities = {
    available: false,
    googleEnabled: false,
    passwordEnabled: false,
    enrollmentOpen: true,
    requireEnrollmentCode: false,
    autoApprove: false,
    allowStudentSlides: false,
  };

  let sessionData = {
    authenticated: false,
    user: null,
    accessStatus: "signin_required",
    isInstructor: false,
    state: null,
    revision: 0,
    updatedAt: null,
    submissions: [],
    settings: null,
  };

  let initPromise = null;
  let syncStatus = "idle"; // idle | syncing | synced | local | error
  const listeners = new Set();

  function emit() {
    for (const fn of listeners) {
      try {
        fn({ capabilities, session: sessionData, syncStatus });
      } catch (e) {
        console.error(e);
      }
    }
    updateHeader();
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg, ms = 3200) {
    let el = document.getElementById("lp-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "lp-toast";
      el.className = "lp-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("is-visible"), ms);
  }

  async function apiJson(url, options = {}) {
    const resp = await fetch(url, {
      credentials: "same-origin",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });
    let data = null;
    try {
      data = await resp.json();
    } catch {
      data = null;
    }
    if (!resp.ok) {
      const err = new Error(data?.message || `請求失敗 (${resp.status})`);
      err.status = resp.status;
      err.code = data?.error || "request_failed";
      err.data = data;
      throw err;
    }
    return data;
  }

  async function loadCapabilities() {
    try {
      const data = await apiJson("/sync-capabilities", { method: "GET" });
      if (data && data.available === true) {
        capabilities = { ...capabilities, ...data };
        return capabilities;
      }
    } catch {
      capabilities = { ...capabilities, available: false };
    }
    return capabilities;
  }

  async function loadSession() {
    if (!capabilities.available) {
      syncStatus = "local";
      return sessionData;
    }
    try {
      const data = await apiJson("/api/session", { method: "GET" });
      sessionData = {
        authenticated: Boolean(data?.authenticated),
        user: data?.user || null,
        accessStatus: data?.accessStatus || "signin_required",
        isInstructor: Boolean(data?.isInstructor),
        state: data?.state || null,
        revision: Number(data?.revision || 0),
        updatedAt: data?.updatedAt || null,
        submissions: Array.isArray(data?.submissions) ? data.submissions : [],
        settings: data?.settings || null,
      };
      syncStatus = sessionData.authenticated && sessionData.accessStatus === "approved" ? "synced" : "idle";
      return sessionData;
    } catch (e) {
      syncStatus = "error";
      return sessionData;
    }
  }

  async function init(force = false) {
    if (initPromise && !force) return initPromise;
    initPromise = (async () => {
      await loadCapabilities();
      await loadSession();
      emit();
      return { capabilities, session: sessionData };
    })();
    return initPromise;
  }

  async function saveCloudState(stateObj) {
    if (!capabilities.available || !sessionData.authenticated || sessionData.accessStatus !== "approved") {
      return { synced: false };
    }
    syncStatus = "syncing";
    emit();
    try {
      const res = await apiJson("/api/session", {
        method: "PUT",
        body: JSON.stringify({ state: stateObj, baseRevision: sessionData.revision }),
      });
      sessionData.state = stateObj;
      sessionData.revision = Number(res.revision || sessionData.revision + 1);
      sessionData.updatedAt = res.updatedAt || Math.floor(Date.now() / 1000);
      syncStatus = "synced";
      emit();
      return { synced: true, revision: sessionData.revision, updatedAt: sessionData.updatedAt };
    } catch (err) {
      syncStatus = "error";
      emit();
      throw err;
    }
  }

  async function patchCloudState(patchObj) {
    if (!capabilities.available || !sessionData.authenticated || sessionData.accessStatus !== "approved") {
      return { synced: false };
    }
    syncStatus = "syncing";
    emit();
    try {
      const res = await apiJson("/api/session", {
        method: "PUT",
        body: JSON.stringify({ patch: patchObj }),
      });
      sessionData.state = { ...(sessionData.state || {}), ...patchObj };
      sessionData.revision = Number(res.revision || sessionData.revision + 1);
      sessionData.updatedAt = res.updatedAt || Math.floor(Date.now() / 1000);
      syncStatus = "synced";
      emit();
      return { synced: true, revision: sessionData.revision, updatedAt: sessionData.updatedAt };
    } catch (err) {
      syncStatus = "error";
      emit();
      throw err;
    }
  }

  async function submitFormalWork(payload) {
    if (!capabilities.available || !sessionData.authenticated) {
      throw new Error("目前為本機離線模式，請在線上登入後再正式繳交。");
    }
    const res = await apiJson("/api/submissions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (res?.receipt) {
      sessionData.submissions = [res.receipt, ...(sessionData.submissions || [])];
      emit();
    }
    return res;
  }

  async function signOut() {
    try {
      if (capabilities.available) {
        await apiJson("/api/auth/logout", { method: "POST" });
      }
    } catch {
      // Best-effort clear even if network hiccups
    }
    try {
      localStorage.setItem(SIGNOUT_BROADCAST_KEY, String(Date.now()));
    } catch {}
    sessionData = {
      authenticated: false,
      user: null,
      accessStatus: "signin_required",
      isInstructor: false,
      state: null,
      revision: 0,
      updatedAt: null,
      submissions: [],
      settings: sessionData.settings,
    };
    syncStatus = "idle";
    emit();
    global.location.href = "/account?signedOut=1";
  }

  function startGoogleSignIn(intent = "login", returnPath = "") {
    const params = new URLSearchParams();
    if (intent) params.set("intent", intent);
    if (returnPath) params.set("return", returnPath);
    global.location.href = `/api/auth/google/start?${params.toString()}`;
  }

  // Cross-tab logout sync (just like investment_management)
  global.addEventListener("storage", (e) => {
    if (e.key === SIGNOUT_BROADCAST_KEY) {
      const page = document.body?.dataset?.page || "";
      if (page !== "account" && page !== "privacy") {
        global.location.href = "/account?signedOut=1";
      } else {
        init(true);
      }
    }
  });

  function renderHeader() {
    const host = document.getElementById("lp-shell-header");
    if (!host) return;
    const page = document.body?.dataset?.page || "";
    const u = sessionData.user;
    const approved = sessionData.authenticated && sessionData.accessStatus === "approved";
    const isInst = sessionData.isInstructor;

    const links = [];
    if (isInst || approved) {
      links.push({ href: "/course", label: "互動投影片", key: "course" });
      links.push({ href: "/studio", label: "創意作品工坊", key: "studio" });
      links.push({ href: "/lab", label: "Python 筆記本", key: "lab" });
      links.push({ href: "/assignments", label: "課後作業與 AI 協作", key: "assignments" });
      if (isInst) {
        links.push({ href: "/teacher/", label: "講師管理後台", key: "teacher", teacher: true });
      }
    } else if (sessionData.authenticated) {
      links.push({ href: "/register", label: "報到進度", key: "register" });
    }
    links.push({ href: "/account", label: u ? "我的帳號" : "登入 / 註冊", key: "account" });

    const syncLabel = !capabilities.available
      ? "本機模式"
      : !u
        ? "尚未登入"
        : syncStatus === "syncing"
          ? "雲端同步中..."
          : syncStatus === "synced"
            ? `${escapeHTML(u.displayName)} · 已同步`
            : syncStatus === "error"
              ? "同步異常"
              : `${escapeHTML(u.displayName)}`;

    const syncCls =
      syncStatus === "synced"
        ? "is-synced"
        : syncStatus === "syncing"
          ? "is-syncing"
          : syncStatus === "error"
            ? "is-error"
            : "";

    host.className = "lp-header";
    host.innerHTML = `
      <div class="lp-header-inner">
        <a class="lp-brand" href="${isInst || approved ? "/course" : "/account"}">
          <span class="lp-brand-mark">PY</span>
          <span class="lp-brand-text">
            <strong>Telearn 得能教育</strong>
            <small>從點子到作品 · 數位創造者與 AI 工坊</small>
          </span>
        </a>
        <nav class="lp-nav" aria-label="主導覽">
          ${links
            .map(
              (l) =>
                `<a href="${l.href}" class="${page === l.key ? "is-active" : ""} ${l.teacher ? "is-teacher" : ""}">${l.label}</a>`,
            )
            .join("")}
        </nav>
        <div class="lp-user-pill">
          <span class="lp-sync-chip ${syncCls}" title="雲端帳號與同步狀態">
            <span class="lp-sync-dot"></span>
            <span>${syncLabel}</span>
          </span>
          ${
            u
              ? `<button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="lp-shell-logout">登出</button>`
              : ""
          }
        </div>
      </div>
    `;

    const logoutBtn = document.getElementById("lp-shell-logout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        logoutBtn.disabled = true;
        signOut();
      });
    }
  }

  function updateHeader() {
    renderHeader();
  }

  function renderFooter() {
    const foot = document.getElementById("lp-shell-footer");
    if (!foot) return;
    foot.className = "lp-footer";
    foot.innerHTML = `
      <span>Telearn 得能教育 · learn-python.telearn.best · Cloudflare D1 雲端課程平台</span>
      <span><a href="/account">帳號中心</a> · <a href="/privacy">隱私權與資料保護</a></span>
    `;
  }

  global.LPShell = {
    init,
    getCapabilities: () => capabilities,
    getSession: () => sessionData,
    getSyncStatus: () => syncStatus,
    apiJson,
    saveCloudState,
    patchCloudState,
    submitFormalWork,
    signOut,
    startGoogleSignIn,
    toast,
    escapeHTML,
    RETURN_PATH_KEY,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    renderHeader,
    renderFooter,
  };

  document.addEventListener("DOMContentLoaded", () => {
    renderHeader();
    renderFooter();
    init();
  });
})(window);
