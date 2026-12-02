/* ============================================================
   MagiLex — mcl-sa.js（問題のスコアアタックの共通の仕組み）★★ 2026-12-03 新規
   ------------------------------------------------------------
   ご指定「MagiLex に分野別の問題や別の科目も足していきたい → 土台から」
   ・気体スコアアタック（2026-12-02 夜・mcl-gas.js）の遊び方の部分を、そのままここへ移した。
     スコアアタックを1本足すときは、データのファイル（問題・ステージ・棚に並べるもの・ずかん）を書いて MCLSA.make(…) を呼ぶだけ。
     ・mcl-subj.js の extra に「mcl-sa-kit.js → mcl-sa.js → データのファイル」の順に書く（科目ごと）
     ・全端末の最高（WORLD BEST）は II の core/tops.js の TOPS に名前を1つ足す（Firebase のルールは tops/$board＝lex で始まる名前すべてに効く・貼り直し不要）
   ・遊び方（気体と同じ）：
       NORMAL＝選択肢に名前つき・1問 20秒・まちがえた問題はステージの最後にもう一度（正解で +50）
       HARD  ＝名前なし・1問 12秒・ライフ3（0 でゲームオーバー）・得点 1.5倍
       ステージれんしゅう＝1ステージの問題を全部（記録は残さない）／ずかん＝棚に並ぶもの（気体なら14種）の説明をいつでも
       得点＝正解 100＋速さ 最大100＋コンボ 最大200・ステージのボーナス・全問ノーミス +2,000・HARD はライフ1つ +500
       ごほうび＝最後までクリアしたとき P.reward XEVA（れんしゅう・ゲームオーバー・途中でやめたときは無し）
   ・記録はその科目の記録の best（<rec>N＝NORMAL の最高点・<rec>H＝HARD・<rec>C＝最大コンボ・<rec>P＝遊んだ回数・<rec>Ok＝最多正解）。
     気体は rec "gs"（前と同じ gsN…）・WORLD BEST は board "lexGas"（前と同じ）＝これまでの記録はそのまま。
   ・画面の id・操作の名前は P.id から作る（気体＝"gs"：#mclGs・#gsRoot・data-a="gsStart" … 前と同じ）
   ★ 確かめるときは window.__MCL_<ID>_NOSAVE = true（気体＝__MCL_GS_NOSAVE）で記録とごほうびを書かない。
     インスタンスの _peek() がいまの問題と正解の番号を返す（_pick・_next・_skip も）
   ★ 見た目と音は mcl-sa-kit.js（ケミカル・ルートと同じ CSS・ドットの字・効果音・BGM）＋ここの CSS（.sa-）
   ============================================================
   データ（P）の書き方：
     id … 短い名前（英小文字2〜4字）。rec … 記録の名前（ふつう id と同じ）。board … WORLD BEST の名前（core/tops.js の TOPS）
     ac / ac2 … 色（ロゴの2行目・棚の数・ホームの札のふち）
     t … 文字：{ aria, small, l1, l2, sub, modeN, modeH, book, bookSmall, bookLead, how:[…li の HTML], first, found, comp, mini:{ small, b }, rewardMsg }
     stages … [{ t:"英字", nm:"名前", sub:"説明" }…]・per … 1回のプレイで1ステージから出す数
     qs … [[ステージ, 問題（HTML）, 答え, [まちがい3つ], 説明, 光らせるもの（id か配列）]…]
     order … 棚に並べるものの id（順番）・cols … 棚の列（ふつう order の半分）
     icon(id) … 見えているものの絵（SVG）・hid() … まだのものの絵・label(id) … 短い名前（化学式など）・name(id) … 名前
     tag(id) … 答え合わせの下に出す一言・card(id) … ずかんの1枚（.sa-card の HTML）・demo … タイトルに並べる id
     homeIcon … ホームの札の絵・ranks … [["S",点],["A",点],…["D",0]]・reward … クリアの XEVA
     fmt(s) … 選択肢・答え・説明の HTML（無ければ文字のまま）
   ============================================================ */
