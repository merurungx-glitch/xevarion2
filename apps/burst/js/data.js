// MagiBurst II — データ（キャラ・アビリティ）。敵とステージは stages.js。★ このファイルは II のキャラ詳細（portal/kit.js）も読む
// 企画と決まりは docs/magiburst2-plan.md。★ アビリティは13人で（ほぼ）1つもかぶらない・等級は無印と M だけ・回復とバリアは数値
// ★ 数値（回復・バリア）は Lv60 のときの値で書く（MB.num で、いまの Lv の値にする。Lv1 は Lv60 の4分の1）
window.MB = window.MB || {};
(function (MB) {
  'use strict';

  // ── 属性 ──
  MB.EL = {
    flare: { ja: '火', en: 'FLARE', col: '#ff5b4a', lt: '#ffb09a' },
    tide: { ja: '水', en: 'TIDE', col: '#2e9bff', lt: '#9fd6ff' },
    terra: { ja: '木', en: 'TERRA', col: '#25b871', lt: '#9df0c2' },
    nova: { ja: '光', en: 'NOVA', col: '#f0a91c', lt: '#ffe69a' },
    void: { ja: '闇', en: 'VOID', col: '#8e5cff', lt: '#d3bcff' },
  };
  const BEATS = { flare: 'terra', terra: 'tide', tide: 'flare' };
  /** こうげきする属性 a → うける属性 d の倍率 */
  MB.elemMul = (a, d) => {
    if (BEATS[a] === d) return 1.5;
    if (BEATS[d] === a) return 0.75;
    if ((a === 'nova' && d === 'void') || (a === 'void' && d === 'nova')) return 1.5;
    return 1;
  };
  /** 敵のこうげき（属性 a）を味方（属性 d）がうけるときの倍率：苦手な相手からは少し痛い・得意な相手からは少し軽い（NOVA と VOID はおたがい） */
  MB.hurtMul = (a, d) => (BEATS[a] === d ? 1.25 : BEATS[d] === a ? 0.8 : 1);
  /** その属性の敵に有利な属性 */
  MB.goodVs = (d) => Object.keys(MB.EL).filter((a) => MB.elemMul(a, d) > 1);

  // ── 撃ち方 ──
  MB.TYPE = {
    bounce: { en: 'BOUNCE', text: '敵ではね返る' },
    pierce: { en: 'PIERCE', text: '敵を通りぬける' },
  };

  // ── 戦型 ──（★ 2026-12-21 ご提案。同じ日のご指定で、画面の名前は英語〔ATTACKER など〕・見出しは ROLE。役わりは MagiCadenza とそろえる〔たきな だけ、こちらはシューター〕・効き目はひかえめ）
  MB.ROLE = {
    atk: { ja: 'アタッカー', en: 'ATTACKER', col: '#e0432c', t: 'じかに当てるダメージが 1.15倍', d: 'M4 20l3-1 11-11 2-6-6 2L3 15zM6 14l4 4' },
    sht: { ja: 'シューター', en: 'SHOOTER', col: '#e08a10', t: 'LINK SKILL と SUB LINK のダメージが 1.15倍', d: 'M12 3v18M3 12h18M12 6a6 6 0 1 0 .01 0' },
    heal: { ja: 'ヒーラー', en: 'HEALER', col: '#12935a', t: '編成に入れると、WAVE CLEAR の回復がふえる（1人につき HP の 4%）', d: 'M12 4v16M4 12h16' },
    def: { ja: 'ディフェンダー', en: 'DEFENDER', col: '#2466d0', t: '自分が受けるダメージを 15% へらす', d: 'M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6z' },
    sup: { ja: 'サポーター', en: 'SUPPORTER', col: '#8a3bd0', t: '編成に入れると、4人の FULL BURST が1ターンたまって始まる', d: 'M12 3l2.6 6 6.4.5-4.9 4.2 1.5 6.3-5.6-3.4-5.6 3.4 1.5-6.3L3 9.5 9.4 9z' },
  };
  MB.WAVE_HEAL = 0.06;   // ★ 2026-12-21 WAVE CLEAR の回復（HP の割合）
  MB.HEALER_UP = 0.04;   // ヒーラー1人につき
  // ★ 2026-12-22 ご提案「所持している完凸のキャラ数などで回復量を増やす」：持っている完凸の子1人につき（編成に入れなくてもよい）・上限つき
  MB.MAX_UP = 0.005; MB.MAX_CAP = 0.06;
  MB.healParts = (ids, mx) => [MB.WAVE_HEAL, MB.HEALER_UP * ids.filter((id) => MB.byId(id).role === 'heal').length, Math.min(MB.MAX_CAP, MB.MAX_UP * (mx || 0))];
  MB.waveHeal = (ids, mx) => MB.healParts(ids, mx).reduce((a, b) => a + b, 0);

  // ── レベルと数値 ──
  MB.LV_MAX = 60;
  MB.grow = (lv) => 1 + (3 * (Math.max(1, Math.min(60, lv)) - 1)) / 59;   // Lv60 で Lv1 の4倍
  /** ★ 2026-12-21 スキルレベル（1〜5・core/level.js と同じ数）：アビリティの数値・LINK SKILL・FULL BURST の倍率 */
  MB.SK = [1, 1.08, 1.16, 1.25, 1.35];
  MB.skMul = (sk) => MB.SK[Math.max(1, Math.min(5, sk || 1)) - 1];
  /** Lv60・スキル1 のときの数値 n → いまの Lv とスキルレベルの数値（10 きざみ） */
  MB.num = (n, lv, sk) => Math.max(10, Math.round((n / 4) * MB.grow(lv) * MB.skMul(sk) / 10) * 10);

  // ── ギミックとアンチアビリティ ──
  /** ダメージウォール1回でへる数＝いまの組の満タン HP の 5%
      ★ 2026-12-26 ご指摘「ダメージが少ない気がする」：前は「推奨 Lv の HP の 3%」だったので、育った組には 0.9〜2.4% しかなく、アンチのいない組でも全勝だった（tools/burst_bench.js の BENCH.dw で測った）。
        6% だと、推奨 Lv ちょうどの組が EX アイラで 43% しか勝てない（5% なら 64%）。はじめてとげが出る庭園3 だけは 4%（st.dwP・5% だと、Lv8 の合わない組で勝率 93% → 50%・4% なら 80%） */
  MB.DW_P = 0.05;
  MB.dwPct = (st) => Math.round(((st && st.dwP) || MB.DW_P) * 100);
  MB.dwOf = (st, hpMax) => Math.round((hpMax * MB.dwPct(st)) / 100);
  /** クエスト情報に出す、ギミックの説明 */
  MB.gimText = (g, st) => (g === 'dw' ? `1回当たるごとに、HP が ${MB.dwPct(st)}% へる` : MB.GIM[g].text);
  MB.GIM = {
    warp: { n: 'ワープ', anti: ['aw', 'superaw'], text: 'ふれると、べつのうずへ飛ばされる（ねらうと、出る先が光る）' },
    grav: { n: '重力バリア', anti: ['agrav', 'sgrav'], text: 'まわりの輪の中では、とてもおそくなる' },
    dw: { n: 'ダメージウォール', anti: ['adw', 'superadw'], text: 'この壁に当たるたびに、HP がへる' },
    mine: { n: '地雷', anti: ['ms', 'superms'], text: 'ふれると爆発して、HP がへる' },
    slow: { n: '減速壁', anti: ['aslow', 'superaslow'], text: 'この壁に当たると、半分の速さになる' },
    block: { n: 'ブロック', anti: ['ablock'], text: 'はね返る石の箱（必須ではない）' },
  };

  // ── アビリティ（画面に出す1行。{n}＝その Lv の数値） ──
  // k: 'anti'＝アンチ・'killer'＝キラー・'other'＝ほか
  MB.AB = {
    agrav: { n: 'アンチ重力バリア', k: 'anti', t: '重力バリアの中でも、おそくならない' },
    adw: { n: 'アンチダメージウォール', k: 'anti', t: 'ダメージウォールを受けない' },
    aw: { n: 'アンチワープ', k: 'anti', t: 'ワープに吸いこまれない' },
    ms: { n: 'マインスイーパー', k: 'anti', t: '地雷を受けずに拾う。敵に当てるとき1つ使って 1.5倍' },
    aslow: { n: 'アンチ減速壁', k: 'anti', t: '減速壁でも、おそくならない' },
    ablock: { n: 'アンチブロック', k: 'anti', t: 'ブロックをすりぬける' },
    sgrav: { n: '超アンチ重力バリア', k: 'anti', t: '重力バリアでおそくならず、その回で最初にふれるとスピード 1.5倍' },
    superaw: { n: '超アンチワープ', k: 'anti', t: 'ワープに吸いこまれず、盤のワープ1つにつき攻撃とスピードが 10% アップ' },
    superadw: { n: '超アンチダメージウォール', k: 'anti', t: 'ダメージウォールを受けず、ふれるとその回の攻撃が 1.3倍' },
    superms: { n: '超マインスイーパー', k: 'anti', t: '毎WAVE 地雷を4つ持って始まる。敵に当てるとき1つ使って 1.5倍（落ちている地雷も拾う）' },
    superaslow: { n: '超アンチ減速壁', k: 'anti', t: '減速壁でおそくならず、その回で最初にふれるとスピード 1.5倍' },

    gravkiller: { n: '重力バリアキラー', k: 'killer', t: '重力バリアを持つ敵に 1.5倍' },
    weakkiller: { n: '弱点キラー', k: 'killer', t: '弱点に当てると、さらに 1.5倍' },
    counterkiller: { n: 'カウンターキラー', k: 'killer', t: '最後に攻撃してきた敵に 1.5倍（その敵に印が出る）' },
    poisonkiller: { n: '毒キラー', k: 'killer', t: '毒の敵に 1.5倍' },
    mobkiller: { n: 'ザコキラー', k: 'killer', t: 'ボスではない敵に 1.5倍' },
    firstkiller: { n: 'ファーストキラー', k: 'killer', t: 'その回で最初に当たった敵に、そのターンが終わるまでずっと 1.5倍' },
    combokillerM: { n: '連撃キラーM', k: 'killer', t: '同じ敵に続けて当てるほど強い（1回ごとに ＋25%・2倍まで）' },
    vital: { n: 'バイタルキラー', k: 'killer', t: 'HP が半分以上の敵に 1.5倍' },
    bosskillerM: { n: 'ボスキラーM', k: 'killer', t: 'ボスに 2倍' },
    fatalkillerM: { n: 'フェイタルキラーM', k: 'killer', t: 'HP が半分以下の敵に 2倍' },
    houraikillerM: { n: '蓬莱族キラーM', k: 'killer', t: '蓬莱族（蓬莱のボス）に 2倍' },
    netherkillerM: { n: '冥花種キラーM', k: 'killer', t: '冥花種（庭園のボス）に 2倍' },

    regen: { n: 'リジェネ', k: 'other', t: '自分の番の終わりに、HP を {n} 回復', num: 800 },
    regenM: { n: 'リジェネM', k: 'other', t: '自分の番の終わりに、HP を {n} 回復', num: 1600 },
    runboostM: { n: '助走ブーストM', k: 'other', t: '長く走るほど、その回の攻撃が上がる（2倍まで）' },
    fsboostM: { n: 'リンクブーストM', k: 'other', t: '自分の LINK SKILL と SUB LINK が 2倍' },
    sokojikara: { n: '底力', k: 'other', t: 'HP が半分以下のとき、攻撃 1.5倍' },
    drain: { n: 'ドレイン', k: 'other', t: '敵にふれるたびに、HP を {n} 回復（1回のショットで10回まで）', num: 240 },
    pray: { n: '治癒の祈り', k: 'other', t: 'ボスの WAVE のはじめに、HP を {n} 回復', num: 6000 },
    darkmatch: { n: 'ダークマッチ', k: 'other', t: 'ふれた敵を毒にする（2ターン）' },
    aura: { n: 'パワーオーラ', k: 'other', t: 'HP が半分以上のとき、攻撃とスピードが 1.5倍' },
    barrier: { n: 'バリア', k: 'other', t: '毎WAVE のはじめに、{n} のバリアを持つ', num: 2000 },
    ssboost: { n: 'FBブースト', k: 'other', t: '味方にふれると、その子の FULL BURST を1ターン早める' },
    dash: { n: 'ダッシュ', k: 'other', t: 'いつもスピード 1.5倍' },
    speedmode: { n: 'スピードモード', k: 'other', t: '毎WAVE、はじめの2回だけスピード 1.5倍' },
    atkcharge: { n: '攻撃力チャージ', k: 'other', t: '1回のショットで味方3人にふれると、3人目の攻撃が1巡のあいだ 1.5倍' },
    sscharge: { n: 'FBターンチャージ', k: 'other', t: '1回のショットで味方3人にふれると、3人目の FULL BURST を2ターン早める' },
    fsboost: { n: 'リンクブースト', k: 'other', t: '自分の LINK SKILL と SUB LINK が 1.5倍' },
    laserstop: { n: '超レーザーストップ', k: 'other', t: '敵のレーザーを自分の体で止めて、HP を {n} 回復', num: 1200 },
    wallboostM: { n: 'ウォールブーストM', k: 'other', t: '壁に当たるほど、その回の攻撃が上がる（1回ごとに ＋20%・2倍まで）' },
    allres: { n: '全属性耐性', k: 'other', t: '自分が受けるダメージを 25% へらす' },
  };
  MB.abText = (k, lv, sk) => { const a = MB.AB[k]; return a.num ? a.t.replace('{n}', MB.num(a.num, lv, sk).toLocaleString('ja-JP')) : a.t; };

  // ── 13人（hp・atk は Lv1・凸なし。spd は育たない） ──
  // role＝戦型・sub＝SUB LINK（★ 2026-12-21・LINK SKILL といっしょに出る）・link.el と sub.el＝属性つきか（0＝無属性）
  // link＝LINK SKILL・fb＝FULL BURST（turn＝ためるターン）。効き目は engine.js。num＝Lv60 のときの数値
  // ★ 2026-12-18 ご指定「リンクスキルやフルバーストも英語表記に」：名前は英語・説明は日本語
  // pw＝威力 [攻撃の何倍, 何回, だれに]（engine.js もこの数字を使う）・f と s＝LINK SKILL の印（24×24 の線。f＝ぬる・s＝線）
  // ★ 2026-12-21 ご指定「FBターンを少し遅く」：みんな ＋1〜2
  MB.CHARS = [
    { id: 'miduki', name: '美月', el: 'terra', type: 'bounce', role: 'sup', hp: 1080, atk: 310, spd: 100, ab: ['agrav', 'gravkiller', 'regen'],
      aim: '重力バリアの敵に強く、毎回すこしずつ回復',
      link: { el: 1, n: 'Homing Leaves', f: 'M4.5 19.5C4 10.5 9.5 4.5 19.5 4.5c.4 9.6-5.4 15.4-15 15z', s: 'M4.5 19.5L13 11', pw: [[0.34, 8]], t: '敵を追いかける若葉の弾を8つ放つ' },
      sub: { n: 'Forest Breeze', el: 0, num: 300, t: 'やさしい風で、HP を {n} 回復' },
      fb: { n: 'Great Yggdrasil', turn: 10, pw: [[10, 1, '最初の敵に'], [4, 1, 'まわりの敵に']], t: '最初に当たった敵に大樹を生やして大ダメージ。まわりの敵もまきこみ、HP を {n} 回復', num: 1600 } },
    { id: 'yuzuha', name: '柚葉', el: 'flare', type: 'pierce', role: 'atk', hp: 900, atk: 375, spd: 108, ab: ['adw', 'weakkiller', 'sokojikara'],
      aim: 'ピンチのときに、弱点をつく',
      link: { el: 1, n: 'Blaze Bomb', f: 'M12 1.5l2.6 5.6 5.5-2.6-1.9 5.9 4.8 2.9-5.6 1.9 1.2 6.3-5-3.8-4.4 4.6.2-6.4-6-.6 4.7-4.2L5 5.6l5.2 1.6z', pw: [[1.5, 1, 'まわりの敵に']], t: 'まわりの敵を爆発で攻撃し、近くの味方の LINK SKILL も起こす（威力は半分）' },
      sub: { n: 'Fire Arrows', el: 1, pw: [[0.36, 3]], t: 'いちばん近い敵へ、追いかける火の矢を3本' },
      fb: { n: 'Crimson Barrage', turn: 8, pw: [[0.8, 12], [3.6, 1, '最後の爆発']], t: '最初に当たった敵を、火の連撃でたたきこむ。弱点に当てると、連撃ぜんぶが弱点の強さになる' } },
    { id: 'minase', name: '水瀬', el: 'tide', type: 'bounce', role: 'heal', hp: 1150, atk: 290, spd: 96, ab: ['aw', 'counterkiller', 'drain', 'pray'],
      aim: '敵のあいだで何度もはねて回復',
      link: { el: 0, n: 'Healing Bubble', f: 'M10 5.5h4V10h4.5v4H14v4.5h-4V14H5.5v-4H10z', t: '泡がはじけて、HP を {n} 回復', num: 640 },
      sub: { n: 'Aqua Ring', el: 1, pw: [[0.55, 1, 'まわりの敵に']], t: 'まわりへ広がる水の輪で攻撃' },
      fb: { n: 'Healing Tide', turn: 10, pw: [[4.5, 1, '敵みんなに']], t: 'HP を {n} 回復し、大波で敵みんなを攻撃', num: 6400 } },
    { id: 'sui', name: '翠', el: 'void', type: 'pierce', role: 'atk', hp: 920, atk: 355, spd: 106, ab: ['ms', 'poisonkiller', 'darkmatch'],
      aim: '敵を毒にしてから攻める',
      link: { el: 1, n: 'Twilight Laser', f: 'M17.5 2.5l1.1 2.9 2.9 1.1-2.9 1.1-1.1 2.9-1.1-2.9-2.9-1.1 2.9-1.1z', s: 'M3 21L15 9M3 14l5-5M10 21l5-5', pw: [[2.1, 1, '線の上の敵に']], t: 'いちばん HP の多い敵へ、敵をつらぬくレーザー' },
      sub: { n: 'Venom Mark', el: 0, pw: [[0.45, 1]], t: 'いちばん近い敵を攻撃し、毒にする（2ターン）' },
      fb: { n: 'Abyss Pierce', turn: 9, pw: [[8, 1, 'レーザー']], mul: 1.5, t: 'はじいた向きへ、盤のはしまで届く太いレーザー。そのあと攻撃 {m}倍で走る' } },
    { id: 'mana', name: '愛菜', el: 'nova', type: 'bounce', role: 'def', hp: 1060, atk: 320, spd: 98, ab: ['aslow', 'mobkiller', 'aura'],
      aim: 'HP を高くたもって、ザコをまとめてたおす',
      link: { el: 1, n: 'Stardust Shot', f: 'M12 5l2 4.6 5 .4-3.8 3.3 1.2 4.9L12 15.6l-4.4 2.6 1.2-4.9L5 10l5-.4z', s: 'M12 1v1.5M2.5 7l1 .6M21.5 7l-1 .6M4 21l1.2-1.2M20 21l-1.2-1.2', pw: [[0.45, 10]], t: '壁で1回はね返る星を、まわりへ10こ放つ' },
      sub: { n: 'Shine Line', el: 1, pw: [[0.6, 2]], t: '左右に、敵をつらぬく光の線がのびる' },
      fb: { n: 'Radiant Arrows', turn: 10, pw: [[1.1, 16]], t: 'この回は、壁や敵に当たるたびに、近くの敵へ光の矢を放つ（16本まで）' } },
    { id: 'sana', name: '紗奈', el: 'void', type: 'bounce', role: 'def', hp: 1180, atk: 300, spd: 94, ab: ['ablock', 'firstkiller', 'barrier', 'ssboost'],
      aim: 'ねらった1体に集中し、味方の FULL BURST を早める',
      link: { el: 0, n: 'Aegis Shield', f: 'M12 2l8.5 3v6.5c0 5.2-3.6 9-8.5 10.5-4.9-1.5-8.5-5.3-8.5-10.5V5z', t: 'ふれた味方と自分に、{n} のバリア', num: 700 },
      sub: { n: 'Shadow Pulse', el: 1, pw: [[0.6, 1, 'まわりの敵に']], t: 'まわりへ広がる影の波で攻撃' },
      fb: { n: 'Silent Time', turn: 12, mul: 1.5, t: '敵みんなの行動を2ターンおくらせ、攻撃 {m}倍で走る' } },
    { id: 'yuduki', name: '結月', el: 'tide', type: 'pierce', role: 'sht', hp: 940, atk: 325, spd: 112, ab: ['sgrav', 'combokillerM', 'dash'],
      aim: '同じ敵に何度も当てる',
      link: { el: 1, n: 'Aqua Blades', f: 'M3 20C5 11 11 5 20 3c-6 5-10 10-11.5 16.5C6.5 18.5 5 19 3 20zM12 21c1.5-5 4.5-9 9.5-11.5-3 3.5-5 7-5.5 11.5-1.2-.8-2.6-.8-4 0z', pw: [[0.85, 3]], t: '近くの敵3体へ、つらぬく水の刃を飛ばす' },
      sub: { n: 'Quick Current', el: 0, t: '流れに乗せて、ふれた味方のスピードを少し上げる' },
      fb: { n: 'Moonlit Blades', turn: 8, pw: [[0.62, 14]], t: '最初に当たった敵のまわりを刃がまわって、14回切りつける' } },
    { id: 'rion', name: '莉音', el: 'terra', type: 'pierce', role: 'sup', hp: 980, atk: 335, spd: 116, ab: ['superaw', 'vital', 'speedmode'],
      aim: 'WAVE のはじめに、元気な敵へ一気に',
      link: { el: 0, n: 'Wind Ring', s: 'M3 8.5h10.5a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 16.5h7a2.6 2.6 0 1 1-2.6 2.6', pw: [[1, 1, 'まわりの敵に']], t: 'まわりへ広がる風で攻撃し、ふれた味方のスピードを少し上げる' },
      sub: { n: 'Leaf Cutter', el: 1, pw: [[0.5, 2]], t: '近くの敵2体へ、つらぬく葉の刃を飛ばす' },
      fb: { n: 'Gale Rush', turn: 7, mul: 2, t: 'スピード 1.6倍・攻撃 {m}倍で走りぬける' } },
    { id: 'miduki-xmas', name: '美月:Christmas', el: 'nova', type: 'pierce', role: 'sht', hp: 960, atk: 365, spd: 110, limited: true, ab: ['superadw', 'bosskillerM', 'atkcharge', 'sscharge'],
      aim: '味方3人にふれて、3人目を強くする',
      link: { el: 1, n: 'Star Snow', f: 'M12 9.5l1 1.7 2-.1-1 1.8 1 1.8-2-.1-1 1.7-1-1.7-2 .1 1-1.8-1-1.8 2 .1z', s: 'M12 2v6M12 17v5M3.5 7l5 3M15.5 14l5 3M20.5 7l-5 3M8.5 14l-5 3', pw: [[0.95, 1, '敵みんなに']], t: '敵みんなの頭の上に、星の雪を降らせる' },
      sub: { n: 'Holy Chime', el: 0, t: 'すずの音で、ふれた味方の攻撃がその回のあいだ 1.15倍' },
      fb: { n: 'Holy Meteor', turn: 11, pw: [[0.85, 12]], t: '最初に敵に当たると、流れ星が12こ、敵みんなへ順に降りそそぐ' } },
    { id: 'mana-xmas', name: '愛菜:Christmas', el: 'flare', type: 'bounce', role: 'heal', hp: 1040, atk: 345, spd: 102, limited: true, ab: ['superms', 'fatalkillerM', 'fsboost', 'laserstop'],
      aim: '弱った敵にとどめ。レーザーから味方を守る',
      link: { el: 1, n: 'Candle Cross', f: 'M12 1.5l3.2 4.5h-2v4.8H18v-2l4.5 3.2L18 15.2v-2h-4.8V18h2L12 22.5 8.8 18h2v-4.8H6v2L1.5 12 6 8.8v2h4.8V6h-2z', pw: [[1.15, 4]], t: 'たてと横に、盤のはしまで炎がのびる' },
      sub: { n: 'Gift Ribbon', el: 0, num: 500, t: 'ふれた味方に、{n} のバリア' },
      fb: { n: 'Triple Bell', turn: 10, pw: [[2.8, 3, '敵みんなに']], t: '最初に敵に当たると、ベルが3回ひびき、そのたびに敵みんなを攻撃' } },
    { id: 'yuduki-xmas', name: '結月:Christmas', el: 'void', type: 'bounce', role: 'atk', hp: 1100, atk: 335, spd: 104, limited: true, ab: ['superaslow', 'netherkillerM', 'wallboostM', 'allres'],
      aim: '壁を使うほど強い。ふれた味方を、長く走らせる',
      link: { el: 0, n: 'Bubbly Gift', s: 'M9.5 5a6 6 0 1 0 .01 0M6.3 10.5a3.2 3.2 0 0 1 2.2-2.5M18 12.5a3 3 0 1 0 .01 0M16.5 3a2 2 0 1 0 .01 0', pw: [[0.5, 6]], t: 'ふれた味方を泡でつつみ、とまるまで減速しにくくする。まわりの6つの向きへ、氷の光ものびる' },
      sub: { n: 'Night Shards', el: 1, pw: [[0.3, 6]], t: '壁で1回はね返る影の結晶を、まわりへ6こ放つ' },
      fb: { n: 'Blizzard Night', turn: 11, pw: [[4.2, 1, '敵みんなに']], t: '味方みんなに {n} のバリアを張り、吹雪で敵みんなを攻撃', num: 1400 } },
    // ★ 2026-12-21 新春の2人（少し強め・ホーミングは たきな だけ）
    { id: 'takina', name: 'たきな', el: 'tide', type: 'pierce', role: 'sht', hp: 990, atk: 380, spd: 116, limited: true, ab: ['superaw', 'agrav', 'runboostM', 'fsboostM'],
      aim: '長く走って勢いをつけ、追いかける水の弾をまとめて当てる',
      link: { el: 1, n: 'Homing Splash', f: 'M12 2c3.6 4.7 5.6 7.7 5.6 10.8a5.6 5.6 0 0 1-11.2 0C6.4 9.7 8.4 6.7 12 2z', s: 'M2.8 15.5c.8 3 2.6 5 5.2 6M21.2 15.5c-.8 3-2.6 5-5.2 6', pw: [[0.24, 12]], t: '敵を追いかける水の弾を12こ、敵みんなに分けて放つ' },
      sub: { n: 'Clear Bell', el: 0, pw: [[0.3, 1, '敵みんなに']], t: 'すんだ鈴の音が、敵みんなにひびく' },
      fb: { n: 'Bellflower March', turn: 9, mul: 1.2, t: '号令。味方3人も、同じ向きへいっせいに走りだす。4人とも攻撃 {m}倍。3人はギミックを受けない' } },
    { id: 'chihiro', name: '千尋', el: 'terra', type: 'bounce', role: 'heal', hp: 1190, atk: 360, spd: 104, limited: true, ab: ['sgrav', 'aw', 'houraikillerM', 'regenM'],
      aim: '毎回しっかり回復。蓬莱のボスに強い',
      link: { el: 1, n: 'Sunrise Rays', f: 'M5 17.5a7 7 0 0 1 14 0z', s: 'M1.5 21h21M12 7.5V2.5M5.6 10.4L2.4 7.6M18.4 10.4l3.2-2.8M8.4 8.2L6.6 4.2M15.6 8.2l1.8-4', pw: [[0.6, 5]], t: '上へ、おうぎ形に5本の光を放ち（敵をつらぬく）、HP を {n} 回復', num: 400 },
      sub: { n: 'Lucky Arrow', el: 0, pw: [[1.1, 1]], t: 'いちばん HP の多い敵へ、まっすぐ飛ぶ破魔矢を1本' },
      fb: { n: 'First Sunrise', turn: 10, pw: [[4, 1, '敵みんなに']], t: 'HP を {n} 回復し、味方3人の FULL BURST を1ターン早める。初日の出の光で敵みんなを攻撃', num: 3200 } },
  ];
  MB.byId = (id) => MB.CHARS.find((c) => c.id === id) || null;
  /** FULL BURST の「攻撃 ○倍で走る」：スキルレベルこみ */
  MB.fbMul = (id, sk) => 1 + ((MB.byId(id).fb.mul || 1) - 1) * MB.skMul(sk);
  MB.skText = (s, lv, sk) => s.t.replace('{n}', () => MB.num(s.num, lv, sk).toLocaleString('ja-JP')).replace('{m}', () => String(+(1 + (s.mul - 1) * MB.skMul(sk)).toFixed(2)));
  /** ステータス（凸は1つで ＋10%） */
  MB.stats = function (id, lv, awk) {
    const c = MB.byId(id), m = MB.grow(lv) * (1 + 0.1 * (awk || 0));
    return { hp: Math.round(c.hp * m), atk: Math.round(c.atk * m), spd: c.spd };
  };
  /** 時速（km）：見せるための数字（スピード 100 ＝ 250km） */
  MB.kmh = (spd) => Math.round(spd * 2.5);
  /** 威力の数字 [{ n, x, to }]。atk＝その子の攻撃・k＝世界の倍率など */
  /** LINK SKILL・SUB LINK にかかる、その子の倍率（リンクブースト・シューター）：威力の数字にも入れる */
  MB.linkUp = (id) => { const c = MB.byId(id), a = c.ab; return (a.includes('fsboost') ? 1.5 : 1) * (a.includes('fsboostM') ? 2 : 1) * (c.role === 'sht' ? 1.15 : 1); };
  MB.powOf = (sk, atk, k) => (sk.pw || []).map(([p, x, to]) => ({ n: Math.round(atk * p * (k || 1)), x, to: to || '' }));
  /** 威力の1行（「威力 1,054 ×8」「最初の敵に 12,400・まわりの敵に 4,960」） */
  MB.powText = (sk, atk, k) => MB.powOf(sk, atk, k).map((q) => `${q.to ? q.to + ' ' : ''}<b>${q.n.toLocaleString('ja-JP')}</b>${q.x > 1 ? ` ×${q.x}` : ''}`).join('・');
  /** LINK SKILL の印（svg） */
  MB.linkSvg = (id) => { const l = MB.byId(id).link; return `<svg class="lki" viewBox="0 0 24 24" aria-hidden="true">${l.f ? `<path d="${l.f}" fill="currentColor"/>` : ''}${l.s ? `<path d="${l.s}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>`; };
  /** ★ 2026-12-21 ご指定「属性友情と無属性友情をわかりやすく」：属性の札（el＝その子の属性の色・相性が効く／なし＝白・相性が効かない） */
  MB.linkEl = (id, sk) => { const c = MB.byId(id); return sk.el ? { t: `${MB.EL[c.el].en}属性`, col: MB.EL[c.el].col, lt: MB.EL[c.el].lt } : { t: '無属性', col: '#66708f', lt: '#eef2ff' }; };
  /** 戦型の札 */
  MB.roleTag = (id) => { const R = MB.ROLE[MB.byId(id).role]; return `<span class="rl" style="--rl:${R.col}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${R.d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>${R.en}</span>`; };
  MB.powerOf = (s) => Math.round(s.hp * 0.5 + s.atk * 3.3 + s.spd * 4);

  /** そのギミックのアンチアビリティを持っているか */
  MB.hasAnti = (id, g) => { const c = MB.byId(id); return !!(c && g && MB.GIM[g] && c.ab.some((a) => MB.GIM[g].anti.includes(a))); };
})(window.MB);
