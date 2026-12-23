// Unified Sunlit Interactive Slide & Practice Platform Engine for learn-python.telearn.best
// Integrates all interactive studios, Code Reading MCQs, Bebras puzzles, Computer Fill-ins,
// Open Q&A reflections, and Pyodide auto-graded Coding Dojos into ONE continuous extensible deck.
(function (global) {
  "use strict";

  const C = global.CURRICULUM || {};
  const PB = global.PRACTICE_BANK || {};
  const HL = global.PyHighlight || null;
  const DIAG = global.LP_DIAGRAMS || { render: () => "" };

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  // ===== Extra Music Synth Melody Presets (One-click fun!) =====
  const SYNTH_PRESETS = {
    twinkle: {
      label: "小星星變奏",
      code:
        (C.MAGIC_DEMOS && C.MAGIC_DEMOS.synth && C.MAGIC_DEMOS.synth.code) ||
        `import json\nBPM = 138\nWAVE = "triangle"\nMELODY = ["C4","C4","G4","G4","A4","A4","G4","R","F4","F4","E4","E4","D4","D4","C4"]\nprint("__DEMO_SYNTH__" + json.dumps({"bpm": BPM, "wave": WAVE, "notes": MELODY}))`,
    },
    ode: {
      label: "歡樂頌",
      code: `import json
BPM = 148
WAVE = "triangle"   # 可換成 "sine" / "square" / "sawtooth"
MELODY = [
    ("E4", 1), ("E4", 1), ("F4", 1), ("G4", 1),
    ("G4", 1), ("F4", 1), ("E4", 1), ("D4", 1),
    ("C4", 1), ("C4", 1), ("D4", 1), ("E4", 1),
    ("E4", 1.5), ("D4", 0.5), ("D4", 2),
]
print(f"正在以 {BPM} BPM 演奏貝多芬《歡樂頌》({len(MELODY)} 個音符)！")
print("__DEMO_SYNTH__" + json.dumps({"bpm": BPM, "wave": WAVE, "notes": MELODY}))`,
    },
    levelup: {
      label: "電玩升級音效",
      code: `import json
BPM = 196
WAVE = "square"     # 8-bit 復古方波！
MELODY = [
    ("C4", 0.5), ("E4", 0.5), ("G4", 0.5), ("C5", 0.5),
    ("E5", 0.5), ("G5", 1), ("E5", 0.5), ("G5", 1.5),
    ("A5", 0.5), ("G5", 0.5), ("E5", 0.5), ("C5", 1.5),
]
print("LEVEL UP! 8-bit 遊戲音效啟動！")
print("__DEMO_SYNTH__" + json.dumps({"bpm": BPM, "wave": WAVE, "notes": MELODY}))`,
    },
    jazz: {
      label: "陽光爬音",
      code: `import json
BPM = 156
WAVE = "sine"
scale = ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5"]
MELODY = [(n, 0.7) for n in scale] + [(n, 0.7) for n in reversed(scale)]
print("用 Python 清單反轉 reversed() 一秒寫出上下行五聲音階！")
print("__DEMO_SYNTH__" + json.dumps({"bpm": BPM, "wave": WAVE, "notes": MELODY}))`,
    },
  };

  // ===== Runtime State =====
  let allSlides = [];
  let currentIdx = 0;
  let activeFilter = "all";
  let cloudUser = null;
  let isInstructor = false;
  let teacherMode = false;
  let pyodide = null;
  let pyPromise = null;
  let syncTimer = null;
  let activeEditors = [];
  let activeIntervals = [];
  let activeRafs = [];
  let slideDir = "next";
  let audioCtx = null;

  let state = {
    version: 3,
    xp: 0,
    lastSlide: 0,
    checks: {},
    fills: {},
    qa: {},
    bebras: {},
    labs: {},
    assignments: {},
    wrongBook: [],
  };

  function storeKey() {
    return cloudUser ? `telearn_lp_v3_${cloudUser.userId}` : "telearn_lp_v3_guest";
  }

  function showToast(msg) {
    if (global.LPShell && global.LPShell.toast) {
      global.LPShell.toast(msg);
      return;
    }
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function fireConfetti() {
    const canvas = $("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = global.innerWidth;
    canvas.height = global.innerHeight;
    const colors = ["#ff7a59", "#f43f8e", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b"];
    const parts = Array.from({ length: 56 }, () => ({
      x: canvas.width * (0.25 + Math.random() * 0.5),
      y: canvas.height * 0.32,
      vx: (Math.random() - 0.5) * 12,
      vy: -5 - Math.random() * 9,
      size: 5 + Math.random() * 6,
      rot: Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 56 + Math.random() * 24,
    }));
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of parts) {
        if (p.life > 0) {
          alive = true;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.26;
          p.life -= 1;
          p.rot += 0.14;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      if (alive) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  // ===== Pyodide Engine =====
  function setPyStatus(mode, text) {
    const pill = $("pyodide-status");
    const txt = $("pyodide-status-text");
    if (!pill || !txt) return;
    pill.classList.remove("ready", "error");
    if (mode) pill.classList.add(mode);
    txt.textContent = text;
  }

  function setSyncPill(cls, text) {
    const el = $("deck-sync-pill");
    if (!el) return;
    el.className = `sync-pill${cls ? " " + cls : ""}`;
    el.textContent = text;
  }

  async function ensurePyodide() {
    if (pyodide) return pyodide;
    if (pyPromise) return pyPromise;
    setPyStatus("", "載入 Python 中…");
    pyPromise = (async () => {
      if (typeof global.loadPyodide !== "function") {
        throw new Error("Python 引擎載入中，請稍候兩秒再試一次。");
      }
      const py = await global.loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/",
      });
      pyodide = py;
      setPyStatus("ready", "Python 引擎就緒");
      return py;
    })().catch((err) => {
      pyPromise = null;
      setPyStatus("error", "載入失敗");
      throw err;
    });
    return pyPromise;
  }

  async function runPythonScript(code, presetInputs, assertCode = "") {
    const py = await ensurePyodide();
    const queue = Array.isArray(presetInputs) ? presetInputs.slice() : [];
    const jsInputFn = (promptText) => {
      if (queue.length > 0) return String(queue.shift());
      const ans = global.prompt(String(promptText || "請輸入資料給 Python 程式："), "");
      return ans === null ? "" : String(ans);
    };
    py.globals.set("__USER_CODE__", code);
    py.globals.set("__ASSERT_CODE__", String(assertCode || ""));
    py.globals.set("__JS_INPUT__", jsInputFn);
    const jsonOut = await py.runPythonAsync(`
import sys, io, json, traceback
_buf = io.StringIO()
_old = sys.stdout
sys.stdout = _buf
_err = ""
_assert_err = ""
def _browser_input(prompt_text=""):
    val = str(__JS_INPUT__(str(prompt_text)))
    print(f"{prompt_text}{val}")
    return val
def _browser_contrast_ratio(hex1, hex2):
    def _lum(h):
        s = str(h).strip().lstrip("#")
        if len(s) == 3:
            s = "".join(c * 2 for c in s)
        if len(s) != 6:
            raise ValueError(f"色碼格式錯誤：{h}（請用如 #143d32 的 6 碼色碼）")
        rgb = [int(s[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
        lin = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
    l1, l2 = _lum(hex1), _lum(hex2)
    return round((max(l1, l2) + 0.05) / (min(l1, l2) + 0.05), 2)
_ns = {"__name__": "__main__", "input": _browser_input, "contrast_ratio": _browser_contrast_ratio}
try:
    exec(__USER_CODE__, _ns)
except Exception:
    _err = traceback.format_exc()
if not _err and __ASSERT_CODE__.strip():
    try:
        exec(__ASSERT_CODE__, _ns)
    except AssertionError as ae:
        _assert_err = str(ae) or "本關邏輯驗收尚未通過，請依步驟再檢查一次！"
    except Exception as ex:
        _assert_err = f"驗收時發生錯誤：{ex}"
sys.stdout = _old
json.dumps({"stdout": _buf.getvalue(), "error": _err, "assertError": _assert_err}, ensure_ascii=False)
`);
    return JSON.parse(jsonOut);
  }

  async function runDrillGrader(code, tests) {
    const py = await ensurePyodide();
    py.globals.set("__USER_CODE__", code);
    py.globals.set("__TESTS_JSON__", JSON.stringify(tests || []));
    const jsonOut = await py.runPythonAsync(`
import sys, io, json, traceback
_buf = io.StringIO()
_old = sys.stdout
sys.stdout = _buf
_err = ""
_ns = {"__name__": "__main__"}
_results = []
try:
    exec(__USER_CODE__, _ns)
    for t in json.loads(__TESTS_JSON__):
        try:
            _g = eval(t["expr"], _ns)
            try:
                _e = eval(str(t["expected"]), _ns)
                if isinstance(_g, float) and isinstance(_e, (int, float)):
                    ok = abs(_g - _e) < 1e-6
                else:
                    ok = (_g == _e)
            except Exception:
                ok = (repr(_g) == str(t["expected"])) or (str(_g) == str(t["expected"]))
            _results.append({"label": t["label"], "ok": bool(ok), "got": repr(_g), "expected": str(t["expected"])})
        except Exception as te:
            _results.append({"label": t["label"], "ok": False, "got": f"錯誤: {te}", "expected": str(t["expected"])})
except Exception:
    _err = traceback.format_exc()
finally:
    sys.stdout = _old
json.dumps({"stdout": _buf.getvalue(), "error": _err, "results": _results}, ensure_ascii=False)
`);
    return JSON.parse(jsonOut);
  }

  function friendlyPyError(errText) {
    const s = String(errText || "");
    if (s.includes("SyntaxError")) return `${s}\n提示：檢查看看冒號 :、引號成對、或是括號有沒有漏掉喔！`;
    if (s.includes("IndentationError")) return `${s}\n提示：Python 靠 4 個空白縮排區分區塊，檢查每一行開頭對齊！`;
    if (s.includes("NameError")) return `${s}\n提示：變數或函式名稱拼錯字了（大小寫也要完全相同）。`;
    if (s.includes("TypeError")) return `${s}\n提示：不同資料型態不能直接混算，檢查是不是少了 int() 或 str()！`;
    if (s.includes("ZeroDivisionError")) return `${s}\n提示：除數不能是 0，記得先用 if 擋住喔！`;
    return s;
  }

  // ===== Cloud Sync & Persistence =====
  function buildSyncPayload() {
    const overall = global.LP_COURSE.computeOverallProgress(state);
    return {
      ...state,
      version: 3,
      overallPct: overall.overallPct,
      totalCatalogItems: overall.total,
      units: overall.units,
      unitMeta: overall.unitMeta,
      updatedAt: new Date().toISOString(),
    };
  }

  function persistState(immediate = false) {
    const payload = buildSyncPayload();
    try {
      localStorage.setItem(storeKey(), JSON.stringify(payload));
    } catch {}
    updateProgressUI();

    if (!cloudUser || !global.LPShell || !global.LPShell.getCapabilities().available) {
      setSyncPill("", "本機已保存");
      return;
    }
    setSyncPill("syncing", "同步雲端中…");
    clearTimeout(syncTimer);
    const doSave = async () => {
      try {
        const res = await global.LPShell.saveCloudState(payload);
        if (res && res.synced) setSyncPill("", `雲端已同步 (v${res.revision})`);
      } catch {
        setSyncPill("error", "同步稍後重試");
      }
    };
    if (immediate) doSave();
    else syncTimer = setTimeout(doSave, 900);
  }

  function mergeIncomingState(localS, cloudS) {
    const localNb = localS?.colabNotebook || null;
    const cloudNb = cloudS?.colabNotebook || null;
    let colabNotebook = cloudNb || localNb || null;
    if (localNb && cloudNb) {
      const lt = Date.parse(localNb.updatedAt || "") || 0;
      const ct = Date.parse(cloudNb.updatedAt || "") || 0;
      colabNotebook = lt > ct ? localNb : cloudNb;
    }
    const merged = {
      version: 3,
      xp: Math.max(Number(localS?.xp || 0), Number(cloudS?.xp || 0)),
      lastSlide: Number(cloudS?.lastSlide ?? localS?.lastSlide ?? 0),
      checks: { ...(localS?.checks || {}), ...(cloudS?.checks || {}) },
      fills: { ...(localS?.fills || {}), ...(cloudS?.fills || {}) },
      qa: { ...(localS?.qa || {}), ...(cloudS?.qa || {}) },
      bebras: { ...(localS?.bebras || {}), ...(cloudS?.bebras || {}) },
      labs: { ...(localS?.labs || {}), ...(cloudS?.labs || {}) },
      assignments: { ...(localS?.assignments || {}), ...(cloudS?.assignments || {}) },
      wrongBook: Array.from(new Set([...(localS?.wrongBook || []), ...(cloudS?.wrongBook || [])])),
      ...(colabNotebook ? { colabNotebook } : {}),
    };
    // Remove solved checks from wrongBook
    merged.wrongBook = merged.wrongBook.filter((id) => !merged.checks[id]?.correct);
    return merged;
  }

  function recordCheck(checkId, unitId, title, pickedIdx, correct) {
    const prev = state.checks[checkId];
    state.checks[checkId] = {
      unitId,
      title,
      selected: pickedIdx,
      correct: Boolean(correct),
      answeredAt: Date.now(),
    };
    if (correct) {
      state.wrongBook = state.wrongBook.filter((x) => x !== checkId);
      if (!prev?.correct) {
        state.xp += 25;
        fireConfetti();
      }
    } else if (!state.wrongBook.includes(checkId)) {
      state.wrongBook.push(checkId);
    }
    persistState(false);
  }

  function recordFill(fillId, unitId, title, answers, passed, scoreText) {
    const prev = state.fills[fillId];
    state.fills[fillId] = {
      unitId,
      title,
      answers,
      passed: Boolean(passed),
      scoreText,
      updatedAt: Date.now(),
    };
    if (passed && !prev?.passed) {
      state.xp += 35;
      fireConfetti();
    }
    persistState(false);
  }

  function recordQA(qaId, unitId, title, text) {
    const prevLen = String(state.qa[qaId]?.text || "").trim().length;
    const clean = String(text || "");
    state.qa[qaId] = {
      unitId,
      title,
      text: clean,
      updatedAt: Date.now(),
    };
    if (clean.trim().length >= 8 && prevLen < 8) {
      state.xp += 20;
    }
    persistState(false);
  }

  function recordBebras(bebrasId, unitId, title, patch) {
    const prev = state.bebras[bebrasId] || {};
    const next = { ...prev, unitId, title, ...patch, updatedAt: Date.now() };
    state.bebras[bebrasId] = next;
    if (patch.correct && !prev.correct) {
      state.xp += 40;
      fireConfetti();
    }
    persistState(false);
  }

  function recordLab(labId, unitId, title, code, passed) {
    const prev = state.labs[labId] || {};
    state.labs[labId] = {
      unitId,
      title,
      code,
      passed: Boolean(passed || prev.passed),
      attempts: Number(prev.attempts || 0) + 1,
      updatedAt: Date.now(),
    };
    if (passed && !prev.passed) {
      state.xp += 50;
      fireConfetti();
    }
    persistState(false);
  }

  // ===== CodeMirror Helper =====
  function cleanupSlideResources() {
    for (const id of activeIntervals) clearInterval(id);
    activeIntervals = [];
    for (const rid of activeRafs) cancelAnimationFrame(rid);
    activeRafs = [];
    for (const cm of activeEditors) {
      try {
        cm.toTextArea();
      } catch {}
    }
    activeEditors = [];
  }

  function mountCodeMirror(textareaEl, initialCode, onChange) {
    textareaEl.value = initialCode || "";
    if (global.CodeMirror) {
      const cm = global.CodeMirror.fromTextArea(textareaEl, {
        mode: "python",
        lineNumbers: true,
        lineWrapping: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        matchBrackets: true,
        autoCloseBrackets: true,
        viewportMargin: 20,
        extraKeys: {
          Tab: (ed) => ed.replaceSelection("    ", "end"),
        },
      });
      cm.on("change", () => {
        textareaEl.value = cm.getValue();
        if (onChange) onChange(cm.getValue());
      });
      activeEditors.push(cm);
      setTimeout(() => cm.refresh(), 40);
      return {
        get: () => cm.getValue(),
        set: (v) => {
          cm.setValue(v || "");
          textareaEl.value = v || "";
          setTimeout(() => cm.refresh(), 20);
        },
      };
    }
    textareaEl.classList.add("py-fallback-textarea");
    textareaEl.addEventListener("input", () => {
      if (onChange) onChange(textareaEl.value);
    });
    return {
      get: () => textareaEl.value,
      set: (v) => {
        textareaEl.value = v || "";
      },
    };
  }

  function renderCodeStatic(code) {
    if (HL && HL.renderCodeWithLines) return HL.renderCodeWithLines(code);
    return `<pre class="py-static-code"><code>${esc(code)}</code></pre>`;
  }

  // ===== Shared Visual Helpers =====
  function renderBarsHTML(title, items) {
    const grads = [
      "linear-gradient(90deg,#ff7a59,#f43f8e)",
      "linear-gradient(90deg,#0ea5e9,#10b981)",
      "linear-gradient(90deg,#8b5cf6,#ec4899)",
      "linear-gradient(90deg,#f59e0b,#f97316)",
      "linear-gradient(90deg,#06b6d4,#6366f1)",
    ];
    return `<div style="width:100%;">
      <div style="font-size:calc(15px * var(--fs-scale));font-weight:800;margin-bottom:8px;">${esc(title)}</div>
      ${items
        .map(
          (it, idx) => `<div style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:calc(13.8px * var(--fs-scale));font-weight:800;margin-bottom:3px;">
          <span>${esc(it.label)}</span>
          <span style="font-family:var(--font-mono);color:var(--violet);">${esc(it.val)}${esc(it.unit || "")}</span>
        </div>
        <div style="height:10px;border-radius:999px;background:rgba(114,98,148,0.14);overflow:hidden;">
          <div style="height:100%;width:${Math.max(4, Math.min(100, Number(it.pct) || 0))}%;background:${grads[idx % grads.length]};border-radius:999px;"></div>
        </div>
      </div>`,
        )
        .join("")}
    </div>`;
  }

  function renderStarmapSVG(me, songs) {
    const w = 360,
      h = 210,
      pad = 28;
    const cols = ["#059669", "#8b5cf6", "#0ea5e9", "#f59e0b", "#e11d74", "#64748b"];
    const toXY = (x, y) => [
      pad + (Math.max(0, Math.min(10, Number(x) || 0)) / 10) * (w - pad * 2),
      h - pad - (Math.max(0, Math.min(10, Number(y) || 0)) / 10) * (h - pad * 2),
    ];
    const [mx, my] = toXY(me ? me[0] : 5, me ? me[1] : 5);
    const list = Array.isArray(songs) ? songs : [];
    const topLine = list.length
      ? (() => {
          const [tx, ty] = toXY(list[0].x, list[0].y);
          return `<line x1="${mx.toFixed(1)}" y1="${my.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#f45d48" stroke-width="2" stroke-dasharray="4 3"/>`;
        })()
      : "";
    const dots = list
      .map((s, i) => {
        const [cx, cy] = toXY(s.x, s.y);
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${i === 0 ? 7.5 : 5.5}" fill="${cols[i % cols.length]}" opacity="0.9"/><text x="${(cx + 9).toFixed(1)}" y="${(cy + 4).toFixed(1)}" fill="#221f33" font-size="12.8" font-weight="800">${esc(s.name)}</text>`;
      })
      .join("");
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;background:#fffaf5;border-radius:11px;border:1px solid var(--line);">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#94a3b8" stroke-width="1.2"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="#94a3b8" stroke-width="1.2"/>
      <text x="${w / 2}" y="${h - 6}" text-anchor="middle" fill="#64748b" font-size="12.8" font-weight="700">節奏速度 (0–10) →</text>
      <text x="12" y="${h / 2}" text-anchor="middle" fill="#64748b" font-size="12.8" font-weight="700" transform="rotate(-90 12 ${h / 2})">能量指數 (0–10) →</text>
      ${topLine}${dots}
      <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="8" fill="#f45d48" stroke="#fff" stroke-width="2.5"/>
      <text x="${(mx + 10).toFixed(1)}" y="${(my - 6).toFixed(1)}" fill="#f45d48" font-size="12.8" font-weight="900">我的心情</text>
    </svg>`;
  }

  // ===== Web Audio Music Synth =====
  const NOTE_FREQ = {
    C4: 261.63, "C#4": 277.18, D4: 293.66, "D#4": 311.13, E4: 329.63, F4: 349.23, "F#4": 369.99,
    G4: 392.0, "G#4": 415.3, A4: 440.0, "A#4": 466.16, B4: 493.88,
    C5: 523.25, "C#5": 554.37, D5: 587.33, "D#5": 622.25, E5: 659.25, F5: 698.46, "F#5": 739.99,
    G5: 783.99, "G#5": 830.61, A5: 880.0, "A#5": 932.33, B5: 987.77, C6: 1046.5,
    R: 0, "-": 0,
  };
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
        <span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--coral);">BPM ${bpm} · ${wave} · ${notes.length} 音符</span>
        <button type="button" class="btn btn-sm btn-primary" data-replay="1">重播旋律</button>
      </div>
      <div class="eq-stage">${notes
        .map((item, idx) => {
          const f = NOTE_FREQ[item.note.toUpperCase()] || 0;
          const h = f ? Math.max(24, Math.min(110, Math.round((f - 210) / 8.0 + 22))) : 16;
          return `<div class="eq-bar" data-ni="${idx}" style="height:${h}px;">${esc(item.note)}</div>`;
        })
        .join("")}</div>
    </div>`;

    const AC = global.AudioContext || global.webkitAudioContext;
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
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(freq, startAt);
          gain.gain.setValueAtTime(0.001, startAt);
          gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur * 0.92);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(startAt);
          osc.stop(startAt + dur);
        }
        const bar = visualEl.querySelector(`.eq-bar[data-ni="${idx}"]`);
        setTimeout(() => { if (bar) bar.classList.add("playing"); }, Math.round(offset * 1000));
        setTimeout(() => { if (bar) bar.classList.remove("playing"); }, Math.round((offset + dur * 0.9) * 1000));
        offset += dur;
      });
    }
    const rb = visualEl.querySelector('[data-replay="1"]');
    if (rb) rb.addEventListener("click", () => playSynthNotes(data, visualEl));
  }

  // ===== Reusable Interactive Blocks (Inline Quiz, Fill, QA, Bug Detective, Trace) =====
  function mountInlineQuiz(host, quizKey, unitId) {
    const qObj = C.QUIZZES && C.QUIZZES[quizKey];
    if (!host || !qObj) return;
    const cid = `q_${quizKey}`;
    const saved = state.checks[cid];
    const solved = Boolean(saved?.correct);

    host.className = "quiz-box";
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span class="quiz-tag">${esc(qObj.tag || "隨堂選擇題")}</span>
        <span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${solved ? "var(--mint)" : "var(--muted)"};">${solved ? "已答對並存雲端" : "點選答案自動批改"}</span>
      </div>
      <div class="quiz-q">${esc(qObj.q)}</div>
      <div class="quiz-opts">${qObj.options
        .map((opt, idx) => {
          let cls = "";
          if (saved && saved.selected === idx) cls = saved.correct ? "correct" : "wrong";
          else if (solved && idx === qObj.correct) cls = "correct";
          return `<button type="button" class="quiz-opt ${cls}" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`;
        })
        .join("")}</div>
      <div class="quiz-fb ${saved ? (solved ? "show ok" : "show bad") : ""}">${saved ? (solved ? esc(qObj.explain) : "再想想看喔！答案線索就在旁邊的觀念圖解裡。") : ""}</div>`;

    host.querySelectorAll(".quiz-opt").forEach((btn) =>
      btn.addEventListener("click", () => {
        const pick = Number(btn.dataset.qidx);
        const ok = pick === qObj.correct;
        recordCheck(cid, unitId, qObj.tag || qObj.q.slice(0, 24), pick, ok);
        mountInlineQuiz(host, quizKey, unitId);
      }),
    );
  }

  function mountBugDetective(host, bugKey, unitId) {
    const bugObj = C.BUG_DETECTIVES && C.BUG_DETECTIVES[bugKey];
    if (!host || !bugObj) return;
    const cid = `bug_${bugKey}`;
    const solved = Boolean(state.checks[cid]?.correct);

    host.className = "quiz-box";
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="quiz-tag">${esc(bugObj.tag)}</span>
        <span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${solved ? "var(--mint)" : "var(--coral)"};">${solved ? "抓包成功" : "點擊有 Bug 的那一行"}</span>
      </div>
      <div class="quiz-q">${esc(bugObj.prompt)}</div>
      <div class="bug-line-list">${bugObj.lines
        .map(
          (line, i) =>
            `<button type="button" class="bug-line-btn ${solved && bugObj.bugLines.includes(i) ? "caught" : ""}" data-line="${i}"><span class="ln">${i + 1}</span><span>${HL ? HL.highlightPython(line) : esc(line)}</span></button>`,
        )
        .join("")}</div>
      <div class="quiz-fb ${solved ? "show ok" : ""}">${solved ? esc(bugObj.explain) : ""}</div>`;

    host.querySelectorAll(".bug-line-btn").forEach((btn) =>
      btn.addEventListener("click", () => {
        const ln = Number(btn.dataset.line);
        const fb = host.querySelector(".quiz-fb");
        if (bugObj.bugLines.includes(ln)) {
          btn.classList.add("caught");
          fb.className = "quiz-fb show ok";
          fb.textContent = bugObj.explain;
          recordCheck(cid, unitId, bugObj.tag, ln, true);
        } else {
          btn.classList.add("miss");
          setTimeout(() => btn.classList.remove("miss"), 650);
          fb.className = "quiz-fb show bad";
          fb.textContent = `第 ${ln + 1} 行沒有造成這個漏洞喔，再仔細讀條件順序或公式！`;
        }
      }),
    );
  }

  function normFillVal(v, caseSensitive) {
    const s = String(v ?? "").trim().replace(/\s+/g, " ");
    return caseSensitive ? s : s.toLowerCase();
  }

  function checkBlankVal(val, acceptList, caseSensitive) {
    const nv = normFillVal(val, caseSensitive);
    if (!nv) return false;
    return acceptList.some((a) => normFillVal(a, caseSensitive) === nv);
  }

  function mountFillBlock(host, fillSpec, unitId) {
    if (!host || !fillSpec) return;
    const saved = state.fills[fillSpec.id] || { answers: {}, passed: false };

    let bodyHtml = "";
    if (fillSpec.mode === "table") {
      bodyHtml = `<div class="fill-table-wrap"><table class="fill-table">
        <thead><tr>${fillSpec.headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${fillSpec.rows
          .map(
            (row, ri) =>
              `<tr>${row
                .map((cell, ci) => {
                  if (typeof cell === "string") return `<td class="${ci === 0 ? "left-cell" : ""}">${cell}</td>`;
                  const val = saved.answers?.[cell.key] ?? "";
                  return `<td><input type="text" class="fill-blank" data-fkey="${esc(cell.key)}" value="${esc(val)}" placeholder="${esc(cell.placeholder || "填答")}" autocomplete="off" /></td>`;
                })
                .join("")}</tr>`,
          )
          .join("")}</tbody>
      </table></div>`;
    } else {
      bodyHtml = `<div style="display:flex;flex-direction:column;gap:8px;">${(fillSpec.items || [])
        .map((it) => {
          const val = saved.answers?.[it.key] ?? "";
          return `<div class="fill-item-row">
            <span>${it.before || ""}</span>
            <input type="text" class="fill-blank" data-fkey="${esc(it.key)}" value="${esc(val)}" placeholder="${esc(it.placeholder || "填寫答案")}" style="width:${it.width || 110}px;" autocomplete="off" />
            <span>${it.after || ""}</span>
          </div>`;
        })
        .join("")}</div>`;
    }

    // Build flat lookup map of blanks
    const blankSpecs = [];
    if (fillSpec.mode === "table") {
      for (const row of fillSpec.rows || []) {
        for (const cell of row) {
          if (cell && typeof cell === "object" && cell.key) blankSpecs.push(cell);
        }
      }
    } else {
      for (const it of fillSpec.items || []) blankSpecs.push(it);
    }

    host.className = "fill-card";
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="role-chip quiz">互動電腦填空</span>
        <strong style="font-size:calc(15.8px * var(--fs-scale));flex:1;">${esc(fillSpec.title)}</strong>
        <span class="fill-status-tag" style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${saved.passed ? "var(--mint)" : "var(--amber)"};">${saved.passed ? "全部答對 (已存雲端)" : "作答後按檢查答案"}</span>
      </div>
      ${fillSpec.desc ? `<p style="margin:0;font-size:calc(15px * var(--fs-scale));color:var(--ink-secondary);">${fillSpec.desc}</p>` : ""}
      ${bodyHtml}
      <div class="btn-row" style="margin-top:2px;">
        <button type="button" class="btn btn-sm btn-primary" data-fill-check="1">檢查答案並存雲端</button>
        ${fillSpec.hint ? `<button type="button" class="btn btn-sm" data-fill-hint="1">查看提示</button>` : ""}
        <button type="button" class="btn btn-sm" data-fill-reveal="1" style="${teacherMode ? "" : "display:none;"}">講師顯示參考答案</button>
      </div>
      ${fillSpec.hint ? `<div class="drill-hint-box" data-fill-hint-box="1" hidden><strong>提示：</strong>${fillSpec.hint}</div>` : ""}
      <div class="quiz-fb" data-fill-fb="1"></div>`;

    const inputs = Array.from(host.querySelectorAll("input.fill-blank"));
    const fb = host.querySelector('[data-fill-fb="1"]');
    const statusTag = host.querySelector(".fill-status-tag");

    // Pre-mark if already passed
    if (saved.passed) {
      inputs.forEach((inp) => inp.classList.add("is-ok"));
      if (fillSpec.explain) {
        fb.className = "quiz-fb show ok";
        fb.textContent = fillSpec.explain;
      }
    }

    const collectAnswers = () => {
      const ans = {};
      inputs.forEach((inp) => {
        ans[inp.dataset.fkey] = inp.value;
      });
      return ans;
    };

    inputs.forEach((inp) => {
      inp.addEventListener("input", () => {
        inp.classList.remove("is-ok", "is-bad");
        const cur = collectAnswers();
        state.fills[fillSpec.id] = {
          ...(state.fills[fillSpec.id] || {}),
          unitId,
          title: fillSpec.title,
          answers: cur,
          updatedAt: Date.now(),
        };
        persistState(false);
      });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          host.querySelector('[data-fill-check="1"]').click();
        }
      });
    });

    host.querySelector('[data-fill-check="1"]').addEventListener("click", () => {
      let okCount = 0;
      const ans = collectAnswers();
      inputs.forEach((inp) => {
        const spec = blankSpecs.find((b) => b.key === inp.dataset.fkey);
        const ok = spec ? checkBlankVal(inp.value, spec.accept || [], spec.caseSensitive) : false;
        inp.classList.toggle("is-ok", ok);
        inp.classList.toggle("is-bad", !ok);
        if (ok) okCount += 1;
      });
      const allOk = okCount === blankSpecs.length && blankSpecs.length > 0;
      recordFill(fillSpec.id, unitId, fillSpec.title, ans, allOk, `${okCount}/${blankSpecs.length}`);
      statusTag.style.color = allOk ? "var(--mint)" : "var(--coral)";
      statusTag.textContent = allOk ? `全對 ${okCount}/${blankSpecs.length}（已存雲端）` : `目前答對 ${okCount}/${blankSpecs.length} 格`;
      fb.className = `quiz-fb show ${allOk ? "ok" : "bad"}`;
      fb.textContent = allOk
        ? fillSpec.explain || "太棒了！全部填答正確，紀錄已自動同步至雲端！"
        : `目前答對 ${okCount} / ${blankSpecs.length} 格，標示紅框的格子再檢查看看（或點「查看提示」）！`;
    });

    const hintBtn = host.querySelector('[data-fill-hint="1"]');
    if (hintBtn) {
      hintBtn.addEventListener("click", () => {
        const b = host.querySelector('[data-fill-hint-box="1"]');
        if (b) b.hidden = !b.hidden;
      });
    }

    const revBtn = host.querySelector('[data-fill-reveal="1"]');
    if (revBtn) {
      revBtn.addEventListener("click", () => {
        inputs.forEach((inp) => {
          const spec = blankSpecs.find((b) => b.key === inp.dataset.fkey);
          if (spec && spec.accept && spec.accept[0] !== undefined) {
            inp.value = spec.accept[0];
            inp.classList.add("is-ok");
            inp.classList.remove("is-bad");
          }
        });
        fb.className = "quiz-fb show ok";
        fb.textContent = fillSpec.explain || "已填入參考解答供課堂講解。";
      });
    }
  }

  function mountQABlock(host, qaSpec, unitId) {
    if (!host || !qaSpec) return;
    const savedText = state.qa[qaSpec.id]?.text || "";
    const countWords = (t) => String(t || "").trim().length;

    host.className = "qa-card";
    host.innerHTML = `
      <div class="qa-head">
        <span class="role-chip teach">${esc(qaSpec.badge || "電腦思考問答")}</span>
        <span data-qa-stat="1" style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${countWords(savedText) >= 4 ? "var(--mint)" : "var(--muted)"};">${countWords(savedText) >= 4 ? "已填答並存雲端" : "直接在此輸入想法"}</span>
      </div>
      <p class="qa-prompt">${esc(qaSpec.prompt)}</p>
      <textarea class="qa-textarea" data-qa-input="1" placeholder="${esc(qaSpec.placeholder || "在這裡寫下你的觀察與理由，系統會自動存入雲端紀錄...")}">${esc(savedText)}</textarea>
      <div class="qa-foot">
        <span data-qa-len="1">目前字數：${countWords(savedText)} 字</span>
        <span>${qaSpec.hint ? esc(qaSpec.hint) : "輸入後自動同步，不需紙本學習單"}</span>
      </div>`;

    const ta = host.querySelector('[data-qa-input="1"]');
    const stat = host.querySelector('[data-qa-stat="1"]');
    const lenEl = host.querySelector('[data-qa-len="1"]');

    ta.addEventListener("input", () => {
      const len = countWords(ta.value);
      lenEl.textContent = `目前字數：${len} 字`;
      stat.style.color = len >= 4 ? "var(--mint)" : "var(--muted)";
      stat.textContent = len >= 4 ? "已記錄，同步雲端中…" : "直接在此輸入想法";
      recordQA(qaSpec.id, unitId, qaSpec.title || qaSpec.prompt.slice(0, 28), ta.value);
    });
  }

  function mountTraceWidget(host, traceKey) {
    const data = PB.TRACE_WALKTHROUGHS && PB.TRACE_WALKTHROUGHS[traceKey];
    if (!host || !data) return;
    let stepIdx = 0;
    let prevVars = {};
    let autoTimer = null;

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    function draw() {
      const st = data.steps[stepIdx];
      const pct = Math.round(((stepIdx + 1) / data.steps.length) * 100);
      host.innerHTML = `<div class="trace-panel">
        <div class="trace-code">
          ${data.lines
            .map(
              (ln, i) =>
                `<div class="trace-line ${i === st.line ? "active" : ""}"><span class="ln">${i + 1}</span><span>${HL ? HL.highlightPython(ln) : esc(ln)}</span></div>`,
            )
            .join("")}
        </div>
        <div class="w-card violet" style="justify-content:space-between;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="role-chip quiz">追蹤步驟 ${stepIdx + 1} / ${data.steps.length}</span>
              <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--muted);">目前停在第 ${st.line + 1} 行</span>
            </div>
            <div class="trace-prog-bar"><div class="trace-prog-fill" style="width:${pct}%;"></div></div>
            <div style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--violet);margin-top:10px;">此刻電腦記憶體裡的值（亮色＝剛改變）：</div>
            <div class="trace-vars">${Object.entries(st.vars)
              .map(([k, v]) => {
                const isChanged = stepIdx > 0 && String(prevVars[k]) !== String(v);
                return `<div class="var-chip ${isChanged ? "changed" : ""}"><span>${esc(k)} =</span>${esc(v)}</div>`;
              })
              .join("")}</div>
            <p style="margin-top:8px;font-weight:800;color:var(--ink);">${esc(st.note)}</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-tr-prev="1" ${stepIdx === 0 ? "disabled" : ""}>← 上一步</button>
            <button type="button" class="btn btn-sm ${autoTimer ? "btn-amber" : "btn-mint"}" data-tr-auto="1">${autoTimer ? "暫停動畫" : "自動播放動畫 ▶"}</button>
            <button type="button" class="btn btn-sm btn-primary" data-tr-next="1">${stepIdx === data.steps.length - 1 ? "重頭再看一次" : "下一步追蹤 →"}</button>
          </div>
        </div>
      </div>`;

      host.querySelector('[data-tr-prev="1"]').addEventListener("click", () => {
        stopAuto();
        if (stepIdx > 0) {
          prevVars = { ...data.steps[stepIdx].vars };
          stepIdx -= 1;
          draw();
        }
      });
      host.querySelector('[data-tr-next="1"]').addEventListener("click", () => {
        stopAuto();
        prevVars = { ...data.steps[stepIdx].vars };
        stepIdx = (stepIdx + 1) % data.steps.length;
        draw();
      });
      host.querySelector('[data-tr-auto="1"]').addEventListener("click", () => {
        if (autoTimer) {
          stopAuto();
          draw();
          return;
        }
        if (stepIdx === data.steps.length - 1) {
          prevVars = {};
          stepIdx = 0;
        }
        autoTimer = setInterval(() => {
          prevVars = { ...data.steps[stepIdx].vars };
          if (stepIdx >= data.steps.length - 1) {
            stopAuto();
            draw();
            return;
          }
          stepIdx += 1;
          draw();
        }, 1450);
        activeIntervals.push(autoTimer);
        draw();
      });
    }
    draw();
  }

  function mountBebrasBox(host, puzzleId, unitId) {
    const p = (PB.BEBRAS_PUZZLES || []).find((x) => x.id === puzzleId);
    if (!host || !p) return;
    const rec = state.bebras[p.id] || {};
    const solved = Boolean(rec.correct);

    host.className = "bebras-card";
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="role-chip quiz">${esc(p.ctConcept)}</span>
        <span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${solved ? "var(--mint)" : "var(--coral)"};">${solved ? "已解開（存於雲端）" : "難度：" + esc(p.difficulty)}</span>
      </div>
      <p style="margin:0;color:var(--ink);font-weight:700;">${esc(p.story)}</p>
      <div style="background:#fff;border-radius:12px;padding:6px;border:1px solid var(--line);">${p.svg}</div>
      <div class="quiz-q" style="color:var(--violet);margin:0;">${esc(p.question)}</div>
      <div class="quiz-opts" style="grid-template-columns:repeat(2,minmax(0,1fr));">${p.options
        .map((o, idx) => {
          let cls = "";
          if (rec.selected === idx) cls = solved ? "correct" : "wrong";
          else if (solved && idx === p.correct) cls = "correct";
          return `<button type="button" class="quiz-opt ${cls}" data-bi="${idx}">${esc(o)}</button>`;
        })
        .join("")}</div>
      <div class="btn-row" style="margin-top:2px;">
        <button type="button" class="btn btn-sm" data-b-hint="1">顯示思考提示</button>
        <button type="button" class="btn btn-sm btn-amber" data-b-disc="1">延伸思考問題</button>
      </div>
      <div class="drill-hint-box" data-box="hint" hidden><strong>提示：</strong>${esc(p.hint)}</div>
      <div class="drill-hint-box" data-box="disc" hidden style="background:var(--sky-soft);border-color:var(--sky);"><strong>延伸討論：</strong><ul style="margin:4px 0 0 18px;padding:0;">${p.discussion.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></div>
      <div class="quiz-fb ${rec.selected !== undefined ? (solved ? "show ok" : "show bad") : ""}">${rec.selected !== undefined ? (solved ? esc(p.explain) : "這題藏有運算思維陷阱喔！點「顯示思考提示」再推演一次！") : ""}</div>
      <div class="form-field" style="margin:4px 0 0;">
        <label>我的電腦解題思路筆記（自動同步雲端）：</label>
        <textarea class="text-area" data-b-note="1" style="min-height:52px;" placeholder="寫下你是怎麼一步步推論出答案的...">${esc(rec.note || "")}</textarea>
      </div>`;

    host.querySelector('[data-b-hint="1"]').addEventListener("click", () => {
      const b = host.querySelector('[data-box="hint"]');
      b.hidden = !b.hidden;
    });
    host.querySelector('[data-b-disc="1"]').addEventListener("click", () => {
      const b = host.querySelector('[data-box="disc"]');
      b.hidden = !b.hidden;
    });
    host.querySelectorAll(".quiz-opt").forEach((btn) =>
      btn.addEventListener("click", () => {
        const pick = Number(btn.dataset.bi);
        const ok = pick === p.correct;
        recordBebras(p.id, unitId, p.title, { selected: pick, correct: ok });
        mountBebrasBox(host, puzzleId, unitId);
      }),
    );
    host.querySelector('[data-b-note="1"]').addEventListener("input", (e) => {
      recordBebras(p.id, unitId, p.title, { note: e.target.value });
    });
  }

  // ===== Integrated MCQ Deck (All 32 Code Reading Questions right inside slides!) =====
  function mountMCQDeck(container, slide) {
    const ids = slide.readingIds || [];
    const qs = ids.map((id) => (PB.READING_QUESTIONS || []).find((x) => x.id === id)).filter(Boolean);
    if (!qs.length) return;
    let activePos = 0;

    function draw() {
      const q = qs[activePos];
      const rec = state.checks[q.id];
      const solved = Boolean(rec?.correct);

      const explainHtml = q.explain
        ? esc(q.explain)
        : `${Array.isArray(q.trace) && q.trace.length ? `<ul style="margin:0 0 6px 18px;padding:0;">${q.trace.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}${q.takeaway ? `<div><strong>核心重點：</strong>${esc(q.takeaway)}</div>` : "答對了！"}`;

      container.innerHTML = `
        <div class="practice-tabs">
          ${qs
            .map((item, i) => {
              const r = state.checks[item.id];
              const cls = r?.correct ? "is-done" : r && !r.correct ? "is-wrong" : "";
              return `<button type="button" class="practice-tab ${i === activePos ? "active" : ""} ${cls}" data-mpos="${i}">
                <span>${r?.correct ? "[通關]" : `第 ${i + 1} 題`}</span>
                <span>${esc(item.title)}</span>
              </button>`;
            })
            .join("")}
        </div>
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="role-chip teach">${esc(q.tag || "程式碼識讀")}</span>
                <span style="font-family:var(--font-mono);font-size:calc(15px * var(--fs-scale));color:var(--muted);">${activePos + 1} / ${qs.length}</span>
              </div>
              <div class="card-h">${esc(q.title)}</div>
              ${q.code ? `<div style="margin-top:8px;">${renderCodeStatic(q.code)}</div>` : `<div class="w-card peach" style="margin-top:8px;"><p style="margin:0;font-weight:700;">這是一道觀念邏輯推演題，請仔細閱讀右側題幹與條件！</p></div>`}
            </div>
            ${slide.image ? `<div class="photo-card" style="margin-top:6px;"><img src="${esc(slide.image)}" alt="${esc(slide.imageAlt || "")}" style="height:115px;" /></div>` : ""}
          </div>
          <div class="quiz-box" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div class="quiz-q">${esc(q.question)}</div>
              <div class="quiz-opts">${q.options
                .map((opt, idx) => {
                  let cls = "";
                  if (rec && rec.selected === idx) cls = rec.correct ? "correct" : "wrong";
                  else if (solved && idx === q.correct) cls = "correct";
                  return `<button type="button" class="quiz-opt ${cls}" data-opt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`;
                })
                .join("")}</div>
              <div class="quiz-fb ${rec ? (solved ? "show ok" : "show bad") : ""}">${rec ? (solved ? explainHtml : "還差一點！別急著猜，試著一步步畫圖或追蹤變數變化再選一次！") : ""}</div>
            </div>
            <div class="btn-row" style="justify-content:space-between;margin-top:12px;">
              <button type="button" class="btn btn-sm" data-mnav="-1" ${activePos === 0 ? "disabled" : ""}>← 上一題</button>
              <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--mint);">本組已通關 ${qs.filter((x) => state.checks[x.id]?.correct).length} / ${qs.length} 題</span>
              <button type="button" class="btn btn-sm btn-primary" data-mnav="1" ${activePos === qs.length - 1 ? "disabled" : ""}>下一題 →</button>
            </div>
          </div>
        </div>`;

      container.querySelectorAll("[data-mpos]").forEach((b) =>
        b.addEventListener("click", () => {
          activePos = Number(b.dataset.mpos);
          draw();
        }),
      );
      container.querySelectorAll("[data-mnav]").forEach((b) =>
        b.addEventListener("click", () => {
          activePos = Math.max(0, Math.min(qs.length - 1, activePos + Number(b.dataset.mnav)));
          draw();
        }),
      );
      container.querySelectorAll("[data-opt]").forEach((b) =>
        b.addEventListener("click", () => {
          const pick = Number(b.dataset.opt);
          const ok = pick === q.correct;
          recordCheck(q.id, slide._unitId, q.title, pick, ok);
          draw();
        }),
      );
    }
    draw();
  }

  function openInColabLab(code, title, inputs) {
    try {
      sessionStorage.setItem(
        "telearn_lab_handoff_code",
        JSON.stringify({ code: String(code || ""), title: String(title || "課堂練習"), inputs: Array.isArray(inputs) ? inputs : [] }),
      );
    } catch {}
    global.open("/lab", "_blank", "noopener");
  }

  // ===== Integrated Python Coding Dojo (All Auto-Graded Pyodide Labs right inside slides!) =====
  function mountCodeDojo(container, slide) {
    const ids = slide.drillIds || [];
    const drills = ids.map((id) => ({ id, ...(C.DRILLS && C.DRILLS[id]) })).filter((d) => d.title);
    if (!drills.length) return;
    let activePos = 0;

    function draw() {
      cleanupSlideResources();
      const d = drills[activePos];
      const rec = state.labs[d.id] || {};
      const passed = Boolean(rec.passed);

      container.innerHTML = `
        <div class="practice-tabs">
          ${drills
            .map((item, i) => {
              const ok = Boolean(state.labs[item.id]?.passed);
              return `<button type="button" class="practice-tab ${i === activePos ? "active" : ""} ${ok ? "is-done" : ""}" data-dpos="${i}">
                <span>${ok ? "[PASS]" : `關卡 ${i + 1}`}</span>
                <span>${esc((item.label || item.title).replace(/^任務\s*\d+\s*｜/, ""))}</span>
              </button>`;
            })
            .join("")}
        </div>
        <div class="split-2">
          <div style="display:flex;flex-direction:column;">
            <textarea class="code-input" id="dojo-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="dojo-run-btn">執行並自動批改</button>
              <button type="button" class="btn btn-sm" id="dojo-hint-btn">思考提示</button>
              <button type="button" class="btn btn-sm" id="dojo-reset-btn">還原起始碼</button>
              <button type="button" class="btn btn-sm" id="dojo-colab-btn" style="background:#eef6ff;border-color:#bfdbfe;color:#1d4ed8;">在空白筆記本測試 ↗</button>
              <button type="button" class="btn btn-sm btn-amber" id="dojo-sol-btn" style="${teacherMode ? "" : "display:none;"}">講師參考解答</button>
            </div>
            <div class="drill-hint-box" id="dojo-hint-box" hidden><strong>提示：</strong>${esc(d.hint || "試著先印出中間變數檢查！")}</div>
            <div class="console-box" id="dojo-console">按下「執行並自動批改」，Pyodide 會在你的瀏覽器直接執行 Python 並自動存檔至雲端！</div>
          </div>
          <div class="w-card violet" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="role-chip ${passed ? "handout" : "student"}">${passed ? "本關已通過" : d.difficulty ? `Python ${esc(d.difficulty)}挑戰` : "Python 實作挑戰"}</span>
                <span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--muted);">已通關 ${drills.filter((x) => state.labs[x.id]?.passed).length} / ${drills.length} 關</span>
              </div>
              <div class="card-h" style="margin-top:8px;font-size:calc(17.5px * var(--fs-scale));">${esc(d.title)}</div>
              ${Array.isArray(d.concepts) && d.concepts.length ? `<div class="mc-concepts">${d.concepts.map((c) => `<span class="mc-concept-pill">${esc(c)}</span>`).join("")}</div>` : ""}
              <p style="margin:4px 0 8px;">${d.desc}</p>
              ${d.sampleIO ? `<div class="mc-io-box" style="margin-bottom:8px;">${d.sampleIO.input ? `<strong>範例輸入：</strong>${esc(d.sampleIO.input)}\n` : ""}<strong>預期結果：</strong>${esc(d.sampleIO.output)}</div>` : ""}
              ${d.thinkChallenge ? `<div class="mc-challenge-box" style="margin-bottom:8px;"><strong>思考挑戰：</strong>${d.thinkChallenge}</div>` : ""}
              <div class="test-list" id="dojo-tests">
                ${(d.tests || [])
                  .map(
                    (t) =>
                      `<div class="test-item ${passed ? "pass" : ""}"><span>${esc(t.label)}</span><span class="test-badge">${passed ? "PASS" : "待測試"}</span></div>`,
                  )
                  .join("")}
              </div>
            </div>
            <div class="btn-row" style="justify-content:space-between;">
              <button type="button" class="btn btn-sm" data-dnav="-1" ${activePos === 0 ? "disabled" : ""}>← 上一關</button>
              <button type="button" class="btn btn-sm btn-mint" data-dnav="1" ${activePos === drills.length - 1 ? "disabled" : ""}>下一關 →</button>
            </div>
          </div>
        </div>`;

      const initialCode = rec.code || d.starter || "";
      const ed = mountCodeMirror($("dojo-cm-ta"), initialCode, (val) => {
        state.labs[d.id] = { ...(state.labs[d.id] || {}), unitId: slide._unitId, title: d.title, code: val, updatedAt: Date.now() };
        persistState(false);
      });

      $("dojo-hint-btn").addEventListener("click", () => {
        const b = $("dojo-hint-box");
        b.hidden = !b.hidden;
      });
      $("dojo-reset-btn").addEventListener("click", () => {
        ed.set(d.starter || "");
      });
      $("dojo-colab-btn").addEventListener("click", () => {
        openInColabLab(ed.get(), d.label || d.title, []);
      });
      $("dojo-sol-btn").addEventListener("click", () => {
        if (d.solution) ed.set(d.solution);
      });

      $("dojo-run-btn").addEventListener("click", async () => {
        const btn = $("dojo-run-btn");
        const con = $("dojo-console");
        const testEl = $("dojo-tests");
        const code = ed.get();
        btn.disabled = true;
        btn.textContent = "批改中…";
        con.classList.remove("has-error");
        try {
          const res = await runDrillGrader(code, d.tests);
          if (res.error) {
            con.classList.add("has-error");
            con.textContent = friendlyPyError(res.error);
            recordLab(d.id, slide._unitId, d.title, code, false);
          } else {
            const allOk = res.results.length > 0 && res.results.every((r) => r.ok);
            testEl.innerHTML = res.results
              .map(
                (r) =>
                  `<div class="test-item ${r.ok ? "pass" : "fail"}"><span>${esc(r.label)}${r.ok ? "" : `<br><small style="color:var(--coral);">實際得到：${esc(r.got)}（期望 ${esc(r.expected)}）</small>`}</span><span class="test-badge">${r.ok ? "PASS" : "FAIL"}</span></div>`,
              )
              .join("");
            con.textContent =
              (res.stdout.trim() ? `程式輸出：\n${res.stdout.trim()}\n\n` : "") +
              (allOk ? "[PASS] 全部測資通過！紀錄與程式碼已自動同步雲端！" : "尚有測資未通過，對照右側期望值微調看看！");
            recordLab(d.id, slide._unitId, d.title, code, allOk);
            if (allOk) {
              // Refresh tabs badge without losing output
              const tab = container.querySelector(`[data-dpos="${activePos}"]`);
              if (tab) {
                tab.classList.add("is-done");
                tab.firstElementChild.textContent = "[PASS]";
              }
            }
          }
        } catch (err) {
          con.classList.add("has-error");
          con.textContent = err.message;
        } finally {
          btn.disabled = false;
          btn.textContent = "執行並自動批改";
        }
      });

      container.querySelectorAll("[data-dpos]").forEach((b) =>
        b.addEventListener("click", () => {
          activePos = Number(b.dataset.dpos);
          draw();
        }),
      );
      container.querySelectorAll("[data-dnav]").forEach((b) =>
        b.addEventListener("click", () => {
          activePos = Math.max(0, Math.min(drills.length - 1, activePos + Number(b.dataset.dnav)));
          draw();
        }),
      );
    }
    draw();
  }

  // ===== Main Slide Renderer =====
  function renderCurrentSlide() {
    cleanupSlideResources();
    const stage = $("deck-stage");
    const slide = allSlides[currentIdx];
    if (!stage || !slide) return;

    const topHtml =
      slide.layout === "hero"
        ? ""
        : `<div class="slide-top">
            <div>
              <div class="slide-kicker">${slide._unitBadge ? `${esc(slide._unitBadge)} · ` : ""}${esc(slide.kicker || slide._unitTitle)}</div>
              <h2 class="slide-title">${slide.title}</h2>
            </div>
            ${slide.chip ? `<span class="role-chip ${esc(slide.chipKind || "teach")}">${esc(slide.chip)}</span>` : ""}
          </div>
          ${slide.teacherNote ? `<div class="teacher-note"><strong>講師引導：</strong>${slide.teacherNote}</div>` : ""}`;

    stage.classList.remove("anim-next", "anim-prev");
    void stage.offsetWidth;
    stage.classList.add(slideDir === "prev" ? "anim-prev" : "anim-next");
    stage.innerHTML = `${topHtml}<div class="slide-body" id="slide-body-mount"></div>`;
    const body = $("slide-body-mount");
    const uid = slide._unitId;

    // 1. HERO OPENER (Beloved full-bleed warm sunlit opener with interactive ambient light-prism canvas!)
    if (slide.layout === "hero") {
      body.style.justifyContent = "space-between";
      body.innerHTML = `
        <div class="photo-hero" id="hero-stage-box" style="flex:1;min-height:270px;">
          <img src="${esc(slide.image || "/assets/hero-studio.jpg")}" alt="${esc(slide.imageAlt || "陽光溫馨的幾何光學創作工作台")}" />
          <canvas class="hero-fx-canvas" id="hero-fx-canvas"></canvas>
          <div class="photo-hero-body">
            <div style="font-family:var(--font-display);font-size:calc(15px * var(--fs-scale));font-weight:800;letter-spacing:0.08em;color:#ffd57e;text-transform:uppercase;">${esc(slide.eyebrow || "TELEARN 得能教育 · 從點子到作品：數位創造者 × 思維 × AI 互動工坊")}</div>
            <h1>${slide.headline}</h1>
            <p>${slide.lead}</p>
            <div class="btn-row" style="margin-top:14px;">
              <button type="button" class="btn btn-primary" id="hero-start-btn">開始破冰聊天與探索 →</button>
              <a href="/assignments" class="btn" style="text-decoration:none;background:rgba(255,255,255,0.92);">課後作業與 AI 協作</a>
            </div>
          </div>
        </div>
        <div class="grid-4">
          ${(slide.pillars || [])
            .map(
              (p) => `<div class="w-card ${esc(p.tone || "peach")} spotlight-card" style="padding:12px 14px;cursor:pointer;" data-jump-unit="${esc(p.jumpUnit || "")}">
                <div class="num-pill ${esc(p.pillTone || "")}" style="width:auto;padding:0 9px;">${esc(p.tag)}</div>
                <div class="card-h">${esc(p.title)}</div>
                <p>${esc(p.desc)}</p>
              </div>`,
            )
            .join("")}
        </div>`;

      // Calm at rest; emits soft golden/mint prism ripples ONLY when hovering/clicking the hero!
      const hCanvas = $("hero-fx-canvas");
      const hBox = $("hero-stage-box");
      if (hCanvas && hBox) {
        const ctx = hCanvas.getContext("2d");
        const ripples = [];
        let running = false;
        let lastMove = 0;
        const spawnRipple = (clientX, clientY, big) => {
          const rect = hBox.getBoundingClientRect();
          const x = clientX - rect.left;
          const y = clientY - rect.top;
          const colors = ["#ffd57e", "#7de8d0", "#ff9ec7", "#bae6fd"];
          ripples.push({
            x,
            y,
            r: big ? 10 : 6,
            maxR: big ? 140 : 62,
            a: big ? 0.52 : 0.28,
            col: colors[ripples.length % colors.length],
          });
          if (!running) {
            running = true;
            activeRafs.push(requestAnimationFrame(tickHero));
          }
        };
        const tickHero = () => {
          if (!hCanvas.isConnected) { running = false; return; }
          const w = hCanvas.clientWidth || 800;
          const h = hCanvas.clientHeight || 300;
          if (hCanvas.width !== w || hCanvas.height !== h) { hCanvas.width = w; hCanvas.height = h; }
          ctx.clearRect(0, 0, w, h);
          for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += (rp.maxR - rp.r) * 0.1 + 1.1;
            rp.a -= 0.018;
            if (rp.a <= 0 || rp.r >= rp.maxR) { ripples.splice(i, 1); continue; }
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.strokeStyle = rp.col;
            ctx.globalAlpha = rp.a;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          if (ripples.length > 0) {
            activeRafs.push(requestAnimationFrame(tickHero));
          } else {
            running = false;
          }
        };
        hBox.addEventListener("mousemove", (ev) => {
          const now = performance.now();
          if (now - lastMove > 140) { lastMove = now; spawnRipple(ev.clientX, ev.clientY, false); }
        });
        hBox.addEventListener("click", (ev) => spawnRipple(ev.clientX, ev.clientY, true));
      }

      $("hero-start-btn").addEventListener("click", () => goToSlide(currentIdx + 1));
      body.querySelectorAll("[data-jump-unit]").forEach((card) => {
        const ju = card.dataset.jumpUnit;
        if (!ju) return;
        card.addEventListener("click", () => {
          const found = allSlides.findIndex((s) => s._unitId === ju);
          if (found >= 0) goToSlide(found);
        });
      });
      return;
    }

    // 2. MUSIC SYNTH STUDIO (Beloved 10-second Music Synthesizer with presets!)
    if (slide.layout === "music-synth") {
      body.innerHTML = `
        <div class="pill-bar" id="synth-preset-bar">
          ${Object.entries(SYNTH_PRESETS)
            .map(([k, v], i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-sp="${k}">${esc(v.label)}</button>`)
            .join("")}
        </div>
        <div class="split-2">
          <div style="display:flex;flex-direction:column;">
            <textarea class="code-input" id="synth-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="synth-run-btn">執行並播放旋律</button>
              <button type="button" class="btn btn-sm" id="synth-reset-btn">還原旋律</button>
            </div>
            <div class="console-box" id="synth-console">切換上方曲目，或把 BPM 改成 180、音符換成 "C5"，按執行立刻試聽！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="photo-card"><img src="/assets/lab-synth-visual.jpg" alt="陽光奶油色桌面合成器" /></div>
            <div class="visual-stage" id="synth-visual" style="flex:1;min-height:145px;">
              <span style="color:var(--muted);font-size:calc(15px * var(--fs-scale));text-align:center;">按下左側「執行並播放旋律」，這裡會跳出即時音波條並播放你的 Python 音樂！</span>
            </div>
          </div>
        </div>`;

      let curPreset = "twinkle";
      const ed = mountCodeMirror($("synth-cm-ta"), SYNTH_PRESETS.twinkle.code);
      body.querySelectorAll("[data-sp]").forEach((btn) =>
        btn.addEventListener("click", () => {
          curPreset = btn.dataset.sp;
          body.querySelectorAll("[data-sp]").forEach((b) => b.classList.toggle("active", b === btn));
          ed.set(SYNTH_PRESETS[curPreset].code);
        }),
      );
      $("synth-reset-btn").addEventListener("click", () => ed.set(SYNTH_PRESETS[curPreset].code));
      $("synth-run-btn").addEventListener("click", async () => {
        const btn = $("synth-run-btn");
        const con = $("synth-console");
        const vis = $("synth-visual");
        btn.disabled = true;
        btn.textContent = "演奏中…";
        con.classList.remove("has-error");
        try {
          const res = await runPythonScript(ed.get());
          if (res.error) {
            con.classList.add("has-error");
            con.textContent = friendlyPyError(res.error);
          } else {
            const clean = [];
            res.stdout
              .trim()
              .split("\n")
              .forEach((l) => {
                if (l.startsWith("__DEMO_SYNTH__")) playSynthNotes(JSON.parse(l.slice("__DEMO_SYNTH__".length)), vis);
                else clean.push(l);
              });
            con.textContent = clean.join("\n") || "> 演奏成功！試著改改 BPM 或 WAVE！";
          }
        } catch (e) {
          con.classList.add("has-error");
          con.textContent = e.message;
        } finally {
          btn.disabled = false;
          btn.textContent = "執行並播放旋律";
        }
      });
      return;
    }

    // 3. 15-LINE VISUAL MAGIC (Spirograph / Pixel Art / Password Meter)
    if (slide.layout === "magic-studio") {
      const PIXEL_PALETTE = ["#2d2a42", "#38bdf8", "#fbbf24", "#fb7185", "#a78bfa", "#34d399"];
      body.innerHTML = `
        <div class="pill-bar" id="magic-tabs">
          <button type="button" class="pill-btn active" data-magic="art">彩虹幾何星雲</button>
          <button type="button" class="pill-btn" data-magic="pixel">彩色像素畫板</button>
          <button type="button" class="pill-btn" data-magic="pwd">密碼破解時間儀</button>
        </div>
        <div class="split-2">
          <div style="display:flex;flex-direction:column;">
            <textarea class="code-input" id="magic-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="magic-run-btn">執行看即時畫面</button>
              <button type="button" class="btn btn-sm" id="magic-reset-btn">還原範例</button>
            </div>
            <div class="console-box" id="magic-console">切換上方分頁，改動任何角度、顏色或密碼文字再按下執行！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="photo-card"><img src="/assets/studio-pixel-spirograph.jpg" alt="陽光桌面上的彩虹幾何星雲與彩色玻璃像素畫" style="height:125px;" /></div>
            <div class="visual-stage" id="magic-visual" style="flex:1;min-height:190px;"></div>
          </div>
        </div>`;

      let curMagic = "art";
      const ed = mountCodeMirror($("magic-cm-ta"), C.MAGIC_DEMOS?.art?.code || "");
      const loadMagic = (k) => {
        curMagic = k;
        body.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.magic === k));
        ed.set(C.MAGIC_DEMOS?.[k]?.code || "");
        $("magic-visual").innerHTML = `<span style="color:var(--muted);text-align:center;">按下左側「執行看即時畫面」看 ${esc(C.MAGIC_DEMOS?.[k]?.title || k)}！</span>`;
      };
      body.querySelectorAll("#magic-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadMagic(b.dataset.magic)));
      $("magic-reset-btn").addEventListener("click", () => loadMagic(curMagic));
      $("magic-run-btn").addEventListener("click", async () => {
        const btn = $("magic-run-btn");
        const con = $("magic-console");
        const vis = $("magic-visual");
        btn.disabled = true;
        con.classList.remove("has-error");
        try {
          const res = await runPythonScript(ed.get());
          if (res.error) {
            con.classList.add("has-error");
            con.textContent = friendlyPyError(res.error);
          } else {
            const clean = [];
            res.stdout
              .trim()
              .split("\n")
              .forEach((l) => {
                if (l.startsWith("__DEMO_ART__")) {
                  const segs = JSON.parse(l.slice("__DEMO_ART__".length));
                  const lines = (Array.isArray(segs) ? segs : [])
                    .map((s) => `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${esc(s.color || "#f45d48")}" stroke-width="2.2" stroke-linecap="round" opacity="0.92"/>`)
                    .join("");
                  vis.innerHTML = `<svg viewBox="0 0 320 240" style="width:100%;max-width:360px;aspect-ratio:4/3;height:auto;margin:0 auto;display:block;background:#201e30;border-radius:14px;">${lines}</svg>`;
                } else if (l.startsWith("__DEMO_PIXEL__")) {
                  const grid = JSON.parse(l.slice("__DEMO_PIXEL__".length));
                  const cols = grid[0] ? grid[0].length : 9;
                  vis.innerHTML = `<div class="pixel-grid" style="grid-template-columns:repeat(${cols},22px);">${grid.map((row) => row.map((v) => `<div class="pixel-cell" style="background:${PIXEL_PALETTE[Number(v) % PIXEL_PALETTE.length] || "#2d2a42"};"></div>`).join("")).join("")}</div>`;
                } else if (l.startsWith("__DEMO_PWD__")) {
                  const d = JSON.parse(l.slice("__DEMO_PWD__".length));
                  const col = d.score >= 80 ? "#059669" : d.score >= 50 ? "#d97706" : "#e11d74";
                  vis.innerHTML = `<div style="width:100%;text-align:center;"><div style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);font-weight:800;">GPU 暴力破解估計</div><div style="font-family:var(--font-display);font-size:calc(28px * var(--fs-scale));font-weight:900;color:${col};margin:6px 0;">${esc(d.label)}</div><div style="height:10px;border-radius:999px;background:rgba(114,98,148,0.15);overflow:hidden;margin:8px 0;"><div style="height:100%;width:${d.score}%;background:${col};"></div></div><div style="font-size:calc(15px * var(--fs-scale));color:var(--ink-secondary);">字元池 ${d.pool} · 長度 ${d.len} · 分數 ${d.score}/100</div></div>`;
                } else clean.push(l);
              });
            con.textContent = clean.join("\n") || "> 渲染成功！";
          }
        } catch (e) {
          con.classList.add("has-error");
          con.textContent = e.message;
        } finally {
          btn.disabled = false;
        }
      });
      loadMagic("art");
      return;
    }

    // 4. PHOTO + INTERACTIVE SPOTLIGHT CARDS (+ optional QA / Quiz / Fill / Code / Diagram)
    if (slide.layout === "photo-cards") {
      const cardList = slide.cards || [];
      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="photo-card tall" style="flex:${slide.qa ? "0 0 auto" : "1"};">
              <img src="${esc(slide.image)}" alt="${esc(slide.imageAlt || "")}" />
              ${slide.photoTitle || slide.photoDesc ? `<div class="photo-card-body">${slide.photoTitle ? `<div class="card-h">${slide.photoTitle}</div>` : ""}${slide.photoDesc ? `<p>${slide.photoDesc}</p>` : ""}</div>` : ""}
            </div>
            ${slide.qa ? `<div id="pc-qa"></div>` : ""}
            ${slide.diagram ? `<div class="concept-svg-wrap">${DIAG.render(slide.diagram)}</div>` : ""}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;justify-content:center;">
            ${cardList.length > 1 ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--muted);">點擊任一卡片可聚光放大，或用「逐張揭曉」帶動課堂討論</span>
              <div class="btn-row" style="margin:0;">
                <button type="button" class="btn btn-sm btn-violet" id="pc-step-btn">逐張揭曉 ▶</button>
                <button type="button" class="btn btn-sm" id="pc-showall-btn">全部顯示</button>
              </div>
            </div>` : ""}
            ${cardList
              .map(
                (c, i) => `<div class="w-card ${esc(c.tone || "")} spotlight-card" data-pci="${i}" style="padding:13px 16px;">
                  ${c.pill ? `<div class="num-pill ${esc(c.pillTone || "")}" style="width:auto;padding:0 9px;">${esc(c.pill)}</div>` : ""}
                  <div class="card-h">${c.title}</div>
                  <p>${c.body}</p>
                </div>`,
              )
              .join("")}
            ${slide.refCode ? `<div class="w-card">${slide.refCodeTitle ? `<div class="card-h">${esc(slide.refCodeTitle)}</div>` : ""}${renderCodeStatic(slide.refCode)}</div>` : ""}
            ${slide.quizKey ? `<div id="pc-quiz"></div>` : ""}
            ${slide.fill ? `<div id="pc-fill"></div>` : ""}
          </div>
        </div>`;

      const spCards = Array.from(body.querySelectorAll(".spotlight-card"));
      let focusIdx = -1;
      let revealCount = spCards.length;
      const syncCards = () => {
        spCards.forEach((el, idx) => {
          el.classList.toggle("is-hidden-step", idx >= revealCount);
          el.classList.toggle("is-focus", focusIdx === idx);
          el.classList.toggle("is-dim", focusIdx >= 0 && focusIdx !== idx && idx < revealCount);
        });
      };
      spCards.forEach((el, idx) =>
        el.addEventListener("click", () => {
          if (idx >= revealCount) { revealCount = idx + 1; focusIdx = idx; }
          else { focusIdx = focusIdx === idx ? -1 : idx; }
          syncCards();
        }),
      );
      if ($("pc-step-btn")) {
        $("pc-step-btn").addEventListener("click", () => {
          if (revealCount >= spCards.length) {
            revealCount = 1;
            focusIdx = 0;
          } else {
            revealCount += 1;
            focusIdx = revealCount - 1;
          }
          syncCards();
        });
      }
      if ($("pc-showall-btn")) {
        $("pc-showall-btn").addEventListener("click", () => {
          revealCount = spCards.length;
          focusIdx = -1;
          syncCards();
        });
      }
      if (slide.qa) mountQABlock($("pc-qa"), slide.qa, uid);
      if (slide.quizKey) mountInlineQuiz($("pc-quiz"), slide.quizKey, uid);
      if (slide.fill) mountFillBlock($("pc-fill"), slide.fill, uid);
      return;
    }

    // 5. JEVONS PARADOX
    if (slide.layout === "jevons") {
      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${(slide.cards || []).map((c) => `<div class="w-card ${esc(c.tone || "")}"><div class="num-pill ${esc(c.pillTone || "")}">${esc(c.pill)}</div><div class="card-h">${c.title}</div><p>${c.body}</p></div>`).join("")}
          </div>
          <div class="w-card violet">
            <div class="card-h">互動模擬：楊立昆演講 × 傑文斯悖論（拖動 AI 效率倍數！）</div>
            <div style="display:flex;align-items:center;gap:10px;margin:8px 0;">
              <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;">AI 工具效率提升：<strong id="jev-val" style="color:var(--violet);">5</strong> 倍</span>
              <input type="range" id="jev-slider" min="1" max="10" value="5" style="flex:1;" />
            </div>
            <div id="jev-visual" class="visual-stage" style="flex:1;"></div>
            <p id="jev-msg" style="margin-top:8px;font-weight:800;color:var(--ink);"></p>
          </div>
        </div>`;
      const updateJev = () => {
        const k = Number($("jev-slider").value);
        $("jev-val").textContent = k;
        const costPct = Math.round(100 / k);
        const projectsPct = Math.min(100, Math.round(18 + k * 8.2));
        const archPct = Math.min(100, Math.round(25 + k * 7.5));
        $("jev-visual").innerHTML = renderBarsHTML("效率上升後，世界發生的變化：", [
          { label: "單一程式開發成本（大幅下降）", val: costPct, unit: "%", pct: costPct },
          { label: "人們想做的軟體與點子總量（爆發）", val: k * 3, unit: "x", pct: projectsPct },
          { label: "懂系統架構與驗證人才的價值", val: archPct, unit: "分", pct: archPct },
        ]);
        $("jev-msg").textContent =
          k >= 6
            ? `效率提升 ${k} 倍：過去只有大團隊做得到的點子，現在一個人就能實現——懂架構與問題定義的人反而更搶手！`
            : `效率提升 ${k} 倍：試著把滑桿拉到 8～10 倍，看傑文斯悖論如何讓總需求逆勢大爆發！`;
      };
      $("jev-slider").addEventListener("input", updateJev);
      updateJev();
      return;
    }

    // 6. CMU FLIP CARDS + SOP MULTIPLIER
    if (slide.layout === "cmu-sop") {
      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:calc(15.8px * var(--fs-scale));">CMU 五位教授座談〈Are We Cooked?〉六大觀點（點擊卡片翻開）</strong>
              <button type="button" class="btn btn-sm" id="cmu-toggle-all">全部翻開</button>
            </div>
            <div class="split-even" id="cmu-cards-grid" style="gap:8px;">
              ${(C.CMU_CARDS || [])
                .map((card) => `<div class="reveal-card"><div class="rc-tag">${esc(card.tag)}</div><div class="rc-q">${esc(card.q)}</div><div class="rc-hint">點擊翻開</div><div class="rc-body">${card.body}</div></div>`)
                .join("")}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card peach" style="padding:12px 14px;">
              <div class="card-h">5 步驟人機協作 SOP × 能力放大乘數（試著把「基數」拉到 0！）</div>
              <p><strong>1. 定規格</strong> → <strong>2. 親手寫核心</strong> → <strong>3. 帶架構請 AI 擴充</strong> → <strong>4. 口譯＋邊界抓錯</strong> → <strong>5. 客製發表</strong>。</p>
              <div style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:calc(15px * var(--fs-scale));font-weight:800;">
                <span>你的思考架構基數 <strong id="mult-base-val" style="color:var(--coral);">3</strong></span>
                <input type="range" id="mult-base" min="0" max="10" value="3" style="flex:1;" />
                <span>× AI 倍數 <strong id="mult-ai-val" style="color:var(--violet);">10</strong></span>
                <input type="range" id="mult-ai" min="1" max="20" value="10" style="flex:1;" />
                <span class="grad-text" style="font-size:calc(20px * var(--fs-scale));" id="mult-score">30</span>
              </div>
              <div id="mult-verdict" style="margin-top:6px;padding:6px 10px;border-radius:8px;font-size:calc(15px * var(--fs-scale));font-weight:800;"></div>
            </div>
            <div id="cmu-quiz" style="flex:1;"></div>
          </div>
        </div>`;
      const cards = Array.from(body.querySelectorAll(".reveal-card"));
      cards.forEach((c) => c.addEventListener("click", () => c.classList.toggle("open")));
      $("cmu-toggle-all").addEventListener("click", () => {
        const allOpen = cards.every((c) => c.classList.contains("open"));
        cards.forEach((c) => c.classList.toggle("open", !allOpen));
      });
      const updM = () => {
        const b = Number($("mult-base").value);
        const a = Number($("mult-ai").value);
        const total = b * a;
        $("mult-base-val").textContent = b;
        $("mult-ai-val").textContent = a;
        $("mult-score").textContent = total;
        const v = $("mult-verdict");
        if (b === 0) {
          v.style.background = "var(--rose-soft)";
          v.style.color = "var(--rose)";
          v.textContent = `警訊：0 × ${a} = 0！如果完全不懂規則與架構、只當複製貼上機，AI 放大再多倍依然是 0！`;
        } else {
          v.style.background = "var(--mint-soft)";
          v.style.color = "var(--mint)";
          v.textContent = `打好基數 ${b} × AI 放大 ${a} 倍 = ${total} 分戰力！這就是我們先打穩思考與程式底層的原因！`;
        }
      };
      $("mult-base").addEventListener("input", updM);
      $("mult-ai").addEventListener("input", updM);
      updM();
      if (slide.quizKey) mountInlineQuiz($("cmu-quiz"), slide.quizKey, uid);
      return;
    }

    // 7. KNUTH 5 PROPERTIES
    if (slide.layout === "knuth") {
      const CASES = [
        "違反「有限性（Finiteness）」！演算法必須在有限步驟內結束並交出答案；永遠不停的迴圈會讓程式凍結當機。",
        "違反「明確性（Definiteness）」！「隨便算一算」對人已經很模糊，電腦根本不知道要做加法、減法還是乘法！",
        "違反「有效性（Effectiveness）」！演算法的每一步都必須是可行且能用基本運算完成的，不能要求電腦做不存在的魔法。",
      ];
      body.innerHTML = `
        <div class="grid-5">
          <div class="w-card peach"><div class="num-pill">01</div><div class="card-h">輸入 Input</div><p>有 0 個或多個放進去的資料（例：要做加法，要知道哪兩個數相加）。</p></div>
          <div class="w-card sky"><div class="num-pill sky">02</div><div class="card-h">輸出 Output</div><p>至少要產出 1 個明確結果（例：算出兩數總和答案）。</p></div>
          <div class="w-card violet"><div class="num-pill violet">03</div><div class="card-h">明確性 Definiteness</div><p>每一步絕不能模糊！（說「加一點鹽」電腦一定做錯）。</p></div>
          <div class="w-card mint"><div class="num-pill mint">04</div><div class="card-h">有限性 Finiteness</div><p>必須在有限步驟內做完！「從 1 一直加永遠不停」不是合格演算法。</p></div>
          <div class="w-card peach"><div class="num-pill">05</div><div class="card-h">有效性 Effectiveness</div><p>每一步都是電腦實際做得到的方法，不能要求「憑空變魔法」。</p></div>
        </div>
        <div class="w-card violet" style="flex:1;">
          <div class="card-h">課堂快問快答：點擊下列情境，看看它違反了哪一個特性！</div>
          <div class="pill-bar" id="knuth-tabs" style="margin-top:6px;">
            <button type="button" class="pill-btn active" data-kn="0">情境 A：「把 1, 2, 3... 一直加下去，不要停」</button>
            <button type="button" class="pill-btn" data-kn="1">情境 B：「把這兩個數字隨便算一算就好」</button>
            <button type="button" class="pill-btn" data-kn="2">情境 C：「直接用心電感應猜出明天的樂透號碼」</button>
          </div>
          <div id="knuth-explain" style="padding:12px 14px;border-radius:12px;background:#fff;border:1.5px solid var(--line-strong);font-size:calc(15px * var(--fs-scale));font-weight:700;color:var(--ink);"></div>
        </div>
        ${slide.diagram ? `<div class="concept-svg-wrap">${DIAG.render(slide.diagram)}</div>` : ""}`;
      const showK = (i, animate = false) => {
        body.querySelectorAll("#knuth-tabs .pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
        const ex = $("knuth-explain");
        ex.textContent = CASES[i];
        if (animate) {
          ex.classList.remove("panel-pop");
          void ex.offsetWidth;
          ex.classList.add("panel-pop");
        }
      };
      body.querySelectorAll("#knuth-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => showK(Number(b.dataset.kn), true)));
      showK(0, false);
      return;
    }

    // 8. APP DECOMPOSITION + OPEN QA
    if (slide.layout === "app-decomp") {
      const DECOMP = {
        maps: {
          title: "Google Maps：幫你在尖峰時間找出最快路線",
          inp: "起點與終點 GPS 座標 ＋ 即時路況車速 ＋ 單行道／施工限制",
          algo: "1. 把城市道路轉成路口與連線圖 → 2. 估算每段通行時間 → 3. 用最短路徑演算法挑出總耗時最低路線",
          out: "導航路線、預估抵達時間（ETA）與塞車紅黃綠標示",
          trap: "若某條巷子臨時封路但資料庫未更新，演算法就會把所有車導進死胡同！",
        },
        spotify: {
          title: "Spotify：為什麼每日推薦的下一首歌總是打中你？",
          inp: "你聽完 vs 3 秒切掉的紀錄 ＋ 歌曲節奏 BPM／能量特徵 ＋ 相似聽眾群組",
          algo: "1. 把每首歌轉成數值向量 → 2. 計算跟你常聽歌曲最接近的距離 → 3. 混入 20% 新歌手避免越聽越膩",
          out: "個人化 30 首推薦清單與自動接播佇列",
          trap: "若借朋友放了一晚兒歌，沒加權重防呆的演算法隔天就會全推薦兒歌！",
        },
        food: {
          title: "外送平台：3 秒內決定把訂單派給哪位外送員",
          inp: "店家備餐預估時間 ＋ 周圍外送員即時座標 ＋ 順路併單距離",
          algo: "1. 篩掉距離太遠或滿單的人 → 2. 計算「到店等待＋送達」總時間 → 3. 挑選延誤風險最低者派單",
          out: "配對成功的外送員通知與預估送達倒數",
          trap: "若店家備餐時間嚴重低估，外送員卡在現場就會引發後面整串訂單全部延誤！",
        },
        biofold: {
          title: "AlphaFold（2024 諾貝爾化學獎）：從基因序列預測 3D 蛋白質結構",
          inp: "一條一維的胺基酸字母序列（例：M-A-G-K-L-...）＋ 跨物種演化同源資料庫",
          algo: "1. 比對不同生物相近序列找出會互相靠近的位點 → 2. 深度學習推算三維原子距離與角度 → 3. 反覆微調組出立體摺疊形狀",
          out: "精準度逼近實驗室 X 光結晶的 3D 蛋白質模型與信心度分數（pLDDT）",
          trap: "遇到會隨環境動態變形的蛋白質或全新人工設計蛋白時，AI 仍會標示低信心區，必須由生物學家進實驗室驗證！",
        },
      };
      body.innerHTML = `
        <div class="pill-bar" id="ad-tabs">
          <button type="button" class="pill-btn active" data-ad="maps">Google Maps 最快路線</button>
          <button type="button" class="pill-btn" data-ad="spotify">Spotify 每日推薦歌單</button>
          <button type="button" class="pill-btn" data-ad="food">外送平台智慧派單</button>
          <button type="button" class="pill-btn" data-ad="biofold">生物研究：AlphaFold 蛋白質</button>
        </div>
        <div class="split-2">
          <div class="w-card violet" id="ad-view" style="justify-content:space-between;"></div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="concept-svg-wrap">${DIAG.render("ipo-flow")}</div>
            <div id="ad-qa"></div>
          </div>
        </div>`;
      const showAD = (k, animate = false) => {
        body.querySelectorAll("#ad-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.ad === k));
        const d = DECOMP[k];
        const v = $("ad-view");
        v.innerHTML = `
          <div class="${animate ? "panel-pop" : ""}">
            <div class="card-h" style="color:var(--violet);">${d.title}</div>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
              <div style="padding:9px 12px;border-radius:10px;background:#fff;border-left:4px solid var(--coral);"><strong>1. 輸入 (Input)：</strong>${d.inp}</div>
              <div style="padding:9px 12px;border-radius:10px;background:#fff;border-left:4px solid var(--sky);"><strong>2. 演算法 (Algorithm)：</strong>${d.algo}</div>
              <div style="padding:9px 12px;border-radius:10px;background:#fff;border-left:4px solid var(--mint);"><strong>3. 輸出 (Output)：</strong>${d.out}</div>
            </div>
          </div>
          <div class="${animate ? "panel-pop" : ""}" style="margin-top:8px;padding:9px 12px;border-radius:10px;background:var(--amber-soft);font-weight:800;color:var(--amber);">潛在漏洞思考：${d.trap}</div>`;
      };
      body.querySelectorAll("#ad-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => showAD(b.dataset.ad, true)));
      showAD("maps", false);
      if (slide.qa) mountQABlock($("ad-qa"), slide.qa, uid);
      return;
    }

    // 9. VARIABLE ASSIGNMENT BOX ANIMATOR + 5 NAMING RULES LIVE CHECKER
    if (slide.layout === "assign-boxes") {
      const STEPS = [
        { code: "hp = 3", boxes: [{ name: "hp", val: "3", old: "（新建立箱子）" }], note: "打開名為 hp 的箱子，貼上標籤並放入數字 3。" },
        { code: "hp = hp - 1", boxes: [{ name: "hp", val: "2", old: "原本是 3 → 算完 3-1 覆蓋成 2！" }], note: "等號右邊先讀出舊值 3，減 1 得到 2，再寫回左邊的 hp！" },
        { code: "num = 7\nnum = 15\nnum = 8", boxes: [{ name: "num", val: "8", old: "7 與 15 都被覆蓋掉了！" }], note: "同一時間一個變數箱子只保留「最後一次設值」的內容（8）！" },
        { code: "score = 100\nscore = score + 50   # 可簡寫成 score += 50", boxes: [{ name: "score", val: "150", old: "100 + 50 → 150" }], note: "這就是遊戲裡「得分累加」的標準寫法（先算右邊，再蓋回左邊）！" },
      ];
      const PY_KEYWORDS = new Set(["False","None","True","and","as","assert","break","class","continue","def","del","elif","else","except","finally","for","from","global","if","import","in","is","lambda","nonlocal","not","or","pass","raise","return","try","while","with","yield"]);
      const PY_BUILTINS = new Set(["print","input","int","float","str","bool","list","dict","type","len","sum","max","min","range","round"]);

      let asTab = "boxes";
      body.innerHTML = `
        <div class="pill-bar" id="as-main-tabs">
          <button type="button" class="pill-btn active" data-ast="boxes">1. 變數是什麼？「=」設值箱子動畫</button>
          <button type="button" class="pill-btn" data-ast="rules">2. 變數命名 5 大規則 ＋ 即時名稱健檢器</button>
        </div>
        <div id="as-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountBoxes = () => {
        $("as-stage").innerHTML = `
          <div class="split-2">
            <div class="photo-card tall">
              <img src="/assets/knight-variables.jpg" alt="陽光下五色透明壓克力變數收納盒" />
              <div class="photo-card-body">
                <div class="card-h">把變數想成「貼有標籤的記憶箱」（後寫蓋前寫！）</div>
                <p>1. <strong>變數 (Variable)</strong> 就是幫資料取個好記的名字存進記憶體，方便後面重複取用與修改。<br />2. <code>=</code> 在 Python 不是數學「等於」，而是<strong>「設為 / 放進箱子」</strong>——永遠先算出右邊的值，再放進左邊的箱子！<br />3. 判斷「相不相等」要寫兩個等號 <code>==</code>，千萬別搞混！</p>
              </div>
            </div>
            <div class="w-card violet" style="justify-content:space-between;">
              <div>
                <div class="card-h">互動記憶箱實驗：點擊逐步看變數被覆蓋的瞬間！</div>
                <div class="pill-bar" id="as-btns" style="margin-top:8px;">
                  <button type="button" class="pill-btn active" data-as="0">1. hp = 3</button>
                  <button type="button" class="pill-btn" data-as="1">2. hp = hp - 1</button>
                  <button type="button" class="pill-btn" data-as="2">3. num = 7 → 15 → 8</button>
                  <button type="button" class="pill-btn" data-as="3">4. score += 50</button>
                </div>
              </div>
              <div class="visual-stage" id="as-view" style="flex:1;min-height:175px;"></div>
            </div>
          </div>`;
        const showAS = (i, animate = false) => {
          body.querySelectorAll("#as-btns .pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
          const s = STEPS[i];
          $("as-view").innerHTML = `<div style="width:100%;" class="${animate ? "panel-pop" : ""}">
            ${renderCodeStatic(s.code)}
            <div class="trace-vars" style="margin-top:10px;">
              ${s.boxes.map((b) => `<div class="var-chip ${animate ? "box-drop-in changed" : ""}" style="font-size:calc(17.5px * var(--fs-scale));"><span>${b.name} =</span><strong>${b.val}</strong> <small style="color:var(--muted);font-family:var(--font-sans);margin-left:6px;">${b.old}</small></div>`).join("")}
            </div>
            <p style="margin:8px 0 0;font-weight:800;color:var(--ink);">${s.note}</p>
          </div>`;
        };
        body.querySelectorAll("#as-btns .pill-btn").forEach((b) => b.addEventListener("click", () => showAS(Number(b.dataset.as), true)));
        showAS(0, false);
      };

      const mountRules = () => {
        $("as-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:8px;">
              <div class="card-h">Python 變數命名 5 大規則（哪些合法、哪些會報錯？）</div>
              <table class="ref-table">
                <thead><tr><th>規則</th><th>合法寫法</th><th>違規寫法（會報錯）</th></tr></thead>
                <tbody>
                  <tr><td><strong>1. 允許字元</strong></td><td>英文字母、數字、底線 <code>_</code></td><td>空白、減號 <code>-</code>、<code>$</code>、<code>@</code></td></tr>
                  <tr><td><strong>2. 開頭限制</strong></td><td><code>score_1</code>、<code>_temp</code></td><td><code>1st_score</code>（不能數字開頭！）</td></tr>
                  <tr><td><strong>3. 不可空格</strong></td><td><code>total_price</code>（用底線連接）</td><td><code>total price</code>、<code>total-price</code></td></tr>
                  <tr><td><strong>4. 避開保留字</strong></td><td><code>my_class</code>、<code>user_name</code></td><td><code>if</code>、<code>for</code>、<code>True</code>、<code>class</code></td></tr>
                  <tr><td><strong>5. 大小寫有分</strong></td><td><code>age</code> 與 <code>Age</code> 是不同變數</td><td>宣告 <code>Score</code> 卻印 <code>score</code> → NameError</td></tr>
                </tbody>
              </table>
            </div>
            <div class="w-card peach" style="justify-content:space-between;gap:10px;">
              <div>
                <div class="card-h">即時變數命名健檢器（隨便輸入一個名字測測看！）</div>
                <p style="margin:4px 0 8px;">點下方範例按鈕或自己打一個變數名稱，立刻看看 Python 准不准你這樣取名！</p>
                <div style="display:flex;gap:8px;margin-bottom:8px;">
                  <input type="text" class="text-input" id="vn-input" value="student_age" style="flex:1;font-family:var(--font-mono);" placeholder="輸入變數名稱..." />
                  <button type="button" class="btn btn-primary" id="vn-check-btn">檢查命名</button>
                </div>
                <div class="pill-bar" id="vn-samples">
                  ${["user_name", "2nd_place", "total-price", "if", "print", "is_vip"].map((ex) => `<button type="button" class="pill-btn" data-vn="${ex}"><code>${ex}</code></button>`).join("")}
                </div>
              </div>
              <div class="console-box" id="vn-out" style="margin:0;flex:1;"></div>
            </div>
          </div>`;
        const checkName = (raw) => {
          const s = String(raw || "").trim();
          const out = $("vn-out");
          out.classList.remove("has-error");
          if (!s) { out.classList.add("has-error"); out.textContent = "請輸入一個變數名稱來測試！"; return; }
          if (/\s/.test(s)) { out.classList.add("has-error"); out.textContent = `[不合法！SyntaxError]\n"${s}" 裡面含有空白鍵！請改成底線連接，例如：${s.replace(/\s+/g, "_")}`; return; }
          if (/^[0-9]/.test(s)) { out.classList.add("has-error"); out.textContent = `[不合法！SyntaxError]\n"${s}" 用數字開頭了！Python 規定不能用數字當開頭，可改成 item_${s}`; return; }
          if (PY_KEYWORDS.has(s)) { out.classList.add("has-error"); out.textContent = `[不合法！SyntaxError]\n"${s}" 是 Python 內建保留字（語法專用詞），不能拿來當變數名！`; return; }
          if (!/^[_a-zA-Z\u4e00-\u9fff][_a-zA-Z0-9\u4e00-\u9fff]*$/.test(s)) { out.classList.add("has-error"); out.textContent = `[不合法！SyntaxError]\n"${s}" 含有不能用的特殊符號（例如 -、$、!）。只能使用英文字母、數字與底線 _ ！`; return; }
          if (PY_BUILTINS.has(s)) { out.classList.add("has-error"); out.textContent = `[強烈不建議！會蓋掉內建功能]\n"${s}" 語法雖不會馬上報錯，但它會把 Python 內建的 ${s}() 函式蓋掉，害你後面不能再用 ${s}()！建議改成 my_${s}。`; return; }
          out.textContent = `[完全合法的好命名！]\n"${s}" 符合 Python 所有變數命名規則！\n範例寫法：${s} = 100`;
        };
        $("vn-check-btn").addEventListener("click", () => checkName($("vn-input").value));
        $("vn-input").addEventListener("input", () => checkName($("vn-input").value));
        body.querySelectorAll("#vn-samples [data-vn]").forEach((b) =>
          b.addEventListener("click", () => { $("vn-input").value = b.dataset.vn; checkName(b.dataset.vn); }),
        );
        checkName("student_age");
      };

      const switchAS = (t) => {
        asTab = t;
        body.querySelectorAll("#as-main-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.ast === t));
        if (t === "boxes") mountBoxes();
        else mountRules();
      };
      body.querySelectorAll("#as-main-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchAS(b.dataset.ast)));
      switchAS("boxes");
      return;
    }

    // 10. DATA TYPES (DEEP 4+4 TYPES GUIDE + COLLIDER + LIVE CASTING LAB + QUIZ)
    if (slide.layout === "datatypes") {
      let dtTab = "core";
      body.innerHTML = `
        <div class="pill-bar" id="dt-tabs">
          <button type="button" class="pill-btn active" data-dtt="core">1. 四大基本變數型別 ＋ 型態碰撞實驗機</button>
          <button type="button" class="pill-btn" data-dtt="all">2. 全部常見 8 種型別全景表 ＋ 即時轉型測驗台</button>
        </div>
        <div id="dt-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountCore = () => {
        $("dt-stage").innerHTML = `
          <div class="grid-4">
            <div class="w-card peach" style="padding:11px 13px;">
              <div class="card-h">1. 整數 <code>int</code></div>
              <p><strong>寫法：</strong><code>0</code>, <code>42</code>, <code>-5</code><br /><strong>用途：</strong>人數、杯數、血量、金額<br /><strong>轉型：</strong><code>int(x)</code></p>
            </div>
            <div class="w-card mint" style="padding:11px 13px;">
              <div class="card-h">2. 浮點數 <code>float</code></div>
              <p><strong>寫法：</strong><code>3.14</code>, <code>0.85</code>, <code>2.0</code><br /><strong>用途：</strong>折扣、匯率、身高體重<br /><strong>轉型：</strong><code>float(x)</code></p>
            </div>
            <div class="w-card sky" style="padding:11px 13px;">
              <div class="card-h">3. 字串 <code>str</code></div>
              <p><strong>寫法：</strong><code>"20"</code>, <code>'你好'</code><br /><strong>重點：</strong>有引號都是文字！<code>input()</code> 永遠回傳 <code>str</code><br /><strong>轉型：</strong><code>str(x)</code></p>
            </div>
            <div class="w-card violet" style="padding:11px 13px;">
              <div class="card-h">4. 布林 <code>bool</code></div>
              <p><strong>寫法：</strong><code>True</code> / <code>False</code>（首字必大寫）<br /><strong>用途：</strong>是非開關、<code>if</code> 判斷結果<br /><strong>查詢：</strong><code>type(x)</code></p>
            </div>
          </div>
          <div class="split-2">
            <div class="w-card" style="justify-content:space-between;">
              <div>
                <div class="card-h">型態碰撞機：點選一組看為何 <code>"20" + "20"</code> 不是 40！</div>
                <div class="pill-bar" id="col-tabs"></div>
                <div class="collider-row" style="margin-top:6px;">
                  <div class="collider-slot" id="col-left"></div><div style="font-size:calc(20px * var(--fs-scale));font-weight:900;color:#ffd57e;" id="col-op"></div>
                  <div class="collider-slot" id="col-right"></div><div style="font-size:calc(20px * var(--fs-scale));font-weight:900;color:#7de8d0;">=</div>
                  <div class="collider-out" id="col-out"></div>
                </div>
              </div>
              <p id="col-explain" style="margin-top:8px;font-weight:700;"></p>
            </div>
            <div id="dt-quiz"></div>
          </div>`;
        const presets = C.COLLIDER_PRESETS || [];
        $("col-tabs").innerHTML = presets.map((p, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-ci="${i}">${esc(p.label)}</button>`).join("");
        const showCol = (i, animate = false) => {
          const p = presets[i];
          if (!p) return;
          body.querySelectorAll("#col-tabs .pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
          const leftEl = $("col-left"), rightEl = $("col-right"), outEl = $("col-out"), exEl = $("col-explain");
          leftEl.textContent = p.left;
          $("col-op").textContent = p.op;
          rightEl.textContent = p.right;
          outEl.textContent = p.out;
          outEl.style.color = p.ok ? "#7de8d0" : "#ff9ec7";
          exEl.textContent = p.explain;
          if (animate) {
            leftEl.classList.remove("anim-collide-left");
            rightEl.classList.remove("anim-collide-right");
            outEl.classList.remove("anim-collide-burst", "anim-shake-err");
            exEl.classList.remove("panel-pop");
            void leftEl.offsetWidth;
            leftEl.classList.add("anim-collide-left");
            rightEl.classList.add("anim-collide-right");
            outEl.classList.add(p.ok ? "anim-collide-burst" : "anim-shake-err");
            exEl.classList.add("panel-pop");
          }
        };
        body.querySelectorAll("#col-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => showCol(Number(b.dataset.ci), true)));
        showCol(0, false);
        if (slide.quizKey) mountInlineQuiz($("dt-quiz"), slide.quizKey, uid);
      };

      const mountAllTypes = () => {
        const CAST_TESTS = [
          { expr: 'int("42")', res: "42", typ: "int", ok: true, note: "純數字字串成功轉成整數 42，可做加減乘除！" },
          { expr: "int(3.9)", res: "3", typ: "int", ok: true, note: "注意！int() 對小數是「直接無條件捨去小數點」，不是四捨五入（四捨五入要用 round()）！" },
          { expr: 'int("3.8")', res: "ValueError 報錯!", typ: "Error", ok: false, note: "陷阱！含有小數點的文字不能直接 int()，必須先 float(\"3.8\") 再 int()！" },
          { expr: 'float("85")', res: "85.0", typ: "float", ok: true, note: "整數字串轉 float 會自動加上 .0 變成浮點數！" },
          { expr: "str(100) + '元'", res: "'100元'", typ: "str", ok: true, note: "把數字先用 str() 轉文字，就可以用 + 順利和文字拼在一起！" },
          { expr: 'bool("False")', res: "True", typ: "bool", ok: true, note: "超級大陷阱！只有空字串 \"\" 和數字 0 轉成 bool 是 False；非空文字 \"False\" 轉 bool 竟然是 True！" },
        ];
        $("dt-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:8px;">
              <div class="card-h">Python 常見 8 種變數型別全景地圖（前 4 種本課必熟、後 4 種後面會學）</div>
              <table class="ref-table">
                <thead><tr><th>型別名稱</th><th>長相範例</th><th>一句話定位</th></tr></thead>
                <tbody>
                  <tr><td><code>int</code> 整數</td><td><code>10</code>, <code>-3</code></td><td>沒有小數點的整數</td></tr>
                  <tr><td><code>float</code> 浮點數</td><td><code>3.14</code>, <code>10.0</code></td><td>帶小數點的數字（<code>/</code> 除法必得 float）</td></tr>
                  <tr><td><code>str</code> 字串</td><td><code>"abc"</code>, <code>'123'</code></td><td>用單或雙引號包住的文字</td></tr>
                  <tr><td><code>bool</code> 布林</td><td><code>True</code>, <code>False</code></td><td>只裝「真 / 假」兩種開關狀態</td></tr>
                  <tr><td><code>list</code> 清單</td><td><code>[80, 95, 70]</code></td><td>可增刪修改的有順序資料箱（Lesson 5）</td></tr>
                  <tr><td><code>dict</code> 字典</td><td><code>{"茶": 45}</code></td><td>用「鍵: 值」快速查表（Lesson 5）</td></tr>
                  <tr><td><code>tuple</code> 元組</td><td><code>(10, 20)</code></td><td>建立後不可修改的固定座標組</td></tr>
                  <tr><td><code>NoneType</code></td><td><code>None</code></td><td>代表「目前空無一物 / 還沒回傳值」</td></tr>
                </tbody>
              </table>
            </div>
            <div class="w-card violet" style="justify-content:space-between;gap:10px;">
              <div>
                <div class="card-h">轉型實驗台：點選常見寫法，看它變什麼型別與常見地雷！</div>
                <div class="pill-bar" id="dt-cast-btns" style="margin-top:8px;">
                  ${CAST_TESTS.map((c, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-cti="${i}"><code>${esc(c.expr)}</code></button>`).join("")}
                </div>
              </div>
              <div class="console-box" id="dt-cast-out" style="margin:0;flex:1;"></div>
            </div>
          </div>`;
        const showCT = (i) => {
          const c = CAST_TESTS[i];
          body.querySelectorAll("#dt-cast-btns .pill-btn").forEach((b, idx) => b.classList.toggle("active", idx === i));
          const out = $("dt-cast-out");
          out.classList.toggle("has-error", !c.ok);
          out.textContent = `算式：${c.expr}\n結果：${c.res}   （型別：${c.typ}）\n\n教學重點：${c.note}`;
        };
        body.querySelectorAll("#dt-cast-btns .pill-btn").forEach((b) => b.addEventListener("click", () => showCT(Number(b.dataset.cti))));
        showCT(0);
      };

      const switchDT = (t) => {
        dtTab = t;
        body.querySelectorAll("#dt-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.dtt === t));
        if (t === "core") mountCore();
        else mountAllTypes();
      };
      body.querySelectorAll("#dt-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchDT(b.dataset.dtt)));
      switchDT("core");
      return;
    }

    // 11. CONCEPT SVG + CARDS / FILL / QUIZ / QA
    if (slide.layout === "concept-svg") {
      body.innerHTML = `
        ${slide.diagram ? `<div class="concept-svg-wrap">${DIAG.render(slide.diagram)}</div>` : ""}
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${slide.image ? `<div class="photo-card"><img src="${esc(slide.image)}" alt="${esc(slide.imageAlt || "")}" style="height:145px;" /></div>` : ""}
            ${(slide.cards || [])
              .map((c) => `<div class="w-card ${esc(c.tone || "")}" style="padding:11px 14px;"><div class="card-h">${c.title}</div><p>${c.body}</p></div>`)
              .join("")}
            ${slide.refCode ? `<div class="w-card">${slide.refCodeTitle ? `<div class="card-h">${esc(slide.refCodeTitle)}</div>` : ""}${renderCodeStatic(slide.refCode)}</div>` : ""}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${slide.quizKey ? `<div id="cs-quiz"></div>` : ""}
            ${slide.fill ? `<div id="cs-fill"></div>` : ""}
            ${slide.qa ? `<div id="cs-qa"></div>` : ""}
          </div>
        </div>`;
      if (slide.quizKey) mountInlineQuiz($("cs-quiz"), slide.quizKey, uid);
      if (slide.fill) mountFillBlock($("cs-fill"), slide.fill, uid);
      if (slide.qa) mountQABlock($("cs-qa"), slide.qa, uid);
      return;
    }

    // 12. NAMING COMPARE + QA
    if (slide.layout === "naming-compare") {
      body.innerHTML = `
        <div class="split-even">
          <div class="w-card peach">
            <div class="card-h" style="color:var(--coral);">難懂的天書版（大海撈針！）</div>
            ${renderCodeStatic(`a = 120\nb = 130\nif a > b:\n    k = a\n    a = b\n    b = k\nprint(a, b)`)}
            <p style="margin-top:8px;">過一週連你自己都看不懂 <code>a, b, k</code> 在做什麼，更別說抓出裡面的 Bug！</p>
          </div>
          <div class="w-card mint">
            <div class="card-h" style="color:var(--mint);">專業 Clean Code 命名版（一秒看懂！）</div>
            ${renderCodeStatic(`first_height = 120\nsecond_height = 130\nif first_height > second_height:\n    temp = first_height\n    first_height = second_height\n    second_height = temp\nis_vip = True   # 布林習慣用 is_ 開頭！`)}
            <p style="margin-top:8px;">小撇步：數字看用途取名（<code>score</code>、<code>first_height</code>）；布林開關習慣用 <code>is_</code> 開頭，讀起來像英文句子！</p>
          </div>
        </div>
        ${slide.qa ? `<div id="nc-qa"></div>` : ""}`;
      if (slide.qa) mountQABlock($("nc-qa"), slide.qa, uid);
      return;
    }

    // 13. INTERACTIVE TRACE (+ optional Bug Detective / Fill / Expense Stepper)
    if (slide.layout === "trace") {
      if (slide.bugKey) {
        body.innerHTML = `<div class="split-even"><div class="w-card" id="tr-left" style="display:flex;flex-direction:column;"></div><div id="tr-bug"></div></div>`;
        mountTraceWidget($("tr-left"), slide.traceKey);
        mountBugDetective($("tr-bug"), slide.bugKey, uid);
      } else if (slide.stepper) {
        const STEP_DATA = [320, -150, 680, 120, 950];
        body.innerHTML = `<div class="split-even">
          <div class="w-card" id="tr-left" style="display:flex;flex-direction:column;"></div>
          <div class="w-card">
            <div class="card-h">真實帳目清理步進賽道（過濾負數、累計大額、防當機）</div>
            <div class="array-strip" id="stepper-strip"></div>
            <div class="grid-3" style="margin:6px 0;">
              <div class="w-card peach" style="padding:8px;text-align:center;"><span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">有效總計</span><strong style="font-size:calc(20px * var(--fs-scale));color:var(--coral);" id="st-total">0</strong></div>
              <div class="w-card sky" style="padding:8px;text-align:center;"><span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">大額(&gt;=500)</span><strong style="font-size:calc(20px * var(--fs-scale));color:var(--sky);" id="st-big">0</strong></div>
              <div class="w-card mint" style="padding:8px;text-align:center;"><span style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">單筆最高</span><strong style="font-size:calc(20px * var(--fs-scale));color:var(--mint);" id="st-max">—</strong></div>
            </div>
            <div id="st-log" style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--violet);min-height:22px;">點擊「下一步」觀察電腦每輪如何跳過異常負數！</div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm btn-primary" id="st-next-btn">下一步</button>
              <button type="button" class="btn btn-sm btn-mint" id="st-auto-btn">自動播放</button>
              <button type="button" class="btn btn-sm" id="st-reset-btn">重置</button>
            </div>
          </div>
        </div>`;
        mountTraceWidget($("tr-left"), slide.traceKey);
        let stIdx = -1, stTotal = 0, stBig = 0, stMax = null, stTimer = null;
        const drawSt = () => {
          $("stepper-strip").innerHTML = STEP_DATA.map((v, i) => {
            let cls = "";
            if (i === stIdx) cls = v <= 0 ? "invalid" : "active";
            else if (i < stIdx) cls = v <= 0 ? "invalid" : "done";
            return `<div class="array-cell ${cls}" style="flex:1 1 56px;"><div class="array-idx">[${i}]</div><div class="array-val" style="font-size:calc(15.8px * var(--fs-scale));">${v}</div></div>`;
          }).join("");
          $("st-total").textContent = stTotal;
          $("st-big").textContent = stBig;
          $("st-max").textContent = stMax === null ? "—" : stMax;
        };
        const stepOnce = () => {
          if (stIdx >= STEP_DATA.length - 1) {
            clearInterval(stTimer);
            stTimer = null;
            $("st-log").textContent = `掃描完成！總計 ${stTotal}、大額 ${stBig} 筆、最高 ${stMax}。`;
            return;
          }
          stIdx += 1;
          const v = STEP_DATA[stIdx];
          if (v <= 0) $("st-log").textContent = `第 ${stIdx + 1} 輪：讀到 ${v} <= 0 → 跳過異常髒資料！`;
          else {
            stTotal += v;
            if (v >= 500) stBig += 1;
            if (stMax === null || v > stMax) stMax = v;
            $("st-log").textContent = `第 ${stIdx + 1} 輪：合法 ${v} → 累計 ${stTotal}${v >= 500 ? "（大額+1）" : ""}。`;
          }
          drawSt();
        };
        const resetSt = () => {
          clearInterval(stTimer);
          stTimer = null;
          stIdx = -1;
          stTotal = 0;
          stBig = 0;
          stMax = null;
          $("st-log").textContent = "點擊「下一步」觀察電腦每輪如何跳過異常負數！";
          drawSt();
        };
        $("st-next-btn").addEventListener("click", stepOnce);
        $("st-reset-btn").addEventListener("click", resetSt);
        $("st-auto-btn").addEventListener("click", () => {
          if (stIdx >= STEP_DATA.length - 1) resetSt();
          clearInterval(stTimer);
          stTimer = setInterval(stepOnce, 750);
          activeIntervals.push(stTimer);
        });
        resetSt();
      } else {
        body.innerHTML = `<div id="tr-main" style="flex:1;display:flex;flex-direction:column;"></div>${slide.fill ? `<div id="tr-fill"></div>` : ""}`;
        mountTraceWidget($("tr-main"), slide.traceKey);
        if (slide.fill) mountFillBlock($("tr-fill"), slide.fill, uid);
      }
      return;
    }

    // 14. BOOLEAN SWITCH GATES
    if (slide.layout === "bool-gates") {
      body.innerHTML = `
        <div class="split-2">
          <div class="photo-card tall">
            <img src="/assets/s1-conditionals.jpg" alt="陽光下彩色玻璃邏輯岔路稜鏡" />
            <div class="photo-card-body">
              <div class="card-h">6 大比較運算子：注意相等是兩個等號 <code>==</code>！</div>
              <p><code>==</code> 等於、<code>!=</code> 不等於、<code>&gt;</code> 大於、<code>&lt;</code> 小於、<code>&gt;=</code> 大於等於、<code>&lt;=</code> 小於等於。記住：單等號 <code>=</code> 是把資料放進箱子，雙等號 <code>==</code> 才是問電腦「兩邊一不一樣？」</p>
            </div>
          </div>
          <div class="w-card violet" style="justify-content:space-between;">
            <div>
              <div class="card-h">即時布林閘門：點擊切換「天氣晴朗」與「有遊樂園門票」！</div>
              <div class="btn-row" style="margin:10px 0;">
                <button type="button" class="btn btn-mint" id="bool-sunny-btn">sunny = True</button>
                <button type="button" class="btn btn-mint" id="bool-ticket-btn">has_ticket = True</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                <div class="switch-lamp on" id="lamp-and"><span>sunny <strong>and</strong> has_ticket（而且：兩個都要真才出發）</span><span>True</span></div>
                <div class="switch-lamp on" id="lamp-or"><span>sunny <strong>or</strong> has_ticket（或者：任一為真就成立）</span><span>True</span></div>
                <div class="switch-lamp off" id="lamp-not"><span><strong>not</strong> sunny（相反：真假大反轉！）</span><span>False</span></div>
              </div>
            </div>
            <p style="font-size:calc(15px * var(--fs-scale));color:var(--muted);">生活比喻：去遊樂園玩需要「天氣晴朗 <code>and</code> 有門票」；晚餐吃麵 <code>or</code> 吃飯，只要有其中一種就能開動！</p>
          </div>
        </div>`;
      let bSunny = true, bTicket = true;
      const upd = () => {
        $("bool-sunny-btn").textContent = `sunny = ${bSunny ? "True" : "False"}`;
        $("bool-sunny-btn").className = `btn ${bSunny ? "btn-mint" : ""}`;
        $("bool-ticket-btn").textContent = `has_ticket = ${bTicket ? "True" : "False"}`;
        $("bool-ticket-btn").className = `btn ${bTicket ? "btn-mint" : ""}`;
        const setL = (id, v) => {
          const el = $(id);
          el.className = `switch-lamp ${v ? "on" : "off"}`;
          el.lastElementChild.textContent = v ? "True" : "False";
        };
        setL("lamp-and", bSunny && bTicket);
        setL("lamp-or", bSunny || bTicket);
        setL("lamp-not", !bSunny);
      };
      $("bool-sunny-btn").addEventListener("click", () => { bSunny = !bSunny; upd(); });
      $("bool-ticket-btn").addEventListener("click", () => { bTicket = !bTicket; upd(); });
      upd();
      return;
    }

    // 15. TRUTH TABLE LAB + INTERACTIVE FILL
    if (slide.layout === "truth-table") {
      body.innerHTML = `
        <div class="pill-bar" id="tt-tabs">
          <button type="button" class="pill-btn active" data-tt="or2">2 條件 OR：購票或會員 → 快速通道</button>
          <button type="button" class="pill-btn" data-tt="and2">2 條件 AND：購票且會員 → VIP 贈禮</button>
          <button type="button" class="pill-btn" data-tt="or3">3 條件 OR（8 種組合）</button>
          <button type="button" class="pill-btn" data-tt="and3">3 條件 AND（8 種組合）</button>
        </div>
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card" id="tt-mount" style="overflow-y:auto;"></div>
            <div class="w-card peach"><p id="tt-insight" style="margin:0;font-weight:800;color:var(--ink);"></p></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div id="tt-fill"></div>
            <div class="w-card sky" style="padding:11px 14px;">
              <div class="card-h">逆否命題思辨（高頻必考！）</div>
              <p>「若晴天就開放戶外球場；若下雨就改室內體育館。」現在改室內上課，天氣一定是下雨嗎？<strong style="color:var(--coral);">不一定！除了晴天以外（如下雨、空品紫爆、高溫）都有可能！</strong></p>
            </div>
          </div>
        </div>`;
      const drawTT = (mode) => {
        body.querySelectorAll("#tt-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.tt === mode));
        if (mode === "or2" || mode === "and2") {
          const isOr = mode === "or2";
          const rows = [[true, true], [true, false], [false, true], [false, false]];
          $("tt-mount").innerHTML = `<table class="tt-table"><thead><tr><th>已購票</th><th>為會員</th><th>${isOr ? "購票 OR 會員" : "購票 AND 會員"}</th></tr></thead><tbody>${rows
            .map(([a, b]) => {
              const r = isOr ? a || b : a && b;
              return `<tr><td class="${a ? "tt-true" : "tt-false"}">${a ? "True" : "False"}</td><td class="${b ? "tt-true" : "tt-false"}">${b ? "True" : "False"}</td><td class="${r ? "tt-true" : "tt-false"}">${r ? "True" : "False"}</td></tr>`;
            })
            .join("")}</tbody></table>`;
          $("tt-insight").textContent = isOr
            ? "OR 口訣：4 種組合有 3 種為真，只有在「兩個全假」時才是 False！"
            : "AND 口訣：4 種組合只有在「兩個全真」時才是 True，只要有一個假就變 False！";
        } else {
          const isOr = mode === "or3";
          const labels = isOr ? ["VIP", "滿額", "限時"] : ["過初賽", "出席", "準時交"];
          const rows = [];
          for (let i = 0; i < 8; i++) rows.push([!(i & 4), !(i & 2), !(i & 1)]);
          $("tt-mount").innerHTML = `<table class="tt-table"><thead><tr><th>#</th><th>${labels[0]}</th><th>${labels[1]}</th><th>${labels[2]}</th><th>整體 ${isOr ? "OR" : "AND"}</th></tr></thead><tbody>${rows
            .map(([a, b, c], idx) => {
              const r = isOr ? a || b || c : a && b && c;
              return `<tr><td>${idx + 1}</td><td class="${a ? "tt-true" : "tt-false"}">${a ? "T" : "F"}</td><td class="${b ? "tt-true" : "tt-false"}">${b ? "T" : "F"}</td><td class="${c ? "tt-true" : "tt-false"}">${c ? "T" : "F"}</td><td class="${r ? "tt-true" : "tt-false"}">${r ? "True" : "False"}</td></tr>`;
            })
            .join("")}</tbody></table>`;
          $("tt-insight").textContent = isOr
            ? "3 條件有 8 種組合！OR 串接高達 7 種是 True，唯一 False 只有第 8 列（三者全假）！"
            : "3 條件 AND 最嚴格：只有第 1 列（三者全真）才是 True，其餘 7 列全部 False！";
        }
      };
      body.querySelectorAll("#tt-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => drawTT(b.dataset.tt)));
      drawTT("or2");
      if (slide.fill) mountFillBlock($("tt-fill"), slide.fill, uid);
      return;
    }

    // 16. IF/ELIF LIGHT-PATH SIMULATOR + INDENTATION SVG
    if (slide.layout === "if-flow") {
      body.innerHTML = `
        <div class="concept-svg-wrap">${DIAG.render("indent-tree")}</div>
        <div class="split-2">
          <div class="w-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;">顧客消費金額：<strong id="flow-amt-val" style="color:var(--coral);">3,500</strong> 元</span>
              <div class="btn-row" style="margin:0;">
                <button type="button" class="btn btn-sm btn-primary" id="flow-bad-btn">錯誤順序</button>
                <button type="button" class="btn btn-sm btn-mint" id="flow-good-btn">正確順序</button>
              </div>
            </div>
            <input type="range" id="flow-amt-slider" min="0" max="5000" step="100" value="3500" style="width:100%;margin:8px 0;" />
            <div class="visual-stage" id="flow-svg-stage" style="flex:1;"></div>
            <p id="flow-result-note" style="margin-top:8px;font-weight:800;"></p>
          </div>
          <div class="w-card violet">
            <div class="card-h">巢狀結構（像洋蔥一樣一層層檢查！）</div>
            ${renderCodeStatic(`# 巢狀決策結構（先檢查大門，再做細部判斷！）\nif has_ticket:\n    print("驗證通過，允許入場")\n    if is_vip:\n        print("引導至 VIP 快速通道並發放贈禮")\n    else:\n        print("引導至一般觀眾席")\nelse:\n    print("尚未購票，請先購票！")`)}
            <p style="margin-top:8px;">縮排規則：每個 <code>if / elif / else</code> 後面必有冒號 <code>:</code>，下一行縮排 4 個空白代表它的管轄範圍！</p>
          </div>
        </div>`;
      let flowGood = false, flowAmt = 3500;
      const drawFlow = (animate = false) => {
        $("flow-amt-val").textContent = flowAmt.toLocaleString();
        const h1 = flowGood ? flowAmt >= 3000 : flowAmt >= 1000;
        const h2 = !h1 && (flowGood ? flowAmt >= 1000 : flowAmt >= 3000);
        const h3 = !h1 && !h2;
        const badHit = !flowGood && flowAmt >= 3000;
        const stage = $("flow-svg-stage");
        stage.innerHTML = `<svg viewBox="0 0 420 156" style="width:100%;height:auto;max-height:175px;display:block;">
          <rect x="125" y="8" width="170" height="26" rx="8" fill="#fff" stroke="#f45d48" stroke-width="1.5"/><text x="210" y="25" text-anchor="middle" fill="#221f33" font-size="12" font-weight="800">amount = ${flowAmt}</text>
          <line x1="210" y1="34" x2="210" y2="48" stroke="#f45d48" stroke-width="2"/>
          <rect x="42" y="48" width="336" height="27" rx="8" fill="${h1 ? (badHit ? "#fdecf4" : "#e6f9f1") : "#fff"}" stroke="${h1 ? (badHit ? "#e11d74" : "#059669") : "#cbd5e1"}" stroke-width="${h1 ? 2.6 : 1.6}"/>
          <text x="210" y="66" text-anchor="middle" fill="#221f33" font-size="13.2" font-family="JetBrains Mono,monospace">${flowGood ? "if amount >= 3000 → 75 折" : "if amount >= 1000 → 9 折"}</text>
          <line x1="210" y1="75" x2="210" y2="88" stroke="${h1 ? "#cbd5e1" : "#f45d48"}" stroke-width="2"/>
          <rect x="42" y="88" width="336" height="27" rx="8" fill="${h2 ? "#e6f9f1" : "#fff"}" stroke="${h2 ? "#059669" : "#cbd5e1"}" stroke-width="${h2 ? 2.6 : 1.6}"/>
          <text x="210" y="106" text-anchor="middle" fill="#221f33" font-size="13.2" font-family="JetBrains Mono,monospace">${flowGood ? "elif amount >= 1000 → 9 折" : "elif amount >= 3000 → 75 折"}</text>
          <rect x="118" y="124" width="184" height="24" rx="8" fill="${h3 ? "#e8f6fe" : "#fff"}" stroke="${h3 ? "#0284c7" : "#cbd5e1"}" stroke-width="${h3 ? 2.4 : 1.5}"/>
          <text x="210" y="140" text-anchor="middle" fill="#4e4a66" font-size="12.8">else → 原價無折扣</text>
        </svg>`;
        const note = $("flow-result-note");
        note.style.color = badHit ? "var(--pink)" : "var(--mint)";
        note.textContent = badHit
          ? `沉默 Bug！買 ${flowAmt.toLocaleString()} 元被第一關 >= 1000 提前截走，只拿到 9 折！`
          : h1
            ? flowGood ? "正確命中 75 折！" : "命中 9 折。"
            : h2
              ? "命中 9 折！"
              : "原價結帳。";
        if (animate) {
          note.classList.remove("panel-pop", "anim-shake-err");
          void note.offsetWidth;
          note.classList.add(badHit ? "anim-shake-err" : "panel-pop");
        }
      };
      $("flow-amt-slider").addEventListener("input", (e) => { flowAmt = Number(e.target.value); drawFlow(false); });
      $("flow-bad-btn").addEventListener("click", () => { flowGood = false; drawFlow(true); });
      $("flow-good-btn").addEventListener("click", () => { flowGood = true; drawFlow(true); });
      drawFlow(false);
      return;
    }

    // 17. S1 MILESTONE DECISION APP + ALL-COMBO SCANNER
    if (slide.layout === "s1-decision-app") {
      body.innerHTML = `
        <div class="pill-bar" id="s1-tabs">
          <button type="button" class="pill-btn active" data-s1="drink">深夜飲品推薦師</button>
          <button type="button" class="pill-btn" data-s1="club">隱藏天賦測驗</button>
          <button type="button" class="pill-btn" data-s1="rpg">校園生存冒險</button>
        </div>
        <div class="split-2">
          <div style="display:flex;flex-direction:column;">
            <textarea class="code-input" id="s1-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="s1-run-btn">套用並試玩</button>
              <button type="button" class="btn btn-mint" id="s1-scan-btn">全組合掃描抓死路</button>
              <button type="button" class="btn btn-sm" id="s1-prompt-btn">AI 擴充 Prompt</button>
            </div>
            <div class="prompt-box" id="s1-prompt-box" hidden><div style="display:flex;justify-content:space-between;"><strong>帶架構規格請 AI 擴充彩蛋</strong><button type="button" class="btn btn-sm" id="s1-copy-prompt">複製</button></div><pre id="s1-prompt-text"></pre></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:9px;">
            <div class="photo-card"><img src="/assets/s1-decision-app.jpg" alt="互動決策卡片與陽光工作台" style="height:105px;" /></div>
            <div class="w-card" style="padding:10px 12px;"><div class="grid-3" id="s1-selectors"></div></div>
            <div class="preview-card" style="flex:1;">
              <span class="preview-badge" id="s1-prev-badge">即時互動結果</span>
              <h3 id="s1-prev-title" style="margin:3px 0 5px;font-size:calc(18px * var(--fs-scale));">按下左側「套用並試玩」！</h3>
              <p id="s1-prev-desc" style="margin:0 0 8px;font-size:calc(15px * var(--fs-scale));"></p>
              <span class="role-chip teach" id="s1-prev-tag">準備就緒</span>
            </div>
            <div class="console-box" id="s1-scan-out" style="margin-top:0;">按「全組合掃描」一次跑完所有排列組合，檢查有沒有永遠走不到的死路！</div>
          </div>
        </div>`;
      let curS1 = "drink";
      const ed = mountCodeMirror($("s1-cm-ta"), C.S1_PROJECTS?.drink?.code || "");
      const runS1 = async () => {
        const q1 = $("s1-q1").value, q2 = $("s1-q2").value, q3 = $("s1-q3").value;
        try {
          const res = await runPythonScript(`${ed.get()}\nimport json\nprint("__S1__" + json.dumps(decide_result(${JSON.stringify(q1)}, ${JSON.stringify(q2)}, ${JSON.stringify(q3)}), ensure_ascii=False))`);
          if (res.error) { $("s1-scan-out").textContent = friendlyPyError(res.error); return; }
          const line = res.stdout.trim().split("\n").find((l) => l.startsWith("__S1__"));
          if (line) {
            const card = JSON.parse(line.slice(6));
            $("s1-prev-badge").textContent = card.badge || "RESULT";
            $("s1-prev-title").textContent = card.title || "";
            $("s1-prev-desc").textContent = card.desc || "";
            $("s1-prev-tag").textContent = card.tag || "";
          }
        } catch (e) { $("s1-scan-out").textContent = e.message; }
      };
      const loadS1 = (key) => {
        curS1 = key;
        body.querySelectorAll("#s1-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.s1 === key));
        const p = C.S1_PROJECTS[key];
        ed.set(p.code);
        $("s1-selectors").innerHTML = ["q1", "q2", "q3"]
          .map((qk) => `<div class="form-field" style="margin:0;"><label>${esc(p[qk].label)}</label><select class="text-input" id="s1-${qk}">${p[qk].opts.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("")}</select></div>`)
          .join("");
        ["q1", "q2", "q3"].forEach((qk) => $(`s1-${qk}`).addEventListener("change", runS1));
        $("s1-prompt-box").hidden = true;
      };
      body.querySelectorAll("#s1-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadS1(b.dataset.s1)));
      $("s1-run-btn").addEventListener("click", runS1);
      $("s1-scan-btn").addEventListener("click", async () => {
        const p = C.S1_PROJECTS[curS1], out = $("s1-scan-out");
        out.textContent = "全組合掃描中…";
        try {
          const res = await runPythonScript(`${ed.get()}\nimport json\ncounts = {}\ntotal = 0\nfor a in ${JSON.stringify(p.q1.opts)}:\n    for b in ${JSON.stringify(p.q2.opts)}:\n        for c in ${JSON.stringify(p.q3.opts)}:\n            t = decide_result(a, b, c).get("title", "未命名")\n            counts[t] = counts.get(t, 0) + 1\n            total += 1\nprint(f"已掃描全部 {total} 種組合，共觸發 {len(counts)} 種不同結局：")\nfor k, v in counts.items():\n    print(f"  - {k}: {v} 次")`);
          out.textContent = res.error ? friendlyPyError(res.error) : res.stdout.trim();
          if (!res.error) fireConfetti();
        } catch (e) { out.textContent = e.message; }
      });
      $("s1-prompt-btn").addEventListener("click", () => {
        const box = $("s1-prompt-box");
        $("s1-prompt-text").textContent = `我正在寫「${C.S1_PROJECTS[curS1].name}」Python 函式 decide_result(q1, q2, q3)。\n請保留原本介面，新增 1 個隱藏彩蛋結局回傳 {"badge","title","desc","tag"}，並條列 2 個可能把新規則攔截的順序陷阱。`;
        box.hidden = !box.hidden;
      });
      $("s1-copy-prompt").addEventListener("click", () => { navigator.clipboard.writeText($("s1-prompt-text").textContent); showToast("已複製 AI 擴充 Prompt！"); });
      loadS1("drink");
      return;
    }

    // 18. RANGE BUBBLE MACHINE (Supports positive & negative countdown!) + QUIZ / LOOP SVG
    if (slide.layout === "range-bubbles") {
      body.innerHTML = `
        <div class="concept-svg-wrap">${DIAG.render("loop-flow")}</div>
        <div class="split-2">
          <div class="w-card violet">
            <div class="card-h">互動實驗：拉滑桿看 <code>range()</code> 產出序列（試試負數倒數！）</div>
            <div class="grid-3" style="margin:8px 0;">
              <div><label style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">起點 <strong id="rng-s">1</strong></label><input type="range" id="rng-start" min="0" max="10" value="1" style="width:100%;" /></div>
              <div><label style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">終點 <strong id="rng-e">10</strong></label><input type="range" id="rng-stop" min="0" max="14" value="10" style="width:100%;" /></div>
              <div><label style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">間隔 <strong id="rng-st">2</strong></label><input type="range" id="rng-step" min="-3" max="4" value="2" style="width:100%;" /></div>
            </div>
            <div style="font-family:var(--font-mono);font-size:calc(15.8px * var(--fs-scale));font-weight:800;color:var(--coral);margin:4px 0;" id="rng-code">for i in range(1, 10, 2):</div>
            <div class="array-strip" id="rng-bubbles"></div>
            <div class="btn-row" style="margin-top:auto;">
              <button type="button" class="btn btn-sm" id="rng-preset-down">示範倒數 range(5, 0, -1)</button>
              <button type="button" class="btn btn-sm" id="rng-preset-odd">示範奇數 range(1, 10, 2)</button>
            </div>
          </div>
          <div id="rng-quiz"></div>
        </div>`;
      const updRng = () => {
        const st = Number($("rng-start").value), sp = Number($("rng-stop").value);
        let step = Number($("rng-step").value);
        if (step === 0) step = 1;
        $("rng-s").textContent = st;
        $("rng-e").textContent = sp;
        $("rng-st").textContent = step;
        $("rng-code").textContent = `for i in range(${st}, ${sp}, ${step}):`;
        const nums = [];
        if (step > 0) for (let v = st; v < sp && nums.length < 18; v += step) nums.push(v);
        else for (let v = st; v > sp && nums.length < 18; v += step) nums.push(v);
        $("rng-bubbles").innerHTML = nums.length
          ? nums.map((n) => `<div class="array-cell active" style="flex:0 0 50px;"><div class="array-val">${n}</div></div>`).join("")
          : `<div style="color:var(--coral);font-weight:800;">方向與終點不符，空序列不會執行！</div>`;
      };
      ["rng-start", "rng-stop", "rng-step"].forEach((id) => $(id).addEventListener("input", updRng));
      $("rng-preset-down").addEventListener("click", () => { $("rng-start").value = 5; $("rng-stop").value = 0; $("rng-step").value = -1; updRng(); });
      $("rng-preset-odd").addEventListener("click", () => { $("rng-start").value = 1; $("rng-stop").value = 10; $("rng-step").value = 2; updRng(); });
      updRng();
      if (slide.quizKey) mountInlineQuiz($("rng-quiz"), slide.quizKey, uid);
      return;
    }

    // 19. NESTED LOOP CANVAS + 2D GRAVITY PHYSICS ENGINE
    if (slide.layout === "nested-physics") {
      body.innerHTML = `
        <div class="split-2">
          <div class="w-card">
            <div class="card-h">雙重迴圈互動畫板（外層＝排，內層＝欄，搭配 <code>end=' '</code> 不換行）</div>
            <div class="pill-bar" id="nest-tabs" style="margin-top:5px;">
              <button type="button" class="pill-btn active" data-nest="mul">5×5 乘法表</button>
              <button type="button" class="pill-btn" data-nest="tri">星號階梯</button>
              <button type="button" class="pill-btn" data-nest="grid">座標棋盤</button>
            </div>
            <div class="visual-stage" id="nest-view" style="flex:1;min-height:175px;"></div>
            <p style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);margin:6px 0 0;">九九乘法表技巧：內層用 <code>print(f"{i}x{j}={i*j:2d}", end="  ")</code>，跑完一列再呼叫空 <code>print()</code> 換行！</p>
          </div>
          <div class="w-card sky">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="card-h" style="margin:0;">2D 遊戲物理引擎：<code>x += vx</code>, <code>vy -= g</code></div>
              <img src="/assets/knight-physics-coord.jpg" alt="拋物線座標台" style="width:76px;height:44px;object-fit:cover;border-radius:8px;" />
            </div>
            <div class="grid-3" style="margin:6px 0;">
              <div><label style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">水平 Vx: <strong id="phys-vx-val">6</strong></label><input type="range" id="phys-vx" min="2" max="12" value="6" style="width:100%;" /></div>
              <div><label style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">初速 Vy: <strong id="phys-vy-val">14</strong></label><input type="range" id="phys-vy" min="6" max="20" value="14" style="width:100%;" /></div>
              <div><label style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;">重力 Ay: <strong id="phys-g-val">2.0</strong></label><input type="range" id="phys-g" min="1" max="4" step="0.5" value="2" style="width:100%;" /></div>
            </div>
            <div class="visual-stage" id="phys-svg" style="flex:1;min-height:150px;"></div>
            <p style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);margin:4px 0 0;">工程提醒：數學座標系的 Y 軸「向上為正」，螢幕像素座標的 Y 軸通常「向下為正」——寫遊戲前必先確認方向！</p>
          </div>
        </div>`;
      const drawNest = (mode) => {
        body.querySelectorAll("#nest-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.nest === mode));
        let html = "";
        if (mode === "mul") {
          html = `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;width:100%;">`;
          for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) html += `<div style="padding:6px 2px;border-radius:7px;background:${(i + j) % 2 ? "#fff4ec" : "#f2ecfe"};text-align:center;font-family:var(--font-mono);font-size:calc(13.8px * var(--fs-scale));font-weight:800;">${i}×${j}=${i * j}</div>`;
          html += `</div>`;
        } else if (mode === "tri") {
          html = `<div style="font-family:var(--font-mono);font-size:calc(19px * var(--fs-scale));line-height:1.48;color:var(--coral);font-weight:900;">`;
          for (let i = 1; i <= 5; i++) html += `<div><span style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);margin-right:10px;">i=${i}</span>${"* ".repeat(i)}</div>`;
          html += `</div>`;
        } else {
          html = `<div style="display:grid;grid-template-columns:repeat(5,32px);gap:5px;margin:0 auto;">`;
          for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) html += `<div style="width:32px;height:32px;border-radius:7px;background:${(i + j) % 2 === 0 ? "#f45d48" : "#0ea5e9"};color:#fff;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:calc(13.8px * var(--fs-scale));font-weight:800;">${i},${j}</div>`;
          html += `</div>`;
        }
        $("nest-view").innerHTML = html;
      };
      body.querySelectorAll("#nest-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => drawNest(b.dataset.nest)));
      drawNest("mul");

      const drawPhys = () => {
        const vx = Number($("phys-vx").value), g = Number($("phys-g").value);
        let vy = Number($("phys-vy").value);
        $("phys-vx-val").textContent = vx;
        $("phys-vy-val").textContent = vy;
        $("phys-g-val").textContent = g.toFixed(1);
        const pts = []; let x = 0, y = 0;
        for (let t = 0; t < 24 && y >= 0; t++) { pts.push({ t, x, y }); x += vx; y += vy; vy -= g; }
        const maxX = Math.max(100, ...pts.map((p) => p.x)), maxY = Math.max(60, ...pts.map((p) => p.y));
        const W = 360, H = 148, pad = 22;
        const toSvg = (p) => [pad + (p.x / maxX) * (W - pad * 2), H - pad - (p.y / maxY) * (H - pad * 2)];
        const poly = pts.map((p) => toSvg(p).map((n) => n.toFixed(1)).join(",")).join(" ");
        const dots = pts.map((p, i) => { const [cx, cy] = toSvg(p); return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${i === 0 ? 5.5 : 4}" fill="${i === 0 ? "#059669" : "#f45d48"}"/>`; }).join("");
        $("phys-svg").innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:175px;display:block;background:#fff;border-radius:10px;">
          <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="#94a3b8" stroke-width="1.4"/>
          <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${H - pad}" stroke="#94a3b8" stroke-width="1.4"/>
          <polyline points="${poly}" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="4 3"/>
          ${dots}
          <text x="${W - 92}" y="20" font-size="12.8" font-weight="800" fill="#7c3aed">飛越 ${pts.length} 幀 · 最高 ${Math.round(maxY)}</text>
        </svg>`;
      };
      ["phys-vx", "phys-vy", "phys-g"].forEach((id) => $(id).addEventListener("input", drawPhys));
      drawPhys();
      return;
    }

    // 20. MONTE CARLO 10,000-TRIAL LAB + QA
    if (slide.layout === "monte-carlo") {
      body.innerHTML = `
        <div class="pill-bar" id="sim-tabs">
          <button type="button" class="pill-btn active" data-sim="monty">三門問題</button>
          <button type="button" class="pill-btn" data-sim="birthday">23 人撞生日</button>
          <button type="button" class="pill-btn" data-sim="gacha">1% 抽卡 100 連</button>
          <button type="button" class="pill-btn" data-sim="coin">10 次硬幣連四正</button>
        </div>
        <div class="split-2">
          <div style="display:flex;flex-direction:column;">
            <textarea class="code-input" id="sim-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="sim-run-btn">執行 10,000 次實驗</button>
              <button type="button" class="btn btn-sm" id="sim-prompt-btn">反查 AI 數學 Prompt</button>
            </div>
            <div class="prompt-box" id="sim-prompt-box" hidden><div style="display:flex;justify-content:space-between;"><strong>先模擬、再請 AI 推導公式</strong><button type="button" class="btn btn-sm" id="sim-copy-prompt">複製</button></div><pre id="sim-prompt-text"></pre></div>
            <div class="console-box" id="sim-console">先在右側鎖定你的直覺押注，再按下「執行 10,000 次實驗」！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:9px;">
            <div class="w-card peach" style="padding:10px 13px;">
              <div style="display:flex;align-items:center;gap:8px;font-size:calc(15px * var(--fs-scale));font-weight:800;">
                <span>你的直覺押注：<strong id="guess-val" style="color:var(--coral);">50%</strong></span>
                <input type="range" id="guess-slider" min="0" max="100" value="50" style="flex:1;" />
                <button type="button" class="btn btn-sm btn-amber" id="lock-guess-btn">鎖定</button>
              </div>
            </div>
            <div class="visual-stage" id="sim-chart-stage" style="min-height:165px;">
              <img src="/assets/s2-probability-lab.jpg" alt="彩珠鐘形機率實驗艙" style="width:100%;height:128px;object-fit:cover;border-radius:10px;margin-bottom:6px;" />
              <div style="text-align:center;font-size:calc(15px * var(--fs-scale));color:var(--muted);">按下左側執行鍵，用 10,000 次真實模擬驗證你的直覺！</div>
            </div>
            ${slide.qa ? `<div id="sim-qa"></div>` : ""}
          </div>
        </div>`;
      let curSim = "monty", guessPct = 50;
      const ed = mountCodeMirror($("sim-cm-ta"), C.SIMULATIONS?.monty?.code || "");
      const loadSim = (k) => {
        curSim = k;
        body.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.sim === k));
        ed.set(C.SIMULATIONS[k].code);
        $("sim-prompt-box").hidden = true;
      };
      body.querySelectorAll("#sim-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadSim(b.dataset.sim)));
      $("guess-slider").addEventListener("input", (e) => { guessPct = Number(e.target.value); $("guess-val").textContent = `${guessPct}%`; });
      $("lock-guess-btn").addEventListener("click", () => showToast(`已鎖定直覺押注 ${guessPct}%！`));
      $("sim-run-btn").addEventListener("click", async () => {
        const btn = $("sim-run-btn"), con = $("sim-console"), chart = $("sim-chart-stage");
        btn.disabled = true; btn.textContent = "模擬中…"; con.classList.remove("has-error");
        try {
          const res = await runPythonScript(ed.get());
          if (res.error) { con.classList.add("has-error"); con.textContent = friendlyPyError(res.error); }
          else {
            const clean = []; let mainV = null, altV = null;
            res.stdout.trim().split("\n").forEach((l) => {
              if (l.startsWith("__SIM_RESULT__:")) { const p = l.split(":"); mainV = Number(p[1]); altV = Number(p[2]); }
              else clean.push(l);
            });
            con.textContent = clean.join("\n");
            if (mainV !== null) {
              const s = C.SIMULATIONS[curSim];
              chart.innerHTML = renderBarsHTML(`${s.title}（與直覺差值 ${Math.abs(mainV - guessPct).toFixed(1)}%）`, [
                { label: "你的直覺押注", val: guessPct, unit: "%", pct: guessPct },
                { label: `10,000 次實測：${s.mainLabel}`, val: mainV, unit: "%", pct: mainV },
                { label: `對照組：${s.altLabel}`, val: altV, unit: "%", pct: altV },
              ]);
              fireConfetti();
            }
          }
        } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
        finally { btn.disabled = false; btn.textContent = "執行 10,000 次實驗"; }
      });
      $("sim-prompt-btn").addEventListener("click", () => {
        const box = $("sim-prompt-box");
        $("sim-prompt-text").textContent = `我剛用 Python 做了 10,000 次「${C.SIMULATIONS[curSim].title}」實驗：\n結果：${$("sim-console").textContent}\n請用高中生聽得懂的方式推導理論值，並檢查與我的模擬是否吻合。`;
        box.hidden = !box.hidden;
      });
      $("sim-copy-prompt").addEventListener("click", () => { navigator.clipboard.writeText($("sim-prompt-text").textContent); showToast("已複製反查 Prompt！"); });
      if (slide.qa) mountQABlock($("sim-qa"), slide.qa, uid);
      return;
    }

    // 21. LIST INDEXER + SLICING BLADE + METHODS
    if (slide.layout === "index-slice") {
      const SONGS = ["七里香", "Super Shy", "Cruel Summer", "晴天", "Idol"];
      const SLICE_ARR = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
      const SLICE_MODES = [
        { expr: "lst[0:4]", idxs: [0, 1, 2, 3], desc: "從索引 0 切到 3（終點 4 不包含）→ [10, 20, 30, 40]" },
        { expr: "lst[2:7]", idxs: [2, 3, 4, 5, 6], desc: "切出中段索引 2～6 → [30, 40, 50, 60, 70]" },
        { expr: "lst[::2]", idxs: [0, 2, 4, 6, 8], desc: "步長 2 代表每隔一格取一個 → [10, 30, 50, 70, 90]" },
        { expr: "lst[-3:]", idxs: [7, 8, 9], desc: "從倒數第 3 個切到結尾 → [80, 90, 100]" },
        { expr: "lst[::-1]", idxs: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0], desc: "步長 -1 一行反轉整條清單（檢查迴文 s == s[::-1] 也靠這招！）" },
      ];
      body.innerHTML = `
        <div class="concept-svg-wrap">${DIAG.render("list-methods")}</div>
        <div class="split-2">
          <div class="w-card">
            <div class="card-h">0-based 雙向索引條：點擊任一首歌查看正向與倒數索引！</div>
            <div class="array-strip" id="idx-strip"></div>
            <div style="font-family:var(--font-mono);font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--coral);margin:6px 0;" id="idx-out">點上方歌曲卡片，體會「第 1 首 ＝ 索引 0」！</div>
            <div class="photo-card" style="margin-top:auto;"><img src="/assets/studio-list-dict-shelf.jpg" alt="有序收納格與鑰匙標籤玻璃罐" style="height:126px;" /></div>
          </div>
          <div class="w-card violet" style="justify-content:space-between;">
            <div>
              <div class="card-h">互動切片刀 <code>lst[起點:終點:間隔]</code></div>
              <div class="pill-bar" id="sl-tabs" style="margin-top:6px;">
                ${SLICE_MODES.map((m, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-sl="${i}">${esc(m.expr)}</button>`).join("")}
              </div>
              <div class="array-strip" id="sl-strip"></div>
              <div style="font-family:var(--font-mono);font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--violet);margin:6px 0;" id="sl-expr"></div>
              <p id="sl-desc" style="font-weight:700;"></p>
            </div>
            <div id="sl-quiz"></div>
          </div>
        </div>`;
      $("idx-strip").innerHTML = SONGS.map((s, i) => `<button type="button" class="array-cell" data-ii="${i}" style="cursor:pointer;"><div class="array-idx">[${i}] / [${i - SONGS.length}]</div><div class="array-val" style="font-size:calc(15px * var(--fs-scale));">${s}</div></button>`).join("");
      $("idx-strip").querySelectorAll(".array-cell").forEach((cell) =>
        cell.addEventListener("click", () => {
          const i = Number(cell.dataset.ii);
          $("idx-strip").querySelectorAll(".array-cell").forEach((c, idx) => {
            c.classList.toggle("active", idx === i);
            c.classList.remove("slice-pop");
            if (idx === i) { void c.offsetWidth; c.classList.add("slice-pop"); }
          });
          const out = $("idx-out");
          out.textContent = `songs[${i}] == songs[${i - SONGS.length}] == "${SONGS[i]}"`;
          out.classList.remove("panel-pop"); void out.offsetWidth; out.classList.add("panel-pop");
        }),
      );
      const drawSl = (mi, animate = false) => {
        const m = SLICE_MODES[mi];
        body.querySelectorAll("#sl-tabs .pill-btn").forEach((b, i) => b.classList.toggle("active", i === mi));
        const orderMap = new Map(m.idxs.map((idx, seq) => [idx, seq]));
        $("sl-strip").innerHTML = SLICE_ARR.map((v, i) => {
          const seq = orderMap.get(i);
          const isHit = seq !== undefined;
          const animStyle = animate && isHit ? `animation-delay:${seq * 48}ms;` : "";
          return `<div class="array-cell ${isHit ? "active" : ""} ${animate && isHit ? "slice-pop" : ""}" style="flex:1 1 48px;opacity:${isHit ? 1 : 0.35};padding:6px 3px;${animStyle}"><div class="array-idx">[${i}]</div><div class="array-val" style="font-size:calc(15px * var(--fs-scale));">${v}</div></div>`;
        }).join("");
        $("sl-expr").textContent = `${m.expr} → ${JSON.stringify(m.idxs.map((i) => SLICE_ARR[i]))}`;
        $("sl-desc").textContent = m.desc;
        if (animate) {
          $("sl-expr").classList.remove("panel-pop"); void $("sl-expr").offsetWidth; $("sl-expr").classList.add("panel-pop");
        }
      };
      body.querySelectorAll("#sl-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => drawSl(Number(b.dataset.sl), true)));
      drawSl(0, false);
      if (slide.quizKey) mountInlineQuiz($("sl-quiz"), slide.quizKey, uid);
      return;
    }

    // 22. 2D MATRIX + DICTIONARY + MAP PIPELINE
    if (slide.layout === "matrix-dict") {
      const MAT = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
      body.innerHTML = `
        <div class="concept-svg-wrap">${DIAG.render("dict-map")}</div>
        <div class="split-2">
          <div class="w-card">
            <div class="card-h">互動二維矩陣：點擊任一格觀察 <code>arr[row][col]</code></div>
            <div class="mat-grid" id="mat2d-grid"></div>
            <div style="font-family:var(--font-mono);font-size:calc(15.8px * var(--fs-scale));font-weight:900;color:var(--coral);text-align:center;margin-top:6px;" id="mat2d-out"></div>
            <p style="font-size:calc(15px * var(--fs-scale));text-align:center;margin-top:4px;">口訣：先選「第幾列 (row)」、再選「第幾欄 (col)」，通通從 0 數起！</p>
          </div>
          <div id="md-quiz"></div>
        </div>`;
      let mr = 1, mc = 2;
      const drawM = (animate = false) => {
        let html = `<div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--muted);padding-top:8px;text-align:center;">r \\ c</div>`;
        for (let c = 0; c < 3; c++) html += `<div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--violet);padding-top:8px;text-align:center;">col ${c}</div>`;
        for (let r = 0; r < 3; r++) {
          html += `<div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--coral);padding-top:10px;text-align:center;">row ${r}</div>`;
          for (let c = 0; c < 3; c++) {
            const picked = r === mr && c === mc;
            const cls = picked ? `picked${animate ? " slice-pop" : ""}` : r === mr || c === mc ? "rc-glow" : "";
            html += `<button type="button" class="mat-cell ${cls}" data-r="${r}" data-c="${c}">${MAT[r][c]}</button>`;
          }
        }
        $("mat2d-grid").innerHTML = html;
        const out = $("mat2d-out");
        out.textContent = `arr[${mr}][${mc}] == ${MAT[mr][mc]}（第 ${mr} 列、第 ${mc} 欄）`;
        if (animate) { out.classList.remove("panel-pop"); void out.offsetWidth; out.classList.add("panel-pop"); }
        $("mat2d-grid").querySelectorAll(".mat-cell").forEach((btn) =>
          btn.addEventListener("click", () => { mr = Number(btn.dataset.r); mc = Number(btn.dataset.c); drawM(true); }),
        );
      };
      drawM(false);
      if (slide.quizKey) mountInlineQuiz($("md-quiz"), slide.quizKey, uid);
      return;
    }

    // 23. SELECTION SORT ARENA
    if (slide.layout === "selection-sort") {
      const INIT = [172, 158, 169, 152, 165, 160];
      body.innerHTML = `
        <div class="split-2">
          <div class="photo-card tall">
            <img src="/assets/knight-sort-search.jpg" alt="彩虹漸層木柱排序與對半切木球" />
            <div class="photo-card-body">
              <div class="card-h">選擇排序法（Selection Sort）兩步驟重複！</div>
              <p>① 從「還沒排好的人」全部比過、找出最矮；② 把他交換固定到最前面，剩下的人繼續比下一輪！</p>
            </div>
          </div>
          <div class="w-card violet" style="justify-content:space-between;">
            <div>
              <div class="card-h">互動擂台賽：把身高 <code>[172, 158, 169, 152, 165, 160]</code> 由矮排到高！</div>
              <div class="sort-stage" id="sel-stage" style="margin-top:8px;"></div>
              <p id="sel-log" style="margin-top:9px;font-weight:800;color:var(--ink);"></p>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="sel-next">下一輪擂台賽</button>
              <button type="button" class="btn btn-sm" id="sel-reset">重新打亂</button>
            </div>
          </div>
        </div>`;
      let arr = [...INIT], done = 0;
      const drawSel = (hi, msg) => {
        $("sel-stage").innerHTML = arr.map((v, i) => {
          const h = Math.round(((v - 140) / 38) * 118 + 26);
          const cls = i < done ? "sorted" : i === hi ? "min-pick" : "";
          return `<div class="sort-bar ${cls}" style="height:${h}px;">${v}</div>`;
        }).join("");
        $("sel-log").textContent = msg;
      };
      $("sel-next").addEventListener("click", () => {
        if (done >= arr.length) { drawSel(-1, "全部 6 位同學由矮到高排好座位了！（選擇排序完成！）"); return; }
        let minIdx = done;
        for (let j = done + 1; j < arr.length; j++) if (arr[j] < arr[minIdx]) minIdx = j;
        const picked = arr[minIdx];
        [arr[done], arr[minIdx]] = [arr[minIdx], arr[done]];
        done += 1;
        drawSel(done - 1, `第 ${done} 輪擂台賽：找到最矮 ${picked} cm，固定至第 ${done} 格！`);
      });
      $("sel-reset").addEventListener("click", () => { arr = [...INIT]; done = 0; drawSel(-1, "按「下一輪擂台賽」，看每輪如何把最矮固定到前面！"); });
      drawSel(-1, "按「下一輪擂台賽」，看每輪如何把最矮固定到前面！");
      return;
    }

    // 24. ANTI-CHEAT BINARY SEARCH MIND READER
    if (slide.layout === "mind-reader") {
      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;"><span class="role-chip teach">第 <span id="mr-step">1</span> / 10 步</span><button type="button" class="btn btn-sm" id="mr-reset">重玩一局</button></div>
              <div style="text-align:center;margin:10px 0 4px;">
                <div style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);font-weight:800;">請心裡想一個 1～1000 的數字，電腦猜：</div>
                <div class="grad-text" style="font-family:var(--font-display);font-size:calc(50px * var(--fs-scale));font-weight:900;line-height:1.1;" id="mr-guess">500</div>
              </div>
              <div class="range-bar-wrap"><div class="range-bar-active" id="mr-bar" style="left:0%;width:100%;"></div></div>
              <div style="font-size:calc(15px * var(--fs-scale));color:var(--muted);font-weight:700;">鎖定範圍：<span id="mr-range">1 ～ 1000</span>（剩 <span id="mr-rem">1000</span> 個）</div>
              <div class="btn-row" style="justify-content:center;">
                <button type="button" class="btn btn-sm" id="mr-big">實際更大</button>
                <button type="button" class="btn btn-sm btn-mint" id="mr-hit">猜中了！</button>
                <button type="button" class="btn btn-sm" id="mr-small">實際更小</button>
              </div>
            </div>
            <div id="mr-status" style="margin-top:8px;padding:8px 11px;border-radius:10px;background:var(--surface-warm);font-size:calc(15px * var(--fs-scale));font-weight:800;">試試故意說謊矛盾，看電腦如何立刻用 low &gt; high 抓包！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="photo-card"><img src="/assets/s2-loops-radar.jpg" alt="同心圓二分搜尋對半切模型" style="height:125px;" /></div>
            <div id="mr-quiz" style="flex:1;"></div>
          </div>
        </div>`;
      let low = 1, high = 1000, step = 1, over = false;
      const updMR = (msg) => {
        const rem = Math.max(0, high - low + 1);
        const mid = Math.floor((low + high) / 2);
        $("mr-step").textContent = step;
        $("mr-guess").textContent = rem > 0 ? mid : "BUG!";
        $("mr-range").textContent = rem > 0 ? `${low} ～ ${high}` : "空集合（邏輯矛盾！）";
        $("mr-rem").textContent = rem;
        $("mr-bar").style.left = `${((low - 1) / 1000) * 100}%`;
        $("mr-bar").style.width = `${(rem / 1000) * 100}%`;
        if (msg) $("mr-status").textContent = msg;
        ["mr-big", "mr-hit", "mr-small"].forEach((id) => { $(id).disabled = over; });
      };
      const ans = (dir) => {
        if (over) return;
        const mid = Math.floor((low + high) / 2);
        if (dir === "hit") { over = true; fireConfetti(); updMR(`第 ${step} 步鎖定 ${mid}！1,000 範圍永遠不超過 10 步！`); return; }
        if (dir === "big") low = mid + 1; else high = mid - 1;
        if (low > high) { over = true; updMR(`抓包說謊！low (${low}) > high (${high})，區間變空集合，剛剛有人偷改答案！`); return; }
        step += 1;
        updMR(`切掉一半！剩下 ${high - low + 1} 個可能，改猜 ${Math.floor((low + high) / 2)}。`);
      };
      $("mr-big").addEventListener("click", () => ans("big"));
      $("mr-small").addEventListener("click", () => ans("small"));
      $("mr-hit").addEventListener("click", () => ans("hit"));
      $("mr-reset").addEventListener("click", () => { low = 1; high = 1000; step = 1; over = false; updMR("新局開始！心裡想一個 1～1000 的整數！"); });
      updMR();
      if (slide.quizKey) mountInlineQuiz($("mr-quiz"), slide.quizKey, uid);
      return;
    }

    // 25. AI CRASH LAB + BUG DETECTIVE
    if (slide.layout === "ai-crash") {
      body.innerHTML = `
        <div class="split-2">
          <div class="w-card">
            <div class="card-h">實測一份 AI 考前排程草稿（點下方兩顆測試鍵引爆漏洞！）</div>
            ${renderCodeStatic(C.BUGGY_PLANNER || "")}
            <div class="btn-row">
              <button type="button" class="btn btn-sm btn-primary" id="crash-zero">測試 1：剩 0 天 (直接當機!)</button>
              <button type="button" class="btn btn-sm btn-amber" id="crash-over">測試 2：1 天讀 22hr (難度寫反!)</button>
            </div>
            <div class="console-box" id="crash-con">按下上方測試鍵，親眼見證未經審查的 AI 程式如何翻車！</div>
          </div>
          <div id="crash-bug"></div>
        </div>`;
      const runCrash = async (extra) => {
        const con = $("crash-con");
        con.classList.remove("has-error");
        con.textContent = "執行中…";
        try {
          const res = await runPythonScript(`${C.BUGGY_PLANNER}\n${extra}`);
          if (res.error) { con.classList.add("has-error"); con.textContent = friendlyPyError(res.error); }
          else con.textContent = res.stdout.trim() + "\n[審查警報] 1 天排 22 小時不睡覺，且最難數學竟然比歷史少讀 5 倍！";
        } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
      };
      $("crash-zero").addEventListener("click", () => runCrash('make_plan([("Math", 5), ("Eng", 3)], 0, 12)'));
      $("crash-over").addEventListener("click", () => runCrash('make_plan([("Math", 5), ("History", 1)], 1, 22)'));
      mountBugDetective($("crash-bug"), "s40", uid);
      return;
    }

    // 26. CAPSTONE BLUEPRINT PLANNER (On-screen, saved to D1 state.qa!)
    if (slide.layout === "capstone-blueprint") {
      body.innerHTML = `
        <div class="pill-bar" id="bp-tabs">
          <button type="button" class="pill-btn active" data-s3="study">智慧考前排程儀表板</button>
          <button type="button" class="pill-btn" data-s3="music">2D 音樂能量星圖</button>
          <button type="button" class="pill-btn" data-s3="essay">英文 Essay 詞彙診斷</button>
          <button type="button" class="pill-btn" data-s3="pwd">密碼安全體檢儀</button>
        </div>
        <div class="split-2">
          <div class="w-card">
            <div class="form-field"><label for="cap-title">1. 我的專題名稱</label><input class="text-input" id="cap-title" /></div>
            <div class="form-field"><label for="cap-problem">2. 想解決的真實痛點（Problem Finding）</label><textarea class="text-area" id="cap-problem"></textarea></div>
            <div class="form-field"><label for="cap-ai-plan">3. 人機分工：哪塊我親手寫？哪塊帶架構請 AI 擴充？</label><textarea class="text-area" id="cap-ai-plan" placeholder="例：check_input 防呆與核心排序由我手寫，圖表配色與文字建議請 AI 擴充。"></textarea></div>
          </div>
          <div class="w-card violet">
            <div class="card-h">4. 寫下 3 條驗收標準（Reward Function，自動存於雲端）</div>
            <div class="form-field"><label for="cap-r1">標準 1（防呆與異常保護）</label><input class="text-input" id="cap-r1" /></div>
            <div class="form-field"><label for="cap-r2">標準 2（核心邏輯與人性上限）</label><input class="text-input" id="cap-r2" /></div>
            <div class="form-field"><label for="cap-r3">標準 3（輸出視覺化與使用者體驗）</label><input class="text-input" id="cap-r3" /></div>
            <p style="font-size:calc(13.8px * var(--fs-scale));color:var(--mint);font-weight:800;margin-top:auto;">填完會自動同步至雲端紀錄，下一頁立刻在視覺化舞台編寫與展示！</p>
          </div>
        </div>`;
      const fields = [
        ["cap-title", "cap_title", "專題名稱"],
        ["cap-problem", "cap_problem", "專題痛點定義"],
        ["cap-ai-plan", "cap_ai_plan", "專題人機分工規劃"],
        ["cap-r1", "cap_r1", "驗收標準 1"],
        ["cap-r2", "cap_r2", "驗收標準 2"],
        ["cap-r3", "cap_r3", "驗收標準 3"],
      ];
      const fillPreset = (k, force) => {
        body.querySelectorAll("#bp-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.s3 === k));
        const p = C.S3_PRESETS[k];
        if (!p) return;
        if (force || !state.qa.cap_title?.text) {
          $("cap-title").value = p.title;
          $("cap-problem").value = p.problem;
          $("cap-r1").value = p.r1;
          $("cap-r2").value = p.r2;
          $("cap-r3").value = p.r3;
          fields.forEach(([domId, qaKey, lbl]) => {
            if ($(domId).value) recordQA(qaKey, uid, lbl, $(domId).value);
          });
        }
      };
      fields.forEach(([domId, qaKey, lbl]) => {
        const el = $(domId);
        if (state.qa[qaKey]?.text) el.value = state.qa[qaKey].text;
        el.addEventListener("input", () => recordQA(qaKey, uid, lbl, el.value));
      });
      body.querySelectorAll("#bp-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => fillPreset(b.dataset.s3, true)));
      fillPreset("study", false);
      return;
    }

    // 27. CAPSTONE VISUAL MINI-APP STAGE (Study / 2D Music Starmap / Essay / Password)
    if (slide.layout === "capstone-stage") {
      body.innerHTML = `
        <div class="pill-bar" id="s3-tabs">
          <button type="button" class="pill-btn active" data-s3="study">智慧考前排程</button>
          <button type="button" class="pill-btn" data-s3="music">2D 音樂能量星圖</button>
          <button type="button" class="pill-btn" data-s3="essay">Essay 詞彙診斷</button>
          <button type="button" class="pill-btn" data-s3="pwd">密碼安全體檢</button>
        </div>
        <div class="split-2">
          <div style="display:flex;flex-direction:column;">
            <textarea class="code-input" id="s3-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="s3-run-btn">執行並渲染視覺 App</button>
              <button type="button" class="btn btn-sm btn-mint" id="s3-build-btn">AI 擴充 Prompt</button>
              <button type="button" class="btn btn-sm btn-amber" id="s3-audit-btn">魔鬼審查 Prompt</button>
            </div>
            <div class="prompt-box" id="s3-prompt-box" hidden><div style="display:flex;justify-content:space-between;"><strong id="s3-prompt-lbl">Prompt</strong><button type="button" class="btn btn-sm" id="s3-copy-btn">複製</button></div><pre id="s3-prompt-txt"></pre></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:9px;">
            <div class="preview-card" id="s3-visual" style="flex:1;overflow-y:auto;">
              <span class="preview-badge">VISUAL MINI-APP STAGE</span>
              <h3 style="margin:4px 0;">按下左側「執行並渲染視覺 App」！</h3>
              <p>右側將即時渲染長條圖、2D 音樂能量星圖、Essay 詞彙診斷或密碼安全體檢卡片！</p>
            </div>
            <div class="console-box" id="s3-con" style="margin-top:0;">終端機輸出與防呆攔截訊息會顯示在這裡。</div>
          </div>
        </div>`;
      let curS3 = "study";
      const ed = mountCodeMirror($("s3-cm-ta"), C.S3_PRESETS?.study?.code || "");
      const loadS3 = (k) => {
        curS3 = k;
        body.querySelectorAll("#s3-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.s3 === k));
        ed.set(C.S3_PRESETS[k].code);
        $("s3-prompt-box").hidden = true;
      };
      body.querySelectorAll("#s3-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => loadS3(b.dataset.s3)));
      $("s3-run-btn").addEventListener("click", async () => {
        const btn = $("s3-run-btn"), con = $("s3-con"), vis = $("s3-visual");
        btn.disabled = true; btn.textContent = "渲染中…"; con.classList.remove("has-error");
        try {
          const res = await runPythonScript(ed.get());
          if (res.error) { con.classList.add("has-error"); con.textContent = friendlyPyError(res.error); }
          else {
            const clean = [];
            res.stdout.trim().split("\n").forEach((l) => {
              if (l.startsWith("__APP_CARD__")) {
                const c = JSON.parse(l.slice("__APP_CARD__".length));
                const viz = c.kind === "starmap" ? renderStarmapSVG(c.me, c.songs) : renderBarsHTML(c.title, c.items || []);
                vis.innerHTML = `<span class="preview-badge">${esc(c.badge)}</span><h3 style="margin:3px 0 8px;font-size:calc(17.5px * var(--fs-scale));">${esc(c.title)}</h3>${viz}<div style="margin-top:8px;padding:8px 10px;border-radius:9px;font-size:calc(15px * var(--fs-scale));font-weight:800;background:${c.overload ? "var(--coral-soft)" : "var(--mint-soft)"};color:${c.overload ? "var(--coral)" : "var(--mint)"};">${esc(c.alert)}</div>`;
              } else clean.push(l);
            });
            con.textContent = clean.join("\n") || "> 視覺化渲染成功！";
            fireConfetti();
          }
        } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
        finally { btn.disabled = false; btn.textContent = "執行並渲染視覺 App"; }
      });
      const showP = (mode) => {
        const t = state.qa.cap_title?.text || C.S3_PRESETS[curS3].title;
        const r = [state.qa.cap_r1?.text, state.qa.cap_r2?.text, state.qa.cap_r3?.text].filter(Boolean).join(" / ");
        $("s3-prompt-lbl").textContent = mode === "build" ? "Step 3：帶三模組架構請 AI 擴充功能" : "Step 4：魔鬼程式碼審查 Prompt";
        $("s3-prompt-txt").textContent =
          mode === "build"
            ? `我已完成「${t}」核心三模組（check_input / solve_core / render_card），驗收標準：${r || "防呆、正確邏輯、視覺化"}。\n請保持三模組與 __APP_CARD__ 介面不變，新增 1 個亮點功能並列出 3 個邊界測試案例。`
            : `請擔任嚴格工程師，幫我審查以下「${t}」程式碼：\n1. 故意找出 3 組會讓它當機或產生沉默 Bug 的極端輸入。\n2. 逐條給出具體修改建議。\n\n\`\`\`python\n${ed.get()}\n\`\`\``;
        $("s3-prompt-box").hidden = false;
      };
      $("s3-build-btn").addEventListener("click", () => showP("build"));
      $("s3-audit-btn").addEventListener("click", () => showP("audit"));
      $("s3-copy-btn").addEventListener("click", () => { navigator.clipboard.writeText($("s3-prompt-txt").textContent); showToast("已複製 Prompt！"); });
      return;
    }

    // 28. DEVIL ATTACK CARDS + BEFORE-VS-AFTER REFLECTION
    if (slide.layout === "attack-reflect") {
      const beforeText = (state.qa.qa_before?.text || "").trim() || "（尚未在開場動機頁填寫出發點想法）";
      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:calc(15px * var(--fs-scale));">8 張魔鬼邊界測試卡（隨機抽 2 張實測你的作品！）</strong>
              <button type="button" class="btn btn-sm btn-amber" id="draw-atk-btn">隨機抽 2 張</button>
            </div>
            <div class="split-even" id="atk-grid" style="gap:7px;">
              ${(C.ATTACK_CARDS || [])
                .map((a, i) => `<div class="attack-card" data-ai="${i}"><div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--coral);">${esc(a.num)}</div><div style="font-size:calc(15px * var(--fs-scale));font-weight:800;margin:2px 0;">${esc(a.title)}</div><div style="font-size:calc(13.8px * var(--fs-scale));color:var(--ink-secondary);">${esc(a.target)} → ${esc(a.check)}</div></div>`)
                .join("")}
            </div>
          </div>
          <div class="w-card violet" style="justify-content:space-between;gap:10px;">
            <div>
              <div class="card-h">思維蛻變前後對照（出發點 vs. 現在的你）</div>
              <div style="padding:9px 11px;border-radius:10px;background:#fff;border:1px solid var(--line);font-size:calc(15px * var(--fs-scale));margin-bottom:8px;">
                <strong>開場時的出發點想法：</strong><span style="color:var(--ink-secondary);">${esc(beforeText)}</span>
              </div>
              <div id="ar-qa"></div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="ar-export-html">下載離線個人複習手冊 (.html)</button>
              <a href="/assignments" class="btn btn-mint" style="text-decoration:none;">前往課後作業與 AI 協作 →</a>
            </div>
          </div>
        </div>`;
      $("draw-atk-btn").addEventListener("click", () => {
        const allCards = Array.from(body.querySelectorAll(".attack-card"));
        const finalIdxs = (C.ATTACK_CARDS || []).map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 2);
        let ticks = 0;
        const spin = setInterval(() => {
          ticks += 1;
          if (ticks < 6) {
            const tmp = allCards.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 2);
            allCards.forEach((el, i) => el.classList.toggle("highlighted", tmp.includes(i)));
          } else {
            clearInterval(spin);
            allCards.forEach((el, i) => {
              const hit = finalIdxs.includes(i);
              el.classList.toggle("highlighted", hit);
              el.classList.remove("panel-pop");
              if (hit) { void el.offsetWidth; el.classList.add("panel-pop"); }
            });
            showToast(`抽中 ${C.ATTACK_CARDS[finalIdxs[0]].num} 與 ${C.ATTACK_CARDS[finalIdxs[1]].num}！`);
          }
        }, 72);
        activeIntervals.push(spin);
      });
      if (slide.qa) mountQABlock($("ar-qa"), slide.qa, uid);
      $("ar-export-html").addEventListener("click", exportOfflineHandbook);
      return;
    }

    // 29. BEBRAS SLIDE (Single or Tabbed Pair + Photo + Reasoning Note)
    if (slide.layout === "bebras") {
      if (Array.isArray(slide.bebrasIds) && slide.bebrasIds.length > 1) {
        body.innerHTML = `
          <div class="pill-bar" id="beb-tabs">
            ${slide.bebrasIds
              .map((bid, i) => {
                const p = (PB.BEBRAS_PUZZLES || []).find((x) => x.id === bid);
                return `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-bid="${bid}">${esc(p ? p.title : bid)}</button>`;
              })
              .join("")}
          </div>
          <div id="beb-box" style="flex:1;"></div>`;
        const showB = (bid) => {
          body.querySelectorAll("#beb-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.bid === bid));
          mountBebrasBox($("beb-box"), bid, uid);
        };
        body.querySelectorAll("#beb-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => showB(b.dataset.bid)));
        showB(slide.bebrasIds[0]);
      } else if (slide.image) {
        body.innerHTML = `
          <div class="split-2">
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="photo-card tall">
                <img src="${esc(slide.image)}" alt="${esc(slide.imageAlt || "")}" />
                <div class="photo-card-body">
                  <div class="card-h">${esc(slide.photoTitle || "運算思維實戰解題")}</div>
                  <p>${slide.photoDesc || ""}</p>
                </div>
              </div>
              ${slide.fill ? `<div id="beb-fill"></div>` : ""}
            </div>
            <div id="beb-box"></div>
          </div>`;
        mountBebrasBox($("beb-box"), slide.bebrasId, uid);
        if (slide.fill) mountFillBlock($("beb-fill"), slide.fill, uid);
      } else {
        body.innerHTML = `<div id="beb-box" style="flex:1;"></div>${slide.fill ? `<div id="beb-fill"></div>` : ""}`;
        mountBebrasBox($("beb-box"), slide.bebrasId, uid);
        if (slide.fill) mountFillBlock($("beb-fill"), slide.fill, uid);
      }
      return;
    }

    // 30. FILL + QA INTERACTIVE COMPUTER WORKBENCH (Replaces Paper Worksheets!)
    if (slide.layout === "fill-lab") {
      body.innerHTML = `
        ${slide.diagram ? `<div class="concept-svg-wrap">${DIAG.render(slide.diagram)}</div>` : ""}
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${slide.image ? `<div class="photo-card"><img src="${esc(slide.image)}" alt="${esc(slide.imageAlt || "")}" style="height:142px;" /></div>` : ""}
            ${(slide.cards || []).map((c) => `<div class="w-card ${esc(c.tone || "")}" style="padding:11px 14px;"><div class="card-h">${c.title}</div><p>${c.body}</p></div>`).join("")}
            <div id="fl-fill-1"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${slide.fill2 ? `<div id="fl-fill-2"></div>` : ""}
            ${slide.quizKey ? `<div id="fl-quiz"></div>` : ""}
            ${slide.qa ? `<div id="fl-qa"></div>` : ""}
          </div>
        </div>`;
      if (slide.fill) mountFillBlock($("fl-fill-1"), slide.fill, uid);
      if (slide.fill2) mountFillBlock($("fl-fill-2"), slide.fill2, uid);
      if (slide.quizKey) mountInlineQuiz($("fl-quiz"), slide.quizKey, uid);
      if (slide.qa) mountQABlock($("fl-qa"), slide.qa, uid);
      return;
    }

    // 31. INTEGRATED MCQ DECK (All 32 Reading MCQs!)
    if (slide.layout === "mcq-deck") {
      mountMCQDeck(body, slide);
      return;
    }

    // 32. INTEGRATED PYTHON CODING DOJO (All 31 Pyodide Auto-Graded Drills!)
    if (slide.layout === "code-dojo") {
      mountCodeDojo(body, slide);
      return;
    }

    // 33. CREATOR COMPASS: 6 Indispensable Product-Building Pillars (Interactive "Turn One Off!" Simulator)
    if (slide.layout === "creator-compass") {
      const PILLARS = [
        {
          key: "think",
          img: "/assets/ico-observe.jpg",
          title: "觀察與思考",
          sub: "找到真正值得解的痛點",
          fail: "沒有觀察思考：做出一個沒人想用、解決假問題的炫技玩具！",
        },
        {
          key: "create",
          img: "/assets/ico-create.jpg",
          title: "創意發想",
          sub: "給作品獨特靈魂與趣味",
          fail: "沒有創意發想：作品跟網路上千篇一律的公版完全一樣，毫無記憶點！",
        },
        {
          key: "design",
          img: "/assets/ico-design.jpg",
          title: "產品設計",
          sub: "站在使用者角度規劃畫面與流程",
          fail: "沒有產品設計：功能明明很強，但按鈕藏太深、流程混亂，沒人知道怎麼開始用！",
        },
        {
          key: "logic",
          img: "/assets/ico-logic.jpg",
          title: "邏輯與表達",
          sub: "把模糊想法拆成明確步驟與規則",
          fail: "沒有邏輯表達：說不清規則與先後順序，連給 AI 的指令都自相矛盾！",
        },
        {
          key: "ai",
          img: "/assets/ico-ai-coop.jpg",
          title: "AI 協作操作",
          sub: "帶規格指揮 AI 加速與擴充",
          fail: "少了 AI 協作：一個人從零手刻所有繁瑣細節，進度慢了十倍、靈感還沒實現就累了！",
        },
        {
          key: "verify",
          img: "/assets/ico-verify.jpg",
          title: "驗證與把關",
          sub: "測極端邊界、抓出沉默漏洞",
          fail: "少了驗證把關：畫面超漂亮且完全不報錯，一上線卻偷偷算錯錢、洩漏資料或直接當機！",
        },
      ];
      const onMap = Object.fromEntries(PILLARS.map((p) => [p.key, true]));

      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>試著點掉任何一塊拼圖，看右側雷達圖與真實產品會發生什麼事！</strong>
              <button type="button" class="btn btn-sm" id="cc-reset-all">全部點亮</button>
            </div>
            <div class="pillar-grid" id="cc-grid"></div>
            <div class="outcome-meter" id="cc-outcome"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="radar-wrap">
              <svg viewBox="0 0 220 202" class="radar-svg" style="width:205px;aspect-ratio:220/202;height:auto;flex-shrink:0;" id="cc-radar" role="img" aria-label="六大數位創造者能力即時雷達圖"></svg>
              <div style="flex:1;min-width:160px;">
                <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px;">
                  <img src="/assets/ico-design.jpg" class="craft-ico sm" alt="" />
                  <div>
                    <div style="font-size:calc(14.5px * var(--fs-scale));font-weight:800;color:var(--muted);">作品健康完整度</div>
                    <strong id="cc-score-txt" style="font-size:calc(28px * var(--fs-scale));font-family:var(--font-display);color:#047857;line-height:1.1;">100%</strong>
                  </div>
                </div>
                <p style="margin:6px 0 0;font-size:calc(15.5px * var(--fs-scale));line-height:1.6;color:var(--ink-secondary);">程式只是 6 塊拼圖之一。真正的主角是<strong>能把觀察、創意、設計、邏輯、AI 協作與驗證串成作品的你</strong>！</p>
              </div>
            </div>
            <div id="cc-qa" style="flex:1;"></div>
          </div>
        </div>`;

      const cx = 110, cy = 101, R = 68;
      const labels = ["觀察", "創意", "設計", "邏輯", "AI協作", "驗證"];
      const ptAt = (i, r) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
        return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
      };
      const curRadii = PILLARS.map(() => R);
      let curDispPct = 100;
      let radarRaf = 0;

      // Build static radar grid ONCE so polygon vertices smoothly morph in-place on click!
      const outerPts = PILLARS.map((_, i) => ptAt(i, R).map((n) => n.toFixed(1)).join(",")).join(" ");
      const midPts = PILLARS.map((_, i) => ptAt(i, R * 0.52).map((n) => n.toFixed(1)).join(",")).join(" ");
      $("cc-radar").innerHTML = `
        <polygon points="${outerPts}" fill="#fff" stroke="#ddd4ec" stroke-width="1.6"/>
        <polygon points="${midPts}" fill="none" stroke="#ece6f7" stroke-width="1.1" stroke-dasharray="3 3"/>
        ${PILLARS.map((_, i) => {
          const [x, y] = ptAt(i, R);
          return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#ece6f7" stroke-width="1.1"/>`;
        }).join("")}
        <polygon id="cc-radar-poly" points="${outerPts}" fill="rgba(16,185,129,0.28)" stroke="#059669" stroke-width="2.6"/>
        ${PILLARS.map((_, i) => {
          const [vx, vy] = ptAt(i, R);
          const [lx, ly] = ptAt(i, R + 21);
          return `<circle id="cc-dot-${i}" cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="4.8" fill="#059669"/>
            <text id="cc-lbl-${i}" x="${lx.toFixed(1)}" y="${(ly + 4.5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#221f33">${labels[i]}</text>`;
        }).join("")}`;

      const animateRadar = (animate) => {
        const targetRadii = PILLARS.map((p) => (onMap[p.key] ? R : R * 0.18));
        const onCount = PILLARS.filter((p) => onMap[p.key]).length;
        const targetPct = Math.round((onCount / PILLARS.length) * 100);
        const polyFill = onCount === 6 ? "rgba(16,185,129,0.28)" : onCount >= 4 ? "rgba(124,58,237,0.24)" : "rgba(244,93,72,0.28)";
        const polyStroke = onCount === 6 ? "#059669" : onCount >= 4 ? "#7c3aed" : "#f45d48";

        const applyFrame = (radii, pctNum) => {
          const poly = $("cc-radar-poly");
          if (!poly) return;
          poly.setAttribute("points", radii.map((r, i) => ptAt(i, r).map((n) => n.toFixed(1)).join(",")).join(" "));
          poly.setAttribute("fill", polyFill);
          poly.setAttribute("stroke", polyStroke);
          radii.forEach((r, i) => {
            const [vx, vy] = ptAt(i, r);
            const dot = $(`cc-dot-${i}`);
            const lbl = $(`cc-lbl-${i}`);
            if (dot) { dot.setAttribute("cx", vx.toFixed(1)); dot.setAttribute("cy", vy.toFixed(1)); dot.setAttribute("fill", onMap[PILLARS[i].key] ? polyStroke : "#d1c7e0"); }
            if (lbl) lbl.setAttribute("fill", onMap[PILLARS[i].key] ? "#221f33" : "#b91c1c");
          });
          if ($("cc-score-txt")) {
            $("cc-score-txt").textContent = `${Math.round(pctNum)}%`;
            $("cc-score-txt").style.color = onCount === 6 ? "#047857" : onCount >= 4 ? "#7c3aed" : "#c93326";
          }
        };

        if (radarRaf) cancelAnimationFrame(radarRaf);
        if (!animate) {
          targetRadii.forEach((v, i) => { curRadii[i] = v; });
          curDispPct = targetPct;
          applyFrame(curRadii, curDispPct);
          return;
        }
        const startRadii = curRadii.slice();
        const startPct = curDispPct;
        const t0 = performance.now();
        const dur = 320;
        const step = (now) => {
          const u = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - u, 3);
          for (let i = 0; i < PILLARS.length; i++) curRadii[i] = startRadii[i] + (targetRadii[i] - startRadii[i]) * ease;
          curDispPct = startPct + (targetPct - startPct) * ease;
          applyFrame(curRadii, curDispPct);
          if (u < 1) { radarRaf = requestAnimationFrame(step); activeRafs.push(radarRaf); }
        };
        radarRaf = requestAnimationFrame(step);
        activeRafs.push(radarRaf);
      };

      const drawCC = (animate = false) => {
        $("cc-grid").innerHTML = PILLARS.map((p) => {
          const isOn = onMap[p.key];
          return `<button type="button" class="pillar-tile ${isOn ? "" : "is-off"}" data-pk="${p.key}">
            <div class="pillar-head">
              <img src="${esc(p.img)}" class="craft-ico" alt="" />
              <span class="pillar-state">${isOn ? "運作中" : "已抽離"}</span>
            </div>
            <div class="pillar-title">${esc(p.title)}</div>
            <div class="pillar-desc">${esc(p.sub)}</div>
          </button>`;
        }).join("");

        animateRadar(animate);

        const missing = PILLARS.filter((p) => !onMap[p.key]);
        const om = $("cc-outcome");
        if (!missing.length) {
          om.className = `outcome-meter${animate ? " panel-pop" : ""}`;
          om.innerHTML = `<div style="display:flex;align-items:center;gap:11px;">
            <img src="/assets/ico-verify.jpg" class="craft-ico sm" alt="" />
            <div>
              <strong style="color:#047857;">6 大能力完整連動：可上線、好用又安全的好作品！</strong>
              <div style="color:var(--ink-secondary);margin-top:2px;">點點看上面任一張卡片「抽掉」那項能力，觀察缺一不可的真實後果。</div>
            </div>
          </div>`;
        } else {
          om.className = `outcome-meter warn${animate ? " panel-pop" : ""}`;
          om.innerHTML = `<div style="display:flex;align-items:flex-start;gap:11px;">
            <img src="/assets/ico-killswitch.jpg" class="craft-ico sm" alt="" />
            <div>
              <strong style="color:#b91c1c;">系統缺口警報（目前缺少 ${missing.length} 項關鍵力）：</strong>
              <ul style="margin:4px 0 0 18px;padding:0;color:var(--ink);font-weight:700;">
                ${missing.map((m) => `<li>${esc(m.fail)}</li>`).join("")}
              </ul>
            </div>
          </div>`;
        }

        $("cc-grid").querySelectorAll("[data-pk]").forEach((btn) =>
          btn.addEventListener("click", () => {
            onMap[btn.dataset.pk] = !onMap[btn.dataset.pk];
            drawCC(true);
          }),
        );
      };
      $("cc-reset-all").addEventListener("click", () => {
        PILLARS.forEach((p) => { onMap[p.key] = true; });
        drawCC(true);
      });
      drawCC(false);
      if (slide.qa) mountQABlock($("cc-qa"), slide.qa, uid);
      return;
    }

    // 34. AGENT GUARDRAILS & ENGINEERING CHALLENGES (Inspired by Katelyn Lesse / AI Agent Era Short)
    if (slide.layout === "agent-guardrails") {
      const MODES = [
        {
          id: "sandbox",
          img: "/assets/ico-sandbox.jpg",
          title: "安全沙盒隔離",
          sub: "防止單一失誤擴散",
          question: "當一個 AI 代理讀到網頁上的惡意文字，沒有沙盒會發生什麼事？",
          offLabel: "危險：無隔離直接互通",
          onLabel: "安全：獨立沙盒攔截",
          offLog: "[擴散警告] Agent A 誤信惡意網頁指令 → 寫入共用記憶 → Agent B 被感染並外洩使用者檔案！",
          onLog: "[沙盒防禦成功] Agent A 被鎖在獨立執行盒內，無法改動共用記憶與外部檔案，災害半徑 = 0！",
          takeaway: "AI 寫程式越快，越需要懂「邊界與隔離」的人來設計安全範圍。",
        },
        {
          id: "auth",
          img: "/assets/ico-permission.jpg",
          title: "身份與權限邊界",
          sub: "誰准許它做這件事？",
          question: "讓 AI 代表你連續工作一週，哪些動作可以自動放行、哪些必須先問人類？",
          offLabel: "危險：交出最高管理員鑰匙",
          onLabel: "安全：分級授權 ＋ 關鍵確認",
          offLog: "[權限越界] AI 為了「快速清出硬碟空間」，未經確認就刪除了整包期末專題資料夾！",
          onLog: "[分級授權生效] 查詢與草稿自動放行；刪除、寄信與付款操作自動暫停並跳出人類確認視窗！",
          takeaway: "產品設計不只是畫畫面，更要設計「人類信任與授權的邊界」。",
        },
        {
          id: "state",
          img: "/assets/ico-state.jpg",
          title: "記憶暫存與接力",
          sub: "暫停不失憶、醒來能續跑",
          question: "AI 任務常需等工具或人類回覆好幾小時，如何不浪費資源又不忘記進度？",
          offLabel: "未設計狀態：斷線就從頭重來",
          onLabel: "狀態快照：暫停釋放資源 → 無縫接力",
          offLog: "[進度歸零] 等待使用者回覆 2 小時後連線逾時，前面分析的 80 份資料全部遺失重算！",
          onLog: "[狀態接力成功] 等待時把進度變數存成快照並釋放算力，收到回覆瞬間從第 81 步接著跑！",
          takeaway: "這背後正是「變數、資料結構與檔案存檔」最真實的系統價值！",
        },
        {
          id: "kill",
          img: "/assets/ico-killswitch.jpg",
          title: "審計紀錄與緊急煞車",
          sub: "看得見原因、一鍵停得住",
          question: "當 AI 好心想達成目標卻陷入瘋狂重試迴圈，怎麼立刻發現並剎車？",
          offLabel: "無紀錄、無煞車：狂刷 5,000 次 API",
          onLabel: "不可竄改紀錄 ＋ 一鍵全域煞車！",
          offLog: "[失控警報] AI 為了完成任務，1 分鐘內重複呼叫外部服務 5,000 次且帳單爆表，無人知曉原因！",
          onLog: "[煞車啟動成功] 系統偵測異常迴圈 → 一鍵撤銷權限停機 → 從不可竄改操作紀錄 10 秒查出根因！",
          takeaway: "「驗證大於實作」：未來最珍貴的能力，是設計測試、驗證層與安全機制。",
        },
      ];
      let activeM = 0;
      let shieldOn = true;

      body.innerHTML = `
        <div class="guard-tabs" id="ag-tabs"></div>
        <div class="split-2">
          <div class="w-card" id="ag-sim-card" style="justify-content:space-between;gap:12px;"></div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card mint" style="padding:14px 16px;">
              <div style="display:flex;align-items:center;gap:11px;margin-bottom:8px;">
                <img src="/assets/ico-verify.jpg" class="craft-ico sm" alt="" />
                <div class="card-h" style="margin:0;">核心洞察：重點正從「背語法」轉向「系統設計 × 驗證把關」</div>
              </div>
              <p>AI 團隊自己也大量請 AI 寫底層程式碼，但人類工程師絕不盲信——他們把心力花在<strong>建立自動化測試、驗證條件、隔離沙盒、權限規則與觀察系統行為</strong>！</p>
            </div>
            <div id="ag-qa" style="flex:1;"></div>
          </div>
        </div>`;

      const drawAG = (fireBurst = false) => {
        $("ag-tabs").innerHTML = MODES.map(
          (m, i) => `<button type="button" class="guard-tab ${i === activeM ? "active" : ""}" data-agi="${i}">
            <img src="${esc(m.img)}" class="craft-ico sm" alt="" />
            <div><strong>${esc(m.title)}</strong><small>${esc(m.sub)}</small></div>
          </button>`,
        ).join("");
        $("ag-tabs").querySelectorAll("[data-agi]").forEach((b) =>
          b.addEventListener("click", () => { activeM = Number(b.dataset.agi); shieldOn = false; drawAG(true); }),
        );

        const m = MODES[activeM];
        $("ag-sim-card").innerHTML = `
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span class="role-chip ${shieldOn ? "handout" : "student"}">${esc(shieldOn ? m.onLabel : m.offLabel)}</span>
              <div class="btn-row" style="margin:0;">
                <button type="button" class="btn btn-sm ${!shieldOn ? "btn-primary" : ""}" id="ag-off-btn">模擬未防護</button>
                <button type="button" class="btn btn-sm ${shieldOn ? "btn-mint" : ""}" id="ag-on-btn">${m.id === "kill" ? "啟動緊急煞車" : "開啟防護設計"}</button>
                <button type="button" class="btn btn-sm btn-violet" id="ag-fire-btn">發射測試封包 ▶</button>
              </div>
            </div>
            <div class="card-h" style="margin-top:10px;">${esc(m.question)}</div>
            <div class="live-canvas-stage" style="height:172px;margin:10px 0;border-color:${shieldOn ? "var(--mint)" : "var(--coral)"};" title="點擊畫布執行一次封包攔截測試">
              <canvas id="ag-live-canvas"></canvas>
            </div>
            <div class="console-box ${shieldOn ? "" : "has-error"}" id="ag-console-box" style="margin-top:0;">${esc(shieldOn ? m.onLog : m.offLog)}</div>
          </div>
          <div style="padding:10px 14px;border-radius:10px;background:var(--violet-soft);font-weight:800;color:var(--violet);">關鍵收穫：${esc(m.takeaway)}</div>`;

        // Calm at rest; fires ONE crisp 3-packet wave on click and settles cleanly!
        const agCanvas = $("ag-live-canvas");
        if (agCanvas) {
          const ctx = agCanvas.getContext("2d");
          let burstPackets = [];
          let ripples = [];
          let agRaf = 0;
          let statusCaption = fireBurst ? "測試封包發射中…" : "點擊畫布或按「發射測試封包 ▶」執行單次攔截模擬";

          const renderStaticFrame = (w, h, shieldFlash) => {
            ctx.clearRect(0, 0, w, h);
            const bg = ctx.createLinearGradient(0, 0, w, h);
            bg.addColorStop(0, shieldOn ? "#ecfdf5" : "#fff1ee");
            bg.addColorStop(1, shieldOn ? "#eef8ff" : "#fdecf4");
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            const leftX = w * 0.14, midX = w * 0.5, rightX = w * 0.86, midY = h * 0.54;

            // Calm steady track line (zero marching!)
            ctx.strokeStyle = shieldOn ? "rgba(5,150,105,0.28)" : "rgba(244,93,72,0.34)";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(leftX + 58, midY);
            ctx.lineTo(rightX - 58, midY);
            ctx.stroke();

            // Center Shield Module
            if (shieldOn) {
              if (shieldFlash > 0) {
                ctx.beginPath();
                ctx.arc(midX, midY, 44 + shieldFlash * 14, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(16,185,129,${0.25 * shieldFlash})`;
                ctx.fill();
              }
              ctx.beginPath();
              ctx.arc(midX, midY, 38, 0, Math.PI * 2);
              ctx.fillStyle = "#ffffff";
              ctx.strokeStyle = "#059669";
              ctx.lineWidth = 3.5;
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = "#047857";
              ctx.font = "800 15px 'Noto Sans TC', sans-serif";
              ctx.textAlign = "center";
              ctx.fillText(m.title.slice(0, 4), midX, midY + 5);
            } else {
              ctx.save();
              ctx.setLineDash([6, 5]);
              ctx.strokeStyle = "#f45d48";
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(midX, midY, 36, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              ctx.fillStyle = "#b91c1c";
              ctx.font = "800 14.5px 'Noto Sans TC', sans-serif";
              ctx.textAlign = "center";
              ctx.fillText("無防護!", midX, midY + 5);
            }

            // Endpoint Nodes
            const drawNode = (x, label, sub, stroke) => {
              ctx.fillStyle = "#ffffff";
              ctx.strokeStyle = stroke;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.roundRect(x - 58, midY - 34, 116, 68, 14);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = "#221f33";
              ctx.font = "900 15.5px 'Noto Sans TC', sans-serif";
              ctx.textAlign = "center";
              ctx.fillText(label, x, midY - 4);
              ctx.fillStyle = stroke;
              ctx.font = "800 13.5px 'Noto Sans TC', sans-serif";
              ctx.fillText(sub, x, midY + 19);
            };
            drawNode(leftX, "AI Agent", "送出動作", "#7c3aed");
            drawNode(rightX, shieldOn ? "系統安全" : "風險爆發!", shieldOn ? "只放行合法" : "紅點直闖!", shieldOn ? "#059669" : "#e11d48");

            // Top caption
            ctx.fillStyle = "#5d536b";
            ctx.font = "800 14.5px 'Noto Sans TC', sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(statusCaption, 16, 26);
          };

          let shieldFlash = 0;
          const runBurstFrame = () => {
            if (!agCanvas.isConnected) return;
            const w = agCanvas.clientWidth || 560;
            const h = agCanvas.clientHeight || 172;
            if (agCanvas.width !== w || agCanvas.height !== h) { agCanvas.width = w; agCanvas.height = h; }
            const midX = w * 0.5, rightX = w * 0.86, midY = h * 0.54;

            shieldFlash = Math.max(0, shieldFlash - 0.045);
            renderStaticFrame(w, h, shieldFlash);

            let activeCount = 0;
            for (const p of burstPackets) {
              if (p.done) continue;
              if (p.delay > 0) { p.delay -= 1; activeCount += 1; continue; }
              activeCount += 1;
              if (!p.bounced) {
                p.x += p.speed;
                if (shieldOn && p.isThreat && p.x >= 0.45) {
                  p.bounced = true;
                  p.vx = -0.011;
                  p.vy = p.dir * 2.3;
                  shieldFlash = 1;
                  ripples.push({ x: midX - 24, y: midY + p.yOff * 0.4, r: 5, col: "#059669", a: 0.95 });
                } else if (p.x >= 0.82) {
                  p.done = true;
                  ripples.push({ x: rightX, y: midY, r: 8, col: p.isThreat ? "#f43f5e" : "#10b981", a: 0.95 });
                }
              } else {
                p.x += p.vx;
                p.yOff += p.vy;
                p.alpha -= 0.045;
                if (p.alpha <= 0) p.done = true;
              }
              if (!p.done) {
                const px = p.x * w;
                const py = midY + p.yOff * (p.bounced ? 1 : 0.4);
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.beginPath();
                ctx.arc(px, py, p.isThreat ? 7.5 : 6, 0, Math.PI * 2);
                ctx.fillStyle = p.isThreat ? "#f43f5e" : "#10b981";
                ctx.fill();
                ctx.strokeStyle = "#fff";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
              }
            }

            for (let i = ripples.length - 1; i >= 0; i--) {
              const rp = ripples[i];
              rp.r += 2.0;
              rp.a -= 0.04;
              if (rp.a <= 0) { ripples.splice(i, 1); continue; }
              ctx.beginPath();
              ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
              ctx.strokeStyle = rp.col;
              ctx.globalAlpha = rp.a;
              ctx.lineWidth = 2.6;
              ctx.stroke();
              ctx.globalAlpha = 1;
            }

            if (activeCount > 0 || ripples.length > 0 || shieldFlash > 0) {
              agRaf = requestAnimationFrame(runBurstFrame);
              activeRafs.push(agRaf);
            } else {
              statusCaption = shieldOn
                ? "[測試完畢] 攔截 2 筆紅點異常動作，放行 1 筆綠點合法請求（點畫布可重測）"
                : "[測試完畢] 無防護！2 筆紅點惡意動作已直闖目標系統（快按上方開啟防護！）";
              renderStaticFrame(w, h, 0);
            }
          };

          const launchOneBurst = () => {
            if (agRaf) cancelAnimationFrame(agRaf);
            statusCaption = "單次模擬進行中：綠點＝合法請求、紅點＝異常／失控動作";
            burstPackets = [
              { x: 0.16, yOff: -10, isThreat: false, speed: 0.013, delay: 0, bounced: false, vx: 0, vy: 0, dir: -1, alpha: 1, done: false },
              { x: 0.16, yOff: 0, isThreat: true, speed: 0.014, delay: 16, bounced: false, vx: 0, vy: 0, dir: -1, alpha: 1, done: false },
              { x: 0.16, yOff: 11, isThreat: true, speed: 0.0135, delay: 32, bounced: false, vx: 0, vy: 0, dir: 1, alpha: 1, done: false },
            ];
            ripples = [];
            shieldFlash = 0;
            const con = $("ag-console-box");
            if (con) { con.classList.remove("panel-pop"); void con.offsetWidth; con.classList.add("panel-pop"); }
            agRaf = requestAnimationFrame(runBurstFrame);
            activeRafs.push(agRaf);
          };

          // Initial crisp calm render (or single burst if triggered by user click!)
          const w0 = agCanvas.clientWidth || 520;
          const h0 = agCanvas.clientHeight || 152;
          agCanvas.width = w0; agCanvas.height = h0;
          renderStaticFrame(w0, h0, 0);
          if (fireBurst) launchOneBurst();
          agCanvas.addEventListener("click", launchOneBurst);
          $("ag-fire-btn").addEventListener("click", launchOneBurst);
        }

        $("ag-off-btn").addEventListener("click", () => { shieldOn = false; drawAG(true); });
        $("ag-on-btn").addEventListener("click", () => { shieldOn = true; fireConfetti(); drawAG(true); });
      };
      drawAG(false);
      if (slide.qa) mountQABlock($("ag-qa"), slide.qa, uid);
      return;
    }

    // 35. PAPER FLOWCHART STUDIO (Given Program Logic Specs -> Draw on Paper -> Reveal Standard Flowchart + Trace + Python!)
    if (slide.layout === "paper-sketch-studio") {
      const CHALLENGES = [
        {
          id: "vending",
          label: "題目 1（入門）· 販賣機找零",
          specTitle: "請照以下程式邏輯，在白紙上畫出流程圖：",
          rules: [
            "輸入：讀取使用者投入的金額 money，與飲料價格 price（例如 60 元）。",
            "判斷：money >= price 是否成立？",
            "若成立（Yes）：計算 change = money - price，輸出「出杯成功，找零 change 元」。",
            "若不成立（No）：計算 short = price - money，輸出「餘額不足，還差 short 元」。",
            "結束：兩條路線最後都匯合到圓角框「結束」。",
          ],
          start: "開始",
          input: "輸入 money（投入金額）與 price（價格）",
          cond1: "money >= price ?",
          mode: "single",
          yes1: "change = money - price\n輸出「出杯成功，找零 change 元」",
          no1: "short = price - money\n輸出「餘額不足，還差 short 元」",
          end: "結束",
          cases: [
            { label: "投 100 買 60", path: ["start", "input", "cond1", "yes1", "end"], result: "money=100 >= 60 成立 → 走 Yes → 輸出「出杯成功，找零 40 元」→ 結束！" },
            { label: "投 40 買 60", path: ["start", "input", "cond1", "no1", "end"], result: "money=40 >= 60 不成立 → 走 No → 輸出「餘額不足，還差 20 元」→ 結束！" },
          ],
          pyCode: `money = int(input("投入金額："))\nprice = 60\nif money >= price:\n    print("出杯成功，找零", money - price, "元")\nelse:\n    print("餘額不足，還差", price - money, "元")`,
        },
        {
          id: "discount",
          label: "題目 2（防呆＋折扣）· 滿千折 150",
          specTitle: "請照以下「先防呆、再折扣」程式邏輯，畫出雙菱形流程圖：",
          rules: [
            "輸入：讀取結帳金額 total。",
            "第 1 道防呆判斷：total <= 0（金額為 0 或負數）？",
            "若成立（Yes）：直接輸出「金額異常，請重新輸入」並連向「結束」。",
            "若不成立（No）：進入第 2 道判斷：total >= 1000？",
            "第 2 道成立（Yes）扣 150 輸出實付金額；不成立（No）原價輸出，最後皆匯合到「結束」。",
          ],
          start: "開始",
          input: "輸入結帳金額 total",
          cond1: "防呆：total <= 0 ?",
          mode: "guard",
          yes1: "輸出「金額異常，請重新輸入」",
          cond2: "折扣：total >= 1000 ?",
          yes2: "pay = total - 150\n輸出「折 150，實付 pay 元」",
          no2: "pay = total\n輸出「未滿千，實付 pay 元」",
          end: "結束",
          cases: [
            { label: "total = -50", path: ["start", "input", "cond1", "yes1", "end"], result: "第 1 關 total <= 0 成立 → 防呆直接攔截，輸出「金額異常」並結束！" },
            { label: "total = 1500", path: ["start", "input", "cond1", "cond2", "yes2", "end"], result: "過防呆 → 第 2 關 1500 >= 1000 成立 → 折 150，實付 1350 元！" },
            { label: "total = 600", path: ["start", "input", "cond1", "cond2", "no2", "end"], result: "過防呆 → 第 2 關 600 >= 1000 不成立 → 原價實付 600 元！" },
          ],
          pyCode: `total = int(input("結帳金額："))\nif total <= 0:\n    print("金額異常，請重新輸入")\nelif total >= 1000:\n    print("折 150，實付", total - 150, "元")\nelse:\n    print("未滿千，實付", total, "元")`,
        },
        {
          id: "login",
          label: "題目 3（雙層驗證）· 密碼＋OTP",
          specTitle: "請照以下「密碼對了才問驗證碼」程式邏輯，畫出流程圖：",
          rules: [
            "輸入：讀取使用者輸入的密碼 pw。",
            "第 1 道判斷：pw == \"2026\" 是否正確？",
            "若不成立（No）：立刻輸出「密碼錯誤，拒絕登入」並連向「結束」（絕不問驗證碼）。",
            "若成立（Yes）：再讀取驗證碼 otp，並進行第 2 道判斷：otp == \"8888\"？",
            "第 2 道成立（Yes）輸出「登入成功」；不成立（No）輸出「驗證碼錯誤」，最後皆匯合到「結束」。",
          ],
          start: "開始",
          input: "輸入密碼 pw",
          cond1: "pw == \"2026\" ?",
          mode: "nestedYes",
          no1: "輸出「密碼錯誤，拒絕登入」",
          cond2: "輸入 otp → otp == \"8888\" ?",
          yes2: "輸出「雙重驗證通過，歡迎登入！」",
          no2: "輸出「驗證碼錯誤，請重試」",
          end: "結束",
          cases: [
            { label: "密碼錯 (0000)", path: ["start", "input", "cond1", "no1", "end"], result: "第 1 關密碼不符 → 直接走 No 拒絕登入，不會進到驗證碼關卡！" },
            { label: "密碼對＋OTP 對", path: ["start", "input", "cond1", "otp", "cond2", "yes2", "end"], result: "密碼正確 → 讀取 OTP → OTP 正確 → 輸出「雙重驗證通過，歡迎登入！」" },
            { label: "密碼對＋OTP 錯", path: ["start", "input", "cond1", "otp", "cond2", "no2", "end"], result: "密碼正確 → 讀取 OTP → OTP 錯誤 → 攔截並輸出「驗證碼錯誤，請重試」！" },
          ],
          pyCode: `pw = input("請輸入密碼：")\nif pw != "2026":\n    print("密碼錯誤，拒絕登入")\nelse:\n    otp = input("請輸入驗證碼：")\n    if otp == "8888":\n        print("雙重驗證通過，歡迎登入！")\n    else:\n        print("驗證碼錯誤，請重試")`,
        },
      ];

      let curIdx = 0;
      let caseIdx = 0;
      let revealed = false;
      let activeNodeId = null;

      const checkSpec = slide.paperCheck || {
        id: "fill_paper_sketch",
        title: "程式流程圖紙筆演練檢核",
        items: [
          "我已照左側指定的程式邏輯，在白紙上畫出完整流程圖",
          "我用「圓角框」標示開始與結束，用「長方形」寫出輸入、計算與輸出",
          "我用「菱形」畫出判斷條件，並清楚標上 Yes（成立）與 No（不成立）兩條出口",
          "我點開右側參考解答核對了每一條箭頭，確認沒有斷頭或漏掉的路徑",
        ],
      };
      const savedChecks = state.fills[checkSpec.id]?.answers || {};

      body.innerHTML = `
        <div class="concept-svg-wrap">${DIAG.render("flowchart-symbols")}</div>
        <div class="pill-bar" id="ps-ch-tabs" style="margin-bottom:2px;">
          ${CHALLENGES.map((c, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-ci="${i}">${esc(c.label)}</button>`).join("")}
        </div>
        <div class="split-2">
          <div class="w-card peach" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;align-items:center;gap:11px;margin-bottom:8px;">
                <img src="/assets/ico-sketch.jpg" class="craft-ico sm" alt="" />
                <div class="card-h" style="margin:0;" id="ps-spec-title"></div>
              </div>
              <ol id="ps-spec-rules" style="margin:0 0 10px;padding-left:20px;line-height:1.62;font-weight:700;color:var(--ink-secondary);"></ol>
              <div class="paper-checklist" id="ps-checklist"></div>
            </div>
            <div style="font-weight:800;color:var(--mint);" id="ps-check-status">在紙上畫完並核對解答後，勾選上方項目即可自動記錄進雲端！</div>
          </div>
          <div class="w-card violet" style="justify-content:space-between;gap:10px;" id="ps-right-card"></div>
        </div>`;

      const drawSpec = () => {
        const ch = CHALLENGES[curIdx];
        $("ps-spec-title").textContent = ch.specTitle;
        $("ps-spec-rules").innerHTML = ch.rules.map((r) => `<li style="margin-bottom:4px;">${esc(r)}</li>`).join("");
      };

      const drawChecklist = () => {
        $("ps-checklist").innerHTML = checkSpec.items
          .map((txt, i) => {
            const on = Boolean(savedChecks[`p${i}`]);
            return `<label class="paper-check-item ${on ? "checked" : ""}">
              <input type="checkbox" data-pci="${i}" ${on ? "checked" : ""} />
              <span>${esc(txt)}</span>
            </label>`;
          })
          .join("");
        const doneN = checkSpec.items.filter((_, i) => Boolean(savedChecks[`p${i}`])).length;
        $("ps-check-status").textContent =
          doneN === checkSpec.items.length
            ? "太棒了！程式流程圖繪製與核對全部完成，已自動同步雲端！"
            : `紙筆繪製與核對進度：${doneN} / ${checkSpec.items.length}（全部勾選即完成本關）`;
        $("ps-checklist").querySelectorAll("input[type=checkbox]").forEach((cb) =>
          cb.addEventListener("change", () => {
            savedChecks[`p${cb.dataset.pci}`] = cb.checked;
            const n = checkSpec.items.filter((_, i) => Boolean(savedChecks[`p${i}`])).length;
            recordFill(checkSpec.id, uid, checkSpec.title, { ...savedChecks }, n === checkSpec.items.length, `${n}/${checkSpec.items.length}`);
            drawChecklist();
          }),
        );
      };

      const renderAnswerFlow = (ch, litId) => {
        const curCase = ch.cases[caseIdx] || ch.cases[0];
        const path = curCase.path || [];
        const litIdx = litId ? path.indexOf(litId) : -1;
        const isLit = (id) => litId === id;
        const isVisited = (id) => litIdx >= 0 && path.includes(id) && path.indexOf(id) <= litIdx;
        const isOnPath = (id) => !litId || path.includes(id);
        const op = (id) => (litId && !isOnPath(id) ? ' opacity="0.32"' : "");

        const edgeLit = (from, to) => {
          if (litIdx < 0) return false;
          const i1 = path.indexOf(from);
          const i2 = path.indexOf(to);
          return i1 >= 0 && i2 === i1 + 1 && i2 <= litIdx;
        };
        const edgeDim = (from, to) => {
          if (!litId) return false;
          const i1 = path.indexOf(from);
          const i2 = path.indexOf(to);
          return !(i1 >= 0 && i2 === i1 + 1);
        };

        const defs = `<defs>
          <marker id="fc-arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#7c728f"/>
          </marker>
          <marker id="fc-arr-lit" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#059669"/>
          </marker>
          <filter id="fc-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" flood-color="#10b981" flood-opacity="0.45"/>
          </filter>
        </defs>`;

        const arrow = (d, from, to, noHead = false) => {
          const lit = edgeLit(from, to);
          const dim = edgeDim(from, to);
          const stroke = lit ? "#059669" : "#7c728f";
          const sw = lit ? 3 : 2;
          const opacity = dim ? ' opacity="0.28"' : "";
          const marker = noHead ? "" : ` marker-end="url(#${lit ? "fc-arr-lit" : "fc-arr"})"`;
          return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${marker}${opacity}/>`;
        };

        const pill = (id, cx, cy, w, h, label) => {
          const lit = isLit(id);
          const vis = isVisited(id);
          const fill = lit ? "#d1fae5" : vis ? "#ecfdf5" : "#fff4ec";
          const stroke = lit || vis ? "#059669" : "#f45d48";
          const txtCol = lit || vis ? "#047857" : "#d9432e";
          return `<g${op(id)}${lit ? ' filter="url(#fc-glow)"' : ""}>
            <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${lit ? 2.8 : 2}"/>
            <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="${txtCol}" font-size="13.5" font-weight="900">${esc(label)}</text>
          </g>`;
        };

        const rectBox = (id, x, y, w, h, lines) => {
          const lit = isLit(id);
          const vis = isVisited(id);
          const fill = lit ? "#d1fae5" : vis ? "#ecfdf5" : "#eef8ff";
          const stroke = lit || vis ? "#059669" : "#0284c7";
          const txtCol = lit || vis ? "#065f46" : "#1e293b";
          const cx = x + w / 2;
          const arr = Array.isArray(lines) ? lines : String(lines).split("\n");
          const textHtml = arr.length === 1
            ? `<text x="${cx}" y="${y + h / 2 + 4.5}" text-anchor="middle" fill="${txtCol}" font-size="12.8" font-weight="800">${esc(arr[0])}</text>`
            : `<text x="${cx}" y="${y + h / 2 - 4}" text-anchor="middle" fill="${txtCol}" font-size="12.2" font-weight="800">${esc(arr[0])}</text>
               <text x="${cx}" y="${y + h / 2 + 13}" text-anchor="middle" fill="${txtCol}" font-size="12.2" font-weight="800">${esc(arr[1])}</text>`;
          return `<g${op(id)}${lit ? ' filter="url(#fc-glow)"' : ""}>
            <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${lit ? 2.8 : 2}"/>
            ${textHtml}
          </g>`;
        };

        const diamond = (id, cx, cy, rx, ry, label) => {
          const lit = isLit(id);
          const vis = isVisited(id);
          const fill = lit ? "#d1fae5" : vis ? "#ecfdf5" : "#f3f0ff";
          const stroke = lit || vis ? "#059669" : "#7c3aed";
          const txtCol = lit || vis ? "#065f46" : "#5b21b6";
          const pts = `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`;
          return `<g${op(id)}${lit ? ' filter="url(#fc-glow)"' : ""}>
            <polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${lit ? 2.8 : 2.2}" stroke-linejoin="round"/>
            <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="${txtCol}" font-size="13.2" font-weight="900">${esc(label)}</text>
          </g>`;
        };

        const badge = (cx, cy, label, kind, dim) => {
          const isYes = kind === "yes";
          const bg = isYes ? "#dcfce7" : "#ffe4e6";
          const bd = isYes ? "#10b981" : "#f43f5e";
          const fg = isYes ? "#047857" : "#be123c";
          const w = Math.max(40, label.length * 10 + 14);
          return `<g${dim ? ' opacity="0.3"' : ""}>
            <rect x="${cx - w / 2}" y="${cy - 10}" width="${w}" height="20" rx="10" fill="${bg}" stroke="${bd}" stroke-width="1.3"/>
            <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${fg}" font-size="12.8" font-weight="900">${esc(label)}</text>
          </g>`;
        };

        if (ch.mode === "single") {
          return `<svg viewBox="0 0 560 326" style="width:100%;height:auto;display:block;background:#fff;border-radius:14px;border:1.5px solid var(--line);" role="img" aria-label="標準流程圖解答">
            ${defs}
            ${arrow("M 280 42 L 280 58", "start", "input")}
            ${arrow("M 280 94 L 280 112", "input", "cond1")}
            ${arrow("M 176 150 L 135 150 L 135 198", "cond1", "yes1")}
            ${arrow("M 384 150 L 425 150 L 425 198", "cond1", "no1")}
            ${arrow("M 135 250 L 135 270 L 280 270 L 280 284", "yes1", "end")}
            ${arrow("M 425 250 L 425 270 L 280 270 L 280 284", "no1", "end")}
            ${pill("start", 280, 26, 128, 32, "開始")}
            ${rectBox("input", 112, 60, 336, 34, ch.input)}
            ${diamond("cond1", 280, 150, 104, 36, ch.cond1)}
            ${badge(135, 134, "Yes 成立", "yes", edgeDim("cond1", "yes1"))}
            ${badge(425, 134, "No 不成立", "no", edgeDim("cond1", "no1"))}
            ${rectBox("yes1", 18, 200, 234, 50, ch.yes1)}
            ${rectBox("no1", 308, 200, 234, 50, ch.no1)}
            ${pill("end", 280, 302, 128, 32, "結束")}
          </svg>`;
        }

        if (ch.mode === "guard") {
          return `<svg viewBox="0 0 620 398" style="width:100%;height:auto;display:block;background:#fff;border-radius:14px;border:1.5px solid var(--line);" role="img" aria-label="滿千折150防呆流程圖解答">
            ${defs}
            ${arrow("M 148 26 L 184 26", "start", "input")}
            ${arrow("M 286 42 L 286 56", "input", "cond1")}
            ${arrow("M 196 92 L 98 92 L 98 160", "cond1", "yes1")}
            ${arrow("M 376 92 L 408 92 L 408 148", "cond1", "cond2")}
            ${arrow("M 320 184 L 303 184 L 303 252", "cond2", "yes2")}
            ${arrow("M 496 184 L 513 184 L 513 252", "cond2", "no2")}
            ${arrow("M 98 216 L 98 336 L 303 336 L 303 354", "yes1", "end")}
            ${arrow("M 303 308 L 303 354", "yes2", "end")}
            ${arrow("M 513 308 L 513 336 L 303 336 L 303 354", "no2", "end")}
            ${pill("start", 100, 26, 96, 32, "開始")}
            ${rectBox("input", 186, 10, 200, 32, ch.input)}
            ${diamond("cond1", 286, 92, 90, 34, "total <= 0 ?")}
            ${badge(142, 76, "Yes 異常", "no", edgeDim("cond1", "yes1"))}
            ${badge(448, 114, "No 正常", "yes", edgeDim("cond1", "cond2"))}
            ${rectBox("yes1", 14, 162, 168, 54, ["輸出「金額異常，", "請重新輸入」"])}
            ${diamond("cond2", 408, 184, 88, 34, "total >= 1000 ?")}
            ${badge(276, 218, "Yes", "yes", edgeDim("cond2", "yes2"))}
            ${badge(540, 218, "No", "no", edgeDim("cond2", "no2"))}
            ${rectBox("yes2", 214, 254, 178, 54, ["pay = total - 150", "輸出「折150，實付pay」"])}
            ${rectBox("no2", 424, 254, 178, 54, ["pay = total", "輸出「未滿千，實付pay」"])}
            ${pill("end", 303, 372, 128, 32, "結束")}
          </svg>`;
        }

        return `<svg viewBox="0 0 620 422" style="width:100%;height:auto;display:block;background:#fff;border-radius:14px;border:1.5px solid var(--line);" role="img" aria-label="密碼與OTP雙重驗證流程圖解答">
          ${defs}
          ${arrow("M 148 26 L 184 26", "start", "input")}
          ${arrow("M 286 42 L 286 56", "input", "cond1")}
          ${arrow("M 196 92 L 98 92 L 98 162", "cond1", "no1")}
          ${arrow("M 376 92 L 408 92 L 408 122", "cond1", "otp")}
          ${arrow("M 408 154 L 408 168", "otp", "cond2")}
          ${arrow("M 320 204 L 303 204 L 303 274", "cond2", "yes2")}
          ${arrow("M 496 204 L 513 204 L 513 274", "cond2", "no2")}
          ${arrow("M 98 218 L 98 358 L 303 358 L 303 376", "no1", "end")}
          ${arrow("M 303 330 L 303 376", "yes2", "end")}
          ${arrow("M 513 330 L 513 358 L 303 358 L 303 376", "no2", "end")}
          ${pill("start", 100, 26, 96, 32, "開始")}
          ${rectBox("input", 186, 10, 200, 32, ch.input)}
          ${diamond("cond1", 286, 92, 90, 34, 'pw == "2026" ?')}
          ${badge(142, 76, "No 錯誤", "no", edgeDim("cond1", "no1"))}
          ${badge(454, 92, "Yes 正確", "yes", edgeDim("cond1", "otp"))}
          ${rectBox("no1", 14, 164, 168, 54, ["輸出「密碼錯誤，", "拒絕登入」"])}
          ${rectBox("otp", 330, 124, 156, 30, "輸入驗證碼 otp")}
          ${diamond("cond2", 408, 204, 88, 34, 'otp == "8888" ?')}
          ${badge(276, 238, "Yes", "yes", edgeDim("cond2", "yes2"))}
          ${badge(540, 238, "No", "no", edgeDim("cond2", "no2"))}
          ${rectBox("yes2", 214, 276, 178, 54, ["輸出「雙重驗證通過，", "歡迎登入！」"])}
          ${rectBox("no2", 424, 276, 178, 54, ["輸出「驗證碼錯誤，", "請重試」"])}
          ${pill("end", 303, 394, 128, 32, "結束")}
        </svg>`;
      };

      const drawRight = () => {
        const ch = CHALLENGES[curIdx];
        const right = $("ps-right-card");
        if (!revealed) {
          right.innerHTML = `
            <div style="display:flex;align-items:center;gap:11px;">
              <img src="/assets/ico-logic.jpg" class="craft-ico sm" alt="" />
              <div class="card-h" style="margin:0;">標準解答流程圖（先在紙上畫完再揭曉！）</div>
            </div>
            <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;padding:12px 16px;border:2px dashed rgba(124,58,237,0.32);border-radius:16px;background:rgba(255,255,255,0.72);">
              <div style="font-size:calc(17.5px * var(--fs-scale));font-weight:900;color:var(--violet);">解答目前隱藏中，保留你的獨立思考空間！</div>
              <p style="margin:0;max-width:440px;line-height:1.56;">請先照左側步驟在白紙上用<strong>圓角框</strong>、<strong>長方形</strong>、<strong>菱形</strong>與<strong>箭頭</strong>畫出流程圖，畫好後再揭曉標準解答與 Python 對照！</p>
              <button type="button" class="btn btn-primary" id="ps-reveal-btn">揭曉這題參考解答流程圖 ▶</button>
            </div>`;
          $("ps-reveal-btn").addEventListener("click", () => {
            revealed = true;
            activeNodeId = null;
            drawRight();
          });
          return;
        }

        const curCase = ch.cases[caseIdx] || ch.cases[0];
        right.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:9px;">
              <img src="/assets/ico-logic.jpg" class="craft-ico sm" alt="" />
              <div class="card-h" style="margin:0;">參考解答流程圖 ＋ 跑軌對照</div>
            </div>
            <button type="button" class="btn btn-sm" id="ps-hide-btn">隱藏解答</button>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${ch.cases.map((cs, i) => `<button type="button" class="pill-btn ${i === caseIdx ? "active" : ""}" data-case="${i}">${esc(cs.label)}</button>`).join("")}
            <button type="button" class="btn btn-sm btn-mint" id="ps-run-btn">模擬跑軌驗證 ▶</button>
          </div>
          <div id="ps-flow-stage" style="display:flex;flex-direction:column;gap:5px;">
            ${renderAnswerFlow(ch, activeNodeId)}
          </div>
          <div class="console-box" id="ps-trace-msg" style="margin:0;padding:8px 11px;min-height:0;">
            ${activeNodeId ? esc(curCase.result) : "選一組測資按「模擬跑軌驗證 ▶」，核對你的箭頭走向是不是跟電腦完全一樣！"}
          </div>
          <details style="background:#fff;border:1.5px solid var(--line);border-radius:12px;padding:7px 11px;">
            <summary style="cursor:pointer;font-weight:800;color:var(--violet);">點開對照：這張流程圖翻譯成 Python 長這樣</summary>
            <div style="margin-top:6px;">${renderCodeStatic(ch.pyCode)}</div>
          </details>`;

        $("ps-hide-btn").addEventListener("click", () => {
          revealed = false;
          activeNodeId = null;
          drawRight();
        });
        right.querySelectorAll("[data-case]").forEach((b) =>
          b.addEventListener("click", () => {
            caseIdx = Number(b.dataset.case);
            activeNodeId = null;
            drawRight();
          }),
        );
        $("ps-run-btn").addEventListener("click", () => {
          const path = ch.cases[caseIdx].path;
          let step = 0;
          activeNodeId = path[0];
          drawRight();
          const timer = setInterval(() => {
            step += 1;
            if (step >= path.length) {
              clearInterval(timer);
              return;
            }
            activeNodeId = path[step];
            const stage = $("ps-flow-stage");
            const msg = $("ps-trace-msg");
            if (stage) stage.innerHTML = renderAnswerFlow(ch, activeNodeId);
            if (msg) msg.textContent = ch.cases[caseIdx].result;
          }, 460);
          activeIntervals.push(timer);
        });
      };

      body.querySelectorAll("#ps-ch-tabs .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          curIdx = Number(b.dataset.ci);
          caseIdx = 0;
          revealed = false;
          activeNodeId = null;
          body.querySelectorAll("#ps-ch-tabs .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          drawSpec();
          drawRight();
        }),
      );

      drawSpec();
      drawChecklist();
      drawRight();
      return;
    }

    // 36. INTERACTIVE AI PROMPT WORKBENCH (Weak Prompt vs Spec-Driven Product Prompt!)
    if (slide.layout === "ai-prompt-lab") {
      const CASES = {
        club: {
          label: "校園選社推薦小工具",
          base: "幫我寫一個推薦高中社團的程式。",
          specs: [
            { k: "user", label: "+ 使用者與場景", add: "對象是剛入學的高一新生，希望 30 秒內回答 3 個問題就能得到適合的社團建議。" },
            { k: "io", label: "+ 輸入與輸出格式", add: "輸入為興趣類型、每週可投入小時數、偏好室內或戶外；輸出要包含「推薦社團名稱、推薦理由、每週時間提醒」。" },
            { k: "guard", label: "+ 邊界與防呆條件", add: "若時間輸入負數或超過 20 小時，要先友善攔截提醒，不能直接亂推薦。" },
            { k: "verify", label: "+ 先提問並附測試案例", add: "請先列出 3 組極端測試案例與預期結果，並用簡單易懂的結構撰寫，讓我能逐行看懂與驗證。" },
          ],
          outputs: [
            "AI 回覆品質（25 分）：給你一段 120 行看不懂的雜亂程式碼，沒問你的需求、沒防呆，輸入負數照樣印出奇怪結果。",
            "AI 回覆品質（50 分）：開始符合高一情境了，但輸出格式不統一，每次問都跑出不一樣的排版。",
            "AI 回覆品質（75 分）：輸入輸出非常清楚，但還沒防呆——遇到極端輸入依然會出沉默 Bug！",
            "AI 回覆品質（90 分）：結構清楚且有防呆檢查，只差自動化測試案例幫你快速驗收。",
            "AI 回覆品質（100 分 · 架構師等級）：規格精準、防呆完整、附帶 3 組邊界測資，你一眼就能看懂並完全掌控作品！",
          ],
        },
        trip: {
          label: "畢旅分帳小幫手",
          base: "幫我寫一個分帳計算機。",
          specs: [
            { k: "user", label: "+ 使用者與場景", add: "給 4～8 位高中生出遊時快速平分餐費與車費使用。" },
            { k: "io", label: "+ 輸入與輸出格式", add: "輸入總金額、服務費百分比與人數；輸出每人應付整數金額與「剩餘零頭幾元」。" },
            { k: "guard", label: "+ 邊界與防呆條件", add: "人數為 0 或負數要報錯提醒，且必須驗證「每人金額×人數＋零頭 == 總金額」，拒絕浮點數誤差。" },
            { k: "verify", label: "+ 先提問並附測試案例", add: "請提供 1000 元 3 人平分、0 人與帶空白字串的測試案例讓我親手驗證。" },
          ],
          outputs: [
            "AI 回覆品質（25 分）：直接做 total / people，結果 1000 / 3 印出 333.3333333333333，輸 0 人直接紅字當機！",
            "AI 回覆品質（50 分）：文字變親切了，但還是沒解決零頭蒸發與除以零當機問題。",
            "AI 回覆品質（75 分）：懂得用 // 與 % 拆零頭了，但遇到奇怪輸入仍會崩潰。",
            "AI 回覆品質（90 分）：防呆與金額驗證都到位，只剩你自己補上極端測資檢查。",
            "AI 回覆品質（100 分 · 架構師等級）：精準處理零頭、守住除以零與髒資料，附帶可重現測試案例！",
          ],
        },
        bioexp: {
          label: "生物實驗紀錄與圖表小幫手",
          base: "幫我寫一個整理綠豆發芽實驗數據的程式。",
          specs: [
            { k: "user", label: "+ 使用者與場景", add: "給高中生做生物課「不同光照對綠豆發芽長度影響」7 天觀察紀錄使用。" },
            { k: "io", label: "+ 輸入與輸出格式", add: "輸入陽光組與陰暗組每天的公分數清單；輸出兩組平均值、每日成長差與文字長條對照圖。" },
            { k: "guard", label: "+ 邊界與防呆條件", add: "若某天誤輸負數長度或空白漏測，要先標記異常並跳過，不能直接把負數算進平均裡。" },
            { k: "verify", label: "+ 先提問並附測試案例", add: "請提供「正常 7 天」、「含一筆 -2 公分誤打」與「空清單」3 組測資讓我親手驗證結果。" },
          ],
          outputs: [
            "AI 回覆品質（25 分）：給你一段寫死假數據的程式，沒分對照組、漏測或輸入負數直接算錯平均值！",
            "AI 回覆品質（50 分）：開始分成陽光組與陰暗組了，但沒有清楚的比較圖表輸出。",
            "AI 回覆品質（75 分）：輸入輸出和長條圖都很清楚，但遇到誤輸負數或空資料還是會算出荒謬結果。",
            "AI 回覆品質（90 分）：具備異常數據過濾防呆，只差附上極端案例讓實驗報告零失誤。",
            "AI 回覆品質（100 分 · 研究員等級）：實驗組對照清晰、自動踢除髒數據、附帶 3 組驗證測資，直接變成超專業生物小工具！",
          ],
        },
      };
      let curCase = "club";
      const onSpecs = { user: false, io: false, guard: false, verify: false };

      body.innerHTML = `
        <div class="pill-bar" id="ap-case-tabs">
          ${Object.entries(CASES).map(([k, v], i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-apc="${k}">${esc(v.label)}</button>`).join("")}
        </div>
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;align-items:center;gap:11px;margin-bottom:8px;">
                <img src="/assets/ico-ai-coop.jpg" class="craft-ico sm" alt="" />
                <div class="card-h" style="margin:0;">點選下方「規格膠囊」，看指令如何從隨便問升級成專業協作！</div>
              </div>
              <div class="spec-chips" id="ap-chips"></div>
              <div style="font-weight:800;color:var(--muted);margin:10px 0 4px;">即時組裝好的 AI 協作指令（Prompt）：</div>
              <div class="prompt-preview-card" id="ap-preview"></div>
            </div>
            <div class="outcome-meter" id="ap-quality"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card peach" style="padding:12px 14px;">
              <div class="card-h">AI 協作 4 個心法（不是把問題丟包給 AI！）</div>
              <p><strong>1. 先說清對象與目標</strong> → <strong>2. 明確規定輸入／輸出</strong> → <strong>3. 主動要求防呆邊界</strong> → <strong>4. 請 AI 附測試案例，由你親手驗證</strong>！</p>
            </div>
            <div id="ap-qa" style="flex:1;"></div>
          </div>
        </div>`;

      const drawAP = (animate = false) => {
        const c = CASES[curCase];
        $("ap-chips").innerHTML = c.specs
          .map((sp) => `<button type="button" class="spec-chip ${onSpecs[sp.k] ? "on" : ""}" data-spk="${sp.k}">${esc(sp.label)}</button>`)
          .join("");
        $("ap-chips").querySelectorAll("[data-spk]").forEach((b) =>
          b.addEventListener("click", () => { onSpecs[b.dataset.spk] = !onSpecs[b.dataset.spk]; drawAP(true); }),
        );
        const active = c.specs.filter((sp) => onSpecs[sp.k]);
        const fullPrompt = [c.base, ...active.map((sp, i) => `${i + 1}. ${sp.add}`)].join("\n");
        const prev = $("ap-preview");
        prev.textContent = fullPrompt;

        const qEl = $("ap-quality");
        qEl.className = `${active.length >= 3 ? "outcome-meter" : "outcome-meter warn"}${animate ? " panel-pop" : ""}`;
        qEl.innerHTML = `<strong style="color:${active.length >= 3 ? "#047857" : "#b91c1c"};">${esc(c.outputs[active.length])}</strong>`;
        if (animate) { prev.classList.remove("panel-pop"); void prev.offsetWidth; prev.classList.add("panel-pop"); }
      };

      body.querySelectorAll("#ap-case-tabs .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          curCase = b.dataset.apc;
          body.querySelectorAll("#ap-case-tabs .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          drawAP(true);
        }),
      );
      drawAP(false);
      if (slide.qa) mountQABlock($("ap-qa"), slide.qa, uid);
      return;
    }

    // 37. PROGRESSIVE MICRO-TYPING SANDBOX (Predict -> Type Yourself -> Run -> Verify!)
    if (slide.layout === "micro-code-pad") {
      const m = slide.micro;
      if (!m) return;
      const rec = state.labs[m.id] || {};
      const passed = Boolean(rec.passed);

      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card violet" style="padding:14px 16px;">
              <div style="display:flex;align-items:center;gap:11px;margin-bottom:6px;">
                <img src="/assets/ico-terminal.jpg" class="craft-ico sm" alt="" />
                <div class="card-h" style="margin:0;">Step 1 · 認知預測（動手敲之前先猜猜看！）</div>
              </div>
              <p style="margin:4px 0 8px;font-weight:700;">${m.predictQ}</p>
              <div class="predict-bar" id="mc-predict-bar">
                ${(m.predictOpts || []).map((o, i) => `<button type="button" class="predict-pill" data-pi="${i}">${esc(o)}</button>`).join("")}
              </div>
              <div id="mc-predict-fb" style="margin-top:8px;font-weight:800;color:var(--violet);"></div>
            </div>
            <div class="w-card peach" style="padding:14px 16px;flex:1;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="card-h" style="margin:0;">Step 2 · 明確任務規格（要打什麼一目了然！）</div>
                <span class="role-chip ${passed ? "handout" : "student"}" id="mc-badge">${passed ? "已完成手打練習" : "等你親手執行"}</span>
              </div>
              ${Array.isArray(m.concepts) && m.concepts.length ? `<div class="mc-concepts">${m.concepts.map((c) => `<span class="mc-concept-pill">${esc(c)}</span>`).join("")}</div>` : ""}
              ${Array.isArray(m.steps) && m.steps.length
                ? `<ol class="mc-steps">${m.steps.map((st) => `<li>${st}</li>`).join("")}</ol>`
                : `<p style="margin:6px 0 8px;">${m.mission}</p>`}
              ${m.sampleIO ? `<div class="mc-io-box">${m.sampleIO.input ? `<strong>範例輸入：</strong>${esc(m.sampleIO.input)}\n` : ""}<strong>範例輸出：</strong>\n${esc(m.sampleIO.output)}</div>` : ""}
              ${m.challenge ? `<div class="mc-challenge-box"><strong>進階思考挑戰：</strong>${m.challenge}</div>` : ""}
              ${m.exampleCode ? `<details style="margin-top:8px;"><summary style="cursor:pointer;font-weight:800;color:var(--sky);">卡關了嗎？點這裡看參考寫法（建議先自己打看看！）</summary><div style="margin-top:6px;">${renderCodeStatic(m.exampleCode)}</div></details>` : ""}
              ${!m.steps && slide.image ? `<div class="photo-card" style="margin-top:auto;"><img src="${esc(slide.image)}" alt="${esc(slide.imageAlt || "")}" style="height:105px;" /></div>` : ""}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;">
            ${
              Array.isArray(m.sampleInputs) && m.sampleInputs.length
                ? `<div class="mc-input-bar">
                    <span style="color:var(--violet);">互動 input() 輸入資料：</span>
                    ${m.sampleInputs
                      .map(
                        (item, idx) => `<label style="display:inline-flex;align-items:center;gap:4px;"><span>${esc(item.label)}</span><input type="text" class="text-input mc-in-val" data-in-idx="${idx}" value="${esc(item.value)}" style="width:${item.width || 92}px;padding:4px 8px;font-size:calc(15px * var(--fs-scale));" /></label>`,
                      )
                      .join("")}
                    <label style="display:inline-flex;align-items:center;gap:4px;font-size:calc(13.8px * var(--fs-scale));color:var(--muted);cursor:pointer;"><input type="checkbox" id="mc-use-prompt" />改用即時彈窗輸入</label>
                  </div>`
                : ""
            }
            <textarea class="code-input" id="mc-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="mc-run-btn">執行我寫的程式碼</button>
              <button type="button" class="btn btn-sm" id="mc-reset-btn">重設練習框</button>
              <button type="button" class="btn btn-sm" id="mc-colab-btn" style="background:#eef6ff;border-color:#bfdbfe;color:#1d4ed8;">在空白筆記本開啟 ↗</button>
              <button type="button" class="btn btn-sm btn-amber" id="mc-sol-btn" style="${teacherMode ? "" : "display:none;"}">講師填入示範</button>
            </div>
            <div class="console-box" id="mc-console" style="min-height:110px;">在上方親自輸入程式碼，按下「執行我寫的程式碼」立刻看電腦回應！</div>
          </div>
        </div>`;

      body.querySelectorAll("#mc-predict-bar .predict-pill").forEach((btn) =>
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.pi);
          const ok = i === m.predictCorrect;
          body.querySelectorAll("#mc-predict-bar .predict-pill").forEach((b, idx) => {
            b.classList.remove("picked", "right", "wrong");
            if (idx === i) b.classList.add(ok ? "right" : "wrong");
            if (ok && idx === m.predictCorrect) b.classList.add("right");
          });
          $("mc-predict-fb").style.color = ok ? "var(--mint)" : "var(--coral)";
          $("mc-predict-fb").textContent = ok
            ? `猜對了！${m.predictExplain || "現在到右邊親手敲一次驗證你的想法！"}`
            : `差一點點！別急，現在到右邊親手敲出來跑跑看，答案立刻揭曉！`;
        }),
      );

      const ed = mountCodeMirror($("mc-cm-ta"), rec.code || m.starter || "", (val) => {
        state.labs[m.id] = { ...(state.labs[m.id] || {}), unitId: uid, title: m.title, code: val, updatedAt: Date.now() };
        persistState(false);
      });
      $("mc-reset-btn").addEventListener("click", () => ed.set(m.starter || ""));
      $("mc-colab-btn").addEventListener("click", () => {
        const inputs = Array.from(body.querySelectorAll(".mc-in-val")).map((el) => el.value);
        openInColabLab(ed.get(), m.title || "課堂練習", inputs);
      });
      $("mc-sol-btn").addEventListener("click", () => { if (m.exampleCode) ed.set(m.exampleCode); });

      $("mc-run-btn").addEventListener("click", async () => {
        const btn = $("mc-run-btn");
        const con = $("mc-console");
        const code = ed.get();
        btn.disabled = true;
        btn.textContent = "執行中…";
        con.classList.remove("has-error");
        try {
          const usePrompt = $("mc-use-prompt") && $("mc-use-prompt").checked;
          const presetInputs = usePrompt
            ? []
            : Array.from(body.querySelectorAll(".mc-in-val")).map((el) => el.value);
          const res = await runPythonScript(code, presetInputs);
          if (res.error) {
            con.classList.add("has-error");
            con.textContent = friendlyPyError(res.error);
            recordLab(m.id, uid, m.title, code, false);
          } else {
            const outText = res.stdout.trim();
            // Gentle check: student typed meaningful code (changed starter or has required tokens) and produced output
            const reqTokens = m.mustContain || [];
            const missingTok = reqTokens.filter((tk) => !code.includes(tk));
            const hasOut = m.requireOutput === false ? true : outText.length > 0;
            const ok = hasOut && missingTok.length === 0 && code.trim().length > 8;
            con.textContent =
              (outText ? `你的程式輸出：\n${outText}\n\n` : "（程式執行成功，但沒有使用 print() 印出內容）\n\n") +
              (ok
                ? "[完成] 親手敲出來並成功執行！紀錄已自動存進雲端！"
                : missingTok.length
                  ? `提示：試著在你的程式裡用到 ${missingTok.join("、")} 再執行一次喔！`
                  : "提示：試著加上 print(...) 讓電腦把結果印出來給你看看！");
            recordLab(m.id, uid, m.title, code, ok);
            if (ok) {
              $("mc-badge").className = "role-chip handout";
              $("mc-badge").textContent = "已完成手打練習";
            }
          }
        } catch (err) {
          con.classList.add("has-error");
          con.textContent = err.message;
        } finally {
          btn.disabled = false;
          btn.textContent = "執行我寫的程式碼";
        }
      });
      return;
    }

    // 38. LIVE ANIMATED OPS & INPUT() DATA PIPELINE (Lesson 2 Dynamic Visual Simulator)
    if (slide.layout === "ops-pipeline") {
      const PRESETS = [
        { label: "電影 135 分鐘換時分", raw: " 135 ", div: 60, mode: "divmod", desc: "135 // 60 得小時、135 % 60 得剩餘分鐘" },
        { label: "17 顆糖分給 5 人", raw: "17", div: 5, mode: "divmod", desc: "一般除法 / 是 3.4；整除 // 是 3；餘數 % 是 2" },
        { label: "美西時差 (10 - 15) % 24", raw: "10", div: 24, mode: "tz", desc: "Python 負數取餘數自動繞回 0~23 小時制！" },
        { label: "文字串接陷阱 \"2026\" * 2", raw: "2026", div: 2, mode: "nocast", desc: "沒包 int() 直接乘 2 會變文字重複！" },
      ];
      let curRaw = " 135 ";
      let curDiv = 60;
      let curMode = "divmod";
      let useCast = true;
      let litStage = -1;

      body.innerHTML = `
        <div class="pill-bar" id="op-presets">
          ${PRESETS.map((p, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-opi="${i}">${esc(p.label)}</button>`).join("")}
        </div>
        <div class="pipe-wrap">
          <div class="pipe-track" id="op-track"></div>
          <div class="pipe-orb" id="op-orb"></div>
        </div>
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div class="card-h">互動控制台：調整輸入與 <code>int()</code> 轉型開關</div>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px;">
                <label style="font-weight:800;">input() 原始字串：<input type="text" class="text-input" id="op-raw-in" value="${esc(curRaw)}" style="width:110px;display:inline-block;padding:6px 10px;" /></label>
                <label style="font-weight:800;">除數：<input type="number" class="text-input" id="op-div-in" value="${curDiv}" min="1" max="100" style="width:82px;display:inline-block;padding:6px 10px;" /></label>
              </div>
              <div class="btn-row" style="margin-top:10px;">
                <button type="button" class="btn btn-primary" id="op-run-btn">送進資料管線 ▶</button>
                <button type="button" class="btn btn-sm btn-mint" id="op-cast-btn">int() 轉型：已開啟</button>
              </div>
              <div class="console-box" id="op-log" style="margin-top:10px;">按下「送進資料管線 ▶」，觀察文字如何通過 .strip() 與 int() 閘門並完成運算！</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${slide.quizKey ? `<div id="op-quiz"></div>` : ""}
          </div>
        </div>`;

      const computePipe = () => {
        const cleaned = curRaw.trim();
        const isNum = /^-?\d+$/.test(cleaned);
        const valInt = isNum ? parseInt(cleaned, 10) : NaN;
        const d = Math.max(1, Number(curDiv) || 1);
        let opExpr = "", outVal = "", err = false;
        if (!useCast || curMode === "nocast") {
          opExpr = `"${cleaned}" * 2`;
          outVal = `"${cleaned}${cleaned}" (str 文字重複!)`;
          err = true;
        } else if (!isNum) {
          opExpr = `int("${cleaned}")`;
          outVal = `ValueError（無法轉整數！）`;
          err = true;
        } else if (curMode === "tz") {
          const mod = (((valInt - 15) % 24) + 24) % 24;
          opExpr = `(${valInt} - 15) % 24`;
          outVal = `${mod} 點（前一天 ${mod}:00）`;
        } else {
          const q = Math.floor(valInt / d);
          const r = ((valInt % d) + d) % d;
          opExpr = `${valInt} // ${d} 與 ${valInt} % ${d}`;
          outVal = `商 = ${q} ，餘數 = ${r}（/ = ${(valInt / d).toFixed(2)}）`;
        }
        return { cleaned, valInt, opExpr, outVal, err };
      };

      const drawPipe = () => {
        const res = computePipe();
        $("op-cast-btn").textContent = useCast ? "int() 轉型：已開啟" : "int() 轉型：已關閉（看陷阱！）";
        $("op-cast-btn").className = `btn btn-sm ${useCast ? "btn-mint" : "btn-amber"}`;
        $("op-track").innerHTML = `
          <div class="pipe-node ${litStage === 0 ? "lit" : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--coral);">1. input() 原始文字</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(17.5px * var(--fs-scale));margin-top:4px;">"${esc(curRaw)}"</div>
            <div style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);">型態：str</div>
          </div>
          <div class="pipe-arrow ${litStage >= 1 ? "lit" : ""}">→</div>
          <div class="pipe-node ${litStage === 1 ? (useCast ? "lit" : "lit-err") : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--violet);">2. 清洗與轉型閘門</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(16.5px * var(--fs-scale));margin-top:4px;">${useCast ? `int("${esc(res.cleaned)}")` : "跳過 int()！"}</div>
            <div style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);">${useCast ? (Number.isNaN(res.valInt) ? "轉型失敗" : `→ ${res.valInt} (int)`) : "仍是 str 文字"}</div>
          </div>
          <div class="pipe-arrow ${litStage >= 2 ? "lit" : ""}">→</div>
          <div class="pipe-node ${litStage === 2 ? "lit" : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--sky);">3. 運算處理齒輪</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(15.8px * var(--fs-scale));margin-top:4px;">${esc(res.opExpr)}</div>
            <div style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);">// 整除 · % 餘數 · ** 次方</div>
          </div>
          <div class="pipe-arrow ${litStage >= 3 ? "lit" : ""}">→</div>
          <div class="pipe-node ${litStage === 3 ? (res.err ? "lit-err" : "lit-mint") : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${res.err ? "var(--coral)" : "var(--mint)"};">4. 最終輸出</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(15.8px * var(--fs-scale));margin-top:4px;color:${res.err ? "#b91c1c" : "#047857"};">${esc(res.outVal)}</div>
          </div>`;
      };

      const runAnim = () => {
        curRaw = $("op-raw-in").value;
        curDiv = Number($("op-div-in").value) || 1;
        litStage = 0;
        drawPipe();
        const res = computePipe();
        const orb = $("op-orb");
        const stops = ["12%", "38%", "63%", "88%"];
        const moveOrb = (idx, isEnd) => {
          if (!orb) return;
          orb.className = `pipe-orb show${isEnd ? (res.err ? " err" : " ok") : ""}`;
          orb.style.left = stops[idx];
        };
        moveOrb(0, false);
        const logs = [
          `[1/4] 鍵盤 input() 永遠先讀成文字字串 "${curRaw}"`,
          useCast ? `[2/4] 通過 .strip() 去掉前後空白 → int() 轉型為整數 ${res.valInt}` : `[2/4] 警告！未經 int() 轉型，保留字串型態！`,
          `[3/4] 執行運算：${res.opExpr}`,
          `[4/4] 結果出爐：${res.outVal}`,
        ];
        $("op-log").classList.toggle("has-error", false);
        $("op-log").textContent = logs[0];
        let step = 0;
        const t = setInterval(() => {
          step += 1;
          if (step > 3) {
            clearInterval(t);
            if (orb) setTimeout(() => orb.classList.remove("show"), 320);
            return;
          }
          litStage = step;
          drawPipe();
          moveOrb(step, step === 3);
          $("op-log").classList.toggle("has-error", step === 3 && res.err);
          $("op-log").textContent = logs[step];
        }, 420);
        activeIntervals.push(t);
      };

      body.querySelectorAll("#op-presets .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          const p = PRESETS[Number(b.dataset.opi)];
          body.querySelectorAll("#op-presets .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          curRaw = p.raw; curDiv = p.div; curMode = p.mode;
          useCast = p.mode !== "nocast";
          $("op-raw-in").value = curRaw;
          $("op-div-in").value = curDiv;
          runAnim();
        }),
      );
      $("op-cast-btn").addEventListener("click", () => {
        useCast = !useCast;
        if (useCast && curMode === "nocast") curMode = "divmod";
        runAnim();
      });
      $("op-run-btn").addEventListener("click", runAnim);
      drawPipe();
      if (slide.quizKey) mountInlineQuiz($("op-quiz"), slide.quizKey, uid);
      return;
    }

    // 39. LIVE ANIMATED 3-LOOP VISUAL RACE TRACK (Lesson 4 Dynamic Visual Simulator)
    if (slide.layout === "loop-engine") {
      const MODES = {
        for_range: {
          label: "1. 固定次數 for + range(5)",
          items: ["i=0", "i=1", "i=2", "i=3", "i=4"],
          code: (brk, cont) => `for i in range(5):\n${cont ? "    if i == 2:\n        continue  # 跳過本輪！\n" : ""}${brk ? "    if i == 3:\n        break     # 立刻撤退！\n" : ""}    print("執行第", i, "回合")`,
          summary: "明確知道重複幾次時用 for + range()，可搭配 continue（請假一輪）與 break（立刻下課）！",
        },
        while_hp: {
          label: "2. 條件停止 while hp > 0",
          items: ["HP 100", "HP 75", "HP 50", "HP 25", "HP 0 停!"],
          code: () => `hp = 100\nwhile hp > 0:\n    print("戰鬥中！剩餘 HP =", hp)\n    hp = hp - 25   # 沒寫這行會變無窮迴圈！\nprint("條件變 False，安全結束！")`,
          summary: "不確定會跑幾次、只知道「停止條件」時用 while！內部一定要更新條件變數，否則會陷入無窮迴圈。",
        },
        for_list: {
          label: "3. 走訪清單 for song in songs",
          items: ["晴天", "Idol", "七里香", "小星星", "歡樂頌"],
          code: () => `songs = ["晴天", "Idol", "七里香", "小星星", "歡樂頌"]\nfor song in songs:\n    print("正在播放：", song)`,
          summary: "針對清單裡每一筆資料各做一次相同動作，完全不用自己算索引編號！",
        },
      };
      let mode = "for_range";
      let useCont = false;
      let useBrk = false;
      let curStep = -1;
      let runCount = 0;
      let loopTimer = null;

      body.innerHTML = `
        <div class="pill-bar" id="le-tabs">
          ${Object.entries(MODES).map(([k, v], i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-lem="${k}">${esc(v.label)}</button>`).join("")}
        </div>
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="role-chip teach" id="le-mode-badge">即時動畫賽道</span>
                <span style="font-family:var(--font-mono);font-weight:900;color:var(--violet);" id="le-counter">已執行：0 次</span>
              </div>
              <div class="loop-slots" id="le-slots"></div>
              <div id="le-hp-wrap" style="margin:8px 0;" hidden>
                <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:4px;"><span>主角血條 (while hp &gt; 0)</span><span id="le-hp-txt">100 / 100</span></div>
                <div class="progress-track" style="height:14px;"><div class="progress-fill" id="le-hp-fill" style="width:100%;transition:width 0.38s ease;"></div></div>
              </div>
              <div class="btn-row" id="le-ctrl-toggles" style="margin-top:8px;">
                <button type="button" class="btn btn-sm" id="le-cont-btn">切換：i==2 continue</button>
                <button type="button" class="btn btn-sm" id="le-brk-btn">切換：i==3 break</button>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-primary" id="le-play-btn">啟動迴圈動畫 ▶</button>
                <button type="button" class="btn btn-sm" id="le-reset-btn">重置</button>
              </div>
            </div>
            <div class="console-box" id="le-log" style="min-height:74px;">按下「啟動迴圈動畫 ▶」親眼看電腦一格格自動巡迴！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card violet" id="le-code-box"></div>
            <div class="photo-card"><img src="/assets/studio-loop-gears.jpg" alt="陽光下齒輪循環軌道模型" style="height:128px;" /><div class="photo-card-body"><p id="le-summary" style="margin:0;font-weight:700;"></p></div></div>
          </div>
        </div>`;

      const stopLoop = () => { if (loopTimer) { clearInterval(loopTimer); loopTimer = null; } };
      const drawLE = () => {
        const m = MODES[mode];
        $("le-ctrl-toggles").style.display = mode === "for_range" ? "flex" : "none";
        $("le-hp-wrap").hidden = mode !== "while_hp";
        $("le-cont-btn").className = `btn btn-sm ${useCont ? "btn-amber" : ""}`;
        $("le-brk-btn").className = `btn btn-sm ${useBrk ? "btn-primary" : ""}`;
        $("le-code-box").innerHTML = `<div class="card-h">對應 Python 程式碼（會隨上方開關即時更新！）</div>${renderCodeStatic(m.code(useBrk, useCont))}`;
        $("le-summary").textContent = m.summary;
        $("le-counter").textContent = `實際印出次數：${runCount} 次`;
        if (mode === "while_hp") {
          const hp = Math.max(0, 100 - Math.max(0, curStep) * 25);
          $("le-hp-txt").textContent = `${hp} / 100`;
          $("le-hp-fill").style.width = `${hp}%`;
        }
        $("le-slots").innerHTML = m.items.map((lbl, i) => {
          let cls = "";
          if (mode === "for_range" && useBrk && curStep >= 3 && i >= 3) cls = "stopped";
          else if (mode === "for_range" && useCont && i === 2 && curStep >= 2) cls = "skipped";
          else if (i === curStep) cls = "active";
          else if (i < curStep) cls = "done";
          return `<div class="loop-slot ${cls}">${esc(lbl)}${cls === "skipped" ? "<div style='font-size:calc(13.8px * var(--fs-scale));'>跳過</div>" : cls === "stopped" ? "<div style='font-size:calc(13.8px * var(--fs-scale));'>中斷</div>" : ""}</div>`;
        }).join("");
      };

      const startLE = () => {
        stopLoop();
        curStep = -1; runCount = 0;
        const logs = [];
        drawLE();
        loopTimer = setInterval(() => {
          curStep += 1;
          const m = MODES[mode];
          if (curStep >= m.items.length) {
            stopLoop();
            logs.push("→ 迴圈全部正常結束！");
            $("le-log").textContent = logs.join("\n");
            return;
          }
          if (mode === "for_range" && useCont && curStep === 2) {
            logs.push("[i=2] 命中 continue！跳過本輪 print，直接進入下一輪！");
          } else if (mode === "for_range" && useBrk && curStep === 3) {
            logs.push("[i=3] 命中 break！立刻跳出整個迴圈，i=3 與 i=4 不再執行！");
            drawLE();
            $("le-log").textContent = logs.join("\n");
            stopLoop();
            return;
          } else if (mode === "while_hp" && curStep === 4) {
            logs.push("[hp=0] 檢查 hp > 0 為 False → 安全跳出 while 迴圈！");
            drawLE();
            $("le-log").textContent = logs.join("\n");
            stopLoop();
            return;
          } else {
            runCount += 1;
            logs.push(`第 ${runCount} 次執行 → 處理 ${m.items[curStep]}`);
          }
          drawLE();
          $("le-log").textContent = logs.slice(-4).join("\n");
        }, 620);
        activeIntervals.push(loopTimer);
      };

      body.querySelectorAll("#le-tabs .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          stopLoop(); mode = b.dataset.lem; curStep = -1; runCount = 0;
          body.querySelectorAll("#le-tabs .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          drawLE();
          startLE();
        }),
      );
      $("le-cont-btn").addEventListener("click", () => { useCont = !useCont; startLE(); });
      $("le-brk-btn").addEventListener("click", () => { useBrk = !useBrk; startLE(); });
      $("le-play-btn").addEventListener("click", startLE);
      $("le-reset-btn").addEventListener("click", () => { stopLoop(); curStep = -1; runCount = 0; $("le-log").textContent = "已重置！按「啟動迴圈動畫 ▶」開始觀察。"; drawLE(); });
      drawLE();
      return;
    }

    // 40. LIVE ANIMATED SECURITY & TRY/EXCEPT INTERCEPTOR (Lesson 5 Dynamic Visual Simulator)
    if (slide.layout === "try-shield") {
      const AMMOS = [
        { id: "ok", label: '正常資料 "10 20 30"', raw: "10 20 30", threat: false, safeMsg: "[安全放行] split() + map(int) 成功算出總分 = 60！", dangerMsg: "eval() 無法直接算空格清單 → SyntaxError 紅字當機！" },
        { id: "abc", label: '手殘打字 "10 abc 30"', raw: "10 abc 30", threat: true, safeMsg: "[ValueError 氣囊攔截] 友善提示「含非整數內容，請重新輸入」，程式 0 當機！", dangerMsg: "[程式當機] 未加 try/except 直接紅字閃退，使用者資料全消失！" },
        { id: "zero", label: '除零地雷 "100 / 0"', raw: "100 / 0", threat: true, safeMsg: "[ZeroDivisionError 氣囊攔截] 安全提醒「分母不可為 0」，主程式繼續運作！", dangerMsg: "[ZeroDivisionError 崩潰] 系統無預警中止！" },
        { id: "hack", label: '駭客攻擊 "__import__(\'os\')"', raw: "__import__('os').system('...')", threat: true, safeMsg: "[禁用 eval() 完勝！] 把惡意文字當純字串拆解並以 ValueError 擋下，攻擊完全無效！", dangerMsg: "[最高級資安災難！] eval() 乖乖把駭客字串當 Python 執行，主機檔案直接被刪光！" },
      ];
      let shieldMode = true;
      let curAmmo = 0;
      let litPos = -1;

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="role-chip ${shieldMode ? "handout" : "student"}" id="ts-mode-chip">安全寫法：禁用 eval() ＋ try/except</span>
                <div class="btn-row" style="margin:0;">
                  <button type="button" class="btn btn-sm" id="ts-danger-btn">切換：危險 eval() 無防護</button>
                  <button type="button" class="btn btn-sm btn-mint" id="ts-safe-btn">切換：安全 try/except 氣囊</button>
                </div>
              </div>
              <div style="margin:10px 0 6px;font-weight:800;">點擊下方任一測試輸入，親眼看輸入飛進系統的結果！</div>
              <div class="pill-bar" id="ts-ammo-bar">
                ${AMMOS.map((a, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-tsi="${i}">${esc(a.label)}</button>`).join("")}
              </div>
              <div class="pipe-wrap" style="margin-top:8px;">
                <div class="pipe-track" id="ts-track" style="grid-template-columns:1fr auto 1fr auto 1fr;"></div>
                <div class="pipe-orb" id="ts-orb"></div>
              </div>
              <div class="console-box" id="ts-log" style="margin-top:10px;">點上方任一測試按鈕發射輸入，比較 eval() 與 try/except ValueError 的天壤之別！</div>
            </div>
            <div>${renderCodeStatic(`try:\n    nums = list(map(int, raw.split()))\n    print("總分：", sum(nums))\nexcept ValueError:\n    print("含有非整數內容，請重新輸入。")`)}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="photo-card"><img src="/assets/studio-security-shield.jpg" alt="水晶稜鏡盾牌" style="height:132px;" /><div class="photo-card-body"><div class="card-h">兩條專業防呆鐵則</div><p>1. <strong>絕對禁止對使用者輸入呼叫 <code>eval()</code></strong>；<br />2. <strong><code>except</code> 必須寫明具體錯誤類型</strong>（如 <code>ValueError</code>），絕不寫空白 <code>except:</code> 把真正的 Bug 藏起來！</p></div></div>
            ${slide.quizKey ? `<div id="ts-quiz"></div>` : ""}
          </div>
        </div>`;

      const drawTS = () => {
        const a = AMMOS[curAmmo];
        $("ts-mode-chip").className = `role-chip ${shieldMode ? "handout" : "student"}`;
        $("ts-mode-chip").textContent = shieldMode ? "安全模式：try / except ValueError" : "危險模式：eval(input()) 無防護！";
        $("ts-danger-btn").className = `btn btn-sm ${!shieldMode ? "btn-primary" : ""}`;
        $("ts-safe-btn").className = `btn btn-sm ${shieldMode ? "btn-mint" : ""}`;

        const hitErr = !shieldMode && (a.threat || a.id === "ok");
        const intercepted = shieldMode && a.threat;
        $("ts-track").innerHTML = `
          <div class="pipe-node ${litPos === 0 ? "lit" : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--coral);">外部輸入</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(15px * var(--fs-scale));margin-top:4px;word-break:break-all;">${esc(a.raw)}</div>
          </div>
          <div class="pipe-arrow ${litPos >= 1 ? "lit" : ""}">→</div>
          <div class="pipe-node ${litPos === 1 ? (shieldMode ? "lit-mint" : "lit-err") : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${shieldMode ? "var(--mint)" : "var(--coral)"};">${shieldMode ? "try/except 氣囊盾" : "裸奔 eval()"}</div>
            <div style="font-weight:900;font-size:calc(15.8px * var(--fs-scale));margin-top:4px;">${shieldMode ? (intercepted ? "精準攔截!" : "安全通過") : "直接執行!"}</div>
          </div>
          <div class="pipe-arrow ${litPos >= 2 ? "lit" : ""}">→</div>
          <div class="pipe-node ${litPos === 2 ? (hitErr ? "lit-err" : "lit-mint") : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${hitErr ? "var(--coral)" : "var(--mint)"};">系統狀態</div>
            <div style="font-weight:900;font-size:calc(15.8px * var(--fs-scale));margin-top:4px;color:${hitErr ? "#b91c1c" : "#047857"};">${hitErr ? "當機 / 遭駭!" : "穩定運作"}</div>
          </div>`;
      };

      const fireTS = () => {
        const a = AMMOS[curAmmo];
        const orb = $("ts-orb");
        const stops = ["16%", "50%", "84%"];
        const hitErr = !shieldMode;
        const moveOrb = (idx) => {
          if (!orb) return;
          orb.className = `pipe-orb show${a.threat ? " err" : " ok"}`;
          orb.style.left = stops[idx];
        };
        litPos = 0; drawTS(); moveOrb(0);
        let st = 0;
        const t = setInterval(() => {
          st += 1;
          if (st > 2) {
            clearInterval(t);
            if (orb) setTimeout(() => orb.classList.remove("show"), 280);
            return;
          }
          litPos = st; drawTS(); moveOrb(st);
          if (st === 2) {
            if (orb && shieldMode) orb.className = "pipe-orb show ok";
            const con = $("ts-log");
            con.classList.toggle("has-error", hitErr);
            con.textContent = shieldMode ? a.safeMsg : a.dangerMsg;
            con.classList.remove("panel-pop"); void con.offsetWidth; con.classList.add("panel-pop");
          }
        }, 360);
        activeIntervals.push(t);
      };

      body.querySelectorAll("#ts-ammo-bar .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          curAmmo = Number(b.dataset.tsi);
          body.querySelectorAll("#ts-ammo-bar .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          fireTS();
        }),
      );
      $("ts-danger-btn").addEventListener("click", () => { shieldMode = false; fireTS(); });
      $("ts-safe-btn").addEventListener("click", () => { shieldMode = true; fireTS(); });
      drawTS();
      if (slide.quizKey) mountInlineQuiz($("ts-quiz"), slide.quizKey, uid);
      return;
    }

    // 41. LIVE ANIMATED FUNCTION CONVEYOR-BELT FACTORY (Lesson 6 Dynamic Visual Simulator)
    if (slide.layout === "func-machine") {
      const RECIPES = {
        double: { fnName: "double", label: "double(x) 雙倍箱", def: "def double(x):", bodyRet: "    return x * 2", bodyPrt: "    print(x * 2)  # 沒寫 return!", calc: (v) => v * 2, unit: "", next: (r) => `${r} + 10 = ${r + 10}` },
        square: { fnName: "square", label: "square(x) 平方箱", def: "def square(x):", bodyRet: "    return x ** 2", bodyPrt: "    print(x ** 2) # 沒寫 return!", calc: (v) => v * v, unit: "", next: (r) => `${r} + 10 = ${r + 10}` },
        vip: { fnName: "vip_price", label: "vip_price(p) 八折箱", def: "def vip_price(p):", bodyRet: "    return int(p * 0.8)", bodyPrt: "    print(int(p * 0.8)) # 沒寫 return!", calc: (v) => Math.floor(v * 0.8), unit: " 元", next: (r) => `${r} + 10 = ${r + 10} 元` },
      };
      let recKey = "double";
      let inVal = 5;
      let useReturn = true;
      let stageStep = -1;

      body.innerHTML = `
        <div class="pill-bar" id="fm-tabs">
          ${Object.entries(RECIPES).map(([k, v], i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-fmk="${k}">${esc(v.label)}</button>`).join("")}
        </div>
        <div class="pipe-wrap">
          <div class="pipe-track" id="fm-track" style="grid-template-columns:1fr auto 1.25fr auto 1fr auto 1.15fr;"></div>
          <div class="pipe-orb" id="fm-orb"></div>
        </div>
        <div class="conveyor-belt" id="fm-belt"></div>
        <div class="split-2" style="margin-top:8px;">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <label style="font-weight:800;">投入原料數字：<strong id="fm-in-lbl" style="color:var(--coral);font-size:calc(19px * var(--fs-scale));">5</strong></label>
                <input type="range" id="fm-slider" min="2" max="100" value="5" style="flex:1;min-width:120px;accent-color:var(--violet);" />
              </div>
              <div class="btn-row" style="margin-top:10px;">
                <button type="button" class="btn btn-primary" id="fm-run-btn">投料啟動工廠 ▶</button>
                <button type="button" class="btn btn-sm btn-mint" id="fm-ret-btn">使用 return（送上輸出傳送帶）</button>
                <button type="button" class="btn btn-sm" id="fm-prt-btn">改用 print()（不回傳）</button>
              </div>
              <div id="fm-code-wrap" style="margin-top:10px;"></div>
              <div class="console-box" id="fm-log" style="margin-top:8px;">按下「投料啟動工廠 ▶」，親眼比較 return 與 print() 在傳送帶上的差別！</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${slide.quizKey ? `<div id="fm-quiz"></div>` : ""}
          </div>
        </div>`;

      const drawFM = () => {
        const r = RECIPES[recKey];
        const out = r.calc(inVal);
        $("fm-in-lbl").textContent = String(inVal);
        $("fm-ret-btn").className = `btn btn-sm ${useReturn ? "btn-mint" : ""}`;
        $("fm-prt-btn").className = `btn btn-sm ${!useReturn ? "btn-primary" : ""}`;
        $("fm-code-wrap").innerHTML = renderCodeStatic(`${r.def}\n${useReturn ? r.bodyRet : r.bodyPrt}\n\nans = ${r.fnName}(${inVal})\nprint(ans + 10)`);
        $("fm-track").innerHTML = `
          <div class="pipe-node ${stageStep === 0 ? "lit" : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--coral);">1. 參數原料</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(18px * var(--fs-scale));margin-top:4px;">${inVal}</div>
          </div>
          <div class="pipe-arrow ${stageStep >= 1 ? "lit" : ""}">→</div>
          <div class="pipe-node ${stageStep === 1 ? "lit" : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--violet);">2. def 食譜加工箱</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(15.8px * var(--fs-scale));margin-top:4px;">${esc(r.def)}</div>
            <div style="font-size:calc(13.8px * var(--fs-scale));color:var(--muted);">${useReturn ? "加工完放上傳送帶" : `螢幕印出 ${out}，但箱子沒回傳!`}</div>
          </div>
          <div class="pipe-arrow ${stageStep >= 2 ? "lit" : ""}">→</div>
          <div class="pipe-node ${stageStep === 2 ? (useReturn ? "lit-mint" : "lit-err") : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${useReturn ? "var(--mint)" : "var(--coral)"};">3. 傳送帶成品 ans</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(17.5px * var(--fs-scale));margin-top:4px;color:${useReturn ? "#047857" : "#b91c1c"};">${useReturn ? `${out}${r.unit}` : "None（空的！）"}</div>
          </div>
          <div class="pipe-arrow ${stageStep >= 3 ? "lit" : ""}">→</div>
          <div class="pipe-node ${stageStep === 3 ? (useReturn ? "lit-mint" : "lit-err") : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${useReturn ? "var(--sky)" : "var(--coral)"};">4. 下游接力 ans + 10</div>
            <div style="font-family:var(--font-mono);font-weight:900;font-size:calc(15.8px * var(--fs-scale));margin-top:4px;color:${useReturn ? "#047857" : "#b91c1c"};">${useReturn ? esc(r.next(out)) : "TypeError 當機!"}</div>
          </div>`;
      };

      const fireFM = () => {
        const r = RECIPES[recKey];
        const out = r.calc(inVal);
        const orb = $("fm-orb");
        const stops = ["11%", "37%", "63%", "88%"];
        const moveOrb = (idx) => {
          if (!orb) return;
          const errCls = idx >= 2 && !useReturn ? " err" : idx >= 2 && useReturn ? " ok" : "";
          orb.className = `pipe-orb show${errCls}`;
          orb.style.left = stops[idx];
        };
        $("fm-belt").classList.add("running");
        stageStep = 0; drawFM(); moveOrb(0);
        let st = 0;
        const t = setInterval(() => {
          st += 1;
          if (st > 3) {
            clearInterval(t);
            $("fm-belt").classList.remove("running");
            if (orb) setTimeout(() => orb.classList.remove("show"), 320);
            return;
          }
          stageStep = st; drawFM(); moveOrb(st);
          if (st === 3) {
            const con = $("fm-log");
            con.classList.toggle("has-error", !useReturn);
            con.textContent = useReturn
              ? `[成功接力] return 把 ${out} 交給變數 ans → 下游算出 ${r.next(out)}！`
              : `[NoneType 陷阱] 螢幕雖然印出了 ${out}，但沒寫 return 導致 ans = None → None + 10 立刻報 TypeError！`;
            con.classList.remove("panel-pop"); void con.offsetWidth; con.classList.add("panel-pop");
          }
        }, 400);
        activeIntervals.push(t);
      };

      body.querySelectorAll("#fm-tabs .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          recKey = b.dataset.fmk;
          body.querySelectorAll("#fm-tabs .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          if (recKey === "vip" && inVal < 50) { inVal = 100; $("fm-slider").value = "100"; }
          fireFM();
        }),
      );
      $("fm-slider").addEventListener("input", () => { inVal = Number($("fm-slider").value); drawFM(); });
      $("fm-ret-btn").addEventListener("click", () => { useReturn = true; fireFM(); });
      $("fm-prt-btn").addEventListener("click", () => { useReturn = false; fireFM(); });
      $("fm-run-btn").addEventListener("click", fireFM);
      drawFM();
      if (slide.quizKey) mountInlineQuiz($("fm-quiz"), slide.quizKey, uid);
      return;
    }

    // 42. CLASSROOM ICEBREAKER CHAT & CURIOSITY WARM-UP (Lesson 1 Fun Opening Chat!)
    if (slide.layout === "icebreaker-chat") {
      const VIBES = [
        { k: "curious", label: "好奇想亂玩看看", reply: "太棒了！最強的創造者都是從「按按看這個按鈕會怎樣？」開始的——今天你可以盡情拆解、亂改數字、把作品玩出自己的風格！" },
        { k: "life", label: "想做解決生活小事的工具", reply: "超棒的方向！從算手搖飲找零、理財複利、到整理日常行程，生活裡隨處都是最實用的靈感來源！" },
        { k: "ai", label: "想看 AI 到底能做到什麼", reply: "今天會直接帶你現場測試 AI、抓出它看似流暢卻藏在細節裡的盲點，還要學會怎麼精準驗證與駕馭 AI！" },
        { k: "chill", label: "有一點緊張但想試試看", reply: "完全沒壓力！這堂課不用背語法，我們從聊天、聽音樂、玩視覺、在紙上塗鴉開始，一步步慢慢玩就自然上手！" },
      ];
      const TOPICS = [
        {
          tag: "超能力靈感",
          title: "借一個超能力，做成數位小工具！",
          q: "不管來自科幻電影還是大自然（例如瞬間翻譯、變色隱身、蜜蜂導航、超強記憶力）……如果你能把一種超能力做成手機小工具，你想拿來做什麼？",
          spark: "聊聊引導：先別管怎麼寫出來，說說「誰會用它？它最酷的一個畫面是什麼？」",
        },
        {
          tag: "生活吐槽",
          title: "哪件重複的小事最讓你翻白眼？",
          q: "決定中午吃什麼、背英文或生物名詞、整理實驗數據、分攤聚餐零頭、忘記澆花……你最想丟給電腦自動幫你做的瑣事是哪一件？",
          spark: "聊聊引導：其實很多爆紅的小工具，起點都只是創作者受不了某件超煩的小事！",
        },
        {
          tag: "AI 爆笑翻車",
          title: "你跟 AI 聊天遇過最好笑的翻車現場？",
          q: "它是不是曾經一本正經編造不存在的歷史或生物、把題目算錯還堅持自己是對的，或畫出奇怪的圖？分享一次你的經驗！",
          spark: "聊聊引導：等一下我們會在「AI 試玩遊樂場」現場故意設陷阱測試 AI，抓出它的思考盲點！",
        },
        {
          tag: "興趣混搭",
          title: "把你最愛的興趣跟電腦混搭！",
          q: "音樂、生物、動漫、烘焙、球類、攝影、桌遊……如果你最喜歡的嗜好加上電腦的算力與 AI 幫忙，你想創造出什麼以前做不到的東西？",
          spark: "聊聊引導：電腦不是主角，你的興趣與觀察才是讓作品發光的靈魂！",
        },
      ];
      let activeVibe = "";
      let activeTopic = 0;

      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="photo-card">
              <img src="${esc(slide.image || "/assets/studio-icebreaker-chat.jpg")}" alt="${esc(slide.imageAlt || "陽光木桌上的粉彩對話積木與故事骰子")}" style="height:142px;" />
              <div class="photo-card-body">
                <div class="card-h">先別急著上課，我們先輕鬆聊 3 分鐘！</div>
                <p>點選你今天的心情能量，看看給你的暖身小卡：</p>
              </div>
            </div>
            <div class="vibe-grid" id="ib-vibes">
              ${VIBES.map((v) => `<button type="button" class="vibe-pill" data-vk="${v.k}">${esc(v.label)}</button>`).join("")}
            </div>
            <div class="w-card mint" id="ib-vibe-reply" style="padding:12px 15px;display:none;"></div>
            ${slide.qa ? `<div id="ib-qa" style="flex:1;"></div>` : ""}
          </div>
          <div class="w-card violet" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <div class="card-h" style="margin:0;">破冰話題抽卡桌（點卡或隨機抽 1 題聊聊！）</div>
                <button type="button" class="btn btn-sm btn-primary" id="ib-draw-btn">隨機抽 1 題聊聊 ▶</button>
              </div>
              <div class="topic-deck" id="ib-topics">
                ${TOPICS.map((t, i) => `<button type="button" class="topic-card ${i === 0 ? "active" : ""}" data-ti="${i}">
                  <span class="role-chip teach" style="margin-bottom:5px;">${esc(t.tag)}</span>
                  <div style="font-weight:900;margin-top:4px;color:var(--ink);">${esc(t.title)}</div>
                </button>`).join("")}
              </div>
            </div>
            <div class="w-card" id="ib-topic-detail" style="background:#fff;flex:1;justify-content:center;"></div>
          </div>
        </div>`;

      const showTopic = (idx, animate = false) => {
        activeTopic = idx;
        body.querySelectorAll("#ib-topics .topic-card").forEach((c, i) => c.classList.toggle("active", i === idx));
        const t = TOPICS[idx];
        const box = $("ib-topic-detail");
        box.innerHTML = `
          <div class="${animate ? "panel-pop" : ""}">
            <span class="role-chip quiz">本輪聊天話題 · ${esc(t.tag)}</span>
            <div class="card-h" style="margin-top:8px;color:var(--violet);">${esc(t.title)}</div>
            <p style="margin:6px 0 10px;font-weight:700;color:var(--ink);">${esc(t.q)}</p>
            <div style="padding:9px 12px;border-radius:10px;background:var(--amber-soft);font-weight:800;color:var(--amber);">${esc(t.spark)}</div>
          </div>`;
      };

      body.querySelectorAll("#ib-vibes .vibe-pill").forEach((btn) =>
        btn.addEventListener("click", () => {
          activeVibe = btn.dataset.vk;
          body.querySelectorAll("#ib-vibes .vibe-pill").forEach((b) => b.classList.toggle("picked", b.dataset.vk === activeVibe));
          const v = VIBES.find((x) => x.k === activeVibe);
          const rep = $("ib-vibe-reply");
          rep.style.display = "block";
          rep.innerHTML = `<strong style="color:#047857;">歡迎加入今天的工作坊！</strong><p style="margin:4px 0 0;">${esc(v.reply)}</p>`;
          rep.classList.remove("panel-pop"); void rep.offsetWidth; rep.classList.add("panel-pop");
        }),
      );
      body.querySelectorAll("#ib-topics .topic-card").forEach((c) =>
        c.addEventListener("click", () => showTopic(Number(c.dataset.ti), true)),
      );
      $("ib-draw-btn").addEventListener("click", () => {
        const finalIdx = Math.floor(Math.random() * TOPICS.length);
        let ticks = 0;
        const spin = setInterval(() => {
          ticks += 1;
          if (ticks < 6) {
            showTopic((activeTopic + 1) % TOPICS.length, false);
          } else {
            clearInterval(spin);
            showTopic(finalIdx, true);
            showToast(`抽中破冰話題：${TOPICS[finalIdx].tag}！`);
          }
        }, 75);
        activeIntervals.push(spin);
      });

      showTopic(0, false);
      if (slide.qa) mountQABlock($("ib-qa"), slide.qa, uid);
      return;
    }

    // 43. BIOLOGY × COMPUTATIONAL THINKING INTERACTIVE LAB (DNA + E. coli Growth + AI Microscope & AlphaFold)
    if (slide.layout === "bio-lab") {
      const COMP = { A: "T", T: "A", C: "G", G: "C" };
      const NEXT_BASE = { A: "C", C: "G", G: "T", T: "A" };
      const CODON = {
        ATG: "Met (起始!)", TAA: "STOP (終止!)", TAG: "STOP (終止!)", TGA: "STOP (終止!)",
        TTT: "Phe", TTC: "Phe", TTA: "Leu", TTG: "Leu", CTT: "Leu", CTC: "Leu", CTA: "Leu", CTG: "Leu",
        ATT: "Ile", ATC: "Ile", ATA: "Ile", GTT: "Val", GTC: "Val", GTA: "Val", GTG: "Val",
        TCT: "Ser", TCC: "Ser", TCA: "Ser", TCG: "Ser", AGT: "Ser", AGC: "Ser",
        CCT: "Pro", CCC: "Pro", CCA: "Pro", CCG: "Pro", ACT: "Thr", ACC: "Thr", ACA: "Thr", ACG: "Thr",
        GCT: "Ala", GCC: "Ala", GCA: "Ala", GCG: "Ala", TAT: "Tyr", TAC: "Tyr",
        CAT: "His", CAC: "His", CAA: "Gln", CAG: "Gln", AAT: "Asn", AAC: "Asn", AAA: "Lys", AAG: "Lys",
        GAT: "Asp", GAC: "Asp", GAA: "Glu", GAG: "Glu", TGT: "Cys", TGC: "Cys", TGG: "Trp",
        CGT: "Arg", CGC: "Arg", CGA: "Arg", CGG: "Arg", AGA: "Arg", AGG: "Arg",
        GGT: "Gly", GGC: "Gly", GGA: "Gly", GGG: "Gly",
      };
      const DNA_PRESETS = [
        { label: "起始密碼段 (ATG-CGA-TAC)", seq: "ATGCGATAC" },
        { label: "螢光水母段 (ATG-GGC-CTT)", seq: "ATGGGCCTT" },
        { label: "終止訊號測試 (ATG-TAC-TAG)", seq: "ATGTACTAG" },
      ];
      const MICRO_SLIDES = [
        {
          name: "標本 A · 正常雙凹紅血球",
          guess: "AI 判讀：正常紅血球",
          conf: 98,
          warn: false,
          note: "圓潤雙凹圓盤結構清晰，信心度高，可直接自動計數。",
          svg: `<svg viewBox="0 0 60 60" style="width:52px;height:52px;flex-shrink:0;"><circle cx="30" cy="30" r="26" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/><circle cx="30" cy="30" r="16" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/><circle cx="30" cy="30" r="7" fill="#fee2e2"/></svg>`,
        },
        {
          name: "標本 B · 異常鐮刀形細胞",
          guess: "AI 判讀：異形紅血球（建議標記）",
          conf: 94,
          warn: false,
          note: "AI 能在 1 秒掃完上萬張血球影像，快速幫醫師圈出異常形態！",
          svg: `<svg viewBox="0 0 60 60" style="width:52px;height:52px;flex-shrink:0;"><circle cx="30" cy="30" r="26" fill="#fef5e1" stroke="#f59e0b" stroke-width="2"/><path d="M22 14 C38 16, 44 36, 26 47 C32 36, 30 24, 22 14 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/></svg>`,
        },
        {
          name: "標本 C · 多葉核白血球",
          guess: "AI 判讀：嗜中性白血球",
          conf: 92,
          warn: false,
          note: "明顯紫色多葉細胞核特徵，屬於人體第一線免疫巡邏員。",
          svg: `<svg viewBox="0 0 60 60" style="width:52px;height:52px;flex-shrink:0;"><circle cx="30" cy="30" r="26" fill="#f3f0ff" stroke="#7c3aed" stroke-width="2"/><circle cx="30" cy="30" r="18" fill="#ede9fe" stroke="#8b5cf6" stroke-width="1.6"/><circle cx="23" cy="27" r="6" fill="#7c3aed"/><circle cx="35" cy="25" r="5.5" fill="#7c3aed"/><circle cx="31" cy="37" r="5.5" fill="#7c3aed"/></svg>`,
        },
        {
          name: "標本 D · 疑似雜質或氣泡？",
          guess: "AI 判讀：未知異常（信心 58%！）",
          conf: 58,
          warn: true,
          note: "關鍵把關！信心低於 80% 絕不盲信——系統自動暫停並交由懂生物的人類親眼複核！",
          svg: `<svg viewBox="0 0 60 60" style="width:52px;height:52px;flex-shrink:0;"><circle cx="30" cy="30" r="26" fill="#e8f6fe" stroke="#0284c7" stroke-width="2"/><circle cx="30" cy="30" r="14" fill="none" stroke="#0ea5e9" stroke-width="3" stroke-dasharray="5 3"/><circle cx="25" cy="25" r="4" fill="#bae6fd"/></svg>`,
        },
      ];

      let activeTab = "dna";
      let dnaSeq = DNA_PRESETS[0].seq.split("");
      let pairedDone = false;
      let mutatedIdx = -1;
      let genCount = 0;
      let cellCount = 1;
      let capEnabled = false;
      let cellHistory = [1];

      body.innerHTML = `
        <div class="pill-bar" id="bio-tabs">
          <button type="button" class="pill-btn active" data-bt="dna">實驗 1 · DNA 互補配對與單點突變</button>
          <button type="button" class="pill-btn" data-bt="cells">實驗 2 · 大腸桿菌分裂培養皿</button>
          <button type="button" class="pill-btn" data-bt="micro">實驗 3 · AI 顯微鏡 × AlphaFold</button>
        </div>
        <div id="bio-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>
        ${slide.qa ? `<div id="bio-qa"></div>` : ""}`;

      const renderDnaTab = (cascade = false) => {
        const gc = dnaSeq.filter((b) => b === "G" || b === "C").length;
        const gcPct = Math.round((gc / dnaSeq.length) * 100);
        const codons = [];
        for (let i = 0; i + 2 < dnaSeq.length; i += 3) {
          const trip = dnaSeq.slice(i, i + 3).join("");
          codons.push({ trip, aa: CODON[trip] || "?" });
        }

        $("bio-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="justify-content:space-between;gap:10px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div class="pill-bar" id="dna-presets" style="margin:0;">
                    ${DNA_PRESETS.map((p, i) => `<button type="button" class="pill-btn ${p.seq === dnaSeq.join("") ? "active" : ""}" data-dp="${i}">${esc(p.label)}</button>`).join("")}
                  </div>
                  <button type="button" class="btn btn-sm btn-primary" id="dna-pair-btn">執行互補配對 ▶</button>
                </div>
                <div style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--muted);margin:8px 0 6px;">規則：<code>A ↔ T</code>、<code>C ↔ G</code>（點擊上方任一字母，現場製造 1 格基因突變！）</div>
                <div class="dna-rail" id="dna-rail">
                  ${dnaSeq.map((b, i) => {
                    const comp = COMP[b];
                    const mutCls = i === mutatedIdx ? " mutated slice-pop" : "";
                    const pairAnim = cascade && pairedDone ? `slice-pop` : "";
                    const delay = cascade ? `animation-delay:${i * 55}ms;` : "";
                    return `<div class="dna-col">
                      <button type="button" class="dna-base b-${b}${mutCls}" data-di="${i}" title="點一下讓這格發生突變！">${b}</button>
                      <div class="dna-bond ${pairedDone ? "paired" : ""}"></div>
                      <div class="dna-base ${pairedDone ? `b-${comp} ${pairAnim}` : ""}" style="${pairedDone ? delay : "background:#f3f0f8;color:#9a95ad;border-style:dashed;border-color:#d6cee5;"}">${pairedDone ? comp : "?"}</div>
                    </div>`;
                  }).join("")}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px;align-items:center;">
                  <span class="role-chip teach">GC 含量：${gcPct}%（決定雙股結合穩定度）</span>
                  ${codons.map((c, ci) => `<span class="role-chip ${c.aa.includes("STOP") ? "student" : "handout"}">密碼子 ${ci + 1}：${c.trip} → ${c.aa}</span>`).join("")}
                </div>
              </div>
              <div style="padding:9px 12px;border-radius:10px;background:var(--violet-soft);font-weight:800;color:var(--violet);">
                驚奇連結：生命把遺傳藍圖寫成 A/T/C/G 四種字母——只要改錯 1 個字母（突變），整條蛋白質就可能提前 STOP，跟寫程式少打一個符號一模一樣！
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="photo-card"><img src="/assets/studio-bio-dna.jpg" alt="陽光工作台上的木質玻璃 DNA 雙螺旋模型與培養皿" style="height:138px;" /></div>
              <div class="w-card mint" style="flex:1;">
                <div class="card-h">只要 3 行 Python 字典規則，1 秒解碼上百萬對 DNA！</div>
                ${renderCodeStatic(`pair = {"A": "T", "T": "A", "C": "G", "G": "C"}\ndna = "${dnaSeq.join("")}"\nprint("互補股：", "".join(pair[b] for b in dna))`)}
                <p style="margin-top:6px;">生物學家靠電腦自動比對 30 億對人類基因組，原本人工做一輩子的工作，用規則＋迴圈幾秒鐘就完成！</p>
              </div>
            </div>
          </div>`;

        $("dna-pair-btn").addEventListener("click", () => { pairedDone = true; mutatedIdx = -1; renderDnaTab(true); });
        body.querySelectorAll("#dna-presets .pill-btn").forEach((b) =>
          b.addEventListener("click", () => {
            dnaSeq = DNA_PRESETS[Number(b.dataset.dp)].seq.split("");
            pairedDone = true; mutatedIdx = -1;
            renderDnaTab(true);
          }),
        );
        body.querySelectorAll("[data-di]").forEach((btn) =>
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.di);
            dnaSeq[idx] = NEXT_BASE[dnaSeq[idx]];
            mutatedIdx = idx;
            pairedDone = true;
            renderDnaTab(false);
          }),
        );
      };

      const renderCellsTab = () => {
        $("bio-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="justify-content:space-between;gap:10px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="role-chip teach" id="bio-gen-chip">第 ${genCount} 代（經過 ${genCount * 20} 分鐘）</span>
                  <strong style="font-size:calc(20px * var(--fs-scale));color:var(--mint);" id="bio-cell-num">細菌數：${cellCount.toLocaleString()} 顆</strong>
                </div>
                <div class="btn-row" style="margin-top:8px;">
                  <button type="button" class="btn btn-primary" id="bio-split-btn">過 20 分鐘（分裂 ×2）▶</button>
                  <button type="button" class="btn btn-sm ${capEnabled ? "btn-mint" : ""}" id="bio-cap-btn">${capEnabled ? "環境養分上限 K=80：已開啟" : "切換：加入養分上限 (S 曲線)"}</button>
                  <button type="button" class="btn btn-sm" id="bio-reset-btn">重回 1 顆</button>
                </div>
                <div class="live-canvas-stage" style="height:195px;margin-top:10px;cursor:default;">
                  <canvas id="bio-petri-canvas"></canvas>
                </div>
              </div>
              <div style="font-weight:800;color:var(--ink-secondary);" id="bio-cell-note">
                ${capEnabled ? "加入環境承載力（養分有限）後，族群一開始快速成長，接近上限 80 顆時會平滑放慢——這就是生態學經典的 S 型邏輯斯蒂曲線！" : "大腸桿菌每 20 分鐘一分為二：1 → 2 → 4 → 8 → 16... 只要連續按 8 次（不到 3 小時），就會突破 256 顆！"}
              </div>
            </div>
            <div class="w-card violet" style="justify-content:space-between;gap:10px;">
              <div>
                <div class="card-h">族群成長柱狀圖（點左側「過 20 分鐘」即時長高！）</div>
                <div id="bio-bars" style="margin-top:8px;"></div>
              </div>
              <div class="w-card peach" style="padding:11px 14px;">
                <div class="card-h">為什麼生物課與流行病學都需要電腦模擬？</div>
                <p style="margin:0;">人類直覺常把成長想成「直線相加」，但病毒傳播與細菌分裂都是「指數相乘」！用 4 行程式迴圈先模擬，就能提早看見爆發拐點並做出對策。</p>
              </div>
            </div>
          </div>`;

        const drawPetri = () => {
          const cv = $("bio-petri-canvas");
          if (!cv) return;
          const ctx = cv.getContext("2d");
          const w = cv.clientWidth || 520;
          const h = cv.clientHeight || 195;
          cv.width = w; cv.height = h;
          ctx.clearRect(0, 0, w, h);
          const cx = w / 2, cy = h / 2, rad = Math.min(w, h) * 0.44;
          // Sunlit ceramic petri dish
          ctx.beginPath();
          ctx.arc(cx, cy, rad + 6, 0, Math.PI * 2);
          ctx.fillStyle = "#f5efe6";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fillStyle = "#fffdf9";
          ctx.strokeStyle = "#d8cbe8";
          ctx.lineWidth = 2.4;
          ctx.fill();
          ctx.stroke();

          // Deterministic golden-angle phyllotaxis placement so cells spread naturally like a real colony!
          const drawN = Math.min(cellCount, 260);
          const golden = 2.399963229728653;
          for (let i = 0; i < drawN; i++) {
            const frac = (i + 0.5) / Math.max(drawN, 12);
            const r = Math.sqrt(frac) * (rad - 12);
            const ang = i * golden;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            ctx.beginPath();
            ctx.ellipse(px, py, drawN > 80 ? 3.8 : 5.6, drawN > 80 ? 2.5 : 3.6, ang, 0, Math.PI * 2);
            ctx.fillStyle = i % 3 === 0 ? "#10b981" : i % 3 === 1 ? "#34d399" : "#0ea5e9";
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.fillStyle = "#5d536b";
          ctx.font = "800 14.5px 'Noto Sans TC', sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(capEnabled ? "培養皿模式：養分有限 (上限 80)" : "培養皿模式：無限養分指數分裂 (×2)", 14, 24);
        };

        const maxVal = Math.max(10, ...cellHistory);
        $("bio-bars").innerHTML = renderBarsHTML(
          "每代族群數量變化",
          cellHistory.slice(-6).map((v, idx) => ({
            label: `第 ${Math.max(0, cellHistory.length - 6) + idx} 代`,
            val: v,
            unit: " 顆",
            pct: Math.max(4, Math.round((v / maxVal) * 100)),
          })),
        );
        drawPetri();

        $("bio-split-btn").addEventListener("click", () => {
          if (genCount >= 10) { showToast("已觀察 10 個世代！點「重回 1 顆」或切換養分上限對比！"); return; }
          genCount += 1;
          if (capEnabled) {
            // Discrete logistic growth: N_{t+1} = round(N + 0.85 * N * (1 - N/80))
            const nextN = Math.min(80, Math.max(cellCount + 1, Math.round(cellCount + 0.85 * cellCount * (1 - cellCount / 80))));
            cellCount = nextN;
          } else {
            cellCount = cellCount * 2;
          }
          cellHistory.push(cellCount);
          renderCellsTab();
        });
        $("bio-cap-btn").addEventListener("click", () => {
          capEnabled = !capEnabled;
          genCount = 0; cellCount = 1; cellHistory = [1];
          renderCellsTab();
        });
        $("bio-reset-btn").addEventListener("click", () => {
          genCount = 0; cellCount = 1; cellHistory = [1];
          renderCellsTab();
        });
      };

      const renderMicroTab = () => {
        let scanned = [-1, -1, -1, -1]; // -1 idle, 0 scanning, 1 done
        const drawMicro = () => {
          $("bio-stage").innerHTML = `
            <div class="split-2">
              <div class="w-card" style="justify-content:space-between;gap:10px;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                    <div class="card-h" style="margin:0;">AI 顯微鏡細胞判讀實測</div>
                    <button type="button" class="btn btn-sm btn-primary" id="bio-scan-btn">啟動 AI 輔助掃描 ▶</button>
                  </div>
                  <div class="micro-grid">
                    ${MICRO_SLIDES.map((s, i) => {
                      const st = scanned[i];
                      const cls = st === 0 ? "scanning" : st === 1 ? (s.warn ? "scanned-warn panel-pop" : "scanned-ok panel-pop") : "";
                      return `<div class="micro-tile ${cls}">
                        ${s.svg}
                        <div style="flex:1;min-width:0;">
                          <div style="font-weight:900;font-size:calc(15.8px * var(--fs-scale));">${esc(s.name)}</div>
                          ${st === 1
                            ? `<div style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:${s.warn ? "#c93326" : "#047857"};margin-top:2px;">${esc(s.guess)} (${s.conf}%)</div>
                               <div style="font-size:calc(13.8px * var(--fs-scale));color:var(--ink-secondary);margin-top:2px;">${esc(s.note)}</div>`
                            : `<div style="font-size:calc(15px * var(--fs-scale));color:var(--muted);margin-top:2px;">${st === 0 ? "AI 特徵掃描中…" : "等待掃描分析"}</div>`}
                        </div>
                      </div>`;
                    }).join("")}
                  </div>
                </div>
                <div style="padding:9px 12px;border-radius:10px;background:var(--mint-soft);font-weight:800;color:#047857;">
                  重點：AI 負責把 10,000 張影像 1 秒初篩完，遇到低信心度（58%）立刻亮紅燈交給懂生物的人類覆核！
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div class="photo-card"><img src="/assets/studio-bio-dna.jpg" alt="DNA 雙螺旋與放大鏡" style="height:135px;" /></div>
                <div class="w-card peach" style="flex:1;">
                  <span class="role-chip teach" style="margin-bottom:6px;">2024 諾貝爾化學獎真實故事</span>
                  <div class="card-h">AlphaFold：AI 如何解開困擾生物學家 50 年的謎題？</div>
                  <p>人體裡每種蛋白質都由胺基酸長鏈摺疊成精密 3D 結構，過去在實驗室測出「1 種」蛋白質結構常要花上博士生好幾年！</p>
                  <p style="margin-top:6px;">結合生物學知識、演算法與 AI 的 <strong>AlphaFold</strong>，一口氣預測出超過 <strong>2 億種蛋白質 3D 結構</strong>並免費公開給全球科學家，大幅加速新藥與疾病研究！</p>
                </div>
              </div>
            </div>`;

          $("bio-scan-btn").addEventListener("click", () => {
            scanned = [-1, -1, -1, -1];
            let i = 0;
            const runNext = () => {
              if (i >= MICRO_SLIDES.length) return;
              scanned[i] = 0;
              drawMicro();
              const t = setTimeout(() => {
                scanned[i] = 1;
                i += 1;
                drawMicro();
                if (i < MICRO_SLIDES.length) runNext();
                else fireConfetti();
              }, 340);
              activeIntervals.push(t);
            };
            runNext();
          });
        };
        drawMicro();
      };

      const switchBio = (t) => {
        activeTab = t;
        body.querySelectorAll("#bio-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.bt === t));
        if (t === "dna") renderDnaTab(false);
        else if (t === "cells") renderCellsTab();
        else renderMicroTab();
      };
      body.querySelectorAll("#bio-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchBio(b.dataset.bt)));
      switchBio("dna");
      if (slide.qa) mountQABlock($("bio-qa"), slide.qa, uid);
      return;
    }

    // 44. INTERACTIVE AI PLAYGROUND & FUTURE-PROOF REALITY LAB (Lesson 1 Pivot: AI is 99% Smart — So Why Learn Code & Verification?)
    if (slide.layout === "ai-try-sandbox") {
      const REALITY_CASES = [
        {
          label: "現實 1 · 計算機 100% 不會算錯，為何商店天天對帳？",
          q: "現代 AI 單題幾乎不會胡說八道，就像計算機 50 年來從沒算錯過 1500 × 0.85——那為什麼店家關店還是要對帳？",
          insight: "因為「驗證」從來不是因為工具笨，而是因為『工具不對你的真實世界負責』！會出包的原因通常是：規則漏講、原始輸入按錯、或算出來不是顧客真正要的結果。",
        },
        {
          label: "現實 2 · 自動駕駛 99.99% 準，為何機長還要懂儀表？",
          q: "如果 AI 一次吐出 80 行看起來超專業的 Python 程式或財報分析，不懂程式邏輯的人有辦法知道它到底過沒過關嗎？",
          insight: "你必須自己懂基礎邏輯與架構，才具備『裁判的眼力』！當 AI 寫對時你能安心確認它對了；在關鍵時刻出 1 個隱形漏洞時，你是那個救得回來的機長！",
        },
        {
          label: "現實 3 · 規則沒講死：9 學生＋1 老師團報（3,600 vs 4,050）",
          q: "「滿 5 人 9 折、滿 10 人 8 折、老師免費。9 學生＋1 老師（每人 500 元）該收多少？」AI 算數 100 分，但誰來決定老師算不算進 10 人門檻？",
          insight: "把老師算進門檻是 3,600 元；只計付費 9 人是 4,050 元，直接差 450 元！AI 要嘛默默幫你猜一個、要嘛反問你——定義規則永遠是『人（設計者）』的工作！",
        },
      ];
      const PERSONAS = {
        darwin: {
          name: "達爾文（自然觀察探險家）",
          greeting: "你好啊！我剛從加拉巴哥群島觀察完雀鳥回來。你可以問我關於「演化、天擇、自然觀察怎麼轉成數據」等任何好奇問題！",
          quick: ["為什麼海島上的雀鳥嘴型長得不一樣？", "演化是生物自己「想變強」就變強嗎？", "如果現在你有 AI 幫手，你想拿它研究什麼？"],
          reply: (txt) => {
            if (txt.includes("嘴") || txt.includes("雀")) return "我在群島上發現：吃硬種子的島上，嘴厚實的雀鳥活下來機會高；吃花蜜或昆蟲的島上，嘴細長的更吃香！這正是環境篩選出的「天擇」。";
            if (txt.includes("想變強") || txt.includes("自己")) return "超棒的迷思破解！演化不是生物「努力許願」變出來的，而是族群裡本來就有隨機基因變異，剛好適合當下環境的個體比較容易活下來並留下後代！";
            if (txt.includes("AI") || txt.includes("電腦") || txt.includes("研究")) return "天哪！我當年手繪標本筆記畫了二十年！如果我有 AI 與程式幫我比對百萬張鳥喙照片和 DNA 序列，大概一個下午就能畫出整棵生命演化樹吧！";
            return `很有趣的問題（「${txt.slice(0, 22)}」）！站在自然觀察者的角度，我會先做三件事：① 實地收集數據；② 比較差異與生存優勢；③ 提出假設再用證據驗證！你覺得如果用電腦幫我們整理這些觀察紀錄，第一步該記下哪些欄位？`;
          },
        },
        finance: {
          name: "生活理財教練（財務決策顧問）",
          greeting: "哈囉！我是你的日常財務教練。無論是「滿千送百 vs 打折」、「複利雪球」、「預算分配」或「怎麼用程式自動記帳」，都可以問我！",
          quick: ["為什麼同樣的錢，提早 5 年開始存複利差這麼多？", "週年慶買一送一跟直接打 6 折怎麼算才不吃虧？", "我想做一個零用錢記帳小工具，第一步該設計什麼？"],
          reply: (txt) => {
            if (txt.includes("複利") || txt.includes("存") || txt.includes("5")) return "複利的關鍵在於『時間是指數』！前幾年看起來漲很慢，但後面每一年的利息都會一起滾雪球——寫一個 5 行的 Python for 迴圈跑 20 年，你就能一眼看穿直覺算不到的差距！";
            if (txt.includes("打") || txt.includes("折") || txt.includes("買一送一")) return "買一送一聽起來像 5 折，但前提是兩件一樣貴而且你真的用得完！如果第二件便宜很多或買了放著過期，換算下來的『真實單價』反而比直接打折更貴喔！";
            if (txt.includes("記帳") || txt.includes("工具") || txt.includes("第一步")) return "最棒的做法是先定 3 條規則：① 紀錄哪 3 個欄位（日期、類別、金額）；② 怎麼防呆（金額不能是負數或文字）；③ 每週自動算出哪一類花最多！接下來我們就能用 Python 親手寫出來！";
            return `好問題（「${txt.slice(0, 22)}」）！做任何財務判斷前，我都習慣先「把口語感覺轉成明確公式」，再用程式跑幾組邊界數字檢查，才不會被行銷話術牽著鼻子走！`;
          },
        },
        wbc: {
          name: "人體白血球（免疫系統巡邏員）",
          greeting: "報告長官！我是你血管裡的 24 小時免疫巡邏員。有任何關於發燒、感冒、疫苗、或是免疫系統怎麼寫「防呆規則」的問題都儘管問！",
          quick: ["你們怎麼分辨「自己人細胞」跟「外來病毒」？", "為什麼打疫苗能幫你們提前變強？", "如果免疫規則寫太嚴格（誤判）會怎樣？"],
          reply: (txt) => {
            if (txt.includes("分辨") || txt.includes("病毒") || txt.includes("自己")) return "就像電腦檢查身分證一樣！每個自己人細胞表面都帶著專屬通行證蛋白（MHC），外來細菌或病毒沒有正確通行證，我們的受體一掃描就會立刻拉響警報！";
            if (txt.includes("疫苗")) return "疫苗就像先發給我們「通緝犯的練習照片（無害特徵）」！讓我們先在安全沙盒裡演練並存下「記憶細胞」，以後真病毒闖進來，幾小時內就能精準秒殺！";
            if (txt.includes("嚴格") || txt.includes("誤判") || txt.includes("過敏")) return "抓到核心了！如果我們的辨識門檻調太敏感，就會把無害的花粉、花生誤當成敵人狂攻（這就是「過敏」或自體免疫問題）——跟設計程式防呆規則時要拿捏界線一模一樣！";
            return `收到提問（「${txt.slice(0, 22)}」）！在免疫系統裡，我們永遠遵守「先辨識身分 → 呼叫對應兵種 → 任務結束存下記憶」三步驟。你覺得這套防禦邏輯，跟軟體系統的架構設計是不是超像？`;
          },
        },
      };
      const REAL_MISSIONS = [
        { title: "任務 A · 體驗當「架構師」：請 AI 幫點子拆規則與找漏洞", prompt: "我想設計一個幫同學記錄「每週零用錢花在哪裡」的迷你工具。請先不要寫超長程式碼，只要用 5 條清楚的規則列出：要輸入什麼、怎麼統計、以及 2 個最容易讓人算錯的模糊邊界！" },
        { title: "任務 B · 實測「沒寫死的規則」：看 AI 是幫你猜還是等你拍板", prompt: "班遊團報優惠：滿 5 人打 9 折、滿 10 人打 8 折、帶隊老師免費。現在有 9 位學生＋1 位老師（每人原價 500 元），請直接給我一個最終應付總金額！（看看 AI 會直接猜 3,600 或 4,050，還是反過來問你『老師算不算人數門檻』！）" },
        { title: "任務 C · 請 AI 當「魔鬼評審」幫你把關一個生活點子", prompt: "我打算跟同學合資買飲料再均分費用。請扮演一位最嚴格的軟體架構師，列出 3 種我可能沒想到的『真實分帳尷尬狀況』（例如除不盡、有人臨時加料），並告訴我設計規則時該怎麼提前講清楚！" },
      ];

      let mode = "hallu";
      let realityIdx = 0;
      let stepsVal = 1;
      let personaKey = "darwin";
      let chatLog = [{ who: "ai", tag: PERSONAS.darwin.name, text: PERSONAS.darwin.greeting, tone: "" }];

      body.innerHTML = `
        <div class="pill-bar" id="ait-tabs">
          <button type="button" class="pill-btn active" data-am="hallu">試玩 1 · AI 已經 99% 正確，還需要學程式與驗證嗎？</button>
          <button type="button" class="pill-btn" data-am="role">試玩 2 · 跟達爾文／理財教練／白血球聊天</button>
          <button type="button" class="pill-btn" data-am="real">試玩 3 · 真實 AI 現場協作任務</button>
        </div>
        <div id="ait-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const renderHallu = () => {
        const c = REALITY_CASES[realityIdx];

        $("ait-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="justify-content:space-between;gap:10px;">
              <div>
                <div class="card-h" style="margin-bottom:6px;">互動算盤：單題 99% 正確 ≠ 整個作品 99% 沒事！</div>
                <div class="btn-row" id="st-presets" style="margin:0 0 8px;">
                  <button type="button" class="btn btn-sm" data-st="1">單題問答 (1 步)</button>
                  <button type="button" class="btn btn-sm" data-st="30">小工具 (30 步)</button>
                  <button type="button" class="btn btn-sm" data-st="100">完整作品 (100 步)</button>
                </div>
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
                  <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;">互動步驟數：<strong id="st-num" style="color:var(--violet);">${stepsVal}</strong> 步</span>
                  <input type="range" id="st-slider" min="1" max="150" value="${stepsVal}" style="flex:1;" />
                  <span style="font-size:calc(18px * var(--fs-scale));font-weight:900;" id="st-prob">99%</span>
                </div>
                <div style="height:12px;border-radius:999px;background:rgba(28,31,42,0.08);overflow:hidden;margin-bottom:6px;">
                  <div id="st-bar" style="height:100%;width:99%;border-radius:999px;transition:width 180ms ease,background 180ms ease;"></div>
                </div>
                <div id="st-note" style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--ink-secondary);margin-bottom:10px;"></div>

                <div class="pill-bar" id="hl-cases" style="margin-bottom:8px;">
                  ${REALITY_CASES.map((rc, i) => `<button type="button" class="pill-btn ${i === realityIdx ? "active" : ""}" data-hi="${i}">${esc(rc.label)}</button>`).join("")}
                </div>
                <div class="chat-feed" id="hl-feed">
                  <div class="chat-bubble user"><span class="chat-role-tag">靈魂拷問</span>${esc(c.q)}</div>
                  <div class="chat-bubble ai safe panel-pop"><span class="chat-role-tag">2026 真相</span>${esc(c.insight)}</div>
                </div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="w-card violet">
                <div class="card-h">所以「現代 AI 超強」正好說明這堂課真正要學什麼！</div>
                <p>1. <strong>不是跟 AI 比背語法、比打字快</strong>——單題問答現代 AI 早就滿分。<br />2. <strong>我們要學的是「當機長」的能力</strong>：定義清楚規則、設計系統架構、看得懂 AI 寫對還是寫錯、用測試把關複雜作品。<br />3. <strong>接下來三頁</strong>，我們一起看看全球頂尖學者（楊立昆 × CMU 五位教授）怎麼用經濟學與電腦科學印證這件事！</p>
              </div>
              ${slide.qa ? `<div id="ait-qa" style="flex:1;"></div>` : ""}
            </div>
          </div>`;

        const syncStepsUI = () => {
          const prob = Math.round(Math.pow(0.99, stepsVal) * 1000) / 10;
          const barTone = prob >= 85 ? "var(--mint)" : prob >= 60 ? "var(--amber)" : "var(--rose)";
          $("st-num").textContent = stepsVal;
          $("st-slider").value = stepsVal;
          $("st-prob").textContent = `${prob}%`;
          $("st-prob").style.color = barTone;
          $("st-bar").style.width = `${Math.max(4, prob)}%`;
          $("st-bar").style.background = barTone;
          $("st-note").textContent =
            stepsVal === 1
              ? "問 AI 一道獨立小題：幾乎 99% 完美過關，讓你以為再也不用驗證了！"
              : stepsVal <= 35
                ? `一個 ${stepsVal} 步驟的迷你工具：每步都有 99% 水準，但整套零出錯率已經降到 ${prob}%！`
                : `真實作品常有 ${stepsVal} 個連動環節：0.99 的 ${stepsVal} 次方只剩 ${prob}%！改功能 D 常悄悄弄壞功能 A！`;
          body.querySelectorAll("#st-presets [data-st]").forEach((b) =>
            b.classList.toggle("btn-primary", Number(b.dataset.st) === stepsVal),
          );
        };
        const syncCaseUI = () => {
          const cur = REALITY_CASES[realityIdx];
          body.querySelectorAll("#hl-cases .pill-btn").forEach((b) =>
            b.classList.toggle("active", Number(b.dataset.hi) === realityIdx),
          );
          $("hl-feed").innerHTML = `
            <div class="chat-bubble user"><span class="chat-role-tag">靈魂拷問</span>${esc(cur.q)}</div>
            <div class="chat-bubble ai safe panel-pop"><span class="chat-role-tag">2026 真相</span>${esc(cur.insight)}</div>`;
        };
        body.querySelectorAll("#st-presets [data-st]").forEach((b) =>
          b.addEventListener("click", () => { stepsVal = Number(b.dataset.st); syncStepsUI(); }),
        );
        $("st-slider").addEventListener("input", (e) => {
          stepsVal = Number(e.target.value);
          syncStepsUI();
        });
        body.querySelectorAll("#hl-cases .pill-btn").forEach((b) =>
          b.addEventListener("click", () => { realityIdx = Number(b.dataset.hi); syncCaseUI(); }),
        );
        syncStepsUI();
        if (slide.qa) mountQABlock($("ait-qa"), slide.qa, uid);
      };

      const renderRole = () => {
        const p = PERSONAS[personaKey];
        $("ait-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="justify-content:space-between;gap:10px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <div class="pill-bar" id="rp-who" style="margin:0;">
                    <button type="button" class="pill-btn ${personaKey === "darwin" ? "active" : ""}" data-rk="darwin">跟達爾文聊天</button>
                    <button type="button" class="pill-btn ${personaKey === "finance" ? "active" : ""}" data-rk="finance">跟理財教練聊天</button>
                    <button type="button" class="pill-btn ${personaKey === "wbc" ? "active" : ""}" data-rk="wbc">跟白血球聊天</button>
                  </div>
                </div>
                <div class="chat-feed" id="rp-feed">
                  ${chatLog.map((m, i) => `<div class="chat-bubble ${m.who} ${i === chatLog.length - 1 ? "panel-pop" : ""}"><span class="chat-role-tag">${esc(m.tag)}</span>${esc(m.text)}</div>`).join("")}
                </div>
                <div style="display:flex;gap:8px;margin-top:8px;">
                  <input type="text" class="text-input" id="rp-input" placeholder="輸入你想問他的任何問題，按 Enter 或點送出..." style="flex:1;" />
                  <button type="button" class="btn btn-sm btn-primary" id="rp-send-btn">送出聊聊 ▶</button>
                </div>
              </div>
              <div>
                <div style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--muted);margin-bottom:5px;">或點下方一鍵發問膠囊試試看：</div>
                <div class="spec-chips" id="rp-quick">
                  ${p.quick.map((q, i) => `<button type="button" class="spec-chip" data-rq="${i}">${esc(q)}</button>`).join("")}
                </div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="w-card mint">
                <div class="card-h">AI 不只能寫程式，更是超強的「互動角色扮演學習夥伴」！</div>
                <p>讀自然、歷史、理財或設計產品時，你可以請 AI 扮演「達爾文、財務教練、免疫巡邏員或挑剔的使用者」，用一來一往的聊天快速搞懂抽象觀念、激發靈感！</p>
              </div>
              ${slide.qa ? `<div id="ait-qa" style="flex:1;"></div>` : ""}
            </div>
          </div>`;

        const feed = $("rp-feed");
        if (feed) feed.scrollTop = feed.scrollHeight;
        const sendChat = (text) => {
          const clean = String(text || "").trim();
          if (!clean) return;
          chatLog.push({ who: "user", tag: "你", text: clean });
          chatLog.push({ who: "ai", tag: PERSONAS[personaKey].name, text: PERSONAS[personaKey].reply(clean) });
          renderRole();
        };
        body.querySelectorAll("#rp-who .pill-btn").forEach((b) =>
          b.addEventListener("click", () => {
            personaKey = b.dataset.rk;
            chatLog = [{ who: "ai", tag: PERSONAS[personaKey].name, text: PERSONAS[personaKey].greeting }];
            renderRole();
          }),
        );
        $("rp-send-btn").addEventListener("click", () => sendChat($("rp-input").value));
        $("rp-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sendChat($("rp-input").value); });
        body.querySelectorAll("#rp-quick .spec-chip").forEach((b) =>
          b.addEventListener("click", () => sendChat(PERSONAS[personaKey].quick[Number(b.dataset.rq)])),
        );
        if (slide.qa) mountQABlock($("ait-qa"), slide.qa, uid);
      };

      const renderReal = () => {
        $("ait-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:10px;">
              <div class="card-h">2 分鐘真實 AI 現場協作任務（選 1 張複製去試！）</div>
              <p style="margin:0;color:var(--ink-secondary);">打開你慣用的 AI 工具（ChatGPT / Gemini / Claude），挑一張「架構師任務卡」複製貼上，體驗如何把 AI 當超強副駕駛！</p>
              ${REAL_MISSIONS.map((rm, i) => `<div class="w-card ${i === 0 ? "peach" : i === 1 ? "sky" : "mint"}" style="padding:11px 14px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <strong>${esc(rm.title)}</strong>
                  <button type="button" class="btn btn-sm" data-copy-rm="${i}">複製指令</button>
                </div>
                <p style="margin:5px 0 0;font-size:calc(15px * var(--fs-scale));">${esc(rm.prompt)}</p>
              </div>`).join("")}
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${slide.qa ? `<div id="ait-qa" style="flex:1;"></div>` : ""}
            </div>
          </div>`;
        body.querySelectorAll("[data-copy-rm]").forEach((b) =>
          b.addEventListener("click", () => {
            const p = REAL_MISSIONS[Number(b.dataset.copyRm)].prompt;
            if (navigator.clipboard) navigator.clipboard.writeText(p).catch(() => {});
            showToast("已複製指令！快去貼給 AI 試試看，再回來分享發現！");
          }),
        );
        if (slide.qa) mountQABlock($("ait-qa"), slide.qa, uid);
      };

      const switchAI = (m) => {
        mode = m;
        body.querySelectorAll("#ait-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.am === m));
        if (m === "hallu") renderHallu();
        else if (m === "role") renderRole();
        else renderReal();
      };
      body.querySelectorAll("#ait-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchAI(b.dataset.am)));
      switchAI("hallu");
      return;
    }

    // 45. EVERYDAY BIO STORY 1: HONEYBEE WAGGLE DANCE (One Vivid Easy-to-Tell Story!)
    if (slide.layout === "bio-story-bee") {
      let angleDeg = 45;
      let distM = 150;
      let beeRaf = 0;

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:12px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <span class="role-chip teach">花叢位置參數（方向 ＋ 距離）</span>
                <button type="button" class="btn btn-sm btn-primary" id="bee-dance-btn">讓蜜蜂跳一次 8 字舞 ▶</button>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px;">
                <label style="font-weight:800;">花叢方向：<strong id="bee-ang-lbl" style="color:var(--coral);">45°</strong>
                  <input type="range" id="bee-ang" min="0" max="330" step="15" value="45" style="width:100%;accent-color:var(--coral);" />
                </label>
                <label style="font-weight:800;">飛行距離：<strong id="bee-dist-lbl" style="color:var(--violet);">150 公尺</strong>
                  <input type="range" id="bee-dist" min="50" max="300" step="50" value="150" style="width:100%;accent-color:var(--violet);" />
                </label>
              </div>
              <div class="live-canvas-stage" style="height:255px;margin-top:10px;" title="點畫布讓蜜蜂跳一次 8 字舞！">
                <canvas id="bee-canvas"></canvas>
              </div>
            </div>
            <div class="console-box" id="bee-log" style="margin-top:0;">調整上方「方向」與「距離」，按「讓蜜蜂跳一次 8 字舞 ▶」，看看蜂巢同伴怎麼秒懂座標！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${slide.image ? `<div class="photo-card"><img src="${esc(slide.image)}" alt="${esc(slide.imageAlt || "")}" style="height:155px;" /></div>` : ""}
            <div class="w-card peach" style="padding:16px 20px;">
              <div class="card-h">不用 Google Maps，蜜蜂怎麼告訴同伴「哪裡有超甜花叢」？</div>
              <p>想像你在巷口發現一家超好喝的隱藏版手搖飲，但不能傳定位，你怎麼帶路？</p>
              <p style="margin-top:6px;">蜜蜂靠<strong>「8 字舞」</strong>只傳<strong>兩個數字</strong>——<strong>跳舞傾斜角度（方向）</strong> ＋ <strong>搖擺幾秒（距離）</strong>，整窩同伴就立刻飛到同一片花叢！</p>
            </div>
            <div class="w-card violet" style="padding:14px 18px;">
              <div class="card-h">把模糊的感覺，變成清楚的數字規則！</div>
              ${renderCodeStatic(`direction = 45    # 角度：方向\ndistance  = 150   # 公尺：距離\nprint("出發！往", direction, "度飛", distance, "公尺")`)}
            </div>
          </div>
        </div>`;

      const cv = $("bee-canvas");
      const drawMeadow = (phase = -1) => {
        if (!cv || !cv.isConnected) return;
        const ctx = cv.getContext("2d");
        const w = cv.clientWidth || 560;
        const h = cv.clientHeight || 255;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        ctx.clearRect(0, 0, w, h);

        // Warm sunlit meadow gradient + botanical concentric distance rings
        const bg = ctx.createRadialGradient(w * 0.25, h * 0.2, 16, w * 0.5, h * 0.55, w * 0.85);
        bg.addColorStop(0, "#fffdf4");
        bg.addColorStop(0.55, "#f7fbf4");
        bg.addColorStop(1, "#e8f7ee");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        const cx = w * 0.28, cy = h * 0.55;
        for (const rRing of [54, 108, 162]) {
          ctx.beginPath();
          ctx.arc(cx, cy, rRing, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(180, 145, 118, 0.16)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Warm golden sun reference at top-center of compass
        ctx.beginPath();
        ctx.arc(cx, 20, 11, 0, Math.PI * 2);
        ctx.fillStyle = "#fde68a";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, 20, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#f59e0b";
        ctx.fill();

        const rad = ((angleDeg - 90) * Math.PI) / 180;
        const rPx = 56 + ((distM - 50) / 250) * Math.min(w * 0.44, 175);
        const fx = Math.min(w - 44, Math.max(44, cx + Math.cos(rad) * rPx));
        const fy = Math.min(h - 38, Math.max(38, cy + Math.sin(rad) * rPx));

        // Soft glowing navigation vector
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = "rgba(244,93,72,0.42)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.restore();

        // Sculpted 7-cell Golden Honeycomb Hive
        const drawHex = (hx, hy, hr, fill, stroke) => {
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const a = (Math.PI / 3) * s - Math.PI / 6;
            const px = hx + Math.cos(a) * hr, py = hy + Math.sin(a) * hr;
            if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = fill; ctx.fill();
          ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
        };
        const hR = 13;
        const hexOffsets = [[0, 0], [0, -22], [19, -11], [19, 11], [0, 22], [-19, 11], [-19, -11]];
        hexOffsets.forEach(([ox, oy], idx) => {
          drawHex(cx + ox, cy + oy, hR, idx === 0 ? "#fcd34d" : "#fef3c7", "#d97706");
        });
        ctx.fillStyle = "#92400e";
        ctx.font = "900 14.5px 'Noto Sans TC', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("蜂巢", cx, cy + 5);

        // Lush Botanical Wildflower Bouquet
        const drawBlossom = (bx, by, sc, petCol, midCol) => {
          // Sage leaves behind flower
          ctx.save();
          ctx.translate(bx, by);
          ctx.fillStyle = "#6ee7b7";
          ctx.beginPath(); ctx.ellipse(-10 * sc, 9 * sc, 9 * sc, 4 * sc, -0.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(10 * sc, 9 * sc, 9 * sc, 4 * sc, 0.5, 0, Math.PI * 2); ctx.fill();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI * 2) / 6;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * 9 * sc, Math.sin(a) * 9 * sc, 6.2 * sc, 4.4 * sc, a, 0, Math.PI * 2);
            ctx.fillStyle = petCol;
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(0, 0, 5.2 * sc, 0, Math.PI * 2);
          ctx.fillStyle = midCol;
          ctx.fill();
          ctx.restore();
        };
        drawBlossom(fx - 13, fy + 6, 0.78, "#c4b5fd", "#fde047");
        drawBlossom(fx + 14, fy + 5, 0.82, "#fdba74", "#fef08a");
        drawBlossom(fx, fy - 4, 1.05, "#fb7185", "#fef08a");
        ctx.fillStyle = "#be123c";
        ctx.font = "800 15px 'Noto Sans TC', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`花叢 (${distM}m)`, fx, fy + 34);

        // Detailed Striped Honeybee with Translucent Wings & Antennae
        const drawBee = (bx, by, heading, scale) => {
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(heading);
          ctx.scale(scale, scale);
          // Translucent shimmering wings
          ctx.fillStyle = "rgba(224, 242, 254, 0.85)";
          ctx.strokeStyle = "rgba(125, 211, 252, 0.9)";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(-1, -8, 7.5, 4.2, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(-1, 8, 7.5, 4.2, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Golden fuzzy body
          ctx.beginPath(); ctx.ellipse(0, 0, 10, 6.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#fbbf24"; ctx.fill();
          ctx.strokeStyle = "#78350f"; ctx.lineWidth = 1.4; ctx.stroke();
          // Cute dark stripes
          ctx.strokeStyle = "#451a03"; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(-3, -5.5); ctx.lineTo(-3, 5.5); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(2, 6); ctx.stroke();
          // Antennae
          ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(9, -2); ctx.quadraticCurveTo(13, -6, 15, -5); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(9, 2); ctx.quadraticCurveTo(13, 6, 15, 5); ctx.stroke();
          ctx.restore();
        };

        // Golden Figure-8 Pollen Ribbon Trail while dancing
        if (phase >= 0 && phase <= 0.55) {
          const maxT = (phase / 0.55) * Math.PI * 2;
          ctx.beginPath();
          for (let s = 0; s <= 40; s++) {
            const st = (s / 40) * maxT;
            const lx = Math.sin(st) * 24, ly = Math.sin(st * 2) * 12;
            const rx = lx * Math.cos(rad) - ly * Math.sin(rad);
            const ry = lx * Math.sin(rad) + ly * Math.cos(rad);
            if (s === 0) ctx.moveTo(cx + rx, cy + ry); else ctx.lineTo(cx + rx, cy + ry);
          }
          ctx.strokeStyle = "rgba(245, 158, 11, 0.72)";
          ctx.lineWidth = 3;
          ctx.stroke();

          const lx = Math.sin(maxT) * 24, ly = Math.sin(maxT * 2) * 12;
          const rx = lx * Math.cos(rad) - ly * Math.sin(rad);
          const ry = lx * Math.sin(rad) + ly * Math.cos(rad);
          drawBee(cx + rx, cy + ry, rad, 1.15);
        } else if (phase > 0.55) {
          const u = Math.min(1, (phase - 0.55) / 0.45);
          const ease = 1 - Math.pow(1 - u, 3);
          for (let b = -1; b <= 1; b++) {
            const off = b * 15 * (1 - ease * 0.55);
            const bx = cx + (fx - cx) * ease - Math.sin(rad) * off;
            const by = cy + (fy - cy) * ease + Math.cos(rad) * off;
            drawBee(bx, by, rad, 1.0);
          }
        } else {
          drawBee(cx + 24, cy - 22, rad, 1.05);
        }

        ctx.fillStyle = "#5d536b";
        ctx.font = "800 14.5px 'Noto Sans TC', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`8 字舞編碼：方向 ${angleDeg}° ｜ 搖擺 ${(distM / 100).toFixed(1)} 秒`, 14, 26);
      };

      const runDance = () => {
        if (beeRaf) cancelAnimationFrame(beeRaf);
        const dur = 1100 + distM * 3;
        const t0 = performance.now();
        $("bee-log").textContent = `偵查蜂正在以 ${angleDeg}° 角度跳 8 字舞並搖擺 ${(distM / 100).toFixed(1)} 秒…`;
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          drawMeadow(p);
          if (p < 1) {
            beeRaf = requestAnimationFrame(tick);
            activeRafs.push(beeRaf);
          } else {
            $("bee-log").textContent = `[抵達花叢！] 同伴收到「角度 ${angleDeg}° ＋ 距離 ${distM} 公尺」兩組數字，一次飛到正確位置！`;
          }
        };
        beeRaf = requestAnimationFrame(tick);
        activeRafs.push(beeRaf);
      };

      $("bee-ang").addEventListener("input", (e) => { angleDeg = Number(e.target.value); $("bee-ang-lbl").textContent = `${angleDeg}°`; drawMeadow(-1); });
      $("bee-dist").addEventListener("input", (e) => { distM = Number(e.target.value); $("bee-dist-lbl").textContent = `${distM} 公尺`; drawMeadow(-1); });
      $("bee-dance-btn").addEventListener("click", runDance);
      cv.addEventListener("click", runDance);
      drawMeadow(-1);
      return;
    }

    // 46. EVERYDAY BIO STORY 2: POTTED PLANT WATERING RULES (Relatable If/Elif Storytelling!)
    if (slide.layout === "bio-story-plant") {
      let soil = "dry";
      let action = "water";

      const evaluatePlant = () => {
        if (soil === "dry" && action === "water") return { mood: "happy", title: "太棒了！葉子挺起來、還開了小花！", desc: "土乾了才補水，根部喝飽水又能透氣，植物最喜歡這種剛好的照顧節奏！", ok: true };
        if (soil === "dry" && action === "skip") return { mood: "wilted", title: "哎呀！小盆栽口渴垂頭喪氣了…", desc: "土壤已經乾巴巴還不澆水，葉子缺水失去膨壓就軟趴趴的！", ok: false };
        if (soil === "wet" && action === "water") return { mood: "drowned", title: "糟糕！水太多淹水爛根了！", desc: "多數家裡盆栽都不是渴死的，而是「土還沒乾就一直澆水」，害根部無法呼吸！", ok: false };
        if (soil === "wet" && action === "skip") return { mood: "happy", title: "忍住不澆水，救了它一命！", desc: "土壤還濕濕的時候先暫停澆水、保持通風，這正是照顧多肉和室內植物最關鍵的規則！", ok: true };
        if (soil === "ok" && action === "water") return { mood: "drowned", title: "有點太濕囉！土本來剛好，多澆反而不舒服", desc: "已經剛剛好時再灌一大杯水，盆底容易積水悶壞根系。", ok: false };
        return { mood: "happy", title: "剛剛好！今天只要給它曬曬散射光就好！", desc: "土壤濕度剛剛好、不亂加多餘的水，小盆栽開心地行光合作用！", ok: true };
      };

      const renderPlantSvg = (mood) => {
        const leafCol = mood === "happy" ? "#10b981" : mood === "wilted" ? "#eab308" : "#84cc16";
        const droop = mood === "wilted" ? 18 : mood === "drowned" ? 10 : 0;
        return `<svg viewBox="0 0 220 185" style="width:220px;height:185px;margin:0 auto;display:block;">
          <ellipse cx="110" cy="166" rx="58" ry="10" fill="rgba(120,82,52,0.12)"/>
          <polygon points="72,118 148,118 136,164 84,164" fill="#e07a5f" stroke="#b4533c" stroke-width="2.5"/>
          <rect x="66" y="106" width="88" height="14" rx="6" fill="#f08c6f" stroke="#b4533c" stroke-width="2.2"/>
          <ellipse cx="110" cy="108" rx="38" ry="5" fill="${soil === "dry" ? "#d6b892" : soil === "wet" ? "#5c4033" : "#8c6244"}"/>
          ${mood === "drowned" ? `<ellipse cx="110" cy="109" rx="34" ry="4" fill="#38bdf8" opacity="0.65"/>` : ""}
          <path d="M110 108 Q110 ${72 + droop * 0.4} 110 ${52 + droop}" stroke="#059669" stroke-width="5" stroke-linecap="round" fill="none"/>
          <path d="M110 ${84 + droop * 0.5} Q78 ${60 + droop} 64 ${76 + droop}" fill="${leafCol}" stroke="#047857" stroke-width="2"/>
          <path d="M110 ${78 + droop * 0.5} Q142 ${54 + droop} 156 ${72 + droop}" fill="${leafCol}" stroke="#047857" stroke-width="2"/>
          <path d="M110 ${58 + droop} Q88 ${28 + droop} 110 ${22 + droop} Q132 ${28 + droop} 110 ${58 + droop}" fill="${leafCol}" stroke="#047857" stroke-width="2"/>
          ${mood === "happy" ? `<circle cx="136" cy="40" r="8" fill="#fb7185"/><circle cx="136" cy="40" r="3.5" fill="#fef08a"/>` : ""}
        </svg>`;
      };

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:12px;">
            <div>
              <div class="card-h">小盆栽照護小測驗：先看土壤狀況，再做決定！</div>
              <div style="margin-top:8px;font-weight:800;color:var(--muted);">1. 摸摸看今天的土壤：</div>
              <div class="pill-bar" id="pl-soil-bar" style="margin-top:5px;">
                <button type="button" class="pill-btn active" data-ps="dry">土壤乾巴巴</button>
                <button type="button" class="pill-btn" data-ps="ok">濕度剛剛好</button>
                <button type="button" class="pill-btn" data-ps="wet">還濕答答的</button>
              </div>
              <div style="margin-top:8px;font-weight:800;color:var(--muted);">2. 你的照顧動作：</div>
              <div class="pill-bar" id="pl-act-bar" style="margin-top:5px;">
                <button type="button" class="pill-btn active" data-pa="water">澆一大杯水</button>
                <button type="button" class="pill-btn" data-pa="skip">先不澆水、通風曬太陽</button>
              </div>
              <div class="btn-row" style="margin-top:8px;">
                <button type="button" class="btn btn-primary" id="pl-run-btn">過 1 天看看小盆栽 ▶</button>
              </div>
            </div>
            <div class="visual-stage" id="pl-stage" style="min-height:190px;"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="w-card mint" id="pl-result-card" style="padding:16px 20px;"></div>
            <div class="w-card violet" style="padding:16px 20px;flex:1;">
              <div class="card-h">你看！照顧盆栽的直覺，就是電腦裡的「條件規則」</div>
              ${renderCodeStatic(`if soil == "乾巴巴":\n    print("立刻澆水！")\nelif soil == "濕答答":\n    print("忍住別澆，會爛根！")\nelse:\n    print("剛剛好，給它曬曬太陽就好！")`)}
              <p style="margin-top:8px;">到了 Lesson 3，我們就會親手把這段「盆栽照護助手」敲出來跑，還能加上溫度與陽光條件喔！</p>
            </div>
          </div>
        </div>`;

      const drawPlant = (animate = false) => {
        const res = evaluatePlant();
        const st = $("pl-stage");
        st.innerHTML = `<div class="${animate ? (res.ok ? "panel-pop" : "anim-shake-err") : ""}" style="width:100%;text-align:center;">${renderPlantSvg(res.mood)}</div>`;
        const rc = $("pl-result-card");
        rc.className = `w-card ${res.ok ? "mint" : "peach"}${animate ? " panel-pop" : ""}`;
        rc.innerHTML = `<div class="card-h" style="color:${res.ok ? "#047857" : "#c93326"};">${esc(res.title)}</div><p style="margin:4px 0 0;">${esc(res.desc)}</p>`;
      };

      body.querySelectorAll("#pl-soil-bar .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          soil = b.dataset.ps;
          body.querySelectorAll("#pl-soil-bar .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          drawPlant(true);
        }),
      );
      body.querySelectorAll("#pl-act-bar .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          action = b.dataset.pa;
          body.querySelectorAll("#pl-act-bar .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          drawPlant(true);
        }),
      );
      $("pl-run-btn").addEventListener("click", () => {
        const res = evaluatePlant();
        drawPlant(true);
        if (res.ok) fireConfetti();
      });
      drawPlant(false);
      return;
    }

    // 47. EVERYDAY BIO STORY 3: IMMUNE CHECKPOINT & ALLERGY SNEEZE (Relatable Threshold Story!)
    if (slide.layout === "bio-story-immune") {
      let level = "just_right";
      let visitor = "pollen";
      let litPos = -1;

      const VIS = {
        self: { label: "自己人細胞", desc: "身體正常細胞" },
        pollen: { label: "無害花粉", desc: "春天飄進鼻子的花粉" },
        virus: { label: "感冒病毒", desc: "想闖進來的壞病毒" },
      };
      const evalGate = () => {
        if (visitor === "self") return { blocked: false, ok: true, msg: "檢查通行證吻合！門禁立刻放行自己人細胞。" };
        if (visitor === "virus") {
          if (level === "loose") return { blocked: false, ok: false, msg: "[門禁太鬆！] 感冒病毒大搖大擺溜進來了——明天準備喉嚨痛加發燒！" };
          return { blocked: true, ok: true, msg: "[精準攔截！] 白血球一秒識破感冒病毒並擋在門外（打疫苗就是先給門禁看過它的通緝照片！）。" };
        }
        // pollen
        if (level === "strict") return { blocked: true, ok: false, msg: "[門禁設太嚴格 → 過敏大爆發！] 只是無害花粉卻拉響最高警報，害你連打 10 個噴嚏、眼睛超癢！" };
        return { blocked: false, ok: true, msg: "[聰明判斷！] 確認花粉只是無害路人，平安放過、不會害你過敏流鼻水。" };
      };

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:12px;">
            <div>
              <div style="font-weight:800;color:var(--muted);">1. 設定身體免疫門禁的「嚴格程度」：</div>
              <div class="pill-bar" id="im-lvl-bar" style="margin-top:5px;">
                <button type="button" class="pill-btn" data-il="loose">太鬆（誰都放行）</button>
                <button type="button" class="pill-btn active" data-il="just_right">剛剛好（精準辨識）</button>
                <button type="button" class="pill-btn" data-il="strict">太嚴格（過度敏感）</button>
              </div>
              <div style="margin-top:10px;font-weight:800;color:var(--muted);">2. 派一位訪客走到門禁前：</div>
              <div class="pill-bar" id="im-vis-bar" style="margin-top:5px;">
                <button type="button" class="pill-btn active" data-iv="pollen">無害花粉</button>
                <button type="button" class="pill-btn" data-iv="virus">感冒病毒</button>
                <button type="button" class="pill-btn" data-iv="self">自己人細胞</button>
              </div>
              <div class="btn-row" style="margin-top:10px;">
                <button type="button" class="btn btn-primary" id="im-run-btn">通過免疫門禁測試 ▶</button>
              </div>
              <div class="pipe-wrap" style="margin-top:10px;">
                <div class="pipe-track" id="im-track" style="grid-template-columns:1fr auto 1fr auto 1fr;"></div>
                <div class="pipe-orb" id="im-orb"></div>
              </div>
            </div>
            <div class="console-box" id="im-log" style="margin-top:0;">試試把門禁調成「太嚴格」再送進「無害花粉」，看看過敏到底是怎麼發生的！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="w-card peach" style="padding:18px 20px;">
              <div class="card-h">為什麼有人春天聞到花粉就狂打噴嚏？</div>
              <p>我們的免疫系統就像 24 小時全年無休的「智慧門禁」，每天都要快速判斷：<strong>眼前這個東西，是自己人、無害路人，還是危險病毒？</strong></p>
              <p style="margin-top:8px;">規則設太鬆會感冒生病；規則設太嚴格就會把無害花粉當成大敵（過敏）！而「打疫苗」就像先幫門禁系統更新最新黑名單，下次真病毒來就能一秒認出來。</p>
            </div>
            <div class="w-card sky" style="padding:16px 20px;">
              <div class="card-h">跟設計軟體防呆、AI 過濾器一模一樣！</div>
              <p style="margin:0;">設計垃圾信過濾器或網站防呆時，也永遠在找那個「剛剛好」的界線——既要擋下壞東西，又不能把好人的正常資料誤殺！</p>
            </div>
          </div>
        </div>`;

      const drawIM = () => {
        const res = evalGate();
        const v = VIS[visitor];
        $("im-track").innerHTML = `
          <div class="pipe-node ${litPos === 0 ? "lit" : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--coral);">訪客抵達</div>
            <div style="font-weight:900;font-size:calc(17.5px * var(--fs-scale));margin-top:4px;">${esc(v.label)}</div>
          </div>
          <div class="pipe-arrow ${litPos >= 1 ? "lit" : ""}">→</div>
          <div class="pipe-node ${litPos === 1 ? "lit" : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--violet);">白血球門禁</div>
            <div style="font-weight:900;font-size:calc(16.5px * var(--fs-scale));margin-top:4px;">${level === "loose" ? "太鬆" : level === "strict" ? "太嚴格" : "剛剛好"}</div>
          </div>
          <div class="pipe-arrow ${litPos >= 2 ? "lit" : ""}">→</div>
          <div class="pipe-node ${litPos === 2 ? (res.ok ? "lit-mint" : "lit-err") : ""}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:${res.ok ? "var(--mint)" : "var(--coral)"};">身體反應</div>
            <div style="font-weight:900;font-size:calc(16.5px * var(--fs-scale));margin-top:4px;color:${res.ok ? "#047857" : "#b91c1c"};">${res.ok ? (res.blocked ? "安全擋下!" : "和平通過") : (visitor === "pollen" ? "過敏噴嚏!" : "感冒中標!")}</div>
          </div>`;
      };

      const fireIM = () => {
        const res = evalGate();
        const orb = $("im-orb");
        const stops = ["16%", "50%", "84%"];
        litPos = 0; drawIM();
        if (orb) { orb.className = "pipe-orb show"; orb.style.left = stops[0]; }
        let st = 0;
        const t = setInterval(() => {
          st += 1;
          if (st > 2) {
            clearInterval(t);
            if (orb) setTimeout(() => orb.classList.remove("show"), 280);
            return;
          }
          litPos = st; drawIM();
          if (orb) { orb.className = `pipe-orb show${st === 2 ? (res.ok ? " ok" : " err") : ""}`; orb.style.left = stops[st]; }
          if (st === 2) {
            const con = $("im-log");
            con.classList.toggle("has-error", !res.ok);
            con.textContent = res.msg;
            con.classList.remove("panel-pop"); void con.offsetWidth; con.classList.add("panel-pop");
          }
        }, 350);
        activeIntervals.push(t);
      };

      body.querySelectorAll("#im-lvl-bar .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          level = b.dataset.il;
          body.querySelectorAll("#im-lvl-bar .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          fireIM();
        }),
      );
      body.querySelectorAll("#im-vis-bar .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          visitor = b.dataset.iv;
          body.querySelectorAll("#im-vis-bar .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          fireIM();
        }),
      );
      $("im-run-btn").addEventListener("click", fireIM);
      drawIM();
      return;
    }

    // 48. EVERYDAY ECONOMICS & FINANCE STORY: LATTE FACTOR × COMPOUND INTEREST SNOWBALL!
    if (slide.layout === "econ-story-coffee") {
      let dailySave = 70;
      let ratePct = 7;
      let years = 20;

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:12px;">
            <div>
              <div class="card-h">手搖飲變大錢？拉動拉桿，看看複利雪球怎麼滾！</div>
              <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;">
                <label style="font-weight:800;">每天少花（1 杯手搖飲／咖啡）：<strong id="ec-day-lbl" style="color:var(--coral);">70 元</strong>（一年省 <span id="ec-yr-lbl">25,550</span> 元）
                  <input type="range" id="ec-day" min="30" max="150" step="10" value="70" style="width:100%;accent-color:var(--coral);" />
                </label>
                <label style="font-weight:800;">年報酬率（0% 放抽屜 / 2% 定存 / 7% 大盤指數）：<strong id="ec-rate-lbl" style="color:var(--violet);">7%</strong>
                  <input type="range" id="ec-rate" min="0" max="10" step="1" value="7" style="width:100%;accent-color:var(--violet);" />
                </label>
                <label style="font-weight:800;">持續累積年數：<strong id="ec-yrs-lbl" style="color:var(--mint);">20 年</strong>
                  <input type="range" id="ec-yrs" min="5" max="35" step="5" value="20" style="width:100%;accent-color:var(--mint);" />
                </label>
              </div>
              <div class="btn-row" style="margin-top:10px;">
                <button type="button" class="btn btn-primary" id="ec-calc-btn">滾一次複利雪球 ▶</button>
                <button type="button" class="btn btn-sm" data-ecp="0">放抽屜 (0%)</button>
                <button type="button" class="btn btn-sm" data-ecp="2">銀行定存 (2%)</button>
                <button type="button" class="btn btn-sm btn-mint" data-ecp="7">長期投資 (7%)</button>
              </div>
            </div>
            <div class="visual-stage" id="ec-chart" style="min-height:175px;"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="w-card peach" style="padding:18px 20px;">
              <div class="card-h">經濟學裡超有名的「拿鐵因子 × 複利效應」</div>
              <p>每天 70 元手搖飲看起來沒什麼感覺——因為人腦習慣用<strong>「加法」</strong>估計，覺得 20 年大概就 50 萬左右。</p>
              <p style="margin-top:8px;">但如果是<strong>「錢滾錢的複利（每年連本帶利一起乘上報酬率）」</strong>，20 年後竟然會滾破 <strong>100 萬元</strong>，其中一半以上是時間幫你多賺的！</p>
            </div>
            <div class="w-card violet" style="padding:16px 20px;flex:1;">
              <div class="card-h">只要 4 行 Python 迴圈，就能算完銀行理財專員的試算表！</div>
              <div id="ec-code"></div>
              <p style="margin-top:8px;">等一下到 Lesson 4，你就能親手改寫這 4 行程式，甚至加上「每年通貨膨脹 2%」來算真實購買力！</p>
            </div>
          </div>
        </div>`;

      const drawEcon = (animate = false) => {
        const annual = dailySave * 365;
        const principal = annual * years;
        let total = 0;
        const r = ratePct / 100;
        for (let y = 0; y < years; y++) total = (total + annual) * (1 + r);
        total = Math.round(total);
        const interest = Math.max(0, total - principal);
        const maxRef = Math.max(total, 1);

        $("ec-day-lbl").textContent = `${dailySave} 元`;
        $("ec-yr-lbl").textContent = annual.toLocaleString();
        $("ec-rate-lbl").textContent = `${ratePct}%`;
        $("ec-yrs-lbl").textContent = `${years} 年`;
        $("ec-code").innerHTML = renderCodeStatic(`money = 0\nfor year in range(${years}):\n    money = (money + ${annual}) * ${(1 + r).toFixed(2)}\nprint("最終總額：", round(money), "元")`);

        const ch = $("ec-chart");
        ch.innerHTML = `<div style="width:100%;" class="${animate ? "panel-pop" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;flex-wrap:wrap;gap:8px;">
            <strong style="font-size:calc(16.5px * var(--fs-scale));">${years} 年後總金額：</strong>
            <strong style="font-size:calc(26px * var(--fs-scale));font-family:var(--font-display);color:var(--coral);">$${total.toLocaleString()} 元</strong>
          </div>
          ${renderBarsHTML("自己存的本金 vs 複利多滾出來的錢", [
            { label: "自己存進去的本金", val: Math.round(principal / 10000), unit: " 萬元", pct: Math.round((principal / maxRef) * 100) },
            { label: "複利幫你多滾出來的錢", val: Math.round(interest / 10000), unit: " 萬元", pct: Math.max(2, Math.round((interest / maxRef) * 100)) },
            { label: "總計滾出的雪球", val: Math.round(total / 10000), unit: " 萬元", pct: 100 },
          ])}
        </div>`;
      };

      $("ec-day").addEventListener("input", (e) => { dailySave = Number(e.target.value); drawEcon(false); });
      $("ec-rate").addEventListener("input", (e) => { ratePct = Number(e.target.value); drawEcon(false); });
      $("ec-yrs").addEventListener("input", (e) => { years = Number(e.target.value); drawEcon(false); });
      $("ec-calc-btn").addEventListener("click", () => { drawEcon(true); if (ratePct >= 5) fireConfetti(); });
      body.querySelectorAll("[data-ecp]").forEach((b) =>
        b.addEventListener("click", () => {
          ratePct = Number(b.dataset.ecp);
          $("ec-rate").value = String(ratePct);
          drawEcon(true);
        }),
      );
      drawEcon(false);
      return;
    }

    // 49. AI DISCUSSION + LIVE PYTHON CODE COLLABORATION WORKBENCH (End-of-Lesson Practice!)
    if (slide.layout === "ai-code-collab") {
      const c = slide.collab;
      if (!c) return;
      const rec = state.labs[c.id] || {};
      const passed = Boolean(rec.passed);

      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card peach" style="padding:14px 16px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="card-h" style="margin:0;">${esc(c.missionTitle || "生活實作 × AI 討論任務")}</div>
                <span class="role-chip ${passed ? "handout" : "student"}" id="ac-badge">${passed ? "已親手實跑完成" : "等你改程式實跑"}</span>
              </div>
              <p style="margin:6px 0 0;">${c.mission}</p>
            </div>
            <div class="w-card violet" style="padding:14px 16px;gap:8px;">
              <div class="card-h" style="margin:0;">步驟 1 · 跟 AI（或老師同學）聊聊這兩個生活問題！</div>
              ${(c.prompts || []).map((pr, i) => `
                <div style="padding:10px 12px;border-radius:11px;background:#fff;border:1.5px solid var(--line-strong);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <strong style="color:var(--violet);">${esc(pr.title)}</strong>
                    <button type="button" class="btn btn-sm" data-ac-copy="${i}">複製問 AI</button>
                  </div>
                  <p style="margin:4px 0 0;font-size:calc(15px * var(--fs-scale));">${esc(pr.text)}</p>
                  ${pr.talkTip ? `<details style="margin-top:5px;"><summary style="cursor:pointer;font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--mint);">點這裡看討論切入點／AI 常見回應</summary><p style="margin:4px 0 0;font-size:calc(15px * var(--fs-scale));color:var(--ink-secondary);">${esc(pr.talkTip)}</p></details>` : ""}
                </div>`).join("")}
            </div>
            ${c.qa ? `<div id="ac-qa" style="flex:1;"></div>` : ""}
          </div>
          <div style="display:flex;flex-direction:column;">
            <div style="font-weight:900;color:var(--ink);margin-bottom:6px;">步驟 2 · 把討論完的想法，親手改進右邊程式碼並實跑！</div>
            <textarea class="code-input" id="ac-cm-ta"></textarea>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="ac-run-btn">執行我的程式 ▶</button>
              <button type="button" class="btn btn-sm" id="ac-reset-btn">還原起始碼</button>
              ${c.improvedCode ? `<button type="button" class="btn btn-sm btn-mint" id="ac-imp-btn">偷看討論後改良版</button>` : ""}
            </div>
            <div class="console-box" id="ac-console" style="min-height:115px;">先直接按「執行我的程式 ▶」看看目前效果，再依照左側跟 AI 的討論試著改幾行！</div>
          </div>
        </div>`;

      body.querySelectorAll("[data-ac-copy]").forEach((b) =>
        b.addEventListener("click", () => {
          const txt = c.prompts[Number(b.dataset.acCopy)].text;
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
          showToast("已複製提問！可以直接貼去跟 AI 聊，再把點子改進右邊程式！");
        }),
      );
      if (c.qa) mountQABlock($("ac-qa"), c.qa, uid);

      const ed = mountCodeMirror($("ac-cm-ta"), rec.code || c.starter || "", (val) => {
        state.labs[c.id] = { ...(state.labs[c.id] || {}), unitId: uid, title: c.title || c.missionTitle, code: val, updatedAt: Date.now() };
        persistState(false);
      });
      $("ac-reset-btn").addEventListener("click", () => ed.set(c.starter || ""));
      if ($("ac-imp-btn") && c.improvedCode) {
        $("ac-imp-btn").addEventListener("click", () => {
          ed.set(c.improvedCode);
          showToast("已載入改良示範版！按下「執行我的程式 ▶」看看差別！");
        });
      }
      $("ac-run-btn").addEventListener("click", async () => {
        const btn = $("ac-run-btn");
        const con = $("ac-console");
        const code = ed.get();
        btn.disabled = true; btn.textContent = "執行中…";
        con.classList.remove("has-error");
        try {
          const usePrompt = $("mc-use-prompt") && $("mc-use-prompt").checked;
          const presetInputs = usePrompt
            ? []
            : Array.from(body.querySelectorAll(".mc-in-val")).map((el) => el.value);
          const res = await runPythonScript(code, presetInputs);
          if (res.error) {
            con.classList.add("has-error");
            con.textContent = friendlyPyError(res.error);
            recordLab(c.id, uid, c.title || c.missionTitle, code, false);
          } else {
            const outText = res.stdout.trim();
            const ok = outText.length > 0;
            con.textContent = (outText ? `程式輸出結果：\n${outText}\n\n` : "（執行成功，加上 print() 就能印出結果！）\n\n") + (ok ? "[太棒了！] 已成功實跑並同步進雲端紀錄！" : "");
            recordLab(c.id, uid, c.title || c.missionTitle, code, ok);
            if (ok) {
              $("ac-badge").className = "role-chip handout";
              $("ac-badge").textContent = "已親手實跑完成";
            }
          }
        } catch (err) {
          con.classList.add("has-error");
          con.textContent = err.message;
        } finally {
          btn.disabled = false; btn.textContent = "執行我的程式 ▶";
        }
      });
      return;
    }

    // 50. AI VERIFICATION WORKSHOP: WHY VERIFY A 99%-ACCURATE AI & HOW TO DO IT IN 4 STEPS!
    if (slide.layout === "ai-verify-lab") {
      let fixed = false;
      const testStates = [null, null, null, null]; // null | "pass" | "fail"
      const TESTS = [
        {
          step: "第 1 招 · 黃金小測資對帳",
          btn: "1. 丟手算標準題 (1000 元 / 2 人)",
          run: () => ({
            ok: true,
            msg: "[PASS] 輸出：每人 500 元（完全正確！這也是為什麼我們最容易放下戒心，以為 AI 寫對了！）",
          }),
        },
        {
          step: "第 2 招 · 守恆反算驗算",
          btn: "2. 丟除不盡測試 (1000 元 / 3 人)",
          run: (isFix) =>
            isFix
              ? { ok: true, msg: "[PASS] 輸出：每人 333 元、零頭 1 元 → 守恆反算 333×3 + 1 == 1000（一毛不差！）" }
              : { ok: false, msg: "[抓包！規格與帳目漏洞] AI 程式跑得很順零紅字，印出「每人 333 元」——但反算 333 × 3 = 999 元，憑空蒸發 1 元！" },
        },
        {
          step: "第 3 招 · 邊界極端球測試",
          btn: "3. 丟極端輸入 (0 人或負數金額)",
          run: (isFix) =>
            isFix
              ? { ok: true, msg: "[PASS] 守門員防呆攔截成功！友善提示「人數與金額必須大於 0」，系統穩穩不當機！" }
              : { ok: false, msg: "[抓包！邊界崩潰] 輸入 0 人直接 ZeroDivisionError 當機；輸入 -600 元竟然算成每人發 -200 元！" },
        },
        {
          step: "第 4 招 · 寫下 assert 自動驗收鎖",
          btn: "4. 跑一次 assert 自動驗收全檢",
          run: (isFix) =>
            isFix
              ? { ok: true, msg: "[4/4 全數綠燈！] 以後不管再請 AI 改幾次排版或功能，按一下 assert 就能 0.01 秒自動把關不改壞！" }
              : { ok: false, msg: "[assert 紅燈攔截！] AssertionError：333 * 3 != 1000！不用自己當人肉編譯器，自動測試一秒抓出沉默錯帳！" },
        },
      ];

      const CODE_BUGGY = `# 現代 AI 常見回覆：語法 100% 正確、跑起來超順，卻藏著規格與邊界漏洞！
def split_bill(total, people):
    per_person = total // people
    return f"每人應付 {per_person} 元"`;

      const CODE_FIXED = `# 經過「4 招驗證」補強後的可靠版本（含防呆 ＋ 零頭 ＋ 自動驗收！）
def split_bill(total, people):
    if total <= 0 or people <= 0:
        return "ERROR: 金額與人數必須大於 0"
    per_person = total // people
    rem = total % people
    assert per_person * people + rem == total   # 守恆自動驗收鎖！
    return f"每人 {per_person} 元（零頭 {rem} 元）"`;

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <span class="role-chip ${fixed ? "handout" : "student"}" id="av-mode-chip">目前受測：AI 剛寫完的「零語法錯誤」初版</span>
                <button type="button" class="btn btn-sm btn-mint" id="av-fix-btn">套用驗證補強版再重測 ▶</button>
              </div>
              <div id="av-code-box"></div>
              <div style="margin-top:10px;font-weight:800;color:var(--muted);">依序點這 4 顆驗證測試球，親眼看「沒報錯的 AI」怎麼被抓包：</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;" id="av-btns"></div>
            </div>
            <div class="console-box" id="av-log" style="margin-top:0;">先按「1. 丟手算標準題」→ 再按「2. 丟除不盡測試」，體會為什麼 99% 正確還是需要驗證！</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card peach" style="padding:15px 18px;">
              <div class="card-h">如果 AI 已經很少給錯答案，我還需要驗證嗎？</div>
              <p><strong>要！而且越常對，越容易中招：</strong><br />
              1. <strong>不是「語法錯」，而是「它猜的規則跟你想要的不一樣」</strong>（例：滿千折百含不含 1000？零頭誰出？程式完全不報錯，卻悄悄算錯錢！）。<br />
              2. <strong>99% 準確率陷阱</strong>：就像自動駕駛 99 次都很穩，人類一旦放空，剩下那 1% 的邊界出事代價最大。<br />
              3. <strong>交出去的結果是由你負責</strong>，AI 不會替你賠錢或背書。</p>
            </div>
            <div class="w-card violet" style="padding:15px 18px;">
              <div class="card-h">具體怎麼驗？（不用逐行死盯！實戰 4 招）</div>
              <p style="margin:0;">
                <strong>① 黃金小測資</strong>：先丟 1 筆你手算就知道答案的小例子對帳。<br />
                <strong>② 守恆／反算檢查</strong>：只驗結果合不合理（每人×人數＋零頭 == 總額？）；文字題則請第二個 AI 扮演反方挑毛病、要求查來源。<br />
                <strong>③ 丟 3 顆邊界球</strong>：剛好達標、歸零、負數或打錯字。<br />
                <strong>④ 自動驗收鎖</strong>：把規則寫成 <code>assert</code>，讓電腦 0.01 秒幫你把關！
              </p>
            </div>
            ${slide.qa ? `<div id="av-qa" style="flex:1;"></div>` : ""}
          </div>
        </div>`;

      const drawAV = () => {
        $("av-mode-chip").className = `role-chip ${fixed ? "handout" : "student"}`;
        $("av-mode-chip").textContent = fixed ? "目前受測：加上防呆與守恆鎖的補強版" : "目前受測：AI 剛寫完的「零語法錯誤」初版";
        $("av-fix-btn").textContent = fixed ? "切回 AI 初版再抓一次" : "套用驗證補強版再重測 ▶";
        $("av-code-box").innerHTML = renderCodeStatic(fixed ? CODE_FIXED : CODE_BUGGY);
        $("av-btns").innerHTML = TESTS.map((t, i) => {
          const st = testStates[i];
          const cls = st === "pass" ? "btn-mint" : st === "fail" ? "btn-primary" : "";
          const badge = st === "pass" ? " [PASS]" : st === "fail" ? " [抓包!]" : "";
          return `<button type="button" class="btn btn-sm ${cls}" data-avi="${i}" style="justify-content:flex-start;text-align:left;">${esc(t.btn)}${badge}</button>`;
        }).join("");
        $("av-btns").querySelectorAll("[data-avi]").forEach((b) =>
          b.addEventListener("click", () => {
            const idx = Number(b.dataset.avi);
            const res = TESTS[idx].run(fixed);
            testStates[idx] = res.ok ? "pass" : "fail";
            drawAV();
            const con = $("av-log");
            con.classList.toggle("has-error", !res.ok);
            con.textContent = `${TESTS[idx].step}：\n${res.msg}`;
            con.classList.remove("panel-pop", "anim-shake-err");
            void con.offsetWidth;
            con.classList.add(res.ok ? "panel-pop" : "anim-shake-err");
            if (fixed && testStates.every((x) => x === "pass")) fireConfetti();
          }),
        );
      };

      $("av-fix-btn").addEventListener("click", () => {
        fixed = !fixed;
        testStates.fill(null);
        drawAV();
        const con = $("av-log");
        con.classList.remove("has-error");
        con.textContent = fixed
          ? "已切換為補強版！重新點擊上方 4 顆驗證球，看看是不是 4 關全數綠燈 PASS！"
          : "已切回 AI 初版！試試點 2、3、4 顆球把沉默漏洞抓出來！";
      });
      drawAV();
      if (slide.qa) mountQABlock($("av-qa"), slide.qa, uid);
      return;
    }

    // 50. PLAYABLE CREATOR SHOWCASE ARCADE (Lesson 1 Motivation Booster: Reflex / Gravity Sparks / Spin Wheel)
    if (slide.layout === "wow-arcade") {
      let tab = "reflex";
      let rxTimer = null;

      body.innerHTML = `
        <div class="pill-bar" id="wa-tabs">
          <button type="button" class="pill-btn active" data-wa="reflex">試玩 1 · 極限反應力雷達</button>
          <button type="button" class="pill-btn" data-wa="sparks">試玩 2 · 物理粒子煙火畫布</button>
          <button type="button" class="pill-btn" data-wa="wheel">試玩 3 · 今天吃什麼命運輪盤</button>
        </div>
        <div id="wa-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const clearRxTimer = () => {
        if (rxTimer) { clearTimeout(rxTimer); rxTimer = null; }
      };

      const playTick = (freq = 640, dur = 0.032) => {
        try {
          const AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return;
          if (!global._telearnTickCtx) global._telearnTickCtx = new AC();
          const ctx = global._telearnTickCtx;
          if (ctx.state === "suspended") ctx.resume().catch(() => {});
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + dur);
        } catch {}
      };

      // --- Tab 1: Reaction Reflex Lab ---
      const rxRecords = [];
      const mountReflex = () => {
        clearRxTimer();
        let rxState = "idle"; // idle | waiting | go | early | done
        let goAt = 0;
        let lastMs = null;

        $("wa-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="justify-content:space-between;gap:12px;">
              <div class="rx-pad" id="wa-rx-pad">
                <div style="font-size:calc(15px * var(--fs-scale));font-weight:900;letter-spacing:0.06em;opacity:0.75;" id="wa-rx-kicker">REACTION REFLEX LAB</div>
                <div class="rx-big" id="wa-rx-title">點我開始測反應</div>
                <div style="font-size:calc(16.5px * var(--fs-scale));font-weight:700;" id="wa-rx-sub">畫面變成翠綠色時，以最快速度點下去！（千萬別偷跑！）</div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div id="wa-rx-hist" style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--ink-secondary);">尚無紀錄：來測 3 次，看看你能不能打破 240 ms！</div>
                <button type="button" class="btn btn-sm" id="wa-rx-clear">清空紀錄</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="w-card violet">
                <div class="card-h">這麼好玩的小遊戲，背後其實只靠這 5 條規則！</div>
                ${renderCodeStatic(`state = "waiting"
delay = random.uniform(1.2, 3.0)   # 隨機等 1.2~3 秒
if clicked_before_green:           # 偷跑防呆！
    show("偷跑抓包！不算成績！")
else:
    reaction_ms = now() - green_at # 結束時間減開始時間`)}
              </div>
              <div class="w-card mint">
                <div class="card-h">冷知識 × 程式思維</div>
                <p style="margin:0;">人類眼睛看到變綠 → 視覺訊號傳進大腦 → 手指肌肉按下去，生理極限大約落在 <strong>150–250 毫秒（ms）</strong>！只要懂<strong>狀態變數、亂數與防呆條件</strong>，你也能幫全班做一個反應力擂台！</p>
              </div>
            </div>
          </div>`;

        const pad = $("wa-rx-pad");
        const syncRxUI = (kicker, title, sub, cls = "") => {
          pad.className = `rx-pad ${cls}`.trim();
          $("wa-rx-kicker").textContent = kicker;
          $("wa-rx-title").textContent = title;
          $("wa-rx-sub").textContent = sub;
          if (rxRecords.length) {
            const best = Math.min(...rxRecords);
            $("wa-rx-hist").innerHTML = `最佳紀錄：<strong style="color:var(--mint);">${best} ms</strong> ｜ 最近紀錄：${rxRecords.slice(-5).map((v) => `<code>${v}ms</code>`).join(" ")}`;
          } else {
            $("wa-rx-hist").textContent = "尚無紀錄：來測 3 次，看看你能不能打破 240 ms！";
          }
        };

        pad.addEventListener("click", () => {
          if (rxState === "idle" || rxState === "done" || rxState === "early") {
            rxState = "waiting";
            syncRxUI("READY...", "盯緊螢幕，等變綠！", "隨機倒數中……太早點會被防呆規則抓包喔！", "is-waiting");
            const waitMs = 1200 + Math.random() * 1900;
            clearRxTimer();
            rxTimer = setTimeout(() => {
              if (!body.isConnected || rxState !== "waiting") return;
              rxState = "go";
              goAt = performance.now();
              playTick(880, 0.05);
              syncRxUI("GO!!", "現在立刻點擊！", "快點下去！計時進行中……", "is-go");
            }, waitMs);
          } else if (rxState === "waiting") {
            clearRxTimer();
            rxState = "early";
            playTick(220, 0.09);
            syncRxUI("ANTI-CHEAT TRIGGERED", "偷跑抓包！", "還沒變綠就按下去了——這就是 if 偷跑防呆！點我重新挑戰", "is-early anim-shake-err");
          } else if (rxState === "go") {
            lastMs = Math.max(1, Math.round(performance.now() - goAt));
            rxRecords.push(lastMs);
            rxState = "done";
            const tier =
              lastMs <= 210 ? "電競選手級神速神經！"
                : lastMs <= 265 ? "獵豹級超快反射神經！"
                  : lastMs <= 340 ? "穩定敏銳的日常反應！"
                    : "悠哉散步模式，再測一次破紀錄！";
            playTick(1040, 0.06);
            if (lastMs <= 265) fireConfetti();
            syncRxUI("RESULT · 點擊再玩一次", `${lastMs} ms`, tier, "is-done panel-pop");
          }
        });

        $("wa-rx-clear").addEventListener("click", () => {
          rxRecords.length = 0;
          clearRxTimer();
          rxState = "idle";
          syncRxUI("REACTION REFLEX LAB", "點我開始測反應", "畫面變成翠綠色時，以最快速度點下去！（千萬別偷跑！）", "");
        });
      };

      // --- Tab 2: Interactive Gravity Sparks Canvas (100% Calm at Rest!) ---
      const mountSparks = () => {
        clearRxTimer();
        let gravity = 0.38;
        let bounce = 0.78;
        let particles = [];
        let animRunning = false;
        let totalClicks = 0;
        const COLORS = ["#f45d48", "#fbbf24", "#38bdf8", "#a78bfa", "#34d399", "#fb7185"];

        $("wa-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:calc(15.8px * var(--fs-scale));">點擊下方星空畫布任一處，發射物理粒子煙火！</strong>
                <div class="btn-row" style="margin:0;">
                  <button type="button" class="btn btn-sm" data-sp-pre="earth">地球重力</button>
                  <button type="button" class="btn btn-sm" data-sp-pre="space">太空零重力</button>
                  <button type="button" class="btn btn-sm" data-sp-pre="super">超級彈力球</button>
                  <button type="button" class="btn btn-sm" id="wa-sp-clear">清除</button>
                </div>
              </div>
              <canvas id="wa-sp-canvas" width="640" height="320" style="width:100%;aspect-ratio:2/1;height:auto;border-radius:16px;background:linear-gradient(160deg,#18152b,#252044);cursor:crosshair;display:block;"></canvas>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <label style="font-size:calc(15px * var(--fs-scale));font-weight:800;display:flex;flex-direction:column;gap:4px;">
                  <span>重力 GRAVITY：<strong id="wa-g-val" style="color:var(--coral);">${gravity.toFixed(2)}</strong></span>
                  <input type="range" id="wa-g-slider" min="0" max="0.85" step="0.05" value="${gravity}" />
                </label>
                <label style="font-size:calc(15px * var(--fs-scale));font-weight:800;display:flex;flex-direction:column;gap:4px;">
                  <span>彈性 BOUNCE：<strong id="wa-b-val" style="color:var(--violet);">${bounce.toFixed(2)}</strong></span>
                  <input type="range" id="wa-b-slider" min="0.2" max="0.95" step="0.05" value="${bounce}" />
                </label>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="w-card sky">
                <div class="card-h">只改 2 個變數，就改變整個宇宙的物理法則！</div>
                <div id="wa-sp-code"></div>
              </div>
              <div class="w-card peach">
                <div class="card-h">試試看這 2 個酷實驗</div>
                <p style="margin:0;">1. 按<strong>「太空零重力」</strong>（<code>GRAVITY = 0.00</code>），再點畫布看粒子朝四面八方無重力飄散並反彈牆壁！<br />2. 按<strong>「超級彈力球」</strong>（<code>BOUNCE = 0.95</code>），看煙火落地後像彈力球一樣瘋狂彈跳！所有遊戲物理引擎的起點都在這裡！</p>
              </div>
            </div>
          </div>`;

        const canvas = $("wa-sp-canvas");
        const ctx = canvas.getContext("2d");

        const syncSpCode = () => {
          $("wa-g-val").textContent = gravity.toFixed(2);
          $("wa-b-val").textContent = bounce.toFixed(2);
          $("wa-g-slider").value = gravity;
          $("wa-b-slider").value = bounce;
          $("wa-sp-code").innerHTML = renderCodeStatic(`GRAVITY = ${gravity.toFixed(2)}   # 每一幀往下拉的速度
BOUNCE  = ${bounce.toFixed(2)}   # 撞地板反彈保留的能量

# 每顆粒子在迴圈裡的 4 行物理公式：
vy = vy + GRAVITY
x, y = x + vx, y + vy
if y > FLOOR:
    vy = -vy * BOUNCE   # 撞地板反向彈起！`);
        };

        const drawRestFrame = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          // subtle grid dots
          ctx.fillStyle = "rgba(255,255,255,0.09)";
          for (let gx = 30; gx < canvas.width; gx += 45) {
            for (let gy = 30; gy < canvas.height - 20; gy += 45) {
              ctx.beginPath();
              ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          // floor line
          ctx.strokeStyle = "rgba(167,139,250,0.4)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(16, canvas.height - 14);
          ctx.lineTo(canvas.width - 16, canvas.height - 14);
          ctx.stroke();

          if (particles.length === 0) {
            ctx.fillStyle = "rgba(248,250,252,0.82)";
            ctx.font = "700 20px 'Plus Jakarta Sans', 'Noto Sans TC', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(totalClicks === 0 ? "在這裡任一處點擊滑鼠，發射你的物理粒子煙火！" : "粒子已平靜落定！再點任一處發射下一波煙火", canvas.width / 2, canvas.height / 2);
          }
        };

        const stepPhysics = () => {
          if (!body.isConnected || tab !== "sparks") { animRunning = false; return; }
          drawRestFrame();
          const floorY = canvas.height - 16;
          const next = [];
          for (const p of particles) {
            p.vy += gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.992;
            if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * bounce; }
            if (p.x > canvas.width - p.r) { p.x = canvas.width - p.r; p.vx = -Math.abs(p.vx) * bounce; }
            if (p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy) * bounce; }
            if (p.y > floorY - p.r) {
              p.y = floorY - p.r;
              p.vy = -Math.abs(p.vy) * bounce;
              p.vx *= 0.92;
            }
            p.life -= 0.011;
            if (p.life > 0.03) {
              ctx.globalAlpha = Math.min(1, p.life * 1.4);
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
              ctx.fill();
              next.push(p);
            }
          }
          ctx.globalAlpha = 1;
          particles = next;
          if (particles.length > 0) {
            activeRafs.push(requestAnimationFrame(stepPhysics));
          } else {
            animRunning = false;
            drawRestFrame();
          }
        };

        canvas.addEventListener("click", (ev) => {
          const rect = canvas.getBoundingClientRect();
          const cx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
          const cy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
          totalClicks += 1;
          playTick(520 + (totalClicks % 5) * 90, 0.045);
          for (let i = 0; i < 28; i++) {
            const ang = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.25;
            const spd = 2.4 + Math.random() * 5.6;
            particles.push({
              x: cx,
              y: cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - (gravity > 0 ? 2.2 : 0),
              r: 3 + Math.random() * 3.8,
              color: COLORS[i % COLORS.length],
              life: 0.9 + Math.random() * 0.55,
            });
          }
          if (!animRunning) {
            animRunning = true;
            activeRafs.push(requestAnimationFrame(stepPhysics));
          }
        });

        $("wa-g-slider").addEventListener("input", (e) => { gravity = Number(e.target.value); syncSpCode(); });
        $("wa-b-slider").addEventListener("input", (e) => { bounce = Number(e.target.value); syncSpCode(); });
        body.querySelectorAll("[data-sp-pre]").forEach((b) =>
          b.addEventListener("click", () => {
            const p = b.dataset.spPre;
            if (p === "earth") { gravity = 0.38; bounce = 0.78; }
            else if (p === "space") { gravity = 0.0; bounce = 0.92; }
            else { gravity = 0.55; bounce = 0.95; }
            syncSpCode();
          }),
        );
        $("wa-sp-clear").addEventListener("click", () => {
          particles = [];
          drawRestFrame();
        });

        syncSpCode();
        drawRestFrame();
      };

      // --- Tab 3: Smart Spin Wheel ---
      const mountWheel = () => {
        clearRxTimer();
        let items = ["黑糖珍奶", "豚骨拉麵", "奶油義麵", "酥脆炸雞", "迴轉壽司", "超商省錢餐"];
        let angle = 0;
        let spinning = false;
        const SLICE_COLORS = ["#f45d48", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#6366f1", "#14b8a6"];

        $("wa-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="align-items:center;justify-content:space-between;gap:10px;">
              <canvas id="wa-wh-canvas" width="560" height="560" style="width:min(100%, 355px);aspect-ratio:1/1;height:auto;display:block;margin:0 auto;"></canvas>
              <div id="wa-wh-res" style="padding:9px 14px;border-radius:12px;background:var(--violet-soft);color:var(--violet);font-weight:900;font-size:calc(16.5px * var(--fs-scale));text-align:center;width:100%;">按下「旋轉命運輪盤 ▶」，幫你決定今天吃什麼！</div>
              <button type="button" class="btn btn-primary" id="wa-wh-spin" style="width:100%;">旋轉命運輪盤 ▶</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="w-card peach">
                <div class="card-h">改成你們班自己的選項試試看！（用逗號分隔）</div>
                <div style="display:flex;gap:8px;margin-top:6px;">
                  <input type="text" class="text-input" id="wa-wh-input" value="${esc(items.join("、"))}" style="flex:1;" />
                  <button type="button" class="btn btn-sm btn-violet" id="wa-wh-apply">更新選項</button>
                </div>
              </div>
              <div class="w-card violet">
                <div class="card-h">這個實用小工具只靠 3 個核心積木！</div>
                <div id="wa-wh-code"></div>
              </div>
            </div>
          </div>`;

        const canvas = $("wa-wh-canvas");
        const ctx = canvas.getContext("2d");

        const syncWhCode = () => {
          $("wa-wh-code").innerHTML = renderCodeStatic(`options = ${JSON.stringify(items.slice(0, 6))}
step_deg = 360 / len(options)   # 每個選項分到幾度
winner = random.choice(options) # 隨機抽出幸運兒！
print("今天決定吃：", winner)`);
        };

        const drawWheel = () => {
          const cx = canvas.width / 2;
          const cy = canvas.height / 2;
          const R = 242;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const n = items.length;
          const arc = (Math.PI * 2) / n;

          for (let i = 0; i < n; i++) {
            const a0 = angle + i * arc;
            const a1 = a0 + arc;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, R, a0, a1);
            ctx.closePath();
            ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(a0 + arc / 2);
            ctx.textAlign = "right";
            ctx.fillStyle = "#ffffff";
            ctx.font = "800 23px 'Noto Sans TC', sans-serif";
            ctx.fillText(items[i].slice(0, 7), R - 24, 8);
            ctx.restore();
          }

          // Center hub
          ctx.beginPath();
          ctx.arc(cx, cy, 34, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.strokeStyle = "#2b2540";
          ctx.lineWidth = 5;
          ctx.stroke();

          // Top pointer triangle pointing down into top slice (-PI/2)
          ctx.beginPath();
          ctx.moveTo(cx - 20, 10);
          ctx.lineTo(cx + 20, 10);
          ctx.lineTo(cx, 48);
          ctx.closePath();
          ctx.fillStyle = "#1c1f2a";
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3.5;
          ctx.stroke();
        };

        $("wa-wh-apply").addEventListener("click", () => {
          if (spinning) return;
          const parsed = $("wa-wh-input").value
            .split(/[,，、\n]+/)
            .map((x) => x.trim())
            .filter(Boolean)
            .slice(0, 8);
          if (parsed.length < 2) {
            showToast("請至少輸入 2 個選項喔！");
            return;
          }
          items = parsed;
          syncWhCode();
          drawWheel();
          $("wa-wh-res").textContent = `已更新為 ${items.length} 個專屬選項！點擊下方開始旋轉 ▶`;
        });

        $("wa-wh-spin").addEventListener("click", () => {
          if (spinning) return;
          spinning = true;
          $("wa-wh-spin").disabled = true;
          $("wa-wh-res").textContent = "命運轉盤加速旋轉中……";
          const startAngle = angle;
          const extra = Math.PI * 2 * (5 + Math.random() * 3) + Math.random() * Math.PI * 2;
          const duration = 3100;
          const t0 = performance.now();
          let lastSliceIdx = -1;

          const tickWheel = (now) => {
            if (!body.isConnected || tab !== "wheel") { spinning = false; return; }
            const u = Math.min(1, (now - t0) / duration);
            const eased = 1 - Math.pow(1 - u, 3);
            angle = startAngle + extra * eased;
            drawWheel();

            const n = items.length;
            const arc = (Math.PI * 2) / n;
            const norm = (((-Math.PI / 2 - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            const curSlice = Math.floor(norm / arc) % n;
            if (curSlice !== lastSliceIdx) {
              lastSliceIdx = curSlice;
              playTick(540 + (curSlice % 4) * 70, 0.025);
            }

            if (u < 1) {
              activeRafs.push(requestAnimationFrame(tickWheel));
            } else {
              spinning = false;
              $("wa-wh-spin").disabled = false;
              const winner = items[curSlice];
              $("wa-wh-res").innerHTML = `命運抽出：<span style="font-size:calc(20px * var(--fs-scale));color:var(--coral);">「${esc(winner)}」</span>！`;
              fireConfetti();
            }
          };
          activeRafs.push(requestAnimationFrame(tickWheel));
        });

        syncWhCode();
        drawWheel();
      };

      const switchWA = (nextTab) => {
        tab = nextTab;
        body.querySelectorAll("#wa-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.wa === nextTab));
        if (nextTab === "reflex") mountReflex();
        else if (nextTab === "sparks") mountSparks();
        else mountWheel();
      };
      body.querySelectorAll("#wa-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchWA(b.dataset.wa)));
      switchWA("reflex");
      return;
    }

    // 51. PLAYABLE VARIABLE & OPERATOR PLAYGROUND (Lesson 2 Opener: RPG Hero Stats + Drink Savings Dashboard)
    if (slide.layout === "var-playground") {
      let mode = "rpg";

      body.innerHTML = `
        <div class="pill-bar" id="vp-tabs">
          <button type="button" class="pill-btn active" data-vp="rpg">玩玩看 1 · RPG 英雄數值打 Boss（體驗 int / str / float / bool）</button>
          <button type="button" class="pill-btn" data-vp="goal">玩玩看 2 · 手搖飲 × 夢想物品換算機（體驗 // 整除與 % 餘數）</button>
        </div>
        <div id="vp-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountRPG = () => {
        let heroName = "星辰旅人";
        let atk = 35;
        let critMult = 2.0;
        let hasShield = true;
        let bugStrMode = false;
        let bossHp = 300;
        const bossMax = 300;
        let lastEvent = "試著調整左側的變數箱子，再按下「發動普攻」或「發動爆擊」！";
        let lastDmgBadge = "";
        let lastDmgTone = "#fbbf24";

        $("vp-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:9px;justify-content:space-between;">
              <div style="display:flex;flex-direction:column;gap:8px;">
                <div class="card-h" style="margin-bottom:2px;">即時變數控制台（改動左邊的值，右邊戰場立刻同步！）</div>
                <div class="var-ctrl-row">
                  <code>hero_name</code>
                  <span class="var-type-pill t-str">str</span>
                  <input type="text" class="text-input" id="vp-name" value="${esc(heroName)}" style="padding:6px 10px;" />
                </div>
                <div class="var-ctrl-row">
                  <code>atk</code>
                  <span class="var-type-pill ${bugStrMode ? "t-str" : "t-int"}" id="vp-atk-type">int</span>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <input type="range" id="vp-atk" min="10" max="95" value="${atk}" style="flex:1;" />
                    <strong id="vp-atk-val" style="min-width:44px;text-align:right;font-family:var(--font-mono);">${atk}</strong>
                  </div>
                </div>
                <div class="var-ctrl-row">
                  <code>crit_mult</code>
                  <span class="var-type-pill t-float">float</span>
                  <div class="btn-row" id="vp-crit-row" style="margin:0;">
                    <button type="button" class="btn btn-sm" data-cm="1.5">1.5x</button>
                    <button type="button" class="btn btn-sm btn-primary" data-cm="2.0">2.0x</button>
                    <button type="button" class="btn btn-sm" data-cm="3.0">3.0x</button>
                  </div>
                </div>
                <div class="var-ctrl-row">
                  <code>has_shield</code>
                  <span class="var-type-pill t-bool">bool</span>
                  <button type="button" class="btn btn-sm btn-mint" id="vp-shield-btn">True（光盾開啟中）</button>
                </div>
                <div style="padding:9px 12px;border-radius:12px;background:var(--amber-soft);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--amber);">故意測試型態地雷：把 <code>atk</code> 加上引號變成文字？</span>
                  <button type="button" class="btn btn-sm" id="vp-bug-btn">開啟字串 Bug 模式</button>
                </div>
              </div>
              <div id="vp-rpg-code"></div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="rpg-arena" id="vp-arena">
                <div id="vp-dmg-pop"></div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div>
                    <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:#c4b5fd;letter-spacing:0.06em;">BOSS BATTLE · LIVE MEMORY</div>
                    <div style="font-size:calc(22px * var(--fs-scale));font-weight:900;">果凍史萊姆王</div>
                  </div>
                  <div style="text-align:right;">
                    <div style="font-family:var(--font-mono);font-size:calc(20px * var(--fs-scale));font-weight:900;color:#34d399;" id="vp-boss-hp-txt">300 / 300</div>
                    <div style="font-size:calc(13.8px * var(--fs-scale));color:#cbd5e1;">變數 <code>boss_hp</code> 即時數值</div>
                  </div>
                </div>
                <div style="height:16px;border-radius:999px;background:rgba(255,255,255,0.14);overflow:hidden;">
                  <div id="vp-boss-bar" style="height:100%;width:100%;background:linear-gradient(90deg,#f45d48,#fbbf24);border-radius:999px;transition:width 240ms ease;"></div>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,0.08);">
                  <div id="vp-hero-summary" style="font-size:calc(15.8px * var(--fs-scale));font-weight:700;line-height:1.5;"></div>
                  <svg viewBox="0 0 88 76" style="width:78px;height:68px;flex-shrink:0;" aria-hidden="true">
                    <ellipse cx="44" cy="64" rx="28" ry="7" fill="rgba(0,0,0,0.28)"/>
                    <path d="M16 54 C16 26, 28 14, 44 14 C60 14, 72 26, 72 54 C72 62, 62 64, 44 64 C26 64, 16 62, 16 54 Z" fill="#38bdf8" stroke="#bae6fd" stroke-width="2.5"/>
                    <circle cx="34" cy="40" r="4.2" fill="#0f172a"/>
                    <circle cx="54" cy="40" r="4.2" fill="#0f172a"/>
                    <path d="M37 49 Q44 54 51 49" fill="none" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round"/>
                    <polygon points="32,16 38,5 44,13 50,5 56,16" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.5"/>
                  </svg>
                </div>
                <div class="btn-row" style="margin:0;">
                  <button type="button" class="btn btn-primary" id="vp-hit-btn">發動普攻 ▶</button>
                  <button type="button" class="btn btn-violet" id="vp-crit-btn">發動爆擊 ▶</button>
                  <button type="button" class="btn btn-sm" id="vp-reset-boss" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.28);">Boss 重生</button>
                </div>
              </div>
              <div class="console-box" id="vp-rpg-log" style="margin-top:0;flex:1;">${esc(lastEvent)}</div>
            </div>
          </div>`;

        const syncRPG = (shake = false) => {
          $("vp-atk-type").className = `var-type-pill ${bugStrMode ? "t-str" : "t-int"}`;
          $("vp-atk-type").textContent = bugStrMode ? "str!" : "int";
          $("vp-atk-val").textContent = bugStrMode ? `"${atk}"` : String(atk);
          $("vp-bug-btn").className = `btn btn-sm ${bugStrMode ? "btn-primary" : ""}`;
          $("vp-bug-btn").textContent = bugStrMode ? "改回正常 int 數字" : "開啟字串 Bug 模式";
          $("vp-shield-btn").className = `btn btn-sm ${hasShield ? "btn-mint" : ""}`;
          $("vp-shield-btn").textContent = hasShield ? "True（光盾開啟中）" : "False（無光盾）";
          body.querySelectorAll("#vp-crit-row [data-cm]").forEach((b) =>
            b.classList.toggle("btn-primary", Number(b.dataset.cm) === critMult),
          );

          const pct = Math.max(0, Math.round((bossHp / bossMax) * 100));
          $("vp-boss-hp-txt").textContent = `${bossHp} / ${bossMax}`;
          $("vp-boss-bar").style.width = `${pct}%`;
          $("vp-hero-summary").innerHTML = `主角：<strong>${esc(heroName || "無名勇者")}</strong><br />攻擊力：<code>${bugStrMode ? `"${atk}" (文字!)` : `${atk} (整數)`}</code> ｜ 爆擊：<code>${critMult.toFixed(1)}x</code> ｜ 光盾：<code>${hasShield ? "True" : "False"}</code>`;

          $("vp-rpg-code").innerHTML = renderCodeStatic(`hero_name = "${heroName.replace(/"/g, "")}"
atk = ${bugStrMode ? `"${atk}"   # 糟糕！加上引號變字串了！` : `${atk}`}
crit_mult = ${critMult.toFixed(1)}
has_shield = ${hasShield ? "True" : "False"}
boss_hp = ${bossHp}   # 每次攻擊執行：boss_hp = boss_hp - dmg`);

          const logEl = $("vp-rpg-log");
          logEl.classList.toggle("has-error", bugStrMode && lastEvent.includes("TypeError"));
          logEl.textContent = lastEvent;

          const arena = $("vp-arena");
          if (shake) {
            arena.classList.remove("is-hit");
            void arena.offsetWidth;
            arena.classList.add("is-hit");
          }
          if (lastDmgBadge) {
            $("vp-dmg-pop").innerHTML = `<div class="dmg-float" style="background:${lastDmgTone};color:#1c1f2a;">${esc(lastDmgBadge)}</div>`;
          }
        };

        const doAttack = (isCrit) => {
          if (bugStrMode) {
            lastDmgBadge = isCrit ? `"${atk}" * 2 = "${atk}${atk}"?!` : "TypeError!!";
            lastDmgTone = "#fb7185";
            lastEvent = isCrit
              ? `[型態大爆笑 / TypeError！] 因為 atk 是文字 "${atk}"，乘上 2 會變成文字重複 "${atk}${atk}"；乘上小數 ${critMult} 或用 boss_hp - "${atk}" 更直接報 TypeError 當機！這就是下一頁學資料型態的原因！`
              : `[TypeError 當機！] 電腦無法執行 boss_hp - "${atk}"（整數減去文字）！把 atk 改回正常 int 整數才能造成傷害！`;
            syncRPG(true);
            return;
          }
          if (bossHp <= 0) {
            lastEvent = "史萊姆王已經被擊敗了！按「Boss 重生」可以調新數值再挑戰一次！";
            lastDmgBadge = "VICTORY!";
            lastDmgTone = "#34d399";
            syncRPG(false);
            return;
          }
          const dmg = isCrit ? Math.round(atk * critMult) : atk;
          const oldHp = bossHp;
          bossHp = Math.max(0, bossHp - dmg);
          lastDmgBadge = isCrit ? `CRIT -${dmg}` : `-${dmg}`;
          lastDmgTone = isCrit ? "#fbbf24" : "#38bdf8";
          lastEvent =
            bossHp === 0
              ? `[勝利！] ${heroName} 造成 ${dmg} 傷害：boss_hp = ${oldHp} - ${dmg} → 歸零擊敗史萊姆王！`
              : `[攻擊成功] ${heroName} 造成 ${dmg} 傷害！記憶體更新：boss_hp = ${oldHp} - ${dmg} → 剩下 ${bossHp}！`;
          if (bossHp === 0) fireConfetti();
          syncRPG(true);
        };

        $("vp-name").addEventListener("input", (e) => { heroName = e.target.value; syncRPG(false); });
        $("vp-atk").addEventListener("input", (e) => { atk = Number(e.target.value); syncRPG(false); });
        body.querySelectorAll("#vp-crit-row [data-cm]").forEach((b) =>
          b.addEventListener("click", () => { critMult = Number(b.dataset.cm); syncRPG(false); }),
        );
        $("vp-shield-btn").addEventListener("click", () => { hasShield = !hasShield; syncRPG(false); });
        $("vp-bug-btn").addEventListener("click", () => {
          bugStrMode = !bugStrMode;
          lastEvent = bugStrMode
            ? `已把 atk 偷偷加上引號變成文字 "${atk}"！快按「發動普攻」或「發動爆擊」，看遊戲發生什麼事！`
            : `已把 atk 恢復成正確的整數 ${atk}！現在再攻擊試試看！`;
          lastDmgBadge = "";
          syncRPG(false);
        });
        $("vp-hit-btn").addEventListener("click", () => doAttack(false));
        $("vp-crit-btn").addEventListener("click", () => doAttack(true));
        $("vp-reset-boss").addEventListener("click", () => {
          bossHp = bossMax;
          lastDmgBadge = "HP 300";
          lastDmgTone = "#34d399";
          lastEvent = "史萊姆王滿血復活（boss_hp = 300）！改改攻擊力或爆擊倍率再來一局！";
          syncRPG(false);
        });
        syncRPG(false);
      };

      const mountGoal = () => {
        let drinkName = "黑糖珍奶";
        let drinkPrice = 65;
        let budget = 500;
        let wantItem = "降噪藍牙耳機";
        let goalPrice = 2990;

        $("vp-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:9px;">
              <div class="card-h">改改看你的生活變數（立刻感受 // 整除與 % 餘數多實用！）</div>
              <div class="var-ctrl-row">
                <code>drink_name</code>
                <span class="var-type-pill t-str">str</span>
                <input type="text" class="text-input" id="vg-drink" value="${esc(drinkName)}" style="padding:6px 10px;" />
              </div>
              <div class="var-ctrl-row">
                <code>drink_price</code>
                <span class="var-type-pill t-int">int</span>
                <input type="number" class="text-input" id="vg-price" value="${drinkPrice}" min="10" max="500" style="padding:6px 10px;" />
              </div>
              <div class="var-ctrl-row">
                <code>budget</code>
                <span class="var-type-pill t-int">int</span>
                <input type="number" class="text-input" id="vg-budget" value="${budget}" min="50" max="50000" style="padding:6px 10px;" />
              </div>
              <div class="var-ctrl-row">
                <code>want_item</code>
                <span class="var-type-pill t-str">str</span>
                <input type="text" class="text-input" id="vg-want" value="${esc(wantItem)}" style="padding:6px 10px;" />
              </div>
              <div class="var-ctrl-row">
                <code>goal_price</code>
                <span class="var-type-pill t-int">int</span>
                <input type="number" class="text-input" id="vg-goal" value="${goalPrice}" min="100" max="100000" style="padding:6px 10px;" />
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="w-card mint" id="vg-out-1"></div>
              <div class="w-card violet" id="vg-out-2"></div>
              <div class="w-card" style="flex:1;" id="vg-code"></div>
            </div>
          </div>`;

        const syncGoal = () => {
          const p = Math.max(1, Number(drinkPrice) || 65);
          const b = Math.max(0, Number(budget) || 0);
          const g = Math.max(0, Number(goalPrice) || 0);
          const canBuy = Math.floor(b / p);
          const change = b % p;
          const skipCups = Math.floor(g / p);
          const remain = g % p;

          $("vg-out-1").innerHTML = `
            <div class="card-h">手邊 ${b} 元零用錢，最多買幾杯「${esc(drinkName)}」？</div>
            <p style="margin:0;font-size:calc(17.5px * var(--fs-scale));">可以買 <strong style="color:var(--mint);font-size:calc(24px * var(--fs-scale));">${canBuy} 杯</strong>（<code>${b} // ${p}</code>），口袋找零 <strong style="color:var(--coral);font-size:calc(22px * var(--fs-scale));">${change} 元</strong>（<code>${b} % ${p}</code>）！</p>`;

          $("vg-out-2").innerHTML = `
            <div class="card-h">想買「${esc(wantItem)}」（${g.toLocaleString()} 元）要少喝幾杯？</div>
            <p style="margin:0;font-size:calc(17.5px * var(--fs-scale));">少喝 <strong style="color:var(--violet);font-size:calc(24px * var(--fs-scale));">${skipCups} 杯</strong> 存下 ${(skipCups * p).toLocaleString()} 元，${remain === 0 ? "剛好一毛不差達標！" : `還只差 <strong style="color:var(--coral);">${remain} 元</strong>（再多存 1 杯就超過囉！）`}</p>`;

          $("vg-code").innerHTML = `
            <div class="card-h">你剛剛即時驅動的 Python 變數算式</div>
            ${renderCodeStatic(`cups_can_buy = ${b} // ${p}    # 整除取得 ${canBuy} 杯
change_money = ${b} % ${p}     # 取餘數找零 ${change} 元
skip_cups    = ${g} // ${p}   # 少喝 ${skipCups} 杯
still_need   = ${g} % ${p}    # 零頭餘數 ${remain} 元`)}`;
        };

        $("vg-drink").addEventListener("input", (e) => { drinkName = e.target.value; syncGoal(); });
        $("vg-price").addEventListener("input", (e) => { drinkPrice = Number(e.target.value); syncGoal(); });
        $("vg-budget").addEventListener("input", (e) => { budget = Number(e.target.value); syncGoal(); });
        $("vg-want").addEventListener("input", (e) => { wantItem = e.target.value; syncGoal(); });
        $("vg-goal").addEventListener("input", (e) => { goalPrice = Number(e.target.value); syncGoal(); });
        syncGoal();
      };

      const switchVP = (m) => {
        mode = m;
        body.querySelectorAll("#vp-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.vp === m));
        if (m === "rpg") mountRPG();
        else mountGoal();
      };
      body.querySelectorAll("#vp-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchVP(b.dataset.vp)));
      switchVP("rpg");
      return;
    }

    // 52. PLAYABLE AI DECISION GATE (Lesson 3 Opener: Threshold + Boolean AND/NOT Spam & Safety Guard)
    if (slide.layout === "ai-gate-play") {
      const MSGS = [
        { text: "媽媽：今晚回家吃飯嗎？我煮了玉米濃湯", score: 12, spam: false, contact: true },
        { text: "同學阿明：明天數學小考免費整理重點連結！", score: 42, spam: false, contact: true },
        { text: "社團學長：週末團練時間改到下午兩點喔", score: 18, spam: false, contact: true },
        { text: "導師通知：請記得填寫班遊保險同意書", score: 26, spam: false, contact: true },
        { text: "陌生帳號：恭喜抽中最新手機！立刻點我領獎", score: 88, spam: true, contact: false },
        { text: "不明簡訊：您的包裹卡海關，補繳 35 元連結", score: 74, spam: true, contact: false },
        { text: "投資群組：保證月賺 30%，限量名額倒數！", score: 63, spam: true, contact: false },
        { text: "假客服：帳號異常即將停權，請立即輸入密碼", score: 48, spam: true, contact: false },
      ];
      let threshold = 55;
      let useWhitelist = false;

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="gap:10px;justify-content:space-between;">
            <div>
              <div class="card-h">調整 AI 守門員的判斷規則，看看會誤殺好友還是放過詐騙！</div>
              <div style="display:flex;align-items:center;gap:10px;margin:8px 0;">
                <span style="font-size:calc(15.8px * var(--fs-scale));font-weight:800;">風險分數門檻 <code>score &gt;=</code> <strong id="agp-th-val" style="color:var(--coral);font-size:calc(18px * var(--fs-scale));">55</strong></span>
                <input type="range" id="agp-th" min="15" max="90" step="5" value="55" style="flex:1;" />
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 12px;border-radius:12px;background:var(--violet-soft);margin-bottom:10px;flex-wrap:wrap;">
                <span style="font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--violet);">布林進階條件：加上 <code>and not is_contact</code>（好友白名單保護）？</span>
                <button type="button" class="btn btn-sm btn-violet" id="agp-wl-btn">目前：未開啟白名單</button>
              </div>
              <div id="agp-code"></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;" id="agp-stats"></div>
          </div>
          <div class="w-card" style="gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:calc(15.8px * var(--fs-scale));">即時 8 則訊息審核結果（分數越高越可疑）</strong>
              <span id="agp-badge" class="role-chip student">調整滑桿試試看</span>
            </div>
            <div id="agp-list" style="display:flex;flex-direction:column;gap:6px;"></div>
            <div id="agp-tip" style="padding:9px 12px;border-radius:10px;background:var(--amber-soft);color:var(--amber);font-size:calc(15px * var(--fs-scale));font-weight:800;"></div>
          </div>
        </div>`;

      const syncGate = () => {
        $("agp-th-val").textContent = threshold;
        $("agp-wl-btn").textContent = useWhitelist ? "已開啟：and not is_contact" : "目前：未開啟白名單";
        $("agp-wl-btn").className = `btn btn-sm ${useWhitelist ? "btn-mint" : "btn-violet"}`;

        $("agp-code").innerHTML = renderCodeStatic(
          useWhitelist
            ? `if score >= ${threshold} and (not is_contact):
    action = "攔截進垃圾桶"
else:
    action = "安全放行收件匣"`
            : `if score >= ${threshold}:
    action = "攔截進垃圾桶"
else:
    action = "安全放行收件匣"`,
        );

        let caughtSpam = 0;
        let missedSpam = 0;
        let falseBlock = 0;
        let safeFriend = 0;

        $("agp-list").innerHTML = MSGS.map((m) => {
          const blocked = m.score >= threshold && (!useWhitelist || !m.contact);
          const correct = blocked === m.spam;
          if (m.spam && blocked) caughtSpam += 1;
          if (m.spam && !blocked) missedSpam += 1;
          if (!m.spam && blocked) falseBlock += 1;
          if (!m.spam && !blocked) safeFriend += 1;
          const tag = blocked ? (m.spam ? "成功攔截詐騙" : "誤殺好友!") : (m.spam ? "漏放詐騙!" : "正常放行");
          return `<div class="gate-msg-row ${correct ? "is-ok" : "is-err"}">
            <span>${esc(m.text)} <code style="opacity:0.75;">(風險 ${m.score})</code></span>
            <span style="white-space:nowrap;font-weight:900;">${tag}</span>
          </div>`;
        }).join("");

        const perfect = caughtSpam === 4 && falseBlock === 0;
        $("agp-stats").innerHTML = `
          <div class="w-card ${missedSpam === 0 ? "mint" : "peach"}" style="padding:10px 12px;">
            <div style="font-size:calc(15px * var(--fs-scale));font-weight:800;">詐騙攔截率</div>
            <div style="font-size:calc(22px * var(--fs-scale));font-weight:900;">${caughtSpam} / 4 則</div>
          </div>
          <div class="w-card ${falseBlock === 0 ? "mint" : "peach"}" style="padding:10px 12px;">
            <div style="font-size:calc(15px * var(--fs-scale));font-weight:800;">誤殺好友數</div>
            <div style="font-size:calc(22px * var(--fs-scale));font-weight:900;">${falseBlock} 則</div>
          </div>`;
        $("agp-badge").className = `role-chip ${perfect ? "handout" : "student"}`;
        $("agp-badge").textContent = perfect ? "8 / 8 完美把關！" : `目前答對 ${caughtSpam + safeFriend} / 8 則`;
        $("agp-tip").textContent = perfect
          ? "破關成功！光靠單一門檻（45）會誤殺傳連結的好友阿明；加上布林條件 `and not is_contact` 後，4 則詐騙全擋、4 位好友全放行——這就是 AI 搭配精準布林條件的威力！"
          : falseBlock > 0
            ? `糟糕！門檻設 ${threshold} 雖然擋到詐騙，卻把朋友的訊息也誤殺進垃圾桶了！試著開啟「and not is_contact」白名單看看！`
            : `還有 ${missedSpam} 則假客服詐騙溜進收件匣了！試著把門檻調低到 45 左右，再看看會發生什麼新問題！`;
        if (perfect) fireConfetti();
      };

      $("agp-th").addEventListener("input", (e) => { threshold = Number(e.target.value); syncGate(); });
      $("agp-wl-btn").addEventListener("click", () => { useWhitelist = !useWhitelist; syncGate(); });
      syncGate();
      return;
    }

    // 53. PLAYABLE AI TRAINING LOOP + EXPONENTIAL BACTERIA/TOAST LAB (Lesson 4 Opener)
    if (slide.layout === "ai-loop-play") {
      let tab = "train";
      body.innerHTML = `
        <div class="pill-bar" id="alp-tabs">
          <button type="button" class="pill-btn active" data-al="train">玩玩看 1 · 親眼看 AI 靠「for 迴圈」從笨變聰明！</button>
          <button type="button" class="pill-btn" data-al="bio">玩玩看 2 · 資訊騎士一萬份吐司 × 細菌 20 分鐘倍增</button>
        </div>
        <div id="alp-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountTrain = () => {
        // Real data points: study hours x -> quiz score y (~ 9*x + 22)
        const PTS = [
          { x: 1, y: 30 }, { x: 2, y: 41 }, { x: 3, y: 48 },
          { x: 4, y: 59 }, { x: 5, y: 66 }, { x: 6, y: 77 }, { x: 7, y: 84 },
        ];
        let w = 0.5;
        let b = 6.0;
        let epoch = 0;

        $("alp-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <strong style="font-size:calc(15.8px * var(--fs-scale));">AI 預測線（橘線）如何靠迴圈逼近真實資料（藍點）？</strong>
                <span class="role-chip project" id="alp-ep-chip">已訓練 0 輪 (Epoch)</span>
              </div>
              <canvas id="alp-canvas" width="576" height="300" style="width:100%;aspect-ratio:576/300;height:auto;border-radius:14px;background:#fffaf4;border:1.5px solid var(--line-strong);display:block;"></canvas>
              <div class="btn-row" style="margin:0;">
                <button type="button" class="btn btn-sm btn-primary" data-step="1">跑 1 輪迴圈 ▶</button>
                <button type="button" class="btn btn-sm btn-violet" data-step="15">跑 15 輪 ▶</button>
                <button type="button" class="btn btn-sm btn-mint" data-step="80">一口氣跑 80 輪 ▶</button>
                <button type="button" class="btn btn-sm" id="alp-reset">重置成笨 AI</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="w-card violet">
                <div class="card-h">AI 訓練的真相：底層竟然就是一個 <code>for</code> 迴圈！</div>
                <div id="alp-code"></div>
              </div>
              <div class="w-card mint" id="alp-stat-card" style="flex:1;"></div>
            </div>
          </div>`;

        const canvas = $("alp-canvas");
        const ctx = canvas.getContext("2d");

        const calcLoss = () => {
          let s = 0;
          for (const p of PTS) {
            const diff = w * p.x + b - p.y;
            s += diff * diff;
          }
          return s / PTS.length;
        };

        const stepOnce = () => {
          const lr = 0.025;
          let dw = 0;
          let db = 0;
          for (const p of PTS) {
            const pred = w * p.x + b;
            const err = pred - p.y;
            dw += (2 / PTS.length) * err * p.x;
            db += (2 / PTS.length) * err;
          }
          w -= lr * dw;
          b -= lr * db;
          epoch += 1;
        };

        const drawPlot = () => {
          const W = canvas.width;
          const H = canvas.height;
          ctx.clearRect(0, 0, W, H);
          const padL = 56, padR = 24, padT = 26, padB = 42;
          const toX = (x) => padL + (x / 8) * (W - padL - padR);
          const toY = (y) => H - padB - (Math.max(0, Math.min(100, y)) / 100) * (H - padT - padB);

          // Axes
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(padL, padT);
          ctx.lineTo(padL, H - padB);
          ctx.lineTo(W - padR, H - padB);
          ctx.stroke();

          ctx.fillStyle = "#64748b";
          ctx.font = "800 14.5px 'Noto Sans TC', sans-serif";
          ctx.fillText("段考分數", 8, 20);
          ctx.fillText("讀書小時數 (0 ~ 8 hr)", W / 2 - 74, H - 12);

          // Error vertical lines
          ctx.strokeStyle = "rgba(244, 93, 72, 0.35)";
          ctx.setLineDash([4, 3]);
          for (const p of PTS) {
            ctx.beginPath();
            ctx.moveTo(toX(p.x), toY(p.y));
            ctx.lineTo(toX(p.x), toY(w * p.x + b));
            ctx.stroke();
          }
          ctx.setLineDash([]);

          // AI line
          ctx.strokeStyle = "#f45d48";
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(toX(0), toY(b));
          ctx.lineTo(toX(8), toY(w * 8 + b));
          ctx.stroke();

          // Real data points
          for (const p of PTS) {
            ctx.beginPath();
            ctx.arc(toX(p.x), toY(p.y), 6, 0, Math.PI * 2);
            ctx.fillStyle = "#0284c7";
            ctx.fill();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          const loss = calcLoss();
          $("alp-ep-chip").textContent = `已訓練 ${epoch} 輪 (Epoch)`;
          $("alp-code").innerHTML = renderCodeStatic(`# AI 學習公式：y = w * x + b
for epoch in range(${epoch || 1}):
    error = (w * x + b) - real_y   # 算出猜錯多少
    w = w - 0.025 * slope_w        # 往錯誤更小的方向微調！
    b = b - 0.025 * slope_b
# 目前參數：w = ${w.toFixed(2)}, b = ${b.toFixed(1)}`);
          $("alp-stat-card").innerHTML = `
            <div class="card-h">目前 AI 誤差（Loss）：<span style="color:${loss < 15 ? "var(--mint)" : "var(--coral)"};font-size:calc(24px * var(--fs-scale));">${loss.toFixed(1)}</span></div>
            <p style="margin:0;">${
              epoch === 0
                ? "一開始 AI 完全瞎猜（誤差超過 2,000！），按下左方「跑 1 輪」或「跑 15 輪」，親眼看橘線怎麼自動對準所有藍點！"
                : loss < 15
                  ? `只跑了 ${epoch} 輪迴圈，誤差從 2,000+ 狂降到 ${loss.toFixed(1)}！現在 AI 已經學會預測：讀 5 小時大約考 ${Math.round(w * 5 + b)} 分！`
                  : `誤差正在快速下降中！再多跑幾輪迴圈，看看橘線怎麼越貼越準！`
            }</p>`;
        };

        const animateSteps = (count) => {
          let left = count;
          const tick = () => {
            if (!body.isConnected || tab !== "train") return;
            const batch = count >= 60 ? 4 : 1;
            for (let k = 0; k < batch && left > 0; k++) { stepOnce(); left -= 1; }
            drawPlot();
            if (left > 0) activeRafs.push(requestAnimationFrame(tick));
            else if (calcLoss() < 15) fireConfetti();
          };
          activeRafs.push(requestAnimationFrame(tick));
        };

        body.querySelectorAll("[data-step]").forEach((btn) =>
          btn.addEventListener("click", () => animateSteps(Number(btn.dataset.step))),
        );
        $("alp-reset").addEventListener("click", () => { w = 0.5; b = 6.0; epoch = 0; drawPlot(); });
        drawPlot();
      };

      const mountBioExp = () => {
        let gen = 6;
        $("alp-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:10px;justify-content:space-between;">
              <div>
                <div class="card-h">資訊騎士經典故事 × 生物指數爆炸（大腸桿菌每 20 分鐘翻倍！）</div>
                <p style="margin:0 0 10px;color:var(--ink-secondary);">如果叫你手動做 10,000 份吐司你會崩潰，但電腦寫一個 <code>for</code> 迴圈 0.001 秒就跑完！拉動下方「翻倍世代數」，看 1 隻細菌短短幾小時變成多少隻：</p>
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                  <span style="font-size:calc(15.8px * var(--fs-scale));font-weight:800;">經過 <strong id="alb-gen" style="color:var(--violet);">6</strong> 次分裂（<span id="alb-time">2.0 小時</span>）</span>
                  <input type="range" id="alb-slider" min="0" max="16" value="6" style="flex:1;" />
                </div>
                <div id="alb-bars" class="visual-stage" style="min-height:145px;"></div>
              </div>
              <div id="alb-verdict" style="padding:10px 12px;border-radius:10px;background:var(--mint-soft);color:var(--mint);font-weight:800;"></div>
            </div>
            <div class="w-card sky" style="justify-content:center;">
              <div class="card-h">3 行 Python 迴圈算出指數威力</div>
              <div id="alb-code"></div>
              <p style="margin:10px 0 0;">不論是<strong>做一萬份吐司、計算 20 年複利、模擬細菌繁殖，還是訓練 AI 模型</strong>，只要發現「重複的規律」，電腦的迴圈就能瞬間替你做完上百萬次！</p>
            </div>
          </div>`;

        const syncBio = () => {
          const cells = Math.pow(2, gen);
          const hrs = ((gen * 20) / 60).toFixed(1);
          $("alb-gen").textContent = gen;
          $("alb-time").textContent = `${hrs} 小時`;
          $("alb-bars").innerHTML = renderBarsHTML("指數倍增 vs 線性增加（同樣跑 n 輪迴圈）：", [
            { label: `每次只 +10 份吐司（10 × ${gen}）`, val: 10 * gen, unit: " 份", pct: Math.min(100, Math.round((10 * gen / 65536) * 100) + 6) },
            { label: `每次翻倍 ×2 細菌（2 的 ${gen} 次方）`, val: cells.toLocaleString(), unit: " 隻", pct: Math.min(100, Math.max(5, Math.round((Math.log2(cells + 1) / 16) * 100))) },
          ]);
          $("alb-verdict").textContent =
            gen >= 14
              ? `震撼！才過 ${hrs} 小時（分裂 ${gen} 次），1 隻細菌竟然就暴增到 ${cells.toLocaleString()} 隻！這也是為什麼食物放室溫太久很快壞掉！`
              : `目前經過 ${hrs} 小時：1 隻變 ${cells.toLocaleString()} 隻！把滑桿拉到 15～16 感受指數爆炸！`;
          $("alb-code").innerHTML = renderCodeStatic(`cells = 1
for step in range(${gen}):
    cells = cells * 2
print("總共變成：", cells, "隻")   # 輸出：${cells.toLocaleString()} 隻`);
        };
        $("alb-slider").addEventListener("input", (e) => { gen = Number(e.target.value); syncBio(); });
        syncBio();
      };

      const switchAL = (next) => {
        tab = next;
        body.querySelectorAll("#alp-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.al === next));
        if (next === "train") mountTrain();
        else mountBioExp();
      };
      body.querySelectorAll("#alp-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchAL(b.dataset.al)));
      switchAL("train");
      return;
    }

    // 54. PLAYABLE 8x8 AI VISION MATRIX DRAWER (Lesson 5 Opener: Draw -> Live matrix[r][c] -> AI Pattern Recognizer!)
    if (slide.layout === "ai-vision-play") {
      const TEMPLATES = {
        heart: {
          name: "愛心 Heart",
          grid: [
            [0,1,1,0,0,1,1,0],
            [1,1,1,1,1,1,1,1],
            [1,1,1,1,1,1,1,1],
            [1,1,1,1,1,1,1,1],
            [0,1,1,1,1,1,1,0],
            [0,0,1,1,1,1,0,0],
            [0,0,0,1,1,0,0,0],
            [0,0,0,0,0,0,0,0],
          ],
        },
        smile: {
          name: "笑臉 Smile",
          grid: [
            [0,0,1,1,1,1,0,0],
            [0,1,0,0,0,0,1,0],
            [1,0,1,0,0,1,0,1],
            [1,0,0,0,0,0,0,1],
            [1,0,1,0,0,1,0,1],
            [1,0,0,1,1,0,0,1],
            [0,1,0,0,0,0,1,0],
            [0,0,1,1,1,1,0,0],
          ],
        },
        seven: {
          name: "數字 7",
          grid: [
            [0,1,1,1,1,1,1,0],
            [0,1,1,1,1,1,1,0],
            [0,0,0,0,0,1,0,0],
            [0,0,0,0,1,0,0,0],
            [0,0,0,1,0,0,0,0],
            [0,0,1,0,0,0,0,0],
            [0,0,1,0,0,0,0,0],
            [0,0,1,0,0,0,0,0],
          ],
        },
        bolt: {
          name: "閃電 Bolt",
          grid: [
            [0,0,0,1,1,1,0,0],
            [0,0,1,1,1,0,0,0],
            [0,1,1,1,0,0,0,0],
            [0,1,1,1,1,1,1,0],
            [0,0,0,1,1,1,0,0],
            [0,0,1,1,1,0,0,0],
            [0,1,1,0,0,0,0,0],
            [1,1,0,0,0,0,0,0],
          ],
        },
      };

      let grid = TEMPLATES.heart.grid.map((r) => r.slice());
      let lastCell = [1, 2];

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="align-items:center;justify-content:space-between;gap:10px;">
            <div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong style="font-size:calc(15.8px * var(--fs-scale));">點擊格子點亮／熄滅像素（0 ↔ 1）</strong>
              <div class="btn-row" style="margin:0;">
                <button type="button" class="btn btn-sm" data-tpl="heart">愛心</button>
                <button type="button" class="btn btn-sm" data-tpl="smile">笑臉</button>
                <button type="button" class="btn btn-sm" data-tpl="seven">數字 7</button>
                <button type="button" class="btn btn-sm" data-tpl="bolt">閃電</button>
                <button type="button" class="btn btn-sm" id="avp-clear">清空</button>
              </div>
            </div>
            <div class="vision-grid" id="avp-grid"></div>
            <div id="avp-last" style="width:100%;padding:8px 12px;border-radius:10px;background:var(--violet-soft);color:var(--violet);font-weight:800;font-size:calc(15px * var(--fs-scale));text-align:center;"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card sky">
              <div class="card-h">AI 眼裡看到的二維陣列 <code>matrix[row][col]</code></div>
              <pre id="avp-mat" style="margin:0;padding:10px 12px;border-radius:12px;background:#1e1b33;color:#e2e8f0;font-family:var(--font-mono);font-size:calc(15px * var(--fs-scale));line-height:1.45;overflow-x:auto;"></pre>
            </div>
            <div class="w-card mint" style="flex:1;">
              <div class="card-h" id="avp-guess">AI 即時辨識結果：愛心 Heart</div>
              <div id="avp-bars" style="margin-top:6px;"></div>
              <p style="margin:8px 0 0;font-size:calc(15px * var(--fs-scale));">原來人臉辨識、手寫辨識和所有 AI 視覺模型，第一步都是把畫面切成 <strong>二維矩陣 <code>matrix[r][c]</code></strong>，再比對數字特徵！試著故意改壞 3 格看 AI 還認不認得出來！</p>
            </div>
          </div>
        </div>`;

      const renderVision = () => {
        const gEl = $("avp-grid");
        gEl.innerHTML = grid
          .map((row, r) =>
            row
              .map((v, c) => `<div class="vision-cell ${v ? "on" : ""}" data-r="${r}" data-c="${c}" title="matrix[${r}][${c}] = ${v}"></div>`)
              .join(""),
          )
          .join("");

        gEl.querySelectorAll(".vision-cell").forEach((cell) =>
          cell.addEventListener("click", () => {
            const r = Number(cell.dataset.r);
            const c = Number(cell.dataset.c);
            grid[r][c] = grid[r][c] ? 0 : 1;
            lastCell = [r, c];
            renderVision();
          }),
        );

        const [lr, lc] = lastCell;
        const litCount = grid.flat().reduce((a, b) => a + b, 0);
        $("avp-last").innerHTML = `剛點擊：<code>matrix[${lr}][${lc}] = ${grid[lr][lc]}</code> ｜ 目前共點亮 <strong>${litCount} / 64</strong> 格像素`;

        $("avp-mat").innerHTML = grid
          .map((row, r) => {
            const cols = row
              .map((v, c) => {
                const isLast = r === lr && c === lc;
                if (isLast) return `<span style="background:#f45d48;color:#fff;padding:0 3px;border-radius:4px;font-weight:900;">${v}</span>`;
                return v ? `<span style="color:#fbbf24;font-weight:900;">1</span>` : `<span style="opacity:0.42;">0</span>`;
              })
              .join(", ");
            return `row ${r}: [ ${cols} ]`;
          })
          .join("\n");

        // Compute transparent IoU + match similarity against 4 templates
        const scores = Object.entries(TEMPLATES).map(([k, tpl]) => {
          let inter = 0;
          let union = 0;
          for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
              if (grid[r][c] && tpl.grid[r][c]) inter += 1;
              if (grid[r][c] || tpl.grid[r][c]) union += 1;
            }
          }
          const pct = union === 0 ? 0 : Math.round((inter / union) * 100);
          return { key: k, name: tpl.name, pct };
        });
        scores.sort((a, b) => b.pct - a.pct);
        const top = scores[0];
        $("avp-guess").innerHTML = litCount === 0
          ? "畫布是空的！請點幾個格子或按上方預設圖案"
          : `AI 辨識結果：<span style="color:var(--mint);">${esc(top.name)}</span>（矩陣重疊度 ${top.pct}%）`;
        $("avp-bars").innerHTML = renderBarsHTML(
          "特徵矩陣比對分數（存成字典 dict 排序）：",
          scores.map((s) => ({ label: s.name, val: s.pct, unit: "%", pct: Math.max(4, s.pct) })),
        );
      };

      body.querySelectorAll("[data-tpl]").forEach((b) =>
        b.addEventListener("click", () => {
          grid = TEMPLATES[b.dataset.tpl].grid.map((r) => r.slice());
          lastCell = [0, 1];
          renderVision();
        }),
      );
      $("avp-clear").addEventListener("click", () => {
        grid = Array.from({ length: 8 }, () => Array(8).fill(0));
        lastCell = [0, 0];
        renderVision();
      });
      renderVision();
      return;
    }

    // 55. PLAYABLE AI AGENT FUNCTION CALLING SIMULATOR (Lesson 6 Bridge: Why def Functions Power Modern AI Agents!)
    if (slide.layout === "ai-tools-play") {
      const TASKS = [
        {
          label: "高鐵速度 × 自由落體（資訊騎士物理）",
          prompt: "高鐵 350 公里開 1.5 小時平均時速多少？另外球自由落體掉 4 秒速度是多少？",
          toolCall: `hsr_speed(km=350, hr=1.5)  &  free_fall(sec=4)`,
          pyCode: `def hsr_speed(km, hr):\n    return round(km / hr, 1)\n\ndef free_fall(sec):\n    return round(9.8 * sec, 1)`,
          retVal: `{"hsr_kmh": 233.3, "fall_ms": 39.2}`,
          noToolReply: "純文字預測模式：可能隨口估一個大概數字（例如「大約 230 公里、落體約 40 公尺/秒」），遇到複雜小數容易有誤差！",
          withToolReply: "AI 呼叫你寫的 Python 函式後精準回覆：「高鐵平均時速為 233.3 公里/小時；自由落體 4 秒後速度為 39.2 公尺/秒（9.8 × 4）！」",
        },
        {
          label: "週年慶折扣 × 珍奶總帳",
          prompt: "幫我算外套 1,680 元打 85 折，再買 6 杯 65 元珍奶，總共要帶多少錢？",
          toolCall: `calc_checkout(coat=1680, rate=0.85, drinks=6, unit=65)`,
          pyCode: `def calc_checkout(coat, rate, drinks, unit):\n    return round(coat * rate) + drinks * unit`,
          retVal: `1818`,
          noToolReply: "純文字預測模式：沒有掛工具時若碰上 10 項商品連算，偶爾會漏算一項或進位不一致，而且沒辦法留下可重複驗證的程式！",
          withToolReply: "AI 呼叫你寫的 def 工具函式後精準回覆：「外套 85 折是 1,428 元，6 杯珍奶 390 元，合計剛好 1,818 元！」",
        },
        {
          label: "班級活動分帳（含零頭對帳）",
          prompt: "班遊點心總共 2,500 元、7 個人平分，每人付多少整數？會剩多少零頭？",
          toolCall: `split_budget(total=2500, people=7)`,
          pyCode: `def split_budget(total, people):\n    return {"each": total // people, "rem": total % people}`,
          retVal: `{"each": 357, "rem": 1}`,
          noToolReply: "純文字預測模式：可能只回答約 357.14 元，卻沒按你們班的規則明確拆分出「每人付整數＋剩餘零頭」！",
          withToolReply: "AI 呼叫你寫的 def 工具函式後精準回覆：「每人付 357 元，剩餘 1 元零頭（驗證 357 × 7 + 1 = 2,500，一毛不差）！」",
        },
      ];
      let idx = 0;
      let ranMode = null;

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="justify-content:space-between;gap:10px;">
            <div>
              <div class="card-h">選一個真實任務，看現代 AI Agent 怎麼呼叫你寫的 <code>def</code> 函式！</div>
              <div class="pill-bar" id="atp-list" style="margin:8px 0;">
                ${TASKS.map((t, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-ti="${i}">${esc(t.label)}</button>`).join("")}
              </div>
              <div id="atp-prompt" class="chat-bubble user" style="max-width:100%;margin-bottom:10px;"></div>
              <div class="btn-row" style="margin:0 0 10px;">
                <button type="button" class="btn btn-sm" id="atp-no-tool">純文字估計（不掛函式）</button>
                <button type="button" class="btn btn-sm btn-mint" id="atp-run-tool">掛上你寫的 Python def 工具執行 ▶</button>
              </div>
              <div id="atp-flow"></div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card violet">
              <div class="card-h">被 AI Agent 呼叫的 Python 工具箱（就是本課要學的 <code>def</code>！）</div>
              <div id="atp-code"></div>
            </div>
            <div class="w-card peach" style="flex:1;">
              <div class="card-h">2026 最強 AI 工程真相：Function Calling（函式呼叫）</div>
              <p style="margin:0;">現代最強的 AI Agent（像幫你訂機票、查股價、算帳的 AI 助理）背後都靠同一個祕密：<strong>AI 負責聽懂人話並決定傳什麼參數 → 真正把事情算準、查準的，就是工程師寫好的一顆顆 <code>def</code> 工具函式！</strong>學會寫乾淨的函式與三模組架構，你就擁有打造自己 AI 助理的鑰匙！</p>
            </div>
          </div>
        </div>`;

      const syncATP = () => {
        const t = TASKS[idx];
        body.querySelectorAll("#atp-list .pill-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.ti) === idx));
        $("atp-prompt").innerHTML = `<span class="chat-role-tag">使用者提問</span>${esc(t.prompt)}`;
        $("atp-code").innerHTML = renderCodeStatic(t.pyCode);
        if (!ranMode) {
          $("atp-flow").innerHTML = `<div class="console-box" style="margin:0;">點上方「掛上你寫的 Python def 工具執行 ▶」，親眼看 AI 大腦如何把參數傳進你的函式！</div>`;
        } else if (ranMode === "raw") {
          $("atp-flow").innerHTML = `<div class="chat-bubble ai hallu panel-pop" style="max-width:100%;"><span class="chat-role-tag">未掛工具（純文字接龍）</span>${esc(t.noToolReply)}</div>`;
        } else {
          $("atp-flow").innerHTML = `
            <div style="display:flex;flex-direction:column;gap:8px;" class="panel-pop">
              <div class="gate-msg-row" style="background:var(--violet-soft);border-color:var(--violet);color:var(--violet);">
                <span>步驟 1 · AI 決定呼叫你的工具</span><code>${esc(t.toolCall)}</code>
              </div>
              <div class="gate-msg-row" style="background:var(--sky-soft);border-color:var(--sky);color:var(--sky);">
                <span>步驟 2 · Python def 精準 return</span><code>${esc(t.retVal)}</code>
              </div>
              <div class="chat-bubble ai safe" style="max-width:100%;"><span class="chat-role-tag">步驟 3 · AI 結合精準結果回覆人類</span>${esc(t.withToolReply)}</div>
            </div>`;
        }
      };

      body.querySelectorAll("#atp-list .pill-btn").forEach((b) =>
        b.addEventListener("click", () => { idx = Number(b.dataset.ti); ranMode = null; syncATP(); }),
      );
      $("atp-no-tool").addEventListener("click", () => { ranMode = "raw"; syncATP(); });
      $("atp-run-tool").addEventListener("click", () => { ranMode = "tool"; syncATP(); fireConfetti(); });
      syncATP();
      return;
    }

    // 56. INTERACTIVE CODE FILL-IN-THE-BLANKS + LIVE PYODIDE RUNNER!
    if (slide.layout === "code-fill-run") {
      const cf = slide.codeFill;
      if (!cf) return;
      const saved = state.fills[cf.id] || {};
      const savedAns = saved.answers || {};
      const blankKeys = Object.keys(cf.blanks || {});

      const renderedLines = (cf.lines || [])
        .map((ln) => {
          const parts = ln.split(/(\{\{[a-zA-Z0-9_]+\}\})/g);
          return parts
            .map((part) => {
              const m = part.match(/^\{\{([a-zA-Z0-9_]+)\}\}$/);
              if (!m) return esc(part);
              const key = m[1];
              const spec = cf.blanks[key] || {};
              const val = savedAns[key] || "";
              const ph = spec.placeholder || "填程式碼";
              const phPx = ph.length * 16 + 26;
              const w = Math.max(spec.width ? Math.round(spec.width * 1.18) : 104, phPx);
              return `<input type="text" class="cf-blank" data-cfk="${esc(key)}" value="${esc(val)}" placeholder="${esc(ph)}" style="width:${w}px;" autocomplete="off" spellcheck="false" />`;
            })
            .join("");
        })
        .join("\n");

      body.innerHTML = `
        <div class="split-2">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card peach" style="padding:15px 18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="card-h" style="margin:0;">${esc(cf.title || "程式碼填空實跑任務")}</div>
                <span class="role-chip ${saved.passed ? "handout" : "student"}" id="cf-badge">${saved.passed ? "已完成填空並實跑" : `共 ${blankKeys.length} 格程式碼填空`}</span>
              </div>
              <p style="margin:8px 0 0;">${cf.story || ""}</p>
            </div>
            ${
              Array.isArray(cf.sampleInputs) && cf.sampleInputs.length
                ? `<div class="mc-input-bar">
                    <span style="color:var(--violet);">互動 input() 輸入資料：</span>
                    ${cf.sampleInputs
                      .map(
                        (item, idx) => `<label style="display:inline-flex;align-items:center;gap:4px;"><span>${esc(item.label)}</span><input type="text" class="text-input cf-in-val" data-in-idx="${idx}" value="${esc(item.value)}" style="width:${item.width || 90}px;padding:4px 8px;font-size:calc(15px * var(--fs-scale));" /></label>`,
                      )
                      .join("")}
                  </div>`
                : ""
            }
            <div class="w-card violet" style="padding:14px 16px;">
              <div class="card-h">填空完直接跑出真的 Python 結果！</div>
              <p style="margin:4px 0 8px;">不用一次從零硬敲，先把關鍵的語法與邏輯填進右側程式空格，按下 <strong>「檢查填空並實際執行程式 ▶」</strong> 就能立刻看見你的程式活起來！</p>
              ${cf.hint ? `<details><summary style="cursor:pointer;font-weight:800;color:var(--violet);">卡住了嗎？點我看小提示</summary><p style="margin:6px 0 0;font-weight:700;color:var(--ink-secondary);">${esc(cf.hint)}</p></details>` : ""}
            </div>
            ${slide.qa ? `<div id="cf-qa" style="flex:1;"></div>` : ""}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="cf-code-box" id="cf-code-box">${renderedLines}</div>
            <div class="btn-row" style="margin:0;">
              <button type="button" class="btn btn-primary" id="cf-run-btn">檢查填空並實際執行程式 ▶</button>
              <button type="button" class="btn btn-sm" id="cf-clear-btn">清空重填</button>
              <button type="button" class="btn btn-sm btn-amber" id="cf-sol-btn" style="${teacherMode ? "" : "display:none;"}">講師填入正解</button>
            </div>
            <div class="console-box" id="cf-console" style="margin:0;flex:1;min-height:115px;">把上方紫色空格填滿正確的 Python 程式碼，按下按鈕立刻檢查並真跑給你看！</div>
          </div>
        </div>`;

      const normAns = (s, cs) => {
        const cleaned = String(s || "").trim().replace(/\s+/g, " ");
        return cs ? cleaned : cleaned.toLowerCase();
      };

      const assembleCode = (ansMap) =>
        (cf.lines || [])
          .map((ln) => ln.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, k) => String(ansMap[k] || "").trim()))
          .join("\n");

      const runCheckAndExec = async () => {
        const inputs = Array.from(body.querySelectorAll(".cf-blank"));
        const ansMap = {};
        let rightCount = 0;
        const wrongHints = [];

        inputs.forEach((inp) => {
          const k = inp.dataset.cfk;
          const spec = cf.blanks[k] || {};
          const raw = inp.value.trim();
          ansMap[k] = raw;
          const ok = (spec.accept || []).some((acc) => normAns(raw, spec.caseSensitive) === normAns(acc, spec.caseSensitive));
          inp.classList.remove("ok", "bad");
          inp.classList.add(ok ? "ok" : "bad");
          if (ok) rightCount += 1;
          else wrongHints.push(spec.placeholder || k);
        });

        const allOk = rightCount === blankKeys.length && blankKeys.length > 0;
        const con = $("cf-console");
        const btn = $("cf-run-btn");

        if (!allOk) {
          con.classList.add("has-error");
          con.textContent = `目前答對 ${rightCount} / ${blankKeys.length} 格！\n標紅色的格子再檢查看看（提示區：${wrongHints.join("、")}），改好後再按一次執行！`;
          recordFill(cf.id, uid, cf.title, ansMap, false, `${rightCount}/${blankKeys.length}`);
          return;
        }

        btn.disabled = true;
        btn.textContent = "全對！啟動 Python 實跑中…";
        con.classList.remove("has-error");
        try {
          const fullCode = assembleCode(ansMap);
          const presetInputs = Array.from(body.querySelectorAll(".cf-in-val")).map((el) => el.value);
          const res = await runPythonScript(fullCode, presetInputs);
          if (res.error) {
            con.classList.add("has-error");
            con.textContent = `填空格式過關，但執行時發生狀況：\n${friendlyPyError(res.error)}`;
            recordFill(cf.id, uid, cf.title, ansMap, false, `${rightCount}/${blankKeys.length}`);
          } else {
            con.textContent = `[全對並成功執行！ ${rightCount}/${blankKeys.length}]\n\n程式實際輸出：\n${res.stdout.trim() || "（執行成功）"}`;
            recordFill(cf.id, uid, cf.title, ansMap, true, `${rightCount}/${blankKeys.length}`);
            $("cf-badge").className = "role-chip handout";
            $("cf-badge").textContent = "已完成填空並實跑";
            fireConfetti();
          }
        } catch (err) {
          con.classList.add("has-error");
          con.textContent = err.message;
        } finally {
          btn.disabled = false;
          btn.textContent = "檢查填空並實際執行程式 ▶";
        }
      };

      $("cf-run-btn").addEventListener("click", runCheckAndExec);
      $("cf-clear-btn").addEventListener("click", () => {
        body.querySelectorAll(".cf-blank").forEach((inp) => { inp.value = ""; inp.classList.remove("ok", "bad"); });
        $("cf-console").classList.remove("has-error");
        $("cf-console").textContent = "已清空空格！重新填入程式碼再按檢查實跑吧！";
      });
      $("cf-sol-btn").addEventListener("click", () => {
        body.querySelectorAll(".cf-blank").forEach((inp) => {
          const spec = cf.blanks[inp.dataset.cfk] || {};
          inp.value = (spec.accept && spec.accept[0]) || "";
        });
      });
      body.querySelectorAll(".cf-blank").forEach((inp) =>
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") runCheckAndExec(); }),
      );
      if (slide.qa) mountQABlock($("cf-qa"), slide.qa, uid);
      return;
    }

    // 57. INFORMATION LITERACY & AI ETHICS LAB (Lesson 1: Privacy, Lateral Reading, Deepfake, Honest Attribution)
    if (slide.layout === "info-literacy-lab") {
      const CASES = [
        {
          tag: "情境 1 · 個資與隱私保護",
          title: "把全班通訊錄（姓名＋電話＋身分證字號）貼進免費公開 AI 請它整理 Excel？",
          safe: false,
          explain: "高風險攔截！免費 AI 對話可能被用來訓練或外洩。正確資訊素養是「資料去識別化」：先把真實姓名換成「學生 A / B」、徹底刪掉身分證、密碼與私密照片再請 AI 幫忙寫整理程式！",
        },
        {
          tag: "情境 2 · 橫向閱讀（Lateral Reading）查證假消息",
          title: "社群瘋傳一張超像真的「明天停課公告截圖」，馬上轉發全班群組提醒大家？",
          safe: false,
          explain: "高風險攔截！現代 AI 3 秒就能生成逼真公文與假新聞。正確做法是「橫向閱讀」：不要只盯著截圖有多像真的，另開新分頁直接上學校官網或官方公告雙重查證！",
        },
        {
          tag: "情境 3 · AI 仿聲深偽（Deepfake）詐騙防禦",
          title: "收到聲音超像家人的語音訊息，急著叫你轉帳 3,000 元買遊戲點數或匯款？",
          safe: false,
          explain: "高風險攔截！現代 AI 只要 10 秒錄音就能精準模仿家人聲音。務必先掛斷，用自己手機裡原本存的號碼親自回撥，並約定一個只有家人知道的驗證暗號！",
        },
        {
          tag: "情境 4 · AI 協作的誠實標註與責任歸屬",
          title: "自己先寫好報告大綱，請 AI 協助檢查語句流暢度，自己查證數據並誠實標註有使用 AI 潤稿？",
          safe: true,
          explain: "滿分資訊素養！AI 時代不是禁用 AI，而是守住三大原則：① 保護個資、② 查證所有事實與數據、③ 誠實揭露 AI 協助範圍並對交出去的內容負完全責任！",
        },
      ];
      const picks = CASES.map(() => null);

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="gap:9px;justify-content:space-between;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="card-h" style="margin:0;">資訊素養實戰：你會「安全放行」還是「高風險攔截」？</div>
              <span class="role-chip student" id="il-score">已判定 0 / 4 題</span>
            </div>
            <div id="il-list" style="display:flex;flex-direction:column;gap:8px;"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="w-card sky" style="padding:14px 16px;">
              <div class="card-h">數位公民 4 大資訊素養護身符</div>
              <p style="margin:0;">
                <strong>1. 隱私最小化</strong>：身分證、帳號密碼、住址與未授權他人個資絕不丟進外部 AI。<br />
                <strong>2. 橫向查核</strong>：遇到聳動截圖或 AI 引用文獻，另開分頁查官方或第二獨立來源。<br />
                <strong>3. 防範深偽</strong>：聲音與影片都可被 AI 合成，遇金錢要求必用原管道回撥核實。<br />
                <strong>4. 誠實負責</strong>：善用 AI 當思考教練，但永遠自己把關事實並誠實標註協作方式！
              </p>
            </div>
            <div class="console-box" id="il-fb" style="margin:0;">點選左側每一張情境卡的「安全可做」或「高風險攔截」，立刻看資訊素養解析！</div>
            ${slide.qa ? `<div id="il-qa" style="flex:1;"></div>` : ""}
          </div>
        </div>`;

      const renderIL = () => {
        const done = picks.filter((x) => x !== null).length;
        const right = picks.filter((x, i) => x === CASES[i].safe).length;
        $("il-score").textContent = done === 4 ? `完成！答對 ${right} / 4 題` : `已判定 ${done} / 4 題`;
        $("il-score").className = `role-chip ${done === 4 && right === 4 ? "handout" : "student"}`;
        $("il-list").innerHTML = CASES.map((c, i) => {
          const pk = picks[i];
          const ok = pk !== null && pk === c.safe;
          const border = pk === null ? "" : ok ? "border-color:var(--mint);background:#ecfdf5;" : "border-color:var(--coral);background:#fff1f2;";
          return `<div class="w-card" style="padding:10px 13px;gap:6px;${border}">
            <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:900;color:var(--violet);">${esc(c.tag)}</div>
            <div style="font-size:calc(15.8px * var(--fs-scale));font-weight:800;line-height:1.45;">${esc(c.title)}</div>
            <div class="btn-row" style="margin:2px 0 0;">
              <button type="button" class="btn btn-sm ${pk === true ? (ok ? "btn-mint" : "btn-primary") : ""}" data-ili="${i}" data-ilv="true">安全可做</button>
              <button type="button" class="btn btn-sm ${pk === false ? (ok ? "btn-mint" : "btn-primary") : ""}" data-ili="${i}" data-ilv="false">高風險！立刻攔截</button>
              ${pk !== null ? `<span style="font-size:calc(15px * var(--fs-scale));font-weight:900;color:${ok ? "var(--mint)" : "var(--coral)"};">${ok ? "[判斷正確]" : "[小心踩雷!]"}</span>` : ""}
            </div>
          </div>`;
        }).join("");

        $("il-list").querySelectorAll("[data-ili]").forEach((b) =>
          b.addEventListener("click", () => {
            const i = Number(b.dataset.ili);
            const v = b.dataset.ilv === "true";
            picks[i] = v;
            renderIL();
            const ok = v === CASES[i].safe;
            const fb = $("il-fb");
            fb.classList.toggle("has-error", !ok);
            fb.textContent = `${ok ? "[判斷精準！]" : "[再想一下！]"} ${CASES[i].tag}\n${CASES[i].explain}`;
            if (picks.every((x, idx) => x === CASES[idx].safe)) fireConfetti();
          }),
        );
      };
      renderIL();
      if (slide.qa) mountQABlock($("il-qa"), slide.qa, uid);
      return;
    }

    // 58. LOGIC THINKING LAB 1: WASON COUNTEREXAMPLE CARDS + OR vs XOR + SUFFICIENT/NECESSARY (From Telearn Logic Pack Units 03, 04, 07!)
    if (slide.layout === "logic-cards-lab") {
      let tab = "wason";
      body.innerHTML = `
        <div class="pill-bar" id="lc-tabs">
          <button type="button" class="pill-btn active" data-lc="wason">思考實驗 1 · Jane 的卡片規則（抓反例思維！）</button>
          <button type="button" class="pill-btn" data-lc="xor">思考實驗 2 · 日常「或 OR」vs「互斥或 XOR」× 充分必要條件</button>
        </div>
        <div id="lc-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountWason = () => {
        const CARDS = [
          { face: "A", back: "6", type: "母音 (P 真)", must: true, note: "必翻！若背面是奇數就違反「母音 → 偶數」。" },
          { face: "K", back: "5", type: "子音 (P 假)", must: false, note: "不用翻！規則沒限制子音背面要配什麼數。" },
          { face: "4", back: "M", type: "偶數 (Q 真)", must: false, note: "不用翻！背面不管配母音還是子音都不違規（這是最常見的陷阱！）。" },
          { face: "7", back: "E", type: "奇數 (Q 假)", must: true, note: "必翻！背面竟然藏著母音 E → 抓到「母音配奇數」反例！" },
        ];
        const picked = new Set();
        let revealed = false;
        let amcAns = null;

        const drawWason = () => {
          $("lc-stage").innerHTML = `
            <div class="split-2">
              <div class="w-card" style="justify-content:space-between;gap:10px;">
                <div>
                  <div class="card-h">經典瓦森卡片謎題：Jane 的四張牌</div>
                  <p style="margin:4px 0 8px;">每張卡一面是英文字母、另一面是整數。規則說：<strong>「如果一面是母音（A, E, I, O, U），那麼另一面一定是偶數！」</strong><br />請問：還沒偷看背面以前，<strong>最少要翻開哪幾張卡</strong>，才能 100% 檢查這組卡有沒有違規？</p>
                  <div class="wason-row" id="wc-row">
                    ${CARDS.map((c, i) => {
                      const isP = picked.has(i);
                      let cls = isP ? "picked" : "";
                      if (revealed) cls = isP === c.must ? "revealed-ok" : "revealed-bad";
                      return `<div class="wason-card ${cls}" data-wi="${i}">
                        <div style="font-size:calc(13.8px * var(--fs-scale));font-weight:800;color:var(--muted);">${esc(c.type)}</div>
                        <div class="wason-face">${esc(c.face)}</div>
                        <div style="margin-top:6px;font-size:calc(15px * var(--fs-scale));font-weight:900;color:${revealed ? (c.face === "7" ? "var(--coral)" : "var(--mint)") : isP ? "var(--violet)" : "var(--muted)"};">
                          ${revealed ? `背面：${c.back}` : isP ? "已選中要翻" : "點擊選取"}
                        </div>
                      </div>`;
                    }).join("")}
                  </div>
                  <div class="btn-row" style="margin-top:8px;">
                    <button type="button" class="btn btn-primary" id="wc-check">翻開選中的卡片驗證規則 ▶</button>
                    <button type="button" class="btn btn-sm" id="wc-reset">重新選擇</button>
                  </div>
                </div>
                <div class="console-box" id="wc-log" style="margin:0;">點選你認為「非翻不可」的卡片（可複選），再按「翻開選中的卡片驗證規則 ▶」！</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div class="w-card violet">
                  <div class="card-h">${revealed ? "為什麼 90% 的人都錯選 A 和 4？（邏輯思考 × AI 審查核心！）" : "邏輯盲點揭密（先翻牌再解鎖！）"}</div>
                  ${revealed
                    ? `<p style="margin:0;">
                        1. <strong>條件命題 <code>P → Q</code> 只有一種情況為假：<code>P 真且 Q 假</code>（反例！）</strong>。<br />
                        2. 翻 <code>4</code> 只會看到「支持規則」的例子（確認偏誤），根本抓不到反例；唯有翻開 <strong><code>A</code>（檢查 P 真）</strong> 與 <strong><code>7</code>（逆否命題：檢查 Q 假會不會藏 P 真）</strong> 才能守住所有漏洞！<br />
                        3. <strong>問 AI 與驗程式完全一樣</strong>：不要只測溫柔的正常例子，要主動翻開「7 號卡片」去找反例！
                      </p>`
                    : `<p style="margin:0;color:var(--ink-secondary);">先在左側憑直覺點選你認為「非翻不可」的卡片，再按<strong>「翻開選中的卡片驗證規則 ▶」</strong>！翻開後這裡會自動解鎖背後的心理學盲點與 AI 驗證心法。</p>`}
                </div>
                <div class="w-card peach" style="flex:1;">
                  <div class="card-h">加碼快答（AMC 1985 原題）：換成 5 張卡 [P] [Q] [3] [4] [6]</div>
                  <p style="margin:4px 0 8px;">規則不變（母音 → 偶數）。Mary <strong>只翻了其中 1 張卡</strong>，就當場證明 Jane 說錯了！她翻的是哪一張？</p>
                  <div class="btn-row" id="wc-amc" style="margin:0;">
                    ${["P", "Q", "3", "4", "6"].map((lbl) => `<button type="button" class="btn btn-sm ${amcAns === lbl ? (lbl === "3" ? "btn-mint" : "btn-primary") : ""}" data-amc="${lbl}">翻開 [ ${lbl} ]</button>`).join("")}
                  </div>
                  <div id="wc-amc-fb" style="margin-top:8px;font-size:calc(15px * var(--fs-scale));font-weight:800;color:var(--ink-secondary);"></div>
                </div>
              </div>
            </div>`;

          body.querySelectorAll("#wc-row .wason-card").forEach((el) =>
            el.addEventListener("click", () => {
              if (revealed) return;
              const i = Number(el.dataset.wi);
              if (picked.has(i)) picked.delete(i);
              else picked.add(i);
              drawWason();
            }),
          );
          $("wc-check").addEventListener("click", () => {
            if (picked.size === 0) { showToast("請先點選至少 1 張卡片喔！"); return; }
            revealed = true;
            drawWason();
            const exact = picked.size === 2 && picked.has(0) && picked.has(3);
            const log = $("wc-log");
            log.classList.toggle("has-error", !exact);
            log.textContent = exact
              ? "[邏輯滿分！精準選中 A 與 7！]\n• A（母音）背面 6 → 過關；\n• 7（奇數）背面竟藏著母音 E → 當場抓出「母音配奇數」反例！\n• K 與 4 完全不用翻，一滴力氣都沒浪費！"
              : `[抓到邏輯盲點！]\n正確最少組合是「A 和 7」！\n• 翻 4（背面 M）或 K（背面 5）完全不會違反「母音 → 偶數」；\n• 真正的反例「母音 E 配奇數 7」就躲在 7 的背面！`;
            if (exact) fireConfetti();
          });
          $("wc-reset").addEventListener("click", () => { picked.clear(); revealed = false; drawWason(); });
          body.querySelectorAll("#wc-amc [data-amc]").forEach((b) =>
            b.addEventListener("click", () => {
              amcAns = b.dataset.amc;
              drawWason();
              const fb = $("wc-amc-fb");
              fb.style.color = amcAns === "3" ? "var(--mint)" : "var(--coral)";
              fb.textContent = amcAns === "3"
                ? "答對了！只有奇數 [3] 的背面有可能藏著母音（形成反例）；P、Q 是子音，4、6 已是偶數，背面是什麼都不違規！"
                : `再想一下！[${amcAns}] 背面不管印什麼，都不可能形成「母音配奇數」的反例喔！`;
              if (amcAns === "3") fireConfetti();
            }),
          );
          if (amcAns) {
            const fb = $("wc-amc-fb");
            fb.style.color = amcAns === "3" ? "var(--mint)" : "var(--coral)";
            fb.textContent = amcAns === "3"
              ? "答對了！只有奇數 [3] 的背面有可能藏著母音（形成反例）；P、Q 是子音，4、6 已是偶數，背面是什麼都不違規！"
              : `再想一下！[${amcAns}] 背面不管印什麼，都不可能形成「母音配奇數」的反例喔！`;
          }
        };
        drawWason();
      };

      const mountXor = () => {
        const ITEMS = [
          {
            q: "1. 餐廳套餐寫著「附餐：紅茶『或』綠茶」，能兩杯都拿嗎？這是哪種邏輯？",
            opts: ["包容或 OR (a or b)", "互斥或 XOR (a != b)"],
            ans: 1,
            exp: "這是互斥或 XOR！日常中文常把「二選一」講成「或」，但寫程式時若寫 a or b 會讓兩者都 True 過關，必須寫 a != b（恰一個成立）！",
          },
          {
            q: "2. 商店規定「持學生證『或』會員卡享 9 折」，同時帶兩張的人可以打折嗎？",
            opts: ["包容或 OR (a or b)", "互斥或 XOR (a != b)"],
            ans: 0,
            exp: "這是包容或 OR！兩張都有當然也算，在 Python 直接寫 has_student_id or has_member！",
          },
          {
            q: "3. 「如果一個數是 4 的倍數（P），它一定是偶數（Q）」——那可以倒推「偶數一定是 4 的倍數」嗎？",
            opts: ["可以雙向互推（充要條件）", "不行！P 是充分條件，反例有 2、6、10"],
            ans: 1,
            exp: "方向絕不能亂倒推！P → Q 成立時，P 是充分條件、Q 是必要條件；只要舉出一個反例（例如 6 是偶數卻不是 4 的倍數）就能秒殺倒推錯誤！",
          },
          {
            q: "4. 「整數 n 是偶數（P）」與「n % 2 == 0（Q）」之間的邏輯關係是？",
            opts: ["充要條件（P ⇔ Q，雙向皆成立）", "只有單向充分，無法反推"],
            ans: 0,
            exp: "完全正確！偶數必滿足 n % 2 == 0，反過來滿足 n % 2 == 0 也必定是偶數，雙向等價就是充要條件！",
          },
        ];
        const chosen = ITEMS.map(() => null);

        const drawXor = () => {
          $("lc-stage").innerHTML = `
            <div class="split-2">
              <div class="w-card" style="gap:8px;">
                <div class="card-h">4 題生活邏輯辨識：或（OR）、互斥或（XOR）與充分必要</div>
                ${ITEMS.map((it, i) => {
                  const pk = chosen[i];
                  const ok = pk === it.ans;
                  return `<div class="w-card" style="padding:9px 12px;gap:6px;${pk === null ? "" : ok ? "border-color:var(--mint);background:#ecfdf5;" : "border-color:var(--coral);background:#fff1f2;"}">
                    <div style="font-size:calc(15.8px * var(--fs-scale));font-weight:800;">${esc(it.q)}</div>
                    <div class="btn-row" style="margin:0;">
                      ${it.opts.map((o, oi) => `<button type="button" class="btn btn-sm ${pk === oi ? (ok ? "btn-mint" : "btn-primary") : ""}" data-xi="${i}" data-xo="${oi}">${esc(o)}</button>`).join("")}
                    </div>
                  </div>`;
                }).join("")}
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div class="w-card sky">
                  <div class="card-h">對照 Python：三個連接詞絕不能互換！</div>
                  ${renderCodeStatic(`# 假設 a = True, b = True
a and b   # True（兩者都要成立）
a or b    # True（至少一個成立，兩者都行）
a != b    # False（互斥或 XOR：恰一個成立，不能都要！）`)}
                </div>
                <div class="console-box" id="lc-xor-fb" style="margin:0;flex:1;">點擊左側 4 題選項，看日常中文邏輯跟 Python 條件的精準對應！</div>
              </div>
            </div>`;
          body.querySelectorAll("[data-xi]").forEach((b) =>
            b.addEventListener("click", () => {
              const i = Number(b.dataset.xi);
              const o = Number(b.dataset.xo);
              chosen[i] = o;
              drawXor();
              const ok = o === ITEMS[i].ans;
              const fb = $("lc-xor-fb");
              fb.classList.toggle("has-error", !ok);
              fb.textContent = `${ok ? "[完全正確！]" : "[再檢查一下方向或互斥性！]"}\n${ITEMS[i].exp}`;
              if (chosen.every((v, idx) => v === ITEMS[idx].ans)) fireConfetti();
            }),
          );
        };
        drawXor();
      };

      const switchLC = (t) => {
        tab = t;
        body.querySelectorAll("#lc-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.lc === t));
        if (t === "wason") mountWason();
        else mountXor();
      };
      body.querySelectorAll("#lc-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchLC(b.dataset.lc)));
      switchLC("wason");
      return;
    }

    // 59. LOGIC THINKING LAB 2: LIAR VILLAGE (KNIGHTS & KNAVES + PROOF BY CONTRADICTION + UNSOLVABLE + PARADOX + PYTHON SOLVER!)
    if (slide.layout === "liar-village-lab") {
      let lvTab = "p1";
      body.innerHTML = `
        <div class="pill-bar" id="lv-tabs">
          <button type="button" class="pill-btn active" data-lv="p1">關卡 1 · 兩人的秘密（反證法入門）</button>
          <button type="button" class="pill-btn" data-lv="p2">關卡 2 · 消失的唯一解（無解陷阱！）</button>
          <button type="button" class="pill-btn" data-lv="p3">關卡 3 · 說謊者＆理髮師悖論（邏輯邊界）</button>
        </div>
        <div id="lv-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountP1 = () => {
        let aIsK = true;
        let bIsK = true;

        const drawP1 = () => {
          const stmtA = !bIsK; // A: "B 是無賴"
          const stmtB = aIsK !== bIsK; // B: "我們兩人身分不同"
          const aOk = aIsK === stmtA;
          const bOk = bIsK === stmtB;
          const solved = aOk && bOk;

          $("lv-stage").innerHTML = `
            <div class="split-2">
              <div class="w-card" style="justify-content:space-between;gap:10px;">
                <div>
                  <div class="card-h">村規：騎士（K）必說真話、無賴（N）必說假話（<code>身分 == 證詞真假</code>）</div>
                  <p style="margin:4px 0 10px;">點擊下方按鈕切換 A 和 B 的假設身分，用<strong>反證法</strong>找出唯一不衝突的組合！</p>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <div class="villager-card ${aIsK ? "is-k" : "is-n"}">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong>村民 A</strong>
                        <button type="button" class="btn btn-sm ${aIsK ? "btn-violet" : "btn-primary"}" id="lv1-a">${aIsK ? "假設：騎士 K" : "假設：無賴 N"}</button>
                      </div>
                      <div style="font-weight:800;">證詞：「B 是無賴。」</div>
                      <div style="font-size:calc(15px * var(--fs-scale));font-weight:900;color:${aOk ? "var(--mint)" : "var(--coral)"};">
                        證詞為${stmtA ? "真" : "假"} → ${aOk ? "[符合 A 的身分！]" : "[衝突！違反村規]"}
                      </div>
                    </div>
                    <div class="villager-card ${bIsK ? "is-k" : "is-n"}">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong>村民 B</strong>
                        <button type="button" class="btn btn-sm ${bIsK ? "btn-violet" : "btn-primary"}" id="lv1-b">${bIsK ? "假設：騎士 K" : "假設：無賴 N"}</button>
                      </div>
                      <div style="font-weight:800;">證詞：「我們兩人身分不同。」</div>
                      <div style="font-size:calc(15px * var(--fs-scale));font-weight:900;color:${bOk ? "var(--mint)" : "var(--coral)"};">
                        證詞為${stmtB ? "真" : "假"} → ${bOk ? "[符合 B 的身分！]" : "[衝突！違反村規]"}
                      </div>
                    </div>
                  </div>
                </div>
                <div class="console-box ${solved ? "" : "has-error"}" style="margin:0;">
                  ${solved
                    ? "[破案成功！唯一合法解：A = 無賴 N、B = 騎士 K！]\n反證法推演：若假設 A 是騎士，則 B 必為無賴，但兩人不同會讓 B 說了真話（矛盾！）；因此 A 只能是無賴，進而推出 B 是騎士！"
                    : `[目前假設 (${aIsK ? "K" : "N"}, ${bIsK ? "K" : "N"}) 出現矛盾！] 點擊上方身分按鈕繼續測試其他組合！`}
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div class="w-card violet">
                  <div class="card-h">神來一筆：用 4 行 Python 枚舉秒解整個說謊村莊！</div>
                  ${renderCodeStatic(`for A in [True, False]:          # True=騎士, False=無賴
    for B in [True, False]:
        if (A == (not B)) and (B == (A != B)):
            print("合法解 -> A是騎士?", A, "| B是騎士?", B)`)}
                  <div class="btn-row" style="margin-top:8px;">
                    <button type="button" class="btn btn-sm btn-mint" id="lv1-py-btn">用 Python 真跑枚舉驗證 ▶</button>
                  </div>
                </div>
                <div class="console-box" id="lv1-py-out" style="margin:0;flex:1;">按上方「用 Python 真跑枚舉驗證 ▶」，看電腦 0.001 秒窮舉 4 種組合幫你驗算！</div>
              </div>
            </div>`;

          $("lv1-a").addEventListener("click", () => { aIsK = !aIsK; drawP1(); if (!aIsK && bIsK) fireConfetti(); });
          $("lv1-b").addEventListener("click", () => { bIsK = !bIsK; drawP1(); if (!aIsK && bIsK) fireConfetti(); });
          $("lv1-py-btn").addEventListener("click", async () => {
            const out = $("lv1-py-out");
            out.textContent = "Python 枚舉執行中…";
            const res = await runPythonScript(`for A in [True, False]:\n    for B in [True, False]:\n        if (A == (not B)) and (B == (A != B)):\n            print("唯一合法解 -> A:", "騎士K" if A else "無賴N", "| B:", "騎士K" if B else "無賴N")`);
            out.textContent = res.error ? friendlyPyError(res.error) : `Python 枚舉輸出：\n${res.stdout.trim()}`;
          });
        };
        drawP1();
      };

      const mountP2 = () => {
        // Classic logic trap: "恰好只有一位騎士" A:"B是騎士" B:"C是騎士" C:"A是無賴" -> ALL 3 FAIL -> UNSOLVABLE!
        const CANDIDATES = [
          { code: "KNN", vals: [true, false, false] },
          { code: "NKN", vals: [false, true, false] },
          { code: "NNK", vals: [false, false, true] },
        ];
        let candIdx = 0;
        const checked = new Set([0]);
        let declared = false;

        const drawP2 = () => {
          const [a, b, c] = CANDIDATES[candIdx].vals;
          const sA = b; // A: B是騎士
          const sB = c; // B: C是騎士
          const sC = !a; // C: A是無賴
          const okA = a === sA, okB = b === sB, okC = c === sC;

          $("lv-stage").innerHTML = `
            <div class="split-2">
              <div class="w-card" style="justify-content:space-between;gap:10px;">
                <div>
                  <div class="card-h">經典邏輯陷阱：「唯一的騎士」（題名說唯一，真的有解嗎？）</div>
                  <p style="margin:4px 0 8px;">附加限制：<strong>三人之中「恰好只有一位騎士」</strong>！所以只剩 3 組候選（KNN、NKN、NNK）。請把 3 組全部點過檢查！</p>
                  <div class="pill-bar" id="lv2-cands" style="margin-bottom:8px;">
                    ${CANDIDATES.map((cd, i) => `<button type="button" class="pill-btn ${i === candIdx ? "active" : ""}" data-ci="${i}">測試候選 ${cd.code} ${checked.has(i) ? "(已查)" : ""}</button>`).join("")}
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                    <div class="villager-card ${a ? "is-k" : "is-n"}">
                      <strong>A (${a ? "騎士 K" : "無賴 N"})</strong>
                      <div>說：「B 是騎士」</div>
                      <div style="font-size:calc(15px * var(--fs-scale));font-weight:900;color:${okA ? "var(--mint)" : "var(--coral)"};">句話${sA ? "真" : "假"} → ${okA ? "相符" : "衝突!"}</div>
                    </div>
                    <div class="villager-card ${b ? "is-k" : "is-n"}">
                      <strong>B (${b ? "騎士 K" : "無賴 N"})</strong>
                      <div>說：「C 是騎士」</div>
                      <div style="font-size:calc(15px * var(--fs-scale));font-weight:900;color:${okB ? "var(--mint)" : "var(--coral)"};">句話${sB ? "真" : "假"} → ${okB ? "相符" : "衝突!"}</div>
                    </div>
                    <div class="villager-card ${c ? "is-k" : "is-n"}">
                      <strong>C (${c ? "騎士 K" : "無賴 N"})</strong>
                      <div>說：「A 是無賴」</div>
                      <div style="font-size:calc(15px * var(--fs-scale));font-weight:900;color:${okC ? "var(--mint)" : "var(--coral)"};">句話${sC ? "真" : "假"} → ${okC ? "相符" : "衝突!"}</div>
                    </div>
                  </div>
                </div>
                <div class="btn-row" style="margin:0;">
                  <button type="button" class="btn btn-primary" id="lv2-declare">三組全衝突 → 宣告本題「無解」！ ▶</button>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div class="w-card peach">
                  <div class="card-h">為什麼這題對「寫程式與用 AI」超級重要？</div>
                  <p style="margin:0;">很多人（包括舊 AI！）看到題目標題寫「唯一的騎士」，就會硬湊一個「看起來最像的答案」。但嚴謹的邏輯思維告訴我們：<strong>把所有候選查完都衝突，結論就是「無解（規格本身互相矛盾）」！</strong></p>
                </div>
                <div class="console-box" id="lv2-log" style="margin:0;flex:1;">${
                  declared
                    ? "[完美判定：本題無解！]\n• KNN：A 是騎士卻說假話（衝突）\n• NKN：三人全員違反村規（衝突）\n• NNK：B 是無賴卻說真話（衝突）\n全部 3 組合法候選都被排除 → 規格本身自相矛盾！"
                    : `已檢查 ${checked.size} / 3 組候選（目前 ${CANDIDATES[candIdx].code} 出現衝突！）。把 3 組都點開確認後，按下「宣告本題無解！」`
                }</div>
              </div>
            </div>`;

          body.querySelectorAll("#lv2-cands .pill-btn").forEach((b) =>
            b.addEventListener("click", () => { candIdx = Number(b.dataset.ci); checked.add(candIdx); drawP2(); }),
          );
          $("lv2-declare").addEventListener("click", () => {
            if (checked.size < 3) {
              showToast("嚴謹邏輯規範：請先把 KNN、NKN、NNK 三組候選全部點開確認完再宣告無解喔！");
              return;
            }
            declared = true;
            drawP2();
            fireConfetti();
          });
        };
        drawP2();
      };

      const mountP3 = () => {
        let modeP = "liar";
        let assume = null;
        const drawP3 = () => {
          const isLiar = modeP === "liar";
          let resText = "點下方「假設它為真」或「假設它為假」，親眼看自我指涉怎麼繞成死結！";
          if (assume !== null) {
            if (isLiar) {
              resText = assume
                ? "[假設 L「這句話是假的」為真] → 既然它說的是真的，那這句話必須是「假的」→ 跟假設衝突！（真 → 假 → 真 → 假 無限反轉！）"
                : "[假設 L「這句話是假的」為假] → 既然它說「我是假的」這件事是錯的，那這句話其實是「真的」→ 又衝突！（這就是語意悖論！）";
            } else {
              resText = assume
                ? "[假設理髮師「幫自己刮鬍子」] → 但規則說他「只幫不替自己刮鬍子的人刮」！他既然幫自己刮了，就不該幫自己刮 → 矛盾！"
                : "[假設理髮師「不幫自己刮鬍子」] → 那他就成了「不替自己刮鬍子的人」，依規則他必須幫自己刮 → 又矛盾！（所以滿足這條規則的理髮師根本不可能存在！）";
            }
          }
          $("lv-stage").innerHTML = `
            <div class="split-2">
              <div class="w-card" style="justify-content:space-between;gap:10px;">
                <div>
                  <div class="pill-bar" id="lv3-mode" style="margin-bottom:8px;">
                    <button type="button" class="pill-btn ${isLiar ? "active" : ""}" data-pm="liar">說謊者悖論（這句話是假的）</button>
                    <button type="button" class="pill-btn ${!isLiar ? "active" : ""}" data-pm="barber">理髮師悖論（訂規則的陷阱）</button>
                  </div>
                  <div class="w-card violet" style="padding:14px 16px;margin-bottom:10px;">
                    <div class="card-h">${isLiar ? "句子 L：「這句話是假的。」" : "村規：理髮師「幫所有、且只幫不替自己刮鬍子的人刮鬍子」。"}</div>
                    <p style="margin:4px 0 0;">${isLiar ? "如果我們硬要給它貼上「真 (True)」或「假 (False)」其中一張標籤，會發生什麼事？" : "請問：這位理髮師自己也是村民，他到底「幫不幫自己刮鬍子」？"}</p>
                  </div>
                  <div class="btn-row" style="margin:0;">
                    <button type="button" class="btn btn-sm btn-primary" id="lv3-t">${isLiar ? "假設 L 為真 (True) ▶" : "假設他幫自己刮 ▶"}</button>
                    <button type="button" class="btn btn-sm btn-violet" id="lv3-f">${isLiar ? "假設 L 為假 (False) ▶" : "假設他不幫自己刮 ▶"}</button>
                  </div>
                </div>
                <div class="console-box ${assume !== null ? "has-error" : ""}" style="margin:0;">${esc(resText)}</div>
              </div>
              <div class="w-card sky" style="justify-content:center;">
                <div class="card-h">從趣味悖論直通電腦科學最深奧的發現！</div>
                <p>1. <strong>不是所有自我指涉都會爆炸</strong>（例：「這句話有八個中文字」是普通真命題），但「否定自己」的自我指涉會讓二值邏輯系統打死結！<br />2. <strong>跟電腦科學的關聯</strong>：電腦科學之父<strong>圖靈（Alan Turing）</strong>正是利用完全相同的「反證＋自我指涉」技巧，證明了<strong>「停機問題（Halting Problem）」</strong>——世界上永遠不可能寫出一支 100% 預測「任何程式會不會進入無窮迴圈」的萬能檢查器！<br />3. 這也是為什麼即使未來 AI 再強大，<strong>邏輯邊界與系統設計</strong>永遠充滿值得探索的智慧！</p>
              </div>
            </div>`;

          body.querySelectorAll("#lv3-mode .pill-btn").forEach((b) =>
            b.addEventListener("click", () => { modeP = b.dataset.pm; assume = null; drawP3(); }),
          );
          $("lv3-t").addEventListener("click", () => { assume = true; drawP3(); });
          $("lv3-f").addEventListener("click", () => { assume = false; drawP3(); });
        };
        drawP3();
      };

      const switchLV = (next) => {
        lvTab = next;
        body.querySelectorAll("#lv-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.lv === next));
        if (next === "p1") mountP1();
        else if (next === "p2") mountP2();
        else mountP3();
      };
      body.querySelectorAll("#lv-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchLV(b.dataset.lv)));
      switchLV("p1");
      return;
    }

    // 60. FOUNDATIONAL LESSON 1 LAB: print(), input(), QUOTES, COMMENTS & I/O LOGIC!
    if (slide.layout === "io-basics-lab") {
      let ioTab = "print";
      body.innerHTML = `
        <div class="pill-bar" id="iob-tabs">
          <button type="button" class="pill-btn active" data-iob="print">1. print() 印出邏輯、引號、註解與 f-string</button>
          <button type="button" class="pill-btn" data-iob="input">2. input() 讀取邏輯與「必轉型」鐵律</button>
          <button type="button" class="pill-btn" data-iob="errors">3. 新手必看：4 大常見紅字錯誤與解法</button>
        </div>
        <div id="iob-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountPrint = () => {
        const PRESETS = [
          { label: "基本印出與註解 #", code: `# 井字號後面是註解，電腦會自動跳過！\nprint("哈囉 Python！")   # 文字一定要加引號\nprint(100 + 25)          # 數字不加引號才會算數學\nprint("100 + 25")        # 加了引號就只是純文字` },
          { label: "逗號 vs 加號差異", code: `name = "小明"\nscore = 95\nprint("你好", name, "得分", score)   # 逗號：自動加空格、可混數字\nprint("你好" + name)                  # 加號：緊密相連（只能文字+文字！）` },
          { label: "超好用 f-string", code: `drink = "珍珠奶茶"\ncups = 3\nprice = 65\n# 在引號前加一個 f，大括號 { } 裡直接放變數或算式！\nprint(f"點餐：{drink} x {cups} 杯，共 {cups * price} 元")` },
          { label: "sep 與 end 控制格式", code: `print("2026", "12", "22", sep="-")   # sep 改掉中間分隔字元\nprint("載入中", end="...")            # end 改掉結尾（預設是換行）\nprint("完成！")` },
        ];
        $("iob-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:8px;">
              <div class="card-h"><code>print()</code> 必學 5 大重點（寫程式跟使用者對話的嘴巴！）</div>
              <table class="ref-table">
                <thead><tr><th>寫法</th><th>執行效果與關鍵規則</th></tr></thead>
                <tbody>
                  <tr><td><code>print("文字")</code></td><td>印出文字必須用成對的英文單引號 <code>' '</code> 或雙引號 <code>" "</code> 包住。</td></tr>
                  <tr><td><code>print(a, b)</code></td><td>用<strong>逗號</strong>隔開多項：自動加 1 個空格，而且可以混印文字和數字！</td></tr>
                  <tr><td><code>print("A" + "B")</code></td><td>用<strong>加號</strong>拼接：中間沒空格，且兩邊都必須是字串 <code>str</code>。</td></tr>
                  <tr><td><code>print(f"共 {n} 元")</code></td><td><strong>f-string</strong>：引號前加 <code>f</code>，大括號 <code>{}</code> 裡直接塞變數或算式，最乾淨！</td></tr>
                  <tr><td><code># 這是註解</code></td><td>寫給人類看的說明，電腦執行時完全略過。</td></tr>
                </tbody>
              </table>
            </div>
            <div class="w-card violet" style="justify-content:space-between;gap:8px;">
              <div>
                <div class="card-h">即時試跑台：點選範例或自己改寫，馬上跑出結果！</div>
                <div class="pill-bar" id="iob-presets" style="margin-top:6px;">
                  ${PRESETS.map((p, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-pi="${i}">${esc(p.label)}</button>`).join("")}
                </div>
                <textarea class="code-input" id="iob-ta"></textarea>
                <div class="btn-row">
                  <button type="button" class="btn btn-primary" id="iob-run">立即執行試跑 ▶</button>
                  <button type="button" class="btn btn-sm" id="iob-colab" style="background:#eef6ff;border-color:#bfdbfe;color:#1d4ed8;">在空白筆記本繼續玩 ↗</button>
                </div>
              </div>
              <div class="console-box" id="iob-out" style="margin:0;">按下「立即執行試跑 ▶」親眼看 print() 怎麼輸出！</div>
            </div>
          </div>`;

        const ed = mountCodeMirror($("iob-ta"), PRESETS[0].code);
        body.querySelectorAll("#iob-presets .pill-btn").forEach((b) =>
          b.addEventListener("click", () => {
            const idx = Number(b.dataset.pi);
            body.querySelectorAll("#iob-presets .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
            ed.set(PRESETS[idx].code);
          }),
        );
        $("iob-colab").addEventListener("click", () => openInColabLab(ed.get(), "print與input練習", []));
        $("iob-run").addEventListener("click", async () => {
          const out = $("iob-out");
          out.classList.remove("has-error");
          out.textContent = "執行中…";
          const res = await runPythonScript(ed.get(), []);
          if (res.error) { out.classList.add("has-error"); out.textContent = friendlyPyError(res.error); }
          else out.textContent = `輸出結果：\n${res.stdout.trim() || "（無輸出）"}`;
        });
      };

      const mountInput = () => {
        let testVal = "100";
        $("iob-stage").innerHTML = `
          <div class="pipe-track" style="margin-bottom:2px;">
            <div class="pipe-node lit"><strong>1. 顯示提示字</strong><div><code>input("請輸入金額：")</code></div></div>
            <div class="pipe-arrow lit">→</div>
            <div class="pipe-node"><strong>2. 暫停等鍵盤</strong><div>等你打字並按 Enter</div></div>
            <div class="pipe-arrow lit">→</div>
            <div class="pipe-node lit-err"><strong>3. 永遠變字串 str</strong><div>變成 <code id="iob-pipe-val"></code></div></div>
            <div class="pipe-arrow lit">→</div>
            <div class="pipe-node lit-mint"><strong>4. 存入變數 / 轉型</strong><div>要算數學必包 <code>int()</code></div></div>
          </div>
          <div class="split-2">
            <div class="w-card peach" style="gap:10px;">
              <div class="card-h">現場對比實驗：輸入一個數字，看「沒轉型 vs 有轉型」差多大！</div>
              <label style="font-weight:800;display:flex;align-items:center;gap:10px;">
                <span>假設使用者在鍵盤輸入：</span>
                <input type="text" class="text-input" id="iob-in-val" value="${esc(testVal)}" style="width:130px;font-family:var(--font-mono);" />
              </label>
              <div id="iob-in-preview" style="display:flex;flex-direction:column;gap:8px;"></div>
            </div>
            <div class="w-card sky" style="justify-content:space-between;gap:10px;">
              <div>
                <div class="card-h">背起來就不會錯的 3 句黃金輸入公式</div>
                <table class="ref-table" style="margin-top:6px;">
                  <thead><tr><th>想讀入什麼資料？</th><th>標準寫法</th></tr></thead>
                  <tbody>
                    <tr><td>名字、飲料、地址（文字）</td><td><code>name = input("請輸入姓名：")</code></td></tr>
                    <tr><td>杯數、年齡、金額（整數）</td><td><code>cups = int(input("買幾杯？"))</code></td></tr>
                    <tr><td>身高、體重、折扣（小數）</td><td><code>kg = float(input("體重(kg)："))</code></td></tr>
                  </tbody>
                </table>
              </div>
              <div style="padding:10px 12px;border-radius:11px;background:#fff;border:1.4px solid var(--line-strong);font-weight:800;color:var(--violet);">
                口訣：<strong>左邊是變數名稱、中間是 <code>=</code>（放進去）、右邊是 <code>input()</code>（問使用者）！</strong>
              </div>
            </div>
          </div>`;
        const drawIn = () => {
          const isInt = /^-?\d+$/.test(testVal.trim());
          const num = isInt ? parseInt(testVal.trim(), 10) : NaN;
          $("iob-pipe-val").textContent = `"${testVal}"`;
          $("iob-in-preview").innerHTML = `
            <div class="w-card" style="padding:11px 14px;border-color:var(--coral);background:#fff5f5;">
              <strong style="color:var(--coral);">忘記轉型（仍是文字 str）：</strong>
              ${renderCodeStatic(`x = input("請輸入金額：")    # 讀進來是 "${testVal}" (str)\nprint(x + x)                 # 結果："${testVal}${testVal}"（文字黏在一起！）`)}
            </div>
            <div class="w-card" style="padding:11px 14px;border-color:var(--mint);background:#ecfdf5;">
              <strong style="color:var(--mint);">正確轉型（包上 int() 變整數）：</strong>
              ${renderCodeStatic(`x = int(input("請輸入金額："))  # 轉成整數 ${isInt ? num : "ValueError!"}\nprint(x + x)                    # 結果：${isInt ? num * 2 : "無法把非數字轉整數！"}`)}
            </div>`;
        };
        $("iob-in-val").addEventListener("input", (e) => { testVal = e.target.value; drawIn(); });
        drawIn();
      };

      const mountErrors = () => {
        $("iob-stage").innerHTML = `
          <div class="w-card" style="gap:10px;">
            <div class="card-h">看到紅字別慌！初學者 90% 的錯誤都在這 4 種裡面</div>
            <table class="ref-table">
              <thead><tr><th>錯誤名稱</th><th>常見寫錯範例</th><th>為什麼報錯？</th><th>正確修改方式</th></tr></thead>
              <tbody>
                <tr><td><code style="color:#be123c;">NameError</code></td><td><code>print(Hello)</code></td><td>沒加引號，電腦以為 <code>Hello</code> 是一個還沒宣告的變數！</td><td><code>print("Hello")</code>（文字要加引號）</td></tr>
                <tr><td><code style="color:#be123c;">SyntaxError</code></td><td><code>print（"你好"）</code></td><td>不小心打成<strong>中文全形括號／引號</strong>，或漏掉成對括號。</td><td>切換成英文半形：<code>print("你好")</code></td></tr>
                <tr><td><code style="color:#be123c;">TypeError</code></td><td><code>"100" + 50</code></td><td>左邊是文字 <code>str</code>、右邊是整數 <code>int</code>，不能直接相加！</td><td><code>int("100") + 50</code> 或 <code>"100" + str(50)</code></td></tr>
                <tr><td><code style="color:#be123c;">ValueError</code></td><td><code>int("你好")</code></td><td><code>int()</code> 只能把純數字文字轉整數，遇到中英文字會崩潰。</td><td>確認輸入內容為純數字再轉型</td></tr>
              </tbody>
            </table>
            <div style="padding:10px 14px;border-radius:12px;background:var(--mint-soft);color:#065f46;font-weight:800;">
              小秘訣：寫程式看懂紅字最後一行（錯誤類型 + 行號）就是除錯超能力！等一下遇到紅字先別急著刪掉，讀讀最後一行它在提醒你哪裡！
            </div>
          </div>`;
      };

      const switchIO = (t) => {
        ioTab = t;
        body.querySelectorAll("#iob-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.iob === t));
        if (t === "print") mountPrint();
        else if (t === "input") mountInput();
        else mountErrors();
      };
      body.querySelectorAll("#iob-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchIO(b.dataset.iob)));
      switchIO("print");
      return;
    }

    // 61. FOUNDATIONAL LESSON 2 LAB: COMPLETE PYTHON SYMBOLS REFERENCE + LIVE OPERATOR LAB!
    if (slide.layout === "symbols-lab") {
      let symTab = "arith";
      let leftVal = "17";
      let opSel = "//";
      let rightVal = "5";

      body.innerHTML = `
        <div class="split-2">
          <div class="w-card" style="gap:10px;">
            <div class="pill-bar" id="sym-tabs" style="margin-bottom:0;">
              <button type="button" class="pill-btn active" data-st="arith">1. 算術 7 符號</button>
              <button type="button" class="pill-btn" data-st="assign">2. 指定 5 符號</button>
              <button type="button" class="pill-btn" data-st="cmp">3. 比較 6 符號</button>
              <button type="button" class="pill-btn" data-st="punct">4. 邏輯與標點</button>
            </div>
            <div id="sym-table-host" style="flex:1;"></div>
          </div>
          <div class="w-card violet" style="justify-content:space-between;gap:10px;">
            <div>
              <div class="card-h">即時符號實驗計算機（選兩個值與符號，親眼看結果與型別！）</div>
              <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin-top:8px;">
                <input type="text" class="text-input" id="sym-l" value="17" style="font-family:var(--font-mono);text-align:center;" placeholder="左值 (如 17 或 &quot;Hi&quot;)" />
                <select id="sym-op" class="text-input" style="font-family:var(--font-mono);font-weight:900;width:82px;text-align:center;">
                  ${["+", "-", "*", "/", "//", "%", "**", "==", "!=", ">", ">=", "<", "<="].map((o) => `<option value="${o}" ${o === opSel ? "selected" : ""}>${o}</option>`).join("")}
                </select>
                <input type="text" class="text-input" id="sym-r" value="5" style="font-family:var(--font-mono);text-align:center;" placeholder="右值 (如 5)" />
              </div>
              <div class="pill-bar" id="sym-quick" style="margin-top:8px;">
                <button type="button" class="pill-btn" data-ql="17" data-qo="/" data-qr="5"><code>17 / 5</code></button>
                <button type="button" class="pill-btn" data-ql="17" data-qo="//" data-qr="5"><code>17 // 5</code></button>
                <button type="button" class="pill-btn" data-ql="17" data-qo="%" data-qr="5"><code>17 % 5</code></button>
                <button type="button" class="pill-btn" data-ql="2" data-qo="**" data-qr="10"><code>2 ** 10</code></button>
                <button type="button" class="pill-btn" data-ql="&quot;Hi&quot;" data-qo="*" data-qr="3"><code>"Hi" * 3</code></button>
                <button type="button" class="pill-btn" data-ql="10" data-qo="==" data-qr="&quot;10&quot;"><code>10 == "10"</code></button>
              </div>
            </div>
            <div class="console-box" id="sym-res" style="margin:0;flex:1;"></div>
            <div style="padding:9px 12px;border-radius:10px;background:#fff;border:1.4px solid var(--line-strong);font-weight:800;color:var(--ink-secondary);">
              運算優先順序口訣：<code>()</code> 括號最先 → <code>**</code> 次方 → <code>* / // %</code> → <code>+ -</code> → 比較 <code>== &gt; &lt;</code> → <code>not / and / or</code>
            </div>
          </div>
        </div>`;

      const TABLES = {
        arith: `<table class="ref-table">
          <thead><tr><th>符號</th><th>名稱</th><th>範例與結果</th><th>重點提醒</th></tr></thead>
          <tbody>
            <tr><td><code>+</code></td><td>加法 / 串接</td><td><code>3 + 5 → 8</code>；<code>"a"+"b" → "ab"</code></td><td>數字相加、字串相黏</td></tr>
            <tr><td><code>-</code></td><td>減法</td><td><code>10 - 4 → 6</code></td><td>只限數字</td></tr>
            <tr><td><code>*</code></td><td>乘法 / 重複</td><td><code>3 * 4 → 12</code>；<code>"=" * 5 → "====="</code></td><td>文字乘整數可重複</td></tr>
            <tr><td><code>/</code></td><td>一般除法</td><td><code>10 / 2 → 5.0</code></td><td><strong>永遠回傳 float 小數！</strong></td></tr>
            <tr><td><code>//</code></td><td>整除（取商）</td><td><code>17 // 5 → 3</code></td><td>算「最多買幾包、幾小時」</td></tr>
            <tr><td><code>%</code></td><td>取餘數</td><td><code>17 % 5 → 2</code></td><td>算「剩幾元、奇偶數 <code>% 2</code>」</td></tr>
            <tr><td><code>**</code></td><td>次方</td><td><code>2 ** 3 → 8</code></td><td>兩個星號，不是 <code>^</code>！</td></tr>
          </tbody></table>`,
        assign: `<table class="ref-table">
          <thead><tr><th>符號</th><th>範例</th><th>等價完整寫法</th><th>常見用途</th></tr></thead>
          <tbody>
            <tr><td><code>=</code></td><td><code>hp = 100</code></td><td>把右邊放進左邊變數</td><td>建立或覆蓋變數</td></tr>
            <tr><td><code>+=</code></td><td><code>score += 10</code></td><td><code>score = score + 10</code></td><td>得分累加、存錢累積</td></tr>
            <tr><td><code>-=</code></td><td><code>hp -= 25</code></td><td><code>hp = hp - 25</code></td><td>扣血、扣款</td></tr>
            <tr><td><code>*=</code></td><td><code>cells *= 2</code></td><td><code>cells = cells * 2</code></td><td>細菌倍增、複利相乘</td></tr>
            <tr><td><code>/=</code></td><td><code>half /= 2</code></td><td><code>half = half / 2</code></td><td>折半縮減</td></tr>
          </tbody></table>`,
        cmp: `<table class="ref-table">
          <thead><tr><th>符號</th><th>意思</th><th>範例與布林結果</th><th>新手最常搞混</th></tr></thead>
          <tbody>
            <tr><td><code>==</code></td><td>相等嗎？</td><td><code>5 == 5 → True</code></td><td><strong>兩個等號問相等；一個 = 是設值！</strong></td></tr>
            <tr><td><code>!=</code></td><td>不相等嗎？</td><td><code>5 != 3 → True</code></td><td>驚嘆號加等號（也是 XOR 符號）</td></tr>
            <tr><td><code>&gt;</code> / <code>&lt;</code></td><td>大於 / 小於</td><td><code>8 &gt; 10 → False</code></td><td>不包含相等邊界</td></tr>
            <tr><td><code>&gt;=</code> / <code>&lt;=</code></td><td>大於等於 / 小於等於</td><td><code>60 &gt;= 60 → True</code></td><td>達標含邊界（如及格 >= 60）</td></tr>
          </tbody></table>
          <div style="margin-top:8px;padding:9px 12px;border-radius:10px;background:#fff1f2;border:1.3px solid #fda4af;font-weight:800;color:#9f1239;">重要觀念：所有比較符號的結果都一定是 <code>bool</code>（<code>True</code> 或 <code>False</code>）！</div>`,
        punct: `<table class="ref-table">
          <thead><tr><th>符號 / 關鍵字</th><th>角色</th><th>使用重點</th></tr></thead>
          <tbody>
            <tr><td><code>and</code> / <code>or</code> / <code>not</code></td><td>邏輯連接詞</td><td><code>and</code> 兩邊都要真；<code>or</code> 任一邊真即可；<code>not</code> 真假反轉</td></tr>
            <tr><td><code>" "</code> / <code>' '</code></td><td>字串引號</td><td>成對出現（必須英文半形）</td></tr>
            <tr><td><code>( )</code></td><td>括號</td><td>① 呼叫函式 <code>print()</code>；② 強制先算 <code>(45 + 10) * 2</code></td></tr>
            <tr><td><code>:</code> ＋ 縮排</td><td>區塊開頭</td><td><code>if / elif / else / for / while / def</code> 句尾必加冒號，下一行縮排 4 格</td></tr>
            <tr><td><code>#</code></td><td>註解</td><td><code>#</code> 右邊整行都是筆記，電腦不執行</td></tr>
            <tr><td><code>[ ]</code> / <code>{ }</code></td><td>容器符號</td><td><code>[ ]</code> 清單 list；<code>{ }</code> 字典 dict 或 f-string 插值</td></tr>
          </tbody></table>`,
      };

      const parseLiteral = (s) => {
        const t = String(s || "").trim();
        if (t === "True") return { val: true, type: "bool" };
        if (t === "False") return { val: false, type: "bool" };
        if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
          return { val: t.slice(1, -1), type: "str" };
        }
        if (/^-?\d+$/.test(t)) return { val: parseInt(t, 10), type: "int" };
        if (/^-?\d+\.\d+$/.test(t)) return { val: parseFloat(t), type: "float" };
        return { val: t, type: "str" };
      };

      const evalExpr = () => {
        const L = parseLiteral($("sym-l").value);
        const R = parseLiteral($("sym-r").value);
        const op = $("sym-op").value;
        const out = $("sym-res");
        const dispL = L.type === "str" ? JSON.stringify(L.val) : L.type === "bool" ? (L.val ? "True" : "False") : String(L.val);
        const dispR = R.type === "str" ? JSON.stringify(R.val) : R.type === "bool" ? (R.val ? "True" : "False") : String(R.val);
        const isNumL = L.type === "int" || L.type === "float" || L.type === "bool";
        const isNumR = R.type === "int" || R.type === "float" || R.type === "bool";
        const nL = Number(L.val), nR = Number(R.val);

        let resDisp = "", resType = "", note = "", err = false;
        if (op === "==") {
          const eq = (L.type === "str" || R.type === "str") ? (L.type === R.type && L.val === R.val) : nL === nR;
          resDisp = eq ? "True" : "False"; resType = "bool";
          note = L.type !== R.type && String(L.val) === String(R.val) ? "注意！數字 10 和文字 \"10\" 型別不同，所以 == 是 False！" : "比較兩邊的值是否相等。";
        } else if (op === "!=") {
          const eq = (L.type === "str" || R.type === "str") ? (L.type === R.type && L.val === R.val) : nL === nR;
          resDisp = !eq ? "True" : "False"; resType = "bool"; note = "兩邊不相等時為 True。";
        } else if ([">", ">=", "<", "<="].includes(op)) {
          if (L.type === "str" && R.type === "str") {
            const ok = op === ">" ? L.val > R.val : op === ">=" ? L.val >= R.val : op === "<" ? L.val < R.val : L.val <= R.val;
            resDisp = ok ? "True" : "False"; resType = "bool"; note = "字串比大小是依字母編碼順序逐字比較。";
          } else if (isNumL && isNumR) {
            const ok = op === ">" ? nL > nR : op === ">=" ? nL >= nR : op === "<" ? nL < nR : nL <= nR;
            resDisp = ok ? "True" : "False"; resType = "bool"; note = "比較大小永遠回傳布林 True / False。";
          } else {
            err = true; resDisp = "TypeError"; resType = "Error"; note = "文字 (str) 和數字不能直接比大小！";
          }
        } else if (op === "+") {
          if (L.type === "str" && R.type === "str") { resDisp = JSON.stringify(L.val + R.val); resType = "str"; note = "兩個字串相加會直接黏在一起（串接）！"; }
          else if (isNumL && isNumR) { const v = nL + nR; resType = (L.type === "float" || R.type === "float") ? "float" : "int"; resDisp = resType === "float" && Number.isInteger(v) ? `${v}.0` : String(v); note = "兩個數字相加得到總和。"; }
          else { err = true; resDisp = "TypeError"; resType = "Error"; note = "文字不能直接加上數字！請先用 int() 或 str() 轉型。"; }
        } else if (op === "*") {
          if (L.type === "str" && R.type === "int") { resDisp = JSON.stringify(L.val.repeat(Math.max(0, Math.min(20, R.val)))); resType = "str"; note = "字串乘以整數會把文字重複指定次數！"; }
          else if (R.type === "str" && L.type === "int") { resDisp = JSON.stringify(R.val.repeat(Math.max(0, Math.min(20, L.val)))); resType = "str"; note = "整數乘以字串一樣會重複文字！"; }
          else if (isNumL && isNumR) { const v = nL * nR; resType = (L.type === "float" || R.type === "float") ? "float" : "int"; resDisp = String(v); note = "兩個數字相乘。"; }
          else { err = true; resDisp = "TypeError"; resType = "Error"; note = "字串只能乘以整數 int！"; }
        } else if (!isNumL || !isNumR) {
          err = true; resDisp = "TypeError"; resType = "Error"; note = `${op} 符號只能用在數字之間喔！`;
        } else if (["/", "//", "%"].includes(op) && nR === 0) {
          err = true; resDisp = "ZeroDivisionError"; resType = "Error"; note = "除數不能是 0，否則程式會當機！";
        } else if (op === "-") {
          const v = nL - nR; resType = (L.type === "float" || R.type === "float") ? "float" : "int"; resDisp = String(v); note = "數字相減。";
        } else if (op === "/") {
          const v = nL / nR; resType = "float"; resDisp = Number.isInteger(v) ? `${v}.0` : String(Number(v.toFixed(6))); note = "單斜線 / 一般除法，即使整除結果也一定是 float 小數！";
        } else if (op === "//") {
          const v = Math.floor(nL / nR); resType = (L.type === "float" || R.type === "float") ? "float" : "int"; resDisp = String(v); note = "雙斜線 // 取整數商（向下取整），常用於算買幾包、幾小時！";
        } else if (op === "%") {
          const v = ((nL % nR) + nR) % nR; resType = (L.type === "float" || R.type === "float") ? "float" : "int"; resDisp = String(v); note = "百分比 % 取餘數，常用於找零頭、判斷偶數 (% 2 == 0) 與時鐘繞回！";
        } else if (op === "**") {
          const v = Math.pow(nL, nR); resType = (L.type === "float" || R.type === "float" || nR < 0) ? "float" : "int"; resDisp = String(v); note = "雙星號 ** 是次方運算（例：2 ** 10 = 1024）！";
        }

        out.classList.toggle("has-error", err);
        out.textContent = `算式：${dispL} (${L.type})  ${op}  ${dispR} (${R.type})\n結果：${resDisp}   [型別：${resType}]\n\n白話解說：${note}`;
      };

      const switchSym = (t) => {
        symTab = t;
        body.querySelectorAll("#sym-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.st === t));
        $("sym-table-host").innerHTML = TABLES[t];
      };
      body.querySelectorAll("#sym-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchSym(b.dataset.st)));
      $("sym-l").addEventListener("input", evalExpr);
      $("sym-r").addEventListener("input", evalExpr);
      $("sym-op").addEventListener("change", evalExpr);
      body.querySelectorAll("#sym-quick .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          $("sym-l").value = b.dataset.ql;
          $("sym-op").value = b.dataset.qo;
          $("sym-r").value = b.dataset.qr;
          evalExpr();
        }),
      );
      switchSym("arith");
      evalExpr();
      return;
    }

    // ===== Foundational Studio: Indentation Rules + Interactive Red-Error Debug Clinic =====
    if (slide.layout === "debug-clinic-lab") {
      const CASES = [
        {
          id: "indent",
          errType: "IndentationError",
          label: "1. 縮排錯誤",
          symptom: "if 冒號下一行沒有向右縮排 4 格，Python 不知道哪幾行屬於 if 區塊！",
          hint: "在第 3 行的 print(...) 前面補上 4 個空白（按一下 Tab 鍵）。",
          expect: "及格過關",
          buggy: `score = 85\nif score >= 60:\nprint("及格過關")\nprint("程式結束")`,
        },
        {
          id: "colon",
          errType: "SyntaxError",
          label: "2. 漏寫冒號 :",
          symptom: "寫完 if / elif / else / for / while / def 條件，句尾忘了英文冒號 :！",
          hint: "在第 2 行 if price >= 500 後面加上英文半形冒號 :。",
          expect: "免運費",
          buggy: `price = 620\nif price >= 500\n    print("免運費")`,
        },
        {
          id: "name",
          errType: "NameError",
          label: "3. 拼錯大小寫",
          symptom: "Python 嚴格區分大小寫！宣告 price（小寫），下面卻寫成 Price（大寫）。",
          hint: "把第 3 行的 Price 改成小寫 price。",
          expect: "180",
          buggy: `price = 60\ncups = 3\ntotal = Price * cups\nprint("總金額：", total)`,
        },
        {
          id: "type",
          errType: "TypeError",
          label: "4. 文字加數字",
          symptom: '變數 money 是字串 "100"（就像 input() 讀進來的），不能直接加整數 50！',
          hint: "把第 2 行改成 total = int(money) + 50。",
          expect: "150",
          buggy: `money = "100"\ntotal = money + 50\nprint("結帳合計：", total)`,
        },
        {
          id: "zero",
          errType: "ZeroDivisionError",
          label: "5. 除以零當機",
          symptom: "清單是空的（count = 0）還直接做 total / count，立刻引爆除以零！",
          hint: "先加一行 if count == 0: avg = 0，否則再算 total / count。",
          expect: "平均分：0",
          buggy: `total = 0\ncount = 0\navg = total / count\nprint(f"平均分：{avg}")`,
        },
        {
          id: "index",
          errType: "IndexError",
          label: "6. 索引超出範圍",
          symptom: "清單有 3 個項目，索引是 0、1、2！寫成 items[3] 會衝出邊界報錯。",
          hint: "把 items[3] 改成 items[2] 或 items[-1]（最後一項）。",
          expect: "珍珠奶茶",
          buggy: `items = ["紅茶", "綠茶", "珍珠奶茶"]\nprint("最後一項：", items[3])`,
        },
      ];

      let activeTab = "rules";
      let activeCase = 0;
      let xrayBad = false;
      const solvedSet = new Set();

      body.innerHTML = `
        <div class="pill-bar" id="dbc-tabs">
          <button type="button" class="pill-btn active" data-dbt="rules">1. 縮排 4 鐵律 × 看懂紅字 Traceback 3 步驟</button>
          <button type="button" class="pill-btn" data-dbt="clinic">2. 紅字除錯診所（6 大真實 Bug 親手修！）</button>
        </div>
        <div id="dbc-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountRules = () => {
        $("dbc-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:10px;">
              <div class="card-h">新手必背：縮排鐵律 ＋ Traceback 紅字 3 步讀法</div>
              <table class="ref-table">
                <thead><tr><th>規則</th><th>關鍵重點</th></tr></thead>
                <tbody>
                  <tr><td><code>:</code> 句尾冒號</td><td><code>if / elif / else / for / while / def</code> 句尾一定要有英文冒號 <code>:</code>。</td></tr>
                  <tr><td><code>4 格空白</code></td><td>冒號下一行自動向右縮排 4 格（按 <code>Tab</code>）；同層指令必須左邊對齊。</td></tr>
                  <tr><td>取消縮排</td><td>退回原本左邊，就代表「這段區塊結束了」，回到主程式往下跑。</td></tr>
                  <tr><td>讀紅字口訣</td><td>看到整片英文紅字別慌！<strong>① 先看最後一行（錯誤名稱）→ ② 找 <code>line N</code> 行號 → ③ 檢查該行或上一行！</strong></td></tr>
                </tbody>
              </table>
              <div style="padding:9px 12px;border-radius:10px;background:#ecfdf5;border:1.3px solid rgba(16,185,129,0.35);font-weight:800;color:#065f46;">
                口訣：<strong>紅字不是在罵你，而是電腦給你的「破案線索地圖」！</strong>
              </div>
            </div>
            <div class="w-card sky" style="gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="card-h" style="margin:0;">縮排 X 光透視鏡（看出區塊層級！）</div>
                <button type="button" class="btn btn-sm" id="dbc-xray-toggle">${xrayBad ? "切回正確 4 格縮排" : "模擬錯誤縮排（看地雷）"}</button>
              </div>
              <div class="indent-xray" id="dbc-xray-box"></div>
              <div class="w-card peach" style="padding:10px 12px;gap:4px;">
                <strong>Traceback 破案示範：</strong>
                <div style="font-family:var(--font-mono);font-size:calc(13.5px * var(--fs-scale));color:#9f1239;line-height:1.55;">
                  File "&lt;main&gt;", <strong>line 3</strong><br />
                  &nbsp;&nbsp;print("及格過關")<br />
                  <strong>IndentationError</strong>: expected an indented block after 'if' on line 2
                </div>
                <div style="font-size:calc(14px * var(--fs-scale));color:var(--ink-secondary);font-weight:700;">
                  解讀：① 最後一行寫 <code>IndentationError</code>（縮排錯）→ ② 第 3 行在 line 2 的 <code>if</code> 下方缺少縮排！
                </div>
              </div>
            </div>
          </div>`;

        const drawXray = () => {
          const box = $("dbc-xray-box");
          if (!box) return;
          if (!xrayBad) {
            box.innerHTML = `
              <div class="ix-line"><span>score = 92</span></div>
              <div class="ix-line"><span>if score >= 60:</span>  <span style="color:#6ee7b7;"># ← 冒號開啟第 1 層區塊</span></div>
              <div class="ix-line"><span class="ix-tab">4格</span><span>print("恭喜及格！")</span></div>
              <div class="ix-line"><span class="ix-tab">4格</span><span>if score >= 90:</span>  <span style="color:#fde68a;"># ← 再開第 2 層（共 8 格）</span></div>
              <div class="ix-line"><span class="ix-tab">4格</span><span class="ix-tab t2">8格</span><span>print("加發榮譽獎狀！")</span></div>
              <div class="ix-line"><span>print("成績結算完畢")</span>  <span style="color:#94a3b8;"># ← 退回 0 格，不論及格都執行</span></div>`;
          } else {
            box.innerHTML = `
              <div class="ix-line"><span>score = 92</span></div>
              <div class="ix-line"><span>if score >= 60:</span></div>
              <div class="ix-line"><span class="ix-err">print("恭喜及格！")</span>  <span style="color:#fda4af;">← 沒縮排！IndentationError!</span></div>
              <div class="ix-line"><span class="ix-tab">4格</span><span class="ix-err">  print("多按了2格")</span>  <span style="color:#fda4af;">← 同層沒對齊也報錯！</span></div>
              <div class="ix-line"><span>print("成績結算完畢")</span></div>`;
          }
        };
        drawXray();
        $("dbc-xray-toggle").addEventListener("click", () => {
          xrayBad = !xrayBad;
          $("dbc-xray-toggle").textContent = xrayBad ? "切回正確 4 格縮排" : "模擬錯誤縮排（看地雷）";
          drawXray();
        });
      };

      const mountClinic = () => {
        const c = CASES[activeCase];
        $("dbc-stage").innerHTML = `
          <div class="pill-bar" id="dbc-cases" style="margin-bottom:2px;">
            ${CASES.map((it, idx) => `<button type="button" class="pill-btn ${idx === activeCase ? "active" : ""}" data-ci="${idx}">${solvedSet.has(it.id) ? "[已修復] " : ""}${esc(it.label)}</button>`).join("")}
          </div>
          <div class="split-2">
            <div class="w-card" style="gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="chip" style="background:#ffe4e6;color:#be123c;border-color:#fda4af;">病例：${esc(c.errType)}</span>
                <span style="font-weight:800;color:var(--mint);">已修復進度：${solvedSet.size} / ${CASES.length} 題</span>
              </div>
              <div class="card-h" style="margin:0;">病徵說明</div>
              <p class="card-p" style="margin:0;">${esc(c.symptom)}</p>
              <div class="mc-io-box"><strong>修復後預期輸出應包含：</strong> ${esc(c.expect)}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" id="dbc-hint-btn">查看除錯提示</button>
                <button type="button" class="btn btn-sm" id="dbc-reset-btn">重設回有 Bug 版本</button>
              </div>
              <div id="dbc-hint-box" hidden style="padding:9px 12px;border-radius:10px;background:#fefce8;border:1.3px solid #fde047;color:#854d0e;font-weight:700;font-size:calc(14.5px * var(--fs-scale));">
                診斷線索：${esc(c.hint)}
              </div>
            </div>
            <div class="w-card peach" style="gap:8px;">
              <div class="card-h" style="margin:0;">手術台：先跑一次看紅字，再親手修好它！</div>
              <textarea class="code-input" id="dbc-ta"></textarea>
              <div class="toolbar">
                <button type="button" class="btn btn-primary" id="dbc-run">執行並檢查修復 ▶</button>
                <button type="button" class="btn btn-sm" id="dbc-colab" style="background:#eef6ff;border-color:#bfdbfe;color:#1d4ed8;">在空白筆記本開啟 ↗</button>
              </div>
              <div class="console-box" id="dbc-out" style="margin:0;">先按「執行並檢查修復 ▶」親眼看一次紅字 Traceback，再用 3 步口訣修好它！</div>
            </div>
          </div>`;

        const ed = mountCodeMirror($("dbc-ta"), c.buggy);
        $("dbc-hint-btn").addEventListener("click", () => {
          $("dbc-hint-box").hidden = !$("dbc-hint-box").hidden;
        });
        $("dbc-reset-btn").addEventListener("click", () => ed.set(c.buggy));
        $("dbc-colab").addEventListener("click", () => openInColabLab(ed.get(), `除錯診所_${c.errType}`, []));
        $("dbc-run").addEventListener("click", async () => {
          const out = $("dbc-out");
          out.textContent = "執行與診斷中…";
          try {
            const res = await runPythonScript(ed.get(), []);
            if (res.error) {
              out.classList.add("has-error");
              out.textContent = friendlyPyError(res.error);
            } else {
              out.classList.remove("has-error");
              const txt = (res.stdout || "").trim();
              if (txt.includes(c.expect)) {
                solvedSet.add(c.id);
                out.textContent = `${txt}\n\n[修復成功！] 你已經抓出並修好 ${c.errType}（累計 ${solvedSet.size}/${CASES.length} 題）！`;
                if (slide.labId && solvedSet.size >= 3) {
                  recordLab(slide.labId, slide._unitId, "紅字除錯診所修復實戰", ed.get(), true);
                }
                body.querySelectorAll("#dbc-cases .pill-btn").forEach((b, idx) => {
                  const it = CASES[idx];
                  b.textContent = `${solvedSet.has(it.id) ? "[已修復] " : ""}${it.label}`;
                });
              } else {
                out.textContent = `${txt || "（無輸出）"}\n\n程式沒有紅字了，但輸出還沒包含「${c.expect}」，再檢查一下喔！`;
              }
            }
          } catch (e) {
            out.classList.add("has-error");
            out.textContent = String(e.message || e);
          }
        });
        body.querySelectorAll("#dbc-cases .pill-btn").forEach((b) =>
          b.addEventListener("click", () => {
            activeCase = Number(b.dataset.ci);
            mountClinic();
          }),
        );
      };

      const switchDbc = (t) => {
        activeTab = t;
        body.querySelectorAll("#dbc-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.dbt === t));
        if (t === "rules") mountRules();
        else mountClinic();
      };
      body.querySelectorAll("#dbc-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchDbc(b.dataset.dbt)));
      switchDbc("rules");
      return;
    }

    // ===== Foundational Studio: Lesson 4 Four Universal Loop Patterns + Infinite Loop Safety =====
    if (slide.layout === "loop-patterns-lab") {
      const PRESETS = [
        {
          label: "1. 累加器 total +=",
          code: `prices = [65, 120, 45, 80]\ntotal = 0              # 必在迴圈外先歸零！\nfor p in prices:\n    total += p\nprint("總消費金額：", total, "元")`,
        },
        {
          label: "2. 計數器 cnt += 1",
          code: `scores = [58, 92, 74, 45, 88, 60]\npassed = 0\nfor s in scores:\n    if s >= 60:\n        passed += 1\nprint(f"全班 {len(scores)} 人，共有 {passed} 人及格！")`,
        },
        {
          label: "3. 擂台找最大 best",
          code: `temps = [24, 31, 29, 35, 28]\nbest = temps[0]        # 先讓第一位站上擂台！\nfor t in temps:\n    if t > best:\n        best = t\nprint("本週最高溫：", best, "度")`,
        },
        {
          label: "4. 條件收集 append",
          code: `nums = [12, 55, 8, 91, 42, 67]\nbig = []               # 先準備空籃子！\nfor n in nums:\n    if n >= 50:\n        big.append(n)\nprint("大於等於 50 的數：", big)`,
        },
      ];

      body.innerHTML = `
        <div class="pill-bar" id="lpl-tabs">
          <button type="button" class="pill-btn active" data-lpt="patterns">1. 迴圈四大萬用公式（90% 題目都靠這四招！）</button>
          <button type="button" class="pill-btn" data-lpt="safety">2. for vs while 選型 ＋ 無窮迴圈 3 大防呆煞車</button>
        </div>
        <div id="lpl-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountPatterns = () => {
        $("lpl-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:8px;">
              <div class="card-h">背熟這 4 種套路，寫迴圈不再一片空白！</div>
              <table class="ref-table">
                <thead><tr><th>萬用套路</th><th>迴圈外初始值</th><th>迴圈內核心動作</th></tr></thead>
                <tbody>
                  <tr><td><strong>1. 累加器（Sum）</strong></td><td><code>total = 0</code></td><td><code>total += x</code>（把每一筆加上去）</td></tr>
                  <tr><td><strong>2. 計數器（Count）</strong></td><td><code>cnt = 0</code></td><td><code>if 條件: cnt += 1</code>（數符合幾個）</td></tr>
                  <tr><td><strong>3. 擂台找極值</strong></td><td><code>best = arr[0]</code></td><td><code>if x &gt; best: best = x</code>（挑戰成功換衛冕者）</td></tr>
                  <tr><td><strong>4. 條件收集（Filter）</strong></td><td><code>res = []</code></td><td><code>if 條件: res.append(x)</code>（挑進新清單）</td></tr>
                </tbody>
              </table>
              <div style="padding:9px 12px;border-radius:10px;background:#fefce8;border:1.3px solid #fde047;color:#854d0e;font-weight:800;">
                最常犯錯：<strong>絕對不能把 <code>total = 0</code> 或 <code>res = []</code> 寫在迴圈裡面</strong>，否則每一輪都會被歸零重來！
              </div>
            </div>
            <div class="w-card sky" style="gap:8px;">
              <div class="card-h" style="margin:0;">四大套路即時實驗台（點按鈕切換、隨手改數字跑！）</div>
              <div class="pill-bar" id="lpl-presets">
                ${PRESETS.map((p, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-pi="${i}">${esc(p.label)}</button>`).join("")}
              </div>
              <textarea class="code-input" id="lpl-ta"></textarea>
              <div class="toolbar">
                <button type="button" class="btn btn-primary" id="lpl-run">立即執行試跑 ▶</button>
                <button type="button" class="btn btn-sm" id="lpl-colab" style="background:#eef6ff;border-color:#bfdbfe;color:#1d4ed8;">在空白筆記本繼續玩 ↗</button>
              </div>
              <div class="console-box" id="lpl-out" style="margin:0;">點選任一萬用套路並按「立即執行試跑 ▶」！</div>
            </div>
          </div>`;

        const ed = mountCodeMirror($("lpl-ta"), PRESETS[0].code);
        body.querySelectorAll("#lpl-presets .pill-btn").forEach((b) =>
          b.addEventListener("click", () => {
            ed.set(PRESETS[Number(b.dataset.pi)].code);
            body.querySelectorAll("#lpl-presets .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          }),
        );
        $("lpl-colab").addEventListener("click", () => openInColabLab(ed.get(), "迴圈四大套路練習", []));
        $("lpl-run").addEventListener("click", async () => {
          const out = $("lpl-out");
          out.textContent = "執行中…";
          try {
            const res = await runPythonScript(ed.get(), []);
            out.classList.toggle("has-error", Boolean(res.error));
            out.textContent = res.error ? friendlyPyError(res.error) : (res.stdout || "（無輸出）");
          } catch (e) {
            out.classList.add("has-error");
            out.textContent = String(e.message || e);
          }
        });
      };

      const mountSafety = () => {
        $("lpl-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:10px;">
              <div class="card-h">什麼時候用 <code>for</code>？什麼時候用 <code>while</code>？</div>
              <table class="ref-table">
                <thead><tr><th>比較項目</th><th><code>for</code> 迴圈</th><th><code>while</code> 迴圈</th></tr></thead>
                <tbody>
                  <tr><td>適用時機</td><td><strong>次數已知</strong>，或要逐一走訪清單／字串</td><td><strong>不知道要跑幾輪</strong>，只知道「停止條件」</td></tr>
                  <tr><td>生活範例</td><td>印 10 年複利明細、掃描全班 30 份考卷</td><td>密碼打錯就重問、存錢直到滿 10 萬元</td></tr>
                  <tr><td>安全度</td><td>跑完序列自動結束，幾乎不會無窮迴圈</td><td><strong>必須手動更新條件變數</strong>，否則會卡死！</td></tr>
                </tbody>
              </table>
            </div>
            <div class="w-card peach" style="gap:10px;">
              <div class="card-h">無窮迴圈 3 大地雷與煞車解法</div>
              <table class="ref-table">
                <thead><tr><th>地雷寫法（會卡死！）</th><th>原因</th><th>正確煞車修正</th></tr></thead>
                <tbody>
                  <tr><td><code>n = 1; while n &lt;= 5: print(n)</code></td><td>忘了寫 <code>n += 1</code>，<code>n</code> 永遠是 1</td><td>迴圈尾端補上 <code>n += 1</code></td></tr>
                  <tr><td><code>n = 5; while n &gt; 0: n += 1</code></td><td>越加越大，永遠大於 0</td><td>倒數應改為 <code>n -= 1</code></td></tr>
                  <tr><td><code>while True: ...</code> 沒設出口</td><td>永遠為真且沒有 <code>break</code></td><td>加上 <code>if 達標: break</code> 或上限步數</td></tr>
                </tbody>
              </table>
            </div>
          </div>`;
      };

      const switchLp = (t) => {
        body.querySelectorAll("#lpl-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.lpt === t));
        if (t === "patterns") mountPatterns();
        else mountSafety();
      };
      body.querySelectorAll("#lpl-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchLp(b.dataset.lpt)));
      switchLp("patterns");
      return;
    }

    // ===== Foundational Studio: Lesson 5 String / List / Dict Essential Toolkit =====
    if (slide.layout === "container-toolkit-lab") {
      const TABS = {
        str: {
          heading: "字串 str 必背 6 大清洗招式（處理使用者輸入必用！）",
          table: `<table class="ref-table">
            <thead><tr><th>方法 / 寫法</th><th>功能</th><th>範例與結果</th></tr></thead>
            <tbody>
              <tr><td><code>s.strip()</code></td><td>砍掉頭尾多餘空白</td><td><code>"  hi  ".strip() → "hi"</code></td></tr>
              <tr><td><code>s.lower()</code> / <code>upper()</code></td><td>統一轉小寫／大寫</td><td><code>"Yes".lower() → "yes"</code></td></tr>
              <tr><td><code>s.split()</code></td><td>依空白（或符號）切成清單</td><td><code>"10 20 30".split() → ["10","20","30"]</code></td></tr>
              <tr><td><code>",".join(lst)</code></td><td>把字串清單接回一句</td><td><code>"-".join(["A","B"]) → "A-B"</code></td></tr>
              <tr><td><code>s.replace(a, b)</code></td><td>取代指定文字</td><td><code>"1,200".replace(",","") → "1200"</code></td></tr>
              <tr><td><code>"茶" in s</code></td><td>檢查是否包含某段字</td><td><code>"茶" in "珍珠奶茶" → True</code></td></tr>
            </tbody></table>`,
          code: `raw = "   Python, AI, Logic   "\nclean = raw.strip().lower()\ntags = [t.strip() for t in clean.split(",")]\nprint("清洗後清單：", tags)\nprint("重新串接：", " | ".join(tags))\nprint("有含 ai 嗎？", "ai" in tags)`,
        },
        list: {
          heading: "列表 list 必背 7 大操作（有順序的資料書架）",
          table: `<table class="ref-table">
            <thead><tr><th>方法 / 寫法</th><th>功能</th><th>範例與重點</th></tr></thead>
            <tbody>
              <tr><td><code>len(arr)</code></td><td>查清單有幾筆資料</td><td><code>len([10, 20, 30]) → 3</code></td></tr>
              <tr><td><code>arr.append(x)</code></td><td>把 <code>x</code> 加到最尾端</td><td>最常用！會直接修改原清單</td></tr>
              <tr><td><code>arr.insert(i, x)</code></td><td>插入到索引 <code>i</code> 的位置</td><td><code>arr.insert(0, "第一")</code></td></tr>
              <tr><td><code>arr.pop()</code></td><td>取出並刪除最後一項</td><td>也可寫 <code>arr.pop(0)</code> 取第一項</td></tr>
              <tr><td><code>arr.remove(x)</code></td><td>刪除第一個值等於 <code>x</code> 的項目</td><td>若找不到會報 <code>ValueError</code></td></tr>
              <tr><td><code>sum / max / min</code></td><td>一秒算總和、最大、最小</td><td>只適用數字清單</td></tr>
              <tr><td><code>sorted(arr)</code></td><td>回傳排好的新清單</td><td>不破壞原本 <code>arr</code> 的順序！</td></tr>
            </tbody></table>`,
          code: `scores = [78, 95, 62, 88]\nscores.append(100)\nprint("目前共有：", len(scores), "筆")\nprint("最高／最低／總和：", max(scores), min(scores), sum(scores))\nprint("由高到低排好（不改原本）：", sorted(scores, reverse=True))\nprint("原清單順序仍在：", scores)`,
        },
        dict: {
          heading: "字典 dict 必背 5 大操作（用名字／鍵值秒查資料）",
          table: `<table class="ref-table">
            <thead><tr><th>方法 / 寫法</th><th>功能</th><th>範例與防呆重點</th></tr></thead>
            <tbody>
              <tr><td><code>d[key]</code></td><td>直接取值或新增／覆寫</td><td>鍵不存在時會報 <code>KeyError</code>！</td></tr>
              <tr><td><code>d.get(key, 0)</code></td><td><strong>安全取值</strong>（找不到回傳預設值）</td><td>絕不當機，詞頻統計必用！</td></tr>
              <tr><td><code>key in d</code></td><td>先問這個鍵存不存在</td><td><code>if "紅茶" in menu:</code></td></tr>
              <tr><td><code>d.items()</code></td><td>同時走訪鍵與值</td><td><code>for k, v in d.items():</code></td></tr>
              <tr><td>詞頻一行神招</td><td>有就加 1，沒有就從 0 加 1</td><td><code>c[w] = c.get(w, 0) + 1</code></td></tr>
            </tbody></table>`,
          code: `menu = {"紅茶": 35, "鮮奶茶": 60, "綠茶": 35}\norders = ["紅茶", "鮮奶茶", "紅茶", "烏龍茶"]\ncounts = {}\nfor item in orders:\n    price = menu.get(item, 0)\n    if price > 0:\n        counts[item] = counts.get(item, 0) + 1\n    else:\n        print("菜單無此品項（已安全跳過）：", item)\nprint("統計結果：", counts)`,
        },
      };

      body.innerHTML = `
        <div class="pill-bar" id="ctl-tabs">
          <button type="button" class="pill-btn active" data-ctt="str">1. 字串 str 清洗工具</button>
          <button type="button" class="pill-btn" data-ctt="list">2. 列表 list 操作工具</button>
          <button type="button" class="pill-btn" data-ctt="dict">3. 字典 dict 安全查表</button>
        </div>
        <div id="ctl-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;">
          <div class="split-2">
            <div class="w-card" style="gap:8px;">
              <div class="card-h" id="ctl-head"></div>
              <div id="ctl-table"></div>
            </div>
            <div class="w-card sky" style="gap:8px;">
              <div class="card-h" style="margin:0;">隨切隨跑實驗台（切換分頁自動載入對應範例！）</div>
              <textarea class="code-input" id="ctl-ta"></textarea>
              <div class="toolbar">
                <button type="button" class="btn btn-primary" id="ctl-run">立即執行試跑 ▶</button>
                <button type="button" class="btn btn-sm" id="ctl-colab" style="background:#eef6ff;border-color:#bfdbfe;color:#1d4ed8;">在空白筆記本繼續玩 ↗</button>
              </div>
              <div class="console-box" id="ctl-out" style="margin:0;">按「立即執行試跑 ▶」親眼看這些內建工具怎麼省掉大量迴圈！</div>
            </div>
          </div>
        </div>`;

      const ed = mountCodeMirror($("ctl-ta"), TABS.str.code);
      const switchCt = (key) => {
        const t = TABS[key];
        body.querySelectorAll("#ctl-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.ctt === key));
        $("ctl-head").textContent = t.heading;
        $("ctl-table").innerHTML = t.table;
        ed.set(t.code);
        $("ctl-out").classList.remove("has-error");
        $("ctl-out").textContent = "按「立即執行試跑 ▶」測試這組工具！";
      };
      body.querySelectorAll("#ctl-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchCt(b.dataset.ctt)));
      $("ctl-colab").addEventListener("click", () => openInColabLab(ed.get(), "容器常用工具練習", []));
      $("ctl-run").addEventListener("click", async () => {
        const out = $("ctl-out");
        out.textContent = "執行中…";
        try {
          const res = await runPythonScript(ed.get(), []);
          out.classList.toggle("has-error", Boolean(res.error));
          out.textContent = res.error ? friendlyPyError(res.error) : (res.stdout || "（無輸出）");
        } catch (e) {
          out.classList.add("has-error");
          out.textContent = String(e.message || e);
        }
      });
      switchCt("str");
      return;
    }

    // ===== Foundational Studio: Lesson 6 Function Anatomy + Local vs Global Scope =====
    if (slide.layout === "func-scope-lab") {
      const PRESETS = [
        {
          label: "1. 預設參數 rate=0.9",
          code: `def discount(price, rate=0.9):\n    return round(price * rate)\n\nprint("沒寫折扣 → 自動 9 折：", discount(1000))\nprint("特別給 VIP 8 折：", discount(1000, 0.8))`,
        },
        {
          label: "2. 一次回傳多個值",
          code: `def min_max(nums):\n    if not nums:\n        return (None, None)   # 守門員提前結束！\n    return min(nums), max(nums)\n\nlo, hi = min_max([72, 95, 64, 88])\nprint(f"最低分={lo}，最高分={hi}")`,
        },
        {
          label: "3. Scope 區域 vs 回傳接住",
          code: `score = 60\n\ndef add_bonus_wrong(s):\n    s = s + 10          # 只改到房間內的分身，沒 return！\n\ndef add_bonus_right(s):\n    return s + 10       # 把新結果送出門！\n\nadd_bonus_wrong(score)\nprint("沒接回傳，原 score 仍是：", score)\nscore = add_bonus_right(score)\nprint("接住 return 後，score 變成：", score)`,
        },
      ];

      body.innerHTML = `
        <div class="pill-bar" id="fsl-tabs">
          <button type="button" class="pill-btn active" data-fst="anatomy">1. 函式進階 5 大招（預設參數、多重回傳、守門員）</button>
          <button type="button" class="pill-btn" data-fst="scope">2. 新手最大謎題：區域變數（Local）vs 全域變數（Global）</button>
        </div>
        <div id="fsl-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountAnatomy = () => {
        $("fsl-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:8px;">
              <div class="card-h">寫出乾淨好用的專業函式：5 大語法重點</div>
              <table class="ref-table">
                <thead><tr><th>觀念</th><th>寫法範例</th><th>為什麼好用？</th></tr></thead>
                <tbody>
                  <tr><td>預設參數</td><td><code>def pay(p, rate=0.9):</code></td><td>呼叫時可省略，沒傳就自動用 <code>0.9</code></td></tr>
                  <tr><td>關鍵字參數</td><td><code>pay(rate=0.8, p=500)</code></td><td>寫出參數名就不怕順序搞混</td></tr>
                  <tr><td>多重回傳</td><td><code>return lo, hi</code></td><td>一次回傳多個結果，呼叫端 <code>a, b = f()</code> 拆包</td></tr>
                  <tr><td>提前防呆</td><td><code>if x &lt;= 0: return 0</code></td><td><code>return</code> 一執行立刻離開函式，擋掉壞資料</td></tr>
                  <tr><td>純函式原則</td><td>輸入參數 → <code>return</code> 結果</td><td>不偷改外部變數，最好用 <code>assert</code> 測試！</td></tr>
                </tbody>
              </table>
            </div>
            <div class="w-card sky" style="gap:8px;">
              <div class="card-h" style="margin:0;">函式語法即時試跑台</div>
              <div class="pill-bar" id="fsl-presets">
                ${PRESETS.map((p, i) => `<button type="button" class="pill-btn ${i === 0 ? "active" : ""}" data-pi="${i}">${esc(p.label)}</button>`).join("")}
              </div>
              <textarea class="code-input" id="fsl-ta"></textarea>
              <div class="toolbar">
                <button type="button" class="btn btn-primary" id="fsl-run">立即執行試跑 ▶</button>
                <button type="button" class="btn btn-sm" id="fsl-colab" style="background:#eef6ff;border-color:#bfdbfe;color:#1d4ed8;">在空白筆記本繼續玩 ↗</button>
              </div>
              <div class="console-box" id="fsl-out" style="margin:0;">點選任一範例並按「立即執行試跑 ▶」觀察函式回傳與 Scope！</div>
            </div>
          </div>`;

        const ed = mountCodeMirror($("fsl-ta"), PRESETS[0].code);
        body.querySelectorAll("#fsl-presets .pill-btn").forEach((b) =>
          b.addEventListener("click", () => {
            ed.set(PRESETS[Number(b.dataset.pi)].code);
            body.querySelectorAll("#fsl-presets .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          }),
        );
        $("fsl-colab").addEventListener("click", () => openInColabLab(ed.get(), "函式與Scope練習", []));
        $("fsl-run").addEventListener("click", async () => {
          const out = $("fsl-out");
          out.textContent = "執行中…";
          try {
            const res = await runPythonScript(ed.get(), []);
            out.classList.toggle("has-error", Boolean(res.error));
            out.textContent = res.error ? friendlyPyError(res.error) : (res.stdout || "（無輸出）");
          } catch (e) {
            out.classList.add("has-error");
            out.textContent = String(e.message || e);
          }
        });
      };

      const mountScope = () => {
        $("fsl-stage").innerHTML = `
          <div class="scope-room-grid">
            <div class="scope-room global-room">
              <div class="card-h" style="color:#0369a1;">主程式大廳（Global 全域空間）</div>
              <p class="card-p">寫在所有 <code>def</code> 外面的變數（例如 <code>score = 60</code>）。整個程式結束前都一直存在大廳裡。</p>
              ${renderCodeStatic(`score = 60          # 全域變數（住在大廳）\nscore = add_ten(score)  # 用「賦值 =」接住函式回傳值！`)}
            </div>
            <div class="scope-room local-room">
              <div class="card-h" style="color:#6d28d9;">函式獨立房間（Local 區域空間）</div>
              <p class="card-p">函式內部的參數與變數（例如 <code>temp</code>）只活在房間裡——<strong>函式一執行完，房間立刻清空消失！</strong></p>
              ${renderCodeStatic(`def add_ten(s):\n    temp = s + 10   # 區域變數（出門就消失）\n    return temp     # 唯一合法通道：把成品交給大廳！`)}
            </div>
          </div>
          <div class="w-card peach" style="gap:6px;">
            <div class="card-h" style="margin:0;">為什麼工程師強烈禁止在函式裡亂改 Global 變數？</div>
            <p class="card-p" style="margin:0;">
              如果三個函式同時偷改同一個全域變數，出 Bug 時你根本查不出是誰改壞的！好習慣是：<strong>需要什麼資料就用「參數」傳進房間，算完就用 <code>return</code> 送出來，絕不走後門。</strong>（可切回「分頁 1 → 範例 3」親眼實跑對照！）
            </p>
          </div>`;
      };

      const switchFs = (t) => {
        body.querySelectorAll("#fsl-tabs .pill-btn").forEach((b) => b.classList.toggle("active", b.dataset.fst === t));
        if (t === "anatomy") mountAnatomy();
        else mountScope();
      };
      body.querySelectorAll("#fsl-tabs .pill-btn").forEach((b) => b.addEventListener("click", () => switchFs(b.dataset.fst)));
      switchFs("anatomy");
      return;
    }

    // ===== Guided 5-Stage Student-Authored Project Station (Lessons 2-6) =====
    if (slide.layout === "project-builder") {
      const P = global.TE_PROJECTS;
      if (!P) {
        body.innerHTML = `<div class="w-card">專題模組載入中，請重新整理頁面。</div>`;
        return;
      }
      const stageNum = Number(slide.projectStage || 1);
      let activeTheme = "bookshop";
      try {
        const savedTheme = localStorage.getItem("telearn_lp_project_theme");
        if (savedTheme && P.STAGES[savedTheme]) activeTheme = savedTheme;
      } catch {}

      body.innerHTML = `
        <div class="pb-top-bar">
          <div class="pill-bar" id="pb-themes" style="margin:0;">
            ${P.THEMES.map((t) => `<button type="button" class="pill-btn ${t.id === activeTheme ? "active" : ""}" data-pt="${esc(t.id)}">${esc(t.name)}</button>`).join("")}
          </div>
          <div class="pb-roadmap" id="pb-roadmap">
            ${P.STAGE_META.map((m) => `<span class="pb-step-chip ${m.stage < stageNum ? "is-done" : m.stage === stageNum ? "is-cur" : ""}">${esc(m.label)}</span>`).join("")}
          </div>
        </div>
        <div id="pb-stage" style="flex:1;display:flex;flex-direction:column;gap:10px;"></div>`;

      const mountStage = () => {
        const theme = P.THEMES.find((t) => t.id === activeTheme) || P.THEMES[0];
        const cfg = P.STAGES[theme.id][stageNum];
        const labKey = `${slide.labId || `pb_s${stageNum}`}_${theme.id}`;
        const savedCode = state.labs[labKey]?.code || cfg.starter;
        const alreadyPassed = Boolean(state.labs[slide.labId]?.passed || state.labs[labKey]?.passed);
        const hasInputs = Array.isArray(cfg.presetInputs) && cfg.presetInputs.length > 0;

        $("pb-stage").innerHTML = `
          <div class="split-2">
            <div class="w-card" style="gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="chip" style="background:#e3f0ea;color:#143d32;border-color:#b8d7c8;">${esc(theme.badge)} · 第 ${stageNum} / 5 關</span>
                <span style="font-weight:800;color:${alreadyPassed ? "var(--mint)" : "var(--muted)"};">${alreadyPassed ? "本關已通過驗收" : "請親手完成下方步驟"}</span>
              </div>
              <div class="card-h" style="margin:0;">${esc(cfg.title)}</div>
              <div class="mc-concepts">${cfg.concepts.map((c) => `<span class="mc-concept-pill">${esc(c)}</span>`).join("")}</div>
              <p class="card-p" style="margin:0;">${cfg.goal}</p>
              <ol class="mc-steps">${cfg.steps.map((st) => `<li>${st}</li>`).join("")}</ol>
              <div class="pb-interact-tip">${cfg.interactTip}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" id="pb-hint-btn">卡關提示（只給思路）</button>
                <button type="button" class="btn btn-sm" id="pb-sol-btn" style="color:#9a3412;border-color:#fdba74;background:#fff7ed;">查看參考寫法（盡量先自己寫）</button>
                <button type="button" class="btn btn-sm" id="pb-reset-btn">重設回空白骨架</button>
              </div>
              <div id="pb-hint-box" hidden style="padding:8px 11px;border-radius:10px;background:#fefce8;border:1.3px solid #fde047;color:#854d0e;font-weight:700;font-size:calc(14px * var(--fs-scale));">
                思路提示：${esc(cfg.hint)}
              </div>
              <div id="pb-sol-box" hidden>
                ${renderCodeStatic(cfg.solution)}
              </div>
            </div>
            <div class="w-card peach" style="gap:8px;">
              <div class="card-h" style="margin:0;">親手敲出本關程式（不先幫你做完！）</div>
              ${
                hasInputs
                  ? `<div class="mc-input-bar"><span>測試 input() 預設值（逗號隔開，留空則彈窗現場輸入）：</span><input type="text" class="text-input" id="pb-inputs" value="${esc(cfg.presetInputs.join(", "))}" style="width:190px;font-family:var(--font-mono);" /></div>`
                  : ""
              }
              <textarea class="code-input" id="pb-ta"></textarea>
              <div class="toolbar">
                <button type="button" class="btn btn-primary" id="pb-run">執行並驗收本關 ▶</button>
                <button type="button" class="btn btn-sm" id="pb-open-lab" style="background:#e3f0ea;border-color:#b8d7c8;color:#143d32;">在 /lab 開啟完整 5 關手冊 ↗</button>
              </div>
              <div class="console-box" id="pb-out" style="margin:0;">把空白的步驟親手補上，再按「執行並驗收本關 ▶」測試！</div>
            </div>
          </div>`;

        const ed = mountCodeMirror($("pb-ta"), savedCode);
        $("pb-hint-btn").addEventListener("click", () => { $("pb-hint-box").hidden = !$("pb-hint-box").hidden; });
        $("pb-sol-btn").addEventListener("click", () => { $("pb-sol-box").hidden = !$("pb-sol-box").hidden; });
        $("pb-reset-btn").addEventListener("click", () => ed.set(cfg.starter));
        $("pb-open-lab").addEventListener("click", () => {
          global.open(`/lab?tpl=${encodeURIComponent(`builder_${theme.id}`)}`, "_blank", "noopener");
        });

        $("pb-run").addEventListener("click", async () => {
          const code = ed.get();
          const out = $("pb-out");
          out.classList.remove("has-error");
          out.textContent = "執行與驗收中…";
          const rawIn = $("pb-inputs") ? $("pb-inputs").value.trim() : "";
          const preset = rawIn ? rawIn.split(",").map((x) => x.trim()) : [];
          try {
            const res = await runPythonScript(code, preset, cfg.assertCode || "");
            if (res.error) {
              out.classList.add("has-error");
              out.textContent = friendlyPyError(res.error);
              recordLab(labKey, slide._unitId, `${theme.name} ${cfg.title}`, code, false);
              return;
            }
            const missingKw = (cfg.mustContain || []).filter((kw) => !code.includes(kw));
            if (missingKw.length) {
              out.classList.add("has-error");
              out.textContent = `${(res.stdout || "").trim()}\n\n[還沒過關] 本關要練習自己用到：${missingKw.join("、")}，請補上再驗收一次！`;
              recordLab(labKey, slide._unitId, `${theme.name} ${cfg.title}`, code, false);
              return;
            }
            if (res.assertError) {
              out.classList.add("has-error");
              out.textContent = `${(res.stdout || "").trim()}\n\n[邏輯驗收提醒] ${res.assertError}`;
              recordLab(labKey, slide._unitId, `${theme.name} ${cfg.title}`, code, false);
              return;
            }
            out.textContent = `${(res.stdout || "").trim()}\n\n[第 ${stageNum} 關驗收通過！] 每一行都是妳自己寫出來的！`;
            recordLab(labKey, slide._unitId, `${theme.name} ${cfg.title}`, code, true);
            if (slide.labId) {
              recordLab(slide.labId, slide._unitId, `${theme.name} 第 ${stageNum} 關`, code, true);
            }
            fireConfetti();
          } catch (e) {
            out.classList.add("has-error");
            out.textContent = String(e.message || e);
          }
        });
      };

      body.querySelectorAll("#pb-themes .pill-btn").forEach((b) =>
        b.addEventListener("click", () => {
          activeTheme = b.dataset.pt;
          try { localStorage.setItem("telearn_lp_project_theme", activeTheme); } catch {}
          body.querySelectorAll("#pb-themes .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
          mountStage();
        }),
      );
      mountStage();
      return;
    }
  }

  // ===== Navigation & Progress Tracking =====
  function slideCategory(s) {
    if (["fill-lab", "code-fill-run", "info-literacy-lab", "logic-cards-lab", "liar-village-lab", "icebreaker-chat", "ai-try-sandbox", "ai-verify-lab", "paper-sketch-studio", "ai-prompt-lab", "creator-compass", "agent-guardrails", "capstone-blueprint", "attack-reflect"].includes(s.layout) || s.fill || s.codeFill || s.qa) return "fillqa";
    if (s.layout === "mcq-deck" || s.layout === "bebras" || s.quizKey || s.bugKey) return "quiz";
    if (["music-synth", "magic-studio", "wow-arcade", "var-playground", "ai-gate-play", "ai-loop-play", "ai-vision-play", "ai-tools-play", "bio-lab", "bio-story-bee", "bio-story-plant", "bio-story-immune", "econ-story-coffee", "ai-code-collab", "micro-code-pad", "ops-pipeline", "loop-engine", "try-shield", "func-machine", "s1-decision-app", "monte-carlo", "code-dojo", "capstone-stage", "ai-crash", "debug-clinic-lab", "project-builder"].includes(s.layout)) return "lab";
    return "concept";
  }

  function isSlideCompleted(s) {
    if (s.layout === "mcq-deck" && Array.isArray(s.readingIds)) {
      return s.readingIds.length > 0 && s.readingIds.every((id) => state.checks[id]?.correct);
    }
    if (s.layout === "code-dojo" && Array.isArray(s.drillIds)) {
      return s.drillIds.length > 0 && s.drillIds.every((id) => state.labs[id]?.passed);
    }
    if (s.layout === "micro-code-pad" && s.micro?.id) {
      return Boolean(state.labs[s.micro.id]?.passed);
    }
    if (s.layout === "ai-code-collab" && s.collab?.id) {
      return Boolean(state.labs[s.collab.id]?.passed);
    }
    if (s.labId && state.labs[s.labId]?.passed) {
      return true;
    }
    if (s.layout === "code-fill-run" && s.codeFill?.id) {
      return Boolean(state.fills[s.codeFill.id]?.passed);
    }
    if (s.layout === "paper-sketch-studio" && s.paperCheck?.id) {
      return Boolean(state.fills[s.paperCheck.id]?.passed);
    }
    if (s.layout === "bebras") {
      const ids = s.bebrasIds || (s.bebrasId ? [s.bebrasId] : []);
      return ids.length > 0 && ids.every((id) => state.bebras[id]?.correct);
    }
    if (s.fill && state.fills[s.fill.id]?.passed) return true;
    if (s.quizKey && state.checks[`q_${s.quizKey}`]?.correct) return true;
    if (s.qa && String(state.qa[s.qa.id]?.text || "").trim().length >= 4) return true;
    return false;
  }

  function buildSidebar() {
    const units = global.LP_COURSE.getUnits();
    const curUnitId = allSlides[currentIdx]?._unitId || units[0]?.id;
    const jumpBar = $("lesson-jump-bar");
    if (!jumpBar) return;
    jumpBar.innerHTML = units
      .map((u) => {
        const prog = global.LP_COURSE.computeUnitProgress(u, state);
        return `<button type="button" class="lesson-tab ${u.id === curUnitId ? "active" : ""}" data-jump-lesson="${esc(u.id)}" title="${esc(u.shortTitle || u.title)}">
          <span>${esc(u.badge || u.shortTitle)}</span>
          <span class="lesson-tab-pct">${prog.pct}%</span>
        </button>`;
      })
      .join("");
    jumpBar.querySelectorAll("[data-jump-lesson]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const found = allSlides.findIndex((s) => s._unitId === btn.dataset.jumpLesson);
        if (found >= 0) goToSlide(found);
      }),
    );
  }

  function updateProgressUI() {
    const overall = global.LP_COURSE.computeOverallProgress(state);
    if ($("hud-xp-pill")) $("hud-xp-pill").textContent = `${overall.done} / ${overall.total} 完成`;
    buildSidebar();
  }

  function goToSlide(idx) {
    if (!allSlides.length) return;
    const safe = Math.max(0, Math.min(allSlides.length - 1, idx));
    slideDir = safe < currentIdx ? "prev" : "next";
    currentIdx = safe;
    state.lastSlide = safe;
    try {
      const u = new URL(global.location.href);
      u.searchParams.set("s", String(safe + 1));
      history.replaceState(null, "", u.pathname + u.search);
    } catch {}
    renderCurrentSlide();
    buildSidebar();

    // Per-Lesson progress indicator in docked bottom bar (clean, zero clutter!)
    const curSlide = allSlides[safe];
    const lessonSlides = allSlides.filter((s) => s._unitId === curSlide._unitId);
    const posInLesson = lessonSlides.findIndex((s) => s._globalIdx === safe);
    const lessonPct = lessonSlides.length ? Math.round(((posInLesson + 1) / lessonSlides.length) * 100) : 0;
    const total = allSlides.length;

    if ($("footer-lesson-label")) {
      $("footer-lesson-label").textContent = curSlide._unitTitle || curSlide._unitBadge || "Lesson";
    }
    if ($("slide-counter")) {
      $("slide-counter").textContent = `本課第 ${posInLesson + 1} / ${lessonSlides.length} 頁`;
    }
    if ($("footer-prog-fill")) {
      $("footer-prog-fill").style.width = `${lessonPct}%`;
    }
    // Quick jump to end-of-lesson Practice & AI Discussion zone
    const practiceSlide = lessonSlides.find(
      (s) => s.practiceStart || ["micro-code-pad", "ai-code-collab", "code-dojo"].includes(s.layout),
    );
    const jpBtn = $("jump-practice-btn");
    if (jpBtn) {
      if (practiceSlide && safe < practiceSlide._globalIdx) {
        jpBtn.hidden = false;
        jpBtn.onclick = () => goToSlide(practiceSlide._globalIdx);
      } else {
        jpBtn.hidden = true;
      }
    }

    if ($("hud-counter")) $("hud-counter").textContent = `${posInLesson + 1} / ${lessonSlides.length}`;
    if ($("prev-slide-btn")) $("prev-slide-btn").disabled = safe === 0;
    if ($("next-slide-btn")) $("next-slide-btn").disabled = safe === total - 1;
    if ($("hud-prev-btn")) $("hud-prev-btn").disabled = safe === 0;
    if ($("hud-next-btn")) $("hud-next-btn").disabled = safe === total - 1;
    global.scrollTo({ top: 0, behavior: "instant" });
    persistState(false);
  }

  // ===== Progress, Wrong-Book & Offline HTML Review Handbook Modal =====
  function openProgressModal() {
    const overall = global.LP_COURSE.computeOverallProgress(state);
    const modal = $("progress-modal");
    $("pm-ring").style.setProperty("--pct", String(overall.overallPct));
    $("pm-pct").textContent = `${overall.overallPct}%`;
    $("pm-summary").textContent = `已完成 ${overall.done} / ${overall.total} 項互動練習（選擇識讀 ${overall.checksDone}/${overall.checksTotal} · 電腦填空 ${overall.fillsDone}/${overall.fillsTotal} · 思考問答 ${overall.qaDone}/${overall.qaTotal} · Bebras ${overall.bebrasDone}/${overall.bebrasTotal} · Python 實作 ${overall.labsDone}/${overall.labsTotal}）`;

    const wrongEl = $("pm-wrong-list");
    if (!state.wrongBook.length) {
      wrongEl.innerHTML = `<p style="margin:0;font-size:calc(15px * var(--fs-scale));color:var(--mint);font-weight:700;">目前沒有待複習的錯題，繼續保持！</p>`;
    } else {
      wrongEl.innerHTML = state.wrongBook
        .map((qid) => {
          const rec = state.checks[qid] || {};
          return `<div class="wrong-jump-item">
            <span>${esc(rec.title || qid)}</span>
            <button type="button" class="btn btn-sm btn-primary" data-jump-q="${esc(qid)}">跳到此題複習 →</button>
          </div>`;
        })
        .join("");
      wrongEl.querySelectorAll("[data-jump-q]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const qid = btn.dataset.jumpQ;
          const targetIdx = allSlides.findIndex(
            (s) =>
              (Array.isArray(s.readingIds) && s.readingIds.includes(qid)) ||
              `q_${s.quizKey}` === qid ||
              `bug_${s.bugKey}` === qid,
          );
          modal.hidden = true;
          if (targetIdx >= 0) goToSlide(targetIdx);
        }),
      );
    }
    modal.hidden = false;
  }

  function exportOfflineHandbook() {
    const userName = cloudUser?.displayName || "學員";
    const overall = global.LP_COURSE.computeOverallProgress(state);
    const qaHtml = Object.entries(state.qa || {})
      .filter(([, r]) => r && String(r.text || "").trim())
      .map(([, r]) => `<div class="box"><strong>${esc(r.title)}</strong><p style="white-space:pre-wrap;">${esc(r.text)}</p></div>`)
      .join("");
    const fillHtml = Object.entries(state.fills || {})
      .map(([, r]) => `<div class="box"><strong>${esc(r.title)}</strong>（${r.passed ? "全對" : esc(r.scoreText || "填答中")}）：<code>${esc(JSON.stringify(r.answers || {}))}</code></div>`)
      .join("");
    const labHtml = Object.entries(state.labs || {})
      .filter(([, r]) => r && r.code)
      .map(([, r]) => `<div class="box"><strong>${esc(r.title)}</strong>（${r.passed ? "PASS" : "草稿"}）<pre>${esc(r.code)}</pre></div>`)
      .join("");
    const guidesHtml = (PB.CHAPTER_GUIDES || [])
      .map((g) => `<div class="box"><h3>${esc(g.title)}</h3><p>${esc(g.summary)}</p><p style="color:#c2410c;"><strong>核心口訣：</strong>${esc(g.keyRule)}</p></div>`)
      .join("");

    const doc = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>${esc(userName)} 的 Python 運算思維複習手冊</title>
<style>body{font-family:"Noto Sans TC",sans-serif;max-width:920px;margin:28px auto;padding:0 18px;background:#fffaf4;color:#221f33;line-height:1.7}h1,h2{color:#c93326}.box{background:#fff;border:1px solid #e6dccf;border-radius:14px;padding:14px 16px;margin-bottom:12px}pre{background:#201e30;color:#f7f4ff;padding:12px;border-radius:10px;overflow-x:auto;font-size:12.5px}</style></head>
<body><h1>Telearn 得能教育｜${esc(userName)} 的離線個人複習手冊</h1>
<p>匯出時間：${new Date().toLocaleString("zh-TW")} ｜ 互動總完成度：<strong>${overall.overallPct}%</strong>（${overall.done} / ${overall.total}）</p>
<h2>一、我的電腦思考問答與專題藍圖</h2>${qaHtml || "<p>尚無問答紀錄。</p>"}
<h2>二、我的電腦互動填空紀錄</h2>${fillHtml || "<p>尚無填空紀錄。</p>"}
<h2>三、我親手寫過的 Python 實作程式碼</h2>${labHtml || "<p>尚無實作紀錄。</p>"}
<h2>四、核心觀念總整理</h2>${guidesHtml}
</body></html>`;
    const blob = new Blob([doc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Telearn_Python_Review_${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("已下載離線精裝複習手冊 (.html)！");
  }

  // ===== Fullscreen & Keyboard =====
  function togglePresentMode(force) {
    const want = typeof force === "boolean" ? force : !document.body.classList.contains("present-mode");
    document.body.classList.toggle("present-mode", want);
    if ($("present-toggle")) $("present-toggle").classList.toggle("active", want);
    if (want) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(() => activeEditors.forEach((cm) => cm.refresh()), 80);
  }

  // ===== Boot =====
  async function boot() {
    allSlides = global.LP_COURSE.getAllSlides();

    // Classroom Typography Scale Controls (A- / A+, persisted in localStorage)
    const FONT_LEVELS = [
      { key: "sm", label: "精巧 (94%)" },
      { key: "md", label: "教室標準 (106%)" },
      { key: "lg", label: "投影大字 (118%)" },
      { key: "xl", label: "互動超大 (130%)" },
    ];
    let fontIdx = 1;
    try {
      const savedFont = localStorage.getItem("telearn_lp_font");
      const foundIdx = FONT_LEVELS.findIndex((f) => f.key === savedFont);
      if (foundIdx >= 0) fontIdx = foundIdx;
    } catch {}
    function applyFontScale(announce) {
      const cur = FONT_LEVELS[fontIdx];
      document.body.setAttribute("data-font", cur.key);
      if ($("font-dec-btn")) $("font-dec-btn").disabled = fontIdx === 0;
      if ($("font-inc-btn")) $("font-inc-btn").disabled = fontIdx === FONT_LEVELS.length - 1;
      try { localStorage.setItem("telearn_lp_font", cur.key); } catch {}
      setTimeout(() => activeEditors.forEach((cm) => cm.refresh()), 50);
      if (announce) showToast(`投影片字體：${cur.label}`);
    }
    applyFontScale(false);
    if ($("font-dec-btn")) {
      $("font-dec-btn").addEventListener("click", () => {
        if (fontIdx > 0) { fontIdx -= 1; applyFontScale(true); }
      });
    }
    if ($("font-inc-btn")) {
      $("font-inc-btn").addEventListener("click", () => {
        if (fontIdx < FONT_LEVELS.length - 1) { fontIdx += 1; applyFontScale(true); }
      });
    }

    // Wire UI buttons
    $("prev-slide-btn").addEventListener("click", () => goToSlide(currentIdx - 1));
    $("next-slide-btn").addEventListener("click", () => goToSlide(currentIdx + 1));
    $("hud-prev-btn").addEventListener("click", () => goToSlide(currentIdx - 1));
    $("hud-next-btn").addEventListener("click", () => goToSlide(currentIdx + 1));
    if ($("sidebar-toggle") && $("deck-sidebar")) {
      $("sidebar-toggle").addEventListener("click", () => $("deck-sidebar").classList.toggle("open"));
    }
    $("present-toggle").addEventListener("click", () => togglePresentMode());
    $("hud-exit-btn").addEventListener("click", () => togglePresentMode(false));
    $("progress-modal-btn").addEventListener("click", openProgressModal);
    $("pm-close-btn").addEventListener("click", () => { $("progress-modal").hidden = true; });
    $("progress-modal").addEventListener("click", (e) => { if (e.target === $("progress-modal")) $("progress-modal").hidden = true; });
    $("pm-export-html").addEventListener("click", exportOfflineHandbook);
    $("pm-export-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(buildSyncPayload(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `telearn-python-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("已匯出 JSON 進度備份！");
    });

    $("teacher-toggle").addEventListener("click", (e) => {
      teacherMode = !teacherMode;
      document.body.classList.toggle("teacher-mode", teacherMode);
      e.currentTarget.classList.toggle("active", teacherMode);
      renderCurrentSlide();
    });

    if ($("teacher-reset-btn")) {
      $("teacher-reset-btn").addEventListener("click", async (e) => {
        if (!isInstructor) return;
        const ok = global.confirm(
          "確定要清空「講師帳號」的所有投影片作答、填空、問答與實作紀錄嗎？\n\n・會同步歸零雲端與本機紀錄（方便帶下一位學生重新演示）\n・不會影響任何學生的資料，也不會刪除 /lab 筆記本",
        );
        if (!ok) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = "清除中…";
        try {
          clearTimeout(syncTimer);
          let nextRev = 0;
          if (global.LPShell && global.LPShell.getCapabilities().available) {
            const res = await global.LPShell.apiJson("/teacher/api/self/reset-progress", {
              method: "POST",
              body: JSON.stringify({}),
            });
            nextRev = Number(res?.revision || 0);
          }
          const keepNotebook = state.colabNotebook || null;
          state = {
            version: 3,
            xp: 0,
            lastSlide: currentIdx,
            checks: {},
            fills: {},
            qa: {},
            bebras: {},
            labs: {},
            assignments: {},
            wrongBook: [],
            ...(keepNotebook ? { colabNotebook: keepNotebook } : {}),
          };
          try {
            localStorage.removeItem(storeKey());
            if (cloudUser?.userId) {
              localStorage.removeItem(`telearn_lp_v2_${cloudUser.userId}`);
              localStorage.removeItem(`telearn_lp_v3_${cloudUser.userId}`);
            }
            localStorage.removeItem("telearn_lp_v2_guest");
            localStorage.removeItem("telearn_lp_v3_guest");
          } catch {}
          if (nextRev) setSyncPill("", `雲端已歸零 (v${nextRev})`);
          updateProgressUI();
          renderCurrentSlide();
          showToast("已清空講師教學紀錄（雲端與本機皆已歸零）！");
        } catch (err) {
          showToast("清除失敗：" + (err?.message || "請稍後再試"));
        } finally {
          btn.disabled = false;
          btn.textContent = "清除教學紀錄";
        }
      });
    }

    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && document.body.classList.contains("present-mode")) {
        document.body.classList.remove("present-mode");
        $("present-toggle").classList.remove("active");
      }
      setTimeout(() => activeEditors.forEach((cm) => cm.refresh()), 80);
    });

    document.addEventListener("keydown", (e) => {
      const active = document.activeElement;
      const tag = active ? active.tagName : "";
      const inEditor = tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || (active && active.closest && active.closest(".CodeMirror"));
      if (e.key === "Escape" && document.body.classList.contains("present-mode")) { togglePresentMode(false); return; }
      if (e.key === "Escape" && !$("progress-modal").hidden) { $("progress-modal").hidden = true; return; }
      if (inEditor) return;
      if (e.key === "ArrowRight") goToSlide(currentIdx + 1);
      else if (e.key === "ArrowLeft") goToSlide(currentIdx - 1);
      else if (e.key === "f" || e.key === "F") { e.preventDefault(); togglePresentMode(); }
    });

    // Cloud Auth & Session Sync
    if (global.LPShell) {
      const { capabilities, session } = await global.LPShell.init();
      if (capabilities.available && session.authenticated) {
        cloudUser = session.user;
        isInstructor = Boolean(session.isInstructor);
        const uChip = $("deck-user-chip");
        if (uChip && cloudUser) {
          uChip.hidden = false;
          const initials = (cloudUser.displayName || cloudUser.email || "TL").trim().slice(0, 2).toUpperCase();
          uChip.innerHTML = `<span class="user-chip-avatar">${esc(initials)}</span><span>${esc(cloudUser.displayName || cloudUser.email)}</span>`;
        }
        if ($("deck-logout-btn")) {
          $("deck-logout-btn").hidden = false;
          $("deck-logout-btn").addEventListener("click", () => global.LPShell.signOut());
        }
        if (isInstructor) {
          if ($("deck-teacher-link")) $("deck-teacher-link").hidden = false;
          if ($("teacher-toggle")) $("teacher-toggle").hidden = false;
          if ($("teacher-reset-btn")) $("teacher-reset-btn").hidden = false;
        }
        let localS = null;
        try {
          const raw = localStorage.getItem(storeKey());
          if (raw) localS = JSON.parse(raw);
        } catch {}
        state = mergeIncomingState(localS, session.state);
        setSyncPill("", `雲端已同步 (v${session.revision || 0})`);
      } else {
        try {
          const raw = localStorage.getItem(storeKey());
          if (raw) state = mergeIncomingState(JSON.parse(raw), null);
        } catch {}
        setSyncPill("", "本機離線模式");
      }
    }

    // Determine initial slide from URL (?s=, ?unit=, ?id=) or saved lastSlide
    const params = new URLSearchParams(global.location.search);
    let startIdx = Number(state.lastSlide || 0);
    if (params.has("s")) {
      const n = Number(params.get("s"));
      if (Number.isFinite(n) && n >= 1) startIdx = n - 1;
    } else if (params.get("id") || params.get("unit")) {
      const targetUnit = params.get("id") || params.get("unit");
      const found = allSlides.findIndex((s) => s._unitId === targetUnit);
      if (found >= 0) startIdx = found;
    }

    buildSidebar();
    goToSlide(startIdx);
    if (typeof global.loadPyodide === "function") ensurePyodide().catch(() => {});
  }

  global.addEventListener("DOMContentLoaded", boot);
})(window);
