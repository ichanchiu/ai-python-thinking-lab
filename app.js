(function () {
  "use strict";

  const STORAGE_KEY = "telearn-thinking-lab-v2";
  let pyodideInstance = null;
  let pyodideLoadingPromise = null;

  // ==================== PROGRESS STATE ====================
  const progress = {
    l1Primm: false,
    l1Bug: false,
    l2Audit: false,
    l2Sim: false,
    l3Court: false,
    l3Build: false,
  };

  function updateProgressUI() {
    const doneCount = Object.values(progress).filter(Boolean).length;
    document.getElementById("progress-count").textContent = `${doneCount} / 6`;

    const map = [
      ["goal-l1-primm", progress.l1Primm, "破完 3 題基礎 PRIMM 預測鎖"],
      ["goal-l1-bug", progress.l1Bug, "修完 AI 折扣收銀機（5/5 查帳正確）"],
      ["goal-l2-audit", progress.l2Audit, "手寫完成 20 筆帳目異常抓蟲器（4/4）"],
      ["goal-l2-sim", progress.l2Sim, "跑完至少 1 個萬次直覺打臉實驗"],
      ["goal-l3-court", progress.l3Court, "AI 裁判室抓出 3 大地雷"],
      ["goal-l3-build", progress.l3Build, "跑通並驗收自己的原創三函式系統"],
    ];
    map.forEach(([id, isDone, label]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle("done", isDone);
      el.textContent = `${isDone ? "✓" : "○"} ${label}`;
    });
  }

  // ==================== TOAST & CLIPBOARD ====================
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast("已複製到剪貼簿！"),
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
    try {
      document.execCommand("copy");
      showToast("已複製到剪貼簿！");
    } catch (_) {
      showToast("請手動選取文字複製");
    }
    document.body.removeChild(ta);
  }

  // ==================== NAV & TEACHER MODE ====================
  function switchTab(tabName) {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${tabName}`);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-go-tab]").forEach((el) => {
    el.addEventListener("click", () => switchTab(el.dataset.goTab));
  });

  const teacherToggle = document.getElementById("teacher-mode-toggle");
  teacherToggle.addEventListener("change", () => {
    document.body.classList.toggle("teacher-mode", teacherToggle.checked);
    showToast(teacherToggle.checked ? "已開啟：教師引導模式" : "已切換：純學生專注模式");
  });

  document.querySelectorAll("textarea.code-input").forEach((ta) => {
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        ta.value = ta.value.substring(0, start) + "    " + ta.value.substring(end);
        ta.selectionStart = ta.selectionEnd = start + 4;
      }
    });
  });

  // ==================== HOME: MULTIPLIER & CMU CARDS ====================
  const multBase = document.getElementById("mult-base");
  const multAi = document.getElementById("mult-ai");

  function updateMultiplier() {
    const b = Number(multBase.value);
    const a = Number(multAi.value);
    const score = b * a;
    document.getElementById("mult-base-val").textContent = String(b);
    document.getElementById("mult-ai-val").textContent = String(a);
    document.getElementById("mult-score-pill").textContent = `創造力指數：${score}`;

    let msg = "";
    if (b === 0) {
      msg = `⚠️ <strong>0 × ${a} ＝ 0（人肉轉傳機危機）</strong>：不管 AI 強到 ${a} 倍還是 100 倍，只要自己沒有基礎判斷力、完全不思考，你就只是一個隨時能被跳過的中間轉傳機！`;
    } else if (b <= 3) {
      msg = `🌱 <strong>起步探索者（${b} × ${a} ＝ ${score}）</strong>：已經會跟 AI 聊天，但一旦 AI 埋下「沉默的 Bug」或算錯帳，還很難第一時間看出破綻。把 Python 基礎打穩就能立刻拉開差距！`;
    } else if (b <= 7) {
      msg = `⚡ <strong>看得懂的 AI 審查官（${b} × ${a} ＝ ${score}）</strong>：這就是這 3 堂課的目標區！你懂基礎邏輯、抓得出 AI 偷算錯的地方、還能用短程式驗證直覺，AI 正式變成你的外掛放大器！`;
    } else {
      msg = `🚀 <strong>AI 時代架構師（${b} × ${a} ＝ ${score}）</strong>：能自己發現真問題、訂下裁判標準（Reward Function）、切分模組指揮 AI！這就是為什麼 AI 越強，你越要不斷拉高自己的「基數」！`;
    }
    document.getElementById("mult-verdict").innerHTML = msg;
  }
  multBase.addEventListener("input", updateMultiplier);
  multAi.addEventListener("input", updateMultiplier);
  updateMultiplier();

  const CMU_LINKS = [
    "👉 對應第 1～2 堂「神聖手寫區」：先不靠 AI，自己手寫核心條件與迴圈，練出大腦的邏輯肌力！",
    "👉 對應第 1 堂「AI 折扣收銀機」：親眼抓包沒報紅字、卻害店家虧錢的 4 個沉默 Bug！",
    "👉 對應第 3 堂「Problem Finding」：先找到只有你真正在乎的真實痛點，絕不當照貼轉傳機！",
    "👉 對應第 3 堂「Reward Function」：寫程式前先定下 3 條你的裁判標準，由你替結果拍板負責！",
  ];
  document.querySelectorAll("#cmu-cards .cmu-card").forEach((card) => {
    card.addEventListener("click", () => {
      const idx = Number(card.dataset.cmu);
      showToast(CMU_LINKS[idx]);
    });
  });

  // ==================== PYODIDE ENGINE ====================
  function setPyodideStatus(state, text) {
    document.getElementById("pyodide-led").className = `status-led ${state}`;
    document.getElementById("pyodide-status-text").textContent = text;
  }

  async function ensurePyodide() {
    if (pyodideInstance) return pyodideInstance;
    if (pyodideLoadingPromise) return pyodideLoadingPromise;

    setPyodideStatus("loading", "啟動 Python 中…");
    if (typeof window.loadPyodide !== "function") {
      setPyodideStatus("error", "Pyodide 載入失敗");
      throw new Error("無法載入 Pyodide（請確認網路連線或透過本機伺服器開啟）。");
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
    if (s.includes("SyntaxError")) {
      return "\n🔎 偵探線索（SyntaxError）：檢查看看是不是少了冒號 :、引號沒成對，或括號沒關好？";
    }
    if (s.includes("IndentationError")) {
      return "\n🔎 偵探線索（IndentationError）：Python 靠縮排看階層！檢查 if / for / def 底下的空格是否對齊（建議 4 格）。";
    }
    if (s.includes("NameError")) {
      return "\n🔎 偵探線索（NameError）：變數名稱拼錯或大小寫不同，或者忘了先定義！";
    }
    if (s.includes("TypeError")) {
      return "\n🔎 偵探線索（TypeError）：不同型態混在一起運算了（例如文字直接減數字）。";
    }
    if (s.includes("ZeroDivisionError")) {
      return "\n🔎 偵探線索（ZeroDivisionError）：程式試圖除以 0 了，這就是該加防呆檢查的邊界！";
    }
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

  // ==================== LESSON 1A: TRANSFER MACHINE VS THINKER ====================
  const L1A_SCENARIOS = {
    discount: {
      vaguePrompt: "「幫我寫一支週年慶折扣結帳程式，滿額打折、VIP 折 100，謝謝！」（拿來沒看懂直接上線）",
      vagueReply:
        "🤖 人肉轉傳機的災難：<br>AI 3 秒就吐出「完全不報紅字」的程式！但裡面偷偷把滿 2000 寫在滿 4000 前面、買 50 元扣 100 變負數倒貼錢——沒學基礎的人直接上線，一天就賠光！",
      clearPrompt:
        "先看懂商業規則與邊界（滿額順序、大小寫清理、最低 0 元、>= 1000 免運），親自寫出或逐行審查程式碼，並用 5 組極端顧客測試驗收！",
      clearReply:
        "✅ 看得懂程式碼的威力：<br>即使以後讓 AI 幫忙生成草稿，你一眼就能抓出「沉默的 Bug」並為結果負責——這就是 Daphne Ippolito 說的不可替代性！",
    },
    report: {
      vaguePrompt: "「幫我寫一份關於 AI 對青少年影響的英文報告，1000 字。」（直接複製交差）",
      vagueReply:
        "🤖 人肉轉傳機的風險：<br>全班如果都這樣問，交出去全是罐頭語氣、還可能藏了 AI 編造的假引用！老師一眼看穿，自己什麼思考肌肉都沒練到。",
      clearPrompt:
        "自己先定義獨特觀察切角（Problem Finding），請 AI 條列正反論點與檢索關鍵字、禁止編造出處，再用 Python 驗證公開真實數據，最後由自己寫出主張！",
      clearReply:
        "✅ 成為提問者與裁判：<br>AI 當你的研究助教，但問題是你發掘的、數據是你查核的、觀點是你負責的——這才叫真正善用 AI！",
    },
    plan: {
      vaguePrompt: "「幫我排考前讀書計畫，我要考 3 科。」（沒給睡眠與真實難度）",
      vagueReply:
        "🤖 沒定義 Reward Function 的後果：<br>AI 很熱情排出一份「每天讀 18 小時、最難科目排最少」的紙上談兵計畫，根本無法執行！",
      clearPrompt:
        "自己先立 3 條裁判標準（每天上限 6 小時、越難比重越高、讀不完要誠實警示取捨），再拆成清楚規格與 AI 協作！",
      clearReply:
        "✅ 人類是最終的 Reward Function：<br>只有活生生的人才知道什麼叫健康、公平、值得做。這正是 AI 永遠無法替你決定的核心價值。",
    },
  };

  function renderL1A(key) {
    const d = L1A_SCENARIOS[key];
    document.getElementById("l1a-compare-box").innerHTML = `
      <div class="compare-col vague">
        <span class="compare-badge">❌ 人肉轉傳機模式（無腦貼進、無腦交出）</span>
        <div class="speech-bubble">${d.vaguePrompt}</div>
        <div class="robot-reply">${d.vagueReply}</div>
      </div>
      <div class="compare-col clear">
        <span class="compare-badge">✅ AI 時代思考者模式（懂基礎、設標準、能驗收）</span>
        <div class="speech-bubble">${d.clearPrompt}</div>
        <div class="robot-reply">${d.clearReply}</div>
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

  // ==================== LESSON 1B: PRIMM ====================
  const PRIMM_PUZZLES = [
    {
      title: "基礎測驗 1｜為什麼 \"100\" + \"200\" 不是 300？",
      code: `price_a = "100"\nprice_b = "200"\nprint(price_a + price_b)\nprint(int(price_a) + int(price_b))`,
      options: ["兩行都會印出 300", "第一行 100200，第二行 300", "第一行會直接報錯"],
      correctIdx: 1,
      insight:
        "加了雙引號就是文字字串（str），文字相加會變成「拼起來」的 100200！必須用 int() 或 float() 轉成數字才能正確算帳。",
    },
    {
      title: "基礎測驗 2｜買了 4,500 元，為什麼只拿到 8 折？",
      code: `amount = 4500\nif amount >= 2000:\n    print("獲得 8 折！")\nelif amount >= 4000:\n    print("獲得超級 7 折！")`,
      options: ["只會印出「獲得 8 折！」", "會印出「獲得超級 7 折！」", "兩行都會印出來"],
      correctIdx: 0,
      insight:
        "這就是等等 AI 收銀機裡的第一個沉默 Bug！if / elif 從上往下『先搶先贏』，4500 一碰到 >= 2000 就成立離開了，根本走不到下面的 7 折！越嚴格的高門檻要放最上面！",
    },
    {
      title: "基礎測驗 3｜壓線 1,000 元與「幽靈空白」大考驗",
      code: `price = 1000\nmember = "  VIP "\nprint("寫 > 1000 免運嗎？", price > 1000)\nprint("寫 >= 1000 免運嗎？", price >= 1000)\nprint("清理後是 vip 嗎？", member.strip().lower() == "vip")`,
      options: ["False, True, True", "True, True, False", "False, True, False"],
      correctIdx: 0,
      insight:
        "差一個等號（> vs >=）就會害剛好買滿 1000 元的客人被多收運費！而 .strip().lower() 能同時清掉前後空白與大小寫差異。",
    },
  ];

  let activePrimm = 0;
  const primmState = PRIMM_PUZZLES.map(() => ({ selected: null, solved: false, output: "" }));

  function renderPrimm() {
    const p = PRIMM_PUZZLES[activePrimm];
    const st = primmState[activePrimm];

    document.querySelectorAll("#primm-tabs .primm-tab").forEach((t, idx) => {
      t.classList.toggle("active", idx === activePrimm);
      t.classList.toggle("solved", primmState[idx].solved);
    });

    const solvedCount = primmState.filter((x) => x.solved).length;
    const badge = document.getElementById("primm-progress-badge");
    badge.textContent = `已破解 ${solvedCount} / 3`;
    badge.classList.toggle("success", solvedCount === 3);
    if (solvedCount === 3 && !progress.l1Primm) {
      progress.l1Primm = true;
      updateProgressUI();
    }

    const optsHtml = p.options
      .map(
        (opt, i) => `
      <button type="button" class="primm-option ${st.selected === i ? "selected" : ""}" data-opt="${i}">
        ${String.fromCharCode(65 + i)}. ${opt}
      </button>`
      )
      .join("");

    let resultHtml = "";
    if (st.solved) {
      const hit = st.selected === p.correctIdx;
      resultHtml = `
        <div class="primm-result ${hit ? "correct" : "surprise"}">
          <strong>${hit ? "🎯 預測命中！基礎超穩！" : "⚡ 哇，被死腦筋電腦反轉了！"}</strong>
          <div style="margin:6px 0;font-family:'JetBrains Mono',monospace;">實際 Python 輸出：<br><code>${escapeHtml(st.output.trim()).replace(/\n/g, "<br>")}</code></div>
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
          <strong>步驟 1：先不要跑！猜猜按下執行會印出什麼？</strong>
          <div class="primm-options">${optsHtml}</div>
          <button type="button" class="btn btn-l1" id="primm-run-btn" ${st.selected === null ? "disabled" : ""}>
            ${st.selected === null ? "🔒 請先選一個預測答案解鎖" : "▶ 執行 Python 驗證真相！"}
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
      runBtn.textContent = "⏳ Python 驗證中…";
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

  document.querySelectorAll("#primm-tabs .primm-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      activePrimm = Number(btn.dataset.primm);
      renderPrimm();
    });
  });
  renderPrimm();

  // ==================== LESSON 1C: SILENT BUG DISCOUNT CASHIER ====================
  const L1C_INITIAL_CODE = document.getElementById("l1c-code").value;
  const L1C_SOLUTION_CODE = `def calculate_price(amount, member_level):
    # 防線 1：擋住負數金額
    if amount < 0:
        return "金額錯誤：不能輸入負數喔！"

    # 防線 2：高門檻放上面，避免 4000 被 2000 搶走
    if amount >= 4000:
        price = amount * 0.7
    elif amount >= 2000:
        price = amount * 0.8
    else:
        price = amount

    # 防線 3：清空白轉小寫辨識 VIP，且折後最低鎖在 0 元（絕不倒貼！）
    if str(member_level).strip().lower() == "vip":
        price = price - 100
        if price < 0:
            price = 0

    # 防線 4：折後滿 1000（含 1000）免運
    if price >= 1000:
        shipping = 0
    else:
        shipping = 80

    return int(price + shipping)
`;

  const L1C_CUSTOMERS = [
    { name: "顧客 #1｜一般大額客", call: 'calculate_price(2500, "normal")', expected: "2000 元", hint: "2500 × 0.8 = 2000（滿千免運）" },
    { name: "顧客 #2｜頂級大戶（順序地雷！）", call: 'calculate_price(4000, "normal")', expected: "2800 元", hint: "應滿 4000 打 7 折 = 2800（免運）" },
    { name: "顧客 #3｜手滑 VIP ＋ 壓線免運！", call: 'calculate_price(1100, "  VIP  ")', expected: "1000 元", hint: "1100 - 100 = 1000（剛好 >= 1000 免運！）" },
    { name: "顧客 #4｜小物 VIP（防倒貼地雷！）", call: 'calculate_price(50, "vip")', expected: "80 元", hint: "50 - 100 應鎖在 0 元 + 運費 80 = 80" },
    { name: "顧客 #5｜負數亂入客", call: 'calculate_price(-300, "normal")', expected: "錯誤提醒字串", hint: "金額 < 0 不可結帳，應回傳提醒文字" },
  ];

  function renderAuditCards1C(results) {
    document.getElementById("l1c-audit-cards").innerHTML = L1C_CUSTOMERS.map((c, i) => {
      const r = results ? results[i] : null;
      const cls = r ? (r.pass ? "pass" : "fail") : "";
      const tag = r ? (r.pass ? '<span class="status-tag pass">✓ 帳目正確</span>' : '<span class="status-tag fail">🚨 算錯錢！</span>') : '<span class="status-tag wait">待查帳</span>';
      const detail = r
        ? `<div class="fuzz-out"><strong>預期：</strong>${c.expected} ｜ <strong>你的程式算出：</strong><code>${escapeHtml(r.actual)}</code><br>${escapeHtml(r.msg)}</div>`
        : `<div class="fuzz-out">應收：${c.expected}（${c.hint}）</div>`;
      return `
        <div class="fuzz-card ${cls}">
          <div class="fuzz-card-top"><strong>${c.name}</strong>${tag}</div>
          <span class="fuzz-input-pill">${c.call}</span>
          ${detail}
        </div>
      `;
    }).join("");
  }
  renderAuditCards1C(null);

  document.getElementById("l1c-reset").addEventListener("click", () => {
    document.getElementById("l1c-code").value = L1C_INITIAL_CODE;
    renderAuditCards1C(null);
    document.getElementById("cashier-score-badge").textContent = "查帳通過 0 / 5 位顧客";
    document.getElementById("cashier-score-badge").classList.remove("success");
    showToast("已還原為藏了 4 個沉默 Bug 的 AI 原版");
  });

  document.getElementById("l1c-solution").addEventListener("click", () => {
    document.getElementById("l1c-code").value = L1C_SOLUTION_CODE;
    showToast("已載入教師參考修補版");
  });

  document.getElementById("l1c-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l1c-run-btn");
    const consoleEl = document.getElementById("l1c-console");
    btn.disabled = true;
    btn.textContent = "⏳ 正在核對 5 位顧客帳單…";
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

def _num_eq(r, target):
    return r["ok"] and isinstance(r["val"], (int, float)) and abs(r["val"] - target) < 1e-6

c1 = _call(2500, "normal")
c2 = _call(4000, "normal")
c3 = _call(1100, "  VIP  ")
c4 = _call(50, "vip")
c5 = _call(-300, "normal")

p1 = _num_eq(c1, 2000)
p2 = _num_eq(c2, 2800)
p3 = _num_eq(c3, 1000)
p4 = _num_eq(c4, 80)
p5 = c5["ok"] and isinstance(c5["val"], str) and len(c5["val"].strip()) > 0

res = [
    {"pass": p1, "actual": c1["repr"], "msg": "一般大額客結帳正確！" if p1 else "2500 打 8 折應為 2000（免運）。"},
    {"pass": p2, "actual": c2["repr"], "msg": "滿 4000 正確拿到 7 折！" if p2 else "抓到了！4000 被上面的 >= 2000 搶先攔截，錯算成 8 折！"},
    {"pass": p3, "actual": c3["repr"], "msg": "VIP 辨識＋壓線 1000 免運雙雙過關！" if p3 else "抓到了！檢查 .strip().lower() 以及免運門檻是不是寫成 > 1000（應為 >= 1000）！"},
    {"pass": p4, "actual": c4["repr"], "msg": "成功防止商品變負數倒貼錢！" if p4 else "抓到了！50 - 100 變負數倒貼給客人了，折後金額最低應鎖在 0！"},
    {"pass": p5, "actual": c5["repr"], "msg": "成功攔截負數金額！" if p5 else "抓到了！沒檢查 amount < 0，收銀機竟然退錢給輸入負數的人！"},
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
        badge.textContent = `查帳通過 ${passed} / 5 位顧客`;
        badge.classList.toggle("success", passed === 5);

        if (passed === 5) {
          progress.l1Bug = true;
          updateProgressUI();
          showToast("🎉 5 / 5 帳目全對！你親手消滅了 AI 埋下的全部沉默 Bug！");
          consoleEl.textContent = "🎉 太神了！這支收銀機現在完全零漏洞——這就是「看得懂基礎程式」帶來的掌控力！";
        } else {
          consoleEl.textContent = `🚨 查帳警報：目前只有 ${passed} / 5 位顧客算對！明明沒有紅字報錯，AI 卻偷偷在紅燈處算錯錢了——看看右側線索逐一修補！`;
        }
      }
    } catch (err) {
      consoleEl.classList.add("has-error");
      consoleEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "🧾 執行 5 位顧客查帳驗收！";
    }
  });

  document.getElementById("l1c-prompt-btn").addEventListener("click", () => {
    const code = document.getElementById("l1c-code").value.trim();
    const txt = `我是一位正在學 Python 基礎與邏輯審查的高中生。下面是我親手修補好的折扣結帳函式：

\`\`\`python
${code}
\`\`\`

請「不要」直接幫我改寫程式碼！
請扮演一位極度挑剔的資深品管員，提出 3 個這段程式可能還沒想到的現實商業邊界情境（例如 0 元、非數字輸入、小數點四捨五入等），用提問引導我自己思考！`;
    document.getElementById("l1c-prompt-text").textContent = txt;
    document.getElementById("l1c-prompt-box").hidden = false;
    copyText(txt);
  });
  document.getElementById("l1c-copy-again").addEventListener("click", () => {
    copyText(document.getElementById("l1c-prompt-text").textContent);
  });

  // ==================== HINT LADDERS ====================
  const HINT_CONTENT = {
    l1c: {
      1: "🤔 檢查這 4 處：\n1. amount < 0 要在最前面攔截嗎？\n2. >= 4000 跟 >= 2000 誰該放上面？\n3. \"  VIP  \" 怎麼讓電腦認得是 \"vip\"？折 100 後變負數怎麼鎖回 0？\n4. 剛好 1000 元免運，是 > 1000 還是 >= 1000？",
      2: "🧭 修改路線：\n• 最上面加 if amount < 0: return \"金額錯誤\"\n• 把 if amount >= 4000: 移到 elif amount >= 2000: 前面\n• VIP 改用 str(member_level).strip().lower() == \"vip\"，減 100 後加 if price < 0: price = 0\n• 運費判斷改 if price >= 1000:",
      3: '🧱 語法積木參考：\nif amount < 0:\n    return "金額錯誤"\nif str(member_level).strip().lower() == "vip":\n    price = price - 100\n    if price < 0:\n        price = 0',
    },
    l2b: {
      1: "🤔 在 for x in records: 裡，每一筆 x 進來第一件事要檢查什麼？如果是 <= 0 的髒資料，可以加到 total 裡嗎？",
      2: "🧭 迴圈內 4 步驟：\n1. if x <= 0: 把 invalid_count 加 1，然後用 else（或 continue）跳過後面計算；\n2. 合法的話：total += x；\n3. if x >= 500: big_items.append(x)；\n4. if x > max_cost: max_cost = x",
      3: "🧱 語法積木參考：\nfor x in records:\n    if x <= 0:\n        invalid_count += 1\n    else:\n        total += x\n        if x >= 500:\n            big_items.append(x)\n        if x > max_cost:\n            max_cost = x",
    },
  };

  document.querySelectorAll(".hint-ladder").forEach((ladder) => {
    const key = ladder.dataset.ladder;
    const box = document.getElementById(`${key}-hint-box`);
    ladder.querySelectorAll(".hint-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const step = btn.dataset.hintStep;
        const already = btn.classList.contains("active");
        ladder.querySelectorAll(".hint-btn").forEach((b) => b.classList.remove("active"));
        if (already) {
          box.hidden = true;
        } else {
          btn.classList.add("active");
          box.textContent = HINT_CONTENT[key][step];
          box.hidden = false;
        }
      });
    });
  });

  // ==================== LESSON 2A: VISUAL LOOP STEPPER ====================
  const DEMO_ITEMS = [320, -150, 680, 120, 950];
  let stepIdx = -1;
  let stTotal = 0;
  let stInvalid = 0;
  let stBig = [];
  let stMax = 0;

  function renderStepper(explainMsg) {
    document.getElementById("stepper-list").innerHTML = DEMO_ITEMS.map((v, i) => {
      let cls = "";
      if (i === stepIdx) cls = v <= 0 ? "active bad" : "active";
      else if (i < stepIdx) cls = "done";
      return `<div class="step-item ${cls}"><span>records[${i}]</span><strong>${v}</strong></div>`;
    }).join("");

    document.getElementById("sv-x").textContent = stepIdx >= 0 && stepIdx < DEMO_ITEMS.length ? String(DEMO_ITEMS[stepIdx]) : "-";
    document.getElementById("sv-total").textContent = String(stTotal);
    document.getElementById("sv-invalid").textContent = String(stInvalid);
    document.getElementById("sv-big").textContent = `[${stBig.join(", ")}]`;
    document.getElementById("sv-max").textContent = String(stMax);
    document.getElementById("stepper-explain").textContent = explainMsg;
  }

  function resetStepper() {
    stepIdx = -1;
    stTotal = 0;
    stInvalid = 0;
    stBig = [];
    stMax = 0;
    document.getElementById("stepper-next").disabled = false;
    renderStepper("按下「▶ 執行下一步」，跟著電腦逐格掃描這 5 筆花費清單！");
  }

  document.getElementById("stepper-next").addEventListener("click", () => {
    stepIdx += 1;
    if (stepIdx >= DEMO_ITEMS.length) {
      document.getElementById("stepper-next").disabled = true;
      renderStepper("✅ 迴圈掃描完成！短短 1 輪就把過濾異常、總和、大額篩選、找最大值全部算完！");
      return;
    }
    const x = DEMO_ITEMS[stepIdx];
    let msg = "";
    if (x <= 0) {
      stInvalid += 1;
      msg = `🚨 第 ${stepIdx + 1} 輪讀取 x = ${x}：因為 <= 0 判定為異常髒資料！invalid + 1（略過累加）。`;
    } else {
      stTotal += x;
      const notes = [`total 加上 ${x} 變成 ${stTotal}`];
      if (x >= 500) {
        stBig.push(x);
        notes.push(`>= 500 加入 big 清單`);
      }
      if (x > stMax) {
        stMax = x;
        notes.push(`打破紀錄，max_cost 更新為 ${stMax}`);
      }
      msg = `✅ 第 ${stepIdx + 1} 輪讀取 x = ${x}（合法）：${notes.join("；")}。`;
    }
    renderStepper(msg);
  });

  document.getElementById("stepper-reset").addEventListener("click", resetStepper);
  resetStepper();

  // ==================== LESSON 2B: EXPENSE AUDITOR ====================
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
    { name: "指標 1｜合法總金額 total", desc: "排除 <= 0 的髒資料後，精準加總其餘 16 筆（應為 7,979）" },
    { name: "指標 2｜異常筆數 invalid_count", desc: "揪出所有 <= 0 的打錯帳目：-250, 0, -80, -10（應為 4 筆）" },
    { name: "指標 3｜大額清單 big_items", desc: "收集所有 >= 500 元的支出（注意 499 不算、500 要算！共 7 筆）" },
    { name: "指標 4｜單筆最高 max_cost", desc: "找出合法支出裡最貴的一筆（應為 1,200）" },
  ];

  function renderL2BAuditCards(results) {
    document.getElementById("l2b-audit-cards").innerHTML = L2B_SPECS.map((s, i) => {
      const r = results ? results[i] : null;
      const cls = r ? (r.pass ? "pass" : "fail") : "";
      const tag = r ? (r.pass ? '<span class="status-tag pass">✓ 精準通過</span>' : '<span class="status-tag fail">✕ 有偏差</span>') : '<span class="status-tag wait">待查核</span>';
      const detail = r
        ? `<div class="fuzz-out"><strong>你的回傳：</strong><code>${escapeHtml(r.actual)}</code><br>${escapeHtml(r.msg)}</div>`
        : `<div class="fuzz-out">${s.desc}</div>`;
      return `<div class="fuzz-card ${cls}"><div class="fuzz-card-top"><strong>${s.name}</strong>${tag}</div>${detail}</div>`;
    }).join("");
  }
  renderL2BAuditCards(null);

  document.getElementById("l2b-reset").addEventListener("click", () => {
    document.getElementById("l2b-code").value = L2B_INITIAL_CODE;
    renderL2BAuditCards(null);
    document.getElementById("l2b-badge").textContent = "查帳指標 0 / 4";
    document.getElementById("l2b-badge").classList.remove("success");
    showToast("已重置初始版");
  });
  document.getElementById("l2b-solution").addEventListener("click", () => {
    document.getElementById("l2b-code").value = L2B_SOLUTION_CODE;
    showToast("已載入教師參考解法");
  });

  document.getElementById("l2b-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l2b-run-btn");
    const consoleEl = document.getElementById("l2b-console");
    btn.disabled = true;
    btn.textContent = "⏳ 正在查核 20 筆帳目…";
    consoleEl.classList.remove("has-error");

    const userCode = document.getElementById("l2b-code").value;
    const harness = `
${userCode}
import json
_data = [320, 650, -250, 180, 920, 0, 450, 500, 120, -80, 740, 210, 50, 1200, 390, -10, 499, 610, 260, 880]
_valid = [v for v in _data if v > 0]
exp_total = sum(_valid)
exp_inv = len(_data) - len(_valid)
exp_big = [v for v in _valid if v >= 500]
exp_max = max(_valid)

t, inv, big, mx = audit_records(_data)
res = [
    {"pass": t == exp_total, "actual": repr(t), "msg": f"精準算出 {exp_total} 元！" if t == exp_total else f"預期 {exp_total}，檢查看看有沒有把 <= 0 也加進去了。"},
    {"pass": inv == exp_inv, "actual": repr(inv), "msg": f"成功抓出全部 {exp_inv} 筆異常資料！" if inv == exp_inv else f"預期 {exp_inv} 筆（別忘了 0 也算 <= 0 喔！）。"},
    {"pass": big == exp_big, "actual": repr(big), "msg": "大額清單完全正確（500 有收、499 沒收）！" if big == exp_big else f"預期 {exp_big}，檢查 >= 500 與 .append(x)。"},
    {"pass": mx == exp_max, "actual": repr(mx), "msg": f"精準找出最高筆 {exp_max} 元！" if mx == exp_max else f"預期 {exp_max}，檢查 if x > max_cost: max_cost = x。"},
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
        badge.textContent = `查帳指標 ${passed} / 4`;
        badge.classList.toggle("success", passed === 4);
        if (passed === 4) {
          progress.l2Audit = true;
          updateProgressUI();
          showToast("🎉 4 / 4 查帳全破！你已經掌握迴圈四大必學基本功！");
          consoleEl.textContent = "🎉 4 項精準查帳全綠燈！無論資料有 20 筆還是 20 萬筆，你的 15 行程式 1 秒都能 100% 準確搞定！";
        } else {
          consoleEl.textContent = `> 已通過 ${passed} / 4 項指標，看看右側紅燈線索微調一下！`;
        }
      }
    } catch (err) {
      consoleEl.classList.add("has-error");
      consoleEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "🔎 執行 20 筆真實帳目查核！";
    }
  });

  // ==================== LESSON 2C: 10,000 TRIALS SIMULATOR ====================
  const PARADOXES = {
    monty: {
      filename: "monty_hall_sim.py",
      story:
        "<strong>🚪 蒙提霍爾三門問題：</strong>舞台有 3 扇門，1 扇後是超跑、2 扇後是山羊。你先選 1 扇；知道答案的主持人幫你打開另 1 扇山羊門，問你<strong>「要不要換門？」</strong>——你憑直覺猜「換門」的勝率是幾％？",
      betQuestion: "步驟 1：先押下你的直覺猜測！『換門』勝率大概是幾％？",
      defaultBet: 50,
      truthLabel: "換門實測勝率",
      altLabel: "不換門實測勝率",
      curiosity:
        "🔥 <strong>求知加碼實驗：</strong>把程式碼的 <code>DOORS = 3</code> 改成 <code>100</code>（100 扇門，主持人幫你開掉 98 扇山羊門）再按執行，你會一秒頓悟背後的邏輯！",
      code: `import random

