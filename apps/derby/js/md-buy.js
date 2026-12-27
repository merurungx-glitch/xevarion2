/* ============================================================
   MagiDerby — 馬券を買う画面（★★ 2026-12-22 ご指定「使いづらくわかりづらいので1から作り直して」）
   ------------------------------------------------------------
   ・前の画面（下から出るシートに、券種・買い方・1頭目の表・2頭目の表…・金額・追加・購入 が縦に並ぶ）をやめて、画面いっぱいの3段に：
       ① 券種 … 当て方の図と「いちばん人気の倍率」つきの大きな札。押すとすぐ②へ
       ② 馬   … 馬は<b>1つの表だけ</b>。人気・オッズ・近走を見ながら、右の欄（えらぶ／軸・相手／1着・2着・3着）に印を付ける。
                 並べ替え（人気・馬番・印）と、1頭ずつの「くわしく」。2頭以上の券種は「人気の組み合わせ」からも選べる
       ③ 金額 … 1点の金額・当たったときの目安・馬券チケット・ほかの買い目 → 確認 → 購入
     PC（幅 900 以上）は、左に①②・右に③をいつも並べる。
   ・買い方（ボックス・ながし・フォーメーション）は言葉をやさしく：えらぶだけ／軸をきめる／列ごとに。中身は md-bet の B.expand のまま。
   ・えらんだものは、この端末に残る（x2a.derby.draft）＝閉じても、発売の前に作っておいても消えない。
     ★ 2026-12-28 ご指摘「単勝に固定される？（② 馬 から始まる？）」：前は券種を押しただけでも残り、つぎに開くと②から始まっていた
       → 開くときは、いつも①券種から。馬まで選んであったときだけ、①の上に「前回のつづき」の札（S.hold）を出して、つづけるか消すかをえらべる。
     ★ 2026-12-28 ご指定「まちがえて閉じてしまったとき、途中のものは維持しても良いかも」：馬（組）を選んであって 15分以内に開きなおしたときは、
       閉じたときと同じ段（② か ③）から、そのまま続ける（上に「さっきの続きです」と「はじめから」＝S.cont）。15分をすぎたら、いままでどおり①と「前回のつづき」。
   ・枠順の発表前は仮の番号（N.betRace）で買う。発表されて番号が変わったら、残しておいた買い目は使えないので消して知らせる。
   ============================================================ */
