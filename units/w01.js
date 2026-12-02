// Workshop 01: AI Era Systems Thinking, Algorithm Anatomy, Binary Efficiency & First Live Python
(function () {
  "use strict";
  window.LP_COURSE.registerUnit({
    id: "w01-ai-era-systems",
    order: 1,
    badge: "主題工作坊 01",
    themeColor: "#e85d4a",
    shortTitle: "AI 時代的系統思維與拆解",
    title: "AI 已經會寫程式了，為什麼還要學寫程式？",
    subtitle: "從拆解 Google 地圖與 Spotify 開始，建立演算法五特性、二進位效率與你的第一個互動 Python 系統。",
    heroImage: "/assets/hero-bright-studio.jpg",
    duration: "可依課堂進度彈性進行（含投影片互動練習＋獨立 AI 協作作業）",
    tags: ["問題拆解", "演算法五特性", "二進位效率", "Python 第一步", "AI 協作法則"],
    keyTakeaways: [
      "傑文斯悖論：當工具讓寫程式變便宜，真正稀缺且高價值的，是能拆解問題、定義規格並驗收 AI 程式碼的人。",
      "演算法不是玄學，它必須同時滿足五大鐵律：輸入、輸出、明確性、有限性、有效性，缺一就會出包。",
      "二進位（2 的次方：1, 2, 4, 8, 16, 32）能用最少的元素組合出任何整數，這正是電腦底層高效運作的祕密。",
      "AI 協作五步驟：定規格 → 親手寫核心 → 帶架構請 AI 擴充 → 逐行口譯審查 → 極端測資驗收。",
    ],
    slides: [
      {
        id: "w01-s01",
        step: "情境開場",
        kind: "story",
        title: "AI 3 秒就能吐出 50 行程式碼，那我們還坐在這裡學什麼？",
        lead: "想像兩個真實場景：翻譯軟體已經能瞬間翻完一整篇英文論文，為什麼頂尖大學依然重視語言與邏輯表達？計算機早就比人腦快百萬倍，為什麼工程師依然要懂數學模型？",
        heroImage: "/assets/motivation-ai-era.jpg",
        cards: [
          {
            tone: "coral",
            label: "經濟學的傑文斯悖論（Jevons Paradox）",
            body: "19 世紀蒸汽機效率提升後，煤炭總消耗量沒有減少，反而暴增——因為成本變低，大家把蒸汽機用在更多地方。AI 讓「打字產出程式碼」變便宜，軟體系統的數量與複雜度反而爆炸性成長，<strong>懂底層邏輯、能指揮並驗收 AI 的人需求只會倍增</strong>。",
          },
          {
            tone: "plum",
            label: "「寫程式」vs「會設計系統」的真正分野",
            body: "只會把題目貼給 AI 複製貼上的人，只要 AI 出現一個沒有報錯卻算錯錢的「沉默 Bug（Silent Bug）」，完全看不出問題在哪裡。這門課要訓練你的，是<strong>透視程式碼的眼睛、拆解複雜問題的架構力，以及駕馭 AI 的驗收力</strong>。",
          },
        ],
        callout: {
          tone: "mint",
          title: "這堂課的黃金操作方式",
          text: "接下來的所有觀念投影片裡，都直接內建了「互動實驗」、「程式碼識讀」、「運算思維挑戰」與「即時 Python 實作」。你寫下的每一行程式碼與筆記都會自動同步到雲端帳號，下課也能隨時登入複習！",
        },
        teacherNote: "開場先讓學生自由分享：最近有沒有用過 ChatGPT / Gemini 寫程式或解題？遇過 AI 自信滿滿卻算錯的經驗嗎？藉此拉出「能驗證比能生成更重要」的核心主軸。",
      },
      {
        id: "w01-s02",
        step: "系統拆解",
        kind: "experiment",
        widget: "app-decomposer",
        title: "拆解你每天都在用的 App：從畫面背後看見演算法",
        lead: "任何看似神奇的軟體，剝開漂亮介面後都只有三個零件：輸入資料（Input）→ 核心演算法步驟（Algorithm）→ 產出結果（Output）。點擊下方切換三個真實 App，觀察它們的底層骨架，並特別注意「如果直接請 AI 寫，最容易踩到什麼漏洞」：",
        callout: {
          tone: "plum",
          title: "思考題（課堂口頭討論）",
          text: "挑一個你手機裡最常打開的 App（例如 IG 限動排序、YouTube 推薦、手搖飲點餐系統），試著說出它收了哪 3 個 Input、中間做了什麼排序或篩選規則、以及可能被哪些怪資料（邊界條件）弄壞？",
        },
        teacherNote: "帶學生實際切換 Google 地圖、Spotify 與外送平台三個分頁，特別強調『AI 誤判漏洞』欄位——這會直接呼應後面章節的邊界條件與防呆設計。",
      },
      {
        id: "w01-s03",
        step: "核心觀念",
        kind: "concept",
        title: "什麼才配叫做「演算法」？五大黃金鐵律與反例診斷",
        lead: "很多人以為演算法是高深的微積分，其實「演算法（Algorithm）」就是一組<strong>讓沒有常識的電腦也能百分百精準執行</strong>的解題步驟。少掉以下任何一條，程式就會當機、卡死或算出垃圾：",
        cards: [
          {
            tone: "sky",
            label: "1. 輸入（Input）與 2. 輸出（Output）",
            body: "演算法可以有 0 個或多個輸入（例如查詢天氣需輸入城市），但<strong>至少要有 1 個明確輸出</strong>。如果程式算了半天什麼都不回傳也不顯示，等於白做工。",
          },
          {
            tone: "coral",
            label: "3. 明確性（Definiteness）——最常被人類忽略！",
            body: "反例：食譜寫「加鹽少許、炒至微焦」。人類懂什麼叫少許，電腦完全不懂！正確寫法必須精確量化：「加入 2 公克鹽，以 180°C 加熱 90 秒」。",
          },
          {
            tone: "plum",
            label: "4. 有限性（Finiteness）",
            body: "演算法必須在<strong>有限步驟內結束</strong>。如果條件寫錯導致永遠繞圈圈（無窮迴圈），手機會發燙卡死、雲端伺服器帳單會爆表。",
          },
          {
            tone: "mint",
            label: "5. 有效性（Effectiveness）",
            body: "每一步都必須是電腦<strong>實際做得到的基本動作</strong>。寫「請電腦預測明天台積電漲停價」不是有效步驟，但「計算過去 20 天收盤平均價」才是有效步驟。",
          },
        ],
        anatomy: {
          title: "從日常問題變成演算法：計算 1 + 2 + 3 + ... + 100",
          code: `# 方法 A：暴力累加（要做 100 次加法）
total = 0
for n in range(1, 101):
    total = total + n
print("累加結果:", total)

# 方法 B：高斯公式（不論 n 多大，永遠只做 3 次運算！）
n = 100
gauss_total = n * (n + 1) // 2
print("高斯公式:", gauss_total)`,
          lines: [
            "兩個方法都滿足五大特性、結果完全一樣（5050），但「效率」天差地遠！",
            "當 n = 100，方法 A 做 100 次加法；若 n = 10 億，方法 A 要跑數十秒，方法 B 只要 0.000001 秒！",
            "運算思維不只追求「跑得出來」，更追求「找到更聰明的結構與效率」。",
          ],
        },
        teacherNote: "這頁是整個課程的思維定錨：讓學生看見同樣解出 5050，演算法設計的差距可以放大到十億倍。",
      },
      {
        id: "w01-s04",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r01",
        title: "識讀暖身：高斯速算公式的運算順序",
        lead: "先不要用電腦跑！用你的大腦當 Python 直譯器，逐行追蹤變數值並預測螢幕輸出：",
        code: `n = 100
total = n * (n + 1) // 2
print("總和 =", total)`,
        question: "這段 Python 程式執行完後，螢幕上會印出什麼？",
        options: [
          "總和 = 5000",
          "總和 = 5050",
          "總和 = 5050.0",
          "會發生語法錯誤（SyntaxError）",
        ],
        correct: 1,
        trace: [
          "第 1 行：將整數 100 放進變數 n。",
          "第 2 行：先算括號內 (n + 1) = 101，再算 100 * 101 = 10100，最後用整數除法 // 2 得整數 5050。",
          "第 3 行：print() 用逗號連接兩個項目時，會自動中間補一個空白，印出「總和 = 5050」。",
        ],
        takeaway: "單斜線 / 會產出小數 5050.0；雙斜線 // 則是「整數商除法」，保留乾淨整數 5050！",
      },
      {
        id: "w01-s05",
        step: "互動體驗",
        kind: "experiment",
        widget: "synth-studio",
        title: "先玩再學：用 6 行 Python 驅動瀏覽器合成器！",
        lead: "程式不只是黑底白字的數學題——只要改變資料，同一套引擎就能發出完全不同的旋律！試著修改下方節拍或音符（例如把 C4 改成 G4、把 tempo 調快），立刻按執行聽聽看：",
        starterCode: `import json

# 試著修改 BPM 速度，或更改音符名稱（C4, D4, E4, F4, G4, A4, B4, C5）！
tempo = 132
melody = [
    {"note": "C4", "beats": 0.5},
    {"note": "E4", "beats": 0.5},
    {"note": "G4", "beats": 0.5},
    {"note": "C5", "beats": 1.0},
    {"note": "A4", "beats": 0.5},
    {"note": "G4", "beats": 1.0},
]
print("__SYNTH__" + json.dumps({"tempo": tempo, "notes": melody}))`,
        callout: {
          tone: "sky",
          title: "你剛剛其實已經看見軟體工程的精髓",
          text: "上面的 Python 程式把你的創意（資料 `tempo` 與 `melody`）打包成結構化 JSON，交給網頁音效引擎演奏。後面幾堂課，你會把這背後的每一個括號、字典、串列與迴圈全部摸透！",
        },
        teacherNote: "讓學生親自改 2 個音符或把 tempo 改成 180，聽到即時變化會大幅降低對程式碼的陌生感。",
      },
      {
        id: "w01-s06",
        step: "思考挑戰",
        kind: "bebras",
        bebrasId: "b01",
        title: "運算思維挑戰：37 公升飲料，最少需要幾個瓶子？",
        lead: "先別急著寫程式，這是一道經典的國際運算思維謎題——它背後藏著全宇宙所有電腦儲存數字的終極密碼：",
        story: "海狸飲料店準備了 6 種不同容量的空瓶：32L、16L、8L、4L、2L、1L（每種容量只有 1 個瓶子）。現在要剛好裝走 37 公升檸檬汁，規定每個拿走的瓶子都必須裝全滿，請問「最少」要拿幾個瓶子？",
        visualType: "bottles-37",
        question: "要把 37 公升剛剛好裝滿帶走，最少需要幾個瓶子？",
        options: [
          "2 個瓶子",
          "3 個瓶子（32L + 4L + 1L）",
          "4 個瓶子（16L + 16L + 4L + 1L）",
          "5 個瓶子",
        ],
        correct: 1,
        hint: "從「不超過剩餘公升數的最大瓶子」開始拿（貪婪演算法）：先拿 32L，還剩 37 - 32 = 5L，接下來 16L、8L 都太大，要拿哪兩個？",
        explain: "37 = 32 + 4 + 1，剛好只要 3 個瓶子！如果你把「有拿寫 1、沒拿寫 0」，從 32L 到 1L 依序排出來就是 100101——這正是十進位 37 的二進位表示法（1×32 + 0×16 + 0×8 + 1×4 + 0×2 + 1×1 = 37）！任何 1～63 的整數，用這 6 個瓶子都有「唯一一種」裝法。",
        notePrompt: "用你自己的話寫下：如果今天要裝 45 公升，需要拿哪幾個瓶子？寫成 6 位二進位是多少？",
      },
      {
        id: "w01-s07",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r02",
        title: "識讀陷阱：字串拼接 vs 數學加法",
        lead: "在 Python 世界裡，有沒有加上引號 `\" \"` 是完全不同的宇宙！預測這兩行會印出什麼：",
        code: `print(10 + 20)
print("10" + "20")`,
        question: "這兩行分別會印出什麼結果？",
        options: [
          "兩行都印出 30",
          "第一行 30，第二行 1020",
          "第一行 30，第二行報錯 TypeError",
          "第一行 1020，第二行 30",
        ],
        correct: 1,
        trace: [
          "第 1 行：10 和 20 沒有引號，是整數（int），+ 代表數學加法 → 30。",
          "第 2 行：\"10\" 和 \"20\" 被引號包起來，是文字字串（str），+ 代表「把兩段文字黏在一起」→ \"1020\"。",
        ],
        takeaway: "加號 + 會看兩邊的資料型態決定動作：數字相加、字串相黏；但如果一邊數字一邊字串（10 + \"20\"）就會立刻報 TypeError！",
      },
      {
        id: "w01-s08",
        step: "實作關卡",
        kind: "code",
        labId: "d07a",
        title: "動手寫程式 1：建立個人系統名片與運算變數",
        lead: "親手打下你的第一段通過自動裁判驗證的 Python 程式！不需要寫函式，只要照規格定義好三個變數並計算總時間：",
        desc: "請建立三個變數：<code>course_name</code> 設為字串 <code>\"Telearn Python\"</code>、<code>lessons</code> 設為整數 <code>6</code>、<code>minutes_each</code> 設為整數 <code>45</code>，再計算 <code>total_minutes = lessons * minutes_each</code>。",
        starter: `# 定義你的第一組變數，並算出總學習分鐘數
course_name = "Telearn Python"
lessons = 6
minutes_each = 45

# 請完成下一行算式：
total_minutes = 0
print(course_name, "總計", total_minutes, "分鐘")`,
        solution: `course_name = "Telearn Python"
lessons = 6
minutes_each = 45
total_minutes = lessons * minutes_each
print(course_name, "總計", total_minutes, "分鐘")`,
        hint: "把 total_minutes = 0 改成 total_minutes = lessons * minutes_each，按下「執行並存檔」讓裁判檢驗！",
        tests: [
          { label: "course_name 為 'Telearn Python'", expr: "course_name", expected: "'Telearn Python'" },
          { label: "lessons 為 6 且 minutes_each 為 45", expr: "(lessons, minutes_each)", expected: "(6, 45)" },
          { label: "total_minutes 計算正確 (270)", expr: "total_minutes", expected: "270" },
        ],
      },
      {
        id: "w01-s09",
        step: "實作關卡",
        kind: "code",
        labId: "d07b",
        title: "動手寫程式 2：用 3 行 Python 實作 37L 貪婪分瓶演算法！",
        lead: "剛才用手算出 37L 需要幾個 32L、4L、1L 瓶子，現在用 Python 的整數除法 `//`（拿幾瓶）與取餘數 `%`（還剩幾公升）讓電腦自動幫你算任何公升數！",
        desc: "給定 <code>liters = 37</code>，請依序用 <code>//</code> 和 <code>%</code> 算出 <code>b32</code>、<code>b16</code>、<code>b8</code>、<code>b4</code>、<code>b2</code>、<code>b1</code>（每個值為 0 或 1），並算出總瓶數 <code>total_bottles</code>。",
        starter: `liters = 37
rem = liters

b32 = rem // 32
rem = rem % 32

b16 = rem // 16
rem = rem % 16

b8 = rem // 8
rem = rem % 8

# 請接續完成 4L, 2L, 1L 與 total_bottles：
b4 = 0
b2 = 0
b1 = 0
total_bottles = b32 + b16 + b8 + b4 + b2 + b1
print("二進位:", b32, b16, b8, b4, b2, b1, "| 總瓶數:", total_bottles)`,
        solution: `liters = 37
rem = liters
b32 = rem // 32; rem = rem % 32
b16 = rem // 16; rem = rem % 16
b8 = rem // 8; rem = rem % 8
b4 = rem // 4; rem = rem % 4
b2 = rem // 2; rem = rem % 2
b1 = rem
total_bottles = b32 + b16 + b8 + b4 + b2 + b1
print("二進位:", b32, b16, b8, b4, b2, b1, "| 總瓶數:", total_bottles)`,
        hint: "照著 b8 的寫法：b4 = rem // 4 接著 rem = rem % 4；b2 = rem // 2 接著 rem = rem % 2；最後剩下的 rem 就是 b1！",
        tests: [
          { label: "32L/16L/8L 判斷正確 (1, 0, 0)", expr: "(b32, b16, b8)", expected: "(1, 0, 0)" },
          { label: "4L/2L/1L 判斷正確 (1, 0, 1)", expr: "(b4, b2, b1)", expected: "(1, 0, 1)" },
          { label: "total_bottles 總瓶數為 3", expr: "total_bottles", expected: "3" },
        ],
      },
      {
        id: "w01-s10",
        step: "AI 協作法則",
        kind: "concept",
        title: "人機協作 5 步驟：把 AI 當「超強實習生」，你當「系統主廚」",
        lead: "未來你一定會跟 AI 一起寫程式。但怎麼合作才不會被 AI 牽著鼻子走、甚至讓自己變笨？記住這套貫穿所有專題與作業的 5 步驟工作流：",
        cards: [
          { tone: "coral", label: "Step 1 · 先定規格（Spec First）", body: "開口問 AI 前，先寫下輸入是什麼、輸出長什麼樣、以及 2 個最容易出錯的極端情境。" },
          { tone: "plum", label: "Step 2 · 親手寫核心（Core by Human）", body: "最關鍵的 5～15 行演算法核心自己先寫一次，大腦建立底層地圖後才看得懂 AI 寫對還是寫錯。" },
          { tone: "sky", label: "Step 3 · 帶架構請 AI 擴充", body: "把你的規格與核心貼給 AI，請它幫忙補齊輸入檢查、格式化輸出或邊界測試案例，而不是丟一句「幫我寫一個 App」。" },
          { tone: "mint", label: "Step 4 & 5 · 逐行口譯審查 ＋ 魔鬼測資驗收", body: "AI 寫的每一行你都要能用白話解釋；解釋不出來的程式碼絕不交件，並親手丟入 0、負數、亂碼測試驗證！" },
        ],
        callout: {
          tone: "amber",
          title: "本主題課後作業已就緒！",
          text: "完成這份投影片的所有練習後，請前往「課後作業與 AI 協作」頁面，完成本主題的實戰拆解與 AI 審查作業並領取雲端繳交收據！",
        },
        teacherNote: "結束第一個主題前，帶學生點一次右上角『課後作業與 AI 協作』，讓學生清楚區分『投影片內的即時練習』與『課後要正式繳交收據的 AI 協作作業』。",
      },
    ],
    assignment: {
      id: "hw-w01",
      title: "作業 01｜拆解真實 App 演算法＋二進位分瓶器強化（AI 協作任務）",
      summary: "寫一個能接受任意 1～63 公升飲料、自動計算最少瓶數與 6 位二進位密碼的 Python 工具，並與 AI 合作挑戰 2 種邊界漏洞（例如輸入 0 公升、超過 63 公升或小數）。",
      scenario: "飲料店老闆覺得手動算 37L 太慢，請你寫一個 Python 計算程式，只要更改 liters 的數字，就能印出「需要拿哪幾個瓶子」、「總共幾瓶」以及「6 位二進位字串」。此外，請挑選一個你日常使用的 App，分析它的 Input / Algorithm / Output，並請 AI 幫你找出 1 個它最可能失靈的極端情境。",
      starterCode: `# 作業 01：任意公升數（1~63L）二進位最少瓶數計算器
def pack_bottles(liters):
    # TODO 1：加入邊界檢查（若 liters < 1 或 liters > 63，回傳錯誤訊息字典）
    # TODO 2：算出 32L, 16L, 8L, 4L, 2L, 1L 各需幾瓶，以及 6 位二進位字串
    rem = liters
    bits = []
    used = []
    for size in [32, 16, 8, 4, 2, 1]:
        take = rem // size
        rem = rem % size
        bits.append(str(take))
        if take == 1:
            used.append(f"{size}L")
    return {
        "liters": liters,
        "bottles": used,
        "count": len(used),
        "binary": "".join(bits),
    }

# 測試多組案例（請自行加上 0、64 等極端案例測試！）
for test_val in [37, 45, 63]:
    print(pack_bottles(test_val))`,
      rubric: [
        "正確性：37L、45L、63L 都能正確輸出瓶子清單、最少瓶數與 6 位二進位字串。",
        "邊界防呆：當輸入 0、負數或大於 63 時，程式不會算出錯的 7 位數字，而是給出明確提示。",
        "AI 協作紀錄：清楚寫出你給 AI 的規格提問、AI 提出的建議，以及你親手驗證與修改的地方。",
      ],
      aiPromptGuide: "範例提問思路：「我寫了一個用 32/16/8/4/2/1 公升瓶子裝飲料的 Python 函式 pack_bottles(liters)。請扮演嚴格的測試工程師，幫我列出 4 個最容易弄壞這個函式的極端輸入，先不要直接重寫我的全部程式碼，只告訴我漏洞原理。」",
    },
  });
})();
