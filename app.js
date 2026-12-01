/* Telearn 得能教育 — 講師全螢幕觀念與互動示範台引擎（54 頁完整版，嚴格零 Emoji） */
(function () {
  "use strict";

  const C = window.CURRICULUM;
  const PB = window.PRACTICE_BANK;
  const HL = window.PyHighlight;
  const STORAGE_KEY = "telearn_instructor_deck_v54";

  let pyodideInstance = null;
  let pyodideLoadingPromise = null;
  let currentSlide = 0;
  let activeFilter = "all";

  const defaultState = {
    xp: 0, streak: 0, lastSlide: 0,
    doneQuizzes: {}, doneBugs: {}, doneBebras: {}, doneExtras: {},
    beforeThought: "", afterThought: "",
    capTitle: "", capProblem: "", capR1: "", capR2: "", capR3: "", capAiPlan: ""
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Object.assign({}, defaultState, JSON.parse(raw)) : Object.assign({}, defaultState);
    } catch (e) { return Object.assign({}, defaultState); }
  }
  const state = loadState();
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function setEditorValue(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = val;
    if (HL && HL.refreshEditor) HL.refreshEditor(el);
  }

  function refreshVisibleEditors() {
    const activeSlide = document.querySelector(".slide-panel.active");
    if (!activeSlide || !HL) return;
    activeSlide.querySelectorAll("textarea.code-input").forEach((ta) => {
      if (ta._cm) ta._cm.refresh();
    });
  }

  /* ===== Warm Rainbow Confetti ===== */
  function fireConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const colors = ["#ff7a59", "#f43f8e", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b"];
    const parts = Array.from({ length: 60 }, () => ({
      x: canvas.width * (0.25 + Math.random() * 0.5), y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 12, vy: -5 - Math.random() * 9,
      size: 5 + Math.random() * 6, rot: Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)], life: 60 + Math.random() * 25
    }));
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      parts.forEach((p) => {
        if (p.life > 0) {
          alive = true; p.x += p.vx; p.y += p.vy; p.vy += 0.26; p.life -= 1; p.rot += 0.14;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore();
        }
      });
      if (alive) requestAnimationFrame(tick); else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  /* ===== Web Audio Synthesizer (Slide 02) ===== */
  const NOTE_FREQ = {
    "C4": 261.63, "C#4": 277.18, "D4": 293.66, "D#4": 311.13, "E4": 329.63, "F4": 349.23, "F#4": 369.99,
    "G4": 392.00, "G#4": 415.30, "A4": 440.00, "A#4": 466.16, "B4": 493.88,
    "C5": 523.25, "C#5": 554.37, "D5": 587.33, "D#5": 622.25, "E5": 659.25, "F5": 698.46, "F#5": 739.99,
    "G5": 783.99, "G#5": 830.61, "A5": 880.00, "A#5": 932.33, "B5": 987.77, "C6": 1046.50,
    "R": 0, "-": 0
  };
  let audioCtx = null;
  function parseNoteEntry(n) {
    if (Array.isArray(n)) return { note: String(n[0] || "-").trim(), beats: Number(n[1]) || 1 };
    if (n && typeof n === "object") return { note: String(n.note || "-").trim(), beats: Number(n.beats) || 1 };
    return { note: String(n || "-").trim(), beats: 1 };
  }
  function playSynthNotes(data, visualEl) {
    const bpm = Math.max(50, Math.min(260, Number(data.bpm) || 138));
    const wave = ["sine", "triangle", "square", "sawtooth"].includes(data.wave) ? data.wave : "triangle";
    const notes = (Array.isArray(data.notes) ? data.notes : []).map(parseNoteEntry);
    const beatSec = 60 / bpm;

    visualEl.innerHTML = `<div style="width:100%;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span style="font-size:12px;font-weight:800;color:var(--coral);">BPM ${bpm} · ${wave} · ${notes.length} 音符</span>
        <button type="button" class="btn btn-sm btn-primary" id="replay-synth-btn">重播旋律</button>
      </div>
      <div class="eq-stage">${notes.map((item, idx) => {
        const f = NOTE_FREQ[item.note.toUpperCase()] || 0;
        const h = f ? Math.max(24, Math.min(110, Math.round((f - 210) / 8.0 + 22))) : 16;
        return `<div class="eq-bar" data-ni="${idx}" style="height:${h}px;">${escapeHtml(item.note)}</div>`;
      }).join("")}</div>
    </div>`;

    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime + 0.05;
      let offset = 0;
      notes.forEach((item, idx) => {
        const dur = Math.max(0.15, item.beats) * beatSec * 0.5;
        const freq = NOTE_FREQ[item.note.toUpperCase()] || 0;
        const startAt = now + offset;
        if (freq > 0) {
          const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
          osc.type = wave; osc.frequency.setValueAtTime(freq, startAt);
          gain.gain.setValueAtTime(0.001, startAt);
          gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur * 0.92);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(startAt); osc.stop(startAt + dur);
        }
        const bar = visualEl.querySelector(`.eq-bar[data-ni="${idx}"]`);
        setTimeout(() => { if (bar) bar.classList.add("playing"); }, Math.round(offset * 1000));
        setTimeout(() => { if (bar) bar.classList.remove("playing"); }, Math.round((offset + dur * 0.9) * 1000));
        offset += dur;
      });
    }
    const rb = document.getElementById("replay-synth-btn");
    if (rb) rb.addEventListener("click", () => playSynthNotes(data, visualEl));
  }

  /* ===== Pyodide Engine ===== */
  function setPyStatus(mode, text) {
    const pill = document.getElementById("pyodide-status"), txt = document.getElementById("pyodide-status-text");
    if (!pill || !txt) return;
    pill.classList.remove("ready", "error");
    if (mode) pill.classList.add(mode);
    txt.textContent = text;
  }

  async function ensurePyodide() {
    if (pyodideInstance) return pyodideInstance;
    if (pyodideLoadingPromise) return pyodideLoadingPromise;
    setPyStatus("", "載入 Python 中…");
    pyodideLoadingPromise = (async () => {
      if (typeof window.loadPyodide !== "function") throw new Error("Pyodide 載入中，請稍候兩秒再按一次。");
      const py = await window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/" });
      pyodideInstance = py; setPyStatus("ready", "Python 引擎已就緒"); return py;
    })().catch((err) => { pyodideLoadingPromise = null; setPyStatus("error", "載入失敗"); throw err; });
    return pyodideLoadingPromise;
  }

  async function runPythonScript(code) {
    const py = await ensurePyodide();
    py.globals.set("__USER_CODE__", code);
    const jsonOut = await py.runPythonAsync(`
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
    return JSON.parse(jsonOut);
  }

  /* ===== Navigation (54 Slides · 9 Continuous Groups) ===== */
  const slides = Array.from(document.querySelectorAll(".slide-panel"));
  const TOTAL = slides.length;
  const GROUPS = [
    { key: "prologue", label: "序幕 · 點燃火花與動機 (01–06)" },
    { key: "ch1", label: "第 1 章 · 演算法與流程圖 (07–12)" },
    { key: "ch2", label: "第 2 章 · 變數、設值與命名 (13–19)" },
    { key: "ch3", label: "第 3 章 · 真值表、條件與 App (20–26)" },
    { key: "ch4", label: "第 4 章 · 迴圈、物理與模擬 (27–33)" },
    { key: "ch5", label: "第 5 章 · 陣列、2D 與字典 (34–39)" },
    { key: "ch6", label: "第 6 章 · 除錯、排序與搜尋 (40–46)" },
    { key: "ch7", label: "第 7 章 · 函式、重構與審查 (47–51)" },
    { key: "capstone", label: "第 8 章 · 壓軸視覺專題 (52–54)" }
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
        const dotCls = role === "bebras" ? "quiz" : role === "demo" ? "project" : role === "concept" ? "student" : "";
        html += `<button type="button" class="nav-item" data-nav-slide="${idx}" data-role="${role}">
          <span class="nav-num">${String(idx + 1).padStart(2, "0")}</span>
          <span>${escapeHtml((s.dataset.title || "").replace(/^\d+\s*/, ""))}</span>
          <span class="nav-role-dot ${dotCls}"></span>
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
        const show = activeFilter === "all"
          || (activeFilter === "concept" && (r === "concept" || r === "teach"))
          || (activeFilter === "bebras" && (r === "bebras" || r === "demo"));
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
    document.getElementById("hud-xp").textContent = state.xp;
    document.getElementById("sidebar-progress-text").textContent = `${currentSlide + 1} / ${TOTAL}`;
    document.getElementById("sidebar-progress-fill").style.width = `${Math.round(((currentSlide + 1) / TOTAL) * 100)}%`;
  }

  function goToSlide(idx) {
    const safe = Math.max(0, Math.min(TOTAL - 1, idx));
    currentSlide = safe;
    state.lastSlide = safe; saveState();
    slides.forEach((s, i) => s.classList.toggle("active", i === safe));
    document.querySelectorAll(".nav-item").forEach((b) => {
      const hit = Number(b.dataset.navSlide) === safe;
      b.classList.toggle("active", hit);
      if (hit) b.scrollIntoView({ block: "nearest" });
    });
    document.getElementById("slide-counter").textContent = `第 ${safe + 1} / ${TOTAL} 頁`;
    document.getElementById("hud-counter").textContent = `${safe + 1} / ${TOTAL}`;
    document.getElementById("prev-slide-btn").disabled = safe === 0;
    document.getElementById("next-slide-btn").disabled = safe === TOTAL - 1;
    document.getElementById("hud-prev-btn").disabled = safe === 0;
    document.getElementById("hud-next-btn").disabled = safe === TOTAL - 1;
    if (safe === TOTAL - 1) syncCompareBefore();
    updateHUD();
    window.scrollTo({ top: 0, behavior: "instant" });
    setTimeout(refreshVisibleEditors, 30);
  }

  document.getElementById("prev-slide-btn").addEventListener("click", () => goToSlide(currentSlide - 1));
  document.getElementById("next-slide-btn").addEventListener("click", () => goToSlide(currentSlide + 1));
  document.getElementById("hud-prev-btn").addEventListener("click", () => goToSlide(currentSlide - 1));
  document.getElementById("hud-next-btn").addEventListener("click", () => goToSlide(currentSlide + 1));
  document.getElementById("sidebar-toggle").addEventListener("click", () => document.getElementById("course-sidebar").classList.toggle("open"));

  /* ===== Zero-Scroll Fullscreen Projection Mode (F / Esc) ===== */
  function togglePresentMode(force) {
    const want = typeof force === "boolean" ? force : !document.body.classList.contains("present-mode");
    document.body.classList.toggle("present-mode", want);
    document.getElementById("present-toggle").classList.toggle("active", want);
    if (want) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(refreshVisibleEditors, 80);
  }
  document.getElementById("present-toggle").addEventListener("click", () => togglePresentMode());
  document.getElementById("hud-exit-btn").addEventListener("click", () => togglePresentMode(false));
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && document.body.classList.contains("present-mode")) {
      document.body.classList.remove("present-mode");
      document.getElementById("present-toggle").classList.remove("active");
    }
    setTimeout(refreshVisibleEditors, 80);
  });
  window.addEventListener("resize", () => setTimeout(refreshVisibleEditors, 50));

  document.getElementById("teacher-toggle").addEventListener("click", (e) => {
    document.body.classList.toggle("teacher-mode");
    e.currentTarget.classList.toggle("active", document.body.classList.contains("teacher-mode"));
  });

  document.addEventListener("keydown", (e) => {
    const active = document.activeElement;
    const tag = active ? active.tagName : "";
    const inEditor = tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || (active && active.closest && active.closest(".CodeMirror"));
    if (e.key === "Escape" && document.body.classList.contains("present-mode")) { togglePresentMode(false); return; }
    if (inEditor) return;
    if (e.key === "ArrowRight") goToSlide(currentSlide + 1);
    else if (e.key === "ArrowLeft") goToSlide(currentSlide - 1);
    else if (e.key === "f" || e.key === "F") { e.preventDefault(); togglePresentMode(); }
  });

  /* ===== Shared Visual Bar & Scatter Renderers ===== */
  function renderBarsHTML(title, items) {
    const grads = ["linear-gradient(90deg,#ff7a59,#f43f8e)", "linear-gradient(90deg,#0ea5e9,#10b981)", "linear-gradient(90deg,#8b5cf6,#ec4899)", "linear-gradient(90deg,#f59e0b,#f97316)", "linear-gradient(90deg,#06b6d4,#6366f1)"];
    return `<div style="width:100%;">
      <div style="font-size:12.5px;font-weight:800;margin-bottom:8px;">${escapeHtml(title)}</div>
      ${items.map((it, idx) => `<div style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:3px;">
          <span>${escapeHtml(it.label)}</span><span style="font-family:var(--font-mono);color:var(--violet);">${escapeHtml(it.val)}${escapeHtml(it.unit || "")}</span>
        </div>
        <div style="height:10px;border-radius:999px;background:rgba(114,98,148,0.14);overflow:hidden;">
          <div style="height:100%;width:${Math.max(4, Math.min(100, Number(it.pct) || 0))}%;background:${grads[idx % grads.length]};border-radius:999px;"></div>
        </div>
      </div>`).join("")}
    </div>`;
  }

  function renderStarmapSVG(me, songs) {
    const w = 360, h = 210, pad = 28;
    const cols = ["#059669", "#8b5cf6", "#0ea5e9", "#f59e0b", "#e11d74", "#64748b"];
    const toXY = (x, y) => [pad + (Math.max(0, Math.min(10, Number(x) || 0)) / 10) * (w - pad * 2), h - pad - (Math.max(0, Math.min(10, Number(y) || 0)) / 10) * (h - pad * 2)];
    const [mx, my] = toXY(me ? me[0] : 5, me ? me[1] : 5);
    const list = Array.isArray(songs) ? songs : [];
    const topLine = list.length ? (() => {
      const [tx, ty] = toXY(list[0].x, list[0].y);
      return `<line x1="${mx.toFixed(1)}" y1="${my.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#f45d48" stroke-width="2" stroke-dasharray="4 3"/>`;
    })() : "";
    const dots = list.map((s, i) => {
      const [cx, cy] = toXY(s.x, s.y);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${i === 0 ? 7.5 : 5.5}" fill="${cols[i % cols.length]}" opacity="0.9"/><text x="${(cx + 9).toFixed(1)}" y="${(cy + 4).toFixed(1)}" fill="#221f33" font-size="10.5" font-weight="800">${escapeHtml(s.name)}</text>`;
    }).join("");
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;background:#fffaf5;border-radius:11px;border:1px solid var(--line);">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#94a3b8" stroke-width="1.2"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="#94a3b8" stroke-width="1.2"/>
      <text x="${w / 2}" y="${h - 6}" text-anchor="middle" fill="#64748b" font-size="10.5" font-weight="700">節奏速度 (0–10) →</text>
      <text x="12" y="${h / 2}" text-anchor="middle" fill="#64748b" font-size="10.5" font-weight="700" transform="rotate(-90 12 ${h / 2})">能量指數 (0–10) →</text>
      ${topLine}${dots}
      <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="8" fill="#f45d48" stroke="#fff" stroke-width="2.5"/>
      <text x="${(mx + 10).toFixed(1)}" y="${(my - 6).toFixed(1)}" fill="#f45d48" font-size="11" font-weight="900">我的心情</text>
    </svg>`;
  }

  /* ===== SLIDE 02: Python Music Synth ===== */
  document.getElementById("synth-code").value = C.MAGIC_DEMOS.synth.code;
  document.getElementById("synth-reset-btn").addEventListener("click", () => setEditorValue("synth-code", C.MAGIC_DEMOS.synth.code));
  document.getElementById("synth-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("synth-run-btn"), con = document.getElementById("synth-console"), vis = document.getElementById("synth-visual");
    btn.disabled = true; btn.textContent = "演奏中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("synth-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error; }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__DEMO_SYNTH__")) playSynthNotes(JSON.parse(l.slice("__DEMO_SYNTH__".length)), vis);
          else clean.push(l);
        });
        con.textContent = clean.join("\n") || "> 演奏成功！";
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行並播放旋律"; }
  });

  /* ===== SLIDE 03: 3 Visual Magic Toys ===== */
  const PIXEL_PALETTE = ["#2d2a42", "#38bdf8", "#fbbf24", "#fb7185", "#a78bfa", "#34d399"];
  let curMagic = "art";
  function loadMagic(key) {
    curMagic = key;
    document.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.magic === key));
    setEditorValue("magic-code", C.MAGIC_DEMOS[key].code);
    document.getElementById("magic-visual").innerHTML = `<span style="color:var(--muted);text-align:center;">按下左側「執行看即時畫面」看 ${escapeHtml(C.MAGIC_DEMOS[key].title)}！</span>`;
  }
  document.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadMagic(b.dataset.magic)));
  document.getElementById("magic-reset-btn").addEventListener("click", () => loadMagic(curMagic));
  document.getElementById("magic-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("magic-run-btn"), con = document.getElementById("magic-console"), vis = document.getElementById("magic-visual");
    btn.disabled = true; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("magic-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error; }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__DEMO_ART__")) {
            const segs = JSON.parse(l.slice("__DEMO_ART__".length));
            const lines = (Array.isArray(segs) ? segs : []).map((s) => `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${escapeHtml(s.color || "#f45d48")}" stroke-width="2.2" stroke-linecap="round" opacity="0.92"/>`).join("");
            vis.innerHTML = `<svg viewBox="0 0 320 240" style="width:100%;max-width:340px;height:240px;margin:0 auto;background:#201e30;border-radius:14px;">${lines}</svg>`;
          } else if (l.startsWith("__DEMO_PIXEL__")) {
            const grid = JSON.parse(l.slice("__DEMO_PIXEL__".length));
            const cols = grid[0] ? grid[0].length : 9;
            vis.innerHTML = `<div class="pixel-grid" style="grid-template-columns:repeat(${cols},22px);">${grid.map((row) => row.map((v) => `<div class="pixel-cell" style="background:${PIXEL_PALETTE[Number(v) % PIXEL_PALETTE.length] || "#2d2a42"};"></div>`).join("")).join("")}</div>`;
          } else if (l.startsWith("__DEMO_PWD__")) {
            const d = JSON.parse(l.slice("__DEMO_PWD__".length));
            const col = d.score >= 80 ? "#059669" : d.score >= 50 ? "#d97706" : "#e11d74";
            vis.innerHTML = `<div style="width:100%;text-align:center;"><div style="font-size:12px;color:var(--muted);font-weight:800;">GPU 暴力破解估計</div><div style="font-family:var(--font-display);font-size:28px;font-weight:900;color:${col};margin:6px 0;">${escapeHtml(d.label)}</div><div style="height:10px;border-radius:999px;background:rgba(114,98,148,0.15);overflow:hidden;margin:8px 0;"><div style="height:100%;width:${d.score}%;background:${col};"></div></div><div style="font-size:12.5px;color:var(--ink-secondary);">字元池 ${d.pool} · 長度 ${d.len} · 分數 ${d.score}/100</div></div>`;
          } else clean.push(l);
        });
        con.textContent = clean.join("\n") || "> 完成";
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; }
  });
  loadMagic("art");

  /* ===== SLIDE 05: Yann LeCun Jevons Paradox ===== */
  const jevSlider = document.getElementById("jev-slider");
  function updateJevons() {
    const k = Number(jevSlider.value);
    document.getElementById("jev-val").textContent = k;
    const costPct = Math.round(100 / k);
    const projectsPct = Math.min(100, Math.round(18 + k * 8.2));
    const archPct = Math.min(100, Math.round(25 + k * 7.5));
    document.getElementById("jev-visual").innerHTML = renderBarsHTML("效率上升後，世界發生的變化：", [
      { label: "單一程式開發成本（大幅下降）", val: costPct, unit: "%", pct: costPct },
      { label: "人們想做的軟體與點子總量（爆發）", val: k * 3, unit: "x", pct: projectsPct },
      { label: "懂系統架構與驗證人才的價值", val: archPct, unit: "分", pct: archPct }
    ]);
    document.getElementById("jev-msg").textContent = k >= 6
      ? `效率提升 ${k} 倍：過去只有大團隊做得到的點子，現在高中生 1 個人就能實現——懂架構與問題定義的人反而更搶手！`
      : `效率提升 ${k} 倍：試著把滑桿拉到 8～10 倍，看傑文斯悖論如何讓總需求逆勢大爆發！`;
  }
  jevSlider.addEventListener("input", updateJevons);
  updateJevons();

  /* ===== SLIDE 06: CMU Cards & Multiplier ===== */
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

  /* ===== SLIDE 08: Knuth 5 Properties Checker ===== */
  const KNUTH_CASES = [
    "違反「有限性（Finiteness）」！演算法必須在有限步驟內結束並交出答案；永遠不停的迴圈會讓程式凍結當機。",
    "違反「明確性（Definiteness）」！『隨便算一算』對人已經很模糊，電腦根本不知道要做加法、減法還是乘法！",
    "違反「有效性（Effectiveness）」！演算法的每一步都必須是可行且能用基本運算完成的，不能要求電腦做不存在的魔法。"
  ];
  function showKnuth(i) {
    document.querySelectorAll("#knuth-tabs .pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
    document.getElementById("knuth-explain").textContent = KNUTH_CASES[i];
  }
  document.querySelectorAll("#knuth-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => showKnuth(Number(b.dataset.kn))));
  showKnuth(0);

  /* ===== SLIDE 09: Interactive Flowchart Switcher ===== */
  function showFlowchart(mode) {
    document.querySelectorAll("#fc-demo-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.fc === mode));
    const el = document.getElementById("fc-demo-svg");
    if (mode === "bag") {
      el.innerHTML = `<svg viewBox="0 0 400 220" style="width:100%;max-height:220px;">
        <rect x="135" y="6" width="110" height="28" rx="14" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/><text x="190" y="24" text-anchor="middle" font-size="12" font-weight="800" fill="#f45d48">開始</text>
        <line x1="190" y1="34" x2="190" y2="52" stroke="#64748b" stroke-width="2"/>
        <polygon points="190,52 268,82 190,112 112,82" fill="#f2ecfe" stroke="#7c3aed" stroke-width="2"/><text x="190" y="86" text-anchor="middle" font-size="11.5" font-weight="800" fill="#221f33">明天要上學？</text>
        <line x1="268" y1="82" x2="306" y2="82" stroke="#f45d48" stroke-width="2"/><text x="285" y="76" font-size="10.5" font-weight="800" fill="#f45d48">否</text>
        <rect x="306" y="68" width="84" height="28" rx="12" fill="#fff" stroke="#f45d48" stroke-width="1.8"/><text x="348" y="86" text-anchor="middle" font-size="11" font-weight="800">休息待機</text>
        <line x1="190" y1="112" x2="190" y2="128" stroke="#059669" stroke-width="2"/><text x="200" y="124" font-size="10.5" font-weight="800" fill="#059669">是</text>
        <polygon points="190,128 268,156 190,184 112,156" fill="#e8f6fe" stroke="#0284c7" stroke-width="2"/><text x="190" y="160" text-anchor="middle" font-size="11" font-weight="800" fill="#221f33">要帶便當？</text>
        <line x1="268" y1="156" x2="306" y2="156" stroke="#0284c7" stroke-width="2"/><text x="285" y="150" font-size="10.5" font-weight="800" fill="#0284c7">否</text>
        <rect x="306" y="142" width="84" height="28" rx="12" fill="#fff" stroke="#0284c7" stroke-width="1.8"/><text x="348" y="160" text-anchor="middle" font-size="11" font-weight="800">只收書包</text>
        <line x1="190" y1="184" x2="190" y2="194" stroke="#059669" stroke-width="2"/>
        <rect x="115" y="194" width="150" height="24" rx="12" fill="#e6f9f1" stroke="#059669" stroke-width="2"/><text x="190" y="210" text-anchor="middle" font-size="11" font-weight="800" fill="#059669">準備書包與便當</text>
      </svg>`;
    } else {
      el.innerHTML = `<svg viewBox="0 0 400 220" style="width:100%;max-height:220px;">
        <rect x="95" y="8" width="150" height="36" rx="14" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/>
        <text x="170" y="24" text-anchor="middle" font-size="11" font-weight="800" fill="#221f33">開始：次數 = 0</text>
        <text x="170" y="39" text-anchor="middle" font-size="11" font-weight="800" fill="#221f33">總和 = 0</text>
        <line x1="170" y1="44" x2="170" y2="66" stroke="#64748b" stroke-width="2"/>
        <polygon points="170,66 245,98 170,130 95,98" fill="#f2ecfe" stroke="#7c3aed" stroke-width="2"/><text x="170" y="102" text-anchor="middle" font-size="12" font-weight="800" fill="#221f33">次數 == 10？</text>
        <line x1="245" y1="98" x2="290" y2="98" stroke="#059669" stroke-width="2"/><text x="266" y="92" font-size="11" font-weight="800" fill="#059669">是</text>
        <rect x="290" y="80" width="98" height="36" rx="14" fill="#e6f9f1" stroke="#059669" stroke-width="2"/><text x="339" y="102" text-anchor="middle" font-size="11.5" font-weight="800" fill="#059669">答案 = 總和</text>
        <line x1="170" y1="130" x2="170" y2="152" stroke="#f45d48" stroke-width="2"/><text x="180" y="145" font-size="11" font-weight="800" fill="#f45d48">否</text>
        <rect x="86" y="152" width="168" height="46" rx="8" fill="#e8f6fe" stroke="#0284c7" stroke-width="2"/>
        <text x="170" y="172" text-anchor="middle" font-size="11.5" font-weight="800" fill="#221f33">總和 = 總和 + 5</text>
        <text x="170" y="189" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0284c7">次數 = 次數 + 1</text>
        <path d="M 86 175 L 42 175 L 42 98 L 95 98" fill="none" stroke="#f45d48" stroke-width="2.2" stroke-dasharray="4 3"/>
        <text x="34" y="140" font-size="10.5" font-weight="800" fill="#f45d48" transform="rotate(-90 34 140)">回到菱形再問</text>
      </svg>`;
    }
  }
  document.querySelectorAll("#fc-demo-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => showFlowchart(b.dataset.fc)));
  showFlowchart("bag");

  /* ===== SLIDE 13: Variable Assignment Overwrite Animator ===== */
  const ASSIGN_STEPS = [
    { code: "hp = 3", boxes: [{ name: "hp", val: "3", old: "（新建立）" }], note: "打開名為 hp 的盒子，放入數字 3。" },
    { code: "hp = hp - 1", boxes: [{ name: "hp", val: "2", old: "原本是 3 → 算完 3-1 覆蓋成 2！" }], note: "記住！等號右邊讀「舊值 3」，減 1 得到 2，再寫回左邊的 hp！" },
    { code: "num = 7\nnum = 15\nnum = 8", boxes: [{ name: "num", val: "8", old: "7 和 15 都被覆蓋掉了！" }], note: "同一時間一個變數只保留「最後一次設值」的結果（8）！" },
    { code: "score = 100\nscore = score + 50", boxes: [{ name: "score", val: "150", old: "100 + 50 → 150" }], note: "這就是遊戲裡「擊敗敵人加 50 分」的標準寫法（也可簡寫成 score += 50）！" }
  ];
  function showAssignStep(i) {
    document.querySelectorAll("#assign-step-btns .pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
    const s = ASSIGN_STEPS[i];
    document.getElementById("assign-box-view").innerHTML = `<div style="width:100%;">
      ${HL.renderCodeWithLines(s.code)}
      <div class="trace-vars" style="margin-top:10px;">
        ${s.boxes.map((b) => `<div class="var-chip" style="font-size:15px;"><span>${b.name} =</span>${b.val} <small style="color:var(--muted);font-family:var(--font-sans);margin-left:6px;">${b.old}</small></div>`).join("")}
      </div>
      <p style="margin:6px 0 0;font-weight:800;color:var(--ink);">${s.note}</p>
    </div>`;
  }
  document.querySelectorAll("#assign-step-btns .pill-btn").forEach((b) => b.addEventListener("click", () => showAssignStep(Number(b.dataset.as))));
  showAssignStep(0);

  /* ===== SLIDE 14: Type Collider ===== */
  const colTabs = document.getElementById("collider-tabs");
  colTabs.innerHTML = C.COLLIDER_PRESETS.map((p, idx) => `<button type="button" class="pill-btn ${idx === 0 ? "active" : ""}" data-ci="${idx}">${p.label}</button>`).join("");
  function showCollider(i) {
    const p = C.COLLIDER_PRESETS[i];
    colTabs.querySelectorAll(".pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
    document.getElementById("col-left").textContent = p.left;
    document.getElementById("col-op").textContent = p.op;
    document.getElementById("col-right").textContent = p.right;
    document.getElementById("col-out").textContent = p.out;
    document.getElementById("col-out").style.color = p.ok ? "#7de8d0" : "#ff9ec7";
    document.getElementById("col-explain").textContent = p.explain;
  }
  colTabs.querySelectorAll(".pill-btn").forEach((b) => b.addEventListener("click", () => showCollider(Number(b.dataset.ci))));
  showCollider(0);

  /* ===== SLIDE 20: Boolean Switch ===== */
  let bSunny = true, bTicket = true;
  function updateBool() {
    const sb = document.getElementById("bool-sunny-btn"), tb = document.getElementById("bool-ticket-btn");
    sb.textContent = `sunny = ${bSunny ? "True" : "False"}`; sb.className = `btn ${bSunny ? "btn-mint" : ""}`;
    tb.textContent = `has_ticket = ${bTicket ? "True" : "False"}`; tb.className = `btn ${bTicket ? "btn-mint" : ""}`;
    const setLamp = (id, v) => { const e = document.getElementById(id); e.className = `switch-lamp ${v ? "on" : "off"}`; e.lastElementChild.textContent = v ? "True" : "False"; };
    setLamp("lamp-and", bSunny && bTicket); setLamp("lamp-or", bSunny || bTicket); setLamp("lamp-not", !bSunny);
  }
  document.getElementById("bool-sunny-btn").addEventListener("click", () => { bSunny = !bSunny; updateBool(); });
  document.getElementById("bool-ticket-btn").addEventListener("click", () => { bTicket = !bTicket; updateBool(); });
  updateBool();

  /* ===== SLIDE 21: Interactive Truth Table Lab ===== */
  function renderTruthTable(mode) {
    document.querySelectorAll("#tt-mode-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.tt === mode));
    const mount = document.getElementById("tt-table-mount");
    const ins = document.getElementById("tt-insight");
    if (mode === "or2" || mode === "and2") {
      const isOr = mode === "or2";
      const rows = [[true, true], [true, false], [false, true], [false, false]];
      mount.innerHTML = `<table class="tt-table"><thead><tr><th>吃漢堡</th><th>吃水果</th><th>漢堡 ${isOr ? "OR" : "AND"} 水果</th></tr></thead><tbody>
        ${rows.map(([a, b]) => {
          const r = isOr ? (a || b) : (a && b);
          return `<tr><td class="${a ? "tt-true" : "tt-false"}">${a ? "真 True" : "假 False"}</td><td class="${b ? "tt-true" : "tt-false"}">${b ? "真 True" : "假 False"}</td><td class="${r ? "tt-true" : "tt-false"}">${r ? "真 True" : "假 False"}</td></tr>`;
        }).join("")}</tbody></table>`;
      ins.textContent = isOr
        ? "OR（或）口訣：4 種情況裡有 3 種為真，只有在「兩個通通是假」時整句才是 False！"
        : "AND（且）口訣：4 種情況裡只有在「兩個通通是真」時才是 True，只要有一個假就變 False！";
    } else {
      const isOr = mode === "or3";
      const labels = isOr ? ["愛藍", "愛黃", "愛紅"] : ["高一", "女生", "愛上學"];
      const rows = [];
      for (let i = 0; i < 8; i++) rows.push([!(i & 4), !(i & 2), !(i & 1)]);
      mount.innerHTML = `<table class="tt-table"><thead><tr><th>#</th><th>${labels[0]}</th><th>${labels[1]}</th><th>${labels[2]}</th><th>整體 ${isOr ? "OR" : "AND"}</th></tr></thead><tbody>
        ${rows.map(([a, b, c], idx) => {
          const r = isOr ? (a || b || c) : (a && b && c);
          return `<tr><td>${idx + 1}</td><td class="${a ? "tt-true" : "tt-false"}">${a ? "T" : "F"}</td><td class="${b ? "tt-true" : "tt-false"}">${b ? "T" : "F"}</td><td class="${c ? "tt-true" : "tt-false"}">${c ? "T" : "F"}</td><td class="${r ? "tt-true" : "tt-false"}">${r ? "真 True" : "假 False"}</td></tr>`;
        }).join("")}</tbody></table>`;
      ins.textContent = isOr
        ? "3 條件有 2×2×2 = 8 種組合！用 OR 串接，8 種裡高達 7 種是 True，唯一 False 只有第 8 列（三者全假）！"
        : "3 條件用 AND 串接最嚴格：8 種組合裡只有第 1 列（三者全真）才是 True，其餘 7 列全部 False！";
    }
  }
  document.querySelectorAll("#tt-mode-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => renderTruthTable(b.dataset.tt)));
  renderTruthTable("or2");

  /* ===== SLIDE 22: Conditional Flowchart Slider ===== */
  let flowGood = false, flowAmt = 3500;
  function renderFlow() {
    document.getElementById("flow-amt-val").textContent = flowAmt.toLocaleString();
    const h1 = flowGood ? flowAmt >= 3000 : flowAmt >= 1000;
    const h2 = !h1 && (flowGood ? flowAmt >= 1000 : flowAmt >= 3000);
    const h3 = !h1 && !h2;
    const badHit = !flowGood && flowAmt >= 3000;
    document.getElementById("flow-svg-stage").innerHTML = `<svg viewBox="0 0 420 156" style="width:100%;max-height:156px;">
      <rect x="125" y="8" width="170" height="26" rx="8" fill="#fff" stroke="#f45d48" stroke-width="1.5"/><text x="210" y="25" text-anchor="middle" fill="#221f33" font-size="12" font-weight="800">amount = ${flowAmt}</text>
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
    note.textContent = badHit ? `沉默 Bug！買 ${flowAmt.toLocaleString()} 元被第一關 >= 1000 提前截走，只拿到 9 折！` : (h1 ? (flowGood ? "正確命中 75 折！" : "命中 9 折。") : h2 ? "命中 9 折！" : "原價結帳。");
  }
  document.getElementById("flow-amt-slider").addEventListener("input", (e) => { flowAmt = Number(e.target.value); renderFlow(); });
  document.getElementById("flow-bad-btn").addEventListener("click", () => { flowGood = false; renderFlow(); });
  document.getElementById("flow-good-btn").addEventListener("click", () => { flowGood = true; renderFlow(); });
  renderFlow();

  /* ===== SLIDE 28: Interactive range() Generator ===== */
  function updateRangeToy() {
    const st = Number(document.getElementById("rng-start").value), sp = Number(document.getElementById("rng-stop").value), step = Number(document.getElementById("rng-step").value);
    document.getElementById("rng-start-val").textContent = st;
    document.getElementById("rng-stop-val").textContent = sp;
    document.getElementById("rng-step-val").textContent = step;
    document.getElementById("rng-code-preview").textContent = `for i in range(${st}, ${sp}, ${step}):`;
    const nums = [];
    for (let v = st; v < sp; v += step) nums.push(v);
    document.getElementById("rng-bubbles").innerHTML = nums.length
      ? nums.map((n) => `<div class="array-cell active" style="flex:0 0 54px;"><div class="array-val">${n}</div></div>`).join("")
      : `<div style="color:var(--coral);font-weight:800;">起點 >= 終點，空序列不會執行！</div>`;
  }
  ["rng-start", "rng-stop", "rng-step"].forEach((id) => document.getElementById(id).addEventListener("input", updateRangeToy));
  updateRangeToy();

  /* ===== SLIDE 30: Nested Loop Painter + 2D Physics Gravity Engine ===== */
  function renderNested(mode) {
    document.querySelectorAll("#nest-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.nest === mode));
    let html = "";
    if (mode === "mul") {
      html = `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;width:100%;">`;
      for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) {
        html += `<div style="padding:6px 2px;border-radius:7px;background:${(i + j) % 2 ? "#fff4ec" : "#f2ecfe"};text-align:center;font-family:var(--font-mono);font-size:11.5px;font-weight:800;">${i}×${j}=${i * j}</div>`;
      }
      html += `</div>`;
    } else if (mode === "tri") {
      html = `<div style="font-family:var(--font-mono);font-size:19px;line-height:1.48;color:var(--coral);font-weight:900;">`;
      for (let i = 1; i <= 5; i++) html += `<div><span style="font-size:11px;color:var(--muted);margin-right:10px;">i=${i}</span>${"* ".repeat(i)}</div>`;
      html += `</div>`;
    } else {
      html = `<div style="display:grid;grid-template-columns:repeat(5,32px);gap:5px;">`;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        html += `<div style="width:32px;height:32px;border-radius:7px;background:${(i + j) % 2 === 0 ? "#f45d48" : "#0ea5e9"};color:#fff;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:10px;font-weight:800;">${i},${j}</div>`;
      }
      html += `</div>`;
    }
    document.getElementById("nest-grid-view").innerHTML = html;
  }
  document.querySelectorAll("#nest-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => renderNested(b.dataset.nest)));
  renderNested("mul");

  function renderPhysics() {
    const vx = Number(document.getElementById("phys-vx").value);
    let vy = Number(document.getElementById("phys-vy").value);
    const g = Number(document.getElementById("phys-g").value);
    document.getElementById("phys-vx-val").textContent = vx;
    document.getElementById("phys-vy-val").textContent = vy;
    document.getElementById("phys-g-val").textContent = g.toFixed(1);
    const pts = []; let x = 0, y = 0;
    for (let t = 0; t < 24 && y >= 0; t++) {
      pts.push({ t, x, y });
      x += vx; y += vy; vy -= g;
    }
    const maxX = Math.max(100, ...pts.map((p) => p.x)), maxY = Math.max(60, ...pts.map((p) => p.y));
    const W = 360, H = 148, pad = 22;
    const toSvg = (p) => [pad + (p.x / maxX) * (W - pad * 2), H - pad - (p.y / maxY) * (H - pad * 2)];
    const poly = pts.map((p) => toSvg(p).map((n) => n.toFixed(1)).join(",")).join(" ");
    const dots = pts.map((p, i) => {
      const [cx, cy] = toSvg(p);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${i === 0 ? 5.5 : 4}" fill="${i === 0 ? "#059669" : "#f45d48"}"/>`;
    }).join("");
    document.getElementById("phys-svg").innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-height:148px;background:#fff;border-radius:10px;">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="#94a3b8" stroke-width="1.4"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${H - pad}" stroke="#94a3b8" stroke-width="1.4"/>
      <polyline points="${poly}" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="4 3"/>
      ${dots}
      <text x="${W - 88}" y="20" font-size="10.5" font-weight="800" fill="#7c3aed">飛越 ${pts.length} 幀 · 最高 ${Math.round(maxY)}</text>
    </svg>`;
  }
  ["phys-vx", "phys-vy", "phys-g"].forEach((id) => document.getElementById(id).addEventListener("input", renderPhysics));
  renderPhysics();

  /* ===== SLIDE 34–36: List Indexer, Slicing Blade & 2D Matrix Explorer ===== */
  const SONGS = ["七里香", "Super Shy", "Cruel Summer", "晴天", "Idol"];
  const idxStrip = document.getElementById("index-strip");
  idxStrip.innerHTML = SONGS.map((s, i) => `<button type="button" class="array-cell" data-ii="${i}" style="cursor:pointer;"><div class="array-idx">[${i}] / [${i - SONGS.length}]</div><div class="array-val" style="font-size:13.5px;">${s}</div></button>`).join("");
  idxStrip.querySelectorAll(".array-cell").forEach((cell) => cell.addEventListener("click", () => {
    const i = Number(cell.dataset.ii);
    idxStrip.querySelectorAll(".array-cell").forEach((c, idx) => c.classList.toggle("active", idx === i));
    document.getElementById("index-readout").textContent = `songs[${i}] == songs[${i - SONGS.length}] == "${SONGS[i]}"（Scratch 第 ${i + 1} 項 ＝ Python 索引 ${i}！）`;
  }));

  const SLICE_ARR = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const SLICE_MODES = [
    { expr: "lst[0:4]", idxs: [0, 1, 2, 3], desc: "從索引 0 切到索引 3（終點 4 不包含）→ [10, 20, 30, 40]" },
    { expr: "lst[2:7]", idxs: [2, 3, 4, 5, 6], desc: "切出中段索引 2～6 → [30, 40, 50, 60, 70]" },
    { expr: "lst[::2]", idxs: [0, 2, 4, 6, 8], desc: "步長 2 代表每 2 格取 1 個 → [10, 30, 50, 70, 90]" },
    { expr: "lst[-3:]", idxs: [7, 8, 9], desc: "從倒數第 3 個切到最結尾 → [80, 90, 100]" },
    { expr: "lst[::-1]", idxs: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0], desc: "步長 -1 一行反轉整條清單（連字串判斷迴文 s == s[::-1] 也靠這招！）" }
  ];
  function renderSlice(mi) {
    const m = SLICE_MODES[mi];
    document.querySelectorAll("#slice-presets .pill-btn").forEach((b, i) => b.classList.toggle("active", i === mi));
    const hitSet = new Set(m.idxs);
    document.getElementById("slice-strip").innerHTML = SLICE_ARR.map((v, i) => `<div class="array-cell ${hitSet.has(i) ? "active" : ""}" style="flex:1 1 54px;opacity:${hitSet.has(i) ? 1 : 0.4};"><div class="array-idx">[${i}]</div><div class="array-val">${v}</div></div>`).join("");
    document.getElementById("slice-expr").textContent = `${m.expr}  →  ${JSON.stringify(m.idxs.map((i) => SLICE_ARR[i]))}`;
    document.getElementById("slice-explain").textContent = m.desc;
  }
  document.querySelectorAll("#slice-presets .pill-btn").forEach((b) => b.addEventListener("click", () => renderSlice(Number(b.dataset.sl))));
  renderSlice(0);

  const MAT2D = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  let matR = 1, matC = 2;
  function renderMat2D() {
    const g = document.getElementById("mat2d-grid");
    let html = `<div style="font-size:11px;font-weight:800;color:var(--muted);padding-top:8px;text-align:center;">r \\ c</div>`;
    for (let c = 0; c < 3; c++) html += `<div style="font-size:11.5px;font-weight:800;color:var(--violet);padding-top:8px;text-align:center;">col ${c}</div>`;
    for (let r = 0; r < 3; r++) {
      html += `<div style="font-size:11.5px;font-weight:800;color:var(--coral);padding-top:10px;text-align:center;">row ${r}</div>`;
      for (let c = 0; c < 3; c++) {
        const cls = (r === matR && c === matC) ? "picked" : (r === matR || c === matC) ? "rc-glow" : "";
        html += `<button type="button" class="mat-cell ${cls}" data-r="${r}" data-c="${c}">${MAT2D[r][c]}</button>`;
      }
    }
    g.innerHTML = html;
    document.getElementById("mat2d-readout").textContent = `arr[${matR}][${matC}] == ${MAT2D[matR][matC]}  （第 ${matR} 列、第 ${matC} 欄）`;
    g.querySelectorAll(".mat-cell").forEach((btn) => btn.addEventListener("click", () => {
      matR = Number(btn.dataset.r); matC = Number(btn.dataset.c); renderMat2D();
    }));
  }
  renderMat2D();

  /* ===== SLIDE 37: Loop Data-Cleaning Stepper ===== */
  const STEP_DATA = [320, -150, 680, 120, 950];
  let stIdx = -1, stTotal = 0, stBig = 0, stMax = null, stTimer = null;
  function renderStepper() {
    document.getElementById("stepper-strip").innerHTML = STEP_DATA.map((v, i) => {
      let cls = "";
      if (i === stIdx) cls = v <= 0 ? "invalid" : "active";
      else if (i < stIdx) cls = v <= 0 ? "invalid" : "done";
      return `<div class="array-cell ${cls}" style="flex:1 1 56px;"><div class="array-idx">[${i}]</div><div class="array-val" style="font-size:14px;">${v}</div></div>`;
    }).join("");
    document.getElementById("st-total").textContent = stTotal;
    document.getElementById("st-big").textContent = stBig;
    document.getElementById("st-max").textContent = stMax === null ? "—" : stMax;
  }
  function stepOnce() {
    if (stIdx >= STEP_DATA.length - 1) { clearInterval(stTimer); stTimer = null; document.getElementById("st-log").textContent = `掃描完成！總計 ${stTotal}、大額 ${stBig} 筆、最高 ${stMax}。`; return; }
    stIdx += 1; const v = STEP_DATA[stIdx];
    if (v <= 0) document.getElementById("st-log").textContent = `第 ${stIdx + 1} 輪：讀到 ${v} <= 0 → 跳過異常髒資料！`;
    else { stTotal += v; if (v >= 500) stBig += 1; if (stMax === null || v > stMax) stMax = v; document.getElementById("st-log").textContent = `第 ${stIdx + 1} 輪：合法 ${v} → 累計 ${stTotal}${v >= 500 ? "（大額+1）" : ""}。`; }
    renderStepper();
  }
  function resetStepper() { clearInterval(stTimer); stTimer = null; stIdx = -1; stTotal = 0; stBig = 0; stMax = null; document.getElementById("st-log").textContent = "點擊「下一步」觀察電腦每輪如何跳過異常負數！"; renderStepper(); }
  document.getElementById("st-next-btn").addEventListener("click", stepOnce);
  document.getElementById("st-reset-btn").addEventListener("click", resetStepper);
  document.getElementById("st-auto-btn").addEventListener("click", () => { if (stIdx >= STEP_DATA.length - 1) resetStepper(); clearInterval(stTimer); stTimer = setInterval(stepOnce, 750); });
  resetStepper();

  /* ===== SLIDE 42: Selection Sort Arena Battle Animator ===== */
  const SEL_INIT = [172, 158, 169, 152, 165, 160];
  let selArr = [...SEL_INIT], selDone = 0;
  function renderSelSort(highlightIdx, logMsg) {
    document.getElementById("sel-sort-stage").innerHTML = selArr.map((v, i) => {
      const h = Math.round(((v - 140) / 38) * 118 + 26);
      const cls = i < selDone ? "sorted" : i === highlightIdx ? "min-pick" : "";
      return `<div class="sort-bar ${cls}" style="height:${h}px;">${v}</div>`;
    }).join("");
    document.getElementById("sel-sort-log").textContent = logMsg;
  }
  document.getElementById("sel-next-btn").addEventListener("click", () => {
    if (selDone >= selArr.length) {
      renderSelSort(-1, "全部 6 位同學依身高由矮到高排好座位了！（選擇排序完成！）");
      return;
    }
    let minIdx = selDone;
    for (let j = selDone + 1; j < selArr.length; j++) if (selArr[j] < selArr[minIdx]) minIdx = j;
    const picked = selArr[minIdx];
    const tmp = selArr[selDone]; selArr[selDone] = selArr[minIdx]; selArr[minIdx] = tmp;
    selDone += 1;
    renderSelSort(selDone - 1, `第 ${selDone} 輪擂台賽：在剩下的人中找到最矮 ${picked} cm，固定至第 ${selDone} 格！`);
  });
  document.getElementById("sel-reset-btn").addEventListener("click", () => {
    selArr = [...SEL_INIT]; selDone = 0;
    renderSelSort(-1, "按「下一輪擂台賽」，親眼看每一輪如何把最矮的同學固定到前面！");
  });
  renderSelSort(-1, "按「下一輪擂台賽」，親眼看每一輪如何把最矮的同學固定到前面！");

  /* ===== SLIDE 44: Anti-Cheat Binary Search Mind Reader ===== */
  let mrLow = 1, mrHigh = 1000, mrStep = 1, mrOver = false;
  function updateMR(msg) {
    const rem = Math.max(0, mrHigh - mrLow + 1);
    const mid = Math.floor((mrLow + mrHigh) / 2);
    document.getElementById("mr-step").textContent = mrStep;
    document.getElementById("mr-guess-num").textContent = rem > 0 ? mid : "BUG!";
    document.getElementById("mr-range-text").textContent = rem > 0 ? `${mrLow} ～ ${mrHigh}` : "空集合（邏輯矛盾！）";
    document.getElementById("mr-rem-text").textContent = rem;
    document.getElementById("mr-bar").style.left = `${((mrLow - 1) / 1000) * 100}%`;
    document.getElementById("mr-bar").style.width = `${(rem / 1000) * 100}%`;
    if (msg) document.getElementById("mr-status").textContent = msg;
    ["mr-bigger-btn", "mr-hit-btn", "mr-smaller-btn"].forEach((id) => { document.getElementById(id).disabled = mrOver; });
  }
  function mrAnswer(dir) {
    if (mrOver) return;
    const mid = Math.floor((mrLow + mrHigh) / 2);
    if (dir === "hit") { mrOver = true; fireConfetti(); updateMR(`第 ${mrStep} 步鎖定 ${mid}！1,000 範圍永遠不超過 10 步！`); return; }
    if (dir === "big") mrLow = mid + 1; else mrHigh = mid - 1;
    if (mrLow > mrHigh) { mrOver = true; updateMR(`抓包說謊！low (${mrLow}) > high (${mrHigh})，區間變空集合，剛剛有人偷改答案！`); return; }
    mrStep += 1; updateMR(`切掉一半！剩下 ${mrHigh - mrLow + 1} 個可能，改猜 ${Math.floor((mrLow + mrHigh) / 2)}。`);
  }
  document.getElementById("mr-bigger-btn").addEventListener("click", () => mrAnswer("big"));
  document.getElementById("mr-smaller-btn").addEventListener("click", () => mrAnswer("small"));
  document.getElementById("mr-hit-btn").addEventListener("click", () => mrAnswer("hit"));
  document.getElementById("mr-reset-btn").addEventListener("click", () => { mrLow = 1; mrHigh = 1000; mrStep = 1; mrOver = false; updateMR("新局開始！心裡想一個 1～1000 的整數，試試能不能騙過電腦！"); });
  updateMR();

  /* ===== 6 Live Code Reading Trace Walkthrough Engines ===== */
  function mountTrace(key) {
    const mount = document.getElementById(`trace-mount-${key}`);
    const data = PB.TRACE_WALKTHROUGHS[key];
    if (!mount || !data) return;
    let stepIdx = 0;
    function draw() {
      const st = data.steps[stepIdx];
      mount.innerHTML = `<div class="trace-panel">
        <div class="trace-code">
          ${data.lines.map((ln, i) => `<div class="trace-line ${i === st.line ? "active" : ""}"><span class="ln">${i + 1}</span><span>${HL.highlightPython(ln)}</span></div>`).join("")}
        </div>
        <div class="w-card violet" style="justify-content:space-between;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="role-chip quiz">追蹤步驟 ${stepIdx + 1} / ${data.steps.length}</span>
              <span style="font-size:11.5px;font-weight:800;color:var(--muted);">目前停在第 ${st.line + 1} 行</span>
            </div>
            <div style="font-size:12px;font-weight:800;color:var(--violet);margin-top:10px;">此刻電腦記憶體裡的值：</div>
            <div class="trace-vars">${Object.entries(st.vars).map(([k, v]) => `<div class="var-chip"><span>${escapeHtml(k)} =</span>${escapeHtml(v)}</div>`).join("")}</div>
            <p style="margin-top:8px;font-size:13.8px;font-weight:800;color:var(--ink);">${escapeHtml(st.note)}</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="tr-prev-${key}" ${stepIdx === 0 ? "disabled" : ""}>← 上一步</button>
            <button type="button" class="btn btn-sm btn-primary" id="tr-next-${key}">${stepIdx === data.steps.length - 1 ? "重頭再看一次" : "下一步追蹤 →"}</button>
          </div>
        </div>
      </div>`;
      document.getElementById(`tr-prev-${key}`).addEventListener("click", () => { if (stepIdx > 0) { stepIdx -= 1; draw(); } });
      document.getElementById(`tr-next-${key}`).addEventListener("click", () => { stepIdx = (stepIdx + 1) % data.steps.length; draw(); });
    }
    draw();
  }
  Object.keys(PB.TRACE_WALKTHROUGHS).forEach(mountTrace);

  /* ===== 7 Real Bebras Classroom Discussion Panels ===== */
  function renderBebrasPanel(mountId, puzzleId) {
    const slot = document.getElementById(mountId);
    const p = PB.BEBRAS_PUZZLES.find((x) => x.id === puzzleId);
    if (!slot || !p) return;
    const solved = !!state.doneBebras[p.id];
    slot.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="role-chip quiz">${escapeHtml(p.ctConcept)}</span>
        <span style="font-size:11.5px;font-weight:800;color:${solved ? "var(--mint)" : "var(--coral)"};">${solved ? "已完成討論" : "難度：" + p.difficulty}</span>
      </div>
      <p style="margin:0;font-size:13.2px;color:var(--ink);font-weight:700;">${escapeHtml(p.story)}</p>
      <div>${p.svg}</div>
      <div style="font-size:13.5px;font-weight:900;color:var(--violet);">${escapeHtml(p.question)}</div>
      <div class="quiz-opts" style="grid-template-columns:repeat(2,minmax(0,1fr));">${p.options.map((o, idx) => `<button type="button" class="quiz-opt ${solved && idx === p.correct ? "correct" : ""}" data-bi="${idx}">${escapeHtml(o)}</button>`).join("")}</div>
      <div class="btn-row" style="margin-top:2px;">
        <button type="button" class="btn btn-sm" data-action="hint">顯示思考提示</button>
        <button type="button" class="btn btn-sm btn-amber" data-action="disc">課堂延伸提問</button>
      </div>
      <div class="drill-hint-box" data-box="hint" hidden><strong>提示：</strong>${escapeHtml(p.hint)}</div>
      <div class="drill-hint-box" data-box="disc" hidden style="background:var(--sky-soft);border-color:var(--sky);"><strong>教師引導延伸討論：</strong><ul style="margin:4px 0 0 18px;padding:0;">${p.discussion.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ul></div>
      <div class="quiz-fb ${solved ? "show ok" : ""}">${solved ? escapeHtml(p.explain) : ""}</div>`;

    slot.querySelector('[data-action="hint"]').addEventListener("click", () => { const b = slot.querySelector('[data-box="hint"]'); b.hidden = !b.hidden; });
    slot.querySelector('[data-action="disc"]').addEventListener("click", () => { const b = slot.querySelector('[data-box="disc"]'); b.hidden = !b.hidden; });
    slot.querySelectorAll(".quiz-opt").forEach((btn) => btn.addEventListener("click", () => {
      const pick = Number(btn.dataset.bi), fb = slot.querySelector(".quiz-fb"), ok = pick === p.correct;
      slot.querySelectorAll(".quiz-opt").forEach((b, i) => { b.classList.remove("wrong", "correct"); if (i === pick && !ok) b.classList.add("wrong"); if (i === p.correct && ok) b.classList.add("correct"); });
      fb.className = `quiz-fb show ${ok ? "ok" : "bad"}`;
      fb.textContent = ok ? p.explain : "這題有藏運算思維陷阱喔！先按「顯示思考提示」再討論看看！";
      if (ok && !state.doneBebras[p.id]) { state.doneBebras[p.id] = true; awardXP(40, `解開 ${p.title}！`, true); }
    }));
  }
  ["b01", "b02", "b03", "b04", "b05"].forEach((id) => renderBebrasPanel(`bebras-mount-${id}`, id));
  renderBebrasPanel("bebras-mount-ch6", "b06");
  document.querySelectorAll("#bebras-ch6-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#bebras-ch6-tabs .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
    renderBebrasPanel("bebras-mount-ch6", b.dataset.b6);
  }));

  /* ===== Pop Quizzes & Bug Detectives ===== */
  function renderQuiz(mountId, qObj) {
    const slot = document.getElementById(mountId);
    if (!slot || !qObj) return;
    const solved = !!state.doneQuizzes[qObj.id];
    slot.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;"><span class="quiz-tag">${escapeHtml(qObj.tag)}</span><span style="font-size:11.5px;font-weight:800;color:${solved ? "var(--mint)" : "var(--muted)"};">${solved ? "已答對" : "+30 XP"}</span></div>
      <div class="quiz-q">${escapeHtml(qObj.q)}</div>
      <div class="quiz-opts">${qObj.options.map((opt, idx) => `<button type="button" class="quiz-opt ${solved && idx === qObj.correct ? "correct" : ""}" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}</button>`).join("")}</div>
      <div class="quiz-fb ${solved ? "show ok" : ""}">${solved ? escapeHtml(qObj.explain) : ""}</div>`;
    slot.querySelectorAll(".quiz-opt").forEach((btn) => btn.addEventListener("click", () => {
      const pick = Number(btn.dataset.qidx), fb = slot.querySelector(".quiz-fb"), ok = pick === qObj.correct;
      slot.querySelectorAll(".quiz-opt").forEach((b, i) => { b.classList.remove("wrong", "correct"); if (i === pick && !ok) b.classList.add("wrong"); if (i === qObj.correct && ok) b.classList.add("correct"); });
      fb.className = `quiz-fb show ${ok ? "ok" : "bad"}`;
      fb.textContent = ok ? qObj.explain : "再仔細想想看喔，提示藏在左邊的觀念裡！";
      if (ok && !state.doneQuizzes[qObj.id]) { state.doneQuizzes[qObj.id] = true; awardXP(30, `${qObj.tag} 答對！`, true); }
    }));
  }
  Object.entries(C.QUIZZES).forEach(([k, q]) => renderQuiz(`quiz-slot-${k}`, q));

  function renderBugDetective(mountId, bugObj) {
    const slot = document.getElementById(mountId);
    if (!slot || !bugObj) return;
    const solved = !!state.doneBugs[bugObj.id];
    slot.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;"><span class="quiz-tag">${escapeHtml(bugObj.tag)}</span><span style="font-size:11.5px;font-weight:800;color:${solved ? "var(--mint)" : "var(--coral)"};">${solved ? "抓包成功" : "點行抓兇手"}</span></div>
      <div class="quiz-q">${escapeHtml(bugObj.prompt)}</div>
      <div class="bug-line-list">${bugObj.lines.map((line, i) => `<button type="button" class="bug-line-btn ${solved && bugObj.bugLines.includes(i) ? "caught" : ""}" data-line="${i}"><span class="ln">${i + 1}</span><span>${HL.highlightPython(line)}</span></button>`).join("")}</div>
      <div class="quiz-fb ${solved ? "show ok" : ""}">${solved ? escapeHtml(bugObj.explain) : ""}</div>`;
    slot.querySelectorAll(".bug-line-btn").forEach((btn) => btn.addEventListener("click", () => {
      const ln = Number(btn.dataset.line), fb = slot.querySelector(".quiz-fb");
      if (bugObj.bugLines.includes(ln)) {
        btn.classList.add("caught"); fb.className = "quiz-fb show ok"; fb.textContent = bugObj.explain;
        if (!state.doneBugs[bugObj.id]) { state.doneBugs[bugObj.id] = true; awardXP(40, "抓出隱藏 Bug 兇手！", true); }
      } else {
        btn.classList.add("miss"); setTimeout(() => btn.classList.remove("miss"), 650);
        fb.className = "quiz-fb show bad"; fb.textContent = `第 ${ln + 1} 行沒有造成這個邏輯漏洞喔，再仔細讀讀條件順序或公式！`;
      }
    }));
  }
  renderBugDetective("bug-detective-s15", C.BUG_DETECTIVES.s15);
  renderBugDetective("bug-detective-s40", C.BUG_DETECTIVES.s40);

  /* ===== Static Syntax-Highlighted Reference Code Blocks ===== */
  document.getElementById("ref-print-code").innerHTML = HL.renderCodeWithLines(`# Note 1 經典 print() 與跳脫字元
print("Hello Python!")
print("Snail is \\"handsome.\\"")

# 用字串乘法畫 3 層星號金字塔
print("  *")
print(" ***")
print("*****")`);

  document.getElementById("ref-bad-naming").innerHTML = HL.renderCodeWithLines(`a = 120
b = 130
if a > b:
    k = a
    a = b
    b = k
print(a, b)`);

  document.getElementById("ref-good-naming").innerHTML = HL.renderCodeWithLines(`first_height = 120
second_height = 130
if first_height > second_height:
    temp = first_height
    first_height = second_height
    second_height = temp
is_god = True   # 布林變數用 is_ 開頭！`);

  document.getElementById("ref-nested-if-code").innerHTML = HL.renderCodeWithLines(`# 洋蔥式巢狀結構（資訊騎士上 Ch3）
if tomorrow_school:
    print("幫主人收書包")
    if need_lunchbox:
        print("明早還要準備便當")
    else:
        print("不用準備便當")
else:
    print("明天放假，休息待機！")`);

  document.getElementById("ref-list-iter-code").innerHTML = HL.renderCodeWithLines(`fruits = ["芒果", "蘋果", "鳳梨"]

# 方法 1：直接取值（最簡潔！）
for f in fruits:
    print("切好裝盤：", f)

# 方法 2：用索引（需要編號或修改清單時）
for i in range(len(fruits)):
    print(f"第 {i} 格：{fruits[i]}")`);

  document.getElementById("ref-func-code").innerHTML = HL.renderCodeWithLines(`# 1. 無參數函式
def draw_square():
    print("畫出一個正方形")

# 2. 查表函式（自變數=站名 → 應變數=時間）
TIMETABLE = {"台北": "13:11", "台中": "14:17", "高雄": "15:25"}
def arrival_time(station):
    return TIMETABLE.get(station, "查無此站")

# 3. 數學公式函式（自由落體速度）
def freefall_speed(t):
    return round(9.8 * t, 1)`);

  document.getElementById("crash-code-view").innerHTML = HL.renderCodeWithLines(C.BUGGY_PLANNER);

  /* ===== SLIDE 26: Milestone A (Decision App + Full Combo Scan) ===== */
  let curS1 = "drink";
  function loadS1(key) {
    curS1 = key;
    document.querySelectorAll("#s1-theme-tabs .pill-btn[data-s1]").forEach((b) => b.classList.toggle("active", b.dataset.s1 === key));
    const p = C.S1_PROJECTS[key];
    setEditorValue("s1-code", p.code);
    document.getElementById("s1-selectors").innerHTML = ["q1", "q2", "q3"].map((qk) => `<div class="form-field" style="margin:0;"><label>${escapeHtml(p[qk].label)}</label><select class="text-input" id="s1-${qk}">${p[qk].opts.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}</select></div>`).join("");
    ["q1", "q2", "q3"].forEach((qk) => document.getElementById(`s1-${qk}`).addEventListener("change", runS1App));
    document.getElementById("s1-prompt-box").hidden = true;
    document.getElementById("s1-scan-out").textContent = "按「全組合掃描」一次跑完所有排列組合，抓出死路！";
  }
  async function runS1App() {
    const q1 = document.getElementById("s1-q1").value, q2 = document.getElementById("s1-q2").value, q3 = document.getElementById("s1-q3").value;
    try {
      const res = await runPythonScript(`${document.getElementById("s1-code").value}\nimport json\nprint("__S1__" + json.dumps(decide_result(${JSON.stringify(q1)}, ${JSON.stringify(q2)}, ${JSON.stringify(q3)}), ensure_ascii=False))`);
      if (res.error) { document.getElementById("s1-scan-out").textContent = res.error; return; }
      const line = res.stdout.trim().split("\n").find((l) => l.startsWith("__S1__"));
      if (line) {
        const card = JSON.parse(line.slice(6));
        document.getElementById("s1-prev-badge").textContent = card.badge || "RESULT";
        document.getElementById("s1-prev-title").textContent = card.title || "";
        document.getElementById("s1-prev-desc").textContent = card.desc || "";
        document.getElementById("s1-prev-tag").textContent = card.tag || "";
      }
    } catch (e) { document.getElementById("s1-scan-out").textContent = e.message; }
  }
  document.querySelectorAll("#s1-theme-tabs .pill-btn[data-s1]").forEach((b) => b.addEventListener("click", () => loadS1(b.dataset.s1)));
  document.getElementById("s1-run-btn").addEventListener("click", runS1App);
  document.getElementById("s1-scan-btn").addEventListener("click", async () => {
    const p = C.S1_PROJECTS[curS1], out = document.getElementById("s1-scan-out");
    out.textContent = "全組合掃描中…";
    try {
      const res = await runPythonScript(`${document.getElementById("s1-code").value}\nimport json\ncounts = {}\ntotal = 0\nfor a in ${JSON.stringify(p.q1.opts)}:\n    for b in ${JSON.stringify(p.q2.opts)}:\n        for c in ${JSON.stringify(p.q3.opts)}:\n            t = decide_result(a, b, c).get("title", "未命名")\n            counts[t] = counts.get(t, 0) + 1\n            total += 1\nprint(f"已掃描全部 {total} 種組合，共觸發 {len(counts)} 種不同結局：")\nfor k, v in counts.items():\n    print(f"  - {k}: {v} 次")`);
      out.textContent = res.error || res.stdout.trim();
      if (!res.error) fireConfetti();
    } catch (e) { out.textContent = e.message; }
  });
  document.getElementById("s1-prompt-btn").addEventListener("click", () => {
    const box = document.getElementById("s1-prompt-box");
    document.getElementById("s1-prompt-text").textContent = `我正在寫「${C.S1_PROJECTS[curS1].name}」Python 函式 decide_result(q1, q2, q3)。\n請幫我保留原本介面，新增 1 個隱藏彩蛋結局，回傳 {"badge","title","desc","tag"}，並條列 2 個可能會把新規則攔截的順序陷阱。`;
    box.hidden = !box.hidden;
  });
  document.getElementById("s1-copy-prompt").addEventListener("click", () => { navigator.clipboard.writeText(document.getElementById("s1-prompt-text").textContent); showToast("已複製擴充 Prompt！"); });
  document.getElementById("s1-export-btn").addEventListener("click", () => downloadText("telearn_decision_app.md", `# Telearn 互動決策 App 報告\n\n## 主題\n${C.S1_PROJECTS[curS1].name}\n\n## Python 程式碼\n\`\`\`python\n${document.getElementById("s1-code").value}\n\`\`\`\n`));
  loadS1("drink");

  /* ===== SLIDE 32: Milestone B (Monte Carlo Lab) ===== */
  let curSim = "monty", guessPct = 50;
  function loadSim(key) {
    curSim = key;
    document.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.sim === key));
    setEditorValue("sim-code", C.SIMULATIONS[key].code);
    document.getElementById("sim-prompt-box").hidden = true;
  }
  document.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadSim(b.dataset.sim)));
  document.getElementById("guess-slider").addEventListener("input", (e) => { guessPct = Number(e.target.value); document.getElementById("guess-val").textContent = `${guessPct}%`; });
  document.getElementById("lock-guess-btn").addEventListener("click", () => showToast(`已鎖定全班直覺押注 ${guessPct}%！`));
  document.getElementById("sim-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("sim-run-btn"), con = document.getElementById("sim-console"), chart = document.getElementById("sim-chart-stage");
    btn.disabled = true; btn.textContent = "模擬中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("sim-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error; }
      else {
        const clean = []; let mainV = null, altV = null;
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__SIM_RESULT__:")) { const p = l.split(":"); mainV = Number(p[1]); altV = Number(p[2]); }
          else clean.push(l);
        });
        con.textContent = clean.join("\n");
        if (mainV !== null) {
          const s = C.SIMULATIONS[curSim];
          chart.innerHTML = renderBarsHTML(`${s.title}（差值 ${Math.abs(mainV - guessPct).toFixed(1)}%）`, [
            { label: "全班直覺押注", val: guessPct, unit: "%", pct: guessPct },
            { label: `10,000 次實測：${s.mainLabel}`, val: mainV, unit: "%", pct: mainV },
            { label: `對照組：${s.altLabel}`, val: altV, unit: "%", pct: altV }
          ]);
          fireConfetti();
        }
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行 10,000 次實驗"; }
  });
  document.getElementById("sim-prompt-btn").addEventListener("click", () => {
    const box = document.getElementById("sim-prompt-box");
    document.getElementById("sim-prompt-text").textContent = `我剛用 Python 做了 10,000 次「${C.SIMULATIONS[curSim].title}」實驗：\n結果：${document.getElementById("sim-console").textContent}\n請用高中生聽得懂的方式推導精確數學理論值，並檢查與我的模擬是否吻合。`;
    box.hidden = !box.hidden;
  });
  document.getElementById("sim-copy-prompt").addEventListener("click", () => { navigator.clipboard.writeText(document.getElementById("sim-prompt-text").textContent); showToast("已複製反查 Prompt！"); });
  document.getElementById("sim-export-btn").addEventListener("click", () => downloadText("telearn_montecarlo.md", `# 10,000 次機率實驗紀錄\n\n## 主題\n${C.SIMULATIONS[curSim].title}\n\n## 輸出\n${document.getElementById("sim-console").textContent}\n`));
  loadSim("monty");

  /* ===== SLIDE 51: Crash Demo ===== */
  async function runCrash(extra) {
    const con = document.getElementById("crash-console"); con.classList.remove("has-error");
    const res = await runPythonScript(`${C.BUGGY_PLANNER}\n${extra}`);
    if (res.error) { con.classList.add("has-error"); con.textContent = res.error; }
    else con.textContent = res.stdout.trim() + "\n[審查警報] 1 天排 22 小時不睡覺，且最難數學竟然比歷史少讀 5 倍！";
  }
  document.getElementById("crash-zero-btn").addEventListener("click", () => runCrash('make_plan([("Math", 5), ("Eng", 3)], 0, 12)'));
  document.getElementById("crash-overload-btn").addEventListener("click", () => runCrash('make_plan([("Math", 5), ("History", 1)], 1, 22)'));

  /* ===== SLIDES 52–54: Capstone Blueprint, Visual Mini-App & Devil Cards ===== */
  let curS3 = "study";
  function loadS3(key, forceText) {
    curS3 = key;
    document.querySelectorAll("#s3-preset-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.s3 === key));
    const p = C.S3_PRESETS[key];
    setEditorValue("s3-code", p.code);
    if (forceText || !state.capTitle) {
      document.getElementById("cap-title").value = p.title;
      document.getElementById("cap-problem").value = p.problem;
      document.getElementById("cap-r1").value = p.r1;
      document.getElementById("cap-r2").value = p.r2;
      document.getElementById("cap-r3").value = p.r3;
    }
  }
  document.querySelectorAll("#s3-preset-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadS3(b.dataset.s3, true)));
  document.getElementById("s3-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("s3-run-btn"), con = document.getElementById("s3-console"), stage = document.getElementById("s3-visual-stage");
    btn.disabled = true; btn.textContent = "渲染中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("s3-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error; }
      else {
        const clean = [];
        res.stdout.trim().split("\n").forEach((l) => {
          if (l.startsWith("__APP_CARD__")) {
            const c = JSON.parse(l.slice("__APP_CARD__".length));
            const viz = c.kind === "starmap" ? renderStarmapSVG(c.me, c.songs) : renderBarsHTML(c.title, c.items || []);
            stage.innerHTML = `<span class="preview-badge">${escapeHtml(c.badge)}</span><h3 style="margin:3px 0 8px;font-size:17px;">${escapeHtml(c.title)}</h3>${viz}<div style="margin-top:8px;padding:8px 10px;border-radius:9px;font-size:12.5px;font-weight:800;background:${c.overload ? "var(--coral-soft)" : "var(--mint-soft)"};color:${c.overload ? "var(--coral)" : "var(--mint)"};">${escapeHtml(c.alert)}</div>`;
          } else clean.push(l);
        });
        con.textContent = clean.join("\n") || "> 視覺化渲染成功！";
        fireConfetti();
      }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行並渲染視覺 App"; }
  });
  function showS3Prompt(mode) {
    const box = document.getElementById("s3-prompt-box"), lbl = document.getElementById("s3-prompt-label"), txt = document.getElementById("s3-prompt-text");
    const t = document.getElementById("cap-title").value || C.S3_PRESETS[curS3].title;
    const r = [document.getElementById("cap-r1").value, document.getElementById("cap-r2").value, document.getElementById("cap-r3").value].filter(Boolean).join(" / ");
    if (mode === "build") {
      lbl.textContent = "Step 3：帶三模組架構請 AI 擴充功能";
      txt.textContent = `我已完成「${t}」核心三模組（check_input / solve_core / render_card），驗收標準：${r}。\n請保持三模組與 __APP_CARD__ 介面不變，新增 1 個亮點功能並列出 3 個邊界測試案例。`;
    } else {
      lbl.textContent = "Step 4：魔鬼程式碼審查 Prompt";
      txt.textContent = `請擔任嚴格工程師，幫我審查以下「${t}」程式碼：\n1. 故意找出 3 組會讓它當機或產生沉默 Bug 的極端輸入。\n2. 針對標準（${r}）逐條打分並給出具體修改建議。\n\n\`\`\`python\n${document.getElementById("s3-code").value}\n\`\`\``;
    }
    box.hidden = false;
  }
  document.getElementById("s3-build-prompt-btn").addEventListener("click", () => showS3Prompt("build"));
  document.getElementById("s3-audit-prompt-btn").addEventListener("click", () => showS3Prompt("audit"));
  document.getElementById("s3-copy-prompt").addEventListener("click", () => { navigator.clipboard.writeText(document.getElementById("s3-prompt-text").textContent); showToast("已複製 Prompt！"); });

  const atkGrid = document.getElementById("attack-cards-grid");
  atkGrid.innerHTML = C.ATTACK_CARDS.map((a, idx) => `<div class="attack-card" data-ai="${idx}"><div style="font-size:10px;font-weight:800;color:var(--coral);">${a.num}</div><div style="font-size:13px;font-weight:800;margin:2px 0;">${a.title}</div><div style="font-size:11.5px;color:var(--ink-secondary);">${a.target} → ${a.check}</div></div>`).join("");
  document.getElementById("draw-attack-btn").addEventListener("click", () => {
    const idxs = C.ATTACK_CARDS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 2);
    atkGrid.querySelectorAll(".attack-card").forEach((el, i) => el.classList.toggle("highlighted", idxs.includes(i)));
    showToast(`抽中 ${C.ATTACK_CARDS[idxs[0]].num} 與 ${C.ATTACK_CARDS[idxs[1]].num}！立刻拿去實測！`);
  });

  function bindPersist(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    if (state[key]) el.value = state[key];
    el.addEventListener("input", () => { state[key] = el.value; saveState(); });
  }
  bindPersist("before-thought", "beforeThought");
  bindPersist("after-thought", "afterThought");
  bindPersist("cap-title", "capTitle"); bindPersist("cap-problem", "capProblem");
  bindPersist("cap-r1", "capR1"); bindPersist("cap-r2", "capR2"); bindPersist("cap-r3", "capR3"); bindPersist("cap-ai-plan", "capAiPlan");

  function syncCompareBefore() {
    document.getElementById("compare-before").textContent = (state.beforeThought || "").trim() || "（尚未於第 04 頁填寫）";
  }
  function downloadText(filename, content) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
    showToast(`已下載 ${filename}`);
  }
  document.getElementById("export-portfolio-btn").addEventListener("click", () => {
    downloadText("telearn_python_ai_portfolio.md", `# Telearn 得能教育｜Python × AI 思維專題報告\n\n## 一、思維蛻變\n- 出發點：${state.beforeThought || "（未填）"}\n- 完成後：${state.afterThought || "（未填）"}\n\n## 二、壓軸專題藍圖\n- 名稱：${document.getElementById("cap-title").value}\n- 痛點：${document.getElementById("cap-problem").value}\n- 驗收標準：${document.getElementById("cap-r1").value} / ${document.getElementById("cap-r2").value} / ${document.getElementById("cap-r3").value}\n\n## 三、壓軸程式碼\n\`\`\`python\n${document.getElementById("s3-code").value}\n\`\`\`\n`);
  });

  loadS3("study", !state.capTitle);
  buildSidebar();
  if (HL && HL.enhanceAll) HL.enhanceAll(document);
  goToSlide(typeof state.lastSlide === "number" ? state.lastSlide : 0);
  if (typeof window.loadPyodide === "function") ensurePyodide().catch(() => {});
})();
