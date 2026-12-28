/* ============================================================
   MagiDerby — 画面（★★ 2026-10-21 実際の GⅠ 用）
   ------------------------------------------------------------
   ・タブ：GⅠ（今年の24レース・次のレース）／馬券（買った馬券・収支）／データ（今年の GⅠ の傾向）
   ・レースを開くと：出馬表・馬柱・オッズ・コース・結果（★★ 2026-10-26 ご指定「結果で再現は要りません」で再現は外した）
   ・馬券：単勝〜3連単 × 通常・ボックス・ながし・フォーメーション。締切は発走の2分前（サーバーの時刻で判定）
   ============================================================ */
(function () {
  "use strict";
  const D = window.MD_DATA, N = window.MD_NET, B = window.MD_BET, RC = window.MD_RACE;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString("ja-JP");
  const now = () => B.clock.now();
  const U = { tab: "home", idx: null, err: "", rid: null, race: null, ex: null, rtab: "card", otype: "win", oaxis: 0, player: null, tkf: "all", tkr: "", tkt: "", tks: "new", resAll: {}, data: null, lastSt: "", year: 0, arch: {}, archErr: {} };   /* ★★ 2026-11-02 year＝見ている年（0＝今年）・arch＝過去の年のデータ */
  const TAB_KEY = "x2a.derby.tab";   /* 見ていたタブ（この窓のあいだだけ・初代は md_tab） */
  try { const t = sessionStorage.getItem(TAB_KEY); if (t === "home" || t === "tickets" || t === "data") U.tab = t; } catch (e) {}
  const X2 = window.X2;
  const xevaNow = () => { try { return X2 ? X2.wallet().xeva : 0; } catch (e) { return 0; } };   /* II のお財布の XEVA（初代は XEVA.getBalance） */

  /* ══════════ 小物 ══════════ */
  const wk = (w) => D.WAKU[(w || 1) - 1] || D.WAKU[0];
  const wakuChip = (w, txt) => { const c = wk(w); return '<i class="wk" style="background:' + c.bg + ";color:" + c.ink + ";border-color:" + c.line + '">' + esc(txt == null ? w || "" : txt) + "</i>"; };
  const noChip = (no, w) => { const c = wk(w); return '<b class="no" style="background:' + c.bg + ";color:" + c.ink + ";border-color:" + c.line + '">' + esc(no || "–") + "</b>"; };
  const posCls = (p) => { const n = N.posNum(p); return n === 1 ? "p1" : n === 2 ? "p2" : n === 3 ? "p3" : n <= 5 ? "p5" : n === 99 ? "px" : ""; };
  const yen = (y) => fmt(y);
  /* 着差 "1.1/4" → "1 1/4"（netkeiba の書き方を JRA の書き方に） */
  const mgStr = (m) => String(m || "").replace(/^(\d+)\.(\d\/\d)$/, "$1 $2");
  function toast(msg, kind) {
    const t = document.createElement("div"); t.className = "toast " + (kind || ""); t.innerHTML = msg;
    $("#toasts").appendChild(t); setTimeout(() => t.classList.add("out"), 2600); setTimeout(() => t.remove(), 3200);
  }
  function raceOf(rid) {
    const r = N.allRaces(U.idx).find((x) => x.rid === rid);   /* ★★ 2026-11-30 注目馬のレース（follow）も */
    if (r) return r;
    for (const y of Object.keys(U.arch)) { const a = (U.arch[y].races || []).find((x) => x.rid === rid); if (a) return a; }
    const t = U.idx && Object.values(B.load().tk).find((x) => x && x.rid === rid);   /* ★ 2026-12-28 前の年に買った馬券のレース（一覧は新しい年） */
    return t && now() > N.postAt(t) ? B.rowOf(t) : null;
  }
  /* ★★ 2026-11-02 ご指定「それぞれの GⅠ レースで自分の買った馬券と払い戻しなどの結果を合計で」：馬券の合計
     n＝枚数・cost＝買った額（全部）・pay＝払戻（返還をふくむ）・pend＝結果待ち／未確認の枚数・pl＝確定した券の収支（払戻 − 買った額） */
  function tkSum(list) {
    const o = { n: 0, cost: 0, pay: 0, pend: 0, hit: 0, sc: 0, pl: 0 };
    list.forEach((t) => {
      o.n++; o.cost += B.paidOf(t);   /* ★★ 2026-12-22 馬券チケットで買ったぶんは入れない */
      if (t.st === "open" || t.st === "ready") { o.pend++; return; }
      o.pay += t.pay || 0; o.sc += B.paidOf(t); if (t.st === "hit") o.hit++;
    });
    o.pl = o.pay - o.sc;
    return o;
  }
  const plStr = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + fmt(Math.abs(v));
  function sumHTML(o, title) {
    return '<div class="tksum">' + (title ? "<h4>" + title + "</h4>" : "") + '<div class="tksum-g">' +
      "<span><small>馬券</small><b>" + o.n + "</b>枚</span>" +
      "<span><small>買った額</small><b>" + fmt(o.cost) + "</b></span>" +
      "<span><small>払い戻し</small><b>" + fmt(o.pay) + "</b></span>" +
      '<span class="' + (o.pl > 0 ? "plus" : o.pl < 0 ? "minus" : "") + '"><small>収支</small><b>' + (o.sc ? plStr(o.pl) : "–") + "</b></span>" +
      "<span><small>的中</small><b>" + o.hit + "</b>枚</span></div>" +
      (o.pend ? '<p class="tksum-n">結果待ち・未確認の ' + o.pend + " 枚（" + fmt(o.cost - o.sc) + " XEVA）は収支に入っていません</p>" : "") + "</div>";
  }
  function shortNm(r) { return D.shortName(r.nm); }
  function surfCls(r) { return r && r.surf === "ダ" ? "dirt" : "turf"; }
  function courseStr(r) { return esc(r.place) + " " + esc(r.surf || "") + esc(r.dist || "") + "m"; }
  function prizeStr(p) { if (!p || !p[0]) return ""; const v = p[0]; return v >= 10000 ? (v / 10000).toFixed(v % 10000 ? 1 : 0).replace(/\.0$/, "") + "億円" : fmt(v) + "万円"; }
  function agoStr(ms) { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 1 ? "たった今" : m < 60 ? m + "分前" : m < 1440 ? Math.floor(m / 60) + "時間前" : Math.floor(m / 1440) + "日前"; }

  /* ══════════ ヘッダー ══════════ */
  function paintHead() {
    const x = $("#hdXeva"); if (x) x.textContent = fmt(xevaNow());
    const c = $("#hdClock"); if (c) c.textContent = N.hms(now());
    const d = $("#hdSync"); if (d) d.classList.toggle("ok", B.clock.ok());
    const o = $("#offBar"); if (o) o.hidden = N.online !== false;
  }

  /* ══════════ GⅠ（ホーム） ══════════ */
  function loadingHTML(err) {
    if (err) return '<div class="empty"><b>データを読めませんでした</b><p>' + esc(err) + '</p><p class="sm">実際の GⅠ の情報は、PC の自動取得（1時間ごと）が置いたものを読んでいます。少し待ってからもう一度開いてください。</p><button class="btn" data-a="reload">↻ もう一度読む</button></div>';
    return '<div class="empty"><div class="spin"></div><b>今年の GⅠ を読みこんでいます…</b></div>';
  }
  function statusChip(st) { return '<span class="chip st-' + st + '">' + esc(N.STATUS[st] || "") + "</span>"; }
  function cdBlock(r, st) {
    const t = now();
    if (st === "sale") return '<div class="cd"><span>締切まで</span><b data-cd="' + N.closeAt(r) + '">' + N.left(N.closeAt(r) - t) + '</b><small>締切 ' + esc(N.hm(N.closeAt(r))) + "（発走の" + D.CLOSE_BEFORE / 60 + "分前）・結果と払い戻しはデータが届きしだい</small>" +
      (r.st === "entry" ? '<small class="cd-pre">枠順の発表前です。馬名で買えます（馬番は発表されしだい券に入ります' + (r.nar ? "" : "・ふつうは木曜の午後") + '）</small>' : "") + "</div>";
    if (st === "pre") return '<div class="cd"><span>発売開始まで</span><b data-cd="' + N.saleAt(r) + '">' + N.left(N.saleAt(r) - t) + '</b><small>' + esc(N.dtStr(N.saleAt(r))) + " から発売・締切 " + esc(N.hm(N.closeAt(r))) + "（発走の" + D.CLOSE_BEFORE / 60 + "分前）</small></div>";
    /* ★★ 2026-10-22 前日発売の締切（土曜 17:30）〜当日発売（土曜 19:30）。JRA と同じく、このあいだは買えない */
    if (st === "gap") { const nx = N.nextSaleAt(r, t) || N.closeAt(r); return '<div class="cd"><span>当日発売まで</span><b data-cd="' + nx + '">' + N.left(nx - t) + '</b><small>前日発売は終了・' + esc(N.dtStr(nx)) + " から当日発売（締切 " + esc(N.hm(N.closeAt(r))) + "）</small></div>"; }
    if (st === "entry") return '<div class="cd"><span>発走まで</span><b data-cd="' + N.postAt(r) + '">' + N.left(N.postAt(r) - t) + '</b><small>発売は ' + esc(N.dtStr(N.saleAt(r))) + " から（枠順の発表前でも馬名で買えます・枠順はふつう木曜の午後）</small></div>";
    if (st === "sched" && r.nar) return '<div class="cd"><span>レースの日</span><b>' + esc(N.dateStr(r.date)) + "</b><small>出馬表は2〜3日前に出ます。出たらすぐに馬券を買えます</small></div>";
    if (st === "sched") return '<div class="cd"><span>発走まで</span><b data-cd="' + N.postAt(r) + '">' + N.left(N.postAt(r) - t) + '</b><small>出走登録は1週間前の日曜</small></div>';
    if (st === "closed") return '<div class="cd hot"><span>締切 ── 発走まで</span><b data-cd="' + N.postAt(r) + '">' + N.left(N.postAt(r) - t) + "</b></div>";
    if (st === "run") return '<div class="cd hot"><span>🏇 発走しました！</span><small>結果は自動取得を待っています（GⅠ の日は数分ごと）</small></div>';
    if (st === "wait") return '<div class="cd"><span>⏳ 結果待ち</span><small>結果と払戻金は自動取得が届けます（GⅠ の日は発走の前後に数分ごと）。届きしだい精算します（' + PAY_NOTE + "）</small></div>";
    return "";
  }
  /* ★★ 2026-10-26 ご指定「結果や払い戻しは端末が情報を受信でき次第。そのため取得時刻が前後することを注意」 */
  const PAY_NOTE = "結果の取得の時刻は前後することがあります";
  /* ★★ 2026-10-26 ご指定「競馬のライブ配信へのショートカット」：JRA 公式の無料ライブ（グリーンチャンネル「中央競馬全レース中継」・開催日の 9〜17時ごろ・20〜30秒おくれ） */
  const LIVE_URL = "https://www.jra.go.jp/tvradio/racelive/";
  /* ★ 2026-12-24 東京大賞典（地方競馬・大井）：ライブは地方競馬の公式の配信へ */
  const NAR_LIVE = "https://keiba-lv-st.jp/";
  function liveBtn(big, r) {
    if (r && N.isNar(r.rid)) return '<a class="btn live' + (big ? " big" : "") + '" href="' + NAR_LIVE + '" target="_blank" rel="noopener"><b>📺 ライブ配信を見る</b><small>地方競馬の公式・無料（映像は少しおくれます）</small></a>';
    return '<a class="btn live' + (big ? " big" : "") + '" href="' + LIVE_URL + '" target="_blank" rel="noopener"><b>📺 ライブ配信を見る</b><small>JRA 公式・無料（開催日の 9〜17時ごろ・映像は少しおくれます）</small></a>';
  }
  /* レースの日で、発走の前後（発売中〜結果待ち）ならライブのボタンを大きく */
  function liveDay(r, st) { return r && N.ymd(now()) === r.date && (st === "sale" || st === "closed" || st === "run" || st === "wait"); }
  /* ★ 2026-12-28 オッズはいつも小数1けた（4 → 4.0） */
  const o1 = (v) => { const n = Number(v); return n > 0 ? n.toFixed(1) : esc(v); };
  function topPicks(r, race, k) {
    if (!race) return "";
    const ents = N.runners(race).filter((e) => !e.cx);
    const rows = ents.map((e) => ({ e: e, o: N.winOdds(race, e) })).filter((x) => x.o).sort((a, b) => a.o[1] - b.o[1]).slice(0, k || 5);
    if (!rows.length) return "";
    const kind = race.odds && race.odds.kind;
    return '<div class="picks"><div class="picks-h">' + esc(N.oddsKindNm[kind] || "オッズ") + (race.odds && race.odds.at ? "<small>" + esc(String(race.odds.at).slice(5, 16)) + " 時点</small>" : "") + "</div>" +
      rows.map((x) => '<div class="pk">' + (x.e.no ? noChip(x.e.no, x.e.waku) : '<b class="no dim">–</b>') + '<span class="pk-nm">' + esc(x.e.nm) + '<small>' + esc(x.e.j || "") + '</small></span><span class="pk-o"><b>' + o1(x.o[0]) + "</b><small>" + esc(x.o[1]) + "人気</small></span></div>").join("") + "</div>";
  }
  function heroHTML(r) {
    if (!r) return "";
    const t = now(), st = N.status(r, t);
    const race = r.rid ? N.peekRace(r.rid) : null;
    if (r.rid && !race) N.race(r.rid, r.st === "result").then(autoRender).catch(() => {});
    const inf = D.info(r.nm);
    let body = "";
    if (st === "final" && race && race.result) {
      const fin = race.result.rows.filter((x) => N.posNum(x.pos) <= 3).sort((a, b) => N.posNum(a.pos) - N.posNum(b.pos));
      const P = race.result.pay || {};
      body = '<div class="podium">' + fin.map((x) => '<div class="pd ' + posCls(x.pos) + '"><em>' + esc(x.pos) + "着</em>" + noChip(x.no, x.waku) + "<b>" + esc(x.nm) + "</b><small>" + esc(x.j) + "・" + esc(x.pop) + "人気</small></div>").join("") + "</div>" +
        '<div class="paymini">' + [["win", "単勝"], ["quin", "馬連"], ["tri", "3連単"]].map((k) => { const p = (P[k[0]] || [])[0]; return p ? "<span><small>" + k[1] + "</small><b>" + yen(p.y) + "</b><i>" + esc(p.c.join(k[0] === "tri" ? "→" : "-")) + "</i></span>" : ""; }).join("") + "</div>";
    } else body = topPicks(r, race, 5);
    const btns = st === "final"
      ? '<button class="btn" data-race="' + r.rid + '" data-rt="result">結果・払戻を見る</button>'   /* ★★ 2026-10-26 ご指定「結果で再現は要りません」→ 再現アニメのボタンは外した */
      : r.rid ? '<button class="btn" data-race="' + r.rid + '">出馬表・データ</button>' + (st === "sale" ? '<button class="btn pri buy-go" data-bet="' + r.rid + '">馬券を買う<small>発売中</small></button>' : prepOk(r, st) ? '<button class="btn pri" data-bet="' + r.rid + '">買い目を作っておく</button>' : "") : "";
    return '<section class="hero ' + surfCls(r) + " s-" + st + '">' +
      '<div class="hero-deco" aria-hidden="true"></div>' +
      '<div class="hero-top"><span class="g1">G1</span><span class="hero-date">' + esc(N.dateStr(r.date)) + " " + esc(r.post || "") + ' 発走</span>' + statusChip(st) + "</div>" +
      '<h2 class="hero-nm" style="--n:' + String(inf.alias || r.nm).length + '" ' + (r.rid ? 'data-race="' + r.rid + '"' : "") + ">" + esc(inf.alias || r.nm) + "</h2>" +
      '<div class="hero-sub">' + courseStr(r) + (race && race.dir ? "（" + esc(race.dir.replace(/\s*[A-D]$/, "")) + "）" : "") + "・" + esc(r.cond || "") + "・" + esc(r.rule || "") + (race && race.prize ? "・1着 " + esc(prizeStr(race.prize)) : "") + "</div>" +
      (inf.tag ? '<p class="hero-tag">' + esc(inf.tag) + "</p>" : "") +
      cdBlock(r, st) + (liveDay(r, st) ? '<div class="vbtns">' + liveBtn(true, r) + "</div>" : "") + body +
      (st === "final" ? videoBtns(r, race) : "") +
      '<div class="hero-btns">' + btns + "</div></section>";
  }
  /* ★ 2026-12-22 同じ週末の GⅠ は、ぜんぶ大きく（広い画面は横に2つ・せまい画面は上下） */
  function heroesHTML(races) {
    const l = N.focusRaces(races, now());
    return l.length > 1 ? '<div class="heroes">' + l.map(heroHTML).join("") + "</div>" : heroHTML(l[0]);
  }
  /* ★★ 2026-10-21 ご指定「結果で実際のレースの動画にとべるように」：JRA 公式 YouTube のレース映像（自動取得が見つけたもの）
     ★★ 2026-10-26 ご指定「ネット競馬の動画に進むボタンを、そのレースの特集ページに進むに」→ netkeiba の「特集へ」と同じ special/index.html?race_id= */
  function videoBtns(r, race) {
    const yt = (race && race.video && race.video.yt) || r.yt;
    if (N.isNar(r.rid)) return '<div class="vbtns"><a class="btn vid" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(String(r.date || "").slice(0, 4) + "年 " + r.nm + " 東京シティ競馬") + '" target="_blank" rel="noopener"><b>▶ レース映像をさがす</b><small>YouTube</small></a>' +
      '<a class="btn vid2" href="https://nar.netkeiba.com/race/result.html?race_id=' + encodeURIComponent(r.rid) + '" target="_blank" rel="noopener"><b>このレースの結果のページ</b><small>netkeiba</small></a></div>';
    const q = encodeURIComponent(String(r.date || "").slice(0, 4) + "年 " + (D.info(r.nm).alias || r.nm) + " GⅠ JRA公式");
    return '<div class="vbtns">' +
      (yt ? '<a class="btn vid" href="https://www.youtube.com/watch?v=' + encodeURIComponent(yt) + '" target="_blank" rel="noopener"><b>▶ 実際のレース映像</b><small>JRA公式 YouTube</small></a>'
        : '<a class="btn vid" href="https://www.youtube.com/results?search_query=' + q + '" target="_blank" rel="noopener"><b>▶ レース映像をさがす</b><small>JRA公式 YouTube</small></a>') +
      '<a class="btn vid2" href="https://race.netkeiba.com/special/index.html?race_id=' + encodeURIComponent(r.rid) + '" target="_blank" rel="noopener"><b>このレースの特集ページ</b><small>netkeiba</small></a></div>';
  }
  function myMini() {
    const s = B.load();
    const tk = Object.values(s.tk);
    const open = tk.filter((t) => t.st === "open" || t.st === "ready");
    const recent = tk.filter((t) => t.st === "hit").sort((a, b) => (b.done || 0) - (a.done || 0)).slice(0, 1);
    if (!tk.length) return '<section class="card mini"><b>🎫 はじめての馬券</b><p>実際の GⅠ に XEVA で賭けられます。的中すると<b>実際の払戻金</b>（100円あたり）がそのまま XEVA で戻ります。</p></section>';
    return '<section class="card mini" data-tab="tickets"><div class="mini-row"><span><small>発走・結果待ち</small><b>' + open.length + '</b>枚</span><span><small>払戻</small><b>' + fmt(s.st.ret) + '</b></span><span><small>回収率</small><b>' + (B.netBet(s.st) ? Math.round(100 * s.st.ret / B.netBet(s.st)) : 0) + "%</b></span></div>" +
      (recent[0] ? '<p class="mini-hit">🎯 最近の的中：' + esc(D.shortName(recent[0].nm)) + " " + esc(B.TYPE[recent[0].type].nm) + " " + fmt(recent[0].pay) + " XEVA</p>" : "") + "</section>";
  }
  function seasonHTML(races) {
    const t = now();
    const byM = {};
    races.forEach((r) => { const m = Number(String(r.date).slice(5, 7)); (byM[m] = byM[m] || []).push(r); });
    const yr = U.year || (U.idx && U.idx.year) || "";
    let h = '<section class="season"><h3>' + esc(yr) + "年の GⅠ<small>全" + races.length + "レース・結果と払戻金は実際のもの" + (U.year ? "（過去のレース）" : "") + "</small></h3>" + yearsHTML();
    Object.keys(byM).map(Number).sort((a, b) => a - b).forEach((m) => {
      h += '<div class="mon"><em>' + m + "月</em>";
      byM[m].forEach((r) => {
        const st = N.status(r, t), inf = D.info(r.nm);
        let right;
        if (st === "final" && r.win) right = '<span class="sr-win"><b>' + esc(r.win.nm) + "</b><small>単勝 " + (r.pay && r.pay.win ? yen(r.pay.win) : "–") + (r.pay && r.pay.tri ? "・3連単 " + yen(r.pay.tri) : "") + "</small></span>";
        else if (r.arch) right = '<span class="chip st-sched">準備中</span>';   /* ★★ 2026-11-02 過去の年でまだ集めていないレース */
        else if (st === "sale") right = '<span class="sr-buy" data-bet="' + r.rid + '">発売中<b>買う ›</b></span>';
        else right = statusChip(st);
        /* ★★ 2026-11-02 このレースの自分の馬券（枚数と収支）を小さく */
        const mine = r.rid ? myTicketsFor(r.rid) : [], ms = mine.length ? tkSum(mine) : null;
        const my = ms ? '<em class="sr-my' + (ms.sc ? (ms.pl > 0 ? " plus" : ms.pl < 0 ? " minus" : "") : "") + '">🎫' + ms.n + "枚" + (ms.sc ? " " + plStr(ms.pl) : ms.pend ? " 結果待ち" : "") + "</em>" : "";
        h += '<button class="srow ' + surfCls(r) + " s-" + st + '" ' + (r.rid ? 'data-race="' + r.rid + '"' : "disabled") + '><span class="sr-d">' + esc(N.dateStr(r.date)) + "</span>" +
          '<span class="sr-nm"><b>' + esc(inf.short || inf.alias || r.nm) + "</b><small>" + courseStr(r) + "・" + esc(r.cond || "") + "</small>" + my + "</span>" + right + "</button>";
      });
      h += "</div>";
    });
    return h + "</section>";
  }
  /* ★★ 2026-11-02 ご指定「過去の GⅠ レースもさかのぼって見られるように」：年の切りかえ（derby.py が archive/<年>.json を置いた年だけ） */
  function yearsHTML() {
    const ys = ((U.idx && U.idx.arch) || []).filter((y) => y !== (U.idx && U.idx.year));
    if (!ys.length) return "";
    const cy = (U.idx && U.idx.year) || 0;
    return '<div class="yrs">' + [0].concat(ys).map((y) => '<button class="yr' + ((U.year || 0) === y ? " on" : "") + '" data-yr="' + y + '">' + (y ? y + "年" : cy + "年（今年）") + "</button>").join("") + "</div>";
  }
  async function loadYear(y) {
    if (!y || U.arch[y]) return;
    try {
      const a = await N.archive(y);
      (a.races || []).forEach((r) => { r.arch = 1; });
      U.arch[y] = a; delete U.archErr[y];
    } catch (e) { U.archErr[y] = e.code === "nodata" ? "まだ " + y + " 年のデータがありません（自動取得が少しずつ集めています）" : String(e.message || e); }
    if (U.tab === "home" && U.year === y) autoRender();
  }
  function archHTML() {
    const y = U.year, a = U.arch[y];
    if (!a) return U.archErr[y] ? '<section class="season"><h3>' + y + "年の GⅠ</h3>" + yearsHTML() + '<div class="empty"><b>読めませんでした</b><p>' + esc(U.archErr[y]) + "</p></div></section>" : '<section class="season"><h3>' + y + "年の GⅠ</h3>" + yearsHTML() + '<div class="empty"><div class="spin"></div><b>' + y + " 年の GⅠ を読みこんでいます…</b></div></section>";
    const races = (a.races || []).slice().sort((p, q) => String(p.date).localeCompare(String(q.date)));
    const left = races.filter((r) => r.st !== "result").length;
    return seasonHTML(races) + (left ? '<p class="arch-note">⏳ ' + y + " 年のうち " + left + " レースは、自動取得が集めているところです（1時間ごとに少しずつ）。</p>" : "");
  }
  function footHTML() {
    const at = U.idx && U.idx.at;
    return '<footer class="foot"><p>データ：netkeiba（JRA・地方競馬の発表をもとにしたもの）の公開ページから、PC の自動取得が1時間ごとに（GⅠ の日は発走の前後に数分ごと）集めています。' +
      (at ? "<br>最終更新 " + esc(N.dateStr(N.ymd(at), false)) + " " + esc(N.hm(at)) + "（" + esc(agoStr(at)) + "）" : "") + "</p><p>馬券は XEVA（1 XEVA ＝ 1円）で、払い戻しは実際の払戻金どおりです。発売は" + D.SALE_TXT + " から、締切は発走の2分前（サーバーの時刻で判定）。結果と払い戻しは、この端末が結果のデータを受け取りしだい行います（" + PAY_NOTE + "）。</p>" +
      '<p class="foot-btns"><button class="btn" data-a="help">📘 使い方（アニメ）</button><button class="btn" data-a="helpTypes">🎫 馬券の種類</button></p></footer>';
  }
  /* ══ ★★ 2026-11-30 ご指定「GⅠ レースの他に、レジューノワールが出場するレースも購入できるように」══
     注目馬（derby.py の follow.json）の出るレース。GⅠ と同じく出馬表・オッズ・実際の払戻金で買える。GⅠ に出るときは GⅠ の節の上に一言 */
  function gradeChip(r) { return r && r.gr ? '<span class="g1 gx">' + esc(N.grade(r)) + "</span>" : '<span class="g1">G1</span>'; }
  function followHTML() {
    const H = (U.idx && U.idx.followH) || [], fol = (U.idx && U.idx.follow) || [];
    if (!H.length && !fol.length) return "";
    const t = now();
    const g1 = ((U.idx && U.idx.races) || []).filter((r) => r.fh && r.fh.length && r.st !== "result");
    let h = '<section class="season follow"><h3>⭐ 注目馬のレース<small>' + H.map((x) => esc(x.nm) + (x.note ? "（" + esc(x.note) + "）" : "")).join("・") + " が出るレース。GⅠ と同じく、実際のオッズと払戻金で買えます</small></h3>";
    const rows = fol.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.post || "").localeCompare(String(a.post || "")));
    if (!rows.length && !g1.length) h += '<p class="fo-none">次に出るレースは、まだ決まっていません。出馬表が出しだい（特別レースは1週前の日曜ごろ・ふつうのレースは木曜）、ここに出て買えるようになります。</p>';
    g1.forEach((r) => { h += '<button class="fo-g1" data-race="' + r.rid + '">⭐ ' + esc(r.fh.join("・")) + " は " + esc(D.info(r.nm).alias || r.nm) + "（" + esc(N.dateStr(r.date)) + "）に出ます ›</button>"; });
    rows.forEach((r) => {
      const st = N.status(r, t);
      let right;
      if (st === "final" && r.win) right = '<span class="sr-win"><b>' + esc(r.win.nm) + "</b><small>単勝 " + (r.pay && r.pay.win ? yen(r.pay.win) : "–") + (r.pay && r.pay.tri ? "・3連単 " + yen(r.pay.tri) : "") + "</small></span>";
      else if (st === "sale") right = '<span class="sr-buy" data-bet="' + r.rid + '">発売中<b>買う ›</b></span>';
      else right = statusChip(st);
      const mine = myTicketsFor(r.rid), ms = mine.length ? tkSum(mine) : null;
      const my = ms ? '<em class="sr-my' + (ms.sc ? (ms.pl > 0 ? " plus" : ms.pl < 0 ? " minus" : "") : "") + '">🎫' + ms.n + "枚" + (ms.sc ? " " + plStr(ms.pl) : ms.pend ? " 結果待ち" : "") + "</em>" : "";
      h += '<button class="srow ' + surfCls(r) + " s-" + st + '" data-race="' + r.rid + '"><span class="sr-d">' + esc(N.dateStr(r.date)) + "<small>" + esc(r.place || "") + (r.rno ? r.rno + "R" : "") + "</small></span>" +
        '<span class="sr-nm"><b>' + gradeChip(r) + " " + esc(r.nm) + "</b><small>" + courseStr(r) + "・" + esc(r.cond || "") + "・⭐" + esc((r.fh || []).join("・")) + "</small>" + my + "</span>" + right + "</button>";
    });
    return h + "</section>";
  }
  /* ★★ 2026-10-21 ご指定「新しい GⅠ が買えるようになったら、ボタンをわかりやすく」：発売中のレースは、いちばん上に大きな札 */
  function saleBar(races) {
    const t = now();
    return races.filter((r) => N.status(r, t) === "sale").map((r) =>
      '<button class="salebar" data-bet="' + r.rid + '"><span class="sb-tx"><b>' + esc(D.info(r.nm).alias || D.shortName(r.nm)) + ' 発売中！</b>' +
      '<small>締切 ' + esc(N.hm(N.closeAt(r))) + '（発走の2分前）・あと <i data-cd="' + N.closeAt(r) + '">' + N.left(N.closeAt(r) - t) + '</i></small></span><em>馬券を買う ›</em></button>').join("");
  }
  /* ★★ 2026-10-26 ご指定「GⅠ の結果が出たら上に結果を見るボタン（結果発表から三日目まで）」
     → 結果が出たレースは、レースの日を1日目として3日目の終わり（3日後の 0:00）まで、いちばん上に札 */
  function resultBar(races) {
    const t = now();
    return races.filter((r) => r.st === "result" && r.rid && t < N.dayAt(r.date, 3)).slice(-2).reverse().map((r) =>
      '<button class="rsbar" data-race="' + r.rid + '" data-rt="result"><span class="rs-ic">🏆</span><span class="rs-tx"><b>' + esc(D.info(r.nm).alias || D.shortName(r.nm)) + " の結果が出ました</b><small>" +
      (r.win ? "1着 " + esc(r.win.nm) + (r.pay && r.pay.win ? "・単勝 " + yen(r.pay.win) + "円" : "") + (r.pay && r.pay.tri ? "・3連単 " + yen(r.pay.tri) + "円" : "") : "着順と払戻金を見る") + "</small></span><em>結果を見る ›</em></button>").join("");
  }
  function homeHTML() {
    if (!U.idx) return loadingHTML(U.err);
    if (U.year) { loadYear(U.year); return archHTML() + footHTML(); }
    const races = U.idx.races || [];
    if (!races.length) return loadingHTML("まだ今年の GⅠ のデータがありません");
    /* ★★ 2026-10-24 結果が出て、まだ確かめていない馬券があれば、いちばん上に札（押すと馬券タブ） */
    const rdy = B.readyList();
    const rv = rdy.length ? '<button class="rvbar" data-tab="tickets"><span class="rv-ic">🎫</span><span class="rv-tx"><b>結果が出た馬券が ' + rdy.length + " 枚あります</b><small>馬券タブで1枚ずつ押して確認（押したときに払い戻し）</small></span><em>確認する ›</em></button>" : "";
    const all = N.allRaces(U.idx);   /* ★★ 2026-11-30 注目馬のレースも、発売中・結果の札に出す */
    return rv + resultBar(all) + saleBar(all) + heroesHTML(races) + myMini() + followHTML() + seasonHTML(races) + footHTML();
  }

  /* ══════════ 馬券タブ ══════════
     ★★ 2026-10-24 ご指定「購入した馬券は実際の馬券のようにそれぞれ表示・購入した馬券一覧で確認・結果は券をそれぞれ押して確認」
     ・券面は勝馬投票券ふう：左＝年・回・日・場／レース番号／レース名／発行（MagiDerby）と買った日、
       緑の帯、まん中＝券種（縦書き＋英語）、右＝買い目と金額（☆で桁をうめる）、下＝合計（★）と通し番号。
       ★ 公式のロゴは使わない。★★ 2026-10-24 2回目のご指定：地の透かしは XEVARION のロゴ・QR は要らない。
     ・馬名・レース名は1行のまま、はみ出すぶんだけ横に詰める（実際の券の詰め字。文字の高さは変えない＝fitNames）。
     ・結果が出た券（st="ready"）は「タップして確認」→ 押すと判が押されて、そのとき払い戻し（md-bet の B.reveal）。 */
  const ST_NM = { open: "発走・結果待ち", ready: "結果あり・未確認", hit: "的中", miss: "はずれ", refund: "返還", void: "返還" };
  const PLACE_CODE = { "01": "札幌", "02": "函館", "03": "福島", "04": "新潟", "05": "東京", "06": "中山", "07": "中京", "08": "京都", "09": "阪神", "10": "小倉", "44": "大井" };
  const TYPE_EN = { win: "WIN", place: "PLACE", waku: "BRACKET", quin: "QUINELLA", wide: "WIDE", exa: "EXACTA", trio: "TRIO", tri: "TRIFECTA" };
  const MODE_EN = { box: "BOX", nag: "WHEEL", form: "FORMATION" };
  function h32(s) { let h = 2166136261; s = String(s || ""); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  function kaiOf(tk) {
    const m = String(tk.rid || "").match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/);
    if (m && Number(m[2]) > 10) return { y: m[1], pl: PLACE_CODE[m[2]] || tk.place || "", kai: 0, day: 0, rno: Number(m[5]) };   /* 地方競馬の番号は 年・場・月・日・レース */
    return m ? { y: m[1], pl: PLACE_CODE[m[2]] || tk.place || "", kai: Number(m[3]), day: Number(m[4]), rno: Number(m[5]) }
      : { y: String(tk.date || "").slice(0, 4), pl: tk.place || "", kai: 0, day: 0, rno: 11 };
  }
  const star = (s, w, ch) => { s = String(s); return (s.length < w ? (ch || "☆").repeat(w - s.length) : "") + s; };
  function nameOf(race, no) { if (!race) return ""; const e = N.runners(race).find((x) => x.no === no); return e ? e.nm : ""; }
  /* ★★ 2026-10-24 枠順の発表前に買った券（B.isPre）は、番号の代わりに「?」・名前は券に残した馬名（pn）。
     差し替えたあとで出走しなかった馬（0）は「消」 */
  const tkName = (tk, race, x) => (B.isPre(tk) ? (tk.pn && tk.pn[x]) || "" : nameOf(race, x) || (tk.nn && tk.nn[x]) || "");
  const tkNo = (tk, x) => (B.isPre(tk) ? "?" : x ? x : "消");
  /* ★★ 2026-10-24 ご指定「馬の名前は1行で・文字の高さは変えず実際の馬券のように詰め字」
     → 枠（.jt-hn など）の幅に入りきらないぶんだけ、中の span を横だけ縮める（scaleX）。券の幅が変わったら測りなおす。 */
  /* ★★ 2026-10-27 ご報告「スマホで馬券を表示すると上下が切れる」：買い目（ボックス・ながし・フォーメーション・枠順の発表前の馬名）が
     券の高さより長いと、行がのびて下の「合計」が紙の外へはみ出して切れていた。
     → 行は紙の高さで止め（md.css の .jt-p の minmax(0,1fr)）、入りきらない買い目（.jt-rin）は入りきるまで縮める（zoom・二分探索） */
  /* ★★ 2026-11-02 ご報告「スマホで馬券が切れて表示されないことがある」
     真因＝縮めたあとの高さを「offsetHeight × zoom」で見ていた。zoom を付けた要素の offsetHeight は、ブラウザ（iPhone の Safari・新しい Chrome）によって
     <b>すでに縮んだ値</b>を返すので、縮める率を二重に掛けて「入った」と思いこみ、下が切れたままになっていた。
     → 縮める前の高さ（zoom なし）から率を決め、そのあと<b>親の箱が実際にはみ出していないか（scrollHeight と clientHeight）</b>で確かめて、はみ出していれば少しずつ縮める。
       親の箱で測るので、券を90°倒す拡大の画面でも同じように測れる。 */
  function fitSel(root) {
    $$(".jt-rin", root || document).forEach((w) => {
      w.style.zoom = "";
      const r = w.parentElement, cs = getComputedStyle(r);
      const avail = r.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const nat = w.offsetHeight;
      if (!(avail > 0) || (nat <= avail + 0.5 && r.scrollHeight <= r.clientHeight + 1)) return;
      let z = Math.max(0.3, Math.min(1, avail / Math.max(1, nat)));
      w.style.zoom = z.toFixed(3);
      for (let k = 0; k < 16 && z > 0.3 && r.scrollHeight > r.clientHeight + 1; k++) { z = Math.max(0.3, z * 0.95); w.style.zoom = z.toFixed(3); }
    });
  }
  function fitNames(root) {
    fitSel(root);
    $$(".jt .fit", root || document).forEach((s) => {
      s.style.transform = "";
      const box = s.parentElement, w = box.clientWidth, sw = s.scrollWidth;
      if (w > 0 && sw > w + 0.5) s.style.transform = "scaleX(" + (w / sw).toFixed(4) + ")";
    });
  }
  let fitT = 0;
  window.addEventListener("resize", () => { clearTimeout(fitT); fitT = setTimeout(() => fitNames(), 120); });
  try { document.fonts && document.fonts.ready.then(() => fitNames()); } catch (e) {}
  /* ★★ 2026-10-26 字体（明朝）が描いたあとに届くと幅が変わる → 届いたら全部を測りなおす。描いた直後も次の画面・少しあとに測りなおす */
  try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => fitNames()); } catch (e) {}
  function fitSoon(root) {
    fitNames(root);
    requestAnimationFrame(() => fitNames(root));
    setTimeout(() => fitNames(root), 350);
    setTimeout(() => fitNames(root), 1200);
  }
  function numsHTML(tk, c) { const T = B.TYPE[tk.type]; return c.map((x) => '<i class="jt-n' + (T.frame ? " fr" : "") + (B.isPre(tk) ? " pre" : "") + '">' + esc(tkNo(tk, x)) + "</i>").join('<s>' + (T.ord ? "→" : "−") + "</s>"); }
  /* 右側（買い目と金額） */
  function jtSel(tk, race) {
    const T = B.TYPE[tk.type], amt = '<span class="jt-am">' + star(fmt(tk.u), 6) + "<small>XEVA</small></span>";
    const list = (a) => (B.isPre(tk) ? (a || []).map((x) => esc(tkName(tk, race, x))).join("・") : (a || []).map((x) => esc(x || "消")).join("・"));
    if (T.n === 1 && tk.cb.length === 1) {
      const no = tk.cb[0][0];
      return '<div class="jt-one"><i class="jt-n big' + (B.isPre(tk) ? " pre" : "") + '">' + esc(tkNo(tk, no)) + '</i><b class="jt-hn"><span class="fit">' + esc(tkName(tk, race, no)) + "</span></b></div>" + '<div class="jt-amr">' + amt + "</div>";
    }
    if (tk.mode === "box") return '<div class="jt-md"><em>' + MODE_EN.box + "</em><b>" + list((tk.sel.pick || []).slice().sort((a, b) => a - b)) + "</b></div>" + '<div class="jt-amr"><small>各組</small>' + amt + "</div>";
    if (tk.mode === "nag") {
      const pos = B.lineLabel(tk).replace(/^.*?（|）$/g, "");
      return '<div class="jt-md"><em>' + MODE_EN.nag + "</em><b>軸 " + list(tk.sel.axis || []) + "</b><span>相手 " + list(tk.sel.part || []) + "</span>" + (pos && T.ord ? "<small>" + esc(pos) + "</small>" : "") + "</div>" + '<div class="jt-amr"><small>各組</small>' + amt + "</div>";
    }
    if (tk.mode === "form") {
      const lab = T.ord ? ["1着", "2着", "3着"] : ["1頭目", "2頭目", "3頭目"];
      return '<div class="jt-md"><em>' + MODE_EN.form + "</em>" + (tk.sel.cols || []).slice(0, T.n).map((col, k) => "<span>" + lab[k] + " " + list(col || []) + "</span>").join("") + "</div>" + '<div class="jt-amr"><small>各組</small>' + amt + "</div>";
    }
    const rows = tk.cb.slice(0, 4).map((c) => '<div class="jt-row"><span class="jt-cb">' + numsHTML(tk, c) + "</span>" + (T.n === 1 || tk.pm ? '<b class="jt-hs"><span class="fit">' + esc(c.map((x) => tkName(tk, race, x)).join(T.ord ? "→" : "・")) + "</span></b>" : "") + amt + "</div>").join("");
    return '<div class="jt-rows">' + rows + (tk.cb.length > 4 ? '<div class="jt-more">ほか ' + (tk.cb.length - 4) + " 点</div>" : "") + "</div>";
  }
  function stampHTML(tk) {
    if (tk.st === "hit") return '<i class="jt-stamp hit"><b>的中</b><small>' + fmt(tk.pay) + "</small></i>";
    if (tk.st === "miss") return '<i class="jt-stamp miss"><b>はずれ</b></i>';
    if (tk.st === "refund" || tk.st === "void") return '<i class="jt-stamp ref"><b>返還</b></i>';
    return "";
  }
  /* 券面（big＝くわしく見る画面の大きな券） */
  function jtHTML(tk, big) {
    const T = B.TYPE[tk.type], K = kaiOf(tk), race = N.peekRace(tk.rid), sd = h32(tk.id);
    const bought = new Date((tk.at || Date.now()) + 9 * 3600000);
    const R = prng(sd ^ 0x9e3779b9), dg = (k) => { let s = ""; for (let i = 0; i < k; i++) s += Math.floor(R() * 10); return s; };
    const tyW = T.nm.replace(/^3連/, "三連");
    return '<article class="jt st-' + tk.st + (big ? " big" : "") + '"' + (big ? "" : ' data-tk="' + esc(tk.id) + '"') + ">" +
      '<div class="jt-p">' +
        '<div class="jt-l">' +
          '<div class="jt-kai">' + esc(K.y) + "年" + (K.kai ? K.kai + "回" + K.day + "日" : "") + "</div>" +
          '<div class="jt-pl"><b>' + esc(K.pl) + '</b><span class="jt-gr">' + esc(N.gradeJa(tk)) + '</span></div>' +
          '<div class="jt-rno"><b>' + esc(K.rno) + "</b><span>レース</span></div>" +
          '<div class="jt-nm"><small>（' + esc(N.gradeJa(tk)) + '）</small><b><span class="fit">' + esc(D.shortName(tk.nm)) + "</span></b></div>" +
          '<div class="jt-is"><b>MagiDerby</b> <span class="jt-isx">XEVARION II</span><br>' + (bought.getUTCMonth() + 1) + "月" + bought.getUTCDate() + "日</div>" +
        "</div>" +
        '<div class="jt-band" aria-hidden="true"></div>' +
        '<div class="jt-ty"><small>' + TYPE_EN[tk.type] + "</small><b>" + esc(tyW) + "</b><small>" + (tk.mode && tk.mode !== "norm" ? MODE_EN[tk.mode] : TYPE_EN[tk.type]) + "</small></div>" +
        '<div class="jt-r"><div class="jt-rin">' + jtSel(tk, race) + "</div></div>" +
        '<div class="jt-b"><div class="jt-sum">合計 <b>' + star(tk.cb.length, 5, "★") + "</b>点 <b>" + star(fmt(tk.cost), 6, "★") + '</b><small>XEVA</small></div>' +
          '<div class="jt-ser">' + dg(13) + " " + dg(13) + " " + dg(8) + " " + dg(6) + "</div></div>" +
        stampHTML(tk) +
        (tk.st === "ready" ? '<div class="jt-rdy"><b>結果が出ました！</b><span>タップして確認</span></div>' : "") +
      "</div></article>";
  }
  function jtStateHTML(tk) {
    if (tk.st === "hit") return '<div class="jt-res hit"><span>払戻</span><b>' + fmt(tk.pay) + " XEVA</b><small>" + (tk.hits || []).map((h) => esc(B.comboStr(tk.type, h[0])) + "＝" + yen(h[1]) + "円").join("・") + (tk.bo > 1 ? "・🎃+" + Math.round((tk.bo - 1) * 100) + "%" : "") + (tk.ref ? "・返還 " + fmt(tk.ref) : "") + "</small></div>";
    if (tk.st === "miss") return '<div class="jt-res miss">はずれ' + (tk.ref ? "（返還 " + fmt(tk.ref) + " XEVA）" : "") + "</div>";
    if (tk.st === "refund" || tk.st === "void") return '<div class="jt-res ref">返還 ' + fmt(tk.pay) + " XEVA" + (tk.st === "void" ? "（締切後の記録）" : "（取消・除外）") + "</div>";
    if (tk.st === "ready") return '<div class="jt-res rdy">結果が出ています・押して確認すると払い戻します</div>';
    /* ★★ 2026-10-24 ご指定「結果待ちで勝敗の確定日をそれぞれ表示」→ ★★ 2026-10-26 ご指定で次の日の 0:00 を待たなくなった（データが届きしだい）ので、
       決まった時刻ではなく「発走のあと、データが届きしだい」と出す（取得の時刻は前後する） */
    const rr = raceOf(tk.rid);
    if (B.isPre(tk)) return '<div class="jt-res open"><span>枠順の発表前に購入・馬番は発表されしだい入ります</span><b>結果は発走のあと届きしだい</b></div>';
    return '<div class="jt-res open"><span>' + (rr && rr.st === "result" ? "レースは終了（結果を受け取っています…）" : esc(N.dateStr(tk.date)) + " " + esc(tk.post || "") + " 発走") + "</span>" +
      "<b>結果は届きしだい（時刻は前後します）</b></div>";
  }
  /* 1枚の券（一覧）＝券面＋下の一行 */
  function ticketHTML(tk) { return '<div class="jtw">' + jtHTML(tk, false) + jtStateHTML(tk) + "</div>"; }
  function ticketsHTML() {
    /* ★★ 2026-10-26 券種の無い（こわれた）券が1枚あると一覧ごと描けなくなるので飛ばす */
    const s = B.load(), all = Object.values(s.tk).filter((t) => t && B.TYPE[t.type] && Array.isArray(t.cb)).sort((a, b) => (b.at || 0) - (a.at || 0));
    const rdy = all.filter((t) => t.st === "ready");
    let h = "";
    if (rdy.length) h += '<button class="rvbar" data-a="rvAll"><span class="rv-ic">🎫</span><span class="rv-tx"><b>結果が出た馬券が ' + rdy.length + " 枚</b><small>券を1枚ずつ押して確認・まとめて確認もできます</small></span><em>" + (rdy.length > 1 ? "まとめて確認 ›" : "確認する ›") + "</em></button>";
    h += '<h3 class="tk-h">購入した馬券<small>' + all.length + "枚</small></h3>";
    /* ★★ 2026-10-26（2回目）ご指定「結果の馬券一覧で MagiChemLex のような絞り込みと並び替え」
       → 「絞り込み」「並び替え」の2つのボタン。押すと下から選ぶ板（状態・レース・券種／並びの順）。条件の数をボタンに */
    if (U.tkr && !all.some((t) => t.rid === U.tkr)) U.tkr = "";
    const nf = (U.tkf !== "all" ? 1 : 0) + (U.tkr ? 1 : 0) + (U.tkt ? 1 : 0);
    h += '<div class="tk-tools"><button class="tk-fb' + (nf ? " on" : "") + '" data-a="tkFilter">⚙ 絞り込み' + (nf ? "<b>" + nf + "</b>" : "") + "</button>" +
      '<button class="tk-fb' + (U.tks !== "new" ? " on" : "") + '" data-a="tkSort">⇅ ' + esc(TK_SORT[U.tks] || "並び替え") + "</button>" +
      (rdy.length ? '<button class="tk-fb rdy" data-a="tkReady">結果あり<b>' + rdy.length + "</b></button>" : "") + "</div>";
    const list = tkSorted(tkFiltered(all));
    if (U.tkr) { const r0 = all.find((t) => t.rid === U.tkr); h += sumHTML(tkSum(all.filter((t) => t.rid === U.tkr)), esc(D.shortName((r0 && r0.nm) || "")) + " の合計"); }
    needRaces(list.slice(0, 120));
    if (!list.length) h += '<div class="empty sm"><b>' + (all.length ? "あてはまる馬券はありません" : "まだ馬券がありません") + "</b><p>GⅠ タブから、発売中のレースの馬券を買えます。</p></div>";
    else h += '<div class="jts">' + list.slice(0, 120).map(ticketHTML).join("") + "</div>";
    h += '<p class="tk-note">🕒 結果と払い戻しは、この端末が<b>結果のデータを受け取りしだい</b>行います。データは自動で集めているので、<b>反映の時刻は前後することがあります</b>（ふつうはレースの数分〜数十分後）。</p>';
    return h;
  }
  /* ── 絞り込み・並び替え（★★ 2026-10-26 2回目）── */
  const TK_ST = [["all", "すべて"], ["ready", "結果あり（未確認）"], ["open", "結果待ち"], ["hit", "的中"], ["miss", "はずれ・返還"]];
  const TK_SORT = { new: "買った順（新しい）", old: "買った順（古い）", race: "レースの日（新しい）", pay: "払戻の多い順", cost: "金額の多い順" };
  function tkFiltered(all) {
    return all.filter((t) => (!U.tkr || t.rid === U.tkr) && (!U.tkt || t.type === U.tkt) &&
      (U.tkf === "all" || t.st === U.tkf || (U.tkf === "miss" && (t.st === "miss" || t.st === "refund" || t.st === "void"))));
  }
  function tkSorted(list) {
    const k = U.tks, at = (t) => t.at || 0;
    return list.slice().sort((a, b) => k === "old" ? at(a) - at(b) : k === "race" ? String(b.date || "").localeCompare(String(a.date || "")) || at(b) - at(a)
      : k === "pay" ? (b.pay || 0) - (a.pay || 0) || at(b) - at(a) : k === "cost" ? (b.cost || 0) - (a.cost || 0) || at(b) - at(a) : at(b) - at(a));
  }
  function tkAll() { return Object.values(B.load().tk).filter((t) => t && B.TYPE[t.type] && Array.isArray(t.cb)); }
  function openTkFilter() {
    const all = tkAll();
    const rmap = {}; all.forEach((t) => { const o = rmap[t.rid] = rmap[t.rid] || { rid: t.rid, nm: t.nm, date: t.date || "", n: 0 }; o.n++; });
    const rl = Object.values(rmap).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const tyN = {}; all.forEach((t) => { tyN[t.type] = (tyN[t.type] || 0) + 1; });
    const cnt = (f) => all.filter(f).length;
    const chip = (attr, v, cur, label, n) => '<button class="tkc' + (cur === v ? " on" : "") + '" data-' + attr + '="' + esc(v) + '">' + label + (n != null ? "<small>" + n + "</small>" : "") + "</button>";
    const html = '<div class="sh-hd"><b>絞り込み<small>' + tkFiltered(all).length + " / " + all.length + '枚</small></b><button class="sh-x" data-a="closeSheet" aria-label="閉じる">✕</button></div><div class="sh-body tkfs">' +
      "<h4>状態</h4><div class=\"tkcs\">" + TK_ST.map((x) => chip("tkf", x[0], U.tkf, x[1], x[0] === "all" ? all.length : cnt((t) => t.st === x[0] || (x[0] === "miss" && (t.st === "refund" || t.st === "void"))))).join("") + "</div>" +
      "<h4>レース</h4><div class=\"tkcs\">" + chip("tkr", "", U.tkr, "すべて", all.length) + rl.map((o) => chip("tkr", o.rid, U.tkr, esc(D.shortName(o.nm)) + " <i>" + esc(N.dateStr(o.date, false)) + "</i>", o.n)).join("") + "</div>" +
      "<h4>券種</h4><div class=\"tkcs\">" + chip("tkt", "", U.tkt, "すべて", all.length) + B.TYPES.filter((T) => tyN[T.k]).map((T) => chip("tkt", T.k, U.tkt, T.nm, tyN[T.k])).join("") + "</div>" +
      '<div class="tkfs-btns"><button class="btn" data-a="tkClear">条件をリセット</button><button class="btn pri" data-a="closeSheet">この条件で見る</button></div></div>';
    if (U.sheetOpen && $("#sheet .sh-pane.tkfs-pane")) { const p = $("#sheet .sh-pane"); keep(p, p, () => { p.innerHTML = html; }); } else openSheet(html, "tkfs-pane");
  }
  function openTkSort() {
    const html = '<div class="sh-hd"><b>並び替え</b><button class="sh-x" data-a="closeSheet" aria-label="閉じる">✕</button></div><div class="sh-body tkfs"><div class="tkcs col">' +
      Object.keys(TK_SORT).map((k) => '<button class="tkc' + (U.tks === k ? " on" : "") + '" data-tks="' + k + '">' + esc(TK_SORT[k]) + "</button>").join("") + "</div></div>";
    openSheet(html, "tkfs-pane");
  }
  /* ★★ 2026-10-26 ご報告「馬券の結果で馬の名前が出ない／詰めて表示されないことがある」
     ① 出馬表の控えが端末に無い券（同期で届いた・控えが消えた）は名前が空だった → 一覧に出す券のレースを読みに行き、届いたら描き直す
     ② 詰め字（fitNames）が、描いたあとに読みこまれた字体・あとから入った名前に追いついていなかった → fitSoon で何回か測りなおす */
  const asked = {};
  function needRaces(list) {
    const want = {};
    list.forEach((t) => { if (!N.peekRace(t.rid) && !asked[t.rid]) want[t.rid] = 1; });
    Object.keys(want).forEach((rid) => {
      asked[rid] = 1;
      const r = raceOf(rid);
      N.race(rid, !!(r && r.st === "result")).then(() => { if (U.tab === "tickets") autoRender(); }).catch(() => {});
    });
  }
  /* ★★ 2026-10-24 ご指定「馬券タブの上の成績はマイページボタンを上部に置き、そこから見る」 */
  function openMyPage() {
    const s = B.load(), all = Object.values(s.tk), bet = B.netBet(s.st), pl = s.st.ret - bet;   /* II：買った額は返還をのぞいた bet − rf */
    const cnt = (f) => all.filter(f).length;
    const byType = {}; all.forEach((t) => { if (t.st === "open" || t.st === "ready") return; const k = t.type, o = byType[k] = byType[k] || { n: 0, hit: 0, bet: 0, ret: 0 }; o.n++; o.bet += B.paidOf(t); o.ret += t.pay || 0; if (t.st === "hit") o.hit++; });
    const tyRows = Object.keys(B.TYPE).filter((k) => byType[k]).map((k) => { const o = byType[k]; return "<tr><td><b>" + esc(B.TYPE[k].nm) + "</b></td><td>" + o.n + "</td><td>" + o.hit + "</td><td>" + fmt(o.bet) + "</td><td>" + fmt(o.ret) + "</td><td>" + (o.bet ? Math.round(100 * o.ret / o.bet) : 0) + "%</td></tr>"; }).join("");
    const html = '<div class="sh-hd"><b>マイページ<small>MagiDerby の成績（XEVA）</small></b><button class="sh-x" data-a="closeSheet" aria-label="閉じる">✕</button></div>' +
      '<div class="sh-body mypg"><section class="card stat"><div class="stat-g">' +
      '<span><small>買った額</small><b>' + fmt(bet) + "</b></span>" +
      '<span><small>払い戻し</small><b>' + fmt(s.st.ret) + "</b></span>" +
      '<span class="' + (pl >= 0 ? "plus" : "minus") + '"><small>収支</small><b>' + (pl >= 0 ? "+" : "") + fmt(pl) + "</b></span>" +
      '<span><small>回収率</small><b>' + (bet ? Math.round(100 * s.st.ret / bet) : 0) + "%</b></span>" +
      '<span><small>的中</small><b>' + s.st.hit + " / " + s.st.n + "</b></span>" +
      '<span><small>最高払戻</small><b>' + (s.st.best ? fmt(s.st.best.pay) : "–") + "</b></span></div>" +
      (s.st.best ? '<p class="stat-best">🏆 ' + esc(D.shortName(s.st.best.nm || "")) + " " + esc((B.TYPE[s.st.best.type] || {}).nm || "") + " " + fmt(s.st.best.pay) + " XEVA</p>" : "") + "</section>" +
      '<section class="card"><h3>馬券の枚数</h3><div class="stat-g">' +
        '<span><small>結果待ち</small><b>' + cnt((t) => t.st === "open") + "</b></span>" +
        '<span><small>未確認</small><b>' + cnt((t) => t.st === "ready") + "</b></span>" +
        '<span><small>返還</small><b>' + cnt((t) => t.st === "refund" || t.st === "void") + "</b></span></div></section>" +
      raceRowsHTML(all) +
      (tyRows ? '<section class="card"><h3>券種ごと</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>券種</th><th>枚</th><th>的中</th><th>買った額</th><th>払戻</th><th>回収率</th></tr></thead><tbody>' + tyRows + "</tbody></table></div></section>" : "") +
      '<button class="btn" data-a="myTickets">購入した馬券を見る ›</button></div>';
    openSheet(html, "mypg-pane");
  }
  /* ★★ 2026-11-02 マイページの「GⅠ ごと」：レースごとの枚数・買った額・払戻・収支（押すとそのレースの馬券） */
  function raceRowsHTML(all) {
    const by = {};
    all.forEach((t) => { if (!t || !B.TYPE[t.type]) return; (by[t.rid] = by[t.rid] || { rid: t.rid, nm: t.nm, date: t.date || "", L: [] }).L.push(t); });
    const rows = Object.values(by).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!rows.length) return "";
    return '<section class="card"><h3>レースごと<small>押すとそのレースの馬券</small></h3><div class="tbl-wrap"><table class="tbl rcsum"><thead><tr><th>レース</th><th>枚</th><th>買った額</th><th>払戻</th><th>収支</th></tr></thead><tbody>' +
      rows.map((o) => { const s = tkSum(o.L); return '<tr data-a="tkRace" data-rid="' + esc(o.rid) + '"><td><b>' + esc(D.shortName(o.nm || "")) + "</b><small>" + esc(N.dateStr(o.date, false)) + "</small></td><td>" + s.n + "</td><td>" + fmt(s.cost) + "</td><td>" + fmt(s.pay) + '</td><td class="' + (s.sc ? (s.pl > 0 ? "plus" : s.pl < 0 ? "minus" : "") : "") + '">' + (s.sc ? plStr(s.pl) : "結果待ち") + (s.sc && s.pend ? "<small>ほか待ち " + s.pend + "</small>" : "") + "</td></tr>"; }).join("") +
      "</tbody></table></div></section>";
  }
  /* 券をくわしく見る（大きな券面＋結果）。ready なら「結果を確認する」 */
  function openTicket(id, anim) {
    const tk = B.load().tk[id]; if (!tk) return;
    const r = raceOf(tk.rid);
    if (!N.peekRace(tk.rid) || B.isPre(tk)) N.race(tk.rid, r && r.st === "result").then((rc) => { if (B.fixAll(tk.rid, rc) && U.tkOpen === id) { openTicket(id); render(); } else if (U.tkOpen === id && !N.peekRace(tk.rid)) openTicket(id); }).catch(() => {});
    U.tkOpen = id;
    const btns = tk.st === "ready"
      ? '<button class="btn pri big" data-rv="' + esc(id) + '">結果を確認する</button>'
      : '<button class="btn" data-race="' + esc(tk.rid) + '" data-rt="' + (tk.st === "open" ? "card" : "result") + '">' + (tk.st === "open" ? "出馬表・データを見る" : "レースの結果を見る") + "</button>";
    const html = '<div class="sh-hd"><b>馬券<small>' + esc(D.shortName(tk.nm)) + " " + esc(N.dateStr(tk.date)) + " " + esc(tk.post || "") + " 発走・" + esc(ST_NM[tk.st] || "") + '</small></b><button class="sh-x" data-a="closeSheet" aria-label="閉じる">✕</button></div>' +
      '<div class="sh-body tkd' + (anim ? " rv-anim" : "") + '"><div class="jt-zoom">' + jtHTML(tk, true) + "</div>" + jtStateHTML(tk) +
      '<div class="tkd-meta"><span>' + esc(B.lineLabel(tk)) + "</span><span>" + tk.cb.length + "点 × " + fmt(tk.u) + " XEVA</span>" + (tk.cpn ? "<span>うち馬券チケット " + fmt(tk.cpn) + " XEVA 分</span>" : "") + "<span>購入 " + esc(N.dtStr(tk.at)) + "</span></div>" +
      (tk.cb.length > 4 ? '<div class="tkd-cbs">' + tk.cb.map((c) => '<span class="cb' + ((tk.hits || []).some((h) => B.keyOf(tk.type, h[0]) === B.keyOf(tk.type, c)) ? " hit" : "") + '">' + esc(B.isPre(tk) ? c.map((x) => tkName(tk, null, x)).join(B.TYPE[tk.type].ord ? "→" : "−") : c.map((x) => x || "消").join(B.TYPE[tk.type].ord ? "→" : "-")) + "</span>").join("") + "</div>" : "") +
      '<div class="tkd-btns">' + btns + "</div></div>";
    if (U.sheetOpen && $("#sheet .sh-pane.tkd-pane")) { $("#sheet .sh-pane").innerHTML = html; zoomFit(); fitSoon($("#sheet")); return; }
    openSheet(html, "tkd-pane");
    zoomFit();
    fitSoon($("#sheet"));
  }
  /* ★★ 2026-10-26 ご報告「馬券をスマホで表示すると上の ✕ などが隠れる・下に線が出る」
     → スマホの縦向きは、拡大の画面を<b>画面いっぱいの板</b>にして（md.css の .tkd-pane）、倒した券の大きさを
       「券の欄の幅と高さ」から決める（はみ出してシートがスクロールしない＝ ✕ は上の端・スクロールの線も出ない） */
  function zoomFit() {
    const z = $("#sheet .jt-zoom"); if (!z) return;
    if (!matchMedia("(max-width:600px) and (orientation:portrait)").matches) { z.style.removeProperty("--L"); return; }
    const w = z.clientWidth, h = z.clientHeight;
    if (!w || !h) { requestAnimationFrame(zoomFit); return; }
    z.style.setProperty("--L", Math.floor(Math.min(h, w * 1.616)) + "px");
  }
  window.addEventListener("resize", () => { if (U.tkOpen) zoomFit(); });
  function winFx(sum, sub) {
    const fx = document.createElement("div"); fx.className = "winfx";
    fx.innerHTML = '<div class="winfx-card"><em>的中！</em><b>' + fmt(sum) + ' XEVA</b><small>' + sub + '</small><button class="btn pri" data-a="closeFx">うけとる</button></div>' +
      Array.from({ length: 28 }, (_, i) => '<i style="left:' + (i * 37 % 100) + "%;animation-delay:" + (i % 7) * 0.12 + "s;background:" + ["#ffd257", "#ff6b6b", "#4ade80", "#60a5fa", "#f472b6"][i % 5] + '"></i>').join("");
    document.body.appendChild(fx);
  }
  /* 1枚確かめる（判を押す演出 → 払い戻し） */
  async function revealOne(id) {
    const btn = $('[data-rv="' + id + '"]'); if (btn) { btn.disabled = true; btn.textContent = "確認しています…"; }
    const tk = await B.reveal(id);
    paintHead(); render();
    if (!tk) { toast("確認できませんでした。もう一度押してください", "err"); openTicket(id); return; }
    openTicket(id, true);
    if (tk.st === "hit") setTimeout(() => winFx(tk.pay, esc(D.shortName(tk.nm)) + " " + esc(B.TYPE[tk.type].nm) + "・" + (tk.hits || []).map((h) => esc(B.comboStr(tk.type, h[0]))).join("・")), 650);
  }
  /* まとめて確かめる */
  async function revealAll() {
    const L = B.readyList(); if (!L.length) return;
    if (L.length === 1) { openTicket(L[0].id); return; }
    const bar = $('[data-a="rvAll"]'); if (bar) { bar.disabled = true; const em = bar.querySelector("em"); if (em) em.textContent = "確認しています…"; }
    try { if (navigator.onLine !== false && X2 && X2.appData) await X2.appData.pull(); } catch (e) {}   /* ほかの端末で確かめずみの券を先に取りこむ */
    const got = [];
    for (const t of L) { const x = await B.reveal(t.id, { noPull: true }); if (x && x.rv) got.push(x); }
    paintHead(); U.tkf = "all"; render();
    const hits = got.filter((t) => t.st === "hit"), sum = hits.reduce((a, t) => a + t.pay, 0);
    if (hits.length) winFx(sum, hits.map((t) => esc(D.shortName(t.nm)) + " " + esc(B.TYPE[t.type].nm)).join("・") + "<br>（" + got.length + "枚を確認・的中 " + hits.length + "枚）");
    else toast("🎫 " + got.length + "枚を確認しました（的中なし）");
  }

  /* ══════════ データタブ（今年の GⅠ の傾向）══════════ */
  async function loadSeasonData() {
    const races = ((U.idx && U.idx.races) || []).filter((r) => r.st === "result" && r.rid);
    const out = [];
    for (const r of races) { try { const x = await N.race(r.rid, true); if (x && x.result) out.push({ r: r, race: x }); } catch (e) {} }
    U.data = out; autoRender();
  }
  function dataHTML() {
    if (!U.idx) return loadingHTML(U.err);
    if (!U.data) { loadSeasonData(); return '<div class="empty"><div class="spin"></div><b>今年の GⅠ の結果を集めています…</b></div>'; }
    const L = U.data;
    if (!L.length) return '<div class="empty"><b>まだ確定した GⅠ がありません</b></div>';
    const win = L.map((x) => ({ x: x, w: x.race.result.rows.find((y) => y.pos === "1") })).filter((y) => y.w);
    /* 勝ち馬一覧 */
    let h = '<section class="card"><h3>' + esc(U.idx.year) + "年 GⅠ の勝ち馬</h3><div class=\"tbl-wrap\"><table class=\"tbl\"><thead><tr><th>レース</th><th>勝ち馬</th><th>騎手</th><th>人気</th><th>単勝</th><th>3連単</th></tr></thead><tbody>" +
      win.map((y) => { const P = y.x.race.result.pay; return '<tr data-race="' + y.x.r.rid + '" data-rt="result"><td><b>' + esc(D.shortName(y.x.r.nm)) + "</b><small>" + esc(N.dateStr(y.x.r.date, false)) + "</small></td><td>" + noChip(y.w.no, y.w.waku) + esc(y.w.nm) + "</td><td>" + esc(y.w.j) + "</td><td>" + esc(y.w.pop) + "</td><td>" + (P.win ? yen(P.win[0].y) : "") + "</td><td>" + (P.tri ? yen(P.tri[0].y) : "") + "</td></tr>"; }).join("") + "</tbody></table></div></section>";
    /* 人気別の勝ち */
    const popW = {}; win.forEach((y) => { const p = Math.min(Number(y.w.pop) || 99, 10); popW[p] = (popW[p] || 0) + 1; });
    const maxP = Math.max.apply(null, Object.values(popW).concat([1]));
    h += '<section class="card"><h3>勝ち馬の人気</h3><div class="bars">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => '<div class="bar"><i style="height:' + Math.round(100 * (popW[p] || 0) / maxP) + '%"></i><b>' + (popW[p] || 0) + "</b><small>" + (p === 10 ? "10〜" : p) + "</small></div>").join("") + '</div><p class="sm">1番人気の勝ち：' + (popW[1] || 0) + " / " + win.length + "</p></section>";
    /* 枠番別 */
    const wkW = {}; win.forEach((y) => { wkW[y.w.waku] = (wkW[y.w.waku] || 0) + 1; });
    h += '<section class="card"><h3>勝ち馬の枠</h3><div class="wkrow">' + [1, 2, 3, 4, 5, 6, 7, 8].map((w) => '<div>' + wakuChip(w) + "<b>" + (wkW[w] || 0) + "</b></div>").join("") + "</div></section>";
    /* 騎手 */
    const jk = {}; L.forEach((x) => x.race.result.rows.forEach((y) => { const p = N.posNum(y.pos); if (p > 3) return; const k = y.j; jk[k] = jk[k] || [0, 0, 0]; jk[k][p - 1]++; }));
    const jl = Object.keys(jk).map((k) => ({ k: k, v: jk[k] })).sort((a, b) => b.v[0] - a.v[0] || b.v[1] - a.v[1] || b.v[2] - a.v[2]).slice(0, 10);
    h += '<section class="card"><h3>騎手（GⅠ の3着以内）</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>騎手</th><th>1着</th><th>2着</th><th>3着</th></tr></thead><tbody>' +
      jl.map((x) => "<tr><td><b>" + esc(x.k) + "</b></td><td>" + x.v[0] + "</td><td>" + x.v[1] + "</td><td>" + x.v[2] + "</td></tr>").join("") + "</tbody></table></div></section>";
    /* 高配当 */
    const big = L.map((x) => ({ x: x, p: (x.race.result.pay.tri || [])[0] })).filter((y) => y.p).sort((a, b) => b.p.y - a.p.y).slice(0, 5);
    h += '<section class="card"><h3>3連単の高配当</h3>' + big.map((y, i) => '<div class="bigpay" data-race="' + y.x.r.rid + '" data-rt="result"><em>' + (i + 1) + "</em><span><b>" + esc(D.shortName(y.x.r.nm)) + "</b><small>" + esc(y.p.c.join("→")) + "・" + esc(y.p.pop) + "番人気</small></span><b class=\"y\">" + yen(y.p.y) + "</b></div>").join("") + "</section>";
    /* 勝ちタイム・上がり */
    h += '<section class="card"><h3>勝ちタイムとペース</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>レース</th><th>距離</th><th>馬場</th><th>タイム</th><th>上がり</th><th>ペース</th></tr></thead><tbody>' +
      win.map((y) => '<tr data-race="' + y.x.r.rid + '" data-rt="result"><td>' + esc(D.shortName(y.x.r.nm)) + "</td><td>" + esc(y.x.r.surf + y.x.r.dist) + "</td><td>" + esc(N.going(y.x.race.going)) + "</td><td>" + esc(y.w.time) + "</td><td>" + esc(y.w.l3 || "") + "</td><td>" + esc(y.x.race.result.pace || "") + "</td></tr>").join("") + "</tbody></table></div></section>";
    return h + footHTML();
  }

  /* ══════════ 描画 ══════════ */
  /* ★★ 2026-12-22 ご報告「自動でスクロールしてしまいます」
     真因＝1分ごとの更新などで画面を描きなおすとき、中の横の列（馬柱の近走・オッズの券種…）やシートの中の位置が最初にもどり、
     読みこみで上の高さが変わると見ていた所もずれていた。
     → keep()＝描きなおす前の位置を、中の列まで全部もとにもどす。自動の描きなおし（au）では、いちばん上に見えていた行が同じ高さに来るように合わせる。
     → 自動の描きなおしは、指でさわっている・スクロールしているあいだは待つ（auto()）。 */
  try { history.scrollRestoration = "manual"; } catch (e) {}
  const MARK = "button,tr,h2,h3,h4,p,dl,[data-race],[data-horse],[data-tk]";
  const spotsOf = (root) => { const m = new Map(); root.querySelectorAll(MARK).forEach((e) => { const k = mkey(e); if (!k.endsWith("|")) m.set(k, m.has(k) ? null : e); }); return m; };   /* 同じ中身が2つあるものは目印にしない */
  const mkey = (e) => e.tagName + "|" + (e.getAttribute("data-race") || e.getAttribute("data-horse") || e.getAttribute("data-tk") || (e.textContent || "").slice(0, 40));
  function keep(sc, root, paint, au) {
    const win = sc === window, top = () => (win ? window.scrollY : sc.scrollTop), y = top(), nth = {}, inner = [], an = [];
    root.querySelectorAll("*").forEach((e) => {
      const c = e.classList[0]; if (e === sc || !c) return;
      const i = nth[c] = (nth[c] == null ? -1 : nth[c]) + 1;
      if (e.scrollLeft || e.scrollTop) inner.push([c, i, e.scrollLeft, e.scrollTop]);
    });
    if (au && y > 4) {
      const t0 = win ? 0 : sc.getBoundingClientRect().top;
      for (const [k, e] of spotsOf(root)) {
        if (!e) continue;
        const r = e.getBoundingClientRect();
        if (r.height && r.top >= t0 + 60 && !e.closest("header,nav")) { an.push([k, r.top]); if (an.length > 7) break; }
      }
    }
    paint();
    inner.forEach((x) => { const e = root.getElementsByClassName(x[0])[x[1]]; if (e) { if (x[2]) e.scrollLeft = x[2]; if (x[3]) e.scrollTop = x[3]; } });
    const to = (v) => { if (Math.abs(top() - v) > 1) { if (win) window.scrollTo(0, v); else sc.scrollTop = v; } };
    to(y);
    if (an.length) {
      const all = spotsOf(root);
      for (const a of an) { const e = all.get(a[0]); if (e) { const d = e.getBoundingClientRect().top - a[1]; if (Math.abs(d) > 1) to(top() + d); break; } }
    }
  }
  let touching = false, movedAt = 0; const waits = {};
  document.addEventListener("scroll", () => { movedAt = Date.now(); }, { capture: true, passive: true });
  document.addEventListener("touchstart", () => { touching = true; }, { capture: true, passive: true });
  ["touchend", "touchcancel"].forEach((k) => document.addEventListener(k, (ev) => { touching = !!(ev.touches && ev.touches.length); movedAt = Date.now(); }, { capture: true, passive: true }));
  function auto(id, fn) {
    if (waits[id]) return;
    if (!touching && Date.now() - movedAt > 400) { fn(); return; }
    waits[id] = setTimeout(() => { waits[id] = 0; auto(id, fn); }, 250);
  }
  const autoRender = () => auto("main", () => render(true)), autoRace = () => auto("race", () => { if (U.rid) renderRace(true); });

  function render(au) {
    const m = $("#main"); if (!m) return;
    keep(window, m, () => { m.innerHTML = U.tab === "tickets" ? ticketsHTML() : U.tab === "data" ? dataHTML() : homeHTML(); }, au === true);
    $$(".tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.getAttribute("data-tab") === U.tab));
    /* ★★ 2026-10-24 結果が出て、まだ確かめていない馬券の数を「馬券」タブに */
    const tb = $('.tabs [data-tab="tickets"]'); if (tb) { const n = B.readyList().length; let i = tb.querySelector("i.tb-n"); if (n) { if (!i) { i = document.createElement("i"); i.className = "tb-n"; tb.appendChild(i); } i.textContent = n; } else if (i) i.remove(); }
    paintHead();
    fitSoon(m);
  }

  /* ══════════ レースの画面 ══════════ */
  const RT = [["card", "出馬表"], ["past", "馬柱"], ["odds", "オッズ"], ["course", "コース"], ["result", "結果"]];   /* ★★ 2026-10-26 再現はご指定で外した */
  async function openRace(rid, tab) {
    const r = raceOf(rid); if (!r) return;
    U.rid = rid; U.rtab = tab && tab !== "replay" ? tab : (r.st === "result" ? "result" : "card"); U.race = N.peekRace(rid); U.ex = null;
    const el = $("#race"); el.hidden = false; document.body.classList.add("noscroll");
    try { history.pushState({ md: "race" }, ""); } catch (e) {}
    renderRace();
    try { U.race = await N.race(rid, r.st === "result"); } catch (e) { if (!U.race) U.race = null; }
    if (U.rid === rid) autoRace();
    loadEx();
  }
  async function loadEx() {
    if ((raceOf(U.rid) || {}).arch) return;
    /* ★★ 2026-10-27 前は「レースの2日前から・確定の前だけ」読んでいた → 確定したレースの最後のオッズも見られるよう、いつも読む
       （まだ無ければ 404。そのときは単勝オッズからの試算＝md-bet の B.est を出す） */
    const r = raceOf(U.rid); if (!r || !r.rid) return;
    try { const ex = await N.odds(r.rid); if (U.rid === r.rid) { U.ex = ex; if (U.rtab === "odds") autoRace(); } } catch (e) {}
  }
  let ignorePop = 0;
  function closeRace(fromPop) {
    if (U.player) { U.player.destroy(); U.player = null; }
    const el = $("#race"); el.hidden = true; el.innerHTML = ""; document.body.classList.remove("noscroll");
    U.rid = null; U.race = null; U.ex = null;
    if (!fromPop) { try { if (history.state && history.state.md === "race") { ignorePop++; history.back(); } } catch (e) {} }
    render();
  }
  window.addEventListener("popstate", () => {
    if (ignorePop > 0) { ignorePop--; return; }
    if (U.sheetOpen && window.MD_BUY && window.MD_BUY.back()) { try { history.pushState({ md: "sheet" }, ""); } catch (e) {} return; }   /* 買う画面は、1段ずつもどる */
    if (U.sheetOpen) { closeSheet(true); return; }
    if (U.rid) closeRace(true);
  });
  function raceHead(r, race) {
    const t = now(), st = N.status(r, t), inf = D.info(r.nm);
    const tabs = RT.filter((x) => (x[0] !== "result" || r.st === "result") && !(r.arch && (x[0] === "past" || x[0] === "odds")));   /* ★★ 2026-11-02 過去のレースは馬柱・オッズなし */
    return '<header class="rc-hd ' + surfCls(r) + '"><button class="rc-back" data-a="closeRace" aria-label="もどる">‹</button>' +
      '<div class="rc-ttl">' + gradeChip(r) + '<b>' + esc(inf.alias || r.nm) + "</b></div>" + statusChip(st) + "</header>" +
      '<div class="rc-info ' + surfCls(r) + '"><div class="rc-i1">' + esc(N.dateStr(r.date)) + " " + esc(r.post || "") + " 発走・" + courseStr(r) + (race && race.dir ? "（" + esc(race.dir.replace(/\s*[A-D]$/, "")) + "）" : "") + "</div>" +
      '<div class="rc-i2">' + esc(r.cond || "") + "・" + esc(r.rule || "") + (race && race.heads ? "・" + race.heads + "頭" : "") + (race && race.prize ? "・本賞金 1着 " + esc(prizeStr(race.prize)) : "") +
      (race && race.weather ? "・天候 " + esc(race.weather) : "") + (race && race.going ? "・馬場 " + esc(N.going(race.going)) : "") + "</div>" + cdBlock(r, st) + "</div>" +
      '<nav class="rc-tabs">' + tabs.map((x) => '<button data-rt="' + x[0] + '" class="' + (U.rtab === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</nav>";
  }
  function renderRace(au) {
    const el = $("#race"); if (!el || el.hidden) return;
    const r = raceOf(U.rid); if (!r) return;
    const race = U.race;
    if (U.rtab === "replay") U.rtab = "result";
    if (U.player) { U.player.destroy(); U.player = null; }
    const st = N.status(r, now());
    let body;
    if (!race) body = '<div class="empty"><div class="spin"></div><b>読みこんでいます…</b></div>';
    else if (U.rtab === "past") body = pastHTML(race);
    else if (U.rtab === "odds") body = oddsHTML(r, race);
    else if (U.rtab === "course") body = courseHTML(r, race);
    else if (U.rtab === "result") body = resultHTML(r, race);
    else body = cardHTML(r, race);
    keep(el, el, () => { el.innerHTML = raceHead(r, race) + '<div class="rc-body">' + body + "</div>" +
      (liveDay(r, st) ? '<div class="rc-live">' + liveBtn(false, r) + "</div>" : "") +
      (st === "sale" ? '<div class="rc-buy"><button class="btn pri big buy-go" data-bet="' + r.rid + '">馬券を買う（発売中）<small>締切 ' + esc(N.hm(N.closeAt(r))) + "（発走の2分前）</small></button></div>" : prepOk(r, st) ? '<div class="rc-buy"><button class="btn pri big" data-bet="' + r.rid + '">買い目を作っておく<small>発売は ' + esc(N.dtStr(N.nextSaleAt(r, now()) || N.saleAt(r))) + " から</small></button></div>" : ""); }, au === true);
    if (U.rtab === "course" && race) { const cv = $("#courseCv"); if (cv) requestAnimationFrame(() => RC.drawCourse(cv, Object.assign({}, r, race))); }
    fitSoon(el);   /* ★★ 2026-10-26 結果のタブの「このレースのあなたの馬券」も詰め字にする（前は測っていなかった） */
  }

  /* ── 出馬表 ── */
  function marksOf(rid) { const s = B.load(); return (s.mk && s.mk[rid]) || {}; }
  function cardHTML(r, race) {
    const ents = N.runners(race);
    if (!ents.length) return '<div class="empty"><b>出走馬はまだ決まっていません</b><p>出走登録（特別登録）は1週間前の日曜、枠順は木曜ごろに決まります。</p></div>';
    const mk = marksOf(r.rid);
    const drawn = ents.every((e) => e.cx || e.no);
    const kind = race.odds && race.odds.kind;
    let h = '<div class="card-note">' + (drawn ? "" : '<span class="chip st-entry">枠順確定前</span> 登録馬 ' + ents.length + "頭（フルゲートを超えるときは抽選・除外があります）") +
      (kind ? '<span class="sm">' + esc(N.oddsKindNm[kind] || "") + (race.odds.at ? " " + esc(String(race.odds.at).slice(5, 16)) : "") + "</span>" : "") + "</div>";
    h += '<div class="ent">' + ents.map((e) => {
      const hi = (race.horses || {})[e.hid] || {}, pf = hi.prof || {}, ped = hi.ped || [];
      const o = N.winOdds(race, e), bw = e.bw || (e.res && e.res.bw) || "";
      const m = mk[e.hid] || "";
      const silk = pf.oid ? '<img class="silk" src="' + esc(N.silk(pf.oid)) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<span class="silk none"></span>';
      return '<div class="er' + (e.cx ? " cx" : "") + '">' +
        '<span class="er-w">' + (e.waku ? wakuChip(e.waku) : '<i class="wk dim">–</i>') + "</span>" +
        '<span class="er-no">' + (e.no ? noChip(e.no, e.waku) : '<b class="no dim">–</b>') + "</span>" +
        '<button class="er-mk" data-mk="' + esc(e.hid) + '" aria-label="印">' + (m ? esc(m) : '<i>印</i>') + "</button>" +
        silk +
        '<button class="er-nm" data-horse="' + esc(e.hid) + '"><b>' + esc(e.nm) + (e.cx ? ' <em class="cxl">取消</em>' : "") + "</b><small>" + esc(ped[0] ? "父 " + ped[0] + (ped[4] ? "・母父 " + ped[4] : "") : "") + "</small>" +
          '<small class="er-meta">' + esc([e.sa, e.kg, e.j, bw].filter(Boolean).join("・")) + "</small></button>" +
        '<span class="er-sa">' + esc(e.sa || "") + "<small>" + esc(e.kg || "") + "</small></span>" +
        '<span class="er-j">' + esc(e.j || "") + "<small>" + esc((e.trb ? e.trb.slice(0, 1) + "・" : "") + (e.tr || "")) + "</small></span>" +
        '<span class="er-bw">' + esc(bw.replace(/\(.*$/, "")) + "<small>" + esc((bw.match(/\(.*\)/) || [""])[0]) + "</small></span>" +
        '<span class="er-o">' + (o ? "<b>" + o1(o[0]) + "</b><small>" + esc(o[1]) + "人気</small>" : "<b>–</b>") + "</span></div>";
    }).join("") + "</div>";
    h += '<p class="sm pad">印（◎○▲△☆）は自分用のメモです（この端末とアカウントに保存）。馬名を押すとプロフィール・血統・近走が見られます。</p>';
    return h;
  }
  /* ── 馬柱 ── */
  function pastHTML(race) {
    const ents = N.runners(race).filter((e) => !e.cx);
    const hs = race.horses || {};
    if (!ents.length) return '<div class="empty"><b>出走馬はまだ決まっていません</b></div>';
    if (!Object.keys(hs).length) return '<div class="empty"><b>近走のデータはありません</b><p>確定前の GⅠ は出走馬の近走も集めています（確定後のレースは結果だけ）。</p></div>';
    return '<div class="past">' + ents.map((e) => {
      const hi = hs[e.hid] || {}, runs = (hi.runs || []).slice(0, 5);
      return '<div class="pr"><button class="pr-hd" data-horse="' + esc(e.hid) + '">' + (e.no ? noChip(e.no, e.waku) : "") + "<b>" + esc(e.nm) + "</b><small>" + esc(e.sa || "") + "・" + esc(e.j || "") + "</small></button>" +
        '<div class="pr-runs">' + (runs.length ? runs.map((x) => {
          const gm = String(x.race || "").match(/\((G[I]{1,3}|GⅠ|GⅡ|GⅢ|L|OP|[123]勝クラス|未勝利|新馬)\)/);
          return '<div class="run ' + posCls(x.pos) + '"><div class="run-d">' + esc(String(x.date || "").slice(2).replace(/\//g, ".")) + " " + esc(String(x.venue || "").replace(/^\d+/, "").replace(/\d+$/, "")) + "</div>" +
            '<div class="run-nm">' + esc(String(x.race || "").replace(/\(.*\)$/, "")) + (gm ? "<i>" + esc(gm[1].replace("GIII", "GⅢ").replace("GII", "GⅡ").replace("GI", "GⅠ")) + "</i>" : "") + "</div>" +
            '<div class="run-c">' + esc(x.dist || "") + " " + esc(x.going || "") + "</div>" +
            '<div class="run-p"><b>' + esc(x.pos || "") + "</b><small>" + esc(x.n || "") + "頭" + (x.pop ? "・" + esc(x.pop) + "人" : "") + "</small></div>" +
            '<div class="run-t">' + esc(x.time || "") + "<small>" + esc(x.mg || "") + "</small></div>" +
            '<div class="run-x">' + esc(x.pass || "") + (x.l3 ? "・" + esc(x.l3) : "") + "</div>" +
            '<div class="run-j">' + esc(String(x.j || "").slice(0, 4)) + " " + esc(x.kg || "") + "</div>" +
            '<div class="run-w">' + esc(x.win || "") + "</div></div>";
        }).join("") : '<div class="run none">データなし</div>') + "</div></div>";
    }).join("") + "</div>";
  }
  /* ── オッズ ── */
  const OT = [["win", "単勝・複勝"], ["waku", "枠連"], ["quin", "馬連"], ["wide", "ワイド"], ["exa", "馬単"], ["trio", "3連複"], ["tri", "3連単"]];
  /* ★★ 2026-10-27 試算のオッズ（B.est）。枠順の発表前は仮の番号の写し（N.betRace）で計算し、馬の id から番号を引く */
  const brMemo = new WeakMap();
  function estFor(race) {
    let x = brMemo.get(race);
    if (!x) {
      const br = N.betRace(race), noOf = {};
      N.runners(br).forEach((e) => { if (e.hid && e.no) noOf[e.hid] = e.no; });
      x = { br: br, E: B.est(br), noOf: noOf, pre: !!br.pre };
      brMemo.set(race, x);
    }
    return x;
  }
  const estNote = (E) => "予想オッズ（単勝" + (E && E.base === "yoso" ? "の予想オッズ" : "オッズ") + "からの試算）" + (E && E.at ? "・" + esc(String(E.at).slice(5, 16)) + " 時点" : "");
  function oddsHTML(r, race) {
    const kind = race.odds && race.odds.kind;
    let h = '<div class="seg otype">' + OT.map((x) => '<button data-ot="' + x[0] + '" class="' + (U.otype === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div>";
    if (r.st === "result") h += '<p class="sm pad">確定したレースです。払戻金は「結果」タブに出ています。</p>';
    if (U.otype === "win") {
      const ents = N.runners(race);
      if (!race.odds) return h + '<div class="empty sm"><b>オッズはまだありません</b></div>';
      h += '<p class="sm pad">' + esc(N.oddsKindNm[kind] || "") + (race.odds.at ? "・" + esc(race.odds.at) + " 時点" : "") + "（自動取得のときの値です。払い戻しは確定の払戻金）</p>";
      /* ★★ 2026-10-27 複勝の本物が無いとき（発売の前）は試算（斜体・色をうすく）。下に注記 */
      const X = race.odds.place ? null : estFor(race);
      let estUsed = false;
      h += '<div class="tbl-wrap"><table class="tbl odds"><thead><tr><th>馬</th><th>馬名</th><th>単勝</th><th>複勝</th><th>人気</th></tr></thead><tbody>' +
        ents.filter((e) => !e.cx).map((e) => {
          const o = N.winOdds(race, e), p = N.placeOdds(race, e);
          let pc = p ? o1(p[0]) + "–" + o1(p[1]) : "–", pcl = "num";
          if (!p && X && X.E && X.E.place) { const q = X.E.place[String(X.noOf[e.hid])]; if (q) { pc = q[0].toFixed(1) + "–" + q[1].toFixed(1); pcl = "num est"; estUsed = true; } }
          return "<tr><td>" + (e.no ? noChip(e.no, e.waku) : "–") + "</td><td>" + esc(e.nm) + '</td><td class="num">' + (o ? o1(o[0]) : "–") + '</td><td class="' + pcl + '">' + pc + '</td><td class="num">' + (o ? esc(o[1]) : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>";
      if (estUsed) h += '<p class="sm pad est-note">複勝の<i>斜体</i>は' + estNote(X.E) + "。" + (N.isNar(r.rid) ? "主催者の" : "JRA の") + "発売が始まると本物のオッズに切りかわります。</p>";
      return h;
    }
    /* ★★ 2026-10-27 ご報告「単勝・複勝以外のオッズが表示されない」：本物（odds/<id>.json）が無い券種は、単勝オッズからの試算（B.est）を出す。
       枠順の発表前は仮の番号で計算し、組み合わせは<b>馬名</b>で見せる */
    const real = U.ex && U.ex[U.otype] ? U.ex : null;
    const X = real ? null : estFor(race);
    const src = real || (X && X.E && X.E[U.otype] ? X.E : null);
    if (!src) {
      if (U.otype === "waku" && X && X.pre) return h + '<div class="empty sm"><b>枠連のオッズは、枠順が出てから</b><p>枠順はふつう木曜の午後に決まります。</p></div>';
      return h + '<div class="empty sm"><b>' + esc(OT.find((x) => x[0] === U.otype)[1]) + " のオッズはまだありません</b><p>単勝のオッズ（予想オッズ）が出ると、単勝からの試算をここに出します。</p></div>";
    }
    const T = B.TYPE[U.otype], rows = src[U.otype], pre = !real && X.pre;
    const ents = N.runners(real ? race : X.br), nm = {}; ents.forEach((e) => { nm[e.no] = e; });
    const chip = (n) => (T.frame ? wakuChip(n) : pre ? '<i class="pnm">' + esc(String((nm[n] || {}).nm || "?").slice(0, 7)) + "</i>" : noChip(n, (nm[n] || {}).waku));
    const ax = U.oaxis;
    h += '<div class="oaxis"><span>軸：</span><button data-oax="0" class="' + (!ax ? "on" : "") + '">人気順</button>' + (T.frame ? [1, 2, 3, 4, 5, 6, 7, 8].filter((w) => ents.some((e) => e.waku === w)) : ents.filter((e) => !e.cx && e.no).map((e) => e.no)).map((n) => '<button data-oax="' + n + '" class="' + (ax === n ? "on" : "") + '">' + chip(n) + "</button>").join("") + "</div>";
    const L = rows.filter((x) => !ax || x.slice(0, T.n).indexOf(ax) >= 0).slice(0, ax ? 400 : 60);
    h += '<p class="sm pad' + (real ? "" : " est-note") + '">' + (real ? esc(N.oddsKindNm[src.kind] || "") + (src.at ? "・" + esc(src.at) + " 時点" : "") : estNote(src)) + "・" + (ax ? "その馬を含む組み合わせ" : "人気の上位60") +
      (real ? "" : "<br>" + (N.isNar(r.rid) ? "主催者の" : "JRA の") + "発売が始まると本物のオッズに切りかわります（払い戻しはいつも確定の払戻金）") + "</p>";
    h += '<div class="olist' + (real ? "" : " est") + (pre ? " pre" : "") + (T.n > 2 ? " st n3" : pre || U.otype === "wide" ? " st" : "") + '">' + L.map((x) => {
      const c = x.slice(0, T.n), o = U.otype === "wide" ? x[T.n].toFixed(1) + "–" + x[T.n + 1].toFixed(1) : x[T.n].toFixed(1), pop = x[x.length - 1], len = o.length - (U.otype === "wide" ? 4 : 0);
      return '<div class="oi"><span class="oi-c">' + c.map((n, i) => (i ? '<em>' + (T.ord ? "→" : "-") + "</em>" : "") + chip(n)).join("") + '</span><span class="oi-r"><b class="oi-o' + (len > 8 ? " ln2" : len > 6 ? " ln" : "") + '">' + esc(o) + '</b><small class="oi-p">' + esc(pop) + "人気</small></span></div>";
    }).join("") + "</div>";
    return h;
  }
  /* ── コース ── */
  function courseHTML(r, race) {
    const C = D.COURSES[r.place] || {};
    const lay = RC.layout(Object.assign({}, r, race));
    return '<div class="card"><canvas id="courseCv" class="course-cv"></canvas>' +
      '<div class="cfacts"><span><small>競馬場</small><b>' + esc(r.place) + "</b></span><span><small>コース</small><b>" + esc(r.surf + r.dist) + "m</b></span><span><small>回り</small><b>" + (lay.left ? "左" : "右") + (lay.outer ? "・外" : "") + "</b></span>" +
      "<span><small>直線</small><b>" + Math.round(lay.S) + "m</b></span><span><small>1周</small><b>" + Math.round(lay.L) + "m</b></span><span><small>高低差</small><b>" + esc(C.rise || "") + "m</b></span></div>" +
      '<p class="ctext"><b>' + esc(C.slope || "") + "</b><br>" + esc(C.note || "") + "</p>" + (D.info(r.nm).tag ? '<p class="ctext"><b>このレース</b><br>' + esc(D.info(r.nm).tag) + "</p>" : "") +
      '<p class="sm">コースの形は「1周の長さ・直線の長さ」から作った目安の図です。</p></div>';
  }
  /* ── 結果 ── */
  function myTicketsFor(rid) { return Object.values(B.load().tk).filter((t) => t.rid === rid).sort((a, b) => (b.at || 0) - (a.at || 0)); }
  /* ★★ 2026-10-26（2回目）ご指定「5位以下もボタンを押して表示」：ふだんは5着まで、ボタンで全頭。
     結果が速報（上位だけ）のときは、残りの馬を名前だけ出して「全頭の着順はデータが届きしだい」 */
  function resMoreHTML(r, race) {
    const rows = race.result.rows || [], open = !!U.resAll[r.rid], part = N.partial(race);
    const rest = part ? N.runners(race).filter((e) => !e.res && !e.cx) : [];
    const more = Math.max(0, rows.length - 5) + rest.length;
    if (!more && !open) return "";
    let h = "";
    if (open && rest.length) h += '<div class="res-rest"><p>⏳ 6着以下の着順は、結果のデータがそろいしだい出ます（' + PAY_NOTE + '）。</p><div>' + rest.map((e) => '<span>' + noChip(e.no, e.waku) + esc(e.nm) + "</span>").join("") + "</div></div>";
    return h + '<button class="btn res-more" data-a="resAll">' + (open ? "▲ 5着までにもどす" : "▼ 6着以下も見る（あと " + more + " 頭）") + "</button>";
  }
  function resultHTML(r, race) {
    const res = race.result;
    if (!res) return '<div class="empty"><b>まだ確定していません</b></div>';
    const P = res.pay || {};
    let h = videoBtns(r, race) +
      '<div class="tbl-wrap"><table class="tbl res"><thead><tr><th>着</th><th>馬</th><th>馬名</th><th>騎手</th><th>タイム</th><th>着差</th><th>通過</th><th>上り</th><th>人気</th><th>体重</th></tr></thead><tbody>' +
      (U.resAll[r.rid] ? res.rows : res.rows.slice(0, 5)).map((x) => '<tr class="' + posCls(x.pos) + '"><td class="pos">' + esc(x.pos) + "</td><td>" + noChip(x.no, x.waku) + '</td><td><button class="lk" data-horse="' + esc(x.hid) + '">' + esc(x.nm) + "</button><small>" + esc(x.sa) + " " + esc(x.kg || "") + "</small></td><td>" + esc(x.j) + '</td><td class="num">' + esc(x.time) + "</td><td>" + esc(mgStr(x.mg)) + '</td><td class="num">' + esc(x.pass) + '</td><td class="num">' + esc(x.l3 || "") + '</td><td class="num">' + esc(x.pop || "") + "<small>" + esc(x.odds || "") + '</small></td><td class="num">' + esc(x.bw) + "</td></tr>").join("") + "</tbody></table></div>" + resMoreHTML(r, race);
    h += '<section class="card pays"><h3>払戻金<small>100 XEVA あたり（＝実際の払戻金）</small></h3>' + B.TYPES.map((T) => {
      const L = P[T.k]; if (!L) return "";
      return '<div class="pay"><span class="pay-t">' + T.nm + "</span><div>" + L.map((x) => '<div class="pay-r"><span class="pay-c">' + x.c.map((n, i) => (i ? "<em>" + (T.ord ? "→" : "-") + "</em>" : "") + (T.frame ? wakuChip(n) : noChip(n, (res.rows.find((y) => y.no === n) || {}).waku))).join("") + '</span><b>' + yen(x.y) + '</b><small>' + esc(x.pop || "") + "人気</small></div>").join("") + "</div></div>";
    }).join("") + "</section>";
    const mine = myTicketsFor(r.rid);
    if (mine.length) h += '<section class="card"><h3>このレースのあなたの馬券</h3>' + sumHTML(tkSum(mine)) + '<div class="tks">' + mine.map(ticketHTML).join("") + "</div></section>";
    if (res.laps && res.laps.rows && res.laps.rows.length) {
      const d = res.laps.d || [], cum = res.laps.rows[0] || [], sp = res.laps.rows[1] || [];
      h += '<section class="card"><h3>ラップ<small>' + esc(D.PACE_NM[res.pace] || "") + "</small></h3>" + '<div class="laps">' + d.map((x, i) => "<div><small>" + esc(x) + "m</small><b>" + esc(sp[i] || "") + "</b><i>" + esc(cum[i] || "") + "</i></div>").join("") + "</div></section>";
    }
    if (res.corners && res.corners.some((c) => c.s)) h += '<section class="card"><h3>コーナー通過順位</h3>' + res.corners.filter((c) => c.s).map((c) => '<div class="corner"><b>' + c.k + "角</b><span>" + esc(c.s) + "</span></div>").join("") + '<p class="sm">「,」1〜2馬身・「-」2〜5馬身・「=」5馬身以上・( ) は1馬身未満で並走（内から）</p></section>';
    return h;
  }

  /* ══════════ 馬のくわしい情報（シート）══════════ */
  function openHorse(hid) {
    const race = U.race; if (!race) return;
    const e = N.runners(race).find((x) => x.hid === hid) || {};
    const hi = (race.horses || {})[hid] || {}, pf = hi.prof || {}, ped = hi.ped || [], runs = hi.runs || [];
    const row = (k, v) => (v ? "<tr><th>" + k + "</th><td>" + esc(v) + "</td></tr>" : "");
    const h = '<div class="sh-hd"><b>' + esc(e.nm || "") + '</b><button class="sh-x" data-a="closeSheet" aria-label="閉じる">✕</button></div><div class="sh-body">' +
      '<div class="hz">' + (pf.oid ? '<img class="silk big" src="' + esc(N.silk(pf.oid)) + '" alt="勝負服">' : "") + "<div><b>" + esc(pf.title || e.sa || "") + "</b><small>" + esc(e.j ? "騎手 " + e.j : "") + (e.no ? "・" + e.no + "番" : "") + "</small></div></div>" +
      '<table class="kv">' + row("生年月日", pf.birth) + row("調教師", pf.trainer || e.tr) + row("馬主", pf.owner) + row("生産者", pf.breeder) + row("産地", pf.area) + row("獲得賞金（中央）", pf.prize) + row("通算成績", pf.rec) + row("主な勝鞍", pf.best) + "</table>" +
      (ped.length >= 6 ? '<h4>血統</h4><table class="ped"><tr><td rowspan="2" class="m">父<b>' + esc(ped[0]) + "</b></td><td>父父 " + esc(ped[1]) + "</td></tr><tr><td>父母 " + esc(ped[2]) + '</td></tr><tr><td rowspan="2" class="f">母<b>' + esc(ped[3]) + "</b></td><td>母父 " + esc(ped[4]) + "</td></tr><tr><td>母母 " + esc(ped[5]) + "</td></tr></table>" : "") +
      (runs.length ? '<h4>近走</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>日付</th><th>レース</th><th>距離</th><th>着</th><th>人気</th><th>騎手</th><th>タイム</th><th>上り</th></tr></thead><tbody>' +
        runs.map((x) => '<tr class="' + posCls(x.pos) + '"><td>' + esc(String(x.date || "").slice(2)) + "</td><td>" + esc(x.race || "") + "<small>" + esc(x.venue || "") + "</small></td><td>" + esc(x.dist || "") + " " + esc(x.going || "") + '</td><td class="pos">' + esc(x.pos || "") + "</td><td>" + esc(x.pop || "") + "</td><td>" + esc(x.j || "") + "</td><td>" + esc(x.time || "") + "</td><td>" + esc(x.l3 || "") + "</td></tr>").join("") + "</tbody></table></div>" : "") +
      '<p class="sm">データ：netkeiba。<a href="https://db.netkeiba.com/horse/' + esc(hid) + '/" target="_blank" rel="noopener">netkeiba でくわしく見る ↗</a></p></div>';
    openSheet(h, "horse");
  }

  /* ══════════ シート ══════════ */
  /* ★★ 2026-10-24 ご報告「馬券を買う画面でスクロールすると後ろの画面がスクロールされる」
     → シートのあいだは後ろ（文書）を止める（body を fixed にして位置を覚える・閉じたら戻す）。
       中のスクロールは .sh-body の overscroll-behavior:contain で外へ伝えない（md.css）。 */
  let lockY = null;
  function lockBg(on) {
    const b = document.body;
    if (on) { if (lockY != null) return; lockY = window.scrollY || 0; b.style.position = "fixed"; b.style.top = -lockY + "px"; b.style.left = "0"; b.style.right = "0"; b.classList.add("noscroll"); }
    else { if (lockY == null) return; const y = lockY; lockY = null; b.style.position = ""; b.style.top = ""; b.style.left = ""; b.style.right = ""; b.classList.remove("noscroll"); window.scrollTo(0, y); }
  }
  function openSheet(html, kind) {
    const sh = $("#sheet");
    lockBg(true);
    sh.innerHTML = '<div class="sh-bg" data-a="closeSheet"></div><div class="sh-pane ' + (kind || "") + '">' + html + "</div>";
    sh.classList.add("on");
    if (!U.sheetOpen) { try { history.pushState({ md: "sheet" }, ""); } catch (e) {} }
    U.sheetOpen = true;
  }
  function closeSheet(fromPop) {
    const sh = $("#sheet"); sh.classList.remove("on"); sh.innerHTML = "";
    const was = U.sheetOpen;
    if (window.MD_BUY) window.MD_BUY.closed();
    U.sheetOpen = false; U.tkOpen = null;
    lockBg(false);
    if (!fromPop && was) { try { if (history.state && history.state.md === "sheet") { ignorePop++; history.back(); } } catch (e) {} }
  }

  /* ══════════ 馬券を買う ══════════
     ★★ 2026-12-22 ご指定「使いづらくわかりづらいので1から作り直して」→ 画面いっぱいの3段（券種 → 馬 → 金額）＝js/md-buy.js・css/md-buy.css */
  const prepOk = (r, st) => { if (st !== "entry" && st !== "pre" && st !== "gap") return false; const x = N.peekRace(r.rid); return !!(x && (x.entries || []).some((e) => !e.cx)); };   /* 発売の前でも、買い目だけ作っておける */
  const openSlip = (rid) => { if (window.MD_BUY) window.MD_BUY.open(rid); };

  /* ══════════ 精算と的中の演出 ══════════ */
  /* ★★ 2026-10-24 結果が出た馬券は「計算だけ」して、押して確認してもらう（払い戻しは確認したとき） */
  async function settle() {
    const done = await B.settle();
    if (!done.length) return;
    paintHead(); autoRender(); if (U.rid) autoRace();
    toast("🎫 結果が出ました：" + done.length + "枚の馬券を「馬券」タブで押して確認できます", "ok");
  }

  /* ══════════ 読みこみ・定期の更新 ══════════ */
  async function loadIndex(force) {
    try {
      const idx = await N.index(force);
      const changed = !U.idx || N.sig(U.idx) !== N.sig(idx);
      U.idx = idx; U.err = "";
      if (changed) { U.data = null; autoRender(); if (U.rid) { const r = raceOf(U.rid); try { U.race = await N.race(U.rid, r && r.st === "result", true); } catch (e) {} autoRace(); } }
      /* ★★ 2026-10-24 枠順の発表前に買った券：枠順が出ていたら本当の馬番へ差し替え */
      B.fixPending(idx).then((k) => { if (k) { autoRender(); toast("🎫 枠順が発表されました。馬券に馬番を入れました（" + k + "件）", "ok"); } }).catch(() => {});
      settle();
    } catch (e) {
      if (!U.idx) { U.err = e && e.code === "nodata" ? "まだデータがありません（自動取得の初回を待っています）" : "通信できませんでした"; render(); }
    }
  }
  function tick() {
    const t = now();
    $$("[data-cd]").forEach((el) => { el.textContent = N.left(Number(el.getAttribute("data-cd")) - t); });
    paintHead();
    /* ★★ 2026-10-21 払い戻しはレースの次の日の 0:00 → その時刻を過ぎたら精算する（10秒に1回まで）
       ★★ 2026-10-26 ご指定で待たない（N.payAt＝発走の時刻）＝結果のデータが届いていれば精算 */
    if (U.idx && (!U.lastSettle || t - U.lastSettle > 10000)) {
      const open = Object.values(B.load().tk).some((k) => { if (k.st !== "open") return false; const rr = raceOf(k.rid); return rr && rr.st === "result" && t >= N.payAt(rr); });   /* ready は押したときに払い戻すので数えない */
      if (open) { U.lastSettle = t; settle(); }
    }
    /* 状態が変わったら描きなおす（締切・発走） */
    if (U.idx) {
      const sig = (U.idx.races || []).map((r) => N.status(r, t)).join("");
      if (sig !== U.lastSt) { const first = !U.lastSt; U.lastSt = sig; if (!first) { autoRender(); if (U.rid && U.rtab !== "replay") autoRace(); if (window.MD_BUY) auto("buy", window.MD_BUY.repaint); } }
    }
  }

  /* ══════════ 操作 ══════════ */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a],[data-tab],[data-race],[data-rt],[data-bet],[data-horse],[data-mk],[data-ot],[data-oax],[data-tkf],[data-tkr],[data-tkt],[data-tks],[data-tk],[data-rv],[data-yr]");
    if (!a) return;
    const d = a.dataset;
    /* ★★ 2026-10-24 馬券：券を押す＝くわしく（結果ありなら確認）／確認する／まとめて確認 */
    if (d.tk) { openTicket(d.tk); return; }
    if (d.rv) { revealOne(d.rv); return; }
    if (d.a === "rvAll") { revealAll(); return; }
    if (d.a === "mypage") { openMyPage(); return; }
    if (d.yr != null) { U.year = Number(d.yr) || 0; render(); return; }
    if (d.a === "home") { if (X2) X2.exit(); return; }   /* 「XEVARION II」へもどる */
    if (d.a === "tkRace") { closeSheet(); U.tab = "tickets"; U.tkf = "all"; U.tkt = ""; U.tkr = d.rid || ""; try { sessionStorage.setItem(TAB_KEY, U.tab); } catch (e2) {} render(); window.scrollTo(0, 0); return; }
    /* ★★ 2026-10-26 使い方（アニメ）・馬券の種類（md-help.js） */
    if (d.a === "help" || d.a === "helpTypes") { if (window.MD_HELP) window.MD_HELP.open(d.a === "help" ? "howto" : "types"); return; }
    if (d.a === "myTickets") { closeSheet(); U.tab = "tickets"; U.tkf = "all"; render(); window.scrollTo(0, 0); return; }
    if (d.a === "reload") { U.err = ""; render(); loadIndex(true); return; }
    if (d.a === "closeRace") { closeRace(); return; }
    if (d.a === "closeSheet") { closeSheet(); return; }
    if (d.a === "closeFx") { const f = a.closest(".winfx"); if (f) f.remove(); return; }
    if (d.tab != null && !a.closest(".rc-tabs")) { U.tab = d.tab; try { sessionStorage.setItem(TAB_KEY, U.tab); } catch (e2) {} window.scrollTo(0, 0); render(); return; }
    if (d.bet) { openSlip(d.bet); return; }
    if (d.race && !a.closest("#race .rc-tabs")) {
      /* ★★ 2026-10-27 ご指定「G1 レースのそれぞれを押したとき、実際のレース開始時のようにレース名が豪華なアニメーションで」
         → GⅠ の一覧（ホームのタブ）から開いたときは、レースの画面をうしろで開きながら md-intro.js の演出を重ねる */
      if (U.tab === "home" && !U.rid && !U.sheetOpen && window.MD_INTRO) { const r = raceOf(d.race); if (r) window.MD_INTRO.play(r, N.peekRace(d.race)); }
      if (U.tkOpen) closeSheet(); openRace(d.race, d.rt); return;
    }
    if (d.rt && U.rid) { U.rtab = d.rt; renderRace(); const b = $("#race .rc-body"); if (b) b.scrollTop = 0; $("#race").scrollTop = 0; return; }
    if (d.horse) { openHorse(d.horse); return; }
    if (d.mk) {
      const s = B.load(); s.mk = s.mk || {}; const m = (s.mk[U.rid] = s.mk[U.rid] || {});
      const order = ["", "◎", "○", "▲", "△", "☆", "消"]; const i = order.indexOf(m[d.mk] || ""); const nx = order[(i + 1) % order.length];
      if (nx) m[d.mk] = nx; else delete m[d.mk];
      B.save(s); renderRace(); return;
    }
    if (d.ot) { U.otype = d.ot; U.oaxis = 0; renderRace(); return; }
    if (d.oax != null) { U.oaxis = Number(d.oax); renderRace(); return; }
    if (d.a === "tkFilter") { openTkFilter(); return; }
    if (d.a === "tkSort") { openTkSort(); return; }
    if (d.a === "tkReady") { U.tkf = "ready"; render(); return; }
    if (d.a === "tkClear") { U.tkf = "all"; U.tkr = ""; U.tkt = ""; render(); openTkFilter(); return; }
    if (d.a === "resAll") { U.resAll[U.rid] = !U.resAll[U.rid]; if (U.resAll[U.rid] && U.race && N.partial(U.race)) N.race(U.rid, true, true).then((x) => { U.race = x; renderRace(); }).catch(() => {}); renderRace(); return; }
    if (d.tkf) { U.tkf = d.tkf; render(); if (U.sheetOpen) openTkFilter(); return; }
    if (d.tkr != null) { U.tkr = d.tkr; render(); if (U.sheetOpen) openTkFilter(); return; }
    if (d.tkt != null) { U.tkt = d.tkt; render(); if (U.sheetOpen) openTkFilter(); return; }
    if (d.tks) { U.tks = d.tks; closeSheet(); render(); return; }
  });
  if (X2) X2.onWallet(paintHead);   /* お財布が変わったら上の XEVA を描きなおす（初代は xeva:change） */
  window.addEventListener("md:save", () => { if (U.tab === "tickets" || B.readyList().length) autoRender(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { loadIndex(true); settle(); } });

  /* ══════════ はじめ ══════════ */
  function boot() {
    setTimeout(() => { if (window.MD_INTRO && U.tab === "home") window.MD_INTRO.warm(); }, 1800);   /* ★ 2026-12-24 レース名の 3D の演出を、裏で用意しておく */
    U.idx = N.peekIndex();
    render();
    B.clock.sync().then(paintHead);
    /* ★ 2026-12-24 ホームの大きなレースの飾りから：#/app/derby/<race_id> で、そのレースをひらく（まだ番号の無いレースは一覧のまま） */
    const want = X2 && X2.param && /^\d{12}$/.test(X2.param[0] || "") ? X2.param[0] : "";
    const jump = () => { const r = want && !U.jumped && raceOf(want); if (r) { U.jumped = 1; openRace(want, r.st === "result" ? "result" : undefined); } };
    jump();
    loadIndex(false).then(() => {
      const r = U.jumped && U.rid === want && raceOf(want);
      if (r && r.st === "result" && U.rtab === "card") { U.rtab = "result"; renderRace(); } else jump();   /* 控えの一覧でひらいたあとに結果が届いた */
    });
    setInterval(tick, 1000);
    setInterval(() => { if (!document.hidden) loadIndex(true); }, 60000);
    setInterval(() => {
      if (document.hidden || !U.rid) return;
      const r = raceOf(U.rid); if (!r || r.st === "result") return;
      N.race(U.rid, false, true).then((x) => { U.race = x; if (U.rtab !== "replay") autoRace(); }).catch(() => {});
      loadEx();
    }, 60000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.MD_UI = { keep: keep, auto: auto, render: render, openRace: openRace, openSlip: openSlip, U: U, raceOf: raceOf, noChip: noChip, wakuChip: wakuChip, toast: toast, openSheet: openSheet, closeSheet: closeSheet, paintHead: paintHead, renderRace: renderRace, jtHTML: jtHTML, fitSoon: fitSoon };   /* md-buy.js が使う */
})();
