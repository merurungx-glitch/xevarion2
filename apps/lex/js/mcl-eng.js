/* ============================================================
   MagiLex — mcl-eng.js（英語の問題と文法カード・2026-12-07 新規）
   ★★ 2026-12-07 ご指定「英語の基礎問題をすべて追加（リスニングを除く）」→ 新しい科目「英語」
   ・難易度「基礎」（GRPK "kiso"）の 基礎セット1〜11（組 1〜11）。1〜4＝このファイル／5〜8＝mcl-eng2.js／9〜11＝mcl-eng3.js。グラフは mcl-eng-fig.js。
   ・教科書レベルの問題を、同じ文法・語い・考え方で作り直した改題。★ 英文・本文・資料は、すべて新しく書いたもの（写していない）。
   ★★ 本・試験・課の名前や番号は、画面にもコードにも出さない。
   ・書き方（mk が仕上げる）：
       e … 英文（[] 空所・[1][2] 番号つきの空所・«1|was» 番号つきの下線）／ e0 … 書きかえる前の文
       j … 日本語の意味（問題に出す）／ vb … 形を変えて使う語／ tr … 訳（解説に出す。えらぶ問題ではヒントの1つ目にもなる）
       fin … 正しく直した文（下線の問題・1語足す問題）／ add … 1語足す問題の印
       o … えらぶ（a を書かなければ 0 番が正解。順番はまぜて出る）／ b … 空所に入力（"A|B" は A でも B でもよい）／ w … 並べかえ（x＝使わない語句・alt＝ほかの正しい順）
       `…` … 日本語の文の中の英語（英語の字で出す）
   ★ 波かっこは書かない（mcl-core.js の fmt が化学式として読む）。
   ============================================================ */
