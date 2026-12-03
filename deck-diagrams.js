// Crisp Sunlit Inline SVG Icons & Concept Diagrams for Telearn Creator Studio (Zero Emoji)
(function (global) {
  "use strict";

  // Clean Lucide-style geometric vector icons (24x24 viewBox) for interactive slides
  const ICONS = {
    bulb: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg>`,
    layout: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>`,
    code: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    bot: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 2v6"/><circle cx="9" cy="14" r="1.4" fill="currentColor"/><circle cx="15" cy="14" r="1.4" fill="currentColor"/><path d="M9 17.5h6"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    pause: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="10" y1="9" x2="10" y2="15"/><line x1="14" y1="9" x2="14" y2="15"/></svg>`,
    power: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>`,
    pen: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="1.5"/></svg>`,
    flow: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="5" rx="2"/><polygon points="17,3 22,7 17,11 12,7"/><rect x="13" y="16" width="8" height="5" rx="2"/><path d="M10 5.5h2"/><path d="M17 11v5"/></svg>`,
    compass: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
    check: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    warn: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    terminal: `<svg viewBox="0 0 24 24" class="v-ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  };

  const DIAGRAMS = {
    "ipo-flow": `
      <svg viewBox="0 0 640 160" class="concept-svg" role="img" aria-label="輸入、演算法與輸出流程圖">
        <defs>
          <linearGradient id="gCoral" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8566"/><stop offset="100%" stop-color="#f43f8e"/></linearGradient>
          <linearGradient id="gSky" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#6366f1"/></linearGradient>
          <linearGradient id="gMint" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#059669"/></linearGradient>
        </defs>
        <rect x="8" y="18" width="166" height="124" rx="18" fill="#fff4ec" stroke="#f45d48" stroke-width="2"/>
        <rect x="24" y="30" width="66" height="22" rx="11" fill="url(#gCoral)"/>
        <text x="57" y="45" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">INPUT</text>
        <text x="91" y="76" text-anchor="middle" fill="#221f33" font-size="15" font-weight="900">輸入資料</text>
        <text x="91" y="99" text-anchor="middle" fill="#5d536b" font-size="11.5">使用者輸入、感測器、</text>
        <text x="91" y="117" text-anchor="middle" fill="#5d536b" font-size="11.5">檔案或清單內容</text>

        <path d="M180 80 L218 80" stroke="#f45d48" stroke-width="3.2" stroke-linecap="round" class="svg-flow-line"/>
        <polygon points="226,80 214,72 214,88" fill="#f45d48"/>
        <circle r="4.5" fill="#ff7a59"><animateMotion dur="1.5s" repeatCount="indefinite" path="M180,80 L220,80"/></circle>

        <rect x="232" y="14" width="176" height="132" rx="20" fill="#f3f0ff" stroke="#7c3aed" stroke-width="2.4" class="svg-pulse-box"/>
        <rect x="252" y="28" width="96" height="22" rx="11" fill="url(#gSky)"/>
        <text x="300" y="43" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">ALGORITHM</text>
        <text x="320" y="76" text-anchor="middle" fill="#221f33" font-size="15.5" font-weight="900">明確步驟處理</text>
        <text x="320" y="98" text-anchor="middle" fill="#5d536b" font-size="11.5">順序 · 判斷 · 迴圈</text>
        <text x="320" y="117" text-anchor="middle" fill="#7c3aed" font-size="11.5" font-weight="800">明確 / 有限 / 有效</text>

        <path d="M414 80 L452 80" stroke="#059669" stroke-width="3.2" stroke-linecap="round" class="svg-flow-line"/>
        <polygon points="460,80 448,72 448,88" fill="#059669"/>
        <circle r="4.5" fill="#10b981"><animateMotion dur="1.5s" begin="0.45s" repeatCount="indefinite" path="M414,80 L454,80"/></circle>

        <rect x="466" y="18" width="166" height="124" rx="18" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <rect x="482" y="30" width="72" height="22" rx="11" fill="url(#gMint)"/>
        <text x="518" y="45" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">OUTPUT</text>
        <text x="549" y="76" text-anchor="middle" fill="#221f33" font-size="15" font-weight="900">明確輸出</text>
        <text x="549" y="99" text-anchor="middle" fill="#5d536b" font-size="11.5">畫面、音樂、報表、</text>
        <text x="549" y="117" text-anchor="middle" fill="#5d536b" font-size="11.5">或下一個模組的資料</text>
      </svg>`,

    "flowchart-symbols": `
      <svg viewBox="0 0 640 156" class="concept-svg" role="img" aria-label="標準流程圖四大圖形符號指南">
        <rect x="12" y="16" width="142" height="124" rx="14" fill="#fff4ec" stroke="#f45d48" stroke-width="1.6"/>
        <rect x="34" y="32" width="98" height="36" rx="18" fill="#f45d48"/>
        <text x="83" y="55" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="900">開始 / 結束</text>
        <text x="83" y="94" text-anchor="middle" fill="#221f33" font-size="13" font-weight="900">圓角膠囊框</text>
        <text x="83" y="114" text-anchor="middle" fill="#5d536b" font-size="11">標示旅程起點與終點</text>
        <text x="83" y="130" text-anchor="middle" fill="#5d536b" font-size="10.5">一張圖只會有明確出入口</text>

        <rect x="168" y="16" width="146" height="124" rx="14" fill="#eef8ff" stroke="#0284c7" stroke-width="1.6"/>
        <rect x="192" y="32" width="98" height="36" rx="5" fill="#0284c7"/>
        <text x="241" y="55" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="900">執行步驟</text>
        <text x="241" y="94" text-anchor="middle" fill="#221f33" font-size="13" font-weight="900">直角長方形</text>
        <text x="241" y="114" text-anchor="middle" fill="#5d536b" font-size="11">一個具體明確的動作</text>
        <text x="241" y="130" text-anchor="middle" fill="#5d536b" font-size="10.5">例：讀取分數、扣 50 元</text>

        <rect x="328" y="16" width="146" height="124" rx="14" fill="#f3f0ff" stroke="#7c3aed" stroke-width="1.6"/>
        <polygon points="401,24 446,50 401,76 356,50" fill="#7c3aed"/>
        <text x="401" y="54" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">是非判斷?</text>
        <text x="401" y="96" text-anchor="middle" fill="#221f33" font-size="13" font-weight="900">菱形岔路框</text>
        <text x="401" y="114" text-anchor="middle" fill="#5d536b" font-size="11">永遠問 Yes / No 問題</text>
        <text x="401" y="130" text-anchor="middle" fill="#5d536b" font-size="10.5">必有「是」與「否」兩出口</text>

        <rect x="488" y="16" width="140" height="124" rx="14" fill="#ecfdf5" stroke="#059669" stroke-width="1.6"/>
        <line x1="518" y1="50" x2="588" y2="50" stroke="#059669" stroke-width="4" stroke-linecap="round" class="svg-flow-line"/>
        <polygon points="600,50 584,40 584,60" fill="#059669"/>
        <circle r="4.5" fill="#10b981"><animateMotion dur="1.4s" repeatCount="indefinite" path="M518,50 L590,50"/></circle>
        <text x="558" y="94" text-anchor="middle" fill="#221f33" font-size="13" font-weight="900">方向箭頭線</text>
        <text x="558" y="114" text-anchor="middle" fill="#5d536b" font-size="11">串起先後順序與回圈</text>
        <text x="558" y="130" text-anchor="middle" fill="#5d536b" font-size="10.5">箭頭不能斷頭無路可走</text>
      </svg>`,

    "ops-cheat": `
      <svg viewBox="0 0 640 170" class="concept-svg" role="img" aria-label="Python 運算子與轉型圖解">
        <rect x="8" y="10" width="300" height="150" rx="16" fill="#fff8f1" stroke="#f59e0b" stroke-width="1.8"/>
        <text x="24" y="34" fill="#d97706" font-size="12.5" font-weight="900">必背 4 大關鍵運算子（以 17 與 5 為例）</text>
        <rect x="22" y="46" width="130" height="44" rx="10" fill="#fff" stroke="#f3d6b8"/>
        <text x="34" y="64" fill="#f45d48" font-family="JetBrains Mono,monospace" font-size="13" font-weight="800">17 / 5 = 3.4</text>
        <text x="34" y="81" fill="#5d536b" font-size="11">一般除法（必含小數）</text>
        <rect x="162" y="46" width="132" height="44" rx="10" fill="#fff" stroke="#f3d6b8"/>
        <text x="174" y="64" fill="#7c3aed" font-family="JetBrains Mono,monospace" font-size="13" font-weight="800">17 // 5 = 3</text>
        <text x="174" y="81" fill="#5d536b" font-size="11">整除（只取整數商）</text>
        <rect x="22" y="100" width="130" height="46" rx="10" fill="#fff" stroke="#f3d6b8"/>
        <text x="34" y="119" fill="#0284c7" font-family="JetBrains Mono,monospace" font-size="13" font-weight="800">17 % 5 = 2</text>
        <text x="34" y="136" fill="#5d536b" font-size="11">餘數（奇偶 / 24h 時差）</text>
        <rect x="162" y="100" width="132" height="46" rx="10" fill="#fff" stroke="#f3d6b8"/>
        <text x="174" y="119" fill="#059669" font-family="JetBrains Mono,monospace" font-size="13" font-weight="800">2 ** 10 = 1024</text>
        <text x="174" y="136" fill="#5d536b" font-size="11">次方運算</text>

        <rect x="324" y="10" width="308" height="150" rx="16" fill="#eef8ff" stroke="#0284c7" stroke-width="1.8"/>
        <text x="340" y="34" fill="#0284c7" font-size="12.5" font-weight="900">input() 轉型漏斗：永遠先給字串！</text>
        <rect x="340" y="52" width="90" height="42" rx="10" fill="#fdecf4" stroke="#e11d74" stroke-width="1.5"/>
        <text x="385" y="71" text-anchor="middle" fill="#e11d74" font-family="JetBrains Mono,monospace" font-size="13" font-weight="800">"2026"</text>
        <text x="385" y="86" text-anchor="middle" fill="#5d536b" font-size="10.5">str 文字</text>
        <path d="M434 73 L458 73" stroke="#0284c7" stroke-width="2.5" class="svg-flow-line"/>
        <polygon points="464,73 455,67 455,79" fill="#0284c7"/>
        <circle r="4" fill="#0ea5e9"><animateMotion dur="1.4s" repeatCount="indefinite" path="M434,73 L460,73"/></circle>
        <rect x="468" y="52" width="66" height="42" rx="10" fill="#7c3aed" class="svg-pulse-box"/>
        <text x="501" y="77" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-size="13" font-weight="800">int()</text>
        <path d="M538 73 L558 73" stroke="#059669" stroke-width="2.5" class="svg-flow-line"/>
        <polygon points="564,73 555,67 555,79" fill="#059669"/>
        <circle r="4" fill="#10b981"><animateMotion dur="1.4s" begin="0.5s" repeatCount="indefinite" path="M538,73 L560,73"/></circle>
        <rect x="568" y="52" width="50" height="42" rx="10" fill="#e6f9f1" stroke="#059669" stroke-width="1.6"/>
        <text x="593" y="71" text-anchor="middle" fill="#059669" font-family="JetBrains Mono,monospace" font-size="13" font-weight="800">2026</text>
        <text x="593" y="86" text-anchor="middle" fill="#5d536b" font-size="10">int</text>
        <rect x="340" y="108" width="278" height="38" rx="10" fill="#fff" stroke="#cce5f7"/>
        <text x="479" y="131" text-anchor="middle" fill="#221f33" font-family="JetBrains Mono,monospace" font-size="11.5" font-weight="700">"  ViP  ".strip().lower() → "vip"</text>
      </svg>`,

    "indent-tree": `
      <svg viewBox="0 0 640 164" class="concept-svg" role="img" aria-label="if elif else 決策樹與縮排結構">
        <rect x="10" y="12" width="320" height="140" rx="15" fill="#fff9f4" stroke="#f45d48" stroke-width="1.8"/>
        <text x="26" y="34" fill="#f45d48" font-size="12.5" font-weight="900">由上往下檢查，命中第一個 True 就離開！</text>
        <polygon points="105,46 182,70 105,94 28,70" fill="#fff0ed" stroke="#f45d48" stroke-width="1.8"/>
        <text x="105" y="74" text-anchor="middle" fill="#221f33" font-family="JetBrains Mono,monospace" font-size="11" font-weight="800">score &gt;= 90?</text>
        <path d="M182 70 L216 70" stroke="#059669" stroke-width="2.2"/>
        <text x="196" y="64" fill="#059669" font-size="10" font-weight="800">是</text>
        <rect x="218" y="54" width="96" height="32" rx="9" fill="#e6f9f1" stroke="#059669" stroke-width="1.6"/>
        <text x="266" y="74" text-anchor="middle" fill="#059669" font-size="12" font-weight="900">等第 A (結束)</text>
        <path d="M105 94 L105 112" stroke="#7c3aed" stroke-width="2.2"/>
        <text x="114" y="106" fill="#7c3aed" font-size="10" font-weight="800">否 → 繼續 elif</text>
        <rect x="28" y="114" width="286" height="26" rx="8" fill="#f2ecfe" stroke="#7c3aed"/>
        <text x="171" y="131" text-anchor="middle" fill="#5b21b6" font-size="11.5" font-weight="800">elif &gt;= 80 → B  |  elif &gt;= 60 → C/D  |  else → F</text>

        <rect x="346" y="12" width="284" height="140" rx="15" fill="#201e30" stroke="#7c3aed" stroke-width="1.8"/>
        <text x="364" y="36" fill="#ffd57e" font-size="12" font-weight="800">Python 縮排鐵則（4 個空白 = 管轄範圍）</text>
        <text x="364" y="62" fill="#ff9ec7" font-family="JetBrains Mono,monospace" font-size="12.5">if <tspan fill="#f7f4ff">has_ticket:</tspan></text>
        <rect x="364" y="71" width="32" height="44" rx="4" fill="rgba(52,211,153,0.22)" stroke="#34d399" stroke-dasharray="3 2"/>
        <text x="380" y="96" text-anchor="middle" fill="#7de8d0" font-size="9.5" font-weight="800">4格</text>
        <text x="404" y="88" fill="#7de8d0" font-family="JetBrains Mono,monospace" font-size="12">print("歡迎入場")</text>
        <text x="404" y="109" fill="#ff9ec7" font-family="JetBrains Mono,monospace" font-size="12">if <tspan fill="#f7f4ff">is_vip: print("VIP")</tspan></text>
        <text x="364" y="137" fill="#9a96b8" font-family="JetBrains Mono,monospace" font-size="11.5">print("這行沒縮排 → 永遠會執行")</text>
      </svg>`,

    "loop-flow": `
      <svg viewBox="0 0 640 162" class="concept-svg" role="img" aria-label="for 與 while 迴圈及 break continue 控制圖">
        <rect x="10" y="12" width="296" height="138" rx="16" fill="#fff4ec" stroke="#f45d48" stroke-width="1.8"/>
        <text x="26" y="36" fill="#f45d48" font-size="13" font-weight="900">for 迴圈：明確次數 / 走訪清單</text>
        <text x="26" y="58" fill="#221f33" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">range(5, 0, -1) → 5, 4, 3, 2, 1</text>
        <rect x="26" y="72" width="46" height="32" rx="8" fill="#f45d48"/><text x="49" y="93" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-weight="800">5</text>
        <rect x="80" y="72" width="46" height="32" rx="8" fill="#f97316"/><text x="103" y="93" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-weight="800">4</text>
        <rect x="134" y="72" width="46" height="32" rx="8" fill="#f59e0b"/><text x="157" y="93" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-weight="800">3</text>
        <rect x="188" y="72" width="46" height="32" rx="8" fill="#10b981"/><text x="211" y="93" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-weight="800">2</text>
        <rect x="242" y="72" width="46" height="32" rx="8" fill="#0ea5e9"/><text x="265" y="93" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-weight="800">1</text>
        <text x="26" y="128" fill="#5d536b" font-size="11.5">口訣：含起點、不含終點，負間隔就能倒數發射！</text>

        <rect x="322" y="12" width="308" height="138" rx="16" fill="#f3f0ff" stroke="#7c3aed" stroke-width="1.8"/>
        <text x="338" y="36" fill="#7c3aed" font-size="13" font-weight="900">while 迴圈 + break / continue 逃生口</text>
        <rect x="340" y="50" width="124" height="34" rx="10" fill="#fff" stroke="#7c3aed" stroke-width="1.6"/>
        <text x="402" y="71" text-anchor="middle" fill="#221f33" font-size="12" font-weight="800">條件成立 → 繼續</text>
        <path d="M464 67 L500 67" stroke="#e11d74" stroke-width="2.4"/>
        <rect x="502" y="50" width="112" height="34" rx="10" fill="#fdecf4" stroke="#e11d74" stroke-width="1.6"/>
        <text x="558" y="71" text-anchor="middle" fill="#e11d74" font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">break 立刻離開</text>
        <rect x="340" y="98" width="274" height="36" rx="10" fill="#e6f9f1" stroke="#059669" stroke-width="1.5"/>
        <text x="477" y="120" text-anchor="middle" fill="#047857" font-size="11.8" font-weight="800">continue = 跳過本輪剩下程式，立刻回開頭跑下一輪！</text>
      </svg>`,

    "list-methods": `
      <svg viewBox="0 0 640 166" class="concept-svg" role="img" aria-label="列表索引、修改方法與切片圖解">
        <text x="16" y="24" fill="#7c3aed" font-size="12.5" font-weight="900">列表是有雙向編號的書架（正數從 0、倒數從 -1）</text>
        <g font-family="JetBrains Mono,monospace" font-weight="800">
          <rect x="16" y="36" width="110" height="58" rx="11" fill="#fff0ed" stroke="#f45d48" stroke-width="1.8"/>
          <text x="71" y="54" text-anchor="middle" fill="#f45d48" font-size="11">[0] / [-5]</text>
          <text x="71" y="79" text-anchor="middle" fill="#221f33" font-size="15">10</text>
          <rect x="136" y="36" width="110" height="58" rx="11" fill="#e8f6fe" stroke="#0284c7" stroke-width="1.8"/>
          <text x="191" y="54" text-anchor="middle" fill="#0284c7" font-size="11">[1] / [-4]</text>
          <text x="191" y="79" text-anchor="middle" fill="#221f33" font-size="15">20</text>
          <rect x="256" y="36" width="110" height="58" rx="11" fill="#e6f9f1" stroke="#059669" stroke-width="2.4"/>
          <text x="311" y="54" text-anchor="middle" fill="#059669" font-size="11">[2] / [-3]</text>
          <text x="311" y="79" text-anchor="middle" fill="#221f33" font-size="15">30</text>
          <rect x="376" y="36" width="110" height="58" rx="11" fill="#e6f9f1" stroke="#059669" stroke-width="2.4"/>
          <text x="431" y="54" text-anchor="middle" fill="#059669" font-size="11">[3] / [-2]</text>
          <text x="431" y="79" text-anchor="middle" fill="#221f33" font-size="15">40</text>
          <rect x="496" y="36" width="128" height="58" rx="11" fill="#f2ecfe" stroke="#7c3aed" stroke-width="1.8"/>
          <text x="560" y="54" text-anchor="middle" fill="#7c3aed" font-size="11">[4] / [-1]</text>
          <text x="560" y="79" text-anchor="middle" fill="#221f33" font-size="15">50</text>
        </g>
        <rect x="16" y="108" width="296" height="48" rx="11" fill="#fff" stroke="#d8cce8"/>
        <text x="28" y="128" fill="#221f33" font-size="11.5" font-weight="800">常用工具：len()  sum()  max()  min()</text>
        <text x="28" y="146" fill="#7c3aed" font-family="JetBrains Mono,monospace" font-size="11">append(x) · insert(i,x) · pop(i) · remove(x)</text>
        <rect x="326" y="108" width="298" height="48" rx="11" fill="#ecfdf5" stroke="#059669"/>
        <text x="338" y="128" fill="#047857" font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">lst[2:4] → [30, 40] (不含尾)</text>
        <text x="338" y="146" fill="#047857" font-family="JetBrains Mono,monospace" font-size="11.5">lst[::-1] → [50, 40, 30, 20, 10] 一行反轉</text>
      </svg>`,

    "dict-map": `
      <svg viewBox="0 0 640 162" class="concept-svg" role="img" aria-label="字典鍵值對應與 map 批次轉型管線">
        <rect x="10" y="10" width="302" height="142" rx="15" fill="#fff7ee" stroke="#f59e0b" stroke-width="1.8"/>
        <text x="26" y="34" fill="#d97706" font-size="12.5" font-weight="900">字典 dict：用「鍵 Key」秒查「值 Value」</text>
        <rect x="26" y="46" width="110" height="28" rx="7" fill="#fef3c7" stroke="#f59e0b"/><text x="81" y="65" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">"Bruce"</text>
        <path d="M140 60 L176 60" stroke="#f59e0b" stroke-width="2.2"/><polygon points="182,60 173,55 173,65" fill="#f59e0b"/>
        <rect x="186" y="46" width="108" height="28" rx="7" fill="#fff" stroke="#e2d5c4"/><text x="240" y="65" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12.5" font-weight="800" fill="#059669">95</text>

        <rect x="26" y="82" width="110" height="28" rx="7" fill="#fef3c7" stroke="#f59e0b"/><text x="81" y="101" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">"Mary"</text>
        <path d="M140 96 L176 96" stroke="#f59e0b" stroke-width="2.2"/><polygon points="182,96 173,91 173,101" fill="#f59e0b"/>
        <rect x="186" y="82" width="108" height="28" rx="7" fill="#fff" stroke="#e2d5c4"/><text x="240" y="101" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12.5" font-weight="800" fill="#059669">92</text>

        <text x="26" y="136" fill="#5d536b" font-family="JetBrains Mono,monospace" font-size="11">scores["John"] = 100 新增 · del scores["Tom"] 刪除</text>

        <rect x="328" y="10" width="302" height="142" rx="15" fill="#eef8ff" stroke="#0284c7" stroke-width="1.8"/>
        <text x="344" y="34" fill="#0284c7" font-size="12.5" font-weight="900">一行轉整數清單：list(map(int, s.split()))</text>
        <rect x="344" y="48" width="270" height="26" rx="8" fill="#fff" stroke="#bae6fd"/><text x="479" y="65" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="11.5">"10 20 30"  →  .split() → ["10","20","30"]</text>
        <path d="M479 76 L479 92" stroke="#0284c7" stroke-width="2.2"/><polygon points="479,98 473,89 485,89" fill="#0284c7"/>
        <rect x="344" y="100" width="270" height="36" rx="9" fill="#e6f9f1" stroke="#059669" stroke-width="1.6"/>
        <text x="479" y="122" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12.5" font-weight="800" fill="#047857">list(map(int, ...)) → [10, 20, 30]</text>
      </svg>`,

    "func-recipe": `
      <svg viewBox="0 0 640 162" class="concept-svg" role="img" aria-label="函式參數與 return 傳送帶圖解">
        <rect x="10" y="20" width="150" height="122" rx="16" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/>
        <text x="85" y="46" text-anchor="middle" fill="#f45d48" font-size="12" font-weight="900">自變數（參數）</text>
        <text x="85" y="76" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="13.5" font-weight="800" fill="#221f33">height = 160</text>
        <text x="85" y="99" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="13.5" font-weight="800" fill="#221f33">weight = 50</text>
        <text x="85" y="125" text-anchor="middle" fill="#5d536b" font-size="11">放進食譜的材料</text>

        <path d="M166 80 L204 80" stroke="#f45d48" stroke-width="3" class="svg-flow-line"/><polygon points="212,80 201,73 201,87" fill="#f45d48"/>
        <circle r="4.5" fill="#f45d48"><animateMotion dur="1.5s" repeatCount="indefinite" path="M166,80 L206,80"/></circle>

        <rect x="218" y="14" width="204" height="134" rx="18" fill="#f2ecfe" stroke="#7c3aed" stroke-width="2.2" class="svg-pulse-box"/>
        <text x="320" y="40" text-anchor="middle" fill="#7c3aed" font-family="JetBrains Mono,monospace" font-size="12.5" font-weight="900">def bmi_calculator(h, w):</text>
        <text x="320" y="68" text-anchor="middle" fill="#221f33" font-family="JetBrains Mono,monospace" font-size="12">m = h / 100</text>
        <text x="320" y="90" text-anchor="middle" fill="#059669" font-family="JetBrains Mono,monospace" font-size="12.5" font-weight="800">return w / (m ** 2)</text>
        <text x="320" y="124" text-anchor="middle" fill="#5d536b" font-size="11">沒寫 return → 預設回傳 None</text>

        <path d="M428 80 L466 80" stroke="#059669" stroke-width="3" class="svg-flow-line"/><polygon points="474,80 463,73 463,87" fill="#059669"/>
        <circle r="4.5" fill="#10b981"><animateMotion dur="1.5s" begin="0.55s" repeatCount="indefinite" path="M428,80 L468,80"/></circle>

        <rect x="480" y="20" width="150" height="122" rx="16" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="555" y="46" text-anchor="middle" fill="#059669" font-size="12" font-weight="900">回傳值傳送帶</text>
        <text x="555" y="80" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="18" font-weight="900" fill="#221f33">19.53</text>
        <text x="555" y="106" text-anchor="middle" fill="#5d536b" font-size="11">可交給下一個函式</text>
        <text x="555" y="124" text-anchor="middle" fill="#047857" font-family="JetBrains Mono,monospace" font-size="11" font-weight="800">bmi_report(val)</text>
      </svg>`,

    "three-modules": `
      <svg viewBox="0 0 640 156" class="concept-svg" role="img" aria-label="三模組系統架構圖">
        <rect x="10" y="18" width="184" height="120" rx="16" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/>
        <text x="102" y="44" text-anchor="middle" fill="#f45d48" font-family="JetBrains Mono,monospace" font-size="13" font-weight="900">1. check_input()</text>
        <text x="102" y="68" text-anchor="middle" fill="#221f33" font-size="13" font-weight="800">守門員模組</text>
        <text x="102" y="92" text-anchor="middle" fill="#5d536b" font-size="11.5">擋掉 0 天、負數、空清單</text>
        <text x="102" y="112" text-anchor="middle" fill="#5d536b" font-size="11.5">先清洗髒資料再放行</text>

        <path d="M200 78 L222 78" stroke="#f45d48" stroke-width="3" class="svg-flow-line"/><polygon points="228,78 218,72 218,84" fill="#f45d48"/>
        <circle r="4" fill="#f45d48"><animateMotion dur="1.4s" repeatCount="indefinite" path="M200,78 L224,78"/></circle>

        <rect x="232" y="18" width="176" height="120" rx="16" fill="#eef8ff" stroke="#0284c7" stroke-width="2" class="svg-pulse-box"/>
        <text x="320" y="44" text-anchor="middle" fill="#0284c7" font-family="JetBrains Mono,monospace" font-size="13" font-weight="900">2. solve_core()</text>
        <text x="320" y="68" text-anchor="middle" fill="#221f33" font-size="13" font-weight="800">核心演算法大腦</text>
        <text x="320" y="92" text-anchor="middle" fill="#5d536b" font-size="11.5">排序、加權、統計或搜尋</text>
        <text x="320" y="112" text-anchor="middle" fill="#5d536b" font-size="11.5">只回傳乾淨結構化資料</text>

        <path d="M414 78 L436 78" stroke="#059669" stroke-width="3" class="svg-flow-line"/><polygon points="442,78 432,72 432,84" fill="#059669"/>
        <circle r="4" fill="#10b981"><animateMotion dur="1.4s" begin="0.5s" repeatCount="indefinite" path="M414,78 L438,78"/></circle>

        <rect x="446" y="18" width="184" height="120" rx="16" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="538" y="44" text-anchor="middle" fill="#059669" font-family="JetBrains Mono,monospace" font-size="13" font-weight="900">3. render_card()</text>
        <text x="538" y="68" text-anchor="middle" fill="#221f33" font-size="13" font-weight="800">視覺介面輸出</text>
        <text x="538" y="92" text-anchor="middle" fill="#5d536b" font-size="11.5">長條圖、2D 星圖、警示卡</text>
        <text x="538" y="112" text-anchor="middle" fill="#5d536b" font-size="11.5">改外觀絕不弄壞演算法</text>
      </svg>`,
  };

  global.LP_DIAGRAMS = {
    render(id) {
      return DIAGRAMS[id] || "";
    },
    icon(name) {
      return ICONS[name] || "";
    },
    keys() {
      return Object.keys(DIAGRAMS);
    },
  };
})(window);
