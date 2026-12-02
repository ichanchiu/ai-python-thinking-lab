/* Telearn 得能教育 — 學生專屬練習站、多學生紀錄、錯題本與離線回家複習包引擎（嚴格零 Emoji） */
(function () {
  "use strict";

  const C = window.CURRICULUM;
  const PB = window.PRACTICE_BANK;
  const HL = window.PyHighlight;
  const STORE_KEY = "telearn_student_profiles_v1";

  let pyodideInstance = null;
  let pyodideLoadingPromise = null;

  /* Map each of the 31 drills cleanly into Chapters 1..7 */
  const DRILL_CH_MAP = {
    d07a: 1, d07b: 1,
    d10a: 2, d10b: 2, d10c: 2, d11a: 2, d12a: 2,
    d16a: 3, d16b: 3, d17a: 3, d17b: 3, d18a: 3,
    d22a: 4, d22b: 4, d22c: 4, d24a: 4, d24b: 4,
    d31a: 5, d31b: 5, d31c: 5, d34a: 5, d34b: 5, d36a: 5, d36b: 5,
    d26a: 6, d36c: 6, d39a: 6,
    d38a: 7, d38b: 7, d38c: 7, d41a: 7
  };
  const DRILL_KEYS = Object.keys(C.DRILLS);
  const CH_NAMES = {
    1: "Ch1 演算法", 2: "Ch2 變數設值", 3: "Ch3 布林條件",
    4: "Ch4 迴圈物理", 5: "Ch5 陣列字典", 6: "Ch6 除錯排序", 7: "Ch7 函式審查"
  };

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function fireConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const colors = ["#ff7a59", "#f43f8e", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b"];
    const parts = Array.from({ length: 55 }, () => ({
      x: canvas.width * (0.25 + Math.random() * 0.5), y: canvas.height * 0.3,
      vx: (Math.random() - 0.5) * 11, vy: -4 - Math.random() * 8,
      size: 5 + Math.random() * 6, rot: Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)], life: 55 + Math.random() * 25
    }));
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      parts.forEach((p) => {
        if (p.life > 0) {
          alive = true; p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life -= 1; p.rot += 0.14;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore();
        }
      });
      if (alive) requestAnimationFrame(tick); else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  /* ===== Multi-Student Profile Storage ===== */
  function makeBlankProfile(name) {
    return {
      name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      xp: 0,
      reading: {},     // { r01: { pick, ok, attempts, everWrong } }
      bebras: {},      // { b01: { pick, ok, note, everWrong } }
      drills: {},      // { d07a: { passed, code, attempts } }
      diaryNote: ""
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.profiles && Object.keys(parsed.profiles).length > 0) return parsed;
      }
    } catch (e) {}
    return { activeId: "default", profiles: { default: makeBlankProfile("我的學習檔案") } };
  }

  let db = loadStore();
  let cloudUser = null;
  let cloudSyncTimer = null;
  let cloudReady = false;

  function cloudStoreKey(userId) {
    return `telearn_cloud_user_${userId}_v1`;
  }

  function curProfile() {
    if (!db.profiles[db.activeId]) db.activeId = Object.keys(db.profiles)[0];
    return db.profiles[db.activeId];
  }

  function computeChapterPcts(p) {
    const out = {};
    for (let ch = 1; ch <= 7; ch++) {
      const rq = PB.READING_QUESTIONS.filter((q) => q.ch === ch);
      const bq = PB.BEBRAS_PUZZLES.filter((b) => b.ch === ch);
      const dq = DRILL_KEYS.filter((k) => DRILL_CH_MAP[k] === ch);
      const total = rq.length + bq.length + dq.length;
      const done =
        rq.filter((q) => p.reading[q.id] && p.reading[q.id].ok).length +
        bq.filter((b) => p.bebras[b.id] && p.bebras[b.id].ok).length +
        dq.filter((k) => p.drills[k] && p.drills[k].passed).length;
      out[`ch${ch}`] = total ? Math.round((done / total) * 100) : 0;
    }
    return out;
  }

  function buildCloudStatePayload(p) {
    const reading = {};
    for (const q of PB.READING_QUESTIONS) {
      const rec = p.reading[q.id];
      if (!rec) continue;
      reading[q.id] = {
        pick: rec.pick,
        selected: rec.pick,
        ok: Boolean(rec.ok),
        correct: Boolean(rec.ok),
        attempts: Number(rec.attempts || 1),
        everWrong: Boolean(rec.everWrong),
        chapter: `ch${q.ch}`,
      };
    }
    const bebras = {};
    for (const b of PB.BEBRAS_PUZZLES) {
      const rec = p.bebras[b.id];
      if (!rec) continue;
      bebras[b.id] = {
        pick: rec.pick,
        selected: rec.pick,
        ok: Boolean(rec.ok),
        correct: Boolean(rec.ok),
        note: rec.note || "",
        everWrong: Boolean(rec.everWrong),
        chapter: `ch${b.ch}`,
      };
    }
    const drills = {};
    for (const k of DRILL_KEYS) {
      const rec = p.drills[k];
      if (!rec) continue;
      drills[k] = {
        passed: Boolean(rec.passed),
        code: rec.code || "",
        attempts: Number(rec.attempts || 0),
        chapter: `ch${DRILL_CH_MAP[k] || 1}`,
      };
    }
    const wrongBook = [];
    for (const q of PB.READING_QUESTIONS) {
      if (p.reading[q.id] && !p.reading[q.id].ok) wrongBook.push(q.id);
    }
    for (const b of PB.BEBRAS_PUZZLES) {
      if (p.bebras[b.id] && !p.bebras[b.id].ok) wrongBook.push(b.id);
    }
    return {
      version: 2,
      name: p.name,
      xp: Number(p.xp || 0),
      diaryNote: p.diaryNote || "",
      chapters: computeChapterPcts(p),
      reading,
      bebras,
      drills,
      wrongBook,
      updatedAt: p.updatedAt || new Date().toISOString(),
    };
  }

  function mergeProfiles(localP, cloudState, displayName) {
    const merged = makeBlankProfile(displayName || localP?.name || cloudState?.name || "探索者");
    const L = localP || {};
    const R = cloudState || {};
    merged.xp = Math.max(Number(L.xp || 0), Number(R.xp || 0));
    merged.diaryNote = (R.diaryNote && R.diaryNote.length >= (L.diaryNote || "").length) ? R.diaryNote : (L.diaryNote || R.diaryNote || "");

    const rKeys = new Set([...Object.keys(L.reading || {}), ...Object.keys(R.reading || {})]);
    for (const k of rKeys) {
      const a = L.reading?.[k];
      const b = R.reading?.[k];
      if (a && !b) merged.reading[k] = a;
      else if (b && !a) merged.reading[k] = { pick: b.pick ?? b.selected, ok: Boolean(b.ok ?? b.correct), attempts: Number(b.attempts || 1), everWrong: Boolean(b.everWrong) };
      else if (a && b) {
        const bOk = Boolean(b.ok ?? b.correct);
        merged.reading[k] = {
          pick: a.ok ? a.pick : (bOk ? (b.pick ?? b.selected) : (b.pick ?? b.selected ?? a.pick)),
          ok: Boolean(a.ok || bOk),
          attempts: Math.max(Number(a.attempts || 1), Number(b.attempts || 1)),
          everWrong: Boolean(a.everWrong || b.everWrong),
        };
      }
    }

    const bKeys = new Set([...Object.keys(L.bebras || {}), ...Object.keys(R.bebras || {})]);
    for (const k of bKeys) {
      const a = L.bebras?.[k];
      const b = R.bebras?.[k];
      if (a && !b) merged.bebras[k] = a;
      else if (b && !a) merged.bebras[k] = { pick: b.pick ?? b.selected, ok: Boolean(b.ok ?? b.correct), note: b.note || "", everWrong: Boolean(b.everWrong) };
      else if (a && b) {
        const bOk = Boolean(b.ok ?? b.correct);
        merged.bebras[k] = {
          pick: a.ok ? a.pick : (bOk ? (b.pick ?? b.selected) : (b.pick ?? b.selected ?? a.pick)),
          ok: Boolean(a.ok || bOk),
          note: (b.note && b.note.length >= (a.note || "").length) ? b.note : (a.note || b.note || ""),
          everWrong: Boolean(a.everWrong || b.everWrong),
        };
      }
    }

    const dKeys = new Set([...Object.keys(L.drills || {}), ...Object.keys(R.drills || {})]);
    for (const k of dKeys) {
      const a = L.drills?.[k];
      const b = R.drills?.[k];
      if (a && !b) merged.drills[k] = a;
      else if (b && !a) merged.drills[k] = { passed: Boolean(b.passed), code: b.code || "", attempts: Number(b.attempts || 0) };
      else if (a && b) {
        merged.drills[k] = {
          passed: Boolean(a.passed || b.passed),
          code: (b.passed && !a.passed) ? (b.code || a.code || "") : (a.code || b.code || ""),
          attempts: Math.max(Number(a.attempts || 0), Number(b.attempts || 0)),
        };
      }
    }
    return merged;
  }

  function updateCloudPill(status, label) {
    const dot = document.getElementById("stu-cloud-dot");
    const txt = document.getElementById("stu-cloud-text");
    if (!dot || !txt) return;
    txt.textContent = label;
    dot.style.background =
      status === "synced" ? "#10b981" :
      status === "syncing" ? "#f59e0b" :
      status === "error" ? "#e85d4a" : "#8b5cf6";
  }

  async function pushToCloudNow(manual = false) {
    if (!cloudReady || !cloudUser || !window.LPShell) return;
    updateCloudPill("syncing", "雲端同步中...");
    try {
      const payload = buildCloudStatePayload(curProfile());
      const res = await window.LPShell.saveCloudState(payload);
      if (res && res.synced) {
        updateCloudPill("synced", `${cloudUser.displayName} · 雲端已同步 (Rev.${res.revision})`);
        if (manual) showToast(`已同步最新學習進度至雲端 (Rev.${res.revision})`);
      }
    } catch (err) {
      updateCloudPill("error", "同步失敗，請稍後重試");
      if (manual) showToast("雲端同步失敗：" + err.message);
    }
  }

  function scheduleCloudSync() {
    if (!cloudReady || !cloudUser) return;
    updateCloudPill("syncing", "等待自動同步...");
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => pushToCloudNow(false), 1200);
  }

  function saveDB() {
    curProfile().updatedAt = new Date().toISOString();
    try {
      if (cloudUser) {
        localStorage.setItem(cloudStoreKey(cloudUser.userId), JSON.stringify(curProfile()));
      } else {
        localStorage.setItem(STORE_KEY, JSON.stringify(db));
      }
    } catch (e) {}
    scheduleCloudSync();
  }

  /* ===== Pyodide Runner ===== */
  function setPyStatus(mode, text) {
    const pill = document.getElementById("stu-py-status"), txt = document.getElementById("stu-py-text");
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

  function friendlyHint(err) {
    if (/SyntaxError/.test(err)) return "\n[中文小提示] 語法錯誤：檢查結尾冒號 :、引號成對或括號。";
    if (/IndentationError/.test(err)) return "\n[中文小提示] 縮排錯誤：if/for/def 下方記得縮排 4 格空白。";
    if (/NameError/.test(err)) return "\n[中文小提示] 找不到變數或函式名稱：檢查拼字與大小寫。";
    if (/TypeError/.test(err)) return "\n[中文小提示] 型態錯誤：字串與數字不能直接加減，先用 int() 轉型。";
    if (/ZeroDivisionError/.test(err)) return "\n[中文小提示] 除以零錯誤：先檢查除數是否為 0！";
    return "";
  }

  /* ===== Profile Switcher & Dashboard Rendering ===== */
  function renderProfileSelect() {
    const sel = document.getElementById("stu-profile-select");
    sel.innerHTML = Object.entries(db.profiles).map(([id, p]) => `<option value="${escapeHtml(id)}" ${id === db.activeId ? "selected" : ""}>${escapeHtml(p.name)}</option>`).join("");
    document.getElementById("stu-name-display").textContent = curProfile().name;
    document.getElementById("stu-diary-note").value = curProfile().diaryNote || "";
  }

  document.getElementById("stu-profile-select").addEventListener("change", (e) => {
    db.activeId = e.target.value; saveDB(); refreshAllViews();
    showToast(`已切換至「${curProfile().name}」的學習紀錄！`);
  });

  document.getElementById("stu-new-profile-btn").addEventListener("click", () => {
    const name = window.prompt("請輸入新學生的暱稱或代號（例：Alex 或 座號 08）：");
    if (!name || !name.trim()) return;
    const id = "stu_" + Date.now();
    db.profiles[id] = makeBlankProfile(name.trim());
    db.activeId = id; saveDB(); refreshAllViews();
    showToast(`已建立新學習檔案：${name.trim()}`);
  });

  document.getElementById("stu-diary-note").addEventListener("input", (e) => {
    curProfile().diaryNote = e.target.value; saveDB();
  });

  function getWrongList() {
    const p = curProfile();
    const wrongR = PB.READING_QUESTIONS.filter((q) => p.reading[q.id] && !p.reading[q.id].ok);
    const wrongB = PB.BEBRAS_PUZZLES.filter((b) => p.bebras[b.id] && !p.bebras[b.id].ok);
    return { wrongR, wrongB, total: wrongR.length + wrongB.length };
  }

  function renderDashboard() {
    const p = curProfile();
    const readDone = PB.READING_QUESTIONS.filter((q) => p.reading[q.id] && p.reading[q.id].ok).length;
    const readTried = PB.READING_QUESTIONS.filter((q) => p.reading[q.id]).length;
    const bebDone = PB.BEBRAS_PUZZLES.filter((b) => p.bebras[b.id] && p.bebras[b.id].ok).length;
    const drillDone = DRILL_KEYS.filter((k) => p.drills[k] && p.drills[k].passed).length;
    const wrong = getWrongList();

    document.getElementById("stat-xp").textContent = p.xp;
    document.getElementById("stat-read").textContent = `${readDone}/${PB.READING_QUESTIONS.length}`;
    document.getElementById("stat-bebras").textContent = `${bebDone}/${PB.BEBRAS_PUZZLES.length}`;
    document.getElementById("stat-drills").textContent = `${drillDone}/${DRILL_KEYS.length}`;
    document.getElementById("stat-acc").textContent = readTried ? `${Math.round((readDone / readTried) * 100)}%` : "尚未作答";
    document.getElementById("stat-wrong-cnt").textContent = wrong.total;
    document.getElementById("tab-wrong-badge").textContent = wrong.total;

    const mGrid = document.getElementById("stu-mastery-grid");
    mGrid.innerHTML = [1, 2, 3, 4, 5, 6, 7].map((ch) => {
      const rq = PB.READING_QUESTIONS.filter((q) => q.ch === ch);
      const bq = PB.BEBRAS_PUZZLES.filter((b) => b.ch === ch);
      const dq = DRILL_KEYS.filter((k) => DRILL_CH_MAP[k] === ch);
      const total = rq.length + bq.length + dq.length;
      const done = rq.filter((q) => p.reading[q.id] && p.reading[q.id].ok).length
        + bq.filter((b) => p.bebras[b.id] && p.bebras[b.id].ok).length
        + dq.filter((k) => p.drills[k] && p.drills[k].passed).length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      return `<div class="mastery-item">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>${CH_NAMES[ch]}</span><span style="color:var(--violet);">${pct}%</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
      </div>`;
    }).join("");
  }

  /* ===== Tab Switching ===== */
  function switchTab(tabName) {
    document.querySelectorAll("#portal-tabs .portal-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
    document.querySelectorAll(".portal-pane").forEach((p) => p.classList.toggle("active", p.id === `pane-${tabName}`));
    if (tabName === "coding") {
      setTimeout(() => {
        const ed = document.getElementById("sd-editor");
        if (ed && ed._cm) ed._cm.refresh();
      }, 30);
    }
    if (tabName === "wrong") renderWrongNotebook();
  }
  document.querySelectorAll("#portal-tabs .portal-tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  document.getElementById("stu-jump-wrong-btn").addEventListener("click", () => switchTab("wrong"));

  /* ===== TAB 1: 32 Code Reading Questions ===== */
  let readFilterCh = "all";
  let readUnsolvedOnly = false;

  function renderReadingCardHTML(q, rec) {
    const solved = rec && rec.ok;
    const wrongFlag = rec && !rec.ok;
    return `<article class="q-card ${solved ? "solved" : wrongFlag ? "wrong-flag" : ""}" data-qid="${q.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <span class="quiz-tag">${CH_NAMES[q.ch]} · ${escapeHtml(q.tag)}</span>
        <span style="font-size:11.5px;font-weight:800;color:${solved ? "var(--mint)" : wrongFlag ? "var(--coral)" : "var(--muted)"};">${solved ? "已答對 (+25 XP)" : wrongFlag ? "待消滅錯題" : "未作答"}</span>
      </div>
      <div style="font-size:15px;font-weight:900;">${q.id.toUpperCase()} · ${escapeHtml(q.title)}</div>
      ${HL.renderCodeWithLines(q.code)}
      <div style="font-size:13.5px;font-weight:800;color:var(--ink);">${escapeHtml(q.question)}</div>
      <div class="quiz-opts">
        ${q.options.map((opt, idx) => {
          const cls = rec ? (idx === q.correct && rec.ok ? "correct" : idx === rec.pick && !rec.ok ? "wrong" : "") : "";
          return `<button type="button" class="quiz-opt ${cls}" data-ropt="${idx}">${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}</button>`;
        }).join("")}
      </div>
      <div class="quiz-fb ${rec ? (rec.ok ? "show ok" : "show bad") : ""}">
        ${rec ? (rec.ok
          ? `<strong>答對了！逐行追蹤：</strong><br />${q.trace.map((t) => "• " + escapeHtml(t)).join("<br />")}<br /><strong>口訣：</strong>${escapeHtml(q.takeaway)}`
          : `<strong>先別急，再追蹤一次！</strong>提示：試著把每一行的變數值寫下來對照，或再試另一個選項。`) : ""}
      </div>
    </article>`;
  }

  function bindReadingCardEvents(container) {
    container.querySelectorAll(".q-card[data-qid]").forEach((card) => {
      const q = PB.READING_QUESTIONS.find((x) => x.id === card.dataset.qid);
      if (!q) return;
      card.querySelectorAll(".quiz-opt").forEach((btn) => btn.addEventListener("click", () => {
        const pick = Number(btn.dataset.ropt);
        const ok = pick === q.correct;
        const p = curProfile();
        const prev = p.reading[q.id] || { attempts: 0, everWrong: false, ok: false };
        const wasSolved = prev.ok;
        p.reading[q.id] = { pick, ok, attempts: prev.attempts + 1, everWrong: prev.everWrong || !ok };
        if (ok && !wasSolved) { p.xp += 25; fireConfetti(); showToast(`識讀過關 ${q.title} (+25 XP)`); }
        else if (!ok) showToast("已自動收入「我的錯題本」，再追蹤看看！");
        saveDB(); renderDashboard(); renderReadingGrid(); renderWrongNotebook();
      }));
    });
  }

  function renderReadingGrid() {
    const p = curProfile();
    const list = PB.READING_QUESTIONS.filter((q) => {
      if (readFilterCh !== "all" && q.ch !== Number(readFilterCh)) return false;
      if (readUnsolvedOnly && p.reading[q.id] && p.reading[q.id].ok) return false;
      return true;
    });
    const grid = document.getElementById("reading-grid");
    grid.innerHTML = list.length
      ? list.map((q) => renderReadingCardHTML(q, p.reading[q.id])).join("")
      : `<div class="w-card mint" style="grid-column:1/-1;text-align:center;"><h3>太厲害了！這個範圍的程式碼識讀已經全部答對！</h3></div>`;
    bindReadingCardEvents(grid);
  }

  document.querySelectorAll("#read-ch-filter .pill-btn").forEach((b) => b.addEventListener("click", () => {
    readFilterCh = b.dataset.rch;
    document.querySelectorAll("#read-ch-filter .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
    renderReadingGrid();
  }));
  document.getElementById("read-unsolved-only").addEventListener("change", (e) => { readUnsolvedOnly = e.target.checked; renderReadingGrid(); });

  /* ===== TAB 2: 7 Real Bebras Puzzles + Student Reflection Notes ===== */
  function renderBebrasGrid() {
    const p = curProfile();
    const grid = document.getElementById("bebras-grid");
    grid.innerHTML = PB.BEBRAS_PUZZLES.map((b) => {
      const rec = p.bebras[b.id] || {};
      const solved = !!rec.ok;
      const wrong = rec.pick !== undefined && !rec.ok;
      return `<article class="q-card ${solved ? "solved" : wrong ? "wrong-flag" : ""}" data-bid="${b.id}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="role-chip quiz">${CH_NAMES[b.ch]} · ${escapeHtml(b.ctConcept)}</span>
          <span style="font-size:11.5px;font-weight:800;color:${solved ? "var(--mint)" : "var(--coral)"};">${solved ? "已解開 (+40 XP)" : b.difficulty}</span>
        </div>
        <div style="font-size:16px;font-weight:900;">${escapeHtml(b.title)}</div>
        <p style="margin:0;font-size:13px;">${escapeHtml(b.story)}</p>
        <div>${b.svg}</div>
        <div style="font-size:13.5px;font-weight:800;color:var(--violet);">${escapeHtml(b.question)}</div>
        <div class="quiz-opts">${b.options.map((opt, idx) => {
          const cls = rec.pick !== undefined ? (idx === b.correct && rec.ok ? "correct" : idx === rec.pick && !rec.ok ? "wrong" : "") : "";
          return `<button type="button" class="quiz-opt ${cls}" data-bopt="${idx}">${escapeHtml(opt)}</button>`;
        }).join("")}</div>
        <div class="btn-row" style="margin-top:2px;"><button type="button" class="btn btn-sm" data-bhint>顯示思考提示</button></div>
        <div class="drill-hint-box" data-bhint-box hidden><strong>提示：</strong>${escapeHtml(b.hint)}</div>
        <div class="quiz-fb ${rec.pick !== undefined ? (rec.ok ? "show ok" : "show bad") : ""}">${rec.pick !== undefined ? (rec.ok ? escapeHtml(b.explain) : "這題藏著運算思維陷阱喔，先看提示再推演一次！") : ""}</div>
        <div class="form-field" style="margin:4px 0 0;">
          <label style="font-size:12px;">我的解題思路筆記（自動收錄進回家複習手冊）：</label>
          <textarea class="text-area" data-bnote style="min-height:48px;" placeholder="寫下你是怎麼一步步推論出答案的…">${escapeHtml(rec.note || "")}</textarea>
        </div>
      </article>`;
    }).join("");

    grid.querySelectorAll(".q-card[data-bid]").forEach((card) => {
      const b = PB.BEBRAS_PUZZLES.find((x) => x.id === card.dataset.bid);
      card.querySelector("[data-bhint]").addEventListener("click", () => { const box = card.querySelector("[data-bhint-box]"); box.hidden = !box.hidden; });
      card.querySelector("[data-bnote]").addEventListener("input", (e) => {
        const p = curProfile();
        p.bebras[b.id] = Object.assign({}, p.bebras[b.id] || {}, { note: e.target.value });
        saveDB();
      });
      card.querySelectorAll(".quiz-opt").forEach((btn) => btn.addEventListener("click", () => {
        const pick = Number(btn.dataset.bopt), ok = pick === b.correct;
        const p = curProfile();
        const prev = p.bebras[b.id] || {};
        p.bebras[b.id] = Object.assign({}, prev, { pick, ok, everWrong: prev.everWrong || !ok });
        if (ok && !prev.ok) { p.xp += 40; fireConfetti(); showToast(`解開 Bebras 題目 (+40 XP)`); }
        else if (!ok) showToast("已記到錯題本，點提示再挑戰一次！");
        saveDB(); renderDashboard(); renderBebrasGrid(); renderWrongNotebook();
      }));
    });
  }

  /* ===== TAB 3: 31 Python Auto-Graded Drills (Real CodeMirror 5) ===== */
  let codeFilterCh = "all";
  let activeDrillKey = DRILL_KEYS[0];

  function renderCodeDrillPills() {
    const p = curProfile();
    const filtered = DRILL_KEYS.filter((k) => codeFilterCh === "all" || DRILL_CH_MAP[k] === Number(codeFilterCh));
    if (!filtered.includes(activeDrillKey) && filtered.length) activeDrillKey = filtered[0];
    const bar = document.getElementById("code-drill-pills");
    bar.innerHTML = filtered.map((k) => {
      const passed = p.drills[k] && p.drills[k].passed;
      return `<button type="button" class="pill-btn ${k === activeDrillKey ? "active" : ""} ${passed ? "passed" : ""}" data-dk="${k}">${passed ? "[PASS] " : ""}${escapeHtml(C.DRILLS[k].label)}</button>`;
    }).join("");
    bar.querySelectorAll(".pill-btn").forEach((b) => b.addEventListener("click", () => {
      activeDrillKey = b.dataset.dk;
      renderCodeDrillPills();
      loadActiveDrill();
    }));
  }

  function loadActiveDrill() {
    const p = curProfile(), d = C.DRILLS[activeDrillKey], rec = p.drills[activeDrillKey] || {};
    document.getElementById("sd-ch-tag").textContent = CH_NAMES[DRILL_CH_MAP[activeDrillKey]] || "Python 實作";
    document.getElementById("sd-title").textContent = d.title;
    document.getElementById("sd-desc").innerHTML = d.desc;
    const chip = document.getElementById("sd-status-chip");
    chip.textContent = rec.passed ? "已通關 (+50 XP)" : "挑戰中";
    chip.className = `role-chip ${rec.passed ? "handout" : "teach"}`;

    const ed = document.getElementById("sd-editor");
    ed.value = rec.code !== undefined ? rec.code : d.starter;
    if (HL && HL.refreshEditor) HL.refreshEditor(ed);

    const hb = document.getElementById("sd-hint-box");
    hb.textContent = d.hint; hb.hidden = true;
    document.getElementById("sd-test-header").textContent = `即時驗收項目（共 ${d.tests.length} 項）`;
    document.getElementById("sd-test-list").innerHTML = d.tests.map((t) => `<div class="test-item"><span>${escapeHtml(t.label)}</span><span class="test-badge">待測</span></div>`).join("");
    document.getElementById("sd-console").classList.remove("has-error");
    document.getElementById("sd-console").textContent = "寫好程式碼後按下「執行自動裁判檢查」，你的每一行都會自動存檔！";
  }

  document.querySelectorAll("#code-ch-filter .pill-btn").forEach((b) => b.addEventListener("click", () => {
    codeFilterCh = b.dataset.cch;
    document.querySelectorAll("#code-ch-filter .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
    renderCodeDrillPills();
    loadActiveDrill();
  }));

  document.getElementById("sd-editor").addEventListener("input", (e) => {
    const p = curProfile();
    p.drills[activeDrillKey] = Object.assign({}, p.drills[activeDrillKey] || { passed: false, attempts: 0 }, { code: e.target.value });
    saveDB();
  });
  document.getElementById("sd-hint-btn").addEventListener("click", () => { const hb = document.getElementById("sd-hint-box"); hb.hidden = !hb.hidden; });
  document.getElementById("sd-sol-btn").addEventListener("click", () => {
    const d = C.DRILLS[activeDrillKey], ed = document.getElementById("sd-editor");
    ed.value = d.solution; if (HL && HL.refreshEditor) HL.refreshEditor(ed);
    const p = curProfile();
    p.drills[activeDrillKey] = Object.assign({}, p.drills[activeDrillKey] || { passed: false, attempts: 0 }, { code: d.solution });
    saveDB(); showToast("已填入參考寫法，請逐行讀懂再執行檢查！");
  });
  document.getElementById("sd-rst-btn").addEventListener("click", () => {
    const d = C.DRILLS[activeDrillKey], ed = document.getElementById("sd-editor");
    ed.value = d.starter; if (HL && HL.refreshEditor) HL.refreshEditor(ed);
    const p = curProfile();
    p.drills[activeDrillKey] = Object.assign({}, p.drills[activeDrillKey] || { passed: false, attempts: 0 }, { code: d.starter });
    saveDB();
  });

  document.getElementById("sd-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("sd-run-btn"), con = document.getElementById("sd-console"), tb = document.getElementById("sd-test-list");
    const d = C.DRILLS[activeDrillKey], userCode = document.getElementById("sd-editor").value;
    btn.disabled = true; btn.textContent = "檢查中…"; con.classList.remove("has-error");
    const harness = `${userCode}
import json as _json
_res = []
for _t in ${JSON.stringify(d.tests)}:
    try:
        _g = eval(_t["expr"])
        _e = eval(_t["expected"])
        _res.append({"label": _t["label"], "ok": (_g == _e), "got": repr(_g), "exp": repr(_e)})
    except Exception as _ex:
        _res.append({"label": _t["label"], "ok": False, "got": type(_ex).__name__ + ": " + str(_ex), "exp": _t["expected"]})
print("__DRILL_JSON__" + _json.dumps(_res, ensure_ascii=False))`;
    try {
      const res = await runPythonScript(harness);
      const p = curProfile();
      const prev = p.drills[activeDrillKey] || { passed: false, attempts: 0 };
      p.drills[activeDrillKey] = Object.assign({}, prev, { code: userCode, attempts: prev.attempts + 1 });
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyHint(res.error); }
      else {
        const clean = []; let parsed = null;
        res.stdout.trim().split("\n").forEach((l) => { if (l.startsWith("__DRILL_JSON__")) parsed = JSON.parse(l.slice("__DRILL_JSON__".length)); else clean.push(l); });
        if (parsed) {
          const pCnt = parsed.filter((r) => r.ok).length;
          tb.innerHTML = parsed.map((r) => `<div class="test-item ${r.ok ? "pass" : "fail"}"><div><div style="font-weight:800;">${escapeHtml(r.label)}</div><div style="font-size:11.5px;color:var(--muted);font-family:var(--font-mono);">實際: ${escapeHtml(r.got)}${r.ok ? "" : " | 預期: " + escapeHtml(r.exp)}</div></div><span class="test-badge">${r.ok ? "PASS" : "FAIL"}</span></div>`).join("");
          if (pCnt === parsed.length) {
            con.textContent = `全部通過 (${pCnt}/${parsed.length})！程式碼已自動收錄至你的作品庫！${clean.length ? "\n" + clean.join("\n") : ""}`;
            if (!prev.passed) { p.drills[activeDrillKey].passed = true; p.xp += 50; fireConfetti(); showToast(`通關 ${d.label} (+50 XP)`); }
            else { fireConfetti(); showToast(`再次全數通過 ${d.label}！`); }
          } else {
            con.textContent = `通過 ${pCnt}/${parsed.length} 項，對照 FAIL 項目調整看看！${clean.length ? "\n" + clean.join("\n") : ""}`;
          }
        }
      }
      saveDB(); renderDashboard(); renderCodeDrillPills();
      const chip = document.getElementById("sd-status-chip");
      if (p.drills[activeDrillKey].passed) { chip.textContent = "已通關 (+50 XP)"; chip.className = "role-chip handout"; }
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "執行自動裁判檢查"; }
  });

  /* ===== TAB 4: Wrong-Answer Notebook ===== */
  function renderWrongNotebook() {
    const p = curProfile();
    const { wrongR, wrongB } = getWrongList();
    const grid = document.getElementById("wrong-grid");
    if (wrongR.length === 0 && wrongB.length === 0) {
      grid.innerHTML = `<div class="w-card mint" style="grid-column:1/-1;text-align:center;padding:28px;"><h3>目前沒有待消滅的錯題！</h3><p>繼續挑戰程式碼識讀與 Bebras 題庫，任何答錯的題目都會自動收集到這裡讓你專攻複習。</p></div>`;
      return;
    }
    let html = wrongR.map((q) => renderReadingCardHTML(q, p.reading[q.id])).join("");
    html += wrongB.map((b) => `<article class="q-card wrong-flag">
      <div class="role-chip quiz">${CH_NAMES[b.ch]} · Bebras 錯題</div>
      <div style="font-size:15.5px;font-weight:900;">${escapeHtml(b.title)}</div>
      <p style="font-size:13px;">${escapeHtml(b.question)}</p>
      <div class="drill-hint-box"><strong>正確解法思路：</strong>${escapeHtml(b.explain)}</div>
      <button type="button" class="btn btn-sm btn-primary" data-goto-bebras>回 Bebras 館重新作答</button>
    </article>`).join("");
    grid.innerHTML = html;
    bindReadingCardEvents(grid);
    grid.querySelectorAll("[data-goto-bebras]").forEach((btn) => btn.addEventListener("click", () => switchTab("bebras")));
  }

  /* ===== TAB 5: Home-Review Offline HTML Booklet + Portable JSON Sync ===== */
  function renderGuidesPreview() {
    document.getElementById("stu-guides-preview").innerHTML = PB.CHAPTER_GUIDES.map((g) => `<div style="padding:9px 11px;border-radius:10px;background:#fff;border:1px solid var(--line);font-size:12.2px;">
      <strong style="color:var(--violet);">${escapeHtml(g.title)}</strong>
      <div style="color:var(--ink-secondary);margin-top:3px;">${escapeHtml(g.keyRule)}</div>
    </div>`).join("");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  function buildOfflineReviewHTML() {
    const p = curProfile();
    const nowStr = new Date().toLocaleString("zh-TW");
    const readDone = PB.READING_QUESTIONS.filter((q) => p.reading[q.id] && p.reading[q.id].ok).length;
    const bebDone = PB.BEBRAS_PUZZLES.filter((b) => p.bebras[b.id] && p.bebras[b.id].ok).length;
    const drillDone = DRILL_KEYS.filter((k) => p.drills[k] && p.drills[k].passed).length;

    const guidesHTML = PB.CHAPTER_GUIDES.map((g) => `<div class="card">
      <div class="tag">${escapeHtml(g.pillars.join(" · "))}</div>
      <h3>${escapeHtml(g.title)}</h3>
      <p>${escapeHtml(g.summary)}</p>
      <div class="tip">黃金口訣：${escapeHtml(g.keyRule)}</div>
    </div>`).join("");

    const readingHTML = PB.READING_QUESTIONS.filter((q) => p.reading[q.id]).map((q) => {
      const rec = p.reading[q.id];
      const badge = rec.ok ? (rec.everWrong ? "曾答錯・已克服" : "一次答對") : "待複習錯題";
      return `<div class="card ${rec.ok ? "ok" : "warn"}">
        <div class="tag">${CH_NAMES[q.ch]} · ${badge}</div>
        <h4>${q.id.toUpperCase()} · ${escapeHtml(q.title)}</h4>
        <pre>${escapeHtml(q.code)}</pre>
        <p><strong>題目：</strong>${escapeHtml(q.question)}</p>
        <p><strong>正確答案：</strong>${String.fromCharCode(65 + q.correct)}. ${escapeHtml(q.options[q.correct])}</p>
        <p><strong>逐行追蹤解析：</strong>${q.trace.map((t) => escapeHtml(t)).join(" → ")}</p>
        <div class="tip">${escapeHtml(q.takeaway)}</div>
      </div>`;
    }).join("") || `<p>（尚未作答程式碼識讀題，回家可在網站上繼續練習！）</p>`;

    const bebrasHTML = PB.BEBRAS_PUZZLES.map((b) => {
      const rec = p.bebras[b.id] || {};
      return `<div class="card ${rec.ok ? "ok" : ""}">
        <div class="tag">${escapeHtml(b.ctConcept)} · ${rec.ok ? "已解開" : "待挑戰"}</div>
        <h4>${escapeHtml(b.title)}</h4>
        <p>${escapeHtml(b.story)}</p>
        <p><strong>詳解：</strong>${escapeHtml(b.explain)}</p>
        ${rec.note ? `<div class="tip">我的思路筆記：${escapeHtml(rec.note)}</div>` : ""}
      </div>`;
    }).join("");

    const drillsHTML = DRILL_KEYS.filter((k) => p.drills[k] && p.drills[k].code).map((k) => {
      const d = C.DRILLS[k], rec = p.drills[k];
      return `<div class="card ${rec.passed ? "ok" : ""}">
        <div class="tag">${CH_NAMES[DRILL_CH_MAP[k]]} · ${rec.passed ? "已通關" : "草稿保存"}</div>
        <h4>${escapeHtml(d.label)} — ${escapeHtml(d.title)}</h4>
        <pre>${escapeHtml(rec.code)}</pre>
      </div>`;
    }).join("") || `<p>（尚未在 Python 道場撰寫程式碼，通關後你寫的每一段程式都會自動收錄在這裡！）</p>`;

    return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8" /><title>Telearn 得能教育｜${escapeHtml(p.name)} 專屬回家複習手冊</title>
<style>
  body { font-family: "Noto Sans TC", "PingFang TC", sans-serif; background: #fffaf4; color: #221f33; margin: 0; padding: 26px; line-height: 1.6; }
  .wrap { max-width: 900px; margin: 0 auto; }
  .banner { background: linear-gradient(135deg, #ff7a59, #f43f8e 55%, #7c3aed); color: #fff; border-radius: 18px; padding: 22px 26px; margin-bottom: 20px; }
  .banner h1 { margin: 4px 0; font-size: 24px; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
  .st { background: #fff; border: 1.5px solid #e2daf0; border-radius: 12px; padding: 12px; text-align: center; }
  .st strong { display: block; font-size: 22px; color: #f45d48; }
  h2 { border-left: 5px solid #f45d48; padding-left: 10px; color: #6d28d9; margin: 26px 0 12px; }
  .card { background: #fff; border: 1.5px solid #e2daf0; border-radius: 14px; padding: 14px 18px; margin-bottom: 12px; page-break-inside: avoid; }
  .card.ok { border-color: #10b981; background: #f4fdf9; }
  .card.warn { border-color: #f45d48; background: #fff5f3; }
  .tag { font-size: 11.5px; font-weight: 800; color: #7c3aed; margin-bottom: 4px; }
  pre { background: #201e30; color: #f7f4ff; padding: 12px 14px; border-radius: 10px; overflow-x: auto; font-family: Menlo, Consolas, monospace; font-size: 12.5px; line-height: 1.5; }
  .tip { background: #fef5e1; border-left: 4px solid #d97706; padding: 8px 12px; border-radius: 8px; font-size: 13px; font-weight: 700; margin-top: 8px; }
  .print-btn { background: #fff; color: #221f33; border: none; padding: 8px 16px; border-radius: 9px; font-weight: 800; cursor: pointer; margin-top: 10px; }
  @media print { .print-btn { display: none; } body { background: #fff; padding: 10px; } }
</style></head><body><div class="wrap">
  <div class="banner">
    <div style="font-size:12px;font-weight:800;letter-spacing:0.08em;">TELEARN 得能教育 · 程式思維與 PYTHON × AI 學院</div>
    <h1>${escapeHtml(p.name)} 的專屬回家複習手冊</h1>
    <div style="font-size:13px;opacity:0.95;">匯出時間：${escapeHtml(nowStr)} ｜ 離線雙擊即可閱讀或列印成 PDF</div>
    <button class="print-btn" onclick="window.print()">列印 / 另存 PDF</button>
  </div>
  <div class="stats">
    <div class="st"><strong>${p.xp}</strong>累積 XP</div>
    <div class="st"><strong>${readDone} / ${PB.READING_QUESTIONS.length}</strong>程式碼識讀</div>
    <div class="st"><strong>${bebDone} / ${PB.BEBRAS_PUZZLES.length}</strong>Bebras 思維</div>
    <div class="st"><strong>${drillDone} / ${DRILL_KEYS.length}</strong>Python 實作</div>
  </div>
  ${p.diaryNote ? `<div class="card"><h3>給自己的學習小筆記</h3><p>${escapeHtml(p.diaryNote)}</p></div>` : ""}
  <h2>一、8 大章節運算思維與 Python 觀念總整理</h2>${guidesHTML}
  <h2>二、我的程式碼識讀作答與錯題解析</h2>${readingHTML}
  <h2>三、Bebras 國際運算思維精選與筆記</h2>${bebrasHTML}
  <h2>四、我親手寫下的 Python 程式碼作品集</h2>${drillsHTML}
</div></body></html>`;
  }

  function triggerDownloadReviewHTML() {
    const safeName = curProfile().name.replace(/[^\w\u4e00-\u9fff-]+/g, "_") || "student";
    downloadFile(`Telearn_${safeName}_回家複習手冊.html`, buildOfflineReviewHTML(), "text/html;charset=utf-8");
    showToast("已打包專屬離線回家複習手冊 (.html)！");
  }
  document.getElementById("dl-review-html-btn").addEventListener("click", triggerDownloadReviewHTML);
  document.getElementById("stu-quick-review-btn").addEventListener("click", triggerDownloadReviewHTML);

  document.getElementById("dl-review-md-btn").addEventListener("click", () => {
    const p = curProfile();
    const lines = [`# Telearn 得能教育｜${p.name} 學習複習筆記`, "", `- 累積 XP：${p.xp}`, `- 學習筆記：${p.diaryNote || "（無）"}`, "", "## 我的 Python 程式碼作品集"];
    DRILL_KEYS.forEach((k) => {
      if (p.drills[k] && p.drills[k].code) {
        lines.push(`\n### ${C.DRILLS[k].label} (${p.drills[k].passed ? "PASS" : "草稿"})\n\`\`\`python\n${p.drills[k].code}\n\`\`\``);
      }
    });
    downloadFile(`Telearn_${p.name}_筆記.md`, lines.join("\n"), "text/markdown;charset=utf-8");
    showToast("已下載 Markdown 筆記！");
  });

  document.getElementById("export-json-btn").addEventListener("click", () => {
    downloadFile(`Telearn_${curProfile().name}_進度存檔.json`, JSON.stringify(curProfile(), null, 2), "application/json;charset=utf-8");
    showToast("已匯出進度存檔 (.json)，回家點匯入即可無縫接續！");
  });

  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result));
        if (!imported || typeof imported.name !== "string" || typeof imported.drills !== "object") throw new Error("檔案格式不符合 Telearn 進度檔。");
        const id = "imp_" + Date.now();
        db.profiles[id] = Object.assign(makeBlankProfile(imported.name), imported);
        db.activeId = id; saveDB(); refreshAllViews();
        showToast(`成功匯入「${imported.name}」的完整學習紀錄！`);
      } catch (err) { showToast("匯入失敗：" + err.message); }
    };
    reader.readAsText(file);
  });

  /* ===== URL Hash Deep-Linking (#ch1..#ch7, #bebras, #review) ===== */
  function applyHash() {
    const h = (window.location.hash || "").replace("#", "");
    if (h === "review") switchTab("review");
    else if (h === "bebras") switchTab("bebras");
    else if (h === "wrong") switchTab("wrong");
    else if (/^ch([1-7])$/.test(h)) {
      const ch = h.slice(2);
      readFilterCh = ch; codeFilterCh = ch;
      document.querySelectorAll("#read-ch-filter .pill-btn").forEach((x) => x.classList.toggle("active", x.dataset.rch === ch));
      document.querySelectorAll("#code-ch-filter .pill-btn").forEach((x) => x.classList.toggle("active", x.dataset.cch === ch));
      renderReadingGrid(); renderCodeDrillPills(); loadActiveDrill();
    }
  }

  function refreshAllViews() {
    renderProfileSelect();
    renderDashboard();
    renderReadingGrid();
    renderBebrasGrid();
    renderCodeDrillPills();
    loadActiveDrill();
    renderWrongNotebook();
    renderGuidesPreview();
  }

  /* ===== Cloud Formal Submissions & Account Boot ===== */
  function renderSubmissionsList(subs) {
    const listEl = document.getElementById("sub-receipts-list");
    const badge = document.getElementById("tab-sub-badge");
    const items = Array.isArray(subs) ? subs : [];
    if (badge) badge.textContent = String(items.length);
    if (!listEl) return;
    if (!items.length) {
      listEl.innerHTML = `<p style="margin:0;font-size:13px;color:var(--ink-secondary);">尚未有正式雲端繳交紀錄。完成任何章節後即可點擊左側送出正式收據！</p>`;
      return;
    }
    listEl.innerHTML = items.map((s) => {
      const dt = s.submittedAt ? new Date(Number(s.submittedAt) * 1000).toLocaleString("zh-TW") : "";
      const summary = s.summary || {};
      return `<div style="padding:12px 14px;border-radius:12px;background:#fff;border:1.5px solid var(--line);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:14px;color:var(--ink);">${escapeHtml(s.title)}</strong>
          <span style="font-family:var(--font-mono);font-size:11.5px;font-weight:800;color:var(--violet);background:#f4eeff;padding:2px 8px;border-radius:999px;">${escapeHtml(s.submissionId)}</span>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-top:4px;">
          繳交時間：${escapeHtml(dt)} ｜ 章節精熟度：<strong>${s.scorePct ?? 0}%</strong>
          ${summary.drillsPassed !== undefined ? ` ｜ 實作通關 ${summary.drillsPassed} 關` : ""}
        </div>
        ${summary.note ? `<div style="font-size:12.5px;color:var(--ink-secondary);margin-top:6px;">學生備註：${escapeHtml(summary.note)}</div>` : ""}
        ${s.teacherScore !== null && s.teacherScore !== undefined || s.teacherFeedback
          ? `<div style="margin-top:8px;padding:8px 10px;border-radius:9px;background:#e9faf4;border:1px solid #aee7d4;font-size:12.5px;color:#0f684d;">
              <strong>講師批閱${s.teacherScore !== null && s.teacherScore !== undefined ? `（${s.teacherScore} 分）` : ""}：</strong>${escapeHtml(s.teacherFeedback || "已審閱確認")}
            </div>`
          : `<div style="margin-top:6px;font-size:11.5px;color:var(--muted);">狀態：已安全存檔於雲端，待講師檢閱</div>`}
      </div>`;
    }).join("");
  }

  function buildChapterSnapshot(chapterId, note) {
    const p = curProfile();
    const isAll = chapterId === "capstone";
    const chNum = isAll ? null : Number(chapterId.replace("ch", ""));
    const rq = PB.READING_QUESTIONS.filter((q) => isAll || q.ch === chNum);
    const bq = PB.BEBRAS_PUZZLES.filter((b) => isAll || b.ch === chNum);
    const dq = DRILL_KEYS.filter((k) => isAll || DRILL_CH_MAP[k] === chNum);

    const readingPassed = rq.filter((q) => p.reading[q.id]?.ok).length;
    const bebrasPassed = bq.filter((b) => p.bebras[b.id]?.ok).length;
    const drillsPassed = dq.filter((k) => p.drills[k]?.passed).length;
    const total = rq.length + bq.length + dq.length;
    const scorePct = total ? Math.round(((readingPassed + bebrasPassed + drillsPassed) / total) * 100) : 0;

    const codeSamples = {};
    for (const k of dq) {
      if (p.drills[k]?.code) {
        codeSamples[k] = { passed: Boolean(p.drills[k].passed), code: p.drills[k].code };
      }
    }
    const bebrasNotes = {};
    for (const b of bq) {
      if (p.bebras[b.id]?.note) bebrasNotes[b.id] = p.bebras[b.id].note;
    }

    const selectEl = document.getElementById("sub-chapter-select");
    const label = selectEl ? selectEl.options[selectEl.selectedIndex]?.textContent : chapterId;
    return {
      chapterId,
      kind: isAll ? "capstone" : "chapter",
      title: label || chapterId,
      scorePct,
      summary: {
        readingPassed,
        readingTotal: rq.length,
        bebrasPassed,
        bebrasTotal: bq.length,
        drillsPassed,
        drillsTotal: dq.length,
        xp: p.xp,
        note: note || "",
      },
      snapshot: {
        codeSamples,
        bebrasNotes,
        diaryNote: p.diaryNote || "",
      },
    };
  }

  const submitBtn = document.getElementById("btn-submit-chapter");
  if (submitBtn) {
    submitBtn.addEventListener("click", async () => {
      const msgEl = document.getElementById("sub-status-msg");
      if (!cloudReady || !cloudUser || !window.LPShell) {
        showToast("目前為離線本機模式，請先登入雲端帳號再送出正式繳交。");
        return;
      }
      const chId = document.getElementById("sub-chapter-select").value;
      const note = document.getElementById("sub-note-input").value.trim();
      submitBtn.disabled = true;
      submitBtn.textContent = "繳交存檔中...";
      if (msgEl) msgEl.textContent = "";
      try {
        await pushToCloudNow(false);
        const payload = buildChapterSnapshot(chId, note);
        const res = await window.LPShell.submitFormalWork(payload);
        document.getElementById("sub-note-input").value = "";
        renderSubmissionsList(window.LPShell.getSession().submissions);
        fireConfetti();
        if (msgEl) msgEl.textContent = `正式繳交成功！伺服端收據編號：${res.receipt.submissionId}`;
        showToast(`正式繳交成功！收據編號：${res.receipt.submissionId}`);
      } catch (err) {
        if (msgEl) {
          msgEl.style.color = "var(--coral)";
          msgEl.textContent = err.message || "繳交失敗，請稍後再試。";
        }
        showToast("繳交失敗：" + (err.message || "請稍後再試"));
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "送出正式繳交並領取收據";
      }
    });
  }

  const syncNowBtn = document.getElementById("stu-sync-now-btn");
  if (syncNowBtn) syncNowBtn.addEventListener("click", () => pushToCloudNow(true));

  const logoutBtn = document.getElementById("stu-logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", () => {
    if (window.LPShell) window.LPShell.signOut();
  });

  async function bootCloudAuth() {
    if (!window.LPShell) {
      updateCloudPill("local", "本機儲存模式");
      return;
    }
    const { capabilities, session } = await window.LPShell.init();
    if (!capabilities.available) {
      updateCloudPill("local", "本機儲存模式");
      return;
    }
    if (!session.authenticated || session.accessStatus !== "approved") {
      updateCloudPill("error", "尚未登入或待審核");
      return;
    }

    cloudUser = session.user;
    cloudReady = true;

    // Hide local profile switcher when verified cloud account is active
    const profSel = document.getElementById("stu-profile-select");
    const newProfBtn = document.getElementById("stu-new-profile-btn");
    if (profSel) profSel.hidden = true;
    if (newProfBtn) newProfBtn.hidden = true;
    if (syncNowBtn) syncNowBtn.hidden = false;
    if (logoutBtn) logoutBtn.hidden = false;

    const teacherLink = document.getElementById("stu-teacher-console-link");
    const deckLink = document.getElementById("stu-deck-link");
    if (session.isInstructor) {
      if (teacherLink) teacherLink.hidden = false;
      if (deckLink) {
        deckLink.hidden = false;
        deckLink.href = "/teacher/deck.html";
      }
    } else if (deckLink) {
      const allowSlides = Boolean(capabilities.allowStudentSlides || session.settings?.allowStudentSlides);
      deckLink.hidden = !allowSlides;
    }

    // Load per-user local cache & merge with D1 cloud state
    let localUserProfile = null;
    try {
      const raw = localStorage.getItem(cloudStoreKey(cloudUser.userId));
      if (raw) localUserProfile = JSON.parse(raw);
    } catch {}

    const merged = mergeProfiles(localUserProfile, session.state, cloudUser.displayName);
    db = { activeId: cloudUser.userId, profiles: { [cloudUser.userId]: merged } };
    try {
      localStorage.setItem(cloudStoreKey(cloudUser.userId), JSON.stringify(merged));
    } catch {}

    refreshAllViews();
    renderSubmissionsList(session.submissions || []);
    updateCloudPill("synced", `${cloudUser.displayName} · 雲端已同步 (Rev.${session.revision || 0})`);

    // If local had work and cloud was empty, push initial merge immediately
    if (!session.state && (merged.xp > 0 || Object.keys(merged.drills).length > 0)) {
      pushToCloudNow(false);
    }
  }

  if (HL && HL.enhanceAll) HL.enhanceAll(document);
  refreshAllViews();
  applyHash();
  bootCloudAuth();
  if (typeof window.loadPyodide === "function") ensurePyodide().catch(() => {});
})();
