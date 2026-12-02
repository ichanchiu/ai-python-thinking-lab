// Unified Course Map Controller (course.html) — Shared by BOTH Students and Instructors
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => window.LPShell.escapeHTML(s);

  function loadLocalState(userId) {
    const key = userId ? `telearn_lp_v2_${userId}` : "telearn_lp_v2_guest";
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {}
    return {};
  }

  function mergeStates(localS, cloudS) {
    const a = localS && typeof localS === "object" ? localS : {};
    const b = cloudS && typeof cloudS === "object" ? cloudS : {};
    const merged = {
      version: 2,
      checks: { ...(b.checks || b.reading || {}), ...(a.checks || {}) },
      bebras: { ...(b.bebras || {}), ...(a.bebras || {}) },
      labs: { ...(b.labs || b.drills || {}), ...(a.labs || {}) },
      assignments: { ...(b.assignments || {}), ...(a.assignments || {}) },
      lastUnit: a.lastUnit || b.lastUnit || null,
      lastSlide: a.lastSlide || b.lastSlide || null,
      wrongBook: [],
    };
    // Preserve solved status across both sides
    for (const [k, v] of Object.entries(b.checks || b.reading || {})) {
      if (v && (v.correct || v.ok)) merged.checks[k] = { ...merged.checks[k], ...v, correct: true };
    }
    for (const [k, v] of Object.entries(b.bebras || {})) {
      if (v && (v.correct || v.ok)) merged.bebras[k] = { ...merged.bebras[k], ...v, correct: true };
      if (v && v.note && (!merged.bebras[k]?.note || v.note.length > merged.bebras[k].note.length)) {
        merged.bebras[k] = { ...(merged.bebras[k] || {}), note: v.note };
      }
    }
    for (const [k, v] of Object.entries(b.labs || b.drills || {})) {
      if (v && v.passed) merged.labs[k] = { ...merged.labs[k], ...v, passed: true };
    }
    const wrong = [];
    for (const [k, v] of Object.entries(merged.checks)) if (v && !v.correct && v.selected !== undefined) wrong.push(k);
    for (const [k, v] of Object.entries(merged.bebras)) if (v && !v.correct && v.selected !== undefined) wrong.push(k);
    merged.wrongBook = wrong;
    return merged;
  }

  function buildOfflineReviewHTML(userName, state) {
    const units = window.LP_COURSE.getUnits();
    const overall = window.LP_COURSE.computeOverallProgress(state);
    const nowStr = new Date().toLocaleString("zh-TW");
    const sections = units
      .map((u) => {
        const up = window.LP_COURSE.computeUnitProgress(u, state);
        const takeaways = (u.keyTakeaways || []).map((t) => `<li>${esc(t)}</li>`).join("");
        const checks = (u.slides || [])
          .filter((s) => s.kind === "check")
          .map((s) => {
            const rec = state.checks?.[s.checkId];
            return `<div class="box ${rec?.correct ? "ok" : ""}">
              <div class="meta">${esc(s.title)} · ${rec?.correct ? "已答對" : rec ? "待複習" : "未作答"}</div>
              <pre>${esc(s.code || "")}</pre>
              <p><strong>正確答案：</strong>${esc(s.options?.[s.correct] || "")}</p>
              <p><strong>口訣：</strong>${esc(s.takeaway || "")}</p>
            </div>`;
          })
          .join("");
        const bebras = (u.slides || [])
          .filter((s) => s.kind === "bebras")
          .map((s) => {
            const rec = state.bebras?.[s.bebrasId] || {};
            return `<div class="box ${rec.correct ? "ok" : ""}">
              <div class="meta">${esc(s.title)} · ${rec.correct ? "已解開" : "思考中"}</div>
              <p>${esc(s.explain || "")}</p>
              ${rec.note ? `<p><strong>我的解題筆記：</strong>${esc(rec.note)}</p>` : ""}
            </div>`;
          })
          .join("");
        const labs = (u.slides || [])
          .filter((s) => s.kind === "code" && state.labs?.[s.labId]?.code)
          .map((s) => {
            const rec = state.labs[s.labId];
            return `<div class="box ${rec.passed ? "ok" : ""}">
              <div class="meta">${esc(s.title)} · ${rec.passed ? "已通過" : "草稿"}</div>
              <pre>${esc(rec.code)}</pre>
            </div>`;
          })
          .join("");
        return `<section class="unit">
          <h2>${esc(u.badge)}｜${esc(u.title)}（進度 ${up.pct}%）</h2>
          <ul>${takeaways}</ul>
          ${checks}${bebras}${labs}
        </section>`;
      })
      .join("");

    return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>Telearn 得能教育｜${esc(userName)} 離線複習手冊</title>
<style>
body{font-family:"Noto Sans TC",sans-serif;background:#fffbf5;color:#1f1b24;margin:0;padding:28px;line-height:1.65;}
.wrap{max-width:900px;margin:0 auto;}
.hero{background:linear-gradient(135deg,#e85d4a,#6d3ec7);color:#fff;padding:24px 28px;border-radius:18px;margin-bottom:22px;}
.unit{background:#fff;border:1px solid #eadfce;border-radius:16px;padding:20px 22px;margin-bottom:18px;page-break-inside:avoid;}
h2{margin:0 0 10px;color:#6d3ec7;font-size:18px;}
.box{background:#fffaf3;border:1px solid #eadfce;border-radius:12px;padding:12px 14px;margin-top:10px;}
.box.ok{background:#f2fcf8;border-color:#a9e5cf;}
.meta{font-size:12px;font-weight:800;color:#e85d4a;margin-bottom:6px;}
pre{background:#1f1b2b;color:#f7f4ff;padding:10px 13px;border-radius:10px;overflow-x:auto;font-family:Menlo,Consolas,monospace;font-size:12.5px;}
@media print{.no-print{display:none;}body{background:#fff;padding:8px;}}
</style></head><body><div class="wrap">
<div class="hero">
  <div style="font-size:12px;font-weight:800;letter-spacing:0.08em;">TELEARN 得能教育 · PYTHON × 運算思維 × AI 學院</div>
  <h1 style="margin:4px 0;">${esc(userName)} 的專屬離線複習手冊</h1>
  <div style="font-size:13px;">匯出時間：${esc(nowStr)} ｜ 總完成進度：${overall.overallPct}%（${overall.done} / ${overall.total} 項互動練習）</div>
  <button class="no-print" onclick="window.print()" style="margin-top:10px;padding:7px 14px;border:none;border-radius:8px;font-weight:800;cursor:pointer;">列印 / 另存 PDF</button>
</div>
${sections}
</div></body></html>`;
  }

  function downloadBlob(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  let currentState = {};
  let currentUserName = "探索者";

  function render({ capabilities, session }) {
    const units = window.LP_COURSE.getUnits();
    const user = session.user;
    currentUserName = user?.displayName || "探索者";
    $("cm-user-name").textContent = currentUserName;
    $("cm-instructor-strip").hidden = !session.isInstructor;

    const localS = loadLocalState(user?.userId);
    currentState = mergeStates(localS, session.state);

    const overall = window.LP_COURSE.computeOverallProgress(currentState);
    $("cm-overall-ring").style.setProperty("--pct", String(overall.overallPct));
    $("cm-overall-pct").textContent = `${overall.overallPct}%`;
    $("cm-done-label").textContent = `已完成 ${overall.done} / ${overall.total} 項投影片練習`;
    $("cm-sync-note").textContent = capabilities.available && user
      ? `雲端帳號已連線（Rev.${session.revision || 0}）· 所有進度跨裝置同步`
      : "目前為本機瀏覽器儲存模式";

    $("cm-stat-units").textContent = `${units.length} 個主題`;
    $("cm-stat-exercises").textContent = `${overall.done} / ${overall.total}`;
    $("cm-stat-wrong").textContent = String((currentState.wrongBook || []).length);
    $("cm-stat-subs").textContent = `${(session.submissions || []).length} 筆`;

    // Smart "Continue" target
    const targetUnit =
      units.find((u) => u.id === currentState.lastUnit) ||
      units.find((u) => window.LP_COURSE.computeUnitProgress(u, currentState).pct < 100) ||
      units[0];
    if (targetUnit) {
      $("cm-continue-btn").href = `/workshop?id=${encodeURIComponent(targetUnit.id)}`;
      $("cm-continue-btn").textContent =
        currentState.lastUnit === targetUnit.id
          ? `繼續：${targetUnit.shortTitle} →`
          : `開始：${targetUnit.shortTitle} →`;
    }

    // Dynamic Workshop Cards Grid (renders ANY number of registered units!)
    const subsByUnit = new Set((session.submissions || []).map((s) => s.chapterId || s.unitId));
    $("cm-units-grid").innerHTML = units
      .map((u) => {
        const up = window.LP_COURSE.computeUnitProgress(u, currentState);
        const hwSubmitted = subsByUnit.has(u.id);
        return `<article class="cm-unit-card">
          <div class="cm-unit-banner">
            <img src="${esc(u.heroImage)}" alt="${esc(u.shortTitle)}" loading="lazy">
            <span class="cm-unit-badge" style="border-left:4px solid ${esc(u.themeColor || "#e85d4a")};">${esc(u.badge)}</span>
            <span class="cm-unit-pct">${up.pct}%</span>
          </div>
          <div class="cm-unit-body">
            <h2>${esc(u.title)}</h2>
            <p>${esc(u.subtitle)}</p>
            <div class="cm-tags">
              ${(u.tags || []).map((t) => `<span class="cm-tag">${esc(t)}</span>`).join("")}
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--lp-ink-soft);margin-bottom:5px;">
                <span>投影片練習：${up.done} / ${up.total} 項通過</span>
                <span>${hwSubmitted ? "課後作業已繳交" : "含課後 AI 協作作業"}</span>
              </div>
              <div class="cm-prog-track"><div class="cm-prog-fill" style="width:${up.pct}%;"></div></div>
            </div>
            <div class="cm-unit-foot">
              <a href="/workshop?id=${encodeURIComponent(u.id)}" class="lp-btn lp-btn-primary lp-btn-sm">${up.done > 0 ? "繼續互動投影片 →" : "進入互動投影片 →"}</a>
              <a href="/assignments?unit=${encodeURIComponent(u.id)}" class="lp-btn lp-btn-secondary lp-btn-sm">${hwSubmitted ? "查看作業與回饋" : "課後 AI 作業"}</a>
            </div>
          </div>
        </article>`;
      })
      .join("");
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("cm-export-html").addEventListener("click", () => {
      const safe = currentUserName.replace(/[^\w\u4e00-\u9fff-]+/g, "_") || "student";
      downloadBlob(`Telearn_${safe}_離線複習手冊.html`, buildOfflineReviewHTML(currentUserName, currentState), "text/html;charset=utf-8");
      LPShell.toast("已下載個人專屬離線複習手冊 (.html)！");
    });
    $("cm-export-json").addEventListener("click", () => {
      const safe = currentUserName.replace(/[^\w\u4e00-\u9fff-]+/g, "_") || "student";
      downloadBlob(`Telearn_${safe}_進度備份.json`, JSON.stringify(currentState, null, 2), "application/json;charset=utf-8");
      LPShell.toast("已匯出學習進度備份檔 (.json)！");
    });

    LPShell.subscribe(render);
    LPShell.init().then(() => render({ capabilities: LPShell.getCapabilities(), session: LPShell.getSession() }));
  });
})();
