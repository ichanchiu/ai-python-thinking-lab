/* Python × AI Interactive Creative Coding Studio Engine — Zero Emojis, Fullscreen Projection, Web Audio Synth, Confetti, 15 Auto-Graded Drills & 3 Mini-Apps */
(function () {
  "use strict";

  const STORAGE_KEY = "py-ai-creative-studio-v6";
  const THEME_KEY = "py-ai-creative-theme";
  const HL = window.PyHighlight;
  const C = window.CURRICULUM;

  let pyodideInstance = null;
  let pyodideLoadingPromise = null;
  let currentUnit = 0;

  const units = Array.from(document.querySelectorAll(".unit-panel"));
  const totalUnits = units.length;

  /* ===== State Persistence (XP, Streak, Passed Drills/Quizzes, Notes) ===== */
  let state = {
    xp: 0,
    streak: 0,
    doneDrills: {},
    doneQuizzes: {},
    doneBugs: {},
    doneExtras: {}, // s1p, sim, p3
    notes: {}
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      state = Object.assign(state, saved);
    }
  } catch (e) {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ===== Toast ===== */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("已複製到剪貼簿")).catch(() => fallbackCopy(text));
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast("已複製到剪貼簿"); } catch (e) {}
    document.body.removeChild(ta);
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ===== Celebratory Confetti Particle Burst ===== */
  function fireConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth || 1280;
    canvas.height = window.innerHeight || 800;
    const colors = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#fb7185"];
    const parts = [];
    for (let i = 0; i < 64; i++) {
      parts.push({
        x: canvas.width * (0.25 + Math.random() * 0.5),
        y: canvas.height * 0.32,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 9 - 2,
        size: 5 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 62 + Math.random() * 25,
        rot: Math.random() * 6
      });
    }
    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      parts.forEach((p) => {
        if (p.life > 0) {
          alive = true;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.28;
          p.life -= 1;
          p.rot += 0.14;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, p.life / 80);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      });
      frame++;
      if (alive && frame < 110 && typeof requestAnimationFrame === "function") {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(tick);
  }

  /* ===== Web Audio API Real Synthesizer (Plays Student's Python Melody!) ===== */
  const NOTE_FREQ = {
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77, "C6": 1046.50
  };
  let audioCtx = null;

  function playPythonSynth(data, containerEl) {
    const notes = data.notes || [];
    const bpm = Math.max(50, Math.min(260, Number(data.bpm) || 132));
    const beatSec = 60 / bpm;

    // Render Equalizer Bars
    const barsHtml = notes.map((n, i) => {
      const f = NOTE_FREQ[n.note] || 220;
      const h = n.note === "-" ? 14 : Math.min(100, Math.max(22, Math.round(((f - 240) / 820) * 84 + 22)));
      return `<div class="eq-bar" id="eq-bar-${i}" style="height:${h}%;">${escapeHtml(n.note)}</div>`;
    }).join("");
    containerEl.innerHTML = `
      <div style="width:100%;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12.5px;color:var(--cyan);font-weight:800;">
          <span>WEB AUDIO 實時合成器輸出 · ${bpm} BPM</span>
          <button type="button" class="btn btn-sm btn-primary" id="replay-synth-btn">重播旋律</button>
        </div>
        <div class="eq-stage">${barsHtml}</div>
      </div>`;

    function triggerAudio() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        let t = audioCtx.currentTime + 0.05;
        let offsetMs = 50;
        notes.forEach((n, idx) => {
          const dur = (Number(n.beats) || 1) * beatSec;
          const freq = NOTE_FREQ[n.note];
          if (freq) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.92);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(t);
            osc.stop(t + dur);
          }
          const barIdx = idx;
          setTimeout(() => {
            const b = document.getElementById("eq-bar-" + barIdx);
            if (b) { b.classList.add("playing"); setTimeout(() => b.classList.remove("playing"), Math.max(120, dur * 850)); }
          }, offsetMs);
          t += dur;
          offsetMs += dur * 1000;
        });
      } catch (e) {}
    }

    triggerAudio();
    const replayBtn = document.getElementById("replay-synth-btn");
    if (replayBtn) replayBtn.addEventListener("click", triggerAudio);
  }

  /* ===== Pyodide Runner ===== */
  function setPyStatus(kind, msg) {
    const pill = document.getElementById("pyodide-status");
    const txt = document.getElementById("pyodide-status-text");
    if (!pill || !txt) return;
    pill.classList.remove("ready", "error");
    if (kind === "ready") pill.classList.add("ready");
    if (kind === "error") pill.classList.add("error");
    txt.textContent = msg;
  }

  async function ensurePyodide() {
    if (pyodideInstance) return pyodideInstance;
    if (pyodideLoadingPromise) return pyodideLoadingPromise;
    setPyStatus("loading", "正在載入 Python 引擎…");
    pyodideLoadingPromise = (async () => {
      if (typeof window.loadPyodide !== "function") {
        throw new Error("Pyodide 尚未載入完成，請確認網路連線或稍候重試。");
      }
      const py = await window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/" });
      pyodideInstance = py;
      setPyStatus("ready", "Python 引擎已就緒");
      return py;
    })().catch((err) => {
      pyodideLoadingPromise = null;
      setPyStatus("error", "引擎載入失敗");
      throw err;
    });
    return pyodideLoadingPromise;
  }

  function friendlyHint(errText) {
    const s = String(errText || "");
    if (s.includes("IndentationError")) return "\n[除錯提示] 縮排沒有對齊：if / for / def 冒號下一行請縮排 4 格空白（按 Tab 即可）。";
    if (s.includes("SyntaxError")) return "\n[除錯提示] 語法錯誤：檢查冒號 :、括號 () 或引號 \"\" 是否成對。";
    if (s.includes("NameError")) return "\n[除錯提示] 變數或函式名稱拼字錯誤，或尚未定義就先使用。";
    if (s.includes("TypeError")) return "\n[除錯提示] 型態不相容：例如把字串與數字直接相加，或呼叫了沒寫 return 的函式得到 None。";
    if (s.includes("ZeroDivisionError")) return "\n[除錯提示] 發生除以零！除法前務必檢查分母是否大於 0。";
    return "";
  }

  async function runPythonScript(code) {
    const py = await ensurePyodide();
    const wrapper = `
import io, sys, traceback
_buf = io.StringIO()
_old = sys.stdout
sys.stdout = _buf
_err = ""
try:
    exec(${JSON.stringify(code)}, {})
except Exception:
    _err = traceback.format_exc()
finally:
    sys.stdout = _old
(_buf.getvalue(), _err)
`;
    const res = await py.runPythonAsync(wrapper);
    const arr = res.toJs();
    if (res.destroy) res.destroy();
    return { stdout: arr[0] || "", error: arr[1] || "" };
  }

  /* ===== Editor Value Helper ===== */
  function setEditorValue(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = val;
    if (HL && HL.refreshEditor) HL.refreshEditor(el);
  }

  /* ===== HUD, Badges & Sidebar Builder ===== */
  const GROUPS = [
    { key: "intro", label: "動機解鎖 · 25 min" },
    { key: "s1", label: "第 1 堂 · 條件與決策 App" },
    { key: "s2", label: "第 2 堂 · 迴圈與科學驗證" },
    { key: "s3", label: "第 3 堂 · 函式與壓軸作品" }
  ];

  function buildSidebar() {
    const nav = document.getElementById("sidebar-nav");
    if (!nav) return;
    let html = "";
    GROUPS.forEach((g) => {
      const items = units.filter((u) => u.dataset.group === g.key);
      html += `<div class="nav-group"><div class="nav-group-title"><span>${g.label}</span></div>`;
      items.forEach((u) => {
        const idx = Number(u.dataset.unit);
        html += `<button type="button" class="nav-item" data-nav-unit="${idx}">
          <span class="nav-badge" id="nav-badge-${idx}">${String(idx + 1).padStart(2, "0")}</span>
          <span>${escapeHtml(u.dataset.title || "")}<span class="nav-meta">${escapeHtml(u.dataset.time || "")}</span></span>
        </button>`;
      });
      html += `</div>`;
    });
    nav.innerHTML = html;
    nav.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        goToUnit(Number(btn.dataset.navUnit));
        const sb = document.getElementById("course-sidebar");
        if (sb) sb.classList.remove("open");
      });
    });
  }

  function awardXP(amount, reason, celebrate) {
    state.xp += amount;
    state.streak += 1;
    saveState();
    updateHUD();
    showToast(`${reason} (+${amount} XP)`);
    if (celebrate) fireConfetti();
  }

  function updateHUD() {
    const drillDone = Object.keys(state.doneDrills).filter((k) => state.doneDrills[k]).length;
    const quizDone = Object.keys(state.doneQuizzes).filter((k) => state.doneQuizzes[k]).length;
    const bugDone = Object.keys(state.doneBugs).filter((k) => state.doneBugs[k]).length;
    const extraDone = Object.keys(state.doneExtras).filter((k) => state.doneExtras[k]).length;
    const totalDone = drillDone + quizDone + bugDone + extraDone;
    const totalTarget = Object.keys(C.DRILLS).length + Object.keys(C.QUIZZES).length + Object.keys(C.BUG_DETECTIVES).length + 3; // 15 + 7 + 2 + 3 = 27

    const xpEl = document.getElementById("hud-xp");
    const stEl = document.getElementById("hud-streak");
    const txtEl = document.getElementById("sidebar-progress-text");
    const fillEl = document.getElementById("sidebar-progress-fill");
    if (xpEl) xpEl.textContent = `${state.xp} XP`;
    if (stEl) stEl.textContent = `連勝 ${state.streak}`;
    if (txtEl) txtEl.textContent = `${totalDone} / ${totalTarget}`;
    if (fillEl) fillEl.style.width = `${Math.min(100, Math.round((totalDone / totalTarget) * 100))}%`;

    // Unlock Medals
    const s1Keys = ["d1a", "d1b", "d1c", "d1d", "d1e", "d1f"];
    const s2Keys = ["d2a", "d2b", "d2c", "d2d", "d2e", "d2f", "d2g"];
    const s3Keys = ["d3a", "d3b", "d3c", "d3d"];
    const medals = {
      s1: s1Keys.every((k) => state.doneDrills[k]),
      s2: s2Keys.every((k) => state.doneDrills[k]),
      s3: s3Keys.every((k) => state.doneDrills[k]),
      quiz: quizDone + bugDone >= 6
    };
    document.querySelectorAll(".mini-medal").forEach((m) => {
      m.classList.toggle("unlocked", !!medals[m.dataset.medal]);
    });

    // Mark completed nav units
    const unitDrills = {};
    Object.entries(C.DRILLS).forEach(([k, d]) => {
      if (!unitDrills[d.unit]) unitDrills[d.unit] = [];
      unitDrills[d.unit].push(k);
    });
    units.forEach((u) => {
      const idx = Number(u.dataset.unit);
      const navBtn = document.querySelector(`.nav-item[data-nav-unit="${idx}"]`);
      if (!navBtn) return;
      let isDone = false;
      if (unitDrills[idx]) isDone = unitDrills[idx].every((k) => state.doneDrills[k]);
      else if (idx === 4) isDone = !!state.doneExtras.s1p;
      else if (idx === 8) isDone = !!state.doneExtras.sim;
      else if (idx === 11) isDone = !!state.doneExtras.p3;
      else if (idx === 1) isDone = !!state.doneQuizzes.q_u1;
      navBtn.classList.toggle("done", isDone);
    });
  }

  function goToUnit(idx) {
    currentUnit = Math.max(0, Math.min(totalUnits - 1, idx));
    units.forEach((u, i) => u.classList.toggle("active", i === currentUnit));
    document.querySelectorAll(".nav-item").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.navUnit) === currentUnit);
    });
    const label = `關卡 ${currentUnit + 1} / ${totalUnits}`;
    const c1 = document.getElementById("unit-counter");
    const c2 = document.getElementById("hud-slide-counter");
    if (c1) c1.textContent = label;
    if (c2) c2.textContent = `${currentUnit + 1} / ${totalUnits}`;
    ["prev-unit-btn", "hud-prev-btn"].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = currentUnit === 0; });
    ["next-unit-btn", "hud-next-btn"].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = currentUnit === totalUnits - 1; });

    // Refresh syntax editors inside newly active unit
    const activePanel = units[currentUnit];
    if (activePanel && HL && HL.refreshEditor) {
      activePanel.querySelectorAll("textarea.code-input").forEach((ta) => HL.refreshEditor(ta));
    }
    if (currentUnit === 12) syncMirror();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ===== Fullscreen Projection Mode (Fullscreen API + Present Mode CSS) ===== */
  function setPresentMode(on) {
    document.body.classList.toggle("present-mode", on);
    const btn = document.getElementById("present-toggle-btn");
    if (btn) btn.classList.toggle("active", on);
    if (on) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      showToast("已進入全螢幕投影模式（← / → 切換關卡，Esc 退出）");
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }

  document.getElementById("present-toggle-btn").addEventListener("click", () => {
    setPresentMode(!document.body.classList.contains("present-mode"));
  });
  document.getElementById("hud-exit-btn").addEventListener("click", () => setPresentMode(false));
  document.getElementById("hud-prev-btn").addEventListener("click", () => goToUnit(currentUnit - 1));
  document.getElementById("hud-next-btn").addEventListener("click", () => goToUnit(currentUnit + 1));
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && document.body.classList.contains("present-mode")) {
      document.body.classList.remove("present-mode");
      const btn = document.getElementById("present-toggle-btn");
      if (btn) btn.classList.remove("active");
    }
  });

  document.getElementById("prev-unit-btn").addEventListener("click", () => goToUnit(currentUnit - 1));
  document.getElementById("next-unit-btn").addEventListener("click", () => goToUnit(currentUnit + 1));
  document.getElementById("sidebar-toggle-btn").addEventListener("click", () => {
    document.getElementById("course-sidebar").classList.toggle("open");
  });

  // Keyboard shortcuts (F for projection, Left/Right arrows outside inputs)
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
    if (e.key === "ArrowRight") goToUnit(currentUnit + 1);
    else if (e.key === "ArrowLeft") goToUnit(currentUnit - 1);
    else if (e.key === "f" || e.key === "F") setPresentMode(!document.body.classList.contains("present-mode"));
    else if (e.key === "Escape" && document.body.classList.contains("present-mode")) setPresentMode(false);
  });

  /* ===== Theme & Teacher Mode ===== */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) btn.textContent = t === "light" ? "星夜模式" : "日光模式";
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }
  applyTheme(localStorage.getItem(THEME_KEY) || "dark");
  document.getElementById("theme-toggle-btn").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(cur === "dark" ? "light" : "dark");
  });

  const teacherBtn = document.getElementById("teacher-toggle-btn");
  teacherBtn.addEventListener("click", () => {
    const on = document.body.classList.toggle("teacher-mode");
    teacherBtn.classList.toggle("active", on);
  });

  /* ===== UNIT 0: 6 Magic Demos (with Real Web Audio Synth & SVG Visualizers) ===== */
  let activeMagic = "synth";
  function loadMagic(key) {
    activeMagic = key;
    const item = C.MAGIC_DEMOS[key];
    document.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.magic === key));
    document.getElementById("magic-title").textContent = item.title;
    document.getElementById("magic-desc").textContent = item.desc;
    setEditorValue("magic-code", item.code);
    document.getElementById("magic-console").textContent = "按下「執行並生成即時成果」，也可以改程式碼裡的參數再跑一次。";
  }

  function renderStarMapSVG(me, songs) {
    const w = 360, h = 230, pad = 28;
    const sx = (v) => pad + (v / 10) * (w - pad * 2);
    const sy = (v) => h - pad - (v / 10) * (h - pad * 2);
    const mx = sx(me[0]), my = sy(me[1]);
    let lines = "", dots = "";
    songs.forEach((s, i) => {
      const px = sx(s.x), py = sy(s.y);
      if (i < 3) {
        lines += `<line x1="${mx}" y1="${my}" x2="${px}" y2="${py}" stroke="${i === 0 ? "#34d399" : "#38bdf8"}" stroke-width="${i === 0 ? 2.4 : 1.2}" stroke-dasharray="${i === 0 ? "" : "4 3"}" opacity="0.85"/>`;
      }
      dots += `<circle cx="${px}" cy="${py}" r="${i === 0 ? 7 : 5}" fill="${i === 0 ? "#34d399" : "#a78bfa"}" stroke="#080d1a" stroke-width="1.5"/>
               <text x="${px + 8}" y="${py + 4}" fill="#e2e8f0" font-size="11" font-family="Noto Sans TC,sans-serif">${escapeHtml(s.name)} (${s.dist})</text>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:440px;background:#060a14;border-radius:12px;border:1px solid rgba(148,175,224,0.2);">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#334155" stroke-width="1"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="#334155" stroke-width="1"/>
      <text x="${w - pad - 48}" y="${h - 8}" fill="#94a3b8" font-size="10">能量 Energy →</text>
      <text x="6" y="18" fill="#94a3b8" font-size="10">↑ 愉悅度</text>
      ${lines}${dots}
      <circle cx="${mx}" cy="${my}" r="8" fill="#fbbf24" stroke="#fff" stroke-width="2"/>
      <text x="${mx + 10}" y="${my - 6}" fill="#fbbf24" font-size="11.5" font-weight="800">YOU (${me[0]}, ${me[1]})</text>
    </svg>`;
  }

  function renderBarsHTML(title, items) {
    const rows = items.map((it) => `
      <div style="margin-bottom:9px;">
        <div style="display:flex;justify-content:space-between;font-size:12.8px;font-weight:700;margin-bottom:3px;">
          <span>${escapeHtml(it.label)}</span>
          <span style="color:var(--cyan);font-family:var(--font-mono);">${escapeHtml(String(it.val))}${escapeHtml(it.unit || "")} (${it.pct}%)</span>
        </div>
        <div style="height:10px;border-radius:999px;background:rgba(148,175,224,0.16);overflow:hidden;">
          <div style="height:100%;width:${Math.min(100, Math.max(4, it.pct))}%;background:linear-gradient(90deg,#38bdf8,#a78bfa,#34d399);border-radius:999px;"></div>
        </div>
      </div>`).join("");
    return `<div style="width:100%;"><div style="font-size:13.5px;font-weight:800;margin-bottom:10px;color:var(--cyan);">${escapeHtml(title)}</div>${rows}</div>`;
  }

  document.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadMagic(b.dataset.magic)));
  document.getElementById("magic-reset-btn").addEventListener("click", () => loadMagic(activeMagic));
  document.getElementById("magic-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("magic-run-btn");
    const con = document.getElementById("magic-console");
    const vis = document.getElementById("magic-visual");
    btn.disabled = true; btn.textContent = "執行中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("magic-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((line) => {
          if (line.startsWith("__DEMO_SYNTH__")) {
            playPythonSynth(JSON.parse(line.slice("__DEMO_SYNTH__".length)), vis);
          } else if (line.startsWith("__DEMO_ART__")) {
            const segs = JSON.parse(line.slice("__DEMO_ART__".length));
            const lines = segs.map((s) => `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${s.color}" stroke-width="2" stroke-linecap="round"/>`).join("");
            vis.innerHTML = `<svg viewBox="0 0 320 240" style="width:100%;max-width:420px;background:#050912;border-radius:12px;">${lines}</svg>`;
          } else if (line.startsWith("__DEMO_PIXEL__")) {
            const grid = JSON.parse(line.slice("__DEMO_PIXEL__".length));
            const cols = grid[0] ? grid[0].length : 9;
            const palette = { 0: "#111b2e", 1: "#38bdf8", 2: "#fbbf24", 3: "#fb7185", 4: "#a78bfa" };
            const cells = grid.flat().map((v) => `<div class="pixel-cell" style="background:${palette[v] || "#34d399"};box-shadow:${v ? "0 0 10px " + (palette[v] || "#34d399") : "none"};"></div>`).join("");
            vis.innerHTML = `<div class="pixel-grid" style="grid-template-columns:repeat(${cols},24px);">${cells}</div>`;
          } else if (line.startsWith("__DEMO_PWD__")) {
            const d = JSON.parse(line.slice("__DEMO_PWD__".length));
            const color = d.score >= 80 ? "#34d399" : d.score >= 50 ? "#fbbf24" : "#fb7185";
            vis.innerHTML = `<div style="width:100%;text-align:center;">
              <div style="font-size:12px;color:var(--muted);font-weight:800;">GPU 暴力破解估計時間</div>
              <div style="font-family:var(--font-display);font-size:32px;font-weight:900;color:${color};margin:6px 0;">${escapeHtml(d.label)}</div>
              <div style="height:12px;border-radius:999px;background:rgba(148,175,224,0.16);overflow:hidden;margin:10px 0;">
                <div style="height:100%;width:${d.score}%;background:${color};border-radius:999px;"></div>
              </div>
              <div style="font-size:13px;color:var(--ink-secondary);">字元池 ${d.pool} 種 · 密碼長度 ${d.len} 碼 · 安全分 ${d.score}/100</div>
            </div>`;
          } else if (line.startsWith("__DEMO_MUSIC__")) {
            const d = JSON.parse(line.slice("__DEMO_MUSIC__".length));
            vis.innerHTML = renderStarMapSVG(d.me, d.songs);
          } else if (line.startsWith("__DEMO_CHART__")) {
            const d = JSON.parse(line.slice("__DEMO_CHART__".length));
            vis.innerHTML = renderBarsHTML(d.title, d.items);
          } else clean.push(line);
        });
        con.textContent = clean.join("\n") || "> 執行完成";
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行並生成即時成果"; }
  });

  /* ===== UNIT 1: CMU Cards & Multiplier ===== */
  const cmuGrid = document.getElementById("cmu-cards-grid");
  cmuGrid.innerHTML = C.CMU_CARDS.map((card) => `
    <div class="reveal-card">
      <div class="rc-tag">${card.tag}</div>
      <div class="rc-q">${card.q}</div>
      <div class="rc-hint">點擊翻開深度解析</div>
      <div class="rc-body">${card.body}</div>
    </div>`).join("");
  cmuGrid.querySelectorAll(".reveal-card").forEach((c) => c.addEventListener("click", () => c.classList.toggle("open")));
  document.getElementById("cmu-toggle-all").addEventListener("click", () => {
    const cards = Array.from(cmuGrid.querySelectorAll(".reveal-card"));
    const allOpen = cards.every((c) => c.classList.contains("open"));
    cards.forEach((c) => c.classList.toggle("open", !allOpen));
  });

  const multBase = document.getElementById("mult-base");
  const multAi = document.getElementById("mult-ai");
  function updateMult() {
    const b = Number(multBase.value), a = Number(multAi.value), prod = b * a;
    document.getElementById("mult-base-val").textContent = b;
    document.getElementById("mult-ai-val").textContent = a;
    document.getElementById("mult-score").textContent = prod;
    const msg = document.getElementById("mult-msg");
    if (b === 0) msg.textContent = "基數為 0 時，AI 再強（0 × 20）結果依然是 0：完全無法判斷對錯與下達精準指令。";
    else if (b <= 3) msg.textContent = "剛起步階段：開始能看懂基礎程式，搭配 AI 已經能加速探索，繼續把基數墊高！";
    else if (b <= 7) msg.textContent = "穩健成長：你聽得懂程式語言、抓得住沉默 Bug，AI 開始成為你的強力副駕駛。";
    else msg.textContent = "高槓桿架構師：你懂問題、懂架構又能驗收，一個人就能做出過去要團隊才做得到的成品！";
  }
  multBase.addEventListener("input", updateMult);
  multAi.addEventListener("input", updateMult);
  updateMult();

  /* ===== Pop Quizzes Renderer (隨堂測驗) ===== */
  function renderQuiz(slotId, qObj) {
    const slot = document.getElementById(slotId);
    if (!slot || !qObj) return;
    const solved = !!state.doneQuizzes[qObj.id];
    const optsHtml = qObj.options.map((opt, idx) => {
      const cls = solved ? (idx === qObj.correct ? "correct" : "") : "";
      return `<button type="button" class="quiz-opt ${cls}" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}</button>`;
    }).join("");
    slot.innerHTML = `
      <div class="quiz-head">
        <span class="quiz-tag">${escapeHtml(qObj.tag)}</span>
        <span class="drill-status ${solved ? "pass" : ""}">${solved ? "已答對 (+30 XP)" : "隨堂快答 +30 XP"}</span>
      </div>
      <div class="quiz-q">${escapeHtml(qObj.q)}</div>
      <div class="quiz-opts">${optsHtml}</div>
      <div class="quiz-feedback ${solved ? "show ok" : ""}">${solved ? escapeHtml(qObj.explain) : ""}</div>`;

    slot.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pick = Number(btn.dataset.qidx);
        const fb = slot.querySelector(".quiz-feedback");
        const isRight = pick === qObj.correct;
        slot.querySelectorAll(".quiz-opt").forEach((b, i) => {
          b.classList.remove("wrong", "correct");
          if (i === pick && !isRight) b.classList.add("wrong");
          if (i === qObj.correct && isRight) b.classList.add("correct");
        });
        fb.classList.add("show");
        if (isRight) {
          fb.className = "quiz-feedback show ok";
          fb.textContent = qObj.explain;
          if (!state.doneQuizzes[qObj.id]) {
            state.doneQuizzes[qObj.id] = true;
            awardXP(30, "隨堂測驗答對！", true);
            slot.querySelector(".drill-status").classList.add("pass");
            slot.querySelector(".drill-status").textContent = "已答對 (+30 XP)";
          }
        } else {
          fb.className = "quiz-feedback show bad";
          fb.textContent = "再想一下！提示：注意 Python 語法細節與真實執行順序，再點另一個選項試試。";
          state.streak = 0; saveState(); updateHUD();
        }
      });
    });
  }

  Object.entries(C.QUIZZES).forEach(([uKey, qObj]) => renderQuiz(`quiz-slot-${uKey}`, qObj));

  /* ===== Click-a-Line Bug Detectives ===== */
  function renderBugDetective(slotId, bugObj) {
    const slot = document.getElementById(slotId);
    if (!slot || !bugObj) return;
    const solved = !!state.doneBugs[bugObj.id];
    const linesHtml = bugObj.lines.map((line, i) => `
      <button type="button" class="bug-line-btn ${solved && bugObj.bugLines.includes(i) ? "caught" : ""}" data-line="${i}">
        <span class="ln">${i + 1}</span>
        <span>${HL.highlightPython(line)}</span>
      </button>`).join("");
    slot.innerHTML = `
      <div class="quiz-head">
        <span class="quiz-tag">${escapeHtml(bugObj.tag)}</span>
        <span class="drill-status ${solved ? "pass" : ""}">${solved ? "成功抓包 (+40 XP)" : "點擊程式碼行號抓兇手 +40 XP"}</span>
      </div>
      <div class="quiz-q">${escapeHtml(bugObj.prompt)}</div>
      <div class="bug-line-list">${linesHtml}</div>
      <div class="quiz-feedback ${solved ? "show ok" : ""}">${solved ? escapeHtml(bugObj.explain) : ""}</div>`;

    slot.querySelectorAll(".bug-line-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ln = Number(btn.dataset.line);
        const fb = slot.querySelector(".quiz-feedback");
        if (bugObj.bugLines.includes(ln)) {
          btn.classList.add("caught");
          fb.className = "quiz-feedback show ok";
          fb.textContent = bugObj.explain;
          if (!state.doneBugs[bugObj.id]) {
            state.doneBugs[bugObj.id] = true;
            awardXP(40, "Silent Bug 偵探抓包成功！", true);
            slot.querySelector(".drill-status").classList.add("pass");
            slot.querySelector(".drill-status").textContent = "成功抓包 (+40 XP)";
          }
        } else {
          btn.classList.add("miss");
          setTimeout(() => btn.classList.remove("miss"), 600);
          fb.className = "quiz-feedback show bad";
          fb.textContent = `第 ${ln + 1} 行沒有造成這個邏輯漏洞喔，再仔細讀讀條件順序或數學公式！`;
        }
      });
    });
  }
  renderBugDetective("bug-detective-u3", C.BUG_DETECTIVES.u3);
  renderBugDetective("bug-detective-u10", C.BUG_DETECTIVES.u10);

  /* ===== UNIT 2: Type Collider Toy ===== */
  function loadCollider(idx) {
    const p = C.COLLIDER_PRESETS[idx];
    document.querySelectorAll("#collider-presets .pill-btn").forEach((b, i) => b.classList.toggle("active", i === idx));
    document.getElementById("col-left").textContent = p.left;
    document.getElementById("col-op").textContent = p.op;
    document.getElementById("col-right").textContent = p.right || "（呼叫方法）";
    document.getElementById("col-out").innerHTML = `<div style="color:var(--lime);font-weight:800;">${escapeHtml(p.result)}</div><div style="font-family:var(--font-sans);font-size:12.8px;color:var(--ink-secondary);margin-top:4px;">${escapeHtml(p.note)}</div>`;
  }
  document.querySelectorAll("#collider-presets .pill-btn").forEach((b) => b.addEventListener("click", () => loadCollider(Number(b.dataset.col))));
  loadCollider(0);

  /* ===== UNIT 3: Glowing Flowchart & Boolean Circuit ===== */
  let flowAmt = 4500, flowCorrect = false;
  function renderFlowchart() {
    document.getElementById("flow-amt-label").textContent = flowAmt.toLocaleString();
    document.getElementById("flow-bad-btn").classList.toggle("active", !flowCorrect);
    document.getElementById("flow-good-btn").classList.toggle("active", flowCorrect);
    const hit1 = flowCorrect ? flowAmt >= 3000 : flowAmt >= 1000;
    const hit2 = !hit1 && (flowCorrect ? flowAmt >= 1000 : flowAmt >= 3000);
    const hit3 = !hit1 && !hit2;
    const lbl1 = flowCorrect ? "if amount >= 3000 → 75 折" : "if amount >= 1000 → 9 折";
    const lbl2 = flowCorrect ? "elif amount >= 1000 → 9 折" : "elif amount >= 3000 → 75 折";
    const c = (ok, bad) => ok ? (bad ? "#fb7185" : "#34d399") : "#334155";
    const badHit = !flowCorrect && flowAmt >= 3000;
    document.getElementById("flow-svg-wrap").innerHTML = `
      <svg viewBox="0 0 420 175" style="width:100%;background:#060a14;border-radius:12px;border:1px solid rgba(148,175,224,0.2);">
        <rect x="125" y="10" width="170" height="30" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
        <text x="210" y="30" text-anchor="middle" fill="#f1f5ff" font-size="12" font-weight="700">輸入消費：${flowAmt.toLocaleString()} 元</text>
        <line x1="210" y1="40" x2="210" y2="56" stroke="#38bdf8" stroke-width="2"/>
        <rect x="40" y="56" width="340" height="30" rx="8" fill="${hit1 ? (badHit ? "rgba(251,113,133,0.22)" : "rgba(52,211,153,0.22)") : "#0f172a"}" stroke="${c(hit1, badHit)}" stroke-width="2"/>
        <text x="210" y="76" text-anchor="middle" fill="#f1f5ff" font-size="12" font-family="JetBrains Mono,monospace">${lbl1}</text>
        <line x1="210" y1="86" x2="210" y2="100" stroke="${hit1 ? "#334155" : "#38bdf8"}" stroke-width="2"/>
        <rect x="40" y="100" width="340" height="30" rx="8" fill="${hit2 ? "rgba(52,211,153,0.22)" : "#0f172a"}" stroke="${c(hit2, false)}" stroke-width="2"/>
        <text x="210" y="120" text-anchor="middle" fill="#f1f5ff" font-size="12" font-family="JetBrains Mono,monospace">${lbl2}</text>
        <rect x="115" y="140" width="190" height="26" rx="8" fill="${hit3 ? "rgba(56,189,248,0.22)" : "#0f172a"}" stroke="${hit3 ? "#38bdf8" : "#334155"}" stroke-width="1.5"/>
        <text x="210" y="157" text-anchor="middle" fill="#cbd5e1" font-size="11.5">else → 原價無折扣</text>
      </svg>`;
    const note = document.getElementById("flow-result-note");
    if (badHit) { note.style.color = "var(--coral)"; note.textContent = `掉進沉默 Bug！買 ${flowAmt.toLocaleString()} 元被第一關 >= 1000 截走，只拿到 9 折（少給客人 75 折）！`; }
    else { note.style.color = "var(--lime)"; note.textContent = hit1 ? (flowCorrect ? "正確命中 75 折！" : "命中 9 折。") : hit2 ? "通過第一關後命中 9 折！" : "走進 else 原價結帳。"; }
  }
  document.getElementById("flow-amt-slider").addEventListener("input", (e) => { flowAmt = Number(e.target.value); renderFlowchart(); });
  document.getElementById("flow-bad-btn").addEventListener("click", () => { flowCorrect = false; renderFlowchart(); });
  document.getElementById("flow-good-btn").addEventListener("click", () => { flowCorrect = true; renderFlowchart(); });
  renderFlowchart();

  let boolA = true, boolB = false;
  function renderBool() {
    const btnA = document.getElementById("bool-a-btn");
    const btnB = document.getElementById("bool-b-btn");
    btnA.textContent = `開關 A（寫完作業）= ${boolA ? "True" : "False"}`;
    btnA.className = `btn btn-sm ${boolA ? "btn-lime" : "btn-coral"}`;
    btnB.textContent = `開關 B（週末假日）= ${boolB ? "True" : "False"}`;
    btnB.className = `btn btn-sm ${boolB ? "btn-lime" : "btn-coral"}`;
    const rows = [
      { expr: "A and B（兩個都要成立）", val: boolA && boolB },
      { expr: "A or B（至少一個成立）", val: boolA || boolB },
      { expr: "not A（相反條件）", val: !boolA }
    ];
    document.getElementById("bool-truth-output").innerHTML = rows.map((r) => `
      <div class="switch-lamp ${r.val ? "on" : "off"}">
        <span>${r.val ? "ON · True" : "OFF · False"}</span>
        <span style="margin-left:auto;font-family:var(--font-sans);font-weight:700;">${r.expr}</span>
      </div>`).join("");
  }
  document.getElementById("bool-a-btn").addEventListener("click", () => { boolA = !boolA; renderBool(); });
  document.getElementById("bool-b-btn").addEventListener("click", () => { boolB = !boolB; renderBool(); });
  renderBool();

  /* ===== Generic Multi-Drill Workbench Engine (Powers ALL 15 From-Scratch Drills!) ===== */
  const drillGroups = {
    u2: ["d1a", "d1b", "d1c"],
    u3: ["d1d", "d1e", "d1f"],
    u5: ["d2a", "d2b"],
    u6: ["d2c", "d2d", "d2e"],
    u7: ["d2f", "d2g"],
    u9: ["d3a", "d3b", "d3c"],
    u10: ["d3d"]
  };
  const activeDrillByGroup = {};
  const draftCodeByDrill = {};

  function renderDrillGroup(gKey) {
    const keys = drillGroups[gKey];
    if (!activeDrillByGroup[gKey]) activeDrillByGroup[gKey] = keys[0];
    const curKey = activeDrillByGroup[gKey];
    const d = C.DRILLS[curKey];

    const tabsEl = document.getElementById(`drill-tabs-${gKey}`);
    if (tabsEl) {
      tabsEl.innerHTML = keys.map((k) => {
        const item = C.DRILLS[k];
        const ok = !!state.doneDrills[k];
        return `<button type="button" class="pill-btn ${k === curKey ? "active" : ""} ${ok ? "passed" : ""}" data-dk="${k}">${ok ? "[PASS] " : ""}${escapeHtml(item.codeLabel)}</button>`;
      }).join("");
      tabsEl.querySelectorAll(".pill-btn").forEach((b) => {
        b.addEventListener("click", () => {
          // Save current draft before switching
          const curTa = document.getElementById(`code-${gKey}`);
          if (curTa) draftCodeByDrill[activeDrillByGroup[gKey]] = curTa.value;
          activeDrillByGroup[gKey] = b.dataset.dk;
          renderDrillGroup(gKey);
        });
      });
    }

    const stage = document.getElementById(`drill-stage-${gKey}`);
    const passed = !!state.doneDrills[curKey];
    const initCode = draftCodeByDrill[curKey] !== undefined ? draftCodeByDrill[curKey] : d.starter;
    stage.innerHTML = `
      <div class="drill-head">
        <div>
          <strong style="font-size:16px;">${escapeHtml(d.title)}</strong>
          <p style="margin:4px 0 0;font-size:13.8px;color:var(--ink-secondary);">${d.desc}</p>
        </div>
        <span class="drill-status ${passed ? "pass" : ""}" id="status-${gKey}">${passed ? "已通關 (+50 XP)" : "待挑戰 +50 XP"}</span>
      </div>
      <div class="drill-split">
        <div>
          <textarea class="code-input" id="code-${gKey}"></textarea>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="run-${gKey}">執行自動裁判驗收</button>
            <button type="button" class="btn btn-sm" id="hint-btn-${gKey}">看解題提示</button>
            <button type="button" class="btn btn-sm" id="sol-btn-${gKey}">看參考寫法</button>
            <button type="button" class="btn btn-sm" id="rst-btn-${gKey}">重置</button>
          </div>
          <div class="drill-hint-box" id="hint-box-${gKey}" hidden>${escapeHtml(d.hint)}</div>
        </div>
        <div>
          <div style="font-size:13px;font-weight:800;color:var(--cyan);margin-bottom:4px;">自動裁判測試清單（共 ${d.tests.length} 項）</div>
          <div class="test-list" id="tests-${gKey}">
            ${d.tests.map((t) => `<div class="test-item"><span>${escapeHtml(t.label)}</span><span class="test-badge">待測</span></div>`).join("")}
          </div>
          <div class="console-box" id="con-${gKey}">寫完程式碼後按下「執行自動裁判驗收」！</div>
        </div>
      </div>`;

    const ta = document.getElementById(`code-${gKey}`);
    ta.value = initCode;
    if (HL && HL.enhanceEditor) HL.enhanceEditor(ta);
    ta.addEventListener("input", () => { draftCodeByDrill[curKey] = ta.value; });

    document.getElementById(`hint-btn-${gKey}`).addEventListener("click", () => {
      const hb = document.getElementById(`hint-box-${gKey}`);
      hb.hidden = !hb.hidden;
    });
    document.getElementById(`sol-btn-${gKey}`).addEventListener("click", () => {
      draftCodeByDrill[curKey] = d.solution;
      setEditorValue(`code-${gKey}`, d.solution);
      showToast("已填入參考寫法，建議先讀懂每一行再執行！");
    });
    document.getElementById(`rst-btn-${gKey}`).addEventListener("click", () => {
      draftCodeByDrill[curKey] = d.starter;
      setEditorValue(`code-${gKey}`, d.starter);
    });

    document.getElementById(`run-${gKey}`).addEventListener("click", async () => {
      const runBtn = document.getElementById(`run-${gKey}`);
      const con = document.getElementById(`con-${gKey}`);
      const testsBox = document.getElementById(`tests-${gKey}`);
      runBtn.disabled = true; runBtn.textContent = "驗收測試中…"; con.classList.remove("has-error");
      const userCode = ta.value;
      const pyTests = d.tests.map((t) => ({ label: t.label, expr: t.expr, expected: t.expected }));
      const harness = `${userCode}
import json
_results = []
for _t in ${JSON.stringify(pyTests)}:
    try:
        _got = eval(_t["expr"])
        _exp = eval(_t["expected"])
        _ok = (_got == _exp)
        _results.append({"label": _t["label"], "ok": _ok, "got": repr(_got), "exp": repr(_exp)})
    except Exception as _e:
        _results.append({"label": _t["label"], "ok": False, "got": type(_e).__name__ + ": " + str(_e), "exp": _t["expected"]})
print("__DRILL_JSON__" + json.dumps(_results, ensure_ascii=False))
`;
      try {
        const res = await runPythonScript(harness);
        if (res.error) {
          con.classList.add("has-error");
          con.textContent = res.error + friendlyHint(res.error);
        } else {
          const lines = res.stdout.trim().split("\n");
          const clean = [];
          let parsed = null;
          lines.forEach((l) => {
            if (l.startsWith("__DRILL_JSON__")) parsed = JSON.parse(l.slice("__DRILL_JSON__".length));
            else clean.push(l);
          });
          if (parsed) {
            const passCnt = parsed.filter((r) => r.ok).length;
            testsBox.innerHTML = parsed.map((r) => `
              <div class="test-item ${r.ok ? "pass" : "fail"}">
                <div>
                  <div style="font-weight:800;">${escapeHtml(r.label)}</div>
                  <div style="font-size:12px;color:var(--muted);font-family:var(--font-mono);">實際: ${escapeHtml(r.got)}${r.ok ? "" : " | 預期: " + escapeHtml(r.exp)}</div>
                </div>
                <span class="test-badge">${r.ok ? "PASS" : "FAIL"}</span>
              </div>`).join("");
            if (passCnt === parsed.length) {
              con.textContent = `全部通過 (${passCnt}/${parsed.length})！${clean.length ? "\n" + clean.join("\n") : ""}`;
              if (!state.doneDrills[curKey]) {
                state.doneDrills[curKey] = true;
                awardXP(50, `通關 ${d.codeLabel}！`, true);
                renderDrillGroup(gKey);
              } else {
                fireConfetti();
                showToast(`再次全數通過 ${d.codeLabel}！`);
              }
            } else {
              con.textContent = `通過 ${passCnt} / ${parsed.length} 項，檢查標記 FAIL 的項目再試一次！${clean.length ? "\n" + clean.join("\n") : ""}`;
              state.streak = 0; saveState(); updateHUD();
            }
          }
        }
      } catch (e) {
        con.classList.add("has-error"); con.textContent = e.message;
      } finally {
        runBtn.disabled = false; runBtn.textContent = "執行自動裁判驗收";
      }
    });
  }

  Object.keys(drillGroups).forEach(renderDrillGroup);

  /* ===== UNIT 4: Session 1 Playable Decision App + Dead-Branch Scanner ===== */
  let activeS1P = "drink";
  function loadS1P(key) {
    activeS1P = key;
    const p = C.S1_PROJECTS[key];
    document.querySelectorAll("#s1p-theme-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.s1p === key));
    ["q1", "q2", "q3"].forEach((qk) => {
      document.getElementById(`s1p-${qk}-label`).textContent = p[qk].label;
      const sel = document.getElementById(`s1p-${qk}`);
      sel.innerHTML = p[qk].opts.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("");
    });
    setEditorValue("s1p-code", p.code);
  }
  document.querySelectorAll("#s1p-theme-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadS1P(b.dataset.s1p)));
  document.getElementById("s1p-reset-btn").addEventListener("click", () => loadS1P(activeS1P));
  loadS1P("drink");

  document.getElementById("s1p-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("s1p-run-btn");
    const con = document.getElementById("s1p-console");
    const prev = document.getElementById("s1p-preview");
    btn.disabled = true; btn.textContent = "執行中…"; con.classList.remove("has-error");
    const q1 = document.getElementById("s1p-q1").value;
    const q2 = document.getElementById("s1p-q2").value;
    const q3 = document.getElementById("s1p-q3").value;
    const script = `${document.getElementById("s1p-code").value}
import json
_out = decide_result(${JSON.stringify(q1)}, ${JSON.stringify(q2)}, ${JSON.stringify(q3)})
print("__S1P_JSON__" + json.dumps(_out, ensure_ascii=False))`;
    try {
      const res = await runPythonScript(script);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const line = res.stdout.trim().split("\n").find((l) => l.startsWith("__S1P_JSON__"));
        if (line) {
          const d = JSON.parse(line.slice("__S1P_JSON__".length));
          prev.innerHTML = `
            <span class="app-preview-badge">${escapeHtml(d.badge || "RESULT")}</span>
            <h2 style="margin:6px 0 8px;font-size:22px;">${escapeHtml(d.title || "未命名結果")}</h2>
            <p style="margin:0 0 12px;font-size:14.5px;color:var(--ink-secondary);">${escapeHtml(d.desc || "")}</p>
            <div style="display:inline-block;padding:4px 11px;border-radius:8px;background:var(--lime-glow);color:var(--lime);font-size:12.5px;font-weight:800;">${escapeHtml(d.tag || "Python 即時判定")}</div>`;
          con.textContent = `輸入組合：(${q1}, ${q2}, ${q3}) → 命中「${d.title}」`;
          if (!state.doneExtras.s1p) {
            state.doneExtras.s1p = true;
            awardXP(60, "第 1 堂互動 App 執行成功！", true);
          }
        }
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行並更新右側結果卡"; }
  });

  document.getElementById("s1p-scan-btn").addEventListener("click", async () => {
    const p = C.S1_PROJECTS[activeS1P];
    const con = document.getElementById("s1p-console");
    con.classList.remove("has-error"); con.textContent = "正在掃描所有輸入組合…";
    const script = `${document.getElementById("s1p-code").value}
import json
_counts = {}
_total = 0
for a in ${JSON.stringify(p.q1.opts)}:
    for b in ${JSON.stringify(p.q2.opts)}:
        for c in ${JSON.stringify(p.q3.opts)}:
            _r = decide_result(a, b, c)
            _t = _r.get("title", "無標題")
            _counts[_t] = _counts.get(_t, 0) + 1
            _total += 1
print(f"全組合覆蓋掃描完成！共測試 {_total} 種輸入組合，觸發了 {len(_counts)} 種結局：")
for k, v in sorted(_counts.items(), key=lambda x: x[1], reverse=True):
    print(f"  - {k}: {v} 種組合 ({round(v/_total*100, 1)}%)")`;
    try {
      const res = await runPythonScript(script);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else con.textContent = res.stdout.trim();
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
  });

  document.getElementById("s1p-ai-btn").addEventListener("click", () => {
    const p = C.S1_PROJECTS[activeS1P];
    const code = document.getElementById("s1p-code").value.trim();
    const txt = `【5 步驟人機協作 · Step 3 規格化擴充】\n專案主題：${p.name}\n可選輸入：\n- q1: ${p.q1.opts.join(" / ")}\n- q2: ${p.q2.opts.join(" / ")}\n- q3: ${p.q3.opts.join(" / ")}\n\n【請 AI 協助任務】\n請在下方 decide_result(q1, q2, q3) 中，替我新增 1 個「隱藏彩蛋結局」並確保不會搶走現有高優先規則；回傳格式必須維持 {"badge", "title", "desc", "tag"} 四個欄位，只用基礎 Python if/elif/else，並附上簡短中文註解讓我逐行口譯審查！\n\n\`\`\`python\n${code}\n\`\`\``;
    document.getElementById("s1p-prompt-text").textContent = txt;
    document.getElementById("s1p-prompt-box").hidden = false;
    copyText(txt);
  });
  document.getElementById("s1p-copy-btn").addEventListener("click", () => copyText(document.getElementById("s1p-prompt-text").textContent));

  /* ===== UNIT 5: Interactive Index Toy & Reference Code ===== */
  const TOY_SONGS = ["Cruel Summer", "Midnight Rain", "Golden Hour", "Starlight", "Daylight"];
  const toyStrip = document.getElementById("index-toy-strip");
  toyStrip.innerHTML = TOY_SONGS.map((s, i) => `
    <button type="button" class="array-cell" data-tidx="${i}" style="cursor:pointer;">
      <div class="array-idx">[${i}] / [${i - TOY_SONGS.length}]</div>
      <div class="array-val" style="font-size:13.5px;margin-top:4px;">${escapeHtml(s)}</div>
    </button>`).join("");
  toyStrip.querySelectorAll(".array-cell").forEach((c) => {
    c.addEventListener("click", () => {
      const i = Number(c.dataset.tidx);
      toyStrip.querySelectorAll(".array-cell").forEach((x, j) => x.classList.toggle("active", j === i));
      document.getElementById("index-toy-msg").textContent = `songs[${i}] == "${TOY_SONGS[i]}"   |   倒數索引 songs[${i - TOY_SONGS.length}] 也會拿到同一首！`;
    });
  });

  document.getElementById("s2-ref-list").innerHTML = HL.renderCodeWithLines(`songs = ["Rain", "Star", "Glow"]
songs.append("Nova")   # 加到最後
len(songs)             # 4
songs[0], songs[-1]    # "Rain", "Nova"`);
  document.getElementById("s2-ref-dict").innerHTML = HL.renderCodeWithLines(`item = {"name": "Latte", "price": 120}
item["price"]          # 120
item["qty"] = 2        # 新增欄位
item.get("vip", False) # 安全取值`);

  /* ===== UNIT 6: Loop Stepper ===== */
  const STEP_DATA = [320, -150, 680, 120, 950];
  let stIdx = -1, stTotal = 0, stInv = 0, stBig = [], stMax = 0, stTimer = null;
  function renderStepper(msg) {
    document.getElementById("stepper-strip").innerHTML = STEP_DATA.map((v, i) => {
      let cls = "";
      if (i === stIdx) cls = v <= 0 ? "invalid active" : "active";
      else if (i < stIdx) cls = v <= 0 ? "invalid" : "done";
      return `<div class="array-cell ${cls}"><div class="array-idx">records[${i}]</div><div class="array-val">${v}</div></div>`;
    }).join("");
    document.getElementById("st-total").textContent = stTotal;
    document.getElementById("st-invalid").textContent = stInv;
    document.getElementById("st-big").textContent = JSON.stringify(stBig);
    document.getElementById("st-max").textContent = stMax;
    if (msg) document.getElementById("stepper-msg").textContent = msg;
  }
  function stepOnce() {
    if (stIdx >= STEP_DATA.length - 1) { clearInterval(stTimer); stTimer = null; return; }
    stIdx++;
    const x = STEP_DATA[stIdx];
    if (x <= 0) {
      stInv++;
      renderStepper(`第 ${stIdx + 1} 輪：讀到 ${x}（異常值！）→ invalid + 1，跳過不累加！`);
    } else {
      stTotal += x;
      if (x >= 500) stBig.push(x);
      if (x > stMax) stMax = x;
      renderStepper(`第 ${stIdx + 1} 輪：讀到合法支出 ${x} → 累加 total=${stTotal}${x >= 500 ? "，加入大額清單" : ""}${x === stMax ? "，刷新最高紀錄！" : ""}`);
    }
  }
  function resetStepper() {
    clearInterval(stTimer); stTimer = null;
    stIdx = -1; stTotal = 0; stInv = 0; stBig = []; stMax = 0;
    renderStepper("按下「單步執行」追蹤第 1 筆資料。");
  }
  document.getElementById("step-next-btn").addEventListener("click", stepOnce);
  document.getElementById("step-reset-btn").addEventListener("click", resetStepper);
  document.getElementById("step-auto-btn").addEventListener("click", () => {
    if (stTimer) { clearInterval(stTimer); stTimer = null; return; }
    if (stIdx >= STEP_DATA.length - 1) resetStepper();
    stTimer = setInterval(() => { stepOnce(); if (stIdx >= STEP_DATA.length - 1) { clearInterval(stTimer); stTimer = null; } }, 900);
  });
  resetStepper();

  /* ===== UNIT 7: Anti-Cheat Binary Search Mind Reader ===== */
  let mrLow = 1, mrHigh = 1000, mrStep = 1, mrDone = false;
  function renderMR(kind, msg) {
    const g = Math.floor((mrLow + mrHigh) / 2);
    const rem = Math.max(0, mrHigh - mrLow + 1);
    document.getElementById("mr-range-text").textContent = rem > 0 ? `${mrLow} ～ ${mrHigh}` : "空集合（邏輯矛盾！）";
    document.getElementById("mr-rem-text").textContent = rem;
    document.getElementById("mr-bar").style.left = `${((mrLow - 1) / 1000) * 100}%`;
    document.getElementById("mr-bar").style.width = `${(rem / 1000) * 100}%`;
    document.getElementById("mr-guess-text").textContent = mrDone ? (kind === "cheat" ? "抓到說謊矛盾！" : `第 ${mrStep} 步精準命中！`) : `第 ${mrStep} 步：我猜 ${g}`;
    const st = document.getElementById("mr-status-msg");
    st.textContent = msg || "";
    st.style.color = kind === "cheat" ? "var(--coral)" : kind === "win" ? "var(--lime)" : "var(--cyan)";
    ["mr-low-btn", "mr-high-btn", "mr-hit-btn"].forEach((id) => { document.getElementById(id).disabled = mrDone; });
  }
  function resetMR() { mrLow = 1; mrHigh = 1000; mrStep = 1; mrDone = false; renderMR("norm", "每次選擇都會直接砍掉一半可能，最多 10 步必中！"); }
  document.getElementById("mr-low-btn").addEventListener("click", () => {
    const g = Math.floor((mrLow + mrHigh) / 2);
    mrLow = g + 1;
    if (mrLow > mrHigh) { mrDone = true; renderMR("cheat", `邏輯矛盾（low=${mrLow} > high=${mrHigh}）！你剛剛是不是偷偷改了心裡的數字？`); }
    else { mrStep++; renderMR("norm", `已排除 ${g} 以下所有數字，剩餘區間縮小一半！`); }
  });
  document.getElementById("mr-high-btn").addEventListener("click", () => {
    const g = Math.floor((mrLow + mrHigh) / 2);
    mrHigh = g - 1;
    if (mrLow > mrHigh) { mrDone = true; renderMR("cheat", `邏輯矛盾（low=${mrLow} > high=${mrHigh}）！沒有任何整數能同時滿足你的回答！`); }
    else { mrStep++; renderMR("norm", `已排除 ${g} 以上所有數字，繼續逼近目標！`); }
  });
  document.getElementById("mr-hit-btn").addEventListener("click", () => {
    mrDone = true; fireConfetti();
    renderMR("win", `只用 ${mrStep} 步就從 1,000 個數字裡鎖定你心裡的答案！（線性搜尋最壞需要 1,000 步）`);
  });
  document.getElementById("mr-reset-btn").addEventListener("click", resetMR);
  resetMR();

  /* ===== UNIT 8: 10,000-Trial Monte Carlo Race ===== */
  let activeSim = "monty", simLocked = false, lastSimRate = null;
  function loadSim(key) {
    activeSim = key; simLocked = false; lastSimRate = null;
    const s = C.SIMULATIONS[key];
    document.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.sim === key));
    document.getElementById("sim-title").textContent = s.title;
    document.getElementById("sim-desc").textContent = s.desc;
    document.getElementById("sim-lock-btn").textContent = "鎖定直覺押注";
    document.getElementById("sim-bet-slider").disabled = false;
    setEditorValue("sim-code", s.code);
  }
  document.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadSim(b.dataset.sim)));
  document.getElementById("sim-reset-btn").addEventListener("click", () => loadSim(activeSim));
  document.getElementById("sim-bet-slider").addEventListener("input", (e) => { document.getElementById("sim-bet-val").textContent = `${e.target.value}%`; });
  document.getElementById("sim-lock-btn").addEventListener("click", () => {
    simLocked = true;
    document.getElementById("sim-bet-slider").disabled = true;
    document.getElementById("sim-lock-btn").textContent = `已鎖定直覺：${document.getElementById("sim-bet-slider").value}%`;
    showToast("已鎖定直覺押注，現在按執行見真章！");
  });
  document.getElementById("sim-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("sim-run-btn"), con = document.getElementById("sim-console");
    btn.disabled = true; btn.textContent = "10,000 次模擬中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("sim-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = [];
        let mRate = null, aRate = null;
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__SIM_RESULT__:")) {
            const p = l.split(":"); mRate = parseFloat(p[1]); aRate = parseFloat(p[2]);
          } else clean.push(l);
        });
        con.textContent = clean.join("\n") || "> 完成";
        if (mRate !== null) {
          lastSimRate = mRate;
          const bet = Number(document.getElementById("sim-bet-slider").value);
          const s = C.SIMULATIONS[activeSim];
          const diff = Math.abs(bet - mRate).toFixed(1);
          document.getElementById("sim-chart-box").innerHTML = renderBarsHTML("直覺 vs. 10,000 次 Python 實測對決", [
            { label: "你的直覺押注", val: bet, unit: "%", pct: bet },
            { label: `實測：${s.mainLabel}`, val: mRate, unit: "%", pct: mRate },
            { label: `實測：${s.altLabel}`, val: aRate, unit: "%", pct: aRate }
          ]) + `<div style="margin-top:10px;font-size:13.5px;font-weight:800;color:var(--lime);">你的直覺與真實結果相差 ${diff}%！試著改動程式碼裡的參數，看看規律如何變化。</div>`;
          if (!state.doneExtras.sim) {
            state.doneExtras.sim = true;
            awardXP(50, "完成 10,000 次科學模擬驗證！", true);
          }
        }
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行 10,000 次模擬"; }
  });
  document.getElementById("sim-ai-btn").addEventListener("click", () => {
    const s = C.SIMULATIONS[activeSim];
    const txt = `【用 Python 實測反查 AI 數學推導】\n題目：${s.title}\n我剛用 15 行 Python 跑了 10,000 次蒙地卡羅模擬，實測「${s.mainLabel}」約為 ${lastSimRate !== null ? lastSimRate + "%" : "（請填實測值）"}。\n請用高中生聽得懂的方式推導這題的精確數學公式與理論值，並跟我一起比對為什麼模擬結果與理論值如此接近（或幫我檢查我改的參數有沒有算錯）。`;
    document.getElementById("sim-prompt-text").textContent = txt;
    document.getElementById("sim-prompt-box").hidden = false;
    copyText(txt);
  });
  document.getElementById("sim-copy-btn").addEventListener("click", () => copyText(document.getElementById("sim-prompt-text").textContent));
  loadSim("monty");

  /* ===== UNIT 9 & 10: Session 3 Ref Code & Crash Demo ===== */
  document.getElementById("s3-ref-def").innerHTML = HL.renderCodeWithLines(`def calc_area(w, h):
    return w * h     # 交給下一關繼續算

total = calc_area(5, 4) + 10  # 30`);
  document.getElementById("s3-ref-try").innerHTML = HL.renderCodeWithLines(`try:
    n = int("abc")
except ValueError:
    print("請輸入數字！")  # 溫柔攔截不當機`);

  async function runCrashDemo(callExpr) {
    const con = document.getElementById("crash-console");
    con.classList.remove("has-error"); con.textContent = "執行中…";
    try {
      const res = await runPythonScript(`${C.BUGGY_PLANNER}\nsubjects = [("Math", 5), ("History", 1), ("Bio", 4)]\nprint(${callExpr})`);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else con.textContent = res.stdout.trim();
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
  }
  document.getElementById("crash-22-btn").addEventListener("click", () => runCrashDemo("make_plan(subjects, 1, 22)"));
  document.getElementById("crash-0-btn").addEventListener("click", () => runCrashDemo("make_plan(subjects, 0, 22)"));

  /* ===== UNIT 11: Session 3 Visual Mini-App Sandbox ===== */
  let activePreset = "study";
  function loadPreset(key) {
    activePreset = key;
    const p = C.S3_PRESETS[key];
    document.querySelectorAll("#proj-preset-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.preset === key));
    document.getElementById("p3-title").value = p.title;
    document.getElementById("p3-problem").value = p.problem;
    document.getElementById("p3-r1").value = p.r1;
    document.getElementById("p3-r2").value = p.r2;
    document.getElementById("p3-r3").value = p.r3;
    setEditorValue("p3-code", p.code);
  }
  document.querySelectorAll("#proj-preset-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadPreset(b.dataset.preset)));
  document.getElementById("p3-reset-btn").addEventListener("click", () => loadPreset(activePreset));
  loadPreset("study");

  document.getElementById("p3-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("p3-run-btn"), con = document.getElementById("p3-console"), vis = document.getElementById("p3-visual-stage");
    btn.disabled = true; btn.textContent = "渲染中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("p3-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((line) => {
          if (line.startsWith("__APP_CARD__")) {
            const d = JSON.parse(line.slice("__APP_CARD__".length));
            const alertColor = d.overload ? "var(--coral)" : "var(--lime)";
            let bodyHtml = "";
            if (d.kind === "starmap") bodyHtml = renderStarMapSVG(d.me, d.songs);
            else bodyHtml = renderBarsHTML("", d.items || []);
            vis.innerHTML = `
              <span class="app-preview-badge">${escapeHtml(d.badge || "MINI APP")}</span>
              <h3 style="margin:6px 0 8px;font-size:20px;">${escapeHtml(d.title || "")}</h3>
              <div style="padding:9px 12px;border-radius:10px;background:rgba(15,23,42,0.55);border-left:3px solid ${alertColor};font-size:13.2px;margin-bottom:12px;">${escapeHtml(d.alert || "")}</div>
              ${bodyHtml}`;
            if (!state.doneExtras.p3) {
              state.doneExtras.p3 = true;
              awardXP(80, "原創視覺化迷你 App 啟動成功！", true);
            }
          } else clean.push(line);
        });
        con.textContent = clean.join("\n") || "> 執行完成";
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行並渲染右側視覺 App"; }
  });

  document.getElementById("p3-ai-expand-btn").addEventListener("click", () => {
    const title = document.getElementById("p3-title").value;
    const prob = document.getElementById("p3-problem").value;
    const r1 = document.getElementById("p3-r1").value, r2 = document.getElementById("p3-r2").value, r3 = document.getElementById("p3-r3").value;
    const code = document.getElementById("p3-code").value.trim();
    const txt = `【5 步驟人機協作 · Step 3 規格化擴充】\n專案：${title}\n痛點定義：${prob}\n我定下的 3 條裁判標準（Reward Function）：\n1. ${r1}\n2. ${r2}\n3. ${r3}\n\n【請 AI 協助】請維持我的三函式架構（check_input / solve_core / render_card）與 __APP_CARD__ JSON 介面，幫我新增一項讓使用者更有感的進階分析功能，只用基礎 Python 並附逐行中文註解，讓我逐行口譯驗收！\n\n\`\`\`python\n${code}\n\`\`\``;
    document.getElementById("p3-prompt-title").textContent = "Step 3｜規格化 AI 擴充 Prompt（已複製）";
    document.getElementById("p3-prompt-text").textContent = txt;
    document.getElementById("p3-prompt-box").hidden = false;
    copyText(txt);
  });
  document.getElementById("p3-ai-review-btn").addEventListener("click", () => {
    const code = document.getElementById("p3-code").value.trim();
    const txt = `【5 步驟人機協作 · Step 4 魔鬼審查官（禁止直接給解答）】\n請扮演嚴格的資安與品質審查官，針對以下 Python 程式碼找出 3 組最容易讓程式算錯或崩潰的極端邊界輸入，用「提問」的方式提示我，不要直接幫我改寫！\n\n\`\`\`python\n${code}\n\`\`\``;
    document.getElementById("p3-prompt-title").textContent = "Step 4｜魔鬼測試官 Prompt（已複製）";
    document.getElementById("p3-prompt-text").textContent = txt;
    document.getElementById("p3-prompt-box").hidden = false;
    copyText(txt);
  });
  document.getElementById("p3-copy-btn").addEventListener("click", () => copyText(document.getElementById("p3-prompt-text").textContent));

  /* ===== UNIT 12: Attack Cards, Before/After Mirror & Markdown Exports ===== */
  const cardsGrid = document.getElementById("attack-cards-grid");
  cardsGrid.innerHTML = C.ATTACK_CARDS.map((card, i) => `
    <div class="attack-card" data-cidx="${i}">
      <div class="attack-num">${card.num}</div>
      <div class="card-title" style="margin:4px 0;">${card.title}</div>
      <p style="font-size:12.8px;margin:2px 0;"><strong>測試輸入：</strong>${card.target}</p>
      <p style="font-size:12.5px;color:var(--muted);margin:2px 0 0;">${card.check}</p>
    </div>`).join("");
  document.getElementById("draw-card-btn").addEventListener("click", () => {
    const idx = Math.floor(Math.random() * C.ATTACK_CARDS.length);
    cardsGrid.querySelectorAll(".attack-card").forEach((c, i) => c.classList.toggle("highlighted", i === idx));
    document.getElementById("draw-card-msg").textContent = `抽中 ${C.ATTACK_CARDS[idx].num}「${C.ATTACK_CARDS[idx].title}」— 立刻拿這組輸入測測你的專題！`;
  });

  // Persist notes inputs
  const NOTE_IDS = ["soul-pre-1", "soul-pre-2", "soul-post-1", "soul-post-2", "h1-rule", "h1-ai", "h2-sim", "h2-ai", "p3-ai-plan"];
  NOTE_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (state.notes[id]) el.value = state.notes[id];
    el.addEventListener("input", () => { state.notes[id] = el.value; saveState(); });
  });

  function syncMirror() {
    document.getElementById("mirror-pre-1").textContent = (document.getElementById("soul-pre-1").value || "").trim() || "（尚未填寫，可回 STAGE 01 填寫）";
    document.getElementById("mirror-pre-2").textContent = (document.getElementById("soul-pre-2").value || "").trim() || "（尚未填寫）";
  }

  function downloadMd(filename, content) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已下載 ${filename}`);
  }

  document.getElementById("export-s1-btn").addEventListener("click", () => {
    const md = `# 第 1 堂學習成果報告｜條件邏輯與互動決策 App\n\n## 我的規則設計\n${document.getElementById("h1-rule").value || "（未填寫）"}\n\n## 我的 AI 協作與掃描驗證紀錄\n${document.getElementById("h1-ai").value || "（未填寫）"}\n\n## 我的互動決策引擎程式碼\n\`\`\`python\n${document.getElementById("s1p-code").value}\n\`\`\`\n`;
    downloadMd("session01_report.md", md);
  });

  document.getElementById("export-s2-btn").addEventListener("click", () => {
    const md = `# 第 2 堂實驗白皮書｜迴圈、二分搜尋與萬次模擬\n\n## 10,000 次模擬發現\n${document.getElementById("h2-sim").value || "（未填寫）"}\n\n## Python 與 AI 分工思辨\n${document.getElementById("h2-ai").value || "（未填寫）"}\n\n## 模擬實驗程式碼\n\`\`\`python\n${document.getElementById("sim-code").value}\n\`\`\`\n`;
    downloadMd("session02_whitepaper.md", md);
  });

  document.getElementById("export-portfolio-btn").addEventListener("click", () => {
    const passedList = Object.entries(C.DRILLS).filter(([k]) => state.doneDrills[k]).map(([, d]) => `- [x] ${d.codeLabel}`).join("\n") || "- （尚待挑戰）";
    const md = `# Python × AI 6 小時完整作品集報告\n\n- 累計經驗值：**${state.xp} XP**\n- 通過手打實作關卡：**${Object.keys(state.doneDrills).filter((k) => state.doneDrills[k]).length} / ${Object.keys(C.DRILLS).length}**\n\n## 一、課前 vs. 課後思維蛻變\n### 第 1 堂課前想法\n${document.getElementById("soul-pre-1").value || "（未填寫）"}\n\n### 完成 6 小時後的新回答\n${document.getElementById("soul-post-1").value || "（未填寫）"}\n\n### 最有成就感的一刻與下一步\n${document.getElementById("soul-post-2").value || "（未填寫）"}\n\n## 二、已通過之 Level 0 親手打通關卡\n${passedList}\n\n## 三、壓軸原創專題：${document.getElementById("p3-title").value}\n- **痛點定義**：${document.getElementById("p3-problem").value}\n- **裁判標準 1**：${document.getElementById("p3-r1").value}\n- **裁判標準 2**：${document.getElementById("p3-r2").value}\n- **裁判標準 3**：${document.getElementById("p3-r3").value}\n- **AI 分工決策**：${document.getElementById("p3-ai-plan").value || "（未填寫）"}\n\n\`\`\`python\n${document.getElementById("p3-code").value}\n\`\`\`\n`;
    downloadMd("6hr_portfolio.md", md);
  });

  /* ===== Boot Sequence ===== */
  buildSidebar();
  if (HL && HL.enhanceAll) HL.enhanceAll(document);
  loadMagic("synth");
  updateHUD();
  goToUnit(0);
})();