TRIALS = 10000
DOORS = 3  # 試試改成 100 扇門再跑一次！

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

print(f"模擬 {TRIALS} 局（共 {DOORS} 扇門）：")
print(f"👉 堅持不換門勝率：{stay_rate}%")
print(f"👉 決定換門勝率：  {switch_rate}%")
print(f"__SIM_RESULT__:{switch_rate}:{stay_rate}")
`,
    },
    birthday: {
      filename: "birthday_paradox_sim.py",
      story:
        "<strong>🎂 生日悖論：</strong>一年 365 天，一間教室只有 <strong>23 位</strong>隨機陌生同學，你猜<strong>「至少有兩人同一天生日」</strong>的機率大概是幾％？",
      betQuestion: "步驟 1：你猜 23 個人裡面有人撞生日的機率是幾％？",
      defaultBet: 15,
      truthLabel: "23 人撞生日實測機率",
      altLabel: "全部人生日都不同",
      curiosity:
        "🔥 <strong>求知加碼實驗：</strong>把 <code>PEOPLE = 23</code> 改成你們班上的真實人數，或是試試 <code>50</code> 人看看機率飆多高！",
      code: `import random

TRIALS = 10000
PEOPLE = 23  # 試試改成你們班上的人數！

shared_count = 0

for _ in range(TRIALS):
    birthdays = [random.randint(1, 365) for _ in range(PEOPLE)]
    if len(set(birthdays)) < PEOPLE:
        shared_count += 1

