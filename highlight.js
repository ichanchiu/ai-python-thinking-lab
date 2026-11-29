/* Zero-dependency Python Syntax Highlighter & Synchronized Code Editor */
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

  // Single-pass regex tokenizer for clean, accurate Python highlighting
  const TOKEN_RE = /(#[^\n]*)|([fFrRbBuU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(==|!=|<=|>=|\+=|-=|\*=|\/=|\/\/|\*\*|[+\-*/%=<>])/g;

  function highlightPython(code) {
    const src = String(code || "");
    let out = "";
    let last = 0;
    let prevWord = "";
    TOKEN_RE.lastIndex = 0;
    let m;

    while ((m = TOKEN_RE.exec(src)) !== null) {
      if (m.index > last) {
        out += esc(src.slice(last, m.index));
      }
      const [full, comment, str, num, ident, op] = m;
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
          // Check if followed immediately by '(' -> function/method call
          const nextChar = src[TOKEN_RE.lastIndex];
          if (nextChar === "(") {
            out += `<span class="tok-call">${esc(ident)}</span>`;
          } else {
            out += esc(ident);
          }
        }
        prevWord = ident;
      } else if (op) {
        out += `<span class="tok-op">${esc(op)}</span>`;
        prevWord = "";
      }
      last = TOKEN_RE.lastIndex;
    }
    if (last < src.length) {
      out += esc(src.slice(last));
    }
    // Keep trailing newline visible in overlay <pre>
    if (src.endsWith("\n")) {
      out += " ";
    }
    return out;
  }

  function renderCodeWithLines(code) {
    const lines = String(code || "").split("\n");
    const nums = lines.map((_, i) => `<span>${i + 1}</span>`).join("");
    return `<div class="py-static-wrap"><div class="py-gutter" aria-hidden="true">${nums}</div><pre class="py-static-code"><code>${highlightPython(code)}</code></pre></div>`;
  }

  // Upgrade any <textarea class="code-input"> into a live syntax-highlighted editor with line numbers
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

    const surface = document.createElement("div");
    surface.className = "py-editor-surface";

    const highlight = document.createElement("pre");
    highlight.className = "py-editor-highlight";
    highlight.setAttribute("aria-hidden", "true");

    textarea.parentNode.insertBefore(shell, textarea);
    surface.appendChild(highlight);
    surface.appendChild(textarea);
    shell.appendChild(gutter);
    shell.appendChild(surface);

    function syncContent() {
      const val = textarea.value;
      highlight.innerHTML = highlightPython(val) + "\n";
      const count = val.split("\n").length;
      let nums = "";
      for (let i = 1; i <= count; i++) {
        nums += `<span>${i}</span>`;
      }
      gutter.innerHTML = nums;
    }

    function syncScroll() {
      highlight.scrollTop = textarea.scrollTop;
      highlight.scrollLeft = textarea.scrollLeft;
      gutter.scrollTop = textarea.scrollTop;
    }

    textarea.addEventListener("input", syncContent);
    textarea.addEventListener("scroll", syncScroll);
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const s = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.value = textarea.value.substring(0, s) + "    " + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = s + 4;
        syncContent();
      }
    });

    // Expose manual refresh when JS programmatically updates textarea.value
    textarea._pyRefresh = () => {
      syncContent();
      syncScroll();
    };
    syncContent();
  }

  function refreshAllEditors() {
    document.querySelectorAll("textarea.code-input").forEach((ta) => {
      if (typeof ta._pyRefresh === "function") ta._pyRefresh();
    });
  }

  global.PyHighlight = {
    highlightPython,
    renderCodeWithLines,
    enhanceEditor,
    refreshAllEditors,
  };
})(window);
