/* Comprehensive Continuous Python x AI Mastery Curriculum
 * Integrates: Comprehensive Python Foundations + Language Analogy + Yann LeCun (Jevons Paradox) + CMU Panel + 5-Step AI SOP
 * Strictly Zero Emojis, Zero Session Limits, Zero Brand Names
 */
(function (global) {
  "use strict";

  const CMU_CARDS = [
    { tag: "ZICO KOLTER · OPENAI 董事", q: "「以後沒人手敲搬磚程式，但每個人都該學程式」不矛盾嗎？", body: "就像微積分——計算機早就比人算得快，但我們依然學它來訓練「結構化序列思維」。寫程式正是 AI 時代的大腦思維體操。" },
    { tag: "DAPHNE IPPOLITO · CMU 教授", q: "只靠自然語言叫 AI 寫（Vibe Coding）最大的隱形風險？", body: "<strong>沉默的 Bug（Silent Bug）</strong>：程式毫無紅字報錯、畫面很漂亮，卻偷偷算錯帳。沒親手打過基礎語法，根本看不出哪裡錯。" },
    { tag: "PO-SHEN LOH · CMU 數學教授", q: "什麼是「人肉轉傳機」？答案免費時代什麼最值錢？", body: "原封不動把需求丟給 AI 再交差就是人肉轉傳機。答案成本歸零後，最值錢的是 <strong>Problem Finding（找到真問題）</strong> 與理解人性。" },
    { tag: "ZICO KOLTER · REWARD FUNCTION", q: "AI 跑得比人快一百倍，誰來決定它有沒有走偏？", body: "<strong>人類始終是裁判標準（Reward Function）</strong>。只有人能定義什麼叫健康、公平與有意義，AI 才能往對的方向加速。" },
    { tag: "CONITZER & RAGHUNATHAN", q: "AI 早在 1997 年就打敗西洋棋王，西洋棋消失了嗎？", body: "沒有，反而更蓬勃！因為人們重視的是人的判斷、設計與連結；AI 成為強大陪練，創造意義的依然是人。" },
    { tag: "KOLTER & LOH · 底層實力", q: "為什麼一定要先「親手敲過底層」再請 AI 協作？", body: "就像學英文先自己寫草稿才真記住：自己打過核心邏輯，程式才屬於你，關鍵時刻才能審查、修改並為成果負責。" }
  ];

  const MAGIC_DEMOS = {
    synth: {
      title: "Python 音樂合成器（改動音符或 BPM，立刻聽見你寫的旋律）",
      desc: "試試把 BPM 改成 168，或把 MELODY 裡的一個音符換成 \"A4\"、\"C5\"，按下執行直接聽見聲音改變！",
      code: `import json

# 動手改改看！調快 BPM 或更換音符（支援 C4~C6，休止符用 "-"）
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
      title: "陽光彩虹星雲畫家（改一個角度數字，變出全新幾何花紋）",
      desc: "試試把 ANGLE 改成 91、123、144 或 170，按執行立刻看迴圈畫出截然不同的圖騰！",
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
      title: "彩色像素畫板（改動矩陣裡的 0~4，點亮自己的圖案）",
      desc: "0=底色、1=晴空藍、2=暖陽黃、3=珊瑚粉、4=薰衣草紫。隨手改幾個數字按執行，馬上看到像素畫改變！",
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
      title: "密碼破解時間計算儀（比較長度與字元種類的指數差距）",
      desc: "把 PASSWORD 改成 \"123456\" 或 \"MyTea#2026!\"（別填真實密碼），看高階顯卡每秒猜 100 億次需要多久！",
      code: `import json

PASSWORD = "MyCoffee@2026!"   # 試試改成 "123456" 或 "catdog99"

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
    { left: '"Ha"', op: "*", right: "3", result: '"HaHaHa" (str)', note: "文字乘以整數會重複字串，印星號金字塔超好用！" },
    { left: "17", op: "//  和  %", right: "5", result: "商 3，餘數 2", note: "17 // 5 是整數除法得到商 3；17 % 5 是取餘數得到 2！" },
    { left: '"  ViP "', op: ".strip().lower()", right: "", result: '"vip" (str)', note: ".strip() 去空白＋.lower() 轉小寫，處理使用者輸入必學！" }
  ];

  /* ===== 10 Pop Quizzes Spread Naturally Across the 44-Page Journey ===== */
  const QUIZZES = {
    s06: {
      id: "q_s06", tag: "隨堂測驗 01 · AI 時代動機",
      q: "綜合楊立昆（傑文斯悖論）與 CMU 五位教授座談〈Are We Cooked?〉的觀點，為什麼現代 AI 已經很強，依然需要學習程式邏輯、系統架構與驗證？",
      options: [
        "因為 AI 目前在單題語法與基礎算數上仍經常出錯，暫時無法協助寫出可執行的程式碼",
        "因為開發門檻下降反而會引爆更多創作需求，且必須具備結構化思維才能定義規則、架構系統與抓出沉默 Bug",
        "因為未來所有軟體開發都會回歸全手工撰寫，避免使用 AI 工具才能維持系統穩定度",
        "因為背誦愈多冷門語法與函式庫細節，在與 AI 協作時就愈不需要做測試與架構規劃"
      ],
      correct: 1,
      explain: "精準！傑文斯悖論告訴我們工具變強會擴大創作版圖；就像學微積分訓練思維、機長看懂儀表一樣，懂邏輯與架構的人才能當系統設計者與品質裁判。"
    },
    s08: {
      id: "q_s08", tag: "隨堂測驗 02 · input 與型態陷阱",
      q: "程式執行 year_str = \"2026\"，若直接寫 print(year_str * 2) 會印出什麼？",
      options: ["整數 4052", "小數 4052.0", "\"20262026\"", "直接報 SyntaxError"],
      correct: 2,
      explain: "答對了！input() 讀進來的永遠是字串 str，字串乘 2 會變成重複拼接，想算數學前一定要先用 int() 轉成整數！"
    },
    s09: {
      id: "q_s09", tag: "隨堂測驗 03 · 整除與餘數應用",
      q: "台灣時間 10 點，美國慢 15 小時（10 - 15 = -5）。在 Python 裡算 (10 - 15) % 24 會得到幾？",
      options: ["19", "-5", "5", "會報錯"],
      correct: 0,
      explain: "超讚！Python 的 % 運算子對負數會自動繞回正的 24 小時制區間（前一天晚上 7 點 = 19 點），算時差、星期幾都超方便！"
    },
    s15: {
      id: "q_s15", tag: "隨堂測驗 04 · 邊界與浮點彩蛋",
      q: "商店規定「滿 1,000 元（含 1,000）免運」，且想比對 0.1 + 0.2 是否等於 0.3，哪組寫法最穩健？",
      options: [
        "amount > 1000 且 (0.1 + 0.2) == 0.3",
        "amount == 1000 且 (0.1 + 0.2) == 0.3",
        "amount > 999 且 \"0.3\" == 0.3",
        "amount >= 1000 且 round(0.1 + 0.2, 2) == 0.3"
      ],
      correct: 3,
      explain: "完全正確！「含 1,000」要寫 >=；電腦二進位算 0.1 + 0.2 是 0.30000000000000004，比對金額小數記得用 round()！"
    },
    s20: {
      id: "q_s20", tag: "隨堂測驗 05 · range() 終點規則",
      q: "請問 list(range(2, 10, 3)) 會產生哪一串數字？",
      options: ["[2, 5, 8, 10]", "[2, 3, 4, 5, 6, 7, 8, 9, 10]", "[2, 5, 8]", "[3, 6, 9]"],
      correct: 2,
      explain: "沒錯！range() 含起點不含終點：從 2 開始每次 +3：2 → 5 → 8，下一個是 11 超過 10 就停住，所以結果是 [2, 5, 8]！"
    },
    s25: {
      id: "q_s25", tag: "隨堂測驗 06 · 二分搜尋與反作弊",
      q: "從 1 ～ 1,000,000 猜數字，二分搜尋最多幾步必中？什麼條件 100% 證明對方中途偷改數字？",
      options: ["最多 20 步；low > high", "1,000 步；low == high", "500,000 步；guess == 0", "100 步；low < 0"],
      correct: 0,
      explain: "太強了！2 的 20 次方超過百萬，每次砍半最多 20 步必中；一旦 low > high 代表可能區間變空，對方一定說謊！"
    },
    s29: {
      id: "q_s29", tag: "隨堂測驗 07 · 列表索引與切片",
      q: "已知 nums = [10, 20, 30, 40, 50]，請問 nums[-1] 和 nums[1:4] 分別會拿到什麼？",
      options: ["10 和 [10, 20, 30]", "50 和 [20, 30, 40, 50]", "40 和 [10, 20, 30, 40]", "50 和 [20, 30, 40]"],
      correct: 3,
      explain: "完全正確！[-1] 永遠是最後一項 50；切片 [1:4] 跟 range(1, 4) 一樣「含頭不含尾」，取出索引 1、2、3！"
    },
    s32: {
      id: "q_s32", tag: "隨堂測驗 08 · 字典安全取值",
      q: "已知 scores = {'Alex': 95}，想查不在字典裡的 'Mia' 又不想讓程式報 KeyError 當機，應該怎麼寫？",
      options: ["scores['Mia']", "scores.get('Mia', 0)", "scores[0]", "scores.find('Mia')"],
      correct: 1,
      explain: "讚！直接用 [] 查不存在的鍵會 KeyError 當機，改用 .get('Mia', 預設值) 就能安全拿到 0 不崩潰！"
    },
    s35: {
      id: "q_s35", tag: "隨堂測驗 09 · eval() 資安與 try/except",
      q: "關於 eval() 與 try-except，哪一個專業觀念最正確？",
      options: [
        "任何使用者輸入都可以直接丟進 eval() 算最省事",
        "寫空白的 except: 把所有錯誤默默吞掉最安全",
        "絕不對不可信輸入用 eval()；且 except 後應寫明具體錯誤類型（如 ValueError）",
        "有 AI 寫程式就不會出現執行錯誤"
      ],
      correct: 2,
      explain: "專業滿分！eval() 會直接把文字當程式執行，有嚴重資安風險；except 寫明錯誤類型才能精準處理、不掩蓋真正 Bug。"
    },
    s37: {
      id: "q_s37", tag: "隨堂測驗 10 · return vs print",
      q: "若 def double(x): print(x * 2) 沒寫 return，接著寫 ans = double(5) + 10 會怎樣？",
      options: ["ans 變成 20", "只印出 20 不報錯", "ans 變成 \"1010\"", "先印出 10，接著報 TypeError"],
      correct: 3,
      explain: "抓到核心！print 只是印給人看，沒寫 return 的函式會自動吐出 None，None + 10 立刻報 TypeError！"
    }
  };

  const BUG_DETECTIVES = {
    s15: {
      id: "bug_s15", tag: "點行抓兇手 · 沉默的順序漏洞",
      prompt: "買 4,000 元竟然只拿到 9 折（應該 75 折），完全沒報錯！直接點擊造成漏洞的那一行：",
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
      explain: "抓到了！第 2 行把寬鬆條件 >= 1000 排前面，4,000 一進來就被截走拿 9 折，永遠走不到第 4 行的 >= 3000！"
    },
    s40: {
      id: "bug_s40", tag: "點行抓兇手 · AI 排程邏輯反轉",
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
      explain: "火眼金睛！第 4 行 (6 - diff) 把權重寫反，難度 5 只拿 1 份，難度 1 反而拿 5 份；第 2 行也沒擋 days_left <= 0！"
    }
  };

  /* ===== 26 Progressive Student Coding Challenges (Covering ALL of + AI Review!) ===== */
  const DRILLS = {
    /* Slide 07 —  print(), Escape chars & ASCII Pyramid (NO def!) */
    d07a: {
      slide: 7, label: "任務 1｜print 與跳脫字元",
      title: "讓電腦開口說出帶雙引號的句子！",
      desc: "練習用 <code>print()</code> 搭配跳脫字元 <code>\\\"</code> 或單引號包雙引號，把 <code>quote</code> 設成完全一致的字串：<code>Snail is \"handsome.\"</code> 並印出來！",
      hint: "可以寫 quote = 'Snail is \"handsome.\"' 或 quote = \"Snail is \\\"handsome.\\\"\"，再 print(quote)！",
      starter: `# 請把 quote 設成：Snail is "handsome."（注意裡面的雙引號與句點！）
quote = ""
print(quote)`,
      solution: `quote = 'Snail is "handsome."'
print(quote)`,
      tests: [
        { label: 'quote 等於 Snail is "handsome."', expr: 'quote == \'Snail is "handsome."\'', expected: "True" }
      ]
    },
    d07b: {
      slide: 7, label: "任務 2｜星號金字塔",
      title: "用字串乘法與 print() 印出 3 層星號金字塔！",
      desc: "利用 <code>\"*\" * n</code>，讓變數 <code>layer1</code>、<code>layer2</code>、<code>layer3</code> 分別為 <code>\"  *\"</code>、<code>\" ***\"</code>、<code>\"*****\"</code> 並依序印出！",
      hint: "layer1 = '  *'；layer2 = ' ***'；layer3 = '*' * 5。",
      starter: `layer1 = ""
layer2 = ""
layer3 = ""
print(layer1)
print(layer2)
print(layer3)`,
      solution: `layer1 = "  *"
layer2 = " ***"
layer3 = "*" * 5
print(layer1)
print(layer2)
print(layer3)`,
      tests: [
        { label: '第 1 層 "  *"', expr: 'layer1 == "  *"', expected: "True" },
        { label: '第 2 層 " ***"', expr: 'layer2 == " ***"', expected: "True" },
        { label: '第 3 層 "*****"', expr: 'layer3 == "*****"', expected: "True" }
      ]
    },
    d07c: {
      slide: 7, label: "挑戰 3｜外送帳單與括號陷阱",
      difficulty: "思考",
      concepts: ["變數設值", "() 括號優先", "字串乘法", "f-string"],
      title: "括號放錯就少算錢！精準算出外送總帳單與對齊邊框",
      desc: "點了 <code>qty = 3</code> 份義大利麵，每份原價 <code>item_price = 120</code> 元、每份都加焗烤 <code>addon = 15</code> 元；整筆訂單外送費 <code>delivery = 39</code> 元，再使用一張 <code>coupon = 50</code> 元折價券。請算出：① 餐點小計 <code>subtotal</code>（注意每份都要加焗烤！）；② 實付總額 <code>final_pay</code>；③ 用字串乘法做出 16 個 <code>\"-\"</code> 的分隔線 <code>banner</code> 並印出帳單！",
      sampleIO: { output: "----------------\n餐點小計：405 元\n實付總額：394 元\n----------------" },
      thinkChallenge: "如果不小心寫成 item_price + addon * qty，金額會少算多少元？為什麼？",
      hint: "subtotal = (item_price + addon) * qty；final_pay = subtotal + delivery - coupon；banner = '-' * 16。",
      starter: `item_price = 120   # 每份主餐原價
addon = 15         # 每份加焗烤
qty = 3            # 共點 3 份
delivery = 39      # 整筆外送費（只收一次）
coupon = 50        # 折價券（整筆折抵一次）

# TODO 1：算出每份含焗烤後的餐點小計 subtotal（注意括號！）
subtotal = 0
# TODO 2：加上外送費、扣掉折價券，算出 final_pay
final_pay = 0
# TODO 3：用字串乘法做出 16 個 "-" 的分隔線 banner
banner = ""

print(banner)
print(f"餐點小計：{subtotal} 元")
print(f"實付總額：{final_pay} 元")
print(banner)`,
      solution: `item_price = 120
addon = 15
qty = 3
delivery = 39
coupon = 50

subtotal = (item_price + addon) * qty
final_pay = subtotal + delivery - coupon
banner = "-" * 16

print(banner)
print(f"餐點小計：{subtotal} 元")
print(f"實付總額：{final_pay} 元")
print(banner)`,
      tests: [
        { label: "餐點小計 subtotal == 405", expr: "subtotal == 405", expected: "True" },
        { label: "實付總額 final_pay == 394", expr: "final_pay == 394", expected: "True" },
        { label: '分隔線 banner 為 16 個 "-"', expr: 'banner == "-" * 16', expected: "True" }
      ]
    },

    /* Slide 10 —  Variables, f-string & 6 Math Operators (NO def!) */
    d10a: {
      slide: 10, label: "任務 1｜角色變數與 f-string",
      title: "宣告 3 個不同型態變數，用 f-string 印出你的角色名片（免寫 def）",
      desc: "把 <code>nickname</code> 填文字、<code>age</code> 填整數、<code>lucky_rate</code> 填小數，用 <code>f\"...\"</code> 組進 <code>card</code> 並印出！",
      hint: "card = f\"{nickname} ({age}歲) 幸運值 {lucky_rate}\"",
      starter: `nickname = ""
age = 0
lucky_rate = 0.0

card = ""
print(card)`,
      solution: `nickname = "Sunny"
age = 16
lucky_rate = 99.5

card = f"{nickname} ({age}歲) 幸運值 {lucky_rate}"
print(card)`,
      tests: [
        { label: "nickname 是非空字串", expr: "isinstance(nickname, str) and len(nickname.strip()) > 0", expected: "True" },
        { label: "age 是正整數", expr: "isinstance(age, int) and age > 0", expected: "True" },
        { label: "card 包含名字與年齡", expr: "isinstance(card, str) and (nickname in card) and (str(age) in card)", expected: "True" }
      ]
    },
    d10b: {
      slide: 10, label: "任務 2｜7 大數學運算與時差",
      title: "一次練熟 // 整除、% 餘數、** 次方與 24 小時時差換算！",
      desc: "已知 <code>a = 17</code>、<code>b = 5</code>、台灣時間 <code>tw_hour = 10</code>（美西慢 15 小時）。請算出整除商 <code>quot</code>、餘數 <code>rem</code>、<code>2**10</code> 的 <code>pow10</code>、以及美西時間 <code>us_hour</code>（用 <code>% 24</code>）！",
      hint: "quot = a // b；rem = a % b；pow10 = 2 ** 10；us_hour = (tw_hour - 15) % 24。",
      starter: `a = 17
b = 5
tw_hour = 10

quot = 0      # 17 除以 5 的整數商 (//)
rem = 0       # 17 除以 5 的餘數 (%)
pow10 = 0     # 2 的 10 次方 (**)
us_hour = 0   # 台灣 10 點減 15 小時，用 % 24 換算

print(quot, rem, pow10, us_hour)`,
      solution: `a = 17
b = 5
tw_hour = 10

quot = a // b
rem = a % b
pow10 = 2 ** 10
us_hour = (tw_hour - 15) % 24

print(quot, rem, pow10, us_hour)`,
      tests: [
        { label: "17 // 5 == 3", expr: "quot == 3", expected: "True" },
        { label: "17 % 5 == 2", expr: "rem == 2", expected: "True" },
        { label: "2 ** 10 == 1024", expr: "pow10 == 1024", expected: "True" },
        { label: "(10 - 15) % 24 == 19（晚上 7 點）", expr: "us_hour == 19", expected: "True" }
      ]
    },
    d10d: {
      slide: 10, label: "思考挑戰｜純數學拆位與反轉",
      difficulty: "進階思考",
      concepts: ["// 整除", "% 取餘數", "十進位位值"],
      title: "禁止轉字串！只用 // 和 % 拆出三位數的百、十、個位並反轉！",
      desc: "已知三位數 <code>n = 739</code>。請<strong>不要使用字串或切片</strong>，純粹運用數學符號 <code>//</code>（整除）與 <code>%</code>（取餘數）算出：① 百位數 <code>hundreds</code>；② 十位數 <code>tens</code>；③ 個位數 <code>ones</code>；④ 數位反轉後的整數 <code>reversed_n</code>（應為 <code>937</code>）；⑤ 三位數總和 <code>digit_sum</code>（應為 <code>19</code>）。",
      sampleIO: { input: "n = 739", output: "百位=7, 十位=3, 個位=9 | 反轉=937 | 總和=19" },
      thinkChallenge: "想一想：怎麼把 739 先除以 10 變成 73，再對 10 取餘數，就能抓出正中間的十位數 3？如果是 4 位數 4826 怎麼改寫？",
      hint: "hundreds = n // 100；tens = (n // 10) % 10；ones = n % 10；reversed_n = ones * 100 + tens * 10 + hundreds。",
      starter: `n = 739   # 試著把公式寫成「換成任何三位數都會對」的寫法！

# TODO：只能用 n、//、%、+、* 計算（不要直接手打 7、3、9 喔！）
hundreds = 0
tens = 0
ones = 0
reversed_n = 0
digit_sum = 0

print(f"百位={hundreds}, 十位={tens}, 個位={ones} | 反轉={reversed_n} | 總和={digit_sum}")`,
      solution: `n = 739

hundreds = n // 100
tens = (n // 10) % 10
ones = n % 10
reversed_n = ones * 100 + tens * 10 + hundreds
digit_sum = hundreds + tens + ones

print(f"百位={hundreds}, 十位={tens}, 個位={ones} | 反轉={reversed_n} | 總和={digit_sum}")`,
      tests: [
        { label: "百位 hundreds == 7", expr: "hundreds == 7", expected: "True" },
        { label: "十位 tens == 3", expr: "tens == 3", expected: "True" },
        { label: "個位 ones == 9", expr: "ones == 9", expected: "True" },
        { label: "反轉整數 reversed_n == 937 (且型別為 int)", expr: "isinstance(reversed_n, int) and reversed_n == 937", expected: "True" },
        { label: "各位數總和 digit_sum == 19", expr: "digit_sum == 19", expected: "True" }
      ]
    },
    d10e: {
      slide: 10, label: "思考挑戰｜時分秒與最少硬幣",
      difficulty: "進階思考",
      concepts: ["// 整除", "% 餘數接力", "貪婪換零錢"],
      title: "連續 // 與 % 接力：秒數換算時分秒 ＋ 販賣機最少硬幣找零！",
      desc: "完成兩道經典 <code>//</code> 與 <code>%</code> 接力拆解題：① 把 <code>total_sec = 3725</code> 秒換算成 <code>hr</code> 小時、<code>mn</code> 分、<code>sc</code> 秒；② 自動販賣機要找零 <code>change = 87</code> 元，手上有 50、10、5、1 元硬幣，由大到小算出最少各要幾枚 <code>c50, c10, c5, c1</code> 與總枚數 <code>total_coins</code>！",
      sampleIO: { input: "total_sec = 3725, change = 87", output: "1 時 2 分 5 秒 | 50元x1, 10元x3, 5元x1, 1元x2 (共 7 枚)" },
      thinkChallenge: "如果今天有個奇怪的國家硬幣面額是「1、3、4 元」，要找 6 元時，由大到小貪婪拿法（4+1+1=3 枚）還是最少的嗎？（思考：3+3 只要 2 枚！）",
      hint: "hr = total_sec // 3600；rem_s = total_sec % 3600；mn = rem_s // 60；sc = rem_s % 60。找零也一樣用 r = change 一關一關 // 與 %！",
      starter: `total_sec = 3725
# TODO 1：換算成幾小時、幾分、幾秒
hr = 0
mn = 0
sc = 0

change = 87
# TODO 2：由大到小算出最少需要幾枚 50 / 10 / 5 / 1 元硬幣
c50 = 0
c10 = 0
c5 = 0
c1 = 0
total_coins = 0

print(f"{hr} 時 {mn} 分 {sc} 秒 | 硬幣共 {total_coins} 枚")`,
      solution: `total_sec = 3725
hr = total_sec // 3600
rem_s = total_sec % 3600
mn = rem_s // 60
sc = rem_s % 60

change = 87
c50 = change // 50
r = change % 50
c10 = r // 10
r = r % 10
c5 = r // 5
c1 = r % 5
total_coins = c50 + c10 + c5 + c1

print(f"{hr} 時 {mn} 分 {sc} 秒 | 硬幣共 {total_coins} 枚")`,
      tests: [
        { label: "3725 秒 → 1 時 2 分 5 秒", expr: "(hr, mn, sc) == (1, 2, 5)", expected: "True" },
        { label: "87 元 → 50元x1, 10元x3, 5元x1, 1元x2", expr: "(c50, c10, c5, c1) == (1, 3, 1, 2)", expected: "True" },
        { label: "總硬幣數 total_coins == 7", expr: "total_coins == 7", expected: "True" }
      ]
    },

    /* Slide 11 —  Type Conversion & ROC Year (NO def!) */
    d11a: {
      slide: 11, label: "任務 1｜西元轉民國與折扣計算",
      title: "模擬 input() 讀到的字串：轉 int 算民國年與 85 折總價！",
      desc: "假設從輸入框讀到 <code>year_str = \"2026\"</code>、<code>price_str = \"350\"</code>、<code>qty_str = \"3\"</code>。請轉成整數後，算出民國年 <code>roc_year</code>（西元減 1911）與 85 折總價 <code>final_price</code>！",
      hint: "roc_year = int(year_str) - 1911；final_price = round(int(price_str) * int(qty_str) * 0.85, 1)。",
      starter: `year_str = "2026"
price_str = "350"
qty_str = "3"

roc_year = 0
final_price = 0
print(f"民國 {roc_year} 年｜折後 {final_price} 元")`,
      solution: `year_str = "2026"
price_str = "350"
qty_str = "3"

roc_year = int(year_str) - 1911
final_price = round(int(price_str) * int(qty_str) * 0.85, 1)
print(f"民國 {roc_year} 年｜折後 {final_price} 元")`,
      tests: [
        { label: "2026 年為民國 115 年", expr: "roc_year == 115", expected: "True" },
        { label: "350 × 3 × 0.85 == 892.5", expr: "final_price == 892.5", expected: "True" }
      ]
    },

    /* Slide 12 — String Cleaning (NO def!) */
    d12a: {
      slide: 12, label: "字串清理雙連招",
      title: "把亂打的 \"  ViP  \" 洗乾淨並判定是不是 VIP！",
      desc: "對 <code>raw_input = \"  ViP  \"</code> 施展 <code>.strip().lower()</code> 存進 <code>clean_tag</code>，並算出布林值 <code>is_vip</code>。",
      hint: "clean_tag = raw_input.strip().lower()；is_vip = (clean_tag == \"vip\")。",
      starter: `raw_input = "  ViP  "

clean_tag = raw_input
is_vip = False
print("清理後：", repr(clean_tag), "| VIP:", is_vip)`,
      solution: `raw_input = "  ViP  "

clean_tag = raw_input.strip().lower()
is_vip = (clean_tag == "vip")
print("清理後：", repr(clean_tag), "| VIP:", is_vip)`,
      tests: [
        { label: 'clean_tag == "vip"', expr: 'clean_tag == "vip"', expected: "True" },
        { label: "is_vip is True", expr: "is_vip is True", expected: "True" }
      ]
    },

    /* Slide 16 —  Odd/Even, SGN, Grade Level */
    d16a: {
      slide: 16, label: "任務 1｜奇偶數與正負零",
      title: "用 % 2 判斷奇偶數，並寫出 SGN 正負零判斷器！",
      desc: "完成兩個小判斷：<code>odd_or_even(n)</code> 偶數回傳 <code>\"EVEN\"</code>、奇數回傳 <code>\"ODD\"</code>；<code>sgn(x)</code> 正數回傳 <code>1</code>、負數回傳 <code>-1</code>、零回傳 <code>0</code>。",
      hint: "if n % 2 == 0: return \"EVEN\" else: return \"ODD\"；sgn 用 if x > 0 / elif x < 0 / else。",
      starter: `def odd_or_even(n):
    return ""

def sgn(x):
    return 0`,
      solution: `def odd_or_even(n):
    if n % 2 == 0:
        return "EVEN"
    else:
        return "ODD"

def sgn(x):
    if x > 0:
        return 1
    elif x < 0:
        return -1
    else:
        return 0`,
      tests: [
        { label: "8 是偶數 EVEN", expr: 'odd_or_even(8)', expected: '"EVEN"' },
        { label: "7 是奇數 ODD", expr: 'odd_or_even(7)', expected: '"ODD"' },
        { label: "sgn(42) → 1", expr: "sgn(42)", expected: "1" },
        { label: "sgn(-9) → -1", expr: "sgn(-9)", expected: "-1" },
        { label: "sgn(0) → 0", expr: "sgn(0)", expected: "0" }
      ]
    },
    d16b: {
      slide: 16, label: "任務 2｜成績等第與防呆",
      title: "由高到低寫出 A/B/C/D/F 分級，並攔截不合理分數！",
      desc: "<code>&lt;0</code> 或 <code>&gt;100</code> 回傳 <code>\"INVALID\"</code>；90↑ A、80↑ B、70↑ C、60↑ D，其餘 F。",
      hint: "先判斷 if score < 0 or score > 100: return \"INVALID\"，接著由大到小用 elif score >= 90 / 80 / 70 / 60！",
      starter: `def grade_level(score):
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
        { label: "95 → A", expr: "grade_level(95)", expected: '"A"' },
        { label: "剛好 80 → B", expr: "grade_level(80)", expected: '"B"' },
        { label: "59 → F", expr: "grade_level(59)", expected: '"F"' },
        { label: "105 → INVALID", expr: "grade_level(105)", expected: '"INVALID"' },
        { label: "-5 → INVALID", expr: "grade_level(-5)", expected: '"INVALID"' }
      ]
    },
    d16c: {
      slide: 16, label: "邏輯挑戰｜三角形合法與分類",
      difficulty: "進階邏輯",
      concepts: ["if / elif / else", "and / or", "sorted()", "畢氏定理"],
      title: "嚴謹條件順序挑戰：輸入三邊長，精準判斷三角形類型！",
      desc: "完成函式 <code>classify_triangle(a, b, c)</code>：① 先檢查任一邊 <code>&lt;= 0</code> 或「最短兩邊和 <code>&lt;=</code> 最長邊」→ 回傳 <code>\"無法構成\"</code>；② 三邊相等 → <code>\"正三角形\"</code>；③ 滿足畢氏定理 <code>x*x + y*y == z*z</code> → <code>\"直角三角形\"</code>；④ 任兩邊相等 → <code>\"等腰三角形\"</code>；⑤ 其餘 → <code>\"一般三角形\"</code>。",
      sampleIO: { input: "(3, 4, 5) / (5, 5, 5) / (1, 2, 3)", output: '"直角三角形" / "正三角形" / "無法構成"' },
      thinkChallenge: "為什麼必須把「無法構成」放在最上面第一行？如果把「等腰三角形」寫在「正三角形」前面，輸入 (5, 5, 5) 會發生什麼悲劇？",
      hint: "先用 x, y, z = sorted([a, b, c]) 把三邊從小排到大！這樣檢查合法只要看 x <= 0 or x + y <= z，直角只要看 x*x + y*y == z*z！",
      starter: `def classify_triangle(a, b, c):
    # 小提示：先用 x, y, z = sorted([a, b, c]) 把三邊由小到大排好！
    # 1. 檢查合法性 (x <= 0 或 x + y <= z) -> "無法構成"
    # 2. 正三角形 -> "正三角形"
    # 3. 直角三角形 (x*x + y*y == z*z) -> "直角三角形"
    # 4. 等腰三角形 -> "等腰三角形"
    # 5. 其餘 -> "一般三角形"
    return ""`,
      solution: `def classify_triangle(a, b, c):
    x, y, z = sorted([a, b, c])
    if x <= 0 or x + y <= z:
        return "無法構成"
    elif x == y == z:
        return "正三角形"
    elif x * x + y * y == z * z:
        return "直角三角形"
    elif x == y or y == z:
        return "等腰三角形"
    else:
        return "一般三角形"`,
      tests: [
        { label: "(1, 2, 3) 兩邊和沒大於第三邊 → 無法構成", expr: 'classify_triangle(1, 2, 3)', expected: '"無法構成"' },
        { label: "(-3, 4, 5) 含負數邊長 → 無法構成", expr: 'classify_triangle(-3, 4, 5)', expected: '"無法構成"' },
        { label: "(6, 6, 6) → 正三角形", expr: 'classify_triangle(6, 6, 6)', expected: '"正三角形"' },
        { label: "(5, 3, 4) 亂序輸入 → 直角三角形", expr: 'classify_triangle(5, 3, 4)', expected: '"直角三角形"' },
        { label: "(5, 5, 8) → 等腰三角形", expr: 'classify_triangle(5, 5, 8)', expected: '"等腰三角形"' },
        { label: "(4, 5, 6) → 一般三角形", expr: 'classify_triangle(4, 5, 6)', expected: '"一般三角形"' }
      ]
    },
    d16d: {
      slide: 16, label: "生活挑戰｜累進停車費計費器",
      difficulty: "進階邏輯",
      concepts: ["邊界防呆", "無條件進位", "上限封頂"],
      title: "真實百貨停車計費器：30 分鐘免費、未滿一小時算一小時、上限 240 元！",
      desc: "完成函式 <code>parking_fee(mins)</code> 計算停車費（單位：元）：① 若 <code>mins &lt; 0</code> 回傳 <code>-1</code>（異常輸入防呆）；② <code>mins &lt;= 30</code> 分鐘內免費，回傳 <code>0</code>；③ 超過 30 分鐘後，總時長每小時 <code>40</code> 元，<strong>未滿 1 小時以 1 小時計算</strong>（例：31 分鐘算 1 小時 40 元、61 分鐘算 2 小時 80 元）；④ 當日最高上限 <code>240</code> 元（超過 240 一律只收 240）！",
      sampleIO: { input: "mins = 30 / 31 / 61 / 600", output: "0 / 40 / 80 / 240" },
      thinkChallenge: "想一想：不用 import math，為什麼整數算式 (mins + 59) // 60 剛好就能做到「60 分鐘得 1、61 分鐘得 2」的無條件進位？",
      hint: "if mins < 0: return -1；elif mins <= 30: return 0；else: hours = (mins + 59) // 60；fee = hours * 40；return min(240, fee)！",
      starter: `def parking_fee(mins):
    # 規則 1：負數回傳 -1
    # 規則 2：30 分鐘（含）以內免費 (0 元)
    # 規則 3：超過 30 分鐘，每小時 40 元（未滿 1 小時進位成 1 小時！）
    # 規則 4：當日上限 240 元
    return 0`,
      solution: `def parking_fee(mins):
    if mins < 0:
        return -1
    elif mins <= 30:
        return 0
    else:
        hours = (mins + 59) // 60
        fee = hours * 40
        if fee > 240:
            return 240
        return fee`,
      tests: [
        { label: "防呆：-10 分鐘 → -1", expr: "parking_fee(-10)", expected: "-1" },
        { label: "邊界：剛好 30 分鐘 → 0 元", expr: "parking_fee(30)", expected: "0" },
        { label: "剛過門檻：31 分鐘 → 40 元", expr: "parking_fee(31)", expected: "40" },
        { label: "剛好整點：60 分鐘 → 40 元", expr: "parking_fee(60)", expected: "40" },
        { label: "進位測試：61 分鐘 → 80 元", expr: "parking_fee(61)", expected: "80" },
        { label: "當日封頂：500 分鐘 → 240 元", expr: "parking_fee(500)", expected: "240" }
      ]
    },

    /* Slide 17 —  Calculator Pro & Theme Park Compound Logic */
    d17a: {
      slide: 17, label: "任務 1｜簡易計算機 Pro",
      title: "依符號 + - * / 計算，並安全攔截除以零與無效符號！",
      desc: "完成 <code>calc_pro(a, symbol, b)</code>：支援 <code>+</code>, <code>-</code>, <code>*</code>, <code>/</code>（除法若 <code>b == 0</code> 回傳 <code>\"除數不可為0\"</code>），其餘符號回傳 <code>\"無效符號\"</code>。",
      hint: "先依 if symbol == '+' ... elif symbol == '/' 分支，在 '/' 裡面多寫一層 if b == 0: return '除數不可為0'！",
      starter: `def calc_pro(a, symbol, b):
    # 處理 +, -, *, /（注意除法 b == 0 防呆與無效符號！）
    return None`,
      solution: `def calc_pro(a, symbol, b):
    if symbol == "+":
        return a + b
    elif symbol == "-":
        return a - b
    elif symbol == "*":
        return a * b
    elif symbol == "/":
        if b == 0:
            return "除數不可為0"
        return a / b
    else:
        return "無效符號"`,
      tests: [
        { label: "12 + 8 → 20", expr: 'calc_pro(12, "+", 8)', expected: "20" },
        { label: "9 * 7 → 63", expr: 'calc_pro(9, "*", 7)', expected: "63" },
        { label: "10 / 4 → 2.5", expr: 'calc_pro(10, "/", 4)', expected: "2.5" },
        { label: "防除以零：10 / 0", expr: 'calc_pro(10, "/", 0)', expected: '"除數不可為0"' },
        { label: "無效符號：10 ? 2", expr: 'calc_pro(10, "?", 2)', expected: '"無效符號"' }
      ]
    },
    d17b: {
      slide: 17, label: "任務 2｜遊樂園複合條件（and / or）",
      title: "用 and / or 判斷雲霄飛車入場資格",
      desc: "身高 <code>&gt;= 140</code> 且年齡 <code>&gt;= 12</code> 可單獨玩；或者身高 <code>&gt;= 120</code> 且 <code>has_parent</code> 為真也可陪同，其餘 <code>False</code>。",
      hint: "return (height >= 140 and age >= 12) or (height >= 120 and has_parent)",
      starter: `def can_ride(height, age, has_parent):
    return False`,
      solution: `def can_ride(height, age, has_parent):
    return (height >= 140 and age >= 12) or (height >= 120 and has_parent)`,
      tests: [
        { label: "155cm / 14歲 / 無家長 → True", expr: "can_ride(155, 14, False)", expected: "True" },
        { label: "125cm / 9歲 / 有家長 → True", expr: "can_ride(125, 9, True)", expected: "True" },
        { label: "125cm / 9歲 / 無家長 → False", expr: "can_ride(125, 9, False)", expected: "False" },
        { label: "115cm / 8歲 / 有家長 → False", expr: "can_ride(115, 8, True)", expected: "False" }
      ]
    },

    /* Slide 18 — Silent Bug Cashier (7 tests) */
    d18a: {
      slide: 18, label: "AI 收銀機 4 處沉默 Bug（7 組查帳）",
      title: "找出並修補 AI 寫壞的折扣收銀機（完全沒報錯卻害店家虧錢！）",
      desc: "規格：① <code>&lt;0</code> 回傳 <code>None</code>，<code>0</code> 回傳 <code>0</code>；② 滿 3000 打 75 折、滿 1000 打 9 折；③ 清理後為 <code>\"vip\"</code> 再減 100（最低 0 絕不倒貼！）；④ 折後 <code>&lt; 1000</code> 加 80 元運費。",
      hint: "先擋 <0 與 ==0；>=3000 排前面；str(member_level).strip().lower() == 'vip' 且 price < 0 歸 0；最後 price < 1000 加 80。",
      starter: `def calculate_price(amount, member_level):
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
        { label: "買 4,000 非會員 → 3000", expr: 'calculate_price(4000, "normal")', expected: "3000" },
        { label: '買 1,200 + "  vip " → 1060', expr: 'calculate_price(1200, "  vip ")', expected: "1060" },
        { label: "買 50 + VIP（不變負數！）→ 80", expr: 'calculate_price(50, "VIP")', expected: "80" },
        { label: "買 1,000 非會員 → 980", expr: 'calculate_price(1000, "normal")', expected: "980" },
        { label: "買 1,112 非會員（滿千免運）→ 1001", expr: 'calculate_price(1112, "normal")', expected: "1001" },
        { label: "0 元商品不加運費 → 0", expr: 'calculate_price(0, "normal")', expected: "0" },
        { label: "負數金額 -500 → None", expr: 'calculate_price(-500, "VIP")', expected: "None" }
      ]
    },

    /* Slide 22 —  Odd Sum (range), while Save Goal, math.pi Geometry */
    d22a: {
      slide: 22, label: "任務 1｜range 範圍奇數和",
      title: "用 for + range 算出從 a 到 b（含頭尾）之間所有奇數的總和！",
      desc: "給定整數 <code>a</code>、<code>b</code>，用 <code>for x in range(a, b + 1)</code> 把所有 <code>x % 2 == 1</code> 加總回傳！",
      hint: "total = 0; for x in range(a, b + 1): if x % 2 == 1: total += x; return total",
      starter: `def odd_sum(a, b):
    total = 0
    # 用 range(a, b + 1) 找出所有奇數並加總
    return total`,
      solution: `def odd_sum(a, b):
    total = 0
    for x in range(a, b + 1):
        if x % 2 == 1:
            total += x
    return total`,
      tests: [
        { label: "1 到 5 的奇數和 (1+3+5) = 9", expr: "odd_sum(1, 5)", expected: "9" },
        { label: "3 到 8 的奇數和 (3+5+7) = 15", expr: "odd_sum(3, 8)", expected: "15" },
        { label: "4 到 4（無奇數）= 0", expr: "odd_sum(4, 4)", expected: "0" }
      ]
    },
    d22b: {
      slide: 22, label: "任務 2｜while 存錢目標機",
      title: "用 while 迴圈算出幾週存夠夢想耳機（含防無窮迴圈！）",
      desc: "每週存 <code>weekly</code>，直到 <code>saved &gt;= target</code> 回傳總週數；若 <code>weekly &lt;= 0</code> 先回傳 <code>-1</code> 防止無窮迴圈！",
      hint: "if weekly <= 0: return -1; while saved < target: saved += weekly; weeks += 1",
      starter: `def weeks_to_save(target, weekly):
    saved = 0
    weeks = 0
    # 記得先擋 weekly <= 0，再寫 while！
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
        { label: "目標 4800 / 每週 350 → 14 週", expr: "weeks_to_save(4800, 350)", expected: "14" },
        { label: "剛好整除 1000 / 250 → 4 週", expr: "weeks_to_save(1000, 250)", expected: "4" },
        { label: "防無窮迴圈：weekly=0 → -1", expr: "weeks_to_save(1000, 0)", expected: "-1" }
      ]
    },
    d22c: {
      slide: 22, label: "任務 3｜幾何面積計算（匯入 math.pi）",
      title: "匯入 math 模組，依形狀計算正方形／圓形／正方體！",
      desc: "對應 面積計算機：<code>shape == \"square\"</code> 回傳 <code>val ** 2</code>；<code>\"circle\"</code> 回傳 <code>round(math.pi * val ** 2, 2)</code>；<code>\"cube\"</code> 回傳 <code>val ** 3</code>；其餘回傳 <code>None</code>。",
      hint: "記得 import math！圓面積是 round(math.pi * val ** 2, 2)。",
      starter: `import math

def calc_shape(shape, val):
    # 支援 "square"（面積）、"circle"（圓面積取2位小數）、"cube"（體積）
    return None`,
      solution: `import math

def calc_shape(shape, val):
    if val <= 0:
        return None
    if shape == "square":
        return val ** 2
    elif shape == "circle":
        return round(math.pi * (val ** 2), 2)
    elif shape == "cube":
        return val ** 3
    return None`,
      tests: [
        { label: "正方形邊長 5 → 25", expr: 'calc_shape("square", 5)', expected: "25" },
        { label: "圓形半徑 10 → 314.16", expr: 'calc_shape("circle", 10)', expected: "314.16" },
        { label: "正方體邊長 3 → 27", expr: 'calc_shape("cube", 3)', expected: "27" },
        { label: "無效形狀 → None", expr: 'calc_shape("star", 5)', expected: "None" }
      ]
    },

    /* Slide 24 —  Nested Loops (Star Triangle & Multiplication Table) */
    d24a: {
      slide: 24, label: "任務 1｜雙重迴圈星號階梯",
      title: "用迴圈產出 n 層星號直角三角形（如 n=3 → ['*', '**', '***']）",
      desc: "完成 <code>star_stairs(n)</code>：回傳一個包含 <code>n</code> 層字串的清單，第 <code>i</code> 層有 <code>i</code> 顆星號！",
      hint: "rows = []; for i in range(1, n + 1): rows.append('*' * i); return rows",
      starter: `def star_stairs(n):
    rows = []
    # 用 range(1, n + 1) 依序加入 "*", "**", "***"...
    return rows`,
      solution: `def star_stairs(n):
    rows = []
    for i in range(1, n + 1):
        rows.append("*" * i)
    return rows`,
      tests: [
        { label: "n=3 → ['*', '**', '***']", expr: "star_stairs(3)", expected: "['*', '**', '***']" },
        { label: "n=1 → ['*']", expr: "star_stairs(1)", expected: "['*']" }
      ]
    },
    d24b: {
      slide: 24, label: "任務 2｜雙重迴圈乘法表矩陣",
      title: "用雙層 for 迴圈造出 n×n 乘法表二維清單！",
      desc: "外層 <code>i</code> 從 1 到 <code>n</code>、內層 <code>j</code> 從 1 到 <code>n</code>，每列放 <code>i * j</code>，例如 <code>n=3</code> 回傳 <code>[[1,2,3],[2,4,6],[3,6,9]]</code>！",
      hint: "for i in range(1, n + 1): row = []; for j in range(1, n + 1): row.append(i * j); table.append(row)",
      starter: `def mult_table(n):
    table = []
    # 外層跑 i (1..n)，內層跑 j (1..n)，組成每一列放進 table
    return table`,
      solution: `def mult_table(n):
    table = []
    for i in range(1, n + 1):
        row = []
        for j in range(1, n + 1):
            row.append(i * j)
        table.append(row)
    return table`,
      tests: [
        { label: "3×3 乘法表", expr: "mult_table(3)", expected: "[[1, 2, 3], [2, 4, 6], [3, 6, 9]]" },
        { label: "2×2 乘法表", expr: "mult_table(2)", expected: "[[1, 2], [2, 4]]" }
      ]
    },

    /* Slide 26 — Binary Search Anti-Cheat Core */
    d26a: {
      slide: 26, label: "反作弊二分搜尋大腦（5 項自動對戰）",
      title: "親手寫出 10 步猜中 731 ＋ 抓包說謊的核心演算法！",
      desc: "完成中點 <code>(low + high) // 2</code>、依 <code>\"bigger\"/\"smaller\"</code> 更新範圍，以及 <code>low &gt; high</code> 說謊偵測！",
      hint: "next_guess 回傳 (low + high) // 2；update_range 依 bigger/smaller 更新 guess+1 或 guess-1；is_lying 回傳 low > high。",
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
        { label: "自動對戰：10 步內鎖定 731", expr: "(lambda lo,hi,s: [((lo:=u[0]),(hi:=u[1]),(s:=s+1)) for _ in range(12) if (g:=next_guess(lo,hi))!=731 and (u:=update_range(lo,hi,g,'bigger' if 731>g else 'smaller'))] and s<=10)(1,1000,1)", expected: "True" }
      ]
    },

    /* Slide 31 —  List ops, Slicing [::-1], split + map(int) */
    d31a: {
      slide: 31, label: "任務 1｜歌單操作與排序",
      title: "把新歌加進清單並回傳首尾與總數",
      desc: "用 <code>.append()</code> 加入 <code>new_song</code>，回傳 <code>{\"first\": 首, \"last\": 尾, \"count\": 長度}</code>。",
      hint: "items = list(songs); items.append(new_song); return {'first': items[0], 'last': items[-1], 'count': len(items)}",
      starter: `def update_playlist(songs, new_song):
    items = list(songs)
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
    d31b: {
      slide: 31, label: "任務 2｜切片反轉與迴文偵探",
      title: "用超帥切片 [::-1] 反轉清單與檢查英文迴文（如 level）！",
      desc: "<code>reverse_list(arr)</code> 用切片回傳反轉後的新清單；<code>is_palindrome(word)</code> 忽略大小寫判斷正唸反唸是否一樣！",
      hint: "reverse_list 寫 return arr[::-1]；is_palindrome 先 w = word.lower()，回傳 w == w[::-1]！",
      starter: `def reverse_list(arr):
    return []

def is_palindrome(word):
    return False`,
      solution: `def reverse_list(arr):
    return arr[::-1]

def is_palindrome(word):
    w = word.lower()
    return w == w[::-1]`,
      tests: [
        { label: "[1, 2, 3, 4] 反轉 → [4, 3, 2, 1]", expr: "reverse_list([1, 2, 3, 4])", expected: "[4, 3, 2, 1]" },
        { label: '"Level" 是迴文 → True', expr: 'is_palindrome("Level")', expected: "True" },
        { label: '"Python" 不是迴文 → False', expr: 'is_palindrome("Python")', expected: "False" }
      ]
    },
    d31c: {
      slide: 31, label: "任務 3｜split + map(int) 切一行數字",
      title: "將空白隔開的數字字串 \"10 45 20 88\" 一行轉整數並找最大與總和！",
      desc: "讀取空白分隔的一整列數字！用 <code>list(map(int, line.split()))</code> 轉成整數清單，回傳 <code>(總和, 最大值)</code>！",
      hint: "nums = list(map(int, line.split())); return (sum(nums), max(nums))",
      starter: `def parse_line_stats(line):
    # 把 "10 45 20 88" 轉成整數清單，回傳 (總和, 最大值)
    return (0, 0)`,
      solution: `def parse_line_stats(line):
    nums = list(map(int, line.split()))
    return (sum(nums), max(nums))`,
      tests: [
        { label: '"10 45 20 88" → (163, 88)', expr: 'parse_line_stats("10 45 20 88")', expected: "(163, 88)" },
        { label: '"5 5 5" → (15, 5)', expr: 'parse_line_stats("5 5 5")', expected: "(15, 5)" }
      ]
    },

    /* Slide 34 — + Loop Mastery: 20 Expense Auditor & Word Frequency Dict */
    d34a: {
      slide: 34, label: "任務 1｜20 筆帳目清理防除以零（6 項）",
      title: "整合迴圈四大套路：過濾異常、加總、大額篩選、極值與防除以零平均！",
      desc: "跳過 <code>&lt;= 0</code> 髒資料記入 <code>invalid_count</code>；合法資料累加 <code>total</code>、挑 <code>&gt;= 500</code> 進 <code>big_items</code>、找 <code>max_cost</code>、算 <code>avg</code>（全異常時回傳 <code>0</code>）。",
      hint: "avg = round(total / valid_count, 1) if valid_count > 0 else 0。",
      starter: `def audit_records(records):
    total, valid_count, invalid_count, max_cost = 0, 0, 0, 0
    big_items = []
    # 寫出你的 for 迴圈！

    avg = 0
    return {"total": total, "invalid_count": invalid_count, "big_items": big_items, "max_cost": max_cost, "avg": avg}`,
      solution: `def audit_records(records):
    total, valid_count, invalid_count, max_cost = 0, 0, 0, 0
    big_items = []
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
        { label: "大額 >= 500 共 7 筆", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['big_items']", expected: "[650, 920, 500, 740, 1200, 610, 880]" },
        { label: "最高單筆 = 1200", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['max_cost']", expected: "1200" },
        { label: "合法平均 = 499.3", expr: "audit_records([180,650,-120,340,920,0,500,210,740,-50,1200,89,610,430,0,390,880,150,420,280])['avg']", expected: "499.3" },
        { label: "全異常 [-10, 0, -5] 防除以零", expr: "audit_records([-10, 0, -5])['avg']", expected: "0" }
      ]
    },
    d34b: {
      slide: 34, label: "任務 2｜英文歌詞字頻統計（for + dict）",
      title: "用字典 .get() 統計英文短句裡每個字出現幾次！",
      desc: "將 <code>text</code> 轉小寫切字後，回傳每個單字出現次數的字典。",
      hint: "for w in text.lower().split(): counts[w] = counts.get(w, 0) + 1",
      starter: `def count_words(text):
    counts = {}
    return counts`,
      solution: `def count_words(text):
    counts = {}
    for w in text.lower().split():
        counts[w] = counts.get(w, 0) + 1
    return counts`,
      tests: [
        { label: '"Rain rain go away rain"', expr: 'count_words("Rain rain go away rain")', expected: '{"rain": 3, "go": 1, "away": 1}' },
        { label: '空字串 → {}', expr: 'count_words("")', expected: "{}" }
      ]
    },

    /* Slide 36 —  Specific try/except (Safe Divide & Safe Batch Parser) */
    d36a: {
      slide: 36, label: "任務 1｜打不死的 safe_divide",
      title: "用明確的 except ValueError 與 ZeroDivisionError 打造防當機除法！",
      desc: "將兩字串轉 <code>float</code> 相除取 2 位小數；非數字回傳 <code>\"格式錯誤\"</code>，除以零回傳 <code>\"不可除以零\"</code>。",
      hint: "try: return round(float(a)/float(b), 2) 搭配兩個 except！",
      starter: `def safe_divide(a_text, b_text):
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
    d36b: {
      slide: 36, label: "任務 2｜安全批次分數解析器",
      title: "從混雜壞文字的清單 [\"90\", \"oops\", \"85\"] 裡安全抽取出合法整數！",
      desc: "走訪字串清單 <code>items</code>，用 <code>try / except ValueError</code> 把能成功轉 <code>int()</code> 的收進 <code>valid</code>，壞掉的跳過不當機！",
      hint: "for s in items: try: valid.append(int(s)) except ValueError: continue",
      starter: `def parse_valid_ints(items):
    valid = []
    # 用 try / except ValueError 挑出能轉成整數的項目！
    return valid`,
      solution: `def parse_valid_ints(items):
    valid = []
    for s in items:
        try:
            valid.append(int(s))
        except ValueError:
            continue
    return valid`,
      tests: [
        { label: '["90", "oops", "85", "7.5", "100"] → [90, 85, 100]', expr: 'parse_valid_ints(["90", "oops", "85", "7.5", "100"])', expected: "[90, 85, 100]" },
        { label: '全壞資料 ["a", "b"] → []', expr: 'parse_valid_ints(["a", "b"])', expected: "[]" }
      ]
    },

    /* Slide 38 —  Leap Year & 2-Function BMI Toolbox */
    d38a: {
      slide: 38, label: "任務 1｜閏年判斷工具（經典）",
      title: "把「四年一閏、百年不閏、四百年再閏」包成工具函式！",
      desc: "完成 <code>check_leap_year(year)</code>：能被 400 整除、或「能被 4 整除且不能被 100 整除」回傳 <code>True</code>，否則 <code>False</code>！",
      hint: "return (year % 400 == 0) or (year % 100 != 0 and year % 4 == 0)",
      starter: `def check_leap_year(year):
    # 寫出閏年布林條件並 return
    return False`,
      solution: `def check_leap_year(year):
    return (year % 400 == 0) or (year % 100 != 0 and year % 4 == 0)`,
      tests: [
        { label: "2024 年（4 的倍數）→ True", expr: "check_leap_year(2024)", expected: "True" },
        { label: "2000 年（400 的倍數）→ True", expr: "check_leap_year(2000)", expected: "True" },
        { label: "1900 年（百年不閏！）→ False", expr: "check_leap_year(1900)", expected: "False" },
        { label: "2026 年（平年）→ False", expr: "check_leap_year(2026)", expected: "False" }
      ]
    },
    d38b: {
      slide: 38, label: "任務 2｜BMI 雙函式工具箱（經典）",
      title: "寫兩個分工函式：bmi_calculator 算數值 → bmi_report 產出文字報告！",
      desc: "<code>bmi_calculator(height_cm, weight_kg)</code> 回傳四捨五入小數 1 位的 BMI（<=0 回傳 None）；<code>bmi_report(bmi)</code> 回傳 <code>f\"BMI 計算結果：{bmi}\"</code>！",
      hint: "height_m = height_cm / 100；bmi_report 回傳 f'BMI 計算結果：{bmi}'。",
      starter: `def bmi_calculator(height_cm, weight_kg):
    return None

def bmi_report(bmi):
    return ""`,
      solution: `def bmi_calculator(height_cm, weight_kg):
    if height_cm <= 0 or weight_kg <= 0:
        return None
    m = height_cm / 100
    return round(weight_kg / (m ** 2), 1)

def bmi_report(bmi):
    return f"BMI 計算結果：{bmi}"`,
      tests: [
        { label: "165cm / 55kg → 20.2", expr: "bmi_calculator(165, 55)", expected: "20.2" },
        { label: "身高 0 防呆 → None", expr: "bmi_calculator(0, 55)", expected: "None" },
        { label: "雙函式串接報告字串", expr: "bmi_report(bmi_calculator(165, 55))", expected: '"BMI 計算結果：20.2"' }
      ]
    },

    /* Slide 41 — Fix AI's Broken Study Planner (5 checks) */
    d41a: {
      slide: 41, label: "親手修補 AI 考前排程器（5 項驗收）",
      title: "把 AI 寫壞的排程草稿修到合乎人性與數學正確！",
      desc: "① <code>days_left &lt;= 0</code> 或無科目回傳 <code>{\"error\": \"輸入無效\"}</code>；② 每日上限 <code>8.0</code> 小時（超過設 <code>overload=True</code>）；③ 依難度 <code>diff</code> <strong>正比</strong>分配時間！",
      hint: "total_diff = sum(d for _, d in subjects)；每科 round(daily * (d / total_diff), 1)；raw_daily > 8 時 daily = 8.0 且 overload = True。",
      starter: `def make_safe_plan(subjects, days_left, total_hours):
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
        { label: "權重正確：最難 Math(5) 比 History(1) 多", expr: 'make_safe_plan([("Math", 5), ("History", 1)], 2, 12)["plan"]["Math"] > make_safe_plan([("Math", 5), ("History", 1)], 2, 12)["plan"]["History"]', expected: "True" },
        { label: "正常 2 天 12hr → daily=6.0, overload=False", expr: 'make_safe_plan([("Math", 4), ("Bio", 2)], 2, 12)["daily"] == 6.0 and not make_safe_plan([("Math", 4), ("Bio", 2)], 2, 12)["overload"]', expected: "True" }
      ]
    },

    /* Knight 1 — Clean Code Variable Swap */
    d10c: {
      slide: 10, ch: 2, label: "經典演算法：temp 交換身高（Clean Naming）",
      title: "實作經典兩數交換：確保矮的站前面！",
      desc: "完成 <code>sort_two_heights(first_h, second_h)</code>：若 <code>first_h &gt; second_h</code>，用暫存變數 <code>temp</code> 交換兩者，最後回傳 <code>(first_h, second_h)</code>。",
      hint: "if first_h > second_h: temp = first_h; first_h = second_h; second_h = temp，最後 return (first_h, second_h)。",
      starter: `def sort_two_heights(first_h, second_h):
    # 若前面比後面高，請用 temp 交換兩者！
    return (first_h, second_h)`,
      solution: `def sort_two_heights(first_h, second_h):
    if first_h > second_h:
        temp = first_h
        first_h = second_h
        second_h = temp
    return (first_h, second_h)`,
      tests: [
        { label: "172 與 160 → 交換成 (160, 172)", expr: "sort_two_heights(172, 160)", expected: "(160, 172)" },
        { label: "155 與 168 → 維持 (155, 168)", expr: "sort_two_heights(155, 168)", expected: "(155, 168)" },
        { label: "一樣高 (165, 165)", expr: "sort_two_heights(165, 165)", expected: "(165, 165)" }
      ]
    },

    /* Knight 2 — Fix the "-1 Life Infinite Immortality" Game Bug */
    d36c: {
      slide: 36, ch: 6, label: "經典除錯：修復「-1 條命無限不死」Bug",
      title: "用除錯五步驟修好冒險遊戲的致命邊界漏洞！",
      desc: "主角原本剩 <code>lives</code> 條命，受到 <code>damage</code> 傷害。修補邏輯讓血量歸零或變負數時都正確回傳 <code>(0, \"Game Over\")</code>，存活則回傳 <code>(剩餘命, \"Alive\")</code>！",
      hint: "先扣命 lives = lives - damage，再用 if lives <= 0: return (0, 'Game Over')。",
      starter: `def apply_damage(lives, damage):
    lives = lives - damage
    if lives == 0:
        return (0, "Game Over")
    return (lives, "Alive")`,
      solution: `def apply_damage(lives, damage):
    lives = lives - damage
    if lives <= 0:
        return (0, "Game Over")
    return (lives, "Alive")`,
      tests: [
        { label: "3 命扣 1 → (2, 'Alive')", expr: "apply_damage(3, 1)", expected: '(2, "Alive")' },
        { label: "1 命剛好扣 1 → (0, 'Game Over')", expr: "apply_damage(1, 1)", expected: '(0, "Game Over")' },
        { label: "關鍵漏洞：1 命一次扣 2（-1 命）→ 必須 Game Over！", expr: "apply_damage(1, 2)", expected: '(0, "Game Over")' },
        { label: "連扣 5 命 → 仍回 (0, 'Game Over')", expr: "apply_damage(2, 5)", expected: '(0, "Game Over")' }
      ]
    },

    /* Knight 3 — Selection Sort from first principles */
    d39a: {
      slide: 26, ch: 6, label: "經典排序：親手實作選擇排序法",
      title: "不靠內建 sort()，親手寫出擂台賽選擇排序！",
      desc: "完成 <code>selection_sort(nums)</code>：複製一份清單，每輪從未排好的區間用擂台賽找出「最小值」並移到結果清單（或與最前面交換），回傳由小到大的新清單！",
      hint: "可用 pool = list(nums)，result = []，重複 len(nums) 次：找 pool 裡最小元素 best 並 append 到 result、再 pool.remove(best)！",
      starter: `def selection_sort(nums):
    # 請勿使用 sorted() 或 .sort()，用迴圈擂台賽找最小來排序！
    return list(nums)`,
      solution: `def selection_sort(nums):
    pool = list(nums)
    result = []
    while pool:
        best = pool[0]
        for x in pool:
            if x < best:
                best = x
        result.append(best)
        pool.remove(best)
    return result`,
      tests: [
        { label: "[7, 3, 5, 9] → [3, 5, 7, 9]", expr: "selection_sort([7, 3, 5, 9])", expected: "[3, 5, 7, 9]" },
        { label: "含重複與負數 [5, -2, 5, 0, 1]", expr: "selection_sort([5, -2, 5, 0, 1])", expected: "[-2, 0, 1, 5, 5]" },
        { label: "身高排隊 [172, 158, 165, 160]", expr: "selection_sort([172, 158, 165, 160])", expected: "[158, 160, 165, 172]" },
        { label: "空清單防呆 [] → []", expr: "selection_sort([])", expected: "[]" }
      ]
    },

    /* Knight 4 — HSR Timetable & Freefall Physics Functions */
    d38c: {
      slide: 38, ch: 7, label: "生活應用函式：高鐵時刻表與自由落體物理",
      title: "把生活對應關係寫成函式：高鐵查站名 ＋ 蘋果落體速度",
      desc: "完成兩個函式：① <code>hsr_arrival(station)</code> 依時刻表字典查站名（查無回傳 <code>\"查無此站\"</code>）；② <code>freefall_speed(t)</code> 回傳 <code>round(9.8 * t, 1)</code>（<code>t &lt; 0</code> 回傳 <code>None</code>）。",
      hint: "timetable.get(station, '查無此站')；freefall_speed 先判斷 if t < 0: return None。",
      starter: `TIMETABLE = {
    "台北": "13:11", "桃園": "13:34", "新竹": "13:47",
    "台中": "14:17", "嘉義": "14:55", "台南": "15:13", "高雄": "15:25"
}

def hsr_arrival(station):
    return ""

def freefall_speed(t):
    return 0`,
      solution: `TIMETABLE = {
    "台北": "13:11", "桃園": "13:34", "新竹": "13:47",
    "台中": "14:17", "嘉義": "14:55", "台南": "15:13", "高雄": "15:25"
}

def hsr_arrival(station):
    return TIMETABLE.get(station, "查無此站")

def freefall_speed(t):
    if t < 0:
        return None
    return round(9.8 * t, 1)`,
      tests: [
        { label: "查台中到站時間 → 14:17", expr: 'hsr_arrival("台中")', expected: '"14:17"' },
        { label: "查不存在站名 → 查無此站", expr: 'hsr_arrival("花蓮")', expected: '"查無此站"' },
        { label: "自由落體 5 秒速度 → 49.0 m/s", expr: "freefall_speed(5)", expected: "49.0" },
        { label: "負秒數防呆 → None", expr: "freefall_speed(-1)", expected: "None" }
      ]
    },

    /* L4 Thinking Challenge 1 — Longest Streak Counter */
    d24c: {
      slide: 24, ch: 4, label: "思考挑戰｜連續達標最長天數（Longest Streak）",
      title: "追蹤每日運動紀錄：計算「連續達標 >= goal」的最長連勝天數！",
      desc: "完成 <code>longest_streak(mins_list, goal)</code>：走訪每日運動分鐘數清單，只要當天 <code>&gt;= goal</code> 就讓目前連勝 <code>cur += 1</code> 並更新歷史最高 <code>best</code>；否則把 <code>cur</code> 歸零！回傳 <code>best</code>。",
      hint: "迴圈外先設 cur = 0, best = 0；迴圈內若 m >= goal: cur += 1; if cur > best: best = cur；else: cur = 0。",
      starter: `def longest_streak(mins_list, goal):
    cur = 0
    best = 0
    # TODO：用 for 迴圈走訪 mins_list，維護目前連勝 cur 與最高紀錄 best！
    return best`,
      solution: `def longest_streak(mins_list, goal):
    cur = 0
    best = 0
    for m in mins_list:
        if m >= goal:
            cur += 1
            if cur > best:
                best = cur
        else:
            cur = 0
    return best`,
      tests: [
        { label: "[30, 45, 20, 35, 40, 50, 10] (goal=30) → 3 天", expr: "longest_streak([30, 45, 20, 35, 40, 50, 10], 30)", expected: "3" },
        { label: "全部達標 [40, 30, 60, 30] → 4 天", expr: "longest_streak([40, 30, 60, 30], 30)", expected: "4" },
        { label: "完全沒達標 [10, 20, 29] → 0 天", expr: "longest_streak([10, 20, 29], 30)", expected: "0" },
        { label: "最後一天才創最高 [30, 0, 30, 30] → 2 天", expr: "longest_streak([30, 0, 30, 30], 30)", expected: "2" },
        { label: "空清單防呆 [] → 0", expr: "longest_streak([], 30)", expected: "0" }
      ]
    },

    /* L4 AI Code Review Challenge — Fix AI's Buggy Prime Checker */
    d24d: {
      slide: 24, ch: 4, label: "AI 程式碼審查｜修復 AI 寫錯的質數判斷器",
      title: "抓出 AI 迴圈裡藏的 2 個致命漏洞（為什麼 9 跟 1 都被誤判成質數？）",
      desc: "下面 AI 寫的 <code>is_prime(n)</code> 犯了 2 個經典錯：① 沒攔截 <code>n &lt;= 1</code>；② 在迴圈裡放了 <code>else: return True</code>，導致只測完 2 沒整除就直接宣布 9 是質數！請修好讓 6 組測資全過！",
      hint: "先寫 if n <= 1: return False；迴圈內只有發現 n % i == 0 才 return False，必須「等整個迴圈跑完都沒被整除」才能在迴圈外 return True！",
      starter: `# AI 寫壞的版本（藏了 2 個迴圈邏輯 Bug！請逐行審查並修復）：
def is_prime(n):
    for i in range(2, n):
        if n % i == 0:
            return False
        else:
            return True
    return True`,
      solution: `def is_prime(n):
    if n <= 1:
        return False
    for i in range(2, int(n ** 0.5) + 1):
        if n % i == 0:
            return False
    return True`,
      tests: [
        { label: "邊界防呆：n = 1 不是質數 → False", expr: "is_prime(1)", expected: "False" },
        { label: "邊界防呆：n = 0 與負數 → False", expr: "is_prime(0) or is_prime(-7)", expected: "False" },
        { label: "最小質數：n = 2 → True", expr: "is_prime(2)", expected: "True" },
        { label: "抓出 AI 漏洞：9 = 3x3 不是質數 → False", expr: "is_prime(9)", expected: "False" },
        { label: "合數檢查：25 不是質數 → False", expr: "is_prime(25)", expected: "False" },
        { label: "較大質數：97 是質數 → True", expr: "is_prime(97)", expected: "True" }
      ]
    },

    /* L5 Thinking Challenge 1 — Merge Two Shopping Carts Safely */
    d36d: {
      slide: 36, ch: 5, label: "思考挑戰｜雙購物車字典合併與異常過濾",
      title: "合併兩份購物車字典：同商品數量相加，並過濾數量 <= 0 的異常項目！",
      desc: "完成 <code>merge_carts(cart_a, cart_b)</code>：回傳一個新字典，將兩車同一品項的數量相加（不破壞原本的 <code>cart_a</code> 與 <code>cart_b</code>），且最後只保留數量 <code>&gt; 0</code> 的商品！",
      hint: "先建 merged = {}，分別走訪 cart_a.items() 與 cart_b.items()，用 merged[k] = merged.get(k, 0) + v 累加，最後回傳 {k: v for k, v in merged.items() if v > 0}！",
      starter: `def merge_carts(cart_a, cart_b):
    merged = {}
    # TODO：累加 cart_a 與 cart_b 的商品數量，並過濾掉 <= 0 的異常品項！
    return merged`,
      solution: `def merge_carts(cart_a, cart_b):
    merged = {}
    for cart in (cart_a, cart_b):
        for k, v in cart.items():
            merged[k] = merged.get(k, 0) + v
    return {k: v for k, v in merged.items() if v > 0}`,
      tests: [
        { label: "重複品項正確相加", expr: 'merge_carts({"紅茶": 2, "奶茶": 1}, {"奶茶": 3, "綠茶": 2})', expected: '{"紅茶": 2, "奶茶": 4, "綠茶": 2}' },
        { label: "過濾退貨抵銷變 0 的項目", expr: 'merge_carts({"蛋糕": 2, "餅乾": 1}, {"蛋糕": -2})', expected: '{"餅乾": 1}' },
        { label: "全為負數異常項目 → {}", expr: 'merge_carts({"A": -1}, {"B": 0})', expected: "{}" },
        { label: "單邊空車正常合併", expr: 'merge_carts({}, {"咖啡": 2})', expected: '{"咖啡": 2}' },
        { label: "不破壞原本輸入字典", expr: '(lambda a, b: (merge_carts(a, b), a == {"茶": 1})[1])({"茶": 1}, {"茶": 2})', expected: "True" }
      ]
    },

    /* L5 AI Code Review Challenge — Fix AI's Mutate-While-Iterating Bug */
    d36e: {
      slide: 36, ch: 5, label: "AI 程式碼審查｜修復 AI「邊走訪邊 remove」跳格漏刪 Bug",
      title: "抓出 Python 清單最陰險的 Bug：為什麼連續兩個不及格會漏刪第二個？",
      desc: "下面 AI 寫的 <code>keep_passing(scores)</code> 在 <code>for s in scores:</code> 裡直接 <code>scores.remove(s)</code>，導致清單索引往前擠、<strong>跳過下一個元素漏刪</strong>，還會破壞原清單！請改用新清單安全過濾，只保留 <code>&gt;= 60</code> 的分數。",
      hint: "絕不在走訪清單時直接 remove()！改建空清單 result = []，符合 s >= 60 就 result.append(s) 並 return result！",
      starter: `# AI 寫壞的版本（輸入 [50, 40, 80] 會漏刪 40！請修復且不可破壞原清單）：
def keep_passing(scores):
    for s in scores:
        if s < 60:
            scores.remove(s)
    return scores`,
      solution: `def keep_passing(scores):
    result = []
    for s in scores:
        if s >= 60:
            result.append(s)
    return result`,
      tests: [
        { label: "抓出 AI 漏洞：連續不及格 [50, 40, 80, 30, 20, 90] → [80, 90]", expr: "keep_passing([50, 40, 80, 30, 20, 90])", expected: "[80, 90]" },
        { label: "邊界剛好 60 分應保留：[59, 60, 61] → [60, 61]", expr: "keep_passing([59, 60, 61])", expected: "[60, 61]" },
        { label: "全員不及格 [10, 20, 30] → []", expr: "keep_passing([10, 20, 30])", expected: "[]" },
        { label: "空清單防呆 [] → []", expr: "keep_passing([])", expected: "[]" },
        { label: "不可破壞原本輸入清單", expr: "(lambda arr: (keep_passing(arr), arr == [50, 40, 80])[1])([50, 40, 80])", expected: "True" }
      ]
    },

    /* L6 Thinking Challenge 1 — Password Strength Auditor Function */
    d41b: {
      slide: 41, ch: 6, label: "思考挑戰｜強密碼 5 項體檢評分函式",
      title: "寫出專業模組函式：檢查密碼 5 大安全條件並回傳等級與缺失項目！",
      desc: "完成 <code>check_password(pwd)</code>，檢查 5 項規則：① 長度 <code>&gt;= 8</code>（缺寫 <code>\"太短\"</code>）；② 含大寫（缺寫 <code>\"缺大寫\"</code>）；③ 含小寫（缺寫 <code>\"缺小寫\"</code>）；④ 含數字（缺寫 <code>\"缺數字\"</code>）；⑤ 不含空白（有空白寫 <code>\"含空白\"</code>）。依達標數 <code>score</code>（0~5）分級：5 分 <code>\"強\"</code>、3~4 分 <code>\"中\"</code>、0~2 分 <code>\"弱\"</code>，回傳 <code>{\"score\": score, \"level\": level, \"missing\": missing}</code>。",
      hint: "可用 any(c.isupper() for c in pwd) 檢查大小寫與數字；用 \" \" in pwd 檢查是否含空白；score = 5 - len(missing)。",
      starter: `def check_password(pwd):
    missing = []
    # TODO：依序檢查 5 項規則，沒過就把對應提示放進 missing，最後算出 score 與 level！
    return {"score": 0, "level": "弱", "missing": missing}`,
      solution: `def check_password(pwd):
    missing = []
    if len(pwd) < 8:
        missing.append("太短")
    if not any(c.isupper() for c in pwd):
        missing.append("缺大寫")
    if not any(c.islower() for c in pwd):
        missing.append("缺小寫")
    if not any(c.isdigit() for c in pwd):
        missing.append("缺數字")
    if " " in pwd:
        missing.append("含空白")
    score = 5 - len(missing)
    level = "強" if score == 5 else ("中" if score >= 3 else "弱")
    return {"score": score, "level": level, "missing": missing}`,
      tests: [
        { label: '"Telearn2026" → 5 分強密碼無缺項', expr: 'check_password("Telearn2026")', expected: '{"score": 5, "level": "強", "missing": []}' },
        { label: '"abc123" → 太短＋缺大寫（3 分中）', expr: 'check_password("abc123")', expected: '{"score": 3, "level": "中", "missing": ["太短", "缺大寫"]}' },
        { label: '"12345" → 2 分弱密碼', expr: 'check_password("12345")["level"] == "弱" and check_password("12345")["score"] == 2', expected: "True" },
        { label: '含空白 "Abcd 1234" → 抓出 "含空白"（4 分中）', expr: 'check_password("Abcd 1234")', expected: '{"score": 4, "level": "中", "missing": ["含空白"]}' },
        { label: '空字串 "" → 1 分弱（未含空白得 1 分，其餘 4 項皆缺）', expr: 'check_password("")["score"] == 1 and check_password("")["level"] == "弱"', expected: "True" }
      ]
    },

    /* L6 AI Code Review Challenge — Fix AI's Checkout & Shipping Logic */
    d41c: {
      slide: 41, ch: 6, label: "AI 程式碼審查｜修復 AI 寫錯的電商結帳與免運函式",
      title: "逐行審查 AI 電商收銀模組：找出 3 個悄悄讓公司賠錢或客訴的漏洞！",
      desc: "規格：① <code>items</code> 空清單或含 <code>&lt; 0</code> 價格回傳 <code>-1</code>；② VIP 享商品總價 9 折（取整數 <code>round</code>）；③ **折後金額**滿 <code>&gt;= 1000</code> 免運，否則加收運費 <code>60</code> 元！下面 AI 的草稿錯了 3 處（沒擋負數、用折前算免運、把 <code>&gt;=</code> 寫成 <code>&gt;</code>），請徹底修好！",
      hint: "先檢查 if not items or any(p < 0 for p in items): return -1；算 subtotal = round(sum(items) * 0.9) if is_vip else sum(items)；再看 subtotal >= 1000 決定 shipping = 0 或 60。",
      starter: `# AI 寫壞的電商結帳模組（藏了 3 個規格漏洞！請審查並修補）：
def calc_checkout(items, is_vip=False):
    raw = sum(items)
    shipping = 0 if raw > 1000 else 60
    subtotal = round(raw * 0.9) if is_vip else raw
    return subtotal + shipping`,
      solution: `def calc_checkout(items, is_vip=False):
    if not items or any(p < 0 for p in items):
        return -1
    raw = sum(items)
    subtotal = round(raw * 0.9) if is_vip else raw
    shipping = 0 if subtotal >= 1000 else 60
    return subtotal + shipping`,
      tests: [
        { label: "漏洞 1：空清單防呆 [] → -1", expr: "calc_checkout([])", expected: "-1" },
        { label: "漏洞 1：含負數價格 [500, -100] → -1", expr: "calc_checkout([500, -100])", expected: "-1" },
        { label: "漏洞 2：壓線剛好 1000 元應免運 → 1000", expr: "calc_checkout([600, 400], False)", expected: "1000" },
        { label: "漏洞 3：1050 元 VIP 打 9 折變 945（未滿千要運費 60）→ 1005", expr: "calc_checkout([1050], True)", expected: "1005" },
        { label: "VIP 折後仍滿千：[1200] → 1080（免運）", expr: "calc_checkout([1200], True)", expected: "1080" },
        { label: "一般客未滿千：[300, 200] → 560", expr: "calc_checkout([300, 200], False)", expected: "560" }
      ]
    }
  };

  /* ===== Mini-App A (Slide 19): Playable Decision App ===== */
  const S1_PROJECTS = {
    drink: {
      name: "深夜手搖／咖啡推薦師",
      q1: { label: "精神狀態", opts: ["快睡著了", "剛剛好", "超亢奮"] },
      q2: { label: "喜歡口感", opts: ["清爽茶感", "濃郁奶香", "微酸氣泡"] },
      q3: { label: "甜度偏好", opts: ["無糖健康", "微糖剛好", "螞蟻人全糖"] },
      code: `def decide_result(q1, q2, q3):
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
      q1: { label: "分組混亂時你先？", opts: ["立刻拆工作清單", "先想最酷點子", "照顧大家氣氛"] },
      q2: { label: "週末多出 3 小時？", opts: ["解謎玩策略", "音樂／畫畫創作", "約朋友深聊"] },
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
      q1: { label: "發表前簡報打不開！", opts: ["檢查備份與原始碼", "改口頭白板演示", "叫 AI 重生一版"] },
      q2: { label: "評審問刁鑽問題：", opts: ["誠實講修法", "現場跑測試證明", "硬掰專業答案"] },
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

  /* ===== Mini-App B (Slide 27): 4 Monte Carlo Simulations ===== */
  const SIMULATIONS = {
    monty: {
      title: "三門問題（Monty Hall）：開一扇空門後該換門嗎？",
      mainLabel: "堅持換門勝率", altLabel: "死守原門勝率",
      code: `import random

TRIALS = 10000
DOORS = 3          # 試試改成 10 或 100 扇門！
switch_wins, stay_wins = 0, 0

for _ in range(TRIALS):
    prize = random.randrange(DOORS)
    pick = random.randrange(DOORS)
    if pick == prize: stay_wins += 1
    else: switch_wins += 1

sw = round(switch_wins / TRIALS * 100, 1)
st = round(stay_wins / TRIALS * 100, 1)
print(f"模擬 {TRIALS} 次（{DOORS} 門）｜換門：{sw}%｜不換：{st}%")
print(f"__SIM_RESULT__:{sw}:{st}")`
    },
    birthday: {
      title: "生日悖論：23 人班級有人同一天生日的機率？",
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
print(f"{RATE*100}% 連抽 {PULLS} 次｜完全槓龜：{miss}%｜中至少 1 次：{round(100-miss,1)}%")
print(f"__SIM_RESULT__:{miss}:{round(100-miss,1)}")`
    },
    coin: {
      title: "連丟 10 次硬幣，出現「連續 4 次正面」的機率？",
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

  /* ===== Mini-App C (Slides 42-43): 4 Visual Mini-App Presets ===== */
  const S3_PRESETS = {
    study: {
      title: "不會爆肝的考前讀書策略儀表板",
      problem: "考前時間有限，依各科難度合理分配每日讀書量並守住健康作息。",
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

subjects = [("Math 微積分", 5), ("Biology 生物", 4), ("English Essay", 3), ("History 歷史", 2)]
days_left, total_hours = 3, 28
ok, msg = check_input(subjects, days_left, total_hours)
if not ok: print("攔截：", msg)
else: render_card(solve_core(subjects, days_left, total_hours))`
    },
    music: {
      title: "2D 音樂情緒星圖推薦引擎",
      problem: "依當下能量與愉悅度精準挑歌，親手設計 2D 座標距離推薦演算法。",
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
      problem: "寫英文報告常不自覺重複同一個字，快速抓出高頻字與詞彙多樣性。",
      r1: "至少輸入 5 個有效英文單字", r2: "自動過濾停用詞與標點", r3: "畫出 Top 5 高頻字與多樣性評語",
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
