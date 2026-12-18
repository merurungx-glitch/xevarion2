/* ============================================================
   MagiLex — mcl-subj.js（科目：化学・物理・英語・地理）
   ★★ 2026-12-03 ご指定「MagiLex に分野別の問題や別の科目を足していきたい → 土台から」
   ・ページが読みこむのは<b>1つの科目</b>の問題・図・ミニゲームだけ（化学しか使わない人は物理を読まない）。
     index.html が write("data")・write("figs")・write("extra") で、その科目のファイルを順に書き出す（ふつうの同期の script）
   ・科目は URL の ?s=phy か、この端末で最後に開いた科目（x2a.lex.subj）。切りかえ＝印を書いて読みなおす（go）
   ・記録は科目ごと：化学＝X2.appData（II の lex のまま）・物理＝X2.appData.sub("phy")（II の lexPhy）・英語＝sub("eng")（lexEng）・地理＝sub("geo")（lexGeo・2026-12-16）。
     ★ 国語（sub("jpn")・lexJpn・2026-12-14〜16）は 12-16 ご指定で廃止＝一覧から外した（記録は残す・この端末で最後に開いた科目が国語なら化学をひらく）。
     設定（見た目・音・目標・ナビ）は科目をまたいで共通＝化学の記録の set に置く（mcl-core.js）。
     ミッション「MagiLex で10問」・実績・なかよし度は、II が科目の合計で数える（core/appdata.js の LEX_KEYS）
   ・科目を足すとき：LIST に1つ足す＋問題のファイル（window.MCL_DATA を作る・finalize はここのもの）
     ＋ II の core/appdata.js の SUB と LEX_KEYS に記録のキー。ファイルを直したら ?v= を上げる
   ★ 固有名詞（大学名・年度・学部名・試験や塾の名前）は、どの科目でも画面にもコードにも出さない
   ============================================================ */
