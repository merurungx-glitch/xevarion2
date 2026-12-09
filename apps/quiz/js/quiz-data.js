/* ============================================================
   MagiQuiz — quiz-data.js（問題・ルールの数字）
   ★★ 2026-11-05 全面作り直し（ご指定「デザインから仕組みまで全てを1から構想しなおし」）
   ------------------------------------------------------------
   ・問題は初代 MagiChemLex の「基礎セット1〜4 の改題」196問（★ 2026-11-23 XEVARION II へ移しかえ：問題と部品ごと MagiQuiz の中へ＝js/quiz-qdata.js）。
     初代は ChemLex の mcl-data*.js を同じページで読んでいた。
   ・出題範囲は <b>基礎セット1〜4 の改題すべて</b>（ご指定）。前の版で外していた
     図つき・いくつも選ぶ問題・選択肢が7つ以上・長い問題も、ぜんぶ出す。
   ★★ 2026-12-07 ご指定「MagiQuiz に問題を追加」→ 156問を足して 352問（化学 314・物理 38）＝js/quiz-qdata2.js。
     ・化学：基礎セット4・5 と、難関セット1 第1問の改題／物理：標準セット1 の関連問題 第4〜6問。どれを出すかは下の SETS
     ・★ 2026-12-08 ご指定「選択肢の方がよい」：出すのは選択肢の問題だけ（c＝1つ・m＝いくつも）。MagiLex で数を入れて答える13問は、選択肢の問題に直して入れた
   ★ 2026-12-10 ご指定「MagiQuiz に化学の基礎セット6も追加」→ 58問（合成高分子化合物）を足して 410問（化学 372・物理 38）。数を入れる3問は選択肢に直した（tools/quizq/gen.py）
   ★ 2026-12-10 ご指定「山手線のボーナス問題」→ js/quiz-yama.js（問題はその場で組み立てる・点は RULE.SCORE.bonus・出る確率は RULE.YAMA_P）
   ・書式・判定・計算問題かどうかは js/quiz-chem.js（window.MCL・初代 ChemLex の mcl-core.js の写し）。isCalc で「計算問題」＝ChemLex の指定どおり。
   ・むずかしさ lv（1〜3）は、もとの d・選択肢の数・文の長さから決める（クイズタワーの階に使う）。
   ★ 試験名・大学名・年度などの固有名詞は出さない（MagiChemLex と同じ決まり）。
   ============================================================ */
