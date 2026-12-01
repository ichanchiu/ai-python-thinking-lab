/* Python Syntax Highlighter & Real CodeMirror 5 IDE Bridge (100% Exact Caret Alignment for CJK + Python) */
(function (global) {
  "use strict";

  const KEYWORDS = new Set([
    "False", "None", "True", "and", "as", "assert", "async", "await",
    "break", "class", "continue", "def", "del", "elif", "else", "except",
    "finally", "for", "from", "global", "if", "import", "in", "is",
    "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try",
    "while", "with", "yield"
  ]);

  const BUILTINS = new Set([
    "abs", "all", "any", "bool", "dict", "enumerate", "float", "int",
    "isinstance", "len", "list", "max", "min", "print", "range", "repr",
    "round", "set", "sorted", "str", "sum", "tuple", "type", "zip"
  ]);

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  const TOKEN_RE = /(#[^\n]*)|([fFrRbBuU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(==|!=|<=|>=|\+=|-=|\*=|\/=|\/\/|\*\*|[+\-*/%=<>])/g;

  /* Used for static read-only code snippets & Click-a-Line Bug Detective */
  function highlightPython(code) {
    const src = String(code || "").replace(/\r\n/g, "\n");
    let out = "";
    let last = 0;
    let prevWord = "";
    TOKEN_RE.lastIndex = 0;
    let m;

    while ((m = TOKEN_RE.exec(src)) !== null) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      const [, comment, str, num, ident, op] = m;
      if (comment) out += `<span class="tok-com">${esc(comment)}</span>`;
      else if (str) out += `<span class="tok-str">${esc(str)}</span>`;
      else if (num) out += `<span class="tok-num">${esc(num)}</span>`;
      else if (ident) {
        if (prevWord === "def" || prevWord === "class") out += `<span class="tok-fn">${esc(ident)}</span>`;
        else if (KEYWORDS.has(ident)) out += `<span class="tok-kw">${esc(ident)}</span>`;
        else if (BUILTINS.has(ident)) out += `<span class="tok-bi">${esc(ident)}</span>`;
        else {
          const nextChar = src[TOKEN_RE.lastIndex];
          out += nextChar === "(" ? `<span class="tok-call">${esc(ident)}</span>` : esc(ident);
        }
        prevWord = ident;
      } else if (op) {
        out += `<span class="tok-op">${esc(op)}</span>`;
        prevWord = "";
      }
      last = TOKEN_RE.lastIndex;
    }
    if (last < src.length) out += esc(src.slice(last));
    return out;
  }

  function renderCodeWithLines(code) {
    const lines = String(code || "").replace(/\r\n/g, "\n").split("\n");
    const nums = lines.map((_, i) => `<span>${i + 1}</span>`).join("");
    return `<div class="py-static-wrap"><div class="py-gutter" aria-hidden="true">${nums}</div><pre class="py-static-code"><code>${highlightPython(code)}</code></pre></div>`;
  }

  /* Upgrade <textarea class="code-input"> into a real CodeMirror 5 Python IDE! */
  function enhanceEditor(textarea) {
    if (!textarea || textarea.dataset.pyEnhanced === "1") return;
    textarea.dataset.pyEnhanced = "1";

    if (global.CodeMirror && typeof global.CodeMirror.fromTextArea === "function") {
      const cm = global.CodeMirror.fromTextArea(textarea, {
        mode: { name: "python", version: 3, singleLineStringErrors: false },
        lineNumbers: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        smartIndent: true,
        matchBrackets: true,
        autoCloseBrackets: true,
        lineWrapping: false,
        extraKeys: {
          Tab: function (inst) {
            if (inst.somethingSelected()) {
              inst.indentSelection("add");
            } else {
              inst.replaceSelection("    ", "end");
            }
          },
          "Shift-Tab": function (inst) {
            inst.indentSelection("subtract");
          }
        }
      });

      let syncingFromProgram = false;
      cm.on("change", function () {
        cm.save(); // Always keeps textarea.value 100% up to date!
        if (!syncingFromProgram) {
          try {
            textarea.dispatchEvent(new Event("input", { bubbles: true }));
          } catch (e) {}
        }
      });

      textarea._cm = cm;
      textarea._pySync = function () {
        const target = textarea.value;
        if (cm.getValue() !== target) {
          syncingFromProgram = true;
          cm.setValue(target);
          syncingFromProgram = false;
        }
        cm.refresh();
        setTimeout(function () { cm.refresh(); }, 0);
      };

      setTimeout(function () { cm.refresh(); }, 0);
      return;
    }

    /* Offline fallback: plain visible-text textarea (never offset transparent overlay!) */
    textarea.classList.add("py-fallback-textarea");
    textarea.setAttribute("wrap", "off");
    textarea.setAttribute("spellcheck", "false");
    textarea._pySync = function () {};
  }

  function refreshEditor(textarea) {
    if (textarea && typeof textarea._pySync === "function") {
      textarea._pySync();
    }
  }

  function enhanceAll(root) {
    const scope = root || document;
    scope.querySelectorAll("textarea.code-input").forEach(enhanceEditor);
  }

  global.PyHighlight = {
    highlightPython,
    renderCodeWithLines,
    enhanceEditor,
    refreshEditor,
    enhanceAll
  };
})(window);
