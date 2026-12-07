/* ============================================================
   MagiLex — mcl-eng3.js（英語の基礎セット9〜11・2026-12-07 新規）
   ・書き方・決まりは mcl-eng.js の頭のとおり（英文・資料は、すべて新しく書いたもの。本や試験の名前は出さない。波かっこは書かない）
   ============================================================ */
(function () {
  "use strict";
  const D = window.MCL_DATA;
  if (!D || !D.kit || !D.kit.sets) return;
  const { mk, sets, P, DLG, JP } = D.kit;

  /* ══════════════════════════════════════════════════════════════
     基礎セット9
     ══════════════════════════════════════════════════════════════ */
  sets(9, [
    ["文法（えらぶ）", "where（〜する所に）・be said to have been・関係副詞 when", 3],
    ["文法（空所・書きかえ）", "as is often the case・if any・all the 比較級・leave on・nothing but・物が主語の文", 8],
    ["英作文", "than it used to be・can't be too …", 4],
    ["語い（社会）", "isolation・shortage・insurance", 3],
    ["読解（AI と英作文）", "AI を使って英語を書くときに、大切なこと", 6],
  ]);
  (function () {
    const S = mk(9);
    /* ── 第1問 ── */
    let q = S(1, "relc");
    q({ e: "Put the scissors back [] you found them.", tr: "はさみは、もとあった所にもどしなさい。",
      o: ["where", "which", "what", "there"],
      h: "「〜する（した）所に」。うしろの `you found them` は完全な文。",
      s: "`where S V`＝「〜する所に・へ」（接続詞のはたらき）。`which`・`what` は、うしろの文に名詞が欠けているときに使う（ここでは `found them` で文が完全）。`there` には、文と文をつなぐはたらきがない。",
      k: "`where S V`（〜する所に）" });
    q({ t: "nonf", d: 2, e: "The poet is said [] in this house about 300 years ago.", tr: "その詩人は、約300年前にこの家で生まれたと言われている。",
      o: ["to have been born", "to be born", "that he was born", "being born"],
      h: "「言われている」（今）よりも、生まれたのはずっと前。",
      s: "`S is said to do`＝「S は〜だと言われている」。生まれたのは「言われている」（今）より前のことなので、完了不定詞 `to have been born`。`that` を使うなら `It is said that the poet was born …` となる。",
      k: "`S is said to have 過去分詞`（S は〜したと言われている）" });
    q({ e: "I'm busy today. Let's talk about it some other time [] we are both free.", tr: "今日はいそがしい。2人ともひまな別のときに、そのことを話そう。",
      o: ["when", "where", "which", "what"],
      h: "先行詞は、場所か、時か、物か。",
      s: "先行詞が時（`some other time`＝いつか別のとき）で、うしろが完全な文なので、関係副詞 `when`。",
      k: "時＋`when S V`（S が〜する時）" });

    /* ── 第2問 ── */
    q = S(2, "cmp");
    q({ t: "relc", e: "As is often the [] with him, he was late for the meeting.", j: "彼にはよくあることだが、会議に遅れてきた。",
      b: ["case"],
      h: "「（実際の）場合・事例」を表す名詞。",
      s: "`as is often the case with 〜`＝「〜にはよくあることだが」。`case` は「場合・事例」。この `as` は、うしろの文の内容を指す関係代名詞。",
      k: "`as is often the case with 〜`（〜にはよくあることだが）" });
    q({ e: "There is little, [1] [2], chance of rain today.", j: "今日、雨が降る見こみは、あるとしてもごくわずかだ。",
      b: ["if", "any"],
      h: "「もし少しでもあるとしても」を2語で。",
      s: "`little[few], if any, …`＝「あるとしても、ごくわずかの…」。数や量が「ほとんどない」ことを強める。動作の回数なら `seldom, if ever, …`（あるとしても、めったに…ない）。",
      k: "`little, if any,`（あるとしてもごくわずかの）" });
    q({ e: "I like him all the [] because he is honest about his mistakes.", j: "自分のまちがいについて正直なので、私はなおさら彼が好きだ。",
      b: ["better|more"],
      h: "「それだけいっそう（好きだ）」。比較級を使う。",
      s: "`all the`＋比較級＋`because 〜`＝「〜なので、それだけいっそう…」。「〜がもっと好き」は `like 〜 better`（`more` でもよい）。",
      k: "`all the`＋比較級＋`because 〜`（〜なので、なおさら…）" });
    q({ t: "verb", e0: "Don't forget to turn off the heater when you go out.", e: "Don't [1] the heater [2] when you go out.", tr: "外出するときは、ヒーターをつけたままにしてはいけない。",
      b: ["leave|keep", "on|running"],
      h: "「消すのを忘れるな」→「つけたままにするな」。",
      s: "`leave O C`＝「O を C のままにしておく」。`leave 〜 on`＝（電気・機械などを）つけたままにする。反対は `turn 〜 off`（〜を消す）。",
      k: "`leave 〜 on`（〜をつけたままにする）" });
    q({ e0: "He only complained about the food.", e: "He did [1] [2] complain about the food.", tr: "彼は、食べ物に文句を言ってばかりいた。",
      b: ["nothing", "but"],
      h: "「文句を言うこと以外には、何もしなかった」。",
      s: "`do nothing but`＋原形＝「〜してばかりいる、〜するだけだ」。この `but` は「〜以外は」（＝`except`）。",
      k: "`do nothing but`＋原形（〜してばかりいる）" });
    q({ e0: "Whenever I hear this song, I remember my school days.", e: "I [1] hear this song [2] remembering my school days.", tr: "この歌を聞くと、必ず学生時代を思い出す。",
      b: ["never|cannot|can't", "without"],
      h: "「思い出すことなしに、聞くことは決してない」。",
      s: "`never … without doing`＝「〜しないで…することはない」→「…すると必ず〜する」。否定が2つ重なって、強い肯定になる。",
      k: "`never … without doing`（…すると必ず〜する）" });
    q({ t: "noun", e0: "If you compare the two pictures carefully, you will see the difference.", e: "A careful [] of the two pictures will show you the difference.", tr: "2つの絵を注意深くくらべると、ちがいがわかるだろう。", vb: "compare",
      ins: "上の文とほぼ同じ意味になるように、<span class=\"en\">compare</span> を<b>名詞</b>にして入力してください",
      b: ["comparison"],
      h: "`compare`（くらべる）の名詞は、`compari…`。",
      s: "名詞 `comparison`（くらべること）を主語にした文。「注意深い比較が、あなたにちがいを見せるだろう」→「注意深くくらべれば、ちがいがわかる」。物やことがらを主語にすると、`if` を使わずに言える。",
      k: "物・ことが主語＋`show 人 〜`（…すれば、人は〜がわかる）" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "この通りは、以前よりも渡るのが危険になっている。", w: "this street|is|more dangerous|to cross|than|it used|to be", x: "was",
      h: "「以前よりも」＝「昔そうであったよりも」。",
      s: "「〜するのが危険だ」は `dangerous to do`。「以前よりも」は `than it used to be`（昔そうであったよりも）。",
      k: "`比較級 than it used to be`（以前よりも…）" });
    q({ q: "薬を飲むときは、いくら注意してもしすぎることはない。", w: "you|can't be|too|careful|when|you take|medicine", x: "so", alt: ["when|you take|medicine|you|can't be|too|careful"],
      h: "「注意しすぎることは、ありえない」。",
      s: "`can't be too …`＝「いくら…してもしすぎることはない」。（「…すぎるということはありえない」から。）",
      k: "`can't be too …`（いくら…してもしすぎることはない）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "Many old people living alone suffer from a feeling of [].", tr: "ひとり暮らしのお年寄りの多くが、孤立感に苦しんでいる。",
      o: ["isolation", "imitation", "invitation", "imagination"],
      s: "`isolation`＝「孤立」。<br>`imitation`＝まね・模造品／`invitation`＝招待／`imagination`＝想像力",
      k: "`isolation`（孤立）" });
    q({ e: "The dry summer caused a serious [] of water.", tr: "雨の少ない夏のせいで、深刻な水不足になった。",
      o: ["shortage", "storage", "package", "passage"],
      s: "`shortage`＝「不足」（`short`＝足りない）。<br>`storage`＝貯蔵／`package`＝荷物／`passage`＝通路・（文章の）一節",
      k: "`shortage`（不足）" });
    q({ e: "Before traveling abroad, you should buy [] in case you get sick or have an accident.", tr: "海外旅行の前に、病気や事故にそなえて、保険に入っておくとよい。",
      o: ["insurance", "instance", "entrance", "importance"],
      s: "`insurance`＝「保険」。<br>`instance`＝例／`entrance`＝入口／`importance`＝重要性",
      k: "`insurance`（保険）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: P("When you write something in English, an AI tool can be a great help. In a few seconds, it corrects your mistakes and makes your sentences sound natural. [1], you should not just copy the sentences it gives you. [2]. If you use such words without checking their meanings, you may say something that you do not really mean. So, after AI corrects your writing, read it carefully and look up the words you do not know. Then ask yourself, “Is this really what I want to say?” If you use it in this way, AI will be not a machine that does your homework for you, but a good teacher that helps you learn."),
      sx: JP("英語で何かを書くとき、AI は大きな助けになる。数秒でまちがいを直し、文を自然なものにしてくれる。①しかし、AI が出した文を、ただ書き写すだけではいけない。②その文には、習ったことのない語句がふくまれているかもしれない。意味を確かめずにそのような語を使うと、本当は思っていないことを言ってしまうかもしれない。だから、AI に直してもらったあとは、文を注意深く読み、知らない語を調べよう。そして、「これは本当に、自分の言いたいことだろうか」と自分に問いかけよう。このように使えば、AI は、あなたのかわりに宿題をする機械ではなく、学ぶのを助けてくれるよい先生になる。"),
    });
    q({ q: "本文の空所①に入るものはどれか。", o: ["However", "For example", "Therefore", "In addition"],
      h: "空所の前は AI のよい点、うしろは注意すること。",
      s: "空所の前では「AI は大きな助けになる」というよい点を、うしろでは「ただ書き写すだけではいけない」という注意を述べている。反対の内容をつなぐので `However`（しかし）。`For example`＝たとえば／`Therefore`＝だから／`In addition`＝さらに。",
      k: "`However`（しかし）＝ 前と反対のことを続ける" });
    q({ d: 2, q: "本文の空所②に入るものはどれか。", o: ["They may include words and phrases you have never learned", "Most AI tools can be used for free", "Your teacher may also use AI every day", "AI can write sentences much faster than you"],
      h: "すぐうしろの `such words`（そのような語）は、何を指すか。",
      s: "すぐうしろに `If you use <b>such words</b> without checking their meanings`（意味を確かめずに<b>そのような語</b>を使うと）とある。「そのような語」にあたるのは、`words and phrases you have never learned`（習ったことのない語句）。",
      k: "`such`・`this`・`they` が指すものを、前の文からさがす" });
    q({ q: "AI を使うときに、筆者がすすめていることはどれか。", o: ["AI が直した文を読みなおし、知らない語を調べる。", "AI が作った文を、そのまま書き写す。", "英語を書くときは、AI を使わないようにする。", "宿題は、すべて AI にまかせる。"],
      h: "`So, after AI corrects your writing, …` の文を読む。",
      s: "`read it carefully and look up the words you do not know`（注意深く読み、知らない語を調べなさい）とすすめている。`look up`＝（辞書などで）調べる。",
      k: "`So`（だから）のあとに、筆者のすすめることが来る" });
    q({ q: "この文章の題として、もっともふさわしいものはどれか。", o: ["How to Learn English with AI", "The History of AI", "Why AI Makes Mistakes", "Jobs That AI Will Take Over"],
      h: "文章全体で、何について述べているか。",
      s: "「AI をうまく使えば、英語を学ぶのを助けてくれるよい先生になる」という内容なので、`How to Learn English with AI`（AI を使った英語の学び方）。",
      k: "題は、文章全体の内容に合うものを選ぶ" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット10
     ══════════════════════════════════════════════════════════════ */
  sets(10, [
    ["文法（えらぶ）", "all of whom・時を表す節の現在形・excited と exciting", 5],
    ["文法（空所・1語足す）", "There being・who to do・Not until・so … as to・have had・had left", 7],
    ["英作文", "It was the third time・Who do you think", 4],
    ["語い（自然）", "habitat・organism・barren", 3],
    ["読解（メールの返信）", "英会話についての相談と返信：a chance to do・should・show that", 7],
  ]);
  (function () {
    const S = mk(10);
    /* ── 第1問 ── */
    let q = S(1, "relc");
    q({ e: "I met five exchange students, all of [] spoke Japanese well.", tr: "5人の留学生に会ったが、全員が日本語を上手に話した。",
      o: ["whom", "them", "who", "which"],
      h: "コンマのうしろで、2つの文をつなぐはたらきが必要。先行詞は人。",
      s: "2つの文をつなぐので、代名詞 `them` ではなく関係代名詞を使う。前置詞 `of` のうしろで、先行詞が人なので `whom`（前置詞のすぐうしろに `who` は置けない）。`them` を使うなら `and all of them spoke …` となる。",
      k: "コンマ＋`all of whom`（そして、その人たち全員が）" });
    q({ e: "He bought two novels, neither of [] was interesting.", tr: "彼は小説を2冊買ったが、どちらもおもしろくなかった。",
      o: ["which", "them", "that", "what"],
      h: "先行詞は物。前置詞のうしろに置ける関係代名詞は？",
      s: "先行詞が物（`two novels`）なので `which`。前置詞 `of` のうしろに、関係代名詞の `that` や `what` は使えない。`them` では、2つの文をつなげない。",
      k: "コンマ＋`neither of which`（そして、そのどちらも…ない）" });
    q({ t: "tense", e: "I'll call you when I [] my homework.", tr: "宿題が終わったら、電話するね。",
      o: ["have finished", "will finish", "will have finished", "had finished"],
      h: "`when`（〜したら）の節の中では、未来のことでも `will` を使わない。",
      s: "時を表す節（`when`・`until`・`before`・`as soon as` など）の中では、未来のことでも `will` を使わず<b>現在形</b>にする。「〜し終えたら」と完了を表すときは<b>現在完了形</b>。",
      k: "時を表す節の中は、現在形・現在完了形" });
    q({ t: "tense", e: "Let's wait here until the rain [].", tr: "雨がやむまで、ここで待とう。",
      o: ["stops", "will stop", "stopped", "would stop"],
      h: "`until`（〜するまで）は、時を表す節を作る。",
      s: "`until`（〜するまで）の節は時を表すので、未来のことでも現在形 `stops` を使う。",
      k: "`until S 現在形`（〜するまで）" });
    q({ t: "nonf", e: "The [] fans ran onto the field when their team won.", tr: "チームが勝つと、興奮したファンたちが、フィールドにかけこんだ。",
      o: ["excited", "exciting", "excite", "excitement"],
      h: "ファンは「わくわくさせる」側か、「わくわくさせられる」側か。",
      s: "`excite` は「〜をわくわくさせる」。ファンは「わくわく<b>させられた</b>（興奮した）」側なので、過去分詞 `excited`。`an exciting game`（わくわくさせる試合）と区別しよう。",
      k: "人が「興奮した」＝`excited` ／ 物が「わくわくさせる」＝`exciting`" });

    /* ── 第2問 ── */
    q = S(2, "nonf");
    q({ d: 2, e: "There [] no bus on Sundays, we had to walk to the station.", j: "日曜日はバスがなかったので、私たちは駅まで歩かなければならなかった。", vb: "be",
      b: ["being"],
      h: "接続詞（`As`）を使わずに理由を表す ＝ 分詞構文。",
      s: "`As there was no bus …` を分詞構文にした形。`There is 〜` の文では、`there` を残して `There being 〜` とする（主語が、あとの文の主語とちがう分詞構文）。",
      k: "`There being 〜`（〜があるので・〜があって）" });
    q({ e: "We haven't decided [1] [2] invite to the party.", j: "パーティーにだれを招待するか、まだ決めていない。",
      b: ["who|whom", "to"],
      h: "「だれを〜すればよいか」＝ 疑問詞＋不定詞。",
      s: "疑問詞＋`to do`：`who to invite`＝「だれを招待すればよいか」。`what to do`（何をすればよいか）・`how to do`（どうやって〜するか）・`where to go`（どこへ行けばよいか）も同じ形。",
      k: "疑問詞＋`to do`（…を〜すればよいか）" });
    q({ t: "cmp", d: 2, e: "Not until yesterday [1] I [2] the news.", j: "昨日になってはじめて、私はその知らせを聞いた。", vb: "hear",
      b: ["did", "hear"],
      h: "否定の語句が文の頭に出ると、うしろは疑問文と同じ語順になる。",
      s: "否定の語句（`Not until yesterday`）を文の頭に出すと、うしろは<b>疑問文と同じ語順</b>（倒置）になる → `did I hear`。「昨日までは聞かなかった」→「昨日になってはじめて聞いた」。＝`It was not until yesterday that I heard the news.`",
      k: "`Not until … did S 原形`（…になってはじめて〜した）" });
    q({ add: 1, e: "The woman was so kind to show me the way to the museum.", j: "その女性は、親切にも、美術館への道を教えてくれた。",
      b: ["as"], fin: "The woman was so kind <b>as</b> to show me the way to the museum.",
      h: "「〜するほど親切」。`so … (　) to do` の形。",
      s: "`so … as to do`＝「〜するほど…、とても…なので〜する」。＝`The woman was kind enough to show me the way.`",
      k: "`so … as to do`＝`… enough to do`" });
    q({ t: "tense", add: 1, e: "This is the heaviest snow we have in ten years.", j: "これは、この10年で（私たちが経験した中で）最もひどい大雪だ。",
      b: ["had"], fin: "This is the heaviest snow we have <b>had</b> in ten years.",
      h: "「今までに経験した中で」＝ 現在完了形。「雪が降る」は `have snow`。",
      s: "「（今までに）〜した中で最も…」＝ `the`＋最上級＋名詞＋`(that) S have 過去分詞`。「雪が降る」を `have snow` と言うので、その現在完了形 `have had` になる。",
      k: "`the`＋最上級＋名詞＋`S have 過去分詞`（〜した中で最も…）" });
    q({ t: "tense", add: 1, e: "When we got to the station, the last train already left.", j: "私たちが駅に着いたとき、最終列車はもう出てしまっていた。",
      b: ["had"], fin: "When we got to the station, the last train <b>had</b> already left.",
      h: "「着いた」よりも前に、「出てしまっていた」。",
      s: "「着いた」（過去）よりも<b>前</b>に「出てしまっていた」ので、過去完了形 `had`＋過去分詞。",
      k: "`had`＋過去分詞（過去のある時より、もっと前）" });

    /* ── 第3問 ── */
    q = S(3, "write", { d: 2 });
    q({ q: "沖縄に来たのは、それが3回目だった。", w: "it was|the third|time|I|had been|to Okinawa", x: "have been",
      h: "「〜するのは…回目だ」は `It is the … time (that) S have 過去分詞`。過去の文ではどうなる？",
      s: "`It is the … time (that) S have 過去分詞`＝「S が〜するのは…回目だ」。「〜だった」と過去のことなので、`have been` も過去完了の `had been` になる。",
      k: "`It was the third time S had 過去分詞`（〜するのは3回目だった）" });
    q({ q: "だれが次のキャプテンになりそうだと思いますか。", w: "who|do you think|is|most likely|to become|the next captain", x: "will", tail: "?",
      h: "「〜だと思いますか」は、疑問詞のすぐあとに `do you think`。",
      s: "「だれが〜だと思いますか」とたずねるときは、疑問詞を文の頭に出し、すぐあとに `do you think` を置く。`be likely to do`＝「〜しそうだ」、`most likely`＝「いちばん〜しそう」。",
      k: "疑問詞＋`do you think`＋V …?" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "Cutting down the forest will destroy the [] of many wild animals.", tr: "森を切りたおすと、多くの野生動物の生息地がこわされてしまう。",
      o: ["habitat", "habit", "hazard", "heritage"],
      s: "`habitat`＝「生息地、すみか」。<br>`habit`＝習慣／`hazard`＝危険／`heritage`＝遺産",
      k: "`habitat`（生息地）" });
    q({ e: "A drop of pond water contains a lot of very small [].", tr: "1滴の池の水には、とても小さな生物がたくさんふくまれている。",
      o: ["organisms", "organizations", "origins", "ornaments"],
      s: "`organism`＝「生物、有機体」。<br>`organization`＝組織／`origin`＝起源／`ornament`＝かざり",
      k: "`organism`（生物）" });
    q({ e: "The land was so [] that the farmers could not grow anything.", tr: "その土地はとてもやせていて、農家の人たちは何も育てることができなかった。",
      o: ["barren", "fertile", "mild", "moist"],
      s: "`barren`＝「（土地が）やせた、不毛の」。反対は `fertile`＝（土地が）肥えた。<br>`mild`＝おだやかな／`moist`＝しめった",
      k: "`barren`（不毛の）⇔ `fertile`（肥えた）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: P("<b>From Mao to Mr. Green</b><br>I always enjoy your English class. I want to speak English better, but when people talk to me, I get nervous and cannot say anything. Could you give me some advice?", "dlg") +
        P("<b>From Mr. Green to Mao</b><br>Thank you for your e-mail. First of all, don't be afraid of making mistakes. Try to speak whenever [1]. Second, learn expressions like “Really?”, “I see,” and “That's great!” [2]. They [3], so the other person will feel happy and tell you more. Good luck!", "dlg"),
      sxT: "メールの訳",
      sx: JP("<b>まおからグリーン先生へ</b><br>いつも先生の英語の授業を楽しんでいます。英語をもっと上手に話したいのですが、話しかけられると緊張して、何も言えなくなってしまいます。何かアドバイスをいただけますか。<br><b>グリーン先生からまおへ</b><br>メールをありがとう。まず、まちがえることをおそれないでください。①英語を話す機会があるときはいつでも、話すようにしましょう。次に、「本当？」「なるほど」「すごいね！」のような表現を覚えましょう。②会話では、このような短い返事を使うとよいでしょう。③あなたが注意深く聞いているということが相手に伝わるので、相手はうれしくなって、もっと話してくれるでしょう。がんばってください！"),
    });
    q({ t: "write", q: "返信の①に入る部分を作ろう。<br><b>「英語を話す機会があるときは（いつでも）」</b>", w: "you have|a chance|to speak|English", x: "speaking", lead: "Try to speak whenever",
      h: "「〜する機会」＝ `a chance` ＋ 不定詞。",
      s: "`whenever S V`＝「〜するときはいつでも」。`a chance to do`＝「〜する機会」（不定詞の形容詞的用法）。",
      k: "`a chance to do`（〜する機会）" });
    q({ t: "write", q: "返信の②に入る文を作ろう。<br><b>「会話では、このような短い返事を使うとよいでしょう。」</b>", w: "you should|use|these|short responses|in|conversation", x: "while", alt: ["in|conversation|you should|use|these|short responses"],
      h: "「〜するとよい」は `should`。「会話では（会話の中で）」は、前置詞＋名詞。",
      s: "`should`＋原形＝「〜するとよい、〜すべきだ」。`response`＝「返事、反応」。`while` は接続詞なので、すぐうしろに名詞だけを置くことはできない。",
      k: "`should`＋原形（〜するとよい）・`response`（返事）" });
    q({ t: "write", q: "返信の③に入る部分を作ろう。<br><b>「（それらは）あなたが注意深く聞いているということを示します」</b>", w: "show|that|you are|listening|carefully", x: "listened", lead: "They", tail: ", so the other person will feel happy.", alt: ["show|that|you are|carefully|listening"],
      h: "「〜ということを示す」は `show that`。「聞いている」は進行形。",
      s: "`show (that) S V`＝「〜ということを示す」（`indicate that S V` でもよい）。「聞いている」は進行形 `are listening`。",
      k: "`show[indicate] that S V`（〜ということを示す）" });
    q({ q: "まおが困っているのは、どんなことか。", o: ["話しかけられると緊張して、何も言えなくなること。", "英語の授業が、つまらないと感じること。", "先生の英語が速すぎて、聞き取れないこと。", "英語でメールを書くのに、時間がかかること。"],
      h: "まおのメールの、`but` のうしろを読む。",
      s: "`when people talk to me, I get nervous and cannot say anything`（話しかけられると緊張して、何も言えない）と書いている。`get nervous`＝緊張する。授業は楽しんでいる（`I always enjoy your English class.`）。",
      k: "`but`（しかし）のあとに、言いたいことが来る" });
  })();

  /* ══════════════════════════════════════════════════════════════
     基礎セット11
     ══════════════════════════════════════════════════════════════ */
  sets(11, [
    ["文法（えらぶ）", "同格の that・述語動詞・in case・whoever・cause O to do", 5],
    ["文法（前置詞）", "from・into・of・with・to・over・for", 6],
    ["英作文", "might as well … as 〜・Let me do", 4],
    ["語い（仕事）", "assemble・scheme・union", 3],
    ["資料（将来の仕事）", "2人の意見と、これからも残る仕事の説明を読み取る", 5],
  ]);
  (function () {
    const S = mk(11);
    /* ── 第1問 ── */
    let q = S(1, "relc");
    q({ e: "There is no evidence [] he was in the room that night.", tr: "その夜、彼がその部屋にいたという証拠はない。",
      o: ["that", "which", "what", "of"],
      h: "うしろの `he was in the room` は、完全な文。",
      s: "`evidence that S V`＝「〜という証拠」。`that` 以下が `evidence`（証拠）の内容を説明している（同格の that）。うしろが完全な文なので、関係代名詞の `which`・`what` は使えない。前置詞 `of` のうしろに、文は続かない。",
      k: "`evidence that S V`（〜という証拠）＝ 同格の that" });
    q({ t: "tense", d: 2, e: "This novel, which was written by a high school student, [] into ten languages.", tr: "この小説は、高校生によって書かれたものだが、10の言語に翻訳されている。",
      o: ["has been translated", "translating", "to be translated", "having translated"],
      h: "コンマにはさまれた部分をとりのぞいて、文の骨組みを見る。",
      s: "コンマにはさまれた `which was written …` をとりのぞくと、`This novel (　) into ten languages.` となり、<b>述語動詞</b>がないことがわかる。小説は「翻訳<b>される</b>」側なので受け身。",
      k: "コンマにはさまれた部分をとりのぞいて、述語動詞をさがす" });
    q({ e: "Take some extra money with you [] you need it.", tr: "必要になるといけないから、余分にお金を持っていきなさい。",
      o: ["in case", "so that", "unless", "as if"],
      h: "「〜するといけないから、〜の場合にそなえて」。",
      s: "`in case S V`＝「〜するといけないから、〜する場合にそなえて」。`so that`＝〜するように／`unless`＝〜しないかぎり／`as if`＝まるで〜のように。",
      k: "`in case S V`（〜するといけないから）" });
    q({ e: "[] comes first will get the best seat.", tr: "最初に来た人が、いちばんよい席をとれる。",
      o: ["Whoever", "Who", "Anyone", "Whatever"],
      h: "「〜する人はだれでも」。動詞が2つ（`comes`・`will get`）あることに注目。",
      s: "`whoever`＋V＝「〜する人はだれでも」（＝`Anyone who`）。`Whoever comes first`（最初に来る人はだれでも）が、文の主語。`Anyone` だけでは、2つの動詞を1つの文にまとめられない。",
      k: "`Whoever`＋V＝`Anyone who`＋V" });
    q({ t: "verb", e: "The heavy rain caused the river [].", tr: "大雨で、川の水かさが増した。",
      o: ["to rise", "rise", "rising", "rose"],
      h: "`cause O` のうしろの形は？",
      s: "`cause O to do`＝「（原因となって）O に〜させる」。大雨が原因で、川が増水した。`rise`＝上がる（rise – rose – risen）。",
      k: "`cause O to do`（O に〜させる）" });

    /* ── 第2問 ── */
    q = S(2, "noun", { ins: "空所に入る<b>前置詞</b>を入力してください" });
    q({ e: "A lot of people in this area are suffering [] hunger.", j: "この地域では、多くの人が飢えに苦しんでいる。",
      b: ["from"],
      h: "「（苦しみの）もと・原因」を表す前置詞。",
      s: "`suffer from 〜`＝「〜に苦しむ、（病気に）かかる」。",
      k: "`suffer from 〜`（〜に苦しむ）" });
    q({ e: "The magician changed the handkerchief [] a white bird.", j: "そのマジシャンは、ハンカチを白い鳥に変えた。",
      b: ["into|to"],
      h: "「〜の中へ」→「（変化して）〜に」。",
      s: "`change A into B`＝「A を B に変える」。`into` は、変化したあとの姿を表す（`turn A into B`・`translate A into B` も同じ）。",
      k: "`change A into B`（A を B に変える）" });
    q({ e: "This song reminds me [] my elementary school days.", j: "この歌を聞くと、小学生のころを思い出す。",
      b: ["of"],
      h: "`remind A (　) B`（A に B を思い出させる）。",
      s: "`remind A of B`＝「A に B を思い出させる」。「この歌は、私に小学生のころを思い出させる」→「この歌を聞くと思い出す」。",
      k: "`remind A of B`（A に B を思い出させる）" });
    q({ t: "subj", e: "[] a little more time, I could have finished the test.", j: "もう少し時間があったら、テストを終えられたのに。",
      b: ["with|given"],
      h: "「〜があれば」。`without`（〜がなければ）の反対。",
      s: "`with 〜` が if 節のかわりをして「（もし）〜があれば」の意味になる。＝`If I had had a little more time, …`。反対は `without 〜`（〜がなければ）。",
      k: "`With 〜, S could have 過去分詞`（〜があったら…できたのに）" });
    q({ e: "[] my disappointment, the concert was canceled.", j: "がっかりしたことに、コンサートは中止になった。",
      b: ["to|much to"],
      h: "`(　) my surprise`（驚いたことに）と同じ形。",
      s: "`to one's 感情を表す名詞`＝「〜したことに」：`to my disappointment`（がっかりしたことに）・`to my surprise`（驚いたことに）・`to my joy`（うれしいことに）。",
      k: "`to one's disappointment`（がっかりしたことに）" });
    q({ e: "Let's talk about our plans [] a cup of coffee.", j: "コーヒーを飲みながら、計画について話そう。",
      b: ["over"],
      h: "カップを「こえて」向かい合っているようすを思いうかべる。",
      s: "`over a cup of coffee`＝「コーヒーを飲みながら」。向かい合った2人の間に、コーヒーがあるようすから。",
      k: "`over a cup of coffee`（コーヒーを飲みながら）" });
    q({ e: "What do you need such a big box []?", j: "そんなに大きな箱が、何のために必要なの？",
      b: ["for"],
      h: "「何のために」＝ 目的を表す前置詞が、文の終わりに残る。",
      s: "`What … for?`＝「何のために…か」（＝`Why …?`）。`for what`（何のために）の `what` が文の頭に出て、`for` がうしろに残った形。",
      k: "`What … for?`（何のために…か）" });

    /* ── 第3問 ── */
    q = S(3, "write");
    q({ q: "そんな高い時計を買うくらいなら、お金を捨てる方がましだ。", w: "you|might as well|throw away|your money|as|buy|such an expensive watch", x: "than", d: 2,
      h: "「…するくらいなら〜する方がましだ」は `might as well 〜 as …`。",
      s: "`might as well 〜 as …`＝「…するくらいなら〜する方がましだ、…するのは〜するのと同じようなものだ」。`as` の前とうしろには、動詞の原形が来る。",
      k: "`might as well 〜 as …`（…するくらいなら〜する方がましだ）" });
    q({ q: "なぜ新しい規則が必要なのかを、説明させてください。", w: "let me|explain|why|the new rule|is|necessary", x: "to explain",
      h: "「私に〜させてください」は `Let me` ＋ 何？",
      s: "`let O 原形`＝「O に〜させてやる（許す）」。`Let me 〜`＝「私に〜させてください」。`why` のうしろは、ふつうの文の語順（間接疑問）。",
      k: "`Let me 原形`（私に〜させてください）" });

    /* ── 第4問 ── */
    q = S(4, "vocab");
    q({ e: "In this factory, robots [] cars from thousands of parts.", tr: "この工場では、ロボットが何千もの部品から車を組み立てている。",
      o: ["assemble", "resemble", "assist", "assume"],
      s: "`assemble`＝「〜を組み立てる」（「集まる」の意味もある）。<br>`resemble`＝〜に似ている／`assist`＝〜を手伝う／`assume`＝〜だと思いこむ",
      k: "`assemble`（〜を組み立てる）" });
    q({ e: "The government started a new [] to help young people find jobs.", tr: "政府は、若者が仕事を見つけるのを助ける、新しい制度を始めた。",
      o: ["scheme", "scene", "scent", "scar"],
      s: "`scheme`＝「計画、制度」（「たくらみ」という悪い意味になることもある）。<br>`scene`＝場面／`scent`＝香り／`scar`＝傷あと",
      k: "`scheme`（計画・制度）" });
    q({ e: "The workers formed a labor [] to ask for higher pay.", tr: "労働者たちは、賃上げを求めるために労働組合を作った。",
      o: ["union", "unit", "onion", "opinion"],
      s: "`union`＝「組合、連合」（`labor union`＝労働組合）。<br>`unit`＝単位／`onion`＝玉ねぎ／`opinion`＝意見",
      k: "`union`（組合）" });

    /* ── 第5問 ── */
    q = S(5, "read", {
      ctx: "<b>資料1</b>　2人の高校生が、将来の働き方について話しています。" +
        DLG([
          ["Haruto", "I want to work for the same company until I retire. If I do so, I can get a stable income and plan my life easily."],
          ["Emma", "I'd like to change jobs every few years. Each new job will teach me a new skill, and that is more important to me than money."],
        ]) + "<b>資料2</b>　ある記事の一部です。" +
        P("Today, machines are doing many kinds of jobs. However, researchers say that people will still be needed for the following jobs: (1) jobs that create something new, such as songs and stories, (2) jobs that support people by understanding their feelings, and (3) jobs that teach people or lead a team. On the other hand, machines will probably take over jobs in which people repeat the same simple work every day."),
      sxT: "資料の訳",
      sx: JP("<b>資料1</b><br><b>はると</b>：定年まで、同じ会社で働きたいです。そうすれば、安定した収入が得られて、人生の計画も立てやすいからです。<br><b>エマ</b>：数年ごとに仕事を変えたいです。新しい仕事につくたびに、新しい技能が身につきます。私には、お金よりもその方が大切です。<br><b>資料2</b><br>今日、機械はいろいろな仕事をしている。しかし、研究者によると、次の仕事には、これからも人間が必要だという。(1) 歌や物語など、新しいものを生み出す仕事、(2) 人の気持ちを理解して、支える仕事、(3) 人に教えたり、チームを率いたりする仕事。一方、毎日同じ単純な作業をくり返す仕事は、おそらく機械がするようになるだろう。"),
    });
    q({ q: "はるとの考えと合うものはどれか。", o: ["安定した収入を得るために、定年まで同じ会社で働きたい。", "新しい技能を身につけるために、仕事を次々に変えたい。", "収入よりも、自由な時間を大切にしたい。", "若いうちに、自分の会社を作りたい。"],
      h: "`retire`＝定年で退職する、`a stable income`＝安定した収入。",
      s: "`work for the same company until I retire`（定年まで同じ会社で働く）、その理由として `a stable income`（安定した収入）を挙げている。2つ目の選択肢は、エマの考え。",
      k: "`until I retire`（定年まで）・`a stable income`（安定した収入）" });
    q({ q: "資料2によると、これからも人間が必要とされる仕事に<b>当てはまらない</b>ものはどれか。", o: ["駐車場の入口で、券をわたす係の人", "なやみを聞いて、助言をするカウンセラー", "子どもたちに絵を教える先生", "ゲームの物語を考える作家"],
      h: "(1) 新しいものを生み出す、(2) 気持ちを理解して支える、(3) 教える・率いる、のどれにも当てはまらないもの。",
      s: "券をわたす仕事は、毎日同じ単純な作業をくり返すので、機械がするようになると考えられる。カウンセラーは (2)、先生は (3)、作家は (1) に当てはまる。",
      k: "`repeat the same simple work`（同じ単純な作業をくり返す）" });
    q({ q: "エマが、仕事でいちばん大切だと考えているものはどれか。", o: ["新しい技能を身につけること", "高い給料をもらうこと", "同じ場所で長く働くこと", "有名な会社に入ること"],
      h: "`that is more important to me than money` の `that` は、何を指すか。",
      s: "`Each new job will teach me a new skill, and that is more important to me than money.`（新しい技能が身につくことの方が、お金よりも大切）と述べている。",
      k: "`more important than money`（お金よりも大切）" });
  })();

  D.finalize(D);
})();
