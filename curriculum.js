/* Curriculum Data Module — Zero Emojis, Beginner-Friendly No-Def Entry Drills, Pop Quizzes, Bug Detectives, 6 Magic Demos & 3 Visual Mini-App Studios */
(function (global) {
  "use strict";

  const CMU_CARDS = [
    { tag: "ZICO KOLTER · OPENAI 董事", q: "「以後沒人手敲基礎程式，但每個人都該學程式」不矛盾嗎？", body: "就像微積分——計算機早就比人算得快，但我們依然學它來訓練「結構化序列思維」。寫程式正是 AI 時代的大腦思維體操。" },
    { tag: "DAPHNE IPPOLITO · CMU 教授", q: "只靠自然語言叫 AI 寫（Vibe Coding）最大的隱形風險？", body: "<strong>沉默的 Bug（Silent Bug）</strong>：程式毫無紅字報錯、畫面很漂亮，卻偷偷算錯帳。沒自己打過基礎語法，根本看不出哪裡錯。" },
    { tag: "PO-SHEN LOH · CMU 數學教授", q: "什麼是「人肉轉傳機」？答案免費時代什麼最值錢？", body: "原封不動把需求丟給 AI 再交差就是人肉轉傳機。答案成本歸零後，最值錢的是 <strong>Problem Finding（找到真問題）</strong> 與理解人性。" },
    { tag: "ZICO KOLTER · REWARD FUNCTION", q: "AI 跑得比人快一百倍，誰來決定它有沒有走偏？", body: "<strong>人類始終是裁判標準（Reward Function）</strong>。只有人能定義什麼叫健康、公平與有意義，AI 才能往對的方向加速。" },
    { tag: "CONITZER & RAGHUNATHAN", q: "AI 早在 1997 年就打敗西洋棋王，西洋棋消失了嗎？", body: "沒有，反而更蓬勃！因為人們看重的是人的判斷、設計與連結；AI 成為強大陪練，創造意義的依然是人。" },
    { tag: "KOLTER & LOH · 底層實力", q: "為什麼每堂都要先「自己親手敲一次」再用 AI？", body: "就像學英文先自己寫句子才真記住：自己打過底層，程式才屬於你，你才能在關鍵時刻審查、修改並為成果負責。" }
  ];

  const MAGIC_DEMOS = {
    synth: {
      title: "Python 音樂合成器（改動音符或 BPM，立刻聽見聲音變化！）",
      desc: "這就是學生操作的第一步：試試把 BPM 改成 165，或把 MELODY 裡的一個音符換成 \"A4\"、\"C5\"，按下執行直接聽見你的新旋律！",
      code: `import json

# 動手改改看！把 BPM 調快或換掉幾個音符（支援 C4~C6，休止符用 "-"）
BPM = 138
MELODY = [
    ("C4", 1), ("E4", 1), ("G4", 1), ("B4", 1),
    ("C5", 2), ("G4", 1), ("E4", 1),
    ("A4", 1), ("G4", 1), ("F4", 1), ("E4", 1),
    ("D4", 2), ("G4", 2), ("C5", 4)
]

notes_out = [{"note": n, "beats": b} for n, b in MELODY]
print(f"已編譯 {len(notes_out)} 個音符｜速度 {BPM} BPM｜啟動瀏覽器合成器播放！")
print("__DEMO_SYNTH__" + json.dumps({"bpm": BPM, "notes": notes_out}))`
    },
    art: {
      title: "陽光彩虹星雲畫家（改一個角度數字，立刻變出全新圖騰）",
      desc: "試試把 ANGLE 改成 91、123、144 或 170，按執行立刻看迴圈畫出截然不同的幾何花紋！",
      code: `import math, json

STEPS = 72
ANGLE = 137        # 動手改這裡！試試 91、123、144 或 170
GROW = 1.95
PALETTE = ["#f45d48", "#f43f8e", "#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b"]

x, y, heading = 160.0, 120.0, 0.0
segments = []
for i in range(STEPS):
    dist = 10 + i * GROW
    rad = math.radians(heading)
    nx, ny = x + math.cos(rad) * dist, y + math.sin(rad) * dist
    segments.append({"x1": round(x,1), "y1": round(y,1), "x2": round(nx,1), "y2": round(ny,1), "color": PALETTE[i % len(PALETTE)]})
    x, y = nx, ny
    heading += ANGLE

print(f"已繪製 {STEPS} 道彩光線段｜旋轉角 {ANGLE} 度")
print("__DEMO_ART__" + json.dumps(segments))`
    },
    pixel: {
      title: "彩色像素畫板（改動矩陣裡的 0~4，畫出你自己的發光像素圖）",
      desc: "0=底色、1=晴空藍、2=暖陽黃、3=珊瑚粉、4=薰衣草紫。隨手改幾個數字再按執行，馬上看到像素圖改變！",
      code: `import json

PATTERN = [
    [0,0,3,3,0,3,3,0,0],
    [0,3,3,2,3,3,3,3,0],
    [3,3,2,3,3,3,3,3,3],
    [3,3,3,3,3,3,3,3,3],
    [3,3,3,3,3,3,3,3,3],
    [0,3,3,3,3,3,3,3,0],
    [0,0,3,3,3,3,3,0,0],
    [0,0,0,3,3,3,0,0,0],
    [0,0,0,0,3,0,0,0,0],
]

lit = sum(1 for row in PATTERN for c in row if c > 0)
print(f"9x9 像素畫完成｜共點亮 {lit} 格色彩")
print("__DEMO_PIXEL__" + json.dumps(PATTERN))`
    },
    pwd: {
      title: "密碼破解時間計算儀（測測看長度與符號差多少！）",
      desc: "把 PASSWORD 改成 \"123456\" 或 \"MyTea#2026!\"（別填真實密碼），按執行看破解時間從不到 1 秒跳到超過千年！",
      code: `import json

PASSWORD = "MyCoffee@2026!"   # 試試改成 "123456" 或 "catdog99"！

pool = 0
if any(c.islower() for c in PASSWORD): pool += 26
if any(c.isupper() for c in PASSWORD): pool += 26
if any(c.isdigit() for c in PASSWORD): pool += 10
if any(not c.isalnum() for c in PASSWORD): pool += 32

secs = (pool ** len(PASSWORD) if pool else 1) / 1e10
if secs < 1: label, score = "不到 1 秒（瞬間破解）", 15
elif secs < 3600: label, score = f"約 {round(secs/60, 1)} 分鐘", 35
elif secs < 86400 * 365: label, score = f"約 {round(secs/86400, 1)} 天", 62
elif secs < 86400 * 365 * 1000: label, score = f"約 {round(secs/(86400*365), 1)} 年", 84
else: label, score = "超過千年（極高強度）", 98

print(f"字元池：{pool}｜長度：{len(PASSWORD)}｜暴力破解估計：{label}")
print("__DEMO_PWD__" + json.dumps({"pwd": PASSWORD, "len": len(PASSWORD), "pool": pool, "label": label, "score": score}))`
    }
  };

  const COLLIDER_PRESETS = [
    { left: '"100"', op: "+", right: '"200"', result: '"100200" (str)', note: "有引號就是文字！文字相加會黏在一起，不是 300。" },
    { left: "100", op: "+", right: "200", result: "300 (int)", note: "沒引號才是整數 int，Python 會正確做數學加法。" },
    { left: '"Ha"', op: "*", right: "3", result: '"HaHaHa" (str)', note: "文字乘以整數會重複字串，畫星星進度條超好用！" },
    { left: '"100"', op: "+", right: "50", result: "TypeError 衝突！", note: "文字不能直接加數字，必須先用 int(\"100\") 轉型。" },
    { left: '"  ViP "', op: ".strip().lower()", right: "", result: '"vip" (str)', note: ".strip() 去空白＋.lower() 轉小寫，處理使用者輸入必學！" }
  ];

  const QUIZZES = {
    s05: {
      id: "q_s05", tag: "隨堂測驗 01 · 動機校準",
      q: "AI 寫程式這麼快，為什麼我們還是要像學英文一樣先親手打基礎語法？",
      options: [
        "為了背出比 AI 更多的冷門指令，比打字速度",
        "親手打得出來才算真正看懂，才能精準指揮 AI、抓錯並想更難的問題",
        "應該完全禁止用 AI，從頭到尾純手寫才算有能力",
        "只要會複製貼上 Prompt 就完全不需要看懂程式碼"
      ],
      correct: 1,
      explain: "完全正確！就像學英文與表達是為了更好溝通與深度思考，親手敲過基礎才能真正看懂並駕馭 AI。"
    },
    s06: {
      id: "q_s06", tag: "隨堂測驗 02 · 型態陷阱快答",
      q: "如果表單讀進來的價格是字串 price = \"250\"，直接寫 price * 2 會發生什麼？",
      options: ["算出整數 500", "變成 \"250250\"（字串重複兩次，且完全不報錯！）", "變成 250.0", "直接報 SyntaxError"],
      correct: 1,
      explain: "答對了！這就是沉默的型態陷阱——必須先用 int(price) * 2 才會算出 500。"
    },
    s10: {
      id: "q_s10", tag: "隨堂測驗 03 · 邊界與浮點彩蛋",
      q: "規定「滿 1,000 元（含 1,000）免運」，且要檢查 0.1 + 0.2 是否等於 0.3，哪組最穩健？",
      options: [
        "amount > 1000 且 (0.1 + 0.2) == 0.3",
        "amount >= 1000 且 round(0.1 + 0.2, 2) == 0.3",
        "amount == 1000 且 (0.1 + 0.2) == 0.3",
        "amount > 999 且 \"0.3\" == 0.3"
      ],
      correct: 1,
      explain: "精準！「含 1,000」一定要寫 >=；另外電腦算 0.1 + 0.2 會是 0.30000000000000004，記得用 round()！"
    },
    s14: {
      id: "q_s14", tag: "隨堂測驗 04 · 索引直覺",
      q: "已知 playlist = [\"A\", \"B\", \"C\", \"D\"]，請問 playlist[1] 與 playlist[-1] 分別是什麼？",
      options: ["\"A\" 和 \"C\"", "\"B\" 和 \"D\"", "\"B\" 和 \"A\"", "報 IndexError"],
      correct: 1,
      explain: "沒錯！索引從 0 開始所以 [1] 是 \"B\"；負數 [-1] 永遠指最後一項 \"D\"！"
    },
    s16: {
      id: "q_s16", tag: "隨堂測驗 05 · 防除以零",
      q: "計算平均 avg = total / valid_count 時，若整批帳目都是異常負數（valid_count == 0）會怎樣？",
      options: ["Python 自動幫你算成 0", "觸發 ZeroDivisionError 整個程式當機", "變成負數平均", "自動略過"],
      correct: 1,
      explain: "正確！任何除法前先檢查 if valid_count > 0，就能避免真實上線時意外當機。"
    },
    s19: {
      id: "q_s19", tag: "隨堂測驗 06 · 二分搜尋反作弊",
      q: "從 1 ～ 1,000,000 找數字，二分搜尋最多幾步？什麼條件 100% 證明對方偷改數字？",
      options: ["1,000 步；low == high", "最多 20 步；low > high", "500,000 步；guess == 0", "100 步；low < 0"],
      correct: 1,
      explain: "厲害！2 的 20 次方超過百萬，每次砍半最多 20 步必中；而 low > high 代表可能區間變空，對方一定說謊！"
    },
    s22: {
      id: "q_s22", tag: "隨堂測驗 07 · return vs print",
      q: "若 def double(x): print(x * 2) 沒寫 return，接著寫 ans = double(5) + 10 會怎樣？",
      options: ["ans 變成 20", "印出 10 後報 TypeError（因為回傳了 None 不能加 10）", "只印出 20 不報錯", "ans 變成 \"1010\""],
      correct: 1,
      explain: "抓到關鍵了！print 只印在螢幕給人看，要讓數值傳給下一個函式繼續算，一定要寫 return！"
    }
  };

  const BUG_DETECTIVES = {
    s10: {
      id: "bug_s10", tag: "點行抓兇手 · Silent Bug 偵探",
      prompt: "買 4,000 元竟然只拿到 9 折（應 75 折），且毫無紅字報錯！直接點擊造成漏洞的那一行：",
      lines: [
        "amount = 4000",
        "if amount >= 1000:",
        "    price = amount * 0.9",
        "elif amount >= 3000:",
        "    price = amount * 0.75",
        "else:",
        "    price = amount"
      ],
      bugLines: [1, 3],
      explain: "抓到兇手了！第 2 行把寬鬆條件 >= 1000 排在最上面，4,000 一進來就提前命中 9 折，永遠走不到第 4 行的 >= 3000！"
    },
    s24: {
      id: "bug_s24", tag: "點行抓兇手 · 審查 AI 排程草稿",
      prompt: "點擊「造成最難科目反而分到最少讀書時間」的那一行：",
      lines: [
        "def make_plan(subjects, days_left, total_hours):",
        "    hours_per_day = total_hours / days_left",
        "    for name, diff in subjects:",
        "        share = (6 - diff) / 10",
        "        print(name, round(hours_per_day * share, 1))",
        "    return \"照表操課一定滿分\""
      ],
      bugLines: [3],
      explain: "火眼金睛！第 4 行 (6 - diff) 把權重寫反了，難度 5 只分到 1 份，難度 1 反而拿 5 份；而且第 2 行也沒防 days_left <= 0！"
    }
  };

  /* ===== Student Hands-On Drills (Super Gentle Start — NO def Required on Slides 07 & 08!) ===== */
  const DRILLS = {
    /* Slide 07 — Beginner Warmup (NO def! Just plain variables & f-string!) */
    d1a: {
      slide: 7, label: "任務 1｜角色變數與 f-string",
      title: "不用學 def！親手宣告 3 個變數並印出你的角色名片",
      desc: "請把下方 3 個變數改成你的設定（<code>nickname</code> 填文字、<code>age</code> 填整數、<code>lucky_rate</code> 填小數），再用 <code>card = f\"...\"</code> 組出名片並印出來！",
      hint: "把 nickname 改成非空字串、age 改成大於 0 的整數、card 用 f\"{nickname} ({age}歲) 幸運值 {lucky_rate}\"，最後 print(card)！",
      starter: `# 步驟 1：把下面三個變數改成你喜歡的內容（文字加引號、數字不加引號）
nickname = ""
age = 0
lucky_rate = 0.0

# 步驟 2：用 f-string 組出你的名片字串
card = ""
print(card)`,
      solution: `nickname = "Sunny"
age = 16
lucky_rate = 99.5

card = f"{nickname} ({age}歲) 幸運值 {lucky_rate}"
print(card)`,
      tests: [
        { label: "nickname 是非空字串 (str)", expr: "isinstance(nickname, str) and len(nickname.strip()) > 0", expected: "True" },
        { label: "age 是大於 0 的整數 (int)", expr: "isinstance(age, int) and age > 0", expected: "True" },
        { label: "lucky_rate 是數字且大於 0", expr: "isinstance(lucky_rate, (int, float)) and lucky_rate > 0", expected: "True" },
        { label: "card 同時包含你的名字與年齡", expr: "isinstance(card, str) and (nickname in card) and (str(age) in card)", expected: "True" }
      ]
    },
    d1b: {
      slide: 7, label: "任務 2｜字串轉數字算 85 折",
      title: "動手修型態陷阱：把表單文字 \"350\" 和 \"3\" 轉數字算 85 折！",
      desc: "表單讀到的 <code>price_text = \"350\"</code>、<code>qty_text = \"3\"</code> 都是文字。請轉成整數相乘再乘以 <code>0.85</code>，存進變數 <code>final_price</code>（應等於 <code>892.5</code>）。",
      hint: "寫 final_price = round(int(price_text) * int(qty_text) * 0.85, 1)！",
      starter: `price_text = "350"
qty_text = "3"

# 把上面兩個字串轉成 int 相乘，再打 85 折存到 final_price
final_price = 0
print("折後總價：", final_price)`,
      solution: `price_text = "350"
qty_text = "3"

final_price = round(int(price_text) * int(qty_text) * 0.85, 1)
print("折後總價：", final_price)`,
      tests: [
        { label: "final_price 為數字型態", expr: "isinstance(final_price, (int, float))", expected: "True" },
        { label: '350 × 3 × 0.85 == 892.5', expr: "final_price == 892.5", expected: "True" }
      ]
    },
    /* Slide 08 — Beginner String Cleaning (NO def!) */
    d1c: {
      slide: 8, label: "單關實作｜字串清理雙連招",
      title: "把亂打的會員輸入 \"  ViP  \" 洗乾淨並判斷是不是 VIP！",
      desc: "使用者輸入了 <code>raw_input = \"  ViP  \"</code>。請用 <code>.strip().lower()</code> 存進 <code>clean_tag</code>，並算出布林值 <code>is_vip</code>（應為 <code>True</code>）。",
      hint: "clean_tag = raw_input.strip().lower()，接著 is_vip = (clean_tag == \"vip\")。",
      starter: `raw_input = "  ViP  "

# 1. 去掉前後空白並全轉小寫，存進 clean_tag
clean_tag = raw_input

# 2. 比對 clean_tag 是否等於 "vip"，存進 is_vip
is_vip = False

print("清理後：", repr(clean_tag), "| 是 VIP 嗎？", is_vip)`,
      solution: `raw_input = "  ViP  "

clean_tag = raw_input.strip().lower()
is_vip = (clean_tag == "vip")

print("清理後：", repr(clean_tag), "| 是 VIP 嗎？", is_vip)`,
      tests: [
        { label: 'clean_tag 清理後等於 "vip"', expr: 'clean_tag == "vip"', expected: "True" },
        { label: "is_vip 判定結果為 True", expr: "is_vip is True", expected: "True" }
      ]
    },
    /* Slide 11 — Conditionals (2 mini-drills) */
    d1d: {
      slide: 11, label: "任務 1｜成績分級＋防呆",
      title: "親手寫出多層 if / elif / else（並擋掉 >100 或 <0 怪分數！）",
      desc: "完成下方 <code>grade_level(score)</code> 的中間判斷邏輯：<code>&lt;0</code> 或 <code>&gt;100</code> 回傳 <code>\"INVALID\"</code>；90↑ <code>\"A\"</code>、80↑ <code>\"B\"</code>、70↑ <code>\"C\"</code>、60↑ <code>\"D\"</code>，其餘 <code>\"F\"</code>。",
      hint: "第一行先寫 if score < 0 or score > 100: return \"INVALID\"，再由高到低依序用 elif score >= 90 / 80 / 70 / 60！",
      starter: `def grade_level(score):
    # 只要把這裡的 if / elif / else 填完就好（開頭已幫你寫好！）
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
        { label: "剛好 80 分 → B", expr: "grade_level(80)", expected: '"B"' },
        { label: "59 分 → F", expr: "grade_level(59)", expected: '"F"' },
        { label: "105 分 → INVALID", expr: "grade_level(105)", expected: '"INVALID"' },
        { label: "-5 分 → INVALID", expr: "grade_level(-5)", expected: '"INVALID"' }
      ]
    },
    d1e: {
      slide: 11, label: "任務 2｜雲霄飛車複合條件",
      title: "用 and / or 判斷遊樂園搭乘資格",
      desc: "身高 <code>&gt;= 140</code> 且年齡 <code>&gt;= 12</code> 可單獨玩；或者身高 <code>&gt;= 120</code> 且 <code>has_parent</code> 為真也可陪同玩，其餘 <code>False</code>。",
      hint: "if (height >= 140 and age >= 12) or (height >= 120 and has_parent): return True",
      starter: `def can_ride(height, age, has_parent):
    # 寫出你的 if 複合判斷，回傳 True 或 False
    return False`,
      solution: `def can_ride(height, age, has_parent):
    if (height >= 140 and age >= 12) or (height >= 120 and has_parent):
        return True
    return False`,
      tests: [
        { label: "155cm / 14歲 / 無家長 → True", expr: "can_ride(155, 14, False)", expected: "True" },
        { label: "125cm / 9歲 / 有家長 → True", expr: "can_ride(125, 9, True)", expected: "True" },
        { label: "125cm / 9歲 / 無家長 → False", expr: "can_ride(125, 9, False)", expected: "False" },
        { label: "115cm / 8歲 / 有家長 → False", expr: "can_ride(115, 8, True)", expected: "False" }
      ]
    },
    /* Slide 12 — Classic Silent Bug Cashier (7 tests) */
    d1f: {
      slide: 12, label: "AI 沉默 Bug 查帳（7 組顧客）",
      title: "找出並修補 AI 收銀機的 4 個沉默 Bug（對照學習單 Trace Table）",
      desc: "規格：① <code>amount &lt; 0</code> 回傳 <code>None</code>，<code>0</code> 元回傳 <code>0</code>；② 滿 3000 打 75 折、滿 1000 打 9 折；③ 清理後為 <code>\"vip\"</code> 折 100（最低 <code>0</code> 絕不倒貼！）；④ 折後 <code>&lt; 1000</code> 加 80 元運費。",
      hint: "① 擋負數與 0；② >= 3000 放 >= 1000 前面；③ str(member_level).strip().lower() == 'vip' 且 if price < 0: price = 0；④ if price < 1000: price += 80。",
      starter: `# 這支是 AI 寫的「完全沒報錯但偷偷算錯錢」版本，請修補 4 處沉默 Bug！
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
        { label: "買 1,000 非會員（9折 900 + 運80 = 980）", expr: 'calculate_price(1000, "normal")', expected: "980" },
        { label: "買 1,112 非會員（9折 1000.8 滿千免運 = 1001）", expr: 'calculate_price(1112, "normal")', expected: "1001" },
        { label: "0 元商品不收運費（應 0）", expr: 'calculate_price(0, "normal")', expected: "0" },
        { label: "負數金額 -500（應攔截回傳 None）", expr: 'calculate_price(-500, "VIP")', expected: "None" }
      ]
    },
    /* Slide 15 — Containers (list & dict) */
    d2a: {
      slide: 15, label: "任務 1｜歌單清單操作",
      title: "把新歌加進播放清單並回傳首尾與總數",
      desc: "把 <code>new_song</code> 加到清單最後（<code>.append()</code>），回傳 <code>{\"first\": 第一首, \"last\": 最後一首, \"count\": 總數}</code>。",
      hint: "items = list(songs); items.append(new_song); return {\"first\": items[0], \"last\": items[-1], \"count\": len(items)}",
      starter: `def update_playlist(songs, new_song):
    items = list(songs)
    # 1. 用 .append() 加入 new_song
    # 2. 回傳 {"first": ..., "last": ..., "count": ...}
    return {}`,
      solution: `def update_playlist(songs, new_song):
    items = list(songs)
    items.append(new_song)
    return {"first": items[0], "last": items[-1], "count": len(items)}`,
      tests: [
        { label: "加入第 3 首歌", expr: 'update_playlist(["Rain", "Star"], "Glow")', expected: '{"first": "Rain", "last": "Glow", "count": 3}' },
        { label: "空清單加入第 1 首", expr: 'update_playlist([], "Solo")', expected: '{"first": "Solo", "last": "Solo", "count": 1}' }
      ]
    },
    d2b: {
      slide: 15, label: "任務 2｜商品字典新增欄位",
      title: "讀取字典 price 與 qty，算出 subtotal 存回字典",
      desc: "算出 <code>out[\"price\"] * out[\"qty\"]</code> 存到鍵 <code>\"subtotal\"</code> 並回傳。",
      hint: "out[\"subtotal\"] = out[\"price\"] * out[\"qty\"]",
      starter: `def add_subtotal(item):
    out = dict(item)
    # 新增欄位 "subtotal" 等於 price * qty
    return out`,
      solution: `def add_subtotal(item):
    out = dict(item)
    out["subtotal"] = out["price"] * out["qty"]
    return out`,
      tests: [
        { label: "120 元 × 3 杯 → subtotal 360", expr: 'add_subtotal({"name": "Latte", "price": 120, "qty": 3})["subtotal"]', expected: "360" },
        { label: "保留原始商品名稱", expr: 'add_subtotal({"name": "Tea", "price": 65, "qty": 2})["name"]', expected: '"Tea"' }
      ]
    },
    /* Slide 17 — For Loops (2 drills) */
    d2c: {
      slide: 17, label: "任務 1｜成績累加與及格人數",
      title: "親手寫出累加器與計數器（for 迴圈基本功）",
      desc: "走訪分數清單 <code>scores</code>，算出總分 <code>total</code> 與 <code>&gt;= 60</code> 的及格人數 <code>passed</code>。",
      hint: "for s in scores: total += s; if s >= 60: passed += 1",
      starter: `def score_summary(scores):
    total = 0
    passed = 0
    # 寫出你的 for 迴圈！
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
    d2e: {
      slide: 17, label: "任務 2｜英文歌詞字頻統計器",
      title: "用 for + dict 統計英文句子每個字出現幾次！",
      desc: "把 <code>text</code> 轉小寫切字後，累計每個字出現的次數存進 <code>counts</code> 字典。",
      hint: "for w in text.lower().split(): counts[w] = counts.get(w, 0) + 1",
      starter: `def count_words(text):
    counts = {}
    # 轉小寫用 .split() 切字，再用 for 迴圈累計次數
    return counts`,
      solution: `def count_words(text):
    counts = {}
    for w in text.lower().split():
        counts[w] = counts.get(w, 0) + 1
    return counts`,
      tests: [
        { label: "統計英文短句（不分大小寫）", expr: 'count_words("Rain rain go away rain")', expected: '{"rain": 3, "go": 1, "away": 1}' },
        { label: "空字串回傳 {}", expr: 'count_words("")', expected: "{}" }
      ]
    },
    /* Slide 18 — 20 Expense Auditor */
    d2d: {
      slide: 18, label: "20 筆帳目清理＋防除以零（6 項）",
      title: "整合迴圈四大套路：過濾異常、加總、篩大額、找極值、算平均",
      desc: "跳過 <code>&lt;= 0</code> 髒資料記入 <code>invalid_count</code>；合法資料累加 <code>total</code>、挑 <code>&gt;= 500</code> 進 <code>big_items</code>、找 <code>max_cost</code>、算 <code>avg</code>（全異常時為 <code>0</code> 不當機！）。",
      hint: "迴圈結束寫 avg = round(total / valid_count, 1) if valid_count > 0 else 0。",
      starter: `def audit_records(records):
    total = 0
    valid_count = 0
    invalid_count = 0
    big_items = []
    max_cost = 0
    # 寫出你的 for 迴圈！

    avg = 0
    return {"total": total, "invalid_count": invalid_count, "big_items": big_items, "max_cost": max_cost, "avg": avg}`,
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
    return {"total": total, "invalid_count": invalid_count, "big_items": big_items, "max_cost": max_cost, "avg": avg}`,
      tests: [
        { label: "20 筆合法總和 = 7989", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['total']", expected: "7989" },
        { label: "異常筆數 = 4", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['invalid_count']", expected: "4" },
        { label: "大額清單 >= 500 共 7 筆", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['big_items']", expected: "[650, 920, 500, 740, 1200, 610, 880]" },
        { label: "最高單筆 = 1200", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['max_cost']", expected: "1200" },
        { label: "合法平均 = 499.3", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['avg']", expected: "499.3" },
        { label: "魔鬼邊界：全異常 [-10, 0, -5] 不除以零", expr: "audit_records([-10, 0, -5])['avg']", expected: "0" }
      ]
    },
    /* Slide 20 — while & Binary Search */
    d2f: {
      slide: 20, label: "任務 1｜while 存錢目標機",
      title: "每週存 350 元，要幾週才能買到 4,800 元耳機？",
      desc: "只要 <code>saved &lt; target</code> 就持續加 <code>weekly</code> 並把 <code>weeks + 1</code>；若 <code>weekly &lt;= 0</code> 回傳 <code>-1</code> 防無窮迴圈！",
      hint: "if weekly <= 0: return -1; while saved < target: saved += weekly; weeks += 1",
      starter: `def weeks_to_save(target, weekly):
    saved = 0
    weeks = 0
    # 記得先擋 weekly <= 0，再寫 while 迴圈！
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
        { label: "存 4800 / 每週 350 → 14 週", expr: "weeks_to_save(4800, 350)", expected: "14" },
        { label: "剛好整除 1000 / 250 → 4 週", expr: "weeks_to_save(1000, 250)", expected: "4" },
        { label: "防無窮迴圈：每週 0 元 → -1", expr: "weeks_to_save(1000, 0)", expected: "-1" }
      ]
    },
    d2g: {
      slide: 20, label: "任務 2｜反作弊二分搜尋大腦",
      title: "親手寫出 10 步猜中 731 ＋ 抓包說謊的反作弊核心！",
      desc: "完成中點 <code>(low + high) // 2</code>、依 <code>\"bigger\"/\"smaller\"</code> 更新區間、以及 <code>low &gt; high</code> 說謊判定！",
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
        { label: "中點 (1, 1000) → 500", expr: "next_guess(1, 1000)", expected: "500" },
        { label: 'bigger → (501, 1000)', expr: 'update_range(1, 1000, 500, "bigger")', expected: "(501, 1000)" },
        { label: 'smaller → (1, 499)', expr: 'update_range(1, 1000, 500, "smaller")', expected: "(1, 499)" },
        { label: "邏輯矛盾 (626, 625) → True", expr: "is_lying(626, 625)", expected: "True" },
        { label: "自動對戰：10 步內猜中 731", expr: "(lambda lo,hi,s: [((lo:=u[0]),(hi:=u[1]),(s:=s+1)) for _ in range(12) if (g:=next_guess(lo,hi))!=731 and (u:=update_range(lo,hi,g,'bigger' if 731>g else 'smaller'))] and s<=10)(1,1000,1)", expected: "True" }
      ]
    },
    /* Slide 23 — Functions & try/except (3 drills) */
    d3a: {
      slide: 23, label: "任務 1｜BMI 函式",
      title: "寫出回傳 BMI 的函式（記得用 return 不是 print！）",
      desc: "體重或身高 <code>&lt;= 0</code> 回傳 <code>None</code>，否則轉公尺算出 <code>round(weight_kg / (m*m), 1)</code>。",
      hint: "m = height_cm / 100; return round(weight_kg / (m * m), 1)",
      starter: `def calc_bmi(weight_kg, height_cm):
    # 防呆 <= 0，否則回傳小數第 1 位 BMI
    return None`,
      solution: `def calc_bmi(weight_kg, height_cm):
    if weight_kg <= 0 or height_cm <= 0:
        return None
    m = height_cm / 100
    return round(weight_kg / (m * m), 1)`,
      tests: [
        { label: "55 kg / 165 cm → 20.2", expr: "calc_bmi(55, 165)", expected: "20.2" },
        { label: "70 kg / 175 cm → 22.9", expr: "calc_bmi(70, 175)", expected: "22.9" },
        { label: "防呆：身高 0 → None", expr: "calc_bmi(55, 0)", expected: "None" }
      ]
    },
    d3b: {
      slide: 23, label: "任務 2｜兩函式串接",
      title: "美金換台幣 → 交給下一個函式加 5% 稅金",
      desc: "<code>to_twd(usd, rate=32.0)</code> 回傳台幣；<code>final_twd(usd)</code> 呼叫它再乘以 <code>1.05</code> 取 <code>round()</code>。",
      hint: "return round(to_twd(usd) * 1.05)",
      starter: `def to_twd(usd, rate=32.0):
    return 0

def final_twd(usd):
    return 0`,
      solution: `def to_twd(usd, rate=32.0):
    return usd * rate

def final_twd(usd):
    return round(to_twd(usd) * 1.05)`,
      tests: [
        { label: "to_twd(10) → 320.0", expr: "to_twd(10)", expected: "320.0" },
        { label: "final_twd(10) → 336", expr: "final_twd(10)", expected: "336" },
        { label: "final_twd(100) → 3360", expr: "final_twd(100)", expected: "3360" }
      ]
    },
    d3c: {
      slide: 23, label: "任務 3｜try/except 防當機",
      title: "打造打不死的 safe_divide(a_text, b_text)",
      desc: "將兩字串轉 <code>float</code> 相除取 2 位小數；非數字回傳 <code>\"格式錯誤\"</code>、除以零回傳 <code>\"不可除以零\"</code>。",
      hint: "用 try / except ValueError / except ZeroDivisionError！",
      starter: `def safe_divide(a_text, b_text):
    # 用 try / except 攔截錯誤絕不當機！
    return 0`,
      solution: `def safe_divide(a_text, b_text):
    try:
        return round(float(a_text) / float(b_text), 2)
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
    /* Slide 25 — Fix AI's Broken Planner */
    d3d: {
      slide: 25, label: "修補 AI 考前排程器（5 項驗收）",
      title: "親手把 AI 寫壞的考前排程器修到合乎人性與數學正確！",
      desc: "① <code>days_left &lt;= 0</code> 或無科目回傳 <code>{\"error\": \"輸入無效\"}</code>；② 每日上限 <code>8.0</code> 小時（超過設 <code>overload=True</code>）；③ 依各科難度 <code>diff</code> <strong>正比</strong>分配時間！",
      hint: "total_diff = sum(d for _, d in subjects)；每科 round(daily * (d / total_diff), 1)；raw_daily > 8 時 daily = 8.0 且 overload = True。",
      starter: `# AI 原版會除以零當機、不攔爆肝、還把最難科目時間寫反！請修好它：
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
        { label: "防爆肝：1 天 22hr → overload=True 且上限 8.0", expr: 'make_safe_plan([("Math", 5), ("Eng", 3)], 1, 22)["overload"] and make_safe_plan([("Math", 5), ("Eng", 3)], 1, 22)["daily"] == 8.0', expected: "True" },
        { label: "權重正確：最難 Math(5) 分到比 History(1) 多", expr: 'make_safe_plan([("Math", 5), ("History", 1)], 2, 12)["plan"]["Math"] > make_safe_plan([("Math", 5), ("History", 1)], 2, 12)["plan"]["History"]', expected: "True" },
        { label: "正常 2 天 12hr → daily=6.0, overload=False", expr: 'make_safe_plan([("Math", 4), ("Bio", 2)], 2, 12)["daily"] == 6.0 and not make_safe_plan([("Math", 4), ("Bio", 2)], 2, 12)["overload"]', expected: "True" }
      ]
    }
  };

  const S1_PROJECTS = {
    drink: {
      name: "深夜手搖／咖啡推薦師",
      q1: { label: "現在的精神狀態", opts: ["快睡著了", "剛剛好", "超亢奮"] },
      q2: { label: "喜歡的口感", opts: ["清爽茶感", "濃郁奶香", "微酸氣泡"] },
      q3: { label: "甜度偏好", opts: ["無糖健康", "微糖剛好", "螞蟻人全糖"] },
      code: `def decide_result(q1, q2, q3):
    # 試試改掉標題、門檻，或加一個只屬於你的隱藏推薦！
    if q1 == "快睡著了" and q2 == "濃郁奶香":
        return {"badge": "熬夜救星", "title": "雙份濃縮燕麥拿鐵", "desc": "雙倍咖啡因幫你開機，燕麥奶滑順不膩。", "tag": "提神指數 95%"}
    elif q2 == "微酸氣泡":
        sweet = "無糖氣泡" if q3 == "無糖健康" else "蜂蜜微甜"
        return {"badge": "靈感喚醒", "title": f"西西里檸檬氣泡美式（{sweet}）", "desc": "果酸配氣泡瞬間清醒，讀書寫程式都不昏沉。", "tag": "清爽指數 92%"}
    elif q3 == "螞蟻人全糖" and q2 == "濃郁奶香":
        return {"badge": "多巴胺滿格", "title": "黑糖珍珠厚鮮奶", "desc": "今天辛苦了，用療癒焦香黑糖幫自己充飽電！", "tag": "療癒指數 99%"}
    elif q1 == "超亢奮" and q3 == "無糖健康":
        return {"badge": "專注平衡款", "title": "冷泡四季春青茶（無糖）", "desc": "清雅茶香穩定節奏、保持長時間專注。", "tag": "專注指數 90%"}
    else:
        return {"badge": "百搭安全牌", "title": "蜂蜜鮮奶紅茶（微糖少冰）", "desc": "溫和順口，念書、聽歌或聊天都剛剛好。", "tag": "好評指數 88%"}`
    },
    club: {
      name: "你的隱藏天賦定位測驗",
      q1: { label: "分組報告一團亂時你先做什麼？", opts: ["立刻拆工作清單", "先想最酷點子", "照顧大家氣氛"] },
      q2: { label: "週末多出 3 小時空檔？", opts: ["解謎玩策略", "音樂／畫畫創作", "約朋友深聊"] },
      q3: { label: "最受不了 AI 哪一點？", opts: ["邏輯算錯數", "作品沒靈魂", "講話沒溫度"] },
      code: `def decide_result(q1, q2, q3):
    if q1 == "立刻拆工作清單" and q3 == "邏輯算錯數":
        return {"badge": "ARCHITECT", "title": "冷靜精準的系統架構師", "desc": "你擅長把混亂變秩序，一眼就能抓出 AI 藏起來的漏洞。", "tag": "主武器：拆解與驗證"}
    elif q1 == "先想最酷點子" or q2 == "音樂／畫畫創作":
        return {"badge": "CREATOR", "title": "跨界靈感導演", "desc": "你不滿足標準答案，懂得用程式與 AI 當畫筆做出原創作品。", "tag": "主武器：原創與美感"}
    elif q1 == "照顧大家氣氛" and q3 == "講話沒溫度":
        return {"badge": "FINDER", "title": "高敏銳度問題發掘者", "desc": "你最懂真實人類的痛點，正是 AI 時代最稀缺的 Problem Finder！", "tag": "主武器：同理與定義問題"}
    else:
        return {"badge": "STRATEGIST", "title": "全能平衡策展人", "desc": "你在理性邏輯與感性體驗間切換自如，適合領導人機協作。", "tag": "主武器：整合與判斷"}`
    },
    rpg: {
      name: "校園突發事件生存冒險",
      q1: { label: "發表前 15 分鐘簡報打不開！", opts: ["檢查備份與原始碼", "改口頭白板演示", "叫 AI 重生一版"] },
      q2: { label: "評審問了超刁鑽邊界問題：", opts: ["誠實講修法", "現場跑測試證明", "硬掰專業答案"] },
      q3: { label: "隊友緊張忘詞：", opts: ["微笑接球補重點", "自己整段講完"] },
      code: `def decide_result(q1, q2, q3):
    if q2 == "硬掰專業答案":
        return {"badge": "BAD ENDING", "title": "被評審當場抓包！", "desc": "像 AI 產生幻覺一樣，不懂裝懂最傷信任；誠實面對漏洞反而加分。", "tag": "存活分數 35/100"}
    elif q1 == "叫 AI 重生一版" and q2 != "現場跑測試證明":
        return {"badge": "RISKY ENDING", "title": "沒測試直接上台，現場冒出 Silent Bug！", "desc": "急著拿 AI 救急卻沒檢查，幸好隊友圓場才驚險過關。", "tag": "存活分數 62/100"}
    elif q1 == "檢查備份與原始碼" and q3 == "微笑接球補重點":
        return {"badge": "TRUE ENDING", "title": "冷靜救場＋完美默契拿下最高分！", "desc": "懂底層所以不怕意外，加上照顧隊友，這是 AI 搶不走的魅力。", "tag": "存活分數 100/100"}
    else:
        return {"badge": "GOOD ENDING", "title": "靠紮實實力穩穩過關！", "desc": "因為你真正理解自己的作品，沒有投影片依然說服全場。", "tag": "存活分數 88/100"}`
    }
  };

  const SIMULATIONS = {
    monty: {
      title: "三門問題（Monty Hall）：開一扇空門後該換門嗎？",
      desc: "鎖定你的直覺，用 10,000 次實測見真章！試試把 DOORS 改成 100 扇門！",
      mainLabel: "堅持換門勝率", altLabel: "死守原門勝率",
      code: `import random

TRIALS = 10000
DOORS = 3          # 改改看：試試 10 或 100 扇門！
switch_wins, stay_wins = 0, 0

for _ in range(TRIALS):
    prize = random.randrange(DOORS)
    pick = random.randrange(DOORS)
    if pick == prize: stay_wins += 1
    else: switch_wins += 1

sw = round(switch_wins / TRIALS * 100, 1)
st = round(stay_wins / TRIALS * 100, 1)
print(f"模擬 {TRIALS} 次（{DOORS} 門）｜換門勝率：{sw}%｜不換：{st}%")
print(f"__SIM_RESULT__:{sw}:{st}")`
    },
    birthday: {
      title: "生日悖論：23 人班級有人同一天生日的機率？",
      desc: "把 PEOPLE 改成你們班的人數，看看機率會飆到多少！",
      mainLabel: "至少兩人同天生日", altLabel: "全員都不同天",
      code: `import random

TRIALS = 10000
PEOPLE = 23        # 改成你們班的人數試試！
shared = 0

for _ in range(TRIALS):
    days = [random.randint(1, 365) for _ in range(PEOPLE)]
    if len(set(days)) < PEOPLE: shared += 1

rate = round(shared / TRIALS * 100, 1)
print(f"{PEOPLE} 人模擬 {TRIALS} 次｜撞生日機率：{rate}%")
print(f"__SIM_RESULT__:{rate}:{round(100-rate,1)}")`
    },
    gacha: {
      title: "1% 大獎連抽 100 次，完全槓龜（0 中）的機率？",
      desc: "很多人覺得 1% × 100 就必中！試試把 PULLS 改成 230 抽觀察變化！",
      mainLabel: "完全槓龜機率", altLabel: "至少中 1 次",
      code: `import random

TRIALS = 10000
PULLS = 100        # 試試改成 200 或 300 抽！
RATE = 0.01
zero_hit = 0

for _ in range(TRIALS):
    if not any(random.random() < RATE for _ in range(PULLS)):
        zero_hit += 1

miss = round(zero_hit / TRIALS * 100, 1)
print(f"{RATE*100}% 連抽 {PULLS} 次｜完全槓龜：{miss}%｜至少中 1 次：{round(100-miss,1)}%")
print(f"__SIM_RESULT__:{miss}:{round(100-miss,1)}")`
    },
    coin: {
      title: "連丟 10 次硬幣，出現「連續 4 次正面」的機率？",
      desc: "看到連出 4 次正面不代表作弊！跑 10,000 次看看多常發生。",
      mainLabel: "出現 4 連正面", altLabel: "未出現 4 連",
      code: `import random

TRIALS = 10000
FLIPS = 10
STREAK = "HHHH"    # 試試改成 "HHHHH"（5 連正面）！
hits = 0

for _ in range(TRIALS):
    seq = "".join(random.choice("HT") for _ in range(FLIPS))
    if STREAK in seq: hits += 1

rate = round(hits / TRIALS * 100, 1)
print(f"連丟 {FLIPS} 次硬幣｜出現 {STREAK} 機率：{rate}%")
print(f"__SIM_RESULT__:{rate}:{round(100-rate,1)}")`
    }
  };

  const BUGGY_PLANNER = `def make_plan(subjects, days_left, total_hours):
    hours_per_day = total_hours / days_left
    print(f"每日建議讀書：{hours_per_day} 小時")
    for name, diff in subjects:
        share = (6 - diff) / 10
        print(f"  - {name} (難度 {diff}): {round(hours_per_day * share, 1)} 小時")
    return "計畫完成，依此執行即可滿分！"`;

  const S3_PRESETS = {
    study: {
      title: "不會爆肝的考前讀書策略儀表板",
      problem: "考前時間有限，需要依各科難度合理分配每日讀書量並守住健康作息。",
      r1: "每日總時數絕不超過 8 小時上限", r2: "難度越高的科目分配到越多時間", r3: "天數 <= 0 或無科目時安全攔截",
      code: `import json

def check_input(subjects, days_left, total_hours):
    if days_left <= 0: return False, "剩餘天數必須大於 0！"
    if not subjects: return False, "請至少輸入一個複習科目。"
    if total_hours <= 0: return False, "總時數必須大於 0。"
    return True, "OK"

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

def render_card(res):
    warn = f"原需 {res['raw_daily']} hr/天，已啟動 8 hr 防爆肝上限，請先抓重點！" if res["overload"] else f"每日 {res['daily']} hr 屬於健康節奏，保持睡眠效率最高。"
    print("__APP_CARD__" + json.dumps({"kind": "bars", "badge": "防爆肝警戒" if res["overload"] else "健康排程", "title": f"每日複習配額：{res['daily']} 小時", "alert": warn, "overload": res["overload"], "items": res["bars"]}, ensure_ascii=False))

# 動手改你的科目、難度或剩餘天數！
subjects = [("Math 微積分", 5), ("Biology 生物", 4), ("English Essay", 3), ("History 歷史", 2)]
days_left, total_hours = 3, 28

ok, msg = check_input(subjects, days_left, total_hours)
if not ok: print("攔截：", msg)
else: render_card(solve_core(subjects, days_left, total_hours))`
    },
    music: {
      title: "2D 音樂情緒星圖推薦引擎",
      problem: "想依當下能量與愉悅度精準挑歌，親手設計 2D 座標距離推薦演算法。",
      r1: "座標必須落在 0～10 合理範圍", r2: "依歐式距離由近到遠排序推薦 Top 3", r3: "在 2D 星圖畫出我的座標與最近連線",
      code: `import math, json

def check_input(mx, my, songs):
    if not (0 <= mx <= 10 and 0 <= my <= 10): return False, "座標必須介於 0～10！"
    if not songs: return False, "歌單不可為空。"
    return True, "OK"

def solve_core(mx, my, songs):
    ranked = [{"name": s["name"], "x": s["x"], "y": s["y"], "dist": round(math.hypot(s["x"]-mx, s["y"]-my), 2)} for s in songs]
    ranked.sort(key=lambda item: item["dist"])
    return ranked

def render_card(mx, my, ranked):
    top = ranked[0]
    print("__APP_CARD__" + json.dumps({"kind": "starmap", "badge": "2D 音樂星圖", "title": f"最合拍：{top['name']}（距離 {top['dist']}）", "alert": f"你的心情座標 ({mx}, {my}) 已與歌單完成比對。", "me": [mx, my], "songs": ranked}, ensure_ascii=False))

# 加入你最喜歡的歌與座標 (0~10)！
MY_ENERGY, MY_VALENCE = 6.5, 7.8
LIBRARY = [
    {"name": "Cruel Summer",  "x": 8.4, "y": 8.2},
    {"name": "Midnight Rain", "x": 2.8, "y": 3.2},
    {"name": "Daylight",      "x": 5.8, "y": 8.5},
    {"name": "Study Lo-Fi",   "x": 3.0, "y": 6.5},
    {"name": "Levitating",    "x": 8.8, "y": 9.1}
]
ok, msg = check_input(MY_ENERGY, MY_VALENCE, LIBRARY)
if not ok: print("攔截：", msg)
else: render_card(MY_ENERGY, MY_VALENCE, solve_core(MY_ENERGY, MY_VALENCE, LIBRARY))`
    },
    essay: {
      title: "英文 Essay / 歌詞詞彙診斷偵探",
      problem: "寫英文報告常不自覺重複同一個單字，快速抓出高頻字與詞彙多樣性。",
      r1: "至少輸入 5 個有效英文單字", r2: "自動過濾常見停用詞與標點", r3: "畫出 Top 5 高頻字與多樣性評語",
      code: `import json

def check_input(text):
    if len([w for w in text.split() if any(c.isalpha() for c in w)]) < 5: return False, "請至少輸入 5 個英文單字！"
    return True, "OK"

def solve_core(text):
    stop = {"the","a","an","and","to","of","in","is","it","i","you","my","on","we","that","for","with"}
    words = "".join(c if (c.isalpha() or c.isspace()) else " " for c in text.lower()).split()
    counts = {}
    for w in words:
        if w not in stop and len(w) > 2: counts[w] = counts.get(w, 0) + 1
    top5 = sorted(counts.items(), key=lambda x: x[1], reverse=True)[:5]
    return {"total": len(words), "div": round(len(set(words))/len(words)*100, 1), "top5": top5}

def render_card(res):
    mx = res["top5"][0][1] if res["top5"] else 1
    bars = [{"label": w, "val": c, "unit": "次", "pct": round(c/mx*100, 1)} for w, c in res["top5"]]
    tip = "詞彙豐富度很棒！" if res["div"] >= 68 else "前 2 名單字重複偏高，建議換個同義詞！"
    print("__APP_CARD__" + json.dumps({"kind": "bars", "badge": f"多樣性 {res['div']}%", "title": f"共診斷 {res['total']} 字｜Top 5 高頻字", "alert": tip, "overload": res["div"] < 68, "items": bars}, ensure_ascii=False))

SAMPLE_ESSAY = "Technology shapes modern learning, and modern students use technology every day. When students learn thinking skills instead of copying answers, students build confidence."
ok, msg = check_input(SAMPLE_ESSAY)
if not ok: print("攔截：", msg)
else: render_card(solve_core(SAMPLE_ESSAY))`
    },
    pwd: {
      title: "密碼安全體檢儀",
      problem: "日常註冊容易設出太好猜的弱密碼，打造能即時給出 6 項體檢分數的工具。",
      r1: "空字串立刻攔截", r2: "檢查長度、大小寫、數字、符號與弱密碼表", r3: "輸出 0～100 安全分數與升級建議",
      code: `import json

def check_input(pwd):
    if not pwd or not pwd.strip(): return False, "密碼不可為空！"
    return True, "OK"

def solve_core(pwd):
    weak = {"123456","password","qwerty","111111","abc123"}
    checks = [
        ("長度 >= 12 碼", len(pwd) >= 12), ("包含大寫字母", any(c.isupper() for c in pwd)),
        ("包含小寫字母", any(c.islower() for c in pwd)), ("包含數字", any(c.isdigit() for c in pwd)),
        ("包含特殊符號", any(not c.isalnum() for c in pwd)), ("非高危弱密碼", pwd.lower() not in weak)
    ]
    return {"score": round(sum(1 for _, ok in checks if ok)/len(checks)*100), "checks": checks}

def render_card(pwd, res):
    bars = [{"label": n, "val": "通過" if ok else "未達標", "unit": "", "pct": 100 if ok else 18} for n, ok in res["checks"]]
    print("__APP_CARD__" + json.dumps({"kind": "bars", "badge": f"安全指數 {res['score']}/100", "title": f"密碼體檢報告（長度 {len(pwd)} 碼）", "alert": "防護等級優秀！" if res["score"] >= 83 else "有項目未達標，建議拉長並加入符號！", "overload": res["score"] < 83, "items": bars}, ensure_ascii=False))

TEST_PWD = "Taipei#Tea2026"
ok, msg = check_input(TEST_PWD)
if not ok: print("攔截：", msg)
else: render_card(TEST_PWD, solve_core(TEST_PWD))`
    }
  };

  const ATTACK_CARDS = [
    { num: "CARD 01", title: "大小寫與空白亂混", target: '"  ViP  " 或 "  MaTh "', check: "檢查是否加上 .strip().lower()。" },
    { num: "CARD 02", title: "負數與零值亂入", target: "輸入 -500 或 0", check: "防呆攔截，避免 ZeroDivisionError。" },
    { num: "CARD 03", title: "倒貼破產陷阱", target: "低價疊加固定折抵變負數", check: "設定下限 0，絕不倒貼錢。" },
    { num: "CARD 04", title: "剛好壓線邊界客", target: "金額 1000 或分數 60", check: "檢查 > 與 >= 是否符合規格。" },
    { num: "CARD 05", title: "條件順序地雷", target: "寬鬆門檻排在嚴格前面", check: "確認 if/elif 由嚴格到寬鬆。" },
    { num: "CARD 06", title: "全異常髒資料清單", target: "[-10, 0, -5]", check: "有效筆數為 0 時平均不當機。" },
    { num: "CARD 07", title: "不合人性合理性", target: "一天排 22 小時／權重寫反", check: "檢查 Reward Function 安全上限。" },
    { num: "CARD 08", title: "口頭逐行口譯", target: "指 AI 寫的任 3 行程式", check: "不看註解能否講出運作邏輯？" }
  ];

  global.CURRICULUM = { CMU_CARDS, MAGIC_DEMOS, COLLIDER_PRESETS, QUIZZES, BUG_DETECTIVES, DRILLS, S1_PROJECTS, SIMULATIONS, BUGGY_PLANNER, S3_PRESETS, ATTACK_CARDS };
})(window);
