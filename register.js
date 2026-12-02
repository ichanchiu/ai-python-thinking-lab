// 4-Step Student Registration Controller (register.html)
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);

  function setStepState(activeStep) {
    for (let i = 1; i <= 4; i++) {
      const el = $(`step-${i}`);
      if (!el) continue;
      el.classList.toggle("is-done", i < activeStep);
      el.classList.toggle("is-active", i === activeStep);
    }
  }

  function showOnly(panelId) {
    for (const id of ["reg-loading", "reg-signin", "reg-form", "reg-pending", "reg-approved", "reg-blocked"]) {
      const el = $(id);
      if (el) el.hidden = id !== panelId;
    }
  }

  function render({ capabilities, session }) {
    const user = session.user;
    $("reg-google-btn").disabled = !capabilities.googleEnabled;
    $("reg-code-wrap").hidden = !capabilities.requireEnrollmentCode;

    if (!user) {
      setStepState(1);
      showOnly("reg-signin");
      return;
    }
    if (session.isInstructor) {
      setStepState(4);
      $("reg-enter-btn").href = "/teacher/index.html";
      $("reg-enter-btn").textContent = "進入講師主控台";
      showOnly("reg-approved");
      return;
    }

    const access = session.accessStatus;
    if (access === "registration_required") {
      setStepState(2);
      $("reg-verified-email").textContent = user.email;
      if (!$("reg-name").value && user.displayName) $("reg-name").value = user.displayName;
      showOnly("reg-form");
    } else if (access === "pending_approval") {
      setStepState(3);
      $("reg-pending-name").textContent = user.displayName;
      $("reg-pending-email").textContent = user.username || user.email;
      showOnly("reg-pending");
    } else if (access === "approved") {
      setStepState(4);
      showOnly("reg-approved");
    } else {
      setStepState(3);
      $("reg-blocked-title").textContent = access === "revoked" ? "課程權限已停用" : "申請尚未通過核准";
      $("reg-blocked-copy").textContent = user.approvalNote || "若有疑問，請直接與課程講師聯繫。";
      showOnly("reg-blocked");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("reg-google-btn").addEventListener("click", () => {
      LPShell.startGoogleSignIn("login", "/register.html");
    });

    $("reg-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = $("reg-error");
      errEl.hidden = true;
      const displayName = $("reg-name").value.trim();
      const studentId = $("reg-sid").value.trim();
      const enrollmentCode = $("reg-code").value.trim();
      if (!displayName) {
        errEl.textContent = "請填寫你的顯示姓名。";
        errEl.hidden = false;
        return;
      }
      const btn = $("reg-submit-btn");
      btn.disabled = true;
      btn.textContent = "送出中...";
      try {
        await LPShell.apiJson("/api/register", {
          method: "POST",
          body: JSON.stringify({ displayName, studentId, enrollmentCode }),
        });
        await LPShell.init(true);
        LPShell.toast("報到資料已送出！");
      } catch (err) {
        errEl.textContent = err.message || "送出失敗，請檢查欄位後再試。";
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = "送出報到申請";
      }
    });

    $("reg-check-btn").addEventListener("click", async () => {
      const btn = $("reg-check-btn");
      btn.disabled = true;
      btn.textContent = "檢查中...";
      await LPShell.init(true);
      btn.disabled = false;
      btn.textContent = "重新檢查審核狀態";
      if (LPShell.getSession().accessStatus === "approved") {
        LPShell.toast("恭喜！帳號已核准開通！");
      } else {
        LPShell.toast("仍在等候講師核准。");
      }
    });

    $("reg-logout-btn").addEventListener("click", () => LPShell.signOut());
    $("reg-blocked-logout").addEventListener("click", () => LPShell.signOut());

    LPShell.subscribe(render);
    LPShell.init().then(() => render({ capabilities: LPShell.getCapabilities(), session: LPShell.getSession() }));
  });
})();
