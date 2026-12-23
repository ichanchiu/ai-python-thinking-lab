// Standalone Editorial Web-App HTML Builders & 8 Creative Project Templates for /lab
// Turns student Python data from save_bookshop / save_poster / save_quiz / save_stickers
// into gorgeous, zero-dependency, offline-playable .html creations!
(function (global) {
  "use strict";

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const safeJson = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");

  const BASE_CSS = `
    *{box-sizing:border-box}
    body{margin:0;background:#f6f3ec;color:#1f2421;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;line-height:1.65;padding:22px 16px 48px}
    .wrap{max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
    .hero{background:#143d32;color:#f8f6f0;border-radius:18px;padding:22px 24px}
    .eyebrow{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;letter-spacing:.1em;color:#b7d8cb;font-weight:700;margin:0 0 6px}
    h1{margin:0 0 6px;font-family:"Noto Serif TC",Georgia,serif;font-size:24px;line-height:1.35}
    .sub{margin:0;font-size:14px;color:#deebe4}
    .panel{background:#fff;border:1.4px solid #e4dfd3;border-radius:16px;padding:18px 20px}
    .pill-row{display:flex;gap:8px;flex-wrap:wrap}
    .pill{padding:6px 13px;border-radius:999px;border:1.4px solid #d5cfc1;background:#fff;color:#2c3631;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
    .pill.on{background:#143d32;border-color:#143d32;color:#fff}
    .btn{padding:9px 15px;border-radius:10px;border:1.4px solid #143d32;background:#143d32;color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
    .btn.alt{background:#fff;color:#143d32}
    .foot{text-align:center;font-size:12px;color:#747d78;margin-top:6px}
  `;

  function buildBookshopHtml(p) {
    const title = p.title || "我的專屬選書誌";
    const subtitle = p.subtitle || "依照今天的心情與時間，挑一本最對味的書";
    const accent = p.accent || "#143d32";
    const dataStr = safeJson(p.books || []);
    return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${BASE_CSS}
    .hero{background:${esc(accent)}}
    .pill.on,.btn{background:${esc(accent)};border-color:${esc(accent)}}
    .btn.alt{background:#fff;color:${esc(accent)}}
    .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px}
    .bcard{background:#fff;border:1.4px solid #e4dfd3;border-radius:14px;display:grid;grid-template-columns:9px 1fr;overflow:hidden;transition:transform .14s}
    .bcard:hover{transform:translateY(-2px)}
    .bbody{padding:14px 16px;display:flex;flex-direction:column;gap:6px}
    .bmeta{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#68726d}
    .btitle{font-family:"Noto Serif TC",Georgia,serif;font-size:18px;font-weight:900;color:#16241f}
    .bquote{padding:7px 10px;background:#faf8f4;border-left:3px solid ${esc(accent)};border-radius:0 8px 8px 0;font-size:13.5px;color:#39433e}
    .bnote{font-size:13px;color:#55605b}
    .pick-box{background:linear-gradient(135deg,#fff,#f8f5ee);border:2px solid ${esc(accent)};border-radius:16px;padding:16px 18px}
    </style></head><body><div class="wrap">
      <header class="hero">
        <p class="eyebrow">PERSONAL BOOKSHOP · CREATED WITH PYTHON</p>
        <h1>${esc(title)}</h1>
        <p class="sub">${esc(subtitle)}</p>
      </header>
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div class="pill-row" id="moods"></div>
          <button class="btn" id="btn-rand">隨機抽今日一書</button>
        </div>
        <div id="pick-host"></div>
      </section>
      <section class="cards" id="grid"></section>
      <div class="foot">由 Telearn Python 筆記本產出 · 可離線保存與分享</div>
    </div><script>
      const BOOKS=${dataStr};
      const moods=["全部",...Array.from(new Set(BOOKS.map(b=>b.mood||"精選")))];
      let cur="全部";
      const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      function cardHtml(b,highlight){
        const c=b.color||"${esc(accent)}";
        return '<article class="'+(highlight?'pick-box':'bcard')+'">'+(highlight?'':'<div style="background:'+esc(c)+'"></div>')+'<div class="bbody"><div class="bmeta"><span>'+esc(b.author||'作者')+' · '+esc(b.mood||'精選')+'</span><span>約 '+esc(b.mins||30)+' 分鐘</span></div><div class="btitle">《'+esc(b.title)+'》</div>'+(b.quote?'<div class="bquote" style="border-left-color:'+esc(c)+'">'+esc(b.quote)+'</div>':'')+(b.note?'<div class="bnote">'+esc(b.note)+'</div>':'')+'</div></article>';
      }
      function render(){
        document.getElementById("moods").innerHTML=moods.map(m=>'<button class="pill '+(m===cur?'on':'')+'" data-m="'+esc(m)+'">'+esc(m)+'</button>').join("");
        document.querySelectorAll("#moods .pill").forEach(b=>b.onclick=()=>{cur=b.dataset.m;render();});
        const list=cur==="全部"?BOOKS:BOOKS.filter(b=>(b.mood||"精選")===cur);
        document.getElementById("grid").innerHTML=list.map(b=>cardHtml(b,false)).join("");
      }
      document.getElementById("btn-rand").onclick=()=>{
        const list=cur==="全部"?BOOKS:BOOKS.filter(b=>(b.mood||"精選")===cur);
        if(!list.length)return;
        const pick=list[Math.floor(Math.random()*list.length)];
        document.getElementById("pick-host").innerHTML='<div style="font-size:12.5px;font-weight:800;color:${esc(accent)};margin-bottom:6px;">今日為妳挑出的書：</div>'+cardHtml(pick,true);
      };
      render();
    </script></body></html>`;
  }

  function buildPosterHtml(p) {
    const title = p.title || "閱讀金句海報工坊";
    const payloadStr = safeJson({
      quote: p.quote || "",
      author: p.author || "",
      tag: p.tag || "READING NOTE",
      font: p.font || "serif",
      palettes: p.palettes || [{ name: "我的配色", bg: p.bg || "#f6f2e9", ink: p.ink || "#143d32", accent: p.accent || "#c26d47" }],
    });
    return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${BASE_CSS}
    .poster{border-radius:20px;padding:42px 36px;min-height:270px;display:flex;flex-direction:column;justify-content:space-between;gap:22px;box-shadow:0 16px 36px rgba(0,0,0,.09);transition:all .22s}
    .ptag{font-family:ui-monospace,Menlo,monospace;font-size:12px;letter-spacing:.14em;font-weight:800}
    .pquote{font-size:28px;line-height:1.5;font-weight:900;letter-spacing:.02em}
    .pfoot{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-top:14px;border-top:1.5px solid currentColor;font-size:14px;font-weight:700}
    .badge{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;font-weight:800;padding:4px 11px;border-radius:999px;background:#fff;color:#143d32}
    .badge.warn{background:#ffe4e6;color:#be123c}
    .swatches{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-family:ui-monospace,Menlo,monospace;font-size:12.5px;margin-top:10px}
    .sw{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:8px;background:#faf8f4;border:1px solid #e4dfd3}
    .dot{width:14px;height:14px;border-radius:4px;border:1px solid rgba(0,0,0,.18)}
    </style></head><body><div class="wrap">
      <div class="panel" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div class="pill-row" id="pals"></div>
        <button class="btn alt" id="btn-font">切換襯線／黑體</button>
      </div>
      <section class="poster" id="poster"></section>
      <div class="panel">
        <strong style="font-size:14px;">目前色票數值（可帶進 Canva / Figma 使用）</strong>
        <div class="swatches" id="swatches"></div>
      </div>
      <div class="foot">由 Telearn Python 筆記本產出 · WCAG 國際閱讀對比度即時計算</div>
    </div><script>
      const DATA=${payloadStr};
      let idx=0, serif=DATA.font!=="sans";
      const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      function lum(h){const s=h.replace("#","");return [0,2,4].map(i=>{const v=parseInt(s.slice(i,i+2),16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
      function cr(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
      function draw(){
        const p=DATA.palettes[idx]||DATA.palettes[0];
        const r=cr(p.bg,p.ink), ok=r>=4.5;
        const g=r>=7?"AAA 極清晰":r>=4.5?"AA 清晰可讀":"對比偏低，建議加深文字";
        document.getElementById("pals").innerHTML=DATA.palettes.map((x,i)=>'<button class="pill '+(i===idx?'on':'')+'" data-i="'+i+'">'+esc(x.name||("配色 "+(i+1)))+'</button>').join("");
        document.querySelectorAll("#pals .pill").forEach(b=>b.onclick=()=>{idx=Number(b.dataset.i);draw();});
        const box=document.getElementById("poster");
        box.style.background=p.bg; box.style.color=p.ink;
        box.style.fontFamily=serif?'"Noto Serif TC",Georgia,serif':'"Noto Sans TC",sans-serif';
        box.innerHTML='<div class="ptag" style="color:'+esc(p.accent)+'">'+esc(DATA.tag)+'</div><div class="pquote">'+esc(DATA.quote)+'</div><div class="pfoot"><span>'+esc(DATA.author?("— "+DATA.author):"")+'</span><span class="badge '+(ok?'':'warn')+'">對比度 '+r.toFixed(2)+' : 1 · '+g+'</span></div>';
        document.getElementById("swatches").innerHTML=[["背景 bg",p.bg],["主文字 ink",p.ink],["強調 accent",p.accent]].map(([k,v])=>'<span class="sw"><span class="dot" style="background:'+esc(v)+'"></span>'+k+' '+esc(v)+'</span>').join("");
      }
      document.getElementById("btn-font").onclick=()=>{serif=!serif;draw();};
      draw();
    </script></body></html>`;
  }

  function buildQuizHtml(p) {
    const title = p.title || "三題考倒老師";
    const subtitle = p.subtitle || "由 Python 產出的專屬互動測驗";
    const accent = p.accent || "#5b3e96";
    const dataStr = safeJson(p.cards || []);
    return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${BASE_CSS}
    .hero{background:${esc(accent)}}
    .btn{background:${esc(accent)};border-color:${esc(accent)}}
    .btn.alt{background:#fff;color:${esc(accent)}}
    .qtxt{font-size:19px;font-weight:900;margin:8px 0 14px;line-height:1.5}
    .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .opt{padding:13px 15px;border-radius:12px;border:1.5px solid #d5cfc1;background:#faf8f4;font:inherit;font-size:15px;font-weight:800;text-align:left;cursor:pointer}
    .opt:hover{border-color:${esc(accent)};background:#fff}
    .fb{margin-top:14px;padding:12px 14px;border-radius:11px;font-weight:700;font-size:14.5px}
    .fb.ok{background:#ecfdf5;color:#065f46;border:1.3px solid #6ee7b7}
    .fb.bad{background:#fff1f2;color:#9f1239;border:1.3px solid #fda4af}
    @media(max-width:560px){.opts{grid-template-columns:1fr}}
    </style></head><body><div class="wrap">
      <header class="hero">
        <p class="eyebrow">INTERACTIVE QUIZ · CREATED WITH PYTHON</p>
        <h1>${esc(title)}</h1>
        <p class="sub">${esc(subtitle)}</p>
      </header>
      <section class="panel" id="stage"></section>
      <div class="foot">由 Telearn Python 筆記本產出 · 支援自動計分與錯題重練</div>
    </div><script>
      const ALL=${dataStr};
      let deck=ALL.slice(), idx=0, score=0, wrong=[], picked=null;
      const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      function render(){
        const el=document.getElementById("stage");
        if(idx>=deck.length){
          el.innerHTML='<h2 style="margin:0 0 8px;">挑戰結束！得分：'+score+' / '+deck.length+' 題</h2>'
            +(wrong.length?'<p style="margin:0 0 12px;color:#9f1239;font-weight:700;">共有 '+wrong.length+' 題答錯，要不要再雪恥一次？</p>':'<p style="margin:0 0 12px;color:#065f46;font-weight:700;">全部答對！看來要再加幾題更難的才行！</p>')
            +'<div class="pill-row">'
            +(wrong.length?'<button class="btn" id="b-retry">只重練錯題 ('+wrong.length+')</button>':'')
            +'<button class="btn alt" id="b-all">全部重玩</button></div>';
          if(document.getElementById("b-retry"))document.getElementById("b-retry").onclick=()=>{deck=wrong.slice();idx=0;score=0;wrong=[];picked=null;render();};
          document.getElementById("b-all").onclick=()=>{deck=ALL.slice();idx=0;score=0;wrong=[];picked=null;render();};
          return;
        }
        const [q,a,b,key,hint]=deck[idx];
        const ok=picked===key;
        el.innerHTML='<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;color:#66706b;"><span>第 '+(idx+1)+' / '+deck.length+' 題</span><span>目前得分：'+score+'</span></div>'
          +'<div class="qtxt">'+esc(q)+'</div>'
          +'<div class="opts"><button class="opt" data-p="A">A. '+esc(a)+'</button><button class="opt" data-p="B">B. '+esc(b)+'</button></div>'
          +(picked?'<div class="fb '+(ok?'ok':'bad')+'">'+(ok?'答對了！':'答錯了！正解是 '+esc(key)+'。')+'<br>'+esc(hint)+'</div><div style="margin-top:12px;"><button class="btn" id="b-next">'+(idx===deck.length-1?'看總分':'下一題 →')+'</button></div>':'');
        el.querySelectorAll("[data-p]").forEach(btn=>btn.onclick=()=>{
          if(picked)return;
          picked=btn.dataset.p;
          if(picked===key)score+=1; else wrong.push(deck[idx]);
          render();
        });
        if(document.getElementById("b-next"))document.getElementById("b-next").onclick=()=>{idx+=1;picked=null;render();};
      }
      render();
    </script></body></html>`;
  }

  function buildStickersHtml(p) {
    const title = p.title || "社團貼紙比價神器";
    const storeA = p.store_a || "甲店";
    const storeB = p.store_b || "乙店";
    const dataStr = safeJson({ rows: p.rows || [], budget: Number(p.budget ?? 150), storeA, storeB });
    return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${BASE_CSS}
    .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}
    .pbox{padding:14px 16px;border-radius:13px;border:1.5px solid #e4dfd3;background:#faf8f4}
    .pbox.win{border-color:#143d32;background:#ebf6f1}
    .pbox strong{display:block;font-family:ui-monospace,Menlo,monospace;font-size:24px;color:#143d32;margin-top:4px}
    input[type=range]{width:100%;accent-color:#143d32}
    input[type=number]{width:110px;padding:6px 9px;border-radius:8px;border:1.4px solid #c9c3b6;font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:800}
    table{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:8px}
    th,td{padding:7px 9px;border-bottom:1px solid #ece7dc;text-align:left}
    th{background:#faf8f4;color:#143d32}
    </style></head><body><div class="wrap">
      <header class="hero">
        <p class="eyebrow">PRICE COMPARATOR · CREATED WITH PYTHON</p>
        <h1>${esc(title)}</h1>
        <p class="sub">拖動張數與調整預算，即時查看 Python 算好的每一筆報價結果！</p>
      </header>
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
          <label style="font-weight:800;">目前選擇印量：<strong id="cur-n" style="color:#143d32;font-size:18px;"></strong> 張</label>
          <label style="font-weight:800;">我的預算：<input type="number" id="b-in" min="0" step="10" /> 元</label>
        </div>
        <input type="range" id="rng" min="0" max="0" value="0" />
        <div class="grid2" id="boxes"></div>
        <div id="verdict" style="padding:10px 13px;border-radius:10px;background:#faf8f4;border:1.3px solid #dfd9cb;font-weight:800;color:#143d32;"></div>
      </section>
      <section class="panel">
        <strong style="font-size:14.5px;">預算試算結果</strong>
        <div id="budget-msg" style="margin-top:6px;font-size:14.5px;font-weight:800;color:#9c4221;"></div>
        <details style="margin-top:10px;"><summary style="cursor:pointer;font-weight:800;color:#143d32;">展開全部 Python 報價明細表</summary>
          <table><thead><tr><th>張數</th><th>${esc(storeA)}</th><th>${esc(storeB)}</th><th>推薦</th></tr></thead><tbody id="tb"></tbody></table>
        </details>
      </section>
      <div class="foot">由 Telearn Python 筆記本產出 · 離線可用</div>
    </div><script>
      const D=${dataStr};
      const rows=D.rows;
      const rng=document.getElementById("rng"), bin=document.getElementById("b-in");
      rng.max=Math.max(0,rows.length-1);
      rng.value=Math.min(rows.length-1, Math.max(0, rows.findIndex(r=>r[0]>=10)));
      bin.value=D.budget;
      document.getElementById("tb").innerHTML=rows.map(r=>'<tr><td>'+r[0]+' 張</td><td>'+r[1]+' 元</td><td>'+r[2]+' 元</td><td><strong>'+r[3]+'</strong></td></tr>').join("");
      function draw(){
        if(!rows.length)return;
        const [n,a,b,store]=rows[Number(rng.value)];
        document.getElementById("cur-n").textContent=n;
        document.getElementById("boxes").innerHTML=
          '<div class="pbox '+(a<=b?'win':'')+'"><small>'+D.storeA+'</small><strong>'+a+' 元</strong></div>'+
          '<div class="pbox '+(b<=a?'win':'')+'"><small>'+D.storeB+'</small><strong>'+b+' 元</strong></div>';
        document.getElementById("verdict").textContent=a===b?"兩家同價（"+a+" 元）！剛好落在轉折點上。":"選「"+store+"」最省錢，便宜 "+Math.abs(a-b)+" 元！";
        const bud=Math.max(0,Number(bin.value)||0);
        const fits=rows.filter(r=>Math.min(r[1],r[2])<=bud);
        document.getElementById("budget-msg").textContent=fits.length?"預算 "+bud+" 元內，最多可印 "+fits[fits.length-1][0]+" 張（最低花費 "+Math.min(fits[fits.length-1][1],fits[fits.length-1][2])+" 元）！":"預算 "+bud+" 元低於清單中所有印量，請調高預算或減少張數。";
      }
      rng.oninput=draw; bin.oninput=draw; draw();
    </script></body></html>`;
  }

  function buildAppHtml(app) {
    if (!app || !app.kind) return "";
    if (app.kind === "bookshop") return buildBookshopHtml(app.payload || {});
    if (app.kind === "poster") return buildPosterHtml(app.payload || {});
    if (app.kind === "quiz") return buildQuizHtml(app.payload || {});
    if (app.kind === "stickers") return buildStickersHtml(app.payload || {});
    return "";
  }

  // ===== 8 Creative Project Templates (Zero Dry Syntax, Built for Reading + Design + AI!) =====
  const STUDIO_TEMPLATES = {
    bookshop_l2: {
      title: "02_我的選書推薦規則.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 A（第 2 堂）｜我的個人選書推薦器\n1. 先按 `Shift + Enter` 執行，輸入心情試跑一次。\n2. 把書名、作者和推薦理由換成**妳自己真正喜歡或想看的三本書**。\n3. 試著多加一個 `elif` 心情選項（例如「想放空」或「考完試慶祝」），最後請老師輸入心情來測妳的程式！",
        },
        {
          type: "code",
          source: `mood = input("今天的心情是？（想靜一靜 / 需要靈感 / 想看故事）：").strip()

if mood == "想靜一靜":
    print("推薦：《小王子》— 聖修伯里")
    print("書摘：真正重要的東西，用眼睛是看不見的。")
elif mood == "需要靈感":
    print("推薦：《設計的心理學》— Don Norman")
    print("書摘：好設計自己會說話，讓人推錯門的是門把沒設計好。")
elif mood == "想看故事":
    print("推薦：《解憂雜貨店》— 東野圭吾")
    print("書摘：你的地圖是一張白紙，所以可以自由決定想去哪裡。")
else:
    print("找不到這個心情，先推薦妳去翻翻桌邊最近的一本書！")`,
        },
      ],
    },
    bookshop_l3: {
      title: "03_我的線上選書誌網頁.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 A（第 3 堂）｜用 Python 產出「我的專屬選書誌」互動網頁\n- 修改下面的 `books` 書單（每本書都能自訂書背代表色 `color`！），按 `Shift + Enter` 立刻在下方預覽並下載獨立 `.html` 網頁。\n- **AI 協作點子**：可以問 AI「請用同樣的 Python dict 格式（含 title, author, mood, mins, color, quote, note）幫我推薦 3 本適合高中生讀的設計或小說書單」，貼進 `books` 再跑一次看看！",
        },
        {
          type: "code",
          source: `books = [
    {
        "title": "小王子",
        "author": "聖修伯里",
        "mood": "想靜一靜",
        "mins": 35,
        "color": "#143d32",
        "quote": "「真正重要的東西，用眼睛是看不見的，必須用心感受。」",
        "note": "雨天或考完試的晚上翻開幾頁，整個人都會慢下來。",
    },
    {
        "title": "設計的心理學",
        "author": "Don Norman",
        "mood": "需要靈感",
        "mins": 45,
        "color": "#b45309",
        "quote": "「好設計自己會說話；讓人推錯門的不是你笨，是門把沒設計好。」",
        "note": "看懂日常物品背後的貼心巧思，超啟發設計靈感！",
    },
    {
        "title": "解憂雜貨店",
        "author": "東野圭吾",
        "mood": "想看故事",
        "mins": 60,
        "color": "#5b3e96",
        "quote": "「你的地圖是一張白紙，所以反而可以自由決定想去哪裡。」",
        "note": "五封跨越時空的信串出溫暖故事，一口氣就讀完了。",
    },
]

# 用迴圈自動統計妳的書牆（也可以過濾 45 分鐘內讀得完的書！）
quick_reads = []
for b in books:
    if b["mins"] <= 45:
        quick_reads.append(b["title"])
print("目前收藏共", len(books), "本書｜45 分鐘內可讀：", quick_reads)

# 一鍵把 Python 書單變成專屬互動選書網頁！
save_bookshop(books, title="我的專屬選書誌", subtitle="依照此刻的心情，挑一本今天想讀的書", accent="#143d32")`,
        },
      ],
    },
    poster_l2: {
      title: "02_配色對比度品管師.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 B（第 2 堂）｜用 Python 檢查設計配色會不會「字太淡看不清」\n- 國際設計規範（WCAG）規定：正文文字與背景的**對比度至少要 >= 4.5** 才不會看得很吃力，**>= 7.0** 屬於頂級清晰（AAA）。\n- 先跑跑看，再改動 `bg`（背景色）和 `ink`（字色）的十六進位色碼，親眼看 Python 幫妳做設計品管！",
        },
        {
          type: "code",
          source: `# 試著改改看這兩個色碼！（例如把 ink 改成 "#b8b4aa" 看看會不會觸發警告！）
bg = "#f6f2e9"     # 溫潤米紙底色
ink = "#143d32"    # 深森林墨綠色

ratio = contrast_ratio(bg, ink)
print(f"這組配色的閱讀對比度：{ratio:.2f} : 1")

if ratio >= 7.0:
    print("評等：AAA 頂級清晰！非常適合做閱讀海報或長文章排版。")
elif ratio >= 4.5:
    print("評等：AA 清楚好讀！符合專業網站與海報標準。")
else:
    print("警告：對比度太低了！建議把背景調亮或把文字調深一點。")`,
        },
      ],
    },
    poster_l3: {
      title: "03_閱讀金句海報工坊.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 B（第 3 堂）｜多組色票自動審查 ＋ 匯出互動設計海報網頁\n- 用 `for` 迴圈一次檢查所有配色方案的對比度，只保留好看又清楚的方案，再一鍵產出互動海報網頁！\n- **AI 協作點子**：請 AI「針對『京都雨天書店』主題，給我 3 組高質感的 Hex 色票（含 name, bg, ink, accent）」，貼進 `palettes` 讓妳的 Python 程式自動幫 AI 的美感把關！",
        },
        {
          type: "code",
          source: `quote = "「閱讀是在別人的世界裡，練習看見自己的形狀。」"
author = "我的閱讀手帖 · 2026"

palettes = [
    {"name": "森林書房", "bg": "#f6f2e9", "ink": "#143d32", "accent": "#c26d47"},
    {"name": "京都秋紙", "bg": "#fbf5ee", "ink": "#3d241c", "accent": "#b84a39"},
    {"name": "深夜黑膠", "bg": "#181a24", "ink": "#f5f0e6", "accent": "#e5a95c"},
    {"name": "太淡的測試色", "bg": "#f5f3ef", "ink": "#c2beb5", "accent": "#d1cdc4"},
]

# 用 for 迴圈自動檢查每一組配色，篩出合格（對比度 >= 4.5）的專業方案！
good_palettes = []
for p in palettes:
    r = contrast_ratio(p["bg"], p["ink"])
    status = "通過" if r >= 4.5 else "退件（太淡！）"
    print(f"{p['name']}｜對比度 {r:.2f}:1 → {status}")
    if r >= 4.5:
        good_palettes.append(p)

# 把通過品管的色票一鍵輸出成互動金句海報網頁！
save_poster(quote, author=author, tag="READING POSTER", palettes=good_palettes)`,
        },
      ],
    },
    quiz_l2: {
      title: "02_一題考倒老師.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 C（第 2 堂）｜先改一題，馬上換老師坐下來答題！\n1. 先按 `Shift + Enter` 玩一遍。\n2. 把題目、選項和答對／答錯的**吐槽文字**改成妳自己設計的一題。\n3. 改完把鍵盤交給老師，看看老師會不會踩中妳的陷阱！",
        },
        {
          type: "code",
          source: `print("你在比賽中超過了原本的第二名，你現在是第幾名？")
print("A. 第一名    B. 第二名")
guess = input("請老師選 A 或 B：").strip().upper()

if guess == "B":
    print("答對了！竟然沒有被騙到，你接替了第二名的位置。")
elif guess == "A":
    print("哈哈中計了！前面還有原本的第一名喔！")
else:
    print("老師不要亂按啦，請輸入 A 或 B！")`,
        },
      ],
    },
    quiz_l3: {
      title: "03_三題考倒老師網頁版.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 C（第 3 堂）｜多題計分 ＋ 錯題收集 ＋ 匯出互動測驗網頁\n- 每題格式：`[題目, 選項A, 選項B, 正解(\"A\"或\"B\"), 吐槽說明]`。\n- **AI 協作點子**：請 AI「針對我最喜歡的《某本書／某部動畫》，幫我照 `[題目, A, B, 正解, 解說]` 格式出 5 題會讓大人猜錯的題目」，貼進 `cards` 立刻變出能傳給朋友玩的互動測驗網頁！",
        },
        {
          type: "code",
          source: `cards = [
    ["你在比賽中超過了原本的第二名，你現在是第幾名？", "第一名", "第二名", "B", "超過第二名後，你就接替了他的位置。"],
    ["時鐘敲 3 下從第一下到第三下經過 4 秒，同樣節奏敲 6 下要幾秒？", "8 秒", "10 秒", "B", "敲 6 下只有 5 個間隔，2 × 5 = 10 秒！"],
    ["一件 100 元的商品先漲價 20%，再降價 20%，最後是多少元？", "96 元", "100 元", "A", "先漲到 120 元，再打 8 折其實只剩 96 元！"],
]

# 先執行一次文字檢查，再一鍵輸出成互動測驗網頁（內建自動計分＋錯題重練！）
print(f"題庫共 {len(cards)} 題，準備生成互動測驗網頁…")
save_quiz(cards, title="三題考倒老師", subtitle="答錯的人要請喝飲料！", accent="#5b3e96")`,
        },
      ],
    },
    stickers_l2: {
      title: "02_社團貼紙比價規則.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 D（第 2 堂）｜社團印貼紙哪家划算？\n- 甲店：每張 12 元；乙店：開版費 80 元，每張 4 元。\n- 先分別測試輸入 `9`、`10`、`11` 張，親眼看看轉折點發生在哪裡！\n- 進階挑戰：試著把價格改成你們社團真的問到的班服／飲料／印刷報價！",
        },
        {
          type: "code",
          source: `n = int(input("社團要印幾張貼紙？請輸入正整數："))
a = 12 * n
b = 80 + 4 * n
print(f"印 {n} 張｜甲店：{a} 元，乙店：{b} 元")

if a < b:
    print(f"選甲店比較便宜！可以省 {b - a} 元。")
elif a > b:
    print(f"選乙店比較便宜！可以省 {a - b} 元。")
else:
    print("兩家剛好同價！這時可以改比交貨速度或紙質。")`,
        },
      ],
    },
    stickers_l3: {
      title: "03_比價交叉曲線與網頁.ipynb",
      cells: [
        {
          type: "note",
          source: "## 作品 D（第 3 堂）｜自動掃描 1~30 張 ＋ 畫出黃金交叉曲線 ＋ 匯出比價網頁\n- 按 `Shift + Enter` 一次看到：① 預算 150 元最多印幾張、② 甲乙兩店的**交叉成本折線圖**、③ 可拖動滑桿的專屬互動比價網頁！\n- **AI 協作點子**：問 AI「如果想加入第三家廠商『丙店：滿 20 張每張 6 元、未滿每張 10 元』，我應該怎麼改寫這段 Python 判斷？」",
        },
        {
          type: "code",
          source: `budget = 150
quantities = list(range(1, 31))
rows, fits = [], []
a_prices, b_prices = [], []

for n in quantities:
    a = 12 * n
    b = 80 + 4 * n
    store = "甲店" if a < b else ("乙店" if a > b else "同價")
    rows.append([n, a, b, store])
    a_prices.append(a)
    b_prices.append(b)
    if min(a, b) <= budget:
        fits.append(n)

print(f"預算 {budget} 元內，最多可以印 {max(fits, default=0)} 張！")

# 1. 畫出甲店 vs 乙店的黃金交叉成本曲線！
plot_compare(quantities, {"甲店 (12元/張)": a_prices, "乙店 (80+4元/張)": b_prices}, title="社團貼紙報價交叉曲線（10 張剛好同價！）", xlabel="印量 (張)", ylabel="總價 (元)")

# 2. 一鍵匯出可拖動滑桿的專屬比價網頁！
save_stickers(rows, budget=budget, title="社團貼紙比價神器")`,
        },
      ],
    },
  };

  global.TE_LAB_EXPORTERS = {
    buildAppHtml,
    STUDIO_TEMPLATES,
  };
})(window);
