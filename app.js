/* Python × AI Warm Sunlit Studio Engine — 28 Zero-Scroll Slides, Beginner-Friendly No-Def Drills, Web Audio Synth, Confetti & Fullscreen Projection */
(function () {
  "use strict";

  const STORAGE_KEY = "py-ai-sunlit-studio-v7";
  const HL = window.PyHighlight;
  const C = window.CURRICULUM;

  let pyodideInstance = null;
  let pyodideLoadingPromise = null;
  let currentSlide = 0;
  let activeFilter = "all";

  const slides = Array.from(document.querySelectorAll(".slide-panel"));
  const totalSlides = slides.length;

  /* ===== State Persistence ===== */
  let state = { xp: 0, streak: 0, doneDrills: {}, doneQuizzes: {}, doneBugs: {}, doneExtras: {}, notes: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") state = Object.assign(state, saved);
  } catch (e) {}
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

  /* ===== Toast & Clipboard ===== */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2500);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("已複製到剪貼簿")).catch(() => fallbackCopy(text));
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea"); ta.value = text;
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); showToast("已複製到剪貼簿"); } catch (e) {}
    document.body.removeChild(ta);
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ===== Warm Rainbow Confetti ===== */
  function fireConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth || 1280;
    canvas.height = window.innerHeight || 800;
    const colors = ["#ff7a59", "#f43f8e", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b"];
    const parts = Array.from({ length: 58 }, (_, i) => ({
      x: canvas.width * (0.25 + Math.random() * 0.5), y: canvas.height * 0.30,
      vx: (Math.random() - 0.5) * 10, vy: -Math.random() * 8 - 2,
      size: 5 + Math.random() * 5, color: colors[i % colors.length], life: 60 + Math.random() * 24, rot: Math.random() * 6
    }));
    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      parts.forEach((p) => {
        if (p.life > 0) {
          alive = true; p.x += p.vx; p.y += p.vy; p.vy += 0.26; p.life -= 1; p.rot += 0.14;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, p.life / 78); ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65); ctx.restore();
        }
      });
      if (alive && ++frame < 105 && typeof requestAnimationFrame === "function") requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(tick);
  }

  /* ===== Web Audio API Real Synthesizer ===== */
  const NOTE_FREQ = {
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77, "C6": 1046.50
  };
  let audioCtx = null;
  function playPythonSynth(data, containerEl) {
    const notes = data.notes || [];
    const bpm = Math.max(50, Math.min(260, Number(data.bpm) || 138));
    const beatSec = 60 / bpm;
    const barsHtml = notes.map((n, i) => {
      const f = NOTE_FREQ[n.note] || 220;
      const h = n.note === "-" ? 16 : Math.min(100, Math.max(24, Math.round(((f - 240) / 820) * 80 + 24)));
      return `<div class="eq-bar" id="eq-bar-${i}" style="height:${h}%;">${escapeHtml(n.note)}</div>`;
    }).join("");
    containerEl.innerHTML = `<div style="width:100%;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-size:12px;color:var(--coral);font-weight:800;">
        <span>實時音訊合成輸出 · ${bpm} BPM</span>
        <button type="button" class="btn btn-sm btn-primary" id="replay-synth-btn">重播旋律</button>
      </div>
      <div class="eq-stage">${barsHtml}</div>
    </div>`;
    function play() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        let t = audioCtx.currentTime + 0.05, offsetMs = 50;
        notes.forEach((n, idx) => {
          const dur = (Number(n.beats) || 1) * beatSec;
          const freq = NOTE_FREQ[n.note];
          if (freq) {
            const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
            osc.type = "triangle"; osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.92);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(t); osc.stop(t + dur);
          }
          setTimeout(() => {
            const b = document.getElementById("eq-bar-" + idx);
            if (b) { b.classList.add("playing"); setTimeout(() => b.classList.remove("playing"), Math.max(120, dur * 850)); }
          }, offsetMs);
          t += dur; offsetMs += dur * 1000;
        });
      } catch (e) {}
    }
    play();
    const rb = document.getElementById("replay-synth-btn");
    if (rb) rb.addEventListener("click", play);
  }

  /* ===== Pyodide Runner ===== */
  function setPyStatus(kind, msg) {
    const pill = document.getElementById("pyodide-status"), txt = document.getElementById("pyodide-status-text");
    if (!pill || !txt) return;
    pill.classList.remove("ready", "error");
    if (kind === "ready") pill.classList.add("ready");
    if (kind === "error") pill.classList.add("error");
    txt.textContent = msg;
  }
  async function ensurePyodide() {
    if (pyodideInstance) return pyodideInstance;
    if (pyodideLoadingPromise) return pyodideLoadingPromise;
    setPyStatus("loading", "載入 Python 引擎…");
    pyodideLoadingPromise = (async () => {
      if (typeof window.loadPyodide !== "function") throw new Error("Pyodide 尚未載入完成，請稍候重試。");
      const py = await window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/" });
      pyodideInstance = py; setPyStatus("ready", "Python 引擎已就緒"); return py;
    })().catch((err) => { pyodideLoadingPromise = null; setPyStatus("error", "載入失敗"); throw err; });
    return pyodideLoadingPromise;
  }
  function friendlyHint(errText) {
    const s = String(errText || "");
    if (s.includes("IndentationError")) return "\n[提示] 縮排未對齊：冒號下一行請按 Tab 縮排 4 格。";
    if (s.includes("SyntaxError")) return "\n[提示] 語法錯誤：檢查冒號 :、括號 () 或引號 \"\" 是否成對。";
    if (s.includes("NameError")) return "\n[提示] 變數名稱拼字錯誤或尚未宣告。";
    if (s.includes("TypeError")) return "\n[提示] 型態不相容：檢查文字是否忘記用 int() / float() 轉數字。";
    if (s.includes("ZeroDivisionError")) return "\n[提示] 除以零了！除法前請先檢查分母 > 0。";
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
  function setEditorValue(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = val;
    if (HL && HL.refreshEditor) HL.refreshEditor(el);
  }

  /* ===== Sidebar, Filter, HUD & Slide Navigation ===== */
  const GROUPS = [
    { key: "intro", label: "導論動機 · 01–05" },
    { key: "s1", label: "第 1 堂 · 06–13" },
    { key: "s2", label: "第 2 堂 · 14–21" },
    { key: "s3", label: "第 3 堂 · 22–28" }
  ];
  function buildSidebar() {
    const nav = document.getElementById("sidebar-nav");
    if (!nav) return;
    let html = "";
    GROUPS.forEach((g) => {
      const items = slides.filter((s) => s.dataset.group === g.key);
      html += `<div class="nav-group"><div class="nav-group-title">${g.label}</div>`;
      items.forEach((s) => {
        const idx = Number(s.dataset.slide);
        const role = s.dataset.role || "teach";
        html += `<button type="button" class="nav-item" data-nav-slide="${idx}" data-role="${role}">
          <span class="nav-num">${String(idx + 1).padStart(2, "0")}</span>
          <span>${escapeHtml((s.dataset.title || "").replace(/^\d+\s*/, ""))}</span>
          <span class="nav-role-dot ${role}" title="${role}"></span>
        </button>`;
      });
      html += `</div>`;
    });
    nav.innerHTML = html;
    nav.querySelectorAll(".nav-item").forEach((b) => b.addEventListener("click", () => {
      goToSlide(Number(b.dataset.navSlide));
      document.getElementById("course-sidebar").classList.remove("open");
    }));
  }

  document.querySelectorAll("#role-filter-bar .filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter;
      document.querySelectorAll("#role-filter-bar .filter-pill").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll("#sidebar-nav .nav-item").forEach((item) => {
        const r = item.dataset.role;
        const show = activeFilter === "all" || (activeFilter === "student" && (r === "student" || r === "project")) || (activeFilter === "quiz" && r === "quiz");
        item.classList.toggle("hidden-by-filter", !show);
      });
    });
  });

  function awardXP(amt, reason, celebrate) {
    state.xp += amt; state.streak += 1; saveState(); updateHUD();
    showToast(`${reason} (+${amt} XP)`);
    if (celebrate) fireConfetti();
  }

  function updateHUD() {
    const dDone = Object.keys(state.doneDrills).filter((k) => state.doneDrills[k]).length;
    const qDone = Object.keys(state.doneQuizzes).filter((k) => state.doneQuizzes[k]).length;
    const bDone = Object.keys(state.doneBugs).filter((k) => state.doneBugs[k]).length;
    const eDone = Object.keys(state.doneExtras).filter((k) => state.doneExtras[k]).length;
    const totalDone = dDone + qDone + bDone + eDone;
    const target = Object.keys(C.DRILLS).length + Object.keys(C.QUIZZES).length + Object.keys(C.BUG_DETECTIVES).length + 3;
    document.getElementById("hud-xp").textContent = `${state.xp} XP`;
    document.getElementById("hud-streak").textContent = `連勝 ${state.streak}`;
    document.getElementById("sidebar-progress-text").textContent = `${totalDone} / ${target}`;
    document.getElementById("sidebar-progress-fill").style.width = `${Math.min(100, Math.round((totalDone / target) * 100))}%`;

    const slideDrills = {};
    Object.entries(C.DRILLS).forEach(([k, d]) => { const si = d.slide - 1; if (!slideDrills[si]) slideDrills[si] = []; slideDrills[si].push(k); });
    slides.forEach((s) => {
      const idx = Number(s.dataset.slide);
      const navBtn = document.querySelector(`.nav-item[data-nav-slide="${idx}"]`);
      if (!navBtn) return;
      let ok = false;
      if (slideDrills[idx]) ok = slideDrills[idx].every((k) => state.doneDrills[k]);
      else if (idx === 12) ok = !!state.doneExtras.s1p;
      else if (idx === 20) ok = !!state.doneExtras.sim;
      else if (idx === 26) ok = !!state.doneExtras.p3;
      navBtn.classList.toggle("done", ok);
    });
  }

  function goToSlide(idx) {
    currentSlide = Math.max(0, Math.min(totalSlides - 1, idx));
    slides.forEach((s, i) => s.classList.toggle("active", i === currentSlide));
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", Number(b.dataset.navSlide) === currentSlide));
    document.getElementById("slide-counter").textContent = `第 ${currentSlide + 1} / ${totalSlides} 頁`;
    document.getElementById("hud-slide-counter").textContent = `${currentSlide + 1} / ${totalSlides}`;
    ["prev-slide-btn", "hud-prev-btn"].forEach((id) => { document.getElementById(id).disabled = currentSlide === 0; });
    ["next-slide-btn", "hud-next-btn"].forEach((id) => { document.getElementById(id).disabled = currentSlide === totalSlides - 1; });
    const activeEl = slides[currentSlide];
    if (activeEl && HL && HL.refreshEditor) activeEl.querySelectorAll("textarea.code-input").forEach((ta) => HL.refreshEditor(ta));
    if (currentSlide === 27) syncMirror();
    if (!document.body.classList.contains("present-mode")) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ===== Zero-Scroll Fullscreen Projection Mode ===== */
  function refreshVisibleEditors() {
    const activeEl = slides[currentSlide];
    if (activeEl && HL && HL.refreshEditor) {
      activeEl.querySelectorAll("textarea.code-input").forEach((ta) => HL.refreshEditor(ta));
    }
  }

  function setPresentMode(on) {
    document.body.classList.toggle("present-mode", on);
    document.getElementById("present-toggle-btn").classList.toggle("active", on);
    if (on) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      showToast("已開啟單屏免捲動投影模式（← / → 翻頁，Esc 退出）");
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(refreshVisibleEditors, 120);
  }
  window.addEventListener("resize", () => setTimeout(refreshVisibleEditors, 80));
  document.getElementById("present-toggle-btn").addEventListener("click", () => setPresentMode(!document.body.classList.contains("present-mode")));
  document.getElementById("hud-exit-btn").addEventListener("click", () => setPresentMode(false));
  document.getElementById("hud-prev-btn").addEventListener("click", () => goToSlide(currentSlide - 1));
  document.getElementById("hud-next-btn").addEventListener("click", () => goToSlide(currentSlide + 1));
  document.getElementById("prev-slide-btn").addEventListener("click", () => goToSlide(currentSlide - 1));
  document.getElementById("next-slide-btn").addEventListener("click", () => goToSlide(currentSlide + 1));
  document.getElementById("sidebar-toggle-btn").addEventListener("click", () => document.getElementById("course-sidebar").classList.toggle("open"));
  document.getElementById("teacher-toggle-btn").addEventListener("click", (e) => {
    const on = document.body.classList.toggle("teacher-mode");
    e.currentTarget.classList.toggle("active", on);
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && document.body.classList.contains("present-mode")) {
      document.body.classList.remove("present-mode");
      document.getElementById("present-toggle-btn").classList.remove("active");
    }
  });
  document.addEventListener("keydown", (e) => {
    const active = document.activeElement;
    const tag = active ? active.tagName : "";
    if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || (active && (active.isContentEditable || (active.closest && active.closest(".CodeMirror"))))) return;
    if (e.key === "ArrowRight") goToSlide(currentSlide + 1);
    else if (e.key === "ArrowLeft") goToSlide(currentSlide - 1);
    else if (e.key === "f" || e.key === "F") setPresentMode(!document.body.classList.contains("present-mode"));
    else if (e.key === "Escape" && document.body.classList.contains("present-mode")) setPresentMode(false);
  });

  /* ===== Visual Renderers (StarMap & Bars) ===== */
  function renderStarMapSVG(me, songs) {
    const w = 360, h = 215, pad = 26;
    const sx = (v) => pad + (v / 10) * (w - pad * 2);
    const sy = (v) => h - pad - (v / 10) * (h - pad * 2);
    const mx = sx(me[0]), my = sy(me[1]);
    let lines = "", dots = "";
    songs.forEach((s, i) => {
      const px = sx(s.x), py = sy(s.y);
      if (i < 3) lines += `<line x1="${mx}" y1="${my}" x2="${px}" y2="${py}" stroke="${i === 0 ? "#059669" : "#f45d48"}" stroke-width="${i === 0 ? 2.4 : 1.3}" stroke-dasharray="${i === 0 ? "" : "4 3"}"/>`;
      dots += `<circle cx="${px}" cy="${py}" r="${i === 0 ? 7 : 5}" fill="${i === 0 ? "#059669" : "#7c3aed"}" stroke="#fff" stroke-width="1.5"/>
               <text x="${px + 8}" y="${py + 4}" fill="#221f33" font-size="11" font-weight="700">${escapeHtml(s.name)} (${s.dist})</text>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:440px;background:#fffaf4;border-radius:12px;border:1px solid var(--line);">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#cbd5e1" stroke-width="1.2"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="#cbd5e1" stroke-width="1.2"/>
      <text x="${w - pad - 44}" y="${h - 7}" fill="#7a7694" font-size="10">能量 →</text>
      <text x="6" y="16" fill="#7a7694" font-size="10">↑ 愉悅度</text>
      ${lines}${dots}
      <circle cx="${mx}" cy="${my}" r="8" fill="#f59e0b" stroke="#fff" stroke-width="2"/>
      <text x="${mx + 10}" y="${my - 6}" fill="#d97706" font-size="11.5" font-weight="800">YOU (${me[0]}, ${me[1]})</text>
    </svg>`;
  }

  function renderBarsHTML(title, items) {
    const rows = items.map((it) => `
      <div style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:2px;">
          <span>${escapeHtml(it.label)}</span>
          <span style="color:var(--coral);font-family:var(--font-mono);">${escapeHtml(String(it.val))}${escapeHtml(it.unit || "")} (${it.pct}%)</span>
        </div>
        <div style="height:9px;border-radius:999px;background:rgba(114,98,148,0.14);overflow:hidden;">
          <div style="height:100%;width:${Math.min(100, Math.max(4, it.pct))}%;background:var(--grad-warm);border-radius:999px;"></div>
        </div>
      </div>`).join("");
    return `<div style="width:100%;">${title ? `<div style="font-size:13px;font-weight:800;margin-bottom:8px;color:var(--violet);">${escapeHtml(title)}</div>` : ""}${rows}</div>`;
  }

  /* ===== SLIDE 02: Web Audio Synth ===== */
  setEditorValue("synth-code", C.MAGIC_DEMOS.synth.code);
  document.getElementById("synth-reset-btn").addEventListener("click", () => setEditorValue("synth-code", C.MAGIC_DEMOS.synth.code));
  document.getElementById("synth-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("synth-run-btn"), con = document.getElementById("synth-console"), vis = document.getElementById("synth-visual");
    btn.disabled = true; btn.textContent = "編譯播放中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("synth-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__DEMO_SYNTH__")) playPythonSynth(JSON.parse(l.slice("__DEMO_SYNTH__".length)), vis);
          else clean.push(l);
        });
        con.textContent = clean.join("\n") || "> 完成";
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行並播放我的旋律"; }
  });

  /* ===== SLIDE 03: 3 Visual Magic Toys ===== */
  let activeMagic = "art";
  function loadMagic(key) {
    activeMagic = key;
    document.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.magic === key));
    document.getElementById("magic-desc").textContent = C.MAGIC_DEMOS[key].desc;
    setEditorValue("magic-code", C.MAGIC_DEMOS[key].code);
  }
  document.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadMagic(b.dataset.magic)));
  document.getElementById("magic-reset-btn").addEventListener("click", () => loadMagic(activeMagic));
  document.getElementById("magic-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("magic-run-btn"), con = document.getElementById("magic-console"), vis = document.getElementById("magic-visual");
    btn.disabled = true; btn.textContent = "生成中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("magic-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__DEMO_ART__")) {
            const segs = JSON.parse(l.slice("__DEMO_ART__".length));
            const lines = segs.map((s) => `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${s.color}" stroke-width="2.1" stroke-linecap="round"/>`).join("");
            vis.innerHTML = `<svg viewBox="0 0 320 240" style="width:100%;max-width:390px;background:#fffaf4;border-radius:12px;">${lines}</svg>`;
          } else if (l.startsWith("__DEMO_PIXEL__")) {
            const grid = JSON.parse(l.slice("__DEMO_PIXEL__".length));
            const cols = grid[0] ? grid[0].length : 9;
            const pal = { 0: "#2e2a44", 1: "#38bdf8", 2: "#fbbf24", 3: "#fb7185", 4: "#a78bfa" };
            vis.innerHTML = `<div class="pixel-grid" style="grid-template-columns:repeat(${cols},22px);">${grid.flat().map((v) => `<div class="pixel-cell" style="background:${pal[v] || "#34d399"};"></div>`).join("")}</div>`;
          } else if (l.startsWith("__DEMO_PWD__")) {
            const d = JSON.parse(l.slice("__DEMO_PWD__".length));
            const col = d.score >= 80 ? "#059669" : d.score >= 50 ? "#d97706" : "#e11d74";
            vis.innerHTML = `<div style="width:100%;text-align:center;">
              <div style="font-size:12px;color:var(--muted);font-weight:800;">GPU 暴力破解估計</div>
              <div style="font-family:var(--font-display);font-size:28px;font-weight:900;color:${col};margin:6px 0;">${escapeHtml(d.label)}</div>
              <div style="height:10px;border-radius:999px;background:rgba(114,98,148,0.15);overflow:hidden;margin:8px 0;"><div style="height:100%;width:${d.score}%;background:${col};"></div></div>
              <div style="font-size:12.5px;color:var(--ink-secondary);">字元池 ${d.pool} · 長度 ${d.len} · 分數 ${d.score}/100</div>
            </div>`;
          } else clean.push(l);
        });
        con.textContent = clean.join("\n") || "> 完成";
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行並更新右側畫面"; }
  });
  loadMagic("art");

  /* ===== SLIDE 05: CMU Cards & Multiplier ===== */
  const cmuGrid = document.getElementById("cmu-cards-grid");
  cmuGrid.innerHTML = C.CMU_CARDS.map((card) => `<div class="reveal-card"><div class="rc-tag">${card.tag}</div><div class="rc-q">${card.q}</div><div class="rc-hint">點擊翻開</div><div class="rc-body">${card.body}</div></div>`).join("");
  cmuGrid.querySelectorAll(".reveal-card").forEach((c) => c.addEventListener("click", () => c.classList.toggle("open")));
  document.getElementById("cmu-toggle-all").addEventListener("click", () => {
    const cards = Array.from(cmuGrid.querySelectorAll(".reveal-card"));
    const allOpen = cards.every((c) => c.classList.contains("open"));
    cards.forEach((c) => c.classList.toggle("open", !allOpen));
  });
  const mBase = document.getElementById("mult-base"), mAi = document.getElementById("mult-ai");
  function updateMult() {
    document.getElementById("mult-base-val").textContent = mBase.value;
    document.getElementById("mult-ai-val").textContent = mAi.value;
    document.getElementById("mult-score").textContent = Number(mBase.value) * Number(mAi.value);
  }
  mBase.addEventListener("input", updateMult); mAi.addEventListener("input", updateMult); updateMult();

  /* ===== Pop Quizzes & Bug Detectives ===== */
  function renderQuiz(slotId, qObj) {
    const slot = document.getElementById(slotId);
    if (!slot || !qObj) return;
    const solved = !!state.doneQuizzes[qObj.id];
    slot.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="quiz-tag">${escapeHtml(qObj.tag)}</span>
        <span style="font-size:11.5px;font-weight:800;color:${solved ? "var(--mint)" : "var(--muted)"};">${solved ? "已答對 (+30 XP)" : "+30 XP"}</span>
      </div>
      <div class="quiz-q">${escapeHtml(qObj.q)}</div>
      <div class="quiz-opts">${qObj.options.map((opt, idx) => `<button type="button" class="quiz-opt ${solved && idx === qObj.correct ? "correct" : ""}" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}</button>`).join("")}</div>
      <div class="quiz-fb ${solved ? "show ok" : ""}">${solved ? escapeHtml(qObj.explain) : ""}</div>`;
    slot.querySelectorAll(".quiz-opt").forEach((btn) => btn.addEventListener("click", () => {
      const pick = Number(btn.dataset.qidx), fb = slot.querySelector(".quiz-fb"), ok = pick === qObj.correct;
      slot.querySelectorAll(".quiz-opt").forEach((b, i) => { b.classList.remove("wrong", "correct"); if (i === pick && !ok) b.classList.add("wrong"); if (i === qObj.correct && ok) b.classList.add("correct"); });
      fb.className = `quiz-fb show ${ok ? "ok" : "bad"}`;
      fb.textContent = ok ? qObj.explain : "差一點！再想一下 Python 的真實執行邏輯，試另一個選項。";
      if (ok) { if (!state.doneQuizzes[qObj.id]) { state.doneQuizzes[qObj.id] = true; awardXP(30, "隨堂測驗答對！", true); renderQuiz(slotId, qObj); } }
      else { state.streak = 0; saveState(); updateHUD(); }
    }));
  }
  Object.entries(C.QUIZZES).forEach(([k, q]) => renderQuiz(`quiz-slot-${k}`, q));

  function renderBugDetective(slotId, bugObj) {
    const slot = document.getElementById(slotId);
    if (!slot || !bugObj) return;
    const solved = !!state.doneBugs[bugObj.id];
    slot.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="quiz-tag">${escapeHtml(bugObj.tag)}</span>
        <span style="font-size:11.5px;font-weight:800;color:${solved ? "var(--mint)" : "var(--coral)"};">${solved ? "成功抓包 (+40 XP)" : "點行抓兇手 +40 XP"}</span>
      </div>
      <div class="quiz-q">${escapeHtml(bugObj.prompt)}</div>
      <div class="bug-line-list">${bugObj.lines.map((line, i) => `<button type="button" class="bug-line-btn ${solved && bugObj.bugLines.includes(i) ? "caught" : ""}" data-line="${i}"><span class="ln">${i + 1}</span><span>${HL.highlightPython(line)}</span></button>`).join("")}</div>
      <div class="quiz-fb ${solved ? "show ok" : ""}">${solved ? escapeHtml(bugObj.explain) : ""}</div>`;
    slot.querySelectorAll(".bug-line-btn").forEach((btn) => btn.addEventListener("click", () => {
      const ln = Number(btn.dataset.line), fb = slot.querySelector(".quiz-fb");
      if (bugObj.bugLines.includes(ln)) {
        btn.classList.add("caught"); fb.className = "quiz-fb show ok"; fb.textContent = bugObj.explain;
        if (!state.doneBugs[bugObj.id]) { state.doneBugs[bugObj.id] = true; awardXP(40, "抓到 Silent Bug 兇手！", true); renderBugDetective(slotId, bugObj); }
      } else {
        btn.classList.add("miss"); setTimeout(() => btn.classList.remove("miss"), 500);
        fb.className = "quiz-fb show bad"; fb.textContent = `第 ${ln + 1} 行沒有造成這個邏輯漏洞喔，再讀讀條件順序或算式！`;
      }
    }));
  }
  renderBugDetective("bug-detective-s10", C.BUG_DETECTIVES.s10);
  renderBugDetective("bug-detective-s24", C.BUG_DETECTIVES.s24);

  /* ===== SLIDE 06: Type Collider ===== */
  function loadCollider(i) {
    const p = C.COLLIDER_PRESETS[i];
    document.querySelectorAll("#collider-presets .pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
    document.getElementById("col-left").textContent = p.left;
    document.getElementById("col-op").textContent = p.op;
    document.getElementById("col-right").textContent = p.right || "（呼叫方法）";
    document.getElementById("col-out").textContent = p.result;
    document.getElementById("col-note").textContent = p.note;
  }
  document.querySelectorAll("#collider-presets .pill-btn").forEach((b) => b.addEventListener("click", () => loadCollider(Number(b.dataset.col))));
  loadCollider(0);

  /* ===== SLIDE 09: Flowchart & Boolean Circuit ===== */
  let flowAmt = 4500, flowGood = false;
  function renderFlow() {
    document.getElementById("flow-amt-label").textContent = flowAmt.toLocaleString();
    document.getElementById("flow-bad-btn").classList.toggle("active", !flowGood);
    document.getElementById("flow-good-btn").classList.toggle("active", flowGood);
    const h1 = flowGood ? flowAmt >= 3000 : flowAmt >= 1000;
    const h2 = !h1 && (flowGood ? flowAmt >= 1000 : flowAmt >= 3000);
    const h3 = !h1 && !h2;
    const badHit = !flowGood && flowAmt >= 3000;
    document.getElementById("flow-svg-wrap").innerHTML = `<svg viewBox="0 0 420 156" style="width:100%;background:#fffaf4;border-radius:12px;border:1px solid var(--line);">
      <rect x="125" y="8" width="170" height="26" rx="8" fill="#fff" stroke="#f45d48" stroke-width="1.5"/>
      <text x="210" y="25" text-anchor="middle" fill="#221f33" font-size="11.5" font-weight="800">消費金額：${flowAmt.toLocaleString()} 元</text>
      <line x1="210" y1="34" x2="210" y2="48" stroke="#f45d48" stroke-width="2"/>
      <rect x="42" y="48" width="336" height="27" rx="8" fill="${h1 ? (badHit ? "#fdecf4" : "#e6f9f1") : "#fff"}" stroke="${h1 ? (badHit ? "#e11d74" : "#059669") : "#cbd5e1"}" stroke-width="2"/>
      <text x="210" y="66" text-anchor="middle" fill="#221f33" font-size="11.5" font-family="JetBrains Mono,monospace">${flowGood ? "if amount >= 3000 → 75 折" : "if amount >= 1000 → 9 折"}</text>
      <line x1="210" y1="75" x2="210" y2="88" stroke="${h1 ? "#cbd5e1" : "#f45d48"}" stroke-width="2"/>
      <rect x="42" y="88" width="336" height="27" rx="8" fill="${h2 ? "#e6f9f1" : "#fff"}" stroke="${h2 ? "#059669" : "#cbd5e1"}" stroke-width="2"/>
      <text x="210" y="106" text-anchor="middle" fill="#221f33" font-size="11.5" font-family="JetBrains Mono,monospace">${flowGood ? "elif amount >= 1000 → 9 折" : "elif amount >= 3000 → 75 折"}</text>
      <rect x="118" y="124" width="184" height="24" rx="8" fill="${h3 ? "#e8f6fe" : "#fff"}" stroke="${h3 ? "#0284c7" : "#cbd5e1"}" stroke-width="1.5"/>
      <text x="210" y="140" text-anchor="middle" fill="#4e4a66" font-size="11">else → 原價無折扣</text>
    </svg>`;
    const note = document.getElementById("flow-result-note");
    note.style.color = badHit ? "var(--pink)" : "var(--mint)";
    note.textContent = badHit ? `沉默 Bug！買 ${flowAmt.toLocaleString()} 元被第一關 >= 1000 提前截走，只拿到 9 折！` : (h1 ? (flowGood ? "正確命中 75 折！" : "命中 9 折。") : h2 ? "命中 9 折！" : "走進 else 原價結帳。");
  }
  document.getElementById("flow-amt-slider").addEventListener("input", (e) => { flowAmt = Number(e.target.value); renderFlow(); });
  document.getElementById("flow-bad-btn").addEventListener("click", () => { flowGood = false; renderFlow(); });
  document.getElementById("flow-good-btn").addEventListener("click", () => { flowGood = true; renderFlow(); });
  renderFlow();

  let bA = true, bB = false;
  function renderBool() {
    document.getElementById("bool-a-btn").textContent = `A（寫完作業）= ${bA ? "True" : "False"}`;
    document.getElementById("bool-a-btn").className = `btn btn-sm ${bA ? "btn-mint" : "btn-primary"}`;
    document.getElementById("bool-b-btn").textContent = `B（週末假日）= ${bB ? "True" : "False"}`;
    document.getElementById("bool-b-btn").className = `btn btn-sm ${bB ? "btn-mint" : "btn-primary"}`;
    document.getElementById("bool-truth-output").innerHTML = [
      { expr: "A and B（兩個都要 True）", v: bA && bB },
      { expr: "A or B（至少一個 True）", v: bA || bB },
      { expr: "not A（相反值）", v: !bA }
    ].map((r) => `<div class="switch-lamp ${r.v ? "on" : "off"}"><span>${r.expr}</span><span style="font-family:var(--font-mono);">${r.v ? "True" : "False"}</span></div>`).join("");
  }
  document.getElementById("bool-a-btn").addEventListener("click", () => { bA = !bA; renderBool(); });
  document.getElementById("bool-b-btn").addEventListener("click", () => { bB = !bB; renderBool(); });
  renderBool();

  /* ===== Student Coding Drills Engine (Supports Both Top-Level Beginner Drills & Function Drills!) ===== */
  const drillSlides = { 7: ["d1a", "d1b"], 8: ["d1c"], 11: ["d1d", "d1e"], 12: ["d1f"], 15: ["d2a", "d2b"], 17: ["d2c", "d2e"], 18: ["d2d"], 20: ["d2f", "d2g"], 23: ["d3a", "d3b", "d3c"], 25: ["d3d"] };
  const activeDrillBySlide = {}, draftByDrill = {};

  function renderDrillSlide(sNum) {
    const keys = drillSlides[sNum];
    if (!activeDrillBySlide[sNum]) activeDrillBySlide[sNum] = keys[0];
    const curKey = activeDrillBySlide[sNum], d = C.DRILLS[curKey];

    const tabsEl = document.getElementById(`drill-tabs-${sNum}`);
    if (tabsEl) {
      tabsEl.innerHTML = keys.map((k) => {
        const ok = !!state.doneDrills[k];
        return `<button type="button" class="pill-btn ${k === curKey ? "active" : ""} ${ok ? "passed" : ""}" data-dk="${k}">${ok ? "[PASS] " : ""}${escapeHtml(C.DRILLS[k].label)}</button>`;
      }).join("");
      tabsEl.querySelectorAll(".pill-btn").forEach((b) => b.addEventListener("click", () => {
        const ta = document.getElementById(`code-s${sNum}`);
        if (ta) draftByDrill[activeDrillBySlide[sNum]] = ta.value;
        activeDrillBySlide[sNum] = b.dataset.dk;
        renderDrillSlide(sNum);
      }));
    }

    const stage = document.getElementById(`drill-stage-${sNum}`);
    const passed = !!state.doneDrills[curKey];
    const initCode = draftByDrill[curKey] !== undefined ? draftByDrill[curKey] : d.starter;
    stage.innerHTML = `
      <div class="split-2">
        <div style="display:flex;flex-direction:column;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
            <strong style="font-size:14.5px;">${escapeHtml(d.title)}</strong>
            <span class="role-chip ${passed ? "handout" : "student"}">${passed ? "已通關 +50 XP" : "動手挑戰 +50 XP"}</span>
          </div>
          <p style="margin:0 0 8px;font-size:13px;color:var(--ink-secondary);">${d.desc}</p>
          <textarea class="code-input" id="code-s${sNum}"></textarea>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="run-s${sNum}">執行自動檢查</button>
            <button type="button" class="btn btn-sm" id="hint-btn-s${sNum}">看提示</button>
            <button type="button" class="btn btn-sm" id="sol-btn-s${sNum}">看參考寫法</button>
            <button type="button" class="btn btn-sm" id="rst-btn-s${sNum}">重置</button>
          </div>
          <div class="drill-hint-box" id="hint-box-s${sNum}" hidden>${escapeHtml(d.hint)}</div>
        </div>
        <div style="display:flex;flex-direction:column;">
          <div style="font-size:12.5px;font-weight:800;color:var(--violet);margin-bottom:5px;">即時驗收結果（共 ${d.tests.length} 項）</div>
          <div class="test-list" id="tests-s${sNum}" style="flex:1;">
            ${d.tests.map((t) => `<div class="test-item"><span>${escapeHtml(t.label)}</span><span class="test-badge">待測</span></div>`).join("")}
          </div>
          <div class="console-box" id="con-s${sNum}">寫好或改完程式碼後，按下「執行自動檢查」！</div>
        </div>
      </div>`;

    const ta = document.getElementById(`code-s${sNum}`);
    ta.value = initCode;
    if (HL && HL.enhanceEditor) HL.enhanceEditor(ta);
    ta.addEventListener("input", () => { draftByDrill[curKey] = ta.value; });
    document.getElementById(`hint-btn-s${sNum}`).addEventListener("click", () => { const hb = document.getElementById(`hint-box-s${sNum}`); hb.hidden = !hb.hidden; });
    document.getElementById(`sol-btn-s${sNum}`).addEventListener("click", () => { draftByDrill[curKey] = d.solution; setEditorValue(`code-s${sNum}`, d.solution); showToast("已填入參考寫法，讀懂後再按執行！"); });
    document.getElementById(`rst-btn-s${sNum}`).addEventListener("click", () => { draftByDrill[curKey] = d.starter; setEditorValue(`code-s${sNum}`, d.starter); });

    document.getElementById(`run-s${sNum}`).addEventListener("click", async () => {
      const btn = document.getElementById(`run-s${sNum}`), con = document.getElementById(`con-s${sNum}`), tb = document.getElementById(`tests-s${sNum}`);
      btn.disabled = true; btn.textContent = "檢查中…"; con.classList.remove("has-error");
      const harness = `${ta.value}
import json
_res = []
for _t in ${JSON.stringify(d.tests)}:
    try:
        _g = eval(_t["expr"])
        _e = eval(_t["expected"])
        _res.append({"label": _t["label"], "ok": (_g == _e), "got": repr(_g), "exp": repr(_e)})
    except Exception as _ex:
        _res.append({"label": _t["label"], "ok": False, "got": type(_ex).__name__ + ": " + str(_ex), "exp": _t["expected"]})
print("__DRILL_JSON__" + json.dumps(_res, ensure_ascii=False))`;
      try {
        const res = await runPythonScript(harness);
        if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
        else {
          const clean = []; let parsed = null;
          res.stdout.trim().split("\n").forEach((l) => { if (l.startsWith("__DRILL_JSON__")) parsed = JSON.parse(l.slice("__DRILL_JSON__".length)); else clean.push(l); });
          if (parsed) {
            const pCnt = parsed.filter((r) => r.ok).length;
            tb.innerHTML = parsed.map((r) => `<div class="test-item ${r.ok ? "pass" : "fail"}"><div><div style="font-weight:800;">${escapeHtml(r.label)}</div><div style="font-size:11.5px;color:var(--muted);font-family:var(--font-mono);">實際: ${escapeHtml(r.got)}${r.ok ? "" : " | 預期: " + escapeHtml(r.exp)}</div></div><span class="test-badge">${r.ok ? "PASS" : "FAIL"}</span></div>`).join("");
            if (pCnt === parsed.length) {
              con.textContent = `全部通過 (${pCnt}/${parsed.length})！${clean.length ? "\n" + clean.join("\n") : ""}`;
              if (!state.doneDrills[curKey]) { state.doneDrills[curKey] = true; awardXP(50, `通關 ${d.label}！`, true); renderDrillSlide(sNum); }
              else { fireConfetti(); showToast(`再次全數通過 ${d.label}！`); }
            } else {
              con.textContent = `通過 ${pCnt}/${parsed.length} 項，看看 FAIL 項目再修正！${clean.length ? "\n" + clean.join("\n") : ""}`;
              state.streak = 0; saveState(); updateHUD();
            }
          }
        }
      } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
      finally { btn.disabled = false; btn.textContent = "執行自動檢查"; }
    });
  }
  Object.keys(drillSlides).forEach((s) => renderDrillSlide(Number(s)));

  /* ===== SLIDE 13: Session 1 Playable Decision App ===== */
  let activeS1P = "drink";
  function loadS1P(key) {
    activeS1P = key; const p = C.S1_PROJECTS[key];
    document.querySelectorAll("#s1p-theme-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.s1p === key));
    ["q1", "q2", "q3"].forEach((qk) => {
      document.getElementById(`s1p-${qk}-label`).textContent = p[qk].label;
      document.getElementById(`s1p-${qk}`).innerHTML = p[qk].opts.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("");
    });
    setEditorValue("s1p-code", p.code);
  }
  document.querySelectorAll("#s1p-theme-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadS1P(b.dataset.s1p)));
  document.getElementById("s1p-reset-btn").addEventListener("click", () => loadS1P(activeS1P));
  loadS1P("drink");
  document.getElementById("s1p-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("s1p-run-btn"), con = document.getElementById("s1p-console"), prev = document.getElementById("s1p-preview");
    btn.disabled = true; con.classList.remove("has-error");
    const q1 = document.getElementById("s1p-q1").value, q2 = document.getElementById("s1p-q2").value, q3 = document.getElementById("s1p-q3").value;
    try {
      const res = await runPythonScript(`${document.getElementById("s1p-code").value}\nimport json\nprint("__S1P_JSON__" + json.dumps(decide_result(${JSON.stringify(q1)},${JSON.stringify(q2)},${JSON.stringify(q3)}), ensure_ascii=False))`);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const l = res.stdout.trim().split("\n").find((x) => x.startsWith("__S1P_JSON__"));
        if (l) {
          const d = JSON.parse(l.slice("__S1P_JSON__".length));
          prev.innerHTML = `<span class="preview-badge">${escapeHtml(d.badge || "RESULT")}</span><h2 style="margin:6px 0;font-size:21px;">${escapeHtml(d.title || "")}</h2><p style="margin:0 0 10px;font-size:14px;color:var(--ink-secondary);">${escapeHtml(d.desc || "")}</p><span class="role-chip handout">${escapeHtml(d.tag || "")}</span>`;
          con.textContent = `輸入 (${q1}, ${q2}, ${q3}) → 命中「${d.title}」`;
          if (!state.doneExtras.s1p) { state.doneExtras.s1p = true; awardXP(60, "第 1 堂互動 App 執行成功！", true); }
        }
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; }
  });
  document.getElementById("s1p-scan-btn").addEventListener("click", async () => {
    const p = C.S1_PROJECTS[activeS1P], con = document.getElementById("s1p-console");
    con.classList.remove("has-error"); con.textContent = "全組合掃描中…";
    try {
      const res = await runPythonScript(`${document.getElementById("s1p-code").value}\n_c = {}; _n = 0\nfor a in ${JSON.stringify(p.q1.opts)}:\n for b in ${JSON.stringify(p.q2.opts)}:\n  for c in ${JSON.stringify(p.q3.opts)}:\n   _t = decide_result(a,b,c).get("title","?"); _c[_t] = _c.get(_t,0)+1; _n += 1\nprint(f"共測試 {_n} 種組合，觸發 {len(_c)} 種結局：")\nfor k,v in sorted(_c.items(), key=lambda x:x[1], reverse=True): print(f"  - {k}: {v} 種 ({round(v/_n*100,1)}%)")`);
      con.textContent = res.error ? res.error + friendlyHint(res.error) : res.stdout.trim();
    } catch (e) { con.textContent = e.message; }
  });
  document.getElementById("s1p-ai-btn").addEventListener("click", () => {
    const p = C.S1_PROJECTS[activeS1P];
    const txt = `【5 步驟人機協作 · Step 3 規格擴充】\n主題：${p.name}\n選項：q1=${p.q1.opts.join("/")}, q2=${p.q2.opts.join("/")}, q3=${p.q3.opts.join("/")}\n請在 decide_result 中新增 1 個隱藏彩蛋結局，維持 {"badge","title","desc","tag"} 格式與基礎 if/elif/else，並附中文註解讓我審查：\n\n\`\`\`python\n${document.getElementById("s1p-code").value.trim()}\n\`\`\``;
    document.getElementById("s1p-prompt-text").textContent = txt;
    document.getElementById("s1p-prompt-box").hidden = false; copyText(txt);
  });

  /* ===== SLIDE 14 & 16: Index Toy, Ref Code & Loop Stepper ===== */
  const TOY_SONGS = ["Cruel Summer", "Midnight Rain", "Golden Hour", "Starlight", "Daylight"];
  const toyStrip = document.getElementById("index-toy-strip");
  toyStrip.innerHTML = TOY_SONGS.map((s, i) => `<button type="button" class="array-cell" data-tidx="${i}" style="cursor:pointer;"><div class="array-idx">[${i}] / [${i - 5}]</div><div class="array-val" style="font-size:13px;margin-top:3px;">${escapeHtml(s)}</div></button>`).join("");
  toyStrip.querySelectorAll(".array-cell").forEach((c) => c.addEventListener("click", () => {
    const i = Number(c.dataset.tidx);
    toyStrip.querySelectorAll(".array-cell").forEach((x, j) => x.classList.toggle("active", j === i));
    document.getElementById("index-toy-msg").textContent = `songs[${i}] == "${TOY_SONGS[i]}"  |  songs[${i - 5}] 也會拿到同一首！`;
  }));
  document.getElementById("s2-ref-list").innerHTML = HL.renderCodeWithLines(`songs = ["Rain", "Star", "Glow"]\nsongs.append("Nova")   # 加到最後\nsongs[0], songs[-1]    # "Rain", "Nova"`);
  document.getElementById("s2-ref-dict").innerHTML = HL.renderCodeWithLines(`item = {"name": "Latte", "price": 120}\nitem["qty"] = 2        # 新增欄位\nitem.get("vip", False) # 安全取值`);

  const STEP_DATA = [320, -150, 680, 120, 950];
  let stIdx = -1, stTotal = 0, stInv = 0, stBig = [], stMax = 0, stTimer = null;
  function renderStepper(msg) {
    document.getElementById("stepper-strip").innerHTML = STEP_DATA.map((v, i) => `<div class="array-cell ${i === stIdx ? (v <= 0 ? "invalid active" : "active") : (i < stIdx ? (v <= 0 ? "invalid" : "done") : "")}"><div class="array-idx">[${i}]</div><div class="array-val">${v}</div></div>`).join("");
    document.getElementById("st-total").textContent = stTotal;
    document.getElementById("st-invalid").textContent = stInv;
    document.getElementById("st-big").textContent = JSON.stringify(stBig);
    document.getElementById("st-max").textContent = stMax;
    if (msg) document.getElementById("stepper-msg").textContent = msg;
  }
  function stepOnce() {
    if (stIdx >= STEP_DATA.length - 1) { clearInterval(stTimer); stTimer = null; return; }
    stIdx++; const x = STEP_DATA[stIdx];
    if (x <= 0) { stInv++; renderStepper(`第 ${stIdx + 1} 輪：讀到 ${x}（異常）→ invalid+1 跳過！`); }
    else { stTotal += x; if (x >= 500) stBig.push(x); if (x > stMax) stMax = x; renderStepper(`第 ${stIdx + 1} 輪：讀到 ${x} → total=${stTotal}${x >= 500 ? "，收進 big" : ""}${x === stMax ? "，刷新 max_val！" : ""}`); }
  }
  function resetStepper() { clearInterval(stTimer); stTimer = null; stIdx = -1; stTotal = 0; stInv = 0; stBig = []; stMax = 0; renderStepper("按下「單步執行」追蹤第 1 筆資料。"); }
  document.getElementById("step-next-btn").addEventListener("click", stepOnce);
  document.getElementById("step-reset-btn").addEventListener("click", resetStepper);
  document.getElementById("step-auto-btn").addEventListener("click", () => {
    if (stTimer) { clearInterval(stTimer); stTimer = null; return; }
    if (stIdx >= STEP_DATA.length - 1) resetStepper();
    stTimer = setInterval(() => { stepOnce(); if (stIdx >= STEP_DATA.length - 1) { clearInterval(stTimer); stTimer = null; } }, 850);
  });
  resetStepper();

  /* ===== SLIDE 19: Binary Search Mind Reader ===== */
  let mrLow = 1, mrHigh = 1000, mrStep = 1, mrDone = false;
  function renderMR(kind, msg) {
    const g = Math.floor((mrLow + mrHigh) / 2), rem = Math.max(0, mrHigh - mrLow + 1);
    document.getElementById("mr-range-text").textContent = rem > 0 ? `${mrLow} ～ ${mrHigh}` : "空集合（邏輯矛盾！）";
    document.getElementById("mr-rem-text").textContent = rem;
    document.getElementById("mr-bar").style.left = `${((mrLow - 1) / 1000) * 100}%`;
    document.getElementById("mr-bar").style.width = `${(rem / 1000) * 100}%`;
    document.getElementById("mr-guess-text").textContent = mrDone ? (kind === "cheat" ? "抓到說謊矛盾！" : `第 ${mrStep} 步猜中！`) : `第 ${mrStep} 步：我猜 ${g}`;
    const st = document.getElementById("mr-status-msg"); st.textContent = msg || "";
    st.style.color = kind === "cheat" ? "var(--pink)" : kind === "win" ? "var(--mint)" : "var(--sky)";
    ["mr-low-btn", "mr-high-btn", "mr-hit-btn"].forEach((id) => { document.getElementById(id).disabled = mrDone; });
  }
  function resetMR() { mrLow = 1; mrHigh = 1000; mrStep = 1; mrDone = false; renderMR("norm", "每次砍掉一半可能，最多 10 步必中！"); }
  document.getElementById("mr-low-btn").addEventListener("click", () => { const g = Math.floor((mrLow + mrHigh) / 2); mrLow = g + 1; if (mrLow > mrHigh) { mrDone = true; renderMR("cheat", `矛盾（low=${mrLow} > high=${mrHigh}）！你中途偷改數字了對吧？`); } else { mrStep++; renderMR("norm", `排除 ${g} 以下，範圍縮小一半！`); } });
  document.getElementById("mr-high-btn").addEventListener("click", () => { const g = Math.floor((mrLow + mrHigh) / 2); mrHigh = g - 1; if (mrLow > mrHigh) { mrDone = true; renderMR("cheat", `矛盾（low=${mrLow} > high=${mrHigh}）！沒有整數符合你的回答！`); } else { mrStep++; renderMR("norm", `排除 ${g} 以上，繼續鎖定！`); } });
  document.getElementById("mr-hit-btn").addEventListener("click", () => { mrDone = true; fireConfetti(); renderMR("win", `只用 ${mrStep} 步從 1,000 個數字裡鎖定答案！`); });
  document.getElementById("mr-reset-btn").addEventListener("click", resetMR);
  resetMR();

  /* ===== SLIDE 21: Monte Carlo Lab ===== */
  let activeSim = "monty", lastSimRate = null;
  function loadSim(key) {
    activeSim = key; lastSimRate = null;
    document.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.sim === key));
    document.getElementById("sim-bet-slider").disabled = false;
    document.getElementById("sim-lock-btn").textContent = "鎖定直覺";
    setEditorValue("sim-code", C.SIMULATIONS[key].code);
  }
  document.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadSim(b.dataset.sim)));
  document.getElementById("sim-reset-btn").addEventListener("click", () => loadSim(activeSim));
  document.getElementById("sim-bet-slider").addEventListener("input", (e) => { document.getElementById("sim-bet-val").textContent = `${e.target.value}%`; });
  document.getElementById("sim-lock-btn").addEventListener("click", () => { document.getElementById("sim-bet-slider").disabled = true; document.getElementById("sim-lock-btn").textContent = `已鎖 ${document.getElementById("sim-bet-slider").value}%`; });
  document.getElementById("sim-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("sim-run-btn"), con = document.getElementById("sim-console");
    btn.disabled = true; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("sim-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = []; let mRate = null, aRate = null;
        res.stdout.trim().split("\n").forEach((l) => { if (l.startsWith("__SIM_RESULT__:")) { const p = l.split(":"); mRate = parseFloat(p[1]); aRate = parseFloat(p[2]); } else clean.push(l); });
        con.textContent = clean.join("\n") || "> 完成";
        if (mRate !== null) {
          lastSimRate = mRate;
          const bet = Number(document.getElementById("sim-bet-slider").value), s = C.SIMULATIONS[activeSim];
          document.getElementById("sim-chart-box").innerHTML = renderBarsHTML(`直覺 vs. 10,000 次實測（相差 ${Math.abs(bet - mRate).toFixed(1)}%）`, [
            { label: "你的直覺押注", val: bet, unit: "%", pct: bet },
            { label: s.mainLabel, val: mRate, unit: "%", pct: mRate },
            { label: s.altLabel, val: aRate, unit: "%", pct: aRate }
          ]);
          if (!state.doneExtras.sim) { state.doneExtras.sim = true; awardXP(50, "完成 10,000 次模擬實驗！", true); }
        }
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; }
  });
  document.getElementById("sim-ai-btn").addEventListener("click", () => {
    const s = C.SIMULATIONS[activeSim];
    const txt = `【用 10,000 次 Python 實測反查 AI 數學推導】\n題目：${s.title}\n我剛實測「${s.mainLabel}」約為 ${lastSimRate !== null ? lastSimRate + "%" : "（請填實測）"}。請用高中生聽得懂的方式推導精確理論值，並跟我核對結果！`;
    document.getElementById("sim-prompt-text").textContent = txt;
    document.getElementById("sim-prompt-box").hidden = false; copyText(txt);
  });
  loadSim("monty");

  /* ===== SLIDE 22 & 24: Session 3 Refs & Crash Demo ===== */
  document.getElementById("s3-ref-def").innerHTML = HL.renderCodeWithLines(`def area(w, h):\n    return w * h\nx = area(5, 4) + 10 # 30`);
  document.getElementById("s3-ref-try").innerHTML = HL.renderCodeWithLines(`try:\n    n = int("abc")\nexcept ValueError:\n    print("請輸入數字")`);
  async function runCrash(expr) {
    const con = document.getElementById("crash-console"); con.classList.remove("has-error"); con.textContent = "執行中…";
    const res = await runPythonScript(`${C.BUGGY_PLANNER}\nsubjects = [("Math", 5), ("History", 1), ("Bio", 4)]\nprint(${expr})`);
    if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); } else con.textContent = res.stdout.trim();
  }
  document.getElementById("crash-22-btn").addEventListener("click", () => runCrash("make_plan(subjects, 1, 22)"));
  document.getElementById("crash-0-btn").addEventListener("click", () => runCrash("make_plan(subjects, 0, 22)"));

  /* ===== SLIDE 26 & 27: Session 3 Visual Mini-App ===== */
  let activePreset = "study";
  function loadPreset(key) {
    activePreset = key; const p = C.S3_PRESETS[key];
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
  document.getElementById("go-p3-studio-btn").addEventListener("click", () => goToSlide(26));
  loadPreset("study");

  document.getElementById("p3-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("p3-run-btn"), con = document.getElementById("p3-console"), vis = document.getElementById("p3-visual-stage");
    btn.disabled = true; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("p3-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__APP_CARD__")) {
            const d = JSON.parse(l.slice("__APP_CARD__".length));
            const col = d.overload ? "var(--coral)" : "var(--mint)";
            const body = d.kind === "starmap" ? renderStarMapSVG(d.me, d.songs) : renderBarsHTML("", d.items || []);
            vis.innerHTML = `<span class="preview-badge">${escapeHtml(d.badge || "APP")}</span><h3 style="margin:4px 0 6px;font-size:19px;">${escapeHtml(d.title || "")}</h3><div style="padding:8px 11px;border-radius:10px;background:#fff;border-left:4px solid ${col};font-size:12.8px;margin-bottom:10px;">${escapeHtml(d.alert || "")}</div>${body}`;
            if (!state.doneExtras.p3) { state.doneExtras.p3 = true; awardXP(80, "壓軸視覺化迷你 App 啟動成功！", true); }
          } else clean.push(l);
        });
        con.textContent = clean.join("\n") || "> 渲染完成";
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; }
  });
  document.getElementById("p3-ai-expand-btn").addEventListener("click", () => {
    const txt = `【5 步驟人機協作 · Step 3 規格擴充】\n專案：${document.getElementById("p3-title").value}\n痛點：${document.getElementById("p3-problem").value}\n3 條標準：1)${document.getElementById("p3-r1").value} 2)${document.getElementById("p3-r2").value} 3)${document.getElementById("p3-r3").value}\n請維持 check_input / solve_core / render_card 架構與 __APP_CARD__ 介面，新增 1 項亮點功能並附中文註解讓我逐行審查：\n\n\`\`\`python\n${document.getElementById("p3-code").value.trim()}\n\`\`\``;
    document.getElementById("p3-prompt-text").textContent = txt; document.getElementById("p3-prompt-box").hidden = false; copyText(txt);
  });
  document.getElementById("p3-ai-review-btn").addEventListener("click", () => {
    const txt = `【Step 4 魔鬼測試官（禁直接給答案）】請對以下 Python 程式提出 3 組極端邊界測試，用提問方式提示我可能隱藏的漏洞：\n\n\`\`\`python\n${document.getElementById("p3-code").value.trim()}\n\`\`\``;
    document.getElementById("p3-prompt-text").textContent = txt; document.getElementById("p3-prompt-box").hidden = false; copyText(txt);
  });

  /* ===== SLIDE 28: Attack Cards, Mirror & Exports ===== */
  const cardsGrid = document.getElementById("attack-cards-grid");
  cardsGrid.innerHTML = C.ATTACK_CARDS.map((c, i) => `<div class="attack-card" data-cidx="${i}"><div style="font-size:10.5px;font-weight:800;color:var(--coral);">${c.num}</div><div style="font-size:13px;font-weight:800;margin:2px 0;">${c.title}</div><div style="font-size:11.5px;color:var(--ink-secondary);">${c.target}</div></div>`).join("");
  document.getElementById("draw-card-btn").addEventListener("click", () => {
    const idx = Math.floor(Math.random() * C.ATTACK_CARDS.length);
    cardsGrid.querySelectorAll(".attack-card").forEach((c, i) => c.classList.toggle("highlighted", i === idx));
    document.getElementById("draw-card-msg").textContent = `抽中 ${C.ATTACK_CARDS[idx].num}「${C.ATTACK_CARDS[idx].title}」— ${C.ATTACK_CARDS[idx].check}`;
  });

  ["soul-pre-1", "soul-pre-2", "soul-post-1", "soul-post-2", "p3-ai-plan"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (state.notes[id]) el.value = state.notes[id];
    el.addEventListener("input", () => { state.notes[id] = el.value; saveState(); });
  });
  function syncMirror() {
    document.getElementById("mirror-pre-1").textContent = (document.getElementById("soul-pre-1").value || "").trim() || "（尚未填寫，可回第 04 頁填寫）";
  }

  function downloadMd(filename, content) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已下載 ${filename}`);
  }
  document.getElementById("export-s1-btn").addEventListener("click", () => downloadMd("session01_report.md", `# 第 1 堂成品報告｜互動決策 App\n\n\`\`\`python\n${document.getElementById("s1p-code").value}\n\`\`\`\n`));
  document.getElementById("export-s2-btn").addEventListener("click", () => downloadMd("session02_whitepaper.md", `# 第 2 堂實驗白皮書｜10,000 次蒙地卡羅模擬\n\n\`\`\`python\n${document.getElementById("sim-code").value}\n\`\`\`\n`));
  document.getElementById("export-portfolio-btn").addEventListener("click", () => {
    const passed = Object.entries(C.DRILLS).filter(([k]) => state.doneDrills[k]).map(([, d]) => `- [x] ${d.label}`).join("\n") || "- （尚待挑戰）";
    const md = `# Python × AI 6 小時作品集報告\n\n- 累計經驗值：**${state.xp} XP**\n- 通過實作關卡：**${Object.keys(state.doneDrills).filter((k) => state.doneDrills[k]).length} / ${Object.keys(C.DRILLS).length}**\n\n## 課前 vs. 課後對照\n- 課前：${document.getElementById("soul-pre-1").value || "（未填寫）"}\n- 課後：${document.getElementById("soul-post-1").value || "（未填寫）"}\n- 最有成就感的一刻：${document.getElementById("soul-post-2").value || "（未填寫）"}\n\n## 已通關實作清單\n${passed}\n\n## 壓軸原創專題：${document.getElementById("p3-title").value}\n- 痛點：${document.getElementById("p3-problem").value}\n- 標準：1) ${document.getElementById("p3-r1").value} / 2) ${document.getElementById("p3-r2").value} / 3) ${document.getElementById("p3-r3").value}\n- AI 分工：${document.getElementById("p3-ai-plan").value || "（未填寫）"}\n\n\`\`\`python\n${document.getElementById("p3-code").value}\n\`\`\`\n`;
    downloadMd("6hr_portfolio.md", md);
  });

  /* ===== Boot ===== */
  buildSidebar();
  if (HL && HL.enhanceAll) HL.enhanceAll(document);
  updateHUD();
  goToSlide(0);
})();