(function () {
  "use strict";
  const KEY = "x2a.lex.subj";
  const CHEM = ["mcl-data.js?v=1", "mcl-data2.js?v=1", "mcl-data3.js?v=1", "mcl-data4.js?v=1", "mcl-data5.js?v=1", "mcl-data6.js?v=1",
    "mcl-data7.js?v=1", "mcl-data8.js?v=1", "mcl-data9.js?v=1", "mcl-data10.js?v=1", "mcl-data11.js?v=1", "mcl-data12.js?v=1",
    "mcl-data13.js?v=2",   /* ★★ 2026-12-07 難易度を5段階に（名前の付けかえ）＋新しい基礎セット */
    "mcl-data14.js?v=1", "mcl-data15.js?v=1", "mcl-data16.js?v=1", "mcl-data17.js?v=2", "mcl-data19.js?v=1", "mcl-data18.js?v=1"];   /* ★ 2026-12-18 19＝標準セット1〜4の関連問題（最後に仕上げる18より前に読む） ★★ 2026-12-17 標準セット1〜4 → 5〜8・新しい標準セット1〜4・苦手診断 β（18） */
  const LIST = [
    {
      id: "chem", nm: "化学", en: "CHEMISTRY", c: "#3b5bff", sub: "",
      title: "MagiLex — 難関化学の問題集",
      hero: "難関化学を、<br>毎日すこしずつ。",
      foot: "問題は、難関大の入試問題をもとに作り直した<b>改題</b>と、数値や条件を変えた<b>関連問題</b>です（原文の転載ではありません）。",
      wel: "難関大の化学を、<b>入試問題の改題</b>と<b>関連問題</b>でじっくり鍛える学習アプリです。",
      aboutLead: "MagiLex は、<b>難関大の化学</b>に特化した XEVARION II の問題集です（初代 XEVARION の MagiChemLex を移したもの）。",
      aboutSrc: "<b>難関大の入試問題</b>の全小問を同じ数値・同じ考え方で作り直した改題",
      og: "入試の改題", big: "入試の大問", welT: "MagiLex へようこそ！", kw: "緩衝液・半減期・浸透圧",
      lead: "難関・応用・標準・基礎セット（入試と教科書の改題）と関連問題。反応経路・気体のスコアアタックとビンゴも",
      tips: ["反応式は、係数と状態までセットで覚えよう！", "計算問題は、単位と有効数字まで見直そう！", "色・におい・沈殿は、まとめて覚えると強いよ！"],
      data: CHEM,
      figs: ["mcl-fig2.js?v=1", "mcl-fig3.js?v=1", "mcl-fig4.js?v=1", "mcl-fig5.js?v=1", "mcl-fig6.js?v=1", "mcl-fig7.js?v=2"],   /* ★ 2026-12-07 fig6＝基礎セットの図 */
      extra: ["mcl-bingo.js?v=1", "mcl-sa-kit.js?v=2", "mcl-route.js?v=3", "mcl-sa.js?v=1", "mcl-gas.js?v=2"],   /* ビンゴ・見た目と音・ケミカル・ルート・スコアアタックの仕組み・気体 */
      titles: null,   /* null＝mcl-core.js の TITLES（ビーカー見習い〜） */
      calc: [["R", "(8.31E3)"], ["F", "(9.65E4)"], ["Nₐ", "(6.02E23)"]],   /* 電卓のいちばん下の定数3つ（ボタン・値） */
    },
    {
      id: "phy", nm: "物理", en: "PHYSICS", c: "#e8590c", sub: "phy",
      title: "MagiLex — 物理の問題集",
      hero: "物理の基礎を、<br>毎日すこしずつ。",
      foot: "問題は、教科書レベルの基本問題と小テストをもとに作り直した<b>改題</b>と、数値や条件を変えた<b>関連問題</b>です（原文の転載ではありません）。",
      wel: "物理の基礎を、<b>教科書の基本問題の改題</b>と<b>関連問題</b>でしっかり固める学習アプリです。計算が大変な問題は、<b>式を組み立てるだけ</b>でも答えられます。",
      aboutLead: "MagiLex の<b>物理</b>は、教科書レベルの基礎から積み上げる問題集です（2026年12月に追加）。",
      aboutSrc: "<b>教科書レベルの基本問題と小テスト</b>を、同じ数値・同じ考え方で作り直した改題",
      og: "改題", big: "教科書レベルの大問", welT: "MagiLex の物理へようこそ！", kw: "光電効果・半減期・共振",
      lead: "基礎セット1〜7（電子・光・原子・原子核・交流）と標準セット。式を組み立てるだけでも答えられる",
      tips: ["まずは図をかいて、向きと大きさを整理しよう！", "単位をそろえると、式のまちがいに気づけるよ！", "公式は「どうしてそうなるか」とセットで覚えよう！"],
      data: ["mcl-phy.js?v=4", "mcl-phy2.js?v=1", "mcl-phy3.js?v=1", "mcl-phy4.js?v=1", "mcl-phy5.js?v=1"],   /* ★★ 2026-12-07 2〜4＝基礎セット1〜7・★ 2026-12-09 5＝標準セット1 の第1・2問 */
      figs: ["mcl-phy-fig.js?v=1", "mcl-phy-fig2.js?v=2"],
      extra: [],
      titles: [[1, "ふりこ見習い"], [3, "ばねばかりルーキー"], [5, "ベクトル使い"], [8, "エネルギー職人"], [12, "波動の賢者"], [16, "電磁気の覇者"], [20, "物理の探究者"], [25, "物理マスター"]],
      calc: [["h", "(6.63E-34)"], ["e", "(1.60E-19)"], ["mₑ", "(9.11E-31)"]],   /* プランク定数・電気素量・電子の質量 */
    },
    {
      /* ★★ 2026-12-07 ご指定「英語の基礎問題をすべて追加（リスニングを除く）」→ 新しい科目。計算がないので電卓は出さない（noCalc）・公式カード→文法カード（card） */
      id: "eng", nm: "英語", en: "ENGLISH", c: "#2b8a3e", sub: "eng", noCalc: true, card: "文法", ctxT: "英文・資料",
      title: "MagiLex — 英語の問題集",
      hero: "英語の基礎を、<br>毎日すこしずつ。",
      foot: "問題は、教科書レベルの問題をもとに、同じ文法・語い・考え方で作り直した<b>改題</b>です（英文・資料はすべて新しく書いたもので、原文の転載ではありません）。",
      wel: "英語の基礎を、<b>文法・語い・英作文・読解</b>の問題でしっかり固める学習アプリです。",
      aboutLead: "MagiLex の<b>英語</b>は、教科書レベルの文法・語い・英作文（並べかえ）・読解を1問ずつ確かめる問題集です（2026年12月に追加）。",
      aboutSrc: "<b>教科書レベルの問題</b>を、同じ文法・語い・考え方で作り直した改題",
      og: "改題", big: "基礎の大問", welT: "MagiLex の英語へようこそ！", kw: "不定詞・関係詞・仮定法",
      lead: "基礎セット1〜11（文法・語い・英作文・読解）。並べかえや空所の入力で、自分で英文を作る",
      lvD: { k: "教科書レベルの問題を作り直した大問（改題）です。文法・語い・英作文（並べかえ）・読解を1問ずつ確かめられます。まずはここから。" },
      tips: ["英文は、まず主語と動詞をさがそう！", "新しい単語は、文の中で覚えると忘れにくいよ！", "まちがえた文は、声に出して読んでみよう！"],
      data: ["mcl-eng.js?v=1", "mcl-eng2.js?v=1", "mcl-eng3.js?v=1"],
      figs: ["mcl-eng-fig.js?v=1"],
      extra: [],
      titles: [[1, "アルファベット見習い"], [3, "単語ルーキー"], [5, "文法使い"], [8, "英作文職人"], [12, "読解の賢者"], [16, "英語の覇者"], [20, "英語の探究者"], [25, "英語マスター"]],
      calc: [],
    },
    {
      /* ★★ 2026-12-16 ご指定「MagiLex：国語廃止。地理の追加をしてください」→ 国語の札を外して、新しい科目「地理」（基礎セット1〜9）。
         国語の記録（II の lexJpn）は消さずに残す（core/appdata.js）。国語の問題のファイルは XEVARION2/art/old/lex-jpn/ へ移した。
         ★★ 2026-12-16 ご指定「図などの材料から判断する形式」→ いただいたプリントの問題と1問ずつ対応させて作り直した
         （同じ資料の数値・同じ選択肢の要点・同じ答え。問題文や選択肢の文は書き直したもの・写真や地図は文の説明や表・図に置きかえた）。図は mcl-geo-fig.js */
      id: "geo", nm: "地理", en: "GEOGRAPHY", c: "#0c8599", sub: "geo", noCalc: true, card: "要点", ctxT: "資料",
      title: "MagiLex — 地理の問題集",
      hero: "世界の地理を、<br>毎日すこしずつ。",
      foot: "問題は、資料を読みとって答える問題を作り直した<b>改題</b>です（問題文は新しく書いたもので、原文の転載ではありません。写真や地図は文の説明・表・図に置きかえ、グラフの数字は傾向をあらわす目安です）。",
      wel: "世界の地理を、<b>表・グラフ・雨温図・会話文などの資料を読みとる問題</b>でしっかり固める学習アプリです。",
      aboutLead: "MagiLex の<b>地理</b>は、世界の地域（アジア・アフリカ・ヨーロッパ・ロシア・南北アメリカ・オセアニア）と、都市・生活と文化・現代世界の課題を、資料を読みとって答える問題集です（2026年12月に追加）。",
      aboutSrc: "<b>資料を読みとって答える問題</b>を、同じ資料・同じ答えで作り直した改題",
      og: "改題", big: "基礎の大問", welT: "MagiLex の地理へようこそ！", kw: "雨温図・統計・会話文",
      lead: "基礎セット1〜11（世界の地域・都市・生活と文化・現代世界の課題）。表やグラフなどの資料を読みとって答える",
      lvD: { k: "資料を読みとって答える問題を作り直した大問（改題）です。表・グラフ・雨温図・会話文から、地域の自然・産業・くらしや現代世界の課題を考えます。まずはここから。" },
      tips: ["気候は、緯度・海流・風・標高の4つで考えよう！", "農業は「なぜそこでその作物か」を気候とセットで覚えよう！", "地図帳をひらいて、場所を確かめながら解くと忘れにくいよ！"],
      data: ["mcl-geo.js?v=5", "mcl-geo2.js?v=4", "mcl-geo3.js?v=3"],
      figs: ["mcl-geo-fig.js?v=2"],
      extra: [],
      titles: [[1, "地図帳見習い"], [3, "方位磁針ルーキー"], [5, "気候区分使い"], [8, "産業の職人"], [12, "世界地誌の賢者"], [16, "地球の覇者"], [20, "地理の探究者"], [25, "地理マスター"]],
      calc: [],
    },
  ];
  const byId = (id) => LIST.find((s) => s.id === id) || null;

  /* いまの科目：?s= → この端末で最後に開いた科目 → 化学 */
  function pick() {
    let id = "";
    try { id = new URLSearchParams(location.search).get("s") || ""; } catch (e) { id = ""; }
    if (byId(id)) { try { localStorage.setItem(KEY, id); } catch (e) {} return byId(id); }
    try { id = localStorage.getItem(KEY) || ""; } catch (e) { id = ""; }
    return byId(id) || LIST[0];
  }
  const cur = pick();

  /* その科目のファイルを、いまの位置に書き出す（同期の script なので、書いた順に読みこまれる） */
  function write(part) {
    (cur[part] || []).forEach((f) => document.write('<script src="js/' + f + '"><\/script>'));
  }

  /* 科目を切りかえる：印を書いて読みなおす。「問題」タブの中の場所（sessionStorage の mcl_*）は科目ごとにちがうので消す */
  function go(id, to) {
    const s = byId(id);
    if (!s || s === cur) return false;
    try { localStorage.setItem(KEY, s.id); } catch (e) {}
    try { Object.keys(sessionStorage).forEach((k) => { if (/^mcl_/.test(k)) sessionStorage.removeItem(k); }); } catch (e) {}
    if (to) { try { sessionStorage.setItem("mcl_to", to); } catch (e) {} }   /* ★ 2026-12-07 切りかえたあとの行き先（拡充アップデートの札から） */
    document.documentElement.classList.add("sj-go");
    setTimeout(() => location.replace("index.html?s=" + s.id), 120);
    return true;
  }

  /* その科目で1問でも解いたか（記録の q に1つ以上）。まだなら切りかえの札に NEW。
     ★ 設定だけの記録（ほかの科目で設定を変えると化学の記録に set だけが入る）は「まだ」とみなす。1回の表示のあいだは覚えておく */
  const STARTED = {};
  function started(s) {
    if (STARTED[s.id] != null) return STARTED[s.id];
    let ok = true;
    try {
      const AD = window.X2 && window.X2.appData;
      const sub = s.sub && AD && AD.sub ? AD.sub(s.sub) : null;
      const raw = !s.sub ? (AD ? AD.load() : localStorage.getItem("x2a.lex.rec")) : sub ? sub.load() : localStorage.getItem("x2a.lex.rec." + s.sub);
      const o = raw ? JSON.parse(raw) : null;
      ok = !!(o && o.q && typeof o.q === "object" && Object.keys(o.q).length);
    } catch (e) { ok = true; }
    return (STARTED[s.id] = ok);
  }

  /* 仕上げ（新しい科目の問題ファイル用・化学の mcl-data.js の finalize と同じ働き）：
     セットの中身と名前の問題数・id の引き当て・関連のつながり（同じ枠 sg の同じ単元で補う）。何度呼んでも同じ結果になる */
  function finalize(D) {
    const BY = {};
    D.Q.forEach((x) => { BY[x.id] = x; x.f = D.T[x.t].f; if (!x.rel0) x.rel0 = (x.rel || []).slice(); });
    Object.keys(D.SETS).forEach((k) => {
      const S = D.SETS[k];
      if (!S.nm0) S.nm0 = S.nm;
      S.ids = S.full
        ? Object.keys(D.SETS).filter((j) => !D.SETS[j].full && D.SETS[j].grp === S.grp).reduce((a, j) => a.concat(D.Q.filter((x) => x.set === j).map((x) => x.id)), [])
        : D.Q.filter((x) => x.set === k).map((x) => x.id);
      S.nm = S.nm0 + "（" + (S.full ? "全" : "") + S.ids.length + "問）";
    });
    D.Q.forEach((x) => {
      const rel = x.rel0.filter((id) => BY[id]);
      D.Q.forEach((y) => { if (y !== x && y.t === x.t && (y.sg || 0) === (x.sg || 0) && rel.indexOf(y.id) < 0 && rel.length < 6) rel.push(y.id); });
      x.rel = rel;
    });
    D.BY = BY;
    return D;
  }

  try { document.title = cur.title; document.documentElement.dataset.subj = cur.id; } catch (e) {}
  window.MCL_SUBJ = { LIST, cur, byId, write, go, started, finalize };
})();