(function () {
  "use strict";
  const M = window.MCL, U = window.MCLUI, K = window.MCLSAKit;
  if (!M || !U || !K) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = M.esc;
  const nf = (n) => Number(n || 0).toLocaleString();
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const { SFX, LOGO, XI, BI, pad6 } = K;
  const LIST = [];

  /* ══════════════ 見た目（ここだけの CSS。土台は mcl-sa-kit.js の CSS）══════════════ */
  const CSS = `
.mclrt.sax .rt-logo h2.l2{color:var(--sa-ac,#6dff9c)}
.sa-shelf{position:absolute;inset:0;display:grid;grid-template-columns:repeat(var(--sa-cols,7),1fr);grid-template-rows:1fr 1fr;gap:2px 6px;padding:8px 10px 6px}
.sa-b{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;min-width:0;border-bottom:3px solid #2b3a8c;padding-bottom:3px}
.sa-b svg{width:min(44px,78%);height:auto;aspect-ratio:1;display:block}
.sa-b span{font:400 .66rem ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16",monospace;color:#4a548f;white-space:nowrap}
.sa-b.on span{color:#eaf6ff}
.sa-b.pop svg{animation:saPop .7s steps(7) both}
.sa-b.pop span{color:#ffe14d}
@keyframes saPop{0%{transform:scale(.55);filter:brightness(3)}55%{transform:scale(1.18);filter:brightness(1.6)}100%{transform:scale(1);filter:none}}
.sa-cnt{position:absolute;right:8px;top:6px;z-index:2;font:400 .56rem "Press Start 2P",ui-monospace,monospace;color:var(--sa-ac,#6dff9c);letter-spacing:.06em}
.sa-ops.sa-long{grid-template-columns:1fr;min-height:0}
.sa-ops.sa-long .rt-op{min-height:46px;padding:7px 8px 7px 30px;align-items:flex-start;text-align:left}
.sa-tags{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:3px}
.sa-tag{display:inline-flex;align-items:center;gap:5px;font-size:.74rem;color:#cfe0ff}
.sa-tag svg{width:18px;height:18px;flex:none}
.sa-tag b{color:#eaf6ff;font-weight:400}
.sa-demo .sa-dm{display:flex;justify-content:center;gap:clamp(6px,2.4vw,16px);padding:4px 0 2px}
.sa-demo .sa-b{border:0;padding:0}
.sa-demo .sa-b svg{width:clamp(28px,8vw,40px)}
.sa-bk{gap:10px}
.sa-card{border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.9);padding:10px 12px 8px}
.sa-ch{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.sa-ch svg{width:34px;height:34px;flex:none}
.sa-ch b{font:400 1.05rem "Press Start 2P","DotGothic16",ui-monospace,monospace;color:var(--sa-ac,#6dff9c)}
.sa-ch span{font-size:.98rem;color:#fff}
.sa-card dl{margin:0;display:grid;grid-template-columns:5.8em 1fr;gap:3px 8px;font-size:.8rem;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16","MS Gothic",monospace}
.sa-card dt{color:#ff5fd2}
.sa-card dd{margin:0;color:#dbe6ff;overflow-wrap:anywhere}
.sa-card dd.eq{color:#ffe14d}
.sa-mr{padding:7px 2px;border-top:1px dashed #2b3a8c;font-size:.8rem}
.sa-mr:first-of-type{border-top:0}
.sa-mr b{display:block;color:#9fe9ff;font-weight:400}
.sa-mr p{margin:2px 0 0;color:#dbe6ff;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16","MS Gothic",monospace}
.sa-mr p em{font-style:normal;color:#ffe14d}
.rtm.sa{border-color:var(--sa-ac);box-shadow:0 0 0 2px #0b1030,0 0 0 4px var(--sa-ac2),0 6px 16px rgba(10,14,60,.25)}
.rtm.sa::before{background:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px),radial-gradient(120% 140% at 0% 0%,color-mix(in srgb,var(--sa-ac) 20%,transparent),transparent 60%)}
@media (min-width:760px){.sa-shelf{padding:12px 18px 10px;gap:4px 14px}.sa-b svg{width:min(54px,70%)}.sa-b span{font-size:.78rem}}
@media (prefers-reduced-motion:reduce){.sa-b.pop svg{animation:none}}
`;
  function css() {
    K.css();   /* 土台（.mclrt・.rt-*・ホームの札 .rtm）。ドットの字（フォント）はゲームを開いたときだけ読む（root） */
    if ($("#mclSaCss")) return;
    const st = document.createElement("style"); st.id = "mclSaCss"; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ══════════════ 1本のスコアアタックを作る ══════════════ */
  function make(P) {
    const id = P.id, cap = id.charAt(0).toUpperCase() + id.slice(1);
    const I = (n) => id + n;                       /* 画面の id・操作の名前（気体：gsRoot・gsStart …） */
    const HOST = "mcl" + cap, OPEN = id + "-open";
    const NOSAVE = "__MCL_" + id.toUpperCase() + "_NOSAVE";
    const nosave = () => !!window[NOSAVE];
    const T = P.t, ST = P.stages, QS = P.qs, PER = P.per, ORDER = P.order;
    const fmt = P.fmt || esc;
    const RK = P.rec || id;
    const BYL = {}; ORDER.forEach((x) => { BYL[P.label(x)] = x; });   /* 選択肢の文字 → 棚のもの（名前を出す） */
    const pool = (si) => QS.filter((q) => q[0] === si);
    const TOTAL = ST.length * PER;
    const acStyle = "--sa-ac:" + (P.ac || "#6dff9c") + ";--sa-ac2:" + (P.ac2 || "#ffe14d");

    /* ── 記録・得点 ── */
    const SC = { base: 100, speed: 100, step: 20, max: 200, stageP: 500, stageC: 100, retry: 50, nomiss: 2000, hardMul: 1.5, life: 500 };
    const LIMIT = { n: 20, h: 12 };
    function best() { let b = {}; try { b = M.get().best || {}; } catch (e) {} return { n: b[RK + "N"] || 0, h: b[RK + "H"] || 0, c: b[RK + "C"] || 0, p: b[RK + "P"] || 0, ok: b[RK + "Ok"] || 0 }; }
    const RANKS = P.ranks;
    const rankAt = (r, mode) => Math.ceil(r[1] * (mode === "h" ? SC.hardMul : 1));
    function rankOf(score, mode) { for (const r of RANKS) if (score >= rankAt(r, mode)) return r[0]; return "D"; }
    function nextRank(score, mode) { const i = RANKS.findIndex((r) => r[0] === rankOf(score, mode)); return i > 0 ? { r: RANKS[i - 1][0], left: rankAt(RANKS[i - 1], mode) - score } : null; }
    function rankTableHTML(open) {
      return '<details class="rt-how rt-rkt"' + (open ? " open" : "") + '><summary>ランクの目安（どの点でどのランク）</summary><table><thead><tr><th>RANK</th><th>NORMAL</th><th>HARD</th></tr></thead><tbody>' +
        RANKS.map((r, i) => "<tr><td><i class=\"r" + r[0] + "\">" + r[0] + "</i></td>" + ["n", "h"].map((m) => "<td>" + (r[1] ? nf(rankAt(r, m)) + " 点〜" : nf(rankAt(RANKS[i - 1], m) - 1) + " 点まで") + "</td>").join("") + "</tr>").join("") +
        "</tbody></table><p>HARD は得点が 1.5倍なので、ランクの点も 1.5倍です。ゲームオーバー・ステージれんしゅうにはランクがつきません。</p></details>";
    }
    /* 全端末の最高（X2.tops の P.board） */
    const TOPS = P.board && window.X2 && window.X2.tops;
    let WB = null;
    function wbText(m) { const x = WB && WB[m]; return x ? pad6(x.s) + "<i>" + rankOf(x.s, m) + "</i>" : "------"; }
    function wbPaint() {
      const t = $("#" + I("WbT"));
      if (t) t.innerHTML = "<span>WORLD BEST・全端末の最高</span><b>NORMAL " + wbText("n") + "</b><b>HARD " + wbText("h") + "</b>";
      const r = $("#" + I("WbR"));
      if (r && G) {
        const x = WB && WB[G.mode];
        r.innerHTML = G.wbRec ? "<em>WORLD RECORD!</em><small>全端末の最高を更新しました</small>" : x ? "<small>全端末の最高（" + (G.mode === "h" ? "HARD" : "NORMAL") + "）</small><b>" + pad6(x.s) + "<i>" + rankOf(x.s, G.mode) + "</i></b>" : "<small>全端末の最高</small><b>------</b>";
      }
    }
    function wbLoad() {
      if (!TOPS) return;
      TOPS.get(P.board).then((v) => { if (v) { WB = { n: v.n || null, h: v.h || null }; wbPaint(); } }).catch(() => {});
    }
    function wbSubmit(g) {
      if (!TOPS || nosave() || g.practice || !(g.score > 0)) { wbLoad(); return; }
      TOPS.submit(P.board, g.mode, g.score).then((r) => {
        if (r && r.best) { WB = Object.assign({}, WB || {}); WB[g.mode] = r.best; g.wbRec = !!r.rec; wbPaint(); if (r.rec && G === g) burst(40); }
        else wbLoad();
      }).catch(() => wbLoad());
    }
    function saveBest(g) {
      if (nosave() || g.practice) return false;
      let rec = false;
      try {
        M.mut((s) => {
          s.best = s.best || {};
          const k = g.mode === "h" ? RK + "H" : RK + "N";
          if (g.score > (s.best[k] || 0)) { s.best[k] = g.score; rec = true; }
          s.best[RK + "C"] = Math.max(s.best[RK + "C"] || 0, g.maxCombo);
          s.best[RK + "P"] = (s.best[RK + "P"] || 0) + 1;
          if (g.mode !== "h") s.best[RK + "Ok"] = Math.max(s.best[RK + "Ok"] || 0, g.ok);
        });
      } catch (e) {}
      return rec;
    }
    function reward(g) {
      if (nosave() || g.practice || g.over || !(P.reward > 0)) return 0;
      try { return M.earn(P.reward, T.rewardMsg) || 0; } catch (e) { return 0; }
    }

    /* ── 棚 ── */
    function shelfHTML(found, pops) {
      return ORDER.map((x) => {
        const on = !!found[x];
        return '<div class="sa-b' + (on ? " on" : "") + (pops && pops.indexOf(x) >= 0 ? " pop" : "") + '" data-g="' + x + '">' + (on ? P.icon(x) : P.hid()) +
          "<span>" + (on ? P.label(x) : "?") + "</span></div>";
      }).join("");
    }

    /* ── 画面の土台 ── */
    let G = null, VIEW = null;
    let tmr = [], tick = 0, banDone = null;
    const later = (fn, ms) => { const t = setTimeout(() => { tmr = tmr.filter((x) => x !== t); fn(); }, ms); tmr.push(t); return t; };
    const clearLater = () => { tmr.forEach(clearTimeout); tmr = []; };
    function stopTimer() { if (tick) { clearInterval(tick); tick = 0; } }
    function stopAll() { clearLater(); stopTimer(); K.bgmStop(); banDone = null; }
    function root() {
      css(); K.font();
      let el = $("#" + HOST);
      if (!el) {
        el = document.createElement("div"); el.id = HOST; el.className = "mclrt sax"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", T.aria);
        el.setAttribute("style", acStyle);
        el.innerHTML = '<div class="rt-root" id="' + I("Root") + '"></div>'; document.body.appendChild(el);
      }
      if (el.hidden || !el.classList.contains("on")) { el.hidden = false; void el.offsetWidth; el.classList.add("on"); }
      document.body.classList.add(OPEN);
      return $("#" + I("Root"));
    }
    function open() { title(); }
    function close() {
      stopAll(); G = null; VIEW = null;
      const el = $("#" + HOST); if (!el) return;
      el.classList.remove("on"); document.body.classList.remove(OPEN);
      setTimeout(() => { if (!el.classList.contains("on")) { el.hidden = true; const r = $("#" + I("Root")); if (r) r.innerHTML = ""; } }, 230);
      try { if (U.tab === "home") U.go("home", true); } catch (e) {}
    }
    function burst(n) {
      const host = $("#" + HOST); if (!host) return;
      const cols = [P.ac || "#6dff9c", "#4de8ff", "#ffe14d", "#ff5fd2", "#ffffff"];
      for (let i = 0; i < (n || 40); i++) {
        const p = document.createElement("i"); p.className = "rt-cf";
        p.style.cssText = "left:" + (Math.random() * 100).toFixed(1) + "%;background:" + cols[i % cols.length] + ";animation-delay:" + (Math.random() * 0.5).toFixed(2) + "s;animation-duration:" + (1.4 + Math.random() * 1.2).toFixed(2) + "s";
        host.appendChild(p); setTimeout(() => p.remove(), 3400);
      }
    }

    /* ── タイトル ── */
    function title() {
      stopAll(); G = null; VIEW = null;
      const b = best(), r = root();
      r.innerHTML = '<div class="rt-ttl">' +
        '<button class="rt-x" data-a="' + I("Close") + '" aria-label="閉じる">' + XI + "</button>" +
        '<div class="rt-logo"><small>' + esc(T.small) + "</small><h2>" + LOGO(T.l1) + '</h2><h2 class="l2">' + LOGO(T.l2) + "</h2><p>" + esc(T.sub) + "</p></div>" +
        '<div class="rt-demo sa-demo" aria-hidden="true"><div class="sa-dm">' + (P.demo || []).map((x) => '<div class="sa-b on">' + P.icon(x) + "<span>" + P.label(x) + "</span></div>").join("") + "</div></div>" +
        '<div class="rt-hi"><span>HI-SCORE</span><b>NORMAL ' + pad6(b.n) + (b.n ? "<i>" + rankOf(b.n, "n") + "</i>" : "") + "</b><b>HARD " + pad6(b.h) + (b.h ? "<i>" + rankOf(b.h, "h") + "</i>" : "") + "</b></div>" +
        (TOPS ? '<div class="rt-hi rt-wb" id="' + I("WbT") + '"></div>' : "") +
        '<div class="rt-menu">' +
          '<button class="rt-btn pri" data-a="' + I("Start") + '" data-m="n"><b>▶ NORMAL</b><small>' + esc(T.modeN) + "・1問 " + LIMIT.n + "秒・全" + TOTAL + "問を最後まで</small></button>" +
          '<button class="rt-btn hard" data-a="' + I("Start") + '" data-m="h"><b>▶ HARD</b><small>' + esc(T.modeH) + "・1問 " + LIMIT.h + "秒・ライフ3・得点 1.5倍</small></button>" +
          '<div class="rt-row"><button class="rt-btn sm" data-a="' + I("Stages") + '"><b>ステージれんしゅう</b></button><button class="rt-btn sm" data-a="' + I("Book") + '"><b>' + esc(T.book) + "</b></button></div>" +
        "</div>" +
        '<details class="rt-how"><summary>あそびかた・得点</summary><ul>' +
          T.how.join("") +
          "<li>得点：正解 <b>100</b> ＋ 速さ（最大 <b>100</b>）＋ コンボ（1問ごとに +20・最大 <b>+200</b>）。</li>" +
          "<li>ステージをノーミスで <b>+500</b>（ミスありは +100）。全問ノーミスで <b>+2,000</b>。</li>" +
          "<li>NORMAL：まちがえた問題は、ステージの終わりにもう一度（正解で +50）。</li>" +
          "<li>HARD：まちがい・時間切れでライフ −1。0 でゲームオーバー。残ったライフ1つにつき +500。</li>" +
          (P.reward > 0 ? "<li>ごほうび：最後までクリアするたびに <b>" + P.reward + " XEVA</b>（れんしゅう・ゲームオーバーはなし）。</li>" : "") +
          (TOPS ? "<li>WORLD BEST：XEVARION II のすべての端末でいちばん高い点です（だれの記録かは出ません）。</li>" : "") +
        "</ul></details>" +
        rankTableHTML(false) +
        '<p class="rt-cr">' + (b.p ? "あそんだ回数 " + b.p + "・最大コンボ " + b.c : esc(T.first)) + "</p></div>";
      wbPaint();
      wbLoad();
    }
    function stagesScreen() {
      stopAll(); G = null; VIEW = null;
      root().innerHTML = '<div class="rt-ttl rt-stl"><button class="rt-x" data-a="' + I("Title") + '" aria-label="タイトルへもどる">' + BI + "</button>" +
        '<div class="rt-logo sm"><small>PRACTICE</small><p>ステージれんしゅう</p></div>' +
        '<p class="rt-note">1ステージの問題を全部出します（NORMAL のルール・記録とごほうびはありません）。</p><div class="rt-stg">' +
        ST.map((s, i) => '<button class="rt-btn st" data-a="' + I("Prac") + '" data-i="' + i + '"><i>STAGE ' + (i + 1) + "・" + s.t + "</i><b>" + esc(s.nm) + "</b><small>" + esc(s.sub) + "・" + pool(i).length + "問</small></button>").join("") + "</div></div>";
    }

    /* ── ずかん ── */
    function book() {
      const back = G && G.phase === "end" ? I("Result") : I("Title");
      stopAll(); VIEW = "book";
      root().innerHTML = '<div class="rt-ttl sa-bk"><button class="rt-x" data-a="' + back + '" aria-label="もどる">' + BI + "</button>" +
        '<div class="rt-logo sm"><small>' + esc(T.bookSmall) + "</small><p>" + esc(T.book) + "</p></div>" +
        '<p class="rt-note">' + esc(T.bookLead) + "</p>" +
        ORDER.map(P.card).join("") + "</div>";
    }

    /* ── あそぶ画面 ── */
    const KEYS = ["A", "B", "C", "D"];
    function newGame(mode, stages, practice) {
      stopAll(); VIEW = null;
      const plan = stages.map((si) => (practice ? shuffle(pool(si).slice()) : shuffle(pool(si).slice()).slice(0, PER)));
      G = { mode, stages, practice, plan, score: 0, combo: 0, maxCombo: 0, ok: 0, asked: 0, lives: mode === "h" ? 3 : 99, si: -1,
        found: {}, comp: false, log: [], miss: [], stMiss: 0, stageBonus: 0, extra: 0, t0: Date.now(), phase: "", cur: null,
        queue: [], retry: false, retryList: [], total: plan.reduce((a, p) => a + p.length, 0) };
      root().innerHTML = '<div class="rt-play" id="' + I("Play") + '">' +
        '<header class="rt-hud"><button class="rt-ib" data-a="' + I("Pause") + '" aria-label="一時停止">Ⅱ</button>' +
          '<div><small>SCORE</small><b id="' + I("Score") + '">000000</b></div><div><small>STAGE</small><b id="' + I("Stg") + '">1/' + ST.length + "</b></div>" +
          '<div><small>COMBO</small><b id="' + I("Combo") + '">0</b></div><div><small id="' + I("Ql") + '">QUIZ</small><b id="' + I("Qn") + '">01/' + G.total + "</b></div>" +
          '<button class="rt-ib' + (K.bgmOn() ? "" : " off") + '" data-a="' + I("Bgm") + '" id="' + I("BgmB") + '" aria-label="BGM の入／切">♪</button></header>' +
        '<div class="rt-view" id="' + I("View") + '"><div class="sa-shelf" id="' + I("Shelf") + '" style="--sa-cols:' + (P.cols || Math.ceil(ORDER.length / 2)) + '"></div><span class="sa-cnt" id="' + I("Cnt") + '"></span>' +
          '<div class="rt-pop" id="' + I("Pop") + '"></div><div class="rt-ban" id="' + I("Ban") + '" data-a="' + I("Ban") + '" hidden></div></div>' +
        '<div class="rt-q" id="' + I("Q") + '"></div><div class="rt-time"><i id="' + I("Bar") + '"></i></div><div class="rt-ops sa-ops" id="' + I("Ops") + '"></div><div class="rt-foot" id="' + I("Foot") + '"></div>' +
        '<div class="rt-pz" id="' + I("Pz") + '" hidden></div></div>';
      paintShelf();
      K.bgmStart();
      SFX.start();
      nextStage();
    }
    const E = (n) => $("#" + I(n));
    function paintShelf(pops) {
      const box = E("Shelf"); if (!box || !G) return;
      box.innerHTML = shelfHTML(G.found, pops);
      const c = E("Cnt"); if (c) c.textContent = Object.keys(G.found).length + "/" + ORDER.length;
    }
    function hud() {
      if (!G || !E("Score")) return;
      E("Score").textContent = pad6(G.score);
      E("Stg").textContent = G.practice ? "練習" : (G.si + 1) + "/" + G.stages.length;
      E("Combo").textContent = G.combo;
      if (G.mode === "h") { E("Ql").textContent = "LIFE"; E("Qn").innerHTML = '<span class="rt-life">' + "♥".repeat(Math.max(0, G.lives)) + "<s>" + "♥".repeat(3 - Math.max(0, G.lives)) + "</s></span>"; }
      else { E("Ql").textContent = G.retry ? "RETRY" : "QUIZ"; E("Qn").textContent = String(Math.min(G.asked + (G.phase === "ask" && !G.retry ? 1 : 0), G.total)).padStart(2, "0") + "/" + G.total; }
    }
    const flow = (fn) => () => { if (!G) return; if (G.paused) { G.pend = fn; return; } fn(); };
    function banner(t1, t2, ms, done, cls) {
      const b = E("Ban"); if (!b || !G) { if (done) done(); return; }
      b.className = "rt-ban " + (cls || ""); b.innerHTML = "<b>" + LOGO(t1) + "</b><span>" + esc(t2) + "</span>"; b.hidden = false;
      G.phase = "ban";
      banDone = () => { banDone = null; b.hidden = true; if (done) done(); };
      later(flow(() => { if (banDone) banDone(); }), ms);
    }
    function skipBan() { if (G && !G.paused && G.phase === "ban" && banDone) { clearLater(); banDone(); } }
    function popUp(txt, cls) {
      const p = E("Pop"); if (!p) return;
      const e = document.createElement("span"); e.className = "rt-pp " + (cls || ""); e.textContent = txt; p.appendChild(e);
      setTimeout(() => e.remove(), 1100);
    }

    function nextStage() {
      if (!G) return;
      G.si++;
      if (G.si >= G.stages.length) return finish(false);
      const S = ST[G.stages[G.si]];
      G.queue = G.plan[G.si].slice(); G.retry = false; G.retryList = []; G.stMiss = 0; G.cur = null;
      E("Q").innerHTML = "<small>STAGE " + (G.stages[G.si] + 1) + "　" + esc(S.sub) + "</small>"; E("Q").className = "rt-q";
      E("Ops").innerHTML = ""; E("Ops").className = "rt-ops sa-ops"; E("Foot").innerHTML = "";
      hud(); SFX.sel();
      banner(G.practice ? "PRACTICE" : "STAGE " + (G.si + 1), S.nm + "　" + S.t, 1500, ask, "");
    }
    function ask() {
      if (!G) return;
      if (!G.queue.length) {
        if (!G.retry && G.retryList.length) {
          G.retry = true; G.queue = G.retryList.slice(); G.retryList = [];
          E("Ops").innerHTML = ""; E("Foot").innerHTML = ""; hud(); SFX.sel();
          banner("RETRY!", "まちがえた " + G.queue.length + " 問を もう一度", 1400, ask, "retry");
          return;
        }
        return stageClear();
      }
      const it = G.queue.shift();
      const opts = shuffle([it[2]].concat(it[3]));
      const q = { it, opts, ans: opts.indexOf(it[2]), limit: LIMIT[G.mode], used: 0, t0: 0, left: 0 };
      G.cur = q; G.phase = "ask";
      E("Q").innerHTML = (G.retry ? '<i class="rt-rd b">RETRY</i>' : "") + "<b>" + it[1] + "</b>"; E("Q").className = "rt-q";
      const long = opts.some((o) => String(o).length > 12);
      E("Ops").className = "rt-ops sa-ops" + (long ? " sa-long" : "");
      E("Ops").innerHTML = opts.map((o, i) => {
        const x = BYL[o], nm = x && G.mode !== "h" ? "<small>" + esc(P.name(x)) + "</small>" : "";
        return '<button class="rt-op" data-a="' + I("Pick") + '" data-i="' + i + '"><i>' + KEYS[i] + "</i><b>" + fmt(o) + "</b>" + nm + "</button>";
      }).join("");
      E("Foot").innerHTML = '<span class="rt-hint">' + (G.retry ? "RETRY：正解で +" + SC.retry : U.isTouch ? "" : "A〜D・1〜4 キーでもえらべます") + "</span>";
      hud();
      startTimer();
    }
    function startTimer() {
      stopTimer();
      const q = G.cur; q.t0 = performance.now(); q.lastSec = 99;
      const bar = E("Bar"); if (bar) { bar.style.transition = "none"; bar.style.width = "100%"; bar.className = ""; }
      tick = setInterval(() => {
        if (!G || G.phase !== "ask" || G.paused || G.cur !== q) return;
        q.left = Math.max(0, q.limit - ((performance.now() - q.t0) / 1000 + q.used));
        const b = E("Bar");
        if (b) { b.style.transition = "width .12s linear"; b.style.width = (q.left / q.limit * 100).toFixed(1) + "%"; b.className = q.left / q.limit < 0.25 ? "low" : ""; }
        if (q.left > 0 && q.left <= 3 && Math.ceil(q.left) !== q.lastSec) { q.lastSec = Math.ceil(q.left); SFX.tick(); }
        if (q.left <= 0) judge(-1);
      }, 100);
    }
    /* 答え合わせ。i＝えらんだ番号（-1＝時間切れ） */
    function judge(i) {
      if (!G || G.phase !== "ask" || G.paused) return;
      const q = G.cur, it = q.it; stopTimer(); G.phase = "fb";
      q.left = i < 0 ? 0 : Math.max(0, q.limit - ((performance.now() - q.t0) / 1000 + q.used));
      const ok = i === q.ans, first = !G.retry;
      let gain = 0, parts = null;
      if (ok) {
        if (first) {
          G.ok++; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
          const sp = Math.round(SC.speed * q.left / q.limit), cb = Math.min(SC.max, (G.combo - 1) * SC.step);
          parts = [SC.base, sp, cb]; gain = SC.base + sp + cb;
          if (G.mode === "h") gain = Math.round(gain * SC.hardMul);
        } else gain = SC.retry;
        G.score += gain;
      } else if (first) {
        G.combo = 0; G.stMiss++; G.miss.push(it);
        if (G.mode === "h") G.lives--; else G.retryList.push(it);
      }
      if (first) { G.asked++; G.log.push({ q: it[1], ok, sel: i, t: Math.round((q.limit - q.left) * 10) / 10, gain }); }
      /* 棚：その問題のものが光る（まちがえても正しいものが光る） */
      const ids = [].concat(it[5] || []), fresh = ids.filter((x) => !G.found[x]);
      ids.forEach((x) => { G.found[x] = 1; });
      paintShelf(ids);
      /* 選択肢に ◯✕（HARD は答えたあとに名前も出す） */
      $$("#" + I("Ops") + " .rt-op").forEach((b, k) => {
        b.disabled = true; b.classList.add(k === q.ans ? "ok" : k === i ? "ng" : "dim");
        const x = BYL[q.opts[k]];
        if (x && G.mode === "h" && !$("small", b)) b.insertAdjacentHTML("beforeend", "<small>" + esc(P.name(x)) + "</small>");
      });
      const judgeHTML = ok
        ? '<span class="rt-j ok">◯ せいかい！ <b>+' + gain + "</b>" + (parts ? " <small>正解" + parts[0] + "・速さ" + parts[1] + (parts[2] ? "・コンボ" + parts[2] : "") + (G.mode === "h" ? "（×1.5）" : "") + "</small>" : "") + "</span>"
        : '<span class="rt-j ng">✕ ' + (i < 0 ? "時間切れ…" : "ざんねん…") + (G.mode === "h" ? " ライフ −1" : first ? " あとでもう一度！" : "") + "</span>";
      const tags = ids.length ? '<span class="sa-tags">' + ids.map((x) => '<span class="sa-tag">' + P.icon(x) + "<b>" + P.label(x) + "</b>" + esc(P.tag(x)) + "</span>").join("") + "</span>" : "";
      E("Q").innerHTML = judgeHTML + "<p>" + (ok ? "" : "正解は <em>" + fmt(it[2]) + "</em>。") + fmt(it[4]) + "</p>" + tags;
      E("Q").className = "rt-q fb " + (ok ? "ok" : "ng");
      E("Foot").innerHTML = '<button class="rt-next" data-a="' + I("Next") + '">' + (G.mode === "h" && G.lives <= 0 ? "けっかへ ▶" : "つぎへ ▶") + "</button>";
      hud();
      if (fresh.length && !G.comp && Object.keys(G.found).length === ORDER.length) { G.comp = true; later(() => { popUp(T.comp, "cb"); burst(30); }, 700); }
      if (ok) {
        SFX.ok(); popUp("+" + gain);
        if (first && G.combo >= 3) { popUp(G.combo + " COMBO!", "cb"); later(() => SFX.combo(G.combo), 190); }
        later(flow(next), 1700);
      } else {
        SFX.ng(); popUp(i < 0 ? "TIME UP" : "MISS", "ng");
        const v = E("View"); if (v) { v.classList.remove("shake"); void v.offsetWidth; v.classList.add("shake"); }
      }
    }
    function next() {
      if (!G || G.phase !== "fb" || G.paused) return;
      clearLater(); G.phase = "";
      if (G.mode === "h" && G.lives <= 0) return finish(true);
      ask();
    }
    function stageClear() {
      const perfect = G.stMiss === 0, bonus = perfect ? SC.stageP : SC.stageC;
      G.score += bonus; G.stageBonus += bonus; G.cur = null; G.retry = false;
      E("Q").innerHTML = '<span class="rt-j ok">' + (perfect ? "ノーミス！" : "ステージクリア！") + " ボーナス <b>+" + bonus + "</b></span><small>" + esc(ST[G.stages[G.si]].nm) + "</small>"; E("Q").className = "rt-q fb ok";
      E("Ops").innerHTML = ""; E("Foot").innerHTML = "";
      hud(); SFX.stage(); if (perfect) burst(26);
      banner(perfect ? "PERFECT!" : "STAGE CLEAR", "ボーナス +" + bonus, 2000, nextStage, perfect ? "perfect" : "clear");
    }
    function finish(over) {
      const g = G; stopAll();
      g.phase = "end"; g.over = !!over; g.ms = Date.now() - g.t0; g.extra = 0; g.noMiss = false;
      if (!over && !g.practice) {
        if (!g.miss.length) { g.noMiss = true; g.extra += SC.nomiss; }
        if (g.mode === "h") g.extra += Math.max(0, g.lives) * SC.life;
        g.score += g.extra;
      }
      g.rec = saveBest(g);
      g.reward = reward(g);
      result();
      wbSubmit(g);
    }
    function missRow(it) {
      return '<div class="sa-mr"><b>' + it[1] + "</b><p>正解：<em>" + fmt(it[2]) + "</em>　" + fmt(it[4]) + "</p></div>";
    }
    function result() {
      const g = G; if (!g) return title();
      VIEW = null;
      const rk = g.practice || g.over ? "" : rankOf(g.score, g.mode);
      const tm = Math.round(g.ms / 1000), miss = g.miss.filter((x, i) => g.miss.indexOf(x) === i);
      const nx = rk ? nextRank(g.score, g.mode) : null;
      root().innerHTML = '<div class="rt-res' + (g.over ? " over" : "") + '">' +
        '<h2 class="rt-rh">' + LOGO(g.over ? "GAME OVER" : g.practice ? "CLEAR!" : "ALL CLEAR!") + "</h2>" +
        (rk ? '<div class="rt-rank r' + rk + '"><small>RANK</small><b>' + rk + "</b></div>" : "") +
        '<div class="rt-rs"><small>' + (g.practice ? "PRACTICE" : g.mode === "h" ? "HARD" : "NORMAL") + " SCORE</small><b>" + pad6(g.score) + "</b>" + (g.rec ? "<em>NEW RECORD!</em>" : "") +
          (nx ? '<p class="rt-nx">次のランク ' + nx.r + " まで あと " + nf(nx.left) + " 点</p>" : "") + "</div>" +
        (TOPS && !g.practice ? '<div class="rt-wbr" id="' + I("WbR") + '"><small>全端末の最高</small><b>……</b></div>' : "") +
        '<ul class="rt-st"><li><span>正解</span><b>' + g.ok + " / " + g.asked + (g.over ? "（全" + g.total + "問）" : "") + "</b></li><li><span>最大コンボ</span><b>" + g.maxCombo + "</b></li>" +
          "<li><span>タイム</span><b>" + Math.floor(tm / 60) + ":" + String(tm % 60).padStart(2, "0") + "</b></li><li><span>ステージのボーナス</span><b>+" + nf(g.stageBonus) + "</b></li>" +
          "<li><span>" + esc(T.found) + "</span><b>" + Object.keys(g.found).length + " / " + ORDER.length + "</b></li>" +
          (g.noMiss ? "<li><span>全問ノーミス</span><b>+" + nf(SC.nomiss) + "</b></li>" : "") +
          (g.mode === "h" && !g.over && !g.practice ? "<li><span>のこりライフ ×" + Math.max(0, g.lives) + "</span><b>+" + nf(Math.max(0, g.lives) * SC.life) + "</b></li>" : "") +
          (g.reward ? '<li class="rt-rw"><span>クリアのごほうび</span><b>+' + nf(g.reward) + " XEVA</b></li>" : "") + "</ul>" +
        (miss.length ? '<details class="rt-ms" open><summary>まちがえた問題（' + miss.length + "）</summary>" + miss.map(missRow).join("") + "</details>" : g.asked ? '<p class="rt-note">ノーミス！ すばらしい！</p>' : "") +
        (g.practice ? '<p class="rt-note">れんしゅうの記録とごほうびはありません。</p>' : "") +
        '<div class="rt-menu"><button class="rt-btn pri" data-a="' + I("Again") + '"><b>▶ もう一度</b></button>' +
          '<div class="rt-row"><button class="rt-btn sm" data-a="' + I("Book") + '"><b>' + esc(T.book) + '</b></button><button class="rt-btn sm" data-a="' + I("Title") + '"><b>タイトルへ</b></button></div></div>' +
        rankTableHTML(false) + "</div>";
      if (g.over) SFX.over(); else { SFX.clear(); burst(g.practice ? 30 : 70); }
      wbPaint();
    }

    /* ── 一時停止 ── */
    function pause() {
      if (!G || G.paused || G.phase === "end" || !E("Play")) return;
      G.paused = true;
      if (G.phase === "ask" && G.cur) G.cur.used += (performance.now() - G.cur.t0) / 1000;
      K.bgmStop();
      const p = E("Pz"); p.hidden = false;
      p.innerHTML = '<div class="rt-pzb"><h3>PAUSE</h3><button class="rt-btn pri" data-a="' + I("Resume") + '"><b>▶ つづける</b></button>' +
        '<button class="rt-btn sm" data-a="' + I("Title") + '"><b>やめてタイトルへ</b></button><p>' + (G.practice ? "" : "やめると、この回の記録とごほうびは残りません。") + "</p></div>";
    }
    function resume() {
      if (!G || !G.paused) return;
      G.paused = false; if (G.cur) G.cur.t0 = performance.now();
      const p = E("Pz"); if (p) { p.hidden = true; p.innerHTML = ""; }
      K.bgmStart();
      if (G.pend) { const f = G.pend; G.pend = null; f(); }
    }

    /* ── ホームの入口（mcl-ui.js の playHub が MCLSA.LIST から並べる）── */
    function miniHTML() {
      css();
      const b = best(), hi = Math.max(b.n, b.h);
      return '<button class="rtm sa" data-a="' + I("Open") + '" style="' + acStyle + '"><span class="rtm-ic" aria-hidden="true">' + P.homeIcon + "</span>" +
        '<span class="rtm-t"><small>' + esc(T.mini.small) + (b.p ? "" : "<i>NEW</i>") + "</small><b>" + esc(T.mini.b) + "</b><em>" + (hi ? "HI <b>" + nf(hi) + "</b>" : "全" + TOTAL + "問") + "</em></span>" +
        '<span class="rtm-go">▶</span></button>';
    }

    /* ── 操作 ── */
    const A = U.act;
    A[I("Open")] = () => { SFX.sel(); open(); };
    A[I("Close")] = () => close();
    A[I("Title")] = () => { SFX.sel(); title(); };
    A[I("Stages")] = () => { SFX.sel(); stagesScreen(); };
    A[I("Start")] = (el) => { newGame(el.dataset.m === "h" ? "h" : "n", ST.map((s, i) => i), false); };
    A[I("Prac")] = (el) => { newGame("n", [Number(el.dataset.i) || 0], true); };
    A[I("Again")] = () => { const g = G; if (g) newGame(g.mode, g.stages, g.practice); else title(); };
    A[I("Pick")] = (el) => { judge(Number(el.dataset.i)); };
    A[I("Next")] = () => next();
    A[I("Ban")] = () => skipBan();
    A[I("Pause")] = () => pause();
    A[I("Resume")] = () => resume();
    A[I("Book")] = () => { SFX.sel(); book(); };
    A[I("Result")] = () => { SFX.sel(); result(); };
    A[I("Bgm")] = () => {
      const on = !K.bgmOn();
      try { localStorage.setItem("x2a.lex.rtBgm", on ? "1" : "0"); } catch (e) {}
      const b = E("BgmB"); if (b) b.classList.toggle("off", !on);
      if (on && G && !G.paused) K.bgmStart(); else K.bgmStop();
      if (on && !K.soundOn()) U.toast("設定の「効果音」がオフのあいだは、BGM も鳴りません");
    };
    document.addEventListener("keydown", (e) => {
      if (!document.body.classList.contains(OPEN) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (U.sheetOpen && U.sheetOpen()) return;
      const k = e.key;
      if (k === "Escape") {
        e.preventDefault();
        if (G && G.phase !== "end" && E("Play")) { if (G.paused) resume(); else pause(); }
        else if (VIEW) { if (G && G.phase === "end") result(); else title(); }
        else if ($("#" + HOST + " .rt-stl") || $("#" + HOST + " .rt-res")) title();
        else close();
        return;
      }
      if (!G || G.paused) return;
      if (G.phase === "ask") {
        const i = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : k.length === 1 ? "abcd".indexOf(k.toLowerCase()) : -1;
        if (i >= 0 && i < G.cur.opts.length) { e.preventDefault(); judge(i); }
      } else if (k === "Enter" || k === " ") {
        if (G.phase === "fb") { e.preventDefault(); next(); } else if (G.phase === "ban") { e.preventDefault(); skipBan(); }
      }
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden && G && E("Play") && (G.phase === "ask" || G.phase === "fb" || G.phase === "ban")) pause(); });

    const inst = { id, P, open, close, miniHTML, ST, QS, TOTAL, best,
      /* 確かめる用：いまの問題と正解の番号／えらぶ／つぎへ／帯を飛ばす */
      _peek: () => (G ? { phase: G.phase, q: G.cur && G.cur.it[1], ans: G.cur ? G.cur.ans : -1, score: G.score, combo: G.combo, si: G.si, asked: G.asked, ok: G.ok, lives: G.lives, retry: G.retry, paused: !!G.paused, over: !!G.over, found: Object.keys(G.found).length, total: G.total } : null),
      _pick: (i) => judge(i), _next: () => next(), _skip: () => skipBan() };
    LIST.push(inst);
    /* 読みこみの順番で、ホームがこのファイルより先に描かれていたら描き直す（入口を出す） */
    if (document.readyState !== "loading" && U.tab === "home" && !document.querySelector('.rtm[data-a="' + I("Open") + '"]')) { try { U.go("home", true); } catch (e) {} }
    return inst;
  }

  window.MCLSA = { make, LIST };
})();
