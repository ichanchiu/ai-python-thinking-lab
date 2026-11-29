(function () {
  "use strict";

  const STORAGE_KEY = "py-ai-slide-studio-v4";
  const THEME_KEY = "py-ai-slide-theme";
  const HL = window.PyHighlight;
  let pyodideInstance = null;
  let pyodideLoadingPromise = null;

  // ==================== ENHANCE ALL EDITORS WITH SYNTAX HIGHLIGHTING ====================
  document.querySelectorAll("textarea.code-input").forEach((ta) => HL.enhanceEditor(ta));

  function setEditorValue(id, val) {
    const ta = document.getElementById(id);
    if (!ta) return;
    ta.value = val;
    if (typeof ta._pyRefresh === "function") ta._pyRefresh();
  }

  // ==================== SLIDE DECK ENGINE (16 SLIDES) ====================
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
    const map = [
      [5, progress.l1Primm],
      [6, progress.l1Bug],
      [9, progress.l2Audit],
      [10, progress.l2Sim],
      [11, progress.l3Court],
      [13, progress.l3Build],
    ];
    map.forEach(([idx, ok]) => {
      if (stepPills[idx]) stepPills[idx].classList.toggle("done", ok);
    });
  }

  function goToSlide(idx) {
    currentSlide = Math.max(0, Math.min(totalSlides - 1, idx));
    slides.forEach((s, i) => s.classList.toggle("active", i === currentSlide));
    stepPills.forEach((p, i) => p.classList.toggle("active", i === currentSlide));

    const activeEl = slides[currentSlide];
    const activeSession = activeEl.dataset.session;
    document.querySelectorAll(".session-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.session === activeSession);
    });

    document.getElementById("deck-slide-title").textContent = activeEl.dataset.label || "";
    document.getElementById("deck-slide-counter").textContent = `${currentSlide + 1} / ${totalSlides}`;
    document.getElementById("deck-progress-fill").style.width = `${((currentSlide + 1) / totalSlides) * 100}%`;
    document.getElementById("deck-prev-btn").disabled = currentSlide === 0;
    document.getElementById("deck-next-btn").disabled = currentSlide === totalSlides - 1;

    if (stepPills[currentSlide] && stepPills[currentSlide].scrollIntoView) {
      stepPills[currentSlide].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  stepPills.forEach((btn) => btn.addEventListener("click", () => goToSlide(Number(btn.dataset.stepIdx))));
  document.querySelectorAll("[data-go-slide]").forEach((el) => {
    el.addEventListener("click", () => goToSlide(Number(el.dataset.goSlide)));
  });
  document.getElementById("deck-prev-btn").addEventListener("click", () => goToSlide(currentSlide - 1));
  document.getElementById("deck-next-btn").addEventListener("click", () => goToSlide(currentSlide + 1));

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") { e.preventDefault(); goToSlide(currentSlide + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); goToSlide(currentSlide - 1); }
  });

  // ==================== THEME, TEACHER MODE & FULLSCREEN ====================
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
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  const teacherBtn = document.getElementById("teacher-toggle-btn");
  teacherBtn.addEventListener("click", () => {
    const on = document.body.classList.toggle("teacher-mode");
    teacherBtn.textContent = on ? "備註：開" : "備註：關";
    showToast(on ? "已顯示教師備註" : "已切換為學生模式");
  });

  document.getElementById("fullscreen-btn").addEventListener("click", () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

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
      navigator.clipboard.writeText(text).then(() => showToast("已複製到剪貼簿"), () => fallbackCopy(text));
    } else fallbackCopy(text);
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

  // ==================== SLIDE 1: 5 REAL-WORLD DOMAIN LIVE DEMOS ====================
  const DOMAIN_DEMOS = {
    data: {
      title: "📊 數據整理與專題報告分析",
      desc: "面對幾十筆甚至幾萬筆問卷、成績、消費或科學實驗數據，Python 幾行程式就能瞬間過濾異常值、算統計並找出規律。",
      points: [
        "自然科實驗報告、社科問卷統計、商管財務分析都高度依賴 Python",
        "避免人工在試算表拉錯公式，所有步驟都透明可重現",
      ],
      future: "對應領域：商管經濟、心理社科、生物醫藥、新聞資料分析",
      filename: "demo_data_report.py",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 110" fill="none">
        <rect x="24" y="62" width="38" height="34" rx="6" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width="1.5"/>
        <rect x="78" y="40" width="38" height="56" rx="6" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width="1.5"/>
        <rect x="132" y="20" width="38" height="76" rx="6" fill="var(--blue)"/>
        <rect x="186" y="48" width="38" height="48" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
        <rect x="240" y="30" width="38" height="66" rx="6" fill="var(--accent)"/>
        <line x1="16" y1="96" x2="340" y2="96" stroke="var(--line-strong)" stroke-width="1.6"/>
        <line x1="16" y1="44" x2="340" y2="44" stroke="var(--amber)" stroke-dasharray="5 4" stroke-width="1.6"/>
        <text x="288" y="39" fill="var(--amber)" font-size="11" font-weight="700">平均線</text>
      </svg>`,
      code: `# 專題問卷：一週內各天滑手機小時數（試著改改數字！）
screen_hours = {"Mon": 3.2, "Tue": 2.8, "Wed": 4.5, "Thu": 3.0, "Fri": 5.6, "Sat": 6.2, "Sun": 4.8}

avg = round(sum(screen_hours.values()) / len(screen_hours), 2)
peak_day = max(screen_hours, key=screen_hours.get)
over_avg = [day for day, hrs in screen_hours.items() if hrs > avg]

print(f"本週平均每日：{avg} 小時")
print(f"使用最高峰：{peak_day}（{screen_hours[peak_day]} 小時）")
print(f"超過平均的日子：{over_avg}")`,
    },
    art: {
      title: "🎨 生成藝術、幾何圖案與互動視覺",
      desc: "程式不只處理數字，也能當作畫筆！用迴圈控制角度、座標與配色規律，幾行程式就能創造出規則又驚豔的視覺幾何圖形。",
      points: [
        "建築參數化設計、平面視覺排版、遊戲特效都運用程式幾何邏輯",
        "改一個角度參數就能瞬間生成完全不同的藝術風格（Slide 15 可直接畫出 SVG！）",
      ],
      future: "對應領域：視覺傳達設計、互動媒體、建築與工業設計",
      filename: "demo_pattern.py",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 110" fill="none">
        <g transform="translate(180 55)">
          <polygon points="0,-42 36,-21 36,21 0,42 -36,21 -36,-21" stroke="var(--purple)" stroke-width="1.6" fill="var(--purple-soft)"/>
          <polygon points="0,-42 36,-21 36,21 0,42 -36,21 -36,-21" transform="rotate(20)" stroke="var(--blue)" stroke-width="1.5" fill="none"/>
          <polygon points="0,-42 36,-21 36,21 0,42 -36,21 -36,-21" transform="rotate(40)" stroke="var(--accent)" stroke-width="1.5" fill="none"/>
          <circle r="10" fill="var(--blue)"/>
        </g>
      </svg>`,
      code: `# 用迴圈與對稱規則生成幾何圖騰（試著把 size 改成 6！）
size = 5
for i in range(1, size + 1):
    spaces = " " * (size - i)
    stars = "✦ " * i
    print(spaces + stars)
for i in range(size - 1, 0, -1):
    spaces = " " * (size - i)
    stars = "✦ " * i
    print(spaces + stars)`,
    },
    security: {
      title: "🔐 資訊安全與密碼強度分析",
      desc: "為什麼網站總要求密碼要包含大小寫、數字與符號？用 8 行 Python 算一下暴力破解所需的組合數，馬上秒懂資安原理。",
      points: [
        "檢驗密碼字元種類、計算組合數與破解時間",
        "養成數位安全意識，理解背後數學規模（Slide 15 有完整視覺分析器！）",
      ],
      future: "對應領域：資訊安全、金融科技、數位素養與隱私保護",
      filename: "demo_password.py",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 110" fill="none">
        <rect x="142" y="46" width="76" height="50" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <path d="M158 46 V34 A22 22 0 0 1 202 34 V46" stroke="var(--accent)" stroke-width="3" fill="none"/>
        <circle cx="180" cy="68" r="6" fill="var(--accent)"/>
        <rect x="40" y="64" width="80" height="16" rx="8" fill="var(--danger-soft)" stroke="var(--danger)"/>
        <rect x="240" y="64" width="80" height="16" rx="8" fill="var(--blue-soft)" stroke="var(--blue)"/>
        <text x="53" y="76" fill="var(--danger)" font-size="10.5" font-weight="700">123456</text>
        <text x="248" y="76" fill="var(--blue)" font-size="10.5" font-weight="700">M@ngo!94</text>
      </svg>`,
      code: `# 比較純數字密碼 vs 混合字元密碼的破解組合數（每秒猜 100 億次）
for label, charset, length in [("純數字 6 碼", 10, 6), ("小寫英文 8 碼", 26, 8), ("混合字元 10 碼", 72, 10)]:
    combos = charset ** length
    seconds = combos / 10_000_000_000
    print(f"{label} -> 組合數 {combos:,} ｜約需 {seconds:.4f} 秒")`,
    },
    music: {
      title: "🎵 音樂與影音推薦排序演算法",
      desc: "串流平台把每首歌轉成特徵分數（能量、柔和度、節奏），再用幾行 Python 計算相似度距離，瞬間挑出最合拍的歌單。",
      points: [
        "將抽象的感受拆成可比較的維度，就是 AI 特徵向量（Embedding）的核心概念",
        "可輕鬆改寫成影劇、餐廳、旅遊城市或選課推薦系統",
      ],
      future: "對應領域：音樂科技、社群媒體產品、數位策展與行銷",
      filename: "demo_recommender.py",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 110" fill="none">
        <line x1="40" y1="92" x2="320" y2="92" stroke="var(--line-strong)" stroke-width="1.5"/>
        <line x1="40" y1="16" x2="40" y2="92" stroke="var(--line-strong)" stroke-width="1.5"/>
        <circle cx="110" cy="36" r="9" fill="var(--blue)"/>
        <circle cx="152" cy="48" r="7" fill="var(--accent)"/>
        <circle cx="268" cy="74" r="7" fill="var(--amber)"/>
        <line x1="110" y1="36" x2="152" y2="48" stroke="var(--accent)" stroke-dasharray="4 3" stroke-width="2"/>
        <text x="86" y="23" fill="var(--blue)" font-size="10.5" font-weight="700">此刻心情</text>
        <text x="165" y="52" fill="var(--accent)" font-size="10.5" font-weight="700">最近鄰推薦</text>
      </svg>`,
      code: `# 依 (能量, 柔和度) 幫此刻心情挑出最接近的一首歌
my_mood = (30, 88)
songs = [("IU - 夜信", (28, 92)), ("告五人 - 披星戴月的想你", (54, 82)), ("YOASOBI - Idol", (92, 28))]

scored = []
for name, (e, w) in songs:
    dist = round(((my_mood[0] - e) ** 2 + (my_mood[1] - w) ** 2) ** 0.5, 1)
    scored.append((dist, name))

for rank, (d, name) in enumerate(sorted(scored), start=1):
    print(f"第 {rank} 名：{name}（距離 {d}）")`,
    },
    auto: {
      title: "⚡ 解放雙手的日常自動化處理",
      desc: "整理幾十份檔名、批量檢查英文單字拼寫、自動分配社團值日表或彙整名單——重複做超過 5 次的事，都值得交給 Python。",
      points: [
        "把 2 小時的重複複製貼上，壓縮成 0.01 秒且零人為手滑",
        "未來學會呼叫 API 後，還能串接 AI 自動摘要與整理資料",
      ],
      future: "對應領域：跨領域通用效率工具、個人工作流自動化",
      filename: "demo_automation.py",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 110" fill="none">
        <rect x="28" y="24" width="110" height="62" rx="10" fill="var(--paper-alt)" stroke="var(--line-strong)" stroke-width="1.6"/>
        <text x="42" y="50" fill="var(--muted)" font-size="11" font-family="monospace">IMG_01.JPG</text>
        <text x="42" y="68" fill="var(--muted)" font-size="11" font-family="monospace">report FINAL</text>
        <path d="M150 55 H205 M197 48 L206 55 L197 62" stroke="var(--blue)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="218" y="24" width="118" height="62" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6"/>
        <text x="230" y="50" fill="var(--accent)" font-size="11" font-family="monospace">2026_01_img.jpg</text>
        <text x="230" y="68" fill="var(--accent)" font-size="11" font-family="monospace">2026_02_report</text>
      </svg>`,
      code: `# 瞬間把雜亂的專題檔名批次清理成整齊標準格式！
messy_files = ["  Bio Lab FINAL.pdf ", "History Essay (2).DOCX", "  math_notes  .TXT"]

print("=== 批次標準化結果 ===")
for idx, raw in enumerate(messy_files, start=1):
    clean = raw.strip().lower().replace(" ", "_").replace("__", "_")
    print(f"2026_{idx:02d}_{clean}")`,
    },
  };

  let activeDomain = "data";
  function loadDomain(key) {
    activeDomain = key;
    const d = DOMAIN_DEMOS[key];
    document.getElementById("domain-svg-box").innerHTML = d.svg;
    document.getElementById("domain-title").textContent = d.title;
    document.getElementById("domain-desc").textContent = d.desc;
    document.getElementById("domain-points").innerHTML = d.points.map((p) => `<li>${p}</li>`).join("");
    document.getElementById("domain-future").innerHTML = `<strong>${d.future}</strong>`;
    document.getElementById("domain-filename").textContent = `${d.filename}（可直接修改再試跑）`;
    setEditorValue("domain-code", d.code);
    document.getElementById("domain-console").textContent = "> 按下「▶ 試跑這段 Python」，立即看這段程式怎麼運作！";
  }

  document.querySelectorAll("#domain-tabs .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#domain-tabs .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadDomain(btn.dataset.domain);
    });
  });
  document.getElementById("domain-reset-btn").addEventListener("click", () => loadDomain(activeDomain));
  document.getElementById("domain-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("domain-run-btn");
    const con = document.getElementById("domain-console");
    btn.disabled = true; btn.textContent = "執行中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("domain-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyErrorHint(res.error); }
      else con.textContent = res.stdout.trim() || "> 執行完成";
    } catch (err) { con.classList.add("has-error"); con.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "▶ 試跑這段 Python"; }
  });
  loadDomain("data");

  // ==================== SLIDE 2: MULTIPLIER & REVEAL CARDS ====================
  const multBase = document.getElementById("mult-base");
  const multAi = document.getElementById("mult-ai");
  function updateMultiplier() {
    const b = Number(multBase.value), a = Number(multAi.value), score = b * a;
    document.getElementById("mult-base-val").textContent = String(b);
    document.getElementById("mult-ai-val").textContent = String(a);
    document.getElementById("mult-score-pill").textContent = `產出參考值：${score}`;
    let msg = "";
    if (b === 0) msg = `<strong>0 × ${a} ＝ 0</strong>：缺乏基礎判斷與閱讀能力時，無法辨識輸出是否正確，容易直接套用含錯誤的結果。`;
    else if (b <= 3) msg = `<strong>入門階段（${b} × ${a} ＝ ${score}）</strong>：能用自然語言操作 AI，但面對隱性邏輯錯誤或邊界例外仍難察覺。`;
    else if (b <= 7) msg = `<strong>基礎具備（${b} × ${a} ＝ ${score}）</strong>：具備型態、條件與迴圈基礎，能讀懂程式碼、定位漏洞並驗證結果。`;
    else msg = `<strong>系統設計階段（${b} × ${a} ＝ ${score}）</strong>：能明確定義問題、設定驗收標準並拆解模組，有效放大工具效益。`;
    document.getElementById("mult-verdict").innerHTML = msg;
  }
  multBase.addEventListener("input", updateMultiplier);
  multAi.addEventListener("input", updateMultiplier);
  updateMultiplier();

  function wireRevealGrid(gridId, toggleBtnId) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.querySelectorAll(".deck-reveal-card").forEach((c) => {
      c.addEventListener("click", () => c.classList.toggle("revealed"));
    });
    const btn = document.getElementById(toggleBtnId);
    if (btn) {
      btn.addEventListener("click", () => {
        const cards = Array.from(grid.querySelectorAll(".deck-reveal-card"));
        const allOpen = cards.every((c) => c.classList.contains("revealed"));
        cards.forEach((c) => c.classList.toggle("revealed", !allOpen));
      });
    }
  }
  wireRevealGrid("cmu-reveal-grid", "reveal-all-cmu");

  // ==================== SLIDE 3: SPEC COMPARE + INTERACTIVE FLOWCHART ====================
  const L1A_SCENARIOS = {
    discount: {
      vaguePrompt: "「寫一支週年慶折扣結帳程式，滿額打折、VIP 折 100。」",
      vagueReply: "缺少門檻優先順序、折後負數處理與運費邊界。語法完全正確無報錯，卻在多組交易算錯錢。",
      clearPrompt: "明確定義 4 項規則：負數攔截、高門檻優先（>=4000 打 7 折、>=2000 打 8 折）、VIP 字串清理與下限 0 元、折後 >=1000 免運。",
      clearReply: "每條路徑皆有明確定義，能直接對應測試案例逐一驗算與除錯。",
    },
    report: {
      vaguePrompt: "「幫我寫一份關於串流推薦演算法影響的英文報告，1000 字。」",
      vagueReply: "內容容易空泛且缺乏個人切角，也可能包含模型推測出的錯誤數據或不存在的引用文獻。",
      clearPrompt: "自行設定研究子題，請 AI 協助整理正反論點與關鍵字並要求「不得編造文獻」，數據另以公開資料與程式查核。",
      clearReply: "保留人對題目與論點的主導權，同時避免錯誤引用進入正式報告。",
    },
    plan: {
      vaguePrompt: "「幫我排一份考前讀書計畫，共有 3 個科目。」",
      vagueReply: "未提供每日時數上限與各科難度，結果常出現不合常理的單日時數或比重失衡。",
      clearPrompt: "先設定 3 條驗收條件：每日上限 6 小時、依難度正比分配、總時數不足時顯示取捨提醒。",
      clearReply: "輸出符合實際作息，並能在輸入條件不合理時主動提醒。",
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

  // Interactive SVG Flowchart
  let flowAmt = 4500;
  let flowCorrectOrder = false;

  function renderFlowchart() {
    const firstCond = flowCorrectOrder ? "amount >= 4000 ?" : "amount >= 2000 ?";
    const firstOut = flowCorrectOrder ? "打 7 折" : "打 8 折";
    const secondCond = flowCorrectOrder ? "amount >= 2000 ?" : "amount >= 4000 ?";
    const secondOut = flowCorrectOrder ? "打 8 折" : "打 7 折（永遠走不到！）";

    const hitFirst = flowCorrectOrder ? flowAmt >= 4000 : flowAmt >= 2000;
    const hitSecond = !hitFirst && (flowCorrectOrder ? flowAmt >= 2000 : flowAmt >= 4000);
    const hitElse = !hitFirst && !hitSecond;

    const bugHit = !flowCorrectOrder && flowAmt >= 4000;
    const firstColor = hitFirst ? (bugHit ? "var(--danger)" : "var(--accent)") : "var(--line-strong)";
    const secondColor = hitSecond ? "var(--accent)" : "var(--line-strong)";
    const elseColor = hitElse ? "var(--blue)" : "var(--line-strong)";

    document.getElementById("flow-svg-wrap").innerHTML = `
      <svg class="svg-diagram" viewBox="0 0 920 128" fill="none">
        <rect x="10" y="34" width="128" height="54" rx="12" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width="2"/>
        <text x="74" y="57" text-anchor="middle" fill="var(--blue)" font-size="11.5" font-weight="800">INPUT</text>
        <text x="74" y="77" text-anchor="middle" fill="var(--ink)" font-size="16" font-weight="800">${flowAmt.toLocaleString()} 元</text>

        <path d="M138 61 H178" stroke="var(--blue)" stroke-width="2.4"/>

        <rect x="178" y="30" width="174" height="62" rx="12" fill="${hitFirst ? (bugHit ? "var(--danger-soft)" : "var(--accent-soft)") : "var(--paper)"}" stroke="${firstColor}" stroke-width="${hitFirst ? 2.6 : 1.5}"/>
        <text x="265" y="53" text-anchor="middle" fill="var(--muted)" font-size="11" font-weight="700">第 1 關 if</text>
        <text x="265" y="74" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="800">${firstCond}</text>
        <text x="265" y="114" text-anchor="middle" fill="${firstColor}" font-size="12.5" font-weight="800">${hitFirst ? "✓ 命中 → " + firstOut : "不成立，往右走"}</text>

        <path d="M352 61 H404" stroke="${hitFirst ? "var(--line)" : "var(--blue)"}" stroke-width="2.2" stroke-dasharray="${hitFirst ? "4 4" : "none"}"/>

        <rect x="404" y="30" width="184" height="62" rx="12" fill="${hitSecond ? "var(--accent-soft)" : "var(--paper)"}" stroke="${secondColor}" stroke-width="${hitSecond ? 2.6 : 1.5}"/>
        <text x="496" y="53" text-anchor="middle" fill="var(--muted)" font-size="11" font-weight="700">第 2 關 elif</text>
        <text x="496" y="74" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="800">${secondCond}</text>
        <text x="496" y="114" text-anchor="middle" fill="${secondColor}" font-size="12.5" font-weight="800">${hitSecond ? "✓ 命中 → " + secondOut : (hitFirst ? "被跳過" : "不成立，往右走")}</text>

        <path d="M588 61 H640" stroke="${hitElse ? "var(--blue)" : "var(--line)"}" stroke-width="2.2" stroke-dasharray="${hitElse ? "none" : "4 4"}"/>

        <rect x="640" y="30" width="146" height="62" rx="12" fill="${hitElse ? "var(--blue-soft)" : "var(--paper)"}" stroke="${elseColor}" stroke-width="${hitElse ? 2.6 : 1.5}"/>
        <text x="713" y="53" text-anchor="middle" fill="var(--muted)" font-size="11" font-weight="700">第 3 關 else</text>
        <text x="713" y="74" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="800">維持原價</text>
        <text x="713" y="114" text-anchor="middle" fill="${elseColor}" font-size="12.5" font-weight="800">${hitElse ? "✓ 命中 → 原價" : "未執行"}</text>
      </svg>
    `;

    const explain = document.getElementById("flow-explain");
    if (bugHit) {
      explain.innerHTML = `<strong style="color:var(--danger);">邏輯錯誤示範：</strong>買 4,500 元本來應該打 7 折，但因為第 1 關先問 <code>>= 2000</code> 立刻成立就離開了，第 2 關 <code>>= 4000</code> 永遠走不到！點右側按鈕切換成「正確順序」試試看。`;
    } else if (flowCorrectOrder && flowAmt >= 4000) {
      explain.innerHTML = `<strong style="color:var(--accent);">正確順序：</strong>先檢查最嚴格的 <code>>= 4000</code>，4,500 元準確套用 7 折！`;
    } else if (flowAmt >= 2000) {
      explain.innerHTML = `買 2,500 元在兩種順序下都會拿到 8 折——這就是為什麼「只測一組正常數字」很容易漏掉順序 Bug！`;
    } else {
      explain.innerHTML = `買 800 元兩關門檻皆未達，直接走到 <code>else</code> 維持原價。`;
    }
  }

  document.querySelectorAll("#flow-test-btns [data-flow-amt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#flow-test-btns [data-flow-amt]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      flowAmt = Number(btn.dataset.flowAmt);
      renderFlowchart();
    });
  });
  document.getElementById("flow-mode-toggle").addEventListener("click", (e) => {
    flowCorrectOrder = !flowCorrectOrder;
    e.target.textContent = flowCorrectOrder ? "目前：正確順序（點此切回錯誤版）" : "目前：錯誤順序（點此切換正確版）";
    e.target.classList.toggle("active", flowCorrectOrder);
    renderFlowchart();
  });
  renderFlowchart();

  // ==================== SLIDE 4: 5 HIGHLIGHTED BUILDING BLOCKS ====================
  const S1_BLOCKS = [
    { k: "01 · 數值型態", t: "<code>int</code> 與 <code>float</code>", d: "整數與小數，可直接做四則與折扣計算。", c: `price = 2500\nfinal = price * 0.8\n# 結果：2000.0` },
    { k: "02 · 文字字串", t: "<code>str</code> 字串", d: "加上引號即為文字；+ 號會把兩段文字接起來。", c: `"100" + "200"\n# 結果："100200"` },
    { k: "03 · 字串清理", t: "<code>.strip().lower()</code>", d: "去掉前後幽靈空白並統一轉小寫，避免比對失敗。", c: `"  VIP ".strip().lower()\n# 結果："vip"` },
    { k: "04 · 條件分支", t: "<code>if / elif / else</code>", d: "由上而下判斷，第一個成立即跳出；高門檻放上方。", c: `if x >= 4000:\n    rate = 0.7\nelif x >= 2000:\n    rate = 0.8` },
    { k: "05 · 邊界運算", t: "<code>&gt;</code> vs. <code>&gt;=</code>", d: "「滿 1000（含）」必須用 >=，差一個等號差很多。", c: `1000 > 1000   # False\n1000 >= 1000  # True` },
  ];
  document.getElementById("s1-blocks-grid").innerHTML = S1_BLOCKS.map(
    (b) => `<button type="button" class="deck-reveal-card"><span class="reveal-kicker">${b.k}</span><h4>${b.t}</h4><span class="reveal-hint">點擊看上色範例</span><p class="reveal-body">${b.d}</p><code class="reveal-code">${HL.highlightPython(b.c)}</code></button>`
  ).join("");
  wireRevealGrid("s1-blocks-grid", "reveal-all-s1");

  // ==================== SLIDE 5: PRIMM 5 PUZZLES ====================
  const PRIMM_PUZZLES = [
    {
      label: "1｜字串與整數",
      title: "練習 1｜字串（str）與整數（int）相加",
      code: `price_a = "100"\nprice_b = "200"\nprint(price_a + price_b)\nprint(int(price_a) + int(price_b))`,
      options: ["兩行皆印出 300", "第一行印出 100200，第二行印出 300", "第一行會報錯"],
      correctIdx: 1,
      insight: "加了引號的值是字串（str），+ 號會把兩段文字接在一起變成 100200；必須先用 int() 轉成數字才能相加。",
    },
    {
      label: "2｜條件順序",
      title: "練習 2｜if / elif 判斷順序",
      code: `amount = 4500\nif amount >= 2000:\n    print("套用 8 折")\nelif amount >= 4000:\n    print("套用 7 折")`,
      options: ["只會印出「套用 8 折」", "只會印出「套用 7 折」", "兩行都會印出"],
      correctIdx: 0,
      insight: "if / elif 由上往下依序檢查，第一個條件成立就執行並離開；較嚴格的高門檻（>=4000）必須放最上面。",
    },
    {
      label: "3｜邊界與空白",
      title: "練習 3｜邊界等號（> vs >=）與空白字元",
      code: `price = 1000\nmember = "  VIP "\nprint(price > 1000)\nprint(price >= 1000)\nprint(member.strip().lower() == "vip")`,
      options: ["False, True, True", "True, True, False", "False, True, False"],
      correctIdx: 0,
      insight: "滿 1000 免運需用 >= 1000 才包含 1000 本身；比對文字前加上 .strip().lower() 可防範手滑空白與大小寫。",
    },
    {
      label: "4｜and / or 邏輯",
      title: "練習 4｜and 與 or 組合判斷",
      code: `has_ticket = False\nis_vip = True\nage = 15\n\nif (has_ticket or is_vip) and age >= 12:\n    print("可以入場")\nelse:\n    print("無法入場")`,
      options: ["可以入場", "無法入場", "語法錯誤"],
      correctIdx: 0,
      insight: "has_ticket or is_vip 只要其中一個為 True 就是 True；搭配 age >= 12 也成立，因此可以入場！加括號能讓邏輯優先順序更清楚。",
    },
    {
      label: "5｜小數精度彩蛋",
      title: "練習 5｜電腦算 0.1 + 0.2 等於 0.3 嗎？",
      code: `x = 0.1 + 0.2\nprint("x =", x)\nprint("x == 0.3 ?", x == 0.3)\nprint("round(x, 2) == 0.3 ?", round(x, 2) == 0.3)`,
      options: ["兩個比較都是 True", "第一個 False，第二個 True", "兩個比較都是 False"],
      correctIdx: 1,
      insight: "電腦底層用二進位存小數，0.1 + 0.2 實際會存成 0.30000000000000004！處理金額或科學數據時，常需要用 round() 或整數分（cents）避免精度誤差。",
    },
  ];

  let activePrimm = 0;
  const primmState = PRIMM_PUZZLES.map(() => ({ selected: null, solved: false, output: "" }));

  function renderPrimm() {
    const p = PRIMM_PUZZLES[activePrimm];
    const st = primmState[activePrimm];

    document.getElementById("primm-tabs").innerHTML = PRIMM_PUZZLES.map(
      (item, idx) => `<button type="button" class="pill-btn ${idx === activePrimm ? "active" : ""}" data-primm="${idx}">${primmState[idx].solved ? "✓ " : ""}${item.label}</button>`
    ).join("");
    document.querySelectorAll("#primm-tabs .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => { activePrimm = Number(btn.dataset.primm); renderPrimm(); });
    });

    const solvedCount = primmState.filter((x) => x.solved).length;
    const badge = document.getElementById("primm-progress-badge");
    badge.textContent = `已完成 ${solvedCount} / ${PRIMM_PUZZLES.length}`;
    badge.classList.toggle("success", solvedCount === PRIMM_PUZZLES.length);
    if (solvedCount === PRIMM_PUZZLES.length && !progress.l1Primm) {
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
          <strong>${hit ? "✓ 預測正確！" : "實際輸出與預測不同！"}</strong>
          <div style="margin:6px 0;font-family:var(--font-mono);">Python 輸出：<br><code>${escapeHtml(st.output.trim()).replace(/\n/g, "<br>")}</code></div>
          <div>${p.insight}</div>
        </div>`;
    }

    document.getElementById("primm-stage").innerHTML = `
      <div class="primm-layout">
        <div class="code-readonly">
          <div class="editor-bar"><span>${p.title}</span></div>
          ${HL.renderCodeWithLines(p.code)}
        </div>
        <div>
          <strong>請先選擇預測結果，再按按鈕執行驗證：</strong>
          <div class="primm-options">${optsHtml}</div>
          <button type="button" class="btn btn-primary" id="primm-run-btn" ${st.selected === null ? "disabled" : ""}>
            ${st.selected === null ? "請先選擇預測答案" : "▶ 執行 Python 驗證"}
          </button>
          ${resultHtml}
        </div>
      </div>`;

    document.querySelectorAll("#primm-stage .primm-option").forEach((btn) => {
      btn.addEventListener("click", () => { st.selected = Number(btn.dataset.opt); renderPrimm(); });
    });
    document.getElementById("primm-run-btn").addEventListener("click", async () => {
      const runBtn = document.getElementById("primm-run-btn");
      runBtn.disabled = true; runBtn.textContent = "執行中…";
      try {
        const res = await runPythonScript(p.code);
        st.output = res.error ? res.error : res.stdout;
        st.solved = true;
        renderPrimm();
      } catch (err) { showToast(err.message); renderPrimm(); }
    });
  }
  renderPrimm();

  // ==================== SLIDE 6: DISCOUNT CASHIER (7 TESTS + CUSTOM TESTER) ====================
  const L1C_INITIAL_CODE = document.getElementById("l1c-code").value;
  const L1C_SOLUTION_CODE = `def calculate_price(amount, member_level):
    if amount < 0:
        return "金額錯誤"
    if amount == 0:
        return 0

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
    { name: "案例 1｜一般滿額", call: 'calculate_price(2500, "normal")', expected: "2000" },
    { name: "案例 2｜高門檻優先（4000）", call: 'calculate_price(4000, "normal")', expected: "2800" },
    { name: "案例 3｜VIP 空白 ＋ 壓線免運", call: 'calculate_price(1100, "  VIP  ")', expected: "1000" },
    { name: "案例 4｜低額 VIP 下限保護", call: 'calculate_price(50, "vip")', expected: "80" },
    { name: "案例 5｜負數輸入防呆", call: 'calculate_price(-300, "normal")', expected: "錯誤提示字串" },
    { name: "案例 6｜零元未購物不收運費", call: 'calculate_price(0, "normal")', expected: "0" },
    { name: "案例 7｜剛好滿 2000 邊界", call: 'calculate_price(2000, "normal")', expected: "1600" },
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
    setEditorValue("l1c-code", L1C_INITIAL_CODE);
    renderAuditCards1C(null);
    document.getElementById("cashier-score-badge").textContent = "測試通過 0 / 7";
    document.getElementById("cashier-score-badge").classList.remove("success");
    showToast("已還原初始版本");
  });
  document.getElementById("l1c-solution").addEventListener("click", () => {
    setEditorValue("l1c-code", L1C_SOLUTION_CODE);
    showToast("已載入參考解法");
  });

  document.getElementById("l1c-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l1c-run-btn");
    const con = document.getElementById("l1c-console");
    btn.disabled = true; btn.textContent = "測試中…"; con.classList.remove("has-error");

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

