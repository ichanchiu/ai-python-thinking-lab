// Workshop 03: Boolean Algebra, Flowcharts, Short-Circuiting, AI Silent Bugs & Logical Deduction
(function () {
  "use strict";
  window.LP_COURSE.registerUnit({
    id: "w03-logic-and-silent-bugs",
    order: 3,
    badge: "主題工作坊 03",
    themeColor: "#6d3ec7",
    shortTitle: "布林邏輯與抓出 AI 沉默 Bug",
    title: "沒有報錯才最致命：決策流程圖、真值表與 AI 查帳實戰",
    subtitle: "學會布林運算優先序與短路求值、畫出嚴謹的條件流程圖，親手揪出 AI 折扣收銀機裡的 4 個沉默漏洞！",
    heroImage: "/assets/conditionals-switches.jpg",
    duration: "含真值表互動開關、AI 沉默 Bug 查帳台、邏輯解謎與實作關卡",
    tags: ["布林真值表", "短路求值", "條件流程圖", "Silent Bug 審查", "邏輯推理"],
    keyTakeaways: [
      "布林優先序為 `not` > `and` > `or`；不確定時務必加上括號，讓讀程式的人與 AI 都不會誤會。",
      "短路求值（Short-Circuit）：`x != 0 and 100 / x > 5` 會在左邊為 False 時立刻停手，避免除以零當機！",
      "`if / elif / else` 由上往下只進「第一個」符合的門——門檻高的條件一定要排前面，否則會變成永遠走不到的死路。",
      "最可怕的不是紅色 SyntaxError，而是「跑得動卻默默算錯錢」的 Silent Bug！",
    ],
    slides: [
      {
        id: "w03-s01",
        step: "真實情境",
        kind: "story",
        title: "演唱會檢票門禁：一個 `and` 寫成 `or`，VIP 通道瞬間失守",
        lead: "所有權限控管、電商折扣、遊戲過關條件，底層全都是由三個布林邏輯門（`and`、`or`、`not`）拼起來的。一個字寫錯，系統不會報錯，但規則直接崩盤！",
        heroImage: "/assets/conditionals-switches.jpg",
        cards: [
          {
            tone: "sky",
            label: "AND（而且）：全部都要 True 才放行",
            body: "例如領取 VIP 限定周邊：必須「已購票 <code>has_ticket</code>」<strong>AND</strong>「為會員 <code>is_member</code>」。只要缺一個，就是 <code>False</code>。",
          },
          {
            tone: "coral",
            label: "OR（或者）：只要有一個 True 就放行",
            body: "例如走快速通關道：只要「已購票」<strong>OR</strong>「為會員」其中之一成立就能進去，只有兩者皆為 <code>False</code> 才會被擋下。",
          },
          {
            tone: "plum",
            label: "NOT（反轉）與德摩根定律直覺",
            body: "「不是（已滿 18 歲 且 帶證件）」等價於「未滿 18 歲 <strong>或</strong> 沒帶證件」！記住：把 <code>not</code> 分配進括號時，<code>and</code> 與 <code>or</code> 要互換。",
          },
          {
            tone: "mint",
            label: "工程師必殺技：短路求值（Short-Circuit）",
            body: "<code>count &gt; 0 and total / count &gt;= 60</code>：當 <code>count</code> 是 0，左邊已經是 <code>False</code>，Python 知道整個 <code>and</code> 不可能為 True，直接跳過右邊，完美避免 <code>ZeroDivisionError</code>！",
          },
        ],
        teacherNote: "請學生用真值表口頭驗算四種 (T,T)、(T,F)、(F,T)、(F,F) 組合，再帶出短路求值為什麼在真實系統開發中超好用。",
      },
      {
        id: "w03-s02",
        step: "互動實驗",
        kind: "experiment",
        widget: "truth-switchboard",
        title: "動手撥開關：即時驗證權限真值表與條件流程圖",
        lead: "點按下方兩個條件開關（已購票 `has_ticket`、為會員 `is_member`），觀察三條邏輯通道與對應流程圖菱形判斷如何即時亮燈：",
        callout: {
          tone: "plum",
          title: "現在學「決策流程圖」才真正有意義！",
          text: "標準流程圖只有三個核心形狀：圓角矩形（開始／結束）、<strong>菱形（是非條件判斷 `if / elif`）</strong>、矩形（執行動作）。寫複雜 `if` 前先畫菱形決策樹，一眼就能發現漏掉哪一條分支！",
        },
        teacherNote: "這正是將流程圖移到布林條件單元後的最大好處——菱形節點直接對應 has_ticket 與 is_member 的 True/False 分岔。",
      },
      {
        id: "w03-s03",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r06",
        title: "識讀考驗 1：`if / elif` vs 兩個獨立 `if` 的巨大差別",
        lead: "很多人寫分級制度時，不小心把 `elif` 寫成兩個 `if`，看仔細以下這段程式會印出什麼：",
        code: `score = 92
tag = ""
if score >= 90:
    tag += "A"
if score >= 80:
    tag += "B"
print(tag)`,
        question: "當 `score = 92` 時，這段程式最後會印出什麼？",
        options: [
          "A",
          "B",
          "AB",
          "空字串",
        ],
        correct: 2,
        trace: [
          "第 3 行：第一個 if 檢查 92 >= 90 為 True → tag 變成 \"A\"。",
          "第 5 行：這是一個「全新的獨立 if」（不是 elif！），92 >= 80 同樣為 True → tag 再接上 \"B\" 變成 \"AB\"！",
        ],
        takeaway: "互斥分級（只能選一個結果）用 if / elif / else；可疊加條件（例如滿額折又加免運）才用多個獨立 if！",
      },
      {
        id: "w03-s04",
        step: "AI 查帳實戰",
        kind: "experiment",
        widget: "ai-bug-auditor",
        title: "抓出 AI 寫的 4 個沉默 Bug：折扣收銀機法醫鑑識！",
        lead: "下面這段程式碼是向 AI 下「幫我寫一個滿千打 9 折、滿三千打 8 折、VIP 再折 100 元的結帳函式」後產出的版本。<strong>它完全沒有語法錯誤，卻藏了 4 個會害店家賠錢或惹怒客人的 Silent Bug！</strong>點擊 4 位測試顧客親自查帳：",
        anatomy: {
          title: "AI 產出的「看似正常」收銀機程式碼（找碴！）",
          code: `def ai_checkout(amount, member):
    if amount >= 1000:            # Bug 1：把 1000 寫在 3000 前面，滿 3000 永遠進不了 8 折！
        price = amount * 0.9
    elif amount >= 3000:          # <-- 永遠走不到的死路（Dead Branch）
        price = amount * 0.8
    else:
        price = amount
    if member == "VIP":           # Bug 2：沒做 .strip().upper()，" vip " 被當成非會員！
        price = price - 100       # Bug 3：買 50 元折 100 元變成 -50，倒貼錢給客人！
    return price                  # Bug 4：完全沒攔截負數金額 (-500)！`,
          lines: [
            "這就是為什麼『AI 會寫程式，我們還是必須學運算思維與程式碼識讀』的鐵證！",
            "修法四步：① 最前面先攔截 amount <= 0；② 高門檻 >= 3000 排在 >= 1000 前面；③ 會員字串先 .strip().upper()；④ 用 max(0, price - 100) 保底不倒貼！",
          ],
        },
        teacherNote: "這頁是整門課的王牌橋段！讓學生點完 4 位顧客後，接著在後面的實作關卡親手把 4 個漏洞全部修好並通過自動裁判。",
      },
      {
        id: "w03-s05",
        step: "程式碼識讀",
        kind: "check",
        checkId: "r07",
        title: "識讀考驗 2：布林優先序地雷 `or` vs `and`",
        lead: "不要憑中文語氣猜！依照 Python 嚴格的優先序（`not` → `and` → `or`）推算結果：",
        code: `is_admin = True
has_key = False
is_open = False
print(is_admin or has_key and is_open)`,
        question: "這行程式會印出 `True` 還是 `False`？",
        options: [
          "True（因為先算 and，再算 or）",
          "False（因為從左到右算，最後 and False 變 False）",
          "會出現 SyntaxError 需要括號",
          "None",
        ],
        correct: 0,
        trace: [
          "Python 規定 and 的優先順序高於 or，所以等價於 is_admin or (has_key and is_open)。",
          "先算括號內：False and False → False。",
          "再算 True or False → True！",
        ],
        takeaway: "雖然規則是 and 先算，但好工程師永遠會主動加上括號寫清楚意圖，不讓隊友或自己踩雷！",
      },
      {
        id: "w03-s06",
        step: "思考挑戰",
        kind: "bebras",
        bebrasId: "b03",
        title: "邏輯推理挑戰：破解 9 位數迴文電子鎖！",
        lead: "寫條件式最強的能力，是把一堆文字限制轉成「縮小搜尋空間」的邏輯鎖鏈：",
        story: "實驗室的 9 位數電子密碼鎖同時符合以下 5 條鐵律：① 只使用 2、6、7、9 四種數字（每種至少出現 1 次）；② 數字 9 出現次數最少、數字 2 出現次數最多；③ 整組 9 位數是左右對稱的「迴文」；④ 任何相鄰兩位數都不能重複；⑤ 最後一位（尾數）是奇數。",
        visualType: "lock-9",
        question: "請問滿足全部 5 條邏輯條件的「唯一密碼」是哪一組？",
        options: [
          "926272629",
          "726292627",
          "762292267",
          "729262927",
        ],
        correct: 1,
        hint: "9 位數左右對稱，只有正中間第 5 位可以出現奇數次（1 次）！所以出現次數最少的 9 一定在正中間！再看尾數（同時也是頭數）必須是奇數，剩下哪個奇數？",
        explain: "唯一解是 726292627！推理鏈：① 左右對稱 9 位數，外圍 4 對都成雙出現（至少 2 次），只有正中間第 5 位能只出現 1 次 → 出現最少的 9 必在正中間（_ _ _ _ 9 _ _ _ _）；② 尾數必為奇數，9 已用完，故首尾必為 7（7 _ _ _ 9 _ _ _ 7）；③ 2 出現最多且相鄰不重複，4 個 2 只能放在偶數位（第 2、4、6、8 位）→ 7 2 _ 2 9 2 _ 2 7；④ 剩下的第 3、7 位自然填入 6 → 726292627！",
        notePrompt: "試著寫下：如果你要寫一個 Python 函式 `is_valid_lock(code)` 自動檢查這 5 條規則，你會先檢查哪一條來最快刷掉不合格密碼？",
      },
      {
        id: "w03-s07",
        step: "實作關卡",
        kind: "code",
        labId: "d16a",
        title: "實作 1：親手修補 AI 折扣收銀機的全部 4 個沉默 Bug！",
        lead: "剛才我們當法醫找出了 4 個漏洞，現在請親手寫出 100% 銅牆鐵壁的 `safe_checkout(amount, member)`：",
        desc: "規則：① 若 <code>amount &lt;= 0</code> 回傳 <code>0</code>；② 滿 3000 打 8 折（<code>* 0.8</code>），滿 1000 打 9 折（<code>* 0.9</code>），其餘原價；③ 若 <code>member</code> 去空白轉大寫後等於 <code>\"VIP\"</code>，再折 100 元，但最終金額不可低於 <code>0</code>（請四捨五入為整數 <code>round</code>）。",
        starter: `def safe_checkout(amount, member):
    # TODO 1：先攔截 <= 0 的異常金額
    # TODO 2：由高到低判斷滿 3000 / 滿 1000 折扣
    # TODO 3：清理 member 字串判斷 VIP，折 100 並保底 >= 0
    return 0

print(safe_checkout(4000, "normal"), safe_checkout(1200, " vip "), safe_checkout(50, "VIP"))`,
        solution: `def safe_checkout(amount, member):
    if amount <= 0:
        return 0
    if amount >= 3000:
        price = amount * 0.8
    elif amount >= 1000:
        price = amount * 0.9
    else:
        price = amount
    if str(member).strip().upper() == "VIP":
        price = max(0, price - 100)
    return round(price)`,
        hint: "記得把 amount >= 3000 放在 amount >= 1000 上面，VIP 折價用 max(0, price - 100) 確保不會變負數！",
        tests: [
          { label: "滿 4000 一般客打 8 折 -> 3200", expr: "safe_checkout(4000, 'normal')", expected: "3200" },
          { label: "滿 1200 + ' vip '（帶空白小寫）-> 980", expr: "safe_checkout(1200, ' vip ')", expected: "980" },
          { label: "買 50 元 VIP 不倒貼 -> 0", expr: "safe_checkout(50, 'VIP')", expected: "0" },
          { label: "負數金額 -500 防呆 -> 0", expr: "safe_checkout(-500, 'VIP')", expected: "0" },
        ],
      },
      {
        id: "w03-s08",
        step: "實作關卡",
        kind: "code",
        labId: "d17a",
        title: "實作 2：用 Python 自動驗證 9 位數迴文電子鎖！",
        lead: "人類靠大腦推理，工程師更進一步——寫一個驗證函式 `verify_lock(s)` 讓電腦用 5 條布林邏輯瞬間幫我們驗證任何 9 位數密碼！",
        desc: "完成 <code>verify_lock(s)</code>（<code>s</code> 為字串）：檢查 ① 長度 9 且只含 '2','6','7','9' 四種字元且四種皆出現；② 左右對稱 <code>s == s[::-1]</code>；③ 尾數為奇數（'7' 或 '9'）；④ 相鄰字元不重複；⑤ '9' 次數嚴格最少、'2' 次數嚴格最多。",
        starter: `def verify_lock(s):
    if len(s) != 9 or set(s) != {"2", "6", "7", "9"}:
        return False
    # TODO：補完迴文、尾數奇數、相鄰不重複、9 最少且 2 最多的判斷
    return False

print("726292627 ->", verify_lock("726292627"))
print("926272629 ->", verify_lock("926272629"))`,
        solution: `def verify_lock(s):
    if len(s) != 9 or set(s) != {"2", "6", "7", "9"}:
        return False
    if s != s[::-1]:
        return False
    if s[-1] not in ("7", "9"):
        return False
    for i in range(len(s) - 1):
        if s[i] == s[i + 1]:
            return False
    counts = {d: s.count(d) for d in "2679"}
    if not (counts["9"] < min(counts["2"], counts["6"], counts["7"])):
        return False
    if not (counts["2"] > max(counts["6"], counts["7"], counts["9"])):
        return False
    return True`,
        hint: "迴文用 s == s[::-1]；相鄰重複可用 for i in range(8): if s[i] == s[i+1]: return False；次數用 s.count('9') 比較！",
        tests: [
          { label: "唯一解 726292627 -> True", expr: "verify_lock('726292627')", expected: "True" },
          { label: "926272629（9 不是最少）-> False", expr: "verify_lock('926272629')", expected: "False" },
          { label: "762292267（相鄰重複）-> False", expr: "verify_lock('762292267')", expected: "False" },
          { label: "長度不足 72629 -> False", expr: "verify_lock('72629')", expected: "False" },
        ],
      },
      {
        id: "w03-s09",
        step: "實作關卡",
        kind: "code",
        labId: "d18a",
        title: "實作 3：演唱會三通道門禁決策引擎",
        lead: "把流程圖變成清楚易讀的程式：同時驗證購票狀態、會員身分與年齡限制：",
        desc: "完成 <code>gate_decision(has_ticket, is_member, age)</code>：① 若 <code>age &lt; 0</code> 回傳 <code>\"INVALID\"</code>；② 若未購票回傳 <code>\"DENY\"</code>；③ 已購票且為會員且滿 18 歲回傳 <code>\"VIP_LOUNGE\"</code>；④ 已購票且為會員（未滿 18）回傳 <code>\"FAST_TRACK\"</code>；⑤ 僅已購票回傳 <code>\"STANDARD\"</code>。",
        starter: `def gate_decision(has_ticket, is_member, age):
    # TODO：依照嚴謹條件順序實作門禁規則
    return "DENY"

print(gate_decision(True, True, 19))`,
        solution: `def gate_decision(has_ticket, is_member, age):
    if age < 0:
        return "INVALID"
    if not has_ticket:
        return "DENY"
    if is_member and age >= 18:
        return "VIP_LOUNGE"
    if is_member:
        return "FAST_TRACK"
    return "STANDARD"`,
        hint: "這叫『守衛子句（Guard Clauses）』寫法：先把異常（age < 0）和最直接淘汰（not has_ticket）提早 return，後面邏輯就會超平順不需要層層縮排！",
        tests: [
          { label: "異常年齡 -> INVALID", expr: "gate_decision(True, True, -1)", expected: "'INVALID'" },
          { label: "未購票會員 -> DENY", expr: "gate_decision(False, True, 20)", expected: "'DENY'" },
          { label: "滿 18 購票會員 -> VIP_LOUNGE", expr: "gate_decision(True, True, 18)", expected: "'VIP_LOUNGE'" },
          { label: "16 歲購票會員 -> FAST_TRACK", expr: "gate_decision(True, True, 16)", expected: "'FAST_TRACK'" },
          { label: "一般購票 -> STANDARD", expr: "gate_decision(True, False, 20)", expected: "'STANDARD'" },
        ],
      },
    ],
    assignment: {
      id: "hw-w03",
      title: "作業 03｜設計你的互動決策系統＋全組合死路掃描（AI 協作任務）",
      summary: "自選一個貼近你生活的決策主題（例如：選社團／挑讀書咖啡廳／週末活動推薦／遊戲配裝建議），寫出至少 3 個輸入條件、4 種以上結果的決策引擎，並寫迴圈自動掃描『所有輸入組合』證明沒有死路，再請 AI 幫你加 1 個隱藏彩蛋與找漏洞。",
      scenario: "很多新手寫完一堆 if/elif 後，根本不知道裡面有某條分支永遠不可能被觸發（Dead Branch）！請設計一個 decide(mood, budget, weather)（或自訂參數）的決策引擎，並寫一小段「全組合掃描測試」，把所有可能組合都丟進去跑一遍，印出每個結局分別被觸發了幾次！",
      starterCode: `# 作業 03：互動決策引擎 ＋ 全組合死路掃描驗證
def recommend_plan(energy, budget, is_rainy):
    # TODO：設計你的專屬規則（至少 4 種不同結局 + 1 個隱藏彩蛋 + 負數預算防呆！）
    if budget < 0:
        return "ERROR: 預算不能為負數"
    if is_rainy and budget >= 300:
        return "雨天質感咖啡廳刷題"
    elif is_rainy:
        return "居家手沖＋線上電影馬拉松"
    elif energy == "high" and budget >= 500:
        return "戶外探險＋特色早午餐"
    else:
        return "公園散步聽 Podcast"

# 全組合自動掃描（證明每一種結局都能被觸發，沒有死路！）
seen = {}
for e in ["low", "high"]:
    for b in [-10, 100, 350, 600]:
        for r in [False, True]:
            res = recommend_plan(e, b, r)
            seen[res] = seen.get(res, 0) + 1

print("共測試組合數:", sum(seen.values()), "| 觸發結局種數:", len(seen))
for k, v in seen.items():
    print(f"  - {k}: {v} 次")`,
      rubric: [
        "邏輯嚴謹度：規則清楚且無死路分支，負數或非法輸入能被守衛子句安全攔截。",
        "全組合驗證：利用掃描迴圈印出所有結局的觸發次數，證明每個分支皆可達。",
        "AI 協作與審查：記錄你請 AI 擴充隱藏彩蛋或邊界測試的對話，並標出你抓到或調整的 1 處邏輯。",
      ],
      aiPromptGuide: "範例提問思路：「這是我寫的決策函式與全組合掃描程式。請幫我設計 1 個有趣的隱藏彩蛋分支，但要求不能遮蔽我原本的任何一條 elif 分支，並解釋為什麼你的新條件應該插在這個位置。」",
    },
  });
})();
