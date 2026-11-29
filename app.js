(function () {
  "use strict";

  const STORAGE_KEY = "py-ai-slide-studio-v3";
  const THEME_KEY = "py-ai-slide-theme";
  let pyodideInstance = null;
  let pyodideLoadingPromise = null;

  // ==================== SLIDE DECK ENGINE ====================
  const slides = Array.from(document.querySelectorAll(".deck-slide"));
  const totalSlides = slides.length;
  let currentSlide = 0;

  const progress = {
    l1Primm: false,
    l1Bug: false,
    l2Audit: false,
    l2Sim: false,
    l3Court: false,
    l3Build: false,
  };

  // Build numbered step pills bar
  const stepsBar = document.getElementById("deck-steps-bar");
  stepsBar.innerHTML = slides
    .map((s, idx) => `<button type="button" class="step-pill ${idx === 0 ? "active" : ""}" data-step-idx="${idx}">${s.dataset.label}</button>`)
    .join("");
  const stepPills = Array.from(stepsBar.querySelectorAll(".step-pill"));

  function updateProgressUI() {
    const doneCount = Object.values(progress).filter(Boolean).length;
    const badge = document.getElementById("cover-progress-badge");
    if (badge) {
      badge.textContent = `完成進度 ${doneCount} / 6`;
      badge.classList.toggle("success", doneCount === 6);
    }

    const slideDoneMap = [
      [4, progress.l1Primm],
      [5, progress.l1Bug],
      [8, progress.l2Audit],
      [9, progress.l2Sim],
      [10, progress.l3Court],
      [12, progress.l3Build],
    ];
    slideDoneMap.forEach(([slideIdx, isDone]) => {
      if (stepPills[slideIdx]) stepPills[slideIdx].classList.toggle("done", isDone);
    });
  }

  function goToSlide(idx) {
    const next = Math.max(0, Math.min(totalSlides - 1, idx));
    currentSlide = next;

    slides.forEach((s, i) => s.classList.toggle("active", i === currentSlide));
    stepPills.forEach((p, i) => p.classList.toggle("active", i === currentSlide));

    const activeSlideEl = slides[currentSlide];
    const activeSession = activeSlideEl.dataset.session;
    document.querySelectorAll(".session-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.session === activeSession);
    });

    document.getElementById("deck-slide-title").textContent = activeSlideEl.dataset.label || "";
    document.getElementById("deck-slide-counter").textContent = `${currentSlide + 1} / ${totalSlides}`;
    document.getElementById("deck-progress-fill").style.width = `${((currentSlide + 1) / totalSlides) * 100}%`;
    document.getElementById("deck-prev-btn").disabled = currentSlide === 0;
    document.getElementById("deck-next-btn").disabled = currentSlide === totalSlides - 1;

    if (stepPills[currentSlide] && stepPills[currentSlide].scrollIntoView) {
      stepPills[currentSlide].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  stepPills.forEach((btn) => {
    btn.addEventListener("click", () => goToSlide(Number(btn.dataset.stepIdx)));
  });
  document.querySelectorAll("[data-go-slide]").forEach((el) => {
    el.addEventListener("click", () => goToSlide(Number(el.dataset.goSlide)));
  });
  document.getElementById("deck-prev-btn").addEventListener("click", () => goToSlide(currentSlide - 1));
  document.getElementById("deck-next-btn").addEventListener("click", () => goToSlide(currentSlide + 1));

  // Keyboard navigation (disabled inside text inputs/textareas)
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goToSlide(currentSlide + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToSlide(currentSlide - 1);
    }
  });

  // ==================== THEME, TEACHER NOTE & FULLSCREEN ====================
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    document.getElementById("theme-toggle-btn").textContent = theme === "dark" ? "☀️ 淺色" : "🌓 深色";
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
  }
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark" || savedTheme === "light") applyTheme(savedTheme);
  } catch (_) {}

  document.getElementById("theme-toggle-btn").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(cur);
  });

  const teacherBtn = document.getElementById("teacher-toggle-btn");
  teacherBtn.addEventListener("click", () => {
    const on = document.body.classList.toggle("teacher-mode");
    teacherBtn.textContent = on ? "備註：開" : "備註：關";
    showToast(on ? "已顯示教師備註" : "已切換為學生模式");
  });

  document.getElementById("fullscreen-btn").addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  // Tab indentation in code editors
  document.querySelectorAll("textarea.code-input").forEach((ta) => {
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const s = ta.selectionStart;
        const end = ta.selectionEnd;
        ta.value = ta.value.substring(0, s) + "    " + ta.value.substring(end);
        ta.selectionStart = ta.selectionEnd = s + 4;
      }
    });
  });

  // ==================== REVEAL CARDS ====================
  document.querySelectorAll(".deck-reveal-card").forEach((card) => {
    card.addEventListener("click", () => card.classList.toggle("revealed"));
  });

  function wireRevealAll(btnId, gridId) {
    const btn = document.getElementById(btnId);
    const grid = document.getElementById(gridId);
    if (!btn || !grid) return;
    btn.addEventListener("click", () => {
      const cards = Array.from(grid.querySelectorAll(".deck-reveal-card"));
      const allOpen = cards.every((c) => c.classList.contains("revealed"));
      cards.forEach((c) => c.classList.toggle("revealed", !allOpen));
    });
  }
  wireRevealAll("reveal-all-cmu", "cmu-reveal-grid");
  wireRevealAll("reveal-all-s1", "s1-blocks-grid");
  wireRevealAll("reveal-all-s2", "s2-patterns-grid");

  // ==================== TOAST & CLIPBOARD ====================
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast("已複製到剪貼簿"),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast("已複製到剪貼簿"); } catch (_) {}
    document.body.removeChild(ta);
  }

  // ==================== PYODIDE ENGINE ====================
  function setPyodideStatus(state, text) {
    document.getElementById("pyodide-led").className = `status-led ${state}`;
    document.getElementById("pyodide-status-text").textContent = text;
  }

  async function ensurePyodide() {
    if (pyodideInstance) return pyodideInstance;
    if (pyodideLoadingPromise) return pyodideLoadingPromise;
    setPyodideStatus("loading", "載入 Python 中…");
    if (typeof window.loadPyodide !== "function") {
      setPyodideStatus("error", "載入失敗");
      throw new Error("無法載入 Pyodide，請確認網路連線。");
    }
    pyodideLoadingPromise = window
      .loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/" })
      .then((py) => {
        pyodideInstance = py;
        setPyodideStatus("ready", "Python 就緒");
        return py;
      })
      .catch((err) => {
        pyodideLoadingPromise = null;
        setPyodideStatus("error", "啟動失敗");
        throw err;
      });
    return pyodideLoadingPromise;
  }

  function friendlyErrorHint(errText) {
    const s = String(errText || "");
    if (s.includes("SyntaxError")) return "\n提示（SyntaxError）：檢查冒號 :、引號或括號是否成對。";
    if (s.includes("IndentationError")) return "\n提示（IndentationError）：檢查 if / for / def 底下的縮排空格是否對齊。";
    if (s.includes("NameError")) return "\n提示（NameError）：變數名稱拼寫不一致或尚未定義。";
    if (s.includes("TypeError")) return "\n提示（TypeError）：不同資料型態無法直接運算。";
    if (s.includes("ZeroDivisionError")) return "\n提示（ZeroDivisionError）：發生除以 0 的運算。";
    return "";
  }

  async function runPythonScript(code) {
    const py = await ensurePyodide();
    py.globals.set("__USER_CODE__", code);
    const runner = `
import io, contextlib, traceback, json
_buf = io.StringIO()
_err = ""
_ns = {}
try:
    with contextlib.redirect_stdout(_buf):
        exec(__USER_CODE__, _ns)
except Exception:
    _err = traceback.format_exc()
json.dumps({"stdout": _buf.getvalue(), "error": _err}, ensure_ascii=False)
`;
    const raw = await py.runPythonAsync(runner);
    return JSON.parse(raw);
  }

  // ==================== SLIDE 1: MULTIPLIER ====================
  const multBase = document.getElementById("mult-base");
  const multAi = document.getElementById("mult-ai");

  function updateMultiplier() {
    const b = Number(multBase.value);
    const a = Number(multAi.value);
    const score = b * a;
    document.getElementById("mult-base-val").textContent = String(b);
    document.getElementById("mult-ai-val").textContent = String(a);
    document.getElementById("mult-score-pill").textContent = `產出參考值：${score}`;

    let msg = "";
    if (b === 0) {
      msg = `<strong>0 × ${a} ＝ 0</strong>：缺乏基礎判斷與閱讀能力時，無法辨識輸出是否正確，容易直接套用含錯誤的結果。`;
    } else if (b <= 3) {
      msg = `<strong>入門階段（${b} × ${a} ＝ ${score}）</strong>：能以自然語言操作 AI，但面對隱性邏輯錯誤或邊界例外時仍不易察覺。`;
    } else if (b <= 7) {
      msg = `<strong>基礎具備（${b} × ${a} ＝ ${score}）</strong>：具備型態、條件與迴圈基礎，能讀懂程式碼、定位邏輯漏洞並驗證結果。`;
    } else {
      msg = `<strong>系統設計階段（${b} × ${a} ＝ ${score}）</strong>：能定義問題、設定驗收標準並拆解模組，有效放大工具效益。`;
    }
    document.getElementById("mult-verdict").innerHTML = msg;
  }
  multBase.addEventListener("input", updateMultiplier);
  multAi.addEventListener("input", updateMultiplier);
  updateMultiplier();

  // ==================== SLIDE 2: VAGUE VS CLEAR ====================
  const L1A_SCENARIOS = {
    discount: {
      vaguePrompt: "「寫一支週年慶折扣結帳程式，滿額打折、VIP 折 100。」",
      vagueReply: "缺少滿額門檻優先順序、折後負數處理與運費邊界。程式語法正確無報錯，但在多組實際交易中會算錯金額。",
      clearPrompt: "明確規定 4 項規則：負數攔截、高門檻優先（>=4000 打 7 折、>=2000 打 8 折）、VIP 字串清理與最低 0 元下限、折後 >=1000 免運。",
      clearReply: "每條路徑皆有明確定義，能直接對應測試案例逐一驗算與除錯。",
    },
    report: {
      vaguePrompt: "「幫我寫一份關於串流推薦演算法影響的英文報告，1000 字。」",
      vagueReply: "內容容易空泛且缺乏個人切角，也可能包含模型推測出的錯誤統計數字或不存在的引用來源。",
      clearPrompt: "自行設定研究子題，請 AI 協助梳理正反論點與檢索關鍵字並要求「不得編造文獻」，數據另以公開資料與程式查核。",
      clearReply: "保留人對題目與論點的主導權，同時避免錯誤資訊進入正式報告。",
    },
    plan: {
      vaguePrompt: "「幫我排一份考前讀書計畫，共有 3 個科目。」",
      vagueReply: "未提供每日時數上限與各科難度，結果常出現不合常理的單日時數或科目比重失衡。",
      clearPrompt: "先設定 3 條驗收條件：每日上限 6 小時、依難度正比分配、總時數不足時顯示取捨提醒。",
      clearReply: "輸出符合實際作息，並能在輸入條件不合理時主動發出提醒。",
    },
  };

  function renderL1A(key) {
    const d = L1A_SCENARIOS[key];
    document.getElementById("l1a-compare-box").innerHTML = `
      <div class="compare-col vague">
        <span class="compare-tag">模糊指令（缺少邊界與條件）</span>
        <div class="compare-box"><strong>輸入：</strong>${d.vaguePrompt}</div>
        <div class="compare-box"><strong>潛在問題：</strong>${d.vagueReply}</div>
      </div>
      <div class="compare-col clear">
        <span class="compare-tag">明確規格（條件與限制完整）</span>
        <div class="compare-box"><strong>規格：</strong>${d.clearPrompt}</div>
        <div class="compare-box"><strong>執行效果：</strong>${d.clearReply}</div>
      </div>
    `;
  }

  document.querySelectorAll("#l1a-scenarios .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#l1a-scenarios .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderL1A(btn.dataset.scenario);
    });
  });
  renderL1A("discount");

  // ==================== SLIDE 4: PRIMM ====================
  const PRIMM_PUZZLES = [
    {
      title: "練習 1｜字串（str）與整數（int）相加",
      code: `price_a = "100"\nprice_b = "200"\nprint(price_a + price_b)\nprint(int(price_a) + int(price_b))`,
      options: ["兩行皆印出 300", "第一行印出 100200，第二行印出 300", "第一行會發生錯誤"],
      correctIdx: 1,
      insight: "加引號的值為字串（str），+ 號代表字串串接；需先用 int() 或 float() 轉為數值才能相加。",
    },
    {
      title: "練習 2｜if / elif 判斷順序",
      code: `amount = 4500\nif amount >= 2000:\n    print("套用 8 折")\nelif amount >= 4000:\n    print("套用 7 折")`,
      options: ["只會印出「套用 8 折」", "只會印出「套用 7 折」", "兩行都會印出"],
      correctIdx: 0,
      insight: "if / elif 由上往下依序檢查，第一個條件成立即執行並跳出；因此高門檻（>=4000）須寫在最上方。",
    },
    {
      title: "練習 3｜邊界等號（> vs >=）與空白字元",
      code: `price = 1000\nmember = "  VIP "\nprint("price > 1000:", price > 1000)\nprint("price >= 1000:", price >= 1000)\nprint("clean == vip:", member.strip().lower() == "vip")`,
      options: ["False, True, True", "True, True, False", "False, True, False"],
      correctIdx: 0,
      insight: "滿 1000（含）免運需用 >= 1000；比對字串前應先用 .strip().lower() 統一格式。",
    },
  ];

  let activePrimm = 0;
  const primmState = PRIMM_PUZZLES.map(() => ({ selected: null, solved: false, output: "" }));

  function renderPrimm() {
    const p = PRIMM_PUZZLES[activePrimm];
    const st = primmState[activePrimm];

    document.querySelectorAll("#primm-tabs .pill-btn").forEach((t, idx) => {
      t.classList.toggle("active", idx === activePrimm);
      t.textContent = (primmState[idx].solved ? "✓ " : "") + ["練習 1｜字串與整數相加", "練習 2｜if / elif 順序", "練習 3｜邊界與空白字元"][idx];
    });

    const solvedCount = primmState.filter((x) => x.solved).length;
    const badge = document.getElementById("primm-progress-badge");
    badge.textContent = `已完成 ${solvedCount} / 3`;
    badge.classList.toggle("success", solvedCount === 3);
    if (solvedCount === 3 && !progress.l1Primm) {
      progress.l1Primm = true;
      updateProgressUI();
    }

    const optsHtml = p.options
      .map((opt, i) => `<button type="button" class="primm-option ${st.selected === i ? "selected" : ""}" data-opt="${i}">${String.fromCharCode(65 + i)}. ${opt}</button>`)
      .join("");

    let resultHtml = "";
    if (st.solved) {
      const hit = st.selected === p.correctIdx;
      resultHtml = `
        <div class="primm-result ${hit ? "correct" : "surprise"}">
          <strong>${hit ? "✓ 預測正確" : "實際結果與預測不同"}</strong>
          <div style="margin:6px 0;font-family:var(--font-mono);">Python 輸出：<br><code>${escapeHtml(st.output.trim()).replace(/\n/g, "<br>")}</code></div>
          <div>${p.insight}</div>
        </div>
      `;
    }

    document.getElementById("primm-stage").innerHTML = `
      <div class="primm-layout">
        <div class="code-readonly">
          <div class="editor-bar"><span>${p.title}</span></div>
          <pre><code>${escapeHtml(p.code)}</code></pre>
        </div>
        <div>
          <strong>請先選擇預測結果，再按執行驗證：</strong>
          <div class="primm-options">${optsHtml}</div>
          <button type="button" class="btn btn-primary" id="primm-run-btn" ${st.selected === null ? "disabled" : ""}>
            ${st.selected === null ? "請先選擇預測答案" : "▶ 執行 Python 驗證"}
          </button>
          ${resultHtml}
        </div>
      </div>
    `;

    document.querySelectorAll("#primm-stage .primm-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        st.selected = Number(btn.dataset.opt);
        renderPrimm();
      });
    });

    const runBtn = document.getElementById("primm-run-btn");
    runBtn.addEventListener("click", async () => {
      runBtn.disabled = true;
      runBtn.textContent = "執行中…";
      try {
        const res = await runPythonScript(p.code);
        st.output = res.error ? res.error : res.stdout;
        st.solved = true;
        renderPrimm();
      } catch (err) {
        showToast(err.message);
        renderPrimm();
      }
    });
  }

  document.querySelectorAll("#primm-tabs .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activePrimm = Number(btn.dataset.primm);
      renderPrimm();
    });
  });
  renderPrimm();

  // ==================== SLIDE 5: DISCOUNT CASHIER ====================
  const L1C_INITIAL_CODE = document.getElementById("l1c-code").value;
  const L1C_SOLUTION_CODE = `def calculate_price(amount, member_level):
    if amount < 0:
        return "金額錯誤"

    if amount >= 4000:
        price = amount * 0.7
    elif amount >= 2000:
        price = amount * 0.8
    else:
        price = amount

    if str(member_level).strip().lower() == "vip":
        price = price - 100
        if price < 0:
            price = 0

    if price >= 1000:
        shipping = 0
    else:
        shipping = 80

    return int(price + shipping)
`;

  const L1C_CUSTOMERS = [
    { name: "案例 1｜一般滿額（2500）", call: 'calculate_price(2500, "normal")', expected: "2000" },
    { name: "案例 2｜高門檻優先（4000）", call: 'calculate_price(4000, "normal")', expected: "2800" },
    { name: "案例 3｜VIP 空白 ＋ 壓線免運", call: 'calculate_price(1100, "  VIP  ")', expected: "1000" },
    { name: "案例 4｜低額 VIP 下限保護", call: 'calculate_price(50, "vip")', expected: "80" },
    { name: "案例 5｜負數輸入防呆", call: 'calculate_price(-300, "normal")', expected: "錯誤提示字串" },
  ];

  function renderAuditCards1C(results) {
    document.getElementById("l1c-audit-cards").innerHTML = L1C_CUSTOMERS.map((c, i) => {
      const r = results ? results[i] : null;
      const cls = r ? (r.pass ? "pass" : "fail") : "";
      const tag = r ? (r.pass ? '<span class="status-tag pass">✓ 通過</span>' : '<span class="status-tag fail">✕ 未通過</span>') : '<span class="status-tag wait">待測試</span>';
      const detail = r
        ? `<div>預期：${c.expected} ｜ 實際：<code>${escapeHtml(r.actual)}</code> — ${escapeHtml(r.msg)}</div>`
        : `<div class="test-call">${c.call} → 預期：${c.expected}</div>`;
      return `<div class="test-card ${cls}"><div class="test-card-top"><strong>${c.name}</strong>${tag}</div>${detail}</div>`;
    }).join("");
  }
  renderAuditCards1C(null);

  document.getElementById("l1c-reset").addEventListener("click", () => {
    document.getElementById("l1c-code").value = L1C_INITIAL_CODE;
    renderAuditCards1C(null);
    document.getElementById("cashier-score-badge").textContent = "測試通過 0 / 5";
    document.getElementById("cashier-score-badge").classList.remove("success");
    showToast("已還原初始版本");
  });
  document.getElementById("l1c-solution").addEventListener("click", () => {
    document.getElementById("l1c-code").value = L1C_SOLUTION_CODE;
    showToast("已載入參考解法");
  });

  document.getElementById("l1c-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l1c-run-btn");
    const consoleEl = document.getElementById("l1c-console");
    btn.disabled = true;
    btn.textContent = "測試中…";
    consoleEl.classList.remove("has-error");

    const userCode = document.getElementById("l1c-code").value;
    const harness = `
${userCode}
import json
def _call(a, m):
    try:
        v = calculate_price(a, m)
        return {"ok": True, "val": v, "repr": repr(v)}
    except Exception as e:
        return {"ok": False, "val": None, "repr": f"ERROR: {type(e).__name__}: {e}"}
def _eq(r, target):
    return r["ok"] and isinstance(r["val"], (int, float)) and abs(r["val"] - target) < 1e-6

c1, c2, c3, c4, c5 = _call(2500,"normal"), _call(4000,"normal"), _call(1100,"  VIP  "), _call(50,"vip"), _call(-300,"normal")
p1, p2, p3, p4 = _eq(c1,2000), _eq(c2,2800), _eq(c3,1000), _eq(c4,80)
p5 = c5["ok"] and isinstance(c5["val"], str) and len(c5["val"].strip()) > 0
res = [
    {"pass": p1, "actual": c1["repr"], "msg": "正確" if p1 else "2500 打 8 折應為 2000"},
    {"pass": p2, "actual": c2["repr"], "msg": "正確" if p2 else ">=4000 應置於 >=2000 上方"},
    {"pass": p3, "actual": c3["repr"], "msg": "正確" if p3 else "檢查 .strip().lower() 與 >=1000 免運"},
    {"pass": p4, "actual": c4["repr"], "msg": "正確" if p4 else "折後金額不可低於 0"},
    {"pass": p5, "actual": c5["repr"], "msg": "正確" if p5 else "未攔截 amount < 0"},
]
print("__CASHIER_JSON__" + json.dumps(res, ensure_ascii=False))
`;
    try {
      const out = await runPythonScript(harness);
      if (out.error) {
        consoleEl.classList.add("has-error");
        consoleEl.textContent = out.error + friendlyErrorHint(out.error);
      } else {
        const marker = "__CASHIER_JSON__";
        const parsed = JSON.parse(out.stdout.slice(out.stdout.indexOf(marker) + marker.length).trim());
        renderAuditCards1C(parsed);
        const passed = parsed.filter((x) => x.pass).length;
        const badge = document.getElementById("cashier-score-badge");
        badge.textContent = `測試通過 ${passed} / 5`;
        badge.classList.toggle("success", passed === 5);
        if (passed === 5) {
          progress.l1Bug = true;
          updateProgressUI();
          showToast("5 / 5 組測試全數通過");
          consoleEl.textContent = "✓ 5 組測試全數通過。";
        } else {
          consoleEl.textContent = `目前通過 ${passed} / 5 組，請依左側未通過項目逐項修正。`;
        }
      }
    } catch (err) {
      consoleEl.classList.add("has-error");
      consoleEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "▶ 執行 5 組結帳測試";
    }
  });

  document.getElementById("l1c-prompt-btn").addEventListener("click", () => {
    const code = document.getElementById("l1c-code").value.trim();
    const txt = `以下是我完成的折扣結帳函式：\n\n\`\`\`python\n${code}\n\`\`\`\n\n請不要直接改寫程式碼，改以提問方式協助我檢查：\n1. 列出 3 個尚未處理的邊界情況（如 0 元、非數字輸入、小數點四捨五入等）；\n2. 針對每個情況提供思考方向讓我自行修改。`;
    document.getElementById("l1c-prompt-text").textContent = txt;
    document.getElementById("l1c-prompt-box").hidden = false;
    copyText(txt);
  });
  document.getElementById("l1c-copy-again").addEventListener("click", () => {
    copyText(document.getElementById("l1c-prompt-text").textContent);
  });

  // ==================== SLIDE 6: VISUAL LOOP STEPPER ====================
  const DEMO_ITEMS = [320, -150, 680, 120, 950];
  let stepIdx = -1, stTotal = 0, stInvalid = 0, stBig = [], stMax = 0;

  function renderStepper(msg) {
    document.getElementById("stepper-list").innerHTML = DEMO_ITEMS.map((v, i) => {
      let cls = "";
      if (i === stepIdx) cls = v <= 0 ? "active bad" : "active";
      else if (i < stepIdx) cls = "done";
      return `<div class="step-box ${cls}"><span>records[${i}]</span><strong>${v}</strong></div>`;
    }).join("");
    document.getElementById("sv-x").textContent = stepIdx >= 0 && stepIdx < DEMO_ITEMS.length ? String(DEMO_ITEMS[stepIdx]) : "-";
    document.getElementById("sv-total").textContent = String(stTotal);
    document.getElementById("sv-invalid").textContent = String(stInvalid);
    document.getElementById("sv-big").textContent = `[${stBig.join(", ")}]`;
    document.getElementById("sv-max").textContent = String(stMax);
    document.getElementById("stepper-explain").textContent = msg;
  }

  function resetStepper() {
    stepIdx = -1; stTotal = 0; stInvalid = 0; stBig = []; stMax = 0;
    document.getElementById("stepper-next").disabled = false;
    renderStepper("按下「▶ 執行下一步」，觀察迴圈逐格讀取資料時各變數的變化。");
  }

  document.getElementById("stepper-next").addEventListener("click", () => {
    stepIdx += 1;
    if (stepIdx >= DEMO_ITEMS.length) {
      document.getElementById("stepper-next").disabled = true;
      renderStepper("迴圈執行完畢，所有統計變數皆已更新完成。");
      return;
    }
    const x = DEMO_ITEMS[stepIdx];
    if (x <= 0) {
      stInvalid += 1;
      renderStepper(`第 ${stepIdx + 1} 輪 x = ${x}：<= 0 判定為異常資料，invalid + 1（不進入加總與篩選）。`);
    } else {
      stTotal += x;
      const notes = [`total 變為 ${stTotal}`];
      if (x >= 500) { stBig.push(x); notes.push(">= 500 加入 big"); }
      if (x > stMax) { stMax = x; notes.push(`max_cost 更新為 ${stMax}`); }
      renderStepper(`第 ${stepIdx + 1} 輪 x = ${x}（合法資料）：${notes.join("；")}。`);
    }
  });
  document.getElementById("stepper-reset").addEventListener("click", resetStepper);
  resetStepper();

  // ==================== SLIDE 7: FOR VS WHILE QUIZ ====================
  document.querySelectorAll("#loop-quiz-btns .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#loop-quiz-btns .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const fb = document.getElementById("loop-quiz-feedback");
      if (btn.dataset.lq === "for") {
        fb.innerHTML = "<strong>適用 <code>for</code> 迴圈：</strong>已知資料集合（20 筆清單）或固定重複次數（例如跑 10,000 次模擬）時，使用 <code>for</code> 最簡潔不易出錯。";
      } else {
        fb.innerHTML = "<strong>適用 <code>while</code> 迴圈：</strong>事先不知道要執行幾次、必須重複直到某個條件成立（如答對或達到終止條件）時使用，需確保迴圈內有條件能讓它停止。";
      }
    });
  });

  // ==================== SLIDE 8: EXPENSE AUDITOR ====================
  const L2B_INITIAL_CODE = document.getElementById("l2b-code").value;
  const L2B_SOLUTION_CODE = `def audit_records(records):
    total = 0
    invalid_count = 0
    big_items = []
    max_cost = 0

    for x in records:
        if x <= 0:
            invalid_count += 1
        else:
            total += x
            if x >= 500:
                big_items.append(x)
            if x > max_cost:
                max_cost = x

    return total, invalid_count, big_items, max_cost
`;

  const L2B_SPECS = [
    { name: "指標 1｜合法總金額 total", desc: "排除 <= 0 後加總（預期 7979）" },
    { name: "指標 2｜異常筆數 invalid_count", desc: "統計 <= 0 筆數（預期 4）" },
    { name: "指標 3｜大額清單 big_items", desc: "篩選 >= 500 項目（預期 7 筆）" },
    { name: "指標 4｜最大值 max_cost", desc: "合法資料最高金額（預期 1200）" },
  ];

  function renderL2BAuditCards(results) {
    document.getElementById("l2b-audit-cards").innerHTML = L2B_SPECS.map((s, i) => {
      const r = results ? results[i] : null;
      const cls = r ? (r.pass ? "pass" : "fail") : "";
      const tag = r ? (r.pass ? '<span class="status-tag pass">✓ 通過</span>' : '<span class="status-tag fail">✕ 未通過</span>') : '<span class="status-tag wait">待測試</span>';
      const detail = r
        ? `<div>回傳：<code>${escapeHtml(r.actual)}</code> — ${escapeHtml(r.msg)}</div>`
        : `<div class="test-call">${s.desc}</div>`;
      return `<div class="test-card ${cls}"><div class="test-card-top"><strong>${s.name}</strong>${tag}</div>${detail}</div>`;
    }).join("");
  }
  renderL2BAuditCards(null);

  document.getElementById("l2b-reset").addEventListener("click", () => {
    document.getElementById("l2b-code").value = L2B_INITIAL_CODE;
    renderL2BAuditCards(null);
    document.getElementById("l2b-badge").textContent = "驗收通過 0 / 4";
    document.getElementById("l2b-badge").classList.remove("success");
    showToast("已還原初始版本");
  });
  document.getElementById("l2b-solution").addEventListener("click", () => {
    document.getElementById("l2b-code").value = L2B_SOLUTION_CODE;
    showToast("已載入參考解法");
  });

  document.getElementById("l2b-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l2b-run-btn");
    const consoleEl = document.getElementById("l2b-console");
    btn.disabled = true;
    btn.textContent = "驗收中…";
    consoleEl.classList.remove("has-error");

    const userCode = document.getElementById("l2b-code").value;
    const harness = `
${userCode}
import json
_data = [320, 650, -250, 180, 920, 0, 450, 500, 120, -80, 740, 210, 50, 1200, 390, -10, 499, 610, 260, 880]
_valid = [v for v in _data if v > 0]
exp_total, exp_inv, exp_big, exp_max = sum(_valid), len(_data)-len(_valid), [v for v in _valid if v >= 500], max(_valid)
t, inv, big, mx = audit_records(_data)
res = [
    {"pass": t == exp_total, "actual": repr(t), "msg": "正確" if t == exp_total else f"預期 {exp_total}"},
    {"pass": inv == exp_inv, "actual": repr(inv), "msg": "正確" if inv == exp_inv else f"預期 {exp_inv}"},
    {"pass": big == exp_big, "actual": repr(big), "msg": "正確" if big == exp_big else f"預期 {exp_big}"},
    {"pass": mx == exp_max, "actual": repr(mx), "msg": "正確" if mx == exp_max else f"預期 {exp_max}"},
]
print("__L2B_JSON__" + json.dumps(res, ensure_ascii=False))
`;
    try {
      const out = await runPythonScript(harness);
      if (out.error) {
        consoleEl.classList.add("has-error");
        consoleEl.textContent = out.error + friendlyErrorHint(out.error);
      } else {
        const marker = "__L2B_JSON__";
        const parsed = JSON.parse(out.stdout.slice(out.stdout.indexOf(marker) + marker.length).trim());
        renderL2BAuditCards(parsed);
        const passed = parsed.filter((x) => x.pass).length;
        const badge = document.getElementById("l2b-badge");
        badge.textContent = `驗收通過 ${passed} / 4`;
        badge.classList.toggle("success", passed === 4);
        if (passed === 4) {
          progress.l2Audit = true;
          updateProgressUI();
          showToast("4 / 4 統計指標全數通過");
          consoleEl.textContent = "✓ 4 項統計指標全數通過。";
        } else {
          consoleEl.textContent = `目前通過 ${passed} / 4 項指標。`;
        }
      }
    } catch (err) {
      consoleEl.classList.add("has-error");
      consoleEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "▶ 執行 20 筆帳目驗收";
    }
  });

  // ==================== SLIDE 9: 10,000 TRIALS SIMULATOR ====================
  const PARADOXES = {
    monty: {
      filename: "monty_hall_sim.py",
      story: "<strong>三門問題：</strong>3 扇門後有 1 個獎項與 2 個空門。先選 1 扇後，主持人打開另 1 扇空門並問是否換門。試預估「換門」的勝率。",
      betQuestion: "步驟 1：設定你對「換門勝率」的預估值",
      defaultBet: 50,
      truthLabel: "換門模擬勝率",
      altLabel: "不換門模擬勝率",
      curiosity: "<strong>延伸參數練習：</strong>將 <code>DOORS = 3</code> 改為 <code>100</code>（主持人開啟 98 扇空門）後再執行一次。",
      code: `import random

TRIALS = 10000
DOORS = 3

stay_wins = 0
switch_wins = 0

for _ in range(TRIALS):
    prize = random.randint(1, DOORS)
    my_pick = random.randint(1, DOORS)
    if my_pick == prize:
        stay_wins += 1
    else:
        switch_wins += 1

switch_rate = round(switch_wins / TRIALS * 100, 1)
stay_rate = round(stay_wins / TRIALS * 100, 1)
print(f"模擬 {TRIALS} 局（{DOORS} 扇門）｜不換門 {stay_rate}%｜換門 {switch_rate}%")
print(f"__SIM_RESULT__:{switch_rate}:{stay_rate}")
`,
    },
    birthday: {
      filename: "birthday_problem_sim.py",
      story: "<strong>生日問題：</strong>一年以 365 天計，若一個班級有 <strong>23 位</strong>隨機成員，試預估「至少兩人同日生日」的機率。",
      betQuestion: "步驟 1：設定你對「23 人至少兩人同日生日」的預估值",
      defaultBet: 15,
      truthLabel: "至少兩人同日生日",
      altLabel: "全員生日皆不同",
      curiosity: "<strong>延伸參數練習：</strong>將 <code>PEOPLE = 23</code> 改為班級人數或 <code>50</code> 觀察機率變化。",
      code: `import random

TRIALS = 10000
PEOPLE = 23

shared_count = 0

for _ in range(TRIALS):
    birthdays = [random.randint(1, 365) for _ in range(PEOPLE)]
    if len(set(birthdays)) < PEOPLE:
        shared_count += 1

hit_rate = round(shared_count / TRIALS * 100, 1)
miss_rate = round(100 - hit_rate, 1)
print(f"模擬 {TRIALS} 個 {PEOPLE} 人樣本｜至少兩人同日 {hit_rate}%｜皆不同 {miss_rate}%")
print(f"__SIM_RESULT__:{hit_rate}:{miss_rate}")
`,
    },
    gacha: {
      filename: "sampling_probability_sim.py",
      story: "<strong>1% 獨立抽樣問題：</strong>單次成功機率 <strong>1%</strong>（無保底）。連續抽樣 100 次，試預估「100 次皆未中」的機率。",
      betQuestion: "步驟 1：設定你對「連抽 100 次皆未中」的預估值",
      defaultBet: 10,
      truthLabel: "100 次皆未中機率",
      altLabel: "至少成功 1 次機率",
      curiosity: "<strong>延伸參數練習：</strong>若希望至少成功 1 次的機率達 90%，可將 <code>PULLS = 100</code> 改為 <code>230</code> 驗證。",
      code: `import random

TRIALS = 10000
PULLS = 100
RATE = 0.01

zero_hit = 0

for _ in range(TRIALS):
    hit = False
    for _ in range(PULLS):
        if random.random() < RATE:
            hit = True
            break
    if not hit:
        zero_hit += 1

miss_rate = round(zero_hit / TRIALS * 100, 1)
hit_rate = round(100 - miss_rate, 1)
print(f"模擬 {TRIALS} 組 × {PULLS} 次｜皆未中 {miss_rate}%｜至少中 1 次 {hit_rate}%")
print(f"__SIM_RESULT__:{miss_rate}:{hit_rate}")
`,
    },
  };

  let activeParadox = "monty";
  let betLocked = false;

  function loadParadox(key) {
    activeParadox = key;
    betLocked = false;
    const p = PARADOXES[key];
    document.getElementById("l2c-story").innerHTML = p.story;
    document.getElementById("l2c-bet-question").textContent = p.betQuestion;
    const slider = document.getElementById("l2c-bet-slider");
    slider.value = p.defaultBet;
    slider.disabled = false;
    document.getElementById("l2c-bet-val").textContent = `${p.defaultBet}%`;
    const lockBtn = document.getElementById("l2c-lock-bet");
    lockBtn.disabled = false;
    lockBtn.textContent = "鎖定預估值並解鎖執行";
    document.getElementById("l2c-filename").textContent = p.filename;
    document.getElementById("l2c-code").value = p.code;
    document.getElementById("l2c-curiosity").innerHTML = p.curiosity;
    const runBtn = document.getElementById("l2c-run-btn");
    runBtn.disabled = true;
    runBtn.textContent = "請先鎖定預估值";
    document.getElementById("l2c-visual").innerHTML =
      '<p style="color:var(--muted);text-align:center;padding-top:46px;">鎖定預估值並執行後，此處顯示預估與 10,000 次模擬結果對照。</p>';
    document.getElementById("l2c-console").textContent = "> 等待執行模擬。";
  }

  document.querySelectorAll("#l2c-paradox-tabs .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#l2c-paradox-tabs .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadParadox(btn.dataset.paradox);
    });
  });

  document.getElementById("l2c-bet-slider").addEventListener("input", (e) => {
    document.getElementById("l2c-bet-val").textContent = `${e.target.value}%`;
  });

  document.getElementById("l2c-lock-bet").addEventListener("click", () => {
    betLocked = true;
    document.getElementById("l2c-bet-slider").disabled = true;
    const lockBtn = document.getElementById("l2c-lock-bet");
    lockBtn.disabled = true;
    lockBtn.textContent = `已鎖定：${document.getElementById("l2c-bet-slider").value}%`;
    const runBtn = document.getElementById("l2c-run-btn");
    runBtn.disabled = false;
    runBtn.textContent = "▶ 執行 10,000 次模擬";
  });

  document.getElementById("l2c-reset-code").addEventListener("click", () => {
    document.getElementById("l2c-code").value = PARADOXES[activeParadox].code;
    showToast("已還原預設模擬程式");
  });

  document.getElementById("l2c-run-btn").addEventListener("click", async () => {
    if (!betLocked) return;
    const btn = document.getElementById("l2c-run-btn");
    const consoleEl = document.getElementById("l2c-console");
    btn.disabled = true;
    btn.textContent = "模擬執行中…";
    consoleEl.classList.remove("has-error");

    try {
      const res = await runPythonScript(document.getElementById("l2c-code").value);
      if (res.error) {
        consoleEl.classList.add("has-error");
        consoleEl.textContent = res.error + friendlyErrorHint(res.error);
      } else {
        const lines = res.stdout.trim().split("\n");
        let mainRate = null, altRate = null;
        const cleanLines = [];
        lines.forEach((line) => {
          if (line.startsWith("__SIM_RESULT__:")) {
            const parts = line.split(":");
            mainRate = parseFloat(parts[1]);
            altRate = parseFloat(parts[2]);
          } else {
            cleanLines.push(line);
          }
        });
        consoleEl.textContent = cleanLines.join("\n") || "> 執行完成";

        if (mainRate !== null && !Number.isNaN(mainRate)) {
          const p = PARADOXES[activeParadox];
          const guess = Number(document.getElementById("l2c-bet-slider").value);
          const gap = Math.abs(mainRate - guess).toFixed(1);
          document.getElementById("l2c-visual").innerHTML = `
            <div class="bar-row">
              <div class="bar-row-head"><span>你的預估值</span><span>${guess}%</span></div>
              <div class="bar-track"><div class="bar-fill guess" style="width:${Math.min(100, guess)}%"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${p.truthLabel}</span><span>${mainRate}%</span></div>
              <div class="bar-track"><div class="bar-fill truth" style="width:${Math.min(100, mainRate)}%"></div></div>
            </div>
            <div class="bar-row">
              <div class="bar-row-head"><span>${p.altLabel}</span><span>${altRate}%</span></div>
              <div class="bar-track"><div class="bar-fill alt" style="width:${Math.min(100, altRate)}%"></div></div>
            </div>
            <div style="font-size:13px;font-weight:700;margin-top:8px;">預估與實測差距：${gap}%（可調整左側參數再執行驗證）。</div>
          `;
          progress.l2Sim = true;
          updateProgressUI();
        }
      }
    } catch (err) {
      consoleEl.classList.add("has-error");
      consoleEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "▶ 重新執行 10,000 次模擬";
    }
  });
  loadParadox("monty");

  // ==================== SLIDE 10: CODE REVIEW ====================
  const COURT_TRAPS = [
    {
      title: "問題 #1｜缺少除數與合理時數上限檢查",
      body: "days_left = 0 會造成 ZeroDivisionError；且未設定每日合理時數上限，1 天 22 小時仍照常輸出。",
    },
    {
      title: "問題 #2｜權重公式方向寫反",
      body: "(6 - difficulty) / 10 使難度 5 的科目僅分到 10%，難度 2 反而分到 40%，且總和不等於 100%。",
    },
    {
      title: "問題 #3｜缺乏超載警示機制",
      body: "時間明顯不足時仍保證達成目標，缺少風險提醒與優先取捨設計。",
    },
  ];
  const foundTraps = new Set();

  document.querySelectorAll("#court-code .suspect").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.trap);
      if (foundTraps.has(idx)) return;
      foundTraps.add(idx);
      btn.classList.add("found");
      btn.querySelector(".trap-flag").textContent = "✓ 已標記";

      const vCard = document.querySelector(`.verdict-card[data-verdict="${idx}"]`);
      vCard.classList.add("unlocked");
      vCard.innerHTML = `<div class="verdict-title">${COURT_TRAPS[idx].title}</div><p>${COURT_TRAPS[idx].body}</p>`;

      const badge = document.getElementById("court-score-badge");
      badge.textContent = `已標記 ${foundTraps.size} / 3 處`;
      badge.classList.toggle("success", foundTraps.size === 3);

      if (foundTraps.size === 3) {
        progress.l3Court = true;
        updateProgressUI();
        showToast("3 處問題已全部標記完成");
      }
    });
  });

  // ==================== SLIDE 11 & 12: ARCHITECTURE & SANDBOX ====================
  const L3B_PRESETS = {
    study: {
      title: "考前讀書時間分配器",
      problem: "依剩餘天數與各科難度安排每日讀書時間，同時避免排程超過每日合理上限。",
      r1: "每日安排不超過合理時數上限",
      r2: "難度越高的科目分配到越多時間",
      r3: "總時數不足時主動顯示超載提醒",
      input: "檢查剩餘天數 > 0，且每日上限介於 1～12 小時",
      core: "依各科難度正比分配每日時間，判斷總需求是否超出上限",
      output: "輸出每日各科建議時數，超載時顯示重點取捨提醒",
      code: `# === 考前讀書時間分配器 ===
def check_input(days_left, max_hours_per_day):
    """模組 1：輸入檢查"""
    if days_left <= 0:
        return False, "剩餘天數必須大於 0。"
    if max_hours_per_day <= 0 or max_hours_per_day > 12:
        return False, "每日讀書上限建議設於 1～12 小時。"
    return True, "OK"

def solve_core(subjects, days_left, total_hours_needed, max_hours_per_day):
    """模組 2：核心分配邏輯"""
    daily_needed = total_hours_needed / days_left
    overloaded = daily_needed > max_hours_per_day
    actual_daily = min(daily_needed, max_hours_per_day)

    total_weight = sum(diff for _, diff in subjects)
    plan = []
    for name, diff in subjects:
        hrs = round(actual_daily * (diff / total_weight), 1)
        plan.append((name, diff, hrs))
    return plan, actual_daily, overloaded

def format_result(plan, actual_daily, overloaded):
    """模組 3：結果輸出"""
    print(f"每日建議投入：{round(actual_daily, 1)} 小時")
    if overloaded:
        print("提醒：總時數不足，已套用健康上限，請優先安排高難度科目。")
    print("-" * 34)
    for name, diff, hrs in plan:
        bar = "#" * max(1, int(hrs * 2))
        print(f"- {name}（難度 {diff}）：{hrs} 小時  {bar}")

my_subjects = [("Math", 5), ("Biology", 4), ("History", 2)]
ok, msg = check_input(days_left=2, max_hours_per_day=6)
if not ok:
    print("輸入攔截：", msg)
else:
    plan, daily, overloaded = solve_core(my_subjects, 2, 20, 6)
    format_result(plan, daily, overloaded)
`,
    },
    group: {
      title: "避雷分組工具",
      problem: "隨機分組時避開特定不可同組的配對，並在無解時安全結束。",
      r1: "避雷配對不可被分在同一組",
      r2: "人數或組數不合法時攔截提示",
      r3: "設定最大嘗試次數避免無窮迴圈",
      input: "檢查總人數與每組人數至少 >= 2",
      core: "洗牌分組並檢查避雷配對，最多重試 200 次",
      output: "顯示各組名單與嘗試次數，無解時提示調整限制",
      code: `import random

def check_input(members, group_size):
    if len(members) < 2 or group_size < 2:
        return False, "成員數與每組人數皆須至少 2 人。"
    return True, "OK"

def solve_core(members, group_size, avoid_pairs, max_tries=200):
    for attempt in range(1, max_tries + 1):
        shuffled = members[:]
        random.shuffle(shuffled)
        groups = [shuffled[i:i + group_size] for i in range(0, len(shuffled), group_size)]
        conflict = any(a in g and b in g for g in groups for a, b in avoid_pairs)
        if not conflict:
            return True, groups, attempt
    return False, [], max_tries

def format_result(success, groups, attempts):
    if not success:
        print(f"嘗試 {attempts} 次仍無解，請減少避雷條件。")
        return
    print(f"分組完成（共嘗試 {attempts} 次）：")
    for idx, g in enumerate(groups, start=1):
        print(f"第 {idx} 組：{', '.join(g)}")

members = ["Alex", "Bella", "Chloe", "Daniel", "Eva", "Frank"]
avoid = [("Alex", "Daniel"), ("Bella", "Eva")]
ok, msg = check_input(members, 3)
if not ok:
    print("輸入攔截：", msg)
else:
    s, gs, tries = solve_core(members, 3, avoid)
    format_result(s, gs, tries)
`,
    },
    text: {
      title: "英文文本詞頻統計",
      problem: "統計英文段落的總字數、詞彙多樣性與高頻實詞。",
      r1: "排除常見虛字（the / and / is 等）",
      r2: "正確計算總字數與不重複字比例",
      r3: "空白輸入時安全攔截，不發生除以零錯誤",
      input: "檢查輸入文字非空白",
      core: "清標點轉小寫、過濾虛字後統計前 5 名高頻實詞",
      output: "輸出字數、多樣性百分比與 Top 5",
      code: `def check_input(text):
    if not text or not text.strip():
        return False, "請先輸入英文段落再執行分析。"
    return True, "OK"

def solve_core(text):
    stop_words = {"the", "a", "an", "and", "to", "of", "in", "is", "it", "i", "you", "my", "on", "we"}
    cleaned = "".join(ch if (ch.isalpha() or ch.isspace()) else " " for ch in text.lower())
    words = cleaned.split()
    counts = {}
    for w in words:
        if w not in stop_words and len(w) > 2:
            counts[w] = counts.get(w, 0) + 1
    top5 = sorted(counts.items(), key=lambda x: x[1], reverse=True)[:5]
    diversity = round(len(set(words)) / len(words) * 100, 1) if words else 0
    return len(words), diversity, top5

def format_result(total, diversity, top5):
    print(f"總字數：{total} words｜詞彙多樣性：{diversity}%")
    print("高頻實詞 Top 5：")
    for word, cnt in top5:
        print(f"  - {word}: {cnt} 次")

sample = """
Midnight rain falls on the quiet city street.
Quiet thoughts turn into music, music turns into stories,
and stories help us understand the quiet world we live in.
"""
ok, msg = check_input(sample)
if not ok:
    print("輸入攔截：", msg)
else:
    total, div, top5 = solve_core(sample)
    format_result(total, div, top5)
`,
    },
    custom: {
      title: "自訂實作專案",
      problem: "", r1: "", r2: "", r3: "",
      input: "需要攔截的不合理或邊界資料",
      core: "主要判斷、計算或迴圈步驟",
      output: "結果呈現方式與警示規則",
      code: "",
    },
  };

  function buildL3SkeletonText() {
    const title = document.getElementById("sn-project-title").value.trim() || "自訂實作專案";
    const prob = document.getElementById("rf-problem").value.trim() || "（填寫問題定義）";
    const r1 = document.getElementById("rf-rule1").value.trim() || "（驗收條件 1）";
    const r2 = document.getElementById("rf-rule2").value.trim() || "（驗收條件 2）";
    const r3 = document.getElementById("rf-rule3").value.trim() || "（驗收條件 3）";
    const sIn = document.getElementById("sn-input").value.trim().replace(/\n/g, "\n    # ");
    const sCore = document.getElementById("sn-core").value.trim().replace(/\n/g, "\n    # ");
    const sOut = document.getElementById("sn-output").value.trim().replace(/\n/g, "\n    # ");

    return `# === ${title} ===
# 問題定義：${prob}
# 驗收條件：1) ${r1}  2) ${r2}  3) ${r3}

def check_input(data):
    """模組 1：輸入檢查"""
    # ${sIn}
    if not data:
        return False, "輸入不可為空。"
    return True, "OK"

def solve_core(data):
    """模組 2：核心邏輯"""
    # ${sCore}
    return f"已處理：{data}"

def format_result(result):
    """模組 3：結果輸出"""
    # ${sOut}
    print("輸出結果：", result)

ok, msg = check_input("範例輸入")
if not ok:
    print("輸入攔截：", msg)
else:
    ans = solve_core("範例輸入")
    format_result(ans)
`;
  }

  function loadL3Preset(key) {
    const p = L3B_PRESETS[key];
    document.getElementById("sn-project-title").value = p.title;
    document.getElementById("rf-problem").value = p.problem;
    document.getElementById("rf-rule1").value = p.r1;
    document.getElementById("rf-rule2").value = p.r2;
    document.getElementById("rf-rule3").value = p.r3;
    document.getElementById("sn-input").value = p.input;
    document.getElementById("sn-core").value = p.core;
    document.getElementById("sn-output").value = p.output;
    document.getElementById("l3c-code").value = p.code || buildL3SkeletonText();
  }

  document.querySelectorAll("#l3b-presets .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#l3b-presets .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadL3Preset(btn.dataset.preset);
    });
  });

  document.getElementById("l3b-generate-btn").addEventListener("click", () => {
    const activePresetBtn = document.querySelector("#l3b-presets .pill-btn.active");
    const key = activePresetBtn ? activePresetBtn.dataset.preset : "custom";
    if (key === "custom") {
      document.getElementById("l3c-code").value = buildL3SkeletonText();
    } else if (!document.getElementById("l3c-code").value.trim()) {
      document.getElementById("l3c-code").value = buildL3SkeletonText();
    }
    showToast("已帶入三函式程式碼，前往實作頁");
    goToSlide(12);
  });
  loadL3Preset("study");

  document.getElementById("l3c-clear-out").addEventListener("click", () => {
    document.getElementById("l3c-console").textContent = "> 輸出已清空";
  });

  document.getElementById("l3c-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l3c-run-btn");
    const consoleEl = document.getElementById("l3c-console");
    btn.disabled = true;
    btn.textContent = "執行中…";
    consoleEl.classList.remove("has-error");

    try {
      const res = await runPythonScript(document.getElementById("l3c-code").value);
      if (res.error) {
        consoleEl.classList.add("has-error");
        consoleEl.textContent = res.error + friendlyErrorHint(res.error);
      } else {
        consoleEl.textContent = res.stdout.trim() || "> 執行完成（無 print 輸出）";
        const badge = document.getElementById("l3c-status-badge");
        badge.textContent = "✓ 執行成功";
        badge.classList.add("success");
        progress.l3Build = true;
        updateProgressUI();
      }
    } catch (err) {
      consoleEl.classList.add("has-error");
      consoleEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "▶ 執行程式";
    }
  });

  document.getElementById("l3c-spec-btn").addEventListener("click", () => {
    const title = document.getElementById("sn-project-title").value.trim() || "實作專案";
    const r1 = document.getElementById("rf-rule1").value.trim() || "條件 1";
    const r2 = document.getElementById("rf-rule2").value.trim() || "條件 2";
    const r3 = document.getElementById("rf-rule3").value.trim() || "條件 3";
    const code = document.getElementById("l3c-code").value.trim();
    const txt = `【Role】請擔任重視程式碼可讀性的 Python 教學助教。\n【Task】針對專案《${title}》，保留原本三個 def 函式架構，新增 1 項功能：【填入欲新增的功能】。\n【驗收條件】\n1. ${r1}\n2. ${r2}\n3. ${r3}\n【限制】僅使用基礎 Python，附中文註解與 2 組邊界測試輸入。\n\n\`\`\`python\n${code}\n\`\`\``;
    document.getElementById("l3c-prompt-title").textContent = "已複製規格擴充提示詞";
    document.getElementById("l3c-prompt-text").textContent = txt;
    document.getElementById("l3c-prompt-box").hidden = false;
    copyText(txt);
  });

  document.getElementById("l3c-socratic-btn").addEventListener("click", () => {
    const code = document.getElementById("l3c-code").value.trim();
    const txt = `以下是我以三個 def 函式拆解的 Python 程式：\n\n\`\`\`python\n${code}\n\`\`\`\n\n請不要直接重寫程式碼，請協助審查：\n1. 指出可能存在的隱性邏輯錯誤或未處理邊界；\n2. 提供 3 組會讓程式出錯或結果異常的測試輸入；\n3. 以提問方式引導我自行修改。`;
    document.getElementById("l3c-prompt-title").textContent = "已複製架構審查提示詞";
    document.getElementById("l3c-prompt-text").textContent = txt;
    document.getElementById("l3c-prompt-box").hidden = false;
    copyText(txt);
  });

  document.getElementById("l3c-copy-again").addEventListener("click", () => {
    copyText(document.getElementById("l3c-prompt-text").textContent);
  });

  // ==================== SLIDE 13: 4 QUESTIONS & 8 TEST CARDS ====================
  const ATTACK_CARDS = [
    { num: "CARD #01", title: "大小寫與空白字元", attack: '輸入 "  VIP  " 或 "  ReLaX  "。', question: "比對字串前該如何統一格式？" },
    { num: "CARD #02", title: "負數數值輸入", attack: "金額、天數或人數輸入 -500 或 -3。", question: "輸入檢查應放在哪個位置？" },
    { num: "CARD #03", title: "折抵下限保護", attack: "50 元折抵 100 元後變為 -50 元。", question: "如何確保折後金額不低於 0？" },
    { num: "CARD #04", title: "等號邊界值", attack: "輸入剛好等於門檻的值（如 1000 或 500）。", question: "含邊界時應用 > 還是 >=？" },
    { num: "CARD #05", title: "條件判斷順序", attack: "寬鬆門檻寫在嚴格門檻之前。", question: "if / elif 順序會造成什麼偏差？" },
    { num: "CARD #06", title: "清單中的異常資料", attack: "資料清單混入 -250、0、-80 等無效值。", question: "迴圈走訪時如何先過濾再統計？" },
    { num: "CARD #07", title: "合理上限與警示", attack: "輸入 1 天內完成 22 小時的工作量。", question: "系統如何對不合理輸入提出警示？" },
    { num: "CARD #08", title: "程式碼理解檢核", attack: "套用 AI 段落但尚未逐行閱讀。", question: "能否逐行解釋每個條件的作用？" },
  ];

  const cardsGrid = document.getElementById("cards-deck-grid");
  cardsGrid.innerHTML = ATTACK_CARDS.map(
    (c, i) => `
    <div class="test-deck-card" data-idx="${i}" role="button" tabindex="0">
      <span style="font-size:11px;font-weight:800;color:var(--blue);">${c.num}</span>
      <b>${c.title}</b>
      <span style="color:var(--muted);">${c.attack}</span>
      <span style="margin-top:auto;padding-top:6px;border-top:1px dashed var(--line);font-weight:700;">${c.question}</span>
    </div>`
  ).join("");
  cardsGrid.querySelectorAll(".test-deck-card").forEach((el) => {
    el.addEventListener("click", () => el.classList.toggle("active"));
  });

  document.getElementById("btn-draw-card").addEventListener("click", () => {
    const pick = ATTACK_CARDS[Math.floor(Math.random() * ATTACK_CARDS.length)];
    const spot = document.getElementById("drawn-spotlight");
    spot.hidden = false;
    spot.innerHTML = `
      <div style="font-size:12px;font-weight:800;color:var(--blue);margin-bottom:4px;">抽中邊界測試卡 · ${pick.num}</div>
      <h4 style="font-size:17px;margin-bottom:4px;">${pick.title}</h4>
      <p style="margin-bottom:4px;"><strong>測試情境：</strong>${pick.attack}</p>
      <p><strong>檢查提問：</strong>${pick.question}</p>
    `;
    showToast(`抽中：${pick.title}`);
  });

  let savedSoul = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) savedSoul = JSON.parse(raw);
  } catch (_) {}

  document.querySelectorAll(".soul-ta").forEach((ta) => {
    const k = ta.dataset.soul;
    ta.value = savedSoul[k] || "";
    ta.addEventListener("input", () => {
      savedSoul[k] = ta.value;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSoul)); } catch (_) {}
    });
  });

  document.getElementById("btn-export-parent").addEventListener("click", () => {
    const doneCount = Object.values(progress).filter(Boolean).length;
    const summary = `【三堂課學習紀錄摘要】（互動實作進度：${doneCount} / 6）

1. AI 都能寫程式後，人類的角色：
   • 課前：${savedSoul.q1_before || "（未填寫）"}
   • 課後：${savedSoul.q1_after || "（未填寫）"}

2. 學程式主要在訓練什麼能力：
   • 課前：${savedSoul.q2_before || "（未填寫）"}
   • 課後：${savedSoul.q2_after || "（未填寫）"}

3. 看懂與撰寫程式碼的價值：
   • 課前：${savedSoul.q3_before || "（未填寫）"}
   • 課後：${savedSoul.q3_after || "（未填寫）"}

4. 為什麼仍需要持續建立基礎能力：
   • 課前：${savedSoul.q4_before || "（未填寫）"}
   • 課後：${savedSoul.q4_after || "（未填寫）"}`;
    document.getElementById("parent-summary-text").textContent = summary;
    document.getElementById("parent-summary-box").hidden = false;
    copyText(summary);
  });

  document.getElementById("btn-copy-summary-again").addEventListener("click", () => {
    copyText(document.getElementById("parent-summary-text").textContent);
  });
  document.getElementById("btn-print-all").addEventListener("click", () => window.print());

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  updateProgressUI();
  goToSlide(0);
})();