c1, c2, c3, c4, c5, c6, c7 = _call(2500,"normal"), _call(4000,"normal"), _call(1100,"  VIP  "), _call(50,"vip"), _call(-300,"normal"), _call(0,"normal"), _call(2000,"normal")
p1, p2, p3, p4, p6, p7 = _eq(c1,2000), _eq(c2,2800), _eq(c3,1000), _eq(c4,80), _eq(c6,0), _eq(c7,1600)
p5 = c5["ok"] and isinstance(c5["val"], str) and len(c5["val"].strip()) > 0
res = [
    {"pass": p1, "actual": c1["repr"], "msg": "正確" if p1 else "2500 打 8 折應為 2000"},
    {"pass": p2, "actual": c2["repr"], "msg": "正確" if p2 else ">=4000 應置於 >=2000 上方"},
    {"pass": p3, "actual": c3["repr"], "msg": "正確" if p3 else "檢查 .strip().lower() 與 >=1000 免運"},
    {"pass": p4, "actual": c4["repr"], "msg": "正確" if p4 else "折後最低應為 0，不可為負"},
    {"pass": p5, "actual": c5["repr"], "msg": "正確" if p5 else "未攔截 amount < 0"},
    {"pass": p6, "actual": c6["repr"], "msg": "正確" if p6 else "amount == 0 應直接回傳 0 不收運費"},
    {"pass": p7, "actual": c7["repr"], "msg": "正確" if p7 else "2000 應享 8 折 = 1600（免運）"},
]
print("__CASHIER_JSON__" + json.dumps(res, ensure_ascii=False))
`;
    try {
      const out = await runPythonScript(harness);
      if (out.error) { con.classList.add("has-error"); con.textContent = out.error + friendlyErrorHint(out.error); }
      else {
        const marker = "__CASHIER_JSON__";
        const parsed = JSON.parse(out.stdout.slice(out.stdout.indexOf(marker) + marker.length).trim());
        renderAuditCards1C(parsed);
        const passed = parsed.filter((x) => x.pass).length;
        const badge = document.getElementById("cashier-score-badge");
        badge.textContent = `測試通過 ${passed} / 7`;
        badge.classList.toggle("success", passed === 7);
        if (passed === 7) {
          progress.l1Bug = true; updateProgressUI();
          showToast("7 / 7 組測試全數通過！");
          con.textContent = "✓ 7 組結帳測試全數通過！你也可以在左下『自訂試算』輸入任意數字繼續挑戰自己的程式。";
        } else {
          con.textContent = `目前通過 ${passed} / 7 組，請依左側未通過案例逐項修正。`;
        }
      }
    } catch (err) { con.classList.add("has-error"); con.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "▶ 執行 7 組結帳測試"; }
  });

  // Slide 6 Custom Tester
  document.getElementById("l1c-custom-btn").addEventListener("click", async () => {
    const amt = Number(document.getElementById("l1c-custom-amt").value);
    const mem = document.getElementById("l1c-custom-mem").value;
    const outEl = document.getElementById("l1c-custom-out");
    outEl.textContent = "計算中…";
    const userCode = document.getElementById("l1c-code").value;
    const script = `${userCode}\nprint(repr(calculate_price(${amt}, ${JSON.stringify(mem)})))`;
    try {
      const res = await runPythonScript(script);
      outEl.textContent = res.error ? `報錯：${res.error.split("\n").slice(-2).join(" ")}` : `calculate_price(${amt}, ${JSON.stringify(mem)}) => ${res.stdout.trim()}`;
    } catch (e) { outEl.textContent = e.message; }
  });

  document.getElementById("l1c-prompt-btn").addEventListener("click", () => {
    const code = document.getElementById("l1c-code").value.trim();
    const txt = `以下是我完成的折扣結帳函式：\n\n\`\`\`python\n${code}\n\`\`\`\n\n請不要直接改寫程式碼，請以提問方式協助檢查：\n1. 列出 3 個尚未處理的邊界情況（如非數字輸入、小數點四捨五入等）；\n2. 針對每個情況提供思考方向讓我自行修改。`;
    document.getElementById("l1c-prompt-text").textContent = txt;
    document.getElementById("l1c-prompt-box").hidden = false;
    copyText(txt);
  });
  document.getElementById("l1c-copy-again").addEventListener("click", () => copyText(document.getElementById("l1c-prompt-text").textContent));

  // ==================== SLIDE 7: VISUAL LOOP STEPPER + MINI BARS ====================
  const DEMO_ITEMS = [320, -150, 680, 120, 950];
  let stepIdx = -1, stTotal = 0, stInvalid = 0, stBig = [], stMax = 0, autoTimer = null;

  function renderStepper(msg) {
    document.getElementById("stepper-list").innerHTML = DEMO_ITEMS.map((v, i) => {
      let cls = "";
      if (i === stepIdx) cls = v <= 0 ? "active bad" : "active";
      else if (i < stepIdx) cls = "done";
      const h = v <= 0 ? 22 : Math.max(16, Math.round((v / 950) * 76));
      return `
        <div class="step-col">
          <div class="step-bar-wrap"><div class="step-bar ${v <= 0 ? "neg" : ""}" style="height:${h}px;opacity:${i === stepIdx ? 1 : 0.45}"></div></div>
          <div class="step-box ${cls}"><span>records[${i}]</span><strong>${v}</strong></div>
        </div>`;
    }).join("");
    document.getElementById("sv-x").textContent = stepIdx >= 0 && stepIdx < DEMO_ITEMS.length ? String(DEMO_ITEMS[stepIdx]) : "-";
    document.getElementById("sv-total").textContent = String(stTotal);
    document.getElementById("sv-invalid").textContent = String(stInvalid);
    document.getElementById("sv-big").textContent = `[${stBig.join(", ")}]`;
    document.getElementById("sv-max").textContent = String(stMax);
    document.getElementById("stepper-explain").textContent = msg;
  }

  function advanceStep() {
    stepIdx += 1;
    if (stepIdx >= DEMO_ITEMS.length) {
      clearInterval(autoTimer); autoTimer = null;
      document.getElementById("stepper-next").disabled = true;
      renderStepper("迴圈執行完畢，所有統計變數皆已更新完成。");
      return;
    }
    const x = DEMO_ITEMS[stepIdx];
    if (x <= 0) {
      stInvalid += 1;
      renderStepper(`第 ${stepIdx + 1} 輪 x = ${x}：<= 0 判定為異常資料，invalid + 1（略過加總與篩選）。`);
    } else {
      stTotal += x;
      const notes = [`total 變為 ${stTotal}`];
      if (x >= 500) { stBig.push(x); notes.push(">= 500 加入 big"); }
      if (x > stMax) { stMax = x; notes.push(`max_cost 更新為 ${stMax}`); }
      renderStepper(`第 ${stepIdx + 1} 輪 x = ${x}（合法資料）：${notes.join("；")}。`);
    }
  }

  function resetStepper() {
    clearInterval(autoTimer); autoTimer = null;
    stepIdx = -1; stTotal = 0; stInvalid = 0; stBig = []; stMax = 0;
    document.getElementById("stepper-next").disabled = false;
    renderStepper("按下「▶ 執行下一步」或「⏩ 自動播放」，觀察迴圈逐格讀取資料的變化。");
  }
  document.getElementById("stepper-next").addEventListener("click", advanceStep);
  document.getElementById("stepper-auto").addEventListener("click", () => {
    if (stepIdx >= DEMO_ITEMS.length - 1) resetStepper();
    clearInterval(autoTimer);
    advanceStep();
    autoTimer = setInterval(advanceStep, 1100);
  });
  document.getElementById("stepper-reset").addEventListener("click", resetStepper);
  resetStepper();

  // ==================== SLIDE 8: 4 LOOP PATTERNS (HIGHLIGHTED) + QUIZ ====================
  const S2_PATTERNS = [
    { k: "模式 01", t: "累加器（Total）", d: "迴圈外先歸零，每輪把合法數值累加進去。", c: `total = 0\nfor x in records:\n    total += x` },
    { k: "模式 02", t: "計數器（Count）", d: "遇到符合條件的元素時，計數變數加 1。", c: `invalid = 0\nif x <= 0:\n    invalid += 1` },
    { k: "模式 03", t: "過濾篩選（Filter）", d: "建立空清單，符合門檻就用 .append() 加入。", c: `big = []\nif x >= 500:\n    big.append(x)` },
    { k: "模式 04", t: "找極值（Max / Min）", d: "逐一比較目前紀錄，若更大就覆蓋更新。", c: `max_cost = 0\nif x > max_cost:\n    max_cost = x` },
  ];
  document.getElementById("s2-patterns-grid").innerHTML = S2_PATTERNS.map(
    (b) => `<button type="button" class="deck-reveal-card"><span class="reveal-kicker">${b.k}</span><h4>${b.t}</h4><span class="reveal-hint">點擊看上色寫法</span><p class="reveal-body">${b.d}</p><code class="reveal-code">${HL.highlightPython(b.c)}</code></button>`
  ).join("");
  wireRevealGrid("s2-patterns-grid", "reveal-all-s2");

  const LQ_ANS = {
    for1: "<strong>適用 <code>for</code> 迴圈：</strong>資料集合已知（20 筆帳目清單），逐一掃描最簡潔安全。",
    while1: "<strong>適用 <code>while</code> 迴圈：</strong>不知道要重試幾次才能避開衝突，必須持續執行直到條件成立（記得加上最大重試次數防無窮迴圈！）。",
    for2: "<strong>適用 <code>for</code> 迴圈：</strong>重複次數固定已知（<code>for _ in range(10000):</code>），非常適合科學與機率模擬。",
  };
  document.querySelectorAll("#loop-quiz-btns .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#loop-quiz-btns .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("loop-quiz-feedback").innerHTML = LQ_ANS[btn.dataset.lq];
    });
  });

  // ==================== SLIDE 9: EXPENSE AUDITOR (6 CHECKS + CUSTOM LIST) ====================
  const L2B_INITIAL_CODE = document.getElementById("l2b-code").value;
  const L2B_SOLUTION_CODE = `def audit_records(records):
    total = 0
    valid_count = 0
    invalid_count = 0
    big_items = []
    max_cost = 0

    for x in records:
        if x <= 0:
            invalid_count += 1
        else:
            total += x
            valid_count += 1
            if x >= 500:
                big_items.append(x)
            if x > max_cost:
                max_cost = x

    avg = round(total / valid_count, 1) if valid_count > 0 else 0
    return total, invalid_count, big_items, max_cost, avg
`;

  const L2B_SPECS = [
    { name: "指標 1｜合法總金額 total", desc: "預期：7979" },
    { name: "指標 2｜異常筆數 invalid_count", desc: "預期：4" },
    { name: "指標 3｜大額清單 big_items (>=500)", desc: "預期：7 筆" },
    { name: "指標 4｜單筆最大值 max_cost", desc: "預期：1200" },
    { name: "指標 5｜合法平均值 avg（小數 1 位）", desc: "預期：498.7" },
    { name: "指標 6｜全異常邊界 [-10, 0, -5]", desc: "不應除以 0 當機，avg 應為 0" },
  ];

  function renderL2BAuditCards(results) {
    document.getElementById("l2b-audit-cards").innerHTML = L2B_SPECS.map((s, i) => {
      const r = results ? results[i] : null;
      const cls = r ? (r.pass ? "pass" : "fail") : "";
      const tag = r ? (r.pass ? '<span class="status-tag pass">✓ 通過</span>' : '<span class="status-tag fail">✕ 未通過</span>') : '<span class="status-tag wait">待測試</span>';
      const detail = r ? `<div>回傳：<code>${escapeHtml(r.actual)}</code> — ${escapeHtml(r.msg)}</div>` : `<div class="test-call">${s.desc}</div>`;
      return `<div class="test-card ${cls}"><div class="test-card-top"><strong>${s.name}</strong>${tag}</div>${detail}</div>`;
    }).join("");
  }
  renderL2BAuditCards(null);

  document.getElementById("l2b-reset").addEventListener("click", () => {
    setEditorValue("l2b-code", L2B_INITIAL_CODE);
    renderL2BAuditCards(null);
    document.getElementById("l2b-badge").textContent = "驗收通過 0 / 6";
    document.getElementById("l2b-badge").classList.remove("success");
    showToast("已還原初始版本");
  });
  document.getElementById("l2b-solution").addEventListener("click", () => {
    setEditorValue("l2b-code", L2B_SOLUTION_CODE);
    showToast("已載入參考解法");
  });

  document.getElementById("l2b-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l2b-run-btn");
    const con = document.getElementById("l2b-console");
    btn.disabled = true; btn.textContent = "驗收中…"; con.classList.remove("has-error");

    const userCode = document.getElementById("l2b-code").value;
    const harness = `
${userCode}
import json
_data = [320, 650, -250, 180, 920, 0, 450, 500, 120, -80, 740, 210, 50, 1200, 390, -10, 499, 610, 260, 880]
_valid = [v for v in _data if v > 0]
exp_total, exp_inv, exp_big, exp_max = sum(_valid), len(_data)-len(_valid), [v for v in _valid if v >= 500], max(_valid)
exp_avg = round(exp_total / len(_valid), 1)

t, inv, big, mx, avg = audit_records(_data)

try:
    t2, inv2, big2, mx2, avg2 = audit_records([-10, 0, -5])
    p6 = (t2 == 0 and inv2 == 3 and big2 == [] and mx2 == 0 and avg2 == 0)
    a6 = f"total={t2}, inv={inv2}, avg={avg2}"
    m6 = "安全避開除以零！" if p6 else "預期全為 0、inv=3、big=[]"
except Exception as e:
    p6, a6, m6 = False, f"{type(e).__name__}: {e}", "全異常時發生錯誤（檢查 valid_count == 0）"

res = [
    {"pass": t == exp_total, "actual": repr(t), "msg": "正確" if t == exp_total else f"預期 {exp_total}"},
    {"pass": inv == exp_inv, "actual": repr(inv), "msg": "正確" if inv == exp_inv else f"預期 {exp_inv}"},
    {"pass": big == exp_big, "actual": repr(big), "msg": "正確" if big == exp_big else f"預期 {exp_big}"},
    {"pass": mx == exp_max, "actual": repr(mx), "msg": "正確" if mx == exp_max else f"預期 {exp_max}"},
    {"pass": isinstance(avg, (int, float)) and abs(avg - exp_avg) < 1e-6, "actual": repr(avg), "msg": "正確" if isinstance(avg,(int,float)) and abs(avg-exp_avg)<1e-6 else f"預期 {exp_avg}"},
    {"pass": p6, "actual": a6, "msg": m6},
]
print("__L2B_JSON__" + json.dumps(res, ensure_ascii=False))
`;
    try {
      const out = await runPythonScript(harness);
      if (out.error) { con.classList.add("has-error"); con.textContent = out.error + friendlyErrorHint(out.error); }
      else {
        const marker = "__L2B_JSON__";
        const parsed = JSON.parse(out.stdout.slice(out.stdout.indexOf(marker) + marker.length).trim());
        renderL2BAuditCards(parsed);
        const passed = parsed.filter((x) => x.pass).length;
        const badge = document.getElementById("l2b-badge");
        badge.textContent = `驗收通過 ${passed} / 6`;
        badge.classList.toggle("success", passed === 6);
        if (passed === 6) {
          progress.l2Audit = true; updateProgressUI();
          showToast("6 / 6 項統計指標全數通過！");
          con.textContent = "✓ 6 項驗收全數通過（包含全異常防除以零邊界）。";
        } else con.textContent = `目前通過 ${passed} / 6 項指標。`;
      }
    } catch (err) { con.classList.add("has-error"); con.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "▶ 執行 6 項帳目驗收"; }
  });

  document.getElementById("l2b-custom-btn").addEventListener("click", async () => {
    const raw = document.getElementById("l2b-custom-list").value;
    const outEl = document.getElementById("l2b-custom-out");
    outEl.textContent = "執行中…";
    const userCode = document.getElementById("l2b-code").value;
    const script = `${userCode}\nnums = [float(x.strip()) for x in ${JSON.stringify(raw)}.split(",") if x.strip()]\nnums = [int(x) if x.is_integer() else x for x in nums]\nprint(audit_records(nums))`;
    try {
      const res = await runPythonScript(script);
      outEl.textContent = res.error ? `報錯：${res.error.split("\n").slice(-2).join(" ")}` : `回傳 (total, inv, big, max, avg) => ${res.stdout.trim()}`;
    } catch (e) { outEl.textContent = e.message; }
  });

  // ==================== SLIDE 10: 4 MONTE CARLO LABS + SVG ====================
  const PARADOXES = {
    monty: {
      filename: "monty_hall_sim.py",
      story: "<strong>三門問題：</strong>3 扇門後有 1 個獎項與 2 個空門。你先選 1 扇，主持人打開另 1 扇空門並問是否換門——猜猜「換門」的勝率？",
      betQuestion: "設定你對「換門勝率」的預估值",
      defaultBet: 50,
      truthLabel: "換門模擬勝率",
      altLabel: "不換門模擬勝率",
      curiosity: "<strong>延伸實驗：</strong>把 <code>DOORS = 3</code> 改成 <code>100</code>（主持人開 98 扇空門）再跑一次，直覺立刻通透！",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 76" fill="none">
        <rect x="28" y="8" width="76" height="60" rx="10" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width="2"/>
        <text x="66" y="36" text-anchor="middle" fill="var(--blue)" font-size="13" font-weight="800">門 #1</text>
        <text x="66" y="54" text-anchor="middle" fill="var(--muted)" font-size="11">你的首選</text>
        <rect x="142" y="8" width="76" height="60" rx="10" fill="var(--danger-soft)" stroke="var(--danger)" stroke-dasharray="4 3" stroke-width="1.6"/>
        <text x="180" y="36" text-anchor="middle" fill="var(--danger)" font-size="13" font-weight="800">門 #2</text>
        <text x="180" y="54" text-anchor="middle" fill="var(--danger)" font-size="11">主持人開空門</text>
        <rect x="256" y="8" width="76" height="60" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="294" y="36" text-anchor="middle" fill="var(--accent)" font-size="13" font-weight="800">門 #3</text>
        <text x="294" y="54" text-anchor="middle" fill="var(--accent)" font-size="11">要換這扇嗎？</text>
      </svg>`,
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
print(f"模擬 {TRIALS} 局（{DOORS} 扇門）｜不換 {stay_rate}%｜換門 {switch_rate}%")
print(f"__SIM_RESULT__:{switch_rate}:{stay_rate}")`,
    },
    birthday: {
      filename: "birthday_problem_sim.py",
      story: "<strong>生日問題：</strong>一年 365 天，一間教室只有 <strong>23 位</strong>隨機成員，猜猜「至少兩人同一天生日」的機率？",
      betQuestion: "設定你對「23 人同日生日機率」的預估值",
      defaultBet: 15,
      truthLabel: "至少兩人同日生日",
      altLabel: "全員生日皆不同",
      curiosity: "<strong>延伸實驗：</strong>把 <code>PEOPLE = 23</code> 改成你們班上人數或 <code>50</code> 人看看機率衝多高！",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 76" fill="none">
        <rect x="20" y="14" width="320" height="48" rx="12" fill="var(--paper-alt)" stroke="var(--line)"/>
        <circle cx="64" cy="38" r="14" fill="var(--blue-soft)" stroke="var(--blue)"/><text x="64" y="42" text-anchor="middle" fill="var(--blue)" font-size="11" font-weight="800">23人</text>
        <text x="180" y="34" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="800">兩兩配對組合數 = 23 × 22 ÷ 2 = 253 對！</text>
        <text x="180" y="52" text-anchor="middle" fill="var(--muted)" font-size="11">不是 23 次機會，而是 253 對配對在比對同一天</text>
      </svg>`,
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
print(f"模擬 {TRIALS} 個 {PEOPLE} 人班級｜同日 {hit_rate}%｜皆不同 {miss_rate}%")
print(f"__SIM_RESULT__:{hit_rate}:{miss_rate}")`,
    },
    gacha: {
      filename: "sampling_probability_sim.py",
      story: "<strong>1% 抽樣問題：</strong>單次大獎機率 <strong>1%</strong>（無保底），連續抽 100 次，猜猜「100 次全部未中」的機率竟有幾％？",
      betQuestion: "設定你對「100 次全未中機率」的預估值",
      defaultBet: 10,
      truthLabel: "100 次皆未中機率",
      altLabel: "至少成功 1 次機率",
      curiosity: "<strong>延伸實驗：</strong>想有 90% 把握至少中 1 張要抽幾次？把 <code>PULLS = 100</code> 改為 <code>230</code> 試試！",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 76" fill="none">
        <rect x="20" y="16" width="320" height="44" rx="12" fill="var(--amber-soft)" stroke="var(--amber)"/>
        <text x="180" y="35" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="800">單次沒中 = 99%（0.99）→ 連抽 100 次沒中 = 0.99¹⁰⁰</text>
        <text x="180" y="52" text-anchor="middle" fill="var(--muted)" font-size="11">獨立事件的機率不會直接相加（1% × 100 ≠ 100%）</text>
      </svg>`,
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
print(f"__SIM_RESULT__:{miss_rate}:{hit_rate}")`,
    },
    coin: {
      filename: "coin_streak_sim.py",
      story: "<strong>連續 4 個正面有多常見？</strong>投擲一枚公平硬幣 <strong>10 次</strong>，猜猜序列中出現「連續 4 個正面（HHHH）」的機率有多高？",
      betQuestion: "設定你對「擲 10 次出現連續 4 正面」的預估值",
      defaultBet: 8,
      truthLabel: "出現連續 4 正面機率",
      altLabel: "未出現連續 4 正面",
      curiosity: "<strong>延伸實驗：</strong>把 <code>FLIPS = 10</code> 改成 <code>20</code> 次看看！隨機世界裡「看起來像連勝的長連段」其實超級常見！",
      svg: `<svg class="svg-diagram" viewBox="0 0 360 76" fill="none">
        <g font-size="12" font-weight="800" text-anchor="middle">
          <circle cx="45" cy="38" r="16" fill="var(--wash)" stroke="var(--line-strong)"/><text x="45" y="42" fill="var(--muted)">T</text>
          <circle cx="95" cy="38" r="16" fill="var(--blue)"/><text x="95" y="42" fill="#fff">H</text>
          <circle cx="145" cy="38" r="16" fill="var(--blue)"/><text x="145" y="42" fill="#fff">H</text>
          <circle cx="195" cy="38" r="16" fill="var(--blue)"/><text x="195" y="42" fill="#fff">H</text>
          <circle cx="245" cy="38" r="16" fill="var(--blue)"/><text x="245" y="42" fill="#fff">H</text>
          <circle cx="295" cy="38" r="16" fill="var(--wash)" stroke="var(--line-strong)"/><text x="295" y="42" fill="var(--muted)">T</text>
        </g>
        <text x="180" y="70" text-anchor="middle" fill="var(--muted)" font-size="11">隨機序列中出現連段（Streak）遠比直覺常見</text>
      </svg>`,
      code: `import random

TRIALS = 10000
FLIPS = 10
STREAK = "HHHH"

streak_hits = 0

for _ in range(TRIALS):
    seq = "".join(random.choice("HT") for _ in range(FLIPS))
    if STREAK in seq:
        streak_hits += 1

hit_rate = round(streak_hits / TRIALS * 100, 1)
miss_rate = round(100 - hit_rate, 1)
print(f"模擬 {TRIALS} 輪各擲 {FLIPS} 次｜出現 {STREAK}：{hit_rate}%｜未出現：{miss_rate}%")
print(f"__SIM_RESULT__:{hit_rate}:{miss_rate}")`,
    },
  };

  let activeParadox = "monty", betLocked = false;
  function loadParadox(key) {
    activeParadox = key; betLocked = false;
    const p = PARADOXES[key];
    document.getElementById("l2c-story").innerHTML = p.story;
    document.getElementById("l2c-bet-question").textContent = p.betQuestion;
    document.getElementById("l2c-svg-box").innerHTML = p.svg;
    const slider = document.getElementById("l2c-bet-slider");
    slider.value = p.defaultBet; slider.disabled = false;
    document.getElementById("l2c-bet-val").textContent = `${p.defaultBet}%`;
    const lockBtn = document.getElementById("l2c-lock-bet");
    lockBtn.disabled = false; lockBtn.textContent = "鎖定預估值並解鎖";
    document.getElementById("l2c-filename").textContent = p.filename;
    setEditorValue("l2c-code", p.code);
    document.getElementById("l2c-curiosity").innerHTML = p.curiosity;
    const runBtn = document.getElementById("l2c-run-btn");
    runBtn.disabled = true; runBtn.textContent = "請先鎖定預估值";
    document.getElementById("l2c-visual").innerHTML = '<p style="color:var(--muted);text-align:center;padding-top:34px;">鎖定預估值並執行後，此處顯示預估與 10,000 次模擬對照。</p>';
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
    lockBtn.disabled = true; lockBtn.textContent = `已鎖定：${document.getElementById("l2c-bet-slider").value}%`;
    const runBtn = document.getElementById("l2c-run-btn");
    runBtn.disabled = false; runBtn.textContent = "▶ 執行 10,000 次模擬";
  });
  document.getElementById("l2c-reset-code").addEventListener("click", () => {
    setEditorValue("l2c-code", PARADOXES[activeParadox].code);
    showToast("已還原預設程式");
  });
  document.getElementById("l2c-run-btn").addEventListener("click", async () => {
    if (!betLocked) return;
    const btn = document.getElementById("l2c-run-btn"), con = document.getElementById("l2c-console");
    btn.disabled = true; btn.textContent = "模擬中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("l2c-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyErrorHint(res.error); }
      else {
        const lines = res.stdout.trim().split("\n");
        let mainRate = null, altRate = null;
        const cleanLines = [];
        lines.forEach((line) => {
          if (line.startsWith("__SIM_RESULT__:")) {
            const parts = line.split(":");
            mainRate = parseFloat(parts[1]); altRate = parseFloat(parts[2]);
          } else cleanLines.push(line);
        });
        con.textContent = cleanLines.join("\n") || "> 執行完成";
        if (mainRate !== null && !Number.isNaN(mainRate)) {
          const p = PARADOXES[activeParadox], guess = Number(document.getElementById("l2c-bet-slider").value);
          const gap = Math.abs(mainRate - guess).toFixed(1);
          document.getElementById("l2c-visual").innerHTML = `
            <div class="bar-row"><div class="bar-row-head"><span>你的預估值</span><span>${guess}%</span></div><div class="bar-track"><div class="bar-fill guess" style="width:${Math.min(100, guess)}%"></div></div></div>
            <div class="bar-row"><div class="bar-row-head"><span>${p.truthLabel}</span><span>${mainRate}%</span></div><div class="bar-track"><div class="bar-fill truth" style="width:${Math.min(100, mainRate)}%"></div></div></div>
            <div class="bar-row"><div class="bar-row-head"><span>${p.altLabel}</span><span>${altRate}%</span></div><div class="bar-track"><div class="bar-fill alt" style="width:${Math.min(100, altRate)}%"></div></div></div>
            <div style="font-size:12.5px;font-weight:700;margin-top:6px;">預估與萬次模擬差距：${gap}%</div>`;
          progress.l2Sim = true; updateProgressUI();
        }
      }
    } catch (err) { con.classList.add("has-error"); con.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "▶ 重新執行 10,000 次模擬"; }
  });
  loadParadox("monty");

  // ==================== SLIDE 11: 4-POINT CODE REVIEW + LIVE BUG RUNNER ====================
  const COURT_TRAPS = [
    { title: "問題 #1｜缺少除數與合理上限檢查", body: "days_left = 0 直接 ZeroDivisionError；且輸入 1 天 22 小時仍照常輸出。" },
    { title: "問題 #2｜權重公式方向寫反", body: "(6 - diff)/10 使難度 5 只拿到 10%、難度 2 反而拿到 40%，且權重總和不等於 100%。" },
    { title: "問題 #3｜未防範空清單 len(subjects) == 0", body: "若使用者傳入空的科目清單 []，hours_per_day / 0 會直接導致程式當機。" },
    { title: "問題 #4｜缺乏超載警示機制", body: "明明 1 天讀不完 22 小時，程式仍回傳保證達成目標的訊息，沒有風險提醒。" },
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
      badge.textContent = `已標記 ${foundTraps.size} / 4 處`;
      badge.classList.toggle("success", foundTraps.size === 4);
      if (foundTraps.size === 4) { progress.l3Court = true; updateProgressUI(); showToast("4 處問題全部標記完成！"); }
    });
  });

  const BUGGY_PLANNER = `def make_plan(subjects, days_left, total_hours):
    hours_per_day = total_hours / days_left
    print(f"每日建議讀書：{hours_per_day} 小時")
    for name, diff in subjects:
        share = (6 - diff) / 10
        print(f"  - {name} (難度 {diff}): {round(hours_per_day * share, 1)} hr")
    avg_per_sub = hours_per_day / len(subjects)
    return "計畫已完成，依此執行即可達成目標。"`;

  async function runBuggyDemo(callLine) {
    const con = document.getElementById("court-console");
    con.classList.remove("has-error"); con.textContent = "執行中…";
    try {
      const res = await runPythonScript(`${BUGGY_PLANNER}\nsubjects = [("Math", 5), ("History", 2), ("Biology", 4)]\nprint(${callLine})`);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyErrorHint(res.error); }
      else con.textContent = res.stdout.trim();
    } catch (e) { con.classList.add("has-error"); con.textContent = e.message; }
  }
  document.getElementById("court-run-bug1").addEventListener("click", () => runBuggyDemo("make_plan(subjects, 1, 22)"));
  document.getElementById("court-run-bug2").addEventListener("click", () => runBuggyDemo("make_plan(subjects, 0, 22)"));

  // ==================== SLIDE 12 & 13: 3-DEF ARCHITECTURE & SANDBOX ====================
  const L3B_PRESETS = {
    study: {
      title: "考前讀書時間分配器",
      problem: "依剩餘天數與各科難度安排每日讀書時間，同時避免超過合理上限。",
      r1: "每日安排不超過合理時數上限", r2: "難度越高的科目分配越多時間", r3: "總時數不足時顯示超載提醒",
      input: "檢查天數 > 0、科目非空、每日上限 1～12 小時",
      core: "依各科難度正比分配每日時間並偵測超載",
      output: "輸出各科建議時數與視覺進度條，超載時顯示取捨提醒",
      code: `# === 考前讀書時間分配器 ===
def check_input(subjects, days_left, max_hours):
    if not subjects:
        return False, "科目清單不能是空的。"
    if days_left <= 0:
        return False, "剩餘天數必須大於 0。"
    if max_hours <= 0 or max_hours > 12:
        return False, "每日上限建議設於 1～12 小時。"
    return True, "OK"

def solve_core(subjects, days_left, total_hours, max_hours):
    daily_needed = total_hours / days_left
    overloaded = daily_needed > max_hours
    actual_daily = min(daily_needed, max_hours)
    total_w = sum(d for _, d in subjects)
    plan = [(name, d, round(actual_daily * (d / total_w), 1)) for name, d in subjects]
    return plan, actual_daily, overloaded

def format_result(plan, actual_daily, overloaded):
    print(f"每日建議投入：{round(actual_daily, 1)} 小時")
    if overloaded:
        print("提醒：剩餘時間不足，已套用上限，請優先保住高難度科目。")
    print("-" * 34)
    for name, diff, hrs in plan:
        print(f"- {name}（難度 {diff}）：{hrs} 小時  {'█' * max(1, int(hrs * 2))}")

subs = [("Math", 5), ("Biology", 4), ("History", 2)]
ok, msg = check_input(subs, days_left=2, max_hours=6)
if not ok:
    print("輸入攔截：", msg)
else:
    p, d, ov = solve_core(subs, 2, 20, 6)
    format_result(p, d, ov)`,
    },
    group: {
      title: "避雷分組工具",
      problem: "隨機分組時避開不可同組配對，並在無解時安全停止。",
      r1: "避雷配對不可同組", r2: "人數不合法時攔截", r3: "設最大嘗試次數防死當",
      input: "檢查總人數與每組人數至少 >= 2",
      core: "隨機洗牌並檢查避雷配對，最多重試 200 次",
      output: "印出各組名單與嘗試次數，無解時提示減少限制",
      code: `import random

def check_input(members, group_size):
    if len(members) < 2 or group_size < 2:
        return False, "成員與每組人數須至少 2 人。"
    return True, "OK"

def solve_core(members, group_size, avoid_pairs, max_tries=200):
    for attempt in range(1, max_tries + 1):
        arr = members[:]
        random.shuffle(arr)
        groups = [arr[i:i + group_size] for i in range(0, len(arr), group_size)]
        if not any(a in g and b in g for g in groups for a, b in avoid_pairs):
            return True, groups, attempt
    return False, [], max_tries

def format_result(ok, groups, tries):
    if not ok:
        print(f"嘗試 {tries} 次仍無解，請減少避雷限制。")
        return
    print(f"分組完成（共嘗試 {tries} 次）：")
    for i, g in enumerate(groups, 1):
        print(f"第 {i} 組：{', '.join(g)}")

members = ["Alex", "Bella", "Chloe", "Daniel", "Eva", "Frank"]
avoid = [("Alex", "Daniel"), ("Bella", "Eva")]
ok, msg = check_input(members, 3)
if not ok:
    print("攔截：", msg)
else:
    s, gs, t = solve_core(members, 3, avoid)
    format_result(s, gs, t)`,
    },
    text: {
      title: "英文文本詞頻統計",
      problem: "統計英文段落總字數、詞彙多樣性與高頻實詞。",
      r1: "排除常見虛字", r2: "準確計算多樣性", r3: "空白輸入安全攔截",
      input: "檢查輸入文字非空白",
      core: "清標點轉小寫並過濾虛字，排序取 Top 5",
      output: "輸出字數、詞彙多樣性與高頻實詞",
      code: `def check_input(text):
    if not text or not text.strip():
        return False, "請先輸入英文段落。"
    return True, "OK"

def solve_core(text):
    stop = {"the", "a", "an", "and", "to", "of", "in", "is", "it", "i", "you", "my", "on", "we"}
    clean = "".join(c if (c.isalpha() or c.isspace()) else " " for c in text.lower())
    words = clean.split()
    counts = {}
    for w in words:
        if w not in stop and len(w) > 2:
            counts[w] = counts.get(w, 0) + 1
    top5 = sorted(counts.items(), key=lambda x: x[1], reverse=True)[:5]
    div = round(len(set(words)) / len(words) * 100, 1) if words else 0
    return len(words), div, top5

def format_result(total, div, top5):
    print(f"總字數：{total} words｜詞彙多樣性：{div}%")
    for w, cnt in top5:
        print(f"  - {w}: {cnt} 次")

sample = "Midnight rain falls on the quiet street. Quiet thoughts turn into music and stories."
ok, msg = check_input(sample)
if not ok:
    print("攔截：", msg)
else:
    t, d, top = solve_core(sample)
    format_result(t, d, top)`,
    },
    custom: {
      title: "自訂實作專案", problem: "", r1: "", r2: "", r3: "",
      input: "需要攔截的不合理或邊界資料", core: "主要判斷、計算或迴圈步驟", output: "結果呈現與警示規則", code: "",
    },
  };

  function buildL3SkeletonText() {
    const title = document.getElementById("sn-project-title").value.trim() || "自訂實作專案";
    const prob = document.getElementById("rf-problem").value.trim() || "（問題定義）";
    const r1 = document.getElementById("rf-rule1").value.trim() || "條件 1";
    const r2 = document.getElementById("rf-rule2").value.trim() || "條件 2";
    const r3 = document.getElementById("rf-rule3").value.trim() || "條件 3";
    return `# === ${title} ===\n# 問題定義：${prob}\n# 驗收條件：1) ${r1}  2) ${r2}  3) ${r3}\n\ndef check_input(data):\n    if not data:\n        return False, "輸入不可為空。"\n    return True, "OK"\n\ndef solve_core(data):\n    return f"已處理：{data}"\n\ndef format_result(result):\n    print("輸出結果：", result)\n\nok, msg = check_input("範例輸入")\nif not ok:\n    print("攔截：", msg)\nelse:\n    format_result(solve_core("範例輸入"))`;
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
    setEditorValue("l3c-code", p.code || buildL3SkeletonText());
  }

  document.querySelectorAll("#l3b-presets .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#l3b-presets .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadL3Preset(btn.dataset.preset);
    });
  });
  document.getElementById("l3b-generate-btn").addEventListener("click", () => {
    const activeKey = document.querySelector("#l3b-presets .pill-btn.active")?.dataset.preset || "custom";
    if (activeKey === "custom") setEditorValue("l3c-code", buildL3SkeletonText());
    showToast("已帶入三函式程式碼，前往實作頁");
    goToSlide(13);
  });
  loadL3Preset("study");

  document.getElementById("l3c-clear-out").addEventListener("click", () => {
    document.getElementById("l3c-console").textContent = "> 輸出已清空";
  });
  document.getElementById("l3c-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l3c-run-btn"), con = document.getElementById("l3c-console");
    btn.disabled = true; btn.textContent = "執行中…"; con.classList.remove("has-error");
    try {
      const res = await runPythonScript(document.getElementById("l3c-code").value);
      if (res.error) { con.classList.add("has-error"); con.textContent = res.error + friendlyErrorHint(res.error); }
      else {
        con.textContent = res.stdout.trim() || "> 執行完成";
        const badge = document.getElementById("l3c-status-badge");
        badge.textContent = "✓ 執行成功"; badge.classList.add("success");
        progress.l3Build = true; updateProgressUI();
      }
    } catch (err) { con.classList.add("has-error"); con.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "▶ 執行程式"; }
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
  document.getElementById("l3c-copy-again").addEventListener("click", () => copyText(document.getElementById("l3c-prompt-text").textContent));

  // ==================== SLIDE 14: 4 VISUAL PYTHON LABS ====================
  const FUN_LABS = {
    art: {
      filename: "lab_generative_art.py",
      desc: "<strong>🎨 Lab 1｜幾何藝術生成器：</strong>透過短短幾行 <code>for</code> 迴圈與角度運算，讓 Python 計算線段座標並即時畫出幾何螺旋藝術！",
      challenge: "<strong>試試看：</strong>把 <code>TURN_ANGLE</code> 改成 <code>91</code>、<code>121</code>、<code>144</code> 或 <code>137.5</code>（黃金角！），每次按執行都會誕生完全不同的幾何圖騰！",
      presets: [
        { label: "星雲螺旋 (91°)", angle: 91, steps: 95, growth: 1.75 },
        { label: "六角萬花筒 (61°)", angle: 61, steps: 105, growth: 1.55 },
        { label: "五芒星 (145°)", angle: 145, steps: 85, growth: 1.9 },
      ],
      code: `import math, json

# 👇 改改這幾個數字，看幾何藝術怎麼瞬間變形！
STEPS = 95
TURN_ANGLE = 91       # 試試 61, 91, 121, 137.5, 145
STEP_GROWTH = 1.75
COLORS = ["#60a5fa", "#34d399", "#c084fc", "#fbbf24", "#f472b6"]

x, y = 200.0, 200.0
heading = 0.0
segments = []

for i in range(STEPS):
    length = 8 + i * STEP_GROWTH
    rad = math.radians(heading)
    nx = x + math.cos(rad) * length
    ny = y + math.sin(rad) * length
    color = COLORS[i % len(COLORS)]
    segments.append([round(x, 1), round(y, 1), round(nx, 1), round(ny, 1), color])
    x, y = nx, ny
    heading += TURN_ANGLE

print(f"已生成 {len(segments)} 條幾何線段（旋轉角 {TURN_ANGLE}°）")
print("__LAB_ART__" + json.dumps(segments))`,
    },
    pwd: {
      filename: "lab_password_analyzer.py",
      desc: "<strong>🔐 Lab 2｜密碼強度與破解時間分析：</strong>輸入任意測試密碼，用 Python 掃描字元種類並計算在每秒 100 億次猜測下需要多久被破解。",
      challenge: "<strong>試試看：</strong>把 <code>PASSWORD</code> 依序改成 <code>\"123456\"</code>、<code>\"apple2026\"</code>、<code>\"M@ngo!94#Sky\"</code>，觀察破解時間從毫秒飆升到數萬年！",
      presets: [],
      code: `import json

# 👇 換成任何你想測試的密碼（請勿使用真實個人密碼）
PASSWORD = "M@ngo!2026"

has_lower = any(c.islower() for c in PASSWORD)
has_upper = any(c.isupper() for c in PASSWORD)
has_digit = any(c.isdigit() for c in PASSWORD)
has_symbol = any(not c.isalnum() for c in PASSWORD)

charset = (26 if has_lower else 0) + (26 if has_upper else 0) + (10 if has_digit else 0) + (32 if has_symbol else 0)
combos = max(1, charset) ** len(PASSWORD)
seconds = combos / 10_000_000_000  # 每秒 100 億次暴力破解

score = min(100, len(PASSWORD) * 6 + (15 if has_upper else 0) + (15 if has_digit else 0) + (20 if has_symbol else 0))

if seconds < 1:
    crack_text = f"{seconds * 1000:.2f} 毫秒（極危險）"
elif seconds < 3600:
    crack_text = f"{seconds / 60:.1f} 分鐘"
elif seconds < 86400 * 365:
    crack_text = f"{seconds / 86400:.1f} 天"
else:
    crack_text = f"{seconds / (86400 * 365):,.1f} 年"

print(f"密碼長度：{len(PASSWORD)}｜字元池大小：{charset}")
print(f"總組合數：{combos:,}｜預估破解時間：{crack_text}")
print("__LAB_PWD__" + json.dumps({"pwd": PASSWORD, "len": len(PASSWORD), "charset": charset, "score": score, "crack": crack_text}, ensure_ascii=False))`,
    },
    music: {
      filename: "lab_music_matcher.py",
      desc: "<strong>🎵 Lab 3｜個人曲庫推薦引擎：</strong>在清單裡加入你喜歡的歌，調整目標心情座標 <code>(能量, 柔和度, 節奏)</code>，即時算出相似度排行榜！",
      challenge: "<strong>試試看：</strong>在 <code>songs</code> 清單新增 1～2 首你最常聽的歌，再改變 <code>my_mood</code> 座標看排名如何重洗！",
      presets: [],
      code: `import json

# 👇 調整此刻心情座標：(能量 0~100, 柔和度 0~100, 節奏 0~100)
my_mood = (35, 88, 45)

songs = [
    ("IU〈夜信〉", (28, 92, 42)),
    ("告五人〈披星戴月的想你〉", (54, 82, 62)),
    ("落日飛車〈My Jinji〉", (24, 76, 38)),
    ("周杰倫〈晴天〉", (72, 68, 76)),
    ("NewJeans〈Super Shy〉", (84, 54, 86)),
    ("YOASOBI〈Idol〉", (92, 28, 90)),
]

ranked = []
for name, (e, w, t) in songs:
    dist = ((my_mood[0]-e)**2 + (my_mood[1]-w)**2 + (my_mood[2]-t)**2) ** 0.5
    similarity = max(0, round(100 - dist * 0.65, 1))
    ranked.append({"name": name, "score": similarity, "dist": round(dist, 1)})

ranked.sort(key=lambda x: x["score"], reverse=True)
for i, item in enumerate(ranked[:4], 1):
    print(f"Top {i}: {item['name']} — 契合度 {item['score']}%（距離 {item['dist']}）")
print("__LAB_MUSIC__" + json.dumps(ranked, ensure_ascii=False))`,
    },
    chart: {
      filename: "lab_data_chart.py",
      desc: "<strong>📊 Lab 4｜個人數據長條圖產生器：</strong>編輯字典數據與篩選條件，由 Python 排序、算平均並即時繪製附平均參考線的視覺長條圖！",
      challenge: "<strong>試試看：</strong>改成你自己的「每週各科投入時數」或「最愛飲品評分」，調整 <code>SORT_DESC = True</code> 觀察圖表重排！",
      presets: [],
      code: `import json

# 👇 改成任何你想視覺化的數據（科目分數、花費、閱讀頁數…）
TITLE = "一週各日專注讀書分鐘數"
DATA = {
    "Mon": 75,
    "Tue": 90,
    "Wed": 60,
    "Thu": 110,
    "Fri": 50,
    "Sat": 140,
    "Sun": 120,
}
SORT_DESC = False  # 改成 True 試試由高到低排序！

items = list(DATA.items())
if SORT_DESC:
    items.sort(key=lambda x: x[1], reverse=True)

avg = round(sum(DATA.values()) / len(DATA), 1)
print(f"{TITLE}｜平均：{avg}｜最高：{max(DATA.values())}")
print("__LAB_CHART__" + json.dumps({"title": TITLE, "avg": avg, "items": items}, ensure_ascii=False))`,
    },
  };

  let activeFunLab = "art";

  function loadFunLab(key) {
    activeFunLab = key;
    const lab = FUN_LABS[key];
    document.getElementById("funlab-desc").innerHTML = lab.desc;
    document.getElementById("funlab-challenge").innerHTML = lab.challenge;
    document.getElementById("funlab-filename").textContent = lab.filename;
    setEditorValue("funlab-code", lab.code);
    document.getElementById("funlab-console").textContent = "> 按下「▶ 執行並更新視覺舞台」執行你的 Python 程式。";
    document.getElementById("funlab-visual").innerHTML = '<p style="color:var(--muted);">按下左側執行鍵，Python 演算出的即時視覺結果會呈現在這裡。</p>';

    const presetBar = document.getElementById("funlab-presets-bar");
    if (lab.presets && lab.presets.length) {
      presetBar.innerHTML = lab.presets
        .map((p, i) => `<button type="button" class="mini-btn" data-art-preset="${i}">${p.label}</button>`)
        .join(" ");
      presetBar.querySelectorAll("[data-art-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = lab.presets[Number(btn.dataset.artPreset)];
          let updated = document.getElementById("funlab-code").value;
          updated = updated.replace(/TURN_ANGLE\s*=\s*[\d.]+/, `TURN_ANGLE = ${p.angle}`);
          updated = updated.replace(/STEPS\s*=\s*\d+/, `STEPS = ${p.steps}`);
          updated = updated.replace(/STEP_GROWTH\s*=\s*[\d.]+/, `STEP_GROWTH = ${p.growth}`);
          setEditorValue("funlab-code", updated);
          document.getElementById("funlab-run-btn").click();
        });
      });
    } else {
      presetBar.innerHTML = "";
    }
  }

  document.querySelectorAll("#funlab-tabs .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#funlab-tabs .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadFunLab(btn.dataset.lab);
    });
  });
  document.getElementById("funlab-reset-btn").addEventListener("click", () => loadFunLab(activeFunLab));

  document.getElementById("funlab-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("funlab-run-btn"), con = document.getElementById("funlab-console");
    const stage = document.getElementById("funlab-visual");
    btn.disabled = true; btn.textContent = "演算中…"; con.classList.remove("has-error");

    try {
      const res = await runPythonScript(document.getElementById("funlab-code").value);
      if (res.error) {
        con.classList.add("has-error");
        con.textContent = res.error + friendlyErrorHint(res.error);
      } else {
        const lines = res.stdout.trim().split("\n");
        const clean = [];
        lines.forEach((line) => {
          if (line.startsWith("__LAB_ART__")) {
            const segs = JSON.parse(line.slice("__LAB_ART__".length));
            const svgLines = segs.map(([x1, y1, x2, y2, c]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`).join("");
            stage.innerHTML = `<svg class="lab-svg-canvas" viewBox="0 0 400 400">${svgLines}</svg><small style="color:var(--muted);">即時由 Python 座標運算繪製（共 ${segs.length} 條線段）</small>`;
          } else if (line.startsWith("__LAB_PWD__")) {
            const d = JSON.parse(line.slice("__LAB_PWD__".length));
            const col = d.score >= 75 ? "var(--accent)" : d.score >= 45 ? "var(--amber)" : "var(--danger)";
            stage.innerHTML = `
              <div style="width:100%;">
                <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:6px;">
                  <span>測試密碼：<code>${escapeHtml(d.pwd)}</code></span>
                  <span style="color:${col};">強度 ${d.score} / 100</span>
                </div>
                <div class="pwd-meter-track"><div class="pwd-meter-fill" style="width:${d.score}%;background:${col};"></div></div>
              </div>
              <div class="lab-stat-grid">
                <div class="lab-stat"><span>密碼長度</span><strong>${d.len} 碼</strong></div>
                <div class="lab-stat"><span>字元種類池</span><strong>${d.charset} 種字元</strong></div>
                <div class="lab-stat" style="grid-column:1/-1;"><span>每秒 100 億次暴力破解預估時間</span><strong style="color:${col};">${escapeHtml(d.crack)}</strong></div>
              </div>`;
          } else if (line.startsWith("__LAB_MUSIC__")) {
            const items = JSON.parse(line.slice("__LAB_MUSIC__".length));
            stage.innerHTML = `<div style="width:100%;">${items.map((it, i) => `
              <div class="bar-row">
                <div class="bar-row-head"><span>#${i + 1} ${escapeHtml(it.name)}</span><span>${it.score}%</span></div>
                <div class="bar-track"><div class="bar-fill ${i === 0 ? "alt" : "truth"}" style="width:${it.score}%"></div></div>
              </div>`).join("")}</div>`;
          } else if (line.startsWith("__LAB_CHART__")) {
            const d = JSON.parse(line.slice("__LAB_CHART__".length));
            const maxVal = Math.max(1, ...d.items.map((x) => x[1]));
            const n = d.items.length;
            const colW = 360 / Math.max(1, n);
            const avgY = 180 - (d.avg / maxVal) * 140;
            const bars = d.items.map(([lbl, val], i) => {
              const h = (val / maxVal) * 140;
              const x = 35 + i * colW + colW * 0.16;
              const w = Math.max(12, colW * 0.68);
              const y = 180 - h;
              return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${val >= d.avg ? "var(--blue)" : "var(--line-strong)"}"/>
                <text x="${x + w / 2}" y="${y - 5}" text-anchor="middle" fill="var(--ink)" font-size="10.5" font-weight="700">${val}</text>
                <text x="${x + w / 2}" y="198" text-anchor="middle" fill="var(--muted)" font-size="10.5">${escapeHtml(lbl)}</text>`;
            }).join("");
            stage.innerHTML = `
              <strong style="font-size:14px;">${escapeHtml(d.title)}（平均：${d.avg}）</strong>
              <svg class="svg-diagram" viewBox="0 0 420 212" fill="none">
                <line x1="25" y1="180" x2="405" y2="180" stroke="var(--line-strong)" stroke-width="1.5"/>
                ${bars}
                <line x1="25" y1="${avgY}" x2="405" y2="${avgY}" stroke="var(--amber)" stroke-dasharray="5 4" stroke-width="1.8"/>
              </svg>`;
          } else {
            clean.push(line);
          }
        });
        con.textContent = clean.join("\n") || "> 執行完成";
      }
    } catch (err) { con.classList.add("has-error"); con.textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "▶ 執行並更新視覺舞台"; }
  });
  loadFunLab("art");

  // ==================== SLIDE 15: 4 QUESTIONS & 8 TEST CARDS ====================
  const ATTACK_CARDS = [
    { num: "CARD #01", title: "大小寫與空白字元", attack: '輸入 "  VIP  " 或 "  ReLaX  "。', question: "比對字串前該如何統一格式？" },
    { num: "CARD #02", title: "負數數值輸入", attack: "金額、天數或人數輸入 -500 或 -3。", question: "第一道輸入檢查應放哪？" },
    { num: "CARD #03", title: "折抵下限保護", attack: "50 元折抵 100 元後變為 -50 元。", question: "如何確保折後不低於 0？" },
    { num: "CARD #04", title: "等號邊界值", attack: "輸入剛好等於門檻的值（1000 / 2000）。", question: "含邊界時應用 > 還是 >=？" },
    { num: "CARD #05", title: "條件判斷順序", attack: "寬鬆門檻寫在嚴格門檻之前。", question: "if / elif 順序會造成什麼偏差？" },
    { num: "CARD #06", title: "全異常清單邊界", attack: "清單內全部都是 <= 0 的無效值。", question: "算平均時如何避開除以零？" },
    { num: "CARD #07", title: "合理上限與警示", attack: "輸入 1 天內完成 22 小時的工作量。", question: "系統如何對超載提出警示？" },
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
  cardsGrid.querySelectorAll(".test-deck-card").forEach((el) => el.addEventListener("click", () => el.classList.toggle("active")));

  document.getElementById("btn-draw-card").addEventListener("click", () => {
    const pick = ATTACK_CARDS[Math.floor(Math.random() * ATTACK_CARDS.length)];
    const spot = document.getElementById("drawn-spotlight");
    spot.hidden = false;
    spot.innerHTML = `<div style="font-size:12px;font-weight:800;color:var(--blue);margin-bottom:4px;">抽中邊界測試卡 · ${pick.num}</div><h4 style="font-size:17px;margin-bottom:4px;">${pick.title}</h4><p style="margin-bottom:4px;"><strong>測試情境：</strong>${pick.attack}</p><p><strong>檢查提問：</strong>${pick.question}</p>`;
    showToast(`抽中：${pick.title}`);
  });

  let savedSoul = {};
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) savedSoul = JSON.parse(raw); } catch (_) {}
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
    const summary = `【三堂課學習紀錄摘要】（互動實作進度：${doneCount} / 6）\n\n1. AI 都能寫程式後，人類的角色：\n   • 課前：${savedSoul.q1_before || "（未填寫）"}\n   • 課後：${savedSoul.q1_after || "（未填寫）"}\n\n2. 學程式主要在訓練什麼能力：\n   • 課前：${savedSoul.q2_before || "（未填寫）"}\n   • 課後：${savedSoul.q2_after || "（未填寫）"}\n\n3. 看懂與撰寫程式碼的價值：\n   • 課前：${savedSoul.q3_before || "（未填寫）"}\n   • 課後：${savedSoul.q3_after || "（未填寫）"}\n\n4. 為什麼仍需要持續建立基礎能力：\n   • 課前：${savedSoul.q4_before || "（未填寫）"}\n   • 課後：${savedSoul.q4_after || "（未填寫）"}`;
    document.getElementById("parent-summary-text").textContent = summary;
    document.getElementById("parent-summary-box").hidden = false;
    copyText(summary);
  });
  document.getElementById("btn-copy-summary-again").addEventListener("click", () => copyText(document.getElementById("parent-summary-text").textContent));
  document.getElementById("btn-print-all").addEventListener("click", () => window.print());

  function escapeHtml(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  updateProgressUI();
  goToSlide(0);
})();