(function () {
  "use strict";
  const MQ = (window.MQ = window.MQ || {});
  const D = window.MCL_DATA, M = window.MCL;

  const fmt = (s) => (M ? M.fmt(s) : String(s == null ? "" : s));
  const fmtOpt = (q, s) => (M ? M.fmtOpt(q, s) : String(s));
  const plain = (s) => String(s == null ? "" : s).replace(/<[^>]+>/g, "").replace(/[{}^_]/g, "");

  /* ★ 2026-12-07 MagiLex の難易度が5段階になり、もとの「基礎セット1〜4」は「標準セット1〜4」に名前がかわった（中身・組の番号はそのまま） */
  /* ★★ 2026-12-07 出題範囲：科目 → セット。SETS＝[番号, 名前, 科目, そえる字]（画面に出す順）
     ★ 番号は D.SETS の grp。端末の設定（x2a.quiz.setup）・途中の試合・2台で対戦の部屋に残るので、あとから変えない */
  const SUBJ = [["chem", "化学", ""], ["phy", "物理", "標準セット1 の関連問題"]];
  const SETS = [
    [19, "基礎セット4", "chem", ""], [20, "基礎セット5", "chem", ""], [21, "基礎セット6", "chem", ""],   /* ★ 2026-12-10 基礎セット6（合成高分子化合物） */
    [12, "標準セット1", "chem", ""], [13, "標準セット2", "chem", ""], [14, "標準セット3", "chem", ""], [15, "標準セット4", "chem", ""],
    [1, "難関セット1", "chem", "第1問"],
    [102, "光電効果", "phy", "第4問"], [103, "電子線の回折", "phy", "第5問"], [104, "原子核と半減期", "phy", "第6問"],   /* ★ 2026-12-09 MagiLex の物理の標準セット1 で、番号が +2 された（問題・範囲の番号 102〜104 はそのまま） */
  ];
  const SUBOF = {}; SETS.forEach((s) => { SUBOF[s[0]] = s[2]; });
  /* 分野＝[f, 名前, 科目]。準備でしぼれるのは化学の分野（CFIELDS）だけ＝物理はセットがそのまま分野ごとなので */
  const FIELDS = [["inorg", "無機", "chem"], ["org", "有機", "chem"], ["poly", "高分子", "chem"], ["theory", "理論", "chem"], ["patom", "原子", "phy"], ["pwave", "波動", "phy"]];
  const CFIELDS = FIELDS.filter((f) => f[2] === "chem");

  /* ══ ルールの数字（ここだけ見れば全部わかるように） ══ */
  const RULE = {
    /* 1回の解答時間（秒）。n＝ふつうの問題・c＝計算問題（ご指定「計算問題の制限時間は長く」）。
       長い文・図・いくつも選ぶ問題・選択肢が多い問題は limitOf で少し足す。 */
    LIMIT: { short: { n: 30, c: 90, nm: "みじかめ" }, mid: { n: 45, c: 120, nm: "ふつう" }, long: { n: 60, c: 180, nm: "ながめ" }, off: { n: 0, c: 0, nm: "なし" } },
    /* 爆弾の時間（秒・ラウンドごとに範囲の中からランダム）。ご指定「爆弾の時間をより長く」で前の 28〜45 秒から大きくのばした。
       ★★ 2026-11-05 ご指定「より少しだけ伸ばして」→ さらに少しのばした（前：90–150／150–270／270–420）。
       ★ 数えるのは<b>問題に答えている間だけ</b>（解説・手番の受けわたしのあいだは止まる） */
    FUSE: { short: { r: [110, 170], nm: "みじかめ" }, mid: { r: [180, 300], nm: "ふつう" }, long: { r: [300, 450], nm: "ながめ" } },
    /* ★★ 2026-11-05 早押しバトル。read＝問題文が出る速さ（1秒に何文字）／limit＝ブザーを押してから答えるまでの秒［ふつう, 計算］／
       last＝文が出おわってから押せる秒（計算は lastCalc）／maxQ＝ここまでで決着がつかなければ点の順で終わり */
    RUSH: { read: { fast: { cps: 50, nm: "はやい" }, mid: { cps: 30, nm: "ふつう" }, slow: { cps: 18, nm: "ゆっくり" } },
      /* ★★ 2026-11-10 ご指定「早押しのボタンを押すまでの制限時間が少し短い」→ last 12→18 秒・計算 20→30 秒 */
      limit: { short: [10, 40], mid: [15, 60], long: [20, 90], off: [0, 0] }, last: 18, lastCalc: 30, maxQ: 30 },
    /* クイズタワー：10階・チェックポイントは3階と7階 */
    LADDER: [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000],
    SAFE: { 3: 1, 7: 1 },
    /* スコアアタック：正解の点（難しいほど高い）＋速さのボーナス（最大100）＋連続正解（1問ごとに +20・最大 +100）
       ★ 2026-12-10 山手線ボーナス（quiz-yama.js）：正解 bonus＋速さ（最大100）。連続正解の点は足さない（連続の数はとぎれない）。
         bonus はプレイの前にえらぶ（setup.ybpt・はじめは ふつう）：少なめ low＝200（最大 300）・ふつう mid＝300（最大 400）・多め high＝400（最大 500）。
         ご相談「最大点数は 450 くらい？」で 350 →「最大 500 点くらいにしてもよいかも」で 400 → ご指定「多め、少なめで調節可能に」「追加で中間で400を」で3段に。
         ふつうの問題の上限（むずかしい計算問題を速く・連続で）は 450 なので、多めはいつもいちばん高い点・少なめはむずかしい問題くらいの点 */
    SCORE: { base: [0, 100, 150, 200], calc: 50, time: 100, comboStep: 20, comboMax: 100, bonus: { low: 200, mid: 300, high: 400 } },
    /* ★ 2026-12-10 山手線ボーナスの出る確率＝3つのモードとも1問ごとに 15%（同じ人に続けては出さない・タワーは4階から）。
       ★ はじめはスコアアタックだけ「1人5問ごと」・ほかは 1/6 → ご指定「スコアタも確率でよい」「3つとも確率15％くらいでよい」 */
    YAMA_P: 0.15,
    /* 賞金をもらえるのは、3問以上答えた人だけ（すぐやめて賞金だけ受け取らないように） */
    PRIZE_MIN_ANS: 3,
    /* ★★ 2026-11-08 ご指定「全体の賞金の額を上げて」→ 順位の賞金（1位〜8位・XEVA）。前は GameLink の共通表（1位 250〜5位 50）だった */
    PRIZES: [1000, 700, 500, 350, 250, 180, 120, 80],
    /* ひとりで遊んだときのごほうび（順位の賞金のかわり）：正解1問 40 XEVA・1回 400 XEVA まで（★ 11-08 前は 10・100） */
    SOLO_PER_OK: 40, SOLO_MAX: 400,
  };

  function grpOf(q) {
    if (q.g === "o") { const S = D.SETS[q.set]; return S ? S.grp : 0; }
    return q.sg || 0;
  }
  /* むずかしさ：1 やさしい／2 ふつう／3 むずかしい */
  function lvOf(q, len) {
    const s = (q.d || 1) + ((q.o || []).length >= 6 ? 0.5 : 0) + (len > 220 ? 0.4 : 0) + (q.type === "m" ? 0.4 : 0) + (M && M.isCalc(q) ? 0.5 : 0);
    return s < 1.5 ? 1 : s < 2.3 ? 2 : 3;
  }
  let ALL = null;
  function all() {
    if (ALL) return ALL;
    if (!D || !Array.isArray(D.Q)) return (ALL = []);
    ALL = [];
    D.Q.forEach((q) => {
      const grp = grpOf(q), sub = SUBOF[grp];
      /* ご指定「MagiChemLex の基礎セット1-4 の改題のみの全てを出題範囲」→ g === "o"（改題）で範囲（SETS）の組なら、形式を問わずぜんぶ */
      if (q.g !== "o" || !sub) return;
      if (q.type !== "c" && q.type !== "m") return;
      if (!Array.isArray(q.o) || q.o.length < 2) return;
      const len = plain(q.ctx).length + plain(q.q).length;
      ALL.push({ q, id: q.id, grp, sub, f: q.f || "inorg", len, n: (q.o || []).length, lv: lvOf(q, len), calc: !!(M && M.isCalc(q)), fig: !!q.fig });
    });
    return ALL;
  }
  /* 出題範囲で絞った問題。c＝{ sets, fields, calc:true/false } */
  function pool(c) {
    const S = {}, F = {};
    (c.sets || []).forEach((v) => { S[v] = 1; });
    (c.fields || []).forEach((v) => { F[v] = 1; });
    return all().filter((x) => S[x.grp] && (x.sub !== "chem" || F[x.f]) && (c.calc !== false || !x.calc));
  }
  function count(c) { return pool(c).length; }
  /* ★ 2026-12-07「化学 314問・物理 38問」 */
  function mix(list) {
    return SUBJ.map((s) => [s[1], list.filter((x) => x.sub === s[0]).length]).filter((a) => a[1]).map((a) => a[0] + " " + a[1] + "問").join("・");
  }

  /* ══ 最近出した問題（この端末）＝つぎの試合ではできるだけ出さない ══ */
  const RECENT_KEY = "x2a.quiz.recent";
  function recent() { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]") || []; } catch (e) { return []; } }
  function markUsed(id) {
    try { const a = recent().filter((x) => x !== id); a.unshift(id); localStorage.setItem(RECENT_KEY, JSON.stringify(a.slice(0, 600))); } catch (e) {}
  }
  /* 問題を1つえらぶ。used＝この試合で出した id の集まり（Set）／want＝{ lv:[1,2], notCtx:直前の設定文 } */
  function pick(list, used, want) {
    want = want || {};
    const rc = recent(), rpos = {}; rc.forEach((id, i) => { rpos[id] = i; });
    const tries = [
      (x) => (!want.lv || want.lv.indexOf(x.lv) >= 0) && (!want.notCtx || x.q.ctx !== want.notCtx),
      (x) => !want.notCtx || x.q.ctx !== want.notCtx,
      () => true,
    ];
    for (let round = 0; round < 2; round++) {
      for (const ok of tries) {
        const c = list.filter((x) => !used.has(x.id) && ok(x));
        if (!c.length) continue;
        /* 最近出していないものほど選ばれやすく */
        /* ★ 2026-12-07 問題が352問になったので、まだ出していない問題がいつもいちばん選ばれやすいようにした（前は 6 と 1＋順番/60） */
        const w = c.map((x) => (rpos[x.id] == null ? 8 : 1 + Math.min(4.5, rpos[x.id] / 60)));
        let r = Math.random() * w.reduce((a, b) => a + b, 0);
        for (let i = 0; i < c.length; i++) { r -= w[i]; if (r <= 0) return c[i]; }
        return c[c.length - 1];
      }
      /* 範囲の問題を出しきったら、もう一周 */
      used.clear();
    }
    return list[0] || null;
  }
  /* 選択肢の並び（「正しい／誤り」の2択と q.fix はそのまま・ほかはまぜる）。もとの番号の配列を返す */
  function order(q) {
    const idx = (q.o || []).map((_, i) => i);
    if (q.fix || (idx.length === 2 && /^(正しい|誤り)$/.test(String(q.o[0])) && /^(正しい|誤り)$/.test(String(q.o[1])))) return idx;
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }
  /* 1回の解答時間（秒）。preset＝RULE.LIMIT のキー。0＝なし */
  function limitOf(x, preset) {
    const L = RULE.LIMIT[preset] || RULE.LIMIT.mid;
    if (!L.n) return 0;
    if (x.calc) return L.c;
    let t = L.n;
    if (x.len > 320) t += 20; else if (x.len > 200) t += 10;
    if (x.fig) t += 10;
    if (x.q.type === "m") t += 10;
    if (x.n >= 8) t += 10;
    return t;
  }
  /* 選択肢の札。ふだんは A・B・C…。選択肢の中身が「A」「a・b」のようなローマ字の問題は、札の文字とまぎらわしいので 1・2・3… にする */
  function labels(q) {
    const t = (q.o || []).map((s) => plain(s).trim());
    const alpha = t.some((s) => /^[A-Za-z]([\s・,、と]+[A-Za-z])*$/.test(s));
    return alpha ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] : "ABCDEFGHIJKL".split("");
  }
  /* 早押し：ブザーを押してから答えるまでの秒（0＝なし） */
  function rushLimit(x, preset) {
    const L = RULE.RUSH.limit[preset] || RULE.RUSH.limit.mid;
    if (!L[0]) return 0;
    return (x.calc ? L[1] : L[0]) + (x.q.type === "m" ? 5 : 0) + (x.n >= 8 ? 5 : 0);
  }
  const topicName = (t) => (D && D.T && D.T[t] ? D.T[t].nm : "");
  const fieldName = (f) => { const r = FIELDS.find((x) => x[0] === f); return r ? r[1] : ""; };
  /* ★ 2026-12-07 問題の札：「化学・無機」「物理・原子」 */
  const tagName = (f) => { const r = FIELDS.find((x) => x[0] === f), s = r && SUBJ.find((x) => x[0] === r[2]); return r ? (s ? s[1] + "・" : "") + r[1] : ""; };
  const judge = (q, sel) => (M ? M.judge(q, sel) : false);
  /* 正解の番号（配列でそろえる） */
  const answers = (q) => (Array.isArray(q.a) ? q.a.slice() : [q.a]);

  MQ.Data = { ok: !!(D && D.Q && M), RULE, all, pool, count, pick, order, limitOf, markUsed, recent, fmt, fmtOpt, plain, SUBJ, SETS, SUBOF, FIELDS, CFIELDS, mix, topicName, fieldName, tagName, judge, answers, labels, rushLimit };
})();
