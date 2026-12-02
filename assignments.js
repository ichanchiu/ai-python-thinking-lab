// Dedicated Assignments & AI Collaboration Controller (assignments.html)
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => window.LPShell.escapeHTML(s);

  let pyodide = null;
  let pyPromise = null;
  let activeUnit = null;
  let cmEditor = null;
  let cloudUser = null;
  let syncTimer = null;
  let lastStdout = "";
  let state = { version: 3, xp: 0, lastSlide: 0, checks: {}, fills: {}, qa: {}, bebras: {}, labs: {}, assignments: {}, wrongBook: [] };

  function storeKey() {
    return cloudUser ? `telearn_lp_v3_${cloudUser.userId}` : "telearn_lp_v3_guest";
  }

  async function ensurePyodide() {
    if (pyodide) return pyodide;
    if (pyPromise) return pyPromise;
    pyPromise = (async () => {
      if (typeof window.loadPyodide !== "function") throw new Error("Python 引擎載入中，請稍候兩秒再試。");
      pyodide = await window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/" });
      return pyodide;
    })().catch((e) => { pyPromise = null; throw e; });
    return pyPromise;
  }

  async function runPython(code) {
    const py = await ensurePyodide();
    py.globals.set("__USER_CODE__", code);
    const out = await py.runPythonAsync(`
import sys, io, json, traceback
_buf = io.StringIO()
_old = sys.stdout
sys.stdout = _buf
_err = ""
_ns = {"__name__": "__main__"}
try:
    exec(__USER_CODE__, _ns)
except Exception:
    _err = traceback.format_exc()
finally:
    sys.stdout = _old
json.dumps({"stdout": _buf.getvalue(), "error": _err}, ensure_ascii=False)
`);
    return JSON.parse(out);
  }

  function getDraft(unitId) {
    if (!state.assignments) state.assignments = {};
    if (!state.assignments[unitId]) {
      const u = window.LP_COURSE.getUnit(unitId);
      state.assignments[unitId] = {
        code: u?.assignment?.starterCode || "",
        aiPrompt: "",
        aiSummary: "",
        humanAudit: "",
        lastOutput: "",
      };
    }
    return state.assignments[unitId];
  }

  function saveDraft(immediate = false) {
    const overall = window.LP_COURSE.computeOverallProgress(state);
    const payload = {
      ...state,
      version: 3,
      overallPct: overall.overallPct,
      totalCatalogItems: overall.total,
      units: overall.units,
      unitMeta: overall.unitMeta,
      updatedAt: new Date().toISOString(),
    };
    try { localStorage.setItem(storeKey(), JSON.stringify(payload)); } catch {}
    if (!cloudUser || !window.LPShell.getCapabilities().available) {
      $("as-draft-status").textContent = "草稿已存於本機瀏覽器";
      return;
    }
    $("as-draft-status").textContent = "等待自動同步草稿...";
    clearTimeout(syncTimer);
    const run = async () => {
      try {
        const res = await window.LPShell.saveCloudState(payload);
        if (res?.synced) $("as-draft-status").textContent = `作業草稿已同步雲端 (Rev.${res.revision})`;
      } catch {
        $("as-draft-status").textContent = "草稿同步稍後重試";
      }
    };
    if (immediate) run();
    else syncTimer = setTimeout(run, 1000);
  }

  function renderUnitList() {
    const units = window.LP_COURSE.getUnits().filter((u) => u.assignment);
    const subs = window.LPShell.getSession().submissions || [];
    const subSet = new Set(subs.map((s) => s.chapterId || s.unitId));

    $("as-unit-list").innerHTML = units
      .map((u) => {
        const submitted = subSet.has(u.id);
        return `<button type="button" class="as-item ${u.id === activeUnit?.id ? "is-active" : ""}" data-uid="${esc(u.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span style="font-size:11px;font-weight:800;color:var(--lp-coral);">${esc(u.badge)}</span>
            <span class="lp-badge ${submitted ? "approved" : "pending"}">${submitted ? "已繳交" : "進行中"}</span>
          </div>
          <strong>${esc(u.assignment.title)}</strong>
          <small>${esc(u.shortTitle)}</small>
        </button>`;
      })
      .join("");

    $("as-unit-list").querySelectorAll("[data-uid]").forEach((btn) => {
      btn.addEventListener("click", () => selectUnit(btn.dataset.uid));
    });
  }

  function renderReceipts() {
    const subs = window.LPShell.getSession().submissions || [];
    $("as-sub-count").textContent = `已繳交 ${subs.length} 筆雲端收據`;
    const list = $("as-receipts-list");
    if (!subs.length) {
      list.innerHTML = `<p style="margin:0;font-size:13.5px;color:var(--lp-ink-muted);">尚未繳交任何正式課後作業。完成上方作業與 AI 協作紀錄後即可送出！</p>`;
      return;
    }
    list.innerHTML = subs
      .map((s) => {
        const dt = s.submittedAt ? new Date(Number(s.submittedAt) * 1000).toLocaleString("zh-TW") : "";
        const graded = (s.teacherScore !== null && s.teacherScore !== undefined) || s.teacherFeedback;
        return `<div class="as-receipt">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong>${esc(s.title)}</strong>
            <span class="lp-badge password" style="font-family:var(--lp-mono);">${esc(s.submissionId)}</span>
          </div>
          <div style="font-size:12px;color:var(--lp-ink-muted);margin-top:4px;">
            繳交時間：${esc(dt)} ${s.summary?.hasAiLog ? " ｜ 含完整 AI 協作審查紀錄" : ""}
          </div>
          ${graded
            ? `<div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:var(--lp-mint-soft);border:1px solid #aee7d4;font-size:13px;color:#0f684d;">
                <strong>講師批閱${s.teacherScore !== null && s.teacherScore !== undefined ? `（${s.teacherScore} 分）` : ""}：</strong>${esc(s.teacherFeedback || "已批閱確認")}
              </div>`
            : `<div style="margin-top:6px;font-size:12px;color:var(--lp-ink-soft);">狀態：已安全存檔於雲端，等待講師批閱回饋</div>`}
        </div>`;
      })
      .join("");
  }

  function renderWorkspace() {
    if (!activeUnit || !activeUnit.assignment) return;
    const hw = activeUnit.assignment;
    const draft = getDraft(activeUnit.id);
    lastStdout = draft.lastOutput || "";
    cmEditor = null;

    $("as-workspace").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
        <div>
          <p class="lp-eyebrow">${esc(activeUnit.badge)} · HOMEWORK &amp; AI COLLABORATION</p>
          <h2 style="margin:0 0 6px;font-size:22px;">${esc(hw.title)}</h2>
          <p style="margin:0;font-size:14px;color:var(--lp-ink-soft);">${esc(hw.summary)}</p>
        </div>
        <a href="/course?unit=${encodeURIComponent(activeUnit.id)}" class="lp-btn lp-btn-secondary lp-btn-sm">回到對應投影片複習</a>
      </div>

      <div class="ws-info-card sky" style="margin-bottom:14px;">
        <h3>任務背景與規格需求</h3>
        <p>${esc(hw.scenario)}</p>
      </div>

      <div class="ws-info-card mint" style="margin-bottom:16px;">
        <h3>評量標準（Rubric）</h3>
        <ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px;color:var(--lp-ink-soft);">
          ${(hw.rubric || []).map((r) => `<li>${esc(r)}</li>`).join("")}
        </ul>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px;">
          <strong style="font-size:14px;">Step 1 · 作業 Python 程式開發與實跑驗證</strong>
          <div style="display:flex;gap:8px;">
            <button type="button" class="lp-btn lp-btn-primary lp-btn-sm" id="as-run-code">執行 Python 查看輸出</button>
            <button type="button" class="lp-btn lp-btn-ghost lp-btn-sm" id="as-reset-code">還原範本</button>
          </div>
        </div>
        <div class="ws-cm-wrap"><textarea id="as-code-ta"></textarea></div>
        <div class="ws-console" id="as-console" style="margin-top:10px;">${esc(draft.lastOutput || "按「執行 Python 查看輸出」，實跑結果也會一起收進正式繳交收據！")}</div>
      </div>

      <div class="as-ai-box">
        <p class="lp-eyebrow">STEP 2 · AI COLLABORATION &amp; AUDIT LOG</p>
        <h3 style="margin:0 0 6px;font-size:17px;">AI 協作與審查紀錄（鼓勵善用 AI，但由你掌握主導權！）</h3>
        <div class="ws-callout amber" style="margin:10px 0 14px;">
          <strong>推薦提問方向：</strong>${esc(hw.aiPromptGuide || "先寫清楚你的規格與測試案例，再請 AI 扮演審查者找出漏洞！")}
        </div>
        <div class="lp-field">
          <label for="as-ai-prompt">1. 我的規格定義與給 AI 的提問（Prompt）</label>
          <textarea id="as-ai-prompt" rows="3" placeholder="寫下你先定義了哪些規則／邊界條件，以及你問了 AI 什麼問題...">${esc(draft.aiPrompt || "")}</textarea>
        </div>
        <div class="lp-field">
          <label for="as-ai-summary">2. AI 給的建議摘要、程式碼重點或對話連結（選填）</label>
          <textarea id="as-ai-summary" rows="3" placeholder="貼上 AI 提出的關鍵建議、程式碼片段或分享連結...">${esc(draft.aiSummary || "")}</textarea>
        </div>
        <div class="lp-field" style="margin-bottom:0;">
          <label for="as-human-audit">3. 我的逐行審查、抓出的 AI 錯誤或親手修改說明（最重要！）</label>
          <textarea id="as-human-audit" rows="3" placeholder="說明你實際跑了哪些魔鬼測資？抓到 AI 哪裡沒考慮到？或者你親手改寫了哪一段核心邏輯？">${esc(draft.humanAudit || "")}</textarea>
        </div>
      </div>

      <div style="margin-top:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <span id="as-submit-msg" style="font-size:13.5px;font-weight:700;color:var(--lp-mint);"></span>
        <button type="button" class="lp-btn lp-btn-primary" id="as-submit-btn">正式繳交本份作業並領取雲端收據</button>
      </div>
    `;

    const ta = $("as-code-ta");
    ta.value = draft.code || hw.starterCode || "";
    cmEditor = window.CodeMirror.fromTextArea(ta, {
      mode: "python", lineNumbers: true, indentUnit: 4, tabSize: 4, matchBrackets: true, autoCloseBrackets: true,
      extraKeys: { Tab: (ed) => ed.replaceSelection("    ", "end") },
    });
    cmEditor.on("change", () => {
      getDraft(activeUnit.id).code = cmEditor.getValue();
      saveDraft();
    });

    $("as-ai-prompt").addEventListener("input", (e) => { getDraft(activeUnit.id).aiPrompt = e.target.value; saveDraft(); });
    $("as-ai-summary").addEventListener("input", (e) => { getDraft(activeUnit.id).aiSummary = e.target.value; saveDraft(); });
    $("as-human-audit").addEventListener("input", (e) => { getDraft(activeUnit.id).humanAudit = e.target.value; saveDraft(); });

    $("as-reset-code").addEventListener("click", () => {
      cmEditor.setValue(hw.starterCode || "");
    });

    $("as-run-code").addEventListener("click", async () => {
      const btn = $("as-run-code");
      const con = $("as-console");
      btn.disabled = true;
      btn.textContent = "執行中...";
      con.classList.remove("err");
      try {
        const res = await runPython(cmEditor.getValue());
        if (res.error) {
          con.classList.add("err");
          con.textContent = res.error;
          lastStdout = res.error;
        } else {
          lastStdout = res.stdout || "（程式執行完畢，無 print 輸出）";
          con.textContent = lastStdout;
        }
        getDraft(activeUnit.id).lastOutput = lastStdout;
        saveDraft();
      } catch (err) {
        con.classList.add("err");
        con.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = "執行 Python 查看輸出";
      }
    });

    $("as-submit-btn").addEventListener("click", async () => {
      const msg = $("as-submit-msg");
      const btn = $("as-submit-btn");
      if (!cloudUser || !window.LPShell.getCapabilities().available) {
        LPShell.toast("請在線上登入帳號後再送出正式繳交！");
        return;
      }
      const d = getDraft(activeUnit.id);
      if (!d.code || !d.code.trim()) {
        msg.style.color = "var(--lp-coral)";
        msg.textContent = "請先撰寫作業程式碼再繳交。";
        return;
      }
      btn.disabled = true;
      btn.textContent = "正在核發雲端收據...";
      msg.textContent = "";
      try {
        saveDraft(true);
        const up = window.LP_COURSE.computeUnitProgress(activeUnit, state);
        const hasAiLog = Boolean((d.aiPrompt || "").trim() || (d.humanAudit || "").trim());
        const res = await window.LPShell.submitFormalWork({
          unitId: activeUnit.id,
          chapterId: activeUnit.id,
          kind: "ai-collab",
          title: hw.title,
          scorePct: up.pct,
          summary: {
            unitTitle: activeUnit.shortTitle,
            hasAiLog,
            note: (d.humanAudit || d.aiPrompt || "").slice(0, 200),
          },
          snapshot: {
            code: d.code,
            output: lastStdout || d.lastOutput || "",
            aiPrompt: d.aiPrompt || "",
            aiSummary: d.aiSummary || "",
            humanAudit: d.humanAudit || "",
          },
        });
        msg.style.color = "var(--lp-mint)";
        msg.textContent = `正式繳交成功！雲端收據編號：${res.receipt.submissionId}`;
        renderUnitList();
        renderReceipts();
        LPShell.toast(`作業繳交成功！收據：${res.receipt.submissionId}`);
      } catch (err) {
        msg.style.color = "var(--lp-coral)";
        msg.textContent = err.message || "繳交失敗，請稍後再試。";
      } finally {
        btn.disabled = false;
        btn.textContent = "正式繳交本份作業並領取雲端收據";
      }
    });
  }

  function selectUnit(unitId) {
    activeUnit = window.LP_COURSE.getUnit(unitId);
    const url = new URL(window.location.href);
    url.searchParams.set("unit", activeUnit.id);
    window.history.replaceState(null, "", url.toString());
    renderUnitList();
    renderWorkspace();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const { session } = await window.LPShell.init();
    cloudUser = session.authenticated && session.accessStatus === "approved" ? session.user : null;
    if (cloudUser) {
      $("as-avatar").textContent = (cloudUser.displayName || "HW").slice(0, 2).toUpperCase();
    }

    let localS = {};
    try {
      const raw = localStorage.getItem(storeKey());
      if (raw) localS = JSON.parse(raw);
    } catch {}
    const cloudS = session.state || {};
    state = {
      version: 3,
      xp: Math.max(Number(cloudS.xp || 0), Number(localS.xp || 0)),
      lastSlide: Number(cloudS.lastSlide ?? localS.lastSlide ?? 0),
      checks: { ...(cloudS.checks || cloudS.reading || {}), ...(localS.checks || {}) },
      fills: { ...(cloudS.fills || {}), ...(localS.fills || {}) },
      qa: { ...(cloudS.qa || {}), ...(localS.qa || {}) },
      bebras: { ...(cloudS.bebras || {}), ...(localS.bebras || {}) },
      labs: { ...(cloudS.labs || cloudS.drills || {}), ...(localS.labs || {}) },
      assignments: { ...(cloudS.assignments || {}), ...(localS.assignments || {}) },
      wrongBook: localS.wrongBook || cloudS.wrongBook || [],
    };

    const units = window.LP_COURSE.getUnits();
    selectUnit(params.get("unit") || units[0]?.id);
    renderReceipts();

    $("as-refresh-subs").addEventListener("click", async () => {
      await window.LPShell.init(true);
      renderUnitList();
      renderReceipts();
      LPShell.toast("已更新最新繳交狀態與講師回饋！");
    });

    if (typeof window.loadPyodide === "function") ensurePyodide().catch(() => {});
  });
})();
