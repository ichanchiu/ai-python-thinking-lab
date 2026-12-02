// Unified Interactive Slide-Workshop Engine (workshop.html)
// All exercises (checks, Bebras + notes, CodeMirror+Pyodide coding labs, visual widgets)
// live directly on the slides and auto-save directly to Cloudflare D1!
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => window.LPShell.escapeHTML(s);

  let pyodide = null;
  let pyPromise = null;
  let activeUnit = null;
  let slideIdx = 0;
  let activeCm = null;
  let isInstructor = false;
  let showTeacherHints = false;
  let cloudUser = null;
  let syncTimer = null;

  let state = {
    version: 2,
    checks: {},
    bebras: {},
    labs: {},
    assignments: {},
    wrongBook: [],
    lastUnit: null,
    lastSlide: null,
  };

  function storeKey() {
    return cloudUser ? `telearn_lp_v2_${cloudUser.userId}` : "telearn_lp_v2_guest";
  }

  function setPyBadge(text, cls = "password") {
    const el = $("ws-py-badge");
    if (!el) return;
    el.textContent = text;
    el.className = `lp-badge ${cls}`;
  }

  function setSaveBadge(text, cls = "approved") {
    const el = $("ws-save-badge");
    if (!el) return;
    el.textContent = text;
    el.className = `lp-badge ${cls}`;
  }

  async function ensurePyodide() {
    if (pyodide) return pyodide;
    if (pyPromise) return pyPromise;
    setPyBadge("載入 Python 引擎中...", "pending");
    pyPromise = (async () => {
      if (typeof window.loadPyodide !== "function") throw new Error("Pyodide 載入中，請稍候再試。");
      const py = await window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/" });
      pyodide = py;
      setPyBadge("Python 引擎就緒", "approved");
      return py;
    })().catch((err) => {
      pyPromise = null;
      setPyBadge("Python 引擎載入失敗", "rejected");
      throw err;
    });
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

  function friendlyPyError(err) {
    if (/SyntaxError/.test(err)) return "\n[提示] 語法錯誤：檢查結尾冒號 :、括號與引號是否成對。";
    if (/IndentationError/.test(err)) return "\n[提示] 縮排錯誤：if / for / while / def 下方記得統一縮排 4 格空白。";
    if (/NameError/.test(err)) return "\n[提示] 找不到名稱：檢查變數或函式拼字與大小寫。";
    if (/TypeError/.test(err)) return "\n[提示] 型態錯誤：字串與數字不能直接運算，或呼叫了 None。";
    if (/ZeroDivisionError/.test(err)) return "\n[提示] 除以零錯誤：先用 if 擋掉除數為 0！";
    return "";
  }

  function computeSyncPayload() {
    const overall = window.LP_COURSE.computeOverallProgress(state);
    const wrong = [];
    for (const [k, v] of Object.entries(state.checks || {})) {
      if (v && !v.correct && v.selected !== undefined) wrong.push(k);
    }
    for (const [k, v] of Object.entries(state.bebras || {})) {
      if (v && !v.correct && v.selected !== undefined) wrong.push(k);
    }
    state.wrongBook = wrong;
    return {
      ...state,
      version: 2,
      overallPct: overall.overallPct,
      totalCatalogItems: overall.total,
      units: overall.units,
      unitMeta: overall.unitMeta,
      updatedAt: new Date().toISOString(),
    };
  }

  function persistState(immediate = false) {
    const payload = computeSyncPayload();
    try {
      localStorage.setItem(storeKey(), JSON.stringify(payload));
    } catch {}
    renderOutline();

    if (!cloudUser || !window.LPShell.getCapabilities().available) {
      setSaveBadge("已儲存至本機", "google");
      return;
    }
    setSaveBadge("等待同步...", "pending");
    clearTimeout(syncTimer);
    const run = async () => {
      setSaveBadge("雲端同步中...", "pending");
      try {
        const res = await window.LPShell.saveCloudState(computeSyncPayload());
        if (res?.synced) setSaveBadge(`雲端已同步 (Rev.${res.revision})`, "approved");
      } catch {
        setSaveBadge("雲端同步重試中", "rejected");
      }
    };
    if (immediate) run();
    else syncTimer = setTimeout(run, 900);
  }

  function mergeIncomingState(localS, cloudS) {
    const a = localS && typeof localS === "object" ? localS : {};
    const b = cloudS && typeof cloudS === "object" ? cloudS : {};
    const m = {
      version: 2,
      checks: { ...(b.checks || b.reading || {}), ...(a.checks || {}) },
      bebras: { ...(b.bebras || {}), ...(a.bebras || {}) },
      labs: { ...(b.labs || b.drills || {}), ...(a.labs || {}) },
      assignments: { ...(b.assignments || {}), ...(a.assignments || {}) },
      wrongBook: [],
      lastUnit: a.lastUnit || b.lastUnit || null,
      lastSlide: a.lastSlide || b.lastSlide || null,
    };
    for (const [k, v] of Object.entries(b.checks || b.reading || {})) {
      if (v && (v.correct || v.ok)) m.checks[k] = { ...m.checks[k], ...v, correct: true };
    }
    for (const [k, v] of Object.entries(b.bebras || {})) {
      if (v && (v.correct || v.ok)) m.bebras[k] = { ...m.bebras[k], ...v, correct: true };
      if (v && v.note && (!m.bebras[k]?.note || v.note.length > m.bebras[k].note.length)) {
        m.bebras[k] = { ...(m.bebras[k] || {}), note: v.note };
      }
    }
    for (const [k, v] of Object.entries(b.labs || b.drills || {})) {
      if (v && v.passed) m.labs[k] = { ...m.labs[k], ...v, passed: true };
    }
    return m;
  }

  // ============================================================
  // OUTLINE & UNIT SWITCHER
  // ============================================================
  function renderUnitSwitcher() {
    const units = window.LP_COURSE.getUnits();
    const sel = $("ws-unit-select");
    sel.innerHTML = units
      .map((u) => `<option value="${esc(u.id)}" ${u.id === activeUnit.id ? "selected" : ""}>${esc(u.badge)}｜${esc(u.shortTitle)}</option>`)
      .join("");
    $("ws-hw-link").href = `/assignments?unit=${encodeURIComponent(activeUnit.id)}`;
  }

  function renderOutline() {
    if (!activeUnit) return;
    const up = window.LP_COURSE.computeUnitProgress(activeUnit, state);
    $("ws-unit-prog-pct").textContent = `${up.pct}%`;
    $("ws-unit-prog-fill").style.width = `${up.pct}%`;
    $("ws-unit-prog-label").textContent = `練習通過 ${up.done} / ${up.total}`;

    $("ws-outline").innerHTML = activeUnit.slides
      .map((s, idx) => {
        let tagText = s.step || "";
        let tagCls = "";
        if (s.kind === "check") {
          const rec = state.checks?.[s.checkId];
          if (rec?.correct) { tagText = "已答對"; tagCls = "done"; }
          else if (rec) { tagText = "錯題"; tagCls = "wrong"; }
          else { tagText = "識讀"; tagCls = "lab"; }
        } else if (s.kind === "bebras") {
          const rec = state.bebras?.[s.bebrasId];
          if (rec?.correct) { tagText = "已解開"; tagCls = "done"; }
          else if (rec?.selected !== undefined) { tagText = "再想想"; tagCls = "wrong"; }
          else { tagText = "挑戰"; tagCls = "lab"; }
        } else if (s.kind === "code") {
          const rec = state.labs?.[s.labId];
          if (rec?.passed) { tagText = "PASS"; tagCls = "done"; }
          else { tagText = "實作"; tagCls = "lab"; }
        } else if (s.kind === "experiment") {
          tagText = "互動";
        }
        return `<button type="button" class="ws-outline-btn ${idx === slideIdx ? "is-active" : ""}" data-sidx="${idx}">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${idx + 1}. ${esc(s.title)}</span>
          <span class="ws-outline-tag ${tagCls}">${esc(tagText)}</span>
        </button>`;
      })
      .join("");

    $("ws-outline").querySelectorAll("[data-sidx]").forEach((btn) => {
      btn.addEventListener("click", () => goSlide(Number(btn.dataset.sidx)));
    });
  }

  // ============================================================
  // VISUAL DIAGRAMS & INTERACTIVE WIDGETS
  // ============================================================
  function renderBebrasVisual(type) {
    if (type === "bottles-37") {
      const sizes = [32, 16, 8, 4, 2, 1];
      return `<div style="display:flex;gap:10px;flex-wrap:wrap;padding:12px;background:#fff8ee;border-radius:14px;border:1px solid #eedbc2;">
        ${sizes.map((sz, i) => `<div style="flex:1;min-width:72px;text-align:center;padding:10px 6px;border-radius:12px;background:#fff;border:1.5px solid #d9c5aa;">
          <div style="height:${24 + (6 - i) * 7}px;width:36px;margin:0 auto 6px;border-radius:8px;background:linear-gradient(180deg,#ffe08a,#f59e0b);border:1.5px solid #d97706;"></div>
          <strong style="font-family:var(--lp-mono);font-size:14px;">${sz}L</strong>
          <div style="font-size:11px;color:var(--lp-ink-muted);">2^${5 - i}</div>
        </div>`).join("")}
      </div>`;
    }
    if (type === "candy-5x5") {
      const grid = [
        ["2", "0", "1", "1", "終點 F(0)"],
        ["1", "2", "0", "2", "3"],
        ["2", "2", "0", "2", "1"],
        ["3", "1", "0", "2", "0"],
        ["起點 S(0)", "0", "1", "3", "0"],
      ];
      return `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:460px;background:#fff8f0;padding:10px;border-radius:14px;border:1px solid #eadfce;">
        ${grid.flat().map((cell) => {
          const isS = cell.includes("S"), isF = cell.includes("F");
          const bg = isS ? "#fff0ed" : isF ? "#e9faf4" : "#fff";
          const bd = isS ? "#e85d4a" : isF ? "#1a9b74" : "#d7c5ae";
          return `<div style="padding:10px 4px;text-align:center;border-radius:9px;background:${bg};border:1.5px solid ${bd};font-family:var(--lp-mono);font-weight:800;font-size:13px;">${esc(cell)}</div>`;
        }).join("")}
      </div>`;
    }
    return "";
  }

  function mountWidget(container, slide) {
    const w = slide.widget;

    if (w === "app-decomposer") {
      const apps = {
        maps: {
          name: "Google 地圖導航",
          input: "目前 GPS 座標、目的地、即時路況車速、交通方式（開車／步行）",
          algo: "將道路建構成「帶權重圖（Graph）」，執行最短時間路徑演算法（Dijkstra / A*）並隨壅塞動態重算。",
          output: "預計抵達時間（ETA）、最佳路線與備選路線卡片。",
          bug: "AI 誤判漏洞：若沒濾掉 GPS 漂移或剛封閉的單行道，可能把你導進逆向小巷或估算負數時間！",
        },
        spotify: {
          name: "Spotify 每日推薦歌單",
          input: "播放紀錄、完播率、按讚／跳過紀錄、歌曲 BPM 與曲風特徵向量。",
          algo: "計算使用者品味向量與曲庫的餘弦相似度（Cosine Similarity），結合協同過濾挑出候選歌曲並多樣化排序。",
          output: "客製化 30 首 Daily Mix 與自動接續播放清單。",
          bug: "AI 誤判漏洞：如果剛辦帳號播放紀錄為空（冷啟動 Cold Start），除法算平均特徵會除以零當機！",
        },
        delivery: {
          name: "外送平台派單與預估時間",
          input: "餐廳出餐時間、外送員即時位置、距離、天氣倍率、同時段訂單量。",
          algo: "多目標排程最佳化：平衡取餐順路度、餐點保溫時限與外送員酬勞，動態預測送達區間。",
          output: "指派外送員、運費試算與「預計 25–35 分鐘送達」進度條。",
          bug: "AI 誤判漏洞：遇到暴雨尖峰若沒設時間上限保護，或沒處理餐廳提早打烊狀態，會派單給已關門店家！",
        },
      };
      let cur = "maps";
      const renderApp = () => {
        const a = apps[cur];
        container.innerHTML = `
          <div class="ws-pill-row">
            ${Object.entries(apps).map(([k, v]) => `<button type="button" class="ws-pill ${k === cur ? "is-active" : ""}" data-app="${k}">${esc(v.name)}</button>`).join("")}
          </div>
          <div class="ws-card-grid">
            <div class="ws-info-card sky"><h3>1. 輸入資料（Input）</h3><p>${esc(a.input)}</p></div>
            <div class="ws-info-card plum"><h3>2. 核心演算法（Algorithm）</h3><p>${esc(a.algo)}</p></div>
            <div class="ws-info-card mint"><h3>3. 產出結果（Output）</h3><p>${esc(a.output)}</p></div>
            <div class="ws-info-card coral"><h3>4. AI 容易漏掉的邊界漏洞</h3><p>${esc(a.bug)}</p></div>
          </div>`;
        container.querySelectorAll("[data-app]").forEach((b) =>
          b.addEventListener("click", () => { cur = b.dataset.app; renderApp(); }),
        );
      };
      renderApp();
      return;
    }

    if (w === "synth-studio") {
      container.innerHTML = `
        <div class="ws-code-split">
          <div>
            <div class="ws-cm-wrap"><textarea id="ws-synth-ta"></textarea></div>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <button type="button" class="lp-btn lp-btn-primary lp-btn-sm" id="ws-synth-run">執行 Python 並演奏旋律</button>
              <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="ws-synth-reset">還原預設旋律</button>
            </div>
          </div>
          <div>
            <div id="ws-synth-viz" style="min-height:140px;display:flex;align-items:flex-end;gap:8px;padding:16px;border-radius:14px;background:#fff6ea;border:1px solid var(--lp-border);margin-bottom:10px;"></div>
            <div class="ws-console" id="ws-synth-con">按下「執行 Python 並演奏旋律」聽聽你的程式碼發出聲音！</div>
          </div>
        </div>`;
      const ta = $("ws-synth-ta");
      ta.value = slide.starterCode || "";
      const cm = window.CodeMirror.fromTextArea(ta, {
        mode: "python", lineNumbers: true, indentUnit: 4, tabSize: 4, matchBrackets: true, autoCloseBrackets: true,
      });
      activeCm = cm;

      const FREQ = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25 };
      const playNotes = (payload) => {
        const notes = payload.notes || [];
        const bpm = Number(payload.tempo || 120);
        const viz = $("ws-synth-viz");
        viz.innerHTML = notes.map((n) => {
          const noteName = Array.isArray(n) ? n[0] : (n.note || "C4");
          const beats = Number(Array.isArray(n) ? n[1] : (n.beats || 0.5));
          const freq = FREQ[noteName] || 330;
          const h = Math.round(((freq - 220) / 340) * 95 + 24);
          return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;">
            <div style="width:100%;height:${h}px;border-radius:9px;background:linear-gradient(180deg,#e85d4a,#6d3ec7);"></div>
            <strong style="font-family:var(--lp-mono);font-size:12px;">${esc(noteName)}</strong>
            <small style="font-size:10.5px;color:var(--lp-ink-muted);">${beats}拍</small>
          </div>`;
        }).join("");
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          const ctx = new AudioCtx();
          let t = ctx.currentTime + 0.05;
          for (const n of notes) {
            const noteName = Array.isArray(n) ? n[0] : (n.note || "C4");
            const beats = Number(Array.isArray(n) ? n[1] : (n.beats || 0.5));
            const dur = (60 / bpm) * beats;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.value = FREQ[noteName] || 330;
            gain.gain.setValueAtTime(0.18, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.92);
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(t); osc.stop(t + dur);
            t += dur;
          }
        } catch {}
      };

      $("ws-synth-run").addEventListener("click", async () => {
        const con = $("ws-synth-con");
        con.classList.remove("err");
        con.textContent = "執行 Python 中...";
        try {
          const res = await runPython(cm.getValue());
          if (res.error) { con.classList.add("err"); con.textContent = res.error + friendlyPyError(res.error); return; }
          const line = res.stdout.split("\n").find((l) => l.startsWith("__SYNTH__"));
          if (line) {
            const payload = JSON.parse(line.slice("__SYNTH__".length));
            playNotes(payload);
            con.textContent = `成功演奏 ${payload.notes?.length || 0} 個音符（速度 ${payload.tempo} BPM）！`;
          } else {
            con.textContent = res.stdout || "執行完成。";
          }
        } catch (e) { con.classList.add("err"); con.textContent = e.message; }
      });
      $("ws-synth-reset").addEventListener("click", () => cm.setValue(slide.starterCode || ""));
      return;
    }

    if (w === "memory-swap") {
      let mode = "safe";
      let step = 0;
      const modes = {
        broken: [
          { code: "first_h = 172; second_h = 160", first: 172, second: 160, temp: "（無）", note: "初始狀態：兩個記憶盒各自存好數值。" },
          { code: "first_h = second_h", first: 160, second: 160, temp: "（無）", note: "災難發生！172 被 160 直接覆蓋，172 永遠從記憶體消失了！" },
          { code: "second_h = first_h", first: 160, second: 160, temp: "（無）", note: "把已經變 160 的 first_h 抄回 second_h → 兩個人都變 160！" },
        ],
        safe: [
          { code: "first_h = 172; second_h = 160", first: 172, second: 160, temp: "（空杯）", note: "初始狀態：準備第三個暫存記憶盒 temp。" },
          { code: "temp = first_h", first: 172, second: 160, temp: 172, note: "Step 1：先把 172 安全備份到 temp 裡！" },
          { code: "first_h = second_h", first: 160, second: 160, temp: 172, note: "Step 2：把 160 放進 first_h，舊的 172 還在 temp 裡很安全！" },
          { code: "second_h = temp", first: 160, second: 172, temp: 172, note: "Step 3：把 temp 裡的 172 倒回 second_h → 完美交換完成！" },
        ],
      };
      const renderSwap = () => {
        const steps = modes[mode];
        const cur = steps[Math.min(step, steps.length - 1)];
        container.innerHTML = `
          <div class="ws-pill-row">
            <button type="button" class="ws-pill ${mode === "broken" ? "is-active" : ""}" data-m="broken">漏寫 temp 災難版</button>
            <button type="button" class="ws-pill ${mode === "safe" ? "is-active" : ""}" data-m="safe">安全 temp 三步驟版</button>
            <button type="button" class="lp-btn lp-btn-primary lp-btn-sm" id="swap-next">下一步追蹤 (${step + 1}/${steps.length})</button>
            <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="swap-reset">重頭追蹤</button>
          </div>
          <div style="font-family:var(--lp-mono);font-size:13.5px;font-weight:800;background:#1f1b2d;color:#ffd57e;padding:10px 14px;border-radius:10px;margin-bottom:12px;">▶ 正在執行：${esc(cur.code)}</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:10px;">
            <div class="ws-info-card coral" style="text-align:center;"><h3>first_h</h3><div style="font-size:28px;font-weight:900;font-family:var(--lp-mono);">${esc(cur.first)}</div></div>
            <div class="ws-info-card sky" style="text-align:center;"><h3>second_h</h3><div style="font-size:28px;font-weight:900;font-family:var(--lp-mono);">${esc(cur.second)}</div></div>
            <div class="ws-info-card mint" style="text-align:center;"><h3>temp (暫存杯)</h3><div style="font-size:28px;font-weight:900;font-family:var(--lp-mono);">${esc(cur.temp)}</div></div>
          </div>
          <div class="ws-callout ${mode === "broken" && step > 0 ? "" : "mint"}">${esc(cur.note)}</div>`;
        container.querySelectorAll("[data-m]").forEach((b) =>
          b.addEventListener("click", () => { mode = b.dataset.m; step = 0; renderSwap(); }),
        );
        $("swap-next").addEventListener("click", () => { step = (step + 1) % steps.length; renderSwap(); });
        $("swap-reset").addEventListener("click", () => { step = 0; renderSwap(); });
      };
      renderSwap();
      return;
    }

    if (w === "truth-switchboard") {
      let hasTicket = true;
      let isMember = false;
      const renderBoard = () => {
        const fast = hasTicket || isMember;
        const vip = hasTicket && isMember;
        const blocked = !hasTicket;
        container.innerHTML = `
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
            <button type="button" class="lp-btn ${hasTicket ? "lp-btn-mint" : "lp-btn-secondary"}" id="sw-ticket">has_ticket（已購票）：${hasTicket ? "True" : "False"}</button>
            <button type="button" class="lp-btn ${isMember ? "lp-btn-plum" : "lp-btn-secondary"}" id="sw-member">is_member（為會員）：${isMember ? "True" : "False"}</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">
            <div class="ws-info-card ${fast ? "mint" : "coral"}"><h3>快速通道（ticket OR member）</h3><p>結果：<strong>${fast ? "True · 放行！" : "False · 擋下"}</strong></p></div>
            <div class="ws-info-card ${vip ? "mint" : "coral"}"><h3>VIP 贈禮（ticket AND member）</h3><p>結果：<strong>${vip ? "True · 贈送限定禮！" : "False · 資格不符"}</strong></p></div>
            <div class="ws-info-card ${blocked ? "amber" : "sky"}"><h3>無票警示（NOT has_ticket）</h3><p>結果：<strong>${blocked ? "True · 引導至售票口" : "False · 可正常驗票"}</strong></p></div>
          </div>`;
        $("sw-ticket").addEventListener("click", () => { hasTicket = !hasTicket; renderBoard(); });
        $("sw-member").addEventListener("click", () => { isMember = !isMember; renderBoard(); });
      };
      renderBoard();
      return;
    }

    if (w === "ai-bug-auditor") {
      const cases = [
        { label: "顧客 A (4000, 'normal')", aiOut: "3600 元（只打 9 折！）", rightOut: "3200 元（應打 8 折）", bug: "Bug 1 · 順序遮蔽：>=1000 排在 >=3000 前面，滿 3000 永遠走不到 8 折！" },
        { label: "顧客 B (1200, ' vip ')", aiOut: "1080 元（沒折 VIP 100 元！）", rightOut: "980 元（9 折後再折 100）", bug: "Bug 2 · 未清理字串：沒做 .strip().upper()，前後空白與小寫讓會員失效！" },
        { label: "顧客 C (50, 'VIP')", aiOut: "-50 元（店家倒貼 50 元！）", rightOut: "0 元（最低 0 元不倒貼）", bug: "Bug 3 · 缺少下限保底：price - 100 沒加 max(0, ...) 變負數！" },
        { label: "顧客 D (-500, 'VIP')", aiOut: "-600 元（駭客輸入負數爽領錢！）", rightOut: "0 元（直接攔截負數金額）", bug: "Bug 4 · 缺少邊界守門員：沒在第一行攔截 amount <= 0！" },
      ];
      let cur = 0;
      const renderAudit = () => {
        const c = cases[cur];
        container.innerHTML = `
          <div class="ws-pill-row">
            ${cases.map((x, i) => `<button type="button" class="ws-pill ${i === cur ? "is-active" : ""}" data-ci="${i}">${esc(x.label)}</button>`).join("")}
          </div>
          <div class="ws-card-grid">
            <div class="ws-info-card coral"><h3>AI 錯誤版實際算出（完全沒報錯！）</h3><p style="font-size:16px;font-weight:900;color:#b53424;">${esc(c.aiOut)}</p></div>
            <div class="ws-info-card mint"><h3>正確規格應收</h3><p style="font-size:16px;font-weight:900;color:#0f684d;">${esc(c.rightOut)}</p></div>
          </div>
          <div class="ws-callout amber" style="margin-top:10px;"><strong>法醫診斷結果：</strong>${esc(c.bug)}</div>`;
        container.querySelectorAll("[data-ci]").forEach((b) =>
          b.addEventListener("click", () => { cur = Number(b.dataset.ci); renderAudit(); }),
        );
      };
      renderAudit();
      return;
    }

    if (w === "monte-carlo") {
      let mode = "birthday";
      let trials = 10000;
      const meta = {
        birthday: { name: "23 人生日悖論", guess: "6.3%", theory: 50.73 },
        monty: { name: "三門問題（堅持換門）", guess: "50.0%", theory: 66.67 },
        gacha: { name: "1% 抽卡 100 抽至少中 1 張", guess: "100.0%", theory: 63.40 },
      };
      const runSim = () => {
        let hits = 0;
        for (let t = 0; t < trials; t++) {
          if (mode === "birthday") {
            const seen = new Set();
            let dup = false;
            for (let i = 0; i < 23; i++) {
              const d = Math.floor(Math.random() * 365);
              if (seen.has(d)) { dup = true; break; }
              seen.add(d);
            }
            if (dup) hits++;
          } else if (mode === "monty") {
            const car = Math.floor(Math.random() * 3);
            const pick = Math.floor(Math.random() * 3);
            if (pick !== car) hits++;
          } else {
            let won = false;
            for (let i = 0; i < 100; i++) if (Math.random() < 0.01) { won = true; break; }
            if (won) hits++;
          }
        }
        return ((hits / trials) * 100).toFixed(2);
      };
      const renderMc = () => {
        const exp = Number(runSim());
        const m = meta[mode];
        container.innerHTML = `
          <div class="ws-pill-row">
            ${Object.entries(meta).map(([k, v]) => `<button type="button" class="ws-pill ${k === mode ? "is-active" : ""}" data-mc="${k}">${esc(v.name)}</button>`).join("")}
            <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="mc-t100">跑 100 次</button>
            <button type="button" class="lp-btn lp-btn-primary lp-btn-sm" id="mc-t10000">跑 10,000 次</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">
            <div class="ws-info-card amber" style="text-align:center;"><h3>常見人類直覺</h3><div style="font-size:26px;font-weight:900;">${m.guess}</div></div>
            <div class="ws-info-card coral" style="text-align:center;"><h3>電腦實測（${trials.toLocaleString()} 次）</h3><div style="font-size:26px;font-weight:900;color:var(--lp-coral);">${exp}%</div></div>
            <div class="ws-info-card mint" style="text-align:center;"><h3>數學理論值</h3><div style="font-size:26px;font-weight:900;color:var(--lp-mint);">${m.theory}%</div></div>
          </div>`;
        container.querySelectorAll("[data-mc]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mc; renderMc(); }));
        $("mc-t100").addEventListener("click", () => { trials = 100; renderMc(); });
        $("mc-t10000").addEventListener("click", () => { trials = 10000; renderMc(); });
      };
      renderMc();
      return;
    }

    if (w === "sort-search-lab") {
      let arr = [172, 158, 169, 152, 165];
      let round = 0;
      let low = 1, high = 1000, target = 731, cuts = 0;
      const renderLab = () => {
        const mid = Math.floor((low + high) / 2);
        container.innerHTML = `
          <div class="ws-card-grid">
            <div class="ws-info-card sky">
              <h3>選擇排序擂台（第 ${round} / ${arr.length - 1} 輪）</h3>
              <div style="display:flex;gap:8px;margin:10px 0;">
                ${arr.map((v, i) => `<div style="flex:1;text-align:center;padding:8px 4px;border-radius:9px;background:${i < round ? "#e9faf4" : "#fff"};border:1.5px solid ${i < round ? "#1a9b74" : "#b8d6ee"};font-family:var(--lp-mono);font-weight:800;">${v}</div>`).join("")}
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="lp-btn lp-btn-primary lp-btn-sm" id="ss-step">執行下一輪選最矮</button>
                <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="ss-reset">重置</button>
              </div>
            </div>
            <div class="ws-info-card plum">
              <h3>二分搜尋切西瓜（在 1~1000 找 ${target}）</h3>
              <p style="font-family:var(--lp-mono);font-weight:800;margin:8px 0;">目前區間：[${low} ～ ${high}] ｜ 中間值 mid = ${mid} ｜ 已切 ${cuts} 刀</p>
              <div style="display:flex;gap:8px;">
                <button type="button" class="lp-btn lp-btn-plum lp-btn-sm" id="bs-step">${mid === target ? "找到了！" : "對半切一刀"}</button>
                <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="bs-reset">重置</button>
              </div>
            </div>
          </div>`;
        $("ss-step").addEventListener("click", () => {
          if (round < arr.length - 1) {
            let minI = round;
            for (let j = round + 1; j < arr.length; j++) if (arr[j] < arr[minI]) minI = j;
            [arr[round], arr[minI]] = [arr[minI], arr[round]];
            round++;
            renderLab();
          }
        });
        $("ss-reset").addEventListener("click", () => { arr = [172, 158, 169, 152, 165]; round = 0; renderLab(); });
        $("bs-step").addEventListener("click", () => {
          const m = Math.floor((low + high) / 2);
          if (m === target || low > high) return;
          cuts++;
          if (m < target) low = m + 1;
          else high = m - 1;
          renderLab();
        });
        $("bs-reset").addEventListener("click", () => { low = 1; high = 1000; cuts = 0; renderLab(); });
      };
      renderLab();
    }
  }

  // ============================================================
  // RENDER ACTIVE SLIDE
  // ============================================================
  function renderSlide() {
    if (!activeUnit) return;
    activeCm = null;
    const slides = activeUnit.slides;
    const s = slides[slideIdx];
    const stage = $("ws-stage");

    state.lastUnit = activeUnit.id;
    state.lastSlide = s.id;

    $("ws-counter").textContent = `${activeUnit.badge} · 第 ${slideIdx + 1} / ${slides.length} 頁`;
    $("ws-prev-btn").disabled = slideIdx <= 0;
    $("ws-next-btn").textContent = slideIdx >= slides.length - 1 ? "前往本主題課後 AI 作業 →" : "下一頁 →";

    let html = `
      <div class="ws-slide-head">
        <div>
          <span class="ws-step-pill">${esc(s.step || "")}</span>
          <h1>${esc(s.title)}</h1>
          <p class="ws-lead">${esc(s.lead || "")}</p>
        </div>
      </div>`;

    if (s.heroImage && s.kind !== "experiment") {
      html += `<img class="ws-banner-img" src="${esc(s.heroImage)}" alt="${esc(s.title)}">`;
    }

    if (s.cards && s.cards.length) {
      html += `<div class="ws-card-grid">${s.cards.map((c) => `<div class="ws-info-card ${esc(c.tone || "")}"><h3>${esc(c.label)}</h3><p>${c.body}</p></div>`).join("")}</div>`;
    }

    if (s.kind === "experiment") {
      html += `<div class="ws-widget-box" id="ws-widget-host"></div>`;
    }

    if (s.anatomy) {
      html += `<div class="ws-anatomy">
        <h3>${esc(s.anatomy.title)}</h3>
        <pre class="ws-code-block">${esc(s.anatomy.code)}</pre>
        <ul>${(s.anatomy.lines || []).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      </div>`;
    }

    // ---- CHECK (Code Reading MCQ right on slide!) ----
    if (s.kind === "check") {
      const rec = state.checks?.[s.checkId];
      html += `<pre class="ws-code-block">${esc(s.code || "")}</pre>
        <div style="font-size:15px;font-weight:800;color:var(--lp-ink);">${esc(s.question)}</div>
        <div class="ws-opts" id="ws-check-opts">
          ${(s.options || []).map((opt, idx) => {
            let cls = "";
            if (rec) {
              if (idx === s.correct && (rec.correct || showTeacherHints)) cls = "is-correct";
              else if (idx === rec.selected && !rec.correct) cls = "is-wrong";
            } else if (showTeacherHints && idx === s.correct) cls = "is-correct";
            return `<button type="button" class="ws-opt ${cls}" data-copt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`;
          }).join("")}
        </div>`;
      if (rec || showTeacherHints) {
        const ok = rec?.correct || showTeacherHints;
        html += `<div class="ws-fb ${ok ? "ok" : "bad"}">
          ${ok
            ? `<strong>${rec?.correct ? "答對了！" : "講師解析："}逐行追蹤：</strong><br>${(s.trace || []).map((t) => "• " + esc(t)).join("<br>")}<br><strong>核心口訣：</strong>${esc(s.takeaway || "")}`
            : `<strong>再仔細追蹤一次每一行的變數值！</strong>這題已暫時收入你的待複習錯題清單，選對之後就會自動消滅。`}
        </div>`;
      }
    }

    // ---- BEBRAS (Challenge + Reasoning Note saved directly to D1!) ----
    if (s.kind === "bebras") {
      const rec = state.bebras?.[s.bebrasId] || {};
      html += `<div class="ws-info-card amber"><p style="white-space:pre-line;color:var(--lp-ink);font-size:14px;">${esc(s.story)}</p></div>
        ${renderBebrasVisual(s.visualType)}
        <div style="font-size:15px;font-weight:800;color:var(--lp-plum);">${esc(s.question)}</div>
        <div class="ws-opts" id="ws-bebras-opts">
          ${(s.options || []).map((opt, idx) => {
            let cls = "";
            if (rec.selected !== undefined) {
              if (idx === s.correct && (rec.correct || showTeacherHints)) cls = "is-correct";
              else if (idx === rec.selected && !rec.correct) cls = "is-wrong";
            } else if (showTeacherHints && idx === s.correct) cls = "is-correct";
            return `<button type="button" class="ws-opt ${cls}" data-bopt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`;
          }).join("")}
        </div>
        <div><button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="ws-bhint-btn">顯示思考提示</button></div>
        <div class="ws-callout sky" id="ws-bhint-box" hidden><strong>思考提示：</strong>${esc(s.hint)}</div>
        ${rec.selected !== undefined || showTeacherHints ? `<div class="ws-fb ${rec.correct || showTeacherHints ? "ok" : "bad"}">
          ${rec.correct || showTeacherHints ? `<strong>完整推理解析：</strong>${esc(s.explain)}` : "這題藏著運算思維陷阱喔，點上方「顯示思考提示」再推演一次！"}
        </div>` : ""}
        <div class="lp-field" style="margin:4px 0 0;">
          <label for="ws-bnote">${esc(s.notePrompt || "寫下你的解題思考筆記（自動雲端存檔）：")}</label>
          <textarea id="ws-bnote" rows="3" placeholder="把你的推論過程寫下來，系統會自動存入雲端並收進複習手冊...">${esc(rec.note || "")}</textarea>
        </div>`;
    }

    // ---- CODE LAB (CodeMirror 5 + Pyodide Auto-Grader right on slide!) ----
    if (s.kind === "code") {
      const rec = state.labs?.[s.labId] || {};
      html += `<div class="ws-info-card sky"><p style="color:var(--lp-ink);">${s.desc}</p></div>
        <div class="ws-code-split">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:13px;">Python 實作編輯器（自動雲端保存草稿）</strong>
              <span class="lp-badge ${rec.passed ? "approved" : "pending"}" id="ws-lab-badge">${rec.passed ? "已通過驗收" : "挑戰中"}</span>
            </div>
            <div class="ws-cm-wrap"><textarea id="ws-code-ta"></textarea></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              <button type="button" class="lp-btn lp-btn-primary lp-btn-sm" id="ws-run-btn">執行自動驗收並存檔</button>
              <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="ws-hint-btn">解題提示</button>
              <button type="button" class="lp-btn lp-btn-secondary lp-btn-sm" id="ws-sol-btn" ${isInstructor || showTeacherHints || rec.passed || (rec.attempts || 0) >= 2 ? "" : "hidden"}>填入參考寫法</button>
              <button type="button" class="lp-btn lp-btn-ghost lp-btn-sm" id="ws-rst-btn">重置程式碼</button>
            </div>
            <div class="ws-callout amber" id="ws-code-hint" hidden style="margin-top:10px;"><strong>提示：</strong>${esc(s.hint)}</div>
          </div>
          <div>
            <strong style="display:block;font-size:13px;margin-bottom:7px;color:var(--lp-plum);">自動驗收測試（共 ${(s.tests || []).length} 項）</strong>
            <div class="ws-tests" id="ws-test-list">
              ${(s.tests || []).map((t) => `<div class="ws-test-row"><span>${esc(t.label)}</span><span class="lp-badge">待測</span></div>`).join("")}
            </div>
            <div class="ws-console" id="ws-console">寫好程式碼後按「執行自動驗收並存檔」，系統會立刻測試並同步至你的雲端帳號！</div>
          </div>
        </div>`;
    }

    if (s.callout) {
      html += `<div class="ws-callout ${esc(s.callout.tone || "")}"><strong>${esc(s.callout.title)}</strong>${esc(s.callout.text)}</div>`;
    }

    if (s.teacherNote && isInstructor && showTeacherHints) {
      html += `<div class="ws-teacher-note"><strong>講師教學引導（僅講師可見）：</strong>${esc(s.teacherNote)}</div>`;
    }

    stage.innerHTML = html;

    // Bind interactive handlers
    if (s.kind === "experiment") {
      const host = $("ws-widget-host");
      if (host) mountWidget(host, s);
    }

    if (s.kind === "check") {
      stage.querySelectorAll("[data-copt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pick = Number(btn.dataset.copt);
          const ok = pick === s.correct;
          const prev = state.checks[s.checkId] || { attempts: 0 };
          state.checks[s.checkId] = {
            selected: pick,
            pick,
            correct: ok,
            ok,
            attempts: (prev.attempts || 0) + 1,
            unitId: activeUnit.id,
            title: s.title,
          };
          persistState();
          renderSlide();
          LPShell.toast(ok ? "答對了！紀錄已同步至雲端" : "已記到待複習錯題，再追蹤一次！");
        });
      });
    }

    if (s.kind === "bebras") {
      $("ws-bhint-btn")?.addEventListener("click", () => {
        const box = $("ws-bhint-box");
        box.hidden = !box.hidden;
      });
      $("ws-bnote")?.addEventListener("input", (e) => {
        state.bebras[s.bebrasId] = {
          ...(state.bebras[s.bebrasId] || {}),
          note: e.target.value,
          unitId: activeUnit.id,
          title: s.title,
        };
        persistState();
      });
      stage.querySelectorAll("[data-bopt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pick = Number(btn.dataset.bopt);
          const ok = pick === s.correct;
          state.bebras[s.bebrasId] = {
            ...(state.bebras[s.bebrasId] || {}),
            selected: pick,
            pick,
            correct: ok,
            ok,
            unitId: activeUnit.id,
            title: s.title,
          };
          persistState();
          renderSlide();
          LPShell.toast(ok ? "解開挑戰！紀錄已同步雲端" : "再試一次，可先看提示！");
        });
      });
    }

    if (s.kind === "code") {
      const rec = state.labs[s.labId] || {};
      const ta = $("ws-code-ta");
      ta.value = rec.code !== undefined ? rec.code : (s.starter || "");
      const cm = window.CodeMirror.fromTextArea(ta, {
        mode: "python", lineNumbers: true, indentUnit: 4, tabSize: 4, matchBrackets: true, autoCloseBrackets: true,
        extraKeys: { Tab: (ed) => ed.replaceSelection("    ", "end") },
      });
      activeCm = cm;
      cm.on("change", () => {
        state.labs[s.labId] = {
          ...(state.labs[s.labId] || { passed: false, attempts: 0 }),
          code: cm.getValue(),
          unitId: activeUnit.id,
          title: s.title,
        };
        persistState();
      });

      $("ws-hint-btn").addEventListener("click", () => { $("ws-code-hint").hidden = !$("ws-code-hint").hidden; });
      $("ws-rst-btn").addEventListener("click", () => cm.setValue(s.starter || ""));
      $("ws-sol-btn").addEventListener("click", () => {
        cm.setValue(s.solution || "");
        LPShell.toast("已填入參考寫法，請逐行讀懂後再執行驗收！");
      });

      $("ws-run-btn").addEventListener("click", async () => {
        const btn = $("ws-run-btn");
        const con = $("ws-console");
        const list = $("ws-test-list");
        const code = cm.getValue();
        btn.disabled = true;
        btn.textContent = "驗收中...";
        con.classList.remove("err");

        const harness = `${code}
import json as _json
_res = []
for _t in ${JSON.stringify(s.tests || [])}:
    try:
        _g = eval(_t["expr"])
        _e = eval(_t["expected"])
        _res.append({"label": _t["label"], "ok": (_g == _e), "got": repr(_g), "exp": repr(_e)})
    except Exception as _ex:
        _res.append({"label": _t["label"], "ok": False, "got": type(_ex).__name__ + ": " + str(_ex), "exp": _t["expected"]})
print("__LAB_JSON__" + _json.dumps(_res, ensure_ascii=False))`;

        try {
          const res = await runPython(harness);
          const prev = state.labs[s.labId] || { passed: false, attempts: 0 };
          const nextAttempts = (prev.attempts || 0) + 1;
          let passed = prev.passed;

          if (res.error) {
            con.classList.add("err");
            con.textContent = res.error + friendlyPyError(res.error);
          } else {
            const cleanLines = [];
            let parsed = null;
            for (const l of res.stdout.trim().split("\n")) {
              if (l.startsWith("__LAB_JSON__")) parsed = JSON.parse(l.slice("__LAB_JSON__".length));
              else if (l) cleanLines.push(l);
            }
            if (parsed) {
              const okCnt = parsed.filter((r) => r.ok).length;
              list.innerHTML = parsed.map((r) => `<div class="ws-test-row ${r.ok ? "pass" : "fail"}">
                <div>
                  <strong>${esc(r.label)}</strong>
                  <div style="font-family:var(--lp-mono);font-size:11.5px;color:var(--lp-ink-soft);">實際: ${esc(r.got)}${r.ok ? "" : " ｜ 預期: " + esc(r.exp)}</div>
                </div>
                <span class="lp-badge ${r.ok ? "approved" : "rejected"}">${r.ok ? "PASS" : "FAIL"}</span>
              </div>`).join("");
              if (okCnt === parsed.length) {
                passed = true;
                con.textContent = `全部驗收通過 (${okCnt}/${parsed.length})！程式碼與紀錄已自動同步至雲端！${cleanLines.length ? "\n" + cleanLines.join("\n") : ""}`;
                LPShell.toast("實作通關！已自動同步雲端");
              } else {
                con.textContent = `通過 ${okCnt}/${parsed.length} 項，對照 FAIL 提示調整看看！${cleanLines.length ? "\n" + cleanLines.join("\n") : ""}`;
              }
            }
          }

          state.labs[s.labId] = {
            code,
            passed,
            attempts: nextAttempts,
            unitId: activeUnit.id,
            title: s.title,
          };
          if (nextAttempts >= 2 || passed) $("ws-sol-btn").hidden = false;
          const badge = $("ws-lab-badge");
          if (passed && badge) { badge.textContent = "已通過驗收"; badge.className = "lp-badge approved"; }
          persistState(true);
        } catch (err) {
          con.classList.add("err");
          con.textContent = err.message;
        } finally {
          btn.disabled = false;
          btn.textContent = "執行自動驗收並存檔";
        }
      });
    }

    renderOutline();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goSlide(idx) {
    if (!activeUnit) return;
    const max = activeUnit.slides.length - 1;
    slideIdx = Math.max(0, Math.min(max, idx));
    renderSlide();
  }

  function selectUnit(unitId, startIdx = 0) {
    activeUnit = window.LP_COURSE.getUnit(unitId);
    if (!activeUnit) return;
    slideIdx = Math.max(0, Math.min(activeUnit.slides.length - 1, startIdx));
    const url = new URL(window.location.href);
    url.searchParams.set("id", activeUnit.id);
    window.history.replaceState(null, "", url.toString());
    document.title = `${activeUnit.shortTitle}｜Telearn 得能教育`;
    renderUnitSwitcher();
    renderSlide();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const requestedUnit = params.get("id");

    const { capabilities, session } = await window.LPShell.init();
    cloudUser = session.authenticated && session.accessStatus === "approved" ? session.user : null;
    isInstructor = Boolean(session.isInstructor);

    if (isInstructor) {
      $("ws-teacher-mode-btn").hidden = false;
    }
    if (cloudUser && capabilities.available) {
      $("ws-sync-btn").hidden = false;
      setSaveBadge(`雲端已連線 (Rev.${session.revision || 0})`, "approved");
    } else {
      setSaveBadge("本機模式", "google");
    }

    let localS = {};
    try {
      const raw = localStorage.getItem(storeKey());
      if (raw) localS = JSON.parse(raw);
    } catch {}
    state = mergeIncomingState(localS, session.state);

    selectUnit(requestedUnit || state.lastUnit || window.LP_COURSE.getUnits()[0]?.id, 0);

    $("ws-unit-select").addEventListener("change", (e) => selectUnit(e.target.value, 0));
    $("ws-prev-btn").addEventListener("click", () => goSlide(slideIdx - 1));
    $("ws-next-btn").addEventListener("click", () => {
      if (slideIdx >= activeUnit.slides.length - 1) {
        window.location.href = `/assignments?unit=${encodeURIComponent(activeUnit.id)}`;
      } else {
        goSlide(slideIdx + 1);
      }
    });

    $("ws-sync-btn").addEventListener("click", () => {
      persistState(true);
      LPShell.toast("正在立即同步至雲端...");
    });

    $("ws-teacher-mode-btn").addEventListener("click", () => {
      showTeacherHints = !showTeacherHints;
      $("ws-teacher-mode-btn").textContent = showTeacherHints ? "隱藏講師引導與解析" : "顯示講師引導與解析";
      renderSlide();
    });

    const togglePresent = () => {
      document.body.classList.toggle("is-presenting");
      $("ws-present-btn").textContent = document.body.classList.contains("is-presenting")
        ? "退出全螢幕 (Esc)"
        : "全螢幕投影 (F)";
      if (activeCm) setTimeout(() => activeCm.refresh(), 50);
    };
    $("ws-present-btn").addEventListener("click", togglePresent);

    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.closest?.(".CodeMirror")) return;
      if (e.key === "ArrowRight") goSlide(slideIdx + 1);
      else if (e.key === "ArrowLeft") goSlide(slideIdx - 1);
      else if (e.key === "f" || e.key === "F") togglePresent();
      else if (e.key === "Escape" && document.body.classList.contains("is-presenting")) togglePresent();
    });

    if (typeof window.loadPyodide === "function") ensurePyodide().catch(() => {});
  });
})();
