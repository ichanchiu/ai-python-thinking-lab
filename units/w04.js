// Workshop 04: Loops Engine, break vs continue, Infinite-Loop Traps, 2D Physics & 10,000-Trial Monte Carlo Simulation
(function () {
  "use strict";
  window.LP_COURSE.registerUnit({
    id: "w04-simulation-and-loops",
    order: 4,
    badge: "主題工作坊 04",
    themeColor: "#d97706",
    shortTitle: "迴圈模擬、物理軌跡與機率實驗",
    title: "用 10,000 次模擬打臉人類直覺：迴圈引擎與拋物線物理",
    subtitle: "深入理解 for/while 差異、break vs continue、抓出無窮迴圈陷阱、寫出 2D 拋物線與萬次蒙地卡羅實驗！",
    heroImage: "/assets/knight-physics-coord.jpg",
    duration: "含萬次機率模擬器、迴圈單步追蹤、無窮迴圈謎題與自動評測實作",
    tags: ["for 與 while", "break / continue", "無窮迴圈診斷", "雙重迴圈矩陣", "2D 拋物線", "蒙地卡羅模擬"],
    keyTakeaways: [
      "已知次數或走訪清單用 `for`；只知道「何時停下來」（例如存到目標金額、落地 `y <= 0`）用 `while`。",
      "`range(start, stop, step)` 永遠「含頭不含尾」：`range(1, 10, 2)` 產出 `[1, 3, 5, 7, 9]`，不包含 10！",
      "`break` 是直接逃出整座迴圈；`continue` 只是跳過「這一輪」剩下的指令，立刻進入下一輪。",
      "找最大值時千萬別把初始值寫成 `best = 0`——如果全部都是負數就會算錯，要初始化為清單第一個元素！",
      "蒙地卡羅模擬用 10,000 次隨機抽樣驗證數學公式，是資料科學與金融工程的核心驗證工具。",
    ],
    slides: [
      {
        id: "w04-s01",
        step: "反直覺開場",
        kind: "story",
        title: "一個 23 人的班級，有兩人「同一天生日」的機率竟然超過 50%？",
        lead: "人類大腦天生不擅長算機率——大多數人直覺猜 23 / 365 ≈ 6%。但為什麼數學答案高達 50.7%？不用背艱深排列組合公式，讓 Python 模擬 10,000 間虛擬教室，0.1 秒直接看真相！",
        heroImage: "/assets/probability-bell-curve.jpg",
        cards: [
          {
            tone: "amber",
            label: "人類直覺 vs 電腦暴力實驗",
            body: "人腦算 23 個人兩兩配對有 <code>23 × 22 / 2 = 253</code> 對組合容易眼花；Python 的 <code>for</code> 迴圈能在眨眼之間把「隨機抽 23 個生日」這件事重複執行 10,000 次並統計比例！",
          },
          {
            tone: "sky",
            label: "三種日常自動化迴圈原型",
            body: "① <strong>批次處理</strong>（群發 50 張社團邀請函）；② <strong>條件儲蓄</strong>（每週存 350 元，<code>while</code> 存到演唱會門票錢為止）；③ <strong>串流分析</strong>（掃描整張 Spotify 歌單計算平均 BPM 與最高能量曲目）。",
          },
        ],
        anatomy: {
          title: "range(start, stop, step) 精準邊界公式",
          code: `list(range(5))          # [0, 1, 2, 3, 4]      -> 從 0 開始，共 5 個數，不含 5
list(range(1, 10, 2))   # [1, 3, 5, 7, 9]      -> 每次 +2，停在 10 之前
list(range(5, 0, -1))   # [5, 4, 3, 2, 1]      -> 倒數計時！步長 -1，不含 0`,
          lines: [
            "黃金口訣：「含頭、不含尾、看步長」。",
            "倒數計時忘記寫第三個參數 -1（例如 range(5, 0)）不會報錯，但會靜悄悄產出空清單 []，是非常常見的 Silent Bug！",
          ],
        },
        teacherNote: "先讓全班舉手猜 23 人生日悖論的機率，再跳下一頁直接跑萬次蒙地卡羅模擬，現場反差感極強！",
      },
      {
        id: "w04-s02",
        step: "互動實驗",
        kind: "experiment",
        widget: "monte-carlo",
        title: "即時萬次實驗室：親眼見證大數法則如何收斂到理論值！",
        lead: "調整下方實驗主題（生日悖論 / 連擲兩顆骰子點數和 / 1% 機率抽卡 100 抽至少中 1 張）與模擬次數（100 次 vs 10,000 次），觀察「直覺猜測 vs 實測頻率 vs 數學理論值」的差距：",
        callout: {
          tone: "mint",
          title: "AI 時代的交叉驗證法",
          text: "以後問 AI 一個機率或統計問題時，別盲信它推導的數學公式——自己寫 10 行 Python 跑 10,000 次蒙地卡羅模擬！如果 AI 公式算 35% 但你的模擬跑出 63.4%，你立刻就能抓包 AI 算錯了！",
        },
        teacherNote: "帶學生從 100 次切到 10,000 次，觀察波動收斂（大數法則），並連結到『抽卡 1% 抽 100 次不是 100%，而是 1 - 0.99^100 ≈ 63.4%』！",
      },
      {
        id: "w04-s03",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r08",
        title: "必考識讀對決：`break` vs `continue` 差一字結果差多少？",
        lead: "請仔細比較這兩段幾乎長得一模一樣的程式碼，逐輪追蹤變數 `c` 的最終值：",
        code: `c1 = 0
for i in range(10):
    if i == 5:
        break
    c1 += 1

c2 = 0
for i in range(10):
    if i == 5:
        continue
    c2 += 1
print(c1, c2)`,
        question: "執行完後會印出哪一組 `(c1, c2)`？",
        options: [
          "5 9",
          "6 9",
          "5 10",
          "4 9",
        ],
        correct: 0,
        trace: [
          "第一段（break）：i = 0, 1, 2, 3, 4 時 c1 共加了 5 次；當 i == 5 碰到 break 立刻強制離開迴圈 → c1 = 5。",
          "第二段（continue）：i = 0..4 加 5 次；i == 5 碰到 continue 跳過本次 c2 += 1 但迴圈繼續；i = 6, 7, 8, 9 再加 4 次 → c2 = 9。",
        ],
        takeaway: "break = 按下緊急逃生鈕直接離場；continue = 這一輪先略過，下一輪照常上場！",
      },
      {
        id: "w04-s04",
        step: "思考挑戰",
        kind: "bebras",
        bebrasId: "b04",
        title: "流程追蹤挑戰：醫學樣本搖晃機最後到底搖了幾次？",
        lead: "還記得演算法的第四條鐵律「有限性（必須停得下來）」嗎？仔細追蹤這台實驗室自動搖晃機的控制程式：",
        story: "實驗室的樣本搖晃機共有 8 行控制指令：\n1: 設定 count = 0\n2: 若 溫度 < 30°C，往第 3 行；否則往第 8 行\n3: 開啟加熱器 1 分鐘（溫度 +2°C）\n4: 若 count >= 3，往第 8 行\n5: 若 溫度 >= 25°C，往第 6 行；否則回到第 2 行\n6: 啟動風扇降溫（溫度 -2°C）\n7: 回到第 2 行\n8: 搖晃樣本 1 次並結束。\n假設起始溫度剛好是 26°C，請問這台機器最後搖晃了幾次？",
        visualType: "shaker-loop",
        question: "起始溫度為 26°C 時，這台搖晃機最後會搖晃幾次？",
        options: [
          "0 次（陷入無窮迴圈，永遠到不了第 8 行！）",
          "1 次",
          "3 次",
          "2 次",
        ],
        correct: 0,
        hint: "把起始溫度 26°C 帶進去逐行模擬：第 2 行 (26<30) → 第 3 行變 28°C → 第 4 行 (count=0) → 第 5 行 (28>=25) → 第 6 行變回 26°C → 第 7 行回到第 2 行！發現什麼可怕的事了嗎？",
        explain: "答案是 0 次！系統完美卡死在「2 → 3 (26→28°C) → 4 → 5 → 6 (28→26°C) → 7 → 2」的無窮迴圈裡，溫度永遠在 26°C 與 28°C 之間震盪、count 也永遠是 0，第 8 行徹底變成永遠不會被執行的死碼（Dead Code）！寫 while 迴圈時，一定要確認「迴圈內部的狀態變數確實會一步步逼近終止條件」！",
        notePrompt: "如果你是設備工程師，你會怎麼修改上面的第 2～7 行（只需改 1 處），讓機器不會卡死在無窮迴圈？",
      },
      {
        id: "w04-s05",
        step: "深入觀念",
        kind: "concept",
        title: "雙重迴圈矩陣 × 遊戲 2D 拋物線物理模擬",
        lead: "當迴圈裡面再包一層迴圈（Nested Loop），或每一幀（Frame）更新物體座標時，我們就擁有了創造 2D 地圖、圖像與遊戲物理引擎的能力：",
        heroImage: "/assets/knight-physics-coord.jpg",
        cards: [
          {
            tone: "plum",
            label: "雙重迴圈：外層走「列 Row」，內層走「欄 Col」",
            body: "外層跑 4 次（<code>r = 1..4</code>）、內層跑 5 次（<code>c = 1..5</code>），總共會執行 <code>4 × 5 = 20</code> 次！這就像時針走 1 格、分針走完整整一圈。",
          },
          {
            tone: "sky",
            label: "遊戲引擎的祕密：離散時間步進（Euler Integration）",
            body: "每一秒（或每 1/60 秒）只做三行超簡潔的變數覆蓋：<br><code>x = x + vx</code><br><code>y = y + vy</code><br><code>vy = vy + ay</code>（重力加速度 <code>ay = -9.8</code> 會不斷把上升速度拉下來，自然畫出完美拋物線！）",
          },
          {
            tone: "coral",
            label: "座標系 Y 軸正負方向陷阱！",
            body: "數學課本的 Y 軸是「往上為正」，所以重力 <code>ay &lt; 0</code>；但網頁 Canvas / Pygame 螢幕座標的 Y 軸通常是「往下為正」，這時重力反而要設 <code>ay &gt; 0</code>！寫遊戲物理前一定要先確認座標原點與正方向。",
          },
        ],
        anatomy: {
          title: "負數最大值地雷：初始化千萬別寫 `best = 0`！",
          code: `temps = [-12, -5, -18, -3, -9]
best = temps[0]          # 正確！用第一筆資料當擂台主（-12）
for t in temps:
    if t > best:
        best = t
print("最高溫:", best)   # -3（若誤設 best = 0 會錯印出 0！）`,
          lines: [
            "這是新手與部分偷懶 AI 最常犯的邏輯錯誤之一。",
            "只要陣列不為空，找最大值／最小值一律用第一個元素 temps[0] 初始化！",
          ],
        },
        teacherNote: "請學生用筆算出：從 (0,0) 以 Vx=4, Vy=3 移動（無重力）2 秒後的座標 (8, 6)，再加重力 ay=-2 看軌跡怎麼彎曲落地。",
      },
      {
        id: "w04-s06",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r09",
        title: "識讀考驗 2：雙重迴圈到底印了幾顆星星？",
        lead: "注意看內層迴圈的上限竟然依賴外層變數 `i`！算算看 `count` 最後是多少：",
        code: `count = 0
for i in range(1, 5):
    for j in range(i):
        count += 1
print(count)`,
        question: "程式執行結束後，`count` 的值是多少？",
        options: [
          "16",
          "10",
          "15",
          "6",
        ],
        correct: 1,
        trace: [
          "i = 1 → j 跑 range(1) 共 1 次",
          "i = 2 → j 跑 range(2) 共 2 次",
          "i = 3 → j 跑 range(3) 共 3 次",
          "i = 4 → j 跑 range(4) 共 4 次（range(1, 5) 不含 5！）",
          "總計 1 + 2 + 3 + 4 = 10 次！",
        ],
        takeaway: "看到雙重迴圈時，把外層每一輪內層跑的次數列成小表相加，永遠不會算錯！",
      },
      {
        id: "w04-s07",
        step: "實作關卡",
        kind: "code",
        labId: "d22a",
        title: "實作 1：用 while 迴圈計算「存到目標金額需要幾週」",
        lead: "每週固定存錢並加上額外獎勵，用 `while` 計算最快第幾週可以達成目標，並防範「每週存 0 元變成無窮迴圈」的漏洞！",
        desc: "完成 <code>weeks_to_goal(target, weekly_save)</code>：① 若 <code>target &lt;= 0</code> 回傳 <code>0</code>；② 若 <code>weekly_save &lt;= 0</code> 回傳 <code>-1</code>（避免無窮迴圈！）；③ 否則用 <code>while</code> 累積直到 <code>saved &gt;= target</code>，回傳總週數。",
        starter: `def weeks_to_goal(target, weekly_save):
    if target <= 0:
        return 0
    if weekly_save <= 0:
        return -1
    # TODO：用 while 迴圈計算需要幾週存到 target
    saved = 0
    weeks = 0
    return weeks

print("存 2800 元（每週 350）需幾週:", weeks_to_goal(2800, 350))`,
        solution: `def weeks_to_goal(target, weekly_save):
    if target <= 0:
        return 0
    if weekly_save <= 0:
        return -1
    saved = 0
    weeks = 0
    while saved < target:
        saved += weekly_save
        weeks += 1
    return weeks`,
        hint: "while saved < target: 裡面每輪做 saved += weekly_save 與 weeks += 1。",
        tests: [
          { label: "存 2800 每週 350 -> 8 週", expr: "weeks_to_goal(2800, 350)", expected: "8" },
          { label: "存 1000 每週 300 -> 4 週（第 3 週只有 900）", expr: "weeks_to_goal(1000, 300)", expected: "4" },
          { label: "防無窮迴圈：weekly_save=0 -> -1", expr: "weeks_to_goal(1000, 0)", expected: "-1" },
          { label: "目標已達成 target=0 -> 0", expr: "weeks_to_goal(0, 300)", expected: "0" },
        ],
      },
      {
        id: "w04-s08",
        step: "實作關卡",
        kind: "code",
        labId: "d24a",
        title: "實作 2：雙重迴圈生成 4×5 乘法矩陣",
        lead: "用雙重迴圈建立二維串列（List of Lists），每個格子 `(r, c)` 存入 `r * c`：",
        desc: "完成 <code>mult_table(rows, cols)</code>：回傳一個 <code>rows</code> 列、每列 <code>cols</code> 欄的 2D 串列，第 <code>r</code> 列第 <code>c</code> 欄的值為 <code>r * c</code>（<code>r</code> 從 1 到 <code>rows</code>，<code>c</code> 從 1 到 <code>cols</code>）。",
        starter: `def mult_table(rows, cols):
    grid = []
    # TODO：外層 r in range(1, rows + 1)，內層 c in range(1, cols + 1)
    return grid

for row in mult_table(4, 5):
    print(row)`,
        solution: `def mult_table(rows, cols):
    grid = []
    for r in range(1, rows + 1):
        line = []
        for c in range(1, cols + 1):
            line.append(r * c)
        grid.append(line)
    return grid`,
        hint: "外層每輪開一個新清單 line = []，內層把 r * c 放進 line，內層結束後 grid.append(line)。",
        tests: [
          { label: "2x3 矩陣正確", expr: "mult_table(2, 3)", expected: "[[1, 2, 3], [2, 4, 6]]" },
          { label: "4x5 最後一列正確", expr: "mult_table(4, 5)[3]", expected: "[4, 8, 12, 16, 20]" },
          { label: "1x1 矩陣為 [[1]]", expr: "mult_table(1, 1)", expected: "[[1]]" },
        ],
      },
      {
        id: "w04-s09",
        step: "實作關卡",
        kind: "code",
        labId: "d24b",
        title: "實作 3：寫出你的第一個 2D 拋物線落地模擬引擎！",
        lead: "結合 `while` 與重力加速度，模擬一顆從 `(0, 0)` 以初速度 `(vx, vy)` 拋出的球，每一秒更新位置直到落地（`y <= 0`）：",
        desc: "完成 <code>simulate_throw(vx, vy, gravity=-10)</code>：起始 <code>x=0, y=0, steps=0</code>；每步依序執行 <code>x += vx</code>、<code>y += vy</code>、<code>vy += gravity</code>、<code>steps += 1</code>，只要 <code>y &gt; 0</code> 就繼續飛（為防無窮迴圈，最多模擬 1000 步）。回傳字典 <code>{\"steps\": steps, \"landing_x\": x}</code>。",
        starter: `def simulate_throw(vx, vy, gravity=-10):
    x, y, steps = 0, 0, 0
    # TODO：至少飛出第 1 步，之後只要 y > 0 且 steps < 1000 就繼續更新座標與速度
    return {"steps": steps, "landing_x": x}

print(simulate_throw(5, 20, -10))`,
        solution: `def simulate_throw(vx, vy, gravity=-10):
    x, y, steps = 0, 0, 0
    while steps < 1000:
        x += vx
        y += vy
        vy += gravity
        steps += 1
        if y <= 0:
            break
    return {"steps": steps, "landing_x": x}`,
        hint: "因為起點 y=0，如果直接寫 while y > 0 會一步都不跑！改成 while steps < 1000，更新完座標後判斷 if y <= 0: break！",
        tests: [
          { label: "vx=5, vy=20, g=-10 -> 飛 5 步落地於 x=25", expr: "simulate_throw(5, 20, -10)", expected: "{'steps': 5, 'landing_x': 25}" },
          { label: "vx=4, vy=10, g=-10 -> 飛 3 步落地於 x=12", expr: "simulate_throw(4, 10, -10)", expected: "{'steps': 3, 'landing_x': 12}" },
        ],
      },
    ],
    assignment: {
      id: "hw-w04",
      title: "作業 04｜10,000 次蒙地卡羅機率實驗 vs AI 數學公式對決（AI 協作任務）",
      summary: "任選一個反直覺機率題（生日悖論、三門問題 Monty Hall、或 1% 抽卡 100 抽保底分析），親手用 Python 跑 10,000 次模擬，再請 AI 給出嚴謹數學公式，對照兩者誤差並審查 AI 推導過程！",
      scenario: "很多遊戲玩家相信「1% 機率的卡抽 100 次就應該 100% 抽到」，或相信「三門問題換不換門機率都一樣是 50%」。請用 Python 的 random 模組寫出 10,000 次獨立隨機實驗，把實測勝率印出來，並與 AI 推導的數學理論值做定量比較（誤差應在 ±1.5% 以內）。",
      starterCode: `import random

# 作業 04：三門問題（Monty Hall）或生日悖論 10,000 次蒙地卡羅實驗
def run_monty_hall(trials=10000, switch_door=True):
    wins = 0
    for _ in range(trials):
        car = random.randint(0, 2)
        pick = random.randint(0, 2)
        # 主持人打開一扇「不是車、也沒被選中」的山羊門
        # 若換門（switch_door=True）：只有原本「沒選中車」時換門才會贏！
        if switch_door:
            if pick != car:
                wins += 1
        else:
            if pick == car:
                wins += 1
    return round((wins / trials) * 100, 2)

# TODO：也可改寫成你感興趣的主題（例如生日悖論 / 抽卡模擬）並加入 random.seed(42) 讓結果可重現！
print("堅持不換門勝率:", run_monty_hall(10000, False), "%")
print("聽話換一扇勝率:", run_monty_hall(10000, True), "%")`,
      rubric: [
        "模擬正確性：執行至少 10,000 次獨立隨機試驗，結果與理論機率誤差小於 ±1.5%。",
        "實驗設計：清楚列出「直覺預測 vs 10,000 次實測 vs 數學理論值」三組數字與分析。",
        "AI 協作與審查：記錄你請 AI 解釋背後數學公式的過程，並確認自己已用白話文講解清楚為何直覺會失準。",
      ],
      aiPromptGuide: "範例提問思路：「我用 Python 跑了 10,000 次蒙地卡羅模擬，得到不換門勝率約 33.4%、換門約 66.6%。請幫我用高中生聽得懂的條件機率推導這兩個理論值，並幫我想一個『如果改成 100 扇門、主持人開 98 扇山羊門』的直覺比喻。」",
    },
  });
})();
