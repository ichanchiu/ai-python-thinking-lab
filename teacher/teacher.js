// Dynamic Instructor Management Console Controller (teacher/index.html)
// Zero hardcoded chapter or slide counts — adapts automatically to LP_COURSE.getUnits()!
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => (window.LPShell ? window.LPShell.escapeHTML(s) : String(s ?? ""));

  let rosterCache = [];
  let activeStudentId = null;
  let pulseTimer = null;

  function catalogUnits() {
    return window.LP_COURSE ? window.LP_COURSE.getUnits() : [];
  }

  function unitLabel(id) {
    const u = catalogUnits().find((x) => x.id === id);
    return u ? (u.shortTitle || u.badge || id) : id;
  }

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

  function populatePulseSelect() {
    const sel = $("pulse-unit");
    const units = catalogUnits();
    sel.innerHTML = units
      .map((u) => `<option value="${esc(u.id)}">${esc(u.shortTitle || u.title)}</option>`)
      .join("");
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

    const avg = data.cohort?.avgMastery ?? 0;
    $("cohort-ring").style.setProperty("--pct", String(avg));
    $("cohort-avg-text").textContent = `${avg}%`;

    // Merge registered catalog units with any dynamic heat entries from D1
    const heatMap = Object.fromEntries((data.cohort?.unitHeatmap || []).map((h) => [h.unitId, h.avgPct]));
    const units = catalogUnits();
    $("chapter-heatmap").innerHTML = units
      .map((u) => {
        const pct = heatMap[u.id] ?? 0;
        return `<div class="t-heat-row">
          <span title="${esc(u.title)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(u.shortTitle)}</span>
          <div class="t-bar-track"><div class="t-bar-fill" style="width:${pct}%;"></div></div>
          <span style="text-align:right;color:var(--lp-plum);">${pct}%</span>
        </div>`;
      })
      .join("");

    const s = data.settings || {};
    $("set-enrollment-open").checked = Boolean(s.enrollmentOpen);
    $("set-require-code").checked = Boolean(s.requireEnrollmentCode);
    $("set-auto-approve").checked = Boolean(s.autoApprove);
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
    box.querySelectorAll("[data-decide]").forEach((btn) =>
      btn.addEventListener("click", () => handleDecision(btn.dataset.uid, btn.dataset.decide)),
    );
  }

  function statusBadge(u) {
    if (u.approvalStatus === "approved" && u.registrationStatus === "active") return `<span class="lp-badge approved">已核准</span>`;
    if (u.approvalStatus === "revoked" || u.registrationStatus === "revoked") return `<span class="lp-badge revoked">已停權</span>`;
    if (u.approvalStatus === "rejected") return `<span class="lp-badge rejected">已婉拒</span>`;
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
            選擇 ${p.readingCorrect ?? 0} · 填空 ${p.fillsPassed ?? 0} · 問答 ${p.qaAnswered ?? 0} · 實作 ${p.drillsPassed ?? 0}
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

    tbody.querySelectorAll("[data-inspect]").forEach((b) => b.addEventListener("click", () => inspectStudent(b.dataset.inspect)));
    tbody.querySelectorAll("[data-decide]").forEach((b) => b.addEventListener("click", () => handleDecision(b.dataset.uid, b.dataset.decide)));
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
    const unitId = $("pulse-unit").value;
    if (!unitId) return;
    try {
      const data = await LPShell.apiJson(`/teacher/api/pulse?unit=${encodeURIComponent(unitId)}`);
      $("pulse-meta").textContent =
        `${unitLabel(unitId)} ｜ 已同步學員 ${data.syncedCount} / ${data.totalApproved} 人 ｜ 本主題平均完成度 ${data.avgUnitPct ?? 0}% ｜ 更新於 ${new Date().toLocaleTimeString("zh-TW")}`;

      const renderList = (items, okKey, emptyMsg) => {
        if (!items || !items.length) return `<p style="margin:0;font-size:12.5px;color:var(--lp-ink-muted);">${emptyMsg}</p>`;
        return items
          .map((it) => {
            const ok = it[okKey] || 0;
            const pct = it.attempted ? Math.round((ok / it.attempted) * 100) : 0;
            return `<div class="t-pulse-row">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:66%;font-weight:700;">${esc(it.title || it.id)}</span>
              <span style="font-family:var(--lp-mono);">${ok}/${it.attempted} (${pct}%)</span>
            </div>`;
          })
          .join("");
      };

      $("pulse-grid").innerHTML = `
        <div class="t-pulse-col">
          <h3>投影片程式碼識讀</h3>
          ${renderList(data.reading, "correct", "尚無此主題識讀作答紀錄")}
        </div>
        <div class="t-pulse-col">
          <h3>運算思考挑戰</h3>
          ${renderList(data.bebras, "correct", "尚無此主題思考挑戰紀錄")}
        </div>
        <div class="t-pulse-col">
          <h3>投影片 Python 實作</h3>
          ${renderList(data.drills, "passed", "尚無此主題實作紀錄")}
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
      $("insp-sub").textContent = `${st.username || st.email} ｜ 總完成度 ${p.masteryPct}% ｜ 選擇 ${p.readingCorrect ?? 0} ｜ 填空 ${p.fillsPassed ?? 0} ｜ 問答 ${p.qaAnswered ?? 0} ｜ 思考 ${p.bebrasDone ?? 0} ｜ 實作 ${p.drillsPassed ?? 0}`;

      // Formal Homework & AI Collaboration Submissions
      const subsHtml = (data.submissions || []).length
        ? data.submissions
            .map((sub) => {
              const snap = sub.snapshot || {};
              return `<div style="padding:13px 15px;border-radius:12px;background:#fff;border:1px solid var(--lp-border);margin-bottom:12px;">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                  <strong>${esc(sub.title)}</strong>
                  <span style="font-family:var(--lp-mono);font-size:12px;color:var(--lp-plum);font-weight:800;">${esc(sub.submissionId)} · ${fmtTime(sub.submittedAt)}</span>
                </div>
                ${snap.aiPrompt ? `<div style="margin-top:8px;font-size:12.5px;"><strong>1. 學生給 AI 的規格與 Prompt：</strong><div style="color:var(--lp-ink-soft);white-space:pre-wrap;">${esc(snap.aiPrompt)}</div></div>` : ""}
                ${snap.aiSummary ? `<div style="margin-top:6px;font-size:12.5px;"><strong>2. AI 建議摘要／連結：</strong><div style="color:var(--lp-ink-soft);white-space:pre-wrap;">${esc(snap.aiSummary)}</div></div>` : ""}
                ${snap.humanAudit ? `<div style="margin-top:6px;font-size:12.5px;background:#fff8ea;padding:8px 10px;border-radius:8px;"><strong>3. 學生逐行審查與抓錯紀錄：</strong><div style="white-space:pre-wrap;">${esc(snap.humanAudit)}</div></div>` : ""}
                ${snap.code ? `<details style="margin-top:8px;"><summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--lp-sky);">展開作業程式碼與實跑輸出</summary><pre class="t-code-pre">${esc(snap.code)}</pre>${snap.output ? `<pre class="t-code-pre" style="background:#172a24;color:#d6ffef;">輸出：\n${esc(snap.output)}</pre>` : ""}</details>` : ""}
                <form class="grade-sub-form" data-subid="${esc(sub.submissionId)}" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center;">
                  <input type="number" min="0" max="100" name="score" value="${sub.teacherScore ?? ""}" placeholder="分數(0-100)" style="width:105px;padding:6px 9px;border-radius:8px;border:1px solid var(--lp-border-strong);font-size:12.5px;">
                  <input type="text" name="feedback" value="${esc(sub.teacherFeedback || "")}" placeholder="填寫給學生的批閱評語..." style="flex:1;min-width:200px;padding:6px 10px;border-radius:8px;border:1px solid var(--lp-border-strong);font-size:12.5px;">
                  <button type="submit" class="lp-btn lp-btn-plum lp-btn-sm">儲存評語</button>
                </form>
              </div>`;
            })
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚無正式課後作業繳交紀錄。</p>`;

      const labsObj = state.labs || state.drills || {};
      const labEntries = Object.entries(labsObj).filter(([, rec]) => rec && rec.code);
      const labsHtml = labEntries.length
        ? labEntries
            .slice(0, 14)
            .map(
              ([dk, rec]) => `<div style="margin-bottom:10px;">
                <span class="lp-badge ${rec.passed ? "approved" : "pending"}">${esc(rec.title || dk)} · ${rec.passed ? "PASS" : "草稿"} (嘗試 ${rec.attempts || 0} 次)</span>
                <pre class="t-code-pre">${esc(rec.code)}</pre>
              </div>`,
            )
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚無投影片 Python 實作草稿。</p>`;

      const noteEntries = Object.entries(state.bebras || {}).filter(([, rec]) => rec && rec.note && rec.note.trim());
      const notesHtml = noteEntries.length
        ? noteEntries
            .map(
              ([bk, rec]) => `<div style="padding:9px 12px;border-radius:10px;background:#fff;border:1px solid var(--lp-border);margin-bottom:8px;font-size:13px;">
                <strong>${esc(rec.title || bk)} (${rec.correct ? "已解開" : "思考中"})：</strong>${esc(rec.note)}
              </div>`,
            )
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚未填寫思考挑戰筆記。</p>`;

      const qaEntries = Object.entries(state.qa || {}).filter(([, rec]) => rec && String(rec.text || "").trim());
      const qaHtml = qaEntries.length
        ? qaEntries
            .map(
              ([qk, rec]) => `<div style="padding:9px 12px;border-radius:10px;background:#f5f8ff;border:1px solid #d7e4fb;margin-bottom:8px;font-size:13px;">
                <strong>${esc(rec.title || qk)}：</strong>
                <div style="margin-top:3px;white-space:pre-wrap;color:var(--lp-ink-soft);">${esc(rec.text)}</div>
              </div>`,
            )
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚未填寫電腦思考問答。</p>`;

      const fillEntries = Object.entries(state.fills || {});
      const fillsHtml = fillEntries.length
        ? fillEntries
            .map(
              ([fk, rec]) => `<div style="padding:8px 11px;border-radius:10px;background:#fffaf2;border:1px solid #f0dec2;margin-bottom:8px;font-size:12.5px;">
                <span class="lp-badge ${rec.passed ? "approved" : "pending"}">${rec.passed ? "全對" : esc(rec.scoreText || "填答中")}</span>
                <strong style="margin-left:6px;">${esc(rec.title || fk)}</strong>
              </div>`,
            )
            .join("")
        : `<p style="font-size:13px;color:var(--lp-ink-muted);">尚無電腦互動填空紀錄。</p>`;

      const nb = state.colabNotebook;
      const nbCells = Array.isArray(nb?.cells) ? nb.cells.filter((c) => String(c.source || "").trim()) : [];
      const nbUpdated = nb?.updatedAt ? new Date(nb.updatedAt).toLocaleString("zh-TW", { hour12: false }) : "—";
      const colabHtml = nbCells.length
        ? `<div style="padding:11px 13px;border-radius:12px;background:#f8faff;border:1px solid #cbd5e1;margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:8px;font-size:12.5px;">
              <strong>${esc(nb.title || "未命名筆記本.ipynb")}（共 ${nbCells.length} 格有內容）</strong>
              <span style="color:var(--lp-ink-muted);font-family:var(--lp-mono);">同步時間：${esc(nbUpdated)}</span>
            </div>
            ${nbCells
              .slice(0, 10)
              .map(
                (c, i) => `<div style="margin-bottom:8px;">
                  <span class="lp-badge approved">${c.type === "note" ? `筆記格 #${i + 1}` : `程式碼格 #${i + 1}`}</span>
                  <pre class="t-code-pre" style="margin-top:4px;">${esc(c.source)}</pre>
                </div>`,
              )
              .join("")}
          </div>`
        : `<p style="font-size:13px;color:var(--lp-ink-muted);margin:0 0 14px;">尚無雲端同步的 /lab Python 筆記本內容。</p>`;

      $("insp-body").innerHTML = `
        <div class="t-grid-2" style="margin-bottom:14px;">
          <div>
            <h3 style="margin:0 0 8px;font-size:15px;">課後作業與 AI 協作審查紀錄</h3>
            ${subsHtml}
            <h3 style="margin:14px 0 8px;font-size:15px;">Python 空白筆記本（/lab 雲端同步）</h3>
            ${colabHtml}
            <h3 style="margin:14px 0 8px;font-size:15px;">投影片思考問答與專題藍圖</h3>
            ${qaHtml}
            <h3 style="margin:14px 0 8px;font-size:15px;">Bebras 思考挑戰筆記</h3>
            ${notesHtml}
          </div>
          <div>
            <h3 style="margin:0 0 8px;font-size:15px;">電腦互動填空完成狀況</h3>
            ${fillsHtml}
            <h3 style="margin:14px 0 8px;font-size:15px;">待加強錯題清單</h3>
            <p style="font-size:13px;color:var(--lp-coral);font-family:var(--lp-mono);margin:0 0 14px;">${(state.wrongBook || []).length ? esc(state.wrongBook.join(", ")) : "目前零錯題！"}</p>
            <h3 style="margin:0 0 8px;font-size:15px;">投影片 Python 實作程式碼（近期紀錄）</h3>
            ${labsHtml}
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
            LPShell.toast("評分與評語已儲存，學生在作業中心立即看得到！");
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
      showAlert(err.message || "無法載入講師管理後台資料。");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    populatePulseSelect();
    for (const id of ["set-enrollment-open", "set-require-code", "set-auto-approve"]) {
      $(id).addEventListener("change", saveSettings);
    }

    $("btn-rotate-code").addEventListener("click", async () => {
      try {
        const res = await LPShell.apiJson("/teacher/api/enrollment-code", { method: "POST", body: JSON.stringify({}) });
        const banner = $("new-code-banner");
        banner.textContent = `新課程代碼：${res.code}（請投影或複製給學生）`;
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

    $("pulse-unit").addEventListener("change", loadPulse);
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

    $("btn-reset-local-demo").addEventListener("click", async (e) => {
      if (!window.confirm("確定要清空「講師帳號」的雲端與本機示範作答紀錄嗎？（不會影響任何學生的資料，也不會刪除 /lab 筆記本）")) return;
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await LPShell.apiJson("/teacher/api/self/reset-progress", {
          method: "POST",
          body: JSON.stringify({}),
        });
        try {
          const u = LPShell.getSession().user;
          if (u) {
            localStorage.removeItem(`telearn_lp_v2_${u.userId}`);
            localStorage.removeItem(`telearn_lp_v3_${u.userId}`);
          }
          localStorage.removeItem("telearn_lp_v2_guest");
          localStorage.removeItem("telearn_lp_v3_guest");
        } catch {}
        LPShell.toast("已清空講師的雲端與本機教學紀錄！");
      } catch (err) {
        LPShell.toast("清除失敗：" + err.message);
      } finally {
        btn.disabled = false;
      }
    });

    LPShell.init().then(() => refreshDashboard());
  });
})();
