/* ============================================================
   MagiQuiz — quiz-yama.js（山手線ボーナス問題）
   ★ 2026-12-10 ご指定「ボーナス問題として、山手線の間の駅や、その駅の乗り換え路線を8択から答える問題を（特にスコアタ）。
     点数は多めに。出題の画面は実際の LCD に似せて（雰囲気の参考：art/quiz/yamanote-lcd-ref.png）」
     ご相談「最大点数は 450 くらい？」→ 450（正解 350 ＋ 速さ 最大 100）→ そのあと「最大 500 点くらいにしてもよいかも」→ 500：正解 400 ＋ 速さ 最大 100 → ご指定「多め、少なめで調節可能に」「追加で中間で400を」→ 少なめ 300・ふつう 400・多め 500（正解 200／300／400）をプレイの前にえらぶ（連続正解の点は足さない・連続の数はとぎれない）。
     ふつうの問題の上限（むずかしい計算問題を速く・連続で）は 450 なので、多めのボーナスは「いつもいちばん高い点（400〜500）」になる（quiz-data.js の RULE.SCORE.bonus）
   ------------------------------------------------------------
   ・2種類（1試合の中で交互に出す）：
       b … 「A」と「C」の間の駅はどれ？（8択の駅）。案内画面は「次は ？」・左は山手線の輪（いまいる所）
       t … ○○駅の「乗換えのご案内」の ？ に入る路線はどれ？（8択の路線）。左は乗換えのご案内（1つだけ ？）
   ・問題は毎回ここで組み立てる。id に中身をすべて書く（ymb-向き-駅-外れの駅… ／ ymt-向き-駅-答えの路線-外れの路線…）＝
     「つづきから」・結果の見直しでも、id から同じ問題に戻せる（MQ.Data.qOf）。★ STA の並び・LINES の記号は、あとから変えない
   ・乗り換え（TR）は確かなものだけを答えにする。駅名のちがう近くの駅（大門・日比谷・上野広小路 など）や、直通運転・通過で
     まぎらわしい路線は NEAR に入れて、答えにも外れにも使わない（「外れの選択肢が、実は乗り換えられる」をふせぐ）
   ・画面は電車の案内画面ふうのオリジナル（会社のロゴ・マークは使わない。路線の色はめやす）：
     上は黒い帯（○回り・方面・次は・駅の番号・駅名・時刻）／下は左に乗換えのご案内（b は山手線の輪）・右に線の色の帯と次の駅々
   ・出すところ（quiz-play.js）：3つのモードとも1問ごとに 15%（RULE.YAMA_P・同じ人に続けては出さない・タワーは4階から）。
     早押し（文が1文字ずつ出る）と2台で対戦には出さない
   ============================================================ */
