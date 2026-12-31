/* ============================================================
   MagiDerby — 画面（★★ 2026-10-21 実際の GⅠ 用）
   ------------------------------------------------------------
   ・タブ：レース（大きなカード＝今週の重賞・このあとの重賞・注目馬）／カレンダー（1年ぶんの重賞と結果）／馬券（買った馬券）／データ（人気・枠・騎手などの成績）
   ・★★ 2026-12-31 見た目を1から作り直した（券面と購入の画面はそのまま）。GⅡ も同じ形で出る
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
  const U = { tab: "home", idx: null, err: "", rid: null, race: null, ex: null, rtab: "card", otype: "win", oaxis: 0, player: null, tkf: "all", tkr: "", tkt: "", tks: "new", resAll: {}, lastSt: "", year: 0, arch: {}, archErr: {}, cal: "", gr: "", csort: "no", dy: 0, ftOpen: false };   /* ★★ 2026-11-02 year＝見ている年（0＝今年）・arch＝過去の年のデータ・cal＝カレンダー（next これから／done 結果）・gr＝格でしぼる・csort＝出馬表とオッズの順・dy＝データのタブの年 */
  const TAB_KEY = "x2a.derby.tab";   /* 見ていたタブ（この窓のあいだだけ・初代は md_tab） */
  try { const t = sessionStorage.getItem(TAB_KEY); if (t === "home" || t === "cal" || t === "tickets" || t === "data") U.tab = t; } catch (e) {}
  const X2 = window.X2;
  const xevaNow = () => { try { return X2 ? X2.wallet().xeva : 0; } catch (e) { return 0; } };   /* II のお財布の XEVA（初代は XEVA.getBalance） */

  /* ══════════ 小物 ══════════ */
  const wk = (w) => D.WAKU[(w || 1) - 1] || D.WAKU[0];
  const wakuChip = (w, txt) => { const c = wk(w); return '<i class="wk" style="background:' + c.bg + ";color:" + c.ink + ";border-color:" + c.line + '">' + esc(txt == null ? w || "" : txt) + "</i>"; };
  const noChip = (no, w) => { const c = wk(w); return '<b class="no" style="background:' + c.bg + ";color:" + c.ink + ";border-color:" + c.line + '">' + esc(no || "–") + "</b>"; };
  const posCls = (p) => { const n = N.posNum(p); return n === 1 ? "p1" : n === 2 ? "p2" : n === 3 ? "p3" : n <= 5 ? "p5" : n === 99 ? "px" : ""; };
  const yen = (y) => fmt(y);
  const tcol = (k) => D.TC[k] || "#0f5a35";   /* 券種の色（購入の画面と同じ） */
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
     n＝枚数・cost＝買った額（全部）・pay＝払戻（返還をふくむ）・pend＝結果待ち／未確認の枚数・fin＝確定した枚数（チケットだけで買った券は sc が 0 になるので、これで見る）・pl＝確定した券の収支（払戻 − 買った額） */
  function tkSum(list) {
    const o = { n: 0, cost: 0, pay: 0, pend: 0, hit: 0, sc: 0, pl: 0, fin: 0 };
    list.forEach((t) => {
      o.n++; o.cost += B.paidOf(t);   /* ★★ 2026-12-22 馬券チケットで買ったぶんは入れない */
      if (t.st === "open" || t.st === "ready") { o.pend++; return; }
      o.fin++; o.pay += t.pay || 0; o.sc += B.paidOf(t); if (t.st === "hit") o.hit++;
    });
    o.pl = o.pay - o.sc;
    return o;
  }
  const plStr = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + fmt(Math.abs(v));
  function sumHTML(o, title) {
    return '<div class="tksum">' + (title ? "<h4>" + title + "</h4>" : "") + '<div class="tksum-g">' +
      "<span><small>馬券</small><b>" + o.n + "</b>枚</span>" +
      "<span><small>支払い</small><b>" + fmt(o.cost) + "</b></span>" +
      "<span><small>払い戻し</small><b>" + fmt(o.pay) + "</b></span>" +
      '<span class="' + (o.pl > 0 ? "plus" : o.pl < 0 ? "minus" : "") + '"><small>収支</small><b>' + (o.fin ? plStr(o.pl) : "–") + "</b></span>" +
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
    const t = N.hms(now()), ok = B.clock.ok();
    $$("[data-clk]").forEach((c) => { c.textContent = t; });   /* サーバーの時刻：広い画面は上の帯・スマホはホームの見出しの右 */
    $$(".clk-dot").forEach((d) => d.classList.toggle("ok", ok));
    const o = $("#offBar"); if (o) o.hidden = N.online !== false;
  }

  /* ══════════ 画面の部品（★★ 2026-12-31 ご依頼「購入画面のほかのデザインが昔のもので見づらい」→ 1から作り直し）══════════
     ・白いカードに濃い字（前は緑の地に白い小さな字）。レースの頭だけ、いただいた競馬場の絵。
     ・絵は状態で変わる：登録の前＝パドック／発売〜発走＝昼／結果待ち・確定＝夕方／地方競馬＝夜。ダートは砂のコース（tools/build_assets.py derby） */
  const gp = (r) => { const g = N.grade(r); return '<i class="gp ' + (g === "G1" ? "a" : g === "G2" ? "b" : "c") + '">' + esc(g) + "</i>"; };   /* 格の札：GⅠ 金・GⅡ 銀・ほか 青 */
  function photoOf(r, st, used) {   /* used＝となりのカードで使った絵（同じ絵がならばないように、2枚目は別の絵） */
    if (r.nar || N.isNar(r.rid)) return "night";
    const s = r.surf === "ダ" ? "dirt" : "turf", L = st === "sched" || st === "entry" ? ["paddock", s + "-day", s + "-eve"] : st === "wait" || st === "final" ? [s + "-eve", s + "-day"] : [s + "-day", "paddock", s + "-eve"];
    const p = L.find((x) => !used || used.indexOf(x) < 0) || L[0];
    if (used) used.push(p);
    return p;
  }
  const ph = (r, st, x, used) => '<i class="ph" style="background-image:url(img/' + photoOf(r, st, used) + ".webp);background-position:" + (x || 74) + '% 30%"></i>';
  const wdOf = (date) => { const p = String(date).split("-").map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); };
  const dirOf = (race) => (race && race.dir ? "（" + esc(race.dir.replace(/\s*[A-D]$/, "")) + "）" : "");
  const daysTo = (r) => Math.round((N.dayAt(r.date) - N.dayAt(N.ymd(now()))) / 864e5);
  const popCls = (p) => (Number(p) >= 1 && Number(p) <= 3 ? "p" + Number(p) : "");
  /* 自分の馬券のひとこと（枚数と収支） */
  function myTag(rid) {
    const mine = rid ? myTicketsFor(rid) : []; if (!mine.length) return "";
    const s = tkSum(mine);
    return '<em class="my' + (s.fin ? (s.pl > 0 ? " plus" : s.pl < 0 ? " minus" : "") : "") + '">馬券 ' + s.n + "枚" + (s.fin ? "・" + plStr(s.pl) : s.pend ? "・結果待ち" : "") + "</em>";
  }

  /* ══════════ レースのタブ（ホーム） ══════════ */
  function loadingHTML(err) {
    if (err) return '<div class="empty"><b>レースを読めませんでした</b><p>' + esc(err) + '</p><p class="sm">電波のよい所で、もう一度読んでください。</p><button class="btn" data-a="reload">もう一度読む</button></div>';
    return '<div class="empty"><div class="spin"></div><b>重賞レースを読みこんでいます…</b></div>';
  }
  function statusChip(st) { return '<span class="chip st-' + st + '">' + esc(N.STATUS[st] || "") + "</span>"; }
  /* 時間の帯：いま何を待っているか */
  function cdBlock(r, st) {
    const t = now(), hm = (ms) => (N.ymd(ms) === N.ymd(t) ? "きょう " + N.hm(ms) : N.dtStr(ms));
    const left = (at) => '<b data-cd="' + at + '">' + N.left(at - t) + "</b>";
    const box = (cls, label, big, note) => '<div class="cd ' + cls + '"><span>' + label + "</span>" + (big || "") + (note ? "<small>" + note + "</small>" : "") + "</div>";
    const cl = N.closeAt(r), po = N.postAt(r), sa = N.saleAt(r);
    if (st === "sale") return box("sale", "締切まで", left(cl), "締切 " + esc(hm(cl)) + "（発走の" + D.CLOSE_BEFORE / 60 + "分前）" + (r.st === "entry" ? "<br>枠順の発表前です。馬名で買えて、番号は発表されしだい券に入ります" : ""));
    if (st === "pre") return box("", "発売まで", left(sa), esc(hm(sa)) + " から発売");
    if (st === "gap") { const nx = N.nextSaleAt(r, t) || cl; return box("", "当日発売まで", left(nx), esc(hm(nx)) + " から発売"); }
    if (st === "entry") return box("", "発売まで", left(sa), esc(hm(sa)) + " から発売。枠順の発表前でも、馬名で買えます");
    if (st === "sched" && r.nar) return box("", "発走まで", "<b>あと " + daysTo(r) + "日</b>", "出馬表は2〜3日前に出ます。出たらすぐに買えます");
    if (st === "sched") return box("", "発走まで", daysTo(r) > 0 ? "<b>あと " + daysTo(r) + "日</b>" : left(po), "出走する馬は、1週間前の日曜ごろに決まります");
    if (st === "closed") return box("hot", "締切ました・発走まで", left(po));
    if (st === "run") return box("hot", "発走しました", "", "結果のデータを待っています");
    if (st === "wait") return box("wait", "結果待ち", "", "結果と払戻金は、データが届きしだい出ます（" + PAY_NOTE + "）");
    return "";
  }
  /* ★★ 2026-10-26 ご指定「結果や払い戻しは端末が情報を受信でき次第。そのため取得時刻が前後することを注意」 */
  const PAY_NOTE = "時刻は前後することがあります";
  /* ★★ 2026-10-26 ご指定「競馬のライブ配信へのショートカット」：JRA 公式の無料ライブ（グリーンチャンネル「中央競馬全レース中継」・開催日の 9〜17時ごろ・20〜30秒おくれ） */
  const LIVE_URL = "https://www.jra.go.jp/tvradio/racelive/";
  /* ★ 2026-12-24 東京大賞典（地方競馬・大井）：ライブは地方競馬の公式の配信へ */
  const NAR_LIVE = "https://keiba-lv-st.jp/";
  function liveBtn(r) {
    const nar = r && N.isNar(r.rid);
    return '<a class="btn live" href="' + (nar ? NAR_LIVE : LIVE_URL) + '" target="_blank" rel="noopener"><b><i></i>ライブ配信を見る</b><small>' + (nar ? "地方競馬の公式" : "JRA 公式") + "・無料（映像は少しおくれます）</small></a>";
  }
  /* レースの日で、発走の前後（発売中〜結果待ち）ならライブのボタンを出す */
  function liveDay(r, st) { return r && N.ymd(now()) === r.date && (st === "sale" || st === "closed" || st === "run" || st === "wait"); }
  /* ★ 2026-12-28 オッズはいつも小数1けた（4 → 4.0） */
  const o1 = (v) => { const n = Number(v); return n > 0 ? n.toFixed(1) : esc(v); };
  function topPicks(r, race, k) {
    if (!race) return "";
    const rows = N.runners(race).filter((e) => !e.cx).map((e) => ({ e: e, o: N.winOdds(race, e) })).filter((x) => x.o).sort((a, b) => a.o[1] - b.o[1]).slice(0, k || 5);
    if (!rows.length) return "";
    const kind = race.odds && race.odds.kind;
    return '<div class="pks"><h3>人気の馬<small>' + esc(N.oddsKindNm[kind] || "オッズ") + (race.odds && race.odds.at ? "・" + esc(String(race.odds.at).slice(5, 16).replace("-", "/")) : "") + "</small></h3>" +
      rows.map((x) => '<div class="pk"><small class="pp ' + popCls(x.o[1]) + '">' + esc(x.o[1]) + "</small>" + (x.e.no ? noChip(x.e.no, x.e.waku) : "") + "<b>" + esc(x.e.nm) + "</b><span>" + esc(x.e.j || "") + "</span><em>" + o1(x.o[0]) + "</em></div>").join("") + "</div>";
  }
  /* 確定したレース：3着までと、おもな払戻金 */
  function finHTML(race) {
    const P = race.result.pay || {};
    return '<div class="fin">' + race.result.rows.filter((x) => N.posNum(x.pos) <= 3).sort((a, b) => N.posNum(a.pos) - N.posNum(b.pos)).map((x) => '<div class="fr ' + posCls(x.pos) + '"><em>' + N.posNum(x.pos) + "</em>" + noChip(x.no, x.waku) + "<b>" + esc(x.nm) + "</b><span>" + esc(x.j) + "・" + esc(x.pop) + "人気</span></div>").join("") + "</div>" +
      '<div class="fpay">' + [["win", "単勝"], ["quin", "馬連"], ["tri", "3連単"]].map((k) => { const p = (P[k[0]] || [])[0]; return p ? "<span><small>" + k[1] + "</small><b>" + yen(p.y) + "</b><i>" + esc(p.c.join(k[0] === "tri" ? "→" : "-")) + "</i></span>" : ""; }).join("") + "</div>";
  }
  /* レースの大きなカード。small＝同じ週末に GⅠ があるときの GⅡ（少し小さく） */
  function heroHTML(r, small, used) {
    if (!r) return "";
    const t = now(), st = N.status(r, t), inf = D.info(r.nm), nm = inf.alias || r.nm;
    const race = r.rid ? N.peekRace(r.rid) : null;
    if (r.rid && !race) N.race(r.rid, r.st === "result").then(autoRender).catch(() => {});
    const fin = st === "final", res = fin && race && race.result;
    const tap = r.rid ? ' data-race="' + r.rid + '"' + (fin ? ' data-rt="result"' : "") : "";
    const buy = st === "sale" ? '<button class="btn pri buy-go" data-bet="' + r.rid + '">馬券を買う</button>' : prepOk(r, st) ? '<button class="btn pri" data-bet="' + r.rid + '">買い目を作っておく</button>' : "";
    const btns = !r.rid ? "" : fin ? '<button class="btn pri"' + tap + ">結果と払戻を見る</button>" : buy + '<button class="btn"' + tap + ">" + (buy ? "出馬表" : "出馬表・オッズ") + "</button>";
    const my = myTag(r.rid);
    return '<section class="hc ' + surfCls(r) + (r.gr ? " g2" : " g1") + (small ? " sml" : "") + " s-" + st + '">' +
      '<h2><button class="hc-ph"' + (tap || " disabled") + ">" + ph(r, st, 0, used) + '<span class="hc-t">' + gp(r) + statusChip(st) + "<em>" + esc(N.dateStr(r.date)) + " " + esc(r.post || "") + "</em></span>" +
      '<b class="hc-nm" style="--n:' + nm.length + '">' + esc(nm) + "</b>" +
      '<span class="hc-s">' + courseStr(r) + dirOf(race) + [r.cond, r.rule, race && race.heads ? race.heads + "頭" : "", race && race.prize ? "1着 " + prizeStr(race.prize) : ""].filter(Boolean).map((x) => "・" + esc(x)).join("") + "</span></button></h2>" +
      '<div class="hc-b">' + cdBlock(r, st) + (btns ? '<div class="hc-btns">' + btns + "</div>" : "") + (liveDay(r, st) ? liveBtn(r) : "") +
      (res ? finHTML(race) + videoBtns(r, race) : topPicks(r, race, small ? 3 : 5)) + (window.MD_AI ? window.MD_AI.pick(r, race, autoRender) : "") +
      (my ? '<button class="hc-my" data-a="tkRace" data-rid="' + r.rid + '">このレースの自分の馬券' + my + "<i>›</i></button>" : "") +
      (inf.tag ? '<p class="hc-tag">' + esc(inf.tag) + "</p>" : "") + "</div></section>";
  }
  /* ★★ 2026-10-21 ご指定「結果で実際のレースの動画にとべるように」：JRA 公式 YouTube のレース映像（自動取得が見つけたもの）
     ★★ 2026-10-26 ご指定「ネット競馬の動画に進むボタンを、そのレースの特集ページに進むに」→ netkeiba の「特集へ」と同じ special/index.html?race_id= */
  function videoBtns(r, race) {
    const yt = (race && race.video && race.video.yt) || r.yt, nar = N.isNar(r.rid), y = String(r.date || "").slice(0, 4);
    const find = (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
    const a = (href, cls, b, s) => '<a class="btn ' + cls + '" href="' + href + '" target="_blank" rel="noopener"><b>' + b + "</b><small>" + s + "</small></a>";
    return '<div class="vbtns">' + (nar
      ? a(find(y + "年 " + r.nm + " 東京シティ競馬"), "vid", "▶ レース映像をさがす", "YouTube") + a("https://nar.netkeiba.com/race/result.html?race_id=" + encodeURIComponent(r.rid), "vid2", "結果のページ", "netkeiba")
      : (yt ? a("https://www.youtube.com/watch?v=" + encodeURIComponent(yt), "vid", "▶ 実際のレース映像", "JRA公式 YouTube") : a(find(y + "年 " + (D.info(r.nm).alias || r.nm) + " " + N.gradeJa(r) + " JRA公式"), "vid", "▶ レース映像をさがす", "JRA公式 YouTube")) +
        a("https://race.netkeiba.com/special/index.html?race_id=" + encodeURIComponent(r.rid), "vid2", "レースの特集ページ", "netkeiba")) + "</div>";
  }
  /* 自分の馬券のまとめ（ホーム） */
  function myMini() {
    const s = B.load(), tk = Object.values(s.tk);
    if (!tk.length) return '<section class="card mini new"><h2>はじめての馬券</h2><p>実際の重賞レースに、XEVA で賭けられます。当たると<b>実際の払戻金</b>が、そのまま XEVA で戻ります。</p><div class="mini-b"><button class="btn" data-a="help">使い方を見る</button><button class="btn" data-a="helpTypes">馬券の種類</button></div></section>';
    const bet = B.netBet(s.st), hit = tk.filter((t) => t.st === "hit").sort((a, b) => (b.done || 0) - (a.done || 0))[0];
    return '<section class="card mini"><h2>自分の馬券<button data-tab="tickets">すべて見る ›</button></h2><div class="st3"><span><small>結果待ち</small><b>' + tk.filter((t) => t.st === "open" || t.st === "ready").length + "<i>枚</i></b></span><span><small>払い戻し</small><b>" + fmt(s.st.ret) + "</b></span><span><small>回収率</small><b>" + (bet ? Math.round(100 * s.st.ret / bet) : 0) + "<i>%</i></b></span></div>" +
      (hit ? '<p class="mini-hit">最近の的中　' + esc(D.shortName(hit.nm)) + " " + esc(B.TYPE[hit.type].nm) + " <b>" + fmt(hit.pay) + "</b> XEVA</p>" : "") + "</section>";
  }

  /* ══ 重賞カレンダー（GⅠ と GⅡ）══
     「これから」＝近い順・「結果」＝新しい順（年の切りかえは「結果」の中）。格は すべて／GⅠ／GⅡ */
  function rowHTML(r, md) {
    const t = now(), st = N.status(r, t), inf = D.info(r.nm), w = wdOf(r.date), p = String(r.date).split("-").map(Number);
    const fin = st === "final" && r.win, star = (r.fh || []).join("・");
    const right = r.arch && !fin ? '<span class="chip st-sched">準備中</span>'
      : st === "sale" ? '<span class="cr-buy" data-bet="' + r.rid + '"><small>発売中</small>買う</span>'
      : st === "final" ? '<i class="go">›</i>' : st === "sched" ? '<span class="cr-in">あと<b>' + daysTo(r) + "</b>日</span>" : statusChip(st);
    return '<button class="cr ' + surfCls(r) + " s-" + st + '"' + (r.rid && !(r.arch && !fin) ? ' data-race="' + r.rid + '"' + (st === "final" ? ' data-rt="result"' : "") : " disabled") + '><span class="cr-d w' + w + (md ? " md" : "") + '"><b>' + (md ? p[1] + "/" : "") + p[2] + "</b><small>" + N.WD[w] + "</small></span>" +
      '<span class="cr-m"><span class="cr-t">' + gp(r) + "<b>" + esc(inf.short || inf.alias || r.nm) + '</b></span><span class="cr-c"><i>' + esc(r.surf || "") + "</i>" + esc(r.place) + " " + esc(r.dist || "") + "m" + (r.rno && md ? "・" + r.rno + "R" : "") + (r.cond ? "・" + esc(r.cond) : "") + "</span>" +
      (star ? '<span class="cr-star">★ ' + esc(star) + "</span>" : "") +
      (fin ? '<span class="cr-w"><i>1着</i><b>' + esc(r.win.nm) + "</b></span>" + (r.pay ? '<span class="cr-p">' + (r.pay.win ? "単勝 <b>" + yen(r.pay.win) + "</b>" : "") + (r.pay.tri ? "　3連単 <b>" + yen(r.pay.tri) + "</b>" : "") + "</span>" : "") : "") +
      myTag(r.rid) + "</span>" + right + "</button>";
  }
  function yearsHTML() {
    const ys = ((U.idx && U.idx.arch) || []).filter((y) => y !== (U.idx && U.idx.year));
    if (!ys.length) return "";
    return '<div class="flt yrs">' + [0].concat(ys).map((y) => '<button class="' + ((U.year || 0) === y ? "on" : "") + '" data-yr="' + y + '">' + (y || (U.idx && U.idx.year) || "") + "年</button>").join("") + "</div>";
  }
  async function loadYear(y) {
    if (!y || U.arch[y]) return;
    try {
      const a = await N.archive(y), all = (a.races || []).concat(a.g2 || []);
      /* ★ 2026-12-31 東京大賞典（地方競馬）は、中央の過去の一覧には入っていない → 手元の一覧に残っている同じ年のものを足す（年が変わると消えていた） */
      ((U.idx && U.idx.old) || []).forEach((r) => { if (r.nar && r.rid && r.st === "result" && String(r.date).slice(0, 4) === String(y) && !all.some((x) => x.rid === r.rid)) all.push(Object.assign({}, r)); });
      all.forEach((r) => { r.arch = 1; });
      U.arch[y] = Object.assign({}, a, { races: all }); delete U.archErr[y];
    } catch (e) { U.archErr[y] = e.code === "nodata" ? "まだ " + y + " 年のデータがありません（少しずつ集めています）" : "通信できませんでした"; }
    if (U.tab !== "tickets") autoRender();
  }
  const seg = (attr, cur, L) => '<div class="bp-seg">' + L.map((x) => '<button data-' + attr + '="' + x[0] + '" class="' + (cur === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div>";
  const grFlt = (list) => (list.some((r) => r.gr) ? '<div class="flt">' + [["", "すべて"], ["G1", "G1"], ["G2", "G2"]].map((x) => '<button data-gr="' + x[0] + '" class="' + (x[0] ? "g " : "") + (U.gr === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div>" : "");
  const grOn = (list) => (list.some((r) => r.gr) ? U.gr : "");   /* GⅡ の記録がない年は、しぼりこみのボタンも出ない → しぼらない */
  const grOk = (g) => (r) => !g || N.grade(r) === g;
  /* ★★ 2026-12-31 ご指定「重賞カレンダーは別タブで独立」：前は「レース」のタブの下のほう（14レースまで）→ カレンダーのタブに全部の月を出す。
     上の「月」の並び（.mj・上に貼りつく）を押すと、その月へ動く。いま見ている月に色がつく（monSpy） */
  function calHTML() {
    if (!U.idx) return loadingHTML(U.err);
    const t = now(), idx = U.idx, y = U.year || idx.year;
    const isDone = (r) => r.st === "result" || !!r.arch || t - N.postAt(r) > 2 * 864e5;   /* 結果がなかなか届かないレースも、2日すぎたら「結果」のほうへ */
    const mode = U.year ? "done" : U.cal || (N.graded(idx).some((r) => !isDone(r)) ? "next" : "done");   /* はじめに出すほう：これからのレースが無い年末は「結果」 */
    if (mode === "done" && U.year) loadYear(U.year);
    const src = U.year ? (U.arch[U.year] ? U.arch[U.year].races : null) : N.graded(idx);
    let body;
    const ok = grOk(grOn(src || []));
    const all = (src || []).slice().sort((a, b) => N.postAt(a) - N.postAt(b));
    const set = mode === "done" ? all.filter(isDone).reverse() : all.filter((r) => !isDone(r));
    if (!src) body = U.archErr[U.year] ? '<div class="empty sm"><b>読めませんでした</b><p>' + esc(U.archErr[U.year]) + "</p></div>" : '<div class="empty sm"><div class="spin"></div><b>' + y + "年のレースを読みこんでいます…</b></div>";
    else {
      const by = [];
      set.filter(ok).forEach((r) => { const m = Number(String(r.date).slice(5, 7)); if (!by.length || by[by.length - 1].m !== m) by.push({ m: m, L: [] }); by[by.length - 1].L.push(r); });
      body = by.length ? (by.length > 2 ? '<nav class="mj" aria-label="月へうごく"><span>月</span>' + by.map((g, i) => '<button data-mj="' + g.m + '" class="' + (i ? "" : "on") + '" aria-label="' + g.m + '月へ">' + g.m + "</button>").join("") + "</nav>" : "") +
        '<div class="mons">' + by.map((g) => '<div class="mon" data-mon="' + g.m + '"><h3>' + g.m + "<small>月</small><em>" + g.L.length + 'レース</em></h3><div class="crs">' + g.L.map((r) => rowHTML(r)).join("") + "</div></div>").join("") + "</div>" :
        '<div class="empty sm"><b>' + (mode === "done" ? "まだ結果の出たレースはありません" : "今年のこれからのレースはありません") + "</b></div>";
    }
    return '<section class="cal"><div class="sec"><h2>重賞カレンダー</h2><small>' + esc(y) + "年" + (src ? "・全" + all.filter(ok).length + "レース" : "") + "</small></div>" +
      seg("cal", mode, [["next", "これから"], ["done", "結果"]]) + (mode === "done" ? yearsHTML() : "") + grFlt(src || []) + body + "</section>";
  }
  /* 「レース」のタブに出す、このあとの重賞（大きなカードの次から4つ）→ 全部はカレンダーのタブで */
  function nextHTML(heroes) {
    const t = now(), L = N.graded(U.idx).filter((r) => N.postAt(r) > t && !heroes.some((x) => x.nm === r.nm && x.date === r.date)).sort((a, b) => N.postAt(a) - N.postAt(b)).slice(0, 4);
    return '<section class="nx"><div class="sec"><h2>このあとの重賞</h2></div>' + (L.length ? '<div class="crs">' + L.map((r) => rowHTML(r, 1)).join("") + "</div>" : '<p class="lead">今年の重賞は、これで終わりです。</p>') +
      '<button class="btn wide" data-tab="cal">重賞カレンダーを見る</button></section>';
  }
  /* カレンダー：いま見ている月に色をつける */
  function monSpy() {
    const B2 = $$(".mj button"); if (!B2.length) return;
    /* 広い画面は2列なので、同じ段の月は両方に色をつける。いちばん下まで来たら、さいごの段 */
    const M = $$(".mon").map((e) => ({ m: e.dataset.mon, y: e.getBoundingClientRect().top })), y = $(".mj").getBoundingClientRect().bottom + 24;
    const end = window.scrollY > 40 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const at = end ? M[M.length - 1].y : M.reduce((v, x) => (x.y <= y ? Math.max(v, x.y) : v), M[0].y);
    B2.forEach((b) => b.classList.toggle("on", M.some((x) => x.m === b.dataset.mj && Math.abs(x.y - at) < 4)));
  }
  /* 次の GⅠ（大きなカードに GⅠ が無い週） */
  function nextG1HTML(heroes) {
    if (heroes.some((r) => !r.gr)) return "";
    const t = now(), r = ((U.idx && U.idx.races) || []).find((x) => N.postAt(x) > t); if (!r) return "";
    return '<button class="ng"' + (r.rid ? ' data-race="' + r.rid + '"' : ' data-a="toG1"') + ">" + gp(r) + "<span><small>つぎの G1</small><b>" + esc(D.info(r.nm).alias || r.nm) + "</b></span><em>" + esc(N.dateStr(r.date)) + "<small>あと " + daysTo(r) + "日</small></em></button>";
  }

  /* ══ ★★ 2026-11-30 ご指定「GⅠ レースの他に、レジューノワールが出場するレースも購入できるように」══
     注目馬（derby.py の follow.json）の出るレース。GⅠ と同じく出馬表・オッズ・実際の払戻金で買える。重賞に出るときは一言 */
  function followHTML() {
    const H = (U.idx && U.idx.followH) || [], fol = (U.idx && U.idx.follow) || [];
    if (!H.length && !fol.length) return "";
    const gr = N.graded(U.idx).filter((r) => r.fh && r.fh.length && r.st !== "result");
    const rows = gr.concat(fol.slice().sort((a, b) => N.postAt(b) - N.postAt(a)));
    return '<section class="follow"><div class="sec"><h2>注目馬のレース</h2></div>' +
      '<p class="lead">' + H.map((x) => "<b>" + esc(x.nm) + "</b>" + (x.note ? "（" + esc(x.note) + "）" : "")).join("・") + " の出るレースも、重賞と同じように買えます。</p>" +
      (rows.length ? '<div class="crs">' + rows.map((r) => rowHTML(r, 1)).join("") + "</div>" : '<p class="note">次に出るレースは、まだ決まっていません。出馬表が出しだい、ここに出ます。</p>') + "</section>";
  }
  /* いちばん上の知らせ：①確かめていない馬券 ②結果が出たレース（★★ 2026-10-26 ご指定＝結果発表から三日目まで） ③大きなカードに無い発売中のレース */
  function alertsHTML(all, heroes) {
    const t = now(), rdy = B.readyList(), h0 = heroes[0], inH = (r) => heroes.some((x) => x.rid && x.rid === r.rid);
    const bar = (cls, attr, b, s, go) => '<button class="al ' + cls + '"' + attr + "><span><b>" + b + "</b><small>" + s + "</small></span><em>" + go + "</em></button>";
    return (rdy.length ? bar("tk", ' data-tab="tickets"', "結果が出た馬券が " + rdy.length + " 枚あります", "1枚ずつ押して確認すると、払い戻されます", "確認する") : "") +
      all.filter((r) => r.st === "result" && r.rid && t < N.dayAt(r.date, 3) && !(h0 && h0.rid === r.rid)).sort((a, b) => N.postAt(b) - N.postAt(a)).slice(0, 2).map((r) =>
        bar("rs", ' data-race="' + r.rid + '" data-rt="result"', esc(D.shortName(r.nm)) + " の結果", r.win ? "1着 " + esc(r.win.nm) + (r.pay && r.pay.win ? "・単勝 " + yen(r.pay.win) + "円" : "") : "着順と払戻金", "見る")).join("") +
      all.filter((r) => N.status(r, t) === "sale" && !inH(r)).map((r) =>
        bar("sl", ' data-bet="' + r.rid + '"', esc(D.shortName(r.nm)) + " 発売中", "締切 " + esc(N.dtStr(N.closeAt(r))) + '・あと <i data-cd="' + N.closeAt(r) + '">' + N.left(N.closeAt(r) - t) + "</i>", "買う")).join("");
  }
  function footHTML() {
    const at = U.idx && U.idx.at;
    return '<footer class="foot">' + (at ? '<p class="foot-at">データの更新 ' + esc(N.dtStr(at)) + "（" + esc(agoStr(at)) + "）</p>" : "") +
      '<div class="foot-b"><button class="btn" data-a="help">使い方</button><button class="btn" data-a="helpTypes">馬券の種類</button></div>' +
      "<details" + (U.ftOpen ? " open" : "") + '><summary>データと払い戻しについて</summary><p>レースの情報は netkeiba の公開ページ（JRA・地方競馬の発表をもとにしたもの）から、自動で集めています。</p>' +
      "<p>馬券は XEVA（1 XEVA ＝ 1円）で買い、払い戻しは実際の払戻金どおりです。発売は" + D.SALE_TXT + " から、締切は発走の" + D.CLOSE_BEFORE / 60 + "分前（サーバーの時刻で判定）。結果と払い戻しは、この端末がデータを受け取りしだい行います（" + PAY_NOTE + "）。</p></details></footer>";
  }
  function homeHTML() {
    if (!U.idx) return loadingHTML(U.err);
    const races = N.graded(U.idx);
    if (!races.length) return loadingHTML("まだ今年のレースのデータがありません");
    const t = now(), all = N.allRaces(U.idx), hs = N.focusRaces(races, t), h0 = hs[0];
    const d = h0 ? daysTo(h0) : 0, st0 = h0 ? N.status(h0, t) : "", used = [];
    const ttl = !h0 ? "" : st0 === "final" ? "さいごの重賞" : hs.some((r) => N.status(r, t) === "sale") ? "発売中の重賞" : d <= 6 ? "今週の重賞" : "つぎの重賞";
    return '<div class="hm">' + alertsHTML(all, hs) +
      '<section class="now"><div class="sec"><h2>' + ttl + '</h2><span class="clk" title="サーバーの時刻（締切はこの時刻で判定）"><i class="clk-dot"></i><b data-clk>' + N.hms(t) + "</b></span></div>" +
      '<div class="hcs n' + Math.min(hs.length, 3) + '">' + hs.map((r) => heroHTML(r, !!r.gr && hs.some((x) => !x.gr), used)).join("") + "</div>" + nextG1HTML(hs) + "</section>" +
      '<div class="hm-c">' + nextHTML(hs) + '<div class="hm-s">' + myMini() + followHTML() + footHTML() + "</div></div></div>";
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
    const all = tkAll().sort((a, b) => (b.at || 0) - (a.at || 0));
    const rdy = all.filter((t) => t.st === "ready");
    if (!all.length) {
      const sale = U.idx ? N.allRaces(U.idx).filter((r) => N.status(r, now()) === "sale").sort((a, b) => N.postAt(a) - N.postAt(b)) : [];
      return '<section class="tk0"><i class="ph" style="background-image:url(img/paddock.webp);background-position:40% 60%"></i><div><h2>まだ馬券がありません</h2><p>買った馬券は、実際の馬券の形でここにならびます。<br>結果が出たら、1枚ずつ押して確認できます。</p></div></section>' +
        (sale.length ? '<div class="sec"><h2>いま買えるレース</h2></div><div class="crs">' + sale.map((r) => rowHTML(r, 1)).join("") + "</div>" : '<button class="btn wide" data-tab="home">レースを見る</button>') +
        '<div class="foot-b"><button class="btn" data-a="help">使い方</button><button class="btn" data-a="helpTypes">馬券の種類</button></div>';
    }
    let h = "";
    if (rdy.length) h += '<button class="al tk" data-a="rvAll"><span><b>結果が出た馬券が ' + rdy.length + " 枚あります</b><small>券を1枚ずつ押して確認。まとめて確認もできます</small></span><em>" + (rdy.length > 1 ? "まとめて確認" : "確認する") + "</em></button>";
    /* ★★ 2026-10-26（2回目）ご指定「結果の馬券一覧で MagiChemLex のような絞り込みと並び替え」
       → 「絞り込み」「並び替え」の2つのボタン。押すと下から選ぶ板（状態・レース・券種／並びの順）。条件の数をボタンに */
    if (U.tkr && !all.some((t) => t.rid === U.tkr)) U.tkr = "";
    const nf = (U.tkf !== "all" ? 1 : 0) + (U.tkr ? 1 : 0) + (U.tkt ? 1 : 0), list = tkSorted(tkFiltered(all));
    h += '<div class="sec"><h2>買った馬券</h2><small>' + (nf ? list.length + " / " : "") + all.length + "枚</small></div>" +
      '<div class="flt tk-tools"><button class="' + (nf ? "on" : "") + '" data-a="tkFilter">絞り込み' + (nf ? "<b>" + nf + "</b>" : "") + '</button><button class="' + (U.tks !== "new" ? "on" : "") + '" data-a="tkSort">' + esc(TK_SORT[U.tks] || "並び替え") + "</button>" +
      (rdy.length ? '<button class="rdy" data-a="tkReady">結果あり<b>' + rdy.length + "</b></button>" : "") + "</div>";
    needRaces(list.slice(0, 120));
    if (!list.length) h += '<div class="empty sm"><b>あてはまる馬券はありません</b><p><button class="btn" data-a="tkClear">条件をもどす</button></p></div>';
    /* ★ 2026-12-31 レースごとにまとめる（払戻・金額の順のときは、まとめずにならべる）。頭に、そのレースの枚数と収支 */
    else if (U.tks === "pay" || U.tks === "cost") h += '<div class="jts">' + list.slice(0, 120).map(ticketHTML).join("") + "</div>";
    else {
      const by = [], ix = {};
      list.slice(0, 120).forEach((t) => { if (ix[t.rid] == null) { ix[t.rid] = by.length; by.push({ t: t, L: [] }); } by[ix[t.rid]].L.push(t); });
      h += by.map((g) => {
        const r = raceOf(g.t.rid) || B.rowOf(g.t), s = tkSum(all.filter((t) => t.rid === g.t.rid)), st = N.status(r, now());
        return '<section class="tg"><button class="tg-h ' + surfCls(r) + '" data-race="' + esc(g.t.rid) + '" data-rt="' + (r && r.st === "result" ? "result" : "card") + '"><span class="tg-n">' + gp(r) + "<b>" + esc(D.shortName(g.t.nm)) + "</b><small>" + esc(N.dateStr(g.t.date)) + " " + esc(g.t.post || "") + "</small></span>" +
          '<span class="tg-s">' + s.n + "枚<i>支払い <b>" + fmt(s.cost) + "</b></i>" + (s.fin ? "<i>払い戻し <b>" + fmt(s.pay) + '</b></i><i class="' + (s.pl > 0 ? "plus" : s.pl < 0 ? "minus" : "") + '">収支 <b>' + plStr(s.pl) + "</b></i>" : "") + (st !== "final" ? statusChip(st) : "") + '</span><em class="go">›</em></button><div class="jts">' + g.L.map(ticketHTML).join("") + "</div></section>";
      }).join("");
    }
    if (list.length > 120) h += '<p class="note">新しいほうから120枚を出しています。ほかは「絞り込み」でレースをえらぶと見られます。</p>';
    h += '<p class="note">結果と払い戻しは、この端末が<b>結果のデータを受け取りしだい</b>行います。反映の<b>' + PAY_NOTE + "</b>（ふつうはレースの数分〜数十分後）。</p>";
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
    const s = B.load(), all = tkAll(), bet = B.netBet(s.st), pl = s.st.ret - bet;   /* II：買った額は返還をのぞいた bet − rf */
    const cnt = (f) => all.filter(f).length, best = s.st.best;
    const byType = {}; all.forEach((t) => { if (t.st === "open" || t.st === "ready") return; const k = t.type, o = byType[k] = byType[k] || { n: 0, hit: 0, bet: 0, ret: 0 }; o.n++; o.bet += B.paidOf(t); o.ret += t.pay || 0; if (t.st === "hit") o.hit++; });
    const tys = Object.keys(B.TYPE).filter((k) => byType[k]);
    const cell = (l, v, u) => "<span><small>" + l + "</small><b>" + v + (u ? "<i>" + u + "</i>" : "") + "</b></span>";
    const html = '<div class="mp-hd"><i class="ph" style="background-image:url(img/turf-eve.webp);background-position:60% 40%"></i><button class="sh-x" data-a="closeSheet" aria-label="閉じる">✕</button><small>マイページ・これまでの収支</small>' +
      "<b>" + plStr(pl) + "<i>XEVA</i></b><span>支払い " + fmt(bet) + "　払い戻し " + fmt(s.st.ret) + "</span></div>" +
      '<div class="sh-body mypg"><div class="st3">' + cell("回収率", bet ? Math.round(100 * s.st.ret / bet) : 0, "%") + cell("的中", s.st.hit + " / " + s.st.n, "枚") + cell("最高の払い戻し", best ? fmt(best.pay) : "–") +
        cell("結果待ち", cnt((t) => t.st === "open"), "枚") + cell("まだ確認していない", cnt((t) => t.st === "ready"), "枚") + cell("返還", cnt((t) => t.st === "refund" || t.st === "void"), "枚") + "</div>" +
      (best ? '<p class="mini-hit">最高の払い戻し　' + esc(D.shortName(best.nm || "")) + " " + esc((B.TYPE[best.type] || {}).nm || "") + " <b>" + fmt(best.pay) + "</b> XEVA</p>" : "") +
      raceRowsHTML(all) +
      (tys.length ? '<div class="sec"><h2>券種ごと</h2></div><div class="lst">' + tys.map((k) => { const o = byType[k], q = o.bet ? Math.round(100 * o.ret / o.bet) + "<i>%</i>" : "–"; return '<div class="lr"><span class="lr-n"><i class="ty" style="--c:' + tcol(k) + '">' + esc(B.TYPE[k].nm) + "</i><small>的中 " + o.hit + " / " + o.n + "枚</small></span><span class=\"lr-v\"><b>" + q + "</b><small>" + (o.bet ? fmt(o.bet) : "チケット") + " → " + fmt(o.ret) + "</small></span></div>"; }).join("") + "</div>" : "") +
      '<button class="btn wide" data-a="myTickets">買った馬券を見る</button></div>';
    openSheet(html, "mypg-pane");
  }
  /* ★★ 2026-11-02 マイページの「レースごと」：枚数・買った額・払戻・収支（押すとそのレースの馬券） */
  function raceRowsHTML(all) {
    const by = {};
    all.forEach((t) => { (by[t.rid] = by[t.rid] || { rid: t.rid, nm: t.nm, date: t.date || "", t: t, L: [] }).L.push(t); });
    const rows = Object.values(by).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!rows.length) return "";
    return '<div class="sec"><h2>レースごと</h2><small>押すと、そのレースの馬券</small></div><div class="lst">' +
      rows.map((o) => { const s = tkSum(o.L); return '<button class="lr" data-a="tkRace" data-rid="' + esc(o.rid) + '"><span class="lr-n"><b>' + esc(D.shortName(o.nm || "")) + "</b><small>" + esc(String(o.date).slice(0, 4)) + "年 " + esc(N.dateStr(o.date, false)) + "・" + s.n + "枚・支払い " + fmt(s.cost) + '</small></span><span class="lr-v ' + (s.fin ? (s.pl > 0 ? "plus" : s.pl < 0 ? "minus" : "") : "") + '">' + (s.fin ? "<b>" + plStr(s.pl) + "</b><small>払い戻し " + fmt(s.pay) + "</small>" : "") + (s.pend ? "<small>" + (o.L.some((t) => t.st === "ready") ? "未確認あり" : "結果待ち") + "</small>" : "") + '</span><i class="go">›</i></button>'; }).join("") + "</div>";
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
    /* レースごとに1行（前は「高松宮記念 単勝・高松宮記念 複勝・…」と同じ名前がならんでいた） */
    const by = {}; hits.forEach((t) => { const x = by[t.rid] = by[t.rid] || { nm: D.shortName(t.nm), L: [] }, n = B.TYPE[t.type].nm; if (x.L.indexOf(n) < 0) x.L.push(n); });
    const ln = Object.values(by), more = ln.length - 5;
    if (hits.length) winFx(sum, ln.slice(0, 5).map((x) => esc(x.nm) + " " + x.L.map(esc).join("・")).join("<br>") + (more > 0 ? "<br>ほか " + more + "レース" : "") + "<br>（" + got.length + "枚を確認・的中 " + hits.length + "枚）");
    else toast("🎫 " + got.length + "枚を確認しました（的中なし）");
  }

  /* ══════════ データのタブ（重賞の傾向）══════════
     年（今年・過去の年）と格でしぼって、確定したレースの全頭の着順から数える。読みこみは5つずつ同時に・とちゅうでも出す。
     今年の結果がまだ無いときは、前の年を出す（年のはじめに、まっ白にならないように） */
  const dMem = {};   /* 年 → { at, L:[{r, race}], n, ok, busy } */
  function dYear() {
    if (U.dy) return U.dy;
    const y = U.idx.year, has = N.graded(U.idx).some((r) => r.st === "result" && r.rid), ys = (U.idx.arch || []).filter((x) => x !== y);
    return has || !ys.length ? y : ys[0];
  }
  async function loadSeasonData(y) {
    const cur = y === U.idx.year;
    if (!cur && !U.arch[y]) { await loadYear(y); if (!U.arch[y]) { dMem[y] = { L: [], n: 0, ok: 0, err: U.archErr[y] || "読めませんでした" }; autoRender(); return; } }
    const races = (cur ? N.graded(U.idx) : U.arch[y].races).filter((r) => r.st === "result" && r.rid);
    const o = dMem[y] = { sig: races.map((r) => r.rid).join(), L: (dMem[y] || {}).L || [], n: races.length, ok: 0, busy: 1 }, out = [];
    let i = 0, last = 0;
    const run = async () => {
      while (i < races.length) {
        const r = races[i++];
        try { const x = await N.race(r.rid, true); if (x && x.result) out.push({ r: r, race: x }); } catch (e) {}
        o.ok++;
        if (Date.now() - last > 500) { last = Date.now(); if (out.length > o.L.length) o.L = out.slice(); if (U.tab === "data") autoRender(); }
      }
    };
    await Promise.all([run(), run(), run(), run(), run()]);
    o.L = out; o.busy = 0; if (U.tab === "data") autoRender();
  }
  /* 着度数の表：1行＝1つの組（人気・枠・騎手…）。棒＝3着までに入った割合（濃い所が1着・うすい所が2着と3着） */
  function rateRows(rows, note) {
    return '<div class="dt"><div class="dt-h"><span></span><span class="dt-k"><i></i>1着<i></i>2・3着</span><span>着度数</span><span>3着内</span></div>' +
      rows.map((x) => { const v = x.v, n = v[0] + v[1] + v[2] + v[3], p = n ? (v[0] + v[1] + v[2]) / n : 0, w = n ? v[0] / n : 0;
        return '<div class="dt-r" title="' + esc(x.t + "：1着 " + v[0] + "・2着 " + v[1] + "・3着 " + v[2] + "・4着から " + v[3] + "（勝率 " + Math.round(w * 100) + "%・3着内 " + Math.round(p * 100) + "%）") + '"><span class="dt-l">' + x.l + '</span><span class="dt-b"><i style="width:' + (w * 100).toFixed(1) + '%"></i><i style="width:' + ((p - w) * 100).toFixed(1) + '%"></i></span><span class="dt-n">' + v.join("-") + "</span><b>" + Math.round(p * 100) + "<small>%</small></b></div>"; }).join("") +
      (note ? '<p class="sm">' + note + "</p>" : "") + "</div>";
  }
  function dataHTML() {
    if (!U.idx) return loadingHTML(U.err);
    const y = dYear(), o = dMem[y], cur = y === U.idx.year;
    const sig = cur ? N.graded(U.idx).filter((r) => r.st === "result" && r.rid).map((r) => r.rid).join() : "";
    if (!o || (cur && !o.busy && o.sig !== sig)) setTimeout(() => loadSeasonData(y), 0);
    const ys = [U.idx.year].concat((U.idx.arch || []).filter((x) => x !== U.idx.year));
    const src = cur ? N.graded(U.idx) : (U.arch[y] || {}).races || [], g = grOn(src);
    let h = '<div class="sec"><h2>重賞のデータ</h2><small>確定したレースの着順から</small></div>' +
      '<div class="flt yrs">' + ys.map((x) => '<button data-dy="' + x + '" class="' + (x === y ? "on" : "") + '">' + x + "年</button>").join("") + "</div>" + grFlt(src);
    if (o && o.err) return h + '<div class="empty sm"><b>読めませんでした</b><p>' + esc(o.err) + "</p></div>";
    if (!o || (o.busy && !o.L.length)) return h + '<div class="empty"><div class="spin"></div><b>レースの結果を集めています…</b>' + (o && o.n ? '<p class="num">' + o.ok + " / " + o.n + "</p>" : "") + "</div>";
    if (o.busy) h += '<div class="prog"><i style="width:' + Math.round(100 * o.ok / Math.max(1, o.n)) + '%"></i><span>集めています ' + o.ok + " / " + o.n + " レース</span></div>";
    const L = o.L.filter((x) => grOk(g)(x.r)).sort((a, b) => N.postAt(b.r) - N.postAt(a.r));
    if (!L.length) return h + '<div class="empty"><b>まだ確定したレースがありません</b><p>レースの結果が出ると、ここに傾向が出ます。上の年をえらぶと、前の年を見られます。</p></div>' + footHTML();
    const res = L.map((x) => ({ r: x.r, race: x.race, rows: x.race.result.rows, P: x.race.result.pay || {}, w: x.race.result.rows.find((q) => N.posNum(q.pos) === 1) })).filter((x) => x.w);
    const put = (m, k, pos) => { const v = m[k] = m[k] || [0, 0, 0, 0]; v[pos <= 3 ? pos - 1 : 3]++; };
    const pop = {}, wk8 = {}, jk = {}, up = {};
    res.forEach((x) => {
      const run = x.rows.filter((q) => N.posNum(q.pos) < 99);
      const l3 = run.map((q) => parseFloat(q.l3)).filter((q) => q > 0).sort((a, b) => a - b);
      run.forEach((q) => {
        const p = N.posNum(q.pos), n = Number(q.pop) || 0, k = parseFloat(q.l3);
        if (n) put(pop, n >= 10 ? 10 : n, p);
        if (q.waku) put(wk8, q.waku, p);
        if (q.j) put(jk, q.j, p);
        if (k > 0) { const i = l3.indexOf(k) + 1; put(up, i >= 6 ? 6 : i, p); }
      });
    });
    const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0), med = (a) => { const b = a.slice().sort((p, q) => p - q), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2) : 0; };
    const win = res.map((x) => (x.P.win || [])[0]).filter(Boolean).map((p) => p.y), tri = res.map((x) => (x.P.tri || [])[0]).filter(Boolean).map((p) => p.y);
    const f = pop[1] || [0, 0, 0, 0], fn = f[0] + f[1] + f[2] + f[3], pc = (v) => (fn ? Math.round(100 * v / fn) : 0);
    h += '<div class="st3 four"><span><small>1番人気の勝率</small><b>' + pc(f[0]) + "<i>%</i></b></span><span><small>1番人気の3着内</small><b>" + pc(f[0] + f[1] + f[2]) + "<i>%</i></b></span><span><small>単勝の平均</small><b>" + yen(avg(win)) + "<i>円</i></b></span><span><small>3連単のまん中</small><b>" + yen(med(tri)) + "<i>円</i></b></span></div>" +
      '<p class="lead">' + y + "年の" + (g ? { G1: " GⅠ ", G2: " GⅡ " }[g] : "重賞 ") + "<b>" + res.length + "レース</b>から数えました。</p>";
    const rows = (m, ks, l, t) => ks.filter((k) => m[k]).map((k) => ({ l: l(k), t: t(k), v: m[k] }));
    const cd = (ttl, sub, b) => '<section class="card dc"><h2>' + ttl + (sub ? "<small>" + sub + "</small>" : "") + "</h2>" + b + "</section>";
    const jn = Object.keys(jk).sort((a, b) => jk[b][0] - jk[a][0] || jk[b][1] - jk[a][1] || jk[b][2] - jk[a][2] || jk[a][3] - jk[b][3]).slice(0, 10);
    h += '<div class="dcs">' +
      cd("人気", "何番人気が来ているか", rateRows(rows(pop, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], (k) => k + (k === 10 ? "〜" : "") + "<small>番人気</small>", (k) => k + (k === 10 ? "番人気から" : "番人気")))) +
      cd("枠", "どの枠が来ているか", rateRows(rows(wk8, [1, 2, 3, 4, 5, 6, 7, 8], (k) => wakuChip(k) + "<small>枠</small>", (k) => k + "枠"))) +
      cd("上がり3ハロン", "ゴール前600mの速さの順位", rateRows(rows(up, [1, 2, 3, 4, 5, 6], (k) => k + (k === 6 ? "〜" : "") + "<small>位</small>", (k) => "上がり " + k + (k === 6 ? "位から" : "位")), "上がりの速い馬が前に来ていれば、差しの決まりやすいレースが多かったということです。")) +
      cd("騎手", "勝った数の多い順", rateRows(jn.map((k) => ({ l: "<b>" + esc(k) + "</b>", t: k, v: jk[k] })))) +
      cd("3連単の高配当", "", '<div class="lst">' + res.map((x) => ({ x: x, p: (x.P.tri || [])[0] })).filter((q) => q.p).sort((a, b) => b.p.y - a.p.y).slice(0, 5).map((q, i) => '<button class="lr" data-race="' + q.x.r.rid + '" data-rt="result"><em class="lr-i">' + (i + 1) + '</em><span class="lr-n"><b>' + esc(D.shortName(q.x.r.nm)) + "</b><small>" + esc(q.p.c.join("→")) + "・" + esc(q.p.pop) + '番人気</small></span><span class="lr-v"><b>' + yen(q.p.y) + "<i>円</i></b></span></button>").join("") + "</div>") +
      "</div>" +
      cd("レースごとの表", "押すと結果", '<div class="tbl-wrap"><table class="tbl big"><thead><tr><th>レース</th><th>勝ち馬</th><th>人気</th><th>騎手</th><th>単勝</th><th>3連単</th><th>コース</th><th>馬場</th><th>タイム</th><th>上がり</th><th>ペース</th></tr></thead><tbody>' +
        res.map((x) => '<tr data-race="' + x.r.rid + '" data-rt="result"><th>' + gp(x.r) + "<b>" + esc(D.shortName(x.r.nm)) + "</b><small>" + esc(N.dateStr(x.r.date, false)) + "</small></th><td>" + noChip(x.w.no, x.w.waku) + "<b>" + esc(x.w.nm) + '</b></td><td class="num">' + esc(x.w.pop) + "</td><td>" + esc(x.w.j) + '</td><td class="num">' + (x.P.win ? yen(x.P.win[0].y) : "") + '</td><td class="num">' + (x.P.tri ? yen(x.P.tri[0].y) : "") + "</td><td>" + esc(x.r.surf + x.r.dist) + "</td><td>" + esc(N.going(x.race.going)) + '</td><td class="num">' + esc(x.w.time) + '</td><td class="num">' + esc(x.w.l3 || "") + "</td><td>" + esc(D.PACE_NM[x.race.result.pace] || x.race.result.pace || "") + "</td></tr>").join("") + "</tbody></table></div>");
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
    keep(window, m, () => { m.innerHTML = U.tab === "cal" ? calHTML() : U.tab === "tickets" ? ticketsHTML() : U.tab === "data" ? dataHTML() : homeHTML(); }, au === true);
    if (U.tab === "cal") monSpy();
    $$(".tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.getAttribute("data-tab") === U.tab));
    /* ★★ 2026-10-24 結果が出て、まだ確かめていない馬券の数を「馬券」タブに */
    const tb = $('.tabs [data-tab="tickets"]'); if (tb) { const n = B.readyList().length; let i = tb.querySelector("i.tb-n"); if (n) { if (!i) { i = document.createElement("i"); i.className = "tb-n"; tb.appendChild(i); } i.textContent = n; } else if (i) i.remove(); }
    paintHead();
    fitSoon(m);
  }

  /* ══════════ レースの画面 ══════════ */
  const RT = [["card", "出馬表"], ["ai", "予想"], ["past", "馬柱"], ["odds", "オッズ"], ["course", "コース"], ["result", "結果"]];   /* ★★ 2026-10-26 再現はご指定で外した */
  async function openRace(rid, tab) {
    const r = raceOf(rid); if (!r) return;
    U.rid = rid; U.rtab = tab && tab !== "replay" ? tab : (r.st === "result" ? "result" : "card"); U.race = N.peekRace(rid); U.ex = null;
    const el = $("#race"); el.hidden = false; el.scrollTop = 0; el.classList.remove("scr"); document.body.classList.add("noscroll");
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
    try { const ex = await N.odds(r.rid); if (U.rid === r.rid) { U.ex = ex; if (U.rtab === "odds" || U.rtab === "ai") autoRace(); } } catch (e) {}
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
    const t = now(), st = N.status(r, t), inf = D.info(r.nm), nm = inf.alias || r.nm;
    const tabs = RT.filter((x) => (x[0] !== "result" || r.st === "result") && !(r.arch && (x[0] === "past" || x[0] === "odds" || x[0] === "ai")));   /* ★★ 2026-11-02 過去のレースは馬柱・オッズ・予想なし */
    const f = [[r.place + (r.rno ? " " + r.rno + "R" : r.rid ? " " + Number(String(r.rid).slice(-2)) + "R" : ""), "競馬場"], [(r.surf || "") + (r.dist || "") + "m" + (race && race.dir ? " " + race.dir.replace(/\s*[A-D]$/, "") : ""), "コース"], [r.cond, "条件"], [r.rule, "斤量"], [race && race.heads ? race.heads + "頭" : "", "頭数"], [race && race.prize ? prizeStr(race.prize) : "", "1着賞金"], [race && race.weather, "天候"], [race && race.going ? N.going(race.going) : "", "馬場"]].filter((x) => x[0]);
    return '<header class="rc-hd ' + surfCls(r) + '"><button class="rc-back" data-a="closeRace" aria-label="もどる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>' +
      '<div class="rc-ttl">' + gp(r) + "<b>" + esc(D.shortName(r.nm)) + "</b></div>" + statusChip(st) + "</header>" +
      '<div class="rc-ph">' + ph(r, st, 70) + '<div class="rc-in"><b class="rc-nm" style="--n:' + nm.length + '">' + esc(nm) + '</b><p class="rc-dt">' + esc(N.dateStr(r.date)) + " <b>" + esc(r.post || "") + "</b> 発走</p>" +
      "<dl>" + f.map((x) => "<div><dt>" + x[1] + "</dt><dd>" + esc(x[0]) + "</dd></div>").join("") + "</dl></div></div>" +
      '<nav class="rc-tabs" aria-label="レースの中"><div>' + tabs.map((x) => '<button data-rt="' + x[0] + '" class="' + (U.rtab === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div></nav>";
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
    else if (U.rtab === "ai") body = window.MD_AI ? window.MD_AI.tab(r, race, U.ex, !/^(closed|run|wait|final)$/.test(st), autoRace) : "";   /* ★ 2026-12-31 XEVYNAR の予想（js/md-ai.js） */
    else if (U.rtab === "past") body = pastHTML(race);
    else if (U.rtab === "odds") body = oddsHTML(r, race);
    else if (U.rtab === "course") body = courseHTML(r, race);
    else if (U.rtab === "result") body = resultHTML(r, race);
    else body = cardHTML(r, race);
    const buy = st === "sale" ? '<button class="btn pri buy-go" data-bet="' + r.rid + '">馬券を買う</button>'
      : prepOk(r, st) ? '<button class="btn pri" data-bet="' + r.rid + '">買い目を作っておく</button>' : "";
    keep(el, el, () => { el.innerHTML = raceHead(r, race) + '<div class="rc-body">' + (U.rtab === "result" ? "" : cdBlock(r, st)) + (liveDay(r, st) ? liveBtn(r) : "") + body + "</div>" +
      (buy ? '<div class="rc-buy"><div><span>' + (st === "sale" ? '<small>締切まで</small><b data-cd="' + N.closeAt(r) + '">' + N.left(N.closeAt(r) - now()) + "</b>" : "<small>発売</small><b>" + esc(N.dtStr(N.nextSaleAt(r, now()) || N.saleAt(r))) + "</b>") + "</span>" + buy + "</div></div>" : ""); }, au === true);
    if (U.rtab === "course" && race) { const cv = $("#courseCv"); if (cv) requestAnimationFrame(() => RC.drawCourse(cv, Object.assign({}, r, race))); }
    fitSoon(el);   /* ★★ 2026-10-26 結果のタブの「このレースのあなたの馬券」も詰め字にする（前は測っていなかった） */
  }

  /* ── 出馬表 ── */
  function marksOf(rid) { const s = B.load(); return (s.mk && s.mk[rid]) || {}; }
  /* 馬番の札（地の色＝枠の色） */
  function nb(e) {
    const c = wk(e.waku);
    return '<span class="nb' + (e.no ? "" : " non") + '"' + (e.no ? ' style="background:' + c.bg + ";color:" + c.ink + (e.waku === 1 ? ";box-shadow:-1px 0 0 " + c.line + " inset" : "") + '"' : "") + "><b>" + (e.no || "–") + "</b>" + (e.waku ? "<small>" + e.waku + "枠</small>" : "") + "</span>";
  }
  const rsHTML = (runs) => (runs && runs.length ? '<i class="bp-rs">近走 ' + runs.slice(0, 5).map((x) => { const q = N.posNum(x.pos); return '<u class="' + (q <= 3 ? "p" + q : "") + '">' + (q === 99 ? "―" : q) + "</u>"; }).join("") + "</i>" : "");
  const silkHTML = (pf, big) => (pf && pf.oid ? '<img class="silk' + (big ? " big" : "") + '" src="' + esc(N.silk(pf.oid)) + '" alt="' + (big ? "勝負服" : "") + '" loading="lazy" data-b="' + esc(N.silk2(pf.oid)) + '" onerror="const b=this.dataset.b;this.dataset.b=\'\';if(b)this.src=b;else this.style.visibility=\'hidden\'">' : big ? "" : '<span class="silk none"></span>');
  function cardHTML(r, race) {
    let ents = N.runners(race);
    if (!ents.length) return '<div class="empty"><b>出走馬はまだ決まっていません</b><p>出走登録は1週間前の日曜、枠順は木曜ごろに決まります。</p></div>';
    const mk = marksOf(r.rid), drawn = ents.every((e) => e.cx || e.no), kind = race.odds && race.odds.kind, has = ents.some((e) => N.winOdds(race, e));
    if (U.csort === "pop" && has) ents = ents.slice().sort((a, b) => ((N.winOdds(race, a) || [0, 99])[1] || 99) - ((N.winOdds(race, b) || [0, 99])[1] || 99));
    return (has ? seg("cs", U.csort === "pop" ? "pop" : "no", [["no", drawn ? "馬番の順" : "登録の順"], ["pop", "人気の順"]]) : "") +
      '<p class="note2">' + (drawn ? "" : "<b>枠順の発表前</b>　登録馬 " + ents.length + "頭（多いときは抽選と除外があります）　") + (kind ? "単勝は" + esc(N.oddsKindNm[kind] || "") + (race.odds.at ? "・" + esc(String(race.odds.at).slice(5, 16).replace("-", "/")) + " 時点" : "") : "") + "</p>" +
      '<div class="ent"><div class="er h"><span>馬番</span><span>印</span><span class="er-s"></span><span class="er-nm">馬名</span><span class="er-sa">性齢・斤量</span><span class="er-j">騎手・厩舎</span><span class="er-bw">馬体重</span><span class="er-rs">近走</span><span class="er-o">単勝</span></div>' + ents.map((e) => {
        const hi = (race.horses || {})[e.hid] || {}, ped = hi.ped || [], o = N.winOdds(race, e), bw = e.bw || (e.res && e.res.bw) || "", m = mk[e.hid] || "";
        return '<div class="er' + (e.cx ? " cx" : "") + '">' + nb(e) +
          '<button class="er-mk' + (m ? " on" : "") + '" data-mk="' + esc(e.hid) + '" aria-label="' + esc(e.nm) + ' の印' + (m ? "：" + esc(m) : "") + '">' + (m ? esc(m) : "<i>印</i>") + "</button>" +
          '<span class="er-s">' + silkHTML(hi.prof) + "</span>" +
          '<button class="er-nm" data-horse="' + esc(e.hid) + '"><b>' + esc(e.nm) + (e.cx ? "<em>取消</em>" : "") + '</b><span class="er-a">' + esc([e.sa, e.kg ? e.kg + "kg" : "", e.j].filter(Boolean).join("・")) + "</span>" +
          (ped[0] ? '<span class="er-p">父 ' + esc(ped[0]) + (ped[4] ? "・母父 " + esc(ped[4]) : "") + "</span>" : "") + "</button>" +
          '<span class="er-sa"><b>' + esc(e.sa || "") + "</b><small>" + esc(e.kg || "") + "kg</small></span>" +
          '<span class="er-j"><b>' + esc(e.j || "") + "</b><small>" + esc((e.trb ? e.trb.slice(0, 1) + "・" : "") + (e.tr || "")) + "</small></span>" +
          '<span class="er-bw"><b>' + esc(bw.replace(/\(.*$/, "") || "–") + "</b><small>" + esc((bw.match(/\(.*\)/) || [""])[0]) + "</small></span>" +
          '<span class="er-rs">' + rsHTML(hi.runs) + "</span>" +
          '<span class="er-o">' + (o ? "<b>" + o1(o[0]) + '</b><small class="' + popCls(o[1]) + '">' + esc(o[1]) + "人気</small>" : "<b>–</b>") + "</span>" +
          '<button class="er-x" data-horse="' + esc(e.hid) + '" tabindex="-1">' + (ped[0] ? "<span>父 " + esc(ped[0]) + (ped[4] ? "・母父 " + esc(ped[4]) : "") + "</span>" : "") + "<span>" + rsHTML(hi.runs) + (bw ? "<small>馬体重 " + esc(bw) + "</small>" : "") + "</span></button></div>";
      }).join("") + "</div>" +
      '<p class="note">馬名を押すと、プロフィール・血統・近走が見られます。印（◎○▲△☆消）は自分用のメモです。押すたびに変わり、アカウントに保存されます。</p>';
  }
  /* ── 馬柱 ── */
  const GR_IN = /\((G[I]{1,3}|GⅠ|GⅡ|GⅢ|L|OP|[123]勝クラス|未勝利|新馬)\)/;
  const grIn = (s) => { const m = String(s || "").match(GR_IN); return m ? m[1].replace("GIII", "G3").replace("GII", "G2").replace("GI", "G1").replace("GⅢ", "G3").replace("GⅡ", "G2").replace("GⅠ", "G1").replace("クラス", "") : ""; };
  const grTag = (g) => (g ? '<i class="gt ' + ({ G1: "a", G2: "b", G3: "c" }[g] || "d") + '">' + esc(g) + "</i>" : "");
  const venueOf = (v) => String(v || "").replace(/^\d+/, "").replace(/\d+$/, "");
  function runHTML(x) {
    const q = N.posNum(x.pos);
    return '<div class="run ' + posCls(x.pos) + '"><div class="run-h"><b>' + esc(q === 99 ? x.pos || "―" : q) + (q === 99 ? "" : "<i>着</i>") + "</b><span>" + esc(String(x.date || "").slice(2).replace(/\//g, ".")) + " " + esc(venueOf(x.venue)) + "<small>" + esc(x.n || "") + "頭" + (x.pop ? "・" + esc(x.pop) + "人気" : "") + "</small></span></div>" +
      '<div class="run-n">' + grTag(grIn(x.race)) + "<b>" + esc(String(x.race || "").replace(/\(.*\)$/, "")) + "</b></div>" +
      '<div class="run-c">' + esc(x.dist || "") + "m " + esc(x.going || "") + (x.time ? "　<b>" + esc(x.time) + "</b>" : "") + (x.mg ? "<small>" + esc(x.mg) + "</small>" : "") + "</div>" +
      '<div class="run-c">' + (x.pass ? "通過 " + esc(x.pass) + "　" : "") + (x.l3 ? "上がり " + esc(x.l3) : "") + "</div>" +
      '<div class="run-c">' + esc(x.j || "") + " " + esc(x.kg || "") + "</div>" + (x.win ? '<div class="run-w">' + (q === 1 ? "2着 " : "1着 ") + esc(String(x.win).replace(/^\((.*)\)$/, "$1")) + "</div>" : "") + "</div>";
  }
  function pastHTML(race) {
    const ents = N.runners(race).filter((e) => !e.cx), hs = race.horses || {};
    if (!ents.length) return '<div class="empty"><b>出走馬はまだ決まっていません</b></div>';
    if (!Object.keys(hs).length) return '<div class="empty"><b>近走のデータはありません</b><p>近走は、確定する前のレースだけ集めています。</p></div>';
    return '<p class="note2">左から新しい順。横に動かすと、前のレースが見られます</p><div class="past">' + ents.map((e) => {
      const hi = hs[e.hid] || {}, runs = (hi.runs || []).slice(0, 5), o = N.winOdds(race, e);
      return '<section class="pr"><button class="pr-hd" data-horse="' + esc(e.hid) + '">' + nb(e) + "<span><b>" + esc(e.nm) + "</b><small>" + esc([e.sa, e.kg ? e.kg + "kg" : "", e.j].filter(Boolean).join("・")) + "</small></span>" + (o ? "<em>" + o1(o[0]) + '<small class="' + popCls(o[1]) + '">' + esc(o[1]) + "人気</small></em>" : "") + "</button>" +
        '<div class="pr-runs">' + (runs.length ? runs.map(runHTML).join("") : '<div class="run none">まだ走っていません</div>') + "</div></section>";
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
  const estNote = (E) => "単勝の" + (E && E.base === "yoso" ? "予想オッズ" : "オッズ") + "から計算した<b>めやす</b>です" + (E && E.at ? "（" + esc(String(E.at).slice(5, 16).replace("-", "/")) + " 時点）" : "");
  const atStr = (s) => (s ? "・" + esc(String(s).slice(5, 16).replace("-", "/")) + " 時点" : "");
  function oddsHTML(r, race) {
    const kind = race.odds && race.odds.kind, org = N.isNar(r.rid) ? "主催者" : "JRA";
    let h = '<div class="tys">' + OT.map((x) => '<button data-ot="' + x[0] + '" class="' + (U.otype === x[0] ? "on" : "") + '" style="--c:' + tcol(x[0]) + '">' + x[1] + "</button>").join("") + "</div>";
    if (r.st === "result") h += '<p class="note">確定したレースです。払戻金は「結果」に出ています。</p>';
    if (U.otype === "win") {
      if (!race.odds) return h + '<div class="empty sm"><b>オッズはまだありません</b></div>';
      /* ★★ 2026-10-27 複勝の本物が無いとき（発売の前）は試算（斜体・色をうすく）。下に注記 */
      const X = race.odds.place ? null : estFor(race);
      let estUsed = false;
      const ents = N.runners(race).filter((e) => !e.cx), od = (e) => N.winOdds(race, e) || [0, 99];
      if (U.csort === "pop") ents.sort((a, b) => od(a)[1] - od(b)[1]);
      h += seg("cs", U.csort === "pop" ? "pop" : "no", [["no", "馬番の順"], ["pop", "人気の順"]]) + '<p class="note2">' + esc(N.oddsKindNm[kind] || "") + atStr(race.odds.at) + "の値です</p>" +
        '<div class="ol"><div class="ol-r h"><span>馬</span><span></span><span>単勝</span><span>複勝</span></div>' +
        ents.map((e) => {
          const o = N.winOdds(race, e), p = N.placeOdds(race, e);
          let pc = p ? o1(p[0]) + "–" + o1(p[1]) : "–", est = "";
          if (!p && X && X.E && X.E.place) { const q = X.E.place[String(X.noOf[e.hid])]; if (q) { pc = q[0].toFixed(1) + "–" + q[1].toFixed(1); est = " est"; estUsed = true; } }
          return '<div class="ol-r"><span>' + (e.no ? noChip(e.no, e.waku) : '<b class="no dim">–</b>') + '</span><span class="ol-n"><b>' + esc(e.nm) + "</b><small>" + (o ? '<i class="' + popCls(o[1]) + '">' + esc(o[1]) + "人気</i>" : "") + esc(e.j || "") + '</small></span><span class="ol-w">' + (o ? o1(o[0]) : "–") + '</span><span class="ol-p' + est + '">' + pc + "</span></div>";
        }).join("") + "</div>";
      if (estUsed) h += '<p class="note">複勝の<i class="est">ななめの数字</i>は、' + estNote(X.E) + "。" + org + "の発売が始まると、本物のオッズに変わります。</p>";
      return h;
    }
    /* ★★ 2026-10-27 ご報告「単勝・複勝以外のオッズが表示されない」：本物（odds/<id>.json）が無い券種は、単勝オッズからの試算（B.est）を出す。
       枠順の発表前は仮の番号で計算し、組み合わせは<b>馬名</b>で見せる */
    const real = U.ex && U.ex[U.otype] ? U.ex : null;
    const X = real ? null : estFor(race);
    const src = real || (X && X.E && X.E[U.otype] ? X.E : null);
    if (!src) {
      if (U.otype === "waku" && X && X.pre) return h + '<div class="empty sm"><b>枠連のオッズは、枠順が出てから</b><p>枠順はふつう木曜の午後に決まります。</p></div>';
      return h + '<div class="empty sm"><b>' + esc(OT.find((x) => x[0] === U.otype)[1]) + " のオッズはまだありません</b><p>単勝のオッズが出ると、めやすをここに出します。</p></div>";
    }
    const T = B.TYPE[U.otype], rows = src[U.otype], pre = !real && X.pre;
    const ents = N.runners(real ? race : X.br), nm = {}; ents.forEach((e) => { nm[e.no] = e; });
    const chip = (n) => (T.frame ? wakuChip(n) : pre ? '<i class="pnm">' + esc(String((nm[n] || {}).nm || "?").slice(0, 7)) + "</i>" : noChip(n, (nm[n] || {}).waku));
    const ax = U.oaxis;
    h += '<div class="oaxis"><span>えらんだ' + (T.frame ? "枠" : "馬") + 'の組だけ</span><div><button data-oax="0" class="' + (!ax ? "on" : "") + '">全部</button>' + (T.frame ? [1, 2, 3, 4, 5, 6, 7, 8].filter((w) => ents.some((e) => e.waku === w)) : ents.filter((e) => !e.cx && e.no).map((e) => e.no)).map((n) => '<button data-oax="' + n + '" class="' + (ax === n ? "on" : "") + '">' + chip(n) + "</button>").join("") + "</div></div>";
    const L = rows.filter((x) => !ax || x.slice(0, T.n).indexOf(ax) >= 0).slice(0, ax ? 400 : 60);
    h += '<p class="note2">' + (real ? esc(N.oddsKindNm[src.kind] || "") + atStr(src.at) + "・" : "") + (ax ? "人気の順" : "人気の上から60組") + "</p>" +
      (real ? "" : '<p class="note">' + estNote(src) + "。" + org + "の発売が始まると、本物のオッズに変わります。</p>");
    h += '<div class="olist' + (real ? "" : " est") + (pre ? " pre" : "") + (T.n > 2 ? " st n3" : pre || U.otype === "wide" ? " st" : "") + '">' + L.map((x) => {
      const c = x.slice(0, T.n), o = U.otype === "wide" ? x[T.n].toFixed(1) + "–" + x[T.n + 1].toFixed(1) : x[T.n].toFixed(1), pop = x[x.length - 1], len = o.length - (U.otype === "wide" ? 4 : 0);
      return '<div class="oi"><span class="oi-c">' + c.map((n, i) => (i ? '<em>' + (T.ord ? "→" : "-") + "</em>" : "") + chip(n)).join("") + '</span><span class="oi-r"><b class="oi-o' + (len > 8 ? " ln2" : len > 6 ? " ln" : "") + '">' + esc(o) + '</b><small class="oi-p">' + esc(pop) + "人気</small></span></div>";
    }).join("") + "</div>";
    return h;
  }
  /* ── コース ── */
  function courseHTML(r, race) {
    const C = D.COURSES[r.place] || {}, tag = D.info(r.nm).tag;
    const lay = RC.layout(Object.assign({}, r, race)), f = (l, v) => "<span><small>" + l + "</small><b>" + v + "</b></span>";
    return '<section class="card"><canvas id="courseCv" class="course-cv"></canvas>' +
      '<div class="st3">' + f("コース", esc(r.surf + r.dist) + "<i>m</i>") + f("回り", (lay.left ? "左" : "右") + (lay.outer ? "・外" : "")) + f("直線", Math.round(lay.S) + "<i>m</i>") + f("1周", Math.round(lay.L) + "<i>m</i>") + f("高低差", esc(C.rise || "–") + "<i>m</i>") + f("競馬場", esc(r.place)) + "</div>" +
      (C.slope || C.note ? "<h3>" + esc(r.place) + "のコース</h3><p><b>" + esc(C.slope || "") + "</b></p><p>" + esc(C.note || "") + "</p>" : "") + (tag ? "<h3>このレース</h3><p>" + esc(tag) + "</p>" : "") +
      '<p class="sm">図は「1周の長さ・直線の長さ」から作っためやすです。</p></section>';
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
    return h + '<button class="btn res-more" data-a="resAll">' + (open ? "5着までにもどす" : "6着から後ろも見る（あと " + more + "頭）") + "</button>";
  }
  function resultHTML(r, race) {
    const res = race.result;
    if (!res) return '<div class="empty"><b>まだ確定していません</b></div>';
    const P = res.pay || {}, mine = myTicketsFor(r.rid);
    const li = (U.resAll[r.rid] ? res.rows : res.rows.slice(0, 5)).map((x) => {
      const q = N.posNum(x.pos), sub = [mgStr(x.mg), x.l3 ? "上がり " + x.l3 : ""].filter(Boolean).join("・");
      return '<div class="rr ' + posCls(x.pos) + '"><em>' + esc(q === 99 ? x.pos : q) + "</em>" + noChip(x.no, x.waku) + '<button class="rr-m" data-horse="' + esc(x.hid) + '"><b>' + esc(x.nm) + "</b><small>" + esc([x.sa, x.kg, x.j].filter(Boolean).join("・")) + '</small><small class="rr-x">' + (x.pass ? "通過 " + esc(x.pass) : "") + (x.bw ? "<i>　馬体重 " + esc(x.bw) + "</i>" : "") + "</small></button>" +
        '<span class="rr-t"><b>' + esc(x.time || "–") + "</b><small>" + esc(sub) + '</small></span><span class="rr-o"><b>' + esc(x.odds ? o1(x.odds) : "–") + '</b><small class="' + popCls(x.pop) + '">' + esc(x.pop ? x.pop + "人気" : "") + "</small></span></div>";
    }).join("");
    let h = videoBtns(r, race) + (mine.length ? '<section class="card my-r"><h2>このレースの自分の馬券</h2>' + sumHTML(tkSum(mine)) + '<div class="jts">' + mine.map(ticketHTML).join("") + "</div></section>" : "") +
      '<div class="sec"><h2>着順</h2><small>' + esc([race.weather ? "天候 " + race.weather : "", race.going ? "馬場 " + N.going(race.going) : ""].filter(Boolean).join("・")) + '</small></div><div class="rrs"><div class="rr h"><em>着</em><span></span><span class="rr-m">馬</span><span class="rr-t">タイム</span><span class="rr-o">単勝</span></div>' + li + "</div>" + resMoreHTML(r, race);
    h += '<div class="sec"><h2>払戻金</h2><small>100 XEVA あたり（実際の払戻金）</small></div><div class="pays">' + B.TYPES.map((T) => {
      const L = P[T.k]; if (!L) return "";
      return '<div class="pay"><i class="ty" style="--c:' + tcol(T.k) + '">' + T.nm + "</i><div>" + L.map((x) => '<div class="pay-r"><span class="pay-c">' + x.c.map((n, i) => (i ? "<em>" + (T.ord ? "→" : "-") + "</em>" : "") + (T.frame ? wakuChip(n) : noChip(n, (res.rows.find((y) => y.no === n) || {}).waku))).join("") + "</span><b>" + yen(x.y) + "</b><small>" + esc(x.pop || "–") + "人気</small></div>").join("") + "</div></div>";
    }).join("") + "</div>";
    if (res.laps && res.laps.rows && res.laps.rows.length) {
      const d = res.laps.d || [], cum = res.laps.rows[0] || [], sp = res.laps.rows[1] || [];
      h += '<section class="card"><h2>ラップ<small>' + esc(D.PACE_NM[res.pace] || "") + "・上の数字が区間、下が通過のタイム</small></h2>" + '<div class="laps">' + d.map((x, i) => "<div><small>" + esc(x) + "m</small><b>" + esc(sp[i] || "") + "</b><i>" + esc(cum[i] || "") + "</i></div>").join("") + "</div></section>";
    }
    if (res.corners && res.corners.some((c) => c.s)) h += '<section class="card"><h2>コーナーの通過順</h2>' + res.corners.filter((c) => c.s).map((c) => '<div class="corner"><b>' + c.k + "コーナー</b><span>" + esc(c.s) + "</span></div>").join("") + '<p class="sm">「,」は1〜2馬身、「-」は2〜5馬身、「=」は5馬身より大きい差。( ) の中はならんで走っていた馬（内側から）です。</p></section>';
    return h;
  }

  /* ══════════ 馬のくわしい情報（シート）══════════ */
  function openHorse(hid) {
    const race = U.race; if (!race) return;
    const e = N.runners(race).find((x) => x.hid === hid) || {}, o = N.winOdds(race, e);
    const hi = (race.horses || {})[hid] || {}, pf = hi.prof || {}, ped = hi.ped || [], runs = hi.runs || [];
    const row = (k, v) => (v ? "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>" : "");
    const h = '<div class="sh-hd hz">' + (e.no ? nb(e) : "") + silkHTML(pf, 1) + "<b>" + esc(e.nm || "") + "<small>" + esc([pf.title || e.sa, e.j ? "騎手 " + e.j : ""].filter(Boolean).join("・")) + "</small></b>" + (o ? "<em>" + o1(o[0]) + '<small class="' + popCls(o[1]) + '">' + esc(o[1]) + "人気</small></em>" : "") + '<button class="sh-x" data-a="closeSheet" aria-label="閉じる">✕</button></div><div class="sh-body">' +
      (runs.length ? '<div class="sec"><h2>近走</h2><small>左から新しい順</small></div><div class="pr-runs in">' + runs.map(runHTML).join("") + "</div>" : "") +
      (pf.rec || pf.prize || pf.best ? '<dl class="kv big">' + row("通算成績", pf.rec) + row("獲得賞金（中央）", pf.prize) + row("主な勝鞍", pf.best) + "</dl>" : "") +
      (ped.length >= 6 ? '<div class="sec"><h2>血統</h2></div><table class="ped"><tr><td rowspan="2" class="m">父<b>' + esc(ped[0]) + "</b></td><td><small>父の父</small>" + esc(ped[1]) + "</td></tr><tr><td><small>父の母</small>" + esc(ped[2]) + '</td></tr><tr><td rowspan="2" class="f">母<b>' + esc(ped[3]) + "</b></td><td><small>母の父</small>" + esc(ped[4]) + "</td></tr><tr><td><small>母の母</small>" + esc(ped[5]) + "</td></tr></table>" : "") +
      '<div class="sec"><h2>プロフィール</h2></div><dl class="kv">' + row("生年月日", pf.birth) + row("調教師", pf.trainer || e.tr) + row("馬主", pf.owner) + row("生産者", pf.breeder) + row("産地", pf.area) + row("馬体重", e.bw || (e.res && e.res.bw)) + "</dl>" +
      '<p class="note">データ：netkeiba。<a href="https://db.netkeiba.com/horse/' + esc(hid) + '/" target="_blank" rel="noopener">netkeiba でくわしく見る ↗</a></p></div>';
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
      if (changed) { autoRender(); if (U.rid) { const r = raceOf(U.rid); try { U.race = await N.race(U.rid, r && r.st === "result", true); } catch (e) {} autoRace(); } }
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
      const sig = N.allRaces(U.idx).map((r) => N.status(r, t)).join("");   /* ★ 2026-12-31 GⅡ と注目馬のレースも */
      if (sig !== U.lastSt) { const first = !U.lastSt; U.lastSt = sig; if (!first) { autoRender(); if (U.rid && U.rtab !== "replay") autoRace(); if (window.MD_BUY) auto("buy", window.MD_BUY.repaint); } }
    }
  }

  /* ══════════ 操作 ══════════ */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a],[data-tab],[data-race],[data-rt],[data-bet],[data-horse],[data-mk],[data-ot],[data-oax],[data-tkf],[data-tkr],[data-tkt],[data-tks],[data-tk],[data-rv],[data-yr],[data-cal],[data-gr],[data-mj],[data-dy],[data-cs],[data-ai]");
    if (!a) return;
    const d = a.dataset;
    /* ★★ 2026-10-24 馬券：券を押す＝くわしく（結果ありなら確認）／確認する／まとめて確認 */
    if (d.tk) { openTicket(d.tk); return; }
    if (d.rv) { revealOne(d.rv); return; }
    if (d.a === "rvAll") { revealAll(); return; }
    if (d.a === "mypage") { openMyPage(); return; }
    if (d.yr != null) { U.year = Number(d.yr) || 0; U.cal = "done"; render(); return; }
    if (d.cal) { U.cal = d.cal; U.year = 0; render(); return; }
    if (d.gr != null) { U.gr = d.gr; render(); return; }
    if (d.mj) { const e = $('.mon[data-mon="' + d.mj + '"]'); if (e) e.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); return; }
    if (d.dy) { U.dy = Number(d.dy); render(); return; }
    if (d.cs) { U.csort = d.cs; renderRace(); return; }
    if (d.ai) { window.MD_AI.toggle(U.rid, d.ai); renderRace(); return; }   /* 予想の理由 */
    if (d.a === "aiGo") { if (X2) X2.go("app/xevynar/keiba/" + d.rid + "/derby"); return; }
    if (d.a === "toG1") { U.tab = "cal"; U.cal = "next"; U.year = 0; U.gr = "G1"; try { sessionStorage.setItem(TAB_KEY, U.tab); } catch (e2) {} window.scrollTo(0, 0); render(); return; }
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
      if ((U.tab === "home" || U.tab === "cal") && !U.rid && !U.sheetOpen && window.MD_INTRO) { const r = raceOf(d.race); if (r) window.MD_INTRO.play(r, N.peekRace(d.race)); }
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
    if (d.a === "tkClear") { U.tkf = "all"; U.tkr = ""; U.tkt = ""; render(); if (U.sheetOpen) openTkFilter(); return; }
    if (d.a === "resAll") { U.resAll[U.rid] = !U.resAll[U.rid]; if (U.resAll[U.rid] && U.race && N.partial(U.race)) N.race(U.rid, true, true).then((x) => { U.race = x; renderRace(); }).catch(() => {}); renderRace(); return; }
    if (d.tkf) { U.tkf = d.tkf; render(); if (U.sheetOpen) openTkFilter(); return; }
    if (d.tkr != null) { U.tkr = d.tkr; render(); if (U.sheetOpen) openTkFilter(); return; }
    if (d.tkt != null) { U.tkt = d.tkt; render(); if (U.sheetOpen) openTkFilter(); return; }
    if (d.tks) { U.tks = d.tks; closeSheet(); render(); return; }
  });
  if (X2) X2.onWallet(paintHead);   /* お財布が変わったら上の XEVA を描きなおす（初代は xeva:change） */
  window.addEventListener("md:save", () => { if (U.tab === "tickets" || B.readyList().length) autoRender(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { loadIndex(true); settle(); } });

  /* レースの画面：絵の下まで動かしたら、上の帯に色とレース名を出す */
  $("#race").addEventListener("scroll", (e) => { e.currentTarget.classList.toggle("scr", e.currentTarget.scrollTop > 96); }, { passive: true });
  let spyT = 0; window.addEventListener("scroll", () => { if (U.tab === "cal" && !spyT) spyT = requestAnimationFrame(() => { spyT = 0; monSpy(); }); }, { passive: true });
  document.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches(".foot details")) U.ftOpen = e.target.open; }, true);   /* 描きなおしても閉じないように */

  /* ══════════ はじめ ══════════ */
  function boot() {
    setTimeout(() => { if (window.MD_INTRO && U.tab === "home") window.MD_INTRO.warm(U.idx && N.focusRaces(N.graded(U.idx), now())[0]); }, 1800);   /* ★ 2026-12-24 レース名の 3D の演出を、裏で用意しておく（いちばん上のレースの格のほう） */
    U.idx = N.peekIndex();
    render();
    B.clock.sync().then(paintHead);
    /* ★ 2026-12-24 ホームの大きなレースの飾りから：#/app/derby/<race_id> で、そのレースをひらく（まだ番号の無いレースは一覧のまま） */
    const want = X2 && X2.param && /^\d{12}$/.test(X2.param[0] || "") ? X2.param[0] : "";
    /* ★ 2026-12-31 うしろに /buy＝買う画面まで・/ai＝予想のタブ（XEVYNAR から） */
    const how = X2 && X2.param && X2.param[1];
    const jump = () => { const r = want && !U.jumped && raceOf(want); if (r) { U.jumped = 1; openRace(want, how === "ai" ? "ai" : r.st === "result" ? "result" : undefined); if (how === "buy" && N.status(r, now()) === "sale") openSlip(want); } };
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