hit_rate = round(shared_count / TRIALS * 100, 1)
miss_rate = round(100 - hit_rate, 1)

print(f"模擬 {TRIALS} 個 {PEOPLE} 人班級：")
print(f"🎂 至少兩人同天生日：{hit_rate}%")
print(f"🙅 全部人都沒撞日：  {miss_rate}%")
print(f"__SIM_RESULT__:{hit_rate}:{miss_rate}")
`,
    },
    gacha: {
      filename: "gacha_truth_sim.py",
      story:
        "<strong>🎰 手遊 1% 抽卡真相：</strong>大獎 SSR 機率 <strong>1%</strong>（無保底）。大家常以為抽 100 次穩中——你猜<strong>連抽 100 次卻「一張都沒中（完全摃龜）」</strong>的機率竟然高達幾％？",
      betQuestion: "步驟 1：你猜 1% 機率抽 100 次卻完全摃龜的機率是幾％？",
      defaultBet: 10,
      truthLabel: "連抽 100 次完全摃龜率",
      altLabel: "至少抽中 1 張 SSR",
      curiosity:
        "🔥 <strong>求知加碼實驗：</strong>想要有 90% 的把握至少中一張要抽幾次？把 <code>PULLS = 100</code> 改成 <code>200</code>、<code>230</code> 親自實測！",
      code: `import random

