// MagiCadenza — データ（キャラ・敵・ステージ・数字）
// ★ 2026-12-15 試作（たたき台）。決まりは docs/magicadenza-plan.md（ノーツと技はご指定で作り直し）：
//   持っている子だけ・凸でステータス +10%/凸（完凸＝3凸で +30%）・1〜4人・1回はじく＝1拍・4拍＝1小節
//   属性：FLARE→TERRA→TIDE→FLARE の三すくみ（有利 ×1.5・不利 ×0.75）・NOVA⇔VOID はおたがいに ×1.5
window.MC = window.MC || {};
(function (MC) {
  'use strict';

  MC.W = 360;           // 盤の論理の大きさ（当たりの計算はこの座標）
  MC.H = 600;
  MC.BEATS = 4;         // 1小節の拍
  MC.LV_MAX = 60;
  MC.OV_EXP = 500;   // ★ 2026-12-25 レベルアップクリスタル1個の経験値（core/level.js の EXP と同じ）

  MC.EL = {
    flare: { ja: '火', en: 'FLARE', col: '#ff5b4a' },
    tide: { ja: '水', en: 'TIDE', col: '#2e9bff' },
    terra: { ja: '木', en: 'TERRA', col: '#25b871' },
    nova: { ja: '光', en: 'NOVA', col: '#f0a91c' },
    void: { ja: '闇', en: 'VOID', col: '#8e5cff' },
  };
  const BEATS_EL = { flare: 'terra', terra: 'tide', tide: 'flare' };
  /** こうげきする属性 a → うける属性 d の倍率 */
  MC.elemMul = function (a, d) {
    if (BEATS_EL[a] === d) return 1.5;
    if (BEATS_EL[d] === a) return 0.75;
    if ((a === 'nova' && d === 'void') || (a === 'void' && d === 'nova')) return 1.5;
    return 1;
  };
  /** 属性 d の敵に有利な属性 */
  MC.goodVs = function (d) {
    return Object.keys(MC.EL).filter((a) => MC.elemMul(a, d) > 1);
  };

  // ★ 12-15 ご指定：役わりは5つ（シューターを足した）。それぞれに「役わりの力」pass（battle.js の role(a) で使う）
  //   HP はみんなで1つ（全員の HP の合計）。敵の攻撃は当たった子の防御でへらしてから、みんなの HP から引く
  MC.ROLE = {
    atk: { ja: 'アタッカー', en: 'ATTACKER', icon: 'role-atk', hp: [700, 5200], atk: [140, 1700], def: [40, 480], pass: '敵に当たるたびに、その1回の威力 +5%（最大 +40%）' },
    def: { ja: 'ディフェンダー', en: 'DEFENDER', icon: 'role-def', hp: [1000, 7600], atk: [100, 1200], def: [72, 860], pass: '自分の番のはじめに盾を1枚（敵の攻撃1回のダメージ −20%・3枚まで）。敵にねらわれやすい' },
    sup: { ja: 'サポーター', en: 'SUPPORTER', icon: 'role-sup', hp: [820, 6000], atk: [118, 1420], def: [55, 640], pass: 'ハーモニー（仲間にふれる）の効果が2倍（+20%）・ふれた仲間のノーツ +1' },
    heal: { ja: 'ヒーラー', en: 'HEALER', icon: 'role-heal', hp: [860, 6400], atk: [106, 1260], def: [56, 660], pass: '回復の量 1.3倍・仲間にふれるたびに HP 3% 回復（1回に3度まで）' },
    sht: { ja: 'シューター', en: 'SHOOTER', icon: 'role-sht', hp: [760, 5600], atk: [130, 1560], def: [48, 560], pass: '動いているあいだ、近くの敵へ音符の弾を撃つ（0.45秒ごと・攻撃×0.35）' },
  };
  MC.TYPE = {
    // ★ 12-15 ご指定：打ち方は英語（音楽の言葉）。STACCATO＝はずむ短い音（はね返る）・LEGATO＝なめらかにつながる音（止まらず進む）
    ref: { ja: 'はねる', en: 'STACCATO', icon: 'type-ref', note: 'STACCATO：敵やブロックに当たるとはね返る' },
    pie: { ja: 'つらぬく', en: 'LEGATO', icon: 'type-pie', note: 'LEGATO：敵をつきぬける・ブロックは壊しながら進む' },
  };

  // ── ノーツと技（2026-12-15 ご指定：Takt Op. の仕組みを参考に） ──
  // ★ 12-16 ご指定「必殺技用のノーツは共通化し、一つから分配するイメージへ」：
  //   ノーツはみんなで1つの入れ物（st.pool・色ごとに POOL_MAX まで）。色つきの技を使うと、その色が NOTE_GAIN こ入る。
  //   必殺技は、その子の「必要なノーツ」（赤・青・緑の数）が入れ物にそろうと使え、使った子のぶんだけ入れ物から減る
  // ★ 12-17 ご指定「1つにして必殺技の要求個数を3-6にして、必殺技を応じて強くして」：NOTE_GAIN＝1・必要なノーツは 3〜6。
  //   必殺技の強さは必要な数に合わせる（3＝軽い・すぐ使える／6＝いちばん強い）。数を変えたら fx の数字と text もいっしょに
  //   （だれに使わせるかを選ぶのが作戦）
  // ・色つきの技は待ち（ct）がある：使ったあと、その子の番を ct 回休む。白い「攻撃」はいつでも使えるがノーツは出ない
  MC.NOTE = {
    r: { ja: '赤', col: '#ff4d6d' },
    b: { ja: '青', col: '#3d8bff' },
    g: { ja: '緑', col: '#2fd07a' },
  };
  MC.NOTE_ORDER = ['r', 'b', 'g'];
  MC.POOL_MAX = 6;    // ★ 12-16 入れ物の大きさ（色ごと）
  MC.NOTE_GAIN = 1;   // ★ 12-17 色つきの技1回で入る数（12-16 は 2）
  MC.TECH = {
    phys: { ja: '物理', note: 'r', icon: 'cmd-atk' },
    burst: { ja: '爆発', note: 'r', icon: 'role-atk' },
    combo: { ja: '連撃', note: 'r', icon: 'type-pie' },
    guard: { ja: '防御', note: 'b', icon: 'cmd-def' },
    shield: { ja: '結界', note: 'b', icon: 'role-def' },
    clear: { ja: '解除', note: 'b', icon: 'cmd-clr' },
    heal: { ja: '回復', note: 'g', icon: 'cmd-heal' },
    buff: { ja: '強化', note: 'g', icon: 'role-sup' },
  };
  /** 白い「攻撃」（どの子も同じ） */
  MC.ATTACK = { ja: '攻撃', icon: 'cmd-atk', text: 'ふつうにはじく。いつでも使えるが、ノーツは出ない' };

  // 技・必殺技の中身 fx：
  //   power {mul, spd}           この1回の威力・速さ
  //   pierce                     この1回は敵をつらぬく
  //   echo {mul}                 この1回、敵に当たるたびに追撃
  //   blast {mul, r}             止まったところで爆発
  //   heal {pct}                 全員の HP を回復
  //   teamAtk {pct, beats}       全員の攻撃アップ（拍の数だけ・合わせて +60% まで）
  //   teamDef {pct, beats}       全員の防御アップ（合わせて +60% まで）
  //   barrier {n, cut}           敵の攻撃を n 回まで cut% へらす
  //   clear                      敵みんなの強化を消し、いちばん早く攻撃してくる敵を 1小節おくらせる
  //   volley {n, mul}            光の弾を n 発（敵にランダム）
  //   delay {m, clear}           敵みんなの攻撃を m 小節おくらせる・強化を消す
  //   notes {n}                  みんなのノーツ +n（足りない色から）
  // 特性 traits：
  //   crit・atkPct・defPct・hpPct・spdPct（自分）／firstTeamDef（1番にいると全員の防御）
  //   bounceUp（はね返るたびに威力＋）／lowHpAtk（HP 半分より下で攻撃＋）／regenTurn（自分の番のはじめに全員回復）
  //   chain {after, pct}（その役わりの次にはじくと攻撃＋）／chainNote {after, n}（ノーツ＋・自分に足りない色）
  //   harmonyNote（はじいてふれた仲間に足りない色のノーツ +1）／startNotes {n}（はじめからノーツが入っている）
  //   ★ 12-16 固有の力（uniq・1人1つ・カノン＝分身とつながる）：cloneHarmony（分身が仲間にふれてもハーモニー）／clonePierce（分身もつらぬく）
  //   cloneHeal（分身が消えると HP 2% 回復）／cloneBlast（分身が消えると小さく爆発）／cloneGuard（分身が生まれると盾 +1）
  //   cloneStart（はじめから分身を1体つれてはじく）／cloneNote（分身が生まれるとノーツ +1）／cloneDelay（分身が当てた敵を1回おくらせる）
  //   cloneAny（どの色のブロックでも分身）／cloneMore（分身の数 +2）／cloneFull（分身の威力が はじいた子と同じ＝12-17 結月:Christmas）
  //   ★ 12-21 新春：cloneHoming（分身が近くの敵を追いかける＝たきな）／cloneCheer（分身が生まれると、1小節 全員の攻撃と防御 +5%＝千尋）
  //   ★ 12-17 ご指定「音符ブロック一つで2体出るように（最大6つ）」：ブロック1つで2体・1回はじくあいだに6体まで
  const T = (t, ct, fx, text) => ({ t, ct, fx, text });
  MC.CHARS = [
    {
      id: 'miduki', name: '美月', el: 'terra', role: 'sup', type: 'ref', spd: 100, crit: 5,
      need: { r: 1, g: 3 },
      techs: [
        T('phys', 1, [{ k: 'power', mul: 1.3 }], 'この1回の威力 1.3倍'),
        T('buff', 2, [{ k: 'teamAtk', pct: 15, beats: 4 }], '1小節のあいだ、全員の攻撃 +15%'),
        T('heal', 2, [{ k: 'heal', pct: 12 }], '全員の HP を 12% 回復'),
      ],
      skill: { name: '深緑のアンサンブル', fx: [{ k: 'teamAtk', pct: 30, beats: 8 }], text: '2小節のあいだ、全員の攻撃が 30% 上がる' },
      traits: [
        { k: 'firstTeamAtk', pct: 10, text: '1番にいると、全員の攻撃が 10% 上がる' },
        { k: 'firstTeamDef', pct: 10, text: '1番にいると、全員の防御が 10% 上がる' },
        { k: 'cloneHarmony', uniq: true, text: '固有：分身が仲間にふれても、ハーモニー（その1回の威力 +10%）' },
      ],
    },
    {
      id: 'yuzuha', name: '柚葉', el: 'flare', role: 'atk', type: 'pie', spd: 110, crit: 8,
      need: { r: 4, b: 2 },
      techs: [
        T('phys', 1, [{ k: 'power', mul: 1.35 }], 'この1回の威力 1.35倍'),
        T('burst', 2, [{ k: 'blast', mul: 1.5, r: 80 }], '止まったところで爆発（まわりの敵に 攻撃×1.5）'),
        T('guard', 2, [{ k: 'teamDef', pct: 15, beats: 4 }], '1小節のあいだ、全員の防御 +15%'),
      ],
      skill: { name: 'フォルテッシモ・ダッシュ', fx: [{ k: 'power', mul: 3, spd: 1.3 }, { k: 'pierce' }], text: 'この1回は威力 3 倍・速さ 1.3 倍で、何でもつらぬく' },
      traits: [
        { k: 'crit', n: 10, text: '会心率 +10%' },
        { k: 'chain', after: 'sup', pct: 20, text: '連携：サポーターの次にはじくと、攻撃 +20%' },
        { k: 'clonePierce', uniq: true, text: '固有：分身も、敵とブロックをつらぬく' },
      ],
    },
    {
      id: 'minase', name: '水瀬', el: 'tide', role: 'heal', type: 'ref', spd: 95, crit: 5,
      need: { b: 1, g: 2 },
      techs: [
        T('heal', 1, [{ k: 'heal', pct: 10 }], '全員の HP を 10% 回復'),
        T('guard', 2, [{ k: 'teamDef', pct: 20, beats: 4 }], '1小節のあいだ、全員の防御 +20%'),
        T('phys', 1, [{ k: 'power', mul: 1.2 }], 'この1回の威力 1.2倍'),
      ],
      skill: { name: 'さざなみのアリア', fx: [{ k: 'heal', pct: 25 }, { k: 'teamDef', pct: 15, beats: 4 }], text: 'HP を 25% 回復し、1小節のあいだ全員の防御 +15%' },
      traits: [
        { k: 'regenTurn', pct: 4, text: '自分の番のはじめに、HP を 4% 回復' },
        { k: 'defPct', n: 10, text: '防御 +10%' },
        { k: 'cloneHeal', uniq: true, text: '固有：分身が消えるたびに、HP を 2% 回復' },
      ],
    },
    {
      id: 'sui', name: '翠', el: 'void', role: 'atk', type: 'ref', spd: 105, crit: 8,
      need: { r: 3, b: 2 },
      techs: [
        T('phys', 1, [{ k: 'power', mul: 1.3 }], 'この1回の威力 1.3倍'),
        T('burst', 2, [{ k: 'blast', mul: 1.6, r: 90 }], '止まったところで爆発（まわりの敵に 攻撃×1.6）'),
        T('clear', 3, [{ k: 'clear' }], '敵みんなの強化を消し、いちばん早く攻撃してくる敵を 1小節おくらせる'),
      ],
      skill: { name: 'ノクターン・ボム', fx: [{ k: 'blast', mul: 3, r: 110 }], text: '止まったところで闇の大爆発（まわりの敵に 攻撃×3）' },
      traits: [
        { k: 'bounceUp', pct: 6, max: 60, text: 'はね返るたびに、その1回の威力 +6%（最大 +60%）' },
        { k: 'chain', after: 'atk', pct: 15, text: '連携：アタッカーの次にはじくと、攻撃 +15%' },
        { k: 'cloneBlast', uniq: true, text: '固有：分身が消えるとき、小さく爆発（まわりの敵に 攻撃×0.45）' },
      ],
    },
    {
      id: 'mana', name: '愛菜', el: 'nova', role: 'def', type: 'ref', spd: 92, crit: 5,
      need: { r: 1, b: 3 },
      techs: [
        T('guard', 1, [{ k: 'teamDef', pct: 20, beats: 4 }], '1小節のあいだ、全員の防御 +20%'),
        T('shield', 3, [{ k: 'barrier', n: 1, cut: 40 }], '敵の攻撃を 1回だけ 40% へらす結界'),
        T('phys', 1, [{ k: 'power', mul: 1.2 }], 'この1回の威力 1.2倍'),
      ],
      skill: { name: 'ひだまりの盾', fx: [{ k: 'barrier', n: 2, cut: 50 }], text: '敵の攻撃を 2回まで 50% へらす盾' },
      traits: [
        { k: 'hpPct', n: 20, text: 'HP +20%' },
        { k: 'firstTeamDef', pct: 10, text: '1番にいると、全員の防御が 10% 上がる' },
        { k: 'cloneGuard', uniq: true, text: '固有：分身が生まれるたびに、盾 +1（敵の攻撃を 20% へらす・3枚まで）' },
      ],
    },
    {
      id: 'miduki-xmas', name: '美月:Christmas', el: 'nova', role: 'sht', type: 'pie', spd: 100, crit: 8,
      need: { r: 1, b: 1, g: 3 },
      techs: [
        T('buff', 2, [{ k: 'teamAtk', pct: 15, beats: 4 }], '1小節のあいだ、全員の攻撃 +15%'),
        T('phys', 1, [{ k: 'power', mul: 1.3 }], 'この1回の威力 1.3倍'),
        T('clear', 3, [{ k: 'clear' }], '敵みんなの強化を消し、いちばん早く攻撃してくる敵を 1小節おくらせる'),
      ],
      skill: { name: 'ホーリーベル', fx: [{ k: 'volley', n: 4, mul: 1.2 }, { k: 'notes', n: 2 }], text: '光の鈴を 4つ放ち（敵に 攻撃×1.2）、ノーツ +2' },
      traits: [
        { k: 'startNotes', n: 2, text: '戦いのはじめから、ノーツが 2つ入っている' },
        { k: 'crit', n: 8, text: '会心率 +8%' },
        { k: 'cloneStart', uniq: true, text: '固有：はじめから分身を1体つれて、はじく' },
      ],
    },
    {
      id: 'mana-xmas', name: '愛菜:Christmas', el: 'flare', role: 'heal', type: 'pie', spd: 98, crit: 5,
      need: { r: 1, g: 2 },
      techs: [
        T('heal', 1, [{ k: 'heal', pct: 10 }], '全員の HP を 10% 回復'),
        T('buff', 2, [{ k: 'teamAtk', pct: 15, beats: 4 }], '1小節のあいだ、全員の攻撃 +15%'),
        T('phys', 1, [{ k: 'power', mul: 1.25 }], 'この1回の威力 1.25倍'),
      ],
      skill: { name: 'キャンドル・キャロル', fx: [{ k: 'heal', pct: 20 }, { k: 'teamAtk', pct: 10, beats: 4 }], text: 'HP を 20% 回復し、1小節のあいだ全員の攻撃 +10%' },
      traits: [
        { k: 'regenTurn', pct: 3, text: '自分の番のはじめに、HP を 3% 回復' },
        { k: 'chain', after: 'def', pct: 15, text: '連携：ディフェンダーの次にはじくと、攻撃 +15%' },
        { k: 'cloneNote', uniq: true, text: '固有：分身が生まれるたびに、ノーツ +1（1回はじくあいだに2つまで）' },
      ],
    },
    {
      id: 'sana', name: '紗奈', el: 'void', role: 'def', type: 'pie', spd: 96, crit: 5,
      need: { r: 2, b: 3 },
      techs: [
        T('clear', 2, [{ k: 'clear' }], '敵みんなの強化を消し、いちばん早く攻撃してくる敵を 1小節おくらせる'),
        T('guard', 1, [{ k: 'teamDef', pct: 15, beats: 4 }], '1小節のあいだ、全員の防御 +15%'),
        T('phys', 1, [{ k: 'power', mul: 1.25 }], 'この1回の威力 1.25倍'),
      ],
      skill: { name: 'サイレント・ヴェール', fx: [{ k: 'delay', m: 1, clear: true }], text: '敵みんなの攻撃を 1小節おくらせ、強化を消す' },
      traits: [
        { k: 'defPct', n: 15, text: '防御 +15%' },
        { k: 'chain', after: 'heal', pct: 20, text: '連携：ヒーラーの次にはじくと、攻撃 +20%' },
        { k: 'cloneDelay', uniq: true, text: '固有：分身が最初に当てた敵の攻撃を、1回おくらせる' },
      ],
    },
    {
      id: 'yuduki', name: '結月', el: 'tide', role: 'sht', type: 'pie', spd: 108, crit: 8,
      need: { r: 4, g: 2 },
      techs: [
        T('phys', 1, [{ k: 'power', mul: 1.35 }], 'この1回の威力 1.35倍'),
        T('combo', 2, [{ k: 'echo', mul: 0.4 }], 'この1回、敵に当たるたびに追撃（攻撃×0.4）'),
        T('heal', 2, [{ k: 'heal', pct: 8 }], '全員の HP を 8% 回復'),
      ],
      skill: { name: 'アイシクル・スタッカート', fx: [{ k: 'echo', mul: 0.8 }, { k: 'power', mul: 1.5 }], text: 'この1回の威力 1.5倍・敵に当たるたびに氷の追撃（攻撃×0.8）' },
      traits: [
        { k: 'lowHpAtk', pct: 25, text: 'みんなの HP が半分より少ないと、攻撃 +25%' },
        { k: 'crit', n: 10, text: '会心率 +10%' },
        { k: 'cloneAny', uniq: true, text: '固有：どの色の音符ブロックを壊しても、分身が生まれる' },
      ],
    },
    {
      id: 'rion', name: '莉音', el: 'terra', role: 'sup', type: 'ref', spd: 112, crit: 6,
      need: { r: 1, b: 1, g: 1 },
      techs: [
        T('buff', 1, [{ k: 'teamAtk', pct: 10, beats: 4 }], '1小節のあいだ、全員の攻撃 +10%'),
        T('phys', 1, [{ k: 'power', mul: 1.25 }], 'この1回の威力 1.25倍'),
        T('clear', 2, [{ k: 'clear' }], '敵みんなの強化を消し、いちばん早く攻撃してくる敵を 1小節おくらせる'),
      ],
      skill: { name: 'グルーヴ・アップ', fx: [{ k: 'notes', n: 3 }, { k: 'teamAtk', pct: 10, beats: 4 }], text: 'ノーツ +3・1小節のあいだ全員の攻撃 +10%' },
      traits: [
        { k: 'spdPct', n: 15, text: '速さ +15%（遠くまで飛ぶ）' },
        { k: 'chainNote', after: 'atk', n: 1, text: '連携：アタッカーの次にはじくと、ノーツ +1' },
        { k: 'cloneMore', uniq: true, text: '固有：1回はじくあいだに生まれる分身が、2体ふえる（8体まで）' },
      ],
    },
    // ★ 2026-12-17 ご指定：新キャラ 結月:Christmas（VOID・アタッカー・STACCATO）。必殺技はノーツ 6こ＝いちばん強い組
    {
      id: 'yuduki-xmas', name: '結月:Christmas', el: 'void', role: 'atk', type: 'ref', spd: 104, crit: 8,
      need: { r: 3, b: 2, g: 1 },
      techs: [
        T('phys', 1, [{ k: 'power', mul: 1.35 }], 'この1回の威力 1.35倍'),
        T('burst', 2, [{ k: 'blast', mul: 1.5, r: 80 }], '止まったところで爆発（まわりの敵に 攻撃×1.5）'),
        T('heal', 2, [{ k: 'heal', pct: 8 }], '全員の HP を 8% 回復'),
      ],
      skill: { name: 'ホワイト・ノクターン', fx: [{ k: 'power', mul: 2 }, { k: 'volley', n: 5, mul: 1 }], text: 'この1回の威力 2倍・雪の結晶を 5つ放つ（敵に 攻撃×1）' },
      traits: [
        { k: 'crit', n: 10, text: '会心率 +10%' },
        { k: 'chain', after: 'sht', pct: 20, text: '連携：シューターの次にはじくと、攻撃 +20%' },
        { k: 'cloneFull', uniq: true, text: '固有：分身の威力が、はじいた子と同じになる（ほかの子は 0.6倍）' },
      ],
    },
    // ★ 2026-12-21 新春の2人（1/1 0:00 から）
    {
      id: 'takina', name: 'たきな', el: 'tide', role: 'atk', type: 'pie', spd: 108, crit: 8,
      need: { r: 3, g: 2 },
      techs: [
        T('phys', 1, [{ k: 'power', mul: 1.35 }], 'この1回の威力 1.35倍'),
        T('combo', 2, [{ k: 'echo', mul: 0.4 }], 'この1回、敵に当たるたびに追撃（攻撃×0.4）'),
        T('buff', 2, [{ k: 'teamAtk', pct: 15, beats: 4 }], '1小節のあいだ、全員の攻撃 +15%'),
      ],
      skill: { name: 'スプラッシュ・アレグロ', fx: [{ k: 'power', mul: 2 }, { k: 'volley', n: 6, mul: 0.9 }], text: 'この1回の威力 2倍・追いかける水の音符を 6つ放つ（敵に 攻撃×0.9）' },
      traits: [
        { k: 'spdPct', n: 10, text: '速さ +10%（遠くまで飛ぶ）' },
        { k: 'chain', after: 'heal', pct: 20, text: '連携：ヒーラーの次にはじくと、攻撃 +20%' },
        { k: 'cloneHoming', uniq: true, text: '固有：分身が、近くの敵を追いかける' },
      ],
    },
    {
      id: 'chihiro', name: '千尋', el: 'terra', role: 'heal', type: 'ref', spd: 98, crit: 5,
      need: { b: 1, g: 3 },
      techs: [
        T('heal', 1, [{ k: 'heal', pct: 10 }], '全員の HP を 10% 回復'),
        T('guard', 2, [{ k: 'teamDef', pct: 20, beats: 4 }], '1小節のあいだ、全員の防御 +20%'),
        T('phys', 1, [{ k: 'power', mul: 1.25 }], 'この1回の威力 1.25倍'),
      ],
      skill: { name: 'ご来光のコラール', fx: [{ k: 'heal', pct: 22 }, { k: 'teamAtk', pct: 15, beats: 4 }], text: 'HP を 22% 回復し、1小節のあいだ全員の攻撃 +15%' },
      traits: [
        { k: 'regenTurn', pct: 3, text: '自分の番のはじめに、HP を 3% 回復' },
        { k: 'chain', after: 'atk', pct: 15, text: '連携：アタッカーの次にはじくと、攻撃 +15%' },
        { k: 'cloneCheer', uniq: true, text: '固有：ブロックから分身が生まれるたびに、1小節のあいだ全員の攻撃と防御 +5%（1回に2度まで）' },
      ],
    },
  ];
  MC.byId = (id) => MC.CHARS.find((c) => c.id === id) || null;
  // ★ 2026-12-21 スキルレベル（1〜5・core/level.js と同じ数）：技と必殺技の数字が上がる（威力・追撃・爆発・弾・回復・強化・結界）。
  //   文の数字も同じ式で書きかえる（「威力 1.35倍」「攻撃×0.4」「15%」）。速さ・回数・ノーツ・おくらせる長さは変わらない
  MC.SK = [1, 1.08, 1.16, 1.25, 1.35];
  const skCache = new Map();
  MC.skilled = function (id, sk) {
    const c = MC.byId(id), k = MC.SK[Math.max(1, Math.min(5, sk || 1)) - 1];
    if (!c || k === 1) return c;
    const key = id + k;
    if (skCache.has(key)) return skCache.get(key);
    const r2 = (n) => +n.toFixed(2), up = (n) => r2(1 + (n - 1) * k), pc = (n) => Math.round(n * k);
    const fx = (f) => ({ ...f, ...(f.k === 'power' ? { mul: up(f.mul) } : f.mul ? { mul: r2(f.mul * k) } : {}), ...(f.pct ? { pct: pc(f.pct) } : {}), ...(f.cut ? { cut: Math.min(75, pc(f.cut)) } : {}) });
    const tx = (s) => s.replace(/威力 ([\d.]+)( ?倍)/g, (_, n, u) => `威力 ${up(+n)}${u}`).replace(/攻撃×([\d.]+)/g, (_, n) => `攻撃×${r2(n * k)}`).replace(/(\d+)%/g, (_, n) => `${pc(+n)}%`);
    const o = { ...c, techs: c.techs.map((t) => ({ ...t, fx: t.fx.map(fx), text: tx(t.text) })), skill: { ...c.skill, fx: c.skill.fx.map(fx), text: tx(c.skill.text) } };
    skCache.set(key, o);
    return o;
  };
  /** 必殺技に要るノーツの数（全部） */
  MC.needTotal = (c) => MC.NOTE_ORDER.reduce((s, k) => s + (c.need[k] || 0), 0);
  /** 必要なノーツを並べた色の列（顔の下の表示の順） */
  MC.needList = (c) => MC.NOTE_ORDER.flatMap((k) => Array(c.need[k] || 0).fill(k));

  MC.ENEMY = {
    // ★ 12-15 ご指定「ザコ敵などの攻撃スパンはもっと早く」：cd は「はじく回数」（前は小節＝4回ぶん）。回数が早くなったぶん、1回の攻撃は弱め
    onpu: { name: 'ぷちノイズ', img: 'enemy/onpu', r: 24, size: 62, hp: 1, atk: 0.3, def: 1, cd: 3, hit: 'single' },
    bat: { name: 'コウモリノイズ', img: 'enemy/bat', r: 26, size: 70, hp: 0.9, atk: 0.45, def: 1, cd: 4, hit: 'single', rage: 15, note: '小節ごとに攻撃が上がる（解除で消せる）' },
    metro: { name: 'メトロノイズ', img: 'enemy/metro', r: 27, size: 68, hp: 1.5, atk: 0.32, def: 1.2, cd: 5, hit: 'all', note: '全員に攻撃する（ふつうの攻撃のおよそ 1.6倍）' },
    cymbal: { name: 'シンバルノイズ', img: 'enemy/cymbal', r: 28, size: 70, hp: 1.4, atk: 0.45, def: 3, cd: 5, hit: 'single', pieWeak: 2, note: 'かたい。LEGATO の子だと 2倍' },
    musicbox: { name: 'オルゴール・ノイズ', img: 'boss/musicbox', r: 70, size: 200, hp: 11, atk: 0.85, def: 1.5, cd: 5, hit: 'all', boss: true, angry: 0.5, summon: 3, note: 'HP が半分を切ると怒る（攻撃が強く・早くなる）・3小節ごとに仲間を呼ぶ' },
  };
  /** 敵の数字（ステージの Lv で上がる） */
  MC.enemyStats = function (kind, lv) {
    const E = MC.ENEMY[kind];
    const L = lv - 1;
    return {
      hp: Math.round(560 * E.hp * (1 + 0.22 * L)),    // ★ 12-15 はじく速さ・大きさを上げたので 420→560
      atk: Math.round(260 * E.atk * (1 + 0.18 * L)),   // ★ 12-15 HP をみんなで1つにした（合計が大きい）ので 150→260
      def: Math.round(30 * E.def * (1 + 0.12 * L)),
    };
  };

  // ブロックの文字：r 火・b 水・g 木・y 光・p 闇（小文字＝HP1・大文字＝HP2）。1行は7マス（x＝30＋列×50）
  MC.BLOCK_EL = { r: 'flare', b: 'tide', g: 'terra', y: 'nova', p: 'void' };
  MC.CHAPTERS = [
    // ★ 12-15 ご指定「星の数でごほうび」：章ごとに、星を集めると1回だけもらえる（rw の n＝その章の星の合計）
    { id: 1, name: 'はじまりの楽章', stages: ['1-1', '1-2', '1-3'], rw: [{ n: 5, items: { xeva: 1000 } }, { n: 9, items: { gem: 10 } }] },
    { id: 2, name: 'ふぞろいの楽章', stages: ['2-1', '2-2', '2-3', '2-4'], rw: [{ n: 6, items: { xeva: 1500 } }, { n: 12, items: { gem: 15 } }] },   // ★ 12-15 ご指定「クエストを少し増やして」
    { id: 3, name: '不協和の楽章', stages: ['3-1', '3-2', '3-3', '3-4'], rw: [{ n: 6, items: { xeva: 2000 } }, { n: 12, items: { gem: 20 } }] },      // ★ 12-15 ワープの輪・不協和音の壁
  ];
  /** ★ 12-15 ご指定：どのステージも、はじめてクリアしたとき 💎5 */
  MC.FIRST_GEM = 5;
  // ★ 12-16 ご指定「複数回プレイして得られる報酬は、経験値などこのゲームの中のものだけ」：ステージの xeva は はじめてのクリアの数だけ
  //   （2回目からは経験値だけ）。★ AUTO は、そのクエストを自分で AUTO_WINS 回勝つと使える
  MC.AUTO_WINS = 2;
  // ★ 12-15 ご指定「敵の属性は統一か2つくらいまで（編成しやすく）」：1ステージの敵（呼ばれるザコも）は1〜2属性。
  //   ★ 12-15 ご指定「敵が盤の下のほうにも出るように」：どのウェーブも1体は下のほう（y 400〜450）に置く（仲間のスタートは y 528）
  MC.STAGES = {
    '1-1': {
      name: 'はじまりの拍子', lv: 1, rec: 1, par: 4, exp: 120, xeva: 300, floor: 'pop',
      waves: [
        { enemies: [['onpu', 'terra', 100, 150], ['onpu', 'terra', 260, 400]], blocks: [[80, '.rgbyp.'], [240, 'r.g.b.y'], [300, '.y...g.'], [450, 'r.g.b.y']] },
      ],
    },
    '1-2': {
      name: 'ずれたテンポ', lv: 3, rec: 3, par: 7, exp: 200, xeva: 400, floor: 'pop',
      waves: [
        { enemies: [['onpu', 'tide', 80, 150], ['metro', 'tide', 280, 130], ['onpu', 'tide', 180, 420]], blocks: [[60, 'rgb.ypr'], [220, 'R.g.p.B'], [280, '..y.y..'], [400, 'g.b.y.p']] },
        { enemies: [['bat', 'void', 100, 420], ['bat', 'void', 260, 220]], blocks: [[140, 'p.Y.P.y'], [300, 'p.y.p.y']] },
      ],
    },
    '1-3': {
      name: 'ゆがんだ前奏曲', lv: 5, rec: 5, par: 10, exp: 320, xeva: 600, floor: 'pop',
      waves: [
        { enemies: [['bat', 'terra', 100, 130], ['cymbal', 'flare', 260, 410]], blocks: [[70, 'p.R.B.y'], [230, 'gGr.bBy'], [350, 'y.g.p.r']] },
        { boss: true, floor: 'boss', enemies: [['musicbox', 'flare', 180, 150], ['onpu', 'terra', 50, 260], ['onpu', 'flare', 310, 420]], blocks: [[330, '.rbgyp.'], [470, 'p.r.b.g']] },
      ],
    },
    // ── 第2章（12-15）：かたい敵と全体攻撃がふえる。ボスは VOID のオルゴール。敵の Lv は推奨より1つ上（少し手ごたえ） ──
    '2-1': {
      name: 'ふぞろいの和音', lv: 8, rec: 7, par: 8, exp: 420, xeva: 700, floor: 'pop',
      waves: [
        { enemies: [['onpu', 'terra', 70, 150], ['metro', 'nova', 180, 110], ['onpu', 'terra', 290, 400]], blocks: [[60, 'r.g.b.y'], [230, '.RgB.y.'], [290, 'p.....p'], [440, 'r.g.b.y']] },
        { enemies: [['cymbal', 'nova', 110, 420], ['bat', 'terra', 260, 200]], blocks: [[120, 'bB.p.Rr'], [300, 'b.p.r.b']] },
      ],
    },
    '2-2': {
      name: 'こわれたリズム', lv: 10, rec: 9, par: 9, exp: 520, xeva: 800, floor: 'pop',
      waves: [
        { enemies: [['bat', 'void', 80, 130], ['metro', 'nova', 180, 100], ['bat', 'void', 280, 410]], blocks: [[60, 'pPy.Yyp'], [220, 'g.r.b.g'], [340, 'g.r.b.p']] },
        { enemies: [['cymbal', 'void', 90, 250], ['onpu', 'nova', 180, 440], ['cymbal', 'nova', 270, 250]], blocks: [[110, 'R.P.B.G'], [190, '.y.r.y.'], [310, 'g.y.r.p']] },
      ],
    },
    '2-3': {
      name: 'ひびわれた間奏', lv: 12, rec: 11, par: 12, exp: 640, xeva: 900, floor: 'pop',
      waves: [
        { enemies: [['onpu', 'tide', 70, 140], ['onpu', 'flare', 180, 120], ['onpu', 'tide', 290, 420]], blocks: [[60, 'rgbypgr'], [240, 'R.G.B.Y'], [360, 'p.r.g.b']] },
        { enemies: [['metro', 'flare', 110, 420], ['metro', 'tide', 250, 180]], blocks: [[110, 'p.Y.P.y'], [240, 'g.b.p.y'], [340, '..g.b..']] },
        { enemies: [['bat', 'flare', 80, 200], ['cymbal', 'tide', 180, 330], ['bat', 'tide', 260, 450]], blocks: [[100, 'G.R.B.P'], [300, 'r.b.p.y'], [420, 'y.....y']], call: { every: 2, max: 4, list: [['onpu', 'flare'], ['onpu', 'tide']] } },
      ],
    },
    '2-4': {
      name: 'くずれた終楽章', lv: 14, rec: 13, par: 13, exp: 800, xeva: 1200, floor: 'pop',
      waves: [
        { enemies: [['cymbal', 'terra', 90, 140], ['metro', 'void', 180, 140], ['cymbal', 'terra', 270, 420]], blocks: [[60, 'yY.r.Bb'], [240, 'g.P.G.p'], [360, 'b.g.p.y']] },
        { boss: true, floor: 'boss', enemies: [['musicbox', 'void', 180, 150], ['bat', 'terra', 50, 270], ['bat', 'void', 310, 420]], blocks: [[330, '.pYrBg.'], [470, 'b.g.p.y']] },
      ],
    },
    // ── 第3章（12-15）：ワープの輪（warps＝[x1,y1,x2,y2] の対）・不協和音の壁（walls＝線 [x1,y1,x2,y2]・当たると HP が少し減る）・途中で出てくるザコ（call） ──
    '3-1': {
      name: 'ゆらぐ輪舞', lv: 16, rec: 15, par: 9, exp: 900, xeva: 1300, floor: 'pop',
      waves: [
        { enemies: [['onpu', 'terra', 80, 130], ['metro', 'tide', 260, 430]], blocks: [[110, 'p.r.g.b'], [230, 'r.G.b.y'], [330, '.p...g.']], warps: [[40, 420, 300, 230]] },
        { enemies: [['bat', 'tide', 90, 220], ['bat', 'terra', 250, 400], ['onpu', 'tide', 180, 110]], blocks: [[160, 'y.R.B.p'], [300, 'p.y.r.b']], warps: [[60, 120, 300, 440], [300, 120, 60, 440]], call: { every: 2, max: 4, list: [['onpu', 'terra'], ['onpu', 'tide']] } },
      ],
    },
    '3-2': {
      name: 'きしむ和声', lv: 18, rec: 17, par: 10, exp: 1000, xeva: 1400, floor: 'pop',
      waves: [
        { enemies: [['cymbal', 'void', 90, 120], ['onpu', 'flare', 180, 450], ['cymbal', 'flare', 270, 120]], blocks: [[180, 'g.b.r.y'], [300, 'g.B.R.y']], walls: [[40, 380, 140, 380], [220, 380, 320, 380]] },
        { enemies: [['metro', 'flare', 110, 170], ['bat', 'void', 270, 430]], blocks: [[90, 'R.y.p.G'], [300, 'y.p.g.r']], walls: [[180, 140, 180, 260], [30, 260, 110, 260]] },
      ],
    },
    '3-3': {
      name: 'ねじれた変奏', lv: 20, rec: 19, par: 13, exp: 1150, xeva: 1500, floor: 'pop',
      waves: [
        { enemies: [['bat', 'nova', 70, 140], ['cymbal', 'tide', 180, 110], ['bat', 'nova', 280, 430]], blocks: [[240, 'yP.r.Gb'], [360, 'g.b.y.p']], walls: [[120, 330, 240, 330]], warps: [[40, 470, 320, 200]] },
        { enemies: [['metro', 'tide', 100, 420], ['metro', 'nova', 260, 190]], blocks: [[110, 'B.r.g.Y'], [290, 'y.b.r.g']], walls: [[30, 210, 130, 210], [230, 320, 330, 320]], call: { every: 2, max: 4, list: [['onpu', 'nova'], ['bat', 'tide']] } },
        { enemies: [['cymbal', 'nova', 110, 440], ['bat', 'tide', 180, 120], ['cymbal', 'tide', 270, 330]], blocks: [[290, 'p.r.p.r'], [420, 'p.....r']], warps: [[60, 110, 300, 450]], walls: [[150, 250, 210, 190]] },
      ],
    },
    '3-4': {
      name: '不協和の大楽章', lv: 22, rec: 21, par: 14, exp: 1350, xeva: 2000, floor: 'pop',
      waves: [
        { enemies: [['bat', 'flare', 80, 140], ['metro', 'tide', 180, 450], ['bat', 'flare', 280, 140]], blocks: [[220, 'g.b.p.r'], [340, 'R.g.B.p']], walls: [[40, 420, 120, 420], [240, 420, 320, 420]] },
        { boss: true, floor: 'boss', enemies: [['musicbox', 'tide', 180, 150], ['cymbal', 'flare', 60, 300], ['cymbal', 'tide', 300, 300]], blocks: [[240, 'b.p.g.r'], [360, '.gR.Bp.']], warps: [[40, 440, 320, 440]], walls: [[130, 290, 230, 290]] },
      ],
    },
  };
  /* ★ 2026-12-15 II の月替わりのイベント「Starlit Christmas」の聖夜ステージ（イベントのあいだだけ・X2.event.info().id が ev のとき）
     ・はじめてのクリアと ★3 で、ポータルのイベントのコイン（X2.event.mark）・ふつうのごほうび（XEVA・はじめての 💎）もある
     ・前のステージのクリアは要らない（X-2 は X-1 のクリアのあと）。星のごほうび（rw）は無し */
  MC.EVENT_CH = { ev: 'xmas26', id: 'X', name: '聖夜の楽章', sub: 'Starlit Christmas', stages: ['X-1', 'X-2'] };
  Object.assign(MC.STAGES, {
    'X-1': {
      name: '聖夜のセレナーデ', lv: 6, rec: 5, par: 8, exp: 360, xeva: 800, floor: 'xmas', event: 'xmas26',
      waves: [
        { enemies: [['onpu', 'flare', 80, 150], ['onpu', 'nova', 180, 110], ['onpu', 'flare', 280, 420]], blocks: [[70, 'y.r.g.y'], [240, '.R.Y.G.'], [300, 'r.....g'], [440, 'g.y.r.g']] },
        { enemies: [['bat', 'nova', 100, 200], ['metro', 'flare', 260, 430]], blocks: [[130, 'Yy.r.Rr'], [250, 'y.r.g.y'], [340, '..g.g..']] },
      ],
    },
    'X-2': {
      name: '星降る夜想曲', lv: 14, rec: 13, par: 12, exp: 820, xeva: 1500, floor: 'xmas', event: 'xmas26',
      waves: [
        { enemies: [['cymbal', 'nova', 90, 140], ['onpu', 'flare', 180, 430], ['cymbal', 'flare', 270, 140]], blocks: [[60, 'y.G.R.y'], [180, 'g.r.y.g'], [300, 'g.y.r.y']] },
        { enemies: [['bat', 'flare', 80, 160], ['metro', 'nova', 180, 250], ['bat', 'nova', 280, 430]], blocks: [[110, 'R.y.Y.G'], [300, 'g.r.y.g']], call: { every: 2, max: 4, list: [['onpu', 'nova'], ['onpu', 'flare']] } },
        { boss: true, floor: 'xmas', enemies: [['musicbox', 'nova', 180, 150], ['onpu', 'flare', 50, 270], ['onpu', 'nova', 310, 420]], blocks: [[330, '.yRgYr.'], [470, 'y.r.g.y']] },
      ],
    },
  });
  /** いまイベントの聖夜ステージを遊べるか（ポータルのイベントが開いているあいだ） */
  MC.eventOn = () => { try { const i = window.X2 && X2.event && X2.event.info(); return !!(i && i.id === MC.EVENT_CH.ev); } catch (e) { return false; } };
  MC.stageList = () => MC.CHAPTERS.flatMap((c) => c.stages);
  /** そのステージの並び（イベントのステージはイベントの章の中で） */
  MC.listOf = (id) => (MC.EVENT_CH.stages.includes(id) ? MC.EVENT_CH.stages : MC.stageList());

  // ── 育成 ──
  MC.expNeed = (lv) => 60 + 40 * lv;   // lv → lv+1
  const lerp = (a, t) => a[0] + (a[1] - a[0]) * t;
  const traitSum = (c, k) => c.traits.filter((t) => t.k === k).reduce((s, t) => s + (t.n || 0), 0);
  /** キャラの数字。awk＝凸（0〜3）＝ステータス +10%/凸 */
  MC.stats = function (id, lv, awk) {
    const c = MC.byId(id);
    const R = MC.ROLE[c.role];
    const t = (Math.max(1, Math.min(MC.LV_MAX, lv)) - 1) / (MC.LV_MAX - 1);
    const k = 1 + 0.1 * Math.max(0, Math.min(3, awk || 0));
    return {
      hp: Math.round(lerp(R.hp, t) * k * (1 + traitSum(c, 'hpPct') / 100)),
      atk: Math.round(lerp(R.atk, t) * k * (1 + traitSum(c, 'atkPct') / 100)),
      def: Math.round(lerp(R.def, t) * k * (1 + traitSum(c, 'defPct') / 100)),
      spd: Math.round(c.spd * (1 + traitSum(c, 'spdPct') / 100)),
      crit: c.crit + traitSum(c, 'crit'),
    };
  };
  /** 総合力（編成画面の数字） */
  MC.powerOf = (s) => Math.round(s.hp / 6 + s.atk * 1.8 + s.def * 1.4 + s.spd * 2 + s.crit * 10);
})(window.MC);
