// Account Center Controller (account.html)
(function () {
  "use strict";

  const ERROR_MESSAGES = {
    signin_required: "請先登入課程帳號，再進入學習工作台。",
    instructor_signin_required: "此頁面為講師專屬後台，請先登入講師帳號。",
    instructor_required: "目前登入的是一般學生帳號，無權存取講師後台。",
    google_not_configured: "Google 登入金鑰尚未設定完成，請先改用一般帳號密碼登入。",
    google_cancelled: "已取消 Google 登入，您可以重新選擇登入方式。",
    oauth_state_mismatch: "登入驗證狀態已失效，請重新點擊登入。",
    oauth_expired: "Google 登入驗證逾時，請再試一次。",
    google_token_failed: "無法完成 Google 身分驗證，請稍後再試或檢查 Google OAuth 回呼網址設定。",
    google_unverified_email: "您的 Google 帳號 Email 尚未通過驗證，請改用已驗證帳號。",
    revoked: "此帳號的課程權限已被停用，請洽課程講師。",
    rejected: "此帳號的課程申請尚未通過核准，若有疑問請洽課程講師。",
    service_unavailable: "權限驗證服務暫時忙碌，請稍候重新整理。",
  };

  function $(id) {
    return document.getElementById(id);
  }

  function showBanner(text, kind = "info") {
    const el = $("account-banner");
    if (!el) return;
    if (!text) {
      el.hidden = true;
      return;
    }
    el.className = `lp-alert ${kind}`;
    el.textContent = text;
    el.hidden = false;
  }

  function showFormError(msg) {
    const el = $("form-error");
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      return;
    }
    el.textContent = msg;
    el.hidden = false;
  }

  function summarizeState(state) {
    const s = state && typeof state === "object" ? state : {};
    const checks = s.checks || s.reading || {};
    const labs = s.labs || s.drills || {};
    const readingCorrect = Object.values(checks).filter((r) => r && (r.correct || r.ok)).length;
    const bebrasDone = Object.values(s.bebras || {}).filter(
      (b) => b && (b.selected !== undefined || b.pick !== undefined || (b.note && String(b.note).trim())),
    ).length;
    const drillsPassed = Object.values(labs).filter((d) => d && d.passed).length;
    const mastery = Number.isFinite(Number(s.overallPct)) ? Math.round(Number(s.overallPct)) : 0;
    return { readingCorrect, bebrasDone, drillsPassed, mastery };
  }

  function render({ capabilities, session }) {
    const user = session.user;
    const isInst = session.isInstructor;
    const approved = session.authenticated && session.accessStatus === "approved";

    // Google button availability
    const googleEnabled = Boolean(capabilities.googleEnabled);
    $("google-config-note").hidden = googleEnabled || !capabilities.available;
    $("btn-google-signin").disabled = !googleEnabled;
    $("btn-instructor-google").disabled = !googleEnabled;

    // Enrollment code field visibility
    $("signup-code-wrap").hidden = !capabilities.requireEnrollmentCode;
    $("signup-approval-hint").textContent = capabilities.autoApprove
      ? "目前已開啟自動核准，註冊完成即可直接進入課程與雲端同步！"
      : "送出後將建立專屬雲端學習紀錄，待講師審核核准即可進入完整課程。";

    if (!capabilities.enrollmentOpen) {
      $("btn-signup-submit").disabled = true;
      $("signup-approval-hint").textContent = "目前暫停開放自行註冊，請由講師建立帳號或等候開放。";
    }

    // Identity card
    if (user) {
      const initials = (user.displayName || "PY").trim().slice(0, 2).toUpperCase();
      $("identity-avatar").textContent = initials;
      $("identity-avatar").className = `lp-avatar ${isInst ? "instructor" : ""}`;
      $("identity-role-label").textContent = isInst ? "COURSE INSTRUCTOR" : "COURSE LEARNER";
      $("identity-name").textContent = user.displayName;
      $("identity-email").textContent = user.username ? `${user.username} (${user.email})` : user.email;
    } else {
      $("identity-avatar").textContent = "PY";
      $("identity-avatar").className = "lp-avatar";
      $("identity-role-label").textContent = "COURSE IDENTITY";
      $("identity-name").textContent = "尚未登入";
      $("identity-email").textContent = "請使用 Google 帳號或課程帳號密碼登入";
    }

    // Toggle panels
    $("auth-panels").hidden = Boolean(user);
    $("status-bar").hidden = !user && capabilities.available;
    $("signed-in-summary").hidden = !approved;
    $("instructor-entry").hidden = Boolean(isInst);

    if (!capabilities.available) {
      $("status-bar").hidden = false;
      $("status-title").textContent = "目前為本機靜態預覽模式";
      $("status-copy").textContent = "尚未連接 Cloudflare D1 後端，所有練習進度將儲存在此瀏覽器本機。";
      $("btn-enter-course").hidden = false;
      $("btn-enter-hw").hidden = false;
      return;
    }

    if (user) {
      $("btn-signout").hidden = false;
      $("btn-enter-teacher").hidden = !isInst;
      $("btn-enter-course").hidden = !approved;
      $("btn-enter-hw").hidden = !approved;
      $("btn-go-register").hidden = approved || isInst;
      $("btn-recheck").hidden = approved || isInst;

      if (isInst) {
        $("status-title").textContent = "已以課程講師身分登入";
        $("status-copy").textContent = "你可以直接進入課程地圖瀏覽與投影所有互動投影片，或前往「講師管理後台」管理學員與批閱作業。";
      } else if (approved) {
        $("status-title").textContent = "課程權限已核准 · 雲端同步已啟用";
        $("status-copy").textContent = `目前雲端紀錄版本 Rev.${session.revision || 0}，所有投影片練習與作業草稿皆自動備份至 Cloudflare D1。`;
      } else if (session.accessStatus === "registration_required") {
        $("status-title").textContent = "尚未完成學生報到資料";
        $("status-copy").textContent = "請前往報到頁面填寫顯示姓名與班級代號，送出後即可等待講師審核。";
      } else if (session.accessStatus === "pending_approval") {
        $("status-title").textContent = "等待講師審核中";
        $("status-copy").textContent = "你的報到資料已送出，講師核准後點「重新檢查狀態」即可立即進入課程！";
      } else {
        $("status-title").textContent = "目前無法進入課程";
        $("status-copy").textContent = user.approvalNote || "你的申請尚未核准或權限已停用，請洽講師確認。";
      }

      // Stats summary (zero hardcoded chapter/question limits!)
      const stats = summarizeState(session.state);
      $("stat-mastery").textContent = `${stats.mastery}%`;
      $("stat-reading").textContent = `${stats.readingCorrect} 題`;
      $("stat-bebras").textContent = `${stats.bebrasDone} 題`;
      $("stat-drills").textContent = `${stats.drillsPassed} 關`;
      $("stat-subs").textContent = `課後作業收據 ${(session.submissions || []).length} 筆`;

      $("current-pw-wrap").hidden = !user.hasPassword;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const returnTo = params.get("return") || "";
    if (returnTo) {
      try { sessionStorage.setItem(LPShell.RETURN_PATH_KEY, returnTo); } catch {}
    }

    if (params.get("signedOut") === "1") {
      showBanner("您已安全登出課程帳號。", "success");
    } else if (params.get("error")) {
      showBanner(ERROR_MESSAGES[params.get("error")] || "登入過程發生錯誤，請再試一次。", "error");
    } else if (params.get("access")) {
      showBanner(ERROR_MESSAGES[params.get("access")] || "請先登入或完成報到。", "info");
    }

    // Tabs
    const tabLogin = $("tab-login");
    const tabSignup = $("tab-signup");
    const loginForm = $("login-form");
    const signupForm = $("signup-form");

    function switchTab(mode) {
      showFormError("");
      const isLogin = mode === "login";
      tabLogin.classList.toggle("is-active", isLogin);
      tabLogin.setAttribute("aria-selected", String(isLogin));
      tabSignup.classList.toggle("is-active", !isLogin);
      tabSignup.setAttribute("aria-selected", String(!isLogin));
      loginForm.hidden = !isLogin;
      signupForm.hidden = isLogin;
    }

    tabLogin.addEventListener("click", () => switchTab("login"));
    tabSignup.addEventListener("click", () => switchTab("signup"));

    // Google buttons (both land on unified /course unless explicit returnTo was given!)
    $("btn-google-signin").addEventListener("click", () => {
      LPShell.startGoogleSignIn("login", returnTo || "/course");
    });
    $("btn-instructor-google").addEventListener("click", () => {
      LPShell.startGoogleSignIn("login", "/course");
    });
    $("btn-instructor-pw-focus").addEventListener("click", () => {
      switchTab("login");
      $("login-identifier").focus();
      $("login-identifier").placeholder = "請輸入講師授權 Email（例如 ichanchiu@gmail.com）";
      window.scrollTo({ top: 180, behavior: "smooth" });
    });

    // Password Login Submit
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showFormError("");
      const identifier = $("login-identifier").value.trim();
      const password = $("login-password").value;
      if (!identifier || !password) {
        showFormError("請輸入帳號／Email 與密碼。");
        return;
      }
      const btn = $("btn-login-submit");
      btn.disabled = true;
      btn.textContent = "登入驗證中...";
      try {
        let savedReturn = returnTo;
        try { savedReturn = savedReturn || sessionStorage.getItem(LPShell.RETURN_PATH_KEY) || ""; } catch {}
        const res = await LPShell.apiJson("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ identifier, password, returnTo: savedReturn }),
        });
        try { sessionStorage.removeItem(LPShell.RETURN_PATH_KEY); } catch {}
        window.location.href = res.nextUrl || "/student.html";
      } catch (err) {
        showFormError(err.message || "登入失敗，請檢查帳號與密碼。");
        btn.disabled = false;
        btn.textContent = "登入課程平台";
      }
    });

    // Password Signup Submit
    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      showFormError("");
      const displayName = $("signup-name").value.trim();
      const studentId = $("signup-sid").value.trim();
      const identifier = $("signup-identifier").value.trim();
      const password = $("signup-password").value;
      const password2 = $("signup-password2").value;
      const enrollmentCode = $("signup-code").value.trim();

      if (!displayName || !identifier) {
        showFormError("請填寫顯示姓名與登入帳號／Email。");
        return;
      }
      if (password.length < 8) {
        showFormError("密碼長度至少需要 8 個字元。");
        return;
      }
      if (password !== password2) {
        showFormError("兩次輸入的密碼不一致，請重新確認。");
        return;
      }

      const btn = $("btn-signup-submit");
      btn.disabled = true;
      btn.textContent = "建立帳號中...";
      try {
        const res = await LPShell.apiJson("/api/auth/signup", {
          method: "POST",
          body: JSON.stringify({
            displayName,
            studentId,
            email: identifier.includes("@") ? identifier : undefined,
            username: identifier.includes("@") ? undefined : identifier,
            password,
            enrollmentCode,
          }),
        });
        window.location.href = res.nextUrl || "/register.html";
      } catch (err) {
        showFormError(err.message || "註冊失敗，請檢查欄位後再試。");
        btn.disabled = false;
        btn.textContent = "建立學生帳號並報到";
      }
    });

    // Change Password
    $("change-pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = $("pw-msg");
      msg.textContent = "";
      msg.style.color = "var(--lp-mint)";
      const currentPassword = $("current-pw").value;
      const newPassword = $("new-pw").value;
      if (newPassword.length < 8) {
        msg.style.color = "var(--lp-coral)";
        msg.textContent = "新密碼至少需要 8 個字元。";
        return;
      }
      try {
        const res = await LPShell.apiJson("/api/auth/password", {
          method: "POST",
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        $("current-pw").value = "";
        $("new-pw").value = "";
        msg.textContent = res.message || "密碼已更新。";
        LPShell.init(true);
      } catch (err) {
        msg.style.color = "var(--lp-coral)";
        msg.textContent = err.message || "密碼更新失敗。";
      }
    });

    $("btn-recheck").addEventListener("click", async () => {
      $("btn-recheck").disabled = true;
      await LPShell.init(true);
      $("btn-recheck").disabled = false;
      const s = LPShell.getSession();
      if (s.accessStatus === "approved") {
        LPShell.toast("帳號已通過核准，歡迎進入課程！");
      } else {
        LPShell.toast("目前仍在等待講師核准中。");
      }
    });

    $("btn-signout").addEventListener("click", () => LPShell.signOut());

    LPShell.subscribe(render);
    LPShell.init().then(() => render({ capabilities: LPShell.getCapabilities(), session: LPShell.getSession() }));
  });
})();
