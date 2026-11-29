/* Curriculum Data Module — Zero Emojis, Rich Interactive Demos, Pop Quizzes, Bug Detectives, 15 From-Scratch Drills & 3 Visual Mini-App Projects */
(function (global) {
  "use strict";

  const CMU_CARDS = [
    {
      tag: "ZICO KOLTER · CMU / OPENAI 董事",
      q: "「以後沒人親自敲基礎程式碼，但每個人都應該學程式。」不矛盾嗎？",
      body: "就像微積分——計算機早就比人類算得快一萬倍，但我們依然學微積分，因為它訓練大腦把複雜問題拆成精確步驟的「結構化序列思維」。寫程式正是 AI 時代的思維體操。"
    },
    {
      tag: "DAPHNE IPPOLITO · CMU 教授",
      q: "只靠自然語言叫 AI 寫（Vibe Coding）最大的隱形災難是什麼？",
      body: "<strong>沉默的 Bug（Silent Bug）</strong>：程式完全沒有紅字報錯、看起來漂亮又專業，卻在邊界條件下偷偷算錯帳或放錯資料。沒有親手打過基礎語法，你連去哪一行找錯都不知道。"
    },
    {
      tag: "PO-SHEN LOH · CMU 數學教授",
      q: "「別當人肉轉傳機」是什麼意思？答案免費後什麼最值錢？",
      body: "如果別人丟給你需求，你原封不動貼給 AI 再交回去，你就是可被秒換的「人肉轉傳機」。當答案成本趨近於零，最值錢的能力是 <strong>Problem Finding（找到真實值得解的問題）</strong> 與理解人性。"
    },
    {
      tag: "ZICO KOLTER · REWARD FUNCTION",
      q: "AI 跑得比人類快一百倍，誰來決定它有沒有走偏？",
      body: "<strong>人類始終是系統的裁判標準（Reward Function）</strong>。AI 不知道什麼叫合理作息、公平規則或符合品牌價值；你必須先定義「什麼才算好」，AI 才能朝對的方向加速。"
    },
    {
      tag: "CONITZER & RAGHUNATHAN · 西洋棋類比",
      q: "AI 早在 1997 年就打敗世界棋王，西洋棋消失了嗎？",
      body: "沒有，反而更熱門！因為人們真正重視的是「人與人的判斷、設計與連結」。AI 成了陪練與放大器，而真正能創造意義、做關鍵決策的依然是人。"
    },
    {
      tag: "KOLTER & LOH · 信任與底層實力",
      q: "為什麼我們堅持每堂先「親手打一次核心」，再請 AI 幫忙？",
      body: "當表面產出都能一鍵生成，真正建立信任的是「你懂底層、能驗證、能負責」。就像學英文先自己寫草稿再請工具潤飾——自己打過一次，那套邏輯才真正屬於你。"
    }
  ];

  /* ===== 6 Magic Demos (Unit 0) — Including Real Web Audio Synth! ===== */
  const MAGIC_DEMOS = {
    synth: {
      title: "Python 音樂合成器（瀏覽器真實發聲！）",
      desc: "這段 Python 定義了一段旋律清單與 BPM 節拍，改動 MELODY 裡的音符（如 C4、E4、G4、A4、C5）或把 BPM 調快到 170，按下執行立刻聽見你寫的音樂！",
      code: `import json

# 試試改動 BPM（速度）或把音符順序換掉！支援 C4~C6，休止符用 "-"
BPM = 138
MELODY = [
    ("C4", 1), ("E4", 1), ("G4", 1), ("B4", 1),
    ("C5", 2), ("G4", 1), ("E4", 1),
    ("A4", 1), ("G4", 1), ("F4", 1), ("E4", 1),
    ("D4", 2), ("G4", 2), ("C5", 4)
]

notes_out = []
for note, beats in MELODY:
    notes_out.append({"note": note, "beats": beats})

print(f"已編譯 {len(notes_out)} 個音符｜速度 {BPM} BPM｜準備透過合成器播放！")
print("__DEMO_SYNTH__" + json.dumps({"bpm": BPM, "notes": notes_out}))`
    },
    art: {
      title: "霓虹星雲幾何畫家（15 行迴圈造出生成藝術）",
      desc: "改動 STEPS（步數）、ANGLE（旋轉角度，試試 91、137、144、170）或 PALETTE 色盤，按執行立刻誕生全新的幾何星雲！",
      code: `import math, json

STEPS = 72
ANGLE = 137        # 試試改成 91、123、144 或 170！
GROW = 1.95
PALETTE = ["#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#fbbf24"]

x, y, heading = 160.0, 120.0, 0.0
segments = []
for i in range(STEPS):
    dist = 10 + i * GROW
    rad = math.radians(heading)
    nx = x + math.cos(rad) * dist
    ny = y + math.sin(rad) * dist
    segments.append({
        "x1": round(x, 1), "y1": round(y, 1),
        "x2": round(nx, 1), "y2": round(ny, 1),
        "color": PALETTE[i % len(PALETTE)]
    })
    x, y = nx, ny
    heading += ANGLE

print(f"已繪製 {STEPS} 道光軌｜旋轉角 {ANGLE} 度")
print("__DEMO_ART__" + json.dumps(segments))`
    },
    pixel: {
      title: "Python 迴圈像素畫板（用雙層迴圈點亮發光矩陣）",
      desc: "這是一張 9×9 的霓虹像素矩陣！試試把 PATTERN 裡的 1 換成 2（琥珀金）或 3（翡翠綠），甚至畫出你自己的英文首字母！",
      code: `import json

# 0=暗底  1=極光青  2=暖琥珀  3=珊瑚紅  4=紫羅蘭
PATTERN = [
    [0,0,1,1,0,1,1,0,0],
    [0,1,3,3,1,3,3,1,0],
    [1,3,3,2,3,3,3,3,1],
    [1,3,2,3,3,3,3,3,1],
    [1,3,3,3,3,3,3,3,1],
    [0,1,3,3,3,3,3,1,0],
    [0,0,1,3,3,3,1,0,0],
    [0,0,0,1,3,1,0,0,0],
    [0,0,0,0,1,0,0,0,0],
]

lit = sum(1 for row in PATTERN for cell in row if cell > 0)
print(f"矩陣解析度 {len(PATTERN)}x{len(PATTERN[0])}｜共點亮 {lit} 顆像素燈")
print("__DEMO_PIXEL__" + json.dumps(PATTERN))`
    },
    pwd: {
      title: "駭客級密碼強度與破解時間計算機",
      desc: "把 PASSWORD 改成你常用的密碼結構（不要填真實密碼！），看每秒 100 億次 GPU 暴力破解需要多久！",
      code: `import json

PASSWORD = "MyCoffee@2026!"   # 試試改成 "123456" 或 "catdog99" 比較差距！

pool = 0
if any(c.islower() for c in PASSWORD): pool += 26
if any(c.isupper() for c in PASSWORD): pool += 26
if any(c.isdigit() for c in PASSWORD): pool += 10
if any(not c.isalnum() for c in PASSWORD): pool += 32

combos = pool ** len(PASSWORD) if pool else 1
secs = combos / 1e10  # 假設高階顯卡每秒猜 100 億次

if secs < 1: label, score = "不到 1 秒（瞬間破解）", 15
elif secs < 3600: label, score = f"約 {round(secs/60, 1)} 分鐘", 35
elif secs < 86400 * 365: label, score = f"約 {round(secs/86400, 1)} 天", 62
elif secs < 86400 * 365 * 1000: label, score = f"約 {round(secs/(86400*365), 1)} 年", 84
else: label, score = "超過千年（極高強度）", 98

print(f"字元池大小：{pool}｜長度：{len(PASSWORD)}｜暴力破解估計：{label}")
print("__DEMO_PWD__" + json.dumps({"pwd": PASSWORD, "len": len(PASSWORD), "pool": pool, "label": label, "score": score}))`
    },
    music: {
      title: "2D 音樂情緒星圖（歐式距離找出最合拍的歌）",
      desc: "把 MY_MOOD 的 (能量, 愉悅度) 改成你現在的心情座標 (0~10)，Python 會算出每首歌跟你的距離並畫出 2D 星圖！",
      code: `import math, json

MY_MOOD = (7.5, 8.2)   # (能量 0~10, 愉悅度 0~10) 試試改 (2.0, 3.0)！

SONGS = [
    {"name": "Midnight Rain", "x": 2.4, "y": 3.1},
    {"name": "Neon Runner",   "x": 8.6, "y": 7.8},
    {"name": "Golden Hour",   "x": 5.5, "y": 8.8},
    {"name": "Lo-Fi Library", "x": 3.2, "y": 6.4},
    {"name": "Electric Pulse","x": 9.1, "y": 5.2},
    {"name": "Starlight Walk","x": 6.8, "y": 7.9}
]

for s in SONGS:
    s["dist"] = round(math.hypot(s["x"] - MY_MOOD[0], s["y"] - MY_MOOD[1]), 2)

ranked = sorted(SONGS, key=lambda item: item["dist"])
print(f"最契合你心情的歌曲：{ranked[0]['name']}（座標距離僅 {ranked[0]['dist']}）")
print("__DEMO_MUSIC__" + json.dumps({"me": MY_MOOD, "songs": ranked}))`
    },
    chart: {
      title: "動態數據視覺長條圖（把日常清單變成儀表板）",
      desc: "改動 WEEKLY_HOURS 裡的項目與時數，按執行立刻自動排序並計算百分比、畫出視覺長條圖！",
      code: `import json

WEEKLY_HOURS = {
    "上課與自習": 34,
    "睡眠休息":   52,
    "音樂與興趣": 11,
    "社群與滑手機": 16,
    "運動與社交": 9
}

total = sum(WEEKLY_HOURS.values())
items = sorted(WEEKLY_HOURS.items(), key=lambda kv: kv[1], reverse=True)
data = [{"label": k, "val": v, "pct": round(v / total * 100, 1)} for k, v in items]

print(f"本週共統計 {total} 小時｜佔比最高：{data[0]['label']}（{data[0]['pct']}%）")
print("__DEMO_CHART__" + json.dumps({"title": "一週時間配置視覺化", "items": data}))`
    }
  };

  /* ===== Type Collider Presets (Unit 2) ===== */
  const COLLIDER_PRESETS = [
    { left: '"100"', op: "+", right: '"200"', result: '"100200"  (str)', note: "兩邊都是文字（有引號），+ 號會把它們「黏在一起」，不是數學加法！這是最常讓新手抓狂的型態陷阱。" },
    { left: "100", op: "+", right: "200", result: "300  (int)", note: "拿掉引號變成整數 int，Python 就會乖乖做數學加法算出 300。" },
    { left: '"Ha"', op: "*", right: "3", result: '"HaHaHa"  (str)', note: "文字乘上整數 3，在 Python 裡代表把字串重複 3 次！拿來畫進度條「# * 10」超好用。" },
    { left: '"100"', op: "+", right: "50", result: "TypeError: can only concatenate str to str", note: "文字不能直接加數字！必須先用 int(\"100\") 轉成整數，才能算出 150。" },
    { left: '"  ViP "', op: ".strip().lower()", right: "", result: '"vip"  (str)', note: ".strip() 砍掉前後空白，.lower() 全部轉小寫——處理使用者輸入必寫的雙連招！" }
  ];

  /* ===== Interactive Pop Quizzes (隨堂測驗 — Embedded Across Units!) ===== */
  const QUIZZES = {
    u1: {
      id: "q_u1",
      tag: "隨堂測驗 01 · 觀念校準",
      q: "關於「AI 時代為什麼還要親手學基礎 Python」，以下哪一個觀念最正確？",
      options: [
        "為了背出比 ChatGPT 更多的冷門語法，贏過 AI",
        "就像學英文一樣：自己打得出來才真正看得懂，才能精準指揮並驗收 AI",
        "寫程式以後應該完全禁止使用 AI，全部純手寫才算厲害",
        "只要學會複製貼上 Prompt，就完全不需要看懂程式碼"
      ],
      correct: 1,
      explain: "正確！就像翻譯機很強我們仍要學語言與表達：親手打過基礎語法能建立看懂程式的「透視眼」，讓你抓出 AI 的沉默 Bug 並把腦力拿去思考更難的問題。"
    },
    u2: {
      id: "q_u2",
      tag: "隨堂測驗 02 · 型態陷阱快答",
      q: "假設使用者在表單輸入 price = \"250\"，若直接寫 total = price * 2，Python 會算出什麼？",
      options: [
        "500（整數）",
        "\"250250\"（字串被重複了兩次！）",
        "250.0（小數）",
        "直接報 SyntaxError"
      ],
      correct: 1,
      explain: "答對了！因為 \"250\" 是字串，乘以 2 會變成 \"250250\"——而且完全不會報錯！必須先寫 int(price) * 2 才會得到 500。"
    },
    u3: {
      id: "q_u3",
      tag: "隨堂測驗 03 · 邊界與浮點彩蛋",
      q: "某商店規定「滿 1,000 元（含 1,000）免運費」，並且要判斷 0.1 + 0.2 是否等於 0.3。以下哪組寫法最穩健？",
      options: [
        "amount > 1000 且 (0.1 + 0.2) == 0.3",
        "amount >= 1000 且 round(0.1 + 0.2, 2) == 0.3",
        "amount == 1000 且 (0.1 + 0.2) == 0.3",
        "amount > 999.9 且 \"0.3\" == 0.3"
      ],
      correct: 1,
      explain: "精準！「含 1,000」一定要寫 >=；另外電腦二進位算 0.1 + 0.2 會是 0.30000000000000004，比對金額小數時記得用 round()！"
    },
    u5: {
      id: "q_u5",
      tag: "隨堂測驗 04 · 容器索引直覺",
      q: "已知 playlist = [\"A\", \"B\", \"C\", \"D\"]，請問 playlist[1] 和 playlist[-1] 分別會拿到什麼？",
      options: [
        "\"A\" 和 \"C\"",
        "\"B\" 和 \"D\"",
        "\"B\" 和 \"A\"",
        "會出現 IndexError"
      ],
      correct: 1,
      explain: "沒錯！Python 索引從 0 開始，所以 [1] 是第 2 首歌 \"B\"；負數索引 [-1] 永遠代表清單的最後一項 \"D\"！"
    },
    u6: {
      id: "q_u6",
      tag: "隨堂測驗 05 · 迴圈防呆思辨",
      q: "寫程式計算清單平均 avg = total / valid_count 時，如果整份資料全部都是異常負數（valid_count == 0），沒寫防呆會發生什麼？",
      options: [
        "Python 會自動幫你算成 0",
        "觸發 ZeroDivisionError 整支程式當機",
        "變成負數平均",
        "跳過不執行"
      ],
      correct: 1,
      explain: "完全正確！任何除法前都要問自己「分母有沒有可能是 0？」，先用 if valid_count > 0 擋住才是專業寫法。"
    },
    u7: {
      id: "q_u7",
      tag: "隨堂測驗 06 · 演算法效率與反作弊",
      q: "要在 1 ～ 1,000,000 之間猜出一個數字，使用二分搜尋最多只需約幾步？且什麼條件 100% 證明對方中途偷改數字？",
      options: [
        "最多 1,000 步；條件是 low == high",
        "最多 20 步；條件是 low > high",
        "最多 500,000 步；條件是 guess == 0",
        "最多 100 步；條件是 low < 0"
      ],
      correct: 1,
      explain: "太強了！因為 2 的 20 次方 = 1,048,576，每次砍半最多 20 步必中；而只要下界 low 超過上界 high，就代表可能區間變空集合，對方絕對說謊！"
    },
    u9: {
      id: "q_u9",
      tag: "隨堂測驗 07 · return vs print 致命陷阱",
      q: "若函式寫成 def double(x): print(x * 2)（沒有寫 return），接著寫 ans = double(5) + 10，會發生什麼事？",
      options: [
        "ans 會變成 20",
        "先印出 10，然後報 TypeError（因為 double(5) 回傳了 None，不能加 10）",
        "只印出 20 不報錯",
        "ans 會變成 \"1010\""
      ],
      correct: 1,
      explain: "完全抓到重點！print 只是印給人看，沒寫 return 的函式會自動吐出 None。要讓結果能交給下一行程式繼續算，一定要寫 return！"
    }
  };

  /* ===== Click-a-Line Bug Detectives (點行抓兇手!) ===== */
  const BUG_DETECTIVES = {
    u3: {
      id: "bug_u3",
      tag: "點行抓兇手 · Silent Bug 偵探挑戰",
      prompt: "這支滿額折扣程式完全沒有紅字報錯，但買 4,000 元的客人竟然只拿到 9 折（應該 75 折）！請直接點擊下面「造成順序漏洞的那一行」：",
      lines: [
        "def calc_discount(amount):",
        "    if amount >= 1000:",
        "        return amount * 0.9",
        "    elif amount >= 3000:",
        "        return amount * 0.75",
        "    else:",
        "        return amount"
      ],
      bugLines: [1, 3], // 0-indexed: line 2 (if >= 1000) or line 4 (elif >= 3000)
      explain: "抓到了！第 2 行把較寬鬆的 >= 1000 放在最上面，導致 4,000 元一進來就滿足 >= 1000 直接提早 return，永遠走不到第 4 行的 >= 3000！嚴格條件必須排前面。"
    },
    u10: {
      id: "bug_u10",
      tag: "點行抓兇手 · AI 排程草稿審查",
      prompt: "這是 AI 產出的考前讀書排程函式。請點出「導致最難科目反而分到最少時間」的那一行（沉默的數學邏輯反轉）：",
      lines: [
        "def make_plan(subjects, days_left, total_hours):",
        "    hours_per_day = total_hours / days_left",
        "    for name, diff in subjects:",
        "        share = (6 - diff) / 10",
        "        print(name, round(hours_per_day * share, 1))",
        "    return \"照表操課一定滿分\""
      ],
      bugLines: [3], // 0-indexed line 4: share = (6 - diff) / 10
      explain: "火眼金睛！第 4 行寫了 (6 - diff)，結果難度 5（最難）的科目權重只剩 1，難度 1（最簡單）反而拿到 5！而且第 2 行也沒擋 days_left <= 0 的除以零風險。"
    }
  };

  /* ===== 15 Progressive From-Scratch Python Drills (Level 0 Core!) ===== */
  const DRILLS = {
    /* --- UNIT 2 (S1.1): 3 Drills --- */
    d1a: {
      unit: 2,
      codeLabel: "1A · 角色變數與 f-string",
      title: "關卡 1A｜親手宣告變數並用 f-string 組出角色卡片",
      desc: "練習自己打出 4 種基本型態與 f-string。請補齊 <code>make_profile(name, age, gpa, is_member)</code>，回傳格式完全一致的字串：<code>\"Alex (16歲) | GPA 3.9 | 會員: True\"</code>。",
      hint: "使用 return f\"{name} ({age}歲) | GPA {gpa} | 會員: {is_member}\"，注意空格與標點符號！",
      starter: `def make_profile(name, age, gpa, is_member):
    # 請用 f-string 組出："{name} ({age}歲) | GPA {gpa} | 會員: {is_member}"
    return ""`,
      solution: `def make_profile(name, age, gpa, is_member):
    return f"{name} ({age}歲) | GPA {gpa} | 會員: {is_member}"`,
      tests: [
        { label: "標準角色檔案", expr: 'make_profile("Alex", 16, 3.9, True)', expected: '"Alex (16歲) | GPA 3.9 | 會員: True"' },
        { label: "非會員角色", expr: 'make_profile("Mia", 15, 4.0, False)', expected: '"Mia (15歲) | GPA 4.0 | 會員: False"' }
      ]
    },
    d1b: {
      unit: 2,
      codeLabel: "1B · 型態轉換與折扣計算",
      title: "關卡 1B｜把表單字串轉成數字並算 85 折總價",
      desc: "表單送進來的 <code>price_text</code> 與 <code>qty_text</code> 都是字串（例如 <code>\"350\"</code>、<code>\"3\"</code>）。請先轉成整數相乘，再乘以 <code>0.85</code> 並用 <code>round(..., 1)</code> 回傳！",
      hint: "先用 int(price_text) 和 int(qty_text) 轉數字，最後 return round(price * qty * 0.85, 1)。",
      starter: `def calc_order(price_text, qty_text):
    # 1. 把兩個字串轉成 int
    # 2. 相乘後打 85 折，並四捨五入到小數第 1 位回傳
    return 0`,
      solution: `def calc_order(price_text, qty_text):
    price = int(price_text)
    qty = int(qty_text)
    return round(price * qty * 0.85, 1)`,
      tests: [
        { label: '"350" 買 "3" 件打 85 折', expr: 'calc_order("350", "3")', expected: "892.5" },
        { label: '"100" 買 "2" 件打 85 折', expr: 'calc_order("100", "2")', expected: "170.0" },
        { label: '"240" 買 "1" 件打 85 折', expr: 'calc_order("240", "1")', expected: "204.0" }
      ]
    },
    d1c: {
      unit: 2,
      codeLabel: "1C · 字串清理比對",
      title: "關卡 1C｜清理髒輸入並判斷是不是 VIP",
      desc: "使用者常打成 <code>\"  ViP  \"</code> 或 <code>\"vip \"</code>。請完成 <code>is_vip_tag(text)</code>：先去除前後空白並轉小寫，如果等於 <code>\"vip\"</code> 回傳 <code>True</code>，否則回傳 <code>False</code>。",
      hint: "clean = text.strip().lower()，接著 return clean == \"vip\"。",
      starter: `def is_vip_tag(text):
    # 清理前後空白與大小寫，再比對是否等於 "vip"
    return False`,
      solution: `def is_vip_tag(text):
    clean = text.strip().lower()
    return clean == "vip"`,
      tests: [
        { label: '"  ViP  " 應判定為 True', expr: 'is_vip_tag("  ViP  ")', expected: "True" },
        { label: '"VIP" 應判定為 True', expr: 'is_vip_tag("VIP")', expected: "True" },
        { label: '"guest" 應判定為 False', expr: 'is_vip_tag("guest")', expected: "False" },
        { label: '空字串 "" 應判定為 False', expr: 'is_vip_tag("")', expected: "False" }
      ]
    },

    /* --- UNIT 3 (S1.2): 3 Drills --- */
    d1d: {
      unit: 3,
      codeLabel: "1D · 多層分級與防呆",
      title: "關卡 1D｜從零寫出成績等第判斷（含不合理分數攔截）",
      desc: "完成 <code>grade_level(score)</code>：若分數 <code>&lt; 0</code> 或 <code>&gt; 100</code> 回傳 <code>\"INVALID\"</code>；90 以上回傳 <code>\"A\"</code>、80 以上 <code>\"B\"</code>、70 以上 <code>\"C\"</code>、60 以上 <code>\"D\"</code>，其餘 <code>\"F\"</code>。",
      hint: "第一行先寫 if score < 0 or score > 100: return \"INVALID\"，接著由高到低依序用 elif score >= 90 / 80 / 70 / 60！",
      starter: `def grade_level(score):
    # 先攔截不合理分數（< 0 或 > 100），再依序回傳 A / B / C / D / F
    return ""`,
      solution: `def grade_level(score):
    if score < 0 or score > 100:
        return "INVALID"
    elif score >= 90:
        return "A"
    elif score >= 80:
        return "B"
    elif score >= 70:
        return "C"
    elif score >= 60:
        return "D"
    else:
        return "F"`,
      tests: [
        { label: "95 分 → A", expr: "grade_level(95)", expected: '"A"' },
        { label: "剛好 80 分 → B（測試 >=）", expr: "grade_level(80)", expected: '"B"' },
        { label: "59 分 → F", expr: "grade_level(59)", expected: '"F"' },
        { label: "105 分 → INVALID", expr: "grade_level(105)", expected: '"INVALID"' },
        { label: "-5 分 → INVALID", expr: "grade_level(-5)", expected: '"INVALID"' }
      ]
    },
    d1e: {
      unit: 3,
      codeLabel: "1E · 布林複合條件",
      title: "關卡 1E｜遊樂園雲霄飛車入場判定（and / or 組合）",
      desc: "搭乘規則：身高 <code>&gt;= 140</code> <strong>而且</strong> 年齡 <code>&gt;= 12</code> 可以直接玩；<strong>或者</strong>身高 <code>&gt;= 120</code> <strong>而且</strong> <code>has_parent == True</code> 也可陪同搭乘。其餘回傳 <code>False</code>。",
      hint: "if (height >= 140 and age >= 12) or (height >= 120 and has_parent): return True",
      starter: `def can_ride(height, age, has_parent):
    # 寫出複合條件判斷，回傳 True 或 False
    return False`,
      solution: `def can_ride(height, age, has_parent):
    if (height >= 140 and age >= 12) or (height >= 120 and has_parent):
        return True
    return False`,
      tests: [
        { label: "155cm / 14歲 / 無家長 → True", expr: "can_ride(155, 14, False)", expected: "True" },
        { label: "125cm / 9歲 / 有家長 → True", expr: "can_ride(125, 9, True)", expected: "True" },
        { label: "125cm / 9歲 / 無家長 → False", expr: "can_ride(125, 9, False)", expected: "False" },
        { label: "115cm / 8歲 / 有家長 → False（太矮）", expr: "can_ride(115, 8, True)", expected: "False" }
      ]
    },
    d1f: {
      unit: 3,
      codeLabel: "1F · 經典 AI 沉默 Bug 查帳（7 組）",
      title: "關卡 1F｜修補 AI 折扣收銀機的 4 個沉默 Bug（7/7 全綠燈）",
      desc: "規格：① <code>amount &lt; 0</code> 回傳 <code>None</code>；② 滿 3000 打 75 折、滿 1000 打 9 折（取最優不重複）；③ 清理後為 <code>\"vip\"</code> 再減 100，但最低為 <code>0</code>（絕不倒貼！）；④ 若原價 <code>&gt; 0</code> 且折後 <code>&lt; 1000</code> 加 80 元運費（滿 1000 免運）。",
      hint: "檢查 4 件事：① 先擋 amount < 0；② >= 3000 放 >= 1000 前面；③ member.strip().lower() == 'vip' 且 if price < 0: price = 0；④ 免運寫 if amount > 0 and price < 1000: price += 80，最後 return round(price)。",
      starter: `# 這支是 AI 寫的「沒報錯但偷偷算錯錢」版本，請找出並修補 4 個沉默 Bug！
def calculate_price(amount, member_level):
    price = amount
    if amount >= 1000:
        price = amount * 0.9
    elif amount >= 3000:
        price = amount * 0.75

    if member_level == "VIP":
        price = price - 100

    if price <= 1000:
        price = price + 80
    return round(price)`,
      solution: `def calculate_price(amount, member_level):
    if amount < 0:
        return None
    if amount == 0:
        return 0
    price = amount
    if amount >= 3000:
        price = amount * 0.75
    elif amount >= 1000:
        price = amount * 0.9

    if str(member_level).strip().lower() == "vip":
        price = price - 100
        if price < 0:
            price = 0

    if price < 1000:
        price = price + 80
    return round(price)`,
      tests: [
        { label: "買 4,000 非會員（應 75 折 = 3000）", expr: 'calculate_price(4000, "normal")', expected: "3000" },
        { label: '買 1,200 + "  vip "（9折1080-100=980 + 運80 = 1060）', expr: 'calculate_price(1200, "  vip ")', expected: "1060" },
        { label: "買 50 元小物 + VIP（不可變負數！0 + 運80 = 80）", expr: 'calculate_price(50, "VIP")', expected: "80" },
        { label: "買 1,000 非會員（9折 900 未滿千 + 運80 = 980）", expr: 'calculate_price(1000, "normal")', expected: "980" },
        { label: "買 1,112 非會員（9折 1000.8 達千免運 = 1001）", expr: 'calculate_price(1112, "normal")', expected: "1001" },
        { label: "0 元商品不收運費（應 0）", expr: 'calculate_price(0, "normal")', expected: "0" },
        { label: "負數金額 -500（應攔截回傳 None）", expr: 'calculate_price(-500, "VIP")', expected: "None" }
      ]
    },

    /* --- UNIT 5 (S2.1): 2 Drills --- */
    d2a: {
      unit: 5,
      codeLabel: "2A · list 操作實戰",
      title: "關卡 2A｜把新歌加入播放清單並回傳首尾與總數",
      desc: "完成 <code>update_playlist(songs, new_song)</code>：把 <code>new_song</code> 加到清單最後（用 <code>.append()</code>），並回傳一個字典 <code>{\"first\": 第一首, \"last\": 最後一首, \"count\": 總數}</code>。",
      hint: "先 songs = list(songs)，songs.append(new_song)，然後 return {\"first\": songs[0], \"last\": songs[-1], \"count\": len(songs)}。",
      starter: `def update_playlist(songs, new_song):
    # 把 new_song 加到最後，並回傳 {"first": ..., "last": ..., "count": ...}
    return {}`,
      solution: `def update_playlist(songs, new_song):
    items = list(songs)
    items.append(new_song)
    return {"first": items[0], "last": items[-1], "count": len(items)}`,
      tests: [
        { label: "加入第 3 首歌", expr: 'update_playlist(["Rain", "Star"], "Glow")', expected: '{"first": "Rain", "last": "Glow", "count": 3}' },
        { label: "空清單加入第 1 首歌", expr: 'update_playlist([], "Solo")', expected: '{"first": "Solo", "last": "Solo", "count": 1}' }
      ]
    },
    d2b: {
      unit: 5,
      codeLabel: "2B · dict 讀寫與更新",
      title: "關卡 2B｜建立並更新商品資訊字典",
      desc: "給一個商品字典 <code>item</code>（內含 <code>\"price\"</code> 與 <code>\"qty\"</code>），請新增一個鍵 <code>\"subtotal\"</code>（等於 <code>price * qty</code>）並回傳更新後的字典。",
      hint: "item = dict(item); item[\"subtotal\"] = item[\"price\"] * item[\"qty\"]; return item",
      starter: `def add_subtotal(item):
    # 算出 price * qty 存進鍵 "subtotal" 並回傳字典
    return item`,
      solution: `def add_subtotal(item):
    out = dict(item)
    out["subtotal"] = out["price"] * out["qty"]
    return out`,
      tests: [
        { label: "120 元 × 3 杯", expr: 'add_subtotal({"name": "Latte", "price": 120, "qty": 3})["subtotal"]', expected: "360" },
        { label: "保留原始欄位", expr: 'add_subtotal({"name": "Tea", "price": 65, "qty": 2})["name"]', expected: '"Tea"' }
      ]
    },

    /* --- UNIT 6 (S2.2): 3 Drills --- */
    d2c: {
      unit: 6,
      codeLabel: "2C · 成績累加與計數",
      title: "關卡 2C｜用 for 迴圈算出總分與及格人數（>= 60）",
      desc: "親手寫出累加器與計數器！輸入分數清單 <code>scores</code>，回傳 <code>(總分, 及格人數)</code> 這個 Tuple。",
      hint: "total = 0; passed = 0; for s in scores: total += s; if s >= 60: passed += 1; return (total, passed)",
      starter: `def score_summary(scores):
    total = 0
    passed = 0
    # 用 for 迴圈累加 total 並計算 >= 60 的人數
    return (total, passed)`,
      solution: `def score_summary(scores):
    total = 0
    passed = 0
    for s in scores:
        total += s
        if s >= 60:
            passed += 1
    return (total, passed)`,
      tests: [
        { label: "[80, 55, 92, 60, 48] → (335, 3)", expr: "score_summary([80, 55, 92, 60, 48])", expected: "(335, 3)" },
        { label: "[100, 90] → (190, 2)", expr: "score_summary([100, 90])", expected: "(190, 2)" },
        { label: "空清單 [] → (0, 0)", expr: "score_summary([])", expected: "(0, 0)" }
      ]
    },
    d2d: {
      unit: 6,
      codeLabel: "2D · 20 筆帳目清理＋防除以零",
      title: "關卡 2D｜一口氣整合迴圈四大套路（6 項嚴格驗收）",
      desc: "完成 <code>audit_records(records)</code>：跳過 <code>&lt;= 0</code> 的髒資料並記入 <code>invalid_count</code>；合法資料累加 <code>total</code>、挑出 <code>&gt;= 500</code> 放進 <code>big_items</code>、找最高單筆 <code>max_cost</code>、並算出平均 <code>avg</code>（四捨五入小數 1 位，若全異常則回傳 <code>0</code> 絕不當機！）。",
      hint: "記得記錄 valid_count！迴圈結束後寫 avg = round(total / valid_count, 1) if valid_count > 0 else 0。",
      starter: `def audit_records(records):
    total = 0
    valid_count = 0
    invalid_count = 0
    big_items = []
    max_cost = 0
    # 請在這裡寫出你的 for 迴圈！

    avg = 0
    return {
        "total": total, "invalid_count": invalid_count,
        "big_items": big_items, "max_cost": max_cost, "avg": avg
    }`,
      solution: `def audit_records(records):
    total = 0
    valid_count = 0
    invalid_count = 0
    big_items = []
    max_cost = 0
    for x in records:
        if x <= 0:
            invalid_count += 1
            continue
        valid_count += 1
        total += x
        if x >= 500:
            big_items.append(x)
        if x > max_cost:
            max_cost = x
    avg = round(total / valid_count, 1) if valid_count > 0 else 0
    return {
        "total": total, "invalid_count": invalid_count,
        "big_items": big_items, "max_cost": max_cost, "avg": avg
    }`,
      tests: [
        { label: "20 筆合法總和 = 7989", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['total']", expected: "7989" },
        { label: "異常筆數 = 4", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['invalid_count']", expected: "4" },
        { label: "大額清單 >= 500 共 7 筆", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['big_items']", expected: "[650, 920, 500, 740, 1200, 610, 880]" },
        { label: "最高單筆 = 1200", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['max_cost']", expected: "1200" },
        { label: "合法平均 = 499.3", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['avg']", expected: "499.3" },
        { label: "魔鬼邊界：全異常 [-10, 0, -5] 不除以零當機", expr: "audit_records([-10, 0, -5])['avg']", expected: "0" }
      ]
    },
    d2e: {
      unit: 6,
      codeLabel: "2E · 英文歌詞字頻統計器（for + dict）",
      title: "關卡 2E｜統計英文句子中每個單字出現幾次（自然語言處理入門！）",
      desc: "把輸入字串 <code>text</code> 先轉小寫並用 <code>.split()</code> 切成單字清單，用 <code>for</code> 迴圈搭配字典 <code>counts</code> 統計每個字出現的次數並回傳字典！",
      hint: "for w in text.lower().split(): counts[w] = counts.get(w, 0) + 1",
      starter: `def count_words(text):
    counts = {}
    # 轉小寫切字後，用 for 迴圈累計每個單字出現次數
    return counts`,
      solution: `def count_words(text):
    counts = {}
    for w in text.lower().split():
        counts[w] = counts.get(w, 0) + 1
    return counts`,
      tests: [
        { label: "統計簡單英文歌詞（忽略大小寫）", expr: 'count_words("Rain rain go away rain")', expected: '{"rain": 3, "go": 1, "away": 1}' },
        { label: "空字串回傳空字典", expr: 'count_words("")', expected: "{}" }
      ]
    },

    /* --- UNIT 7 (S2.3): 2 Drills --- */
    d2f: {
      unit: 7,
      codeLabel: "2F · while 存錢目標機",
      title: "關卡 2F｜用 while 迴圈算出幾週能買到夢想耳機",
      desc: "完成 <code>weeks_to_save(target, weekly)</code>：從 <code>saved = 0</code>、<code>weeks = 0</code> 開始，只要還沒存夠（<code>saved &lt; target</code>）就持續每週存 <code>weekly</code> 並把週數 +1。若 <code>weekly &lt;= 0</code> 記得先回傳 <code>-1</code> 防止無窮迴圈！",
      hint: "if weekly <= 0: return -1; while saved < target: saved += weekly; weeks += 1; return weeks",
      starter: `def weeks_to_save(target, weekly):
    # 記得防呆 weekly <= 0！
    saved = 0
    weeks = 0
    return weeks`,
      solution: `def weeks_to_save(target, weekly):
    if weekly <= 0:
        return -1
    saved = 0
    weeks = 0
    while saved < target:
        saved += weekly
        weeks += 1
    return weeks`,
      tests: [
        { label: "目標 4800、每週 350 → 14 週", expr: "weeks_to_save(4800, 350)", expected: "14" },
        { label: "剛好整除 1000 / 250 → 4 週", expr: "weeks_to_save(1000, 250)", expected: "4" },
        { label: "防無窮迴圈：每週存 0 元 → -1", expr: "weeks_to_save(1000, 0)", expected: "-1" }
      ]
    },
    d2g: {
      unit: 7,
      codeLabel: "2G · 反作弊二分搜尋演算法",
      title: "關卡 2G｜親手寫出 10 步必中＋抓包說謊的二分搜尋大腦！",
      desc: "完成三個關鍵小函式：① <code>next_guess(low, high)</code> 回傳正中間整數 <code>(low + high) // 2</code>；② <code>update_range(low, high, guess, hint)</code> 當 <code>hint == \"bigger\"</code> 更新下界為 <code>guess + 1</code>，<code>\"smaller\"</code> 更新上界為 <code>guess - 1</code>；③ <code>is_lying(low, high)</code> 當 <code>low &gt; high</code> 回傳 <code>True</code>！",
      hint: "next_guess 回傳 (low + high) // 2；update_range 若 bigger 回傳 (guess + 1, high)，若 smaller 回傳 (low, guess - 1)；is_lying 回傳 low > high。",
      starter: `def next_guess(low, high):
    return low

def update_range(low, high, guess, hint):
    return low, high

def is_lying(low, high):
    return False`,
      solution: `def next_guess(low, high):
    return (low + high) // 2

def update_range(low, high, guess, hint):
    if hint == "bigger":
        return guess + 1, high
    elif hint == "smaller":
        return low, guess - 1
    return low, high

def is_lying(low, high):
    return low > high`,
      tests: [
        { label: "中點測試 (1, 1000) → 500", expr: "next_guess(1, 1000)", expected: "500" },
        { label: '提示 bigger 更新為 (501, 1000)', expr: 'update_range(1, 1000, 500, "bigger")', expected: "(501, 1000)" },
        { label: '提示 smaller 更新為 (1, 499)', expr: 'update_range(1, 1000, 500, "smaller")', expected: "(1, 499)" },
        { label: "邏輯矛盾 (626, 625) → 抓包說謊 True", expr: "is_lying(626, 625)", expected: "True" },
        { label: "實戰模擬：10 步內猜中秘密數字 731", expr: "(lambda lo,hi,s: [((lo:=u[0]),(hi:=u[1]),(s:=s+1)) for _ in range(12) if (g:=next_guess(lo,hi))!=731 and (u:=update_range(lo,hi,g,'bigger' if 731>g else 'smaller'))] and s<=10)(1,1000,1)", expected: "True" }
      ]
    },

    /* --- UNIT 9 (S3.1): 3 Drills --- */
    d3a: {
      unit: 9,
      codeLabel: "3A · def 與 return",
      title: "關卡 3A｜手寫 BMI 計算函式（記得用 return 不是 print！）",
      desc: "完成 <code>calc_bmi(weight_kg, height_cm)</code>：先把公分除以 100 轉成公尺 <code>m</code>，算出 <code>weight_kg / (m * m)</code> 並用 <code>round(..., 1)</code> 回傳。若體重或身高 <code>&lt;= 0</code> 回傳 <code>None</code>。",
      hint: "if weight_kg <= 0 or height_cm <= 0: return None; m = height_cm / 100; return round(weight_kg / (m ** 2), 1)",
      starter: `def calc_bmi(weight_kg, height_cm):
    # 防呆 <= 0，否則回傳四捨五入到小數第 1 位的 BMI
    return None`,
      solution: `def calc_bmi(weight_kg, height_cm):
    if weight_kg <= 0 or height_cm <= 0:
        return None
    m = height_cm / 100
    return round(weight_kg / (m * m), 1)`,
      tests: [
        { label: "55 kg / 165 cm → 20.2", expr: "calc_bmi(55, 165)", expected: "20.2" },
        { label: "70 kg / 175 cm → 22.9", expr: "calc_bmi(70, 175)", expected: "22.9" },
        { label: "防呆：身高 0 cm → None", expr: "calc_bmi(55, 0)", expected: "None" }
      ]
    },
    d3b: {
      unit: 9,
      codeLabel: "3B · 函式串接傳送帶",
      title: "關卡 3B｜串接兩個函式：美金換台幣 → 再加 5% 稅金",
      desc: "體會 <code>return</code> 的真正威力！先寫 <code>to_twd(usd, rate=32.0)</code>，再寫 <code>final_twd(usd)</code> 去呼叫 <code>to_twd(usd)</code> 並把結果乘以 <code>1.05</code>（取 <code>round()</code> 整數回傳）。",
      hint: "to_twd 回傳 usd * rate；final_twd 寫 return round(to_twd(usd) * 1.05)。",
      starter: `def to_twd(usd, rate=32.0):
    return 0

def final_twd(usd):
    # 呼叫上面的 to_twd(usd)，再加 5% 稅金取整數回傳
    return 0`,
      solution: `def to_twd(usd, rate=32.0):
    return usd * rate

def final_twd(usd):
    return round(to_twd(usd) * 1.05)`,
      tests: [
        { label: "to_twd(10) → 320.0", expr: "to_twd(10)", expected: "320.0" },
        { label: "final_twd(10) 含 5% 稅 → 336", expr: "final_twd(10)", expected: "336" },
        { label: "final_twd(100) 含 5% 稅 → 3360", expr: "final_twd(100)", expected: "3360" }
      ]
    },
    d3c: {
      unit: 9,
      codeLabel: "3C · try / except 防當機氣囊",
      title: "關卡 3C｜打造打不死的 safe_divide(a_text, b_text)",
      desc: "把兩個文字輸入轉成 <code>float</code> 相除並 <code>round(..., 2)</code> 回傳。如果轉型失敗回傳 <code>\"格式錯誤\"</code>，如果分母為 0 回傳 <code>\"不可除以零\"</code>——絕不崩潰！",
      hint: "用 try: a = float(a_text); b = float(b_text); return round(a / b, 2) 搭配 except ValueError: ... 和 except ZeroDivisionError: ...",
      starter: `def safe_divide(a_text, b_text):
    # 用 try / except 接住 ValueError 與 ZeroDivisionError！
    return 0`,
      solution: `def safe_divide(a_text, b_text):
    try:
        a = float(a_text)
        b = float(b_text)
        return round(a / b, 2)
    except ValueError:
        return "格式錯誤"
    except ZeroDivisionError:
        return "不可除以零"`,
      tests: [
        { label: '"10" / "4" → 2.5', expr: 'safe_divide("10", "4")', expected: "2.5" },
        { label: '"abc" / "2" → "格式錯誤"', expr: 'safe_divide("abc", "2")', expected: '"格式錯誤"' },
        { label: '"10" / "0" → "不可除以零"', expr: 'safe_divide("10", "0")', expected: '"不可除以零"' }
      ]
    },

    /* --- UNIT 10 (S3.2): Fix AI's Broken Planner! --- */
    d3d: {
      unit: 10,
      codeLabel: "3D · 親手修補 AI 考前排程器（5/5 驗收）",
      title: "關卡 3D｜把 AI 寫壞的考前排程器修到合乎人性與數學正確！",
      desc: "規則：① 若 <code>days_left &lt;= 0</code> 或 <code>not subjects</code> 回傳 <code>{\"error\": \"輸入無效\"}</code>；② 算出 <code>raw_daily = total_hours / days_left</code>，但每日上限最多 <code>8.0</code> 小時（若超過則標記 <code>overload = True</code> 且只排 <code>8.0</code> 小時！）；③ 依各科難度 <code>diff</code> <strong>正比</strong>分配每日時間（最難分最多！），回傳 <code>{\"daily\": 實際每日時數, \"overload\": 布林, \"plan\": {科目: 時數}}</code>。",
      hint: "total_diff = sum(d for _, d in subjects)；每科分配 round(daily * (d / total_diff), 1)。記得 raw_daily > 8 時把 daily 壓在 8.0 且 overload = True！",
      starter: `# 這是 AI 寫壞的版本：剩 0 天會當機、22 小時不警示、最難科目時間反而最少！請修好它！
def make_safe_plan(subjects, days_left, total_hours):
    daily = total_hours / days_left
    plan = {}
    for name, diff in subjects:
        plan[name] = round(daily * ((6 - diff) / 10), 1)
    return {"daily": round(daily, 1), "overload": False, "plan": plan}`,
      solution: `def make_safe_plan(subjects, days_left, total_hours):
    if days_left <= 0 or not subjects or total_hours <= 0:
        return {"error": "輸入無效"}
    raw_daily = total_hours / days_left
    overload = raw_daily > 8
    daily = 8.0 if overload else round(raw_daily, 1)
    total_diff = sum(d for _, d in subjects)
    plan = {}
    for name, diff in subjects:
        plan[name] = round(daily * (diff / total_diff), 1)
    return {"daily": daily, "overload": overload, "plan": plan}`,
      tests: [
        { label: "防除以零：剩 0 天回傳 error", expr: '"error" in make_safe_plan([("Math", 5)], 0, 10)', expected: "True" },
        { label: "防空清單：無科目回傳 error", expr: '"error" in make_safe_plan([], 3, 10)', expected: "True" },
        { label: "防爆肝：剩 1 天 22hr → overload=True 且每日上限 8.0", expr: 'make_safe_plan([("Math", 5), ("Eng", 3)], 1, 22)["overload"] and make_safe_plan([("Math", 5), ("Eng", 3)], 1, 22)["daily"] == 8.0', expected: "True" },
        { label: "權重正確：最難 Math(5) 分到比 History(1) 多！", expr: 'make_safe_plan([("Math", 5), ("History", 1)], 2, 12)["plan"]["Math"] > make_safe_plan([("Math", 5), ("History", 1)], 2, 12)["plan"]["History"]', expected: "True" },
        { label: "正常情況：2 天 12hr → daily=6.0 且 overload=False", expr: 'make_safe_plan([("Math", 4), ("Bio", 2)], 2, 12)["daily"] == 6.0 and not make_safe_plan([("Math", 4), ("Bio", 2)], 2, 12)["overload"]', expected: "True" }
      ]
    }
  };

  /* ===== Unit 4 (Session 1 Mini-Project): Playable Decision App ===== */
  const S1_PROJECTS = {
    drink: {
      name: "深夜手搖／咖啡精準推薦師",
      q1: { label: "現在的精神狀態", opts: ["快睡著了", "剛剛好", "超亢奮"] },
      q2: { label: "喜歡的口感", opts: ["清爽茶感", "濃郁奶香", "微酸氣泡"] },
      q3: { label: "怕不怕胖／甜度偏好", opts: ["無糖健康", "微糖剛好", "螞蟻人全糖"] },
      code: `def decide_result(q1, q2, q3):
    # 這是你的決策大腦！試試修改門檻、新增隱藏組合或改寫推薦評語！
    if q1 == "快睡著了" and q2 == "濃郁奶香":
        return {
            "badge": "熬夜救星推薦",
            "title": "雙份濃縮燕麥拿鐵",
            "desc": "雙倍咖啡因幫你開機，燕麥奶滑順不膩，適合考前衝刺。",
            "tag": "提神指數 95%"
        }
    elif q2 == "微酸氣泡":
        sweet = "無糖氣泡" if q3 == "無糖健康" else "蜂蜜微甜"
        return {
            "badge": "靈感喚醒推薦",
            "title": f"西西里檸檬氣泡美式（{sweet}）",
            "desc": "果酸配氣泡瞬間清醒，讀書寫程式都不會昏昏欲睡。",
            "tag": "清爽指數 92%"
        }
    elif q3 == "螞蟻人全糖" and q2 == "濃郁奶香":
        return {
            "badge": "多巴胺滿格推薦",
            "title": "黑糖珍珠厚鮮奶",
            "desc": "今天辛苦了，直接用療癒系焦香黑糖幫自己充飽電！",
            "tag": "療癒指數 99%"
        }
    elif q1 == "超亢奮" and q3 == "無糖健康":
        return {
            "badge": "零負擔平衡款",
            "title": "冷泡四季春青茶（無糖去冰）",
            "desc": "不額外刺激神經，用清雅茶香穩定節奏、保持專注。",
            "tag": "專注指數 90%"
        }
    else:
        return {
            "badge": "百搭安全牌",
            "title": "蜂蜜鮮奶紅茶（微糖少冰）",
            "desc": "溫和順口，不論念書、聽歌或聊天都剛剛好。",
            "tag": "好評指數 88%"
        }`
    },
    club: {
      name: "你的隱藏天賦定位測驗",
      q1: { label: "遇到一團亂的分組報告，你通常先做什麼？", opts: ["立刻拆工作清單", "先想一個最酷點子", "照顧大家氣氛"] },
      q2: { label: "週末多出 3 小時空檔，你最想？", opts: ["解謎或玩策略遊戲", "創作音樂／畫畫／拍片", "約朋友深聊探索新店"] },
      q3: { label: "你最受不了 AI 哪一點？", opts: ["邏輯漏洞算錯數", "作品太制式沒靈魂", "講話沒溫度不懂人心"] },
      code: `def decide_result(q1, q2, q3):
    if q1 == "立刻拆工作清單" and q3 == "邏輯漏洞算錯數":
        return {
            "badge": "天賦原型 · ARCHITECT",
            "title": "冷靜精準的系統架構師",
            "desc": "你天生擅長把混亂變成秩序，最容易一眼看出 AI 藏起來的邏輯破綻！",
            "tag": "主武器：拆解與驗證"
        }
    elif q1 == "先想一個最酷點子" or q2 == "創作音樂／畫畫／拍片":
        return {
            "badge": "天賦原型 · CREATOR",
            "title": "跨界靈感導演",
            "desc": "你不滿足於標準答案，懂得用程式與 AI 當畫筆，做出獨一無二的作品。",
            "tag": "主武器：原創與美感"
        }
    elif q1 == "照顧大家氣氛" and q3 == "講話沒溫度不懂人心":
        return {
            "badge": "天賦原型 · FINDER",
            "title": "高敏銳度問題發掘者",
            "desc": "你最懂真實人類的痛點，正是 CMU 教授說 AI 時代最稀缺的 Problem Finder！",
            "tag": "主武器：同理與定義問題"
        }
    else:
        return {
            "badge": "天賦原型 · STRATEGIST",
            "title": "全能平衡策展人",
            "desc": "你在理性邏輯與感性體驗之間切換自如，非常適合領導人機協作專案。",
            "tag": "主武器：整合與判斷"
        }`
    },
    rpg: {
      name: "校園突發事件生存冒險",
      q1: { label: "距離專題發表只剩 15 分鐘，簡報檔突然打不開！", opts: ["檢查備份與原始碼", "立刻改口頭白板演示", "先叫 AI 重生一版"] },
      q2: { label: "評審突然問了一個超刁鑽的邊界問題：", opts: ["誠實承認並講修法", "現場跑測試證明", "硬掰一個聽起來專業的答案"] },
      q3: { label: "隊友緊張到忘詞：", opts: ["微笑接球幫補重點", "自己把整段講完"] },
      code: `def decide_result(q1, q2, q3):
    if q2 == "硬掰一個聽起來專業的答案":
        return {
            "badge": "BAD ENDING · 信用危機",
            "title": "被評審當場抓包！",
            "desc": "跟 AI 產生幻覺一樣，不懂裝懂最容易失去信任。誠實面對漏洞反而加分！",
            "tag": "存活分數 35/100"
        }
    elif q1 == "先叫 AI 重生一版" and q2 != "現場跑測試證明":
        return {
            "badge": "RISKY ENDING · 轉傳機危機",
            "title": "沒檢查直接上台，現場冒出 Silent Bug！",
            "desc": "急著拿 AI 產出救急卻沒做測試，幸好隊友幫忙圓場才驚險過關。",
            "tag": "存活分數 62/100"
        }
    elif q1 == "檢查備份與原始碼" and q3 == "微笑接球幫補重點":
        return {
            "badge": "TRUE ENDING · 傳說級團隊王牌",
            "title": "冷靜救場＋完美默契拿下全場最高分！",
            "desc": "懂底層所以不怕突發狀況，加上對隊友的體貼，這就是 AI 搶不走的人類魅力。",
            "tag": "存活分數 100/100"
        }
    else:
        return {
            "badge": "GOOD ENDING · 臨危不亂",
            "title": "靠紮實實力穩穩過關！",
            "desc": "雖然遇到意外，但因為你真正理解自己的作品，沒有投影片依然說服全場。",
            "tag": "存活分數 88/100"
        }`
    }
  };

  /* ===== Unit 8 (Session 2): 4 Monte Carlo Simulations ===== */
  const SIMULATIONS = {
    monty: {
      title: "三門問題（Monty Hall）：主持人開一扇空門後，該不該換門？",
      desc: "直覺常以為剩兩扇門各 50%。鎖定你的直覺，讓 Python 跑 10,000 次！試著把 DOORS 改成 100 扇門感受極致直覺翻轉！",
      mainLabel: "堅持換門勝率",
      altLabel: "死守原門勝率",
      code: `import random

TRIALS = 10000
DOORS = 3          # 試試改成 10 或 100 扇門！
switch_wins = 0
stay_wins = 0

for _ in range(TRIALS):
    prize = random.randrange(DOORS)
    pick = random.randrange(DOORS)
    if pick == prize:
        stay_wins += 1
    else:
        switch_wins += 1

sw = round(switch_wins / TRIALS * 100, 1)
st = round(stay_wins / TRIALS * 100, 1)
print(f"模擬 {TRIALS} 次（{DOORS} 扇門）｜換門勝率：{sw}%｜不換勝率：{st}%")
print(f"__SIM_RESULT__:{sw}:{st}")`
    },
    birthday: {
      title: "生日悖論：一個 23 人的班級，有人同一天生日的機率有多高？",
      desc: "一年有 365 天，23 個人聽起來超少對吧？鎖定你的直覺，試著把 PEOPLE 改成你們班的人數！",
      mainLabel: "至少兩人同天生日",
      altLabel: "全員生日都不同",
      code: `import random

TRIALS = 10000
PEOPLE = 23        # 改成你們班人數試試看！
shared = 0

for _ in range(TRIALS):
    days = [random.randint(1, 365) for _ in range(PEOPLE)]
    if len(set(days)) < PEOPLE:
        shared += 1

rate = round(shared / TRIALS * 100, 1)
print(f"{PEOPLE} 個人模擬 {TRIALS} 次｜撞生日機率：{rate}%｜沒撞：{round(100-rate,1)}%")
print(f"__SIM_RESULT__:{rate}:{round(100-rate,1)}")`
    },
    gacha: {
      title: "手遊 1% 機率大獎：連抽 100 次，完全槓龜（0 中獎）的機率？",
      desc: "很多人覺得 1% × 100 次就穩中了！跑 10,000 次看真相，再試試把 PULLS 改成 230 次！",
      mainLabel: "100 抽完全槓龜機率",
      altLabel: "至少抽中 1 次機率",
      code: `import random

TRIALS = 10000
PULLS = 100        # 試試改成 200 或 300 抽！
RATE = 0.01
zero_hit = 0

for _ in range(TRIALS):
    if not any(random.random() < RATE for _ in range(PULLS)):
        zero_hit += 1

miss = round(zero_hit / TRIALS * 100, 1)
hit = round(100 - miss, 1)
print(f"{RATE*100}% 機率連抽 {PULLS} 次｜完全槓龜：{miss}%｜至少中 1 次：{hit}%")
print(f"__SIM_RESULT__:{miss}:{hit}")`
    },
    coin: {
      title: "連丟 10 次公正硬幣，出現「連續 4 次正面」的機率有多高？",
      desc: "大家以為連續 4 次正面很少見，所以看到連出就覺得硬幣作弊。用 10,000 次模擬拆穿錯覺！",
      mainLabel: "出現至少 4 連正面",
      altLabel: "未出現 4 連正面",
      code: `import random

TRIALS = 10000
FLIPS = 10
STREAK = "HHHH"    # 試試改成 "HHHHH"（5 連正面）！
hits = 0

for _ in range(TRIALS):
    seq = "".join(random.choice("HT") for _ in range(FLIPS))
    if STREAK in seq:
        hits += 1

rate = round(hits / TRIALS * 100, 1)
print(f"連丟 {FLIPS} 次硬幣模擬 {TRIALS} 次｜出現 {STREAK} 機率：{rate}%")
print(f"__SIM_RESULT__:{rate}:{round(100-rate,1)}")`
    }
  };

  /* ===== Unit 10 (Session 3.2): Buggy AI Planner Code ===== */
  const BUGGY_PLANNER = `def make_plan(subjects, days_left, total_hours):
    hours_per_day = total_hours / days_left
    print(f"每日建議讀書：{hours_per_day} 小時")
    for name, diff in subjects:
        share = (6 - diff) / 10
        print(f"  - {name} (難度 {diff}): {round(hours_per_day * share, 1)} 小時")
    return "計畫完成，依此執行即可滿分！"`;

  /* ===== Unit 11 (Session 3.3): 4 Visual Mini-App Project Presets ===== */
  const S3_PRESETS = {
    study: {
      title: "不會爆肝的考前讀書策略儀表板",
      problem: "考前時間有限，需要依各科難度合理分配每日讀書量，且避免排程過度壓榨睡眠。",
      r1: "每日總時數絕不超過 8 小時合理上限",
      r2: "難度越高的科目分配到越多時間",
      r3: "剩餘天數 <= 0 或無科目時溫柔攔截不當機",
      code: `import json

# 模組 1：品管檢查員（Level 0 親手把關）
def check_input(subjects, days_left, total_hours):
    if days_left <= 0:
        return False, "剩餘天數必須大於 0！"
    if not subjects:
        return False, "請至少輸入一個複習科目。"
    if total_hours <= 0:
        return False, "總複習時數必須大於 0。"
    return True, "OK"

# 模組 2：核心決策大腦（可調整權重公式或最大上限）
def solve_core(subjects, days_left, total_hours, max_daily=8.0):
    raw_daily = total_hours / days_left
    overload = raw_daily > max_daily
    daily = max_daily if overload else round(raw_daily, 1)
    total_diff = sum(d for _, d in subjects)
    bars = []
    for name, diff in sorted(subjects, key=lambda x: x[1], reverse=True):
        hrs = round(daily * (diff / total_diff), 1)
        bars.append({"label": f"{name} (難度 {diff})", "val": hrs, "unit": "hr", "pct": round(hrs / daily * 100, 1)})
    return {"daily": daily, "raw_daily": round(raw_daily, 1), "overload": overload, "bars": bars}

# 模組 3：視覺結果卡輸出（直接驅動右側迷你 App！）
def render_card(result):
    warn = f"原需 {result['raw_daily']} hr/天，已自動啟動防爆肝上限 {result['daily']} hr，建議優先抓高分考點！" if result["overload"] else f"每日 {result['daily']} hr 屬於健康節奏，維持充足睡眠效率最高。"
    payload = {
        "kind": "bars",
        "badge": "防爆肝警戒" if result["overload"] else "健康讀書計畫",
        "title": f"每日複習配額：{result['daily']} 小時",
        "alert": warn,
        "overload": result["overload"],
        "items": result["bars"]
    }
    print("__APP_CARD__" + json.dumps(payload, ensure_ascii=False))

# ===== 試試修改這裡的科目難度或天數 =====
subjects = [("Math 微積分", 5), ("Biology 生物", 4), ("English Essay", 3), ("History 歷史", 2)]
days_left = 3
total_hours = 28

ok, msg = check_input(subjects, days_left, total_hours)
if not ok:
    print("輸入攔截：", msg)
else:
    res = solve_core(subjects, days_left, total_hours)
    render_card(res)
    print(f"已完成 {len(subjects)} 科排程計算！")`
    },
    music: {
      title: "2D 音樂情緒星圖推薦引擎",
      problem: "想依當下的能量與情緒精準挑歌，但串流推薦常常太隨機，想親手設計座標推薦演算法。",
      r1: "座標必須落在 0～10 合理範圍內",
      r2: "以歐式距離由近到遠排序並推薦 Top 3",
      r3: "視覺化標出我的心情座標與最近歌曲連線",
      code: `import math, json

def check_input(mood_x, mood_y, songs):
    if not (0 <= mood_x <= 10 and 0 <= mood_y <= 10):
        return False, "能量與愉悅度座標必須介於 0 到 10 之間！"
    if not songs:
        return False, "歌單不可為空。"
    return True, "OK"

def solve_core(mood_x, mood_y, songs):
    ranked = []
    for s in songs:
        dist = round(math.hypot(s["x"] - mood_x, s["y"] - mood_y), 2)
        ranked.append({"name": s["name"], "x": s["x"], "y": s["y"], "dist": dist})
    ranked.sort(key=lambda item: item["dist"])
    return ranked

def render_card(mood_x, mood_y, ranked):
    top = ranked[0]
    payload = {
        "kind": "starmap",
        "badge": "2D 音樂星圖引擎",
        "title": f"首選推薦：{top['name']}（距離 {top['dist']}）",
        "alert": f"你的心情座標 ({mood_x}, {mood_y}) 與前 3 名歌曲已定位完成。",
        "me": [mood_x, mood_y],
        "songs": ranked
    }
    print("__APP_CARD__" + json.dumps(payload, ensure_ascii=False))

# ===== 試試加入你自己喜歡的歌曲座標！ =====
MY_ENERGY, MY_VALENCE = 6.5, 7.8
LIBRARY = [
    {"name": "Cruel Summer",  "x": 8.4, "y": 8.2},
    {"name": "Midnight Rain", "x": 2.8, "y": 3.2},
    {"name": "Daylight",      "x": 5.8, "y": 8.5},
    {"name": "Study Lo-Fi",   "x": 3.0, "y": 6.5},
    {"name": "Levitating",    "x": 8.8, "y": 9.1},
    {"name": "Night Drive",   "x": 6.2, "y": 5.8}
]

ok, msg = check_input(MY_ENERGY, MY_VALENCE, LIBRARY)
if not ok:
    print("攔截：", msg)
else:
    ranked = solve_core(MY_ENERGY, MY_VALENCE, LIBRARY)
    render_card(MY_ENERGY, MY_VALENCE, ranked)
    for i, s in enumerate(ranked[:3], 1):
        print(f"Top {i}: {s['name']} (距離 {s['dist']})")`
    },
    essay: {
      title: "英文 Essay / 歌詞詞彙診斷偵探",
      problem: "寫英文報告常不自覺重複使用同一個單字，需要快速抓出高頻重複字與詞彙多樣性。",
      r1: "至少輸入 5 個有效英文單字才進行分析",
      r2: "自動忽略 the/and/to 等常見停用詞與標點符號",
      r3: "算出詞彙多樣性百分比並視覺化列出 Top 5 高頻字",
      code: `import json

def check_input(text):
    words = [w for w in text.split() if any(c.isalpha() for c in w)]
    if len(words) < 5:
        return False, "請至少輸入 5 個英文單字再進行診斷！"
    return True, "OK"

def solve_core(text):
    stop = {"the","a","an","and","to","of","in","is","it","i","you","my","on","we","that","for","with"}
    clean = "".join(c if (c.isalpha() or c.isspace()) else " " for c in text.lower())
    words = clean.split()
    counts = {}
    for w in words:
        if w not in stop and len(w) > 2:
            counts[w] = counts.get(w, 0) + 1
    top5 = sorted(counts.items(), key=lambda x: x[1], reverse=True)[:5]
    diversity = round(len(set(words)) / len(words) * 100, 1)
    return {"total": len(words), "diversity": diversity, "top5": top5}

def render_card(res):
    max_c = res["top5"][0][1] if res["top5"] else 1
    bars = [{"label": w, "val": c, "unit": "次", "pct": round(c / max_c * 100, 1)} for w, c in res["top5"]]
    tip = "詞彙豐富度很棒！" if res["diversity"] >= 68 else "有幾個字重複偏高，建議幫排名前 2 的字找同義詞替換！"
    payload = {
        "kind": "bars",
        "badge": f"詞彙多樣性 {res['diversity']}%",
        "title": f"共診斷 {res['total']} 個單字｜Top 5 高頻關鍵字",
        "alert": tip,
        "overload": res["diversity"] < 68,
        "items": bars
    }
    print("__APP_CARD__" + json.dumps(payload, ensure_ascii=False))

# ===== 貼上一段你自己的英文 Essay 或歌詞試試！ =====
SAMPLE_ESSAY = """
Technology shapes modern learning, and modern students use technology every day.
When students learn core thinking skills instead of copying answers, students build real confidence.
True learning turns powerful tools into creative leverage for future learning.
"""

ok, msg = check_input(SAMPLE_ESSAY)
if not ok:
    print("攔截：", msg)
else:
    res = solve_core(SAMPLE_ESSAY)
    render_card(res)
    print(f"總字數 {res['total']}｜不重複詞彙比例 {res['diversity']}%")`
    },
    pwd: {
      title: "駭客級密碼安全體檢儀",
      problem: "日常註冊帳號常設出太好猜的弱密碼，想打造一個能立刻找出弱點並估算破解時間的體檢工具。",
      r1: "空字串或含空白的密碼應立刻警示",
      r2: "檢查 4 大字元種類與常見弱密碼清單",
      r3: "輸出 0～100 安全分數與具體升級建議",
      code: `import json

def check_input(pwd):
    if not pwd or not pwd.strip():
        return False, "密碼不可為空白！"
    return True, "OK"

def solve_core(pwd):
    weak_list = {"123456", "password", "qwerty", "111111", "abc123"}
    checks = [
        ("長度 >= 12 碼", len(pwd) >= 12),
        ("包含大寫字母", any(c.isupper() for c in pwd)),
        ("包含小寫字母", any(c.islower() for c in pwd)),
        ("包含數字",     any(c.isdigit() for c in pwd)),
        ("包含特殊符號", any(not c.isalnum() for c in pwd)),
        ("非高危弱密碼", pwd.lower() not in weak_list)
    ]
    score = round(sum(1 for _, ok in checks if ok) / len(checks) * 100)
    return {"score": score, "checks": checks}

def render_card(pwd, res):
    bars = [{"label": name, "val": "通過" if ok else "未達標", "unit": "", "pct": 100 if ok else 18} for name, ok in res["checks"]]
    payload = {
        "kind": "bars",
        "badge": f"安全指數 {res['score']} / 100",
        "title": f"密碼體檢報告（長度 {len(pwd)} 碼）",
        "alert": "防護等級優秀！" if res["score"] >= 83 else "偵測到安全弱點，建議補齊未達標項目（如拉長到 12 碼以上並混入符號）。",
        "overload": res["score"] < 83,
        "items": bars
    }
    print("__APP_CARD__" + json.dumps(payload, ensure_ascii=False))

# ===== 改改看 TEST_PWD 測試不同強度的密碼結構 =====
TEST_PWD = "Taipei#Tea2026"

ok, msg = check_input(TEST_PWD)
if not ok:
    print("攔截：", msg)
else:
    res = solve_core(TEST_PWD)
    render_card(TEST_PWD, res)
    print(f"密碼安全分數：{res['score']} / 100")`
    }
  };

  /* ===== 8 Devil Edge-Case & AI Review Attack Cards ===== */
  const ATTACK_CARDS = [
    { num: "CARD 01", title: "大小寫與空白亂混", target: '輸入 "  ViP  " 或 "  MaTh "', check: "檢查是否加上 .strip().lower() 清理髒字串。" },
    { num: "CARD 02", title: "負數與零值亂入", target: "金額、天數或人數輸入 -500 或 0", check: "檢查第一道防呆是否攔截，避免 ZeroDivisionError。" },
    { num: "CARD 03", title: "倒貼破產陷阱", target: "低價商品疊加固定折抵變負數", check: "檢查是否設定下限 0，絕不能算成倒貼錢。" },
    { num: "CARD 04", title: "剛好壓線邊界客", target: "金額剛好 1000 或分數剛好 60", check: "檢查 > 與 >= 是否符合規格中的「以上／含」。" },
    { num: "CARD 05", title: "條件順序地雷", target: "寬鬆條件排在嚴格條件前面", check: "檢查 if / elif 是否由最嚴格條件往下排列。" },
    { num: "CARD 06", title: "全異常髒資料清單", target: "清單全部都是 [-10, 0, -5]", check: "檢查有效筆數為 0 時計算平均會不會當機。" },
    { num: "CARD 07", title: "不合人性的合理性", target: "一天排 22 小時、或最難科目時間最少", check: "檢查 Reward Function 與安全警示是否生效。" },
    { num: "CARD 08", title: "口頭逐行口譯審查", target: "隨機指 AI 幫你寫的任 3 行程式碼", check: "不看註解能否講出運作邏輯？拒絕當人肉轉傳機！" }
  ];

  global.CURRICULUM = {
    CMU_CARDS,
    MAGIC_DEMOS,
    COLLIDER_PRESETS,
    QUIZZES,
    BUG_DETECTIVES,
    DRILLS,
    S1_PROJECTS,
    SIMULATIONS,
    BUGGY_PLANNER,
    S3_PRESETS,
    ATTACK_CARDS
  };
})(window);
