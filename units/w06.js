// Workshop 06: 5-Step Debugging, Selection Sort, Binary Search O(log n), Functions, 3-Module Architecture & AI Review
(function () {
  "use strict";
  window.LP_COURSE.registerUnit({
    id: "w06-debug-algorithms-architecture",
    order: 6,
    badge: "主題工作坊 06",
    themeColor: "#e85d4a",
    shortTitle: "除錯、排序搜尋與三模組系統架構",
    title: "從寫程式的人蛻變為系統架構師：除錯、演算法與三模組設計",
    subtitle: "用工程五步驟獵殺「-1 條命不死 Bug」、親手實作選擇排序與 20 刀二分搜尋、徹底分清 return vs print，並打造三模組系統架構！",
    heroImage: "/assets/architecture-cubes.jpg",
    duration: "含排序搜尋互動步進器、雙重思考挑戰、三模組架構與壓軸專題作業",
    tags: ["五步驟除錯", "選擇排序 O(n²)", "二分搜尋 O(log n)", "return vs print", "三模組架構", "魔鬼測試卡"],
    keyTakeaways: [
      "工程除錯五步驟：重現（Reproduce）→ 縮小定位（Isolate）→ 假設驗證（Hypothesize）→ 最小修補（Fix）→ 加入回歸測試（Prevent）。",
      "選擇排序每輪找出未排區最小者固定到前方，對 n 筆資料需比較 `n(n-1)/2` 次（`O(n²)`）。",
      "二分搜尋（前提：資料已排序！）每次切掉一半：`100` 筆最多 7 刀、`1,000` 筆最多 10 刀、`1,000,000` 筆最多 20 刀（`O(log n)`）；當 `low > high` 就能證明目標不存在或對手說謊！",
      "`print()` 只是把字印給人類看，函式若忘記寫 `return` 就會回傳 `None`，導致外層無法串接運算！",
      "三模組系統架構：`01 check_input()` 守門員 → `02 solve_core()` 純邏輯核心 → `03 render_output()` 視覺呈現，這就是人機協作最清晰的工程界線！",
    ],
    slides: [
      {
        id: "w06-s01",
        step: "真實 Bug 現場",
        kind: "story",
        title: "為什麼玩家剩 1 條命、被 Boss 一次打掉 2 條命，竟然變成「無限不死」？",
        lead: "1947 年電腦先驅 Grace Hopper 在哈佛 Mark II 繼電器裡夾出一隻真正的飛蛾，從此「Debug（除蟲）」成了所有工程師的核心基本功。看這個在真實遊戲中超常出現的致命邊界 Bug：",
        heroImage: "/assets/knight-debug-moth.jpg",
        anatomy: {
          title: "「剩 1 命扣 2 命變 -1」不死 Bug 診斷室",
          code: `def apply_damage(lives, damage):
    lives = lives - damage
    if lives == 0:              # <--- 致命 Bug！1 - 2 = -1，完美跳過 == 0！
        return "GAME_OVER"
    return f"ALIVE ({lives})"

print(apply_damage(1, 2))       # 竟然印出 "ALIVE (-1)"，玩家獲得永生！`,
          lines: [
            "1. 重現與定位：確認輸入 (1, 2) 穩定出錯，鎖定第 3 行判斷式。",
            "2. 確定原因：只檢查了精確等於 == 0，沒料到一次傷害可能跨過 0 變成負數！",
            "3. 修正與回歸驗證：改成 if lives <= 0:，並同時把 (1, 1)、(1, 2)、(0, 1) 寫成永久測試案例！",
          ],
        },
        teacherNote: "這題完美連結了前面講的『邊界條件』：凡是涉及血量、餘額、庫存歸零的判斷，永遠優先用 <= 0 而不是 == 0！",
      },
      {
        id: "w06-s02",
        step: "互動步進器",
        kind: "experiment",
        widget: "sort-search-lab",
        title: "親眼看懂兩大經典演算法：選擇排序擂台 × 二分搜尋切西瓜",
        lead: "先排序、再二分搜尋，是資料庫與搜尋引擎能毫秒回應的基石！點擊下方「下一步」親自追蹤兩大演算法的每一個動作：",
        heroImage: "/assets/knight-sort-search.jpg",
        cards: [
          {
            tone: "sky",
            label: "選擇排序（Selection Sort）兩步驟",
            body: "每一輪從「還沒排好的隊伍」裡打擂台找出<strong>最矮的那個人</strong>，跟未排區第一位交換固定位置，重複 n-1 輪就全部排好！時間複雜度 <code>O(n²)</code>。",
          },
          {
            tone: "coral",
            label: "二分搜尋（Binary Search）對半切威力",
            body: "資料排好後，每次猜正中間 <code>mid = (low + high) // 2</code>，立刻淘汰一半！從 100 萬筆資料找人：線性逐一找最壞要找 <strong>1,000,000 次</strong>，二分搜尋最多只要 <strong>20 次</strong>（因為 2²⁰ = 1,048,576）！",
          },
        ],
        teacherNote: "在二分搜尋互動器中，可以讓學生親眼觀察 1..1000 猜 731 前 4 刀如何瞬間把範圍從 1000 縮到只剩幾十個數字！",
      },
      {
        id: "w06-s03",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r13",
        title: "全宇宙新手最常踩的函式陷阱：`return` vs `print()`！",
        lead: "這段程式碼是新手寫函式出錯率第一名的經典案例！仔細看 `add_tax` 裡面少了什麼：",
        code: `def add_tax(price):
    print(price * 1.05)

total = add_tax(100)
print("帳單:", total)`,
        question: "執行完後，最後一行會印出什麼？",
        options: [
          "帳單: 105.0",
          "帳單: None",
          "帳單: 100",
          "會直接報 NameError",
        ],
        correct: 1,
        trace: [
          "呼叫 add_tax(100) 時，函式內部先在螢幕印了 105.0，但因為完全沒寫 return，Python 預設回傳空值 None！",
          "因此 total 接到的其實是 None！",
          "最後一行就會印出尷尬的「帳單: None」——如果接著寫 total + 50 還會直接 TypeError 當機！",
        ],
        takeaway: "print() 是印在螢幕上給人類看；return 才是把產品交回給外層程式碼繼續加工！兩者絕對不能搞混！",
      },
      {
        id: "w06-s04",
        step: "思考挑戰",
        kind: "bebras",
        bebrasId: "b06",
        title: "組合最佳化挑戰：兩部限重 30 公斤的電梯，一次最多載幾隻海狸？",
        lead: "演算法不只是排序搜尋，更是資源分配！仔細看這 9 隻海狸的體重：",
        story: "有 9 隻海狸想同時搭兩部電梯上樓，每部電梯嚴格限重 30 公斤（兩部合計上限 60 公斤）。這 9 隻海狸的體重分別是：2、3、5、8、9、9、12、12、15 公斤。請問這兩部電梯「合起來」一次最多可以載幾隻海狸？",
        visualType: "elevators-30",
        question: "兩部限重各 30 公斤的電梯，一次最多總共能載幾隻海狸？",
        options: [
          "6 隻",
          "7 隻",
          "8 隻（12+9+9=30 與 12+8+5+3+2=30）",
          "9 隻全部上車",
        ],
        correct: 2,
        hint: "先想「最多隻數」該優先留哪幾隻？越輕的越划算！把最輕的 8 隻加總看看：2+3+5+8+9+9+12+12 = 多少？剛好是 60！現在只要把這 8 個數分成兩組各剛好湊滿 30 就破關！",
        explain: "答案是 8 隻！最輕的 8 隻總重剛好是 60 公斤（9 隻總重 75 > 60 不可能全上）。把 8 隻精準裝箱：電梯 A 搭 [12, 9, 9] = 30kg，電梯 B 搭 [12, 8, 5, 3, 2] = 30kg，一公斤都沒浪費！這背後正是著名的「貪婪優先＋子集和裝箱（Subset Sum / Bin Packing）」思維！",
        notePrompt: "為什麼「先把最重的 15kg 排在後面淘汰」是正確策略？這跟哪一種現實情境（例如排行程、挑行李）很像？",
      },
      {
        id: "w06-s05",
        step: "思考挑戰",
        kind: "bebras",
        bebrasId: "b07",
        title: "二進位狀態機挑戰：五扇旋轉門，第幾號同學能第一個順利回家？",
        lead: "把第一章的二進位與現在的狀態思維串起來！這題超級燒腦又超級過癮：",
        story: "放學回家的路上連續有 5 扇特殊門（編號 1 到 5），初始全都是「關（0）」的狀態。規定每位同學走過時，從第 1 扇門依序檢查：只要碰到「關（0）」的門，就把這扇門「打開（變 1）」然後馬上轉身回學校；如果門已經是「開（1）」，就把它「關上（變 0）」並繼續往下一扇門走！只有當全部 5 扇門原本都是開的，該同學才能穿過第 5 扇門真正回家！請問是第幾號同學第一個回到家？",
        visualType: "five-doors",
        question: "請問是第幾號同學會第一個穿過全部 5 扇門回到家？",
        options: [
          "第 16 號同學",
          "第 31 號同學",
          "第 32 號同學",
          "第 64 號同學",
        ],
        correct: 2,
        hint: "把 5 扇門的開/關想成一個 5 位二進位計數器！第 1 號把 00000 變成 00001（+1）；第 2 號遇到 1 變 0 進位到第二扇，變成 00010（+1）……每來 1 位同學，二進位數值就剛好加 1！當 5 扇門全部變成 11111（十進位 31）時，已經過了幾位同學？下一位就是誰？",
        explain: "答案是第 32 號同學！每次經過的「遇 1 歸 0 並往下一位進位、遇 0 變 1 停止」完全等同於「二進位加 1」的硬體加法器原理！前 31 位同學剛好把門從 00000 推進到 11111（2⁵ - 1 = 31），所以第 32 號同學走進來時，一路把 5 扇全開的門關上、直接穿過終點回家！",
        notePrompt: "如果今天走廊上有 10 扇門，第幾號同學會第一個回家？（提示：算 2¹⁰！）",
      },
      {
        id: "w06-s06",
        step: "系統架構",
        kind: "concept",
        title: "真正會駕馭 AI 的工程師都怎麼切架構？三模組設計法！",
        lead: "不要把 200 行程式全部塞成一坨義大利麵！無論做音樂推薦、英文分析、密碼體檢還是遊戲引擎，高水準系統一定先切成三個乾淨、獨立、可測試的模組：",
        heroImage: "/assets/architecture-cubes.jpg",
        cards: [
          {
            tone: "coral",
            label: "01 · check_input(raw) — 守門員模組",
            body: "只負責一件事：清洗空白、轉型、擋掉負數／空字串／惡意符號！只要輸入不合規，直接回傳清楚的錯誤訊息，保護後面的核心大腦絕不當機。",
          },
          {
            tone: "sky",
            label: "02 · solve_core(clean_data) — 純邏輯核心（人類主導！）",
            body: "不碰畫面、不碰 `input()`、不碰 `print()`，只吃乾淨資料並 <code>return</code> 精準計算結果（排序、搜尋、DP、評分公式）。因為是純函式，最容易寫自動測試驗收！",
          },
          {
            tone: "mint",
            label: "03 · render_output(result) — 視覺與呈現（可請 AI 協力美化！）",
            body: "把核心算出來的字典結果排版成漂亮的報表卡片、長條圖、星圖或警示燈。分工最清楚：<strong>架構與核心歸人，繁瑣排版與樣式擴充交給 AI！</strong>",
          },
        ],
        callout: {
          tone: "plum",
          title: "魔鬼邊界測試卡（驗收任何 AI 程式碼的終極檢查表）",
          text: "交出作品前，必測 5 張魔鬼卡：① 空值 `\"\"` 或 `[]`；② 零與負數 `0`, `-999`；③ 超大極端值 `1000000`；④ 髒空白與亂大小寫 `\"  vIp  \"`；⑤ 亂碼與非法文字 `\"abc!@#\"`！全部活下來才算專業作品！",
        },
        teacherNote: "帶學生回顧整趟學習旅程：從第一章拆解 App，到這裡能親手畫出三模組架構並用魔鬼測資驗收 AI，已經具備真實工程師的系統思維！",
      },
      {
        id: "w06-s07",
        step: "實作關卡",
        kind: "code",
        labId: "d26a",
        title: "實作 1：修補「-1 條命不死 Bug」並加上負數傷害防呆",
        lead: "把我們剛才解剖的遊戲扣血函式徹底修好，讓任何傷害都不會造成玩家永生或補血：",
        desc: "完成 <code>apply_damage(lives, damage)</code>：① 若 <code>damage &lt; 0</code> 視為無效傷害（回傳 <code>\"INVALID\"</code>）；② 扣血後若 <code>lives &lt;= 0</code> 回傳 <code>\"GAME_OVER\"</code>；③ 否則回傳 <code>f\"ALIVE ({lives})\"</code>。",
        starter: `def apply_damage(lives, damage):
    # TODO：補上 damage < 0 檢查，並把 == 0 修補為 <= 0
    lives = lives - damage
    if lives == 0:
        return "GAME_OVER"
    return f"ALIVE ({lives})"

print(apply_damage(1, 2))`,
        solution: `def apply_damage(lives, damage):
    if damage < 0:
        return "INVALID"
    lives = lives - damage
    if lives <= 0:
        return "GAME_OVER"
    return f"ALIVE ({lives})"`,
        hint: "記得先判斷 if damage < 0: return 'INVALID'，再扣血並判斷 if lives <= 0: return 'GAME_OVER'。",
        tests: [
          { label: "剩 1 命扣 2 命 -> GAME_OVER", expr: "apply_damage(1, 2)", expected: "'GAME_OVER'" },
          { label: "剩 3 命扣 1 命 -> ALIVE (2)", expr: "apply_damage(3, 1)", expected: "'ALIVE (2)'" },
          { label: "負數傷害防呆 -> INVALID", expr: "apply_damage(3, -5)", expected: "'INVALID'" },
        ],
      },
      {
        id: "w06-s08",
        step: "實作關卡",
        kind: "code",
        labId: "d36c",
        title: "實作 2：親手打造「選擇排序法（Selection Sort）」",
        lead: "不要只會呼叫 `.sort()`——親手寫一次選擇排序的雙重迴圈，你才真正看懂排序演算法的底層交換機制！",
        desc: "完成 <code>selection_sort(nums)</code>（不修改原串列，先複製一份 <code>arr = nums.copy()</code>）：每輪 <code>i</code> 從 <code>i..n-1</code> 找出最小元素的索引 <code>min_idx</code>，與 <code>arr[i]</code> 交換，最後回傳排好的新串列。",
        starter: `def selection_sort(nums):
    arr = nums.copy()
    n = len(arr)
    for i in range(n):
        min_idx = i
        # TODO：用內層 j 找出 arr[i..n-1] 最小值的索引 min_idx，再交換 arr[i] 與 arr[min_idx]
    return arr

print(selection_sort([172, 158, 169, 152, 165]))`,
        solution: `def selection_sort(nums):
    arr = nums.copy()
    n = len(arr)
    for i in range(n):
        min_idx = i
        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
    return arr`,
        hint: "內層 for j in range(i + 1, n): 如果 arr[j] < arr[min_idx]，就把 min_idx 更新成 j；內層跑完後用 arr[i], arr[min_idx] = arr[min_idx], arr[i] 交換！",
        tests: [
          { label: "身高清單正確由矮到高排序", expr: "selection_sort([172, 158, 169, 152, 165])", expected: "[152, 158, 165, 169, 172]" },
          { label: "含負數與重複值正確排序", expr: "selection_sort([3, -1, 3, 0])", expected: "[-1, 0, 3, 3]" },
          { label: "空串列不當機", expr: "selection_sort([])", expected: "[]" },
        ],
      },
      {
        id: "w06-s09",
        step: "實作關卡",
        kind: "code",
        labId: "d39a",
        title: "實作 3：親手寫出 20 刀搜遍百萬筆的「二分搜尋法（Binary Search）」",
        lead: "寫出標準的 `binary_search(sorted_nums, target)`，同時回傳找到的索引與總共切了幾刀！",
        desc: "完成 <code>binary_search(arr, target)</code>：在已由小到大排好的 <code>arr</code> 中尋找 <code>target</code>，找到回傳其索引 <code>mid</code>，找不到（<code>low &gt; high</code>）回傳 <code>-1</code>。",
        starter: `def binary_search(arr, target):
    low = 0
    high = len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        # TODO：比較 arr[mid] 與 target，相等回傳 mid，太小調 low，太大調 high
        break
    return -1

print("找 731 在 1..1000 的位置:", binary_search(list(range(1, 1001)), 731))`,
        solution: `def binary_search(arr, target):
    low = 0
    high = len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
        hint: "注意是 low = mid + 1 與 high = mid - 1（不是 low = mid！否則剩下 2 個元素時可能陷入無窮迴圈！）。",
        tests: [
          { label: "在 1..1000 找到 731（索引 730）", expr: "binary_search(list(range(1, 1001)), 731)", expected: "730" },
          { label: "找邊界第一個元素 [10,20,30] 找 10 -> 0", expr: "binary_search([10, 20, 30], 10)", expected: "0" },
          { label: "找不存在的元素 -> -1", expr: "binary_search([10, 20, 30], 25)", expected: "-1" },
          { label: "空清單 -> -1", expr: "binary_search([], 5)", expected: "-1" },
        ],
      },
      {
        id: "w06-s10",
        step: "實作關卡",
        kind: "code",
        labId: "d41a",
        title: "實作 4：打造「三模組架構」密碼安全體檢引擎！",
        lead: "把三個模組串接成一個乾淨、零漏洞的迷你系統：`check_input` 守門員 → `score_password` 核心計分 → `audit_password` 總管！",
        desc: "完成三個模組函式：<code>check_input(pw)</code>（非字串或去空白為空回傳 <code>None</code>，否則回傳原字串）；<code>score_password(pw)</code>（長度>=8 加 40 分、含數字加 20 分、含大寫加 20 分、含小寫加 20 分）；<code>audit_password(pw)</code> 串接前兩者，若無效回傳 <code>{\"ok\": False, \"level\": \"INVALID\"}</code>，否則回傳 <code>{\"ok\": True, \"score\": 分數, \"level\": \"STRONG\"(>=80) / \"MEDIUM\"(>=60) / \"WEAK\"}</code>。",
        starter: `def check_input(pw):
    if not isinstance(pw, str) or not pw.strip():
        return None
    return pw

def score_password(pw):
    score = 0
    if len(pw) >= 8: score += 40
    # TODO：補上數字 (any(c.isdigit() ...))、大寫 (isupper)、小寫 (islower) 計分
    return score

def audit_password(pw):
    clean = check_input(pw)
    if clean is None:
        return {"ok": False, "level": "INVALID"}
    s = score_password(clean)
    level = "STRONG" if s >= 80 else ("MEDIUM" if s >= 60 else "WEAK")
    return {"ok": True, "score": s, "level": level}

print(audit_password("Telearn2026"))`,
        solution: `def check_input(pw):
    if not isinstance(pw, str) or not pw.strip():
        return None
    return pw

def score_password(pw):
    score = 0
    if len(pw) >= 8: score += 40
    if any(c.isdigit() for c in pw): score += 20
    if any(c.isupper() for c in pw): score += 20
    if any(c.islower() for c in pw): score += 20
    return score

def audit_password(pw):
    clean = check_input(pw)
    if clean is None:
        return {"ok": False, "level": "INVALID"}
    s = score_password(clean)
    level = "STRONG" if s >= 80 else ("MEDIUM" if s >= 60 else "WEAK")
    return {"ok": True, "score": s, "level": level}`,
        hint: "any(c.isdigit() for c in pw) 會掃描每個字元，只要有任一個是數字就回傳 True！isupper() 與 islower() 也是同樣用法。",
        tests: [
          { label: "強密碼 'Telearn2026' -> 100 分 STRONG", expr: "audit_password('Telearn2026')", expected: "{'ok': True, 'score': 100, 'level': 'STRONG'}" },
          { label: "弱密碼 '1234' -> 20 分 WEAK", expr: "audit_password('1234')", expected: "{'ok': True, 'score': 20, 'level': 'WEAK'}" },
          { label: "魔鬼空字串 '   ' -> INVALID", expr: "audit_password('   ')", expected: "{'ok': False, 'level': 'INVALID'}" },
          { label: "魔鬼 None 輸入 -> INVALID", expr: "audit_password(None)", expected: "{'ok': False, 'level': 'INVALID'}" },
        ],
      },
    ],
    assignment: {
      id: "hw-w06",
      title: "壓軸專題作業｜設計你的三模組迷你 App × AI 協作與魔鬼邊界測試報告",
      summary: "挑一個你真正想解決的小痛點（音樂歌單品味推薦、英文作文分析、密碼安全體檢、學習進度追蹤或自訂主題），親手切出 `check_input` / `solve_core` / `render_output` 三模組架構，帶著架構與 AI 協作擴充功能，最後用 5 張魔鬼邊界測試卡完成驗收並繳交！",
      scenario: "這是你的系統架構師畢業檢定：請先定好 3 條「裁判標準（防呆保護 / 核心演算法 / 清楚輸出）」，親手寫完三模組骨架與核心邏輯，再請 AI 幫你擴充 1 個亮點功能或報表排版——並務必在 AI 協作紀錄中寫下你對 AI 程式碼做的「逐行口譯審查」與「魔鬼測資測試紀錄」！",
      starterCode: `# 壓軸專題模板：三模組系統架構（可自由改造成你自己的專題主題！）

# 模組 01：守門員（清洗與防呆）
def check_input(raw_records):
    if not isinstance(raw_records, list) or len(raw_records) == 0:
        return None, "請提供至少一筆有效資料"
    cleaned = []
    for item in raw_records:
        if isinstance(item, dict) and "title" in item and "score" in item:
            try:
                val = float(item["score"])
                if 0 <= val <= 100:
                    cleaned.append({"title": str(item["title"]).strip(), "score": val})
            except (TypeError, ValueError):
                continue
    if not cleaned:
        return None, "所有資料皆格式異常或超出 0~100 範圍"
    return cleaned, None

# 模組 02：純邏輯核心（排序、統計與分級）
def solve_core(records):
    ranked = sorted(records, key=lambda r: -r["score"])
    avg = round(sum(r["score"] for r in ranked) / len(ranked), 1)
    return {"count": len(ranked), "average": avg, "top": ranked[0], "ranked": ranked}

# 模組 03：報表視覺呈現
def render_output(result):
    lines = [f"=== 專題分析報告（共 {result['count']} 筆，平均 {result['average']}）==="]
    for idx, r in enumerate(result["ranked"], 1):
        bar = "#" * int(r["score"] // 10)
        lines.append(f"  {idx}. {r['title']:<14} | {r['score']:5.1f} | {bar}")
    return "\\n".join(lines)

# 魔鬼邊界測資自動驗證
sample_data = [
    {"title": "  Python Lab ", "score": "95"},
    {"title": "Algorithm", "score": 88},
    {"title": "Bad Score", "score": -20},
    {"title": "Garbage", "score": "oops"},
]
clean, err = check_input(sample_data)
print(err if err else render_output(solve_core(clean)))`,
      rubric: [
        "三模組架構：清楚切分輸入守門員、純邏輯核心與視覺呈現，無全域變數汙染。",
        "魔鬼邊界驗收：在程式底部至少附上 5 組極端測資（空值、負數、髒字元等）且全數安全通過。",
        "AI 協作與主導權：在 AI 協作紀錄中明確區分『哪些核心是自己寫的、哪些請 AI 擴充、抓到並修正了 AI 哪裡』。",
      ],
      aiPromptGuide: "範例提問思路：「這是我切好三模組架構的 Python 專題骨架。請不要更動我的 check_input 守門員邏輯，請幫我在 render_output 模組加上一個『亮點摘要與警訊標示』，並給我 5 組最刁鑽的魔鬼測資來攻擊我的程式。」",
    },
  });
})();
