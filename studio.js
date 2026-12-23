// Interactive 4-Project Preview Studio (/studio) -> 1-Click Launch into /lab
(function (global) {
  "use strict";

  const HANDOFF_NB_KEY = "telearn_lab_handoff_nb";
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  // ===== Demo A: Personal Bookshop & Mood Picker =====
  const DEMO_BOOKS = [
    {
      title: "小王子",
      author: "聖修伯里",
      mood: "想靜一靜",
      mins: 35,
      color: "#143d32",
      quote: "「真正重要的東西，用眼睛是看不見的，必須用心感受。」",
      note: "適合雨天或剛考完試的晚上，慢慢重讀幾章就能把心靜下來。",
    },
    {
      title: "設計的心理學",
      author: "Don Norman",
      mood: "需要靈感",
      mins: 45,
      color: "#b45309",
      quote: "「好設計自己會說話；讓人推錯門的不是你笨，是門把沒設計好。」",
      note: "讀完會用完全不同的眼光看身邊的杯子、APP 按鈕與海報排版！",
    },
    {
      title: "解憂雜貨店",
      author: "東野圭吾",
      mood: "想看故事",
      mins: 60,
      color: "#5b3e96",
      quote: "「你的地圖是一張白紙，所以反而可以自由決定想去哪裡。」",
      note: "五段跨越時空的書信彼此牽連，一口氣讀起來停不下來。",
    },
  ];

  function initBookDemo() {
    const out = $("demo-book-out");
    const render = (mood) => {
      const b = DEMO_BOOKS.find((x) => x.mood === mood) || DEMO_BOOKS[0];
      out.innerHTML = `
        <div class="book-spine" style="background:${b.color};"></div>
        <div class="book-body">
          <div class="book-meta">
            <span>${esc(b.author)}</span>
            <span>建議閱讀：約 ${b.mins} 分鐘</span>
          </div>
          <div class="book-title">《${esc(b.title)}》</div>
          <div class="book-quote" style="border-left-color:${b.color};">${esc(b.quote)}</div>
          <div class="book-note">${esc(b.note)}</div>
        </div>`;
    };
    document.querySelectorAll("#demo-book-moods .st-chip").forEach((btn) =>
      btn.addEventListener("click", () => {
        document.querySelectorAll("#demo-book-moods .st-chip").forEach((x) => x.classList.toggle("is-active", x === btn));
        render(btn.dataset.mood);
      }),
    );
    render("想靜一靜");
  }

  // ===== Demo B: Editorial Quote Poster & Real WCAG Contrast =====
  const PALETTES = [
    { name: "森林書房", bg: "#f6f2e9", ink: "#143d32", accent: "#c26d47" },
    { name: "京都秋紙", bg: "#fbf5ee", ink: "#3d241c", accent: "#b84a39" },
    { name: "深夜黑膠", bg: "#181a24", ink: "#f5f0e6", accent: "#e5a95c" },
    { name: "低對比警示示範", bg: "#f5f3ef", ink: "#b8b4aa", accent: "#d1cdc4" },
  ];
  const QUOTES = [
    { q: "「閱讀是在別人的世界裡，練習看見自己的形狀。」", author: "閱讀筆記 · Issue 01" },
    { q: "「細節不是裝飾，細節本身就是設計。」", author: "Charles Eames" },
    { q: "「把複雜的想法整理得剛剛好，就是最高級的體貼。」", author: "設計手帖 · 2026" },
  ];

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function relLum(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrastRatio(c1, c2) {
    const l1 = relLum(c1), l2 = relLum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function initPosterDemo() {
    let pIdx = 0;
    let qIdx = 0;
    const out = $("demo-poster-out");
    const draw = () => {
      const p = PALETTES[pIdx];
      const item = QUOTES[qIdx];
      const cr = contrastRatio(p.bg, p.ink);
      const pass = cr >= 4.5;
      const grade = cr >= 7 ? "AAA 極清晰" : cr >= 4.5 ? "AA 清晰可讀" : "過低！閱讀吃力";
      out.style.background = p.bg;
      out.style.color = p.ink;
      out.innerHTML = `
        <div class="poster-tag" style="color:${p.accent};">EDITORIAL POSTER · ${esc(p.name)}</div>
        <div class="poster-quote">${esc(item.q)}</div>
        <div class="poster-foot">
          <span>— ${esc(item.author)}</span>
          <span class="contrast-badge ${pass ? "" : "is-warn"}">對比度 ${cr.toFixed(1)} : 1 ｜ ${grade}</span>
        </div>`;
    };
    document.querySelectorAll("#demo-poster-palettes .st-chip").forEach((btn) =>
      btn.addEventListener("click", () => {
        pIdx = Number(btn.dataset.pal);
        document.querySelectorAll("#demo-poster-palettes .st-chip").forEach((x) => x.classList.toggle("is-active", x === btn));
        draw();
      }),
    );
    $("demo-poster-next-q").addEventListener("click", () => {
      qIdx = (qIdx + 1) % QUOTES.length;
      draw();
    });
    draw();
  }

  // ===== Demo C: 3-Question Quiz the Teacher =====
  const DEMO_QUIZ = [
    {
      q: "你在比賽中超過了原本的第二名，你現在是第幾名？",
      a: "第一名",
      b: "第二名",
      key: "B",
      okMsg: "答對了！你剛好接替了原本第二名的位置。",
      badMsg: "差一點！前面還有一位原本的第一名喔。",
    },
    {
      q: "一件 100 元的商品先漲價 20%，再降價 20%，最後是多少元？",
      a: "96 元",
      b: "100 元",
      key: "A",
      okMsg: "精準！先變 120 元，再打 8 折其實是 96 元。",
      badMsg: "中招啦！第二次降價是用 120 元去打 8 折，只剩 96 元。",
    },
    {
      q: "時鐘敲 3 下從第一下到第三下經過 4 秒，同樣節奏敲 6 下要幾秒？",
      a: "8 秒",
      b: "10 秒",
      key: "B",
      okMsg: "厲害！敲 6 下有 5 個間隔，2 × 5 = 10 秒。",
      badMsg: "哈哈被騙了吧！敲 6 下有 5 個間隔，不是 6 個喔。",
    },
  ];

  function initQuizDemo() {
    let idx = 0;
    let score = 0;
    let picked = null;
    const stage = $("demo-quiz-stage");

    const draw = () => {
      if (idx >= DEMO_QUIZ.length) {
        stage.innerHTML = `
          <div class="quiz-q">試玩完成！老師得分：${score} / ${DEMO_QUIZ.length} 題</div>
          <div class="quiz-fb ok">換妳來出題的話，可以改成妳看過的書、音樂或任何老師絕對猜不到的問題！</div>
          <div style="margin-top:10px;"><button type="button" class="st-mini-act" id="dq-restart">再玩一次</button></div>`;
        $("dq-restart").addEventListener("click", () => {
          idx = 0; score = 0; picked = null; draw();
        });
        return;
      }
      const item = DEMO_QUIZ[idx];
      const isOk = picked === item.key;
      stage.innerHTML = `
        <div class="st-demo-bar">
          <span class="st-demo-label">第 ${idx + 1} / ${DEMO_QUIZ.length} 題（現場點擊試玩）</span>
          <span class="st-demo-label">目前得分：${score}</span>
        </div>
        <div class="quiz-q">${esc(item.q)}</div>
        <div class="quiz-opts">
          <button type="button" class="quiz-btn" data-pick="A">A. ${esc(item.a)}</button>
          <button type="button" class="quiz-btn" data-pick="B">B. ${esc(item.b)}</button>
        </div>
        ${
          picked
            ? `<div class="quiz-fb ${isOk ? "ok" : "bad"}">${esc(isOk ? item.okMsg : item.badMsg)}</div>
               <div style="margin-top:8px;"><button type="button" class="st-mini-act" id="dq-next">${idx === DEMO_QUIZ.length - 1 ? "看總分" : "下一題 →"}</button></div>`
            : ""
        }`;
      stage.querySelectorAll("[data-pick]").forEach((btn) =>
        btn.addEventListener("click", () => {
          if (picked) return;
          picked = btn.dataset.pick;
          if (picked === item.key) score += 1;
          draw();
        }),
      );
      if ($("dq-next")) {
        $("dq-next").addEventListener("click", () => {
          idx += 1; picked = null; draw();
        });
      }
    };
    draw();
  }

  // ===== Demo D: Club Sticker Price Comparator =====
  function initStickerDemo() {
    const rng = $("demo-st-range");
    const nEl = $("demo-st-n");
    const out = $("demo-st-out");

    const draw = () => {
      const n = Number(rng.value);
      nEl.textContent = String(n);
      const a = 12 * n;
      const b = 80 + 4 * n;
      let verdict = "";
      if (a < b) verdict = `印 ${n} 張選「甲店」比較便宜，現省 ${b - a} 元！（預算 150 元最多可印 17 張）`;
      else if (a > b) verdict = `印 ${n} 張選「乙店」比較便宜，現省 ${a - b} 元！（預算 150 元最多可印 17 張）`;
      else verdict = `剛好 10 張兩家同價都是 120 元！這就是成本曲線的黃金交叉點。`;

      out.innerHTML = `
        <div class="sticker-cards">
          <div class="st-price-box ${a <= b ? "is-win" : ""}">
            <small>甲店（12 × ${n}）</small>
            <strong>${a} 元</strong>
          </div>
          <div class="st-price-box ${b <= a ? "is-win" : ""}">
            <small>乙店（80 + 4 × ${n}）</small>
            <strong>${b} 元</strong>
          </div>
        </div>
        <div class="sticker-verdict">${esc(verdict)}</div>`;
    };
    rng.addEventListener("input", draw);
    draw();
  }

  // ===== Launch Handoff to /lab (uses template key stored in lab.js!) =====
  function launchInLab(templateKey) {
    try {
      sessionStorage.setItem(HANDOFF_NB_KEY, JSON.stringify({ templateKey }));
    } catch {}
    global.location.href = `/lab?tpl=${encodeURIComponent(templateKey)}`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    initBookDemo();
    initPosterDemo();
    initQuizDemo();
    initStickerDemo();

    document.querySelectorAll("[data-launch]").forEach((btn) =>
      btn.addEventListener("click", () => launchInLab(btn.dataset.launch)),
    );
    document.querySelectorAll("[data-course-theme]").forEach((btn) =>
      btn.addEventListener("click", () => {
        try { localStorage.setItem("telearn_lp_project_theme", btn.dataset.courseTheme); } catch {}
        global.location.href = "/course?unit=w02-variables-and-data";
      }),
    );
  });
})(window);
