/* ============================================================
   MagiDerby — データの読みこみ・時刻・レースの状態（★★ 2026-10-21）
   ------------------------------------------------------------
   ・自動取得（derby.py）が GitHub の magiscope-data ブランチの derby/ に置いた JSON を読む。
       index.json            … 今年の GⅠ 24レース（日程・race_id・発走時刻・状態・勝ち馬・配当の一部）
       race/<race_id>.json   … 出馬表・出走馬（プロフィール・血統・近走）・オッズ（単勝・複勝）・結果・払戻金
       odds/<race_id>.json   … 前日〜当日のオッズ（枠連・馬連・ワイド・馬単・3連複・3連単）
       silks/<馬主id>.gif    … 勝負服
   ・一度読んだものは端末に控える（オフラインでも出馬表・結果が見られる）。確定したレースは取り直さない。
   ・レースの状態は「自動取得の状態」＋「サーバーの時刻」で決める（締切は発走の CLOSE_BEFORE 秒前）。
   ★ XEVARION II（2026-11-23）：控えの名前は x2a.derby.*。localStorage は II の記録（アカウント・お財布など）と同じ置き場なので、
     控えは CACHE_MAX 文字までにする（超えたら古いレースの控えから消す＝II の記録が書けなくならないように）
   ============================================================ */
