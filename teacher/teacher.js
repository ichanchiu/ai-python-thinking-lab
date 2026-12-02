// Instructor Console Controller (teacher/index.html)
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => (window.LPShell ? window.LPShell.escapeHTML(s) : String(s ?? ""));

  const CH_LABELS = {
    ch1: "Ch1 演算法拆解",
    ch2: "Ch2 變數設值",
    ch3: "Ch3 布林流程圖",
    ch4: "Ch4 迴圈與物理",
    ch5: "Ch5 陣列與字典",
    ch6: "Ch6 除錯排搜",
    ch7: "Ch7 函式審查",
  };

  let rosterCache = [];
  let activeStudentId = null;
  let pulseTimer = null;

  function fmtTime(unixSec) {
    if (!unixSec) return "—";
    try {
      return new Date(Number(unixSec) * 1000).toLocaleString("zh-TW", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  }

  function showAlert(msg) {
    const el = $("teacher-alert");
    if (!el) return;
    if (!msg) { el.hidden = true; return; }
    el.textContent = msg;
    el.hidden = false;
  }

  async function loadStatus() {
    const data = await LPShell.apiJson("/teacher/api/status");
    const inst = data.instructor;
    if (inst) {
      $("t-avatar").textContent = (inst.displayName || "IC").trim().slice(0, 2).toUpperCase();
      $("t-name").textContent = inst.displayName || "課程講師";
      $("t-email").textContent = `${inst.email} (${inst.authProvider === "both" ? "Google + 密碼" : inst.authProvider === "google" ? "Google 登入" : "密碼登入"})`;
      $("t-updated").textContent = `更新時間：${new Date().toLocaleTimeString("zh-TW")}`;
    }

    const c = data.counts || {};
    $("kpi-pending").textContent = String(c.pending ?? 0);
    $("kpi-approved").textContent = String(c.approved ?? 0);
    $("kpi-active").textContent = String(c.activeWeek ?? 0);
    $("kpi-subs").textContent = String(c.submissionsTotal ?? 0);
    $("queue-count-badge").textContent = `${c.pending ?? 0} 待審核`;
    $("needs-attention-badge").textContent = `需關注：${c.needsAttention ?? 0}`;

    // Cohort heatmap
    const avg = data.cohort?.avgMastery ?? 0;
    $("cohort-ring").style.setProperty("--pct", String(avg));
    $("cohort-avg-text").textContent = `${avg}%`;
    const heat = data.cohort?.chapterHeatmap || [];
    $("chapter-heatmap").innerHTML = heat
      .map(
        (h) => `<div class="t-heat-row">
          <span>${CH_LABELS[h.chapterId] || h.chapterId}</span>
          <div class="t-bar-track"><div class="t-bar-fill" style="width:${h.avgPct}%;"></div></div>
          <span style="text-align:right;color:var(--lp-plum);">${h.avgPct}%</span>
        </div>`,
      )
      .join("");

    // Settings
    const s = data.settings || {};
    $("set-enrollment-open").checked = Boolean(s.enrollmentOpen);
    $("set-require-code").checked = Boolean(s.requireEnrollmentCode);
    $("set-auto-approve").checked = Boolean(s.autoApprove);
    $("set-allow-slides").checked = Boolean(s.allowStudentSlides);
    $("code-hint-text").textContent = s.enrollmentCodeConfigured
      ? `已設定（尾碼：••••${s.enrollmentCodeHint || ""}）`
      : "尚未設定課程代碼";
  }

  async function loadRoster() {
    const data = await LPShell.apiJson("/teacher/api/roster");
    rosterCache = data.roster || [];
    renderApprovalQueue();
    renderRosterTable();
  }

  function renderApprovalQueue() {
    const pending = rosterCache.filter((u) => u.approvalStatus === "pending" || u.registrationStatus === "pending");
    const box = $("approval-queue-list");
    if (!pending.length) {
      box.innerHTML = `<div class="t-empty">目前沒有待審核的新申請。</div>`;
      return;
    }
    box.innerHTML = pending
      .map(
        (u) => `<div class="t-queue-item">
          <div>
            <strong>${esc(u.displayName)} ${u.studentId ? `<span class="lp-badge password">${esc(u.studentId)}</span>` : ""}</strong>
            <small>${esc(u.username || u.email)} · ${u.authProvider === "google" ? "Google 登入" : "一般帳密"} · 註冊於 ${fmtTime(u.createdAt)}</small>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="lp-btn lp-btn-mint lp-btn-sm" data-decide="approve" data-uid="${esc(u.userId)}">核准進入</button>
            <button type="button" class="lp-btn lp-btn-danger lp-btn-sm" data-decide="reject" data-uid="${esc(u.userId)}">婉拒</button>
          </div>
        </div>`,
      )
      .join("");

    box.querySelectorAll("[data-decide]").forEach((btn) => {
      btn.addEventListener("click", () => handleDecision(btn.dataset.uid, btn.dataset.decide));
    });
  }

  function statusBadge(u) {
    if (u.approvalStatus === "approved" && u.registrationStatus === "active") {
      return `<span class="lp-badge approved">已核准</span>`;
    }
    if (u.approvalStatus === "revoked" || u.registrationStatus === "revoked") {
      return `<span class="lp-badge revoked">已停權</span>`;
    }
    if (u.approvalStatus === "rejected") {
      return `<span class="lp-badge rejected">已婉拒</span>`;
    }
    return `<span class="lp-badge pending">待審核</span>`;
  }

  function renderRosterTable() {
    const q = ($("roster-search").value || "").trim().toLowerCase();
    const filter = $("roster-filter").value;
    const filtered = rosterCache.filter((u) => {
      if (filter !== "all") {
        if (filter === "pending" && !(u.approvalStatus === "pending" || u.registrationStatus === "pending")) return false;
        if (filter !== "pending" && u.approvalStatus !== filter) return false;
      }
      if (q) {
        const hay = `${u.displayName} ${u.email} ${u.username || ""} ${u.studentId || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const tbody = $("roster-tbody");
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--lp-ink-muted);padding:24px;">目前沒有符合條件的學員。</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((u) => {
        const p = u.progress || {};
        return `<tr>
          <td>
            <strong>${esc(u.displayName)}</strong>
            ${u.studentId ? `<div style="font-size:11.5px;color:var(--lp-ink-muted);">${esc(u.studentId)}</div>` : ""}
          </td>
          <td>
            <div style="font-family:var(--lp-mono);font-size:12px;">${esc(u.username || u.email)}</div>
            <span class="lp-badge ${u.authProvider === "google" ? "google" : "password"}" style="margin-top:3px;">${esc(u.authProvider)}</span>
          </td>
          <td>${statusBadge(u)}</td>
          <td><strong style="color:var(--lp-plum);font-size:15px;">${p.masteryPct ?? 0}%</strong></td>
          <td style="font-family:var(--lp-mono);font-size:12px;">
            讀 ${p.readingCorrect ?? 0}/32 · B ${p.bebrasDone ?? 0}/7 · 碼 ${p.drillsPassed ?? 0}/31
          </td>
          <td><strong>${u.submissionCount ?? 0}</strong> 筆</td>
          <td style="font-size:12px;color:var(--lp-ink-soft);">${fmtTime(u.stateUpdatedAt || u.lastSeenAt)}</td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" data-inspect="${esc(u.userId)}">檢視詳情</button>
              ${
                u.approvalStatus !== "approved"
                  ? `<button type="button" class="lp-btn lp-btn-mint lp-btn-sm" data-decide="approve" data-uid="${esc(u.userId)}">核准</button>`
                  : `<button type="button" class="lp-btn lp-btn-danger lp-btn-sm" data-decide="revoke" data-uid="${esc(u.userId)}">停權</button>`
              }
            </div>
          </td>
        </tr>`;
      })
      .join("");

    tbody.querySelectorAll("[data-inspect]").forEach((b) =>
      b.addEventListener("click", () => inspectStudent(b.dataset.inspect)),
    );
    tbody.querySelectorAll("[data-decide]").forEach((b) =>
      b.addEventListener("click", () => handleDecision(b.dataset.uid, b.dataset.decide)),
    );
  }

  async function handleDecision(userId, action) {
    const labelMap = { approve: "核准", reject: "婉拒", revoke: "停權" };
    let note = "";
    if (action === "reject" || action === "revoke") {
      const input = window.prompt(`請輸入${labelMap[action]}備註（可留白）：`);
      if (input === null) return;
      note = input.trim();
    }
    try {
      await LPShell.apiJson(`/teacher/api/students/${encodeURIComponent(userId)}/${action}`, {
        method: "POST",
        body: JSON.stringify({ note }),
      });
      LPShell.toast(`已${labelMap[action]}該學員權限。`);
      await refreshDashboard();
      if (activeStudentId === userId) await inspectStudent(userId);
    } catch (err) {
      LPShell.toast("操作失敗：" + err.message);
    }
  }

  async function loadPulse() {
    const ch = $("pulse-chapter").value;
    try {
      const data = await LPShell.apiJson(`/teacher/api/pulse?chapter=${encodeURIComponent(ch)}`);
      $("pulse-meta").textContent =
        `${CH_LABELS[ch] || ch} ｜ 已同步學員 ${data.syncedCount} / ${data.totalApproved} 人 ｜ 本章平均精熟度 ${data.avgChapterPct}% ｜ 更新於 ${new Date().toLocaleTimeString("zh-TW")}`;

      const renderList = (items, okKey, emptyMsg) => {
        if (!items || !items.length) return `<p style="margin:0;font-size:12.5px;color:var(--lp-ink-muted);">${emptyMsg}</p>`;
        return items
          .map((it) => {
            const ok = it[okKey] || 0;
            const pct = it.attempted ? Math.round((ok / it.attempted) * 100) : 0;
            return `<div class="t-pulse-row">
              <span style="font-family:var(--lp-mono);font-weight:700;">${esc(it.id)}</span>
              <span>${ok} / ${it.attempted} (${pct}%)</span>
            </div>`;
          })
          .join("");
      };

      $("pulse-grid").innerHTML = `
        <div class="t-pulse-col">
          <h3>程式碼識讀答對率</h3>
          ${renderList(data.reading, "correct", "尚無此章節識讀作答紀錄")}
        </div>
        <div class="t-pulse-col">
          <h3>Bebras 運算思考</h3>
          ${renderList(data.bebras, "correct", "尚無此章節 Bebras 紀錄")}
        </div>
        <div class="t-pulse-col">
          <h3>Python 實作通關數</h3>
          ${renderList(data.drills, "passed", "尚無此章節 Python 實作紀錄")}
        </div>
      `;
    } catch (err) {
      $("pulse-meta").textContent = "讀取課堂即時脈動失敗：" + err.message;
    }
  }

  async function inspectStudent(userId) {
    activeStudentId = userId;
    const panel = $("student-inspector");
    panel.hidden = false;
    $("insp-body").innerHTML = `<p style="color:var(--lp-ink-soft);">載入學員雲端詳情中...</p>`;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });

    try {
      const data = await LPShell.apiJson(`/teacher/api/students/${encodeURIComponent(userId)}`);
      const st = data.student;
      const p = data.progress || {};
      const state = data.state || {};
      $("insp-title").textContent = `${st.displayName}${st.studentId ? ` (${st.studentId})` : ""}`;
      $("insp-sub").textContent = `${st.username || st.email} ｜ 總精熟度 ${p.masteryPct}% ｜ 識讀 ${p.readingCorrect}/32 ｜ Bebras ${p.bebrasDone}/7 ｜ 實作 ${p.drillsPassed}/31`;

      // Submissions with grading form
      const subsHtml = (data.submissions || []).length
        ? data.submissions
            .map(
              (sub) => `<div style="padding:12px 14px;border-radius:12px;background:#fff;border:1px solid var(--lp-border);margin-bottom:10px;">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                  <strong>${esc(sub.title)}</strong>
                  <span style="font-family:var(--lp-mono);font-size:12px;color:var(--lp-plum);font-weight:800;">${esc(sub.submissionId)} · ${fmtTime(sub.submittedAt)}</span>
                </div>
                <div style="font-size:12.5px;color:var(--lp-ink-soft);margin-top:4px;">
                  自動精熟度：<strong>${sub.scorePct ?? 0}%</strong>
                  ${sub.summary?.note ? ` ｜ 學生備註：${esc(sub.summary.note)}` : ""}
                </div>
                <form class="grade-sub-form" data-subid="${esc(sub.submissionId)}" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center;">
                  <input type="number" min="0" max="100" name="score" value="${sub.teacherScore ?? ""}" placeholder="分數(0-100)" style="width:105px;padding:6px 9px;border-radius:8px;border:1px solid var(--lp-border-strong);font-size:12.5px;">
                  <input type="text" name="feedback" value="${esc(sub.teacherFeedback || "")}" placeholder="填寫給學生的批閱評語..." style="flex:1;min-width:200px;padding:6px 10px;border-radius:8px;border:1px solid var(--lp-border-strong);font-size:12.5px;">
                  <button type="submit" class="lp-btn lp-btn-plum lp-btn-sm">儲存評語</button>
                </form>
              </div>`,
            )
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚無正式章節繳交紀錄。</p>`;

      // Code drills saved
      const drillEntries = Object.entries(state.drills || {}).filter(([, rec]) => rec && rec.code);
      const drillsHtml = drillEntries.length
        ? drillEntries
            .slice(0, 12)
            .map(
              ([dk, rec]) => `<div style="margin-bottom:10px;">
                <span class="lp-badge ${rec.passed ? "approved" : "pending"}">${esc(dk)} · ${rec.passed ? "PASS" : "草稿"} (嘗試 ${rec.attempts || 0} 次)</span>
                <pre class="t-code-pre">${esc(rec.code)}</pre>
              </div>`,
            )
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚無 Python 程式碼草稿。</p>`;

      // Bebras notes
      const noteEntries = Object.entries(state.bebras || {}).filter(([, rec]) => rec && rec.note && rec.note.trim());
      const notesHtml = noteEntries.length
        ? noteEntries
            .map(
              ([bk, rec]) => `<div style="padding:9px 12px;border-radius:10px;background:#fff;border:1px solid var(--lp-border);margin-bottom:8px;font-size:13px;">
                <strong>${esc(bk)} (${rec.correct ? "答對" : "思考中"})：</strong>${esc(rec.note)}
              </div>`,
            )
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚未填寫 Bebras 思路筆記。</p>`;

      $("insp-body").innerHTML = `
        <div class="t-grid-2" style="margin-bottom:14px;">
          <div>
            <h3 style="margin:0 0 8px;font-size:15px;">正式繳交與講師批閱</h3>
            ${subsHtml}
            <h3 style="margin:14px 0 8px;font-size:15px;">Bebras 解題思考筆記</h3>
            ${notesHtml}
            ${state.diaryNote ? `<h3 style="margin:14px 0 8px;font-size:15px;">學生個人複習心得</h3><div style="padding:10px 12px;background:#fff;border-radius:10px;border:1px solid var(--lp-border);font-size:13px;">${esc(state.diaryNote)}</div>` : ""}
          </div>
          <div>
            <h3 style="margin:0 0 8px;font-size:15px;">錯題本待加強項目</h3>
            <p style="font-size:13px;color:var(--lp-coral);font-family:var(--lp-mono);margin:0 0 14px;">${(state.wrongBook || []).length ? esc(state.wrongBook.join(", ")) : "目前零錯題！"}</p>
            <h3 style="margin:0 0 8px;font-size:15px;">近期 Python 程式碼作品（最多顯示 12 題）</h3>
            ${drillsHtml}
          </div>
        </div>
      `;

      $("insp-body").querySelectorAll(".grade-sub-form").forEach((form) => {
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const subId = form.dataset.subid;
          const score = form.querySelector("[name=score]").value;
          const feedback = form.querySelector("[name=feedback]").value;
          try {
            await LPShell.apiJson(`/teacher/api/submissions/${encodeURIComponent(subId)}/grade`, {
              method: "POST",
              body: JSON.stringify({ score: score === "" ? null : Number(score), feedback }),
            });
            LPShell.toast("評分與評語已儲存，學生端立即同步可見！");
          } catch (err) {
            LPShell.toast("儲存失敗：" + err.message);
          }
        });
      });
    } catch (err) {
      $("insp-body").innerHTML = `<div class="lp-alert error">${esc(err.message)}</div>`;
    }
  }

  async function saveSettings() {
    try {
      await LPShell.apiJson("/teacher/api/settings", {
        method: "POST",
        body: JSON.stringify({
          enrollmentOpen: $("set-enrollment-open").checked,
          requireEnrollmentCode: $("set-require-code").checked,
          autoApprove: $("set-auto-approve").checked,
          allowStudentSlides: $("set-allow-slides").checked,
        }),
      });
      LPShell.toast("課程設定已更新。");
    } catch (err) {
      LPShell.toast("設定更新失敗：" + err.message);
      await loadStatus();
    }
  }

  async function refreshDashboard() {
    showAlert("");
    try {
      await Promise.all([loadStatus(), loadRoster(), loadPulse()]);
    } catch (err) {
      showAlert(err.message || "無法載入講師後台資料。");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    for (const id of ["set-enrollment-open", "set-require-code", "set-auto-approve", "set-allow-slides"]) {
      $(id).addEventListener("change", saveSettings);
    }

    $("btn-rotate-code").addEventListener("click", async () => {
      try {
        const res = await LPShell.apiJson("/teacher/api/enrollment-code", { method: "POST", body: JSON.stringify({}) });
        const banner = $("new-code-banner");
        banner.textContent = `新課程代碼：${res.code}（請投影或複製給學生，離開後僅顯示尾碼）`;
        banner.hidden = false;
        $("code-hint-text").textContent = `已設定（尾碼：••••${res.hint}）`;
        LPShell.toast("已產生新課程代碼！");
      } catch (err) {
        LPShell.toast("產生失敗：" + err.message);
      }
    });

    $("create-student-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msgEl = $("create-stu-msg");
      msgEl.hidden = true;
      const displayName = $("cs-name").value.trim();
      const studentId = $("cs-sid").value.trim();
      const identifier = $("cs-id").value.trim();
      const password = $("cs-pw").value;
      const btn = $("btn-create-student");
      btn.disabled = true;
      try {
        const res = await LPShell.apiJson("/teacher/api/students/create", {
          method: "POST",
          body: JSON.stringify({ displayName, studentId, identifier, password }),
        });
        msgEl.className = "lp-alert success";
        msgEl.textContent = `已建立並核准「${res.student.displayName}」（登入帳號：${res.student.username || res.student.email}），現在即可直接登入上課！`;
        msgEl.hidden = false;
        $("create-student-form").reset();
        await refreshDashboard();
      } catch (err) {
        msgEl.className = "lp-alert error";
        msgEl.textContent = err.message || "建立失敗。";
        msgEl.hidden = false;
      } finally {
        btn.disabled = false;
      }
    });

    $("pulse-chapter").addEventListener("change", loadPulse);
    $("btn-pulse-refresh").addEventListener("click", loadPulse);
    $("pulse-auto").addEventListener("change", (e) => {
      clearInterval(pulseTimer);
      if (e.target.checked) pulseTimer = setInterval(loadPulse, 10000);
    });

    $("roster-search").addEventListener("input", renderRosterTable);
    $("roster-filter").addEventListener("change", renderRosterTable);
    $("btn-refresh-all").addEventListener("click", refreshDashboard);

    $("insp-close").addEventListener("click", () => {
      $("student-inspector").hidden = true;
      activeStudentId = null;
    });

    $("insp-reset-pw").addEventListener("click", async () => {
      if (!activeStudentId) return;
      const np = window.prompt("請輸入該學生的新密碼（至少 8 個字元）：");
      if (!np || np.length < 8) {
        if (np !== null) LPShell.toast("密碼至少需要 8 個字元。");
        return;
      }
      try {
        const res = await LPShell.apiJson(`/teacher/api/students/${encodeURIComponent(activeStudentId)}/reset-password`, {
          method: "POST",
          body: JSON.stringify({ newPassword: np }),
        });
        LPShell.toast(res.message || "已重設學生密碼。");
      } catch (err) {
        LPShell.toast("重設失敗：" + err.message);
      }
    });

    $("btn-reset-local-demo").addEventListener("click", () => {
      if (!window.confirm("確定要清除這台電腦瀏覽器上的本機示範進度嗎？（不會影響任何學生的雲端資料）")) return;
      try {
        localStorage.removeItem("telearn_student_profiles_v1");
        const u = LPShell.getSession().user;
        if (u) localStorage.removeItem(`telearn_cloud_user_${u.userId}_v1`);
      } catch {}
      LPShell.toast("已重置本機示範快取。");
    });

    LPShell.init().then(() => refreshDashboard());
  });
})();