(function () {
  "use strict";
  const D = window.MD_DATA, N = window.MD_NET, B = window.MD_BET, UI = window.MD_UI, X2 = window.X2;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString("ja-JP");
  const now = () => B.clock.now();
  const wide = matchMedia("(min-width: 900px)");
  const DRAFT = "x2a.derby.draft", SORT = "x2a.derby.sort";
  let S = null;

  /* 券種の色・図（1着・2着・3着の箱。f＝その着順・h＝どれか）・ひとこと */
  const TY = {
    win: { c: "#d23a2f", s: "1着になる馬", b: "f", lv: 2 },
    place: { c: "#2b6fd6", s: "3着までに入る馬", b: "hhh", lv: 1 },
    waku: { c: "#8a5a12", s: "1・2着の枠", b: "ff", j: "⇄", lv: 2 },
    quin: { c: "#12884a", s: "1・2着の2頭", b: "ff", j: "⇄", lv: 3 },
    wide: { c: "#6a3fd0", s: "3着までに入る2頭", b: "hhh", lv: 2 },
    exa: { c: "#e0700f", s: "1着と2着を順番どおり", b: "ff", j: "→", lv: 4 },
    trio: { c: "#0e8a9e", s: "1〜3着の3頭", b: "fff", j: "⇄", lv: 4 },
    tri: { c: "#c2185b", s: "1〜3着を順番どおり", b: "fff", j: "→", lv: 5 },
  };
  const col = (k) => (TY[k] || { c: "#0f5a35" }).c;
  const tag = (k, x) => '<i class="bp-tag" style="--tc:' + col(k) + '">' + esc(B.TYPE[k].nm) + (x ? "<small>" + esc(x) + "</small>" : "") + "</i>";
  const HOW = {
    one: { nm: "えらぶだけ", d: "えらんだ馬の、全部の組み合わせを買います" },
    nag: { nm: "軸をきめる", d: "軸の馬と、相手の馬の組み合わせを買います" },
    form: { nm: "列ごとに", d: "1頭目・2頭目…の候補を、列ごとにえらびます" },
  };
  const HOW_ORD = {
    form: { nm: "着順どおり", d: "1着・2着…の列に、来ると思う馬をえらびます（何頭でも）" },
    one: { nm: "ボックス", d: "えらんだ馬の、全部の順番を買います" },
    nag: { nm: "軸マルチ", d: "軸の馬が何着に来ても当たるように買います" },
  };
  const hows = (T) => (T.n === 1 ? {} : T.ord ? HOW_ORD : HOW);
  const howNm = (l) => ({ norm: "", box: "ボックス", nag: B.TYPE[l.type].ord ? "軸マルチ" : "ながし", form: "フォーメーション" }[l.mode] || "");

  /* ══════════ 馬 ══════════ */
  const T0 = () => (S.type ? B.TYPE[S.type] : null);
  const ents = () => N.runners(S.race).filter((e) => !e.cx && e.no);
  const byNo = (no) => ents().find((e) => e.no === no) || null;
  const nmOf = (no) => { const e = byNo(no); return e ? e.nm : "?"; };
  const chip = (no) => (S.race.pre ? "" : UI.noChip(no, (byNo(no) || {}).waku));   /* 枠順の発表前は番号が無い（馬名だけ） */
  const marks = () => { const s = B.load(); return (s.mk && s.mk[S.rid]) || {}; };
  const MK = { "◎": 0, "○": 1, "▲": 2, "△": 3, "☆": 4, "": 5, "消": 6 };
  const popOf = (e) => { const o = N.winOdds(S.race, e); return o ? Number(o[1]) || 99 : 99; };
  function sorted() {
    const L = ents().slice(), mk = marks();
    if (S.sort === "no" && !S.race.pre) return L.sort((a, b) => a.no - b.no);
    if (S.sort === "mark") return L.sort((a, b) => (MK[mk[a.hid] || ""] - MK[mk[b.hid] || ""]) || popOf(a) - popOf(b));
    return L.sort((a, b) => popOf(a) - popOf(b) || a.no - b.no);
  }
  const o1 = (v) => (v >= 1000 ? fmt(v) : Number(v).toFixed(1));
  const oStr = (o) => (Array.isArray(o) ? o1(o[0]) + "〜" + o1(o[1]) : o1(o));
  /* その券種の、人気の順の組み合わせ：[{ c, o, est, pop }]（本物が無ければ単勝からの試算） */
  function popRows(type) {
    const T = B.TYPE[type];
    if (T.n === 1) {
      return ents().map((e) => { const x = B.oddsAny(S.race, S.ex, type, [e.no]); return x ? { c: [e.no], o: x.o, est: x.est, k: Array.isArray(x.o) ? x.o[0] : x.o } : null; })
        .filter(Boolean).sort((a, b) => a.k - b.k).map((x, i) => { x.pop = i + 1; return x; });
    }
    const real = S.ex && S.ex[type] ? S.ex : null, E = real || B.est(S.race);
    if (!E || !E[type]) return [];
    return E[type].map((r) => ({ c: r.slice(0, T.n), o: type === "wide" ? [r[T.n], r[T.n + 1]] : r[T.n], est: !real, pop: r[r.length - 1] }));
  }

  /* ══════════ いまの買い目 → 券（lines） ══════════ */
  const norm1 = (T, c) => { const cols = [[], [], []]; c.forEach((x, i) => { cols[i] = [x]; }); return cols; };
  function linesNow() {
    const T = T0(); if (!T) return [];
    const ok = (cb) => cb.filter((c) => B.comboOk(S.race, S.type, c)).slice(0, D.MAX_COMBOS);
    if (S.view === "pop" && T.n > 1) return S.combos.map((k) => { const c = k.split(",").map(Number); return { type: S.type, mode: "norm", sel: { cols: norm1(T, c) }, cb: [c], u: S.u }; });
    const A = S.cols[0].slice();
    let mode = S.how, sel, cb;
    if (T.n === 1) { mode = "norm"; sel = { cols: [A, [], []] }; cb = B.expand(S.type, "norm", sel); }
    else if (S.how === "one") {
      if (T.frame && A.length === 1) { mode = "norm"; sel = { cols: norm1(T, [A[0], A[0]]) }; cb = [[A[0], A[0]]]; }
      else {
        cb = B.expand(S.type, "box", { pick: A });
        if (T.frame && !S.zoro) cb = cb.filter((c) => c[0] !== c[1]);
        if (!T.ord && cb.length === 1) { mode = "norm"; sel = { cols: norm1(T, cb[0]) }; } else { mode = "box"; sel = { pick: A }; }
      }
    } else if (S.how === "nag") {
      sel = { axis: A, part: S.cols[1].slice(), pos: T.ord ? "m" : "1" }; cb = B.expand(S.type, "nag", sel);
    } else {
      sel = { cols: S.cols.map((c) => c.slice()) }; cb = B.expand(S.type, "form", sel);
      if (cb.length === 1 && S.cols.slice(0, T.n).every((c) => c.length === 1)) mode = "norm";
    }
    cb = ok(cb);
    return cb.length ? [{ type: S.type, mode: mode, sel: sel, cb: cb, u: S.u }] : [];
  }
  const pts = (L) => L.reduce((a, l) => a + l.cb.length, 0);
  const cost = (L) => L.reduce((a, l) => a + l.cb.length * l.u, 0);
  const all = () => S.cart.concat(S.u >= D.UNIT ? linesNow() : []);
  /* 組のオッズの幅：{ lo, hi, est, n } */
  function range(L) {
    let lo = Infinity, hi = 0, est = false, n = 0;
    L.forEach((l) => l.cb.forEach((c) => { const x = B.oddsAny(S.race, S.ex, l.type, c); if (!x) return; n++; if (x.est) est = true; const a = Array.isArray(x.o) ? x.o : [x.o, x.o]; lo = Math.min(lo, a[0]); hi = Math.max(hi, a[1]); }));
    return n ? { lo: lo, hi: hi, est: est, n: n } : null;
  }
  const rangeStr = (r) => (r ? o1(r.lo) + (r.hi > r.lo ? "〜" + o1(r.hi) : "") + "倍" : "");
  const winStr = (r, u) => (r ? fmt(Math.floor(r.lo * u)) + (r.hi > r.lo ? "〜" + fmt(Math.floor(r.hi * u)) : "") + " XEVA" : "");
  /* あと何をえらべばよいか */
  function need() {
    const T = T0(); if (!T) return "券種をえらんでください";
    const w = T.frame ? "枠" : "頭";
    if (S.view === "pop" && T.n > 1) return S.combos.length ? "" : "組み合わせをえらんでください";
    if (linesNow().length) return "";
    const A = S.cols[0].length, Bn = S.cols[1].length;
    if (T.n === 1) return "馬をえらんでください";
    if (S.how === "one") return T.frame && A === 1 ? "この枠は1頭だけなので、もう1つえらんでください" : "あと " + (T.n - A) + w + "えらんでください";
    if (S.how === "nag") return !A ? "軸をえらんでください" : "相手をあと " + Math.max(1, T.n - Math.min(A, T.n - 1) - Bn) + w + "えらんでください";
    const i = S.cols.slice(0, T.n).findIndex((c) => !c.length);
    return i >= 0 ? colNm(T)[i] + "をえらんでください" : "ちがう" + (T.frame ? "枠" : "馬") + "もえらんでください";
  }
  const colNm = (T) => (S.how === "one" || T.n === 1 ? ["えらぶ"] : S.how === "nag" ? ["軸", "相手"] : T.ord ? ["1着", "2着", "3着"].slice(0, T.n) : [1, 2, 3].slice(0, T.n).map((x) => (T.frame ? x + "つ目" : x + "頭目")));

  /* ══════════ 残しておく（この端末） ══════════ */
  const SEL = ["type", "how", "cols", "view", "combos", "u", "zoro"];
  const hasSel = (x) => !!(x && B.TYPE[x.type] && ((x.cols || []).some((c) => c.length) || (x.combos || []).length));   /* 馬（組）を1つでも選んでいるか */
  const selOf = (x) => { const o = {}; SEL.forEach((k) => { if (x[k] != null) o[k] = x[k]; }); return o; };
  const sig = (race) => (race.pre ? "p" : "d") + ":" + N.runners(race).filter((e) => !e.cx && e.no).map((e) => e.no + "." + e.hid).join(",");
  function save() {
    if (!S) return;
    const m = drafts(); delete m[S.rid];
    const own = hasSel(S), x = own ? S : S.hold, t = Date.now();
    if (x || S.cart.length) m[S.rid] = Object.assign({ at: t, t: x && !own ? S.holdT || 0 : t, step: S.step, sig: sig(S.race), cart: S.cart }, x ? selOf(x) : {});   /* t＝さいごに、えらんだ画面を開いていた時刻 */
    Object.keys(m).sort((a, b) => m[b].at - m[a].at).slice(4).forEach((k) => { delete m[k]; });   /* 新しい4レースぶんまで */
    try { if (Object.keys(m).length) localStorage.setItem(DRAFT, JSON.stringify(m)); else localStorage.removeItem(DRAFT); } catch (e) {}
  }
  function drafts() { try { return JSON.parse(localStorage.getItem(DRAFT) || "{}") || {}; } catch (e) { return {}; } }
  function restore() {
    const d = drafts()[S.rid];
    if (!d) return;
    if (d.sig !== sig(S.race)) { if ((d.cart || []).length || hasSel(d)) UI.toast("出走馬や枠順が変わったので、作りかけの買い目を消しました"); return; }
    if (Array.isArray(d.cart)) S.cart = d.cart;
    const soon = Date.now() - (d.t || 0) < SOON, sel = hasSel(d);
    if (soon && (sel || S.cart.length)) { if (sel) Object.assign(S, selOf(d)); S.step = d.step === 3 ? 3 : sel ? 2 : 1; S.cont = sel || S.step === 3; }   /* さっき閉じたばかり＝同じ所から */
    else if (sel) { S.hold = selOf(d); S.holdT = d.t || 0; }
  }
  const SOON = 15 * 60000;
  /* 前回のつづき（①の上の札）：券種・えらんだ馬・点数 */
  function holdHTML() {
    const x = S.hold; if (!x) return "";
    const T = B.TYPE[x.type], mine = selOf(S);
    Object.assign(S, x);
    const n = pts(linesNow());
    Object.assign(S, { type: null }, mine);
    const nos = Array.from(new Set([].concat.apply([], x.view === "pop" ? x.combos.map((k) => k.split(",").map(Number)) : x.cols)));
    return '<div class="bp-hold" style="--tc:' + col(x.type) + '"><small>前回のつづきがあります</small><p>' + tag(x.type) + "<span>" + nos.slice(0, 5).map((no) => (T.frame ? UI.wakuChip(no) : chip(no) + "<u>" + esc(nmOf(no)) + "</u>")).join("") + (nos.length > 5 ? "<s>ほか " + (nos.length - 5) + "</s>" : "") + "</span><b>" + (n ? n + "点" : "えらびかけ") + '</b></p><nav><button data-b="drop">消す</button><button data-b="resume">つづきから ›</button></nav></div>';
  }

  /* ══════════ 開く・閉じる ══════════ */
  async function open(rid) {
    const r = UI.raceOf(rid); if (!r) return;
    let race = UI.U.rid === rid && UI.U.race ? UI.U.race : N.peekRace(rid);
    if (!race || r.st !== "result") { try { race = await N.race(rid, false, true); } catch (e) {} }
    if (!race) { UI.toast("出馬表を読めませんでした", "err"); return; }
    if (!(race.entries || []).some((e) => !e.cx)) { UI.toast("出走馬はまだ決まっていません"); return; }
    B.fixAll(rid, race);
    race = N.betRace(race);
    let sort = "pop"; try { sort = localStorage.getItem(SORT) || "pop"; } catch (e) {}
    S = { rid: rid, race: race, ex: UI.U.rid === rid && !race.pre ? UI.U.ex : null, type: null, how: "one", cols: [[], [], []], view: "horse", combos: [], hf: 0, sort: sort, det: {}, zoro: false, u: 0, cart: [], step: 1, hold: null, holdT: 0, cont: false, dtk: null, more: 40, busy: false };
    restore();
    UI.openSheet('<div class="bp" id="bp"><header class="bp-hd" id="bpHd"></header><nav class="bp-st" id="bpSt" aria-label="買う手順"></nav><div class="bp-ct" id="bpRs" hidden><span>さっきの続きです</span><button data-b="fresh">はじめから</button></div><div class="bp-main"><div class="bp-l" id="bpL"><section id="bp1"></section><section id="bp2"></section></div><div class="bp-r" id="bpR"><section id="bp3"></section></div></div><footer class="bp-ft" id="bpFt"></footer><div class="bp-cf" id="bpCf" hidden></div></div>', "buy");
    $("#bp").addEventListener("click", onClick);
    paint();
    if (!race.pre) N.odds(rid).then((ex) => { if (S && S.rid === rid) { S.ex = ex; UI.auto("buy", repaint); } }).catch(() => {});
  }
  function closed() {
    if (!S) return;
    save();
    if (hasSel(S) || S.cart.length) UI.toast("えらんだ馬券は残してあります。開きなおすと、続きから買えます");
    S = null;
  }
  /* 端末の「もどる」：確認 → ③ → ② → ① の順にもどる。もどれたら true */
  function back() {
    if (!S) return false;
    const cf = $("#bpCf");
    if (cf && !cf.hidden) { if (S.busy) return true; cf.hidden = true; cf.innerHTML = ""; return true; }
    if (!wide.matches && S.step > 1) { go(S.step - 1); return true; }
    return false;
  }
  /* 段をうつる。スマホは1段ずつの画面なので上から。★ 2026-12-22 PC・iPad 横（ぜんぶ並ぶ）では、かってに上へ飛ばさない（上の段の札を押したときだけ、その段へ） */
  function go(n, jump) {
    S.step = n; const l = $("#bpL"), r = $("#bpR"); paint();
    if (!wide.matches) { if (l) l.scrollTop = 0; if (r) r.scrollTop = 0; }
    else if (jump && n < 3 && l) l.scrollTo({ top: n === 1 ? 0 : l.scrollTop + $("#bp2").getBoundingClientRect().top - l.getBoundingClientRect().top - 6, behavior: "smooth" });
  }

  /* ══════════ 描く ══════════ */
  function paint(au) {
    const box = $("#bp"); if (!S || !box) return;
    const r = UI.raceOf(S.rid), t = now(), st = N.status(r, t), T = T0();
    if (!T && !S.cart.length) S.step = 1; else if (!T && S.step === 2) S.step = 1;
    box.dataset.step = S.step;
    $("#bpRs").hidden = !S.cont;
    box.style.setProperty("--tc", T ? col(S.type) : "#0f5a35");
    $("#bpHd").innerHTML = '<button class="bp-x" data-b="close" aria-label="とじる">✕</button><div class="bp-rn"><b>' + esc(D.shortName(r.nm)) + "</b><small>" + esc(N.dateStr(r.date)) + " " + esc(r.post) + " 発走・" + esc(r.place) + " " + esc((r.surf || "") + (r.dist || "")) + "m・" + ents().length + "頭</small></div>" +
      '<div class="bp-cd">' + (st === "sale" ? "<small>締切まで</small><b data-cd=\"" + N.closeAt(r) + '">' + N.left(N.closeAt(r) - t) + "</b>" : st === "pre" || st === "entry" || st === "gap" ? "<small>発売まで</small><b data-cd=\"" + (N.nextSaleAt(r, t) || N.saleAt(r)) + '">' + N.left((N.nextSaleAt(r, t) || N.saleAt(r)) - t) + "</b>" : "<b>発売終了</b>") + "</div>";
    const L = linesNow(), n = pts(L);
    const step = (i, nm, v, on) => '<button data-b="step" data-n="' + i + '" class="' + (S.step === i ? "on" : "") + (v ? " ok" : "") + '"' + (on ? "" : " disabled") + "><em>" + i + "</em><span><small>" + nm + "</small><b>" + (v || "―") + "</b></span></button>";
    $("#bpSt").innerHTML = step(1, "券種", T ? esc(T.nm) : "", true) + step(2, T && T.frame ? "枠" : "馬", n ? n + "点" : "", !!T) + step(3, "金額・購入", S.cart.length ? S.cart.length + "件" + (n && S.u ? "＋" + fmt(cost(L)) : "") : n && S.u ? fmt(cost(L)) : "", !!(n || S.cart.length));
    const lp = $("#bpL"), rp = $("#bpR");
    UI.keep(lp, lp, () => { paint1(T); paint2(T, L); }, au === true); UI.keep(rp, rp, () => paint3(T, L, r, st), au === true); paintFt(T, L, r, st);
    save();
  }

  /* ── ① 券種 ── */
  function paint1(T) {
    const g = [["1頭をえらぶ", 1], ["2頭をえらぶ", 2], ["3頭をえらぶ", 3]];
    const dia = (x) => { const y = TY[x.k]; return '<span class="bp-dia">' + y.b.split("").map((c, i) => (i && y.j ? "<s>" + y.j + "</s>" : "") + '<i class="' + c + '">' + (c === "h" ? (i ? "" : "どれか") : i + 1) + "</i>").join("") + "</span>"; };
    $("#bp1").innerHTML = holdHTML() + '<h3 class="bp-h">券種をえらぶ<button data-b="types">？ くわしく</button></h3>' + g.map((q) => '<div class="bp-tg"><h4>' + q[0] + '</h4><div class="bp-ts">' + B.TYPES.filter((x) => x.n === q[1]).map((x) => {
      const off = S.race.pre && x.frame, top = off ? null : popRows(x.k)[0];
      return '<button data-b="type" data-k="' + x.k + '" class="' + (S.type === x.k ? "on" : "") + '" style="--c:' + col(x.k) + '"' + (off ? " disabled" : "") + "><b>" + x.nm + "</b>" + dia(x) + "<span>" + TY[x.k].s + "</span>" +
        "<small>" + (off ? "枠順が出てから買えます" : top ? "いちばん人気で " + oStr(top.o) + "倍" : "オッズはまだありません") + "</small></button>";
    }).join("") + "</div></div>").join("") + (S.race.pre ? '<p class="bp-note">🕘 <b>枠順の発表前</b>です。馬名で買えます（馬番は、発表されしだい券に入ります）。発表までに出走しなくなった馬をふくむ組は返還します。</p>' : "");
  }

  /* ── ② 馬 ── */
  function paint2(T, L) {
    const el = $("#bp2"); if (!T) { el.innerHTML = '<p class="bp-empty">券種をえらぶと、ここに馬の一覧が出ます</p>'; return; }
    const H = hows(T), hk = Object.keys(H);
    let h = '<h3 class="bp-h">' + tag(S.type) + (T.frame ? "枠" : "馬") + "をえらぶ</h3>";
    if (T.n > 1) h += '<div class="bp-seg v"><button data-b="view" data-v="horse" class="' + (S.view === "horse" ? "on" : "") + '">' + (T.frame ? "枠" : "馬") + 'からえらぶ</button><button data-b="view" data-v="pop" class="' + (S.view === "pop" ? "on" : "") + '">人気の組み合わせ</button></div>';
    if (S.view === "pop" && T.n > 1) { el.innerHTML = h + popHTML(T); return; }
    if (hk.length) h += '<div class="bp-seg">' + hk.map((k) => '<button data-b="how" data-v="' + k + '" class="' + (S.how === k ? "on" : "") + '">' + H[k].nm + "</button>").join("") + '</div><p class="bp-hd2">' + H[S.how].d + "</p>";
    if (T.frame) { el.innerHTML = h + frameHTML(T); return; }
    const mk = marks(), cn = colNm(T), hasMk = Object.keys(mk).length > 0;
    const so = [["pop", "人気順"], ["no", "馬番順"], ["mark", "印順"]].filter((x) => (x[0] !== "no" || !S.race.pre) && (x[0] !== "mark" || hasMk)), cur = so.find((x) => x[0] === S.sort) || so[0];
    if (so.length > 1) h += '<div class="bp-tools"><span>並べ替え</span>' + so.map((x) => '<button data-b="sort" data-v="' + x[0] + '" class="' + (x === cur ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div>";
    const place = S.type === "place", pr = place ? popRows("place") : null;
    const kind = S.race.odds && S.race.odds.kind;
    h += '<div class="bp-tbl c' + cn.length + '"><div class="bp-r0"><span>馬<small>' + cur[1] + "</small></span><span>" + (place ? "複勝" : "単勝") + "</span>" + cn.map((x) => "<b>" + x + "</b>").join("") + "</div>";
    h += sorted().map((e) => {
      const o = N.winOdds(S.race, e), p = place ? pr.find((x) => x.c[0] === e.no) : null, on = S.cols.map((c) => c.indexOf(e.no) >= 0);
      const hi = (S.race.horses || {})[e.hid] || {}, runs = (hi.runs || []).slice(0, 5), m = mk[e.hid] || "";
      const pop = o ? Number(o[1]) || 0 : 0;
      return '<div class="bp-rw' + (on.slice(0, cn.length).some(Boolean) ? " on" : "") + (S.det[e.hid] ? " op" : "") + '">' +
        '<button class="bp-nm" data-b="' + (cn.length === 1 ? "pick" : "det") + '" data-c="0" data-n="' + e.no + '" data-h="' + esc(e.hid) + '">' + chip(e.no) + "<span><b>" + (m ? "<em>" + esc(m) + "</em>" : "") + esc(e.nm) + "</b><small>" + esc([e.sa, e.kg, e.j].filter(Boolean).join("・")) + "</small>" +
          (runs.length ? '<i class="bp-rs">近走 ' + runs.map((x) => { const q = N.posNum(x.pos); return '<u class="' + (q <= 3 ? "p" + q : "") + '">' + (q === 99 ? "―" : q) + "</u>"; }).join("") + "</i>" : "") + "</span></button>" +
        '<span class="bp-od"><b>' + (place ? (p ? oStr(p.o).replace("〜", "<br>〜") : "–") : o ? o1(o[0]) : "–") + "</b>" + (pop ? '<small class="' + (pop <= 3 ? "p" + pop : "") + '">' + pop + "人気</small>" : "") + '<button data-b="det" data-h="' + esc(e.hid) + '" aria-label="' + esc(e.nm) + ' をくわしく">' + (S.det[e.hid] ? "とじる" : "くわしく") + "</button></span>" +
        cn.map((x, i) => '<button class="bp-ck' + (on[i] ? " on" : "") + '" data-b="pick" data-c="' + i + '" data-n="' + e.no + '" aria-pressed="' + on[i] + '" aria-label="' + esc(e.nm) + " を" + x + 'に"><i></i></button>').join("") +
        (S.det[e.hid] ? detHTML(e, hi, o) : "") + "</div>";
    }).join("") + "</div>";
    h += '<p class="bp-sm">' + (kind ? esc(N.oddsKindNm[kind] || "オッズ") + (S.race.odds.at ? "（" + esc(String(S.race.odds.at).slice(5, 16)) + " 時点）" : "") + "。" : "オッズはまだ出ていません。") + (kind === "yoso" ? (N.isNar(S.rid) ? "主催者の" : "JRA の") + "発売が始まると、本物のオッズに切りかわります。" : "") + "払い戻しは、確定した実際の払戻金どおりです。</p>";
    el.innerHTML = h;
  }
  /* 1頭のくわしい情報 */
  function detHTML(e, hi, o) {
    const pf = hi.prof || {}, ped = hi.ped || [], runs = (hi.runs || []).slice(0, 5);
    const pl = B.oddsAny(S.race, S.ex, "place", [e.no]);
    const kv = (k, v) => (v ? "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>" : "");
    return '<div class="bp-det"><dl>' + kv("単勝", o ? o1(o[0]) + "倍（" + o[1] + "人気）" : "") + kv("複勝", pl ? oStr(pl.o) + "倍" + (pl.est ? "（予想）" : "") : "") + kv("成績", (pf.rec || "").replace(/\s*\[.*$/, "")) + kv("獲得賞金", pf.prize) + kv("調教師", (e.trb ? e.trb + "・" : "") + (e.tr || "")) + kv("馬体重", e.bw) + kv("父", ped[0]) + kv("母の父", ped[4]) + "</dl>" +
      (runs.length ? '<div class="bp-run">' + runs.map((x) => { const q = N.posNum(x.pos); return '<div><b class="' + (q <= 3 ? "p" + q : "") + '">' + (q === 99 ? "―" : q + "着") + "</b><span><b>" + esc(String(x.race || "")) + "</b><small>" + esc([String(x.date || "").slice(2), String(x.venue || "").replace(/\d+/g, ""), (x.dist || "") + (x.going || ""), x.n ? x.n + "頭" : "", x.pop ? x.pop + "人気" : "", x.l3 ? "上り" + x.l3 : ""].filter(Boolean).join("・")) + "</small></span></div>"; }).join("") + "</div>" : '<p class="bp-sm">近走のデータはまだありません</p>') + "</div>";
  }
  function frameHTML(T) {
    const fr = {}; ents().forEach((e) => { (fr[e.waku] = fr[e.waku] || []).push(e); });
    const cn = colNm(T);
    return '<div class="bp-tbl fr c' + cn.length + '"><div class="bp-r0"><span>枠と馬</span><span></span>' + cn.map((x) => "<b>" + x + "</b>").join("") + "</div>" + Object.keys(fr).map(Number).sort((a, b) => a - b).map((w) => {
      const on = S.cols.map((c) => c.indexOf(w) >= 0);
      return '<div class="bp-rw' + (on.slice(0, cn.length).some(Boolean) ? " on" : "") + '"><button class="bp-nm" data-b="pick" data-c="0" data-n="' + w + '">' + UI.wakuChip(w) + "<span>" + fr[w].map((e) => { const o = N.winOdds(S.race, e); return "<b>" + e.no + " " + esc(e.nm) + (o ? "<small>" + o1(o[0]) + "倍・" + o[1] + "人気</small>" : "") + "</b>"; }).join("") + '</span></button><span class="bp-od"></span>' +
        cn.map((x, i) => '<button class="bp-ck' + (on[i] ? " on" : "") + '" data-b="pick" data-c="' + i + '" data-n="' + w + '" aria-pressed="' + on[i] + '" aria-label="' + w + "枠を" + x + 'に"><i></i></button>').join("") + "</div>";
    }).join("") + "</div>" + (S.how === "one" ? '<button class="bp-zoro' + (S.zoro ? " on" : "") + '" data-b="zoro"><i></i>同じ枠どうし（ゾロ目）も買う</button>' : "");
  }
  /* 人気の組み合わせ */
  function popHTML(T) {
    const all = popRows(S.type);
    if (!all.length) return '<p class="bp-empty">' + (T.frame && S.race.pre ? "枠順が出てから" : "オッズがまだ出ていないので、馬からえらんでください") + "</p>";
    const f = S.hf, L = all.filter((x) => !f || x.c.indexOf(f) >= 0), est = all[0].est;
    const flt = T.frame ? [1, 2, 3, 4, 5, 6, 7, 8].filter((w) => ents().some((e) => e.waku === w)).map((w) => [w, UI.wakuChip(w)]) : sorted().map((e) => [e.no, chip(e.no) + "<span>" + esc(e.nm) + "</span>"]);
    return '<p class="bp-hd2">人気の順です。買いたい組み合わせをえらびます（いくつでも）</p>' +
      '<div class="bp-flt"><button data-b="hf" data-n="0" class="' + (!f ? "on" : "") + '">すべて</button>' + flt.map((x) => '<button data-b="hf" data-n="' + x[0] + '" class="' + (f === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div>" +
      '<div class="bp-pop">' + L.slice(0, S.more).map((x) => { const k = x.c.join(","), on = S.combos.indexOf(k) >= 0; return '<button data-b="combo" data-k="' + k + '" class="' + (on ? "on" : "") + '" aria-pressed="' + on + '"><em class="' + (x.pop <= 3 ? "p" + x.pop : "") + '">' + x.pop + "</em>" + cbHTML(T, x.c) + '<b class="od">' + oStr(x.o) + "<small>倍</small></b><i></i></button>"; }).join("") + "</div>" +
      (L.length > S.more ? '<button class="btn" data-b="more">つづきを見る（あと ' + (L.length - S.more) + "）</button>" : "") +
      '<p class="bp-sm">' + (est ? "単勝の" + (S.race.odds && S.race.odds.kind === "yoso" ? "予想" : "") + "オッズから計算した目安です。発売が進むと、本物のオッズに切りかわります。" : esc(S.ex.at ? S.ex.at + " 時点のオッズです。" : "")) + "</p>";
  }
  const cbHTML = (T, c) => '<span class="cb">' + c.map((x, i) => "<span>" + (i ? "<s>" + (T.ord ? "→" : "−") + "</s>" : "") + (T.frame ? UI.wakuChip(x) : chip(x) + "<u>" + esc(nmOf(x)) + "</u>") + "</span>").join("") + "</span>";

  /* ── ③ 金額 ── */
  const dtkHave = () => { try { return Number(X2.wallet().dtk) || 0; } catch (e) { return 0; } };
  const xeva = () => { try { return Number(X2.wallet().xeva) || 0; } catch (e) { return 0; } };
  /* 使う馬券チケットの枚数（さわっていないあいだは、あまりの出ない枚数を自動で） */
  function dtkUse(total) {
    const have = dtkHave(), mx = Math.min(have, Math.ceil(total / D.DTK));
    return S.dtk == null ? Math.min(have, Math.floor(total / D.DTK)) : Math.min(S.dtk, mx);
  }
  function lineHTML(l, i) {
    const T = B.TYPE[l.type], hn = howNm(l), s = l.sel, one = (x) => "<u>" + esc(T.frame ? x + "枠" : (S.race.pre ? "" : x + " ") + nmOf(x)) + "</u>", nm = (a) => (a || []).map(one).join("・"), row = (k, a) => "<em><i>" + k + "</i><span>" + nm(a) + "</span></em>";
    const body = l.mode === "norm" ? (T.n === 1 ? nm(l.cb.map((c) => c[0])) : l.cb.map((c) => c.map(one).join(T.ord ? " → " : " − ")).join("／"))
      : l.mode === "box" ? nm(s.pick) : l.mode === "nag" ? row("軸", s.axis) + row("相手", s.part) : (s.cols || []).slice(0, T.n).map((c, k) => row(T.ord ? k + 1 + "着" : (k + 1) + (T.frame ? "つ目" : "頭目"), c)).join("");
    return '<div class="bp-ln" style="--tc:' + col(l.type) + '"><div>' + tag(l.type, hn) + "<span>" + body + "</span></div><p><small>" + l.cb.length + "点 × " + fmt(l.u) + "</small><b>" + fmt(l.cb.length * l.u) + "</b></p>" + (i >= 0 ? '<nav><button data-b="edit" data-i="' + i + '">なおす</button><button data-b="del" data-i="' + i + '">けす</button></nav>' : "") + "</div>";
  }
  function paint3(T, L, r, st) {
    const el = $("#bp3"), n = pts(L), rg = range(L), have = dtkHave();
    let h = '<h3 class="bp-h">金額をきめる</h3>';
    if (!n && !S.cart.length) { el.innerHTML = h + '<p class="bp-empty">' + need() + "</p>"; return; }
    if (n) {
      const lo = (c) => { const x = B.oddsAny(S.race, S.ex, S.type, c); return x ? (Array.isArray(x.o) ? x.o[0] : x.o) : 1e9; };
      const list = L.reduce((a, l) => a.concat(l.cb), []).map((c) => [lo(c), c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      h += '<div class="bp-now">' + (L.length === 1 && n > 1 ? lineHTML(L[0], -1).replace(/<p>.*<\/p>/, "") : '<div class="bp-ln"><div>' + tag(S.type) + "<span>" + n + "点</span></div></div>") +
        '<div class="bp-cbs">' + list.slice(0, S.cbAll ? 200 : 4).map((c) => { const x = B.oddsAny(S.race, S.ex, S.type, c); return "<div>" + cbHTML(T, c) + "<b>" + (x ? oStr(x.o) + "<small>倍</small>" : "–") + "</b></div>"; }).join("") + (list.length > 4 && !S.cbAll ? '<button data-b="cbAll">ほか ' + (list.length - 4) + "点も見る</button>" : "") + "</div>" +
        '<div class="bp-am"><small>1点の金額</small><div><button data-b="u-" aria-label="へらす">−</button><b>' + fmt(S.u) + '</b><span>XEVA</span><button data-b="u+" aria-label="ふやす">＋</button></div></div>' +
        '<div class="bp-uq">' + [100, 500, 1000, 5000].map((v) => '<button data-b="uq" data-v="' + v + '">＋' + fmt(v) + "</button>").join("") + '<button class="rs" data-b="ur">0にもどす</button></div>' +
        (have && n * D.UNIT <= D.DTK ? '<button class="bp-one" data-b="uone"><img src="' + X2.asset("ui/dtk-64.webp") + '" alt="">チケット1枚ぶんにする（1点 ' + fmt(Math.floor(D.DTK / n / D.UNIT) * D.UNIT) + "）</button>" : "") +
        '<dl class="bp-calc"><div><dt>この買い目</dt><dd>' + n + "点 × " + fmt(S.u) + " ＝ <b>" + fmt(n * S.u) + "</b> XEVA</dd></div>" + (rg ? "<div><dt>当たると" + (rg.est ? "（目安）" : "") + "</dt><dd>" + (S.u ? "<b>" + winStr(rg, S.u) + "</b>" : rangeStr(rg)) + "</dd></div>" : "") + "</dl>" +
        '<button class="btn bp-add" data-b="add"' + (S.u >= D.UNIT ? "" : " disabled") + ">＋ この買い目を残して、ほかの馬券も買う</button></div>";
    }
    if (S.cart.length) h += '<h4 class="bp-h4">ほかの買い目<small>' + S.cart.length + "件</small></h4>" + S.cart.map(lineHTML).join("") + (n ? "" : '<button class="btn bp-add" data-b="step" data-n="1">＋ ほかの馬券も買う</button>');
    const total = cost(all());
    if (have) {
      const use = dtkUse(total), over = use * D.DTK - total;
      h += '<div class="bp-dtk"><img src="' + X2.asset("ui/dtk-128.webp") + '" alt=""><div><b>馬券チケットを使う</b><small>のこり ' + fmt(have) + "枚</small><small>1枚＝" + fmt(D.DTK) + " XEVA 分</small>" + (over > 0 ? "<small class=\"w\">" + fmt(over) + " XEVA 分あまります（おつりは出ません）</small>" : "") + '</div><span><button data-b="tk-" aria-label="へらす"' + (use > 0 ? "" : " disabled") + ">−</button><b>" + use + '枚</b><button data-b="tk+" aria-label="ふやす"' + (use < Math.min(have, Math.ceil(total / D.DTK)) ? "" : " disabled") + ">＋</button></span></div>";
    }
    const use = dtkUse(total), cash = Math.max(0, total - use * D.DTK), spent = B.raceSpent(S.rid);
    h += '<dl class="bp-pay"><div><dt>合計</dt><dd>' + fmt(total) + " XEVA</dd></div>" + (use ? "<div><dt>馬券チケット " + use + "枚</dt><dd>−" + fmt(total - cash) + " XEVA</dd></div>" : "") + '<div class="t"><dt>支払い</dt><dd>' + fmt(cash) + " XEVA</dd></div><div><dt>残高</dt><dd>" + fmt(xeva()) + " → " + (xeva() - cash < 0 ? '<em>たりません</em>' : fmt(xeva() - cash)) + "</dd></div></dl>" +
      '<p class="bp-sm">1点 ' + fmt(D.UNIT) + " XEVA から・1レース " + fmt(D.MAX_PER_RACE) + " XEVA まで" + (spent ? "（このレースで " + fmt(spent) + " 購入ずみ）" : "") + "。払い戻しは、実際の払戻金どおりです。結果が届く時刻は前後することがあります。" + (navigator.onLine === false ? "<br>📴 オフラインでも買えます（つながったときに同期します）。" : "") + "</p>";
    el.innerHTML = h;
  }

  /* ── 下の帯 ── */
  function paintFt(T, L, r, st) {
    const el = $("#bpFt"), n = pts(L), pc = wide.matches, rg = range(L);
    let sum, btn;
    if (!pc && S.step === 1) { sum = "<b>" + (T ? esc(T.nm) + "をえらんでいます" : "券種を押すと、つぎへ進みます") + "</b>"; btn = S.cart.length ? '<button class="btn pri" data-b="step" data-n="3">買い目を見る（' + S.cart.length + "件）</button>" : T ? '<button class="btn pri" data-b="step" data-n="2">つぎへ ›</button>' : ""; }
    else if (!pc && S.step === 2) { const nd = need(); sum = nd ? "<b>" + nd + "</b>" : tag(S.type) + "<b>" + n + "点</b>" + (rg ? "<small>" + (rg.est ? "目安 " : "") + rangeStr(rg) + "</small>" : ""); btn = '<button class="btn pri" data-b="step" data-n="3"' + (n ? "" : " disabled") + ">金額へ ›</button>"; }
    else {
      const A = all(), total = cost(A), use = dtkUse(total), cash = Math.max(0, total - use * D.DTK);
      const spent = B.raceSpent(S.rid);
      const bad = !T && !A.length ? "券種をえらんでください" : !n && !A.length ? need() : n && S.u < D.UNIT && !S.cart.length ? "金額を入れてください" : !A.length ? "金額を入れてください" : spent + total > D.MAX_PER_RACE ? "1レース " + fmt(D.MAX_PER_RACE) + " XEVA までです" : xeva() < cash ? "XEVA がたりません" : "";
      const sale = st === "sale";
      sum = bad ? "<b>" + bad + "</b>" : "<small>" + pts(A) + "点" + (use ? "・チケット" + use + "枚" : "") + "</small><b>" + fmt(cash) + " XEVA</b>";
      btn = '<button class="btn pri" data-b="confirm"' + (bad || !sale ? " disabled" : "") + ">" + (sale ? "確認へ ›" : st === "pre" || st === "entry" || st === "gap" ? "発売は " + esc(N.dtStr(N.nextSaleAt(r, now()) || N.saleAt(r))) + "〜" : "発売終了") + "</button>";
    }
    el.innerHTML = '<div class="bp-sum">' + sum + "</div>" + btn;
  }

  /* ── 確認 → 購入 ── */
  function confirmBox() {
    const A = all(), r = UI.raceOf(S.rid), total = cost(A), use = dtkUse(total), cash = Math.max(0, total - use * D.DTK), el = $("#bpCf");
    if (!A.length) return;
    el.innerHTML = '<div class="bp-cp" role="dialog" aria-modal="true" aria-label="購入の確認"><h3>この内容で購入しますか？<small>' + esc(D.shortName(r.nm)) + " " + esc(N.dateStr(r.date)) + " " + esc(r.post) + ' 発走</small></h3><div class="bp-cl">' + A.map((l) => { const g = range([l]); return lineHTML(l, -1).replace(/<\/div>$/, (g ? '<small class="g">当たると ' + (g.est ? "目安 " : "") + winStr(g, l.u) + "</small>" : "") + "</div>"); }).join("") + "</div>" +
      '<dl class="bp-pay"><div><dt>合計（' + pts(A) + "点）</dt><dd>" + fmt(total) + " XEVA</dd></div>" + (use ? "<div><dt>馬券チケット " + use + "枚</dt><dd>−" + fmt(total - cash) + " XEVA</dd></div>" : "") + '<div class="t"><dt>支払い</dt><dd>' + fmt(cash) + ' XEVA</dd></div></dl><div class="bp-cb"><button class="btn" data-b="cfBack">もどる</button><button class="btn pri" data-b="buy">購入する</button></div></div>';
    el.hidden = false;
  }
  async function buy() {
    if (S.busy) return; S.busy = true;
    const me = S, A = all(), r = UI.raceOf(S.rid), btn = $('#bpCf [data-b="buy"]');
    if (btn) { btn.disabled = true; btn.textContent = "時刻を確かめています…"; }
    let res; try { res = await B.buy(r, S.race, A, { dtk: dtkUse(cost(A)) }); } catch (e) { res = { err: "x" }; }
    me.busy = false;
    if (S !== me) return;
    if (!res.ok) {
      const el = $("#bpCf"); el.hidden = true; el.innerHTML = "";
      UI.toast({ closed: "締切を過ぎています（締切は発走の2分前）", nodraw: "枠順が決まるまで買えません", notyet: "いまは発売していません（発売は" + D.SALE_TXT + " から）", dtk: "馬券チケットがたりません", balance: "XEVA がたりません（必要 " + fmt(res.cost) + "・残高 " + fmt(res.bal) + "）", cap: "1レースで買えるのは " + fmt(D.MAX_PER_RACE) + " XEVA までです", invalid: "出走しない馬（取消・除外）をふくむ買い目があります", empty: "買い目がありません" }[res.err] || "購入できませんでした", "err");
      paint(); return;
    }
    S.type = null; S.cols = [[], [], []]; S.combos = []; S.cart = []; S.u = 0; S.dtk = null; S.view = "horse"; S.step = 1; S.det = {}; S.cbAll = false;
    save();
    UI.paintHead(); UI.render(); if (UI.U.rid) UI.renderRace();
    paint();
    const el = $("#bpCf");
    el.innerHTML = '<div class="bp-cp done"><div class="bp-ok"><i>✓</i><b>購入しました</b><small>' + res.tickets.length + "枚・" + fmt(res.cost) + " XEVA 分" + (res.dtk ? "（チケット " + res.dtk + "枚" + (res.cash ? "＋" + fmt(res.cash) + " XEVA" : "") + "）" : "") + (res.off ? "<br>オフラインで買いました。つながったら同期します" : "") + '</small></div><div class="bp-tks">' + res.tickets.slice(0, 6).map((k) => UI.jtHTML(k, false)).join("") + "</div>" + (res.tickets.length > 6 ? '<p class="bp-sm">ほか ' + (res.tickets.length - 6) + "枚</p>" : "") + '<div class="bp-cb"><button class="btn" data-b="cfBack">つづけて買う</button><button class="btn pri" data-b="close">とじる</button></div></div>';
    el.hidden = false; el.scrollTop = 0;
    UI.fitSoon(el);
  }

  /* ══════════ 操作 ══════════ */
  const clearSel = () => { S.cols = [[], [], []]; S.combos = []; S.cbAll = false; };
  function setType(k) {
    const a = T0(), b = B.TYPE[k]; if (!b) return;
    const keep = a && a.n === b.n && !!a.frame === !!b.frame && !!a.ord === !!b.ord;
    const had = S.cols.some((c) => c.length) || S.combos.length;
    S.type = k;
    if (!keep) {
      /* 頭数や順番の決まりがちがう券種へ：えらんだ馬は、入るだけ引きつぐ（枠と馬は別） */
      const pick = a && !a.frame && !b.frame && S.view === "horse" ? Array.from(new Set([].concat.apply([], S.cols))) : [];
      clearSel(); S.view = "horse"; S.how = b.ord ? "form" : "one";
      if (pick.length && !b.ord) { S.cols[0] = pick; if (had) UI.toast("えらんだ馬を引きつぎました"); }
    }
    S.hf = 0; S.more = 40;
    if (S.step === 1 || wide.matches) go(2); else paint();
  }
  function pick(c, no) {
    const T = T0(), A = S.cols, tog = (a, x) => { const i = a.indexOf(x); if (i >= 0) a.splice(i, 1); else a.push(x); };
    if (S.how === "nag" && T.n > 1) {
      const i = A[c].indexOf(no);
      if (i >= 0) A[c].splice(i, 1);
      else {
        const j = A[1 - c].indexOf(no); if (j >= 0 && !T.frame) A[1 - c].splice(j, 1);
        if (c === 0 && A[0].length >= T.n - 1) A[0].shift();
        A[c].push(no);
      }
    } else tog(A[c], no);
    S.cbAll = false;
  }
  function onClick(ev) {
    const b = ev.target.closest("[data-b]"); if (!b || !S || b.disabled) return;
    ev.stopPropagation();   /* md-ui の document の操作には渡さない */
    const d = b.dataset, k = d.b;
    if (k === "close") { UI.closeSheet(); return; }
    if (k === "fresh") { S.cont = false; S.type = null; clearSel(); S.cart = []; S.view = "horse"; S.how = "one"; S.u = 0; S.dtk = null; go(1); return; }
    S.cont = false;   /* 何か押した＝「さっきの続きです」はもう出さない */
    if (k === "types") { if (window.MD_HELP) window.MD_HELP.open("types"); return; }
    if (k === "cfBack") { const el = $("#bpCf"); if (S.busy) return; el.hidden = true; el.innerHTML = ""; return; }
    if (k === "confirm") { confirmBox(); return; }
    if (k === "buy") { buy(); return; }
    if (k === "step") { go(Number(d.n), true); return; }
    if (k === "type") { setType(d.k); return; }
    if (k === "resume") { if (S.hold) { Object.assign(S, S.hold); S.hold = null; go(2); } return; }
    if (k === "drop") { S.hold = null; paint(); return; }
    if (k === "view") { S.view = d.v; S.more = 40; }
    else if (k === "how") { if (S.how !== d.v) { const p = Array.from(new Set([].concat.apply([], S.cols))); S.how = d.v; clearSel(); if (d.v === "one") S.cols[0] = p; } }
    else if (k === "sort") { S.sort = d.v; try { localStorage.setItem(SORT, d.v); } catch (e) {} }
    else if (k === "det") S.det[d.h] = !S.det[d.h];
    else if (k === "pick") pick(Number(d.c), Number(d.n));
    else if (k === "zoro") S.zoro = !S.zoro;
    else if (k === "hf") { S.hf = Number(d.n); S.more = 40; }
    else if (k === "more") S.more += 60;
    else if (k === "combo") { const i = S.combos.indexOf(d.k); if (i >= 0) S.combos.splice(i, 1); else S.combos.push(d.k); }
    else if (k === "cbAll") S.cbAll = true;
    else if (k === "u+") S.u = Math.min(D.MAX_PER_RACE, S.u + 100);
    else if (k === "u-") S.u = Math.max(0, S.u - 100);
    else if (k === "uq") S.u = Math.min(D.MAX_PER_RACE, S.u + Number(d.v));
    else if (k === "ur") S.u = 0;
    else if (k === "uone") S.u = Math.max(D.UNIT, Math.floor(D.DTK / Math.max(1, pts(linesNow())) / D.UNIT) * D.UNIT);
    else if (k === "tk+" || k === "tk-") S.dtk = Math.max(0, dtkUse(cost(all())) + (k === "tk+" ? 1 : -1));
    else if (k === "add") { S.cart = S.cart.concat(linesNow()); S.type = null; clearSel(); S.view = "horse"; S.u = 0; UI.toast("買い目に入れました。つぎの券種をえらんでください"); go(1); return; }
    else if (k === "del") S.cart.splice(Number(d.i), 1);
    else if (k === "edit") {
      const l = S.cart.splice(Number(d.i), 1)[0], T = B.TYPE[l.type];
      if (linesNow().length && S.u >= D.UNIT) S.cart = S.cart.concat(linesNow());
      clearSel(); S.type = l.type; S.u = l.u; S.view = "horse"; S.how = l.mode === "norm" ? (T.ord ? "form" : "one") : l.mode === "box" ? "one" : l.mode;
      if (l.mode === "norm") { if (T.n === 1 || !T.ord) S.cols[0] = Array.from(new Set([].concat.apply([], l.cb))); else l.cb[0].forEach((x, i) => { S.cols[i] = [x]; }); }
      else if (l.mode === "box") S.cols[0] = l.sel.pick.slice(); else if (l.mode === "nag") { S.cols[0] = l.sel.axis.slice(); S.cols[1] = l.sel.part.slice(); } else S.cols = l.sel.cols.map((c) => c.slice());
      go(3); return;
    }
    else return;
    if (S.hold && hasSel(S)) S.hold = null;   /* 新しくえらびはじめた＝前回のつづきは、もう出さない */
    paint();
  }
  /* 発売・締切が変わったとき（md-ui の tick から）・PC とスマホの幅が変わったとき */
  function repaint() { if (S && !S.busy) paint(true); }
  wide.addEventListener("change", repaint);
  /* 1分ごとに出馬表とオッズを読みなおす（枠順が出て番号が変わったときは、いま作っている買い目を守るため、開きなおすまで差しかえない） */
  setInterval(() => {
    if (!S || document.hidden || S.busy) return;
    const me = S;
    N.race(S.rid, false, true).then((x) => { if (S !== me) return; const y = N.betRace(x); if (sig(y) === sig(S.race)) { S.race = y; UI.auto("buy", repaint); } }).catch(() => {});
    if (!S.race.pre) N.odds(S.rid, true).then((ex) => { if (S === me) { S.ex = ex; UI.auto("buy", repaint); } }).catch(() => {});
  }, 60000);

  window.MD_BUY = { open: open, closed: closed, back: back, repaint: repaint, state: () => S };
})();