(function () {
  "use strict";
  const MQ = (window.MQ = window.MQ || {});
  const Q = MQ.Data;

  /* 30駅：[駅名, ローマ字]。JY の番号＝並び＋1。内回り＝番号が増える向き（東京 → 上野 → 池袋 → 新宿 → 渋谷 → 品川 → 東京） */
  const STA = [
    ["東京", "Tokyo"], ["神田", "Kanda"], ["秋葉原", "Akihabara"], ["御徒町", "Okachimachi"], ["上野", "Ueno"],
    ["鶯谷", "Uguisudani"], ["日暮里", "Nippori"], ["西日暮里", "Nishi-Nippori"], ["田端", "Tabata"], ["駒込", "Komagome"],
    ["巣鴨", "Sugamo"], ["大塚", "Otsuka"], ["池袋", "Ikebukuro"], ["目白", "Mejiro"], ["高田馬場", "Takadanobaba"],
    ["新大久保", "Shin-Okubo"], ["新宿", "Shinjuku"], ["代々木", "Yoyogi"], ["原宿", "Harajuku"], ["渋谷", "Shibuya"],
    ["恵比寿", "Ebisu"], ["目黒", "Meguro"], ["五反田", "Gotanda"], ["大崎", "Osaki"], ["品川", "Shinagawa"],
    ["高輪ゲートウェイ", "Takanawa Gateway"], ["田町", "Tamachi"], ["浜松町", "Hamamatsucho"], ["新橋", "Shimbashi"], ["有楽町", "Yurakucho"],
  ];
  const N = STA.length;
  const MAJOR = [0, 4, 12, 16, 19, 24];   /* 方面に出す駅（東京・上野・池袋・新宿・渋谷・品川） */
  /* 路線：[記号, 名前, 色]。★ 記号は問題の id に入る（あとから変えない）。新幹線の SK はこのアプリだけの記号（画面には「新」と出す） */
  const LINES = [
    ["JK", "京浜東北線", "#00b2e5"], ["JC", "中央線快速", "#f15a22"], ["JB", "総武線各駅停車", "#ffd400"], ["JA", "埼京線", "#00ac84"],
    ["JS", "湘南新宿ライン", "#e21f26"], ["JU", "上野東京ライン", "#f68b1e"], ["JJ", "常磐線", "#00b261"], ["JE", "京葉線", "#c9252f"], ["SK", "新幹線", "#1c4fa0"],
    ["G", "銀座線", "#ff9500"], ["M", "丸ノ内線", "#f62e36"], ["H", "日比谷線", "#9ca3a8"], ["T", "東西線", "#009bbf"], ["C", "千代田線", "#00bb85"],
    ["Y", "有楽町線", "#c1a470"], ["Z", "半蔵門線", "#8f76d6"], ["N", "南北線", "#00ac9b"], ["F", "副都心線", "#9c5e31"],
    ["A", "都営浅草線", "#e85298"], ["I", "都営三田線", "#0079c2"], ["S", "都営新宿線", "#6cbb5a"], ["E", "都営大江戸線", "#b6007a"],
    ["TY", "東急東横線", "#da0442"], ["DT", "東急田園都市線", "#20a288"], ["MG", "東急目黒線", "#009cd2"], ["IK", "東急池上線", "#ee86a7"],
    ["KO", "京王線", "#dd0077"], ["IN", "京王井の頭線", "#5856a8"], ["OH", "小田急線", "#2288cc"], ["SI", "西武池袋線", "#e86f1c"], ["SS", "西武新宿線", "#0067b0"],
    ["TJ", "東武東上線", "#004098"], ["KS", "京成線", "#005aaa"], ["KK", "京急線", "#e5171f"], ["R", "りんかい線", "#00418e"], ["MO", "東京モノレール", "#1a5aa0"],
    ["U", "ゆりかもめ", "#1b5aa5"], ["TX", "つくばエクスプレス", "#d7262e"], ["NT", "日暮里・舎人ライナー", "#e85a9b"], ["SA", "都電荒川線", "#d4506e"],
  ];
  const LN = {}; LINES.forEach((l) => { LN[l[0]] = l; });
  const LIGHT = { JB: 1, H: 1, Y: 1 };   /* 色がうすい札は字を黒に */
  /* 駅ごとの乗り換え（STA と同じ並び）。TR＝答えにする路線（案内画面に出す順）／NEAR＝答えにも外れにも使わない */
  const TR = [
    "JK JC JU JE SK M", "JK JC G", "JK JB H TX", "JK", "JK JU JJ SK G H",
    "JK", "JK JJ KS NT", "JK C NT", "JK", "N",
    "I", "SA", "JA JS M Y F TJ SI", "", "T SS",
    "", "JC JB JA JS OH KO M S E", "JB E", "C F", "JA JS G Z F TY DT IN",   /* 原宿の千代田線・副都心線は 明治神宮前〈原宿〉 */
    "JA JS H", "N I MG", "A IK", "JA JS R", "JK JU SK KK",
    "JK", "JK", "JK MO", "JK JU G A U", "JK Y",
  ].map((s) => (s ? s.split(" ") : []));
  const NEAR = [
    "JB JJ T C Z I",   /* 東京：総武線各駅停車（快速とまぎらわしい）・常磐線（上野東京ラインの直通）・大手町／二重橋前 */
    "JB JU JJ S M", "JC JU JJ S G",
    "G H E JU JJ KS",  /* 御徒町：上野広小路・仲御徒町・上野御徒町 */
    "KS E",            /* 上野：京成上野・上野御徒町 */
    "JU JJ H KS SK", "JU C SK",
    "JJ KS JU SK",     /* 西日暮里：千代田線は常磐線各駅停車へ直通 */
    "SK JU", "",
    "SA", "M",         /* 巣鴨：新庚申塚／大塚：新大塚 */
    "R JU", "F", "F JA JS SA", "JB F E",
    "SS F R",          /* 新宿：西武新宿・新宿三丁目・りんかい線への直通 */
    "JC JA JS F OH", "JA JS G Z", "R KO", "R TY", "IK", "MG",
    "IK",              /* 大崎：大崎広小路 */
    "JJ A R", "A KK JU",
    "A I JU",          /* 田町：三田 */
    "A E JU U",        /* 浜松町：大門・竹芝 */
    "JJ E",            /* 新橋：汐留 */
    "H C I G M JU JE", /* 有楽町：日比谷・銀座・東京駅の京葉線 */
  ].map((s) => (s ? s.split(" ") : []));
  const HIDE = TR.map((a) => a.filter((c) => c !== "JK"));   /* ？にする路線（京浜東北線は山手線と並んで走るので、答えにはしない） */
  const T_OK = []; HIDE.forEach((a, i) => { if (a.length) T_OK.push(i); });

  const mod = (i) => ((i % N) + N) % N;
  const two = (i) => String(i + 1).padStart(2, "0");
  const rnd = (n) => Math.floor(Math.random() * n);
  const step = (dir) => (dir ? -1 : 1);   /* 0＝内回り（番号が増える）・1＝外回り */
  const nmOf = (i) => STA[i][0];
  function sample(list, k, w) {
    const a = list.slice(), ww = w ? w.slice() : list.map(() => 1), out = [];
    while (out.length < k && a.length) {
      let r = Math.random() * ww.reduce((s, v) => s + v, 0), j = 0;
      for (; j < a.length - 1; j++) { r -= ww[j]; if (r <= 0) break; }
      out.push(a[j]); a.splice(j, 1); ww.splice(j, 1);
    }
    return out;
  }
  /* 案内画面に出す駅（b：通りすぎた駅・？・その先の3駅） */
  const shownB = (st, s) => [mod(st - s), st, mod(st + s), mod(st + 2 * s), mod(st + 3 * s)];

  /* ══ 問題をつくる（id だけ）。avoid＝この試合で出した駅・last＝前のボーナスの種類 ══ */
  function genB(avoid) {
    const dir = rnd(2), s = step(dir);
    let st = rnd(N);
    for (let t = 0; t < 30 && avoid.has(st); t++) st = rnd(N);
    const sh = shownB(st, s), cand = [], w = [];
    for (let i = 0; i < N; i++) {
      if (sh.indexOf(i) >= 0) continue;
      const d = Math.min(Math.abs(i - st), N - Math.abs(i - st));
      cand.push(i); w.push(d <= 8 ? 3 : 1);   /* 近くの駅ほど外れに選ばれやすく（まぎらわしく） */
    }
    return "ymb-" + dir + "-" + st + "-" + sample(cand, 7, w).join(".");
  }
  function genT(avoid) {
    const dir = rnd(2);
    let st = T_OK[rnd(T_OK.length)];
    for (let t = 0; t < 30 && avoid.has(st); t++) st = T_OK[rnd(T_OK.length)];
    const h = HIDE[st][rnd(HIDE[st].length)], bad = new Set(TR[st].concat(NEAR[st]));
    const cand = LINES.map((l) => l[0]).filter((c) => !bad.has(c));
    return "ymt-" + dir + "-" + st + "-" + h + "-" + sample(cand, 7).join(".");
  }
  function gen(avoid, last) {
    avoid = avoid || new Set();
    const k = last === "b" ? "t" : last === "t" ? "b" : Math.random() < 0.5 ? "b" : "t";
    return make(k === "b" ? genB(avoid) : genT(avoid));
  }
  const isId = (id) => /^ym[bt]-/.test(String(id || ""));
  /* この試合で出した山手線の問題：駅の集まりと、最後の種類 */
  function usedOf(ids) {
    const st = new Set(); let last = "";
    (ids || []).forEach((id) => { const m = /^ym([bt])-[01]-(\d+)-/.exec(String(id)); if (m) { st.add(+m[2]); last = m[1]; } });
    return { st, last };
  }

  /* ══ id → 問題 ══ */
  const CACHE = {};
  function make(id) {
    id = String(id || "");
    if (CACHE[id]) return CACHE[id];
    const m = /^ym([bt])-([01])-(\d{1,2})-(?:([A-Z]{1,2})-)?([A-Z0-9.]+)$/.exec(id);
    if (!m) return null;
    const k = m[1], dir = +m[2], st = +m[3], s = step(dir);
    if (st >= N) return null;
    let q;
    if (k === "b") {
      if (m[4]) return null;
      const ds = m[5].split(".").map(Number), sh = shownB(st, s);
      if (ds.length !== 7 || new Set(ds).size !== 7 || ds.some((i) => !(i >= 0 && i < N) || sh.indexOf(i) >= 0)) return null;
      const A = mod(st - s), C = mod(st + s);
      q = { id, type: "c", t: "yama", f: "yama", a: 0, o: [nmOf(st)].concat(ds.map(nmOf)),
        q: "「<b>" + nmOf(A) + "</b>」と「<b>" + nmOf(C) + "</b>」の<b>間の駅</b>はどれ？",
        h: ["この駅の番号は JY " + two(st) + "。"],
        s: nmOf(A) + "（JY " + two(A) + "）→ <b>" + nmOf(st) + "</b>（JY " + two(st) + "）→ " + nmOf(C) + "（JY " + two(C) + "）。<br>" +
          "山手線は30駅。駅の番号は東京の JY 01 から、内回り（上野・池袋方面）に1つずつ増えます。",
        k: "山手線は 30 駅・JY 01（東京）〜 JY 30（有楽町）", yl: { k, dir, st } };
    } else {
      const h = m[4], ds = m[5].split("."), bad = new Set(TR[st].concat(NEAR[st]));
      if (!h || HIDE[st].indexOf(h) < 0) return null;
      if (ds.length !== 7 || new Set(ds).size !== 7 || ds.some((c) => !LN[c] || bad.has(c))) return null;
      const near = NEAR[st].length ? "<br><small>駅名のちがう近くの駅への乗り換えや、直通運転で来る路線は、この問題では数えていません。</small>" : "";
      q = { id, type: "c", t: "yama", f: "yama", a: 0, o: [LN[h][1]].concat(ds.map((c) => LN[c][1])),
        q: "<b>" + nmOf(st) + "駅</b>の「乗換えのご案内」の <b>？</b> に入る路線はどれ？",
        h: ["名前は「" + LN[h][1].charAt(0) + "」で始まる " + LN[h][1].length + " 文字。"],
        s: nmOf(st) + "駅で乗り換えられる路線：" + TR[st].map((c) => (c === h ? "<b>" + LN[c][1] + "</b>" : LN[c][1])).join("・") + "。<br>" +
          "外れの7つは、" + nmOf(st) + "駅では乗り換えられない路線です。" + near,
        k: nmOf(st) + "駅の乗り換え " + TR[st].length + " 路線", yl: { k, dir, st, h } };
    }
    CACHE[id] = q;
    return q;
  }
  /* 試合で使う形（quiz-data.js の all() と同じ項目）。bonus＝ボーナスの印 */
  function item(q) {
    return q ? { q, id: q.id, grp: 0, sub: "yama", f: "yama", len: 40, n: q.o.length, lv: 2, calc: false, fig: false, bonus: true } : null;
  }

  /* ══ 案内画面（HTML） ══ */
  function dirLabel(st, s) {
    const out = [];
    for (let k = 1; k <= N && out.length < 2; k++) { const i = mod(st + s * k); if (MAJOR.indexOf(i) >= 0) out.push(nmOf(i)); }
    return out.join("・");
  }
  const hash = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; };
  /* show＝答えも出す（答え合わせ・結果の見直し） */
  function lcd(q, show) {
    const Y = q && q.yl; if (!Y) return "";
    const s = step(Y.dir), st = Y.st, kb = Y.k === "b", hide = kb && !show;
    const d = new Date(), clock = d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
    const nm = hide ? "？" : nmOf(st), en = hide ? "?" : STA[st][1], dl = dirLabel(st, s), round = Y.dir ? "外回り" : "内回り";
    const head = '<div class="yl-hd"><div class="yl-dir"><i>' + round + "</i><b>" + dl + "</b><small>方面</small></div><i class=\"yl-bar\"></i>" +
      '<div class="yl-nx"><small>次は</small><span class="yl-no"><em>JY</em><b>' + (hide ? "？" : two(st)) + "</b></span></div>" +
      '<div class="yl-nm' + (hide ? " q" : kb ? " an" : "") + '"><b data-n="' + Math.min(8, nm.length) + '">' + nm + "</b><small>" + en + "</small></div>" +
      '<div class="yl-ck"><b>' + clock + "</b><small><em>" + (1 + (hash(q.id) % 11)) + "</em>号車</small></div></div>";
    const left = Y.k === "t" ? trPanel(st, Y.h, show) : ring(st, s, show);
    const aria = "電車の案内画面：" + round + " " + dl + "方面。次は " + (hide ? "？" : nmOf(st));
    return '<div class="yl' + (show ? " shown" : "") + '" role="img" aria-label="' + aria + '"><div class="yl-in">' + head + '<div class="yl-bd">' + left + band(st, s, kb, hide) +
      '<p class="yl-ft">数字は着くまでのおよその分（乗換えの時間は含みません）</p></div></div></div>';
  }
  function badge(c) {
    const l = LN[c];
    return '<i class="' + (LIGHT[c] ? "lt" : "") + '" style="--c:' + l[2] + '">' + (c === "SK" ? "新" : c) + "</i>";
  }
  function trPanel(st, h, show) {
    const L = TR[st];
    return '<div class="yl-tr"><h4><b>' + nmOf(st) + "駅</b>乗換えのご案内</h4><ul class=\"n" + L.length + '">' +
      L.map((c) => (c !== h ? "<li>" + badge(c) + "<span>" + LN[c][1] + "</span></li>"
        : show ? '<li class="an">' + badge(c) + "<span>" + LN[c][1] + "</span></li>" : '<li class="q"><i>？</i><span>？？？</span></li>')).join("") + "</ul></div>";
  }
  /* 左（b）：山手線の輪。東京＝右（東）・内回り＝反時計回り。通りすぎた駅（灰）→ 電車 → ？ → 次の駅（黒）。
     名前は「主な駅」だけ（向きの目じるし）。？ の近く（3駅以内）の主な駅は出さない＝答えのヒントにしない・前後の2駅の名前は右の帯と問いに出ている */
  function ring(st, s, show) {
    const cx = 110, cy = 106, R = 60;
    const th = (i) => ((-12 + 12 * i) * Math.PI) / 180;
    const pt = (i, r) => [cx + (r || R) * Math.cos(th(i)), cy - (r || R) * Math.sin(th(i))];
    const f = (v) => v.toFixed(1);
    const anc = (i) => { const c = Math.cos(th(i)); return c > 0.35 ? "start" : c < -0.35 ? "end" : "middle"; };
    const txt = (i, cls, t) => { const p = pt(i, R + 13); return '<text class="' + cls + '" x="' + f(p[0]) + '" y="' + f(p[1]) + '" text-anchor="' + anc(i) + '">' + t + "</text>"; };
    const near = (i) => { const d = Math.abs(i - st); return Math.min(d, N - d) <= 3; };
    let g = '<circle class="rg" cx="' + cx + '" cy="' + cy + '" r="' + R + '"/>';
    for (let i = 0; i < N; i++) {
      const p = pt(i), mj = MAJOR.indexOf(i) >= 0;
      g += '<circle class="d' + (mj ? " mj" : "") + '" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + (mj ? 3.6 : 2.5) + '"/>';
    }
    MAJOR.forEach((i) => { if (!near(i)) g += txt(i, "mj", nmOf(i)); });
    const A = mod(st - s), C = mod(st + s);
    [[A, "pv"], [C, "cn"]].forEach(([i, c]) => { const p = pt(i); g += '<circle class="' + c + '" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="5.5"/>'; });
    /* 電車：通りすぎた駅と ？ のまん中・進む向き */
    const mid = (th(A) + th(st)) / 2 + (Math.abs(th(A) - th(st)) > Math.PI ? Math.PI : 0);
    const mx = cx + R * Math.cos(mid), my = cy - R * Math.sin(mid);
    const dx = s > 0 ? -Math.sin(mid) : Math.sin(mid), dy = s > 0 ? -Math.cos(mid) : Math.cos(mid);
    g += '<path class="trn" transform="translate(' + f(mx) + " " + f(my) + ") rotate(" + f((Math.atan2(dy, dx) * 180) / Math.PI + 90) + ')" d="M-8 5 0-5 8 5 8 10 0 1-8 10Z"/>';
    const p = pt(st);
    if (show) g += '<circle class="qd an" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="7"/>' + txt(st, "lb an", nmOf(st));
    else g += '<circle class="qd" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="10"/><text class="ql" x="' + f(p[0]) + '" y="' + f(p[1]) + '">？</text>';
    return '<div class="yl-rg"><h4><b>山手線</b>いまの位置</h4><svg viewBox="-14 6 248 200" aria-hidden="true">' + g + "</svg></div>";
  }
  /* 右：線の色の帯と次の駅々（下が次の駅・上へ行くほど先の駅）。b は通りすぎた駅（灰色）もいちばん下に */
  const P0 = [40, -10], P1 = [300, 140], P2 = [330, 450];
  const bz = (t) => { const u = 1 - t; return [u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]]; };
  const bzd = (t) => { const u = 1 - t; return [2 * u * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]), 2 * u * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1])]; };
  function band(st, s, kb, hide) {
    const f = (v) => v.toFixed(1), path = "M40 -10Q300 140 330 450";
    let g = '<path class="ed" d="' + path + '"/><path class="ln" d="' + path + '"/>';
    const label = (x, y, i, c) => {
      const nm = c === "q" ? "？？？" : nmOf(i), no = c === "q" ? "？" : two(i), fs = c === "pv" ? 34 : 42;
      const lx = x + 40, avail = 600 - lx - 72, w = nm.length * fs;
      return '<g class="lb ' + c + '"><rect x="' + f(lx) + '" y="' + f(y - 26) + '" width="52" height="52" rx="8"/>' +
        '<text class="jy" x="' + f(lx + 26) + '" y="' + f(y - 6) + '">JY</text><text class="no" x="' + f(lx + 26) + '" y="' + f(y + 19) + '">' + no + "</text>" +
        '<text class="sn" x="' + f(lx + 64) + '" y="' + f(y + 15) + '"' + (w > avail ? ' textLength="' + f(avail) + '" lengthAdjust="spacingAndGlyphs"' : "") + ">" + nm + "</text></g>";
    };
    if (kb) { const [x, y] = bz(0.86); g += '<circle class="pvm" cx="' + f(x) + '" cy="' + f(y) + '" r="13"/>' + label(x, y, mod(st - s), "pv"); }
    const tt = kb ? 0.78 : 0.84, [cx, cy] = bz(tt), [tx, ty] = bzd(tt);
    g += '<path class="trn" transform="translate(' + f(cx) + " " + f(cy) + ") rotate(" + f((Math.atan2(-ty, -tx) * 180) / Math.PI + 90) + ')" d="M-22 12 0-10 22 12 22 25 0 3-22 25Z"/>';
    [0.7, 0.52, 0.34, 0.16].forEach((t, k) => {
      const [x, y] = bz(t), i = mod(st + s * k);
      g += '<circle class="mk' + (k ? "" : " nx") + '" cx="' + f(x) + '" cy="' + f(y) + '" r="24"/><text class="mn" x="' + f(x) + '" y="' + f(y + 10) + '">' + (2 + 2 * k) + "</text>";
      g += label(x, y, i, !k ? (hide ? "q" : kb ? "nx an" : "nx") : "");
      if (k === 3) g += '<text class="mu" x="' + f(x - 32) + '" y="' + f(y + 9) + '">分</text>';
    });
    return '<svg class="yl-map" viewBox="0 0 600 400" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">' + g + "</svg>";
  }

  MQ.Yama = { gen, make, item, lcd, isId, usedOf, STA, LINES, TR, NEAR };
  /* id → 問題（ふつうの問題・山手線の問題のどちらも）。結果の見直し（quiz-result.js）が使う */
  if (Q) {
    const D = window.MCL_DATA;
    Q.qOf = (id) => (D && D.BY && D.BY[id]) || (isId(id) ? make(id) : null);
  }
})();
