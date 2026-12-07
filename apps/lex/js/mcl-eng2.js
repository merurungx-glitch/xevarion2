/* ============================================================
   MagiLex — mcl-eng2.js（英語の基礎セット5〜8・2026-12-07 新規）
   ・書き方・決まりは mcl-eng.js の頭のとおり（英文・資料は、すべて新しく書いたもの。本や試験の名前は出さない。波かっこは書かない）
   ============================================================ */
(function () {
  "use strict";
  const D = window.MCL_DATA;
  if (!D || !D.kit || !D.kit.sets) return;
  const { mk, sets, P, DLG, JP } = D.kit;

  /* ══════════════════════════════════════════════════════════════
     基礎セット5
     ══════════════════════════════════════════════════════════════ */
  sets(5, [
    ["文法（えらぶ）", "分詞構文の受け身・lie と lay・smell＋形容詞", 5],
    ["文法（空所・誤り）", "I wish・the third deepest・What …・a number of・to live in", 6],
    ["英作文", "be used to being 過去分詞・関係副詞 where", 4],
    ["語い（争い）", "compete・dominate・dispute", 3],
    ["資料（図書館のアンケート）", "グラフと5人のコメントを読み取る", 5],
  ]);
  (function () {
    const S = mk(5);
    /* ── 第1問 ── */
    let q = S(1, "verb");
    q({ t: "nonf", d: 2, e: "When [] that the game was canceled, the boys looked disappointed.", tr: "試合が中止になったと聞かされて、少年たちはがっかりしたようすだった。",
      o: ["told", "telling", "to tell", "having told"],
      h: "少年たちは「話した」側か、「話された（聞かされた）」側か。",
      s: "`When they were told that …` の `they were` を省略した形（受け身の分詞構文の前に `when` が残ったもの）。少年たちは「話<b>された</b>（聞かされた）」側なので、過去分詞 `told`。",
      k: "`When`＋過去分詞（〜されたとき）＝ 受け身の分詞構文" });
    q({ e: "The cat has been [] on the sofa since this morning.", tr: "そのねこは、今朝からずっとソファーの上でねそべっている。",
      o: ["lying", "laying", "lied", "laid"],
      h: "「横になる」は自動詞。目的語がないことに注目。",
      s: "「横になる」は自動詞 `lie`（lie – lay – lain – lying）。`lay`（lay – laid – laid – laying）は「〜を横にする・置く」という他動詞で、目的語が必要。`lied` は「うそをつく」の `lie`（lie – lied – lied – lying）の過去形。",
      k: "`lie`（横になる）：lie – lay – lain – lying" });
    q({ e: "This bread smells []. Where did you buy it?", tr: "このパンは、とてもいいにおいがする。どこで買ったの？",
      o: ["wonderful", "wonderfully", "wonder", "to wonder"],
      h: "`smell` のあとは、主語のようすを表す語（補語）。",
      s: "`smell`＋形容詞＝「〜なにおいがする」（SVC の文型）。主語のようすを表すので、副詞ではなく形容詞。`look`（〜に見える）・`taste`（〜な味がする）・`sound`（〜に聞こえる）・`feel`（〜な感じがする）も同じ形。",
      k: "`smell`＋形容詞（〜なにおいがする）" });
    q({ t: "nonf", e: "[] from an airplane, the island looks like a heart.", tr: "飛行機から見ると、その島はハートの形に見える。",
      o: ["Seen", "Seeing", "To see", "Having seen"],
      h: "主語の `the island` は「見る」側か、「見られる」側か。",
      s: "主語の `the island`（島）は「見<b>られる</b>」側なので、受け身の分詞構文 `(Being) Seen`。`When it is seen from an airplane` と同じ意味。",
      k: "過去分詞で始まる分詞構文（〜されると）" });
    q({ e: "Please [] the baby on the bed. She is sleeping.", tr: "赤ちゃんをベッドに寝かせてください。眠っているから。",
      o: ["lay", "lie", "lying", "lain"],
      h: "うしろに目的語 `the baby` がある。",
      s: "うしろに目的語 `the baby` があるので、他動詞 `lay`（〜を横にする・置く）。`lie` は自動詞なので、目的語をとらない。",
      k: "`lay`＋O（O を横にする・置く）" });

    /* ── 第2問 ── */
    q = S(2, "noun");
    q({ t: "subj", e: "I wish I [1] not [2] such a thing to her.", j: "彼女にあんなことを言わなければよかったなあ。", vb: "say",
      b: ["had", "said"],
      h: "「（あのとき）〜しなければよかった」＝ 過去の事実とちがう願い。",
      s: "`I wish S had 過去分詞`＝「（あのとき）〜していたらなあ」（過去の事実とちがう願い）。否定なら `had not`＋過去分詞。今のことについての願いなら `I wish S 過去形`。",
      k: "`I wish S had 過去分詞`（〜していたらなあ）" });
    q({ t: "cmp", e: "This is the [1] [2] lake in the country.", j: "これは、国内で3番目に深い湖だ。",
      b: ["third", "deepest"],
      h: "「〜番目に…な」は、`the`＋序数（first・second …）＋最上級。",
      s: "「〜番目に…な」は `the`＋序数＋最上級：`the third deepest`（3番目に深い）・`the second largest`（2番目に大きい）。",
      k: "`the`＋序数＋最上級（〜番目に…な）" });
    q({ t: "relc", e: "[1] surprised me [2] that he spoke five languages.", j: "私が驚いたのは、彼が5か国語を話すことだった。",
      b: ["what", "was"],
      h: ["① 「（私を）驚かせたこと」。先行詞をふくむ関係代名詞。", "② 過去の文。"],
      s: "`What surprised me`（私を驚かせたこと）が主語。「〜だった」なので、動詞は `was`。`What … is[was] that 〜`＝「…なのは、〜ということだ（だった）」。",
      k: "`What surprised me was that …`（私が驚いたのは…だった）" });
    q({ e: "«1|A number of» visitors «2|was» «3|waiting» in front of the gate «4|before» the park opened.", tr: "公園が開く前に、多くの客が門の前で待っていた。", a: 1,
      fin: "A number of visitors <b>were</b> waiting in front of the gate before the park opened.",
      h: "`a number of 〜` は、単数あつかいか、複数あつかいか。",
      s: "`a number of`＋複数形＝「多くの〜」は<b>複数</b>あつかい。②の `was` を <b>`were`</b> に直す。`the number of 〜`（〜の数）は単数あつかいなので、区別しよう。",
      k: "`a number of 〜` は複数・`the number of 〜` は単数" });
    q({ t: "nonf", e: "This old house «1|is» «2|large» and very «3|comfortable» «4|to live».", tr: "この古い家は広くて、とても住みごこちがよい。", a: 3,
      fin: "This old house is large and very comfortable <b>to live in</b>.",
      h: "`live` と `this old house` をつなげて文を作ってみる。",
      s: "`live in this house`（この家に住む）の `in` のうしろの名詞が主語になった形なので、`in` が残る → `be comfortable to live in`（住むのにここちよい）。④の `to live` を <b>`to live in`</b> に直す。",
      k: "`be comfortable to live in`（前置詞が残る）" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "その俳優は、写真をとられることに慣れているようだ。", w: "the actor|appears|to be|used to|being|photographed", x: "photographing", d: 2,
      h: ["「〜のようだ」は `appear to be …`。", "「とられる」ことに慣れている ＝ `used to` ＋ 動名詞の受け身。"],
      s: "`appear to be …`＝「…のようだ」・`be used to`＋名詞・動名詞＝「〜に慣れている」（`be accustomed to` も同じ）。「写真をとら<b>れる</b>こと」なので、動名詞の受け身 `being`＋過去分詞。",
      k: "`be used to being 過去分詞`（〜されるのに慣れている）" });
    q({ q: "ここは、私たちが毎年夏をすごす村です。", w: "this is|the village|where|we|spend|every summer", x: "which",
      h: "先行詞は場所。うしろの文に、名詞は欠けているか。",
      s: "先行詞が場所（`the village`）で、うしろが完全な文（`we spend every summer`）なので、関係副詞 `where`。`which` を使うなら `in which` とする。",
      k: "場所＋`where S V`（S が〜する場所）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "Several stores in this area [] for customers by cutting their prices.", tr: "この地域のいくつかの店は、値下げをして客をうばい合っている。",
      o: ["compete", "compose", "complete", "compare"],
      s: "`compete for 〜`＝「〜を求めて競争する」。<br>`compose`＝〜を構成する・作曲する／`complete`＝〜を完成させる／`compare`＝〜を比較する",
      k: "`compete for 〜`（〜を求めて競争する）" });
    q({ e: "A few large companies [] the market, so it is hard for small ones to survive.", tr: "いくつかの大企業が市場を支配しているので、小さな会社が生き残るのはむずかしい。",
      o: ["dominate", "donate", "decorate", "delay"],
      s: "`dominate`＝「〜を支配する」。<br>`donate`＝〜を寄付する／`decorate`＝〜をかざる／`delay`＝〜を遅らせる",
      k: "`dominate`（〜を支配する）" });
    q({ e: "The two countries have had a long [] over the island.", tr: "その2つの国は、その島をめぐって長いあいだ争っている。",
      o: ["dispute", "display", "disguise", "disaster"],
      s: "`dispute over 〜`＝「〜をめぐる争い・論争」。<br>`display`＝展示／`disguise`＝変装／`disaster`＝災害",
      k: "`dispute over 〜`（〜をめぐる争い）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      fig: "engbar",
      ctx: "市の図書館が、利用者に「不満に思っていること」をたずねるアンケートをしました。グラフは答えた人の数、下は5人のコメントです。" +
        P("<b>A:</b> I want more comic books for small children.<br><b>B:</b> Some people talk loudly, but the staff never stop them.<br><b>C:</b> The chairs are too hard to sit on for a long time.<br><b>D:</b> We can keep books for only ten days. I'd like to keep them longer.<br><b>E:</b> There are few books written in foreign languages.", "dlg"),
      sxT: "コメントの訳",
      sx: JP("<b>A</b>：小さな子ども向けのまんがを、もっとふやしてほしい。<br><b>B</b>：大きな声で話す人がいるのに、職員が注意しない。<br><b>C</b>：いすがかたくて、長い時間すわっていられない。<br><b>D</b>：本を10日間しか借りられない。もっと長く借りたい。<br><b>E</b>：外国語で書かれた本が、ほとんどない。"),
    });
    q({ q: "本の種類について不満を述べている人は、何人いるか。", o: ["1人", "2人", "3人", "4人"], a: 1, fix: true,
      h: "5つのコメントを、「建物・設備」「本」「運営のしかた」に分けてみる。",
      s: "A（子ども向けのまんががもっとほしい）と E（外国語の本が少ない）の<b>2人</b>。B はマナーへの注意、C はいす（設備）、D は貸し出しの期間について述べている。",
      k: "`few`（ほとんどない）・`more`（もっと多くの）に注目" });
    q({ q: "グラフで人数が最も多かった不満に当てはまるコメントは、どれとどれか。", o: ["B と D", "A と E", "A と C", "C と D"],
      h: "グラフで最も多いのは `Rules and service`（きまりとサービス）。",
      s: "最も多いのは `Rules and service`（きまりとサービス＝運営のしかた）。B（職員が注意しない）と D（貸し出しの期間が短い）が、これに当てはまる。",
      k: "グラフの項目の名前と、コメントの内容を結びつける" });
    q({ q: "グラフとコメントから言えることはどれか。", o: ["図書館の運営のしかたに不満をもつ人が、最も多い。", "本の種類に不満をもつ人が、最も多い。", "建物や設備に不満をもつ人は、1人もいない。", "ほとんどの人が、今の図書館に満足している。"],
      h: "いちばん長い棒はどれか。",
      s: "`Rules and service` の35人が最も多く、`Books`（27人）・`Building`（16人）と続く。C のコメント（いすがかたい）は、建物・設備への不満。",
      k: "グラフは、いちばん大きいもの・小さいものから読む" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット6
     ══════════════════════════════════════════════════════════════ */
  sets(6, [
    ["文法（えらぶ）", "完了形の受け身・deny doing・marry・as if", 4],
    ["文法（空所・誤り）", "比例の as・間接疑問・whether or not・bored・propose that", 7],
    ["英作文", "not having 過去分詞・If it had not been for", 4],
    ["語い（環境）", "drought・sustain・reproduce", 3],
    ["読解（2人の意見）", "英語をすべての生徒が学ぶべきか：共通する考えと、ちがう考え", 5],
  ]);
  (function () {
    const S = mk(6);
    /* ── 第1問 ── */
    let q = S(1, "tense");
    q({ e: "My bike [] yet, so I have to walk to school.", tr: "自転車がまだ修理されていないので、歩いて学校へ行かなければならない。",
      o: ["hasn't been repaired", "hasn't repaired", "isn't repairing", "doesn't repair"],
      h: "自転車は「修理する」側か、「修理される」側か。",
      s: "自転車は「修理<b>される</b>」側で、「まだ〜されていない」（現在完了の否定）なので、`have not been`＋過去分詞（完了形の受け身）。",
      k: "`have been`＋過去分詞（完了形の受け身）" });
    q({ t: "nonf", e: "The boy denied [] the window.", tr: "少年は、窓を割ったことを否定した。",
      o: ["having broken", "to have broken", "to break", "of breaking"],
      h: "`deny` は、不定詞と動名詞のどちらをとるか。",
      s: "`deny` は動名詞をとる動詞（不定詞は続かない）。「割った」のは「否定した」より前のことなので、動名詞の完了形 `having broken`（`deny breaking` でもよい）。動名詞だけをとる動詞は、`enjoy`・`finish`・`avoid`・`mind`・`admit` など。",
      k: "`deny doing[having 過去分詞]`（〜したことを否定する）" });
    q({ t: "verb", e: "My aunt has decided [] a man she met in Canada.", tr: "おばは、カナダで出会った男性と結婚することに決めた。",
      o: ["to marry", "to marry with", "marrying", "getting married with"],
      h: "`decide` のあとの形と、`marry` の使い方の2つを考える。",
      s: "`decide` は不定詞をとる（`decide to do`）。`marry` は「〜と結婚する」という他動詞なので、`with` は付けない（`get married to 〜` という言い方もある）。",
      k: "`decide to do`・`marry 人`（with は付けない）" });
    q({ t: "subj", e: "He talks as if he [] everything about this town, but he moved here only last week.", tr: "彼はこの町のことを何でも知っているかのように話すが、先週引っこしてきたばかりだ。",
      o: ["knew", "knows", "has known", "will know"],
      h: "本当は、何でも知っているわけではない。",
      s: "`as if S 過去形`＝「まるで〜であるかのように」（今の事実とちがうこと＝仮定法過去）。「まるで〜だったかのように」と前のことを言うなら `as if S had 過去分詞`。",
      k: "`as if S 過去形`（まるで〜であるかのように）" });

    /* ── 第2問 ── */
    q = S(2, "relc");
    q({ e: "[] more people move to the city, houses there become more expensive.", j: "その市に引っこす人がふえるにつれて、家の値段が高くなる。",
      b: ["as"],
      h: "「〜するにつれて」を表す、2文字の接続詞。",
      s: "`as S V`＝「〜するにつれて」。2つのことが、いっしょに変わっていくようすを表す。比較級といっしょに使うことが多い。",
      k: "`as S V`（〜するにつれて）" });
    q({ e: "Do you know [] the population of this city is?", j: "この市の人口がどのくらいか、知っていますか。",
      b: ["what"],
      h: "人口をたずねる疑問詞は、`how many` ではない。",
      s: "人口（`population`）がどのくらいかは、`what` でたずねる（`how many` は使わない）。`What is the population of this city?` を文の中に入れると、`what`＋S＋V の語順になる（間接疑問）。",
      k: "`What is the population of 〜?`（〜の人口はどのくらいか）" });
    q({ t: "noun", e: "Could you tell me what floor the toy department is []?", j: "おもちゃ売り場が何階にあるか、教えていただけますか。",
      b: ["on"],
      h: "「3階に」は `(　) the third floor`。",
      s: "「〜階に」は `on the third floor` のように `on` を使う。`what floor`（何階）が前に出ても、`on` はうしろに残る。",
      k: "`what floor S is on`（S が何階にあるか）" });
    q({ e: "[1] you like it or [2], you have to do your homework.", j: "好きでもきらいでも、宿題はしなければならない。",
      b: ["whether", "not"],
      h: "「〜であろうとなかろうと」。",
      s: "`whether … or not`＝「…であろうとなかろうと」。「〜かどうか」の意味でも使う（`I don't know whether he will come or not.`）。",
      k: "`whether … or not`（…であろうとなかろうと）" });
    q({ t: "nonf", e: "The movie was so long «1|that» «2|most of» the audience «3|got» «4|boring».", tr: "映画がとても長かったので、観客のほとんどが退屈してしまった。", a: 3,
      fin: "The movie was so long that most of the audience got <b>bored</b>.",
      h: "観客は「退屈させる」側か、「退屈させられる」側か。",
      s: "`bore` は「〜を退屈させる」。人が「退屈<b>させられた</b>（退屈した）」というときは、過去分詞 `bored`。`boring` は「（物や話が）退屈な」。④の `boring` を <b>`bored`</b> に直す。",
      k: "人が「退屈した」＝`bored` ／ 物が「退屈な」＝`boring`" });
    q({ t: "tense", d: 2, e: "The captain «1|proposed» that the practice «2|is» «3|put off» «4|until» the next day.", tr: "キャプテンは、練習を次の日まで延期しようと提案した。", a: 1,
      fin: "The captain proposed that the practice <b>(should) be</b> put off until the next day.",
      h: "「提案する」という動詞のあとの that 節では、動詞の形に決まりがある。",
      s: "提案・要求・命令などを表す動詞（`propose`・`suggest`・`demand`・`order` など）に続く that 節の動詞は、`(should)`＋原形。②の `is` を <b>`be`</b>（または `should be`）に直す。",
      k: "`propose that S (should) 原形`" });

    /* ── 第3問 ── */
    q = S(3, "write", { d: 2 });
    q({ q: "彼は、もっと早く医者にみてもらわなかったことを後悔している。", w: "he regrets|not|having|seen|a doctor|earlier", x: "to have",
      h: "「〜した（しなかった）ことを後悔する」は `regret` ＋ 動名詞。`not` の場所に注意。",
      s: "`regret doing`＝「〜したことを後悔する」。「後悔している」（今）より前のことなので、完了形 `having seen`。否定の `not` は、動名詞の<b>前</b>に置く。",
      k: "`regret not having 過去分詞`（〜しなかったことを後悔する）" });
    q({ q: "彼女の助けがなかったら、私たちは道に迷っていただろう。", w: "if|it|had not been|for|her help,|we would|have gotten lost", x: "were not", alt: ["we would|have gotten lost|if|it|had not been|for|her help,"],
      h: "過去のことについて「〜がなかったら」。",
      s: "「（過去に）〜がなかったら」＝`If it had not been for 〜`。主節は `would have`＋過去分詞（仮定法過去完了）。`Had it not been for 〜`・`Without 〜`・`But for 〜` でも同じ意味。今のことなら `If it were not for 〜`。",
      k: "`If it had not been for 〜`＝`Without 〜`（〜がなかったら）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "It hasn't rained for three months. This is the worst [] in fifty years.", tr: "3か月も雨が降っていない。この50年で最悪の干ばつだ。",
      o: ["drought", "flood", "storm", "earthquake"],
      s: "`drought`＝「干ばつ、日照り」。<br>`flood`＝洪水／`storm`＝あらし／`earthquake`＝地震",
      k: "`drought`（干ばつ）" });
    q({ e: "Can the earth [] ten billion people if we go on wasting food and water?", tr: "食べ物や水をむだにし続けたら、地球は100億の人々を支えられるだろうか。",
      o: ["sustain", "suspect", "suspend", "surround"],
      s: "`sustain`＝「〜を維持する・支える」（`sustainable`＝持続可能な）。<br>`suspect`＝〜を疑う／`suspend`＝〜を一時停止する・つるす／`surround`＝〜を囲む",
      k: "`sustain`（〜を維持する・支える）" });
    q({ e: "Salmon return to the river where they were born in order to [].", tr: "サケは、繁殖するために、生まれた川へもどってくる。",
      o: ["reproduce", "reduce", "replace", "recycle"],
      s: "`reproduce`＝「繁殖する」（「〜を複製する」の意味もある）。<br>`reduce`＝〜を減らす／`replace`＝〜を取りかえる／`recycle`＝〜を再利用する",
      k: "`reproduce`（繁殖する）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: P("<b>Should every student learn English?</b>") +
        P("<b>Ms. Hill:</b> I believe every student should learn English. The number of people from abroad living in our town is growing, so you will have more and more chances to talk with them. If you speak to them in your own words, you can understand not only what they say but also how they feel.", "dlg") +
        P("<b>Kenta:</b> I agree that we will have more chances to talk with people from abroad. However, I don't think everyone has to study English for so many hours. Some students want to spend their time on science or art. Besides, translation machines are getting better every year. With these machines, even people who speak different languages can enjoy talking together.", "dlg"),
      sxT: "2人の意見の訳",
      sx: JP("<b>ヒル先生</b>：すべての生徒が、英語を学ぶべきだと思います。私たちの町に住む、外国から来た人の数がふえているので、その人たちと話す機会は、これからますますふえるでしょう。自分の言葉で話しかければ、相手の言うことだけでなく、気持ちまで理解することができます。<br><b>けんた</b>：外国から来た人と話す機会がふえるということには、賛成です。でも、全員がそんなに長い時間、英語を勉強しなければならないとは思いません。理科や美術に時間を使いたい生徒もいます。それに、翻訳機は毎年よくなってきています。こういう機械があれば、ちがう言葉を話す人どうしでも、会話を楽しむことができます。"),
    });
    q({ q: "2人の考えが一致しているのは、どの点か。", o: ["外国から来た人と話す機会は、これからふえていく。", "すべての生徒が、英語を学ばなければならない。", "翻訳機を使えば、英語を学ばなくてもよい。", "英語よりも、理科や美術を学ぶべきだ。"],
      h: "けんたの `I agree that …`（〜ということに賛成です）のあとを読む。",
      s: "けんたは `I agree that we will have more chances to talk with people from abroad.`（外国から来た人と話す機会がふえることには賛成）と述べていて、ヒル先生の考えと一致している。",
      k: "`I agree that …`（〜ということに賛成だ）" });
    q({ q: "けんたの意見からわかることは、どれか。", o: ["新しい機械を使えば、言葉の壁をこえることができる。", "英語が得意な人ほど、理科も得意である。", "翻訳機は、まだ会話の役に立たない。", "英語の授業を、もっとふやした方がよい。"],
      h: "最後の2つの文（`Besides …`）を読む。",
      s: "最後に「翻訳機があれば、ちがう言葉を話す人どうしでも、会話を楽しめる」と述べている。つまり、<b>機械の力で言葉の壁をこえられる</b>と考えている。",
      k: "`Besides`（そのうえ）のあとに、もう1つの理由が来る" });
    q({ q: "ヒル先生が、英語を学ぶべきだと考える理由はどれか。", o: ["自分の言葉で話せば、相手の気持ちまで理解できるから。", "英語は、世界でいちばんやさしい言葉だから。", "翻訳機は、値段が高すぎるから。", "英語ができると、よい仕事につけるから。"],
      h: "`not only A but also B`（A だけでなく B も）の文を読む。",
      s: "`you can understand not only what they say but also how they feel`（相手の言うことだけでなく、気持ちまで理解できる）と述べている。",
      k: "`not only A but also B`（A だけでなく B も）は、B の方が言いたいこと" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット7
     ══════════════════════════════════════════════════════════════ */
  sets(7, [
    ["文法（1語足す）", "to sit on・of value・used to be・explain to・prove to be・in spite of being", 6],
    ["文法（書きかえ）", "the last person to do・despite・differ from・as light as", 5],
    ["英作文", "be being 過去分詞・with O 状態", 4],
    ["語い（取り組み）", "utilize・appeal for・reinforcement", 3],
    ["資料（満足度のグラフ）", "折れ線グラフと説明の文を読み取る", 6],
  ]);
  (function () {
    const S = mk(7);
    /* ── 第1問 ── */
    let q = S(1, "nonf", { add: 1 });
    q({ e: "The old man was looking for a bench to sit.", j: "その老人は、すわるためのベンチをさがしていた。",
      b: ["on"], fin: "The old man was looking for a bench to sit <b>on</b>.",
      h: "`sit` と `a bench` をつなげて「ベンチにすわる」と言ってみる。",
      s: "`sit on a bench`（ベンチにすわる）の `a bench` が前に出た形なので、`on` がうしろに残る → `a bench to sit on`。`a house to live in`（住む家）・`a pen to write with`（書くためのペン）も同じ。",
      k: "`a bench to sit on`（すわるためのベンチ）" });
    q({ t: "noun", e: "This old map is great value to historians.", j: "この古い地図は、歴史家にとってとても価値がある。",
      b: ["of"], fin: "This old map is <b>of</b> great value to historians.",
      h: "「地図＝価値」ではない。前置詞＋名詞で、形容詞（`valuable`）と同じ意味にする。",
      s: "`of`＋名詞で、形容詞と同じはたらきになる：`of value`＝`valuable`（価値がある）・`of importance`＝`important`（重要な）・`of use`＝`useful`（役に立つ）。",
      k: "`of value`＝`valuable`（価値がある）" });
    q({ t: "tense", e: "There used to a bookstore on this corner.", j: "この角には、以前は本屋があった。",
      b: ["be"], fin: "There used to <b>be</b> a bookstore on this corner.",
      h: "`There is 〜` の文に、`used to` を付けた形。",
      s: "`There used to be 〜`＝「以前は〜があった（今はもうない）」。`used to` のあとには、動詞の原形が必要（`is` の原形は `be`）。",
      k: "`There used to be 〜`（以前は〜があった）" });
    q({ t: "verb", e: "Could you explain me how to use this machine?", j: "この機械の使い方を、私に説明していただけますか。",
      b: ["to"], fin: "Could you explain <b>to</b> me how to use this machine?",
      h: "`explain` は、`tell` や `show` とはちがう形になる。",
      s: "`explain` で「（人）に」と言うときは、`to` が必要：`explain (to 人) 物`。`tell`・`teach`・`show` のような〈動詞＋人＋物〉の形にはできない。",
      k: "`explain (to 人) 物`（人に物を説明する）" });
    q({ t: "verb", e: "The strange rumor proved to true.", j: "その奇妙なうわさは、本当だとわかった。",
      b: ["be"], fin: "The strange rumor proved to <b>be</b> true.",
      h: "`to` のあとには、動詞の原形が必要。",
      s: "`prove (to be) C`＝「C だとわかる・判明する」。`to` があるときは `be` が必要。`turn out (to be) C` も同じ意味。",
      k: "`prove to be C`（C だとわかる）" });
    q({ e: "In spite of very tired, she went on working.", j: "とてもつかれていたのに、彼女は働き続けた。",
      b: ["being"], fin: "In spite of <b>being</b> very tired, she went on working.",
      h: "`in spite of` のあとは、名詞か動名詞。",
      s: "`in spite of`（〜にもかかわらず）は前置詞のはたらきをするので、うしろは名詞か動名詞。`very tired` は形容詞なので、be動詞を動名詞にして `being very tired` とする。",
      k: "`in spite of`＋名詞・動名詞（〜にもかかわらず）" });

    /* ── 第2問 ── */
    q = S(2, "cmp");
    q({ e0: "I am sure that he will never tell a lie.", e: "He is the [] person to tell a lie.", tr: "彼は、決してうそをつくような人ではない。",
      b: ["last"],
      h: "「うそをつく人を順にならべたら、いちばんうしろに来る人」。",
      s: "`the last 〜 to do`＝「最も…しそうにない〜、決して…しない〜」。「最後の」→「いちばんあとに来る」→「最もありそうにない」と考える。",
      k: "`the last person to do`（決して〜しそうにない人）" });
    q({ t: "relc", e0: "Though it was raining hard, they continued the game.", e: "[] the heavy rain, they continued the game.", tr: "激しい雨にもかかわらず、彼らは試合を続けた。",
      b: ["despite"],
      h: "うしろは名詞 `the heavy rain`。`in spite of` を1語で。",
      s: "うしろが名詞（`the heavy rain`）なので、前置詞 `despite`（＝`in spite of`）を使う。`though` は接続詞で、うしろに文が続く。",
      k: "`though`＋文 ／ `despite`＋名詞" });
    q({ t: "verb", e0: "My opinion is different from my brother's.", e: "My opinion [1] [2] my brother's.", tr: "私の意見は、兄の意見とはちがう。",
      b: ["differs", "from"],
      h: "形容詞 `different` を、動詞に変える。",
      s: "`differ from 〜`＝`be different from 〜`（〜とちがう）。主語が3人称単数（`My opinion`）で現在の文なので、`differs`。",
      k: "`differ from 〜`＝`be different from 〜`" });
    q({ e0: "This new tent is no heavier than a laptop computer.", e: "This new tent is as [1] [2] a laptop computer.", tr: "この新しいテントは、ノートパソコンと同じくらい軽い。",
      b: ["light", "as"],
      h: "`heavy` の反対の意味の語を使う。",
      s: "`no heavier than A`＝「A より重いということはまったくない」→「A と同じくらい軽い」＝`as light as A`。`no`＋比較級＋`than` は、反対の意味の語を使った `as … as` と同じになる。",
      k: "`no heavier than`＝`as light as`" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "今は修理中なので、エレベーターは使えません。", w: "we can't use|the elevator|because|it|is being|repaired|now", x: "repairing", alt: ["because|it|is being|repaired|now|we can't use|the elevator"],
      h: "「（今）修理されているところ」＝ 進行形の受け身。",
      s: "「（今）〜されているところだ」は、進行形の受け身 `be being`＋過去分詞。エレベーターは「修理<b>される</b>」側なので `is being repaired`。",
      k: "`be being`＋過去分詞（〜されているところだ）" });
    q({ q: "父は、めがねをかけたまま眠ってしまった。", w: "my father|fell|asleep|with|his glasses|on", x: "wearing",
      h: "「O が〜のままで」は `with O 状態`。",
      s: "`with O 状態`＝「O が〜のままで」。`with his glasses on`（めがねをかけたまま）・`with the TV on`（テレビをつけたまま）・`with his eyes closed`（目を閉じたまま）。`fall asleep`＝眠りこむ。",
      k: "`with O 状態`（O が〜のままで）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "The city plans to [] the old school building as an art museum.", tr: "市は、古い校舎を美術館として活用する計画だ。",
      o: ["utilize", "unite", "urge", "upset"],
      s: "`utilize`＝「〜を活用する・利用する」。<br>`unite`＝〜を結びつける・団結する／`urge`＝〜をうながす／`upset`＝〜を動揺させる",
      k: "`utilize`（〜を活用する）" });
    q({ e: "The police [] to the public for information about the missing child.", tr: "警察は、行方不明の子どもについての情報を寄せるよう、人々に呼びかけた。",
      o: ["appealed", "apologized", "appeared", "approved"],
      s: "`appeal (to 人) for 〜`＝「（人に）〜を求める・呼びかける」。<br>`apologize (to 人) for 〜`＝（人に）〜をあやまる／`appear`＝現れる／`approve`＝〜を承認する",
      k: "`appeal (to 人) for 〜`（〜を求める）" });
    q({ e: "The old bridge needs [] so that it can stand a big earthquake.", tr: "その古い橋は、大地震にたえられるように、補強が必要だ。",
      o: ["reinforcement", "requirement", "retirement", "refreshment"],
      s: "`reinforcement`＝「補強、強化」（動詞は `reinforce`）。<br>`requirement`＝必要条件／`retirement`＝引退／`refreshment`＝元気の回復・軽い飲食物",
      k: "`reinforcement`（補強・強化）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      fig: "engline",
      ctx: "下のグラフは、田舎に引っこした人たちの「生活の満足度」（10点満点）の平均です。0年が引っこした年です。" +
        P("The graph shows the level of [1]. The level starts to rise one year before the move and reaches its highest point in the year of the move. After that, it keeps going down for three years. In the fourth year, [2]. In the fifth year, however, life satisfaction [3]."),
      sx: JP("このグラフは、①田舎に引っこす前とあとに、人々が答えた生活の満足度を示しています。満足度は、引っこす1年前に上がり始め、引っこした年に最も高くなります。そのあと、3年間は下がり続けます。4年目には、②わずかに上向きます。しかし5年目には、生活の満足度は、③引っこす前よりも低くなります。"),
    });
    q({ t: "write", d: 2, q: "説明の①に入る部分を作ろう。<br><b>「田舎に引っこす前とあとに、人々が答えた生活の満足度」</b>", w: "life satisfaction|reported|by people|before and after|they moved|to the countryside", x: "reporting", lead: "The graph shows the level of",
      h: "満足度は、人々によって「報告される」もの。",
      s: "`life satisfaction reported by people`＝「人々によって報告された（人々が答えた）生活の満足度」。満足度は「報告<b>される</b>」ものなので、過去分詞 `reported`。`before and after S V`＝「〜する前とあとに」。",
      k: "名詞＋過去分詞（〜された…）・`before and after S V`" });
    q({ q: "説明の②に入るものはどれか。", o: ["it turns slightly upward", "it drops sharply", "it stays the same", "it reaches its highest point"],
      h: "3年目から4年目へ、グラフはどう動いているか。",
      s: "3年目（5.8）から4年目（6.0）へ、<b>わずかに上がって</b>いる。`turn upward`＝上向く・`slightly`＝わずかに。`drop sharply`＝急に下がる／`stay the same`＝変わらない／`reach its highest point`＝最高になる。",
      k: "`turn slightly upward`（わずかに上向く）" });
    q({ q: "説明の③に入るものはどれか。", o: ["becomes lower than before the move", "becomes as high as in the year of the move", "becomes higher than ever before", "returns to the level of the first year after the move"],
      h: "5年目の点を、引っこす前の点とくらべる。",
      s: "5年目は5.3で、引っこす前（5.5〜5.9）よりも<b>低い</b>。`lower than before the move`＝引っこす前よりも低い。",
      k: "`lower than before 〜`（〜の前よりも低い）" });
    q({ q: "グラフと説明から言えることはどれか。", o: ["引っこしたあとの高い満足度は、長くは続かない。", "引っこす前から、満足度はずっと下がり続けている。", "引っこした年の満足度は、その前の年よりも低い。", "満足度は、引っこしてから5年目に最も高くなる。"],
      h: "引っこした年のあと、グラフはどうなっているか。",
      s: "満足度は、引っこした年に最も高くなったあと、3年間下がり続け、5年目には引っこす前よりも低くなる。つまり、<b>高い満足度は長くは続かない</b>。",
      k: "`reach its highest point`（最高になる）・`keep going down`（下がり続ける）" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット8
     ══════════════════════════════════════════════════════════════ */
  sets(8, [
    ["文法（えらぶ）", "might have 過去分詞・as long as・the way・make friends・Why is it that", 5],
    ["文法（空所に入力）", "on＋日付・make it 形容詞 to do・All I could do・neither A nor B", 5],
    ["英作文", "The 比較級 …, the 比較級・It was not A but B that", 4],
    ["語い（科学）", "remedy・rational・launch", 3],
    ["ディベート（水不足）", "将来の水不足：I don't agree that・continue to do・take steps", 7],
  ]);
  (function () {
    const S = mk(8);
    /* ── 第1問 ── */
    let q = S(1, "relc");
    q({ t: "tense", e: "I'm not sure, but I [] her somewhere before.", tr: "確かではないが、前にどこかで彼女に会ったかもしれない。",
      o: ["might have met", "should have met", "cannot have met", "must meet"],
      h: "`I'm not sure`（確かではない）・`before`（前に）に注目。",
      s: "`might have`＋過去分詞＝「〜したかもしれない」（過去のことの推測）。`should have`＋過去分詞＝〜すべきだったのに／`cannot have`＋過去分詞＝〜したはずがない／`must have`＋過去分詞＝〜したにちがいない。",
      k: "`might have`＋過去分詞（〜したかもしれない）" });
    q({ e: "You can use my room [] you keep it clean.", tr: "きれいに使うのなら、私の部屋を使ってもいいよ。",
      o: ["as long as", "as far as", "as soon as", "as well as"],
      h: "「〜しさえすれば」という条件を表す。",
      s: "`as long as S V`＝「〜するかぎりは、〜しさえすれば」（条件）。`as far as`＝（範囲）〜するかぎりでは（`as far as I know`＝私の知るかぎりでは）／`as soon as`＝〜するとすぐに／`as well as`＝〜と同様に。",
      k: "`as long as S V`（〜しさえすれば・条件）" });
    q({ e: "I like the [] she smiles.", tr: "私は、彼女の笑い方が好きだ。",
      o: ["way", "how", "what", "where"],
      h: "「〜のしかた・ようす」。`the` があることに注目。",
      s: "`the way S V`＝「〜する方法・〜するようす」。`the way` と `how` は、どちらか一方だけを使う（`I like how she smiles.` は正しいが、`the how` や `the way how` とは言わない）。",
      k: "`the way S V`（S が〜するようす・方法）" });
    q({ t: "noun", e: "I hope you will make [] with a lot of people at your new school.", tr: "新しい学校で、たくさんの人と友だちになれるといいね。",
      o: ["friends", "friend", "a friend", "friendly"],
      h: "友だちになるには、何人必要か。",
      s: "`make friends with 〜`＝「〜と友だちになる」。友だちになるには2人以上が必要なので、いつも複数形 `friends`。`shake hands`（握手する）・`change trains`（電車を乗りかえる）も、同じ理由で複数形になる。",
      k: "`make friends with 〜`（〜と友だちになる）" });
    q({ t: "cmp", d: 2, e: "Why [] that you always come late on Mondays?", tr: "いったいなぜ、きみは月曜日にいつも遅刻するの？",
      o: ["is it", "it is", "are you", "do you"],
      h: "疑問詞を強める強調構文。うしろに `that` があることに注目。",
      s: "疑問詞を強める強調構文：疑問詞＋`is it that` …?（いったい…）。`It is … that 〜` の … の部分が疑問詞になって前に出て、疑問文の語順（`is it`）になる。",
      k: "`Why is it that …?`（いったいなぜ…か）" });

    /* ── 第2問 ── */
    q = S(2, "noun");
    q({ e: "We left Tokyo [] the morning of August 10.", j: "私たちは、8月10日の朝に東京をたった。",
      b: ["on"],
      h: "「朝に」は `in the morning` だが、特定の日の朝のときは？",
      s: "「朝に」は `in the morning` だが、<b>特定の日</b>の朝・午後・夜には `on` を使う（`on the morning of August 10`・`on Sunday afternoon`）。",
      k: "`on`＋特定の日の朝・午後・夜" });
    q({ t: "verb", e: "This app [1] [2] easier to remember new words.", j: "このアプリのおかげで、新しい単語を覚えるのが楽になる。", vb: "make",
      b: ["makes", "it"],
      h: ["① 主語は3人称単数。", "② うしろの `to remember …` を指す語。"],
      s: "`make it`＋形容詞＋`to do`＝「〜するのを…にする」。`it` は、うしろの `to remember` 以下を指す（形式目的語）。",
      k: "`make it`＋形容詞＋`to do`（〜するのを…にする）" });
    q({ t: "nonf", e: "[1] I could do was try [2] to cry.", j: "私にできたのは、泣かないようにすることだけだった。",
      b: ["all", "not"],
      h: ["① 「私にできたすべてのこと」→「〜だけ」。", "② 「〜しないように（する）」の否定。"],
      s: "`All S can do is (to) do`＝「S にできるのは〜することだけだ」。（「S にできるすべてのことは〜だ」から。）不定詞を否定する `not` は `to` の<b>前</b>に置く → `try not to do`（〜しないようにする）。",
      k: "`All I could do was …`（私にできたのは…だけ）・`try not to do`" });
    q({ t: "cmp", e: "[1] my father [2] my mother can ski.", j: "父も母も、スキーができない。",
      b: ["neither", "nor"],
      h: "「A も B も…ない」。",
      s: "`neither A nor B`＝「A も B も…ない」。`either A or B`（A か B のどちらか）・`both A and B`（A も B も両方）と区別しよう。",
      k: "`neither A nor B`（A も B も…ない）" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "山は高ければ高いほど、登りたくなる。", w: "the higher|a mountain|is,|the more|I want|to climb it", x: "the most",
      h: "「〜すればするほど、ますます…」は `The`＋比較級 …, `the`＋比較級 …。",
      s: "`The`＋比較級＋S V, `the`＋比較級＋S V＝「〜すればするほど、ますます…」。`high` の比較級 `higher`、`much`（とても）の比較級 `more` を使う。",
      k: "`The`＋比較級 …, `the`＋比較級 …（〜すればするほど…）" });
    q({ q: "彼がほしかったのは、お金ではなく時間だった。", w: "it was|not|money|but|time|that|he wanted", x: "what",
      h: "「〜なのは…だった」は `It was … that 〜`（強調構文）。",
      s: "`It was … that 〜`（〜なのは…だった）の強調構文に、`not A but B`（A ではなく B）を入れる。",
      k: "`It was not A but B that 〜`（〜なのは A ではなく B だった）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "Drinking hot ginger tea is a popular home [] for a cold.", tr: "熱いしょうが茶を飲むのは、かぜをなおす家庭の方法として人気がある。",
      o: ["remedy", "melody", "comedy", "tragedy"],
      s: "`remedy`＝「治療法、薬」（`home remedy`＝家庭でのなおし方）。<br>`melody`＝メロディー／`comedy`＝喜劇／`tragedy`＝悲劇",
      k: "`remedy`（治療法）" });
    q({ e: "We need to be calm and make a [] decision based on facts.", tr: "冷静になって、事実にもとづいた合理的な決定をする必要がある。",
      o: ["rational", "racial", "rural", "rotten"],
      s: "`rational`＝「合理的な、理性的な」。<br>`racial`＝人種の／`rural`＝いなかの／`rotten`＝くさった",
      k: "`rational`（合理的な）" });
    q({ e: "The country succeeded in [] a satellite into space.", tr: "その国は、人工衛星を宇宙へ打ち上げることに成功した。",
      o: ["launching", "leaking", "lacking", "leaning"],
      s: "`launch`＝「〜を打ち上げる」（「（事業や新製品を）始める・売り出す」の意味もある）。<br>`leak`＝もれる／`lack`＝〜が欠けている／`lean`＝寄りかかる",
      k: "`launch`（〜を打ち上げる・始める）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: P("<b>Topic: We don't have to worry about water shortages in the future.</b>") +
        DLG([
          ["Aya", "I agree with this idea. Scientists have found ways to turn seawater into drinking water, and the cost is going down. New technology will save us."],
          ["Leo", "I see your point, but [1]. The machines you are talking about use a lot of energy, so poor countries cannot use them easily. In addition, [2]. If we do nothing, many people will suffer. That is why [3]."],
        ]),
      sxT: "ディベートの訳",
      sx: JP("<b>議題：将来の水不足について、心配する必要はない。</b><br><b>あや</b>：この考えに賛成です。科学者たちは、海水を飲み水に変える方法を見つけていて、その費用は下がってきています。新しい技術が、私たちを救ってくれるでしょう。<br><b>レオ</b>：あなたの言いたいことはわかりますが、①私は、技術がすべての問題を解決してくれるという考えには賛成できません。あなたの言う機械はたくさんのエネルギーを使うので、まずしい国ではかんたんには使えません。さらに、②きれいな水を必要とする人の数は、ふえ続けています。何もしなければ、多くの人が苦しむことになります。だから、③深刻な事態に直面する前に、効果的な手を打つことが大切なのです。"),
    });
    q({ t: "write", q: "レオの意見の①に入る部分を作ろう。<br><b>「技術がすべての問題を解決できるという考えには、私は賛成できません」</b>", w: "I don't|agree|that|technology|can solve|every problem", x: "with", lead: "I see your point, but",
      h: "`agree` のうしろに文を続けるときは？",
      s: "`agree that S V`＝「〜ということに賛成する」。`agree with`＋人・意見、のように `with` のうしろには名詞が来るので、文は続けられない。",
      k: "`I don't agree that S V`（〜という考えには賛成できない）" });
    q({ t: "write", d: 2, q: "レオの意見の②に入る部分を作ろう。<br><b>「きれいな水を必要とする人の数は、ふえ続けています」</b>", w: "the number|of people|who need|clean water|continues|to increase", x: "continue", lead: "In addition,",
      h: "主語は「数」。単数か、複数か。",
      s: "`the number of 〜`（〜の数）が主語のときは<b>単数</b>あつかいなので、`continues`。`continue to do`＝「〜し続ける」。",
      k: "`the number of 〜`＋単数の動詞・`continue to do`" });
    q({ t: "write", q: "レオの意見の③に入る部分を作ろう。<br><b>「深刻な事態に直面する前に、効果的な手を打つことが大切なのです」</b>", w: "it is important|to take|effective steps|before|we face|a serious situation", x: "taking", lead: "That is why", alt: ["before|we face|a serious situation|it is important|to take|effective steps"],
      h: "「〜することが大切だ」は `It is important to do`。",
      s: "`it is important to do`（〜することが大切だ）・`take steps`（手を打つ、対策をとる）・`effective`（効果的な）・`face`（〜に直面する）。",
      k: "`take effective steps`（効果的な手を打つ）" });
    q({ q: "レオの主張と合うものはどれか。", o: ["新しい技術だけにたよらず、早めに手を打つべきだ。", "海水を飲み水に変えることは、できない。", "将来の水不足を心配する必要はない。", "まずしい国の方が、水を多く使っている。"],
      h: "レオは、あやの「新しい技術が救ってくれる」という意見に反対している。",
      s: "レオは「技術がすべての問題を解決できるとは思わない」「深刻になる前に、効果的な手を打つことが大切だ」と述べている。海水を飲み水に変えられないとは言っていない。",
      k: "反対の意見：`I see your point, but …`（言いたいことはわかるが…）" });
  })();

  D.finalize(D);
})();
