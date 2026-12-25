// MagiBurst II — 敵・世界・ステージ（data.js の次に読む）。企画と決まりは docs/magiburst2-plan.md
// ★ 2026-12-18 ご指定：ボス戦は2WAVE・小さな敵をふやす・終わりのほうと EX は Lv60 に合わせる・敵と敵のあいだにはさまる場所・同時にたおさないともどってくる敵
// 強さの数字（hpB＝ボスの HP・hpM＝小さな敵の HP・dmg＝こうげき・par＝目標のターン）は、tools/burst_bench.html の BENCH.tune で合わせた値
(function (MB) {
  'use strict';

  // ── 敵 ── race: nether＝冥花種（庭園）・hourai＝蓬莱族。r＝半分の大きさ・sq＝角の丸み（四角い敵）。★ ボスは角の丸い四角（12-18 ご指定「連続で殴りやすい」）
  // at：こうげき [種類, 何ターンごと, はじめの数, 強さ]。ボスはステージの WAVE ごとに AT の表から選ぶ
  MB.ENEMY = {
    bud: { name: '花あかり', r: 46, hp: 1, at: [['shot', 3, 3, 1]] },
    moth: { name: '夜の蝶', r: 42, hp: 0.8, at: [['spread', 4, 4, 0.5]] },
    golem: { name: '石の庭番', r: 54, hp: 1.7, at: [['ring', 3, 2, 1.2]] },
    cloud: { name: '雲の子', r: 48, hp: 1, at: [['spread', 3, 3, 0.5]] },
    bell: { name: '鈴の番人', r: 44, hp: 0.9, at: [['cross', 4, 3, 1.2]] },
    lamp: { name: '灯ろうの精', r: 48, hp: 1.2, at: [['laser', 3, 3, 1.1]] },
    noctilia: { name: 'ノクティリア', race: 'nether', r: 112, sq: 32, boss: true, pic: 'noctilia', at: [['shot', 2, 2, 1.4]] },
    youka: { name: '瑶華', race: 'hourai', r: 94, sq: 28, boss: true, pic: 'youka', at: [['laser', 3, 3, 1.5]] },
    gyoku: { name: '玉蘭', race: 'hourai', r: 94, sq: 28, boss: true, pic: 'gyoku', at: [['spread', 3, 2, 0.9]] },
    shien: { name: '紫燕', race: 'hourai', r: 94, sq: 28, boss: true, pic: 'shien', at: [['cross', 3, 3, 1.4]] },   // ★ 12-18 ユーザーの絵（「蓬莱などで複数ボスに使ってもよい」）
    youhi: { name: '瑶妃', race: 'hourai', r: 120, sq: 34, boss: true, pic: 'youhi', at: [['laser', 2, 2, 1.5]] },
    shion: { name: 'シオン', race: 'ex', r: 112, sq: 32, boss: true, pic: 'shion', at: [['laser', 2, 2, 1.3]] },
    viola: { name: 'ヴィオラ', race: 'ex', r: 112, sq: 32, boss: true, pic: 'viola', at: [['shot', 1, 1, 0.9]] },
    astraea: { name: 'アストレア', race: 'judge', r: 120, sq: 34, boss: true, pic: 'astraea', at: [['laser', 2, 2, 1.3]] },   // ★ 2026-12-21 天界の審判
    aira: { name: 'アイラ', race: 'ex', r: 100, sq: 29, boss: true, pic: 'aira', at: [['spread', 2, 2, 0.8]] },
    // ★ 2026-12-26 紅蓮の祭壇（guren）⇔ 深海の竜宮（ryugu）：対になる小さな敵6種ずつと、ボス2人ずつ（ユーザーの絵）。大きさと役は、前の6種と同じ
    hidane: { name: '火だねの子', r: 46, hp: 1, at: [['shot', 3, 3, 1]] },
    hinoko: { name: '火の粉の鳥', r: 42, hp: 0.8, at: [['spread', 4, 4, 0.5]] },
    yougan: { name: '溶岩の陸亀', r: 54, hp: 1.7, at: [['ring', 3, 2, 1.2]] },
    kaja: { name: 'とぐろの火蛇', r: 48, hp: 1.2, at: [['laser', 3, 3, 1.1]] },
    kouro: { name: '香炉の番人', r: 48, hp: 1, at: [['spread', 3, 3, 0.5]] },
    kamen: { name: '炎の仮面', r: 44, hp: 0.9, at: [['cross', 4, 3, 1.2]] },
    shinju: { name: '真珠貝の子', r: 46, hp: 1, at: [['shot', 3, 3, 1]] },
    kurage: { name: 'くらげの灯', r: 42, hp: 0.8, at: [['spread', 4, 4, 0.5]] },
    kani: { name: 'さんごの大蟹', r: 54, hp: 1.7, at: [['ring', 3, 2, 1.2]] },
    tatsu: { name: 'たつの子', r: 48, hp: 1.2, at: [['laser', 3, 3, 1.1]] },
    chochin: { name: 'ちょうちん魚', r: 44, hp: 0.9, at: [['cross', 4, 3, 1.2]] },
    tako: { name: 'つぼの蛸', r: 48, hp: 1, at: [['spread', 3, 3, 0.5]] },
    kagari: { name: 'カガリ', race: 'guren', r: 94, sq: 28, boss: true, pic: 'kagari', at: [['laser', 3, 3, 1.4]] },
    hibana: { name: 'ヒバナ', race: 'guren', r: 120, sq: 34, boss: true, pic: 'hibana', at: [['cross', 2, 2, 1.3]] },
    ruka: { name: 'ルカ', race: 'ryugu', r: 94, sq: 28, boss: true, pic: 'ruka', at: [['ring', 3, 3, 1.4]] },
    mio: { name: 'ミオ', race: 'ryugu', r: 120, sq: 34, boss: true, pic: 'mio', at: [['spread', 2, 2, 0.9]] },
  };
  const SQ = 48;   // 石だたみにのった敵（四角）の、半分の大きさ
  MB.ATK = {
    shot: { n: '1人をねらう' }, spread: { n: 'みんなを攻撃' }, laser: { n: 'レーザー' }, cross: { n: '十字の光' }, ring: { n: 'まわりを攻撃' },
    call: { n: '仲間を呼びもどす' }, blow: { n: '吹きとばし' }, doom: { n: '大わざ' }, crush: { n: 'クラッシュ' }, fbd: { n: 'FB 遅延' }, judge: { n: '判決' }, end: { n: '終の一撃' }, blaze: { n: '業火' }, flood: { n: '大波' },
  };
  /** ボスのこうげきの組 */
  const AT = {
    n1: [['shot', 2, 2, 1.3], ['spread', 4, 4, 0.8]], n2: [['shot', 2, 2, 1.4], ['spread', 4, 3, 1.1], ['doom', 8, 8, 3]],
    n3: [['laser', 2, 2, 1.3], ['ring', 4, 3, 1.5]], n4: [['laser', 2, 2, 1.4], ['spread', 3, 3, 1], ['doom', 7, 7, 3]],
    n5: [['cross', 2, 2, 1.3], ['call', 4, 4, 0]], n6: [['laser', 2, 2, 1.5], ['spread', 3, 3, 1.1], ['call', 5, 5, 0], ['doom', 7, 7, 3.2]],
    y1: [['laser', 3, 3, 1.5]], y2: [['laser', 2, 2, 1.4], ['doom', 8, 8, 2.6]], y3: [['laser', 2, 2, 1.4], ['end', 12, 12, 1]],
    g1: [['spread', 3, 2, 0.9]], g2: [['ring', 3, 3, 1.6], ['spread', 3, 2, 0.9]], g3: [['spread', 2, 2, 0.9], ['call', 5, 4, 0]],
    s1: [['cross', 3, 3, 1.5]], s2: [['cross', 2, 2, 1.3], ['doom', 8, 8, 2.6]],
    h1: [['cross', 3, 3, 1.5], ['spread', 3, 2, 1], ['blow', 5, 5, 1.2]], h2: [['laser', 2, 2, 1.5], ['spread', 3, 3, 1.1], ['blow', 4, 4, 1.2], ['doom', 6, 6, 3], ['end', 13, 13, 1]],
    e1: [['spread', 3, 3, 1], ['laser', 2, 2, 1.3]], e2: [['laser', 2, 2, 1.4], ['spread', 3, 3, 1.1], ['doom', 6, 6, 3]],
    v1: [['shot', 1, 1, 0.9], ['ring', 3, 3, 1.6]], v2: [['shot', 1, 1, 1], ['cross', 3, 3, 1.4], ['doom', 6, 6, 3]],
    // ★ 2026-12-21 天外の五宮・天界の審判
    s3: [['cross', 3, 3, 1.4], ['spread', 3, 2, 0.9]], y4: [['laser', 2, 2, 1.4], ['doom', 7, 7, 2.6]],
    g4: [['spread', 3, 2, 1], ['fbd', 5, 4, 0]], s4: [['cross', 2, 2, 1.3], ['crush', 8, 8, 0]], g5: [['ring', 3, 3, 1.6], ['spread', 2, 2, 0.9], ['call', 5, 5, 0]],
    y5: [['laser', 2, 2, 1.4], ['crush', 7, 7, 0]], s5: [['cross', 3, 3, 1.4], ['fbd', 4, 4, 0]], y6: [['laser', 2, 2, 1.4], ['fbd', 6, 5, 0], ['end', 13, 13, 1]],
    h3: [['cross', 3, 3, 1.4], ['spread', 3, 2, 1], ['crush', 6, 6, 0], ['fbd', 5, 4, 0]], h4: [['laser', 2, 2, 1.5], ['spread', 3, 3, 1.1], ['blow', 5, 5, 1.1], ['crush', 8, 8, 0], ['doom', 7, 7, 3], ['end', 15, 15, 1]],
    j9: [['fbd', 3, 3, 0]], j0: [['judge', 3, 3, 1.6]], j1: [['laser', 3, 2, 1.3], ['judge', 3, 3, 1.8]], j2: [['laser', 2, 2, 1.3], ['judge', 3, 3, 2], ['doom', 9, 9, 2.6], ['end', 18, 18, 1]],
    // ★ 2026-12-26 紅蓮の祭壇 ⇔ 深海の竜宮：同じ所は、同じ拍で来る（紅蓮＝まっすぐな光・業火 ⇔ 竜宮＝まわりとみんなへ広がる水・大波）。b1・f1＝線を呼ぶ小さな敵・c1＝呼びもどす小さな敵・q1・q2＝吹きとばす小さな敵・w1＝ボスのそばの亀と蟹（弱め）・w2＝下で待つ亀（強め）
    b1: [['blaze', 3, 3, 1.5]], f1: [['flood', 3, 3, 1.5]], c1: [['call', 4, 4, 0]], w1: [['ring', 4, 4, 0.5]], w2: [['ring', 3, 3, 1.3]], q1: [['blow', 5, 4, 0.7]], q2: [['blow', 6, 6, 0.6]],
    k1: [['laser', 3, 3, 1.4], ['blaze', 4, 4, 1.6]], k2: [['laser', 2, 2, 1.3], ['blaze', 3, 3, 1.6], ['doom', 8, 8, 2.6]],
    r1: [['ring', 3, 3, 1.1], ['flood', 4, 4, 1.4]], r2: [['spread', 2, 2, 0.35], ['flood', 3, 3, 1.3], ['doom', 8, 8, 2.6]],
    k3: [['laser', 1, 1, 1.5], ['spread', 2, 2, 0.8]], i1: [['cross', 1, 1, 1.5], ['blaze', 2, 2, 1.6]], i2: [['laser', 1, 1, 1.7], ['doom', 4, 4, 2.6]], k4: [['spread', 1, 1, 0.9], ['blaze', 2, 2, 1.6]],
    r3: [['ring', 1, 1, 1.1], ['spread', 2, 2, 0.8]], m1: [['spread', 1, 1, 0.4], ['flood', 2, 2, 1.6]], m2: [['spread', 1, 1, 0.3], ['doom', 5, 5, 2.6]], r4: [['ring', 2, 1, 0.8], ['flood', 2, 2, 1.5]],
    k5: [['laser', 2, 2, 1.3], ['blaze', 4, 4, 1.6], ['blow', 5, 5, 0.8]], i3: [['laser', 2, 2, 1.1], ['blaze', 3, 3, 1.5], ['blow', 5, 5, 0.7], ['doom', 9, 9, 2.6]],
    r5: [['ring', 2, 2, 1.3], ['flood', 3, 3, 1.6], ['blow', 6, 6, 0.7]], m3: [['spread', 2, 2, 0.7], ['flood', 3, 3, 1.6], ['blow', 6, 6, 0.7], ['doom', 10, 10, 2.6]],   // 大波 → 吹きとばし の順（つぎの大波まで3ターンある）
    i4: [['ring', 3, 3, 1.4], ['spread', 3, 2, 0.9], ['crush', 6, 6, 0]], k6: [['laser', 2, 2, 1.3], ['crush', 8, 8, 0]], i5: [['cross', 3, 3, 1.4], ['blaze', 4, 4, 1.6], ['doom', 9, 9, 2.6]],
    m4: [['ring', 3, 3, 1.4], ['call', 4, 4, 0], ['fbd', 5, 5, 0]], r6: [['ring', 2, 2, 1.2], ['call', 5, 5, 0]], m5: [['spread', 3, 3, 0.9], ['flood', 4, 4, 1.6], ['doom', 9, 9, 2.6]],
    k7: [['laser', 2, 2, 1.3], ['blaze', 3, 3, 1.6], ['blow', 5, 5, 0.8]], k8: [['laser', 1, 1, 1.2], ['fbd', 3, 3, 0]], i6: [['cross', 1, 1, 1.2], ['blaze', 2, 2, 1.6]],
    r7: [['ring', 2, 2, 0.8], ['flood', 3, 3, 1.5], ['blow', 6, 6, 0.6]], r8: [['ring', 1, 1, 0.6], ['fbd', 3, 3, 0]], m6: [['spread', 1, 1, 0.35], ['flood', 2, 2, 1.4]],
    i7: [['laser', 2, 2, 1.4], ['blaze', 3, 3, 1.6], ['crush', 8, 8, 0], ['doom', 7, 7, 3], ['end', 15, 15, 1]], m7: [['spread', 2, 2, 0.45], ['flood', 3, 3, 1.4], ['crush', 8, 8, 0], ['doom', 7, 7, 3], ['end', 15, 15, 1]],
    a1: [['spread', 2, 2, 0.8], ['cross', 3, 3, 1.3]], a2: [['spread', 2, 2, 0.9], ['cross', 3, 3, 1.4], ['call', 5, 5, 0], ['doom', 7, 7, 3]],
  };

  // ── ギミックのほかの、しかけ（くわしくの板・手引き）──
  MB.EXTRA = {
    twin: { n: '双子の敵', text: '鎖でつながった敵は、同じショットで両方たおす。片方だけだと、HP が半分でもどってくる' },
    balls: { n: '花の風船', text: 'ふれると、HP を回復する' },
    boxes: { n: '花の箱', text: '当たると、はね返って消える（アンチブロックの子は通りぬけてこわす）' },
    shield: { n: '光の守り', text: '守りのある敵には、ダメージが 10分の1。青いエーテルを拾って、じかに当てると割れる' },
    tint: { n: '色の壁', text: '壁にふれた子に、その壁の色がつく（さいごにふれた色が、その回のあいだ続く）。赤がつく＝じかに当てる力 1.5倍・青がつく＝LINK SKILL 3倍' },
    core: { n: '内がわの弱点', text: 'まん中の近くにある弱点。PIERCE の子が通りぬけると 2倍（BOUNCE の子では届かない）' },
    late: { n: '増援', text: 'いまいる敵をたおすと、あらたな敵が現れる' },
    call: { n: '仲間を呼びもどす', text: 'たおした小さな敵が、HP 6割でもどってくる' },
    blow: { n: '吹きとばし', text: 'みんなダメージを受けて、盤の下まで飛ばされる' },
    end: { n: '終の一撃', text: '数字が 0 になると負け。その前に、かならずたおす' },
    ice: { n: '氷の道', text: '氷の壁が、1ターンごとに左右で入れかわる。つぎに立つ所は、うすく見える' },
    spin: { n: '運命のルーレット', text: '色の壁が、1ターンごとに、となりの壁へ移る' },
    beat: { n: '狂騒の拍子', text: '敵が1ターンごとに消えたり出たりする。つぎに出る所は、光で見える' },
    cb: { n: 'カウントブーストウォール', text: '金の壁に当たるたびに、その回のじかに当てる力が 35% ずつ上がる（1つの壁で2回まで）' },
    flip: { n: 'ウォールチェンジ', text: '色の壁は、1回当たるたびに、赤 → 青 → 赤 と色が変わる。当たった子につくのは「当たったときの壁の色」。壁の点線が、つぎに変わる色' },
    chain: { n: '連鎖の印', text: '印の敵は、はじめ3分の1しか通らない。同じ回に続けて当てるほど通り、9回目から 3倍。敵と敵、敵と壁のすきまにはさまろう' },
    only: { n: 'かたい殻・霧の体', text: '赤い剣の印＝じかに当てるダメージだけが通る。青い輪の印＝LINK SKILL だけが通る。ほかは 10分の1（FULL BURST は、どちらにも通る）' },
    order: { n: '番号の封印', text: '番号の小さい敵から順に、封印がとける。まだの番号には 10分の1' },
    scale: { n: '天秤', text: 'つりあった瞬間から、その回が終わるまでダメージが通る（ふだんは 10分の1）。ボスは毎ターン重りをのせる。皿にふれると BOUNCE は1、PIERCE は2の重りがのる（1回に1枚1度）' },
    judge: { n: '判決', text: '重いほうの側にいる味方だけが、大きなダメージを受ける。つりあっていれば、ボスに返る' },
    crush: { n: 'クラッシュ', text: 'HP が2割まで削られる（たおれはしない）。すぐあとの攻撃にそなえて、回復を残しておく' },
    fbd: { n: 'FB 遅延', text: '4人の FULL BURST が、2ターンのびる。たまったら、その前に使おう' },
    move: { n: '舞うボス', text: 'ボスが1ターンごとに動く。つぎの場所は、光で見える' },
    blaze: { n: '業火', text: '数字が 0 になると、線より上にいる味方だけが焼かれる。1回ごとに、線が下へおりてくる。線より下で止まるか、呼んでいる敵を先にたおす' },
    flood: { n: '大波', text: '数字が 0 になると、線より下にいる味方だけがのまれる。1回ごとに、線が上へあがってくる。線より上で止まるか、呼んでいる敵を先にたおす' },
  };

  // ── 世界 ──
  MB.WORLDS = {
    garden: { n: '幽冥の庭園', en: 'GARDEN', sub: '月の夜の花園・やさしい', lead: '味方に当ててつなぐ。LINK SKILL が 1.5倍', direct: 1, link: 1.5, unit: (i) => (i ? `第${i}ノ園` : '練習') },
    hourai: { n: '蓬莱の九重', en: 'HOURAI', sub: '金の雲の都・難しい', lead: 'どこへはじくか。じかに当てるダメージが 2倍・LINK SKILL は半分', direct: 2, link: 0.5, unit: (i) => (i > 10 ? ['蓬莱仙苑', '蓬莱月宮', '蓬莱神域', '蓬莱天界', '蓬莱神天'][i - 11] : i === 10 ? '蓬莱天宮' : `第${'一二三四五六七八九'[i - 1]}重`) },
    judge: { n: '天界の審判', en: 'JUDGMENT', sub: '1つだけの、考えて解くクエスト', lead: '天秤がつりあった回だけ、ダメージが通る。じかに当てるダメージが 1.5倍', direct: 1.5, link: 1, unit: () => '最後の審判' },
    // ★ 2026-12-26 ご指定：対になる滅絶級の5つずつ。倍率と、線の向きと、始まる場所がさかさ（pair＝対の世界・lv＝札）
    guren: { n: '紅蓮の祭壇', en: 'GUREN', sub: '滅絶級・深海の竜宮と対になる5つ', lead: '業火の線より下で止まり、じかに当てて焼きつくす。じかに当てるダメージが 2倍・LINK SKILL は半分', direct: 2, link: 0.5, pair: 'ryugu', lv: '滅絶級', unit: (i) => `${'一二三四五'[i - 1]}ノ焔` },
    ryugu: { n: '深海の竜宮', en: 'RYUGU', sub: '滅絶級・紅蓮の祭壇と対になる5つ', lead: '大波の線より上で止まり、味方にふれてつなぐ。LINK SKILL が 2倍・じかに当てるダメージは半分', direct: 0.5, link: 2, pair: 'guren', lv: '滅絶級', unit: (i) => `${'一二三四五'[i - 1]}ノ潮` },
    ex: { n: 'EXTRA', en: 'EXTRA', sub: '庭園と蓬莱の最後のクエストのあとに現れる', lead: 'Lv60 でも難しい強敵。じかに当てるダメージが 1.5倍', direct: 1.5, link: 1, unit: () => 'EX' },
  };

  // ── 書き方（短い文字 → 敵・しかけ）──
  // 敵：'種類 x y しるし…' をコンマでつなぐ。g70＝重力バリアのはば／w90＝弱点の向き（0＝右・90＝下）／k90＝敵の番ごとに回る角度／s＝四角（石だたみ）／c＝内がわの弱点
  //     C＝連鎖の印／D＝じかだけ通る・K＝LINK だけ通る／o1＝番号の封印
  //     S＝光の守り（S3＝割れて3ターンでもどる）／L＝あとから出てくる（増援）／t1＝双子の組／b0・b1＝拍子／m360:236:502:420＝動く場所／h1.2＝HP の倍率
  const en = (el, s) => s.split(',').map((q) => {
    const p = q.trim().split(/\s+/), o = { k: p[0], el, x: +p[1], y: +p[2] };
    p.slice(3).forEach((f) => {
      const v = f.slice(1), n = Number(v);
      if (f === 's') { o.r = SQ; o.sq = 14; } else if (f === 'c') o.core = true; else if (f === 'L') o.late = true;
      else if (f === 'C') o.chain = true; else if (f === 'D') o.only = 'd'; else if (f === 'K') o.only = 'l'; else if (f[0] === 'o') o.od = n;
      else if (f[0] === 'S') o.shield = v ? n : true; else if (f[0] === 'g') o.grav = n; else if (f[0] === 'w') o.w = n; else if (f[0] === 'k') o.wk = n;
      else if (f[0] === 't') o.tw = n; else if (f[0] === 'b') o.bt = n; else if (f[0] === 'h') o.hp = n;
      else if (f[0] === 'm') { const l = v.split(':').map(Number); o.mv = []; for (let i = 0; i < l.length; i += 2) o.mv.push([l[i], l[i + 1]]); }
    });
    return o;
  });
  const pts = (s) => s.split(',').map((q) => { const [x, y] = q.trim().split(/\s+/).map(Number); return { x, y }; });
  const seg = (s) => s.split(/\s+/).map((q) => { const c = /^[rb]/.test(q[1]) ? q[1] : '', [a, b] = q.slice(c ? 2 : 1).split('-').map(Number); return { s: q[0], a, b, ...(c ? { c: c === 'r' ? 'red' : 'blue' } : {}) }; });
  const rect = (s) => s.split(',').map((q) => { const [x, y, w, h, g] = q.trim().split(/\s+/).map(Number); return { x, y, w, h, ...(g == null ? {} : { g }) }; });
  const scale = (s) => { const [p, q] = s.split('|'); return { p: pts(p), plan: q.trim().split(/\s+/).map((x) => [x[0] === 'R' ? 1 : 0, Number(x[1])]) }; };   // '左の皿, 右の皿 | L1 L2 R1 R2'
  const READ = { cb: seg, scale, zone: (s) => s.trim().split(/\s+/).map(Number), warps: pts, mines: pts, balls: pts, boxes: pts, orbs: pts, dw: seg, slow: seg, tint: seg, blocks: rect, ice: rect };
  const ST = MB.STAGES = {};
  const EASE = 0.92;   // ★ 2026-12-21 FULL BURST を1〜2ターンおそくして、エーテルがそのターンだけになったぶん、敵の攻撃を 8% ひかえめに（勝てるわりあいは前と同じくらい）
  /** ステージを足す：o＝数字と題・waves＝[敵, しかけ, { ボスのこうげきの組, al, … }] */
  function add(id, o, waves) {
    const [world, no] = id.split('-');
    const st = ST[id] = Object.assign({ world, no: Number(no) || (world === 'ex' ? 1 : 0), need: null }, o);
    st.dmg = Math.round(o.dmg * EASE);
    const dm = (o.dm || 1) / EASE;   // 大わざの重さは、そのまま（満タン HP の約8割）
    const nb = waves.filter((w) => en(o.el, w[0]).some((e) => MB.ENEMY[e.k].boss)).length;
    let b = 0;
    st.waves = waves.map(([s, g, x]) => {
      const gim = {};
      Object.entries(g || {}).forEach(([k, v]) => { gim[k] = READ[k] ? READ[k](v) : v; });
      const w = { en: en(o.el, s), gim };
      const boss = w.en.filter((e) => MB.ENEMY[e.k].boss);
      if (boss.length) {
        b++;
        w.b = b; w.bn = nb;
        const k = (b < nb ? 0.62 : 1) / [1, 1, 1.8025009252216604, 2.5442106516410505, 3.249009585424942][boss.length];   // 前の回は 0.62倍・何体かいるときは、合わせて1体より少し多いくらいに分ける
        boss.forEach((e) => { e.hp = (e.hp || 1) * k; const a = x && x[e.k]; if (a) e.at = AT[a]; e.at = (e.at || MB.ENEMY[e.k].at).map((q) => (q[0] === 'doom' ? [q[0], q[1], q[2], +(q[3] * dm).toFixed(3)] : q)); });   // dm＝大わざの重さ（★ 2026-12-19 ご指定：推奨 Lv の満タン HP の約8割。同じターンに2体が使うときは合計で。計算は tools/burst_doom.js）
      }
      if (x) w.en.forEach((e) => { if (!MB.ENEMY[e.k].boss && x[e.k]) e.at = AT[x[e.k]]; if (x.hs) e.hp = (e.hp || 1) * x.hs; });   // 小さな敵の、とくべつなこうげき・hs＝その WAVE の HP の倍率（長さを合わせる）
      if (x) ['al', 'tip', 'fbFull', 'back'].forEach((q) => { if (x[q]) w[q] = x[q]; });
      return w;
    });
  }

  // ── 練習（3手）：はじく → 味方に当てる → FULL BURST ──
  add('garden-0', { title: 'はじめてのはじき方', rec: 1, el: 'flare', hpB: 2600, hpM: 1500, dmg: 0, par: 6, exp: 60, xeva: 200, tut: true }, [
    ['bud 360 300', null, { tip: 'pull' }],
    ['bud 220 300, bud 500 300', null, { tip: 'link', al: [[180, 760], [180, 560], [540, 560], [540, 760]] }],
    ['golem 360 280 h1.6 w90', null, { tip: 'fb', fbFull: true }],
  ]);

  // ── 幽冥の庭園 ──
  add('garden-1', { title: '月あかりの入り口', rec: 1, el: 'flare', need: 'warp', hpB: 40000, hpM: 4700, dmg: 320, dm: 0.871, par: 15, exp: 160, xeva: 400 }, [
    ['bud 200 330, bud 520 330, bud 360 210, moth 360 400', { warps: '360 540, 360 690' }],
    ['moth 190 250, moth 530 250, bud 270 420, bud 450 420, bud 360 150', { warps: '110 540, 610 540' }],
    ['golem 266 640 s, golem 454 640 s, bud 130 300, bud 590 300, moth 360 220', { warps: '150 460, 570 460' }],
    ['noctilia 360 290 w90 k90, bud 112 200, bud 608 200, moth 360 534', { warps: '170 560, 550 560' }, { noctilia: 'n1' }],
    ['noctilia 232 270 w0 k180, bud 560 170, golem 540 340, moth 540 500', { warps: '330 560, 620 640' }, { noctilia: 'n2' }],
  ]);
  add('garden-2', { title: 'しずくの小道', rec: 5, el: 'tide', need: 'grav', hpB: 38000, hpM: 3300, dmg: 480, dm: 0.699, par: 16, exp: 220, xeva: 500 }, [
    ['bud 180 240, golem 360 360 g70, bud 540 240, moth 360 180'],
    ['moth 150 390, golem 290 210 g66, golem 500 420 g66, moth 570 180, bud 130 180'],
    ['golem 266 710 s g60, golem 454 710 s g60, bud 130 330, bud 590 330, moth 360 250'],
    ['noctilia 360 290 g78 w0 k90, moth 116 180, moth 604 180, bud 130 470, bud 590 470', null, { noctilia: 'n1' }],
    ['noctilia 486 280 g70 w180 k180, golem 190 230 g60, moth 190 430, bud 360 540', null, { noctilia: 'n2' }],
  ]);
  add('garden-3', { title: 'とげの生け垣', rec: 10, el: 'terra', need: 'dw', dwP: 0.04, hpB: 75000, hpM: 6400, dmg: 420, dm: 0.810, par: 17, exp: 300, xeva: 600 }, [
    ['bud 160 260, golem 360 220, bud 560 260, moth 360 400, moth 360 100', { dw: 'L380-800' }],
    ['moth 150 230, bud 280 390, bud 440 390, moth 570 230, golem 360 790 s', { dw: 'R160-640' }],
    ['golem 230 300 s, golem 418 300 s, bud 570 180, bud 580 430, moth 130 150', { dw: 'L420-820 R420-820' }],
    ['noctilia 360 290 w180 k90, golem 130 440, golem 590 440, moth 116 170', { dw: 'L60-520 R440-900' }, { noctilia: 'n1' }],
    ['noctilia 360 232 w90 k90, bud 112 200, bud 608 200, golem 220 488, golem 550 690 s', { dw: 'T60-660 L500-900' }, { noctilia: 'n2' }],
  ]);
  add('garden-4', { title: '光る種の小道', rec: 15, el: 'nova', need: 'mine', hpB: 93000, hpM: 6000, dmg: 840, dm: 0.571, par: 17, exp: 400, xeva: 700 }, [
    ['bud 200 300, bud 520 300, golem 360 200, moth 110 160, moth 610 160', { mines: '200 540, 360 600, 520 540', blocks: '90 400 160 40, 470 400 160 40' }],
    ['bell 360 340, bud 170 200, bud 550 200, moth 270 480, moth 450 480, golem 360 150', { mines: '130 380, 590 380, 360 620', blocks: '120 570 120 40, 480 570 120 40' }],
    ['golem 266 760 s, golem 454 760 s, lamp 360 360, bud 120 300, bud 600 300', { mines: '200 560, 520 560, 360 620, 360 120', blocks: '60 420 130 40, 530 420 130 40' }],
    ['noctilia 360 270 w90 k90, bud 112 160, bud 608 160, bell 150 420, bell 570 420', { mines: '240 600, 480 600, 360 690', blocks: '230 472 260 36' }, { noctilia: 'n1' }],
    ['noctilia 360 640 w270 k90, golem 360 230, bud 140 400, bud 580 400, moth 130 200', { mines: '360 420, 180 620, 540 620', blocks: '50 500 130 40' }, { noctilia: 'n2' }],
  ]);
  add('garden-5', { title: 'ねむりの草原', rec: 20, el: 'void', need: 'slow', hpB: 90000, hpM: 9300, dmg: 580, dm: 0.879, par: 18, exp: 520, xeva: 850 }, [
    ['bud 180 230, bud 540 230, moth 360 160, golem 360 340, moth 180 430, moth 540 430', { slow: 'L300-800' }],
    ['bell 240 300 t1, bell 480 300 t1, bud 360 180, moth 130 180, moth 590 180', { slow: 'R300-800' }],
    ['golem 266 790 s t1, golem 454 790 s t1, lamp 360 400, bud 130 240, bud 590 240, moth 360 180', { slow: 'L420-860 R420-860' }],
    ['noctilia 360 280 w0 k90, lamp 110 200, lamp 610 200, bud 200 500, bud 520 500', { slow: 'T100-620' }, { noctilia: 'n1' }],
    ['noctilia 232 290 w0 k90, bell 520 200 t1, bell 520 430 t1, moth 380 560, golem 600 315', { slow: 'L80-560 R500-900' }, { noctilia: 'n2' }],
  ]);
  add('garden-6', { title: '火の花の輪', rec: 26, el: 'flare', need: 'grav', hpB: 94000, hpM: 6400, dmg: 700, dm: 0.898, par: 19, exp: 680, xeva: 1000 }, [
    ['golem 360 300 g80, bud 180 200, bud 540 200, moth 180 420, moth 540 420, bud 360 130', { balls: '360 540' }],
    ['lamp 200 230 g60, lamp 520 230 g60, golem 360 400 g70, bud 360 170, moth 120 400, moth 600 400', { balls: '120 560, 600 560' }],
    ['golem 168 690 s g46, golem 360 690 s g46, golem 552 690 s g46, bud 264 250, bud 456 250, moth 360 420', { balls: '140 500' }],
    ['noctilia 360 290 g80 w180 k90, bell 114 200, bell 606 200, bud 130 480, bud 590 480', { balls: '360 560' }, { noctilia: 'n3' }],
    ['noctilia 486 300 g70 w90 k90, golem 210 200 s g50, golem 210 392 s g50, moth 360 544, moth 590 560', { balls: '100 560' }, { noctilia: 'n2' }],
  ]);
  add('garden-7', { title: 'うずの泉', rec: 32, el: 'tide', need: 'warp', hpB: 130000, hpM: 10000, dmg: 1100, dm: 0.650, par: 20, exp: 860, xeva: 1200 }, [
    ['bud 160 220, bud 560 220, golem 360 280, moth 260 420, moth 460 420, bud 360 120', { warps: '110 520, 610 520, 360 640', boxes: '260 560, 460 560' }],
    ['lamp 180 300 t1, lamp 540 300 t1, golem 360 200 s, bell 360 430, moth 130 150, moth 590 150', { warps: '240 560, 480 560', boxes: '360 320, 360 560' }],
    ['golem 266 730 s t1, golem 454 730 s t1, bell 130 240, bell 590 240, bud 360 200, lamp 360 440', { warps: '130 440, 590 440', boxes: '200 540, 520 540' }],
    ['noctilia 360 290 w90 k90, bell 114 330 t1, bell 606 330 t1, bud 200 520, bud 520 520', { warps: '110 160, 610 160, 360 640', boxes: '360 470' }, { noctilia: 'n3' }],
    ['noctilia 232 630 w0 k180, golem 540 200 s t1, golem 540 392 s t1, moth 330 150, lamp 130 260', { warps: '300 360, 620 580', boxes: '414 296' }, { noctilia: 'n4' }],
  ]);
  add('garden-8', { title: '実りの迷い道', rec: 40, el: 'terra', need: 'mine', hpB: 150000, hpM: 13000, dmg: 1100, dm: 0.636, par: 20, exp: 1150, xeva: 1400 }, [
    ['golem 360 240, bud 160 200, bud 560 200, moth 160 400, moth 560 400, lamp 360 430', { mines: '260 330, 460 330, 260 560, 460 560', balls: '360 110' }],
    ['golem 168 300 s, golem 360 300 s, golem 552 300 s, bell 264 140, bell 456 140, bud 360 480', { mines: '264 440, 456 440, 120 560, 600 560', balls: '360 610' }],
    ['lamp 360 180 t1, lamp 360 420 t1, golem 170 700 s, golem 550 700 s, bud 200 130, bud 520 130, moth 360 560', { mines: '264 300, 456 300, 160 500, 560 500' }],
    ['noctilia 360 270 w0 k90, lamp 110 180, lamp 610 180, golem 150 430 t1, golem 570 430 t1', { mines: '260 480, 460 480, 360 580', balls: '360 690' }, { noctilia: 'n3' }],
    ['noctilia 490 290 w180 k90, golem 240 200 s t1, golem 240 392 s t1, bell 110 190, bell 110 430, moth 560 540', { mines: '370 480, 180 570, 480 640', balls: '110 310' }, { noctilia: 'n4' }],
  ]);
  add('garden-9', { title: '白い花の回廊', rec: 50, el: 'nova', need: 'slow', hpB: 160000, hpM: 11000, dmg: 1500, dm: 0.733, par: 20, exp: 1500, xeva: 1700 }, [
    ['bell 200 220, bell 520 220, golem 360 320 s, bud 360 150, moth 120 400, moth 600 400', { slow: 'L440-860 R440-860', blocks: '200 440 50 130, 470 440 50 130', boxes: '360 530' }],
    ['lamp 130 240 t1, lamp 590 240 t1, golem 266 330 s, golem 454 330 s, bud 360 180, bell 360 500', { slow: 'T100-620', blocks: '60 430 120 40, 540 430 120 40' }],
    ['golem 360 790 s, golem 168 300 s t1, golem 552 300 s t1, lamp 360 400, moth 260 520, moth 460 520, bud 560 130', { slow: 'L80-500 R80-500', blocks: '262 250 30 130, 428 250 30 130' }],
    ['noctilia 360 270 w90 k90, bell 114 170, bell 606 170, lamp 140 420, lamp 580 420', { slow: 'L300-860 R300-860', blocks: '230 474 260 36', boxes: '190 560, 530 560' }, { noctilia: 'n3' }],
    ['noctilia 360 300 w180 k90, golem 110 200 s t1, golem 610 200 s t1, bell 130 480, bell 590 480, moth 360 544', { slow: 'T60-660 L560-900 R560-900' }, { noctilia: 'n4' }],
  ]);
  add('garden-10', { title: '冥花の玉座', rec: 60, el: 'void', need: 'dw', hpB: 260000, hpM: 19000, dmg: 860, dm: 0.697, par: 23, exp: 2200, xeva: 2500, first: { gem: 20, lvup: 5 }, ex: ['ex-shion', 'ex-viola'] }, [
    ['golem 266 260 s t1, golem 454 260 s t1, lamp 130 190, lamp 590 190, bell 360 420, bud 200 440, bud 520 440', { dw: 'L300-860', balls: '360 560' }],
    ['lamp 360 180, lamp 170 320, lamp 550 320, golem 360 360 s, moth 200 150, moth 520 150, bell 250 500, bell 470 500', { dw: 'R100-700 T100-620', boxes: '360 480' }],
    ['golem 168 740 s t1, golem 360 740 s t1, golem 552 740 s t1, bell 264 240, bell 456 240, lamp 360 430, bud 130 220', { dw: 'L420-860 R420-860', balls: '120 540' }],
    ['noctilia 360 280 w90 k90, lamp 110 180 t1, lamp 610 180 t1, golem 150 440, golem 570 440', { dw: 'T60-660 L560-900 R560-900', boxes: '260 520, 460 520' }, { noctilia: 'n5' }],
    ['noctilia 360 236 w0 k90, golem 110 236 s t1, golem 610 236 s t1, lamp 200 460, lamp 520 460, bell 360 500', { dw: 'L300-860 R300-860', balls: '360 650' }, { noctilia: 'n6' }],
  ]);

  // ── 蓬莱の九重 ──（ボスは2〜3体。壁とボス・ボスとボスのすきまに入ると、何度も当たる）
  add('hourai-1', { title: '紅蓮の門', rec: 15, el: 'flare', need: 'grav', hpB: 90000, hpM: 7200, dmg: 850, dm: 0.646, par: 19, exp: 520, xeva: 900 }, [
    ['cloud 170 260 g60, cloud 550 260 g60, lamp 360 170, bell 360 380, cloud 170 450'],
    ['bell 130 330, lamp 300 210 g62, lamp 470 410 g62, bell 590 200, cloud 290 440'],
    ['golem 266 720 s g50, golem 454 720 s g50, lamp 140 260, lamp 580 260, bell 360 440, cloud 360 200'],
    ['youka 218 270 g56 w180 k90, gyoku 502 270 w0 k-90, cloud 360 470, bell 130 498, bell 590 498', null, { youka: 'y1', gyoku: 'g1' }],
    ['cloud 250 440, cloud 470 440, lamp 360 290, bell 130 300, bell 590 300, youka 218 640 g66 w0 k90 L, gyoku 502 700 w180 k-90 L', null, { youka: 'y2', gyoku: 'g2' }],
  ]);
  add('hourai-2', { title: '水鏡の渡り廊下', rec: 20, el: 'tide', need: 'warp', hpB: 180000, hpM: 7600, dmg: 850, dm: 0.824, par: 20, exp: 700, xeva: 1100 }, [
    ['cloud 180 230, cloud 540 230, lamp 360 330 S3, bell 360 150, bell 180 420', { warps: '110 560, 610 560', orbs: '270 480, 450 480' }],
    ['golem 266 750 s S3, golem 454 750 s S3, lamp 130 230, lamp 590 230, cloud 360 360', { warps: '130 400, 590 400, 360 620', orbs: '200 540, 520 540' }],
    ['lamp 360 190 S3, bell 150 240, bell 570 240, cloud 250 420, cloud 470 420, cloud 360 320', { warps: '110 540, 610 540', orbs: '360 540, 130 380' }],
    ['youka 218 270 S3 w90 k90, shien 502 270 w90 k-90, lamp 360 470, cloud 130 502, cloud 590 502', { warps: '360 130, 360 660', orbs: '220 600, 500 600' }, { youka: 'y1', shien: 's1' }],
    ['shien 502 230 w180 k90, gyoku 218 330 S3 w0 k-90, bell 130 102, bell 600 458, cloud 400 500', { warps: '620 600, 110 570', orbs: '360 620, 650 130' }, { shien: 's2', gyoku: 'g2' }],
  ]);
  add('hourai-3', { title: '翠の雲橋', rec: 26, el: 'terra', need: 'mine', hpB: 380000, hpM: 14000, dmg: 1000, dm: 0.363, par: 20, exp: 900, xeva: 1300 }, [
    ['cloud 200 240, cloud 520 240, lamp 360 340, bell 360 160, cloud 200 430, cloud 520 430', { mines: '270 550, 450 550, 360 660', tint: 'Lr100-500 Rb100-500' }],
    ['golem 266 790 s, golem 454 790 s, lamp 130 260, lamp 590 260, bell 360 420, bell 360 180', { mines: '200 440, 520 440, 360 590', tint: 'Tr100-620 Bb100-620' }],
    ['lamp 180 250 t1, lamp 540 250 t1, golem 360 250 s, cloud 130 430, cloud 590 430, bell 360 440', { mines: '250 380, 470 380, 360 570, 130 580', tint: 'Lb200-700 Rr200-700' }],
    ['youka 218 270 w0 k90, gyoku 502 270 w180 k-90, cloud 360 480, bell 130 498, bell 590 498', { mines: '360 120, 240 590, 480 590', tint: 'Lr80-600 Rr80-600 Tb80-640' }, { youka: 'y1', gyoku: 'g1' }],
    ['shien 502 240 w90 k90, youka 218 320 w90 k-90, lamp 360 510, cloud 130 90, cloud 600 472', { mines: '130 480, 480 600, 240 600', tint: 'Lb80-900 Rr80-900' }, { shien: 's2', youka: 'y2' }],
  ]);
  add('hourai-4', { title: '白砂の石庭', rec: 32, el: 'nova', need: 'slow', hpB: 300000, hpM: 7600, dmg: 1100, dm: 0.909, par: 22, exp: 1120, xeva: 1500 }, [
    ['lamp 180 220 t1, lamp 540 220 t1, cloud 360 320, bell 360 150, cloud 130 400, cloud 590 400', { slow: 'L460-860', blocks: '230 440 260 36' }],
    ['golem 266 300 s t1, golem 454 300 s t1, bell 130 190, bell 590 190, cloud 360 140, lamp 360 490', { slow: 'R300-860 T100-620', blocks: '70 430 120 40, 530 430 120 40' }],
    ['golem 168 720 s t1, golem 360 720 s, golem 552 720 s t1, lamp 264 220, lamp 456 220, bell 220 460, bell 500 460', { slow: 'L80-600 R80-600', blocks: '336 430 48 60' }],
    ['youka 218 270 w90 k90, gyoku 502 270 w90 k-90, bell 130 500 t1, bell 590 500 t1, cloud 360 440', { slow: 'T60-660', blocks: '300 540 120 40' }, { youka: 'y1', gyoku: 'g2' }],
    ['gyoku 218 330 w0 k90, shien 502 230 w180 k-90, lamp 130 98, lamp 360 490 t1, cloud 560 462 t1, bell 130 558', { slow: 'L400-900 R60-400', blocks: '340 80 40 80' }, { gyoku: 'g1', shien: 's2' }],
  ]);
  add('hourai-5', { title: '闇夜の鳥居', rec: 38, el: 'void', need: 'dw', hpB: 380000, hpM: 21000, dmg: 530, dm: 0.755, par: 22, exp: 1400, xeva: 1800 }, [
    ['lamp 360 220 w90 c, cloud 170 230, cloud 550 230, bell 250 380, bell 470 380, cloud 360 480', { dw: 'L300-860' }],
    ['golem 266 770 s w0 c, golem 454 770 s w180 c, lamp 130 240, lamp 590 240, bell 360 420, cloud 360 190', { dw: 'R200-860 T100-620' }],
    ['lamp 160 260 t1, lamp 560 260 t1, golem 360 260 s w90 k90 c, bell 250 430, bell 470 430, cloud 360 530', { dw: 'L100-600 R100-600' }],
    ['youka 218 270 w90 k90 c, shien 502 270 w90 k-90 c, cloud 130 502, cloud 590 502, bell 360 470', { dw: 'T60-660 L560-900' }, { youka: 'y1', shien: 's1' }],
    ['shien 360 220 w90 k90 c, gyoku 360 500 w0 k90 c, lamp 130 190, lamp 590 190, cloud 130 430, cloud 590 430', { dw: 'L60-500 R440-900' }, { shien: 's2', gyoku: 'g2' }],
  ]);
  add('hourai-6', { title: '篝火の舞台', rec: 44, el: 'flare', need: 'warp', hpB: 330000, hpM: 19000, dmg: 1600, dm: 0.320, par: 24, exp: 1700, xeva: 2100 }, [
    ['lamp 180 220, lamp 540 220, cloud 360 300 S3, bell 360 150, cloud 180 420, cloud 540 420', { warps: '110 560, 610 560', orbs: '360 490' }],
    ['golem 266 290 s, golem 454 290 s, bell 130 160, bell 590 160, lamp 360 450 S3, cloud 130 430, cloud 590 430', { warps: '360 120, 360 640', orbs: '200 570, 520 570' }],
    ['cloud 250 380, cloud 470 380, bell 360 250, lamp 150 200, lamp 570 200, golem 266 770 s t1 L, golem 454 770 s t1 L', { warps: '110 400, 610 400', orbs: '360 540' }],
    ['youka 218 270 S3 w0 k90, gyoku 502 270 S3 w180 k-90, lamp 360 470, bell 130 498, bell 590 498', { warps: '360 130, 360 660', orbs: '220 600, 500 600' }, { youka: 'y1', gyoku: 'g2' }],
    ['lamp 200 300, lamp 520 300, cloud 360 200, bell 360 430, shien 502 330 w90 k90 L, youka 218 240 S4 w0 k-90 L', { warps: '110 540, 610 540', orbs: '360 610, 360 310' }, { shien: 's2', youka: 'y2' }],
  ]);
  add('hourai-7', { title: '滝の上の楼閣', rec: 50, el: 'tide', need: 'grav', hpB: 430000, hpM: 20000, dmg: 980, dm: 0.868, par: 24, exp: 2050, xeva: 2500 }, [
    ['lamp 200 230 g60, lamp 520 230 g60, cloud 360 150, cloud 360 330, bell 180 420, bell 540 420', { tint: 'Lr100-600 Rb100-600' }],
    ['golem 266 300 s g50 t1, golem 454 300 s g50 t1, bell 130 190, bell 590 190, cloud 360 460, lamp 360 140', { tint: 'Tr80-640 Bb80-640' }],
    ['golem 168 730 s t1, golem 360 730 s g46 t1, golem 552 730 s t1, lamp 264 380 g56, lamp 456 380 g56, cloud 130 200, bell 360 200', { tint: 'Lb300-900 Rr300-900' }],
    ['gyoku 218 270 g60 w180 k90, shien 502 270 g60 w0 k-90, bell 360 480, cloud 130 500, cloud 590 500', { tint: 'Lr80-560 Rr80-560 Tb80-640' }, { gyoku: 'g2', shien: 's1' }],
    ['youka 218 330 g60 w90 k90, shien 502 240 w90 k-90, lamp 130 98 t1, lamp 610 480 t1, bell 360 530, cloud 360 120', { tint: 'Lb80-900 Rr80-900' }, { youka: 'y2', shien: 's1' }],
  ]);
  add('hourai-8', { title: '千年松の庭', rec: 55, el: 'terra', need: 'dw', hpB: 640000, hpM: 26000, dmg: 920, dm: 0.663, par: 24, exp: 2400, xeva: 3000 }, [
    ['lamp 180 220, lamp 540 220, golem 360 280 s w90 k90 c, cloud 200 420, cloud 520 420, bell 360 440', { dw: 'L200-860' }],
    ['golem 266 260 s w90 c t1, golem 454 260 s w90 c t1, bell 130 180, bell 590 180, lamp 360 430, cloud 150 420, cloud 570 420', { dw: 'R200-860 T80-640' }],
    ['golem 168 740 s t1, golem 360 740 s w0 k90 c, golem 552 740 s t1, lamp 264 220, lamp 456 220, bell 264 450, bell 456 450', { dw: 'L80-560 R80-560' }],
    ['youka 218 270 w0 k90 c, gyoku 502 270 w180 k-90 c, cloud 360 480, bell 130 498, bell 590 498', { dw: 'T60-660' }, { youka: 'y2', gyoku: 'g2' }],
    ['gyoku 218 240 w90 k90 c, youka 502 240 w90 k-90 c, shien 360 744 w0 k90, lamp 130 500, lamp 590 500', { dw: 'L300-900 R60-500' }, { gyoku: 'g3', youka: 'y3', shien: 's1' }],
  ]);
  add('hourai-9', { title: '光輪の階', rec: 60, el: 'nova', need: 'mine', hpB: 520000, hpM: 19000, dmg: 1600, dm: 0.812, par: 23, exp: 2900, xeva: 3500, first: { gem: 15, lvup: 3 }, back: 0.6 }, [
    ['lamp 180 230 S3, lamp 540 230 S3, cloud 360 300, bell 360 150, cloud 180 430, cloud 540 430', { mines: '270 340, 450 340, 360 570', blocks: '300 420 120 36', orbs: '130 560, 590 560' }],
    ['golem 266 760 s t1, golem 454 760 s t1, lamp 130 210, lamp 590 210, bell 360 400, cloud 130 430, cloud 590 430', { mines: '360 220, 220 550, 500 550', blocks: '60 300 80 36, 580 300 80 36', orbs: '360 600' }],
    ['golem 168 280 s S3, golem 360 280 s t1, golem 552 280 s S3, lamp 264 440 t1, lamp 456 440 t1, bell 130 130, bell 590 130', { mines: '360 130, 130 490, 590 490', blocks: '328 540 64 36', orbs: '264 590, 456 590' }],
    ['youka 218 270 w90 k90 S3, gyoku 502 270 w90 k-90, bell 130 500, bell 590 500, cloud 360 460', { mines: '360 130, 240 600, 480 600', blocks: '300 540 120 36', orbs: '130 630, 590 630' }, { youka: 'y2', gyoku: 'g3' }],
    ['youka 218 270 w0 k90 t1, shien 502 270 w180 k-90 t1, lamp 360 470, cloud 130 502, cloud 590 502', { mines: '360 130, 220 610, 500 610', blocks: '320 570 80 36' }, { youka: 'y3', shien: 's2' }],
  ]);
  add('hourai-10', { title: '天つ花の御座', rec: 60, el: 'void', need: 'slow', hpB: 350000, hpM: 17000, dmg: 650, dm: 0.738, par: 24, exp: 3800, xeva: 5000, first: { gem: 30, lvup: 10 }, back: 0.6, ex: ['ex-viola', 'ex-aira'] }, [
    ['lamp 180 220 t1, lamp 540 220 t1, golem 360 300 s, bell 360 150, cloud 150 420, cloud 570 420, bell 360 470', { slow: 'L300-860 R300-860' }],
    ['golem 168 740 s t1, golem 360 740 s t1, golem 552 740 s t1, lamp 264 220, lamp 456 220, cloud 264 440, cloud 456 440', { slow: 'T80-640 L420-900' }],
    ['youka 218 240 w180 k90, gyoku 502 240 w0 k-90, shien 360 530 w90 k90, bell 130 500, bell 590 500', { slow: 'T60-660' }, { youka: 'y1', gyoku: 'g3', shien: 's1' }],
    ['youhi 360 270 w90 k90, lamp 102 200 t1, lamp 618 200 t1, bell 150 470, bell 570 470', { slow: 'L60-600 R60-600' }, { youhi: 'h1' }],
    ['youhi 240 620 w0 k90, golem 560 200 s t1, golem 560 392 s t1, cloud 400 160, lamp 130 260', { slow: 'L60-620 R500-900' }, { youhi: 'h2' }],
  ]);

  // ── 天外の五宮 ──（★ 2026-12-21 ご指定「蓬莱をあと5つ・超難しく」。蓬莱天宮のあと。1つずつ、ちがう考え方で）
  // ★ 2026-12-22 ご提案：5つの名前は、初代の蓬莱と同じ属性のものに（火＝蓬莱仙苑・水＝蓬莱月宮・木＝蓬莱神域・光＝蓬莱天界・闇＝蓬莱神天）
  //   ★ 同日ご指定：四文字の名前は「天外 一ノ宮」と出ていた所（蓬莱天宮と同じ、宮の名前＝WORLDS の unit）に。題は 12-21 の5つにもどした
  // 一＝金の壁で力をためる／二＝色をえらんで残す・じかと LINK を使いわける／三＝すきまにはさまる／四＝番号の順と、FB・HP を取られる前に使う／五＝ぜんぶ
  add('hourai-11', { title: '打ち鳴らす金の壁', rec: 60, el: 'flare', need: 'dw', hpB: 950000, hpM: 39000, dmg: 1400, dm: 0.714, par: 23, exp: 4200, xeva: 5000, first: { gem: 20, lvup: 8 }, back: 0.6 }, [
    ['lamp 180 220, lamp 540 220, golem 360 300 s, bell 360 150, cloud 150 420, cloud 570 420', { cb: 'L100-520 R100-520', dw: 'L580-900 R580-900' }],
    ['golem 266 790 s t1, golem 454 790 s t1, lamp 130 220, lamp 590 220, bell 360 440, cloud 130 440, cloud 590 440', { cb: 'T80-640 L540-880', dw: 'R200-860' }],
    ['golem 168 290 s, golem 360 290 s C, golem 552 290 s, lamp 264 140, lamp 456 140, bell 250 460, bell 470 460', { cb: 'L80-560 R80-560', dw: 'T60-660' }],
    ['shien 218 270 w90 k90, youka 502 270 w90 k-90, lamp 360 470, bell 130 500, bell 590 500', { cb: 'L80-560 R80-560', dw: 'L620-900 R620-900' }, { shien: 's3', youka: 'y1' }],
    ['youka 360 218 w90 k90, shien 360 500 w0 k90, golem 118 340 s t1, golem 602 340 s t1, bell 150 130, bell 570 130', { cb: 'T60-660 L500-900', dw: 'R440-900 L60-300' }, { youka: 'y4', shien: 's5' }],
  ]);
  add('hourai-12', { title: '色うつしの回廊', rec: 60, el: 'tide', need: 'warp', hpB: 240000, hpM: 14000, dmg: 1700, dm: 0.588, par: 25, exp: 4500, xeva: 5200, first: { gem: 20, lvup: 8 }, back: 0.6 }, [
    ['lamp 180 230 D, lamp 540 230 K, cloud 360 300, bell 360 150, cloud 180 430, cloud 540 430', { tint: 'Lr80-700 Rb80-700', flip: true, warps: '360 560, 360 690' }],
    ['golem 266 760 s D t1, golem 454 760 s K t1, bell 130 240, bell 590 240, lamp 360 430, cloud 360 200', { tint: 'Tr80-640 Lb300-880 Rb300-880', flip: true, warps: '150 440, 570 440' }],
    ['golem 168 290 s K, golem 360 290 s D, golem 552 290 s K, lamp 264 140, lamp 456 140, cloud 264 460, cloud 456 460', { tint: 'Lr80-600 Rr80-600 Tb80-640', flip: true, warps: '110 540, 610 540' }],
    ['gyoku 218 270 w0 k90 D, shien 502 270 w180 k-90 K, lamp 360 470, bell 130 500, bell 590 500', { tint: 'Lr80-600 Rb80-600', flip: true, warps: '360 130, 360 660' }, { gyoku: 'g4', shien: 's3' }],
    ['shien 218 330 w90 k90 D, gyoku 502 240 w90 k-90 K, lamp 130 98 t1, lamp 610 480 t1, bell 360 530, cloud 360 110', { tint: 'Lb80-880 Rr80-880 Tr80-640', flip: true, warps: '110 560, 620 620' }, { shien: 's4', gyoku: 'g5' }],
  ]);
  add('hourai-13', { title: '共鳴のすきま', rec: 60, el: 'terra', need: 'grav', hpB: 690000, hpM: 15000, dmg: 760, dm: 1.184, par: 30, exp: 4800, xeva: 5400, first: { gem: 20, lvup: 8 }, back: 0.6 }, [
    ['golem 266 260 s C, golem 454 260 s C, lamp 130 170, lamp 590 170, cloud 360 420 g60, bell 200 440, bell 520 440'],
    ['golem 168 300 s C, golem 360 300 s C g44, golem 552 300 s C, lamp 264 140, lamp 456 140, bell 250 470, bell 470 470'],
    ['golem 266 190 s C t1, golem 454 190 s C t1, golem 266 740 s C t2, golem 454 740 s C t2, lamp 110 380 g50, lamp 610 380 g50, bell 360 450'],
    ['youka 218 270 w0 k180 C, gyoku 502 270 w180 k180 C, golem 218 470 s g46, golem 502 470 s g46, cloud 360 110', null, { youka: 'y1', gyoku: 'g4' }],
    ['gyoku 218 230 g50 w0 k90 C, shien 502 230 g50 w180 k-90 C, golem 218 428 s t1, golem 502 428 s t1, bell 110 540, bell 610 540', null, { gyoku: 'g5', shien: 's4' }],
  ]);
  add('hourai-14', { title: '時をぬう楼', rec: 60, el: 'nova', need: 'slow', hpB: 480000, hpM: 13000, dmg: 1850, dm: 0.541, par: 25, exp: 5100, xeva: 5600, first: { gem: 20, lvup: 8 }, back: 0.6 }, [
    ['lamp 180 230 o1, lamp 540 230 o2, golem 360 300 s o3, bell 360 150, cloud 150 430, cloud 570 430', { slow: 'L440-880 R440-880' }],
    ['golem 168 290 s o3, golem 360 290 s o1, golem 552 290 s o2, lamp 264 140, lamp 456 140, bell 264 460, bell 456 460', { slow: 'T80-640', blocks: '60 470 110 36, 550 470 110 36' }],
    ['golem 266 200 s o1, golem 454 200 s o2, golem 266 750 s o3, golem 454 750 s o4, cloud 120 340, cloud 600 340, bell 360 450', { slow: 'L60-600 R60-600' }, { bell: 'j9' }],
    ['shien 218 270 w90 k90 o2, gyoku 502 270 w90 k-90 o1, lamp 360 470, bell 130 500, bell 590 500', { slow: 'T60-660 L620-900' }, { shien: 's5', gyoku: 'g5' }],
    ['gyoku 218 220 w0 k90 o1, shien 502 220 w180 k-90 o2, youka 360 500 w90 k90 o3, lamp 130 480, lamp 590 480', { slow: 'L60-420 R60-420' }, { gyoku: 'g4', shien: 's4', youka: 'y6' }],
  ]);
  add('hourai-15', { title: '天外の御座', rec: 60, el: 'void', need: 'mine', hpB: 920000, hpM: 23000, dmg: 1200, dm: 0.833, par: 27, exp: 6000, xeva: 8000, first: { gem: 40, lvup: 12 }, back: 0.6, ttl: '天外にとどいた人' }, [
    ['golem 266 270 s C, golem 454 270 s C, lamp 130 180, lamp 590 180, bell 360 430, cloud 170 420, cloud 550 420', { cb: 'L80-600 R80-600', mines: '200 560, 520 560, 360 640' }],
    ['golem 168 290 s o1, golem 360 290 s o2, golem 552 290 s o3, lamp 264 140 D, lamp 456 140 K, bell 250 460, bell 470 460', { tint: 'Tr80-640 Lb300-880 Rb300-880', flip: true, mines: '130 440, 590 440, 360 600' }],
    ['youka 218 240 w180 k90 o1, gyoku 502 240 w0 k-90 o2, shien 360 744 w90 k90 o3, bell 130 480, bell 590 480', { cb: 'L300-900 R300-900', mines: '360 130, 200 620, 520 620' }, { youka: 'y1', gyoku: 'g4', shien: 's5' }],
    ['youhi 360 270 w90 k90, golem 118 240 s C t1, golem 602 240 s C t1, bell 150 470, bell 570 470', { cb: 'T60-660 L540-900', mines: '260 490, 460 490, 360 610' }, { youhi: 'h3' }],
    ['youhi 250 290 w0 k90 C, golem 566 200 s t1, golem 566 392 s t1, cloud 420 540, lamp 130 548', { cb: 'R460-900 L60-300', mines: '250 560, 480 640, 460 110' }, { youhi: 'h4' }],
  ]);

  // ── 天界の審判 ──（★ 2026-12-21 実装。順番と場所で解く。①天秤 → ②双子の使い → ③判決 → ④ぜんぶ。皿の重り＝BOUNCE 1・PIERCE 2、ボスは 左1・左2・右1・右2 のくり返し）
  add('judge-1', { title: '天秤の間', rec: 60, el: 'nova', need: 'mine', hpB: 130000, hpM: 4900, dmg: 1800, dm: 0.611, par: 24, exp: 6000, xeva: 8000, first: { gem: 50, lvup: 15 }, back: 0.6, board: 'judge', ttl: '天秤を読む人' }, [
    ['lamp 200 230, lamp 520 230, bell 360 160, cloud 360 330, cloud 200 410', { scale: '116 560, 604 560 | L1 L2 R1 R2', mines: '470 650' }],
    ['golem 230 270 s t1, golem 490 270 s t1, bell 360 170, cloud 360 400, lamp 120 160', { scale: '116 540, 604 540 | L1 L2 R1 R2', mines: '210 640, 510 640' }],
    ['golem 266 760 s t1, golem 454 760 s t1, bell 360 400, lamp 130 230, lamp 590 230', { scale: '116 520, 604 520 | R1 R2 L1 L2', mines: '360 600, 360 200' }, { bell: 'j0' }],
    ['astraea 360 270 w90 k90, lamp 112 200, lamp 608 200, bell 200 480, bell 520 480', { scale: '116 590, 604 590 | L1 L2 R1 R2', mines: '360 480, 220 690, 500 690' }, { astraea: 'j1' }],
    ['astraea 360 260 w0 k90, golem 118 230 s t1, golem 602 230 s t1, cloud 220 470, cloud 500 470', { scale: '116 570, 604 570 | L1 L2 R1 R2', mines: '360 470, 200 670, 520 670' }, { astraea: 'j2' }],
  ]);

  // ── 紅蓮の祭壇 ⇔ 深海の竜宮 ──（★ 2026-12-26 ご指定「対になる5つずつ・滅絶級の超高難易度・思考力」「今までのギミックを最大限に生かして」）
  //   ★ 同じ日のご指定：敵は盤の下の方にも同じように・高いダメージと高い HP・置き方はどのクエストとも重ねない（BENCH.same と BENCH.low で確かめる）・天秤は使わない
  //   同じ番号どうしが対：考え方と拍が対・倍率は じか⇔LINK。主役は今までのギミックの組み合わせで、新しいのは 業火⇔大波（線）だけ。竜宮は、味方が上から始まる
  //   一＝連鎖の印（その回にためる）⇔ 光の守り（割って、3ターンの窓）／二＝かたい殻と霧の体が入れかわる（壁の色を、残す ⇔ 読む）／三＝まわる弱点と吹きとばし（下で亀が待つ・石の壁 ⇔ 下に大波が来る・氷の道）／四＝同時に ⇔ 順番に／五＝四・一・三・二 の順に1つずつ、さいごに ぜんぶ
  //   線を呼ぶのは、香炉（蛸）だけ＝先にたおせば止まる。香炉は線の向こう（紅蓮＝上・竜宮＝下）、番をする亀（蟹）は線のこちらがわにもいる
  const UP = [[130, 160], [283, 98], [437, 98], [590, 160]];   // 竜宮：味方は上から
  // ★ 2026-12-26（VER 1.26.1）ご提案「HP と攻撃をほんの少しだけ下げる」：10とも、HP（ボスと小さな敵）を約 8%（はじめ 5%・「さらに HP を」でもう 3%）、攻撃を 5% 下げた。長さ・大わざの割合・しかけは同じ（勝率は docs/testing.md）
  add('guren-1', { title: '火渡りの参道', rec: 60, el: 'terra', need: 'dw', hpB: 920000, hpM: 33100, dmg: 2030, dm: 0.638, par: 30, exp: 5200, xeva: 5500, first: { gem: 20, lvup: 10 }, think: '奥の香炉が、3ターンごとに業火を呼ぶ。線より下で止まるか、先にたおすか。上から下まで続く亀のすきまに入ると、連鎖の印で 3倍までのびる' }, [
    ['kouro 590 110, yougan 168 230 s C, yougan 360 230 s C, yougan 360 430 s C, yougan 552 430 s C, yougan 168 640 s C, yougan 360 640 s C, kaja 572 640', { dw: 'L300-560 R520-760', zone: '330 450 570 690' }, { kouro: 'b1', hs: 0.9 }],
    ['yougan 168 180 s C, yougan 360 180 s C, yougan 552 180 s C, kouro 360 390, kamen 168 420, kamen 552 420, yougan 168 690 s C t1, yougan 552 690 s C t1', { dw: 'T60-660', zone: '330 470 620' }, { kouro: 'b1', yougan: 'w1', hs: 1.15 }],
    ['yougan 360 292 s C t1, yougan 360 480 s C t1, yougan 360 668 s C t1, kouro 130 120, kaja 590 120, hinoko 250 850, kamen 560 830, hidane 120 600', { dw: 'L640-900 R300-560', zone: '380 500 620' }, { kouro: 'b1', hs: 1.5 }],
    ['kagari 200 220 w90 k90 C m200:220:520:390:200:560:520:730, yougan 434 220 s t1, yougan 286 390 s t1, yougan 434 560 s t1, yougan 286 730 s t1', { dw: 'T60-660 L700-900', zone: '330 440 550 660' }, { kagari: 'k1', yougan: 'w1', hs: 1.4 }],
    ['kagari 210 240 w0 k90 C m210:240:510:240:510:700:210:700, yougan 210 470 s t1, yougan 510 470 s t1, yougan 360 90 s t1, yougan 360 850 s t1, kaja 360 470', { dw: 'L60-300 R640-900 T500-680', zone: '340 460 580 700' }, { kagari: 'k2', yougan: 'w1', hs: 1.78 }],
  ]);
  add('ryugu-1', { title: 'みちてくる渚', rec: 60, el: 'terra', need: 'mine', hpB: 740000, hpM: 33100, dmg: 1180, dm: 1.101, par: 30, exp: 5200, xeva: 5500, first: { gem: 20, lvup: 10 }, think: '底の蛸が、3ターンごとに大波を呼ぶ。線より上で止まるか、先にたおすか。エーテルを拾って守りを割り、もどるまでの3ターンに LINK SKILL を集める' }, [
    ['shinju 90 420, tatsu 190 590, kani 330 700 s S, tatsu 465 580, shinju 560 410, tako 610 800 S, kurage 120 810, kurage 345 340', { orbs: '330 575, 540 690', mines: '220 440, 445 440, 230 810', zone: '680 560 440 330' }, { tako: 'f1', al: UP, hs: 1.07 }],
    ['kurage 100 300, kurage 620 300, kani 360 420 s, chochin 130 540, chochin 590 540, kani 260 690 s S, kani 460 690 s S, tako 360 860 S', { orbs: '120 720, 600 720, 360 560', mines: '240 340, 480 340, 360 250', zone: '650 530 410' }, { tako: 'f1', hs: 1.25 }],
    ['kani 168 230 s t1, kani 360 230 s t1, chochin 480 380, tatsu 360 520, chochin 230 640, kani 360 800 s t2, kani 552 800 s t2, tako 120 820 S', { orbs: '600 300, 120 680', mines: '180 440, 550 600, 580 130', zone: '700 560 420' }, { tako: 'f1', hs: 1.5 }],
    ['ruka 360 250 w270 k-90 S3 m360:250:594:640:126:640, kani 360 640 s t1, kani 126 380 s t1, kani 594 380 s t1, kani 360 860 s t1', { orbs: '240 440, 480 440', mines: '126 860, 594 860, 360 440', zone: '620 520 420 320' }, { ruka: 'r1', kani: 'w1', hs: 0.68 }],
    ['ruka 150 710 w0 k-90 S3 m150:710:150:250:570:710:570:250, kani 150 480 s t1, kani 570 480 s t1, kani 360 360 s t1, kani 360 600 s t1', { orbs: '260 480, 460 480, 360 210, 360 760', mines: '360 480, 360 870, 360 110', zone: '620 500 380 260' }, { ruka: 'r2', kani: 'w1', hs: 0.77 }],
  ]);
  add('guren-2', { title: 'ふたえの舞殿', rec: 60, el: 'nova', need: 'mine', hop: true, hpB: 920000, hpM: 33100, dmg: 2590, dm: 0.505, par: 32, exp: 5600, xeva: 6000, first: { gem: 20, lvup: 10 }, think: '1ターンごとに、かたい殻（じかだけ通る）と 霧の体（LINK だけ通る）が入れかわる。壁の色は当たるたびに変わる。つぎの番のために、何色を残すか' }, [
    ['yougan 360 160 s D b0, kaja 160 560 D b0, kaja 560 560 D b0, kouro 360 690 K b1 h0.6, kouro 160 290 K b1 h0.6, kouro 560 290 K b1 h0.6', { tint: 'Lr80-700 Rb80-700', flip: true, mines: '360 420, 110 700, 610 700' }, { hs: 0.93 }],
    ['yougan 168 240 s D t1 b0, yougan 168 460 s K t1 b0 h0.5, kaja 168 700 D b0, yougan 552 260 s K t2 b1 h0.5, yougan 552 480 s D t2 b1, kaja 552 720 K b1 h0.6, kouro 360 130, hinoko 360 600', { tint: 'Lb80-880 Rr80-880', flip: true, mines: '360 360, 360 480, 360 800' }, { hs: 0.6 }],
    ['kaja 360 220 K b0 h0.6, kamen 360 480 K b0 h0.6, kaja 360 750 K b0 h0.6, yougan 150 330 s D b1, yougan 570 330 s D b1, yougan 150 640 s D b1, yougan 570 640 s D b1, hinoko 220 120, hinoko 500 860', { tint: 'Tr80-640 Bb80-640', flip: true, mines: '250 480, 470 480, 600 130' }, { hs: 0.98 }],
    ['kagari 510 230 w90 k90 D b0, hibana 230 640 w0 k-90 K b1 h0.6, kamen 130 220, kamen 600 640, kouro 350 420, hinoko 480 840', { tint: 'Lr80-640 Rb80-640', flip: true, mines: '330 150, 560 460, 110 440', zone: '360 480 600' }, { kagari: 'k3', hibana: 'i1', hs: 0.65 }],
    ['hibana 360 240 w0 k90 D b0, kagari 360 700 w180 k-90 K b1 h0.6, kaja 130 520 K b0 h0.6, kaja 590 520 K b0 h0.6, kaja 130 250 D b1, kaja 590 250 D b1, hidane 130 820', { tint: 'Lr80-640 Rr80-640 Tb80-640', flip: true, mines: '360 480, 590 780, 230 440', zone: '430 540 660' }, { hibana: 'i2', kagari: 'k4', hs: 0.67 }],
  ]);
  add('ryugu-2', { title: 'うたかたの回廊', rec: 60, el: 'void', need: 'dw', hop: true, hpB: 830000, hpM: 33100, dmg: 1240, dm: 1.06, par: 30, exp: 5600, xeva: 6000, first: { gem: 20, lvup: 10 }, think: '1ターンごとに、霧の体（LINK だけ通る）と かたい殻（じかだけ通る）が入れかわる。色の壁も、1ターンごとに となりへ移る。つぎの番に、どの壁が何色か' }, [
    ['tatsu 360 280 K b0, kani 130 510 s K b0, kani 590 510 s K b0, tatsu 360 820 K b0, chochin 240 680 D b1 h0.4, chochin 480 680 D b1 h0.4, tako 360 430 D b1 h0.4', { tint: 'Lb80-640 Rr80-640', spin: true, dw: 'L680-900 R680-900' }, { al: UP, hs: 1.08 }],
    ['kani 240 230 s K t1 b0, kani 480 730 s D t1 b0 h0.3, kani 600 380 s D t2 b1 h0.3, kani 120 590 s K t2 b1, tatsu 360 480, kurage 600 150, kurage 220 840', { tint: 'Lr80-640 Rb80-640', spin: true, dw: 'T60-400 B320-660' }, { hs: 1.02 }],
    ['tatsu 270 170 D b0 h0.4, kani 140 370 s D b0 h0.4, kani 140 590 s D b0 h0.4, tatsu 270 790 D b0 h0.4, tatsu 450 170 K b1, kani 580 370 s K b1, kani 580 590 s K b1, tatsu 450 790 K b1, kurage 360 480', { tint: 'Tb80-640 Br80-640', spin: true, dw: 'L300-660 R300-660' }, { hs: 1.45 }],
    ['ruka 170 500 w270 k-90 K b0, mio 550 530 w270 k90 D b1 h0.4, chochin 360 230, tako 360 840, kurage 110 200, chochin 110 760, kurage 600 820', { tint: 'Lb80-640 Rr80-640', spin: true, dw: 'L680-900 R680-900', zone: '720 600 480' }, { ruka: 'r3', mio: 'm1', hs: 0.84 }],
    ['mio 360 490 w0 k-90 K b0, ruka 360 490 w180 k90 D b1 h0.4, tatsu 120 320 D b0 h0.4, tatsu 600 660 D b0 h0.4, tatsu 600 320 K b1, tatsu 120 660 K b1, tako 360 830', { tint: 'Lb80-640 Rr80-640', spin: true, dw: 'T200-520 B80-640', zone: '640 510 380' }, { mio: 'm2', ruka: 'r4', hs: 0.82 }],
  ]);
  add('guren-3', { title: '吹きおろす火門', rec: 60, el: 'void', need: 'slow', hpB: 920000, hpM: 33100, dmg: 1270, dm: 1.028, par: 30, exp: 6000, xeva: 6500, first: { gem: 25, lvup: 10 }, think: '弱点は1ターンごとに90度まわる。弱点がすきまを向く番に、そこへ入れるか。吹きとばされる先の下では、亀がまわりを焼こうと待っている。先に下をかたづけるか、門を破るか' }, [
    ['kouro 360 110, yougan 168 320 s w0 k90, yougan 552 320 s w180 k90, kaja 360 400 w90 k90, hidane 110 540, hidane 610 540, yougan 266 690 s w270 k90, yougan 454 690 s w90 k90', { slow: 'L620-900 R620-900', blocks: '210 500 90 34, 420 500 90 34', zone: '330 450 580' }, { kouro: 'b1', yougan: 'w2', hs: 1.65 }],
    ['kamen 360 120, kouro 170 150, kaja 360 310 w90 k90, yougan 360 500 s w0 k90, yougan 168 560 s w0 k90, yougan 552 560 s w180 k90, yougan 360 750 s w270 k90, hinoko 600 220', { slow: 'T60-660', blocks: '220 660 60 34, 440 660 60 34', zone: '360 480 620' }, { kouro: 'b1', kamen: 'q1', yougan: 'w2', hs: 1.45 }],
    ['yougan 168 200 s w90 k90, kaja 340 310 w180 k90, yougan 480 480 s w180 k90, kaja 340 650 w180 k90, yougan 168 760 s w270 k90, kouro 600 180, kamen 600 780, hidane 150 480', { slow: 'R300-660', blocks: '560 330 100 34, 560 600 100 34', zone: '360 500 640' }, { kouro: 'b1', kamen: 'q1', yougan: 'w2', hs: 2.5 }],
    ['kagari 360 320 w90 k90, yougan 126 320 s t1, yougan 594 320 s t1, yougan 360 554 s t1, kaja 190 790 w0 k90, kaja 530 790 w180 k90', { slow: 'T60-660 L700-900 R700-900', blocks: '60 560 150 34, 510 560 150 34', zone: '380 500 640' }, { kagari: 'k5', yougan: 'w1', kaja: 'w2', hs: 0.83 }],
    ['hibana 360 600 w0 k90, yougan 100 600 s t1, yougan 620 600 s t1, yougan 360 340 s t1, yougan 360 860 s t1, kaja 130 180, kaja 590 180', { slow: 'L700-900 R700-900 T60-660', blocks: '170 400 90 34, 460 400 90 34', zone: '330 440 550' }, { hibana: 'i3', yougan: 'w1', hs: 1 }],
  ]);
  add('ryugu-3', { title: '凍れる水鏡', rec: 60, el: 'nova', need: 'slow', hpB: 920000, hpM: 33100, dmg: 2030, dm: 0.644, par: 32, exp: 6000, xeva: 6500, first: { gem: 25, lvup: 10 }, think: '弱点は1ターンごとに90度まわり、氷の道は代わる代わる開く。みんなが下へ吹きとばされた3ターンあとに、大波が来る。だれから上へもどすか' }, [
    ['tatsu 120 300 w0 k-90, shinju 330 300, kani 360 500 s w90 k-90, kurage 590 330, kurage 130 560, tatsu 600 620 w180 k-90, shinju 430 770, tako 150 820', { ice: '50 650 210 34 0, 450 440 210 34 1', slow: 'L60-300 R60-300', zone: '680 560 440' }, { tako: 'f1', al: UP, hs: 1.07 }],
    ['tako 590 820, chochin 130 200, tatsu 130 420 w0 k-90, kani 130 660 s w0 k-90, kani 300 400 s w90 k-90, kani 430 590 s w270 k-90, tatsu 590 280 w180 k-90, tatsu 590 540 w180 k-90', { ice: '230 760 210 34 0, 330 210 200 34 1', slow: 'B60-660', zone: '700 570 440' }, { tako: 'f1', chochin: 'q2', hs: 0.89 }],
    ['tako 360 850, kani 360 210 s w90 k-90, tatsu 210 340 w0 k-90, tatsu 510 340 w180 k-90, chochin 360 460, tatsu 210 600 w0 k-90, tatsu 510 600 w180 k-90, kani 360 700 s w270 k-90', { ice: '50 440 130 34 0, 540 440 130 34 1', slow: 'L60-300 R60-300', zone: '760 600 460' }, { tako: 'f1', chochin: 'q2', hs: 1.8 }],
    ['ruka 530 480 w180 k-90, kani 296 480 s t1, kani 530 246 s t1, kani 530 714 s t1, tatsu 120 280, tatsu 120 690, chochin 300 850', { ice: '60 460 130 34 0, 230 610 180 34 1', slow: 'B60-660 L60-240', zone: '660 540 420' }, { ruka: 'r5', kani: 'w1', hs: 0.42 }],
    ['mio 270 380 w0 k-90, kani 530 380 s t1, kani 270 640 s t1, kani 270 120 s t1, tatsu 590 630, tatsu 560 830, chochin 110 830', { ice: '400 530 260 34 0, 60 730 160 34 1', slow: 'L60-240 R60-240 T400-660', zone: '700 570 440' }, { mio: 'm3', kani: 'w1', hs: 0.62 }],
  ]);
  add('guren-4', { title: '三つ子の燭台', rec: 60, el: 'tide', need: 'warp', hpB: 920000, hpM: 33100, dmg: 1850, dm: 0.733, par: 32, exp: 6500, xeva: 7000, first: { gem: 25, lvup: 10 }, think: '鎖の敵は、同じショットで ぜんぶたおさないと もどってくる。盤の上と下にはなれた3つを、金の壁で力をためて一度に。ボスの2人も、HP をそろえて いっしょに' }, [
    ['kaja 360 190 t1, kaja 130 650 t1, kaja 590 650 t1, kamen 360 530, hidane 220 390, hidane 500 390', { cb: 'L100-560 R100-560', warps: '110 250, 610 250' }, { hs: 2.05 }],
    ['kaja 100 460 t1, kaja 290 130 t1, kaja 620 290 t1, yougan 410 400 s c w270 k90 t2, yougan 410 630 s c w90 k90 t2, kouro 210 620, hidane 190 840, hidane 600 760', { cb: 'T80-640 L540-880', warps: '130 260, 480 180, 580 540' }, { hs: 2.1 }],
    ['kaja 260 240 t1, kaja 260 480 t1, kaja 260 730 t1, yougan 530 350 s t2, yougan 530 610 s t2, kamen 110 360, kamen 110 610, hinoko 560 850', { cb: 'L80-860 R80-860', warps: '590 130, 400 850' }, { hs: 2.05 }],
    ['hibana 470 330 w90 k90 c, yougan 470 590 s, yougan 210 330 s, kaja 110 170 t1, kaja 110 500 t1, kaja 110 820 t1, kaja 590 800', { cb: 'L540-880 R540-880', warps: '260 640, 330 800' }, { hibana: 'i4', hs: 1.55 }],
    ['kagari 560 200 w0 k90 c t1, hibana 530 510 w180 k-90 c t1, kaja 130 250 t2, kaja 130 560 t2, kaja 200 810 t2', { cb: 'L80-860 R80-860', warps: '340 130, 440 780', zone: '340 470 600 720' }, { kagari: 'k6', hibana: 'i5', back: 0.35, hs: 1.4 }],
  ]);
  add('ryugu-4', { title: '数え潮の階', rec: 60, el: 'flare', need: 'warp', hpB: 830000, hpM: 27600, dmg: 1240, dm: 1.06, par: 32, exp: 6500, xeva: 7000, first: { gem: 25, lvup: 10 }, think: '番号の小さい順にたおすと、封印がとける。呼びもどされると、また1から。階をどちらへ下りるか、つぎの番号へ先に味方を送っておく' }, [
    ['tatsu 130 320 o1, kani 290 450 s o2, tatsu 440 580 o3, kani 590 710 s o4, chochin 580 340, shinju 130 730, shinju 330 820', { warps: '110 550, 610 540' }, { chochin: 'c1', al: UP, hs: 0.63 }],
    ['kani 360 230 s o4, kani 250 420 s o2, kani 470 420 s o3, tatsu 130 640 o1, tatsu 590 640 o1, tako 360 700, kurage 360 860', { warps: '110 250, 610 250, 360 560' }, { tako: 'c1', hs: 0.64 }],
    ['tatsu 100 380 o1, kani 180 640 s o2, kani 360 770 s o3, kani 540 640 s o4, shinju 620 380, tako 360 440, kurage 360 190', { warps: '240 240, 480 240' }, { tako: 'c1', hs: 0.72 }],
    ['mio 240 690 w270 k-90 o4, kani 500 690 s o3, tatsu 560 220 o1, tatsu 130 300 o2, shinju 600 470, kurage 340 400, shinju 610 850', { warps: '350 180, 420 540' }, { mio: 'm4', hs: 0.35 }],
    ['ruka 180 750 w0 k-90 o4, mio 500 720 w180 k90 o5, tatsu 130 500 o1, kani 320 380 s o2, tatsu 520 250 o3, kurage 180 200', { warps: '560 480, 340 160', zone: '720 580 440 300' }, { ruka: 'r6', mio: 'm5', hs: 0.37 }],
  ]);
  add('guren-5', { title: '紅蓮の御座', rec: 60, el: 'flare', need: 'grav', hop: true, hpB: 1010000, hpM: 33100, dmg: 1850, dm: 0.633, par: 33, exp: 8000, xeva: 9000, first: { gem: 40, lvup: 15 }, back: 0.4, ttl: '鳳凰をしずめた人', think: '同時に・業火・吹きおろし・色の壁。4つの焔の考え方が1つずつ来て、さいごにヒバナが ぜんぶを重ねる。15ターンで終の一撃' }, [
    ['kaja 140 160 t1 g44, kaja 600 430 t1 g44, kaja 230 790 t1 g44, kamen 470 660, hidane 330 390, hinoko 90 510, hinoko 520 160', { cb: 'L300-700 R300-700' }, { hs: 1.43 }],
    ['kouro 360 120, yougan 266 390 s C g40, yougan 454 390 s C, yougan 266 580 s C, yougan 454 580 s C g40, kaja 100 270, kaja 620 720, hinoko 620 260, hinoko 100 760', { zone: '360 470 590' }, { kouro: 'b1', hs: 0.72 }],
    ['kagari 360 440 w270 k90 g50, yougan 360 206 s t1, yougan 594 440 s t1, kaja 120 210, kaja 120 600, yougan 270 760 s, yougan 458 760 s, hinoko 620 700', { blocks: '60 380 110 34, 500 580 110 34', zone: '330 460 590' }, { kagari: 'k7', yougan: 'w1', hs: 0.52 }],
    ['kagari 190 230 w90 k90 D b0 g50, hibana 510 250 w90 k-90 K b1 h0.6, kouro 360 470, kamen 120 570, kamen 600 570, yougan 360 710 s, hinoko 150 800, hinoko 570 800', { tint: 'Lr80-640 Rb80-640', flip: true, zone: '380 480 600' }, { kagari: 'k8', hibana: 'i6', hs: 0.42 }],
    ['hibana 360 230 w0 k90 C g40 m360:230:360:490:360:740, yougan 100 230 s t1, yougan 100 490 s t2, yougan 620 490 s t2, yougan 620 740 s t1, kaja 600 160, kaja 120 800', { cb: 'L600-900 R600-900', zone: '340 460 580 700' }, { hibana: 'i7', yougan: 'w1', hs: 1 }],
  ]);
  add('ryugu-5', { title: '深淵の御座', rec: 60, el: 'tide', need: 'grav', hop: true, hpB: 830000, hpM: 27600, dmg: 1210, dm: 0.993, par: 32, exp: 8000, xeva: 9000, first: { gem: 40, lvup: 15 }, back: 0.4, ttl: '竜をしずめた人', think: '順番に・大波・氷の道・めぐる色の壁。4つの潮の考え方が1つずつ来て、さいごにミオが ぜんぶを重ねる。15ターンで終の一撃' }, [
    ['tatsu 360 510 o1 g44, tatsu 520 390 o2 g44, kani 230 320 s o3, kani 190 690 s o4, chochin 550 740, shinju 90 500', null, { chochin: 'c1', al: UP, hs: 0.78 }],
    ['tako 600 820 S, kani 266 310 s S, kani 454 310 s, tatsu 168 520, kani 360 520 s g40, tatsu 552 520, kani 266 740 s, kani 454 740 s S', { orbs: '360 410, 360 640', zone: '680 560 430' }, { tako: 'f1', hs: 1.32 }],
    ['ruka 210 250 w0 k-90 g50, kani 444 250 s t1, kani 210 484 s t1, tatsu 590 460, tatsu 380 660, shinju 130 740, kurage 590 780', { ice: '300 370 180 34 0, 60 590 200 34 1', zone: '680 560 440' }, { ruka: 'r7', kani: 'w1', hs: 0.52 }],
    ['ruka 180 270 w270 k-90 K b0 g50, mio 510 650 w270 k90 D b1 h0.4, chochin 590 300, tako 330 500, chochin 120 660, kurage 400 160, kurage 250 840', { tint: 'Lb80-640 Rr80-640', spin: true, zone: '700 580 460' }, { ruka: 'r8', mio: 'm6', hs: 0.84 }],
    ['mio 170 650 w0 k-90 S3 g40 m170:650:550:650:360:290, kani 170 390 s t1, kani 550 390 s t1, kani 360 560 s t2, kani 360 850 s t2', { orbs: '100 230, 620 230, 360 460', zone: '720 600 480 360' }, { mio: 'm7', kani: 'w1', hs: 0.49 }],
  ]);

  // ── EX ──（庭園 第10ノ園・蓬莱天宮をクリアすると 20%・★ 12-21 ご指定 イベントのあいだは 40%）
  add('ex-shion', { title: '月下の氷牢', rec: 60, el: 'tide', need: 'warp', hpB: 390000, hpM: 19000, dmg: 980, dm: 0.776, par: 24, exp: 4500, xeva: 5000, first: { gem: 40, lvup: 10 }, back: 0.6, board: 'ex-shion', ttl: '氷牢をとかした人' }, [
    ['lamp 180 230, lamp 540 230, golem 360 230 s, cloud 360 400, bell 130 420, bell 590 420', { warps: '110 620, 610 620', ice: '60 520 250 34 0, 410 520 250 34 1' }],
    ['golem 266 770 s t1, golem 454 770 s t1, lamp 130 220, lamp 590 220, bell 360 400, cloud 150 420, cloud 570 420', { warps: '360 120, 360 650', ice: '60 545 260 34 0, 400 545 260 34 1' }],
    ['shion 360 270 w90 k90, bell 114 200, bell 606 200, lamp 150 440, lamp 570 440', { warps: '110 620, 610 620', ice: '90 530 260 36 0, 370 530 260 36 1' }, { shion: 'e1' }],
    ['shion 236 290 w0 k90 S3, golem 552 200 s t1, golem 552 392 s t1, cloud 420 540, bell 130 560', { warps: '620 580, 420 130', ice: '390 180 34 230 0, 90 450 260 34 1', orbs: '480 650, 290 650' }, { shion: 'e2' }],
  ]);
  add('ex-viola', { title: '深夜のルーレット', rec: 60, el: 'void', need: 'slow', hpB: 650000, hpM: 40000, dmg: 980, dm: 0.551, par: 23, exp: 4500, xeva: 5000, first: { gem: 40, lvup: 10 }, back: 0.6, board: 'ex-viola', ttl: '運命をはじいた人', tintM: { red: [2, 0.5], blue: [0.5, 4] } }, [
    ['lamp 180 230, lamp 540 230, cloud 360 300, bell 360 160, cloud 180 430, cloud 540 430', { tint: 'Lr120-620 Tb120-620 Rr120-620 Bb120-620', spin: true, slow: 'L680-900 R680-900' }],
    ['golem 266 760 s t1, golem 454 760 s t1, bell 130 210, bell 590 210, lamp 360 440, cloud 360 190, cloud 130 440', { tint: 'Lb120-620 Tr120-620 Rb120-620 Br120-620', spin: true, slow: 'L680-900 R680-900' }],
    ['viola 360 270 w90 k90, lamp 110 190, lamp 610 190, bell 150 470 t1, bell 570 470 t1', { tint: 'Lr120-620 Tb120-620 Rr120-620 Bb120-620', spin: true, slow: 'L680-900 R680-900' }, { viola: 'v1' }],
    ['viola 478 290 w180 k90, golem 230 200 s t1, golem 230 392 s t1, lamp 580 560, bell 340 540', { tint: 'Lb120-620 Tr120-620 Rb120-620 Br120-620', spin: true, slow: 'L680-900 R680-900' }, { viola: 'v2' }],
  ]);
  add('ex-aira', { title: '狂騒の大楽団', rec: 60, el: 'terra', need: 'dw', hpB: 420000, hpM: 8200, dmg: 870, dm: 0.759, par: 23, exp: 4500, xeva: 5000, first: { gem: 40, lvup: 10 }, back: 0.6, board: 'ex-aira', ttl: '大楽団の指揮者' }, [
    ['lamp 180 230 b0, lamp 540 230 b1, cloud 360 300 b0, bell 360 160 b1, cloud 180 430 b1, cloud 540 430 b0', { dw: 'L200-800' }],
    ['golem 266 280 s b0, golem 454 280 s b0, golem 170 740 s b1, golem 550 740 s b1, lamp 360 150, bell 360 470', { dw: 'R200-860 T80-640' }],
    ['aira 218 270 w90 k90 m218:270:502:270:360:470, bell 130 560 b0, bell 590 560 b1, cloud 360 130, lamp 360 630 b1', { dw: 'L60-560' }, { aira: 'a1' }],
    ['aira 360 236 w0 k90 m360:236:502:430:218:430, golem 122 180 s b0, golem 598 180 s b1, lamp 130 620 b1, lamp 590 620 b0, bell 360 640', { dw: 'L60-500 R60-500' }, { aira: 'a2' }],
  ]);

  // 受ける数字の大きさを、その推奨Lv の4人の HP に合わせる（花の風船・地雷）。ダメージウォールは data.js の MB.dwOf（いまの組の満タン HP の割合）
  Object.values(ST).forEach((st) => {
    const hp = 4160 * MB.grow(st.rec);
    if (st.mine == null) st.mine = Math.round(hp * 0.026);
    st.waves.forEach((w) => (w.gim.balls || []).forEach((b) => { b.n = Math.round((hp * 0.07) / 10) * 10; }));
  });

  MB.LIST = { garden: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `garden-${i}`), hourai: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => `hourai-${i}`), judge: ['judge-1'], guren: [1, 2, 3, 4, 5].map((i) => `guren-${i}`), ryugu: [1, 2, 3, 4, 5].map((i) => `ryugu-${i}`), ex: ['ex-shion', 'ex-viola', 'ex-aira'] };
  /** 対になるクエスト（紅蓮の祭壇 ⇔ 深海の竜宮の、同じ番号）。ほかは '' */
  MB.pairOf = (id) => { const s = ST[id], p = s && MB.WORLDS[s.world].pair; return p ? `${p}-${s.no}` : ''; };
  /** EX が現れる割合と、いま開いているイベント → { p, ev:'聖夜祭'|'' }（★ 2026-12-21 ご指定「イベント中は上げて」） */
  MB.exRate = () => {
    let e = '';
    try { const q = window.X2.event, i = q.info(); e = i ? i.name : q.half && q.half() ? 'HALF ANNIVERSARY' : ''; } catch (x) { e = ''; }
    return { p: e ? 0.4 : 0.2, ev: e };
  };
  /** 「幽冥の庭園　第4ノ園」。EX は「EX　月下の氷牢」 */
  MB.fullName = (id) => { const s = ST[id]; return s.world === 'judge' ? `天界の審判　${s.title}` : s.world === 'ex' ? `EX　${s.title}` : `${MB.WORLDS[s.world].n}　${MB.stageName(id)}`; };
  MB.stageName = (id) => { const s = ST[id]; return MB.WORLDS[s.world].unit(s.no); };
  /** 題の上に小さく出す名前（「蓬莱の九重　蓬莱仙苑」） */
  MB.areaName = (id) => { const s = ST[id], w = MB.WORLDS[s.world]; return s.world === 'judge' ? w.n : s.world === 'ex' ? 'EX クエスト' : `${w.n}　${w.unit(s.no)}`; };
  /** やさしい順（毎月のごほうび＝save.js の month が使う） */
  MB.RANK = [...MB.LIST.garden.slice(1), ...MB.LIST.hourai.slice(0, 10), ...MB.LIST.ex, ...MB.LIST.hourai.slice(10), ...MB.LIST.judge, ...MB.LIST.guren.flatMap((id, i) => [id, MB.LIST.ryugu[i]])];
  /** 蓬莱は、庭園の第3ノ園をクリアすると開く */
  MB.HOURAI_KEY = 'garden-3';
  /** 天界の審判と、紅蓮の祭壇・深海の竜宮は、蓬莱天宮をクリアすると開く */
  MB.JUDGE_KEY = 'hourai-10';
  const FIRST = { garden: (n) => (n < 6 ? { gem: 5, lvup: 1 } : { gem: 10, lvup: 2 }), hourai: (n) => (n < 6 ? { gem: 10, lvup: 2 } : { gem: 15, lvup: 3 }) };
  /** はじめてのクリアのごほうび */
  MB.firstOf = (st) => st.first || FIRST[st.world](st.no);
  MB.STAR3 = { gem: 5 };   // はじめての★3
  /** ★ 2026-12-21 クエストの宝（1クエスト1回・自分でクリアしたとき。前にクリアした人も、もう1回勝てばもらえる）：スキルアップの書・限界突破のかけら */
  MB.treasureOf = (st) => (st.world === 'ex' ? { limsh: 2 } : st.world === 'judge' ? { skup: 5, limsh: 5 } : MB.WORLDS[st.world].pair ? (st.no === 5 ? { skup: 5, limsh: 5 } : { skup: 3, limsh: 2 }) : st.no > 10 ? { skup: st.no === 15 ? 5 : 3, limsh: st.no === 15 ? 3 : 2 } : !(st.no > 0) ? null : st.world === 'hourai' ? (st.no === 10 ? { skup: 3, limsh: 2 } : { skup: st.no < 6 ? 2 : 3 }) : st.no === 10 ? { skup: 2, limsh: 1 } : { skup: st.no < 6 ? 1 : 2 });
  MB.SKIP_MAX = 3;

  /** 敵のステータス（ステージの数字から） */
  MB.enemyStat = function (st, d) {
    const E = MB.ENEMY[d.k], r = d.r || E.r;
    const hp = Math.round((E.boss ? st.hpB * (d.hp || 1) : st.hpM * E.hp * (d.hp || 1)) / 10) * 10;
    return { hp, atk: st.dmg, r, q: d.sq || E.sq || r };
  };
  /** ★ 2026-12-26 ご指定「クエスト開始のボスの絵は、最強格が真ん中に」：絵に出すボス（3人まで）を、いちばん強い子がまん中になる並びで
      強さの順：さいごの WAVE に出る → そのときの HP → とくべつな技（終の一撃・大わざ・クラッシュ）を持つ → 合計の HP → あとから出る。2人のときは、出てくる順のまま（どのクエストも HP が同じ） */
  const TOPAT = { end: 3, doom: 2, crush: 1 };
  MB.bossesOf = function (st) {
    const m = new Map();
    st.waves.forEach((w, i) => w.en.forEach((e) => {
      const E = MB.ENEMY[e.k];
      if (!E.boss) return;
      const q = m.get(e.k) || { k: e.k, n: m.size, sum: 0 };
      q.w = i; q.hp = MB.enemyStat(st, e).hp; q.sum += q.hp; q.at = Math.max(0, ...(e.at || E.at).map((a) => TOPAT[a[0]] || 0));
      m.set(e.k, q);
    }));
    const l = [...m.values()].sort((a, b) => b.w - a.w || b.hp - a.hp || b.at - a.at || b.sum - a.sum || b.n - a.n).slice(0, 3);
    return (l.length > 2 ? [l[1], l[0], l[2]] : l.sort((a, b) => a.n - b.n)).map((q) => q.k);
  };
  /** ステージに出るギミックの種類（アンチアビリティがあるもの） */
  MB.gimsOf = function (st) {
    const s = new Set(), K = { warps: 'warp', dw: 'dw', slow: 'slow', mines: 'mine', blocks: 'block' };
    st.waves.forEach((w) => { Object.keys(K).forEach((k) => { if (w.gim[k]) s.add(K[k]); }); if (w.en.some((x) => x.grav)) s.add('grav'); });
    return Object.keys(MB.GIM).filter((k) => s.has(k));
  };
  /** 1つの WAVE に出る、ほかのしかけ（手引き・くわしくの板） */
  MB.extrasOf = function (w) {
    const s = new Set();
    ['balls', 'boxes', 'tint', 'ice', 'spin', 'cb', 'flip', 'scale'].forEach((k) => { if (w.gim[k]) s.add(k); });
    w.en.forEach((e) => {
      if (e.tw) s.add('twin'); if (e.shield) s.add('shield'); if (e.core) s.add('core'); if (e.late) s.add('late'); if (e.bt != null) s.add('beat'); if (e.mv) s.add('move'); if (e.chain) s.add('chain'); if (e.only) s.add('only'); if (e.od) s.add('order');
      (e.at || MB.ENEMY[e.k].at).forEach(([k]) => { if (MB.EXTRA[k]) s.add(k); });
    });
    return Object.keys(MB.EXTRA).filter((k) => s.has(k));
  };
  /** そのステージに合う度合い（有利属性 2・必須のアンチ 3・種族や重力バリアのキラー 1） */
  MB.fit = function (id, st) {
    const c = MB.byId(id);
    let n = 0;
    if (MB.elemMul(c.el, st.el) > 1) n += 2;
    if (MB.elemMul(c.el, st.el) < 1) n -= 1;
    if (st.need && MB.hasAnti(id, st.need)) n += 3;
    if (c.ab.includes('gravkiller') && MB.gimsOf(st).includes('grav')) n += 1;
    if (c.ab.includes('netherkillerM') && st.world === 'garden') n += 1;
    if (c.ab.includes('bosskillerM')) n += 0.5;
    return n;
  };
})(window.MB);
