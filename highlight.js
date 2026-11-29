/* Zero-dependency Python Syntax Highlighter & Synchronized Line-Numbered Editor */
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

  function highlightPython(code) {
    const src = String(code || "");
    let out = "";
    let last = 0;
    let prevWord = "";
    TOKEN_RE.lastIndex = 0;
    let m;

    while ((m = TOKEN_RE.exec(src)) !== null) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      const [, comment, str, num, ident, op] = m;
      if (comment) {
        out += `<span class="tok-com">${esc(comment)}</span>`;
      } else if (str) {
        out += `<span class="tok-str">${esc(str)}</span>`;
      } else if (num) {
        out += `<span class="tok-num">${esc(num)}</span>`;
      } else if (ident) {
        if (prevWord === "def" || prevWord === "class") {
          out += `<span class="tok-fn">${esc(ident)}</span>`;
        } else if (KEYWORDS.has(ident)) {
          out += `<span class="tok-kw">${esc(ident)}</span>`;
        } else if (BUILTINS.has(ident)) {
          out += `<span class="tok-bi">${esc(ident)}</span>`;
        } else {
          const nextChar = src[TOKEN_RE.lastIndex];
          out += nextChar === "("
            ? `<span class="tok-call">${esc(ident)}</span>`
            : esc(ident);
        }
        prevWord = ident;
      } else if (op) {
        out += `<span class="tok-op">${esc(op)}</span>`;
        prevWord = "";
      }
      last = TOKEN_RE.lastIndex;
    }
    if (last < src.length) out += esc(src.slice(last));
    if (src.endsWith("\n")) out += " ";
    return out;
  }

  function renderCodeWithLines(code) {
    const lines = String(code || "").split("\n");
    const nums = lines.map((_, i) => `<span>${i + 1}</span>`).join("");
    return `<div class="py-static-wrap"><div class="py-gutter" aria-hidden="true">${nums}</div><pre class="py-static-code"><code>${highlightPython(code)}</code></pre></div>`;
  }

  function enhanceEditor(textarea) {
    if (!textarea || textarea.dataset.pyEnhanced === "1") return;
    textarea.dataset.pyEnhanced = "1";

    const shell = document.createElement("div");
    shell.className = "py-editor-shell";
    if (textarea.style.minHeight) {
      shell.style.minHeight = textarea.style.minHeight;
      textarea.style.minHeight = "";
    }

    const gutter = document.createElement("div");
    gutter.className = "py-editor-gutter";
    gutter.setAttribute("aria-hidden", "true");

    const stage = document.createElement("div");
    stage.className = "py-editor-stage";

    const pre = document.createElement("pre");
    pre.className = "py-editor-highlight";
    pre.setAttribute("aria-hidden", "true");
    const codeEl = document.createElement("code");
    pre.appendChild(codeEl);

    textarea.parentNode.insertBefore(shell, textarea);
    shell.appendChild(gutter);
    shell.appendChild(stage);
    stage.appendChild(pre);
    stage.appendChild(textarea);

    textarea.classList.add("py-editor-textarea");
    textarea.setAttribute("spellcheck", "false");
    textarea.setAttribute("autocapitalize", "off");
    textarea.setAttribute("autocomplete", "off");
    textarea.setAttribute("autocorrect", "off");

    function sync() {
      const val = textarea.value;
      codeEl.innerHTML = highlightPython(val) || " ";
      const lineCount = Math.max(1, val.split("\n").length);
      let g = "";
      for (let i = 1; i <= lineCount; i++) g += `<span>${i}</span>`;
      gutter.innerHTML = g;
      // Auto-grow smoothly up to reasonable max
      const targetH = Math.max(160, lineCount * 22 + 34);
      shell.style.minHeight = Math.min(targetH, 540) + "px";
      syncScroll();
    }

    function syncScroll() {
      pre.scrollTop = textarea.scrollTop;
      pre.scrollLeft = textarea.scrollLeft;
      gutter.scrollTop = textarea.scrollTop;
    }

    textarea.addEventListener("input", sync);
    textarea.addEventListener("scroll", syncScroll);
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const val = textarea.value;
        textarea.value = val.slice(0, start) + "    " + val.slice(end);
        textarea.selectionStart = textarea.selectionEnd = start + 4;
        sync();
      }
    });

    textarea._pySync = sync;
    sync();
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
