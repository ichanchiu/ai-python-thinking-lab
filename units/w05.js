// Workshop 05: Lists, Slicing, Reference Aliasing, 2D Grid Dynamic Programming, Dicts & Anti-eval() Security
(function () {
  "use strict";
  window.LP_COURSE.registerUnit({
    id: "w05-collections-dp-security",
    order: 5,
    badge: "主題工作坊 05",
    themeColor: "#1a9b74",
    shortTitle: "資料結構、2D 最佳路徑與資安防線",
    title: "幫 Spotify 歌單與機器人設計大腦：切片、動態規劃與拒絕 `eval()`",
    subtitle: "掌握串列切片與參考別名地雷、用動態規劃破解 5×5 糖果最佳路徑、學會字典 O(1) 查詢與防呆資安解析！",
    heroImage: "/assets/bebras-beaver-workshop.jpg",
    duration: "含切片尺規互動、5×5 糖果路徑互動盤、程式碼識讀與多道實作關卡",
    tags: ["List 切片", "別名拷貝陷阱", "2D 陣列與 DP", "Dict 鍵值查詢", "try/except 與資安"],
    keyTakeaways: [
      "串列同時支援正索引 `0..n-1` 與負索引 `-n..-1`；切片 `[start:stop:step]` 永遠含頭不含尾，`[::-1]` 可一鍵反轉。",
      "別名陷阱（Aliasing）：`b = a` 不會複製清單，只是幫同一條清單貼第二張標籤！要獨立副本必須用 `a.copy()` 或 `a[:]`。",
      "`list.sort()` 是原地修改並回傳 `None`；想拿到排好序的新清單要用 `sorted(list)`。",
      "2D 網格最佳路徑不能只看眼前（貪婪會近視！），要用動態規劃（DP）記住「走到每一格的歷史最大總分」。",
      "永遠禁止對使用者輸入使用 `eval()`（會引發遠端程式碼執行漏洞），請改用 `map(int, ...)` + `try / except ValueError`！",
    ],
    slides: [
      {
        id: "w05-s01",
        step: "真實結構",
        kind: "concept",
        title: "如何幫 10,000 首歌建貨架？串列切片與「參考別名」超級地雷",
        lead: "當資料從 1 個變數變成整個歌單、班級名單或遊戲背包，你需要 `list`（有序貨架）與 `dict`（貼標籤的資料卡）。但剛學 `list` 時有兩個連工程師都常中招的暗礁：",
        heroImage: "/assets/bebras-beaver-workshop.jpg",
        cards: [
          {
            tone: "plum",
            label: "雙向索引與切片公式 `songs[start:stop:step]`",
            body: "假設 <code>s = [\"A\", \"B\", \"C\", \"D\", \"E\"]</code>：<br>正編號 <code>0, 1, 2, 3, 4</code>；負編號 <code>-5, -4, -3, -2, -1</code>。<br><code>s[1:4]</code> 切出 <code>[\"B\", \"C\", \"D\"]</code>（含 1 不含 4）；<code>s[-1]</code> 秒拿最後一首；<code>s[::-1]</code> 直接整串反轉！",
          },
          {
            tone: "coral",
            label: "暗礁 1：參考別名（Aliasing）——改 B 竟然害 A 一起壞掉！",
            body: "寫 <code>backup = playlist</code> 時，Python <strong>並沒有複製一份新清單</strong>，而是讓兩個名字指向記憶體裡「同一條清單」！修改 <code>backup.append(\"X\")</code> 會連原本的 <code>playlist</code> 一起被改掉！正確複製要寫 <code>backup = playlist.copy()</code>。",
          },
          {
            tone: "amber",
            label: "暗礁 2：`scores.sort()` 回傳的是 `None`！",
            body: "新手常寫 <code>ranked = scores.sort()</code>，結果 <code>ranked</code> 竟然變成 <code>None</code>！因為 <code>.sort()</code> 是直接把原本清單原地排好；要保留原清單並產生新排序清單，請寫 <code>ranked = sorted(scores)</code>。",
          },
        ],
        teacherNote: "一定要提醒學生：以後看到變數莫名變成 None，90% 是誤把 .sort() 或 .append() 的回傳值設給變數！",
      },
      {
        id: "w05-s02",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r10",
        title: "識讀考驗 1：別名陷阱與切片反轉雙重考驗",
        lead: "盯緊記憶體裡究竟有幾條清單！預測下面 5 行程式會印出什麼：",
        code: `a = [10, 20, 30]
b = a
c = a.copy()
b.append(40)
print(len(a), len(c))`,
        question: "最後一行會印出哪一組長度？",
        options: [
          "3 3",
          "4 3",
          "4 4",
          "3 4",
        ],
        correct: 1,
        trace: [
          "b = a 讓 b 和 a 指向記憶體裡「同一條」清單；c = a.copy() 則獨立複製了一條全新清單 [10, 20, 30]。",
          "b.append(40) 修改了共用的那條清單 → a 和 b 都變成 [10, 20, 30, 40]（長度 4）！",
          "c 是獨立副本，完全不受影響，長度維持 3 → 印出 4 3。",
        ],
        takeaway: "串列是「可變物件（Mutable）」，想備份永遠用 .copy() 或切片 a[:]！",
      },
      {
        id: "w05-s03",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r11",
        title: "識讀考驗 2：字串切片密碼（含頭不含尾＋倒轉）",
        lead: "字串也能像串列一樣做切片！快速心算以下兩個切片結果：",
        code: `s = "bebras"
print(s[2:4], s[::-1])`,
        question: "這行程式會印出什麼？",
        options: [
          "bra sarbeb",
          "br sarbeb",
          "eb sarbeb",
          "br bebras",
        ],
        correct: 1,
        trace: [
          "索引對應：0='b', 1='e', 2='b', 3='r', 4='a', 5='s'。",
          "s[2:4] 取索引 2 和 3（不含 4）→ \"br\"。",
          "s[::-1] 步長 -1 從尾掃到頭 → \"sarbeb\"。",
        ],
        takeaway: "檢查迴文（Palindrome）在 Python 只要一行 s == s[::-1]，就是靠負步長切片！",
      },
      {
        id: "w05-s04",
        step: "思考挑戰",
        kind: "bebras",
        bebrasId: "b05",
        title: "2D 陣列與動態規劃挑戰：5×5 糖果收集機器人最多撿幾顆？",
        lead: "這題是經典演算法「動態規劃（Dynamic Programming）」的完美入門！只看眼前最大數字（貪婪法）會中陷阱喔：",
        story: "一台機器人要從 5×5 網格的「左下角起點 S (0)」走到「右上角終點 F (0)」，規定每一步只能往右 (→) 或往上 (↑)，不能回頭。網格從最上面第 0 列到最下面第 4 列的糖果數量如下：\n列0：[2, 0, 1, 1, F(0)]\n列1：[1, 2, 0, 2, 3]\n列2：[2, 2, 0, 2, 1]\n列3：[3, 1, 0, 2, 0]\n列4：[S(0), 0, 1, 3, 0]\n請問機器人最多總共可以收集到幾顆糖果？",
        visualType: "candy-5x5",
        question: "從左下 S 走到右上 F（只能往右或往上），最多可以收集幾顆糖果？",
        options: [
          "12 顆",
          "13 顆",
          "14 顆",
          "15 顆",
        ],
        correct: 2,
        hint: "用動態規劃法：站在任何一格，你只能從「左邊那格」或「下面那格」走過來！所以到每一格的最大收穫 = 本格糖果 + max(左邊最大收穫, 下面最大收穫)。從左下角一格格往右上填出 DP 表！",
        explain: "答案是 14 顆！最佳路線是 S(0) → 上 3 → 上 2 → 右 2 → 上 2 → 右 0 → 右 2 → 右 3 → 上 F(0)，總和 3+2+2+2+0+2+3 = 14 顆！如果只用貪婪思維看下一步誰大，在中間很容易被 0 擋住或錯過右側的 2+3 寶藏區；DP 透過記錄每個子問題的最佳解，保證 100% 找到全域最大值！",
        notePrompt: "用你自己的話寫下：如果這張網格從 5×5 放大成 100×100，暴力窮舉所有路線會超過宇宙原子數量，為什麼 DP 表卻能在 0.01 秒內算完？",
      },
      {
        id: "w05-s05",
        step: "字典與資安",
        kind: "concept",
        title: "字典 `dict` 鍵值引擎 × 為什麼工程師嚴禁 `eval()`？",
        lead: "現實世界的 API（包括你現在使用的這個網站！）傳遞資料用的幾乎全是 JSON——在 Python 裡就是「字典 `dict` 與串列 `list` 的組合」。而解析外部輸入時，更要守住第一道資安防線：",
        cards: [
          {
            tone: "mint",
            label: "字典 `dict`：用「鑰匙 Key」瞬間 O(1) 取出資料",
            body: "<code>song = {\"title\": \"Night\", \"bpm\": 124, \"mood\": \"chill\"}</code><br>直接寫 <code>song[\"album\"]</code> 若鍵不存在會當機（<code>KeyError</code>）；改寫 <code>song.get(\"album\", \"單曲\")</code> 則安全回傳預設值，永遠不炸掉！",
          },
          {
            tone: "plum",
            label: "詞頻統計萬用公式（NLP 與資料分析必背！）",
            body: "<code>counts = {}</code><br><code>for w in words: counts[w] = counts.get(w, 0) + 1</code><br>只要 3 行程式碼，就能統計整篇英文作文裡每個單字出現了幾次！",
          },
          {
            tone: "coral",
            label: "資安警報：為什麼絕對禁止 `eval(input())`？",
            body: "網路上有些舊教材會教用 <code>eval(input())</code> 把輸入直接轉數字或清單——這是極度危險的<strong>遠端程式碼執行（RCE）漏洞</strong>！只要惡意使用者輸入 <code>__import__('os').system('rm -rf /')</code>，<code>eval()</code> 就會乖乖把惡意指令當程式執行！",
          },
          {
            tone: "sky",
            label: "專業防呆標準寫法：`try / except ValueError`",
            body: "把使用者輸入拆字轉型時，改寫 <code>list(map(int, text.split()))</code> 並包進 <code>try ... except ValueError:</code>，遇到亂碼優雅提示錯誤、絕不執行任意程式！",
          },
        ],
        teacherNote: "可以告訴學生：我們這個課程平台本身的後端在 Cloudflare 上處理所有 API 請求時，也是用 JSON.parse + 嚴格型態檢查，絕不用 eval()！",
      },
      {
        id: "w05-s06",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r12",
        title: "識讀考驗 3：字典 `.get()` 詞頻統計追蹤",
        lead: "追蹤這段短短 4 行的詞頻統計程式，看清楚最後 `counts` 字典裡存了什麼：",
        code: `words = ["ai", "py", "ai", "data", "ai"]
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts.get("ai", 0), counts.get("java", 0))`,
        question: "最後一行會印出什麼？",
        options: [
          "3 KeyError",
          "3 0",
          "3 None",
          "1 0",
        ],
        correct: 1,
        trace: [
          "跑完迴圈後 counts = {'ai': 3, 'py': 1, 'data': 1}。",
          "counts.get('ai', 0) 找到鍵 'ai'，回傳 3。",
          "counts.get('java', 0) 找不到鍵 'java'，安全回傳第二個參數預設值 0（不會報 KeyError）！",
        ],
        takeaway: "讀取可能不存在的字典鍵時，養成反射動作使用 .get(key, default)！",
      },
      {
        id: "w05-s07",
        step: "實作關卡",
        kind: "code",
        labId: "d31a",
        title: "實作 1：寫出 5×5（與任意大小）糖果機器人 DP 最佳路徑演算法！",
        lead: "剛才用手算出 5×5 是 14 顆，現在親手把動態規劃寫成 Python，讓你的演算法能瞬間秒殺任意大小網格！",
        desc: "完成 <code>max_candies(grid)</code>：<code>grid</code> 為 R×C 的二維整數串列，起點在左下角 <code>(R-1, 0)</code>，終點在右上角 <code>(0, C-1)</code>，每步只能往右或往上，回傳能收集到的最大糖果總數。",
        starter: `def max_candies(grid):
    R, C = len(grid), len(grid[0])
    dp = [[0] * C for _ in range(R)]
    # TODO：從最下面一列 (R-1) 往上走到 0，每列從左 0 往右走到 C-1
    # 每一格 dp[r][c] = grid[r][c] + max(左邊 dp[r][c-1], 下面 dp[r+1][c])（注意邊界！）
    return dp[0][C - 1]

sample = [
    [2, 0, 1, 1, 0],
    [1, 2, 0, 2, 3],
    [2, 2, 0, 2, 1],
    [3, 1, 0, 2, 0],
    [0, 0, 1, 3, 0],
]
print("5x5 最多糖果:", max_candies(sample))`,
        solution: `def max_candies(grid):
    R, C = len(grid), len(grid[0])
    dp = [[0] * C for _ in range(R)]
    for r in range(R - 1, -1, -1):
        for c in range(C):
            from_left = dp[r][c - 1] if c > 0 else 0
            from_down = dp[r + 1][c] if r < R - 1 else 0
            dp[r][c] = grid[r][c] + max(from_left, from_down)
    return dp[0][C - 1]`,
        hint: "外層用 for r in range(R - 1, -1, -1):（從最底列往上走），內層用 for c in range(C):（從左往右走），邊界外的值視為 0。",
        tests: [
          { label: "5x5 經典題最大收穫 == 14", expr: "max_candies([[2,0,1,1,0],[1,2,0,2,3],[2,2,0,2,1],[3,1,0,2,0],[0,0,1,3,0]])", expected: "14" },
          { label: "2x2 網格 [[1,5],[0,2]] == 7", expr: "max_candies([[1, 5], [0, 2]])", expected: "7" },
          { label: "單格 [[9]] == 9", expr: "max_candies([[9]])", expected: "9" },
        ],
      },
      {
        id: "w05-s08",
        step: "實作關卡",
        kind: "code",
        labId: "d34a",
        title: "實作 2：Spotify 歌單字典分析器（找最熱血的歌與平均 BPM）",
        lead: "處理真實世界中常見的「字典串列（List of Dicts）」資料，找出 BPM 最高的歌名與整份歌單平均 BPM：",
        desc: "完成 <code>analyze_playlist(songs)</code>：<code>songs</code> 為串列，每筆為 <code>{\"title\": ..., \"bpm\": ...}</code>。若歌單為空回傳 <code>{\"top_song\": None, \"avg_bpm\": 0}</code>；否則回傳 BPM 最高的歌名與四捨五入到小數第 1 位的平均 BPM。",
        starter: `def analyze_playlist(songs):
    if not songs:
        return {"top_song": None, "avg_bpm": 0}
    # TODO：找出 bpm 最高的歌曲標題，並算出平均 bpm（round(..., 1)）
    return {"top_song": "", "avg_bpm": 0}

demo = [
    {"title": "Sunset Drive", "bpm": 108},
    {"title": "Neon Rush", "bpm": 142},
    {"title": "Lofi Rain", "bpm": 85},
]
print(analyze_playlist(demo))`,
        solution: `def analyze_playlist(songs):
    if not songs:
        return {"top_song": None, "avg_bpm": 0}
    best = songs[0]
    total = 0
    for s in songs:
        total += s["bpm"]
        if s["bpm"] > best["bpm"]:
            best = s
    return {"top_song": best["title"], "avg_bpm": round(total / len(songs), 1)}`,
        hint: "記得先檢查 if not songs，避免 len(songs) == 0 造成除以零！用 best = songs[0] 追蹤最高 BPM 歌曲。",
        tests: [
          { label: "三首歌正確找到 Neon Rush 與平均 111.7", expr: "analyze_playlist([{'title':'Sunset','bpm':108},{'title':'Neon Rush','bpm':142},{'title':'Lofi','bpm':85}])", expected: "{'top_song': 'Neon Rush', 'avg_bpm': 111.7}" },
          { label: "空歌單防呆不除以零", expr: "analyze_playlist([])", expected: "{'top_song': None, 'avg_bpm': 0}" },
        ],
      },
      {
        id: "w05-s09",
        step: "實作關卡",
        kind: "code",
        labId: "d36a",
        title: "實作 3：拒絕 `eval()`！用 `try/except` 寫出安全整數解析器",
        lead: "使用者輸入一段用空白隔開的分數（例如 `\"85 92 abc 78\"`），請安全跳過非法文字，只擷取合法整數回傳：",
        desc: "完成 <code>safe_parse_ints(raw_text)</code>：將 <code>raw_text</code> 依空白切開，逐一嘗試 <code>int(tok)</code>，成功才加入結果清單，遇到 <code>ValueError</code> 則安全忽略不當機！",
        starter: `def safe_parse_ints(raw_text):
    nums = []
    for tok in str(raw_text).split():
        # TODO：用 try / except ValueError 安全轉型並 append
        pass
    return nums

print(safe_parse_ints("85 92 __import__('os') 78"))`,
        solution: `def safe_parse_ints(raw_text):
    nums = []
    for tok in str(raw_text).split():
        try:
            nums.append(int(tok))
        except ValueError:
            continue
    return nums`,
        hint: "把 nums.append(int(tok)) 放進 try: 區塊，except ValueError: 放 continue 即可安全過濾惡意字串！",
        tests: [
          { label: "過濾惡意注入字串只留合法數字", expr: "safe_parse_ints(\"85 92 __import__('os') 78\")", expected: "[85, 92, 78]" },
          { label: "含負數與零正常保留", expr: "safe_parse_ints('-5 0 100')", expected: "[-5, 0, 100]" },
          { label: "全亂碼安全回傳空清單 []", expr: "safe_parse_ints('hello world')", expected: "[]" },
        ],
      },
    ],
    assignment: {
      id: "hw-w05",
      title: "作業 05｜英文作文詞彙雷達分析器 × 資安防呆審查（AI 協作任務）",
      summary: "寫一個能分析英文短文的 Python 工具：自動清除標點符號與大小寫、過濾常見停用字（the, a, is, to, and），用 `dict` 算出高頻用字排行榜與詞彙多樣性比例（Unique Words / Total Words），並請 AI 進行極端輸入與資安審查。",
      scenario: "寫英文 Essay 時最怕整篇一直重複用同一個字（例如一直用 very、good、important）！請寫一個 essay_radar(text) 工具，幫作者瞬間抓出最常重複的 Top 3 關鍵詞與詞彙豐富度分數，並能安全處理空文章、滿滿標點符號或夾雜數字的髒資料。",
      starterCode: `# 作業 05：英文 Essay 詞彙多樣性與高頻用字雷達
STOP_WORDS = {"the", "a", "an", "is", "are", "to", "of", "and", "in", "it", "for", "on"}

def essay_radar(text):
    cleaned = ""
    for ch in str(text).lower():
        cleaned += ch if (ch.isalpha() or ch.isspace()) else " "
    words = [w for w in cleaned.split() if w not in STOP_WORDS]
    if not words:
        return {"total_words": 0, "unique_words": 0, "diversity_pct": 0.0, "top3": []}

    counts = {}
    for w in words:
        counts[w] = counts.get(w, 0) + 1

    # TODO：依出現次數由高到低排序，取出前 3 名 (word, count)
    ranked = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return {
        "total_words": len(words),
        "unique_words": len(counts),
        "diversity_pct": round((len(counts) / len(words)) * 100, 1),
        "top3": ranked[:3],
    }

sample_essay = """
AI tools are very powerful, and AI helps students test very big ideas!
However, students must verify AI code carefully because code bugs hide quietly.
"""
print(essay_radar(sample_essay))`,
      rubric: [
        "資料結構運用：正確使用 dict 累計詞頻、list 排序與切片，空輸入不發生除以零。",
        "功能擴充：自行新增至少 1 項進階指標（例如偵測「單字重複超過 3 次的警告清單」或平均單字長度）。",
        "AI 協作與資安審查：記錄你請 AI 挑戰邊界測資（例如含縮寫 don't、純符號、中英混雜）的過程與修改心得。",
      ],
      aiPromptGuide: "範例提問思路：「這是我寫的英文 Essay 詞彙分析器。請問如果文章中出現 don't、self-driving 或 emoji 時，目前的字元過濾邏輯會發生什麼問題？請提出 2 個具體改進方向，讓我決定要採納哪一個。」",
    },
  });
})();