(function () {
  "use strict";
  const SJ = window.MCL_SUBJ;
  if (!SJ || !SJ.finalize) return;

  /* ── 書き方の道具 ── */
  const NO = "①②③④⑤⑥";
  const E = (s) => (typeof s !== "string" ? s : s.replace(/`([^`]+)`/g, '<span class="en">$1</span>'));
  const blk = (n) => '<i class="blk">(' + (n ? " " + NO[n - 1] + " " : "　　") + ")</i>";
  const sen = (s) => s.replace(/\[(\d?)\]/g, (m, n) => blk(Number(n)))
    .replace(/«(\d)\|([^»]+)»/g, (m, n, x) => '<u class="ul"><small>' + NO[n - 1] + "</small>" + x + "</u>");
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  /* 空所に答えを入れた文（文の頭なら大文字に） */
  const fill = (e, ws) => e.replace(/\[(\d?)\]/g, (m, n, at) => {
    const w = ws[n ? Number(n) - 1 : 0] || "";
    return '<b class="fl">' + (at === 0 || /(?:[.?!:]\s+|>\s*)$/.test(e.slice(0, at)) ? cap(w) : w) + "</b>";
  });
  /* 本文・会話・資料（大問の ctx に入れる） */
  const P = (s, cls) => '<span class="enp' + (cls ? " " + cls : "") + '">' + sen(s) + "</span>";
  const DLG = (rows) => P(rows.map((r) => "<b>" + r[0] + ":</b> " + r[1]).join("<br>"), "dlg");
  const JP = (s) => '<span class="jp">' + s + "</span>";

  /* ── 分野・単元 ── */
  const F = {
    gram: { nm: "文法", c: "#2b8a3e", ic: "📗" },
    voca: { nm: "語い", c: "#e67700", ic: "🔤" },
    writ: { nm: "英作文", c: "#1c7ed6", ic: "✏️" },
    read: { nm: "読解", c: "#9c36b5", ic: "📖" },
  };
  const T = {
    verb:  { nm: "動詞の語法・文型", f: "gram", ic: "🏃", sym: "V" },
    tense: { nm: "時制・受け身・助動詞", f: "gram", ic: "⏰", sym: "be" },
    nonf:  { nm: "不定詞・動名詞・分詞", f: "gram", ic: "🔀", sym: "to" },
    subj:  { nm: "仮定法", f: "gram", ic: "💭", sym: "if" },
    relc:  { nm: "関係詞・接続詞", f: "gram", ic: "🔗", sym: "who" },
    cmp:   { nm: "比較・否定・強調", f: "gram", ic: "⚖️", sym: "as" },
    noun:  { nm: "名詞・代名詞・前置詞", f: "gram", ic: "🏷️", sym: "of" },
    vocab: { nm: "語い", f: "voca", ic: "🔤", sym: "Aa" },
    write: { nm: "英作文（並べかえ）", f: "writ", ic: "✏️", sym: "S V" },
    read:  { nm: "読解・会話・資料", f: "read", ic: "📖", sym: "¶" },
  };

  /* ── 文法カード（単元ごと）── */
  const FORM = {
    verb: ["SVC：`remain`・`look`・`smell`・`sound`・`taste`＋形容詞（主語のようすを表す。副詞は置かない）",
      "〜してもらう・させる：`have O 原形`／`get O to do`／`make O 原形`（むりに）／`let O 原形`（許す）",
      "〜してもらう・〜される：`have[get] O 過去分詞`（O が「〜される」側）",
      "`keep[prevent, stop] O from doing`（O に〜させない）・`cause O to do`（O に〜させる）・`help O (to) do`（O が〜するのを助ける）",
      "`provide 人 with 物`・`remind 人 of 物`・`change A into B`・`explain (to 人) 物`",
      "状態を表す動詞（`know`・`resemble`・`consist of`・`belong to`）は、進行形にしない",
      "`lie`（横になる）：lie – lay – lain – lying ／ `lay`（〜を置く）：lay – laid – laid – laying"],
    tense: ["完了形の受け身：`have been`＋過去分詞 ／ 進行形の受け身：`be being`＋過去分詞",
      "過去完了：`had`＋過去分詞（過去のある時より、もっと前）",
      "`will be doing`：（今ごろ）〜しているだろう",
      "時や条件を表す節（`when`・`until`・`if` …）の中は、未来のことでも<b>現在形</b>（または現在完了形）",
      "助動詞＋`have`＋過去分詞：`might`（〜したかもしれない）・`must`（〜したにちがいない）・`should`（〜すべきだったのに）・`cannot`（〜したはずがない）",
      "提案・要求の動詞（`propose`・`suggest`・`demand` …）＋`that S (should) 原形`",
      "`used to do`（以前は〜した）・`Shall[Should] I …?`（〜しましょうか）"],
    nonf: ["不定詞をとる：`decide`・`manage`・`hope`・`refuse` ／ 動名詞をとる：`enjoy`・`finish`・`deny`・`avoid`・`mind`",
      "`stop to do`（立ち止まって〜する）／`stop doing`（〜するのをやめる）・`need doing`＝`need to be done`",
      "完了形（述語動詞より前のこと）：`to have`＋過去分詞・`having`＋過去分詞 ／ 否定の `not` はその前に",
      "意味上の主語：`for 人 to do`",
      "分詞構文：`Seen from here, …`（受け身）・`There being no bus, …`（独立分詞構文）",
      "`have trouble doing`・`spend 時間 doing`・`be busy doing`・`be used to doing`・`There is no doing`（〜できない）",
      "感情を表す分詞：人が「〜した」なら過去分詞（`excited`・`bored`）／物が「〜させる」なら現在分詞（`exciting`・`boring`）"],
    subj: ["今の事実とちがう：`If S 過去形, S would 原形`",
      "過去の事実とちがう：`If S had 過去分詞, S would have 過去分詞`",
      "`if` の省略：`Had I known …`＝`If I had known …`",
      "`I wish S 過去形`（〜ならなあ）／`I wish S had 過去分詞`（〜だったらなあ）",
      "`as if S 過去形`：まるで〜であるかのように",
      "〜がなければ：`If it were not for 〜`（今）／`If it had not been for 〜`（過去）＝`Without 〜`・`But for 〜`",
      "〜があれば：`With 〜`"],
    relc: ["関係代名詞 `what`＝「〜するもの・こと」（先行詞をふくむ）",
      "`a man who I thought was …`：`who` のあとに `I thought` が入りこむ",
      "コンマ＋`all of whom`（人）・`neither of which`（物）",
      "関係副詞：`where`（場所）・`when`（時）・`why`（理由）・`the way S V`（方法）",
      "`whoever`＝`anyone who`（〜する人はだれでも）",
      "接続詞：`in that`（〜という点で）・`as long as`（〜するかぎり）・`in case`（〜するといけないから）・`as`（〜するにつれて）・`whether … or not`",
      "同格の `that`：`evidence that S V`（〜という証拠）。うしろは完全な文",
      "`while`＋文／`during`＋名詞・`though`＋文／`despite`＋名詞・`because`＋文／`because of`＋名詞"],
    cmp: ["`The`＋比較級 …, `the`＋比較級 …（〜すればするほど、ますます…）・`all the`＋比較級＋`because`（それだけいっそう）",
      "`Nothing is so[as] … as A`（A ほど…なものはない）・`the second largest`（2番目に大きい）",
      "`no bigger than`＝`as small as`（反対の意味の語になる）",
      "`not so much A as B`（A というより B）・`not A but B`（A ではなく B）・`neither A nor B`（A も B も…ない）",
      "否定文＋`either`・`Neither do I.`（私も…ない）",
      "強調構文：`It is … that 〜`・`Why is it that 〜?` ／ 倒置：`Not until … did S V`",
      "`the last person to do`（最も〜しそうにない人）・`can't be too …`（いくら…してもしすぎない）・`never … without doing`（…すると必ず〜する）"],
    noun: ["`most of the 〜`＝`almost all (of) the 〜`（`almost` は、名詞に直接つかない）",
      "`a large number of`＋数えられる名詞／`a large amount of`＋数えられない名詞",
      "`a number of 〜`（多くの〜・複数あつかい）／`the number of 〜`（〜の数・単数あつかい）",
      "くり返しをさける：`that of 〜`（単数）・`those of 〜`（複数）・`the ones`（限定された複数）",
      "いつも複数形：`glasses`・`scissors`・`pants` ／ `make friends with 〜`・`shake hands`",
      "`of`＋名詞＝形容詞（`of value`＝`valuable`）・`with`＋名詞＝副詞（`with ease`＝`easily`）",
      "`on`＋日・特定の朝／`over a cup of tea`（お茶を飲みながら）／`to one's 感情`（〜したことに）／`in spite of`・`despite`"],
    vocab: ["つづりの似た語は、セットで覚えて区別する（`affection` 愛情・`infection` 感染・`function` 機能）",
      "評価・意見：`evaluate` 評価する／`reputation` 評判／`claim` 主張する／`offend` 不快にさせる／`adore` 大好きである",
      "目標・成長：`attain` 達成する／`enhance` 高める／`proceed` 進む／`potential` 可能性のある／`enroll in` 入学・登録する",
      "争い・社会：`compete for` 競争する／`dominate` 支配する／`dispute` 争い／`isolation` 孤立／`shortage` 不足／`insurance` 保険",
      "自然・環境：`geography` 地形／`drought` 干ばつ／`sustain` 維持する／`reproduce` 繁殖する／`habitat` 生息地／`organism` 生物／`barren` 不毛の",
      "科学・活動：`remedy` 治療法／`rational` 合理的な／`launch` 打ち上げる・始める／`utilize` 活用する／`appeal for` 求める／`reinforcement` 補強",
      "仕事：`assemble` 組み立てる／`scheme` 計画・制度／`union` 組合"],
    write: ["まず<b>主語と動詞</b>を決めて、そのあとに目的語・補語・修飾語を足していく",
      "間接疑問（`I wonder why S V`・`Let me explain why S V`）は、ふつうの文の語順",
      "「〜だと思いますか」：疑問詞＋`do you think`＋V …?",
      "「O を〜したまま」：`with O 状態`（`with the TV on`）",
      "名詞をうしろから説明：`products labeled …`（過去分詞）・`places to visit`（不定詞）・`the village where …`（関係副詞）"],
    read: ["つなぎの語：`However`（しかし）・`For example`（たとえば）・`Therefore`（だから）・`In addition`（さらに）",
      "グラフ：`rise`／`go down`／`reach its highest point`（最高になる）／`turn upward`（上向く）／`slightly`（わずかに）／`sharply`（急に）",
      "意見：`I agree that …`（賛成）・`I don't agree that …`（反対）・`I don't think …`（〜とは思わない）",
      "空所に文を入れるときは、前後の `such`・`this`・`they` が何を指すかを手がかりにする"],
  };
  Object.keys(FORM).forEach((k) => { FORM[k] = FORM[k].map(E); });

  /* ── 基礎セット（組 1〜11）── */
  const GRP = {}, GRPK = {}, SETS = {}, Q = [];
  for (let n = 1; n <= 11; n++) { GRP[n] = "基礎セット" + n; GRPK[n] = "kiso"; }
  const GRPSUB = {
    1: "動詞の語法・否定・関係代名詞の応用／国際インターンの案内",
    2: "仮定法・関係詞 what・whoever・動名詞の完了形／電話での問い合わせ",
    3: "使役動詞・状態動詞・代名詞・完了不定詞／2人の人物をくらべる",
    4: "動名詞と不定詞・without の仮定法・while と during／環境についての意見",
    5: "分詞構文・lie と lay・SVC・wish／図書館のアンケート（グラフ）",
    6: "完了形の受け身・that節の should・as if・間接疑問／2人の意見",
    7: "不定詞・前置詞＋動名詞・比較／満足度のグラフ",
    8: "助動詞＋完了形・強調構文・the＋比較級／水不足のディベート",
    9: "慣用表現・関係副詞・無生物主語／AI と英作文",
    10: "関係代名詞・倒置・独立分詞構文・過去完了／メールの返信",
    11: "同格・接続詞・複合関係代名詞・前置詞／将来の仕事（2つの資料）",
  };
  const GCOL = { 1: "#2b8a3e", 2: "#0ca678", 3: "#1098ad", 4: "#1c7ed6", 5: "#4263eb", 6: "#7048e8", 7: "#ae3ec9", 8: "#e64980", 9: "#f76707", 10: "#e67700", 11: "#5c940d" };

  /* 組 n の大問をまとめて登録：[[名前, 説明, 目安の分], …] */
  function sets(n, list) {
    list.forEach((x, i) => { SETS["ek" + n + (i + 1)] = { grp: n, nm: "第" + (i + 1) + "問 " + x[0], sub: x[1], min: x[2] }; });
    SETS["fullek" + n] = { grp: n, full: true, nm: "総合", sub: "第1問〜第" + list.length + "問をまとめて", min: list.reduce((a, x) => a + x[2], 0) };
  }
  /* 出題係：mk(組)(大問の番号, 単元, 共通の項目) で q を返す（id・問の番号は書いた順） */
  const mk = (n) => (no, t, base) => {
    let k = 0;
    return (o) => {
      k++;
      const set = "ek" + n + no;
      const x = Object.assign({ id: set + "-" + k, g: "o", set, sg: n, src: GRP[n] + " 第" + no + "問 問" + k, t, d: 1, calc: 0 }, base || {}, o);
      x.type = x.w ? "w" : x.b ? "t" : Array.isArray(x.a) ? "m" : "c";
      if (x.o && x.a == null) x.a = 0;
      const e = x.e || "";
      /* 問いの指示（ins） */
      if (!x.ins && x.type === "c") { if (/\[\d?\]/.test(e)) x.ins = "空所に入る、もっともふさわしいものを選んでください"; else if (e.indexOf("«") >= 0) x.ins = "下線部①〜④のうち、<b>まちがっているもの</b>を選んでください"; }
      if (!x.ins && x.type === "t") {
        if (x.add) x.ins = "<b>1語足りません</b>。足りない語を入力してください";
        else if (x.e0) x.ins = "上の文と<b>ほぼ同じ意味</b>になるように、空所に入る語を入力してください";
        else if (x.vb) x.ins = "空所に入る語を入力してください（" + E("`" + x.vb + "`") + " は、正しい形にして使う）";
      }
      if (e.indexOf("«") >= 0 && !x.o) { x.o = ["①", "②", "③", "④"]; x.fix = true; }
      /* 問題文 */
      x.q = (x.q ? '<span class="qj">' + E(x.q) + "</span>" : "") +
        (e ? '<span class="enp">' + (x.e0 ? x.e0 + '<br><b class="eqs">＝</b> ' : "") + sen(e) + "</span>" : "") +
        (x.j ? '<span class="jp">' + E(x.j) + (x.vb ? '<span class="vb">' + x.vb + "</span>" : "") + "</span>" : x.vb ? '<span class="jp"><span class="vb">' + x.vb + "</span></span>" : "");
      /* 答えを入れた文（解説のはじめ） */
      let fin = x.fin || "";
      if (!fin && /\[\d?\]/.test(e)) {
        const ws = x.type === "c" ? [x.o[x.a]] : x.type === "t" ? x.b.map((y) => y.split("|")[0]) : null;
        if (ws) fin = fill(e, ws);
      }
      const ja = x.tr || x.j || "";
      x.s = (fin ? '<span class="enp fin">' + fin + (ja ? JP(ja) : "") + "</span>" : ja && x.type === "c" && x.tr ? JP("訳：" + ja) : "") + E(x.s || "");
      /* ヒント（えらぶ問題は、1つ目に訳） */
      const h = (x.h == null ? [] : Array.isArray(x.h) ? x.h : [x.h]).map(E);
      if (x.type === "c" && x.tr) h.unshift("訳：" + x.tr);
      x.h = h;
      if (x.k) x.k = E(x.k);
      if (x.o) x.o = x.o.map(E);
      if (x.sx) x.sxT = x.sxT || "英文の訳";
      ["e", "e0", "j", "tr", "fin", "vb", "add"].forEach((f) => { delete x[f]; });
      Q.push(x);
    };
  };

  /* ══════════════════════════════════════════════════════════════
     基礎セット1
     ══════════════════════════════════════════════════════════════ */
  sets(1, [
    ["文法（えらぶ）", "have trouble doing・remain・most of・manage to do・either", 5],
    ["文法（空所に入力）", "keep O from doing・There is no doing・the reason for・物が主語の文", 5],
    ["英作文", "関係代名詞のあとに S think が入る文・too … to do", 4],
    ["語い", "evaluate・reputation・claim", 3],
    ["読解（案内文）", "国際インターンの案内：provide・It goes without saying・help O do・並列", 7],
  ]);
  (function () {
    const S = mk(1);
    /* ── 第1問 ── */
    let q = S(1, "verb");
    q({ t: "nonf", e: "I had a lot of trouble [] the key to my bicycle.", tr: "自転車のかぎを見つけるのに、とても苦労した。",
      o: ["finding", "to find", "found", "for finding"],
      h: "`trouble` のあとの `in` が省略されている。",
      s: "`have trouble (in) doing`＝「〜するのに苦労する」。`in` は省略されることが多く、動名詞だけが残る（`to` 不定詞は続かない）。`have difficulty (in) doing` も同じ形。",
      k: "`have trouble (in) doing`（〜するのに苦労する）" });
    q({ e: "Everyone in the room remained [] while the doctor was talking.", tr: "医師が話しているあいだ、部屋の全員がだまったままだった。",
      o: ["silent", "silently", "silence", "to silence"],
      h: "`remain` は「〜のままである」。あとに補語（C）が来る。",
      s: "`remain`＋C＝「C のままである」（SVC の文型）。主語のようすを表す補語なので、形容詞 `silent`（だまっている）を置く。副詞 `silently` は補語になれない。名詞を使うなら `remain in silence`。",
      k: "`remain`＋形容詞（〜のままである）" });
    q({ t: "noun", e: "[] the shops on this street are closed on Mondays.", tr: "この通りの店のほとんどは、月曜日が休みだ。",
      o: ["Most of", "Almost", "Most", "Almost of"],
      h: "うしろに `the` があることに注目。",
      s: "`most of the`＋名詞＝「（その）〜のほとんど」。`almost` は副詞なので、名詞 `the shops` を直接修飾できない（`almost all (of) the shops` なら正しい）。`most` だけを使うなら、`the` を付けずに `most shops` とする。",
      k: "`most of the 〜`＝`almost all (of) the 〜`" });
    q({ t: "nonf", e: "Although the bus was late, we [] to get to the theater on time.", tr: "バスは遅れたが、私たちはなんとか時間どおりに劇場に着いた。",
      o: ["managed", "enabled", "succeeded", "gave up"],
      h: "うしろに `to get` が続いている。",
      s: "`manage to do`＝「なんとか〜する」。ほかの語は、うしろの形が合わない：`enable O to do`（O が〜できるようにする）・`succeed in doing`（〜するのに成功する）・`give up doing`（〜するのをあきらめる）。",
      k: "`manage to do`（なんとか〜する）" });
    q({ t: "cmp", e: "My brother doesn't like coffee, and I don't like it, [].", tr: "兄はコーヒーが好きではないし、私も好きではない。",
      o: ["either", "too", "also", "neither"],
      h: "否定文で「〜もまた（…ない）」というとき。",
      s: "否定文で「〜もまた…ない」は `either`。`too`・`also` は肯定文で使う。`neither` はそれだけで否定の意味をもつので、`not` といっしょには使わない（`Neither do I.` なら正しい）。",
      k: "否定文＋`either`（〜もまた…ない）" });

    /* ── 第2問 ── */
    q = S(2, "verb");
    q({ e: "The noise from the street [1] me from [2] last night.", j: "通りの騒音のせいで、昨夜は眠れなかった。",
      b: ["kept|prevented|stopped", "sleeping|falling asleep"],
      h: ["「騒音が、私を眠ることから遠ざけた」と考える。", "① は過去形。② は、前置詞 `from` のあとなので動名詞。"],
      s: "`keep[prevent, stop] O from doing`＝「O が〜するのをさまたげる」。物を主語にして「（物）のせいで、O は〜できない」と訳すと自然になる。`from` は前置詞なので、あとは動名詞。",
      k: "`keep[prevent] O from doing`（O に〜させない）" });
    q({ t: "nonf", e: "There is [1] [2] what will happen in the future.", j: "将来何が起こるかは、知りようがない。", vb: "know",
      b: ["no", "knowing"],
      h: "「〜することはできない」を表す `There is` の表現。",
      s: "`There is no doing`＝「〜することはできない」（＝`It is impossible to do`）。`There is no knowing …`・`There is no telling …` で「…は、だれにもわからない」。",
      k: "`There is no doing`（〜することはできない）" });
    q({ t: "noun", e: "Nobody knows the reason [1] her sudden [2].", j: "彼女が急にそう決めた理由は、だれも知らない。", vb: "decide",
      b: ["for", "decision"],
      h: ["① 「〜の理由」。", "② `decide`（決める）の名詞。"],
      s: "`the reason for`＋名詞＝「〜の理由」。うしろに文が続くときは `the reason why S V`。`decide`（決める）の名詞は `decision`（決定）。",
      k: "`the reason for`＋名詞（〜の理由）" });
    q({ e: "This path will [] you to the top of the hill.", j: "この小道を行けば、丘の頂上に出ます。",
      b: ["take|lead|bring|get"],
      h: "「この小道が、あなたを頂上へ連れていく」と考える。",
      s: "道や乗り物を主語にした文。`take[lead, bring] O to 〜`＝「O を〜へ連れていく」→「（その道を行けば）〜に出る」。`If you go along this path, you will get to …` と同じ意味。",
      k: "道・乗り物＋`take O to 〜`（〜に出る・着く）" });

    /* ── 第3問 ── */
    q = S(3, "write", { d: 2 });
    q({ q: "彼女は、友だちだと思っていた人にだまされた。", w: "she was|deceived|by a person|who|she thought|was|her friend", x: "whom",
      h: ["`a person` を、「友だちだと（彼女が）思っていた」で、うしろから説明する。", "`who` と `was her friend` のあいだに、`she thought` が入る。"],
      s: "`a person who was her friend`（友だちだった人）の `who` のすぐあとに、`she thought`（彼女は思った）が入りこんだ形。`who` は `was` の主語なので、`whom` にはしない。",
      k: "先行詞＋`who`＋S `think`＋V（S が〜だと思う人）" });
    q({ q: "母は夕食を作るのにいそがしくて、電話に出られなかった。", w: "my mother was|too|busy|cooking|dinner|to answer|the phone", x: "so", d: 1,
      h: "「いそがしすぎて〜できない」は `too … to do`。`busy` のあとは動名詞。",
      s: "`be busy doing`（〜するのにいそがしい）と `too … to do`（…すぎて〜できない）を組み合わせる。`so` を使うなら `so busy cooking dinner that she couldn't answer the phone` となる。",
      k: "`too busy doing to do`（〜するのにいそがしすぎて…できない）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "It is not easy to [] how useful a new medicine is.", tr: "新しい薬がどれだけ役に立つかを評価するのは、かんたんではない。",
      o: ["evaluate", "elevate", "encounter", "emerge"],
      s: "`evaluate`＝「〜を評価する」。<br>`elevate`＝〜を持ち上げる／`encounter`＝〜に出くわす／`emerge`＝現れる",
      k: "`evaluate`（〜を評価する）" });
    q({ e: "The restaurant has a good [] for its fresh fish.", tr: "そのレストランは、新鮮な魚で評判がよい。",
      o: ["reputation", "reservation", "recreation", "repetition"],
      s: "`reputation`＝「評判」。<br>`reservation`＝予約／`recreation`＝気晴らし・娯楽／`repetition`＝くり返し",
      k: "`reputation`（評判）" });
    q({ e: "The man [] that he had never seen the woman before.", tr: "その男は、その女性に一度も会ったことがないと主張した。",
      o: ["claimed", "composed", "classified", "commanded"],
      s: "`claim (that) S V`＝「〜だと主張する」。日本語の「クレーム（苦情）」とはちがう意味なので注意（「苦情を言う」は `complain`）。<br>`compose`＝〜を構成する／`classify`＝〜を分類する／`command`＝〜を命じる",
      k: "`claim`（〜だと主張する）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: P("<b>Work and Learn Abroad!</b><br>Our international internship program [1] young people with a chance to work in another country for two months. You can choose the workplace you like: a hotel, a school, or even a farm. It goes without [2] that speaking a foreign language every day will improve your communication skills. The program will also help you [3] what kind of job is right for you. In your free time, you can make friends with people from many countries and [4] their ways of life. Why don't you take your first step into the world with us?"),
      sx: JP("<b>海外で働いて、学ぼう！</b><br>私たちの国際インターンシップ・プログラムは、若者に、外国で2か月間働く機会を提供します。職場は、ホテル・学校、さらには農場まで、好きなところを選べます。毎日外国語を話せば、コミュニケーションの力がのびるのは言うまでもありません。また、自分にどんな仕事が向いているかを見つける助けにもなるでしょう。自由な時間には、いろいろな国の人と友だちになり、その人たちの暮らし方を体験できます。私たちといっしょに、世界への第一歩をふみ出してみませんか。"),
    });
    q({ t: "verb", q: "本文の空所①に入るものはどれか。", o: ["provides", "gives", "offers", "shows"],
      h: "うしろの `with` に注目。「人に物を与える」の形は、動詞によってちがう。",
      s: "`provide 人 with 物`＝「人に物を与える・提供する」。`give`・`offer`・`show` は〈動詞＋人＋物〉の形で、`with` は使わない。",
      k: "`provide 人 with 物`（人に物を提供する）" });
    q({ t: "nonf", q: "本文の空所②に入るものはどれか。", o: ["saying", "to say", "said", "speaking"],
      h: "「言うことなしですむ」→「言うまでもない」。",
      s: "`It goes without saying that S V`＝「〜は言うまでもない」。`without` は前置詞なので、うしろは動名詞。",
      k: "`It goes without saying that …`（…は言うまでもない）" });
    q({ t: "verb", q: "本文の空所③に入るものはどれか。", o: ["discover", "discovering", "discovered", "discovery"],
      h: "`help` のあとの形は？",
      s: "`help O (to) do`＝「O が〜するのを助ける・〜するのに役立つ」。`to` を付けても付けなくてもよい。`discover`＝〜を見つける。",
      k: "`help O (to) do`（O が〜するのに役立つ）" });
    q({ t: "verb", q: "本文の空所④に入るものはどれか。", o: ["experience", "experiencing", "experienced", "to experience"],
      h: "`and` が何と何をつないでいるかを考える。",
      s: "`you can <b>make</b> friends … and <b>experience</b> …`：`and` は、`can` に続く2つの動詞の原形をつないでいる。`experience` は、動詞で「〜を体験する」。",
      k: "`and` の前後は、同じ形にそろえる" });
    q({ q: "案内文の内容と合うものはどれか。", o: ["参加者は、好きな職場を選ぶことができる。", "外国語が得意な人だけが参加できる。", "外国で働く期間は、1年間である。", "自由な時間には、外国語の授業を受けなければならない。"],
      h: "`You can choose …` の文を読む。",
      s: "`You can choose the workplace you like`（好きな職場を選べる）とある。期間は `for two months`（2か月間）、参加できるのは `young people`（若者）で、外国語が得意かどうかは書かれていない。",
      k: "`the workplace you like`（あなたが好きな職場）" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット2
     ══════════════════════════════════════════════════════════════ */
  sets(2, [
    ["文法（えらぶ）", "in that・such a large amount of・what・if の省略・前置詞＋which", 5],
    ["文法（空所・書きかえ）", "a large number of・Nothing is so … as・having＋過去分詞・whoever", 5],
    ["英作文", "have O 過去分詞・not so much A as B", 4],
    ["語い", "attain・enhance・proceed", 3],
    ["会話（電話での問い合わせ）", "留学センターへの電話：ていねいな頼み方・現在完了・places to visit", 7],
  ]);
  (function () {
    const S = mk(2);
    /* ── 第1問 ── */
    let q = S(1, "relc");
    q({ e: "This tablet is better than my old one [] its battery lasts much longer.", tr: "このタブレットは、電池がずっと長もちするという点で、前のものよりよい。",
      o: ["in that", "in which", "so that", "unless"],
      h: "「〜という点で」を表す接続詞。",
      s: "`in that S V`＝「〜という点で、〜だから」。前置詞のあとに that 節が続く、めずらしい形。`in which` は関係代名詞なので、すぐ前に先行詞（場所・方法など）が必要。`so that`＝〜するように／`unless`＝〜しないかぎり。",
      k: "`in that S V`（〜という点で）" });
    q({ t: "noun", e: "We had never seen [] snow before.", tr: "私たちは、そんなに大量の雪を見たことがなかった。",
      o: ["such a large amount of", "such a large number of", "so a large amount of", "so large number of"],
      h: "`snow` は数えられない名詞。`such` と `so` では、語順がちがう。",
      s: "`snow` は数えられない名詞なので、`amount`（量）を使う（`number` は数えられる名詞に使う）。語順は `such`＋`a`＋形容詞＋名詞。`so` を使うなら `so large an amount of` となる。",
      k: "`such a large amount of`＋数えられない名詞" });
    q({ e: "[] this town needs most is a hospital.", tr: "この町がいちばん必要としているのは、病院だ。",
      o: ["What", "That", "Which", "Where"],
      h: "`needs` の目的語がない。",
      s: "`what`＝「〜するもの・こと」（＝`the thing(s) which`）。`What this town needs most`（この町が最も必要としているもの）が、文の主語になっている。`that` を接続詞とすると、うしろは完全な文でなければならない（ここでは `needs` の目的語がない）。",
      k: "関係代名詞 `what`（〜するもの・こと）" });
    q({ t: "subj", d: 2, e: "[] enough money with me yesterday, I would have bought the jacket.", tr: "昨日、お金を十分に持っていたら、そのジャケットを買っていたのに。",
      o: ["Had I had", "If I have", "Have I had", "Were I to have"],
      h: "`would have bought` から、過去の事実とちがう仮定だとわかる。`if` は省略されることがある。",
      s: "過去の事実とちがうことを仮定する<b>仮定法過去完了</b>：`If I had had …, I would have bought ….`。`if` を省略すると、`had` が前に出て `Had I had …` となる（1つ目の `Had` は助動詞、2つ目の `had` は「持つ」の過去分詞）。",
      k: "`Had I had …`＝`If I had had …`" });
    q({ d: 2, e: "I was surprised at the ease [] she solved the puzzle.", tr: "彼女がやすやすとパズルを解いたのには驚いた。",
      o: ["with which", "which", "that", "what"],
      h: "`with ease`＝「かんたんに」（＝`easily`）。",
      s: "`She solved the puzzle with ease.`（彼女はかんたんにパズルを解いた）の `ease` を、先行詞として前に出した形。`with` も関係代名詞の前に付いてくるので `with which`。うしろの `she solved the puzzle` が完全な文なので、`which`・`that`・`what` だけでは合わない。",
      k: "`the ease with which S V`（S が〜する容易さ）" });

    /* ── 第2問 ── */
    q = S(2, "noun");
    q({ e0: "Many tourists visit this island every summer.", e: "A large [] of tourists visit this island every summer.", tr: "毎年夏に、多くの観光客がこの島をおとずれる。",
      b: ["number"],
      h: "「数」を表す名詞。",
      s: "`a large number of`＋複数形の名詞＝「多くの〜」（＝`many`）。数えられない名詞なら `a large amount of`（＝`much`）。",
      k: "`a large number of`＋複数形（多くの〜）" });
    q({ t: "cmp", e0: "Health is the most important thing of all.", e: "[1] is so important [2] health.", tr: "健康ほど大切なものはない。",
      b: ["nothing", "as"],
      h: "「健康ほど大切なものは何もない」と言いかえる。",
      s: "`Nothing is so[as] … as A`＝「A ほど…なものはない」。原級を使って「A が最も…だ」の意味を表す。",
      k: "`Nothing is so[as] … as A`（A ほど…なものはない）" });
    q({ t: "nonf", e0: "He is proud that he won the race when he was young.", e: "He is proud of [1] [2] the race when he was young.", tr: "彼は、若いころにそのレースで優勝したことを、ほこりに思っている。",
      b: ["having", "won"],
      h: ["前置詞 `of` のあとなので、動名詞にする。", "「優勝した」のは、「ほこりに思っている」（今）よりも前のこと。"],
      s: "`of` のあとなので動名詞にする。「ほこりに思う」（今）より「優勝した」（若いころ）の方が前のことなので、<b>動名詞の完了形</b> `having`＋過去分詞を使う。`win` の過去分詞は `won`。",
      k: "`having`＋過去分詞（述語動詞より前のこと）" });
    q({ t: "relc", d: 2, e: "I will give this ticket to [] wants it.", j: "このチケットは、ほしい人ならだれにでもあげます。",
      b: ["whoever"],
      h: "「〜する人はだれでも」（＝`anyone who`）を1語で。",
      s: "`whoever`＋V＝「〜する人はだれでも」（＝`anyone who`）。`wants` の主語になるので、前置詞 `to` のあとでも `whomever` ではなく `whoever`。",
      k: "`whoever`＝`anyone who`" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "この着物をクリーニングしてもらうのに、いくらかかりましたか。", w: "how much|did it|cost you|to have|this kimono|cleaned", x: "cleaning", tail: "?", d: 2,
      h: ["「（人が）〜するのに（お金が）かかる」は `It costs 人 お金 to do`。", "着物は「クリーニングされる」もの。"],
      s: "`It costs 人 お金 to do`（人が〜するのに…（お金）がかかる）と、`have O 過去分詞`（O を〜してもらう）を組み合わせる。着物は「クリーニング<b>される</b>」ものなので、過去分詞 `cleaned`。",
      k: "`How much did it cost 人 to do?`・`have O 過去分詞`" });
    q({ q: "成功に必要なのは、才能というよりむしろ努力だ。", w: "what you need|for success|is|not so much|talent|as|effort", x: "than", d: 2,
      h: "「A というよりむしろ B」は `not so much A as B`。",
      s: "`not so much A as B`＝「A というよりむしろ B」。`B rather than A`（`effort rather than talent`）も同じ意味。主語の `What you need for success` は「成功のために必要なもの」。",
      k: "`not so much A as B`＝`B rather than A`" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "It took her ten years to [] her goal of becoming a pilot.", tr: "パイロットになるという目標を達成するのに、彼女は10年かかった。",
      o: ["attain", "attach", "attend", "attempt"],
      s: "`attain`＝「〜を達成する、〜に到達する」。<br>`attach`＝〜を取り付ける／`attend`＝〜に出席する／`attempt`＝〜を試みる",
      k: "`attain`（〜を達成する）" });
    q({ e: "Fresh herbs can [] the flavor of the soup.", tr: "新鮮なハーブは、スープの風味を高めることができる。",
      o: ["enhance", "entitle", "enable", "extend"],
      s: "`enhance`＝「〜を高める」。<br>`entitle`＝〜に権限を与える／`enable`＝〜を可能にする／`extend`＝〜を広げる・延長する",
      k: "`enhance`（〜を高める）" });
    q({ e: "After you show your ticket, please [] to Gate 5.", tr: "チケットを見せたら、5番ゲートへお進みください。",
      o: ["proceed", "perform", "produce", "propose"],
      s: "`proceed`＝「進む」。<br>`perform`＝〜を行う・演じる／`produce`＝〜を生産する／`propose`＝〜を提案する",
      k: "`proceed`（進む）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: DLG([
        ["Staff", "Good morning. This is the Blue Sky Study Center. How may I help you?"],
        ["Yuta", "Good morning. I'm planning to study in New Zealand next summer. [1]"],
        ["Staff", "Of course. We have a booklet about schools and host families. May I ask why you chose New Zealand?"],
        ["Yuta", "Well, [2]. I often watched TV programs about birds that live only in that country."],
        ["Staff", "That's wonderful. Have you decided which city to stay in?"],
        ["Yuta", "Not yet. Do you have any suggestions?"],
        ["Staff", "How about Dunedin? It's a quiet city by the sea, and [3]. You can even see penguins near the beach."],
        ["Yuta", "That sounds perfect!"],
      ]),
      sxT: "会話の訳",
      sx: JP("<b>係の人</b>：おはようございます。ブルースカイ留学センターです。どのようなご用件でしょうか。<br><b>ゆうた</b>：おはようございます。来年の夏に、ニュージーランドへ留学するつもりです。①現地の学校について、役に立つ情報をいただけますか。<br><b>係の人</b>：もちろんです。学校とホストファミリーについての冊子があります。なぜニュージーランドを選んだのか、うかがってもよろしいですか。<br><b>ゆうた</b>：ええと、②子どものころからずっと、野生の鳥に興味があるんです。その国にしかいない鳥についてのテレビ番組を、よく見ました。<br><b>係の人</b>：すばらしいですね。どの町に滞在するか、もう決めましたか。<br><b>ゆうた</b>：まだです。何かおすすめはありますか。<br><b>係の人</b>：ダニーデンはどうでしょう。海のそばの静かな町で、③おとずれるべき、おもしろい場所がたくさんあります。海岸の近くでは、ペンギンを見ることもできますよ。<br><b>ゆうた</b>：とてもよさそうですね！"),
    });
    q({ t: "write", q: "会話の①に入る文を作ろう。<br><b>「現地の学校について、役に立つ情報をいただけますか。」</b>", w: "could you|give me|some|useful information|about|schools there", x: "an", tail: "?",
      h: "`information` は、数えられない名詞。",
      s: "`Could you give me …?`＝「…をいただけますか」（ていねいな頼み方。`Can I have …?` でもよい）。`information` は数えられない名詞なので `an` は付けず、`some` を使う。",
      k: "`Could you give me some information about …?`" });
    q({ t: "write", q: "会話の②に入る文を作ろう。<br><b>「子どものころからずっと、野生の鳥に興味があるんです。」</b>", w: "I've been|interested|in|wild birds|since|I was|a child", x: "for",
      h: "「〜からずっと…している」は、現在完了形。",
      s: "「〜からずっと…している」は現在完了形。`be interested in`（〜に興味がある）を現在完了形にして `have been interested in`。`since`＋過去の文＝「〜したときからずっと」。`for` は「〜のあいだ（期間）」なので合わない。",
      k: "`have been … since S 過去形`（〜してからずっと…だ）" });
    q({ t: "write", q: "会話の③に入る文を作ろう。<br><b>「そこには、おとずれるべき、おもしろい場所がたくさんあります。」</b>", w: "it has|a lot of|interesting places|to visit", x: "visiting",
      h: "`it` は、その町のこと。「おとずれるべき場所」＝ 場所＋不定詞。",
      s: "不定詞の形容詞的用法：`places to visit`＝「おとずれる（べき）場所」。`it`（その町）を主語にして、`has`（〜がある）を使う。",
      k: "名詞＋`to do`（〜する（べき）…）" });
    q({ q: "会話の内容と合うものはどれか。", o: ["ゆうたは、どの町に滞在するかを、まだ決めていない。", "ゆうたは、ニュージーランドに行ったことがある。", "センターには、学校についての冊子がない。", "ゆうたは、にぎやかな都会をすすめられた。"],
      h: "町を決めたかと聞かれて、ゆうたはどう答えたか。",
      s: "`Have you decided which city to stay in?`（どの町に滞在するか決めましたか）に、`Not yet.`（まだです）と答えている。すすめられたのは `a quiet city by the sea`（海のそばの静かな町）。",
      k: "`Not yet.`（まだです）" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット3
     ══════════════════════════════════════════════════════════════ */
  sets(3, [
    ["文法（えらぶ）", "have O 原形・consist of・the ones・get O to do・resemble", 5],
    ["文法（空所に入力）", "wonder if・neither・those・いつも複数形の名詞", 4],
    ["英作文", "for 人 to do・How soon・How many days a week・完了不定詞", 7],
    ["語い", "affection・offend・adore", 3],
    ["読解（2人の人物）", "2人の人物の共通点を、表にまとめる", 6],
  ]);
  (function () {
    const S = mk(3);
    /* ── 第1問 ── */
    let q = S(1, "verb");
    q({ e: "I'll [] my brother carry these boxes upstairs.", tr: "この箱は、弟に2階へ運んでもらいます。",
      o: ["have", "get", "tell", "ask"],
      h: "`to` のない原形 `carry` が続くのは、どの動詞か。",
      s: "`have O 原形`＝「O に〜してもらう・〜させる」（使役動詞）。`get`・`tell`・`ask` は、`get[tell, ask] O to do` の形で `to` が必要。",
      k: "`have O 原形`（O に〜してもらう）" });
    q({ e: "Our basketball team [] twelve players.", tr: "私たちのバスケットボール部は、12人の選手から成る。",
      o: ["consists of", "is consisted of", "is consisting of", "consists in"],
      h: "状態を表す動詞は、進行形や受け身にしない。",
      s: "`consist of 〜`＝「〜から成る」。状態を表す動詞なので進行形にせず、自動詞なので受け身にもしない（受け身で言うなら `be made up of`・`be composed of`）。`consist in 〜` は「（本質などが）〜にある」。",
      k: "`consist of 〜`（〜から成る）は、進行形・受け身にしない" });
    q({ t: "noun", e: "These strawberries are much sweeter than [] I bought last week.", tr: "このいちごは、先週買ったものよりもずっと甘い。",
      o: ["the ones", "ones", "that", "it"],
      h: "前に出た複数の名詞を、代名詞で言いかえる。「どのいちごか」は決まっている。",
      s: "前に出た複数の名詞（`strawberries`）のくり返しをさける代名詞は `ones`。`I bought last week`（先週買った）で「どのいちごか」が決まるので、`the` を付けて `the ones`（`those` でもよい）。`that`・`it` は、単数のものを指す。",
      k: "`the ones`（限定された複数のものを指す）" });
    q({ e: "At last, we got him [] the truth.", tr: "私たちは、ついに彼に本当のことを話させた。",
      o: ["to tell", "tell", "told", "for telling"],
      h: "`get` を使って「O に〜させる」というときの形。",
      s: "`get O to do`＝「（説得などして）O に〜させる・〜してもらう」。`have`・`make`・`let` のうしろは原形だが、`get` には `to` が必要。",
      k: "`get O to do`（O に〜させる・〜してもらう）" });
    q({ e: "Everyone says that I [] my grandmother.", tr: "みんなが、私は祖母に似ていると言う。",
      o: ["resemble", "am resembling", "resemble to", "am resembled to"],
      h: "`resemble` は、状態を表す他動詞。",
      s: "`resemble`＝「〜に似ている」。状態を表すので進行形にせず、他動詞なので前置詞 `to` も付けない。`look like`・`take after` も「〜に似ている」。",
      k: "`resemble`＋O（〜に似ている）" });

    /* ── 第2問 ── */
    q = S(2, "noun");
    q({ t: "relc", e: "I [1] [2] she will like this present.", j: "彼女は、このプレゼントを気に入ってくれるかなあ。",
      b: ["wonder", "if|whether"],
      h: "「〜かなあ（と思う）」を表す動詞。",
      s: "`I wonder if[whether] S V`＝「〜かなあ（と思う）」。この `if` は「もし」ではなく「〜かどうか」。",
      k: "`I wonder if[whether] S V`（〜かなあ）" });
    q({ t: "cmp", e: "A: I can't swim very well.<br>B: [] can I. I need more practice.", j: "A：あまりうまく泳げないんだ。　B：私も。もっと練習しなくちゃ。",
      b: ["neither|nor"],
      h: "否定文を受けて「〜もまた…ない」。うしろが疑問文の語順になっている。",
      s: "否定文を受けて「〜もまた…ない」は `Neither[Nor]`＋助動詞＋S（うしろは疑問文と同じ語順）。＝`I can't, either.`。肯定文を受けて「〜もまた…だ」なら `So can I.`。",
      k: "`Neither[Nor] can I.`＝`I can't, either.`" });
    q({ e: "The ears of a rabbit are longer than [] of a cat.", j: "うさぎの耳は、ねこの耳よりも長い。",
      b: ["those"],
      h: "`the ears`（複数）のくり返しをさける代名詞。",
      s: "`the ears`（複数）のくり返しをさけるので `those`。単数の名詞なら `that` を使う（`The tail of a fox is longer than that of a rabbit.`）。",
      k: "`that of 〜`（単数）・`those of 〜`（複数）" });
    q({ e: "Where [] my glasses? I put them on the desk.", j: "私のめがねはどこ？ つくえの上に置いたのに。",
      b: ["are"],
      h: "`glasses` は、単数か複数か。",
      s: "`glasses`（めがね）・`scissors`（はさみ）・`pants`（ズボン）は、2つの部分でできているので<b>いつも複数形</b>。動詞も複数に合わせて `are`（代名詞も `them`）。数えるときは `a pair of glasses` と言う。",
      k: "`glasses`・`scissors`・`pants` は、いつも複数形" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "先生は、生徒たちに黒板が見えるように、わきへよけた。", w: "the teacher|stepped aside|for|the students|to see|the blackboard", x: "of",
      h: "「生徒たちが見るために」：だれが見るのかを、不定詞の前に置く。",
      s: "不定詞の動作をする人（意味上の主語）は、`for 人 to do` の形で前に置く。`for the students to see the blackboard`＝「生徒たちが黒板を見るために（見えるように）」。",
      k: "`for 人 to do`（人が〜するために）" });
    q({ q: "次の電車は、あとどのくらいで来ますか。", w: "how|soon|will|the next train|come", x: "long", tail: "?",
      h: "「あとどのくらいで」は、`How` ＋ 何？",
      s: "「（今から）あとどのくらいで」は `How soon …?`。`How long …?` は「どのくらいの間（期間）」、`How often …?` は「何回くらい（回数）」。",
      k: "`How soon …?`（あとどのくらいで…か）" });
    q({ q: "あなたは週に何日、部活動がありますか。", w: "how many|days|a week|do you have|club activities", x: "for", tail: "?",
      h: "「1週間につき」は `a week`。",
      s: "「1週間につき」は `a week`（この `a` は `per`＝「〜につき」の意味）。`How many days a week`（週に何日）をひとかたまりで文の頭に置き、そのあとに疑問文の語順を続ける。",
      k: "`How many 〜 a week …?`（週にいくつの〜…か）" });
    q({ q: "この寺は、1000年以上前に建てられたと言われている。", w: "this temple|is said|to have been|built|more than|a thousand years|ago", x: "to be", d: 2,
      h: "「言われている」（今）より前に「建てられた」。",
      s: "`S is said to do`＝「S は〜すると言われている」。「建てられた」のは「言われている」（今）より前のことなので、<b>完了不定詞</b> `to have`＋過去分詞。さらに受け身なので `to have been built`。",
      k: "`S is said to have 過去分詞`（S は〜したと言われている）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "The old man showed deep [] for his dog. He talked to it all day long.", tr: "その老人は、飼い犬に深い愛情を示した。一日中、犬に話しかけていた。",
      o: ["affection", "infection", "function", "connection"],
      s: "`affection`＝「愛情」。<br>`infection`＝感染／`function`＝機能／`connection`＝つながり",
      k: "`affection`（愛情）" });
    q({ e: "I'm sorry. I didn't mean to [] you with my joke.", tr: "ごめんなさい。冗談で、あなたを不快にさせるつもりはなかったのです。",
      o: ["offend", "oppose", "object", "oblige"],
      s: "`offend`＝「〜を不快にさせる・怒らせる」。<br>`oppose`＝〜に反対する／`object (to 〜)`＝（〜に）反対する／`oblige`＝〜に義務づける",
      k: "`offend`（〜を不快にさせる）" });
    q({ e: "The children [] their kind teacher. They follow her everywhere.", tr: "子どもたちは、そのやさしい先生が大好きだ。どこへでもついていく。",
      o: ["adore", "restore", "deplore", "adhere to"],
      s: "`adore`＝「〜が大好きである・〜を崇拝する」。<br>`restore`＝〜を回復させる・元にもどす／`deplore`＝〜を嘆く／`adhere to 〜`＝〜に固執する・くっつく",
      k: "`adore`（〜が大好きである）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: P("Ellen Frost and Mary Stone were both great marathon runners, and their lives were surprisingly similar. Frost won her first gold medal in 1924, and Stone won hers exactly fifty years later. As children, both of them ran to school every day because there was no bus in their villages. After becoming famous, Frost used her prize money to build a sports park for children. Stone, too, spent the money she had won on opening a running school for young people. Sadly, both of them had to stop running for the same reason: a knee injury. What is more, they both ran their last race on a Sunday.") +
        '<table class="dtab"><tr><th></th><th>Ellen Frost</th><th>Mary Stone</th></tr><tr><th>First gold medal</th><td>1924</td><td>' + blk(1) + '</td></tr><tr><th>As a child</th><td colspan="2">ran to school every day</td></tr><tr><th>After becoming famous</th><td colspan="2">' + blk(2) + '</td></tr><tr><th>Why she stopped running</th><td colspan="2">' + blk(3) + "</td></tr></table>",
      sx: JP("エレン・フロストとメアリー・ストーンは、2人ともすぐれたマラソン選手で、その人生は驚くほど似ていた。フロストは1924年にはじめて金メダルをとり、ストーンはそのちょうど50年後に、はじめて金メダルをとった。子どものころ、村にはバスがなかったので、2人とも毎日走って学校に通った。有名になったあと、フロストは賞金を使って、子どものためのスポーツ公園を作った。ストーンも、賞金を使って、若者のためのランニング教室を開いた。残念なことに、2人とも同じ理由、つまりひざのけがのために、走るのをやめなければならなかった。さらに、2人が最後のレースを走ったのは、どちらも日曜日だった。"),
    });
    q({ q: "表の①に入る年はどれか。", o: ["1934", "1954", "1974", "1994"], a: 2, fix: true,
      h: "`exactly fifty years later`＝「ちょうど50年後に」。",
      s: "フロストが最初の金メダルをとったのが1924年。ストーンは `exactly fifty years later`（ちょうど50年後）なので、<b>1974年</b>。",
      k: "`exactly fifty years later`（ちょうど50年後に）" });
    q({ q: "表の②に入るものはどれか。", o: ["used her prize money for young people", "became a teacher at a village school", "built a new road to her village", "wrote a book about marathon running"],
      h: "2人とも、賞金を何に使ったか。",
      s: "フロストは「子どものためのスポーツ公園」、ストーンは「若者のためのランニング教室」に賞金を使った。共通するのは `used her prize money for young people`（賞金を若い人たちのために使った）。",
      k: "2つの例に共通することをまとめる" });
    q({ q: "表の③に入るものはどれか。", o: ["because she hurt her knee", "because she wanted to start a company", "because she lost an important race", "because she had to move to another country"],
      h: "`for the same reason`（同じ理由で）のあとを読む。",
      s: "`for the same reason: a knee injury`（同じ理由＝ひざのけが）とある。`a knee injury` を `she hurt her knee`（ひざを痛めた）と言いかえている。",
      k: "`a knee injury`＝ひざのけが（コロン「:」のあとは、くわしい説明）" });
    q({ q: "表にまとめたことのほかに、2人に共通するとして本文に書かれているのはどれか。", o: ["最後のレースを走ったのが、同じ曜日だった。", "はじめて金メダルをとった年が、同じだった。", "同じ村で生まれた。", "同じ学校に通っていた。"],
      h: "`What is more`（さらに）のあとを読む。",
      s: "最後の文に `they both ran their last race on a Sunday`（2人とも、最後のレースを走ったのは日曜日だった）とある。`What is more`＝「さらに、そのうえ」。",
      k: "`What is more`（さらに）" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット4
     ══════════════════════════════════════════════════════════════ */
  sets(4, [
    ["文法（動詞の形）", "need doing・get O 過去分詞・will be doing・stop to do", 5],
    ["文法（書きかえ・誤り）", "Shall I・without・at one's best・no bigger than・spend 時間 doing・during", 7],
    ["英作文", "two hours late・I wonder why", 4],
    ["語い", "geography・potential・enroll", 3],
    ["読解（意見文）", "海を守るために：I don't think・need to do・by doing", 7],
  ]);
  (function () {
    const S = mk(4);
    /* ── 第1問 ── */
    let q = S(1, "nonf", { ins: "動詞を<b>正しい形</b>にして、空所に入力してください（2語以上になることもあります）" });
    q({ e: "Your bike is covered with mud. It needs [].", j: "きみの自転車はどろだらけだ。洗う必要がある。", vb: "wash",
      b: ["washing|to be washed"],
      h: "自転車は「洗われる」側。`need` のあとの動名詞は、受け身の意味をふくむ。",
      s: "`need doing`＝「〜される必要がある」（＝`need to be done`）。主語の自転車は「洗われる」側だが、`need` のあとの動名詞は受け身の意味をふくむので、`washing` だけでよい。",
      k: "`need doing`＝`need to be done`（〜される必要がある）" });
    q({ t: "verb", e: "Be careful not to get your fingers [] in the door.", j: "ドアに指をはさまれないように、気をつけて。", vb: "catch",
      b: ["caught"],
      h: "指は「はさまれる」側。",
      s: "`get O 過去分詞`＝「O を〜される」（いやなことをされる）。指は「はさまれる」側なので、過去分詞 `caught`。「O を〜してもらう」の意味でも使う（`get my hair cut`＝髪を切ってもらう）。",
      k: "`get O 過去分詞`（O を〜される・〜してもらう）" });
    q({ t: "tense", e: "It's eleven at night in London. My host family will [] now.", j: "ロンドンは夜の11時だ。ホストファミリーは、今ごろ眠っているだろう。", vb: "sleep",
      b: ["be sleeping"],
      h: "「今ごろ〜しているだろう」：`will` のあとに、進行形を続ける。",
      s: "`will be doing`＝「（今ごろ）〜しているだろう」。`will` は、今のことについて「〜だろう」と推測するときにも使う。",
      k: "`will be doing`（今ごろ〜しているだろう）" });
    q({ e: "Before you press the button, stop [] for a moment.", j: "ボタンを押す前に、立ち止まって少し考えなさい。", vb: "think",
      b: ["to think|and think"],
      h: "「考えるのをやめる」ではなく「考えるために立ち止まる」。",
      s: "`stop to do`＝「立ち止まって〜する、〜するために（していることを）やめる」。`stop doing` は「〜するのをやめる」なので、`stop thinking` では「考えるのをやめる」になってしまう。",
      k: "`stop to do`（立ち止まって〜する）と `stop doing`（〜するのをやめる）" });

    /* ── 第2問 ── */
    q = S(2, "cmp");
    q({ t: "tense", e0: "Do you want me to open the window?", e: "[1] [2] open the window?", tr: "窓を開けましょうか。",
      b: ["shall|should", "I"],
      h: "「（私が）〜しましょうか」と申し出る言い方。",
      s: "`Shall[Should] I …?`＝「（私が）…しましょうか」（申し出）。`Do you want me to do?`・`Would you like me to do?` と同じ意味。",
      k: "`Shall I …?`＝`Do you want me to …?`" });
    q({ t: "subj", e0: "If I had not had your help, I could not have finished the work.", e: "[] your help, I could not have finished the work.", tr: "あなたの助けがなかったら、私はその仕事を終えられなかっただろう。",
      b: ["without"],
      h: "「〜がなかったら」を1語の前置詞で。",
      s: "`without 〜` が if 節のかわりをして「〜がなかったら」の意味になる。うしろの `could not have finished` から、過去の事実とちがう仮定（仮定法過去完了）だとわかる。`But for 〜`・`If it had not been for 〜` も同じ意味。",
      k: "`Without 〜, S could have 過去分詞`（〜がなかったら…だっただろう）" });
    q({ e0: "The roses in this garden are most beautiful now.", e: "The roses in this garden are at [1] [2] now.", tr: "この庭のバラは、今がいちばん美しい（見ごろだ）。",
      b: ["their", "best"],
      h: "「いちばんよい状態で」＝ `at one's` ＋ `good` の最上級。",
      s: "`at one's best`＝「いちばんよい状態で、（花が）見ごろで」。主語が `the roses`（複数）なので `their`。",
      k: "`at one's best`（いちばんよい状態で・見ごろで）" });
    q({ e0: "This camera is no bigger than a matchbox.", e: "This camera is as [1] [2] a matchbox.", tr: "このカメラは、マッチ箱と同じくらい小さい。",
      b: ["small", "as"],
      h: "`no bigger than` は「〜より大きいということはまったくない」→ 同じくらい小さい。",
      s: "`no bigger than A`＝「A より大きいということはまったくない」→「A と同じくらい小さい」＝`as small as A`。`no`＋比較級＋`than` は、反対の意味の語を使った `as … as` と同じになる。",
      k: "`no bigger than`＝`as small as`" });
    q({ t: "nonf", e: "My sister «1|spends» «2|most of» her free time «3|to help» «4|sick animals».", tr: "姉は、自由な時間のほとんどを、病気の動物の世話に使っている。", a: 2,
      fin: "My sister spends most of her free time <b>helping</b> sick animals.",
      h: "`spend 時間` のあとの動詞の形は？",
      s: "`spend 時間 (in) doing`＝「〜することに時間を使う」。③の `to help` を <b>`helping`</b> に直す。",
      k: "`spend 時間 (in) doing`（〜して時間をすごす）" });
    q({ t: "relc", e: "«1|While» his stay in Kyoto, he «2|visited» «3|as many» temples «4|as he could».", tr: "京都に滞在しているあいだ、彼はできるだけ多くの寺をおとずれた。", a: 0,
      fin: "<b>During</b> his stay in Kyoto, he visited as many temples as he could.",
      h: "`his stay in Kyoto` は、文か名詞か。",
      s: "`while` は接続詞なので、うしろに文（S V）が続く。`his stay`（名詞）が続くときは、前置詞の `during`。①の `While` を <b>`During`</b> に直す（`while` を使うなら `While he was staying in Kyoto`）。",
      k: "`while`＋文 ／ `during`＋名詞" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "大雪のため、列車は2時間遅れて着いた。", w: "the train|arrived|two hours|late|because of|the heavy snow", x: "because", alt: ["because of|the heavy snow|the train|arrived|two hours|late"],
      h: "「2時間」は「遅れて」の前に置く。",
      s: "「2時間遅れて」は、程度を表す `two hours` を `late` の<b>前</b>に置く。うしろが名詞（`the heavy snow`）なので、`because` ではなく `because of`。",
      k: "`two hours late`（2時間遅れて）・`because of`＋名詞" });
    q({ q: "どうして彼女は、あんなばかげたうそをついたのだろう。", w: "I wonder|why|she|told|such|a silly lie", x: "so",
      h: "「どうして〜なのだろう」は `I wonder why`。うしろは、ふつうの文の語順。",
      s: "`I wonder why S V`＝「どうして〜なのだろう」。`why` のあとは、ふつうの文の語順（間接疑問）。`such`＋`a`＋形容詞＋名詞（`so` を使うなら `so silly a lie`）。",
      k: "`I wonder why S V`・`such a`＋形容詞＋名詞" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "The island's [] is full of variety. It has high mountains, deep valleys, and long beaches.", tr: "その島の地形は変化に富んでいる。高い山、深い谷、長い砂浜がある。",
      o: ["geography", "biography", "autobiography", "calligraphy"],
      s: "`geography`＝「地形、地理（学）」。<br>`biography`＝伝記／`autobiography`＝自伝／`calligraphy`＝書道<br>（`-graphy` は「書いたもの・記録」。`geo-` は「土地」、`bio-` は「命」、`auto-` は「自分」）",
      k: "`geography`（地形・地理）" });
    q({ e: "The company gave free samples to [] customers.", tr: "その会社は、客になりそうな人たちに、無料の見本を配った。",
      o: ["potential", "partial", "precise", "positive"],
      s: "`potential`＝「（これから）〜になる可能性のある、潜在的な」。<br>`partial`＝部分的な／`precise`＝正確な／`positive`＝積極的な",
      k: "`potential`（可能性のある・潜在的な）" });
    q({ e: "She decided to [] in a cooking course at the community center.", tr: "彼女は、市民センターの料理コースに申しこむことにした。",
      o: ["enroll", "enchant", "encounter", "ensure"],
      s: "`enroll in 〜`＝「〜に入学する・登録する」。<br>`enchant`＝〜を魅了する／`encounter`＝〜に出会う／`ensure`＝〜を確実にする<br>（`engage in 〜`＝〜に従事する、とも区別しよう）",
      k: "`enroll in 〜`（〜に入学・登録する）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: P("[1]. Every year, millions of tons of plastic waste flow into the sea, and many sea animals eat it by mistake. Of course, companies cannot stop using plastic all at once, because [2] and plastic is cheap. However, we customers have the power to change them. We can send companies a message [3]. If more and more people do the same thing, companies will have to find new materials."),
      sx: JP("①私たちが海を守るために十分なことをしているとは、私は思わない。毎年、何百万トンものプラスチックごみが海に流れこみ、多くの海の生き物が、あやまってそれを食べている。もちろん、②企業は利益を上げる必要があり、プラスチックは安いので、すぐに使うのをやめることはできない。しかし、私たち客には、企業を変える力がある。③「プラスチック不使用」と表示された商品を選ぶことによって、企業にメッセージを送ることができる。もっと多くの人が同じことをすれば、企業は新しい材料を見つけなければならなくなるだろう。"),
    });
    q({ t: "write", q: "本文の①に入る文を作ろう。<br><b>「私たちが海を守るために十分なことをしているとは、私は思わない。」</b>", w: "I don't|think|we are|doing|enough|to protect|the sea", x: "for",
      h: "「〜とは思わない」は、前の `think` の方を否定する。",
      s: "「〜とは思わない」は、ふつう `I don't think (that) …` のように<b>前の `think` の方を否定</b>する。`enough to do`＝「〜するのに十分なこと」。",
      k: "`I don't think (that) S V`（〜とは思わない）" });
    q({ t: "write", q: "本文の②に入る部分を作ろう。<br><b>「企業（彼ら）は利益を上げる必要がある」</b>", w: "they|need|to make|a profit", x: "making", lead: "…, because", tail: "and plastic is cheap.",
      h: "「〜する必要がある」は `need` ＋ 何？",
      s: "`need to do`＝「〜する必要がある」。`make a profit`＝「利益を上げる」。人が主語の `need doing`（〜される必要がある）とは意味がちがうので、`making` は使わない。",
      k: "`need to do`・`make a profit`（利益を上げる）" });
    q({ t: "write", q: "本文の③に入る部分を作ろう。<br><b>「『プラスチック不使用』と表示された商品を選ぶことによって」</b>", w: "by|choosing|products|labeled|“plastic-free”", x: "labeling", lead: "We can send companies a message",
      h: ["「〜することによって」は `by doing`。", "商品は「表示される」もの。"],
      s: "`by doing`＝「〜することによって」。`products labeled “plastic-free”`＝「『プラスチック不使用』と表示された商品」（過去分詞が、うしろから名詞を説明する）。商品は「表示<b>される</b>」ものなので過去分詞。",
      k: "名詞＋過去分詞（〜された…）・`by doing`（〜することによって）" });
    q({ q: "筆者の考えと合うものはどれか。", o: ["客が商品の選び方を変えれば、企業も変わっていくだろう。", "企業は、今すぐプラスチックを使うのをやめられるはずだ。", "プラスチックのごみは、もう海に流れこんでいない。", "安い商品を選ぶことが、海を守ることにつながる。"],
      h: "`However` のあとに、筆者の言いたいことがある。",
      s: "`we customers have the power to change them`（私たち客には、企業を変える力がある）と、最後の文 `If more and more people do …, companies will have to find new materials.` が筆者の考え。",
      k: "`However`（しかし）のあとに、筆者の主張が来ることが多い" });
  })();

  /* ── 仕上げ ── */
  window.MCL_DATA = SJ.finalize({ F, T, CONST: { mass: [], other: [] }, FORM, SETS, GRP, GRPK, GRPSUB, GCOL, Q, BY: {}, VERSION: 1, finalize: SJ.finalize, kit: { mk, sets, P, DLG, JP, blk } });
})();
