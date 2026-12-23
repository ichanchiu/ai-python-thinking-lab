// Colab-Style Multi-Cell Interactive Python Notebook Engine (Pyodide Shared Kernel!)
(function (global) {
  "use strict";

  const STORAGE_KEY = "telearn_colab_notebook_v1";
  const HANDOFF_KEY = "telearn_lab_handoff_code";
  const HANDOFF_NB_KEY = "telearn_lab_handoff_nb";
  const FONT_STEPS = ["sm", "md", "lg", "xl"];

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  let pyodide = null;
  let pyReadyPromise = null;
  let mplLoaded = false;
  let cloudReady = false;
  let cloudSyncTimer = null;
  let execCounter = 0;
  let fontIdx = 1; // md (16px)
  let notebook = {
    title: "未命名筆記本.ipynb",
    updatedAt: null,
    cells: [],
  };
  const editors = new Map(); // cellId -> CodeMirror instance

  const TEMPLATES = {
    blank: {
      title: "未命名筆記本.ipynb",
      cells: [{ type: "code", source: "" }],
    },
    compound_chart: {
      title: "複利雪球折線圖.ipynb",
      cells: [
        {
          type: "note",
          source: "## 20 年複利雪球視覺實驗\n比較「每年存 24,000 元純存錢」vs「年化 7% 複利滾存」，按 `Shift + Enter` 立刻畫出折線圖！",
        },
        {
          type: "code",
          source: `years = list(range(1, 21))\nannual_save = 24000\n\nmoney = 0\ncompound = []\nfor y in years:\n    money = (money + annual_save) * 1.07\n    compound.append(round(money))\n\nprint(f"第 20 年總本金：{annual_save * 20:,} 元")\nprint(f"第 20 年複利累積：{compound[-1]:,} 元")\nplot_line(years, compound, title="每年存 24,000 元 × 7% 複利 20 年成長曲線", xlabel="第幾年", ylabel="累積金額 (元)")`,
        },
      ],
    },
    budget_chart: {
      title: "本週記帳長條圖.ipynb",
      cells: [
        {
          type: "note",
          source: "## 生活理財：用字典整理花費並一秒畫出長條圖\n直接把 `dict` 傳進 `plot_bar(spend)` 就能自動繪製長條圖！",
        },
        {
          type: "code",
          source: `spend = {"餐費": 680, "飲料": 260, "交通": 180, "文具": 120, "娛樂": 350}\ntotal = sum(spend.values())\ntop = max(spend, key=spend.get)\n\nprint(f"本週總支出：{total} 元｜最大開銷：{top}（{spend[top]} 元）")\nplot_bar(spend, title="本週各項花費統計（元）", ylabel="金額 (元)")`,
        },
      ],
    },
    scatter_chart: {
      title: "數據散佈圖實驗.ipynb",
      cells: [
        {
          type: "code",
          source: `# 觀察「讀書小時數」與「測驗分數」之間的關係\nhours = [1, 2, 2.5, 3, 4, 5, 5.5, 6, 7, 8]\nscores = [54, 62, 66, 71, 76, 82, 85, 88, 93, 96]\n\nplot_scatter(hours, scores, title="考前讀書時數 vs 測驗分數散佈圖", xlabel="讀書時數 (小時)", ylabel="測驗分數")`,
        },
      ],
    },
    tdd_assert: {
      title: "先寫assert驗收測資.ipynb",
      cells: [
        {
          type: "note",
          source: "## AI 時代工程師工作法：先寫規格與 `assert` 測資，再寫程式（或驗收 AI 程式碼）",
        },
        {
          type: "code",
          source: `# 步驟 1：先寫出函式骨架（尚未實作或貼入 AI 寫的草稿）\ndef parking_fee(mins):\n    if mins < 0:\n        return -1\n    if mins <= 30:\n        return 0\n    hours = (mins + 59) // 60\n    return min(240, hours * 40)\n\n# 步驟 2：寫下 5 組邊界與魔鬼測資（全部通過才算過關！）\nassert parking_fee(-5) == -1\nassert parking_fee(30) == 0\nassert parking_fee(31) == 40\nassert parking_fee(61) == 80\nassert parking_fee(500) == 240\nprint("5 組 assert 驗收測資全數綠燈通過！")`,
        },
      ],
    },
    three_modules: {
      title: "三模組迷你專題骨架.ipynb",
      cells: [
        {
          type: "note",
          source: "## 三模組系統架構骨架\n`check_input`（守門員防呆） → `solve_core`（純邏輯計算） → `render_output`（清楚輸出／畫圖）",
        },
        {
          type: "code",
          source: `def check_input(scores):\n    if not scores:\n        return None, "成績清單不能是空的！"\n    clean = [s for s in scores if 0 <= s <= 100]\n    if not clean:\n        return None, "沒有 0~100 之間的合法成績！"\n    return clean, None\n\ndef solve_core(clean):\n    return {\n        "count": len(clean),\n        "avg": round(sum(clean) / len(clean), 1),\n        "max": max(clean),\n        "min": min(clean),\n    }\n\ndef render_output(res):\n    print(f"有效筆數：{res['count']}｜平均：{res['avg']}｜最高：{res['max']}｜最低：{res['min']}")\n\nraw = [92, 85, -10, 76, 105, 88]\nclean, err = check_input(raw)\nif err:\n    print("攔截：", err)\nelse:\n    render_output(solve_core(clean))`,
        },
      ],
    },
  };

  function getTemplateByKey(key) {
    if (key && key.startsWith("builder_") && global.TE_PROJECTS?.buildFiveStageNotebook) {
      return global.TE_PROJECTS.buildFiveStageNotebook(key.slice("builder_".length));
    }
    if (TEMPLATES[key]) return TEMPLATES[key];
    if (global.TE_LAB_EXPORTERS?.STUDIO_TEMPLATES?.[key]) {
      return global.TE_LAB_EXPORTERS.STUDIO_TEMPLATES[key];
    }
    return null;
  }

  function uid() {
    return "c_" + Math.random().toString(36).slice(2, 9);
  }

  function showToast(msg) {
    const el = $("lab-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function setKernelStatus(mode, text) {
    const pill = $("lab-kernel-pill");
    const txt = $("lab-kernel-text");
    if (!pill || !txt) return;
    pill.className = `lab-badge ${mode}`;
    txt.textContent = text;
  }

  function setSyncHint(cls, text) {
    const el = $("lab-save-hint");
    if (!el) return;
    el.className = `lab-save-pill ${cls || ""}`.trim();
    el.textContent = text;
  }

  function buildNotebookPayload() {
    notebook.title = ($("nb-title")?.value || "未命名筆記本.ipynb").trim() || "未命名筆記本.ipynb";
    notebook.updatedAt = new Date().toISOString();
    return {
      title: notebook.title,
      updatedAt: notebook.updatedAt,
      cells: notebook.cells.map((c) => ({
        id: c.id,
        type: c.type,
        source: c.source,
        stdin: c.stdin || "",
        showStdin: Boolean(c.showStdin),
      })),
    };
  }

  async function flushCloudSync(payload) {
    if (!cloudReady || !global.LPShell || !global.LPShell.patchCloudState) return;
    setSyncHint("is-syncing", "雲端同步中…");
    try {
      const res = await global.LPShell.patchCloudState({ colabNotebook: payload });
      const t = new Date().toLocaleTimeString("zh-TW", { hour12: false });
      if (res && res.synced) {
        setSyncHint("is-synced", `雲端已同步 ${t}`);
      } else {
        setSyncHint("", `本機已存 ${t}`);
      }
    } catch {
      setSyncHint("is-err", "同步稍後重試");
    }
  }

  function saveNotebook(immediateCloud = false) {
    const payload = buildNotebookPayload();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
    const t = new Date().toLocaleTimeString("zh-TW", { hour12: false });
    if (!cloudReady) {
      setSyncHint("", `本機已存 ${t}`);
      return;
    }
    setSyncHint("is-syncing", "準備同步雲端…");
    clearTimeout(cloudSyncTimer);
    if (immediateCloud) {
      flushCloudSync(payload);
    } else {
      cloudSyncTimer = setTimeout(() => flushCloudSync(payload), 1200);
    }
  }

  function normalizeCells(rawCells) {
    if (!Array.isArray(rawCells) || !rawCells.length) return [];
    return rawCells.map((c) => ({
      id: c.id || uid(),
      type: c.type === "note" ? "note" : "code",
      source: String(c.source || ""),
      stdin: String(c.stdin || ""),
      showStdin: Boolean(c.showStdin),
      output: null,
      execCount: null,
      durationMs: null,
      editingNote: false,
    }));
  }

  function loadInitialNotebook(cloudNb = null) {
    // 1. Check direct URL ?tpl=<key> or Studio multi-cell handoff first!
    let tplKey = null;
    try {
      const params = new URLSearchParams(global.location.search);
      if (params.get("tpl")) {
        tplKey = params.get("tpl");
        history.replaceState(null, "", global.location.pathname);
      }
      const rawNb = sessionStorage.getItem(HANDOFF_NB_KEY);
      if (rawNb) {
        const parsedNb = JSON.parse(rawNb);
        if (!tplKey && parsedNb?.templateKey) tplKey = parsedNb.templateKey;
        sessionStorage.removeItem(HANDOFF_NB_KEY);
      }
    } catch {}

    if (tplKey) {
      const tpl = getTemplateByKey(tplKey);
      if (tpl) {
        notebook.title = tpl.title;
        notebook.cells = normalizeCells(tpl.cells);
        if ($("nb-title")) $("nb-title").value = notebook.title;
        saveNotebook(true);
        return;
      }
    }

    // 2. Check if user clicked "Open in Blank Python Notebook" from a course slide!
    let handoff = null;
    try {
      const raw = sessionStorage.getItem(HANDOFF_KEY);
      if (raw) {
        handoff = JSON.parse(raw);
        sessionStorage.removeItem(HANDOFF_KEY);
      }
    } catch {}

    let localNb = null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.cells) && parsed.cells.length > 0) {
          localNb = parsed;
        }
      }
    } catch {}

    // Pick whichever saved copy (cloud D1 vs local browser) is newer!
    let chosen = localNb;
    if (cloudNb && Array.isArray(cloudNb.cells) && cloudNb.cells.length > 0) {
      const lt = Date.parse(localNb?.updatedAt || "") || 0;
      const ct = Date.parse(cloudNb.updatedAt || "") || 0;
      if (!localNb || ct >= lt) {
        chosen = cloudNb;
      }
    }

    if (chosen) {
      notebook.title = chosen.title || "未命名筆記本.ipynb";
      notebook.updatedAt = chosen.updatedAt || null;
      notebook.cells = normalizeCells(chosen.cells);
    }

    if (notebook.cells.length === 0) {
      // Completely blank notebook — just like opening a fresh Colab!
      notebook.cells = [
        {
          id: uid(),
          type: "code",
          source: "",
          stdin: "",
          showStdin: false,
          output: null,
          execCount: null,
          durationMs: null,
        },
      ];
    }

    if (handoff && handoff.code) {
      const newCell = {
        id: uid(),
        type: "code",
        source: String(handoff.code),
        stdin: Array.isArray(handoff.inputs) ? handoff.inputs.join("\n") : "",
        showStdin: Array.isArray(handoff.inputs) && handoff.inputs.length > 0,
        output: null,
        execCount: null,
        durationMs: null,
      };
      if (notebook.cells.length === 1 && !notebook.cells[0].source.trim()) {
        notebook.cells = [newCell];
      } else {
        notebook.cells.push(newCell);
      }
      if (handoff.title) notebook.title = `${handoff.title}.ipynb`;
      saveNotebook(true);
    }

    if ($("nb-title")) $("nb-title").value = notebook.title;
  }

  async function ensurePyodide() {
    if (pyodide) return pyodide;
    if (pyReadyPromise) return pyReadyPromise;
    setKernelStatus("busy", "Python 核心載入中…");
    pyReadyPromise = (async () => {
      if (typeof global.loadPyodide !== "function") {
        throw new Error("Pyodide 引擎尚未載入，請確認網路連線後重新整理頁面。");
      }
      pyodide = await global.loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/",
      });
      await initKernelHelpers();
      setKernelStatus("ready", "Python 核心就緒（瀏覽器本機運算）");
      return pyodide;
    })();
    return pyReadyPromise;
  }

  async function initKernelHelpers() {
    await pyodide.runPythonAsync(`
import sys, io, ast, json, types, builtins, traceback

_tl_chart_queue = []
_tl_app_queue = []

def _tl_plot_line(x_or_y, y=None, title="折線圖", xlabel="", ylabel="", color="#7c3aed"):
    if y is None:
        ys = [float(v) for v in x_or_y]
        xs = [str(i + 1) for i in range(len(ys))]
    else:
        xs = [str(v) for v in x_or_y]
        ys = [float(v) for v in y]
    n = min(len(xs), len(ys))
    _tl_chart_queue.append({
        "kind": "line",
        "title": str(title),
        "xlabel": str(xlabel),
        "ylabel": str(ylabel),
        "color": str(color),
        "labels": xs[:n],
        "values": ys[:n],
    })

def _tl_plot_compare(x_labels, series_dict, title="多線比較折線圖", xlabel="", ylabel=""):
    xs = [str(v) for v in x_labels]
    series = []
    palette = ["#143d32", "#d97757", "#5b3e96", "#0ea5e9", "#e11d48"]
    for idx, (name, vals) in enumerate(series_dict.items()):
        ys = [float(v) for v in vals]
        series.append({
            "name": str(name),
            "color": palette[idx % len(palette)],
            "values": ys[:len(xs)],
        })
    _tl_chart_queue.append({
        "kind": "compare",
        "title": str(title),
        "xlabel": str(xlabel),
        "ylabel": str(ylabel),
        "labels": xs,
        "series": series,
    })

def _tl_plot_bar(labels_or_dict, values=None, title="長條圖", xlabel="", ylabel="", color="#0ea5e9"):
    if isinstance(labels_or_dict, dict) and values is None:
        xs = [str(k) for k in labels_or_dict.keys()]
        ys = [float(v) for v in labels_or_dict.values()]
    else:
        xs = [str(v) for v in labels_or_dict]
        ys = [float(v) for v in (values or [])]
    n = min(len(xs), len(ys))
    _tl_chart_queue.append({
        "kind": "bar",
        "title": str(title),
        "xlabel": str(xlabel),
        "ylabel": str(ylabel),
        "color": str(color),
        "labels": xs[:n],
        "values": ys[:n],
    })

def _tl_plot_scatter(x, y, title="散佈圖", xlabel="", ylabel="", color="#f43f8e"):
    xs = [float(v) for v in x]
    ys = [float(v) for v in y]
    n = min(len(xs), len(ys))
    _tl_chart_queue.append({
        "kind": "scatter",
        "title": str(title),
        "xlabel": str(xlabel),
        "ylabel": str(ylabel),
        "color": str(color),
        "xs": xs[:n],
        "ys": ys[:n],
    })

def _tl_contrast_ratio(hex1, hex2):
    def _lum(h):
        s = str(h).strip().lstrip("#")
        if len(s) == 3:
            s = "".join(c * 2 for c in s)
        if len(s) != 6:
            raise ValueError(f"色碼格式錯誤：{h}（請使用如 #143d32 的 6 碼色碼）")
        rgb = [int(s[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
        lin = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
    l1, l2 = _lum(hex1), _lum(hex2)
    return round((max(l1, l2) + 0.05) / (min(l1, l2) + 0.05), 2)

def _tl_save_bookshop(books, title="我的專屬選書誌", subtitle="依照心情與時間，挑一本今天想讀的書", accent="#143d32"):
    if not isinstance(books, list) or not books:
        raise ValueError("books 必須是至少包含 1 本書的清單！")
    clean = []
    for i, b in enumerate(books, 1):
        if not isinstance(b, dict) or not str(b.get("title", "")).strip():
            raise ValueError(f"第 {i} 本書缺少 title（書名），請確認格式為字典！")
        clean.append({
            "title": str(b.get("title", "")).strip(),
            "author": str(b.get("author", "精選作者")).strip(),
            "mood": str(b.get("mood", "精選")).strip(),
            "mins": int(b.get("mins", 30)),
            "color": str(b.get("color", accent)).strip(),
            "quote": str(b.get("quote", "")).strip(),
            "note": str(b.get("note", "")).strip(),
        })
    _tl_app_queue.append({
        "kind": "bookshop",
        "filename": f"{title}.html",
        "title": str(title),
        "payload": {"title": str(title), "subtitle": str(subtitle), "accent": str(accent), "books": clean},
    })
    print(f"已產生互動選書網頁《{title}》（共 {len(clean)} 本書），請直接在下方試玩或下載帶回家！")

def _tl_save_poster(quote, author="", tag="READING NOTE", bg="#f6f2e9", ink="#143d32", accent="#c26d47", font="serif", palettes=None):
    if not str(quote).strip():
        raise ValueError("quote（海報金句）不能是空的喔！")
    pals = []
    if palettes:
        for idx, p in enumerate(palettes, 1):
            if not isinstance(p, dict):
                raise ValueError(f"第 {idx} 組配色格式需為字典（含 bg, ink, accent）")
            pals.append({
                "name": str(p.get("name", f"配色 {idx}")),
                "bg": str(p.get("bg", bg)),
                "ink": str(p.get("ink", ink)),
                "accent": str(p.get("accent", accent)),
            })
    else:
        pals = [{"name": "我的專屬配色", "bg": str(bg), "ink": str(ink), "accent": str(accent)}]
    _tl_app_queue.append({
        "kind": "poster",
        "filename": "我的閱讀金句海報.html",
        "title": "閱讀金句海報工坊",
        "payload": {"title": "閱讀金句海報工坊", "quote": str(quote), "author": str(author), "tag": str(tag), "font": str(font), "palettes": pals},
    })
    print(f"已產生互動設計海報（共 {len(pals)} 組色票），請在下方預覽、切換字體或下載帶回家！")

def _tl_save_quiz(cards, title="三題考倒老師", subtitle="由 Python 產出的專屬互動測驗", accent="#5b3e96"):
    if not isinstance(cards, list) or not cards:
        raise ValueError("請加入至少 1 題到 cards 清單裡！")
    clean = []
    for i, row in enumerate(cards, 1):
        if len(row) != 5 or not all(isinstance(x, str) and x.strip() for x in row) or row[3].strip().upper() not in ("A", "B"):
            raise ValueError(f"第 {i} 題格式有誤：每題須為 [題目, 選項A, 選項B, 'A'或'B', 說明]，共 5 項文字！")
        clean.append([row[0].strip(), row[1].strip(), row[2].strip(), row[3].strip().upper(), row[4].strip()])
    _tl_app_queue.append({
        "kind": "quiz",
        "filename": f"{title}.html",
        "title": str(title),
        "payload": {"title": str(title), "subtitle": str(subtitle), "accent": str(accent), "cards": clean},
    })
    print(f"已產生互動測驗網頁《{title}》（共 {len(clean)} 題），快把滑鼠交給老師現場挑戰！")

def _tl_save_stickers(rows, budget=150, title="社團貼紙比價神器", store_a="甲店", store_b="乙店"):
    if not isinstance(rows, list) or not rows:
        raise ValueError("rows 必須是至少包含 1 筆報價的清單！")
    clean = []
    for i, r in enumerate(rows, 1):
        if len(r) != 4:
            raise ValueError(f"第 {i} 筆報價格式須為 [張數, 甲店價, 乙店價, 推薦店家]")
        clean.append([int(r[0]), int(r[1]), int(r[2]), str(r[3])])
    _tl_app_queue.append({
        "kind": "stickers",
        "filename": f"{title}.html",
        "title": str(title),
        "payload": {"title": str(title), "rows": clean, "budget": int(budget), "store_a": str(store_a), "store_b": str(store_b)},
    })
    print(f"已產生互動比價網頁《{title}》（共 {len(clean)} 筆張數），請在下方拖動滑桿體驗！")

_TL_HELPERS = {
    "plot_line": _tl_plot_line,
    "plot_compare": _tl_plot_compare,
    "plot_bar": _tl_plot_bar,
    "plot_scatter": _tl_plot_scatter,
    "contrast_ratio": _tl_contrast_ratio,
    "save_bookshop": _tl_save_bookshop,
    "save_poster": _tl_save_poster,
    "save_quiz": _tl_save_quiz,
    "save_stickers": _tl_save_stickers,
}

# Also expose a virtual 'showcase' module so 'from showcase import save_quiz' works seamlessly!
_showcase_mod = types.ModuleType("showcase")
_showcase_mod.save_quiz = _tl_save_quiz
_showcase_mod.save_stickers = _tl_save_stickers
_showcase_mod.save_bookshop = _tl_save_bookshop
_showcase_mod.save_poster = _tl_save_poster
sys.modules["showcase"] = _showcase_mod

_tl_ns = dict(_TL_HELPERS)

def _tl_reset_kernel():
    global _tl_ns
    _tl_ns = dict(_TL_HELPERS)

def _tl_setup_matplotlib_hook():
    import base64
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    def _captured_show(*args, **kwargs):
        for fignum in plt.get_fignums():
            fig = plt.figure(fignum)
            b = io.BytesIO()
            fig.savefig(b, format="png", dpi=135, bbox_inches="tight", facecolor="white")
            b64 = base64.b64encode(b.getvalue()).decode("ascii")
            _tl_chart_queue.append({
                "kind": "png",
                "title": "Matplotlib 視覺圖表",
                "dataUrl": "data:image/png;base64," + b64,
            })
        plt.close("all")

    plt.show = _captured_show

def _tl_exec_cell(code_str, preset_inputs_json):
    global _tl_ns, _tl_chart_queue, _tl_app_queue
    _tl_chart_queue = []
    _tl_app_queue = []
    preset = json.loads(preset_inputs_json)
    buf = io.StringIO()
    expr_repr = None
    err_text = None

    def _cell_input(prompt_text=""):
        p = str(prompt_text) if prompt_text is not None else ""
        if preset:
            val = str(preset.pop(0))
        else:
            from js import window
            ans = window.prompt(p if p else "Python input() 請輸入資料：", "")
            if ans is None:
                raise EOFError("你取消了輸入視窗（input 已中止）")
            val = str(ans)
        buf.write(p + val + "\\n")
        return val

    old_stdout = sys.stdout
    old_stderr = sys.stderr
    old_input = builtins.input
    sys.stdout = buf
    sys.stderr = buf
    builtins.input = _cell_input
    try:
        tree = ast.parse(code_str, mode="exec")
        last_expr = None
        if tree.body and isinstance(tree.body[-1], ast.Expr):
            last_expr = ast.Expression(body=tree.body.pop().value)
        if tree.body:
            exec(compile(tree, "<notebook>", "exec"), _tl_ns)
        if last_expr is not None:
            val = eval(compile(last_expr, "<notebook>", "eval"), _tl_ns)
            if val is not None:
                expr_repr = repr(val)
    except Exception:
        err_text = traceback.format_exc()
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
        builtins.input = old_input

    return json.dumps({
        "stdout": buf.getvalue(),
        "expr": expr_repr,
        "error": err_text,
        "charts": _tl_chart_queue,
        "apps": _tl_app_queue,
    })

def _tl_inspect_vars():
    rows = []
    for k, v in _tl_ns.items():
        if k.startswith("__") or k in _TL_HELPERS or callable(v) or isinstance(v, type(sys)):
            continue
        tname = type(v).__name__
        try:
            r = repr(v)
            if len(r) > 120:
                r = r[:117] + "..."
        except Exception:
            r = "<object>"
        rows.append({"name": k, "type": tname, "value": r})
    return json.dumps(rows)
`);
  }

  function friendlyErrorHint(tb) {
    if (!tb) return "";
    if (tb.includes("SyntaxError")) {
      return "語法小提醒：檢查是不是漏了冒號 (:)、括號沒成對，或不小心打到中文全形引號／括號！";
    }
    if (tb.includes("IndentationError")) {
      return "縮排小提醒：if / elif / else / for / while / def 冒號下一行必須向右縮排 4 個空白喔！";
    }
    if (tb.includes("NameError")) {
      return "名稱小提醒：是不是拼錯變數／函式名（大小寫有分！），或是還沒先執行宣告變數的那一格？";
    }
    if (tb.includes("TypeError")) {
      return "型別小提醒：文字 (str) 和數字 (int/float) 不能直接加減！記得先用 int() 或 str() 轉型。";
    }
    if (tb.includes("ValueError")) {
      return "數值小提醒：int() 或 float() 只能轉換純數字文字，不能把英文字母或空白轉成數字喔！";
    }
    if (tb.includes("ZeroDivisionError")) {
      return "數學小提醒：除以 0 會當機！計算除法前先檢查除數是不是 0。";
    }
    return "";
  }

  async function refreshVariables() {
    const listEl = $("lab-vars-list");
    const mini = $("lab-var-count-mini");
    if (!pyodide || !listEl) return;
    try {
      const raw = await pyodide.runPythonAsync("_tl_inspect_vars()");
      const rows = JSON.parse(raw);
      if (mini) mini.textContent = `目前變數：${rows.length} 個`;
      if (!rows.length) {
        listEl.innerHTML = `<div class="vars-empty">目前記憶體是空的。在左側寫一行 <code>x = 10</code> 並按 <code>Shift + Enter</code> 試試看！</div>`;
        return;
      }
      listEl.innerHTML = rows
        .map(
          (r) => `<div class="var-row">
            <div class="var-row-top">
              <span class="var-row-name">${esc(r.name)}</span>
              <span class="var-row-type t-${esc(r.type)}">${esc(r.type)}</span>
            </div>
            <div class="var-row-val">${esc(r.value)}</div>
          </div>`,
        )
        .join("");
    } catch {}
  }

  async function runCellById(cellId, jumpNext = false) {
    const idx = notebook.cells.findIndex((c) => c.id === cellId);
    if (idx < 0) return;
    const cell = notebook.cells[idx];
    if (cell.type !== "code") return;

    const ed = editors.get(cellId);
    if (ed) cell.source = ed.getValue();
    saveNotebook();

    const cardEl = document.querySelector(`.nb-cell[data-cid="${cellId}"]`);
    const runBtn = cardEl?.querySelector(".nb-run-btn");
    const outEl = cardEl?.querySelector(".nb-output");
    const metaEl = cardEl?.querySelector(".nb-exec-meta");

    if (cardEl) cardEl.classList.add("is-running");
    if (runBtn) {
      runBtn.disabled = true;
      runBtn.textContent = "執行中…";
    }

    const t0 = performance.now();
    try {
      await ensurePyodide();
      if (/\bmatplotlib\b/.test(cell.source) && !mplLoaded) {
        setKernelStatus("busy", "首次載入 matplotlib 繪圖套件中（約數秒）…");
        await pyodide.loadPackage("matplotlib");
        await pyodide.runPythonAsync("_tl_setup_matplotlib_hook()");
        mplLoaded = true;
      }
      setKernelStatus("busy", "執行程式碼中…");
      const presetLines = cell.showStdin && cell.stdin.trim()
        ? cell.stdin.replace(/\r\n/g, "\n").split("\n")
        : [];
      pyodide.globals.set("_tl_tmp_code", cell.source);
      pyodide.globals.set("_tl_tmp_inputs", JSON.stringify(presetLines));
      const rawRes = await pyodide.runPythonAsync("_tl_exec_cell(_tl_tmp_code, _tl_tmp_inputs)");
      const res = JSON.parse(rawRes);
      const ms = Math.max(1, Math.round(performance.now() - t0));

      execCounter += 1;
      cell.execCount = execCounter;
      cell.durationMs = ms;
      cell.output = res;

      renderCellOutput(cell, outEl, metaEl, runBtn);
      setKernelStatus("ready", "Python 核心就緒（瀏覽器本機運算）");
      await refreshVariables();
    } catch (err) {
      cell.output = { stdout: "", expr: null, error: String(err.message || err) };
      renderCellOutput(cell, outEl, metaEl, runBtn);
      setKernelStatus("err", "執行時發生錯誤");
    } finally {
      if (cardEl) cardEl.classList.remove("is-running");
      if (runBtn) {
        runBtn.disabled = false;
        runBtn.textContent = cell.execCount ? `▶ [${cell.execCount}]` : "▶ 執行";
      }
    }

    if (jumpNext) {
      const nextCode = notebook.cells.slice(idx + 1).find((c) => c.type === "code");
      if (nextCode) {
        const nextEd = editors.get(nextCode.id);
        if (nextEd) nextEd.focus();
      } else {
        addCell("code", idx + 1, "", true);
      }
    }
  }

  function fmtNum(v) {
    if (!Number.isFinite(v)) return "0";
    if (Math.abs(v) >= 10000) return Math.round(v).toLocaleString("en-US");
    return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
  }

  function buildChartSvg(ch) {
    const W = 680, H = 300;
    const padL = 68, padR = 24, padT = 26, padB = 50;
    const cw = W - padL - padR;
    const chH = H - padT - padB;
    const col = ch.color || "#7c3aed";

    if (ch.kind === "bar") {
      const vals = ch.values || [];
      const labels = ch.labels || [];
      if (!vals.length) return "";
      const minV = Math.min(0, ...vals);
      const maxV = Math.max(...vals, minV + 1);
      const range = maxV - minV || 1;
      const zeroY = padT + chH * (maxV / range);
      const step = cw / vals.length;
      const bw = Math.min(54, Math.max(14, step * 0.6));
      let grid = "";
      for (let g = 0; g <= 4; g++) {
        const yv = minV + (range * g) / 4;
        const gy = padT + chH - (chH * g) / 4;
        grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#e2e8f0" stroke-dasharray="4 4"/>`;
        grid += `<text x="${padL - 8}" y="${gy + 4}" text-anchor="end" font-size="11.5" fill="#64748b" font-family="JetBrains Mono,monospace">${esc(fmtNum(yv))}</text>`;
      }
      const bars = vals
        .map((v, i) => {
          const cx = padL + step * i + step / 2;
          const vy = padT + chH * ((maxV - v) / range);
          const top = Math.min(vy, zeroY);
          const bh = Math.max(2, Math.abs(zeroY - vy));
          const lbl = String(labels[i] ?? i + 1);
          const shortLbl = lbl.length > 9 ? lbl.slice(0, 8) + "…" : lbl;
          return `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${bh}" rx="6" fill="${esc(col)}" fill-opacity="0.88"><title>${esc(lbl)}: ${esc(fmtNum(v))}</title></rect>
            <text x="${cx}" y="${top - 6}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e293b" font-family="JetBrains Mono,monospace">${esc(fmtNum(v))}</text>
            <text x="${cx}" y="${H - padB + 18}" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">${esc(shortLbl)}</text>`;
        })
        .join("");
      return `<svg class="nb-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${W}" height="${H}" fill="#ffffff"/>
        ${grid}
        <line x1="${padL}" y1="${zeroY}" x2="${W - padR}" y2="${zeroY}" stroke="#94a3b8" stroke-width="1.5"/>
        ${bars}
        ${ch.xlabel ? `<text x="${padL + cw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">${esc(ch.xlabel)}</text>` : ""}
        ${ch.ylabel ? `<text x="16" y="${padT + chH / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569" transform="rotate(-90 16 ${padT + chH / 2})">${esc(ch.ylabel)}</text>` : ""}
      </svg>`;
    }

    if (ch.kind === "line") {
      const vals = ch.values || [];
      const labels = ch.labels || [];
      if (!vals.length) return "";
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const lo = minV === maxV ? minV - 1 : minV - (maxV - minV) * 0.08;
      const hi = minV === maxV ? maxV + 1 : maxV + (maxV - minV) * 0.1;
      const range = hi - lo || 1;
      let grid = "";
      for (let g = 0; g <= 4; g++) {
        const yv = lo + (range * g) / 4;
        const gy = padT + chH - (chH * g) / 4;
        grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#e2e8f0" stroke-dasharray="4 4"/>`;
        grid += `<text x="${padL - 8}" y="${gy + 4}" text-anchor="end" font-size="11.5" fill="#64748b" font-family="JetBrains Mono,monospace">${esc(fmtNum(yv))}</text>`;
      }
      const pts = vals.map((v, i) => {
        const x = vals.length === 1 ? padL + cw / 2 : padL + (cw * i) / (vals.length - 1);
        const y = padT + chH - ((v - lo) / range) * chH;
        return { x, y, v, l: labels[i] ?? i + 1 };
      });
      const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      const area = `${padL},${padT + chH} ${poly} ${pts[pts.length - 1].x.toFixed(1)},${padT + chH}`;
      const skip = Math.max(1, Math.ceil(pts.length / 10));
      const dots = pts
        .map((p, i) => {
          const showLbl = i % skip === 0 || i === pts.length - 1;
          return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="#fff" stroke="${esc(col)}" stroke-width="2.4"><title>${esc(p.l)}: ${esc(fmtNum(p.v))}</title></circle>` +
            (showLbl ? `<text x="${p.x.toFixed(1)}" y="${H - padB + 18}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#475569">${esc(String(p.l))}</text>` : "");
        })
        .join("");
      return `<svg class="nb-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${W}" height="${H}" fill="#ffffff"/>
        ${grid}
        <polygon points="${area}" fill="${esc(col)}" fill-opacity="0.11"/>
        <polyline points="${poly}" fill="none" stroke="${esc(col)}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
        ${dots}
        ${ch.xlabel ? `<text x="${padL + cw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">${esc(ch.xlabel)}</text>` : ""}
        ${ch.ylabel ? `<text x="16" y="${padT + chH / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569" transform="rotate(-90 16 ${padT + chH / 2})">${esc(ch.ylabel)}</text>` : ""}
      </svg>`;
    }

    if (ch.kind === "compare") {
      const series = ch.series || [];
      const labels = ch.labels || [];
      const allVals = series.flatMap((s) => s.values || []);
      if (!allVals.length || !labels.length) return "";
      const minV = Math.min(...allVals);
      const maxV = Math.max(...allVals);
      const lo = minV === maxV ? minV - 1 : Math.min(0, minV);
      const hi = minV === maxV ? maxV + 1 : maxV + (maxV - lo) * 0.1;
      const range = hi - lo || 1;
      const topPad = 42;
      const cH = H - topPad - padB;
      let grid = "";
      for (let g = 0; g <= 4; g++) {
        const yv = lo + (range * g) / 4;
        const gy = topPad + cH - (cH * g) / 4;
        grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#e2e8f0" stroke-dasharray="4 4"/>`;
        grid += `<text x="${padL - 8}" y="${gy + 4}" text-anchor="end" font-size="11.5" fill="#64748b" font-family="JetBrains Mono,monospace">${esc(fmtNum(yv))}</text>`;
      }
      const skip = Math.max(1, Math.ceil(labels.length / 10));
      const xAxis = labels
        .map((lbl, i) => {
          if (i % skip !== 0 && i !== labels.length - 1) return "";
          const x = labels.length === 1 ? padL + cw / 2 : padL + (cw * i) / (labels.length - 1);
          return `<text x="${x.toFixed(1)}" y="${H - padB + 18}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#475569">${esc(String(lbl))}</text>`;
        })
        .join("");
      const legend = series
        .map((s, idx) => {
          const lx = padL + idx * 175;
          return `<rect x="${lx}" y="12" width="14" height="4" rx="2" fill="${esc(s.color)}"/><text x="${lx + 20}" y="18" font-size="12" font-weight="800" fill="#1e293b">${esc(s.name)}</text>`;
        })
        .join("");
      const lines = series
        .map((s) => {
          const pts = (s.values || []).map((v, i) => {
            const x = labels.length === 1 ? padL + cw / 2 : padL + (cw * i) / (labels.length - 1);
            const y = topPad + cH - ((v - lo) / range) * cH;
            return { x, y, v, l: labels[i] };
          });
          const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
          const dots = pts
            .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="#fff" stroke="${esc(s.color)}" stroke-width="2"><title>${esc(s.name)} (${esc(p.l)}): ${esc(fmtNum(p.v))}</title></circle>`)
            .join("");
          return `<polyline points="${poly}" fill="none" stroke="${esc(s.color)}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
        })
        .join("");
      return `<svg class="nb-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${W}" height="${H}" fill="#ffffff"/>
        ${legend}
        ${grid}
        ${xAxis}
        ${lines}
        ${ch.xlabel ? `<text x="${padL + cw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">${esc(ch.xlabel)}</text>` : ""}
        ${ch.ylabel ? `<text x="16" y="${topPad + cH / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569" transform="rotate(-90 16 ${topPad + cH / 2})">${esc(ch.ylabel)}</text>` : ""}
      </svg>`;
    }

    if (ch.kind === "scatter") {
      const xs = ch.xs || [];
      const ys = ch.ys || [];
      if (!xs.length) return "";
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      const rx = (maxX - minX) || 1;
      const ry = (maxY - minY) || 1;
      const xLo = minX - rx * 0.08, xHi = maxX + rx * 0.08;
      const yLo = minY - ry * 0.08, yHi = maxY + ry * 0.1;
      let grid = "";
      for (let g = 0; g <= 4; g++) {
        const yv = yLo + ((yHi - yLo) * g) / 4;
        const gy = padT + chH - (chH * g) / 4;
        grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#e2e8f0" stroke-dasharray="4 4"/>`;
        grid += `<text x="${padL - 8}" y="${gy + 4}" text-anchor="end" font-size="11.5" fill="#64748b" font-family="JetBrains Mono,monospace">${esc(fmtNum(yv))}</text>`;
        const xv = xLo + ((xHi - xLo) * g) / 4;
        const gx = padL + (cw * g) / 4;
        grid += `<text x="${gx}" y="${H - padB + 18}" text-anchor="middle" font-size="11.5" fill="#64748b" font-family="JetBrains Mono,monospace">${esc(fmtNum(xv))}</text>`;
      }
      const dots = xs
        .map((xVal, i) => {
          const px = padL + ((xVal - xLo) / (xHi - xLo)) * cw;
          const py = padT + chH - ((ys[i] - yLo) / (yHi - yLo)) * chH;
          return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="${esc(col)}" fill-opacity="0.82" stroke="#fff" stroke-width="1.5"><title>(${esc(fmtNum(xVal))}, ${esc(fmtNum(ys[i]))})</title></circle>`;
        })
        .join("");
      return `<svg class="nb-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${W}" height="${H}" fill="#ffffff"/>
        ${grid}
        ${dots}
        ${ch.xlabel ? `<text x="${padL + cw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">${esc(ch.xlabel)}</text>` : ""}
        ${ch.ylabel ? `<text x="16" y="${padT + chH / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569" transform="rotate(-90 16 ${padT + chH / 2})">${esc(ch.ylabel)}</text>` : ""}
      </svg>`;
    }
    return "";
  }

  function renderCellOutput(cell, outEl, metaEl, runBtn) {
    if (runBtn && cell.execCount) runBtn.textContent = `▶ [${cell.execCount}]`;
    if (metaEl && cell.durationMs != null) {
      metaEl.textContent = `${(cell.durationMs / 1000).toFixed(2)}s`;
    }
    if (!outEl) return;
    const o = cell.output;
    if (!o) {
      outEl.hidden = true;
      outEl.classList.remove("has-error");
      outEl.innerHTML = "";
      return;
    }

    if (o.error) {
      const hint = friendlyErrorHint(o.error);
      outEl.hidden = false;
      outEl.classList.add("has-error");
      outEl.innerHTML =
        (o.stdout ? `<div style="margin-bottom:8px;color:#334155;">${esc(o.stdout)}</div>` : "") +
        (hint ? `<div style="font-family:var(--font-sans);font-weight:800;margin-bottom:8px;padding:7px 10px;border-radius:8px;background:#fff;border:1px solid #fda4af;color:#9f1239;">${esc(hint)}</div>` : "") +
        `<div>${esc(o.error.trim())}</div>`;
      return;
    }

    outEl.classList.remove("has-error");
    const hasStdout = Boolean(o.stdout && o.stdout.length > 0);
    const hasExpr = o.expr !== null && o.expr !== undefined;
    const charts = Array.isArray(o.charts) ? o.charts : [];
    const apps = Array.isArray(o.apps) ? o.apps : [];
    if (!hasStdout && !hasExpr && !charts.length && !apps.length) {
      outEl.hidden = false;
      outEl.innerHTML = `<span class="nb-out-tag">完成</span><span style="color:#64748b;">執行成功（無文字輸出；若要顯示結果請用 print()、畫圖函式 plot_line/plot_bar，或在最後一行寫出變數名稱）</span>`;
      return;
    }

    let html = "";
    if (hasStdout) html += `<div>${esc(o.stdout.replace(/\n$/, ""))}</div>`;
    if (hasExpr) {
      html += `<div class="nb-out-expr"><span class="nb-out-tag">Out[${cell.execCount || ""}]</span>${esc(o.expr)}</div>`;
    }
    if (charts.length) {
      html += `<div class="nb-charts">` +
        charts
          .map((ch, ci) => {
            if (ch.kind === "png" && ch.dataUrl) {
              return `<div class="nb-chart-card">
                <div class="nb-chart-head"><span>${esc(ch.title || "Matplotlib 圖表")}</span><a class="nb-mini-btn" style="text-decoration:none;" href="${ch.dataUrl}" download="chart-${ci + 1}.png">下載 PNG</a></div>
                <div class="nb-chart-body"><img class="nb-chart-img" src="${ch.dataUrl}" alt="${esc(ch.title || "圖表")}" /></div>
              </div>`;
            }
            const svg = buildChartSvg(ch);
            return `<div class="nb-chart-card">
              <div class="nb-chart-head"><span>${esc(ch.title || "視覺圖表")}</span><button type="button" class="nb-mini-btn nb-dl-svg" data-ci="${ci}">下載 SVG</button></div>
              <div class="nb-chart-body">${svg}</div>
            </div>`;
          })
          .join("") +
        `</div>`;
    }
    const builtApps = apps
      .map((app) => ({
        ...app,
        html: global.TE_LAB_EXPORTERS ? global.TE_LAB_EXPORTERS.buildAppHtml(app) : "",
      }))
      .filter((a) => a.html);

    if (builtApps.length) {
      html += `<div class="nb-apps">` +
        builtApps
          .map(
            (a, ai) => `<div class="nb-app-card" data-ai="${ai}">
              <div class="nb-app-head">
                <span>專屬互動網頁已生成：${esc(a.title || a.filename)}</span>
                <div class="nb-app-acts">
                  <button type="button" class="nb-app-btn alt nb-open-app" data-ai="${ai}">新分頁全螢幕開啟 ↗</button>
                  <button type="button" class="nb-app-btn nb-dl-app" data-ai="${ai}">下載獨立網頁 (.html) 帶回家</button>
                </div>
              </div>
              <iframe class="nb-app-frame" sandbox="allow-scripts" title="${esc(a.title || "作品預覽")}"></iframe>
            </div>`,
          )
          .join("") +
        `</div>`;
    }

    outEl.hidden = false;
    outEl.innerHTML = html;
    outEl.querySelectorAll(".nb-dl-svg").forEach((btn) =>
      btn.addEventListener("click", () => {
        const card = btn.closest(".nb-chart-card");
        const svgEl = card?.querySelector("svg");
        if (!svgEl) return;
        downloadFile(`telearn-chart-${Number(btn.dataset.ci) + 1}.svg`, svgEl.outerHTML, "image/svg+xml;charset=utf-8");
      }),
    );
    builtApps.forEach((a, ai) => {
      const card = outEl.querySelector(`.nb-app-card[data-ai="${ai}"]`);
      const frame = card?.querySelector("iframe.nb-app-frame");
      if (frame) frame.srcdoc = a.html;
      card?.querySelector(".nb-dl-app")?.addEventListener("click", () => {
        downloadFile(a.filename || "我的互動作品.html", a.html, "text/html;charset=utf-8");
        showToast(`已下載 ${a.filename || "我的互動作品.html"}（可離線雙擊開啟分享！）`);
      });
      card?.querySelector(".nb-open-app")?.addEventListener("click", () => {
        const blob = new Blob([a.html], { type: "text/html;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        global.open(url, "_blank", "noopener");
      });
    });
  }

  function renderSimpleMarkdown(md) {
    const inline = (s) =>
      s
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");
    const lines = esc(md || "（點擊此處輸入筆記內容…）").split("\n");
    return lines
      .map((raw) => {
        if (raw.startsWith("### ")) return `<h3>${inline(raw.slice(4))}</h3>`;
        if (raw.startsWith("## ")) return `<h2>${inline(raw.slice(3))}</h2>`;
        if (raw.startsWith("# ")) return `<h1>${inline(raw.slice(2))}</h1>`;
        if (raw.startsWith("&gt; ")) {
          const body = inline(raw.slice(5));
          if (body.includes("提示")) return `<div class="nb-md-hint">${body}</div>`;
          if (body.includes("預期輸出")) return `<div class="nb-md-out">${body}</div>`;
          return `<div class="nb-md-quote">${body}</div>`;
        }
        if (/^\d+\.\s+/.test(raw)) return `<div class="nb-md-step">${inline(raw)}</div>`;
        if (!raw.trim()) return `<div style="height:6px;"></div>`;
        return `<div class="nb-md-line">${inline(raw)}</div>`;
      })
      .join("");
  }

  function renderNotebook(focusId = null) {
    const host = $("lab-cells");
    if (!host) return;
    editors.clear();
    host.innerHTML = "";

    notebook.cells.forEach((cell, idx) => {
      const card = document.createElement("section");
      card.className = "nb-cell";
      card.dataset.cid = cell.id;

      if (cell.type === "code") {
        card.innerHTML = `
          <div class="nb-cell-bar">
            <div class="nb-cell-left">
              <button type="button" class="nb-run-btn" data-act="run" title="執行此格 (Shift + Enter)">${cell.execCount ? `▶ [${cell.execCount}]` : "▶ 執行"}</button>
              <span class="nb-exec-meta">${cell.durationMs != null ? `${(cell.durationMs / 1000).toFixed(2)}s` : `儲存格 #${idx + 1}`}</span>
            </div>
            <div class="nb-cell-actions">
              <button type="button" class="nb-mini-btn" data-act="toggle-stdin" title="預先填寫多行 input() 測資">${cell.showStdin ? "隱藏測資框" : "+ 預設 input() 測資"}</button>
              <button type="button" class="nb-mini-btn" data-act="add-below">+ 下方加格</button>
              <button type="button" class="nb-mini-btn" data-act="up" ${idx === 0 ? "disabled" : ""}>↑</button>
              <button type="button" class="nb-mini-btn" data-act="down" ${idx === notebook.cells.length - 1 ? "disabled" : ""}>↓</button>
              <button type="button" class="nb-mini-btn" data-act="clear-out">清輸出</button>
              <button type="button" class="nb-mini-btn danger" data-act="del">刪除</button>
            </div>
          </div>
          <div class="nb-stdin-wrap" ${cell.showStdin ? "" : "hidden"}>
            <label>預設 input() 輸入資料（每行對應一次 input()；留空則改跳出即時輸入視窗）：</label>
            <textarea class="nb-stdin-ta" placeholder="例如：\n珍珠奶茶\n3">${esc(cell.stdin || "")}</textarea>
          </div>
          <div class="nb-code-wrap"><textarea class="nb-cm-src"></textarea></div>
          <div class="nb-output" hidden></div>`;

        host.appendChild(card);

        const ta = card.querySelector(".nb-cm-src");
        ta.value = cell.source;

        let cm = null;
        if (typeof global.CodeMirror === "function") {
          cm = global.CodeMirror.fromTextArea(ta, {
            mode: "python",
            lineNumbers: true,
            lineWrapping: true,
            indentUnit: 4,
            tabSize: 4,
            indentWithTabs: false,
            matchBrackets: true,
            autoCloseBrackets: true,
            viewportMargin: Infinity,
            extraKeys: {
              "Shift-Enter": () => { runCellById(cell.id, true); },
              "Ctrl-Enter": () => { runCellById(cell.id, false); },
              "Cmd-Enter": () => { runCellById(cell.id, false); },
              Tab: (inst) => {
                if (inst.somethingSelected()) inst.indentSelection("add");
                else inst.replaceSelection("    ", "end");
              },
            },
          });
          cm.on("change", () => {
            cell.source = cm.getValue();
            saveNotebook();
          });
          cm.on("focus", () => {
            document.querySelectorAll(".nb-cell.is-focused").forEach((n) => n.classList.remove("is-focused"));
            card.classList.add("is-focused");
          });
          editors.set(cell.id, cm);
        }

        const stdinTa = card.querySelector(".nb-stdin-ta");
        stdinTa.addEventListener("input", () => {
          cell.stdin = stdinTa.value;
          saveNotebook();
        });

        card.querySelector('[data-act="run"]').addEventListener("click", () => runCellById(cell.id, false));
        card.querySelector('[data-act="toggle-stdin"]').addEventListener("click", (e) => {
          cell.showStdin = !cell.showStdin;
          card.querySelector(".nb-stdin-wrap").hidden = !cell.showStdin;
          e.currentTarget.textContent = cell.showStdin ? "隱藏測資框" : "+ 預設 input() 測資";
          saveNotebook();
        });
        card.querySelector('[data-act="add-below"]').addEventListener("click", () => addCell("code", idx + 1, "", true));
        card.querySelector('[data-act="up"]').addEventListener("click", () => moveCell(idx, -1));
        card.querySelector('[data-act="down"]').addEventListener("click", () => moveCell(idx, 1));
        card.querySelector('[data-act="clear-out"]').addEventListener("click", () => {
          cell.output = null;
          renderCellOutput(cell, card.querySelector(".nb-output"), card.querySelector(".nb-exec-meta"), card.querySelector(".nb-run-btn"));
        });
        card.querySelector('[data-act="del"]').addEventListener("click", () => deleteCell(idx));

        if (cell.output) {
          renderCellOutput(cell, card.querySelector(".nb-output"), card.querySelector(".nb-exec-meta"), card.querySelector(".nb-run-btn"));
        }
        if (focusId === cell.id && cm) {
          setTimeout(() => cm.focus(), 40);
        }
      } else {
        // Markdown / Teaching Note Cell
        card.innerHTML = `
          <div class="nb-cell-bar">
            <div class="nb-cell-left">
              <strong style="font-size:13px;color:var(--violet);">文字筆記格</strong>
            </div>
            <div class="nb-cell-actions">
              <button type="button" class="nb-mini-btn" data-act="toggle-edit">${cell.editingNote ? "完成預覽" : "編輯筆記"}</button>
              <button type="button" class="nb-mini-btn" data-act="up" ${idx === 0 ? "disabled" : ""}>↑</button>
              <button type="button" class="nb-mini-btn" data-act="down" ${idx === notebook.cells.length - 1 ? "disabled" : ""}>↓</button>
              <button type="button" class="nb-mini-btn danger" data-act="del">刪除</button>
            </div>
          </div>
          ${
            cell.editingNote
              ? `<textarea class="nb-note-edit" placeholder="支援簡單標題 (#)、粗體 (**文字**) 與行內程式碼 (\`print()\`)…">${esc(cell.source)}</textarea>`
              : `<div class="nb-note-view" title="點擊即可編輯筆記">${renderSimpleMarkdown(cell.source)}</div>`
          }`;
        host.appendChild(card);

        if (cell.editingNote) {
          const nta = card.querySelector(".nb-note-edit");
          nta.addEventListener("input", () => {
            cell.source = nta.value;
            saveNotebook();
          });
          if (focusId === cell.id) setTimeout(() => nta.focus(), 30);
        } else {
          card.querySelector(".nb-note-view").addEventListener("click", () => {
            cell.editingNote = true;
            renderNotebook(cell.id);
          });
        }
        card.querySelector('[data-act="toggle-edit"]').addEventListener("click", () => {
          cell.editingNote = !cell.editingNote;
          renderNotebook(cell.editingNote ? cell.id : null);
        });
        card.querySelector('[data-act="up"]').addEventListener("click", () => moveCell(idx, -1));
        card.querySelector('[data-act="down"]').addEventListener("click", () => moveCell(idx, 1));
        card.querySelector('[data-act="del"]').addEventListener("click", () => deleteCell(idx));
      }
    });
  }

  function addCell(type, atIndex, source = "", focus = true) {
    const newCell = {
      id: uid(),
      type,
      source,
      stdin: "",
      showStdin: false,
      output: null,
      execCount: null,
      durationMs: null,
      editingNote: type === "note",
    };
    notebook.cells.splice(atIndex, 0, newCell);
    saveNotebook();
    renderNotebook(focus ? newCell.id : null);
  }

  function moveCell(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= notebook.cells.length) return;
    const [item] = notebook.cells.splice(idx, 1);
    notebook.cells.splice(target, 0, item);
    saveNotebook();
    renderNotebook();
  }

  function deleteCell(idx) {
    if (notebook.cells.length <= 1) {
      notebook.cells[0].source = "";
      notebook.cells[0].output = null;
      notebook.cells[0].execCount = null;
      saveNotebook();
      renderNotebook(notebook.cells[0].id);
      return;
    }
    notebook.cells.splice(idx, 1);
    saveNotebook();
    renderNotebook();
  }

  async function runAllCells() {
    for (const c of notebook.cells) {
      if (c.type === "code") {
        await runCellById(c.id, false);
        if (c.output && c.output.error) {
          showToast("偵測到錯誤，已停止後續儲存格執行。");
          break;
        }
      }
    }
  }

  async function restartKernel() {
    if (!pyodide) {
      showToast("Python 核心尚未啟動，目前沒有變數。");
      return;
    }
    await pyodide.runPythonAsync("_tl_reset_kernel()");
    execCounter = 0;
    notebook.cells.forEach((c) => {
      c.execCount = null;
      c.durationMs = null;
    });
    renderNotebook();
    await refreshVariables();
    showToast("已重啟 Python 核心並清空所有記憶體變數！");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPy() {
    const base = notebook.title.replace(/\.ipynb$|\.py$/i, "") || "notebook";
    const body = notebook.cells
      .map((c, i) =>
        c.type === "code"
          ? `# %% [Cell ${i + 1}]\n${c.source}`
          : `# %% [Note ${i + 1}]\n` + c.source.split("\n").map((l) => `# ${l}`).join("\n"),
      )
      .join("\n\n");
    downloadFile(`${base}.py`, body + "\n", "text/x-python;charset=utf-8");
    showToast(`已下載 ${base}.py`);
  }

  function exportIpynb() {
    const base = notebook.title.replace(/\.ipynb$|\.py$/i, "") || "notebook";
    const ipynb = {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        kernelspec: { display_name: "Python 3", language: "python", name: "python3" },
        language_info: { name: "python" },
      },
      cells: notebook.cells.map((c) => ({
        cell_type: c.type === "note" ? "markdown" : "code",
        metadata: {},
        source: c.source ? c.source.split("\n").map((l, i, arr) => (i < arr.length - 1 ? l + "\n" : l)) : [],
        ...(c.type === "code" ? { execution_count: c.execCount || null, outputs: [] } : {}),
      })),
    };
    downloadFile(`${base}.ipynb`, JSON.stringify(ipynb, null, 2), "application/json;charset=utf-8");
    showToast(`已下載 ${base}.ipynb（相容 Google Colab / Jupyter）`);
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      if (file.name.endsWith(".ipynb")) {
        try {
          const nb = JSON.parse(text);
          if (Array.isArray(nb.cells) && nb.cells.length) {
            notebook.title = file.name;
            notebook.cells = nb.cells.map((c) => ({
              id: uid(),
              type: c.cell_type === "markdown" ? "note" : "code",
              source: Array.isArray(c.source) ? c.source.join("") : String(c.source || ""),
              stdin: "",
              showStdin: false,
              output: null,
              execCount: null,
              durationMs: null,
              editingNote: false,
            }));
            $("nb-title").value = notebook.title;
            saveNotebook();
            renderNotebook();
            showToast(`已匯入 ${file.name}（共 ${notebook.cells.length} 格）`);
            return;
          }
        } catch {
          showToast("無法解析 .ipynb 檔案，請確認格式正確。");
          return;
        }
      }
      // Plain .py / .txt import
      notebook.title = file.name;
      notebook.cells = [
        {
          id: uid(),
          type: "code",
          source: text,
          stdin: "",
          showStdin: false,
          output: null,
          execCount: null,
          durationMs: null,
        },
      ];
      $("nb-title").value = notebook.title;
      saveNotebook();
      renderNotebook();
      showToast(`已匯入 ${file.name}`);
    };
    reader.readAsText(file, "utf-8");
  }

  function applyFont() {
    document.body.setAttribute("data-font", FONT_STEPS[fontIdx]);
    editors.forEach((cm) => cm.refresh());
  }

  async function applyTemplate(key) {
    const tpl = getTemplateByKey(key);
    if (!tpl) return;
    if (notebook.cells.some((c) => c.source.trim()) && !global.confirm(`確定要切換成「${tpl.title}」範本嗎？（會取代目前畫面內容）`)) {
      return;
    }
    notebook.title = tpl.title;
    $("nb-title").value = notebook.title;
    notebook.cells = tpl.cells.map((c) => ({
      id: uid(),
      type: c.type === "note" ? "note" : "code",
      source: c.source,
      stdin: "",
      showStdin: false,
      output: null,
      execCount: null,
      durationMs: null,
      editingNote: false,
    }));
    saveNotebook(true);
    if (pyodide) await pyodide.runPythonAsync("_tl_reset_kernel()");
    execCounter = 0;
    renderNotebook(notebook.cells.find((c) => c.type === "code")?.id || notebook.cells[0]?.id);
    await refreshVariables();
    showToast(`已載入範本：${tpl.title}`);
  }

  async function boot() {
    // Initialize D1 cloud session if online, degrading seamlessly to local-only offline
    let cloudNb = null;
    if (global.LPShell && global.LPShell.init) {
      try {
        const { capabilities, session } = await global.LPShell.init();
        if (capabilities.available && session.authenticated && (session.accessStatus === "approved" || session.isInstructor)) {
          cloudReady = true;
          cloudNb = session.state?.colabNotebook || null;
          setSyncHint("is-synced", "雲端帳號已連線");
        } else {
          setSyncHint("", "本機離線模式");
        }
      } catch {
        setSyncHint("", "本機離線模式");
      }
    }

    loadInitialNotebook(cloudNb);
    renderNotebook(notebook.cells[0]?.id);

    $("nb-title").addEventListener("input", () => saveNotebook(false));
    $("lab-save-hint").addEventListener("click", () => {
      if (!cloudReady) {
        saveNotebook(false);
        showToast("已儲存至本機瀏覽器！");
      } else {
        saveNotebook(true);
        showToast("正在立即同步筆記本至雲端帳號…");
      }
    });
    $("btn-add-code").addEventListener("click", () => addCell("code", notebook.cells.length, "", true));
    $("btn-bottom-add-code").addEventListener("click", () => addCell("code", notebook.cells.length, "", true));
    $("btn-add-note").addEventListener("click", () => addCell("note", notebook.cells.length, "## 課堂筆記\n", true));
    $("btn-bottom-add-note").addEventListener("click", () => addCell("note", notebook.cells.length, "## 課堂筆記\n", true));
    $("btn-run-all").addEventListener("click", runAllCells);
    $("btn-clear-outputs").addEventListener("click", () => {
      notebook.cells.forEach((c) => { c.output = null; });
      renderNotebook();
      showToast("已清除所有輸出結果");
    });
    $("btn-restart-kernel").addEventListener("click", restartKernel);
    $("btn-new-blank").addEventListener("click", () => applyTemplate("blank"));
    if ($("select-template")) {
      $("select-template").addEventListener("change", (e) => {
        const val = e.target.value;
        e.target.value = "";
        if (val) applyTemplate(val);
      });
    }

    $("btn-download-py").addEventListener("click", exportPy);
    $("btn-download-ipynb").addEventListener("click", exportIpynb);
    $("input-import-file").addEventListener("change", (e) => {
      handleImportFile(e.target.files?.[0]);
      e.target.value = "";
    });

    $("lab-font-dec").addEventListener("click", () => {
      fontIdx = Math.max(0, fontIdx - 1);
      applyFont();
    });
    $("lab-font-inc").addEventListener("click", () => {
      fontIdx = Math.min(FONT_STEPS.length - 1, fontIdx + 1);
      applyFont();
    });
    $("lab-toggle-panel").addEventListener("click", () => {
      $("lab-workspace").classList.toggle("drawer-hidden");
      setTimeout(() => editors.forEach((cm) => cm.refresh()), 60);
    });
    $("btn-refresh-vars").addEventListener("click", refreshVariables);

    document.querySelectorAll(".drawer-tab").forEach((btn) =>
      btn.addEventListener("click", () => {
        const key = btn.dataset.dtab;
        document.querySelectorAll(".drawer-tab").forEach((b) => b.classList.toggle("active", b === btn));
        $("drawer-pane-vars").hidden = key !== "vars";
        $("drawer-pane-cheat").hidden = key !== "cheat";
      }),
    );

    // Preload Pyodide in background so first run is instant!
    ensurePyodide().catch((err) => {
      setKernelStatus("err", "Pyodide 載入失敗，請重整");
      console.error(err);
    });
  }

  global.addEventListener("DOMContentLoaded", boot);
})(window);