(function () {
  "use strict";
  const D = window.MD_DATA;
  const N = (window.MD_NET = {});

  /* 前のPCの置き場 */
  N.oldBase = function () {
    try { const o = localStorage.getItem("x2a.derby.base"); if (o) return String(o).replace(/\/?$/, "/"); } catch (e) {}
    return D.DATA_DEFAULT;
  };
  N.base = () => (N.full() ? N.narBase() : N.oldBase());
  /* ★ 2026-12-28 ご要望「ほかの GⅠ のデータ取得も、開発のPCへ移したい」：開発のPCの置き場（DATA_NAR）の index.json に full（JRA のぶんも全部そろった印）があれば、
     一覧・レース・オッズ・勝負服・過去の年を、ぜんぶそちらから読む。印が無いあいだは、いままでどおり → 取るPCを切りかえるときに、アプリの版を上げなくてよい（portal/derby-sign.js も同じ） */
  let fullOn = null;
  N.full = () => { if (fullOn == null) { const n = N.peek("nar.json"); fullOn = !!(n && n.full); } return fullOn; };
  /* ★ 2026-12-24 東京大賞典：地方競馬のレース（race_id の5〜6けた目＝競馬場の番号が 11 から・JRA は 01〜10）は、別の置き場から読む */
  N.narBase = function () {
    try { const o = localStorage.getItem("x2a.derby.nar"); if (o) return String(o).replace(/\/?$/, "/"); } catch (e) {}
    return D.DATA_NAR;
  };
  N.isNar = (rid) => Number(String(rid || "").slice(4, 6)) > 10;
  /* ★ 2026-12-31 切りかえたあと（full）も、前のPCが動いているあいだは、その一覧（old.json）も読む → GⅠ と注目馬のレースは「進んでいるほう」を使う（N.mix）。
     どちらかのPCが動いていれば届く。前のPCを止めたら（古いまま・無い）、開発のPCのものだけになる。GⅡ と東京大賞典は、開発のPCだけ */
  let viaOld = {};   /* 前のPCの置き場から読むレース（race_id） */
  const urlOf = (name) => { const m = /\/(\d{12})\.json$/.exec(name); return name === "nar.json" ? N.narBase() + "index.json" : name === "old.json" ? N.oldBase() + "index.json" : (m && viaOld[m[1]] ? N.oldBase() : m && N.isNar(m[1]) ? N.narBase() : N.base()) + name; };
  N.silk = (oid) => (oid ? N.base() + "silks/" + oid + ".gif" : "");
  N.silk2 = (oid) => (oid && N.full() ? N.oldBase() + "silks/" + oid + ".gif" : "");   /* 上に無かったとき */
  /* 2つの一覧を合わせる：n＝開発のPC（full）・j＝前のPC。進みぐあい（予定＜登録＜枠順＜結果）が先のほう、同じなら10分より新しいほう（結果どうしは開発のPC） */
  N.mix = function (n, j) {
    viaOld = {};
    if (!j || !j.races || j.year !== n.year) return n;
    const RK = { entry: 1, draw: 2, result: 4 }, rk = (r) => (RK[r.st] || 0) - (r.part ? 1 : 0), take = (q) => { viaOld[q.rid] = 1; return q; };
    const pick = (L, M) => (L || []).map((r) => { const q = (M || []).find((x) => x.rid && (r.rid ? x.rid === r.rid : x.nm === r.nm && x.date === r.date)), d = q ? rk(q) - rk(r) : -1; return d > 0 || (d === 0 && r.st !== "result" && (q.upd || 0) - (r.upd || 0) > 6e5) ? take(q) : r; });
    const o = Object.assign({}, n, { races: pick(n.races, j.races), follow: pick(n.follow, j.follow) });
    const have = {}; o.races.concat(o.follow, n.g2 || [], n.old || []).forEach((r) => { if (r.rid) have[r.rid] = 1; });
    (j.follow || []).forEach((q) => { if (q.rid && !have[q.rid] && Date.now() < N.dayAt(q.date, 3)) o.follow.push(take(q)); });   /* 前のPCだけが見つけた注目馬のレース */
    if (Object.keys(viaOld).length) o.sig = (n.sig || n.at) + "/" + j.at;
    return o;
  };

  /* ── 端末の控え（localStorage）── */
  const CK = "x2a.derby.c:";
  const CACHE_MAX = 1500000;          /* 控えの合計（文字）。レース1つで 6〜8万字・index は 1万字ほど */
  function cget(k) { try { const r = localStorage.getItem(CK + k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  /* 控えの一覧 [{ key, len, at }]（at＝読んだ時刻。中身を全部読まずに、先頭の "at" だけ見る） */
  function cList() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const x = localStorage.key(i); if (!x || x.indexOf(CK) !== 0) continue;
        const r = localStorage.getItem(x) || "", m = r.slice(0, 40).match(/"at":(\d+)/);
        out.push({ key: x, len: r.length, at: m ? Number(m[1]) : 0 });
      }
    } catch (e) {}
    return out;
  }
  /* 古いレースの控えから消して、need 文字が入るようにする（index と年ごとのまとめは消さない） */
  function cMake(need, keep) {
    const L = cList(), total = L.reduce((t, x) => t + (x.key === keep ? 0 : x.len), 0);
    let over = total + need - CACHE_MAX;
    if (over <= 0) return;
    L.filter((x) => x.key !== keep && x.key.indexOf(CK + "race/") === 0).sort((a, b) => a.at - b.at).forEach((x) => {
      if (over <= 0) return;
      try { localStorage.removeItem(x.key); over -= x.len; } catch (e) {}
    });
  }
  function cset(k, v) {
    const s = JSON.stringify(v);
    cMake(s.length, CK + k);
    try { localStorage.setItem(CK + k, s); return; } catch (e) {}
    /* それでもいっぱい（II の記録が多い端末）→ レースの控えを半分の大きさまで消してもう一度。だめなら控えない */
    try { cMake(s.length + CACHE_MAX / 2, CK + k); localStorage.setItem(CK + k, s); } catch (e) {}
  }
  const mem = new Map(), inflight = new Map();
  N.online = null;
  /* valid：控えをそのまま使ってよいか（確定したレースなのに結果の無い古い控え、を使わないため） */
  async function getJSON(name, ttl, persist, valid) {
    const m = mem.get(name);
    if (m && Date.now() - m.at < ttl && (!valid || valid(m.data))) return m.data;
    if (inflight.has(name)) return inflight.get(name);
    const p = (async () => {
      try {
        const r = await fetch(urlOf(name) + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-cache" });
        if (r.status === 404) { const e = new Error("nodata"); e.code = "nodata"; throw e; }
        if (!r.ok) throw new Error("HTTP " + r.status);
        const j = await r.json();
        mem.set(name, { at: Date.now(), data: j });
        if (name === "nar.json") fullOn = !!j.full;
        if (persist) cset(name, { at: Date.now(), data: j });
        N.online = true;
        return j;
      } catch (e) {
        if (e.code !== "nodata" && name !== "old.json") N.online = false;
        if (m) { m.at = Date.now() - ttl + 30000; return m.data; }
        const c = persist ? cget(name) : null;
        if (c && c.data) { mem.set(name, { at: Date.now() - ttl + 30000, data: c.data, stale: true }); return c.data; }
        throw e;
      } finally { inflight.delete(name); }
    })();
    inflight.set(name, p);
    return p;
  }
  /* いま手元にあるもの（通信しない） */
  N.peek = function (name) { const m = mem.get(name); if (m) return m.data; const c = cget(name); return c ? c.data : null; };
  /* ★ 2026-12-24 JRA の GⅠ の一覧に、地方競馬の一覧（nar.json＝derby-nar の index.json）を日付の順に入れる。
     読めない・まだ無いときは JRA だけ。前の年のレースは old（一覧には出さない・馬券の精算で探すとき＝N.allRaces にだけ入る） */
  N.withNar = function (j, n) {
    if (n && n.full) return N.mix(Object.assign({}, n, { sig: "f/" + n.at }), j);   /* JRA のぶんも開発のPCの一覧にある（j＝前のPCの一覧。無くてよい） */
    const L = ((n && n.races) || []).filter((r) => r && r.nm && r.date);
    if (!j || !j.races || !L.length) return j;
    const y = (r) => String(r.date).slice(0, 4) === String(j.year);
    return Object.assign({}, j, { at: Math.max(j.at || 0, n.at || 0), sig: (j.at || 0) + "/" + (n.at || 0), races: j.races.concat(L.filter(y)).sort((a, b) => String(a.date).localeCompare(String(b.date))), old: L.filter((r) => !y(r)) });
  };
  /* 一覧の中身が変わったかを比べる印。★ at（新しいほう）だけで比べると、地方競馬の一覧だけが届いた・変わったときに描きなおされない（2026-12-24 に見つけて直した） */
  N.sig = (x) => (x ? x.sig || String(x.at) : "");
  N.index = async function (force) {
    const t = force ? 0 : 60000;
    const n = getJSON("nar.json", t, true).catch(() => null);
    if (N.full()) { const o = getJSON("old.json", 3 * 60000, true).catch(() => null), f = await n; if (f && f.full) return N.withNar(await o, f); }
    const j = await getJSON("index.json", t, true);
    return N.withNar(j, await n);
  };
  /* ★★ 2026-10-26 結果が途中（速報で上位だけ）の控えは「確定した控え」として使わない（全頭そろうまで読み直す） */
  N.race = (rid, final, force) => getJSON("race/" + rid + ".json", force ? 0 : final ? 1e13 : 60000, true, final ? (d) => !!(d && d.result && !N.partial(d)) : null);
  N.odds = (rid, force) => getJSON("odds/" + rid + ".json", force ? 0 : 60000, false);
  N.peekRace = (rid) => N.peek("race/" + rid + ".json");
  /* ★★ 2026-11-02 過去の GⅠ（derby.py の archive/<年>.json）。確定したものなので6時間は取り直さない */
  N.archive = (y, force) => getJSON("archive/" + y + ".json", force ? 0 : 6 * 3600000, true);
  N.peekIndex = () => N.withNar((N.full() && N.peek("old.json")) || N.peek("index.json"), N.peek("nar.json"));   /* 切りかえたあとの最初の1回は、前のPCの一覧が index.json の名前で入っている */
  /* ══ ★★ 2026-11-30 ご指定「GⅠ レースの他に、レジューノワールが出場するレースも購入できるように」══
     derby.py が index.json に "follow"（注目馬の出るレース・GⅠ 以外）と "followH"（注目馬の一覧）を置く。
     GⅠ（races）といっしょに探すとき（精算・枠順の差し替え・レースを開く）は N.allRaces。GⅠ に出るときは races 側に fh（注目馬の名前）
     ★ 2026-12-30 GⅡ は idx.g2（1行の形は GⅠ と同じで gr:"G2"）。GⅠ と GⅡ を日付の順にならべたものは N.graded */
  N.graded = (idx) => ((idx && idx.races) || []).concat((idx && idx.g2) || []).sort((a, b) => N.postAt(a) - N.postAt(b) || (a.gr ? 1 : 0) - (b.gr ? 1 : 0));
  N.allRaces = function (idx) {
    const a = ((idx && idx.races) || []).concat((idx && idx.g2) || []), f = ((idx && idx.follow) || []).concat((idx && idx.old) || []);
    if (!f.length) return a;
    const have = {}; a.forEach((r) => { if (r.rid) have[r.rid] = 1; });
    return a.concat(f.filter((r) => r && r.rid && !have[r.rid]));
  };
  /* 格付けの札（GⅠ は "G1"）と、券面に書く日本語（GⅠ・GⅡ・GⅢ・リステッド・オープン・1勝クラス…） */
  N.grade = function (r) {
    const g = r && r.gr; if (!g) return "G1";
    return { G1: "G1", G2: "G2", G3: "G3", L: "L", OP: "OP", "オープン": "OP" }[g] || String(g).replace("クラス", "");
  };
  N.gradeJa = function (r) {
    const g = r && r.gr; if (!g) return "GⅠ";
    return { G1: "GⅠ", G2: "GⅡ", G3: "GⅢ", L: "リステッド", OP: "オープン" }[g] || String(g);
  };

  /* ══════════ 時刻（JST） ══════════ */
  const JST = 9 * 3600000;
  N.postAt = function (r) {
    const d = String(r.date || "").split("-").map(Number), t = String(r.post || "15:40").split(":").map(Number);
    return Date.UTC(d[0], d[1] - 1, d[2], t[0], t[1]) - JST;
  };
  N.closeAt = (r) => N.postAt(r) - D.CLOSE_BEFORE * 1000;
  /* その日の 0:00（JST）から days 日ずらした時刻 */
  N.dayAt = function (date, days) { const d = String(date || "").split("-").map(Number); return Date.UTC(d[0], d[1] - 1, d[2] + (days || 0), 0, 0) - JST; };
  /* ══ ★★ 2026-10-22 ご指定「馬券の注文は実際の開始日時と同じに」＝ JRA のネット投票（即PAT）と同じ発売の時間
     （JRA 公式「即PAT 会員の発売時間（2026年）」：GⅠ の前日発売＝金曜 18:30〜土曜 17:30／日曜のレースの当日発売＝土曜 19:30〜／
       土曜のレース＝金曜 18:30〜／月曜のレース＝日曜 19:30〜（月曜の重賞の前日発売＝土曜 19:30〜日曜 17:30））
     ・日曜のレース … [金曜 18:30, 土曜 17:30) と [土曜 19:30, 締切)。土曜 17:30〜19:30 は前日発売と当日発売の切りかえで<b>発売していない</b>（JRA と同じ）
     ・土曜のレース … [金曜 18:30, 締切)
     ・月曜のレース … [土曜 19:30, 日曜 17:30) と [日曜 19:30, 締切)
     ・そのほかの曜日（年末などの特別な開催日）… [前日 19:30, 締切)
     締切は今までどおり発走の CLOSE_BEFORE 前（2分前）。判定はサーバーの時刻（B.clock）。
     ★ 夏の「競走時間帯の拡大」期間（7〜8月）に GⅠ は無いので扱わない。 */
  N.at = function (date, days, hh, mm) { const d = String(date || "").split("-").map(Number); return Date.UTC(d[0], d[1] - 1, d[2] + (days || 0), hh || 0, mm || 0) - JST; };
  /* ══ ★★ 2026-10-24 ご指定「馬券を購入できる日時を少し早く（金曜日の 0:00 からや木曜日からなど）」══
     → 土・日・月曜のレースは<b>その週の木曜 0:00</b> から、ほかの曜日（年末などの特別な開催日）は<b>2日前の 0:00</b> から、
       締切（発走の2分前）まで<b>ずっと</b>発売（前日発売と当日発売のあいだの休みもなくした）。
     ★★ 2026-10-24 ご指定「木曜の 0:00 から、枠順が出ていなくても買えるように」：枠順（馬番）の発表前も発売中。
       そのあいだは馬に<b>仮の番号</b>を付けて馬名で買い（N.betRace）、発表されたら券の番号を本当の馬番へ差し替える（md-bet の B.fixPre）。
     ★ ホームの「発売中」の札（home-mate.js の derbySale）も同じ決まり。片方を変えたらもう一方も。 */
  /* ★★ 2026-10-26 ご指定「馬券の購入を発走から三日前からできるように」
     → どの曜日のレースも<b>レースの日の3日前の 0:00</b>（D.SALE_DAYS_BEFORE）から締切までずっと（日曜のレース＝木曜 0:00・土曜＝水曜 0:00）。 */
  /* ★★ 2026-10-27 ご指定「馬券を水曜日の 0:00 から」→ レースの日の前の水曜 0:00（D.saleBack）から締切までずっと */
  N.saleWins = function (r) {
    return [[N.at(r.date, -D.saleBack(r.date), 0, 0), N.closeAt(r)]];
  };
  N.saleAt = (r) => N.saleWins(r)[0][0];                     /* 発売開始（いちばん最初の窓） */
  /* いま発売しているか（窓の中か）／次に発売が始まる時刻（無ければ null） */
  N.onSale = (r, t) => N.saleWins(r).some((w) => t >= w[0] && t < w[1]);
  N.nextSaleAt = function (r, t) { const w = N.saleWins(r).find((x) => t < x[0]); return w ? w[0] : null; };
  /* ★★ 2026-10-26 ご指定「結果や払い戻しは端末が情報を受信でき次第行って」→ 待つ時刻は無し（＝発走の時刻。結果のデータが届けばすぐ精算）。
     そのかわり画面に「データが届きしだい・取得の時刻は前後する」と出す（md-ui の PAY_NOTE） */
  N.payAt = (r) => N.postAt(r);
  N.dtStr = function (ms) { return N.dateStr(N.ymd(ms)) + " " + N.hm(ms); };
  N.WD = ["日", "月", "火", "水", "木", "金", "土"];
  N.dateStr = function (date, withWd) {
    const p = String(date).split("-").map(Number); if (p.length < 3) return date;
    const wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    return p[1] + "/" + p[2] + (withWd === false ? "" : "(" + N.WD[wd] + ")");
  };
  N.hms = function (ms) { const d = new Date(ms + JST); return [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map((x) => String(x).padStart(2, "0")).join(":"); };
  N.hm = function (ms) { const d = new Date(ms + JST); return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
  N.ymd = function (ms) { const d = new Date(ms + JST); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); };
  /* 残り時間 → 「2日 03:12:05」「12:05」 */
  N.left = function (ms) {
    if (ms <= 0) return "0:00";
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    if (d > 0) return d + "日 " + String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0");
    if (h > 0) return h + ":" + String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0");
    return m + ":" + String(x).padStart(2, "0");
  };

  /* ══════════ レースの状態 ══════════
     sched 出走登録の前／entry 枠順確定の前（馬番がまだない）／sale 発売中／closed 締切（発走待ち）
     run 発走（走っている）／wait 結果待ち（自動取得を待っている）／final 確定 */
  N.STATUS = { sched: "登録前", entry: "枠順確定前", pre: "発売前", gap: "当日発売前", sale: "発売中", closed: "締切", run: "発走", wait: "結果待ち", final: "確定" };   /* ★★ 2026-10-22 gap＝前日発売の締切（土曜 17:30）〜当日発売（土曜 19:30） */
  N.status = function (r, now) {
    if (!r) return "sched";
    if (r.st === "result") return "final";
    const post = N.postAt(r);
    if (now >= post) return now < post + 4 * 60000 ? "run" : "wait";
    if (!r.rid || r.st === "sched") return "sched";
    if (now >= N.closeAt(r)) return "closed";
    /* ★★ 2026-10-24 枠順の発表前（r.st＝entry）でも、発売の時刻（★ 2026-10-27 から水曜 0:00）を過ぎていれば発売中（馬名で買う） */
    if (now < N.saleAt(r)) return r.st === "entry" ? "entry" : "pre";
    if (!N.onSale(r, now)) return "gap";                     /* ★★ 2026-10-22 前日発売と当日発売のあいだ（JRA と同じく買えない） */
    return "sale";
  };
  /* いちばん大事なレース（走っている・結果待ち → 次に発走する → 最後に確定したもの） */
  N.focusRace = function (races, now) {
    const list = races || [];
    /* ★ 2026-12-31 結果待ちは、発走から2日まで（結果が届かないレースが1つ残っても、発売中のレースが先に出るように） */
    const live = list.find((r) => { const s = N.status(r, now); return (s === "run" || s === "wait") && now - N.postAt(r) < 2 * 864e5; });
    if (live) return live;
    const next = list.find((r) => N.postAt(r) > now);
    if (next) return next;
    for (let i = list.length - 1; i >= 0; i--) if (list[i].st === "result") return list[i];
    return list[list.length - 1] || null;
  };
  /* ★ 2026-12-22 ご指定「ホープフルS と有馬記念の両方を大きく」：同じ週末（前後1日）に GⅠ が続くときは、ぜんぶ大きく出す。
     いちばん大事なレースが先・まだのものは発走の順・確定したものはうしろ
     ★ 2026-12-30 GⅡ も入れた：走っている・結果待ち → まだのもの（GⅠ が先） → 確定したもの（GⅠ が先）。その中は発走の順 */
  N.focusRaces = function (races, now) {
    const f = N.focusRace(races, now);
    if (!f) return [];
    const rank = (r) => { const s = N.status(r, now); return (s === "run" || s === "wait" ? 0 : s === "final" ? 4 : 2) + (r.gr ? 1 : 0); };
    return (races || []).filter((r) => Math.abs(N.dayAt(r.date) - N.dayAt(f.date)) <= 864e5).sort((a, b) => rank(a) - rank(b) || N.postAt(a) - N.postAt(b));
  };

  /* ══════════ 出馬表・結果の読みかえ ══════════ */
  /* ══ ★★ 2026-10-24 枠順の発表前の発売 ══
     preDraw … 出馬表はあるが、出走する馬にまだ馬番が無い（結果が出ていない）
     betRace … 発表前なら、出走する馬を出馬表の並び（登録の順）で 1,2,3… の<b>仮の番号</b>にした写し（枠は無し・pre:true）。
               買う画面はこれを使うので、選び方・組み合わせの作り方は発表後と同じ。券には「仮の番号 → 馬（hid）」を残す（B.buy）。 */
  N.preDraw = function (race) {
    if (!race || (race.result && race.result.rows && race.result.rows.length)) return false;
    const act = (race.entries || []).filter((e) => !e.cx);
    return act.length > 0 && act.some((e) => !e.no);
  };
  N.betRace = function (race) {
    if (!N.preDraw(race)) return race;
    const act = (race.entries || []).filter((e) => !e.cx).slice().sort((a, b) => (a.idx || 0) - (b.idx || 0));
    /* ★★ 2026-10-27 単勝の予想オッズ（馬の id で引く yoso）は残す＝発表前でも単勝の予想と、ほかの券種の試算（md-bet の B.est）が出せる */
    return Object.assign({}, race, { pre: true, odds: race.odds && race.odds.kind === "yoso" ? race.odds : null, entries: act.map((e, i) => Object.assign({}, e, { no: i + 1, waku: null, pno: i + 1 })) });
  };
  /* ★★ 2026-10-26 結果の表が途中か（自動取得の part の印・または出走頭数より行が少ない＝速報で上位だけ） */
  N.partial = function (race) {
    const res = race && race.result; if (!res) return false;
    if (res.part) return true;
    const need = race.heads || 0;
    return need > 0 && (res.rows || []).length < need;
  };
  N.runners = function (race) {
    /* 確定していれば結果の並び（取消・除外も含む）、そうでなければ出馬表 */
    if (race && race.result && race.result.rows && race.result.rows.length) {
      const ents = {}; (race.entries || []).forEach((e) => { ents[e.hid] = e; });
      const out = race.result.rows.map((x) => Object.assign({}, ents[x.hid] || {}, { hid: x.hid, nm: x.nm, waku: x.waku, no: x.no, sa: x.sa, kg: x.kg, j: x.j, jid: x.jid, tr: x.tr, trb: x.trb, bw: x.bw, cx: /取消|除外/.test(x.pos) ? 1 : 0, res: x }));
      /* ★★ 2026-10-26 結果の表が途中まで（速報で上位だけ）のときは、出馬表の残りの馬もうしろにつなぐ（名前・馬番の引き当て用） */
      const seen = {}; out.forEach((x) => { if (x.hid) seen[x.hid] = 1; });
      (race.entries || []).forEach((e) => { if (e.hid && !seen[e.hid]) out.push(Object.assign({}, e)); });
      return out;
    }
    return (race && race.entries) || [];
  };
  /* 単勝オッズ・人気（予想オッズのときは馬の id で引く） */
  N.winOdds = function (race, e) {
    if (!race || !e) return null;
    if (e.res && e.res.odds) return [e.res.odds, e.res.pop];
    const o = race.odds;
    if (!o) return null;
    if (o.kind === "yoso") return (o.winH && o.winH[e.hid]) || null;
    return (o.win && e.no && o.win[String(e.no)]) || null;
  };
  N.placeOdds = function (race, e) {
    const o = race && race.odds;
    if (!o || o.kind === "yoso" || !o.place || !e || !e.no) return null;
    return o.place[String(e.no)] || null;
  };
  N.oddsKindNm = { yoso: "予想オッズ", middle: "発売中", result: "確定オッズ" };
  N.going = (g) => D.GOING_FULL[g] || g || "";
  /* 着順の数（1着＝1）。取消・除外・中止は 99 */
  N.posNum = (p) => { const n = parseInt(p, 10); return isFinite(n) ? n : 99; };
  /* 馬体重 "452(+2)" → [452, 2] */
  N.bw = function (s) { const m = String(s || "").match(/(\d+)\(([+-]?\d+)\)/); return m ? [Number(m[1]), Number(m[2])] : null; };
})();
