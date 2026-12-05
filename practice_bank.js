/* Telearn 得能教育 — 運算思維、程式碼識讀、Bebras 解題與教學逐行追蹤庫（嚴格零 Emoji） */
(function (global) {
  "use strict";

  /* ===== 核心觀念精華卡（供課堂總結與「帶回家離線複習手冊」共用） ===== */
  const CHAPTER_GUIDES = [
    {
      ch: 1,
      title: "運算思維、演算法與流程拆解",
      pillars: ["演算法五大特性", "電腦快但需要明確指令", "流程圖四大標準符號", "AI 學習與 404 資料偏差"],
      summary: "演算法就是「解決問題的明確步驟」。高德納指出好演算法必備五大特性：輸入、輸出、明確性、有限性、有效性。畫流程圖能用視覺化方式表達順序、分支與迴圈：圓角框＝開始/結束、長方形＝步驟、箭頭＝順序、菱形＝條件判斷。",
      keyRule: "電腦不會猜你的心事：步驟少一個、順序顛倒（如打完果汁才削皮），結果就會錯！"
    },
    {
      ch: 2,
      title: "變數、設值邏輯、型態與 Clean Naming",
      pillars: ["設值 = 非數學等於", "後寫蓋前寫", "int / float / str / bool", "良好命名與 temp 交換"],
      summary: "變數是貼上標籤的資料箱子。程式裡的「=」讀作「設為」，不是數學的等於：`hp = hp - 1` 表示拿右邊原本的 hp 減 1，再存回左邊的 hp！`input()` 永遠回傳字串，要做數學必先 `int()`；良好命名（如 `first_height`、`is_god`）讓除錯速度翻倍。",
      keyRule: "交換兩個箱子的值必用暫存箱 `temp`（或 Python `a, b = b, a`），直接寫 `a = b; b = a` 會把原本的 `a` 覆蓋弄丟！"
    },
    {
      ch: 3,
      title: "布林、真值表與條件分支",
      pillars: ["True / False 與真值表", "and / or / not", "if/elif 先中先贏", "巢狀洋蔥式結構與逆否邏輯"],
      summary: "布林只有 True 與 False 兩種狀態。`and` 要全部為真才真，`or` 只要一個為真就真，`not` 會反轉真假。面對多條件可畫真值表避免眼花；`if / elif / else` 由上往下檢查、先中先贏，因此嚴格條件（如 `>= 3000`）必須排在寬鬆條件（`>= 1000`）前面！",
      keyRule: "「若晴天就開放戶外，若下雨就改室內」——現在改室內，不代表一定是下雨，正確推論是「除了晴天都有可能」！"
    },
    {
      ch: 4,
      title: "迴圈三大情境、雙重迴圈與座標物理",
      pillars: ["固定次數 for + range", "條件停止 while", "集合遍歷 for x in list", "break vs continue 與 (x, y) 物理"],
      summary: "迴圈有三種情境：(1) 執行特定次數 `for i in range(start, stop, step)`（含頭不含尾）；(2) 執行到條件停止 `while`（忘記更新條件就會變無窮迴圈）；(3) 針對集合每個項目各做一次 `for item in items`。`break` 直接跳出整個迴圈，`continue` 只跳過本輪後面程式碼。遊戲中位置 `(x, y)` 搭配速度 `(Vx, Vy)` 與重力加速度 `Ay` 即可模擬拋物線。",
      keyRule: "雙重迴圈 `for i in range(3): for j in range(2):` 總執行次數是外層 × 內層 ＝ 3 × 2 ＝ 6 次！"
    },
    {
      ch: 5,
      title: "陣列（列表）、二維矩陣、切片與字典",
      pillars: ["0-based 編號書架", "切片 s[start:stop:step]", "二維陣列 arr[row][col]", "dict 鍵值查詢與 try/except"],
      summary: "陣列（Python 稱 `list`）是有編號的收納箱，索引從 `0` 開始（倒數第一個是 `-1`）。切片 `s[2:4]` 含頭不含尾，只切索引 2 與 3；`s[::-1]` 可一行反轉。二維陣列 `arr[r][c]` 先選第 r 列、再選第 c 欄。字典 `dict` 用鍵名（Key）直接找值（Value）。永遠禁用 `eval()`，並用明確 `try/except ValueError` 攔截髒輸入。",
      keyRule: "讀程式碼遇到 `s = 'bebras'; s[2:4]` 先標出索引 0:b, 1:e, 2:b, 3:r, 4:a, 5:s → 答案是 `'br'`！"
    },
    {
      ch: 6,
      title: "除錯五步驟、選擇排序與二分搜尋",
      pillars: ["1947 Grace Hopper 飛蛾", "除錯五大步驟", "選擇排序法擂台賽", "二分搜尋切西瓜 O(log n)"],
      summary: "Debug 五步驟：發現 Bug → 找出位置 → 確定原因 → 想出解法 → 修正並測試。經典邊界漏洞如遊戲扣 2 命變 `-1` 導致 `hp == 0` 失效，應改 `hp <= 0`！選擇排序法重複「從未排好的項目找最大／最小 → 固定位置」；資料排序好後，用二分搜尋每次切掉一半，1～100 最多只需 7 次，100 萬筆也只要 20 次！",
      keyRule: "找最大或最小一定要跟「每一個」元素比過；二分搜尋的前提是資料必須「已排序」，若 `low > high` 就能反證找不到或對方說謊！"
    },
    {
      ch: 7,
      title: "函式思維、模組重構與 AI 審查",
      pillars: ["自變數 → 應變數單一對應", "def 食譜與 return 傳送帶", "三模組系統架構", "AI 程式碼口頭審查"],
      summary: "函式描述「輸入（自變數）→ 輸出（應變數）」的確定對應關係（如高鐵時刻表查詢、自由落體速度 `9.8 * t`）。`def` 只是寫食譜，必須呼叫才會執行；`return` 才會把結果傳給下一段程式。寫專題時拆成 `check_input → solve_core → render_card` 三模組，對 AI 產出的程式必做邏輯審查與邊界測試！",
      keyRule: "基本語法 AI 會越寫越快，但「定義問題、設計架構、把關邏輯與為結果負責」永遠是人類最不可取代的價值。"
    },
    {
      ch: 8,
      title: "壓軸專題與 5 步驟人機協作法",
      pillars: ["Problem Finding 發掘痛點", "Reward Function 三條裁判標準", "魔鬼邊界測試卡", "人機協作 5 步驟 SOP"],
      summary: "5 步驟 SOP：(1) 定義規格與 3 條裁判標準 → (2) Level 0 親手寫核心邏輯 → (3) 帶著三模組介面請 AI 擴充功能 → (4) 逐行口譯審查＋用魔鬼邊界卡實測 → (5) 客製視覺介面與作品發表。",
      keyRule: "傑文斯悖論：當 AI 讓寫程式成本大幅下降，懂思考與系統設計的人，一個人就能做出過去整個團隊才做得到的作品！"
    }
  ];

  /* ===== 程式碼識讀與運算思維精選題庫 ===== */
  const READING_QUESTIONS = [
    /* --- Ch 1: 演算法與邏輯思考 --- */
    {
      id: "r01", ch: 1, tag: "演算法效率",
      title: "演算法效率：1 加到 1,000,000 要算幾步？",
      code: "# 任務：計算 1 + 2 + 3 + ... + N（當 N = 1,000,000）\n# 策略 A：寫迴圈從 1 逐一累加到 N\n# 策略 B：首尾配對成 (1+N), (2+N-1)... 算出對數一次乘完",
      question: "當資料規模放大到 N = 1,000,000 時，策略 A 與策略 B 的運算步驟差距最接近哪一項？",
      options: [
        "差不多，頂多差 2 倍",
        "策略 A 約需百萬次加法，策略 B 只要常數幾步就完成",
        "策略 A 比較快，因為迴圈寫起來比較短",
        "兩種方法都不能算超過 100 的數字"
      ],
      correct: 1,
      trace: ["策略 A 逐一累加：N = 1,000,000 就得做 999,999 次加法（時間隨 N 等比例暴增）", "策略 B 首尾配對：(1 + N) * N // 2 不論 N 多大都只需要 3 次基本運算！", "這就是演算法設計的核心威力：換一個想法，速度能差幾十萬倍！"],
      takeaway: "電腦算得再快，碰到大資料量仍需要好演算法——思考策略永遠比盲目硬算重要。"
    },
    {
      id: "r02", ch: 1, tag: "流程順序拆解",
      title: "失控的結帳流程圖：哪一步排錯了？",
      code: "# 超商自助結帳步驟草稿（順序被打亂了）：\n# 1. 列印發票與收據\n# 2. 掃描所有商品計算原始總額\n# 3. 判斷是否為會員，決定要不要打 9 折\n# 4. 顯示最終應付金額並請顧客感應付款",
      question: "若要設計出不會算錯錢的自助結帳系統，正確的流程執行順序應該是？",
      options: [
        "1 → 2 → 3 → 4",
        "2 → 4 → 3 → 1",
        "2 → 3 → 4 → 1",
        "3 → 2 → 1 → 4"
      ],
      correct: 2,
      trace: ["必須先掃描商品算出原價 (2)，才知道要對哪個金額打折", "接著判斷會員資格算折扣 (3)，才能顯示正確應付金額請顧客付款 (4)", "最後付款完成才印發票 (1) → 若把 (4) 排在 (3) 前面，顧客就會付錯錢！"],
      takeaway: "演算法強調「明確的先後依賴關係」：後一步需要的資料，前一步必須先準備好。"
    },
    {
      id: "r03", ch: 1, tag: "邊界漏洞偵測",
      title: "抓出流程圖漏掉的「幽靈邊界」",
      code: "# 某抽獎機流程規則：\n# 規則 1：若點數 > 80  → 送大獎\n# 規則 2：若點數 < 80  → 送安慰獎",
      question: "小華剛好集滿了「80 點」，把卡片插進這台抽獎機後會發生什麼事？",
      options: [
        "自動拿到大獎",
        "自動拿到安慰獎",
        "兩條條件都不成立！80 點掉進邏輯黑洞，系統可能卡住或什麼都不給",
        "電腦會自動把 80 點進位成 81 點"
      ],
      correct: 2,
      trace: ["檢查規則 1：80 > 80 為 False（沒有包含等號！）", "檢查規則 2：80 < 80 也是 False！", "設計條件分支時忘記寫 >= 或 <=，就會在臨界點留下「沉默漏洞」！"],
      takeaway: "產品設計與驗證必考題：每條條件的「交界點（剛好等於）」都要親自檢查是否無縫覆蓋！"
    },
    {
      id: "r04", ch: 1, tag: "嚴謹驗證推理",
      title: "系統規則反推：Alex 有沒有通過認證？",
      code: "# 校園論壇權限規則：\n# 規則：「只有通過實名認證的帳號，才能在討論區發表留言。」\n# 觀察紀錄：Alex 今天在討論區沒有留下任何留言。",
      question: "單憑這條規則與觀察紀錄，關於「Alex 是否已通過實名認證」，最嚴謹的結論是？",
      options: [
        "Alex 一定還沒通過實名認證",
        "Alex 一定已經通過實名認證",
        "無法確定——他可能已通過認證，只是今天剛好沒想留言",
        "系統權限規則自相矛盾"
      ],
      correct: 2,
      trace: ["規則是「能留言 → 必已認證」（認證是必要條件，不是有認證就強迫每天留言）", "沒留言有兩種可能：① 還沒認證不能留；② 已認證但只是在潛水！", "因此嚴謹邏輯下「無法確定」才是唯一正確推論。"],
      takeaway: "除錯與驗證時只相信「邏輯必然保證」的事實，絕不把「沒發生結果」誤當成「沒權限」。"
    },
    {
      id: "r05", ch: 1, tag: "週期模式推算",
      title: "不用一個個數！預測第 100 步的號誌燈",
      code: "# 智慧路口號誌依固定順序循環切換：\n# 第 0 步：綠燈  |  第 1 步：黃燈  |  第 2 步：紅燈\n# 第 3 步：綠燈  |  第 4 步：黃燈  |  第 5 步：紅燈 ...",
      question: "依此每 3 步循環一次的規律，不需要從 0 數到 100，請問「第 100 步」會亮什麼燈？",
      options: ["綠燈", "黃燈", "紅燈", "無法計算"],
      correct: 1,
      trace: ["週期長度為 3：餘數 0 → 綠燈、餘數 1 → 黃燈、餘數 2 → 紅燈", "計算 100 除以 3：100 = 3 × 33 + 1，餘數為 1（Python 寫作 100 % 3 == 1）", "餘數 1 對應「黃燈」——用餘數運算一秒預測第 100 萬步！"],
      takeaway: "找到重複週期再用餘數 `%`，就是運算思維裡「模式辨識＋抽象化」的經典超能力。"
    },
    {
      id: "r06", ch: 1, tag: "Knuth 五特性",
      title: "演算法五大特性辨識",
      code: "# 某個步驟寫著：\n# 「從 1 開始一直加 1，永遠不要停下來！」",
      question: "根據高德納（Knuth）演算法五大特性，這個步驟違反了哪一項？",
      options: ["輸入（Input）", "明確性（Definiteness）", "有限性（Finiteness）", "有效性（Effectiveness）"],
      correct: 2,
      trace: ["有限性要求演算法必須在有限步驟內結束並交出結果", "「永遠不要停下來」會變成停不下的無窮迴圈，違反有限性！"],
      takeaway: "好演算法必須在有限時間內做完（有限性），且每一步敘述都不能模糊（明確性）。"
    },

    /* --- Ch 2: 變數、設值與型態 --- */
    {
      id: "r07", ch: 2, tag: "設值覆蓋",
      title: "變數只留最後一次設值",
      code: "num = 7\nnum = 15\nnum = 20\nnum = 8\nprint(num)",
      question: "執行完上方程式碼後，螢幕會印出什麼數字？",
      options: ["7", "15", "20", "8"],
      correct: 3,
      trace: ["第 1 行：num = 7", "第 2 行：蓋掉舊值，num = 15", "第 3 行：蓋掉舊值，num = 20", "第 4 行：蓋掉舊值，num = 8 → 最終印出 8"],
      takeaway: "一個變數同一時間只能存一筆資料，新設值會直接覆蓋舊值！"
    },
    {
      id: "r08", ch: 2, tag: "變數更新",
      title: "左邊新值、右邊舊值（hp = hp - 1）",
      code: "hp = 3\nhp = hp - 1\nhp = hp + 4\nprint(hp)",
      question: "程式執行完畢後，主角的 hp 會變成多少？",
      options: ["2", "6", "7", "程式會報錯"],
      correct: 1,
      trace: ["第 1 行：hp 初始為 3", "第 2 行：先算右邊 3 - 1 = 2，存回 hp → hp 變 2", "第 3 行：先算右邊 2 + 4 = 6，存回 hp → hp 變 6"],
      takeaway: "看到 `=` 永遠先算右邊（用舊值），算完再放進左邊變數！"
    },
    {
      id: "r09", ch: 2, tag: "整除與餘數",
      title: "電影時長換算：// 與 % 雙劍合璧",
      code: "total_mins = 135\nh = total_mins // 60\nm = total_mins % 60\nprint(h, m)",
      question: "電影總長 135 分鐘，執行這段換算程式碼後，螢幕會印出什麼？",
      options: ["2.25 15", "2 15", "2 35", "1 75"],
      correct: 1,
      trace: ["135 // 60 取整數商 → 135 ÷ 60 = 2 餘 15，所以 h = 2", "135 % 60 取餘數 → m = 15", "最後 print(h, m) 印出 2 15（2 小時 15 分）！"],
      takeaway: "`//` 拿商數（幾小時、每人分幾個），`%` 拿餘數（剩幾分、剩幾個零頭），時間與分帳超常用！"
    },
    {
      id: "r10", ch: 2, tag: "型態陷阱",
      title: "數字與文字相加會發生什麼？",
      code: 'a = 30\nb = 1\nd = "0"\nprint(a - b)\nprint(b + d)',
      question: "在 Python 裡執行最後一行 `print(b + d)` 時，會發生什麼事？",
      options: ["印出 1", "印出 10", "印出 \"10\"", "報錯 TypeError（整數不能直接加字串）"],
      correct: 3,
      trace: ["a - b 是 30 - 1 = 29（正常）", "b 是整數 int(1)，d 是字串 str('0')", "Python 禁止 int + str，立刻拋出 TypeError！"],
      takeaway: "看起來像數字的 `\"0\"` 有引號就是字串！運算前必先確認型態或用 `int()` 轉型。"
    },
    {
      id: "r11", ch: 2, tag: "Clean Code 交換",
      title: "忘記暫存變數 temp 的交換陷阱",
      code: "a = 120\nb = 130\na = b\nb = a\nprint(a, b)",
      question: "工程師想交換兩人的身高 a 和 b，卻忘了用暫存箱 temp，結果會印出什麼？",
      options: ["130 120", "120 130", "130 130", "120 120"],
      correct: 2,
      trace: ["初始：a = 120, b = 130", "執行 a = b：a 變成 130（原本的 120 已經被蓋掉消失！）", "執行 b = a：把 130 再存進 b → 印出 130 130！"],
      takeaway: "交換兩變數必先 `temp = a; a = b; b = temp`（或用 Python `a, b = b, a`）。"
    },

    /* --- Ch 3: 布林、真值表與條件 --- */
    {
      id: "r12", ch: 3, tag: "邏輯逆否命題",
      title: "從結果反推天氣條件",
      code: "# 學校場地切換規則：\n# 規則 1：如果是晴天 → 開放戶外球場\n# 規則 2：如果是下雨 → 改在室內體育館",
      question: "今天廣播宣布「改在室內體育館上課」。單憑這兩條規則，關於今天的天氣，最嚴謹的推論是？",
      options: ["一定是晴天", "一定是下雨", "一定是多雲", "除了晴天以外都有可能"],
      correct: 3,
      trace: ["若是晴天，依規則一定會開放戶外球場（矛盾，所以絕不是晴天！）", "下雨會改室內，但規則沒禁止「空汙紫爆／酷熱／陰天」時也改室內", "因此最嚴謹的邏輯結論是：除了晴天都有可能！"],
      takeaway: "「若 A 則 B」成立時，看到 B 發生不能反推一定是 A，但看到「非 B」一定能反推「非 A」！"
    },
    {
      id: "r13", ch: 3, tag: "布林真值表",
      title: "複合布林運算 and / or 判斷",
      code: "expr1 = (3 > 2) and (3 < 1)\nexpr2 = (3 > 2) or (3 < 1) or (4 > 8)\nprint(expr1, expr2)",
      question: "請問 expr1 與 expr2 的布林值分別是？",
      options: ["True True", "False True", "True False", "False False"],
      correct: 1,
      trace: ["3 > 2 是 True，3 < 1 是 False，4 > 8 是 False", "expr1 = True and False → and 須全真才真，故為 False", "expr2 = True or False or False → or 只要有一個真就是 True"],
      takeaway: "口訣：`and` 像嚴格考官（全過才過），`or` 像寬容隊長（有一人過就過）。"
    },
    {
      id: "r14", ch: 3, tag: "條件分支",
      title: "基礎 if / else 追蹤",
      code: "x = 5\nif x > 7:\n    y = 2\nelse:\n    y = 4\nprint(y)",
      question: "執行完上方程式碼後，y 的值是多少？",
      options: ["2", "4", "5", "7"],
      correct: 1,
      trace: ["x = 5", "檢查條件 x > 7 → 5 > 7 為 False", "跳過 if 區塊，執行 else 區塊 → y = 4"],
      takeaway: "if 與 else 是互斥岔路，永遠只會走其中一條。"
    },
    {
      id: "r15", ch: 3, tag: "條件順序陷阱",
      title: "先中先贏的折扣順序 Bug",
      code: "amt = 4000\nif amt >= 1000:\n    rate = 0.9\nelif amt >= 3000:\n    rate = 0.75\nelse:\n    rate = 1.0\nprint(rate)",
      question: "買了 4000 元的貴賓，在這段寫反順序的程式中會拿到幾折（rate）？",
      options: ["0.75", "0.9", "1.0", "程式會報錯"],
      correct: 1,
      trace: ["amt = 4000", "第一關判斷 4000 >= 1000 → True！", "立刻命中 rate = 0.9 並跳出整個 if/elif，根本不會檢查 >= 3000！"],
      takeaway: "if/elif 從上往下「先中先贏」，最嚴格的門檻一定要放最上面！"
    },
    {
      id: "r16", ch: 3, tag: "字典＋條件",
      title: "結合字典數值與條件判斷",
      code: 'data = {"a": 3, "b": 5, "c": 8}\nif data["a"] + data["b"] > 7:\n    result = data["c"]\nelse:\n    result = data["a"]\nprint(result)',
      question: "執行後，result 的值是多少？",
      options: ["3", "5", "8", "16"],
      correct: 2,
      trace: ['data["a"] 是 3，data["b"] 是 5', "3 + 5 = 8，檢查 8 > 7 → True！", '進入 if 區塊，result = data["c"] = 8'],
      takeaway: "先分別把每個字典取值算出來，再代入比較式，就絕不會看錯。"
    },

    /* --- Ch 4: 迴圈、break/continue 與雙重迴圈 --- */
    {
      id: "r17", ch: 4, tag: "迴圈乘法思維",
      title: "迴圈內重複動作總次數",
      code: 'for _ in range(3):\n    print("嗨")\n    print("嗨")',
      question: "每次執行會印出兩次 \"嗨\"，迴圈執行 3 次，總共會印出幾次 \"嗨\"？",
      options: ["2 次", "6 次", "3 次", "4 次"],
      correct: 1,
      trace: ["每 1 輪印出 2 次", "共跑 3 輪 → 2 × 3 = 6 次"],
      takeaway: "總動作次數 ＝ 單輪動作數 × 迴圈總輪數。"
    },
    {
      id: "r18", ch: 4, tag: "條件＋累計",
      title: "達標獎勵點數累計追蹤",
      code: "scores = [55, 80, 92, 59, 60]\nbonus = 0\nfor s in scores:\n    if s >= 60:\n        bonus += 2\nprint(bonus)",
      question: "逐一追蹤這段迴圈後，最後螢幕印出的 bonus 是多少？",
      options: ["3", "4", "6", "10"],
      correct: 2,
      trace: ["55 (<60 跳過)、80 (>=60，bonus=2)、92 (>=60，bonus=4)", "59 (<60 跳過)、60 (剛好 >=60 成立！bonus=6)", "共有 3 筆達標 × 每次 +2 → 最終 bonus = 6！"],
      takeaway: "追蹤 `for + if` 累計器時，除了看條件邊界（`>= 60` 包含 60），還要看清每次加幾（`+= 2`）！"
    },
    {
      id: "r19", ch: 4, tag: "多指令迴圈",
      title: "一輪印出兩種不同訊息",
      code: 'for _ in range(2):\n    print("哈囉")\n    print("哈囉")\n    print("再見")',
      question: "執行這段迴圈 2 次，總共會印出幾次 \"哈囉\" 與幾次 \"再見\"？",
      options: ["哈囉：4 次，再見：2 次", "哈囉：2 次，再見：2 次", "哈囉：4 次，再見：1 次", "哈囉：2 次，再見：1 次"],
      correct: 0,
      trace: ["第 1 輪：哈囉×2、再見×1", "第 2 輪：哈囉×2、再見×1", "總計：哈囉 4 次、再見 2 次"],
      takeaway: "有縮排在迴圈裡面的每一行，都會跟著重複執行！"
    },
    {
      id: "r20", ch: 4, tag: "range 累加",
      title: "經典 range(3) 含頭不含尾",
      code: "total = 0\nfor i in range(3):\n    total += i\nprint(total)",
      question: "執行完後，total 的值是多少？",
      options: ["0", "2", "3", "6"],
      correct: 2,
      trace: ["range(3) 產生 0, 1, 2（不含 3！）", "i=0 → total=0", "i=1 → total=1", "i=2 → total=1+2=3"],
      takeaway: "`range(3)` 是 0, 1, 2，絕對不包含 3！這是初學者最高頻考題。"
    },
    {
      id: "r21", ch: 4, tag: "條件篩選加總",
      title: "只加總大於 5 的元素",
      code: "numbers = [1, 3, 5, 7, 9]\ntotal = 0\nfor num in numbers:\n    if num > 5:\n        total += num\nprint(total)",
      question: "執行後，total 的值是多少？",
      options: ["16", "12", "25", "21"],
      correct: 0,
      trace: ["1, 3 皆不 > 5；注意 5 > 5 也是 False！", "num=7 → 7 > 5 為 True → total = 7", "num=9 → 9 > 5 為 True → total = 7 + 9 = 16"],
      takeaway: "看清楚是 `>` 還是 `>=`：`5 > 5` 是 False，不會被加進去！"
    },
    {
      id: "r22", ch: 4, tag: "break 必考陷阱",
      title: "遇到 i == 5 立刻 break 的 count 值",
      code: "count = 0\nfor i in range(10):\n    if i == 5:\n        break\n    count += 1\nprint(count)",
      question: "執行後，count 的值是多少？（小心！別直接猜 6 喔！）",
      options: ["4", "5", "6", "10"],
      correct: 1,
      trace: ["i=0 → count=1", "i=1 → count=2", "i=2 → count=3", "i=3 → count=4", "i=4 → count=5", "i=5 → 觸發 break 立刻跳出，count += 1 沒執行！最終為 5"],
      takeaway: "追蹤 `break` 要看它寫在 `count += 1` 前面還是後面！i = 0,1,2,3,4 共執行 5 次。"
    },
    {
      id: "r23", ch: 4, tag: "continue 對決",
      title: "把 break 換成 continue 後的 count 值",
      code: "count = 0\nfor i in range(10):\n    if i == 5:\n        continue\n    count += 1\nprint(count)",
      question: "同一段程式，把 break 改成 continue 後，count 會是多少？",
      options: ["9", "8", "10", "6"],
      correct: 0,
      trace: ["range(10) 共 10 個數字 (0..9)", "只有當 i == 5 時觸發 continue 跳過該輪 count += 1", "其餘 9 輪 (0,1,2,3,4,6,7,8,9) 都有加 1 → 最終為 9"],
      takeaway: "`break` 是直接下課離開教室，`continue` 只是請假跳過這一回合，下一輪照常跑！"
    },
    {
      id: "r24", ch: 4, tag: "雙重迴圈",
      title: "外層 3 輪 × 內層 2 輪",
      code: "result = 0\nfor i in range(3):\n    for j in range(2):\n        result += 1\nprint(result)",
      question: "執行完雙重迴圈後，result 的值是多少？",
      options: ["5", "6", "8", "9"],
      correct: 1,
      trace: ["外層 i=0：內層 j 跑 0, 1（+2 → result=2）", "外層 i=1：內層 j 跑 0, 1（+2 → result=4）", "外層 i=2：內層 j 跑 0, 1（+2 → result=6）"],
      takeaway: "雙重迴圈像教室 3 排 × 每排 2 個座位，總計執行次數是相乘（3 × 2 = 6），不是相加！"
    },

    /* --- Ch 5: 陣列、切片、二維矩陣與字典 --- */
    {
      id: "r25", ch: 5, tag: "0-based 索引",
      title: "Python 索引值為 3 的元素",
      code: "arr = [4, 8, 6, 1, 3]\nprint(arr[3])",
      question: "請問列表 `[4, 8, 6, 1, 3]` 中，索引值為 3 的元素是什麼？",
      options: ["4", "8", "6", "1"],
      correct: 3,
      trace: ["標上 Python 0-based 索引：0→4, 1→8, 2→6, 3→1, 4→3", "因此 arr[3] 是 1！（不是第 3 個 6 喔！）"],
      takeaway: "Python 索引從 0 開始數：索引 3 代表「第 4 個」元素。"
    },
    {
      id: "r26", ch: 5, tag: "字串切片 Slicing",
      title: "s[2:4] 含頭不含尾",
      code: 's = "bebras"\nprint(s[2:4])',
      question: "若 s = \"bebras\"，執行 `s[2:4]` 的結果是什麼？",
      options: ['"be"', '"bra"', '"eb"', '"br"'],
      correct: 3,
      trace: ["標出索引：0:b, 1:e, 2:b, 3:r, 4:a, 5:s", "s[2:4] 取索引 2 到 4-1（也就是索引 2 和 3）", "結果為 \"br\"！"],
      takeaway: "切片 `[起點:終點]` 永遠「含起點、不含終點」，長度剛好等於 `終點 - 起點`。"
    },
    {
      id: "r27", ch: 5, tag: "二維陣列座標",
      title: "讀取 arr[1][2] 的元素",
      code: "arr = [\n    [1, 2, 3],\n    [4, 5, 6],\n    [7, 8, 9]\n]\nprint(arr[1][2])",
      question: "請問這個二維陣列中，`arr[1][2]` 的值是多少？",
      options: ["2", "5", "6", "8"],
      correct: 2,
      trace: ["先看第一個中括號 [1]：取索引 1 那一列 → [4, 5, 6]", "再看第二個中括號 [2]：在 [4, 5, 6] 中取索引 2 → 6"],
      takeaway: "二維陣列口訣：`arr[先找第幾列][再找第幾欄]`，兩者都從 0 開始算！"
    },
    {
      id: "r28", ch: 5, tag: "二維掃描加總",
      title: "計算二維陣列中所有奇數的和",
      code: "matrix = [\n    [2, 5],\n    [3, 8],\n    [4, 7]\n]\ntotal = 0\nfor row in matrix:\n    for x in row:\n        if x % 2 == 1:\n            total += x\nprint(total)",
      question: "請問這個二維陣列中，所有「奇數」加起來的總和是多少？",
      options: ["8", "15", "22", "30"],
      correct: 1,
      trace: ["第 0 列 [2, 5] → 奇數有 5", "第 1 列 [3, 8] → 奇數有 3", "第 2 列 [4, 7] → 奇數有 7", "總和 = 5 + 3 + 7 = 15"],
      takeaway: "遇到二維陣列統計題，把所有元素逐列攤開檢查 `x % 2 == 1` 就萬無一失。"
    },
    {
      id: "r29", ch: 5, tag: "字典更新與比較",
      title: "字典分數即時更新後誰領先？",
      code: 'scores = {"Alice": 80, "Bob": 90}\nscores["Alice"] += 15\nscores["Bob"] -= 5\nprint(scores["Alice"] > scores["Bob"])',
      question: "經過兩次分數加減更新後，最後一行 `print(...)` 會印出什麼結果？",
      options: ["True", "False", "95", "85"],
      correct: 0,
      trace: ['scores["Alice"] 從 80 + 15 更新為 95', 'scores["Bob"] 從 90 - 5 更新為 85', "比較 95 > 85 → 結果為布林值 True！"],
      takeaway: "字典的值可以隨時透過 `dict[key] += ...` 原地修改，最後比較式回傳的是布林值 `True/False`。"
    },

    /* --- Ch 6: 除錯、排序與搜尋 --- */
    {
      id: "r30", ch: 6, tag: "遊戲引擎經典 Bug",
      title: "「-1 條命無限不死」除錯識讀",
      code: "lives = 1\nlives = lives - 2   # 同時踩陷阱又被怪打\nif lives == 0:\n    status = 'Game Over'\nelse:\n    status = 'Alive'\nprint(lives, status)",
      question: "執行這段有 Bug 的遊戲程式，會印出什麼？又該怎麼修？",
      options: [
        "0 Game Over（沒 Bug）",
        "-1 Alive（應把 == 0 改成 <= 0）",
        "-1 Game Over（已經正常結束）",
        "1 Alive（沒有扣到命）"
      ],
      correct: 1,
      trace: ["lives = 1 - 2 = -1", "檢查 -1 == 0 → False！", "走進 else → 印出 -1 Alive（主角變無限命不死身！）", "正解：將條件改為 `if lives <= 0:` 才能攔住所有歸零與負數！"],
      takeaway: "這是遊戲與金融系統最經典的邊界漏洞：判斷耗盡永遠用 `<= 0`，絕不只寫 `== 0`！"
    },

    /* --- Ch 7: 函式與演算法 --- */
    {
      id: "r31", ch: 7, tag: "函式呼叫追蹤",
      title: "奇偶判斷函式回傳值",
      code: 'def check_num(x):\n    if x % 2 == 0:\n        return "even"\n    else:\n        return "odd"\n\nresult = check_num(5)\nprint(result)',
      question: "呼叫 `check_num(5)` 之後，result 裡存的值是什麼？",
      options: ['"even"', '"odd"', "5", "None"],
      correct: 1,
      trace: ["把參數 x = 5 傳入 check_num", "計算 5 % 2 得餘數 1，1 == 0 為 False", '執行 else，return "odd" 傳回並存進 result'],
      takeaway: "把實參值代入函式參數 `x`，照常追蹤內部邏輯，碰到 `return` 就立刻把成品交回呼叫點！"
    },
    {
      id: "r32", ch: 7, tag: "函式＋切片＋搜尋",
      title: "字串切片函式與二分搜尋威力",
      code: 'def get_first_two_chars(s):\n    return s[:2]\n\nans = get_first_two_chars("bebras")\nprint(ans)',
      question: "這段函式執行完會印出什麼？（同場加映：用二分搜尋猜 1～100 最多只需幾次？）",
      options: ['"be"（二分搜尋最多 7 次）', '"br"（二分搜尋最多 10 次）', '"as"（二分搜尋最多 50 次）', '"eb"（二分搜尋最多 100 次）'],
      correct: 0,
      trace: ['s[:2] 從開頭切到索引 2 之前 → 索引 0(b) 與 1(e) → "be"', "二分搜尋每次切一半：100→50→25→12→6→3→1，2^7 = 128 >= 100，最多只要 7 次！"],
      takeaway: "函式封裝常用切片與演算法，讓複雜工作縮成一行乾淨呼叫。"
    }
  ];

  /* ===== 7 大真實 Bebras（國際運算思維挑戰賽）精選課堂討論＆學生解題題庫（全數經 Python 數學驗證！） ===== */
  const BEBRAS_PUZZLES = [
    {
      id: "b01", ch: 1, difficulty: "入門",
      ctConcept: "貪婪演算法與二進位分解",
      title: "Bebras 精選｜檸檬水派對（37 公升最少瓶數）",
      story: "珍妮在家製作了 37 公升檸檬水要帶去學校派對。手邊有容量分別為 1L、2L、4L、8L、16L、32L 的空瓶（每種皆有足夠數量）。規則：(1) 每個用到的瓶子都必須裝滿；(2) 使用的瓶子總數要越少越好！",
      svg: `<svg viewBox="0 0 420 120" style="width:100%;max-height:120px;">
        <rect x="6" y="6" width="408" height="108" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <text x="20" y="28" fill="#221f33" font-size="12" font-weight="800">目標：剛好裝滿 37 公升，瓶數最少！</text>
        <g font-family="Plus Jakarta Sans,sans-serif" font-weight="800" text-anchor="middle">
          <rect x="20" y="42" width="54" height="58" rx="10" fill="#fff" stroke="#d6cee5" stroke-width="1.8"/><text x="47" y="75" fill="#221f33" font-size="14">32L</text>
          <rect x="84" y="48" width="54" height="52" rx="10" fill="#fff" stroke="#d6cee5" stroke-width="1.8"/><text x="111" y="78" fill="#221f33" font-size="13">16L</text>
          <rect x="148" y="54" width="54" height="46" rx="10" fill="#fff" stroke="#d6cee5" stroke-width="1.8"/><text x="175" y="81" fill="#221f33" font-size="13">8L</text>
          <rect x="212" y="60" width="54" height="40" rx="10" fill="#fff" stroke="#d6cee5" stroke-width="1.8"/><text x="239" y="84" fill="#221f33" font-size="13">4L</text>
          <rect x="276" y="66" width="54" height="34" rx="10" fill="#fff" stroke="#d6cee5" stroke-width="1.8"/><text x="303" y="87" fill="#221f33" font-size="12">2L</text>
          <rect x="340" y="72" width="54" height="28" rx="10" fill="#fff" stroke="#d6cee5" stroke-width="1.8"/><text x="367" y="90" fill="#221f33" font-size="12">1L</text>
        </g>
      </svg>`,
      question: "珍妮最少需要拿幾個瓶子？分別是哪些容量？",
      options: [
        "3 個瓶子：32L + 4L + 1L",
        "4 個瓶子：16L + 16L + 4L + 1L",
        "4 個瓶子：32L + 2L + 2L + 1L",
        "5 個瓶子：16L + 8L + 8L + 4L + 1L"
      ],
      correct: 0,
      hint: "從「最大但不會裝超過 37L」的瓶子開始貪婪挑起：先拿 32L，還剩 37 - 32 = 5L，再挑最大不超過 5L 的！",
      discussion: [
        "觀察瓶子容量 1, 2, 4, 8, 16, 32 有什麼規律？（每次乘 2 → 電腦的二進位 2 的次方！）",
        "把有選到的瓶子寫 1、沒選到寫 0，37 剛好變成 `100101`——任何 1～63 公升都能用這 6 種瓶子「各最多 1 瓶」唯一湊出！"
      ],
      explain: "由大到小貪婪挑選：37 - 32 = 5；5 - 4 = 1；1 - 1 = 0 → 只需 3 瓶（32L + 4L + 1L）！這正是電腦用 0 與 1 表示所有整數的「二進位系統」原理。"
    },
    {
      id: "b02", ch: 2, difficulty: "入門",
      ctConcept: "平面座標系與曼哈頓距離中位數",
      title: "Bebras 精選｜三位朋友的最佳會面點",
      story: "腳踏車在 (1, 4)、滑板車在 (5, 1)、滑板在 (7, 7)。三人用「橫向步數 + 縱向步數」（曼哈頓距離 |x1-x2| + |y1-y2|）計算路程（例：滑板 (7,7) 到三角形 (4,4) 是 |7-4|+|7-4| = 6 格）。",
      svg: `<svg viewBox="0 0 420 128" style="width:100%;max-height:128px;">
        <rect x="6" y="6" width="408" height="116" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <g font-family="JetBrains Mono,monospace" font-size="11" font-weight="800">
          <rect x="20" y="20" width="166" height="88" rx="10" fill="#fff" stroke="#d6cee5"/>
          <text x="32" y="42" fill="#f45d48">腳踏車：(1, 4)</text>
          <text x="32" y="66" fill="#0284c7">滑板車：(5, 1)</text>
          <text x="32" y="90" fill="#7c3aed">滑  板：(7, 7)</text>
          <rect x="202" y="20" width="196" height="88" rx="10" fill="#f5f0ff" stroke="#7c3aed"/>
          <text x="214" y="40" fill="#221f33">候選會面點座標：</text>
          <text x="214" y="60" fill="#4e4a66">正方形(3,3)  三角形(4,4)</text>
          <text x="214" y="80" fill="#4e4a66">圓  形(5,4)  菱  形(5,5)</text>
          <text x="214" y="98" fill="#d97706">距離 = |x1-x2| + |y1-y2|</text>
        </g>
      </svg>`,
      question: "要讓三位朋友「總旅行格數」最短，應該選哪一個會面點？",
      options: [
        "正方形 (3, 3)",
        "三角形 (4, 4)",
        "圓形 (5, 4)",
        "菱形 (5, 5)"
      ],
      correct: 2,
      hint: "試試把 X 座標 (1, 5, 7) 排順序找正中間（中位數），再把 Y 座標 (1, 4, 7) 排順序找正中間！",
      discussion: [
        "比較四點總距離：正方形 3+4+8=15、三角形 3+4+6=13、圓形 4+3+5=12、菱形 5+4+4=13！",
        "為什麼「X 中位數 5、Y 中位數 4」組成的 (5, 4) 必然是曼哈頓距離最短點？如果叫 Python 寫迴圈掃描所有候選點，只要幾行？"
      ],
      explain: "圓形 (5, 4) 到三人距離分別是 4、3、5，總和 12 格為全局最短！資工裡稱為「L1 幾何中位數」——X 與 Y 各自取中位數即可一秒秒殺，不需暴力窮舉。"
    },
    {
      id: "b03", ch: 3, difficulty: "進階",
      ctConcept: "多重條件約束推理 × 迴文切片",
      title: "Bebras 精選｜海狸丹尼爾的 9 位數電子鎖",
      story: "金子箱的 9 位數密碼同時滿足 6 條條件：(1) 用到的數字是 2, 6, 7, 9；(2) 最大數 9 用最少次；(3) 最小數 2 用最多次；(4) 正向與反向讀完全相同（迴文）；(5) 相鄰兩位不可相同；(6) 最後一位是奇數。",
      svg: `<svg viewBox="0 0 420 110" style="width:100%;max-height:110px;">
        <rect x="6" y="6" width="408" height="98" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <text x="20" y="28" fill="#7c3aed" font-size="11.5" font-weight="800">9 位數迴文結構：a - b - c - d - [中心 e] - d - c - b - a</text>
        <g transform="translate(22,42)" font-family="JetBrains Mono,monospace" font-size="15" font-weight="900" text-anchor="middle">
          <rect x="0" y="0" width="36" height="44" rx="8" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/><text x="18" y="28" fill="#f45d48">a</text>
          <rect x="42" y="0" width="36" height="44" rx="8" fill="#e8f6fe" stroke="#0284c7"/><text x="60" y="28" fill="#0284c7">b</text>
          <rect x="84" y="0" width="36" height="44" rx="8" fill="#fff" stroke="#d6cee5"/><text x="102" y="28" fill="#221f33">c</text>
          <rect x="126" y="0" width="36" height="44" rx="8" fill="#e8f6fe" stroke="#0284c7"/><text x="144" y="28" fill="#0284c7">d</text>
          <rect x="168" y="0" width="38" height="44" rx="8" fill="#fef5e1" stroke="#d97706" stroke-width="2"/><text x="187" y="28" fill="#d97706">e</text>
          <rect x="212" y="0" width="36" height="44" rx="8" fill="#e8f6fe" stroke="#0284c7"/><text x="230" y="28" fill="#0284c7">d</text>
          <rect x="254" y="0" width="36" height="44" rx="8" fill="#fff" stroke="#d6cee5"/><text x="272" y="28" fill="#221f33">c</text>
          <rect x="296" y="0" width="36" height="44" rx="8" fill="#e8f6fe" stroke="#0284c7"/><text x="314" y="28" fill="#0284c7">b</text>
          <rect x="338" y="0" width="36" height="44" rx="8" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/><text x="356" y="28" fill="#f45d48">a</text>
        </g>
      </svg>`,
      question: "結合這 6 條條件，唯一正確的 9 位數電子鎖密碼是什麼？",
      options: ["726292627", "926272629", "722696227", "762292267"],
      correct: 0,
      hint: "9 位迴文只有正中間 e 會出現 1 次，其餘數字都成對出現（至少 2 次）！所以出現最少的 9 必在正中間，最後一位奇數就只能是 7！",
      discussion: [
        "為什麼 C 和 D 違反了第 5 條條件？（有相鄰重複的 `22`！）",
        "如何用 Python 的切片 `s == s[::-1]`、集合 `set(s)` 與迴圈一次驗證這 6 條規則？"
      ],
      explain: "9 最少→正中 e=9（1次）；尾數奇數→頭尾 a=7（2次）；剩 6 格要放 2（最多→4次）與 6（2次），且不能相鄰，所以 b=2, c=6, d=2 → 唯一解為 726292627！"
    },
    {
      id: "b04", ch: 4, difficulty: "進階",
      ctConcept: "程式碼逐行追蹤與無窮迴圈",
      title: "Bebras 精選｜醫學樣本搖晃機（超強陷阱題！）",
      story: "實驗室設備依序逐行執行右側 9 行程式，碰到「跳轉到步驟 X」會立刻跳過去執行。請用你的眼睛當電腦，一步步追蹤這台機器最後到底搖了幾次樣本！",
      svg: `<svg viewBox="0 0 420 132" style="width:100%;max-height:132px;">
        <rect x="6" y="4" width="408" height="124" rx="14" fill="#201e30"/>
        <g font-family="JetBrains Mono,monospace" font-size="11.2" fill="#f7f4ff">
          <text x="18" y="24"><tspan fill="#8c88ab">1.</tspan> 將 A 設為 0</text>
          <text x="18" y="42"><tspan fill="#ffd57e">2.</tspan> 對 A 加 1</text>
          <text x="18" y="60"><tspan fill="#ff9ec7">3.</tspan> 跳轉到步驟 6</text>
          <text x="18" y="78"><tspan fill="#8c88ab">4.</tspan> 如果 A == 6，跳轉到步驟 8</text>
          <text x="18" y="96"><tspan fill="#8c88ab">5.</tspan> 將 A 設為 0</text>
          <text x="228" y="24"><tspan fill="#ffd57e">6.</tspan> 對 A 加 1</text>
          <text x="228" y="42"><tspan fill="#ff9ec7">7.</tspan> 跳轉到步驟 2</text>
          <text x="228" y="60"><tspan fill="#7de8d0">8.</tspan> 搖晃樣本 A 次</text>
          <text x="228" y="78"><tspan fill="#7de8d0">9.</tspan> 結束</text>
          <rect x="224" y="92" width="174" height="24" rx="6" fill="rgba(255,158,199,0.18)"/>
          <text x="234" y="108" fill="#ffd57e" font-size="10.5">追蹤路徑：1 → 2 → 3 → 6 → 7 → ?</text>
        </g>
      </svg>`,
      question: "啟動這台設備後，下列哪一個敘述是完全正確的？",
      options: [
        "(A) 樣本將「完全不會」被搖晃（0 次！）",
        "(B) 樣本將被搖晃 1 次",
        "(C) 樣本將被搖晃 6 次",
        "(D) 設備會永無止境地一直搖晃樣本"
      ],
      correct: 0,
      hint: "超級陷阱！別只看到「無窮迴圈」就選 D！請看清楚「搖晃樣本」寫在第幾行——程式有沒有機會走到第 8 行？",
      discussion: [
        "追蹤步驟：1 → 2(A=1) → 3(跳6) → 6(A=2) → 7(跳2) → 2(A=3) → 3(跳6)... 第 4、5、8、9 行全成了「永遠走不到的死碼（Dead Code）」！",
        "這呼應高德納演算法五大特性裡的哪一項？（違反「有限性」！）而且真實軟體如果卡在無窮迴圈，畫面就會整個當掉凍結！"
      ],
      explain: "正確答案是 (A)！程式陷入 2→3→6→7→2 的無窮迴圈，只在記憶體裡瘋狂幫 A 加 1，永遠走不到第 8 行「搖晃樣本 A 次」，因此樣本一次也不會被搖晃！"
    },
    {
      id: "b05", ch: 5, difficulty: "挑戰",
      ctConcept: "二維陣列網格與動態規劃 DP",
      title: "Bebras 精選｜糖果收集機器人（5×5 最佳路徑）",
      story: "機器人從左下角 (S) 出發，要走到右上角 (F)，每一步「只能往右走 1 格，或往上走 1 格」。每格數字代表裡面的糖果數，目標是收集到全圖最多的糖果！",
      svg: `<svg viewBox="0 0 420 132" style="width:100%;max-height:132px;">
        <rect x="6" y="4" width="408" height="124" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <g transform="translate(22,12)" font-family="JetBrains Mono,monospace" font-size="11.5" font-weight="800" text-anchor="middle">
          <rect x="0" y="0" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="19" y="14">2</text>
          <rect x="40" y="0" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="59" y="14">0</text>
          <rect x="80" y="0" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="99" y="14">1</text>
          <rect x="120" y="0" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="139" y="14">1</text>
          <rect x="160" y="0" width="38" height="20" rx="4" fill="#e6f9f1" stroke="#059669" stroke-width="2"/><text x="179" y="14" fill="#059669">F</text>
          <rect x="0" y="22" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="19" y="36">1</text>
          <rect x="40" y="22" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="59" y="36">2</text>
          <rect x="80" y="22" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="99" y="36">0</text>
          <rect x="120" y="22" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="139" y="36">2</text>
          <rect x="160" y="22" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="179" y="36">3</text>
          <rect x="0" y="44" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="19" y="58">2</text>
          <rect x="40" y="44" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="59" y="58">2</text>
          <rect x="80" y="44" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="99" y="58">0</text>
          <rect x="120" y="44" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="139" y="58">2</text>
          <rect x="160" y="44" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="179" y="58">1</text>
          <rect x="0" y="66" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="19" y="80">3</text>
          <rect x="40" y="66" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="59" y="80">1</text>
          <rect x="80" y="66" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="99" y="80">0</text>
          <rect x="120" y="66" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="139" y="80">2</text>
          <rect x="160" y="66" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="179" y="80">0</text>
          <rect x="0" y="88" width="38" height="20" rx="4" fill="#fff0ed" stroke="#f45d48" stroke-width="2"/><text x="19" y="102" fill="#f45d48">S</text>
          <rect x="40" y="88" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="59" y="102">0</text>
          <rect x="80" y="88" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="99" y="102">1</text>
          <rect x="120" y="88" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="139" y="102">3</text>
          <rect x="160" y="88" width="38" height="20" rx="4" fill="#fff" stroke="#d6cee5"/><text x="179" y="102">0</text>
        </g>
        <text x="234" y="38" fill="#221f33" font-size="11.5" font-weight="800">規則：只能往右 (→) 或往上 (↑)</text>
        <text x="234" y="62" fill="#4e4a66" font-size="11">思考挑戰：</text>
        <text x="234" y="82" fill="#7c3aed" font-size="11" font-weight="800">試試不同轉彎路徑，找出最高總數！</text>
        <text x="234" y="104" fill="#4e4a66" font-size="11">起點 S 與終點 F 不含糖果</text>
      </svg>`,
      question: "請問這個機器人從左下角 S 走到右上角 F，最多總共可以收集到幾顆糖果？",
      options: ["11 顆", "13 顆", "14 顆", "16 顆"],
      correct: 2,
      hint: "走下面路線 `1+3+2+2+2+3 = 13` 顆；試試先往上拿 `3+2` 再往右轉彎看看能不能破 13！",
      discussion: [
        "比較兩條熱門路：下方走法共 13 顆；先往上拿 3→2→右2→上2→右0→右2→右3→上F = **14 顆**！",
        "為什麼不能只看眼前哪格糖果多就走哪格（貪婪失敗），而要用二維表格從起點一格格算「動態規劃 DP」？"
      ],
      explain: "最佳路徑為 S → 上(3) → 上(2) → 右(2) → 上(2) → 右(0) → 右(2) → 右(3) → 上(F)，總計 3+2+2+2+0+2+3 = 14 顆！用二維陣列存每格最高累積分，就能用雙重迴圈秒解任何尺寸的迷宮。"
    },
    {
      id: "b06", ch: 6, difficulty: "進階",
      ctConcept: "排序＋貪婪裝箱最佳化",
      title: "Bebras 精選｜海狸搭兩部 30 公斤電梯",
      story: "共有 9 隻海狸排隊等兩部電梯，體重已經由輕到重排好：`[2, 3, 5, 8, 9, 9, 12, 12, 22]` 公斤。每部電梯最高限重 30 公斤，請問最多可以同時讓幾隻海狸搭上這兩部電梯？",
      svg: `<svg viewBox="0 0 420 112" style="width:100%;max-height:112px;">
        <rect x="6" y="6" width="408" height="100" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <text x="20" y="28" fill="#221f33" font-size="11.5" font-weight="800">已排序海狸體重 (kg)：[ 2, 3, 5, 8, 9, 9, 12, 12, 22 ]</text>
        <rect x="20" y="42" width="180" height="50" rx="10" fill="#e8f6fe" stroke="#0284c7" stroke-width="2"/>
        <text x="110" y="62" text-anchor="middle" fill="#0284c7" font-size="12" font-weight="800">電梯 1（限重 30 kg）</text>
        <text x="110" y="80" text-anchor="middle" fill="#4e4a66" font-size="11">可放進來的總重 ≤ 30 kg</text>
        <rect x="220" y="42" width="180" height="50" rx="10" fill="#e6f9f1" stroke="#059669" stroke-width="2"/>
        <text x="310" y="62" text-anchor="middle" fill="#059669" font-size="12" font-weight="800">電梯 2（限重 30 kg）</text>
        <text x="310" y="80" text-anchor="middle" fill="#4e4a66" font-size="11">怎麼分組能載進最多隻？</text>
      </svg>`,
      question: "同時最多可以讓幾隻海狸搭進這兩部限重各 30 公斤的電梯？",
      options: ["6 隻海狸", "7 隻海狸", "8 隻海狸", "9 隻海狸"],
      correct: 2,
      hint: "想要塞最多「隻」，當然要優先挑「最輕」的海狸！先算前 8 隻總重：`2+3+5+8+9+9+12+12` 剛好是多少？",
      discussion: [
        "把海狸由輕到重排序後，前 8 隻總重正好是 60 kg（不可能塞進第 9 隻 22kg，因為總限重只有 60kg！）。",
        "驗證分組：電梯 1 放 `12 + 9 + 9 = 30 kg`（3 隻），電梯 2 放 `12 + 8 + 5 + 3 + 2 = 30 kg`（5 隻）→ 滿載 8 隻！"
      ],
      explain: "先「排序」再由輕到重累積，是極強的演算法策略：前 8 隻總重 60kg，且能完美拆成 (12, 9, 9) 與 (12, 8, 5, 3, 2) 兩組各 30kg，因此最多 8 隻同時搭電梯！"
    },
    {
      id: "b07", ch: 6, difficulty: "挑戰",
      ctConcept: "狀態翻轉與二進位計數器",
      title: "Bebras 精選｜最後離開學校（五扇門的二進位秘密）",
      story: "走廊有 5 扇門，一開始全關著。座號 1～35 號依序走過走廊：碰到「開著的門」就關上並往下一扇走；碰到「關著的門」就打開並進教室（把門留開）。若有人一走進走廊發現「5 扇門全開」，全關完就能直接回家喝茶！",
      svg: `<svg viewBox="0 0 420 116" style="width:100%;max-height:116px;">
        <rect x="6" y="6" width="408" height="104" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <g font-family="JetBrains Mono,monospace" font-size="11" font-weight="800">
          <text x="20" y="28" fill="#221f33">1號走完：[開, 關, 關, 關, 關] → 10000（反過來看 = 00001 = 1）</text>
          <text x="20" y="48" fill="#0284c7">2號走完：[關, 開, 關, 關, 關] → 01000（反過來看 = 00010 = 2）</text>
          <text x="20" y="68" fill="#7c3aed">3號走完：[開, 開, 關, 關, 關] → 11000（反過來看 = 00011 = 3）</text>
          <text x="20" y="88" fill="#f45d48">?號走完：[開, 開, 開, 開, 開] → 11111（想一想：這對應哪個數字？）</text>
        </g>
      </svg>`,
      question: "請問「幾號學生」走進走廊時會發現 5 扇門全開，成為第一位回家喝茶的獲勝者？",
      options: ["第 16 號學生", "第 31 號學生", "第 32 號學生", "第 35 號學生"],
      correct: 2,
      hint: "小心差 1（Off-by-one）陷阱！第 31 號學生進教室「之後」，5 扇門才剛好全部變成開著的（11111），所以看到全開的是下一位！",
      discussion: [
        "這 5 扇門其實就是一台「5 位元二進位加法器」：遇開關門往右走就是「滿 2 進位」，遇關開門停下就是「+1」！",
        "如果走廊從 5 扇門變成 10 扇門，第幾號學生會回家？（$2^{10} = 1024$ 號！）我們還能直接寫 10 行 Python 迴圈模擬驗證！"
      ],
      explain: "每位同學進教室都會讓五扇門代表的二進位數加 1。當第 31 號同學進去後，五扇門狀態成為 11111（即 1+2+4+8+16 = 31）；因此「第 32 號」同學一走進走廊，就會看到 5 扇門全開並直接回家喝茶！"
    },
    {
      id: "b08", ch: 3, difficulty: "進階",
      ctConcept: "條件搶佔規則 × 排程佇列模擬",
      title: "Bebras 精選｜機器人任務排程（誰先誰後？）",
      story: "海狸的任務機器人每小時只能做 1 件工作，每小時結束時依 2 條條件決定下一小時要做誰：① 若剛好收到「新任務」，立刻改做新任務；② 否則挑「等最久沒被輪到」的未完成任務繼續做！今天收到 4 項任務：T1（5h，8:00到）、T2（3h，11:00到）、T3（5h，14:00到）、T4（2h，17:00到）。",
      svg: `<svg viewBox="0 0 420 124" style="width:100%;max-height:124px;">
        <rect x="6" y="6" width="408" height="112" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <g font-family="JetBrains Mono,monospace" font-size="11.5" font-weight="800">
          <text x="18" y="28" fill="#7c3aed">規則 if 新任務剛抵達 → 立刻先做新任務（搶佔）</text>
          <text x="18" y="46" fill="#0284c7">規則 else → 挑「等待最久」的未完成任務輪流做</text>
          <rect x="18" y="58" width="90" height="46" rx="10" fill="#fff1ee" stroke="#f45d48"/><text x="63" y="77" text-anchor="middle" fill="#c2410c">T1 · 5小時</text><text x="63" y="95" text-anchor="middle" fill="#6b647d">08:00 抵達</text>
          <rect x="116" y="58" width="90" height="46" rx="10" fill="#e0f2fe" stroke="#0284c7"/><text x="161" y="77" text-anchor="middle" fill="#0369a1">T2 · 3小時</text><text x="161" y="95" text-anchor="middle" fill="#6b647d">11:00 抵達</text>
          <rect x="214" y="58" width="90" height="46" rx="10" fill="#ede9fe" stroke="#7c3aed"/><text x="259" y="77" text-anchor="middle" fill="#6d28d9">T3 · 5小時</text><text x="259" y="95" text-anchor="middle" fill="#6b647d">14:00 抵達</text>
          <rect x="312" y="58" width="90" height="46" rx="10" fill="#ecfdf5" stroke="#059669"/><text x="357" y="77" text-anchor="middle" fill="#047857">T4 · 2小時</text><text x="357" y="95" text-anchor="middle" fill="#6b647d">17:00 抵達</text>
        </g>
      </svg>`,
      question: "按照這兩條 if / else 排程規則逐小時追蹤，機器人會在幾點整完成「任務 4（T4）」？",
      options: ["19:00", "20:00", "21:00", "23:00"],
      correct: 1,
      hint: "T4 在 17:00 抵達會先做第 1 小時（17:00–18:00），但 18:00 時沒有新任務——這時候誰等得比 T4 更久？",
      discussion: [
        "17:00 做完 1 小時 T4 後，18:00 要回頭輪到從 15:00 就一直在等的 T3 做 1 小時，19:00 才回來把 T4 第 2 小時做完 → 20:00 完工！",
        "這正是電腦作業系統（CPU Scheduling）與 AI Agent 多任務排程的真實條件設計：規則寫得稍微不同，完成順序就會天差地遠！"
      ],
      explain: "追蹤各小時：8–11點做T1(剩2h)→11點T2(剩2h)→12點T1(剩1h)→13點T2(剩1h)→14點T3(剩4h)→15點T1完工(16:00)→16點T2完工(17:00)→17點T4抵達先做(剩1h)→18點T3等最久先做(剩3h)→19點輪回T4完工！因此 T4 在 20:00 完成。"
    },
    {
      id: "b09", ch: 4, difficulty: "入門",
      ctConcept: "圖論著色與條件約束（相鄰不可同色）",
      title: "Bebras 精選｜海狸島地圖最少需要幾種顏色？",
      story: "海狸要替 6 個相鄰區域（A～F）上色，規定：(1) 任何「有線相連（相鄰）」的兩個區域不可塗同色；(2) 使用的顏色總數越少越好！下圖中每個圓代表一個區域，連線代表彼此相鄰。",
      svg: `<svg viewBox="0 0 420 134" style="width:100%;max-height:134px;">
        <rect x="6" y="6" width="408" height="122" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <g stroke="#8b7aa8" stroke-width="2.2">
          <line x1="150" y1="30" x2="90" y2="96"/>
          <line x1="150" y1="30" x2="210" y2="96"/>
          <line x1="150" y1="30" x2="150" y2="74"/>
          <line x1="90" y1="96" x2="210" y2="96"/>
          <line x1="90" y1="96" x2="150" y2="74"/>
          <line x1="210" y1="96" x2="150" y2="74"/>
          <line x1="90" y1="96" x2="290" y2="42"/>
          <line x1="150" y1="74" x2="290" y2="42"/>
          <line x1="210" y1="96" x2="345" y2="96"/>
          <line x1="150" y1="74" x2="345" y2="96"/>
        </g>
        <g font-family="Plus Jakarta Sans,sans-serif" font-size="13" font-weight="900" text-anchor="middle">
          <circle cx="150" cy="30" r="15" fill="#ffffff" stroke="#7c3aed" stroke-width="2.2"/><text x="150" y="35" fill="#221f33">A</text>
          <circle cx="90" cy="96" r="15" fill="#ffffff" stroke="#7c3aed" stroke-width="2.2"/><text x="90" y="101" fill="#221f33">B</text>
          <circle cx="210" cy="96" r="15" fill="#ffffff" stroke="#7c3aed" stroke-width="2.2"/><text x="210" y="101" fill="#221f33">C</text>
          <circle cx="150" cy="74" r="15" fill="#ffffff" stroke="#f45d48" stroke-width="2.2"/><text x="150" y="79" fill="#221f33">D</text>
          <circle cx="290" cy="42" r="15" fill="#ffffff" stroke="#0284c7" stroke-width="2.2"/><text x="290" y="47" fill="#221f33">E</text>
          <circle cx="345" cy="96" r="15" fill="#ffffff" stroke="#0284c7" stroke-width="2.2"/><text x="345" y="101" fill="#221f33">F</text>
        </g>
      </svg>`,
      question: "在「相鄰不可同色」的約束下，整張 6 區海狸島地圖最少需要幾種顏色才能全部塗完？",
      options: ["2 種顏色", "3 種顏色", "4 種顏色", "5 種顏色"],
      correct: 2,
      hint: "先盯緊左邊的 A、B、C、D 四個圓：你看看它們之間是不是「任兩個都有線連在一起」？",
      discussion: [
        "A、B、C、D 兩兩全部相連（完全圖 K4），因此光這四區就絕不可能只用 3 種顏色，至少需要 4 種！",
        "那 E 和 F 需要第 5 種嗎？不需要！E 只鄰 B 和 D、F 只鄰 C 和 D，所以 E 跟 F 都可以直接重複使用跟 A 一樣的顏色！電腦排「不撞堂課表」與「基地台頻道分配」全都在解這道著色問題！"
      ],
      explain: "左半部的 A、B、C、D 彼此兩兩相連，必須各自不同色（共 4 色）；右邊的 E 只連 B、D，F 只連 C、D，兩者都可安心重複使用 A 的顏色。因此整張圖最少只要 4 種顏色！"
    },
    {
      id: "b10", ch: 5, difficulty: "入門",
      ctConcept: "雙列表同步索引遍歷（path_a[i] == path_b[i]）",
      title: "Bebras 精選｜公園散步：兩個家族相遇了幾次？",
      story: "星期天朗家族與莫恩家族「同時出發」在公園散步，每走 1 步（從一棵樹走到下一棵樹）花費時間完全相同。下表紀錄了兩隊在第 0 步到第 7 步所在的樹名清單（list）。",
      svg: `<svg viewBox="0 0 420 120" style="width:100%;max-height:120px;">
        <rect x="6" y="6" width="408" height="108" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <g font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">
          <text x="18" y="32" fill="#6b647d">索引 i  :   0    1    2    3    4    5    6    7</text>
          <text x="18" y="60" fill="#7c3aed">朗家族  :  [A,   B,   D,   E,   C,   D,   F,   E]</text>
          <text x="18" y="88" fill="#0284c7">莫恩家族:  [F,   D,   B,   E,   F,   D,   C,   E]</text>
          <text x="18" y="106" fill="#c2410c" font-size="10.5">提示：必須在「同一個時間索引 i」走到「同一棵樹」才算相遇喔！</text>
        </g>
      </svg>`,
      question: "請問這兩個家族在散步過程中，總共在樹下「同時相遇」了幾次？",
      options: ["2 次", "3 次", "4 次", "5 次"],
      correct: 1,
      hint: "小心別把「不同時間經過同一棵樹」（例如 B 或 C）算進去！用眼睛對齊上下同一欄索引 i 比對看看！",
      discussion: [
        "對齊同一欄索引 i 檢查：i=0(A≠F)、i=1(B≠D)、i=2(D≠B)、i=3(E==E 遇見!)、i=4(C≠F)、i=5(D==D 遇見!)、i=6(F≠C)、i=7(E==E 遇見!) → 共 3 次！",
        "用 Python 寫只要一行：`sum(1 for i in range(len(a)) if a[i] == b[i])`——這就是列表索引同步掃描的威力！"
      ],
      explain: "只有在相同時間步數（相同 list 索引）位於同一地點才算相遇：索引 3（都在 E）、索引 5（都在 D）、索引 7（都在 E），總共相遇 3 次！"
    },
    {
      id: "b11", ch: 6, difficulty: "挑戰",
      ctConcept: "排序 ＋ 貪婪最小生成樹（Kruskal MST）",
      title: "Bebras 精選｜七座城市最低成本光纖網路架設",
      story: "網路公司要替 7 座城市（A～G）鋪設光纖，讓任兩座城市都能互相傳訊息（全部連通即可，不一定要直連！）。每條線上的數字代表鋪設費用（萬元）。請問連通全部 7 座城市的「最低總成本」是多少？",
      svg: `<svg viewBox="0 0 420 144" style="width:100%;max-height:144px;">
        <rect x="6" y="6" width="408" height="132" rx="14" fill="#fffaf4" stroke="#d8cbe8" stroke-width="1.5"/>
        <g stroke="#9b8bb4" stroke-width="2">
          <line x1="56" y1="72" x2="128" y2="30"/><line x1="56" y1="72" x2="146" y2="76"/><line x1="56" y1="72" x2="132" y2="118"/>
          <line x1="128" y1="30" x2="146" y2="76"/><line x1="128" y1="30" x2="246" y2="30"/>
          <line x1="146" y1="76" x2="132" y2="118"/><line x1="146" y1="76" x2="246" y2="30"/><line x1="146" y1="76" x2="262" y2="86"/>
          <line x1="132" y1="118" x2="262" y2="86"/><line x1="132" y1="118" x2="360" y2="108"/>
          <line x1="246" y1="30" x2="262" y2="86"/><line x1="246" y1="30" x2="360" y2="108"/>
          <line x1="262" y1="86" x2="360" y2="108"/>
        </g>
        <g font-family="JetBrains Mono,monospace" font-size="11" font-weight="900" fill="#c2410c" text-anchor="middle">
          <text x="86" y="46">4</text><text x="102" y="69">7</text><text x="88" y="103">6</text>
          <text x="148" y="52">3</text><text x="188" y="24">8</text>
          <text x="128" y="99">2</text><text x="196" y="48">5</text><text x="206" y="76">9</text>
          <text x="202" y="109">4</text><text x="248" y="124">10</text>
          <text x="264" y="58">3</text><text x="316" y="64">6</text><text x="314" y="106">2</text>
        </g>
        <g font-family="Plus Jakarta Sans,sans-serif" font-size="12" font-weight="900" text-anchor="middle">
          <circle cx="56" cy="72" r="13" fill="#fff" stroke="#7c3aed" stroke-width="2"/><text x="56" y="76" fill="#221f33">A</text>
          <circle cx="128" cy="30" r="13" fill="#fff" stroke="#7c3aed" stroke-width="2"/><text x="128" y="34" fill="#221f33">B</text>
          <circle cx="146" cy="76" r="13" fill="#fff" stroke="#7c3aed" stroke-width="2"/><text x="146" y="80" fill="#221f33">C</text>
          <circle cx="132" cy="118" r="13" fill="#fff" stroke="#7c3aed" stroke-width="2"/><text x="132" y="122" fill="#221f33">D</text>
          <circle cx="246" cy="30" r="13" fill="#fff" stroke="#0284c7" stroke-width="2"/><text x="246" y="34" fill="#221f33">E</text>
          <circle cx="262" cy="86" r="13" fill="#fff" stroke="#0284c7" stroke-width="2"/><text x="262" y="90" fill="#221f33">F</text>
          <circle cx="360" cy="108" r="13" fill="#fff" stroke="#059669" stroke-width="2"/><text x="360" y="112" fill="#221f33">G</text>
        </g>
      </svg>`,
      question: "連通全部 7 座城市（只需挑 6 條不形成迴圈的線），最低總成本是多少萬元？",
      options: ["16 萬元", "18 萬元", "20 萬元", "22 萬元"],
      correct: 1,
      hint: "先用「排序」把 13 條線由便宜到貴排隊，從最便宜的 2、2、3、3、4、4 依序挑——只要不會圍成封閉迴圈就收下！",
      discussion: [
        "由便宜到貴挑 6 條：C–D(2) + F–G(2) + B–C(3) + E–F(3) + A–B(4) + D–F(4) = 18 萬元！7 座城市全部打通且零迴圈！",
        "這就是經典的「克魯斯卡爾最小生成樹（Kruskal MST）」演算法——把本課學的「排序」結合「貪婪策略」，瞬間解決電信佈線、電力網與物流路線最佳化！"
      ],
      explain: "將所有連線依費用排序後，貪婪挑選不形成迴圈的最便宜 6 條線：C-D(2)、F-G(2)、B-C(3)、E-F(3)、A-B(4)、D-F(4)，總成本 = 2+2+3+3+4+4 = 18 萬元！"
    }
  ];

  /* ===== 6 組講師投影專用「逐行程式碼識讀互動追蹤器（Live Trace Walkthroughs）」 ===== */
  const TRACE_WALKTHROUGHS = {
    ch2_swap: {
      title: "逐行追蹤：變數覆蓋、hp 更新與 temp 交換",
      lines: [
        "hp = 3",
        "hp = hp - 1",
        "first_h = 172",
        "second_h = 160",
        "temp = first_h",
        "first_h = second_h",
        "second_h = temp"
      ],
      steps: [
        { line: 0, vars: { hp: 3 }, note: "開一個名為 hp 的箱子，設值為 3。" },
        { line: 1, vars: { hp: 2 }, note: "先算右邊 3 - 1 = 2，再覆蓋回左邊的 hp！" },
        { line: 2, vars: { hp: 2, first_h: 172 }, note: "用清楚的 Clean Code 命名存第一位身高 172。" },
        { line: 3, vars: { hp: 2, first_h: 172, second_h: 160 }, note: "存第二位身高 160。" },
        { line: 4, vars: { hp: 2, first_h: 172, second_h: 160, temp: 172 }, note: "關鍵步驟！先備份 172 進暫存箱 temp，免得等下被覆蓋！" },
        { line: 5, vars: { hp: 2, first_h: 160, second_h: 160, temp: 172 }, note: "把 second_h(160) 放進 first_h，此時兩邊都是 160，還好有 temp！" },
        { line: 6, vars: { hp: 2, first_h: 160, second_h: 172, temp: 172 }, note: "從 temp 取出 172 放進 second_h → 完美交換完成！" }
      ]
    },
    ch3_branch: {
      title: "逐行追蹤：字典取值 ＋ if/else 條件分流",
      lines: [
        'data = {"a": 3, "b": 5, "c": 8}',
        'total = data["a"] + data["b"]',
        "if total > 7:",
        '    result = data["c"]',
        "else:",
        '    result = data["a"]',
        "print(result)"
      ],
      steps: [
        { line: 0, vars: { data: "{a:3, b:5, c:8}" }, note: "建立包含三個鍵值對的字典 data。" },
        { line: 1, vars: { data: "{a:3, b:5, c:8}", total: 8 }, note: '取出 data["a"](3) + data["b"](5) = 8。' },
        { line: 2, vars: { total: 8, "total > 7": "True" }, note: "判斷 8 > 7 → 結果為 True，準備進入 if 區塊！" },
        { line: 3, vars: { total: 8, result: 8 }, note: '執行縮排內容：取出 data["c"](8) 存入 result，並直接跳過 else！' },
        { line: 6, vars: { result: 8, stdout: "8" }, note: "印出最終結果 8（第 5–6 行完全不會執行）。" }
      ]
    },
    ch4_break: {
      title: "必考追蹤：break 跳出迴圈 vs 累計器 count",
      lines: [
        "count = 0",
        "for i in range(6):",
        "    if i == 3:",
        "        break",
        "    count += 1",
        "print(count)"
      ],
      steps: [
        { line: 0, vars: { count: 0 }, note: "初始化計數器 count = 0。" },
        { line: 1, vars: { i: 0, count: 0 }, note: "第 1 輪：i = 0。檢查 i == 3 為 False。" },
        { line: 4, vars: { i: 0, count: 1 }, note: "沒觸發 break → count 加 1 變成 1。" },
        { line: 4, vars: { i: 1, count: 2 }, note: "第 2 輪 i = 1（False）→ count 變成 2。" },
        { line: 4, vars: { i: 2, count: 3 }, note: "第 3 輪 i = 2（False）→ count 變成 3。" },
        { line: 2, vars: { i: 3, count: 3, "i == 3": "True" }, note: "第 4 輪 i = 3 → 命中條件！" },
        { line: 3, vars: { i: 3, count: 3, action: "BREAK!" }, note: "立刻中斷跳出迴圈！第 5 行 count += 1 本輪不會執行！" },
        { line: 5, vars: { count: 3, stdout: "3" }, note: "迴圈結束，印出 count = 3（如果把 break 換成 continue 則會變 5！）。" }
      ]
    },
    ch5_2d: {
      title: "逐行追蹤：二維陣列 matrix[r][c] 找奇數和",
      lines: [
        "matrix = [[2, 5], [3, 8], [4, 7]]",
        "total = 0",
        "for row in matrix:",
        "    for x in row:",
        "        if x % 2 == 1:",
        "            total += x"
      ],
      steps: [
        { line: 0, vars: { rows: 3, total: 0 }, note: "建立 3×2 二維陣列，準備逐列掃描。" },
        { line: 3, vars: { row: "[2, 5]", x: 2, "odd?": "False", total: 0 }, note: "第 0 列第 0 欄：2 是偶數，跳過。" },
        { line: 5, vars: { row: "[2, 5]", x: 5, "odd?": "True", total: 5 }, note: "第 0 列第 1 欄：5 是奇數！total 變 5。" },
        { line: 5, vars: { row: "[3, 8]", x: 3, "odd?": "True", total: 8 }, note: "第 1 列第 0 欄：3 是奇數！total = 5 + 3 = 8。" },
        { line: 3, vars: { row: "[3, 8]", x: 8, "odd?": "False", total: 8 }, note: "第 1 列第 1 欄：8 是偶數，跳過。" },
        { line: 3, vars: { row: "[4, 7]", x: 4, "odd?": "False", total: 8 }, note: "第 2 列第 0 欄：4 是偶數，跳過。" },
        { line: 5, vars: { row: "[4, 7]", x: 7, "odd?": "True", total: 15 }, note: "第 2 列第 1 欄：7 是奇數！最終 total = 15！" }
      ]
    },
    ch6_debug: {
      title: "除錯五步驟實戰：遊戲「-1 條命無限不死」Bug",
      lines: [
        "lives = 1",
        "lives = lives - 2  # 同時踩陷阱+撞怪",
        "if lives == 0:     # <-- BUG 兇手！",
        "    state = 'GAME OVER'",
        "else:",
        "    state = 'KEEP PLAYING'"
      ],
      steps: [
        { line: 0, vars: { lives: 1 }, note: "步驟 1（發現 Bug）：主角剩 1 條命，接下來同時受兩次傷害。" },
        { line: 1, vars: { lives: -1 }, note: "扣 2 條命後，lives 變成 -1（直接跳過了 0！）。" },
        { line: 2, vars: { lives: -1, "lives == 0": "False" }, note: "步驟 2–3（定位與原因）：電腦檢查 -1 == 0 竟然是 False！" },
        { line: 5, vars: { lives: -1, state: "KEEP PLAYING" }, note: "遊戲沒結束，主角從此獲得「無限命」Bug！" },
        { line: 2, vars: { fix: "if lives <= 0:", state: "GAME OVER" }, note: "步驟 4–5（修正與測試）：改成 `if lives <= 0:`，0 與負數都能正確 Game Over！" }
      ]
    },
    ch7_func: {
      title: "逐行追蹤：函式呼叫與 return 傳送帶",
      lines: [
        "def bmi_calc(kg, m):",
        "    return round(kg / (m ** 2), 1)",
        "def bmi_tag(score):",
        "    return '正常' if score < 24 else '偏重'",
        "v = bmi_calc(60, 1.7)",
        "msg = bmi_tag(v)"
      ],
      steps: [
        { line: 0, vars: { status: "定義食譜 bmi_calc" }, note: "Python 記住第一份食譜，此時還沒開火計算！" },
        { line: 2, vars: { status: "定義食譜 bmi_tag" }, note: "Python 記住第二份食譜，依然還沒執行！" },
        { line: 4, vars: { call: "bmi_calc(60, 1.7)" }, note: "正式呼叫！把 kg=60, m=1.7 送進第一台機器。" },
        { line: 1, vars: { kg: 60, m: 1.7, return: 20.8 }, note: "算出 60 / 2.89 = 20.8，透過 return 傳送帶交回給變數 v！" },
        { line: 5, vars: { v: 20.8, call: "bmi_tag(20.8)" }, note: "把第一台的成品 v=20.8 交給第二台機器 bmi_tag！" },
        { line: 3, vars: { score: 20.8, msg: "'正常'" }, note: "20.8 < 24 為 True → return '正常' 存入 msg，雙函式串接完成！" }
      ]
    }
  };

  global.PRACTICE_BANK = {
    CHAPTER_GUIDES,
    READING_QUESTIONS,
    BEBRAS_PUZZLES,
    TRACE_WALKTHROUGHS
  };
})(window);