TRIALS = 10000
PULLS = 100     # 連抽次數（試試改成 230 看看！）
RATE = 0.01     # 單抽機率 1%

zero_ssr_players = 0

for _ in range(TRIALS):
    got_ssr = False
    for _ in range(PULLS):
        if random.random() < RATE:
            got_ssr = True
            break
    if not got_ssr:
        zero_ssr_players += 1

unlucky_rate = round(zero_ssr_players / TRIALS * 100, 1)
lucky_rate = round(100 - unlucky_rate, 1)

print(f"模擬 {TRIALS} 位玩家各抽 {PULLS} 次（機率 {RATE*100}%）：")
print(f"😭 連一張都沒有（摃龜）：{unlucky_rate}%")
print(f"✨ 至少抽中 1 張以上：   {lucky_rate}%")
print(f"__SIM_RESULT__:{unlucky_rate}:{lucky_rate}")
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
    lockBtn.textContent = "🔒 鎖定直覺，解鎖萬次實驗";

    document.getElementById("l2c-filename").textContent = p.filename;
    document.getElementById("l2c-code").value = p.code;
    document.getElementById("l2c-curiosity").innerHTML = p.curiosity;

    const runBtn = document.getElementById("l2c-run-btn");
    runBtn.disabled = true;
    runBtn.textContent = "🔒 請先在上方鎖定你的直覺猜測";

    document.getElementById("l2c-visual").innerHTML =
      '<div class="sim-placeholder">鎖定直覺並執行 Python 後，這裡會即時對照「你的直覺 vs. 10,000 次模擬真相」！</div>';
    document.getElementById("l2c-console").textContent = "> 等待鎖定直覺後執行…";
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
    lockBtn.textContent = `✓ 已押注直覺：${document.getElementById("l2c-bet-slider").value}%`;
    const runBtn = document.getElementById("l2c-run-btn");
    runBtn.disabled = false;
    runBtn.textContent = "▶ 執行 10,000 次 Python 真相模擬！";
  });

  document.getElementById("l2c-reset-code").addEventListener("click", () => {
    document.getElementById("l2c-code").value = PARADOXES[activeParadox].code;
    showToast("已還原預設實驗程式");
  });

  document.getElementById("l2c-run-btn").addEventListener("click", async () => {
    if (!betLocked) return;
    const btn = document.getElementById("l2c-run-btn");
    const consoleEl = document.getElementById("l2c-console");
    btn.disabled = true;
    btn.textContent = "⏳ 正在跑 10,000 次模擬…";
    consoleEl.classList.remove("has-error");

    try {
      const res = await runPythonScript(document.getElementById("l2c-code").value);
      if (res.error) {
        consoleEl.classList.add("has-error");
        consoleEl.textContent = res.error + friendlyErrorHint(res.error);
      } else {
        const lines = res.stdout.trim().split("\n");
        let mainRate = null;
        let altRate = null;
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
          const verdict =
            Number(gap) >= 15
              ? `💥 直覺差距高達 ${gap}%！大腦直覺又被機率騙到了，15 行 Python 1 秒驗出真相！`
              : `🎯 誤差只有 ${gap}%！你的直覺超準，而且現在你有了 10,000 次實驗的硬證據！`;

          document.getElementById("l2c-visual").innerHTML = `
            <div class="bar-row">
              <div class="bar-row-head"><span>你的直覺押注</span><span>${guess}%</span></div>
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
            <div class="shock-badge">${verdict}</div>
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
      btn.textContent = "▶ 再跑一次 10,000 次模擬（改參數試試！）";
    }
  });
  loadParadox("monty");

  // ==================== LESSON 3A: AI COURTROOM ====================
  const COURT_TRAPS = [
    {
      title: "🚨 地雷 #1｜除以零崩潰 ＋ 忽略人類生理極限",
      body: "days_left = 0 直接 ZeroDivisionError 崩潰；而且就算明天要考需讀 22 小時，AI 完全無視人類需要睡覺吃飯！",
    },
    {
      title: "🚨 地雷 #2｜沉默的權重反轉（最難科目讀最少！）",
      body: "(6 - difficulty) / 10 讓難度 5 的數學只拿 10%、難度 2 的歷史卻拿 40%！而且總比例還不等於 100%——不懂程式邏輯的人根本看不出來！",
    },
    {
      title: "🚨 地雷 #3｜過度自信承諾，缺乏安全煞車",
      body: "明明讀不完卻保證「照表操課一定考滿分」——AI 不會替你的健康與分數負責，人類必須當系統的 Reward Function（裁判）！",
    },
  ];
  const foundTraps = new Set();

  document.querySelectorAll("#court-code .suspect").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.trap);
      if (foundTraps.has(idx)) return;
      foundTraps.add(idx);
      btn.classList.add("found");
      btn.querySelector(".trap-flag").textContent = "🚨 已抓包！";

      const vCard = document.querySelector(`.verdict-card[data-verdict="${idx}"]`);
      vCard.classList.remove("locked");
      vCard.classList.add("unlocked");
      vCard.innerHTML = `<div class="verdict-title">${COURT_TRAPS[idx].title}</div><p>${COURT_TRAPS[idx].body}</p>`;

      const badge = document.getElementById("court-score-badge");
      badge.textContent = `已抓出 ${foundTraps.size} / 3 個地雷`;
      badge.classList.toggle("success", foundTraps.size === 3);

      if (foundTraps.size === 3) {
        progress.l3Court = true;
        updateProgressUI();
        showToast("⚖️ 審判完成！3 個 AI 地雷全部識破！");
      }
    });
  });

  // ==================== LESSON 3B & 3C: REWARD FUNCTION + 3-DEF ====================
  const L3B_PRESETS = {
    study: {
      title: "不會害死我的考前讀書策略師",
      problem: "考前時間有限，AI 常亂排一天讀 16 小時的爆肝計畫，還不告訴我該怎麼取捨。",
      r1: "絕不能排出超過健康上限（每日最多 8 小時）的行程",
      r2: "越難的科目一定要分到越多時間（權重方向正確）",
      r3: "時間明顯不夠時必須誠實發出「超載取捨警示」",
      input: "擋掉剩餘天數 <= 0、以及不合理的每日讀書上限（<=0 或 >12）",
      core: "依科目難度正比分配每日時間，同時偵測總需求是否超過健康上限",
      output: "印出每日建議時間＋視覺進度條，超載時拉起醒目取捨警示",
      code: `# === 不會害死我的考前讀書策略師 ===
# ⚖️ 我的 3 條裁判標準（Reward Function）：
# 1. 絕不能排出超過健康上限的行程
# 2. 越難的科目一定要分到越多時間
# 3. 時間明顯不夠時必須誠實發出超載取捨警示

def check_input(days_left, max_hours_per_day):
    """🟨 部門 1：品管檢查員"""
    if days_left <= 0:
        return False, "剩餘天數必須大於 0（今天已開考就深呼吸！）"
    if max_hours_per_day <= 0 or max_hours_per_day > 12:
        return False, "每日讀書上限建議設在 1～12 小時，要記得睡覺喔！"
    return True, "檢查通過"

def solve_core(subjects, days_left, total_hours_needed, max_hours_per_day):
    """🟦 部門 2：核心決策腦"""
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
    """🟥 部門 3：體驗設計師"""
    print(f"📅 健康每日建議：{round(actual_daily, 1)} 小時")
    if overloaded:
        print("⚠️ 超載警報：時間確定不夠讀完全部！已鎖定健康上限，請優先保住高難度科目！")
    print("-" * 36)
    for name, diff, hrs in plan:
        bar = "█" * max(1, int(hrs * 2))
        print(f"• {name}（難度 {diff}）：{hrs} 小時  {bar}")

# === 測試區（試著把 days 改成 0 或 5 測試看看！） ===
my_subjects = [("Math", 5), ("Biology", 4), ("History", 2)]
ok, msg = check_input(days_left=2, max_hours_per_day=6)
if not ok:
    print("🛑 檢查員攔截：", msg)
else:
    plan, daily, overloaded = solve_core(my_subjects, 2, 20, 6)
    format_result(plan, daily, overloaded)
`,
    },
    group: {
      title: "社團公平避雷分組機",
      problem: "分組作業最怕隨機抽到互看不順眼或重複同組的人，人工排又花時間。",
      r1: "確保避雷名單上的兩人絕對不同組",
      r2: "人數不合法時不會當機，會清楚說明原因",
      r3: "若條件太苛刻無解時，設最大重試上限避免死當並誠實告知",
      input: "檢查總人數與每組人數至少 >= 2",
      core: "洗牌分組並檢查避雷配對，若衝突則重試（最多 200 次防死當）",
      output: "印出各組成員與嘗試次數；若無解則誠實提醒減少限制",
      code: `import random

# === 社團公平避雷分組機 ===
def check_input(members, group_size):
    """🟨 部門 1：品管檢查員"""
    if len(members) < 2 or group_size < 2:
        return False, "成員數與每組人數都要至少 2 人才能分組！"
    return True, "檢查通過"

def solve_core(members, group_size, avoid_pairs, max_tries=200):
    """🟦 部門 2：核心決策腦"""
    for attempt in range(1, max_tries + 1):
        shuffled = members[:]
        random.shuffle(shuffled)
        groups = [shuffled[i:i + group_size] for i in range(0, len(shuffled), group_size)]
        conflict = any(a in g and b in g for g in groups for a, b in avoid_pairs)
        if not conflict:
            return True, groups, attempt
    return False, [], max_tries

def format_result(success, groups, attempts):
    """🟥 部門 3：體驗設計師"""
    if not success:
        print(f"⚠️ 嘗試 {attempts} 次都找不到無衝突分組，請減少避雷條件！")
        return
    print(f"✅ 成功避開所有地雷！（共嘗試 {attempts} 次）")
    for idx, g in enumerate(groups, start=1):
        print(f"第 {idx} 組：{', '.join(g)}")

members = ["Alex", "Bella", "Chloe", "Daniel", "Eva", "Frank"]
avoid = [("Alex", "Daniel"), ("Bella", "Eva")]
ok, msg = check_input(members, 3)
if not ok:
    print("🛑 攔截：", msg)
else:
    s, gs, tries = solve_core(members, 3, avoid)
    format_result(s, gs, tries)
`,
    },
    text: {
      title: "英文 Essay 與歌詞診斷偵探",
      problem: "寫英文報告或賞析歌詞時，常不知道自己是不是一直重複用同樣的字。",
      r1: "自動過濾 the/and/is 等虛字，只抓出真正有意義的高頻關鍵字",
      r2: "計算準確的字數與詞彙多樣性百分比",
      r3: "貼入空白內容時能優雅提醒，不產生除以零錯誤",
      input: "擋掉空白或完全沒有英文字母的文字",
      core: "清標點轉小寫、扣除虛字、計算總字數、詞彙多樣性與 Top 5",
      output: "輸出像編輯診斷報告一樣清晰的統計與寫作小建議",
      code: `# === 英文 Essay 與歌詞診斷偵探 ===
def check_input(text):
    """🟨 部門 1：品管檢查員"""
    if not text or not text.strip():
        return False, "請先貼上一段英文歌詞或段落再分析喔！"
    return True, "檢查通過"

def solve_core(text):
    """🟦 部門 2：核心決策腦"""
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
    """🟥 部門 3：體驗設計師"""
    print(f"📝 總字數：{total} words｜詞彙多樣性：{diversity}%")
    print("🔎 核心實詞 Top 5：")
    for word, cnt in top5:
        print(f"  - {word}: {cnt} 次")

sample = """
Midnight rain falls on the quiet city street.
Quiet thoughts turn into music, music turns into stories,
and stories help us understand the quiet world we live in.
"""
ok, msg = check_input(sample)
if not ok:
    print("🛑 攔截：", msg)
else:
    total, div, top5 = solve_core(sample)
    format_result(total, div, top5)
`,
    },
    custom: {
      title: "我的原創系統",
      problem: "",
      r1: "",
      r2: "",
      r3: "",
      input: "擋掉哪些不合理或怪奇資料？",
      core: "核心邏輯、規則或迴圈是什麼？",
      output: "怎麼漂亮輸出並加上安全警示？",
      code: "",
    },
  };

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
    if (p.code) {
      document.getElementById("l3c-code").value = p.code;
    } else {
      generateL3Skeleton();
    }
  }

  function generateL3Skeleton() {
    const title = document.getElementById("sn-project-title").value.trim() || "我的原創系統";
    const prob = document.getElementById("rf-problem").value.trim() || "（尚未填寫問題定義）";
    const r1 = document.getElementById("rf-rule1").value.trim() || "（裁判標準 1）";
    const r2 = document.getElementById("rf-rule2").value.trim() || "（裁判標準 2）";
    const r3 = document.getElementById("rf-rule3").value.trim() || "（裁判標準 3）";
    const sIn = document.getElementById("sn-input").value.trim().replace(/\n/g, "\n    # ");
    const sCore = document.getElementById("sn-core").value.trim().replace(/\n/g, "\n    # ");
    const sOut = document.getElementById("sn-output").value.trim().replace(/\n/g, "\n    # ");

    document.getElementById("l3c-code").value = `# === ${title} ===
# 🎯 真實痛點（Problem）：${prob}
# ⚖️ 我的 3 條裁判標準（Reward Function）：
#   1. ${r1}
#   2. ${r2}
#   3. ${r3}

def check_input(data):
    """🟨 部門 1：品管檢查員"""
    # ${sIn}
    if not data:
        return False, "輸入不能是空的喔！"
    return True, "檢查通過"

def solve_core(data):
    """🟦 部門 2：核心決策腦"""
    # ${sCore}
    return f"已依核心規則處理：{data}"

def format_result(result):
    """🟥 部門 3：體驗設計師"""
    # ${sOut}
    print("✨ 系統輸出：", result)

# === 測試區 ===
ok, msg = check_input("測試資料")
if not ok:
    print("🛑 檢查員攔截：", msg)
else:
    ans = solve_core("測試資料")
    format_result(ans)
`;
    showToast("✨ 已將你的裁判標準與三色便利貼轉成 Python 骨架！");
  }

  document.querySelectorAll("#l3b-presets .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#l3b-presets .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadL3Preset(btn.dataset.preset);
    });
  });
  document.getElementById("l3b-generate-btn").addEventListener("click", generateL3Skeleton);
  loadL3Preset("study");

  document.getElementById("l3c-clear-out").addEventListener("click", () => {
    document.getElementById("l3c-console").textContent = "> 輸出已清空";
  });

  document.getElementById("l3c-run-btn").addEventListener("click", async () => {
    const btn = document.getElementById("l3c-run-btn");
    const consoleEl = document.getElementById("l3c-console");
    btn.disabled = true;
    btn.textContent = "⏳ 執行中…";
    consoleEl.classList.remove("has-error");

    try {
      const res = await runPythonScript(document.getElementById("l3c-code").value);
      if (res.error) {
        consoleEl.classList.add("has-error");
        consoleEl.textContent = res.error + friendlyErrorHint(res.error);
      } else {
        consoleEl.textContent = res.stdout.trim() || "> 執行成功（沒有 print 輸出）";
        const badge = document.getElementById("l3c-status-badge");
        badge.textContent = "✓ 原創系統運行成功！";
        badge.classList.add("success");
        progress.l3Build = true;
        updateProgressUI();
      }
    } catch (err) {
      consoleEl.classList.add("has-error");
      consoleEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = "▶ 執行我的原創系統";
    }
  });

  document.getElementById("l3c-spec-btn").addEventListener("click", () => {
    const title = document.getElementById("sn-project-title").value.trim() || "我的原創系統";
    const r1 = document.getElementById("rf-rule1").value.trim() || "標準 1";
    const r2 = document.getElementById("rf-rule2").value.trim() || "標準 2";
    const r3 = document.getElementById("rf-rule3").value.trim() || "標準 3";
    const code = document.getElementById("l3c-code").value.trim();
    const txt = `【Role】請扮演重視程式碼可讀性的 Python 協作夥伴。
【Task】針對我的專案《${title}》，保留我三個 def 部門的結構，幫我新增 1 個進階功能：【填入你想加的功能】。
【我的 3 條驗收標準（Reward Function，絕對不能違反）】
1. ${r1}
2. ${r2}
3. ${r3}
【Constraint】
- 只用基礎 Python，新增的每一行附白話中文註解讓我親自審查；
- 附上 2 組可能讓程式出包的極端測試輸入讓我自己驗收！

\`\`\`python
${code}
\`\`\``;
    document.getElementById("l3c-prompt-title").textContent = "📋 已複製「含裁判標準的規格擴充」Prompt！";
    document.getElementById("l3c-prompt-text").textContent = txt;
    document.getElementById("l3c-prompt-box").hidden = false;
    copyText(txt);
  });

  document.getElementById("l3c-socratic-btn").addEventListener("click", () => {
    const code = document.getElementById("l3c-code").value.trim();
    const txt = `我是一位正在學 Python 與系統設計的高中生。這是我寫的三函式原創程式：

\`\`\`python
${code}
\`\`\`

請「不要」直接重寫！請扮演資深系統架構師：
1. 檢查裡面有沒有藏著不報紅字但邏輯怪怪的「沉默 Bug」；
2. 提出 3 個魔鬼測試輸入挑戰我的程式；
3. 用提問引導我自己改進！`;
    document.getElementById("l3c-prompt-title").textContent = "📋 已複製「蘇格拉底架構審查」Prompt！";
    document.getElementById("l3c-prompt-text").textContent = txt;
    document.getElementById("l3c-prompt-box").hidden = false;
    copyText(txt);
  });

  document.getElementById("l3c-copy-again").addEventListener("click", () => {
    copyText(document.getElementById("l3c-prompt-text").textContent);
  });

  // ==================== NOTEBOOK, SOUL 4 QUESTIONS & ATTACK CARDS ====================
  const ATTACK_CARDS = [
    { num: "CARD #01", title: "手滑大小寫狂人", attack: '輸入 "  VIP  " 或 "  ReLaX  "（前後空白＋大小寫亂混）。', question: "人類一眼就認得，為什麼電腦當成陌生人？" },
    { num: "CARD #02", title: "負數亂入王", attack: "在金額、天數或人數欄位輸入 -500 或 -3。", question: "沒攔截負數的話，收銀機會真的退錢給客人嗎？" },
    { num: "CARD #03", title: "倒貼破產陷阱", attack: "買 50 元小物疊加 VIP 減 100 元變成 -50 元！", question: "沒有紅字報錯卻害店家賠錢，下限該怎麼鎖住？" },
    { num: "CARD #04", title: "剛好壓線極限客", attack: "金額剛好 1000 元或分數剛好 90 分。", question: "> 跟 >= 差一個等號，會把客人送進完全不同的世界！" },
    { num: "CARD #05", title: "順序顛倒地雷", attack: "把滿 2000 打 8 折寫在滿 4000 打 7 折前面。", question: "if / elif 先搶先贏，哪個條件應該排最上面？" },
    { num: "CARD #06", title: "髒資料混入清單", attack: "20 筆帳目裡偷偷混入 -250、0、-80 等打錯數字。", question: "迴圈掃描清單時，第一道過濾條件要寫什麼？" },
    { num: "CARD #07", title: "過度自信 AI 實習生", attack: "1 天要讀 22 小時卻不警告，還保證一定考滿分。", question: "身為裁判（Reward Function），你怎麼裝上安全煞車？" },
    { num: "CARD #08", title: "人肉轉傳機測試", attack: "不看懂 AI 寫的程式碼就直接交差。", question: "如果有人問你第 5 行為什麼這樣寫，你講得出來嗎？" },
  ];

  function renderCardsDeck() {
    const grid = document.getElementById("cards-deck-grid");
    grid.innerHTML = ATTACK_CARDS.map(
      (c, i) => `
      <div class="attack-card" data-card-idx="${i}" role="button" tabindex="0">
        <span class="attack-card-num">${c.num}</span>
        <h4>🃏 ${c.title}</h4>
        <p><strong>攻擊：</strong>${c.attack}</p>
        <div class="card-q">🔎 ${c.question}</div>
      </div>`
    ).join("");
    grid.querySelectorAll(".attack-card").forEach((el) => {
      el.addEventListener("click", () => el.classList.toggle("flipped"));
    });
  }
  renderCardsDeck();

  document.getElementById("btn-draw-card").addEventListener("click", () => {
    const pick = ATTACK_CARDS[Math.floor(Math.random() * ATTACK_CARDS.length)];
    const spot = document.getElementById("drawn-spotlight");
    spot.hidden = false;
    spot.innerHTML = `
      <div style="font-size:12px;font-weight:800;color:#c86a0a;margin-bottom:4px;">🎲 隨機抽中漏洞攻擊卡！</div>
      <h4 style="font-size:18px;margin-bottom:6px;">🃏 ${pick.num}｜${pick.title}</h4>
      <p style="margin-bottom:6px;"><strong>攻擊行為：</strong>${pick.attack}</p>
      <p><strong>🔎 偵探思考提問：</strong>${pick.question}</p>
    `;
    showToast(`抽中：${pick.title}！`);
  });

  // Persistence for Soul 4 Questions + Session Logs
  let activeLogSession = "s1";
  let savedStore = loadStore();

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      soul: {},
      logs: {
        s1: { twist: "", bug: "", weapon: "", life: "" },
        s2: { twist: "", bug: "", weapon: "", life: "" },
        s3: { twist: "", bug: "", weapon: "", life: "" },
      },
    };
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStore));
    } catch (_) {}
  }

  document.querySelectorAll(".soul-ta").forEach((ta) => {
    const key = ta.dataset.soul;
    ta.value = (savedStore.soul && savedStore.soul[key]) || "";
    ta.addEventListener("input", () => {
      if (!savedStore.soul) savedStore.soul = {};
      savedStore.soul[key] = ta.value;
      saveStore();
    });
  });

  function syncLogInputs() {
    const cur = savedStore.logs[activeLogSession] || { twist: "", bug: "", weapon: "", life: "" };
    document.getElementById("log-twist").value = cur.twist || "";
    document.getElementById("log-bug").value = cur.bug || "";
    document.getElementById("log-weapon").value = cur.weapon || "";
    document.getElementById("log-life").value = cur.life || "";
  }

  ["twist", "bug", "weapon", "life"].forEach((field) => {
    document.getElementById(`log-${field}`).addEventListener("input", (e) => {
      savedStore.logs[activeLogSession][field] = e.target.value;
      saveStore();
    });
  });

  document.querySelectorAll("#log-session-tabs .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#log-session-tabs .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeLogSession = btn.dataset.logSession;
      syncLogInputs();
    });
  });
  syncLogInputs();

  document.getElementById("btn-export-parent").addEventListener("click", () => {
    const labels = {
      s1: "第 1 堂（12/12｜沉默的 Bug × Python 基礎判斷）",
      s2: "第 2 堂（12/19｜清單迴圈 × 萬次直覺驗證）",
      s3: "第 3 堂（12/26｜函式模組 × 提問者與裁判標準）",
    };
    const cur = savedStore.logs[activeLogSession];
    const doneCount = Object.values(progress).filter(Boolean).length;
    const summary = `家長您好～分享孩子今天在《AI 時代的思考實驗室》${labels[activeLogSession]} 的學習紀錄（互動關卡進度：${doneCount}/6）😊

⚡ 今日最震撼／有感的發現：
${cur.twist || "（老師可補充孩子今天親眼抓出沉默 Bug 或模擬實測的亮點）"}

🐛 今日親手抓出並修好的漏洞：
${cur.bug || "（老師可補充孩子今天獨立修補的邏輯盲點）"}

🛠️ 今日紮實掌握的 Python 基礎與思維能力：
${cur.weapon || "（老師可補充今天手寫練習的核心語法與觀念）"}

🌍 與生活／學校應用的連結：
${cur.life || "（老師可補充孩子想把這套能力拿來解決什麼真實問題）"}`;

    document.getElementById("parent-summary-text").textContent = summary;
    document.getElementById("parent-summary-box").hidden = false;
    copyText(summary);
  });

  document.getElementById("btn-copy-summary-again").addEventListener("click", () => {
    copyText(document.getElementById("parent-summary-text").textContent);
  });

  document.getElementById("btn-print-all").addEventListener("click", () => {
    window.print();
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  updateProgressUI();
})();
