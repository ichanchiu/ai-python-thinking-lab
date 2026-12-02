// Workshop 02: Memory Model, Assignment Semantics, Type Traps, IEEE 754, Clean Code & Coordinate Optimization
(function () {
  "use strict";
  window.LP_COURSE.registerUnit({
    id: "w02-memory-and-data-traps",
    order: 2,
    badge: "主題工作坊 02",
    themeColor: "#1b82c9",
    shortTitle: "記憶體模型與資料型態陷阱",
    title: "一個等號引發的災難：記憶盒追蹤、型態地雷與最佳會面點",
    subtitle: "徹底搞懂程式裡的 `=`、記憶體覆蓋與交換原理、浮點數秘密、防髒資料清理，以及座標中位數最佳化。",
    heroImage: "/assets/knight-variables.jpg",
    duration: "含記憶體互動模擬、程式碼識讀、座標謎題與自動評測實作",
    tags: ["設值邏輯 =", "temp 交換", "4 大資料型態", "浮點數真相", "Clean Naming", "曼哈頓距離"],
    keyTakeaways: [
      "程式裡的 `=` 不是數學相等，而是「設為（Assign）」：永遠先算完右邊的舊值，再覆蓋塞進左邊的記憶盒！",
      "變數交換若漏寫第三個杯子 `temp`，`a = b; b = a` 會把 `a` 的舊資料永遠毀掉。",
      "`input()` 永遠回傳字串 `str`，算數學前一定要轉型；處理使用者輸入永遠先 `.strip().lower()`。",
      "浮點數在電腦底層是二進位近似值（`0.1 + 0.2 == 0.30000000000000004`），金額比對要特別小心。",
      "曼哈頓距離的最佳會面點不是平均數，而是「X 中位數與 Y 中位數」的交叉點！",
    ],
    slides: [
      {
        id: "w02-s01",
        step: "真實災難",
        kind: "story",
        title: "為什麼一個等號與一組引號，就能讓收銀機多收 100 倍的錢？",
        lead: "想像你寫了一個線上園遊會結帳頁面，使用者輸入飲料 120 元、點心 80 元，你寫下 `total = price1 + price2`，結果畫面竟然印出「請付款 12080 元」——而且程式完全沒有報錯！",
        heroImage: "/assets/knight-variables.jpg",
        cards: [
          {
            tone: "coral",
            label: "地雷一：電腦沒有「常識」，只有「資料型態」",
            body: "使用者從鍵盤打進去的永遠是文字（<code>str</code>），不是數字！對 Python 來說，<code>\"120\" + \"80\"</code> 就像把「台」+「北」接成「台北」，結果理直氣壯地變成 <code>\"12080\"</code>。",
          },
          {
            tone: "sky",
            label: "地雷二：把程式的 `=` 當成數學等號",
            body: "數學上 <code>hp = hp - 15</code> 根本無解（0 = -15）；但在程式裡，<code>=</code> 是一支<strong>由右向左的箭頭</strong>：先從記憶盒取出舊的 <code>hp</code> 減 15，再把新結果塞回 <code>hp</code> 覆蓋掉舊值！",
          },
        ],
        anatomy: {
          title: "記憶體狀態逐行透視表（Trace Table）",
          code: `hp = 100          # 記憶體：hp = 100
damage = 35       # 記憶體：hp = 100, damage = 35
hp = hp - damage  # 先算右邊 100 - 35 = 65，再覆蓋進 hp！
hp = hp + 10      # 先算右邊 65 + 10 = 75，再覆蓋進 hp！`,
          lines: [
            "每一行執行完，變數盒子裡永遠「只留最後一次被覆蓋進去的值」。",
            "會畫「變數追蹤表」的人，就算給你 50 行 AI 程式碼，你也能像 X 光機一樣看穿它在幹嘛！",
          ],
        },
        teacherNote: "強調『從右邊算到左邊』的動作感，可以請學生口頭念出：『把 hp 原本的值拿出來減掉 damage，再放回 hp 裡面』。",
      },
      {
        id: "w02-s02",
        step: "互動模擬",
        kind: "experiment",
        widget: "memory-swap",
        title: "交換兩杯飲料的祕密：為什麼直接 `a = b; b = a` 會把資料毀掉？",
        lead: "假設排行榜第一名 `first_score = 172`、第二名 `second_score = 160`，現在要把兩人的分數對調。點擊下方「一步步追蹤記憶體」，親眼比較「漏寫 temp 災難版」與「安全 temp 交換版」的差別：",
        callout: {
          tone: "mint",
          title: "Python 獨門語法糖：`a, b = b, a`",
          text: "搞懂 `temp` 三步驟原理後，Python 還允許你寫 `first_score, second_score = second_score, first_score`——因為 Python 會在底層自動先打包右邊的兩個舊值成一個暫存 Tuple，再同時解包放回左邊！",
        },
        teacherNote: "先跑錯誤版讓學生親眼看到 172 被 160 覆蓋蒸發掉，再切換正確 temp 版，最後才補充 Python 的 tuple swap，記憶最深刻。",
      },
      {
        id: "w02-s03",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r03",
        title: "識讀考驗 1：連續覆蓋後記憶體剩什麼？",
        lead: "拿出紙筆（或在腦中畫出兩個盒子 x 與 y），逐行追蹤最後印出的數字：",
        code: `x = 10
y = x + 5
x = 20
print(x, y)`,
        question: "執行完後會印出什麼？（超多人以為 y 會跟著 x 一起變大！）",
        options: [
          "20 25",
          "20 15",
          "10 15",
          "20 20",
        ],
        correct: 1,
        trace: [
          "第 1 行：x = 10。",
          "第 2 行：立刻把當時的 x（10）加上 5 算出 15，存入 y。y 存的是數字 15，不是「永遠綁定 x+5 的公式」！",
          "第 3 行：把 x 改成 20，這完全不會去動到 y 盒子裡早就存好的 15。",
          "第 4 行：印出 20 15。",
        ],
        takeaway: "變數設值存的是「當下算完的結果值」，不像 Excel 儲存格會自動連動重算！",
      },
      {
        id: "w02-s04",
        step: "深入底層",
        kind: "concept",
        title: "四大核心型態、三種除法與「0.1 + 0.2 != 0.3」的資工祕密",
        lead: "想寫出零漏洞的計算程式，必須把 Python 的資料型態與運算子特性記進骨子裡：",
        cards: [
          {
            tone: "sky",
            label: "int / float / str / bool 四大支柱",
            body: "<code>int</code> 整數（如 <code>42</code>，Python 支援無限大整數不溢位）；<code>float</code> 浮點小數（如 <code>3.14</code>）；<code>str</code> 文字字串；<code>bool</code> 布林真假（<code>True</code> / <code>False</code>，首字必大寫）。",
          },
          {
            tone: "plum",
            label: "三種除法一次分清：/、//、%",
            body: "<code>17 / 5 = 3.4</code>（精準小數，永遠回傳 float）；<code>17 // 5 = 3</code>（向下取整數商）；<code>17 % 5 = 2</code>（餘數——判斷奇偶數 <code>n % 2 == 0</code> 或時間換算的神器！）。",
          },
          {
            tone: "coral",
            label: "高中生必知的 IEEE 754 浮點數陷阱",
            body: "在 Python 裡算 <code>0.1 + 0.2</code> 會得到 <code>0.30000000000000004</code>！因為電腦用二進位存小數，0.1 在二進位就像 1/3 在十進位（0.3333...）一樣是無限循環小數。金融金額運算要用「整數分」或 <code>round()</code> / <code>abs(a-b) &lt; 1e-9</code> 比對！",
          },
          {
            tone: "mint",
            label: "Clean Code 命名藝術與字串清潔",
            body: "拒絕神秘單字母 <code>a, b, k</code>！一律用見名知意的 <code>snake_case</code>（例如 <code>unit_price</code>、<code>is_student</code>），而使用者輸入文字一律立刻 <code>.strip().lower()</code> 去除前後空白與大小寫差異。",
          },
        ],
        teacherNote: "當場可以在下一頁的程式編輯器打 print(0.1 + 0.2 == 0.3) 給學生看它印出 False，學生通常會超驚訝並立刻理解為什麼電腦底層是二進位！",
      },
      {
        id: "w02-s05",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r04",
        title: "識讀考驗 2：時間換算神器 `//` 與 `%`",
        lead: "把 135 分鐘換成「幾小時又幾分鐘」是所有計時器、影片播放器的基本功：",
        code: `mins = 135
h = mins // 60
m = mins % 60
print(f"{h}h {m}m")`,
        question: "這段程式會印出什麼？",
        options: [
          "2.25h 15m",
          "2h 15m",
          "2h 35m",
          "15h 2m",
        ],
        correct: 1,
        trace: [
          "135 // 60 = 2（完整小時數）。",
          "135 % 60 = 15（扣掉 120 分鐘後剩下的零頭分鐘）。",
          "f-string 把變數直接嵌進字串 → \"2h 15m\"。",
        ],
        takeaway: "每當需要把總秒數／總分鐘／總金額拆成大單位與餘數，永遠是 // 配 %！",
      },
      {
        id: "w02-s06",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r05",
        title: "識讀考驗 3：感測器週期開關規律（取餘數進階）",
        lead: "智慧路燈每 3 秒為一個週期，只有當秒數除以 3 餘 0 時亮燈，觀察以下程式：",
        code: `t = 14
next_wait = (3 - t % 3) % 3
print(t % 3, next_wait)`,
        question: "當 `t = 14` 時，會印出哪一組數字？",
        options: [
          "2 1",
          "1 2",
          "2 2",
          "0 0",
        ],
        correct: 0,
        trace: [
          "14 % 3 = 2（14 = 3×4 + 2）。",
          "3 - 2 = 1，再做 1 % 3 = 1（還要等 1 秒到 t=15 就會亮燈！）。",
          "外層多包一層 % 3 是工程師技巧：讓 t=15 時 (3-0)%3 = 0 而不是 3！",
        ],
        takeaway: "餘數 % 不只能判奇偶，更是處理「週期輪播、紅綠燈倒數、星期幾循環」的核心武器。",
      },
      {
        id: "w02-s07",
        step: "思考挑戰",
        kind: "bebras",
        bebrasId: "b02",
        title: "座標最佳化挑戰：三位朋友該約在哪裡集合總路程最短？",
        lead: "地圖定位與物流倉庫選址每天都在解這道題！假設只能沿著棋盤狀街道走（曼哈頓距離 `|x1-x2| + |y1-y2|`）：",
        story: "三位朋友分別在網格座標上：騎腳踏車的小安在 (1, 4)、滑板車小宇在 (5, 1)、滑板小晴在 (7, 7)。地圖上有三個候選集合點：三角形 (4, 4)、圓形 (5, 4)、菱形 (5, 5)。請問約在哪一點，三人走的路程總和最短？",
        visualType: "meeting-grid",
        question: "哪一個候選會面點能讓三人總曼哈頓距離最短？",
        options: [
          "三角形 (4, 4)，總距離 13",
          "圓形 (5, 4)，總距離 12",
          "菱形 (5, 5)，總距離 13",
          "三點距離一樣長",
        ],
        correct: 1,
        hint: "把 X 和 Y 分開獨立計算！三人的 X 座標是 {1, 5, 7}，Y 座標是 {1, 4, 7}。站在一條數線上 1、5、7 三個點，站在哪裡總距離最小？",
        explain: "答案是圓形 (5, 4)，總距離 = |1-5|+|4-4| + |5-5|+|1-4| + |7-5|+|7-4| = 4 + 3 + 5 = 12！因為曼哈頓距離的 X 與 Y 完全獨立，數學上可證明：最小化絕對值距離總和的位置永遠是「中位數（Median）」，不是平均數！X 的中位數是 5，Y 的中位數是 4，答案直接秒殺！",
        notePrompt: "如果今天多了第四位朋友在 (7, 7)，平均數會往右拉，那中位數 (5, 4) 跟 (6, 5) 哪個比較短？寫下你的推論：",
      },
      {
        id: "w02-s08",
        step: "實作關卡",
        kind: "code",
        labId: "d10a",
        title: "實作 1：修復字串轉型地雷，算出正確飲料總金額",
        lead: "收銀機收到兩筆字串格式的金額與數量，請把它們安全轉成整數並算出含服務費的總額：",
        desc: "完成函式 <code>calc_bill(price_str, qty_str)</code>：將字串參數轉為整數 <code>int</code>（先清除前後空白），回傳總金額 <code>price * qty</code>。",
        starter: `def calc_bill(price_str, qty_str):
    # TODO：先去除空白並轉成 int，再相乘回傳
    return 0

print(calc_bill(" 85 ", "3"))`,
        solution: `def calc_bill(price_str, qty_str):
    price = int(price_str.strip())
    qty = int(qty_str.strip())
    return price * qty`,
        hint: "對字串先呼叫 .strip() 再包上 int(...)，最後 return price * qty。",
        tests: [
          { label: "calc_bill('85', '3') == 255", expr: "calc_bill('85', '3')", expected: "255" },
          { label: "含空白 calc_bill(' 120 ', ' 4 ') == 480", expr: "calc_bill(' 120 ', ' 4 ')", expected: "480" },
          { label: "數量為 0 時回傳 0", expr: "calc_bill('99', '0')", expected: "0" },
        ],
      },
      {
        id: "w02-s09",
        step: "實作關卡",
        kind: "code",
        labId: "d10b",
        title: "實作 2：用 temp 與曼哈頓公式寫出座標距離工具",
        lead: "把剛才學到的 `abs()` 絕對值與曼哈頓距離寫成可重複呼叫的 Python 工具，幫三位朋友自動算總路程：",
        desc: "完成函式 <code>manhattan(x1, y1, x2, y2)</code> 回傳 <code>|x1 - x2| + |y1 - y2|</code>，以及 <code>total_dist(px, py)</code> 計算點 <code>(px, py)</code> 到 <code>(1,4)、(5,1)、(7,7)</code> 的總距離。",
        starter: `def manhattan(x1, y1, x2, y2):
    # TODO：回傳曼哈頓距離
    return 0

def total_dist(px, py):
    # TODO：呼叫三次 manhattan 並加總回傳
    return 0

print("圓形 (5,4) 總距離:", total_dist(5, 4))`,
        solution: `def manhattan(x1, y1, x2, y2):
    return abs(x1 - x2) + abs(y1 - y2)

def total_dist(px, py):
    return manhattan(px, py, 1, 4) + manhattan(px, py, 5, 1) + manhattan(px, py, 7, 7)`,
        hint: "Python 內建 abs(數值) 可以取絕對值，例如 abs(x1 - x2) + abs(y1 - y2)。",
        tests: [
          { label: "manhattan(1, 4, 5, 4) == 4", expr: "manhattan(1, 4, 5, 4)", expected: "4" },
          { label: "圓形 (5, 4) 總距離為 12", expr: "total_dist(5, 4)", expected: "12" },
          { label: "三角形 (4, 4) 總距離為 13", expr: "total_dist(4, 4)", expected: "13" },
        ],
      },
      {
        id: "w02-s10",
        step: "實作關卡",
        kind: "code",
        labId: "d11a",
        title: "實作 3：清潔混亂的會員等級與帳號輸入（Clean Input）",
        lead: "真實使用者常打成 `\"  ViP  \"` 或 `\"  Alex_Chen \"`，請寫出一個防髒資料清理函式：",
        desc: "完成 <code>normalize_tag(raw_text)</code>：去除前後空白、全部轉成小寫，並把中間連續的空白換成底線 <code>_</code>（提示：可用 <code>'_'.join(raw_text.strip().lower().split())</code>）。",
        starter: `def normalize_tag(raw_text):
    # TODO：清理空白、轉小寫，並將詞之間的空白轉為底線 _
    return raw_text

print(normalize_tag("  Super   VIP  "))`,
        solution: `def normalize_tag(raw_text):
    return "_".join(raw_text.strip().lower().split())`,
        hint: ".split() 不傳參數時會自動切掉所有連續空白，再用 '_'.join(...) 接起來超乾淨！",
        tests: [
          { label: "'  VIP  ' -> 'vip'", expr: "normalize_tag('  VIP  ')", expected: "'vip'" },
          { label: "'  Super   VIP  ' -> 'super_vip'", expr: "normalize_tag('  Super   VIP  ')", expected: "'super_vip'" },
          { label: "'Python  Lab' -> 'python_lab'", expr: "normalize_tag('Python  Lab')", expected: "'python_lab'" },
        ],
      },
    ],
    assignment: {
      id: "hw-w02",
      title: "作業 02｜抗髒資料分帳計算器 × 浮點數精準度審查（AI 協作任務）",
      summary: "設計一個社團聚餐分帳程式：輸入字串格式總金額、小費百分比與人數，處理浮點數誤差並計算每人應付金額與零頭差額；再用 AI 測試 5 組極端輸入。",
      scenario: "社團 3 個人吃飯共 1000 元，每人分攤 333.3333... 元，結果收起來變成 999.99 元少了 1 分錢！請寫一個分帳函式 split_bill(total_str, tip_pct_str, people_str)，先清理字串與轉型，再精準算出每人應付整數金額與「剩餘零頭（由抽籤或社費補齊）」，絕不出現 0.30000000000000004 的醜陋輸出。",
      starterCode: `# 作業 02：精準分帳計算器（拒絕浮點數零頭蒸發！）
def split_bill(total_str, tip_pct_str, people_str):
    # TODO 1：清理空白並轉換為數字（整數金額建議用 round 轉成整數處理）
    total = int(float(str(total_str).strip()))
    tip_pct = float(str(tip_pct_str).strip())
    people = int(str(people_str).strip())

    # TODO 2：防呆檢查（people <= 0 或 total < 0 時回傳 error 字典）
    # TODO 3：計算含服務費總額 grand_total，再用 // 與 % 算出每人整數金額 per_person 與零頭 remainder
    grand_total = round(total * (1 + tip_pct / 100))
    per_person = grand_total // people
    remainder = grand_total % people
    return {
        "grand_total": grand_total,
        "per_person": per_person,
        "remainder": remainder,
        "check_sum": per_person * people + remainder == grand_total,
    }

print(split_bill(" 1000 ", "10", "3"))`,
      rubric: [
        "正確性：check_sum 永遠為 True，每人金額 × 人數 ＋ 零頭必須精準等於總額。",
        "型態與防呆：能處理帶空白字串、0% 小費，並安全攔截人數為 0 或負數金額。",
        "AI 審查：在 AI 協作紀錄中寫出你對 IEEE 754 浮點誤差的測試結果，以及你如何改寫 AI 的建議。",
      ],
      aiPromptGuide: "範例提問思路：「請幫我檢查這段 split_bill 函式，如果輸入 total_str='1000.5'、tip_pct_str='10'、people_str='0' 或 '-2' 會發生什麼事？並解釋為什麼金額計算常用整數 // 與 % 取代直接除以人數？」",
    },
  });
})();
