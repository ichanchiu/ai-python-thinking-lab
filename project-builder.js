// Shared 4-Theme x 5-Stage Guided Hands-On Project Progression (Lessons 2-6 + /lab + /studio)
// Philosophy: NEVER pre-finish the student's code! Every stage gives clear steps, a minimal blank scaffold,
// teacher-student live test challenges, real automated verification, and unlocks the web-app export only
// after the student builds the real Python logic step by step.
(function (global) {
  "use strict";

  const THEMES = [
    {
      id: "bookshop",
      badge: "閱讀 × 設計",
      name: "A｜個人選書誌",
      fullName: "A｜我的個人選書誌 ＆ 心情抽書機",
      accent: "#143d32",
    },
    {
      id: "poster",
      badge: "設計 × 程式",
      name: "B｜金句海報配色",
      fullName: "B｜閱讀金句海報 × 配色對比度品管師",
      accent: "#9c4221",
    },
    {
      id: "quiz",
      badge: "互動出題",
      name: "C｜三題考倒老師",
      fullName: "C｜三題考倒老師（客製互動測驗）",
      accent: "#5b3e96",
    },
    {
      id: "stickers",
      badge: "生活決策",
      name: "D｜社團貼紙比價",
      fullName: "D｜社團貼紙比價神器（含交叉圖）",
      accent: "#0c5580",
    },
  ];

  const STAGE_META = [
    { stage: 1, lesson: "Lesson 2", label: "L2 變數與算式" },
    { stage: 2, lesson: "Lesson 3", label: "L3 if/elif 判斷" },
    { stage: 3, lesson: "Lesson 4", label: "L4 for/while 批次" },
    { stage: 4, lesson: "Lesson 5", label: "L5 dict × AI 驗收" },
    { stage: 5, lesson: "Lesson 6", label: "L6 def × 匯出網頁" },
  ];

  const STAGES = {
    // =========================================================================
    // THEME A: PERSONAL BOOKSHOP (Reading x Design)
    // =========================================================================
    bookshop: {
      1: {
        title: "第 1 關｜親手印出我的第一張閱讀進度卡",
        concepts: ["變數與型別 (str / int)", "整除 // 與餘數 %", "f-string 排版印出"],
        goal: "從零建立一本妳喜歡的書的資料變數，自己算出「每天讀固定頁數需要幾天、最後一天剩幾頁」，印出第一張文字書卡。",
        steps: [
          "建立 4 個變數：<code>title</code>（書名文字）、<code>author</code>（作者）、<code>pages</code>（總頁數整數）、<code>per_day</code>（每天讀幾頁）。",
          "用整除 <code>//</code> 算出完整天數 <code>full_days = pages // per_day</code>，用餘數 <code>%</code> 算出零頭頁數 <code>left_pages = pages % per_day</code>。",
          "用 <code>print(f\"...\")</code> 印出書名、作者、以及幾天能讀完這本書！",
        ],
        interactTip: "師生互動：把 <code>pages</code> 和 <code>per_day</code> 換成妳書包裡或房間床頭那本書的真實頁數，看看這週讀不讀得完！",
        sampleOut: "總頁數 128 頁｜每天看 20 頁 → 需 6 天，最後一天剩 8 頁！",
        labTips: "文字記得加引號（如 `title = \"小王子\"`），數字不加引號（`pages = 128`）；整除商用 `//`、餘數用 `%`；印出時在引號前加 `f`，用 `{變數名}` 插入變數。",
        hint: "整除用 //、餘數用 %，例如 245 // 30 會得到 8 天，245 % 30 會得到剩 5 頁。",
        starter: `# 第 1 關（變數與算術）：完全由妳自己填寫這本書的資料與算式！
# 步驟 1：建立 title, author, pages, per_day 四個變數（請換成妳自己喜歡的書）
title = ""
author = ""
pages = 0
per_day = 0

# 步驟 2：用 // 和 % 計算 full_days（完整天數）與 left_pages（剩餘頁數）


# 步驟 3：用 print(f"...") 印出妳的第一張閱讀進度卡！
`,
        solution: `title = "小王子"
author = "聖修伯里"
pages = 128
per_day = 20

full_days = pages // per_day
left_pages = pages % per_day

print(f"=== 閱讀進度卡：《{title}》({author}) ===")
print(f"總頁數 {pages} 頁｜每天看 {per_day} 頁 → 需 {full_days} 天，最後一天剩 {left_pages} 頁！")`,
        mustContain: ["//", "%", "print("],
        assertCode: `assert isinstance(title, str) and len(title.strip()) > 0, "請幫 title 填入書名！"\nassert isinstance(pages, int) and pages > 0, "pages 必須是大於 0 的整數！"\nassert isinstance(per_day, int) and per_day > 0, "per_day 必須是大於 0 的整數！"\nassert full_days == pages // per_day and left_pages == pages % per_day, "再檢查一下 full_days (//) 和 left_pages (%) 的算式！"`,
      },
      2: {
        title: "第 2 關｜裝上選書大腦：依「心情 ＋ 時間」寫出 if / elif 推薦規則",
        concepts: ["input().strip()", "if / elif / else", "and 複合條件", "未知輸入防呆"],
        goal: "讓程式聽懂使用者的心情和空閒時間，寫出妳自己的推薦邏輯，還要擋住亂輸入！",
        steps: [
          "保留上方讀取 <code>mood</code> 和 <code>free_mins</code>（轉成 <code>int</code>）的兩行。",
          "自己寫 <code>if / elif / else</code>：至少設計 3 種心情推薦（其中 1 個加入複合條件，例如 <code>mood == \"想靜一靜\" and free_mins &lt; 30</code> 就推短篇散文！）。",
          "最後一定要有 <code>else:</code> 處理打錯字或清單外的心情，不要讓程式沉默或當機。",
        ],
        interactTip: "師生互動：寫完後換老師坐下來試用！讓老師故意輸入「超想睡」或 15 分鐘，看看妳寫的規則反應夠不夠聰明。",
        sampleOut: "（輸入「想靜一靜」與「25」）→ 時間不多又想放空，推薦翻 10 頁《小王子》短章節！",
        labTips: "比較相等用兩個等號 `==`，同時成立用 `and`（例：`if mood == \"想靜一靜\" and free_mins < 30:`）；句尾必加英文冒號 `:`，下一行向右縮排 4 格（按 Tab）；可修改上方「預設 input() 測資」測試不同輸入。",
        hint: "記得冒號 : 與下一行 4 格縮排！複合條件寫法：if mood == \"想靜一靜\" and free_mins < 30:",
        presetInputs: ["想靜一靜", "25"],
        starter: `# 第 2 關（if / elif / else）：親手寫出妳的選書判斷大腦！
mood = input("今天心情？（想靜一靜 / 需要靈感 / 想看故事）：").strip()
free_mins = int(input("現在有幾分鐘可以讀？"))

# 步驟 2–3：從這裡開始親手寫出 if / elif / else 判斷（至少包含 1 個 and 條件與 1 個 else 防呆）！
`,
        solution: `mood = input("今天心情？（想靜一靜 / 需要靈感 / 想看故事）：").strip()
free_mins = int(input("現在有幾分鐘可以讀？"))

if mood == "想靜一靜" and free_mins < 30:
    print("時間不多又想放空 → 推薦翻 10 頁《小王子》短章節！")
elif mood == "想靜一靜":
    print("有充裕時間靜心 → 推薦《小王子》配一杯熱茶。")
elif mood == "需要靈感":
    print("設計靈感充電 → 推薦《設計的心理學》！")
elif mood == "想看故事":
    print("沉浸好故事 → 推薦《解憂雜貨店》！")
else:
    print("沒聽過這個心情，但還是推薦妳今天隨手翻開桌邊的一本書！")`,
        mustContain: ["if ", "elif ", "else:", "print("],
        assertCode: `assert isinstance(free_mins, int), "free_mins 要轉成整數！"`,
      },
      3: {
        title: "第 3 關｜不再複製貼上！用 for 迴圈篩選整份書單",
        concepts: ["for 走訪清單", "條件篩選收集 picked.append()", "累加總閱讀時間"],
        goal: "書單變多時不能一直複製貼上 `if`！親手寫一個 `for` 迴圈，自動挑出「45 分鐘內讀得完」的書並計算總數。",
        steps: [
          "先在迴圈外建立空清單 <code>quick_books = []</code> 與累加器 <code>total_mins = 0</code>。",
          "寫 <code>for title, mood, mins in books:</code>，累加每本書時間到 <code>total_mins</code>。",
          "在迴圈內加上 <code>if mins &lt;= limit:</code>，把書名 <code>quick_books.append(title)</code>，最後印出篩選結果與總分鐘數！",
        ],
        interactTip: "師生互動：把 <code>books</code> 裡的書換成妳自己的清單，再把 <code>limit</code> 改成 30 或 60，感受改 1 個數字重算全書單的威力！",
        sampleOut: "全部書單總閱讀分鐘： 165 ／ 45 分鐘內可讀的書： ['小王子', '設計的心理學', '原子習慣']",
        labTips: "`quick_books = []` 與 `total_mins = 0` 一定要寫在 `for` 迴圈外面，否則每輪都會被歸零；拆包語法 `for title, mood, mins in books:` 一次取出三欄；累加用 `total_mins += mins`，加入清單用 `quick_books.append(title)`。",
        hint: "記得把 quick_books = [] 和 total_mins = 0 放在 for 迴圈「外面」，否則每輪都會被清空！",
        starter: `# 第 3 關（for 迴圈 ＋ 條件收集）：先準備書單，但篩選迴圈請妳親手寫！
books = [
    ["小王子", "想靜一靜", 35],
    ["設計的心理學", "需要靈感", 45],
    ["解憂雜貨店", "想看故事", 60],
    ["原子習慣", "需要靈感", 25],
]
limit = 45

# 步驟 1：建立空清單 quick_books 與累加器 total_mins


# 步驟 2–3：親手寫 for 迴圈走訪 books，累計 total_mins 並把 mins <= limit 的書名收進 quick_books！


print("全部書單總閱讀分鐘：", total_mins)
print(f"{limit} 分鐘內可讀的書：", quick_books)
`,
        solution: `books = [
    ["小王子", "想靜一靜", 35],
    ["設計的心理學", "需要靈感", 45],
    ["解憂雜貨店", "想看故事", 60],
    ["原子習慣", "需要靈感", 25],
]
limit = 45

quick_books = []
total_mins = 0

for title, mood, mins in books:
    total_mins += mins
    if mins <= limit:
        quick_books.append(title)

print("全部書單總閱讀分鐘：", total_mins)
print(f"{limit} 分鐘內可讀的書：", quick_books)`,
        mustContain: ["for ", "append(", "if "],
        assertCode: `assert total_mins == sum(b[2] for b in books), f"total_mins 應該是 {sum(b[2] for b in books)}，再檢查累加！"\nassert quick_books == [b[0] for b in books if b[2] <= limit], "quick_books 篩選結果還不完全正確喔！"`,
      },
      4: {
        title: "第 4 關｜dict 規格 × 叫 AI 生書單 × 親手寫驗收抓包程式！",
        concepts: ["dict 鍵值存取", ".get() 安全防呆", "AI 協作資料驗證"],
        goal: "先問 AI 幫妳多生幾本同格式的書，再親手寫一小段「書單守門員」迴圈，把漏書名或時間 <= 0 的壞資料抓出來！",
        steps: [
          "觀察下方 <code>raw_books</code>（裡面故意藏了 2 筆 AI 可能會寫壞的髒資料：沒書名、負數時間！）。",
          "建立 <code>valid_books = []</code> 與 <code>bad_count = 0</code>。",
          "親手寫 <code>for b in raw_books:</code>：用 <code>b.get(\"title\", \"\").strip()</code> 檢查有書名且 <code>b.get(\"mins\", 0) &gt; 0</code> 才收進 <code>valid_books</code>，否則 <code>bad_count += 1</code>！",
        ],
        interactTip: "AI 協作挑戰：寫通後，真的去問 AI「用 {title, author, mood, mins, color, quote} 格式推薦 3 本我會喜歡的書」，貼進 raw_books 看看妳的守門員會不會放行！",
        sampleOut: "驗收完成！合格 2 本，成功攔截 2 筆異常資料！",
        labTips: "從字典安全取值用 `b.get(\"title\", \"\").strip()`（找不到鍵也不會當機）；同時確認書名非空且分鐘數為正整數：`if t and isinstance(m, int) and m > 0:`；通過後也可把 AI 生出的 3 本書貼進 `raw_books` 測試驗收。",
        hint: "判斷條件：title_ok = bool(str(b.get('title', '')).strip()) 且 mins_ok = isinstance(b.get('mins'), int) and b['mins'] > 0。",
        starter: `# 第 4 關（dict ＋ 驗收 AI 資料）：下方模擬 AI 吐出來的書單，藏了 2 筆壞資料！
raw_books = [
    {"title": "小王子", "author": "聖修伯里", "mood": "想靜一靜", "mins": 35, "color": "#143d32", "quote": "用心才能看清。"},
    {"title": "", "author": "未知", "mood": "靈感", "mins": 20},
    {"title": "設計的心理學", "author": "Don Norman", "mood": "需要靈感", "mins": 45, "color": "#b45309", "quote": "好設計會說話。"},
    {"title": "怪資料書", "author": "AI失誤", "mood": "故事", "mins": -15},
]

valid_books = []
bad_count = 0

# 步驟 3：親手寫 for 迴圈，檢查 title 非空且 mins > 0 才加入 valid_books，壞資料計入 bad_count！


print(f"驗收完成！合格 {len(valid_books)} 本，成功攔截 {bad_count} 筆異常資料！")
`,
        solution: `raw_books = [
    {"title": "小王子", "author": "聖修伯里", "mood": "想靜一靜", "mins": 35, "color": "#143d32", "quote": "用心才能看清。"},
    {"title": "", "author": "未知", "mood": "靈感", "mins": 20},
    {"title": "設計的心理學", "author": "Don Norman", "mood": "需要靈感", "mins": 45, "color": "#b45309", "quote": "好設計會說話。"},
    {"title": "怪資料書", "author": "AI失誤", "mood": "故事", "mins": -15},
]

valid_books = []
bad_count = 0

for b in raw_books:
    t = str(b.get("title", "")).strip()
    m = b.get("mins", 0)
    if t and isinstance(m, int) and m > 0:
        valid_books.append(b)
    else:
        bad_count += 1

print(f"驗收完成！合格 {len(valid_books)} 本，成功攔截 {bad_count} 筆異常資料！")`,
        mustContain: ["for ", ".get(", "append("],
        assertCode: `assert len(valid_books) == 2 and bad_count == 2, f"應留下 2 本合格書並攔截 2 筆壞資料，目前 valid={len(valid_books)}, bad={bad_count}"`,
      },
      5: {
        title: "第 5 關｜封裝 def 推薦函式 ＋ assert 驗收 → 解鎖專屬選書網頁！",
        concepts: ["def 函式封裝", "return 回傳清單", "assert 自動測試", "save_bookshop() 匯出網頁"],
        goal: "把妳親手寫的邏輯封裝成可重複呼叫的函式 `pick_books(books, max_mins)`，通過 3 組 `assert` 測試後，把專屬網頁匯出帶回家！",
        steps: [
          "定義 <code>def pick_books(books, max_mins):</code>：若 <code>max_mins &lt;= 0</code> 回傳空清單 <code>[]</code>；否則回傳所有 <code>b[\"mins\"] &lt;= max_mins</code> 的書單。",
          "補齊下方的 <code>assert</code> 測試確認邊界不破功。",
          "在 <code>/lab</code> 裡解除最後一行 <code>save_bookshop(...)</code> 註解，親手產出屬於妳的獨立 `.html` 線上選書誌！",
        ],
        interactTip: "畢業展示：這不是套現成範本，裡面的篩選邏輯與驗收測試全都是妳一步一步親手寫出來的！",
        sampleOut: "全部 assert 驗收通過！共篩出 2 本短時間好書！（解除最後一行 # 後，下方直接產生可下載的互動選書網頁）",
        labTips: "把 `pass` 換成真實邏輯：先防呆 `if max_mins <= 0: return []`，接著建立 `result = []`、用 `for b in books:` 挑出 `b[\"mins\"] <= max_mins` 放進 `result`，最後務必 `return result`（沒寫 `return` 會回傳 `None`）。",
        hint: "def pick_books(books, max_mins): 裡先寫 if max_mins <= 0: return []，再用 for 收集符合條件的 b 並 return result！",
        starter: `# 第 5 關（def ＋ assert ＋ 匯出專屬網頁）：親手寫完核心函式並通過 assert 鎖！
my_books = [
    {"title": "小王子", "author": "聖修伯里", "mood": "想靜一靜", "mins": 35, "color": "#143d32", "quote": "「真正重要的東西，用眼睛是看不見的。」", "note": "雨天慢讀首選"},
    {"title": "設計的心理學", "author": "Don Norman", "mood": "需要靈感", "mins": 45, "color": "#b45309", "quote": "「好設計自己會說話。」", "note": "看懂身邊物品的設計巧思"},
    {"title": "解憂雜貨店", "author": "東野圭吾", "mood": "想看故事", "mins": 60, "color": "#5b3e96", "quote": "「你的地圖是一張白紙。」", "note": "溫暖緊湊的書信故事"},
]

# 步驟 1：親手實作 pick_books(books, max_mins) 函式
def pick_books(books, max_mins):
    pass

# 步驟 2：自動驗收鎖（全部綠燈才算完工！）
assert len(pick_books(my_books, 45)) == 2
assert len(pick_books(my_books, 0)) == 0
assert len(pick_books([], 60)) == 0
print("全部 assert 驗收通過！共篩出", len(pick_books(my_books, 45)), "本短時間好書！")

# 步驟 3（在 /lab 執行即可生成獨立 .html 網頁）：把下一行開頭的 # 刪掉再執行！
# save_bookshop(my_books, title="我的專屬選書誌", subtitle="用 Python 親手打造的閱讀推薦館", accent="#143d32")
`,
        solution: `my_books = [
    {"title": "小王子", "author": "聖修伯里", "mood": "想靜一靜", "mins": 35, "color": "#143d32", "quote": "「真正重要的東西，用眼睛是看不見的。」", "note": "雨天慢讀首選"},
    {"title": "設計的心理學", "author": "Don Norman", "mood": "需要靈感", "mins": 45, "color": "#b45309", "quote": "「好設計自己會說話。」", "note": "看懂身邊物品的設計巧思"},
    {"title": "解憂雜貨店", "author": "東野圭吾", "mood": "想看故事", "mins": 60, "color": "#5b3e96", "quote": "「你的地圖是一張白紙。」", "note": "溫暖緊湊的書信故事"},
]

def pick_books(books, max_mins):
    if max_mins <= 0:
        return []
    result = []
    for b in books:
        if b["mins"] <= max_mins:
            result.append(b)
    return result

assert len(pick_books(my_books, 45)) == 2
assert len(pick_books(my_books, 0)) == 0
assert len(pick_books([], 60)) == 0
print("全部 assert 驗收通過！共篩出", len(pick_books(my_books, 45)), "本短時間好書！")`,
        mustContain: ["def pick_books", "return ", "assert "],
        assertCode: `assert len(pick_books(my_books, 45)) == 2 and pick_books(my_books, -5) == []`,
      },
    },

    // =========================================================================
    // THEME B: EDITORIAL QUOTE POSTER & COLOR CONTRAST DESIGNER (Design x Python)
    // =========================================================================
    poster: {
      1: {
        title: "第 1 關｜用變數定義我的第一組設計色票與字數檢查",
        concepts: ["str 字串變數", "len() 算字數", "contrast_ratio() 計算對比度"],
        goal: "親手宣告海報的文案與 Hex 色碼變數，計算字數與國際閱讀對比度，印出第一張設計規格表。",
        steps: [
          "建立 4 個變數：<code>quote</code>（妳喜歡的一句閱讀金句）、<code>author</code>（出處）、<code>bg</code>（背景色碼如 <code>\"#f6f2e9\"</code>）、<code>ink</code>（文字色碼如 <code>\"#143d32\"</code>）。",
          "用 <code>len(quote)</code> 算出字數存進 <code>char_count</code>，用 <code>contrast_ratio(bg, ink)</code> 算出對比度存進 <code>ratio</code>。",
          "用 <code>print(f\"...\")</code> 印出金句、字數與對比度數值！",
        ],
        interactTip: "師生互動：換一組妳平時做簡報或 IG 限動最愛用的配色色碼，看看它的科學對比度是幾分！",
        sampleOut: "金句：閱讀是在別人的世界裡，練習看見自己的形狀。（共 21 字）｜對比度：10.78 : 1",
        labTips: "Hex 色碼是字串，必須用引號包起來（例：`bg = \"#f6f2e9\"`）；字數用 `len(quote)`；對比度直接呼叫內建函式 `ratio = contrast_ratio(bg, ink)`；印小數兩位可用 `f\"{ratio:.2f}\"`。",
        hint: "色碼要用引號包起來（如 bg = \"#f6f2e9\"），呼叫對比度寫 ratio = contrast_ratio(bg, ink)。",
        starter: `# 第 1 關（變數與設計規格）：親手填入妳的金句與色碼！
# 步驟 1：建立 quote, author, bg, ink 四個變數
quote = ""
author = ""
bg = "#f6f2e9"
ink = "#143d32"

# 步驟 2：計算 char_count = len(quote) 與 ratio = contrast_ratio(bg, ink)


# 步驟 3：用 print(f"...") 印出設計規格表！
`,
        solution: `quote = "閱讀是在別人的世界裡，練習看見自己的形狀。"
author = "閱讀手帖"
bg = "#f6f2e9"
ink = "#143d32"

char_count = len(quote)
ratio = contrast_ratio(bg, ink)

print(f"金句：{quote}（共 {char_count} 字｜{author}）")
print(f"背景 {bg} × 文字 {ink} → WCAG 對比度：{ratio:.2f} : 1")`,
        mustContain: ["len(", "contrast_ratio(", "print("],
        assertCode: `assert isinstance(quote, str) and len(quote.strip()) > 0, "請填入妳喜歡的一句金句 quote！"\nassert char_count == len(quote), "char_count 應等於 len(quote)！"\nassert isinstance(ratio, (int, float)) and ratio >= 1.0, "請用 contrast_ratio(bg, ink) 算出 ratio！"`,
      },
      2: {
        title: "第 2 關｜親手寫出國際 WCAG 配色品管規則（if / elif / else）",
        concepts: ["if / elif / else", "順序陷阱（嚴格排前面！）", "數值門檻 >= 7.0 / >= 4.5"],
        goal: "讓 Python 當妳的設計品管員：對比度 `>= 7.0` 給 `AAA`、`>= 4.5` 給 `AA`，低於 `4.5` 就發出太淡警告！",
        steps: [
          "保留上方計算 <code>ratio = contrast_ratio(bg, ink)</code> 的程式。",
          "親手寫 <code>if / elif / else</code> 把分級字串存進變數 <code>grade</code>：<code>>= 7.0</code> 設 <code>\"AAA\"</code>、<code>>= 4.5</code> 設 <code>\"AA\"</code>、其餘設 <code>\"FAIL\"</code>。",
          "印出評等與給設計師的修改建議！",
        ],
        interactTip: "師生互動：把 <code>ink</code> 換成超淡灰 <code>\"#c2beb5\"</code>，再試著把 <code>>= 4.5</code> 排在 <code>>= 7.0</code> 前面看看會發生什麼邏輯漏洞！",
        sampleOut: "對比度 10.78:1 → 評等：AAA｜頂級清晰！（將 ink 改為 \"#c2beb5\" 時應顯示 FAIL）",
        labTips: "條件順序鐵律：較嚴格的 `if ratio >= 7.0:` 必須排在 `elif ratio >= 4.5:` 前面，否則 10.78 也會先被 `>= 4.5` 攔走；每個條件尾端加 `:`，下一行縮排 4 格並指派 `grade = \"AAA\"` / `\"AA\"` / `\"FAIL\"`。",
        hint: "嚴格門檻 >= 7.0 一定要排在 >= 4.5 前面，不然 10.8 也會先被 >= 4.5 攔截！",
        starter: `# 第 2 關（if / elif / else 品管規則）：試著換不同色碼測試！
bg = "#f6f2e9"
ink = "#143d32"
ratio = contrast_ratio(bg, ink)

# 步驟 2：親手寫 if / elif / else，決定 grade 為 "AAA"、"AA" 或 "FAIL"


# 步驟 3：印出對比度、評等 grade 與設計建議！
`,
        solution: `bg = "#f6f2e9"
ink = "#143d32"
ratio = contrast_ratio(bg, ink)

if ratio >= 7.0:
    grade = "AAA"
    tip = "頂級清晰！適合海報主標與長文閱讀。"
elif ratio >= 4.5:
    grade = "AA"
    tip = "清楚可讀，符合專業網頁設計標準。"
else:
    grade = "FAIL"
    tip = "文字太淡看不清！請加深文字或調亮背景。"

print(f"對比度 {ratio:.2f}:1 → 評等：{grade}｜{tip}")`,
        mustContain: ["if ", "elif ", "else:", "grade"],
        assertCode: `expected = "AAA" if ratio >= 7.0 else ("AA" if ratio >= 4.5 else "FAIL")\nassert grade == expected, f"對比度 {ratio} 應評為 {expected}，目前是 {grade}"`,
      },
      3: {
        title: "第 3 關｜用 for 迴圈批次品管 4 組色票，自動淘汰太淡配色",
        concepts: ["for 走訪多組色票", "條件篩選 good.append()", "淘汰計數器"],
        goal: "一次審核 4 組配色方案！親手寫 `for` 迴圈挑出所有對比度 `>= 4.5` 的合格色票，並數出淘汰幾組。",
        steps: [
          "建立空清單 <code>good = []</code> 與淘汰計數器 <code>rejected = 0</code>。",
          "親手寫 <code>for name, bg, ink in palettes:</code>，計算每組對比度 <code>r = contrast_ratio(bg, ink)</code>。",
          "如果 <code>r &gt;= 4.5</code> 就把 <code>name</code> 加進 <code>good</code>；否則 <code>rejected += 1</code>，最後印出過關名單！",
        ],
        interactTip: "師生互動：把第 4 組淡灰色的色碼往深色調一點（例如改成 <code>\"#55504a\"</code>），看它怎麼從「淘汰」變成「過關」！",
        sampleOut: "通過品管色票： ['森林書房', '京都秋紙', '深夜黑膠'] ｜淘汰組數： 1",
        labTips: "先在迴圈外設 `good = []` 與 `rejected = 0`；迴圈寫 `for name, bg, ink in palettes:`，裡面算 `r = contrast_ratio(bg, ink)`，再用 `if r >= 4.5: good.append(name)`、`else: rejected += 1`。",
        hint: "for name, bg, ink in palettes: 裡面呼叫 r = contrast_ratio(bg, ink) 再用 if r >= 4.5: 決定去留。",
        starter: `# 第 3 關（for 迴圈批次品管）：請親手寫出自動篩選迴圈！
palettes = [
    ["森林書房", "#f6f2e9", "#143d32"],
    ["京都秋紙", "#fbf5ee", "#3d241c"],
    ["深夜黑膠", "#181a24", "#f5f0e6"],
    ["太淡雷色", "#f5f3ef", "#c2beb5"],
]

# 步驟 1：建立 good = [] 與 rejected = 0


# 步驟 2–3：親手寫 for 迴圈算出每組對比度，合格放入 good，不合格 rejected += 1


print("通過品管色票：", good, "｜淘汰組數：", rejected)
`,
        solution: `palettes = [
    ["森林書房", "#f6f2e9", "#143d32"],
    ["京都秋紙", "#fbf5ee", "#3d241c"],
    ["深夜黑膠", "#181a24", "#f5f0e6"],
    ["太淡雷色", "#f5f3ef", "#c2beb5"],
]

good = []
rejected = 0

for name, bg, ink in palettes:
    r = contrast_ratio(bg, ink)
    print(f"{name}: {r:.2f}:1")
    if r >= 4.5:
        good.append(name)
    else:
        rejected += 1

print("通過品管色票：", good, "｜淘汰組數：", rejected)`,
        mustContain: ["for ", "contrast_ratio(", "append("],
        assertCode: `assert len(good) == 3 and rejected == 1, f"應有 3 組過關、1 組淘汰，目前 good={good}, rejected={rejected}"`,
      },
      4: {
        title: "第 4 關｜dict 色票規格 × 請 AI 設計色票 × 用程式抓包 AI！",
        concepts: ["dict 讀取", "字串格式檢查 .startswith('#')", "try / except 防呆"],
        goal: "AI 偶爾會亂給少一碼的色碼（如 `#fff0`）或低對比色！親手寫一段安全驗證迴圈，擋掉格式錯誤與看不清的 AI 色票。",
        steps: [
          "走訪下方 <code>ai_palettes</code>，用 <code>try / except ValueError</code> 保護 <code>contrast_ratio(p[\"bg\"], p[\"ink\"])</code> 不當機。",
          "同時確認對比度 <code>&gt;= 4.5</code> 才將色票收進 <code>safe_palettes</code>。",
          "統計擋掉了幾組 AI 失誤（<code>blocked</code>）並印出原因！",
        ],
        interactTip: "AI 協作挑戰：寫完後去問 AI「幫我為『深夜獨立書店』生 3 組 {name, bg, ink, accent} 色票」，貼進來讓妳寫的守門員當場體檢！",
        sampleOut: "通過審查：2 組｜攔截 AI 失誤：2 組",
        labTips: "因為 `#1234` 只有 4 碼，`contrast_ratio()` 會丟出 `ValueError`；把計算包進 `try:` 裡，並用 `except (ValueError, KeyError): blocked += 1` 接住錯誤不當機；正常算出對比度後再判斷 `if r >= 4.5:`。",
        hint: "把 r = contrast_ratio(p['bg'], p['ink']) 包在 try: 裡，抓 except (ValueError, KeyError): blocked += 1。",
        starter: `# 第 4 關（dict ＋ try/except 審查 AI 色票）：藏了 1 組格式壞色碼 ＋ 1 組太淡色票！
ai_palettes = [
    {"name": "抹茶宣紙", "bg": "#f4f6ee", "ink": "#1c4230", "accent": "#b4653f"},
    {"name": "AI漏碼壞色", "bg": "#1234", "ink": "#ffffff", "accent": "#ff0000"},
    {"name": "低對比霧灰", "bg": "#f2f0eb", "ink": "#b9b6ae", "accent": "#cccccc"},
    {"name": "焦糖咖啡", "bg": "#2b211b", "ink": "#f7efe6", "accent": "#d9824b"},
]

safe_palettes = []
blocked = 0

# 步驟 1–3：親手寫 for + try/except 過濾出格式正確且對比度 >= 4.5 的安全色票！


print(f"通過審查：{len(safe_palettes)} 組｜攔截 AI 失誤：{blocked} 組")
`,
        solution: `ai_palettes = [
    {"name": "抹茶宣紙", "bg": "#f4f6ee", "ink": "#1c4230", "accent": "#b4653f"},
    {"name": "AI漏碼壞色", "bg": "#1234", "ink": "#ffffff", "accent": "#ff0000"},
    {"name": "低對比霧灰", "bg": "#f2f0eb", "ink": "#b9b6ae", "accent": "#cccccc"},
    {"name": "焦糖咖啡", "bg": "#2b211b", "ink": "#f7efe6", "accent": "#d9824b"},
]

safe_palettes = []
blocked = 0

for p in ai_palettes:
    try:
        r = contrast_ratio(p["bg"], p["ink"])
        if r >= 4.5:
            safe_palettes.append(p)
        else:
            blocked += 1
    except (ValueError, KeyError):
        blocked += 1

print(f"通過審查：{len(safe_palettes)} 組｜攔截 AI 失誤：{blocked} 組")`,
        mustContain: ["for ", "try:", "except", "contrast_ratio("],
        assertCode: `assert len(safe_palettes) == 2 and blocked == 2, f"應留下 2 組安全色票並攔截 2 組，目前 safe={len(safe_palettes)}, blocked={blocked}"`,
      },
      5: {
        title: "第 5 關｜封裝 def 設計品管函式 ＋ assert → 解鎖互動金句海報頁！",
        concepts: ["def 函式", "return 結果", "assert 驗收鎖", "save_poster() 匯出網頁"],
        goal: "把妳的配色分級規則包成專業函式 `grade_palette(bg, ink)`，通過 3 組 `assert` 後，在 `/lab` 一鍵輸出妳的互動設計海報！",
        steps: [
          "親手完成 <code>def grade_palette(bg, ink):</code>，回傳 <code>\"AAA\"</code>（<code>&gt;= 7.0</code>）、<code>\"AA\"</code>（<code>&gt;= 4.5</code>）或 <code>\"FAIL\"</code>。",
          "執行確認 3 條 <code>assert</code> 全數通過。",
          "在 <code>/lab</code> 把最後一行 <code>save_poster(...)</code> 的 <code>#</code> 刪掉，生成妳的互動閱讀金句海報網頁！",
        ],
        interactTip: "畢業展示：以後做報告或海報前，都可以拿自己寫的這支小工具檢查字會不會太淡！",
        sampleOut: "配色品管函式 assert 全數過關！（解除最後一行 # 後，下方直接產生可切換色票與字體的海報網頁）",
        labTips: "刪除 `pass`，在函式內先算 `r = contrast_ratio(bg, ink)`，依序用 `if r >= 7.0: return \"AAA\"`、`elif r >= 4.5: return \"AA\"`、最後 `return \"FAIL\"`；確認 3 條 `assert` 都不報錯即過關。",
        hint: "函式內先算 r = contrast_ratio(bg, ink)，再用 if r >= 7.0: return 'AAA' ...。",
        starter: `# 第 5 關（def ＋ assert ＋ 產出設計海報）：親手完成品管函式！
def grade_palette(bg, ink):
    # 步驟 1：算出對比度並回傳 "AAA" / "AA" / "FAIL"
    pass

# 步驟 2：自動驗收鎖
assert grade_palette("#f6f2e9", "#143d32") == "AAA"
assert grade_palette("#ffffff", "#666666") == "AA"
assert grade_palette("#f5f3ef", "#c2beb5") == "FAIL"
print("配色品管函式 assert 全數過關！")

my_palettes = [
    {"name": "森林書房", "bg": "#f6f2e9", "ink": "#143d32", "accent": "#c26d47"},
    {"name": "深夜黑膠", "bg": "#181a24", "ink": "#f5f0e6", "accent": "#e5a95c"},
]
# 步驟 3（在 /lab 執行可產出互動海報網頁）：刪掉下一行開頭 # 再執行！
# save_poster("「閱讀是在別人的世界裡，練習看見自己的形狀。」", author="我的設計手帖", palettes=my_palettes)
`,
        solution: `def grade_palette(bg, ink):
    r = contrast_ratio(bg, ink)
    if r >= 7.0:
        return "AAA"
    elif r >= 4.5:
        return "AA"
    return "FAIL"

assert grade_palette("#f6f2e9", "#143d32") == "AAA"
assert grade_palette("#ffffff", "#666666") == "AA"
assert grade_palette("#f5f3ef", "#c2beb5") == "FAIL"
print("配色品管函式 assert 全數過關！")`,
        mustContain: ["def grade_palette", "return ", "assert "],
        assertCode: `assert grade_palette("#000000", "#ffffff") == "AAA" and grade_palette("#eeeeee", "#dddddd") == "FAIL"`,
      },
    },

    // =========================================================================
    // THEME C: QUIZ THE TEACHER (Interactive Storytelling & Humor)
    // =========================================================================
    quiz: {
      1: {
        title: "第 1 關｜設計我的第 1 道考題並讀入老師的答案",
        concepts: ["print() 出題", "input().strip().upper()", "變數保存答案"],
        goal: "自己出 1 題有把握考倒老師的選擇題，讀入老師輸入的選項並統一轉成乾淨大寫！",
        steps: [
          "建立變數 <code>question</code>、<code>opt_a</code>、<code>opt_b</code>（換成妳想考老師的題目！）。",
          "用 <code>print()</code> 印出題目與 A、B 兩個選項。",
          "用 <code>guess = input(\"請老師選 A 或 B：\").strip().upper()</code> 讀入答案並印出老師選了什麼！",
        ],
        interactTip: "師生互動：請老師故意輸入小寫 <code>\" b \"</code>（前後帶空白），看看 <code>.strip().upper()</code> 怎麼把它洗乾淨！",
        sampleOut: "（預設測資輸入 \" b \"）→ 老師選擇了： B",
        labTips: "字串變數用引號包起來；讀取並清洗輸入寫法：`guess = input(\"請選 A 或 B：\").strip().upper()`（`.strip()` 去頭尾空白、`.upper()` 轉大寫）；上方「預設 input() 測資」可修改或清空改用彈窗輸入。",
        hint: "guess = input('請選 A 或 B：').strip().upper() 可以同時去空白又變大寫。",
        presetInputs: [" b "],
        starter: `# 第 1 關（print + input 清洗）：親手出 1 題考老師！
# 步驟 1：寫出妳的題目與兩個選項
question = ""
opt_a = ""
opt_b = ""

# 步驟 2：印出題目與選項 A / B


# 步驟 3：用 input().strip().upper() 存進 guess 並印出結果
`,
        solution: `question = "你在比賽中超過了原本的第二名，你現在是第幾名？"
opt_a = "第一名"
opt_b = "第二名"

print(question)
print("A.", opt_a, "   B.", opt_b)
guess = input("請老師選 A 或 B：").strip().upper()
print("老師選擇了：", guess)`,
        mustContain: ["input(", ".upper()", "print("],
        assertCode: `assert isinstance(question, str) and len(question.strip()) > 0, "請填入妳要考老師的題目 question！"\nassert guess == "B", "記得對 input() 加上 .strip().upper() 清洗成大寫！"`,
      },
      2: {
        title: "第 2 關｜裝上吐槽大腦：親手寫 if / elif / else 判對錯",
        concepts: ["if / elif / else", "比較符號 ==", "異常輸入防呆"],
        goal: "讓程式自己判斷老師答對還是踩雷，寫出妳專屬的幽默吐槽，還要攔截老師亂按 C！",
        steps: [
          "保留上方題目與讀入 <code>guess</code>。",
          "親手寫 <code>if guess == answer:</code> 設 <code>result = \"答對\"</code> 並印出稱讚。",
          "寫 <code>elif guess in (\"A\", \"B\"):</code> 設 <code>result = \"答錯\"</code> 並印出妳的專屬吐槽；最後用 <code>else:</code> 擋住亂打其他字母！",
        ],
        interactTip: "師生互動：讓老師分別試答對、答錯、亂打 <code>Z</code>，確認三條路都說出妳寫的話！",
        sampleOut: "（輸入 A）→ 哈哈中計啦！前面還有一位原本的第一名喔！（換輸入 B 顯示答對、換輸入 Z 顯示無效提醒）",
        labTips: "判斷相等用 `==`（不是 `=`）；三分支架構：`if guess == answer:` → `elif guess in (\"A\", \"B\"):` → `else:`；記得冒號與 4 格縮排，並把對應狀態存進 `result`。",
        hint: "比較相等要用兩個等號 ==！檢查在不在選項裡可以用 elif guess in ('A', 'B'):。",
        presetInputs: ["A"],
        starter: `# 第 2 關（if / elif / else 判對錯與吐槽）：把題目換成妳的也行！
print("你在比賽中超過了原本的第二名，你現在是第幾名？")
print("A. 第一名    B. 第二名")
answer = "B"
guess = input("請老師選 A 或 B：").strip().upper()

# 步驟 2–3：親手寫 if / elif / else，設定 result（"答對" / "答錯" / "無效"）並印出吐槽！
`,
        solution: `print("你在比賽中超過了原本的第二名，你現在是第幾名？")
print("A. 第一名    B. 第二名")
answer = "B"
guess = input("請老師選 A 或 B：").strip().upper()

if guess == answer:
    result = "答對"
    print("竟然答對了！下一題我一定要出更難的。")
elif guess in ("A", "B"):
    result = "答錯"
    print("哈哈中計啦！前面還有一位原本的第一名喔！")
else:
    result = "無效"
    print("老師不要亂按，請乖乖輸入 A 或 B！")`,
        mustContain: ["if ", "elif ", "else:", "=="],
        assertCode: `assert result == "答錯", "這組測試輸入是 A（正解 B），result 應為 '答錯'！"`,
      },
      3: {
        title: "第 3 關｜用 for 迴圈跑完 3 題，自動計分並記下老師答錯的題目",
        concepts: ["for 走訪二維清單", "計分器 score += 1", "錯題收集 wrong.append()"],
        goal: "不再複製貼上 3 次程式！親手寫一個 `for` 迴圈逐題發問、累計得分，並把答錯的題目存進 `wrong` 錯題清單！",
        steps: [
          "先建立 <code>score = 0</code> 與空清單 <code>wrong = []</code>。",
          "親手寫 <code>for q, a, b, key in cards:</code>，每輪印出題目並讀入 <code>ans = input(...).strip().upper()</code>。",
          "答對就 <code>score += 1</code>，答錯就 <code>wrong.append(q)</code>，跑完印出總分與錯題！",
        ],
        interactTip: "師生互動：寫好後請老師挑戰全部 3 題，看看老師最後的錯題清單有幾題！",
        sampleOut: "（預設測資依序輸入 B、A、A）→ 老師總分：2 / 3｜答錯題目：['時鐘敲 3 下花 4 秒，敲 6 下花幾秒？']",
        labTips: "`score = 0` 和 `wrong = []` 放迴圈外；拆包寫 `for q, a, b, key in cards:`，每輪讀入 `ans = input(...).strip().upper()`，答對 `score += 1`，答錯 `wrong.append(q)`。",
        hint: "迴圈裡判斷 if ans == key: score += 1，else: wrong.append(q)。",
        presetInputs: ["B", "A", "A"],
        starter: `# 第 3 關（for 迴圈計分 ＋ 錯題收集）：親手寫出答題迴圈！
cards = [
    ["比賽超過原本第二名，現在是第幾名？", "第一名", "第二名", "B"],
    ["時鐘敲 3 下花 4 秒，敲 6 下花幾秒？", "8 秒", "10 秒", "B"],
    ["100 元先漲 20% 再降 20% 變多少？", "96 元", "100 元", "A"],
]

# 步驟 1：建立 score = 0 與 wrong = []


# 步驟 2–3：親手寫 for 迴圈逐題讀入答案、計分、收集錯題！


print(f"老師總分：{score} / {len(cards)}｜答錯題目：{wrong}")
`,
        solution: `cards = [
    ["比賽超過原本第二名，現在是第幾名？", "第一名", "第二名", "B"],
    ["時鐘敲 3 下花 4 秒，敲 6 下花幾秒？", "8 秒", "10 秒", "B"],
    ["100 元先漲 20% 再降 20% 變多少？", "96 元", "100 元", "A"],
]

score = 0
wrong = []

for q, a, b, key in cards:
    print(q, "A.", a, "B.", b)
    ans = input("請選 A 或 B：").strip().upper()
    if ans == key:
        score += 1
    else:
        wrong.append(q)

print(f"老師總分：{score} / {len(cards)}｜答錯題目：{wrong}")`,
        mustContain: ["for ", "score", "append("],
        assertCode: `assert score == 2 and len(wrong) == 1, f"測試輸入 B, A, A 應得 2 分且錯 1 題，目前 score={score}, wrong={wrong}"`,
      },
      4: {
        title: "第 4 關｜請 AI 擴充題庫 × 親手寫程式抓出 AI 格式漏洞！",
        concepts: ["清單長度檢查 len()", "in 合法集合檢查", "AI 素材自動驗證"],
        goal: "請 AI 幫忙生 5 題冷知識時，它偶爾會偷寫答案 `\"C\"` 或漏填說明！親手寫一段「題庫守門員」抓出所有格式不合格的題目。",
        steps: [
          "走訪下方 <code>ai_cards</code>（故意混入 2 題 AI 格式錯誤的題目）。",
          "每題必須同時滿足：① <code>len(row) == 5</code>、② 所有文字去空白後不為空、③ 第 4 欄正解 <code>row[3] in (\"A\", \"B\")</code>。",
          "合格收進 <code>clean_cards</code>，不合格累計進 <code>bad_cards</code>！",
        ],
        interactTip: "AI 協作挑戰：真的請 AI 用 `[題目, A, B, 正解, 說明]` 格式幫妳出 3 題關於妳最愛的書或電影的題目，貼進來讓程式驗收！",
        sampleOut: "驗收通過：2 題｜抓出 AI 格式錯誤：2 題",
        labTips: "檢查 3 個條件（用 `and` 串起來）：① `len(row) == 5`、② `all(str(x).strip() for x in row)`（5 欄都不為空）、③ `row[3].upper() in (\"A\", \"B\")`；都符合才 `clean_cards.append(row)`，否則 `bad_cards += 1`。",
        hint: "檢查非空可寫 all(str(x).strip() != '' for x in row)。",
        starter: `# 第 4 關（審查 AI 題庫）：藏了 1 題答案寫成 "C" ＋ 1 題漏掉解說！
ai_cards = [
    ["比賽超過第二名現在是？", "第一名", "第二名", "B", "你接替了第二名的位置。"],
    ["AI 亂出答案題", "選項一", "選項二", "C", "這題竟然寫了 C！"],
    ["漏寫解說題", "甲", "乙", "A"],
    ["100 元先漲 20% 再降 20%？", "96 元", "100 元", "A", "120 打八折是 96 元。"],
]

clean_cards = []
bad_cards = 0

# 步驟 1–3：親手寫 for 迴圈過濾出合格題庫放進 clean_cards！


print(f"驗收通過：{len(clean_cards)} 題｜抓出 AI 格式錯誤：{bad_cards} 題")
`,
        solution: `ai_cards = [
    ["比賽超過第二名現在是？", "第一名", "第二名", "B", "你接替了第二名的位置。"],
    ["AI 亂出答案題", "選項一", "選項二", "C", "這題竟然寫了 C！"],
    ["漏寫解說題", "甲", "乙", "A"],
    ["100 元先漲 20% 再降 20%？", "96 元", "100 元", "A", "120 打八折是 96 元。"],
]

clean_cards = []
bad_cards = 0

for row in ai_cards:
    if len(row) == 5 and all(str(x).strip() for x in row) and row[3].upper() in ("A", "B"):
        clean_cards.append(row)
    else:
        bad_cards += 1

print(f"驗收通過：{len(clean_cards)} 題｜抓出 AI 格式錯誤：{bad_cards} 題")`,
        mustContain: ["for ", "len(", "append("],
        assertCode: `assert len(clean_cards) == 2 and bad_cards == 2, f"應保留 2 題並抓出 2 題錯誤，目前 clean={len(clean_cards)}, bad={bad_cards}"`,
      },
      5: {
        title: "第 5 關｜封裝 def 閱卷函式 ＋ assert → 解鎖互動測驗網頁！",
        concepts: ["def 純函式", "return 得分與百分比", "assert 邊界驗收", "save_quiz() 匯出網頁"],
        goal: "親手寫出自動閱卷函式 `grade_quiz(answers, keys)`，通過防除以零與全對／全錯測試後，在 `/lab` 匯出互動測驗網頁考倒朋友！",
        steps: [
          "實作 <code>def grade_quiz(answers, keys):</code>：空清單時回傳 <code>(0, 0)</code>；否則逐題比對（忽略大小寫），回傳 <code>(答對題數, 正確率整數百分比)</code>。",
          "確認 3 組 <code>assert</code> 全部通過。",
          "在 <code>/lab</code> 解除 <code>save_quiz(...)</code> 註解，立刻把妳的題庫變成可帶回家的網頁！",
        ],
        interactTip: "畢業展示：下載 `.html` 傳給同學或家人玩，看誰真的能拿滿分！",
        sampleOut: "閱卷函式 assert 全數過關！（解除最後一行 # 後，下方直接產生含自動計分與錯題重練的測驗網頁）",
        labTips: "先寫空清單防呆 `if not keys: return (0, 0)`（避免除以零）；再用 `for i in range(len(keys)):` 比對 `answers[i].strip().upper() == keys[i].strip().upper()` 累計 `ok`；最後 `return (ok, round(ok / len(keys) * 100))`。",
        hint: "用 range(len(keys)) 逐一比對 answers[i].upper() == keys[i].upper()，百分比用 round(ok / len(keys) * 100)。",
        starter: `# 第 5 關（def ＋ assert ＋ 匯出互動測驗）：親手寫完閱卷函式！
def grade_quiz(answers, keys):
    # 步驟 1：空清單回傳 (0, 0)，否則回傳 (答對數, 正確率百分比整數)
    pass

# 步驟 2：自動驗收鎖
assert grade_quiz(["b", "B", "a"], ["B", "B", "A"]) == (3, 100)
assert grade_quiz(["A", "A"], ["B", "B"]) == (0, 0)
assert grade_quiz([], []) == (0, 0)
print("閱卷函式 assert 全數過關！")

my_cards = [
    ["比賽超過原本第二名，現在是第幾名？", "第一名", "第二名", "B", "你接替了第二名的位置。"],
    ["時鐘敲 3 下花 4 秒，敲 6 下花幾秒？", "8 秒", "10 秒", "B", "敲 6 下有 5 個間隔！"],
    ["100 元先漲 20% 再降 20% 變多少？", "96 元", "100 元", "A", "120 元打 8 折剩 96 元！"],
]
# 步驟 3（在 /lab 執行可產出獨立測驗網頁）：刪掉下一行開頭 # 再執行！
# save_quiz(my_cards, title="三題考倒老師", subtitle="由我親手寫出的互動測驗", accent="#5b3e96")
`,
        solution: `def grade_quiz(answers, keys):
    if not keys:
        return (0, 0)
    ok = 0
    for i in range(len(keys)):
        if i < len(answers) and answers[i].strip().upper() == keys[i].strip().upper():
            ok += 1
    return (ok, round(ok / len(keys) * 100))

assert grade_quiz(["b", "B", "a"], ["B", "B", "A"]) == (3, 100)
assert grade_quiz(["A", "A"], ["B", "B"]) == (0, 0)
assert grade_quiz([], []) == (0, 0)
print("閱卷函式 assert 全數過關！")`,
        mustContain: ["def grade_quiz", "return ", "assert "],
        assertCode: `assert grade_quiz(["B", "A"], ["B", "B"]) == (1, 50)`,
      },
    },

    // =========================================================================
    // THEME D: CLUB STICKER PRICE COMPARATOR (Real-Life Decisions + Chart)
    // =========================================================================
    stickers: {
      1: {
        title: "第 1 關｜讀入印量並親手寫出兩家廠商報價算式",
        concepts: ["int(input()) 轉整數", "算術運算 *", "+", "abs() 算價差"],
        goal: "甲店每張 12 元，乙店開版費 80 元加每張 4 元。親手讀入印量並算出兩家總價與價差！",
        steps: [
          "用 <code>n = int(input(\"要印幾張？\"))</code> 讀入整數張數。",
          "親手寫出甲店總價 <code>a = 12 * n</code>、乙店總價 <code>b = 80 + 4 * n</code>、價差 <code>diff = abs(a - b)</code>。",
          "印出兩家報價與價差金額！",
        ],
        interactTip: "師生互動：先猜猜看印 9 張、10 張、11 張各是多少錢，再改輸入值驗證！",
        sampleOut: "（輸入 9）→ 印 9 張｜甲店 108 元、乙店 116 元｜兩家相差 8 元",
        labTips: "`input()` 讀進來永遠是字串，務必包上 `int()` 轉整數：`n = int(input(\"要印幾張？\"))`；乘法用 `*`，取正數價差用絕對值 `abs(a - b)`。",
        hint: "記得把 input() 包在 int() 裡面，不然 n 是文字不能乘 12！",
        presetInputs: ["9"],
        starter: `# 第 1 關（int(input()) ＋ 算術）：親手寫出兩家廠商的報價算式！
# 步驟 1：讀入整數張數 n


# 步驟 2：計算甲店 a (每張12元)、乙店 b (開版80 + 每張4元) 與價差 diff


# 步驟 3：印出報價結果！
`,
        solution: `n = int(input("要印幾張貼紙？"))
a = 12 * n
b = 80 + 4 * n
diff = abs(a - b)
print(f"印 {n} 張｜甲店 {a} 元、乙店 {b} 元｜兩家相差 {diff} 元")`,
        mustContain: ["int(", "input(", "print("],
        assertCode: `assert n == 9 and a == 108 and b == 116 and diff == 8, "請檢查 n=9 時 a=108, b=116, diff=8！"`,
      },
      2: {
        title: "第 2 關｜親手寫 if / elif / else 判斷哪家划算（含負數防呆）",
        concepts: ["if / elif / else", "防呆 n <= 0", "9 / 10 / 11 張邊界測試"],
        goal: "讓程式自動宣布選哪一家最省錢、省幾元，還要處理「兩家同價」跟「輸入 0 或負數」的防呆！",
        steps: [
          "先攔截 <code>if n &lt;= 0:</code>，設定 <code>choice = \"無效\"</code> 並印出提醒。",
          "接著比較 <code>a &lt; b</code>（設 <code>choice = \"甲店\"</code>）、<code>a &gt; b</code>（設 <code>choice = \"乙店\"</code>）、<code>else</code>（設 <code>choice = \"同價\"</code>）。",
          "印出推薦店家與可省下的金額！",
        ],
        interactTip: "師生互動：請老師輪流輸入 9、10、11 和 -3，看你的程式是否四種情況全過！",
        sampleOut: "（輸入 11）→ 選乙店最划算，可省 8 元！（試著把測資改 9、10、-3 驗證全部 4 條分支）",
        labTips: "先用 `if n <= 0:` 攔截 0 與負數，接著用 `elif a < b:`（甲店，省 `b - a`）、`elif a > b:`（乙店，省 `a - b`）、`else:`（同價）；記得冒號與 4 格縮排。",
        hint: "三分支寫法：if a < b: ... elif a > b: ... else: ...。",
        presetInputs: ["11"],
        starter: `# 第 2 關（if / elif / else ＋ 邊界防呆）：親手完成比價判斷！
n = int(input("要印幾張貼紙？"))
a = 12 * n
b = 80 + 4 * n

# 步驟 1–3：先檢查 n <= 0，再比較 a 與 b 設定 choice（"甲店" / "乙店" / "同價" / "無效"）並印出省多少元！
`,
        solution: `n = int(input("要印幾張貼紙？"))
a = 12 * n
b = 80 + 4 * n

if n <= 0:
    choice = "無效"
    print("張數必須大於 0 喔！")
elif a < b:
    choice = "甲店"
    print(f"選甲店最划算，可省 {b - a} 元！")
elif a > b:
    choice = "乙店"
    print(f"選乙店最划算，可省 {a - b} 元！")
else:
    choice = "同價"
    print("兩家剛好同價！可以改比較交貨速度。")`,
        mustContain: ["if ", "elif ", "else:", "choice"],
        assertCode: `assert choice == "乙店", "印 11 張時甲店 132 元、乙店 124 元，應選乙店！"`,
      },
      3: {
        title: "第 3 關｜用 for range(1, 31) 找出「預算 150 元最多印幾張？」",
        concepts: ["for n in range(1, 31):", "min(a, b) <= budget", "收集 fits.append(n)", "空清單防呆"],
        goal: "不用一張一張手動試！親手寫一個 `for` 迴圈掃描 1 到 30 張，自動找出預算 150 元最多能印幾張！",
        steps: [
          "迴圈外建立空清單 <code>fits = []</code>。",
          "親手寫 <code>for n in range(1, 31):</code>，算出 <code>a = 12 * n</code> 與 <code>b = 80 + 4 * n</code>。",
          "只要 <code>min(a, b) &lt;= budget</code> 就把 <code>n</code> 加進 <code>fits</code>，迴圈外算出 <code>max_n = max(fits, default=0)</code> 並印出！",
        ],
        interactTip: "師生互動：把 <code>budget</code> 改成 <code>0</code> 或 <code>200</code>，確認 0 元不會當機且 200 元會算出新上限！",
        sampleOut: "預算 150 元內，最多可印 17 張！（把 budget 改成 0 應安全印出 0 張）",
        labTips: "`range(1, 31)` 會產生 1 到 30（不含終點 31）；每輪用 `min(a, b) <= budget` 判斷是否有至少一家買得起，成立就 `fits.append(n)`；最後用 `max(fits, default=0)` 避免空清單報錯。",
        hint: "max(fits, default=0) 在 fits 是空清單時會安全回傳 0 而不會報 ValueError！",
        starter: `# 第 3 關（for range ＋ 預算反推）：親手寫出 1~30 張自動掃描迴圈！
budget = 150

# 步驟 1：建立空清單 fits


# 步驟 2–3：親手寫 for n in range(1, 31): 找出預算內的張數放進 fits，並算出 max_n


print(f"預算 {budget} 元內，最多可印 {max_n} 張！")
`,
        solution: `budget = 150
fits = []

for n in range(1, 31):
    a = 12 * n
    b = 80 + 4 * n
    if min(a, b) <= budget:
        fits.append(n)

max_n = max(fits, default=0)
print(f"預算 {budget} 元內，最多可印 {max_n} 張！")`,
        mustContain: ["for ", "range(", "append("],
        assertCode: `assert max_n == 17, f"150 元印 17 張乙店 148 元、18 張 152 元，max_n 應為 17，目前是 {max_n}"`,
      },
      4: {
        title: "第 4 關｜dict 多家廠商報價表（甲、乙、丙三家一起比！）",
        concepts: ["dict 存放各家報價規則", "for k, v in shops.items():", "擂台法找最便宜"],
        goal: "如果多了第三家「丙店：開版費 150 元、每張只要 2 元」，改用字典管理廠商，親手寫迴圈找出任意張數的最便宜店家！",
        steps: [
          "觀察下方 <code>shops</code> 字典（每家有 <code>setup</code> 開版費與 <code>unit</code> 每張單價）。",
          "親手寫 <code>for name, info in shops.items():</code> 算出每家印 <code>n</code> 張的總價 <code>cost = info[\"setup\"] + info[\"unit\"] * n</code>。",
          "用擂台法（或字典存價格）找出最便宜的店名 <code>best_shop</code> 與最低價 <code>best_price</code>！",
        ],
        interactTip: "AI 協作挑戰：問 AI「如果丙店規定滿 40 張還免開版費，怎麼在這個 dict 結構裡多加一個條件？」",
        sampleOut: "印 40 張最划算：丙店（只要 230 元）",
        labTips: "走訪字典同時取店名與規格：`for name, info in shops.items():`，計算 `cost = info[\"setup\"] + info[\"unit\"] * n` 存入 `prices[name] = cost`，最後用 `best_shop = min(prices, key=prices.get)` 與 `best_price = prices[best_shop]`。",
        hint: "可先建 prices = {}，迴圈裡存 prices[name] = info['setup'] + info['unit'] * n，再用 best_shop = min(prices, key=prices.get)！",
        starter: `# 第 4 關（dict 管理多家廠商）：一次比較甲、乙、丙三家！
shops = {
    "甲店": {"setup": 0, "unit": 12},
    "乙店": {"setup": 80, "unit": 4},
    "丙店": {"setup": 150, "unit": 2},
}
n = 40   # 試試改 8、20、40 張看看冠軍怎麼換人！

# 步驟 2–3：親手寫 for 迴圈算出每家報價，找出最便宜的 best_shop 與 best_price！


print(f"印 {n} 張最划算：{best_shop}（只要 {best_price} 元）")
`,
        solution: `shops = {
    "甲店": {"setup": 0, "unit": 12},
    "乙店": {"setup": 80, "unit": 4},
    "丙店": {"setup": 150, "unit": 2},
}
n = 40

prices = {}
for name, info in shops.items():
    prices[name] = info["setup"] + info["unit"] * n

best_shop = min(prices, key=prices.get)
best_price = prices[best_shop]
print(f"印 {n} 張最划算：{best_shop}（只要 {best_price} 元）")`,
        mustContain: ["for ", ".items()", "best_shop"],
        assertCode: `assert best_shop == "丙店" and best_price == 230, f"印 40 張丙店只要 230 元最便宜，目前 {best_shop} {best_price}"`,
      },
      5: {
        title: "第 5 關｜封裝 def 比價函式 ＋ assert → 畫交叉圖 ＋ 匯出比價網頁！",
        concepts: ["def 函式", "assert 邊界測試", "plot_compare() 畫交叉曲線", "save_stickers() 匯出網頁"],
        goal: "親手把比價規則包成 `best_store(n)` 函式並通過 4 組 `assert`（9/10/11/0 張），接著在 `/lab` 畫出交叉成本曲線與匯出網頁！",
        steps: [
          "親手完成 <code>def best_store(n):</code>：<code>n &lt;= 0</code> 回傳 <code>\"無效\"</code>；否則比較 <code>12 * n</code> 與 <code>80 + 4 * n</code> 回傳 <code>\"甲店\"</code> / <code>\"乙店\"</code> / <code>\"同價\"</code>。",
          "確認 4 條 <code>assert</code> 全數通過。",
          "在 <code>/lab</code> 解除最後的畫圖與匯出註解，親眼看見第 10 張黃金交叉曲線與專屬滑桿比價網頁！",
        ],
        interactTip: "畢業展示：以後班服、園遊會或聚餐分帳，換兩個數字就能生出實用的比價網頁給全班用！",
        sampleOut: "比價函式 assert 全部通過！（解除下方註解 # 後，立刻畫出第 10 張黃金交叉曲線並生成滑桿比價網頁）",
        labTips: "把 `pass` 刪掉：先防呆 `if n <= 0: return \"無效\"`，再算 `a = 12 * n` 與 `b = 80 + 4 * n`，用 `if / elif / else` 分別 `return \"甲店\"` / `\"乙店\"` / `\"同價\"`。",
        hint: "先 if n <= 0: return '無效'，再算 a = 12 * n, b = 80 + 4 * n 依序回傳。",
        starter: `# 第 5 關（def ＋ assert ＋ 畫交叉圖 ＋ 匯出網頁）：親手寫完核心函式！
def best_store(n):
    # 步驟 1：完成 9/10/11 與 <= 0 的判斷並 return 店名
    pass

# 步驟 2：自動驗收鎖
assert best_store(9) == "甲店"
assert best_store(10) == "同價"
assert best_store(11) == "乙店"
assert best_store(0) == "無效"
print("比價函式 assert 全部通過！")

# 步驟 3（在 /lab 執行可畫雙線交叉圖 ＋ 產出互動滑桿網頁）：刪掉下方註解 # 再執行！
# qs = list(range(1, 26))
# rows = [[n, 12*n, 80+4*n, best_store(n)] for n in qs]
# plot_compare(qs, {"甲店 (12元/張)": [r[1] for r in rows], "乙店 (80+4元/張)": [r[2] for r in rows]}, title="貼紙報價交叉曲線", xlabel="張數", ylabel="總價(元)")
# save_stickers(rows, budget=150, title="社團貼紙比價神器")
`,
        solution: `def best_store(n):
    if n <= 0:
        return "無效"
    a = 12 * n
    b = 80 + 4 * n
    if a < b:
        return "甲店"
    elif a > b:
        return "乙店"
    return "同價"

assert best_store(9) == "甲店"
assert best_store(10) == "同價"
assert best_store(11) == "乙店"
assert best_store(0) == "無效"
print("比價函式 assert 全部通過！")`,
        mustContain: ["def best_store", "return ", "assert "],
        assertCode: `assert best_store(9) == "甲店" and best_store(10) == "同價" and best_store(11) == "乙店" and best_store(-2) == "無效"`,
      },
    },
  };

  // Build a TRUE hands-on 5-stage progressive workbook for /lab (clear student instructions + hints, zero meta-talk!)
  function buildFiveStageNotebook(themeId) {
    const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
    const map = STAGES[theme.id];
    const cleanText = (s) =>
      String(s || "")
        .replace(/<\/?code>/g, "`")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");

    const cells = [
      {
        type: "note",
        source: `# ${theme.fullName}｜5 關手打實作手冊\n本手冊分成 **5 個由淺入深的關卡**，請依每關步驟在下方程式碼格補上程式，再按 \`Shift + Enter\`（或點左上角 \`▶ 執行\`）驗證結果。卡住時可參考每關下方的「語法與寫作提示」或右側「基礎符號與語法表」。`,
      },
    ];
    for (let st = 1; st <= 5; st++) {
      const cfg = map[st];
      const stepsMd = cfg.steps.map((s, i) => `${i + 1}. ${cleanText(s)}`).join("\n");
      const lines = [
        `### ${cfg.title}`,
        `**本關任務**：${cleanText(cfg.goal)}`,
        `**必用觀念**：${cfg.concepts.join(" · ")}`,
        `**請照步驟完成**：`,
        stepsMd,
      ];
      if (cfg.sampleOut) {
        lines.push(`> **預期輸出範例**：${cleanText(cfg.sampleOut)}`);
      }
      lines.push(`> **語法與寫作提示**：${cleanText(cfg.labTips || cfg.hint)}`);
      cells.push({
        type: "note",
        source: lines.join("\n"),
      });
      cells.push({
        type: "code",
        source: cfg.starter,
        stdin: Array.isArray(cfg.presetInputs) ? cfg.presetInputs.join("\n") : "",
        showStdin: Array.isArray(cfg.presetInputs) && cfg.presetInputs.length > 0,
      });
    }
    return {
      title: `5關親手打造_${theme.name.replace(/^.\｜/, "")}.ipynb`,
      cells,
    };
  }

  global.TE_PROJECTS = {
    THEMES,
    STAGE_META,
    STAGES,
    buildFiveStageNotebook,
  };
})(window);
