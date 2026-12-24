// MagiCadenza — 戦いのしくみ（物理・拍と小節・技とノーツ・必殺技・敵の番）
// 画面（DOM）は hud.js・盤の絵は draw.js。ここは数字と流れだけ。
//   1回はじく＝1拍。4拍＝1小節。小節の終わりに敵の番（攻撃の予告 cd が 0 になった敵が攻撃）
//   ★ 12-15 ご指定：敵の予告は「あと○回」（はじく回数）で見せる（B.beatsLeft）
//   技：はじく前に1つ選ぶ（色つき3つ＋白い「攻撃」）。色つきは使うとその色のノーツが全員に1つ入り、その子の番を ct 回休む
//   必殺技：その子の必要なノーツ（赤・青・緑）がそろうと選べる。使うとノーツは 0 にもどる
//   ブロックはノーツにならない：壊すたびに、その1回の威力 +5%（有利な属性のブロックは +8%・最大 +40%）。仲間にふれる（ハーモニー）と +10%
//   ★ 12-15 ご指定：HP はみんなで1つ（st.hp）。敵の攻撃は、当たった子の防御でへらしてから共有の HP から引く（全体攻撃は全員ぶん）
//   ★ 12-15 ご指定：役わり5つ（アタッカー・ディフェンダー・サポーター・ヒーラー・シューター）にそれぞれの力（MC.ROLE の pass）
//   ★ 12-15 ギミック：ワープの輪（warps）・不協和音の壁（walls）／途中で出てくるザコ（call）
//   ★ 12-16 ご指定「ショットした味方が増殖する」＝カノン（輪唱）：はじいた子が、自分と同じ属性の音符ブロックを壊すと
//     分身（st.clones）が生まれ、ななめに飛んでいく（威力 0.6倍・1回はじくあいだに CLONE_MAX 体まで）。
//   ★ 12-17 ご指定：ブロック1つで分身2体（CLONE_PER）・6体まで／壊れたブロックは RESPAWN 拍のあと、もとの所にもどる
//     分身は敵・ブロックに当たり、止まると消える。ひとりひとりの「固有の力」（traits の clone…）が分身を変える
(function (MC) {
  'use strict';
  const B = MC.Battle = {};
  const R_ALLY = 23;        // ★ 12-15 ご指定「はじくキャラをもう少し大きく」20→23
  const R_BLOCK = 19;
  const R_WARP = 22;
  const DEC = 430;          // 減速（u/s²）★ 12-17 ご指定「減速率を下げてもう少し動けるように」560→430
  const V_BASE = 1200;      // はじく速さ（速さ 100・いっぱいに引いたとき）1000→1200
  const STEP = 1 / 120;     // 物理の1歩（秒）
  const WALL_HURT = 0.03;
  const CLONE_MAX = 6;      // ★ 12-17 1回はじくあいだに生まれる分身の数（莉音は +2）12-16 は 2
  const CLONE_PER = 2;      // ★ 12-17 ブロック1つで生まれる分身の数
  const RESPAWN = 4;        // ★ 12-17 壊れたブロックがもどるまでの拍（はじく回数）
  const CLONE_MUL = 0.6;    // 分身の威力   // 不協和音の壁：当たるたびに HP の 3%（1回はじくあいだに3度まで）

  let st = null;
  B.state = () => st;

  // ── 時間（一時停止でとまる・待つのは戦いの時間） ──
  let waits = [];
  const wait = (ms) => new Promise((res) => { if (!st) return res(); waits.push({ at: st.gt + ms, res }); });

  const rnd = (a, b) => a + Math.random() * (b - a);
  // ★ 12-16 ご指定「同じクエストで敵の配置が変わらないように」：途中で出てくるザコ（種類・属性・場所）は、
  //   ステージごとに決まった順番で出す（種＝ステージの名前）。会心・ダメージのふれ幅・ねらう子は今までどおり
  function seeded(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const role = (a) => a.c.role;

  // ── はじめる ──
  B.start = function (stageId, partyIds, hooks) {
    const S = MC.STAGES[stageId];
    waits = [];
    const allies = partyIds.map((id, i) => {
      const s = MC.statsOf(id);
      return { id, i, c: MC.skilled(id, MC.sk(id)), s, x: 0, y: 0, r: R_ALLY, alive: true, cds: [0, 0, 0], hurtT: 0, healT: 0 };
    });
    const maxHp = allies.reduce((t, a) => t + a.s.hp, 0);
    st = {
      stageId, S, hooks: hooks || {},
      gt: 0, paused: false, speed: 1,
      waveIdx: -1, wave: null, floor: S.floor,
      allies,
      pool: { r: 0, b: 0, g: 0 },   // ★ 12-16 ノーツはみんなで1つの入れ物
      hp: maxHp, maxHp, hurtT: 0, healT: 0,
      turn: 0,            // 次にはじく子（allies の番号から数える）
      cur: null,
      beat: 0,            // ここまでの拍（はじいた回数）
      measure: 1,
      sel: null,          // 選んでいる技：0〜2（色つき）・'atk'（白い攻撃）・'ult'（必殺技）
      teamAtk: [], teamDef: [], barrier: null, guards: 0,
      enemies: [], blocks: [], warps: [], walls: [], clones: [],
      mover: null, prevRole: null,
      pend: 0,            // まだ終わっていない追撃の数（★ 追撃で最後の敵を倒したのを見のがさない）
      phase: 'intro',
      fx: { parts: [], floats: [], rings: [], projs: [], shake: 0 },
      stopT: 0,           // 当たった瞬間に止まる時間（ms・ヒットストップ）
      aim: null,
      // ★ 12-16 ご指定「AUTO は2回自分で勝ったら開放」：そのクエストを AUTO なしで2回勝つまでは手動だけ
      auto: !!MC.Save.get().auto && MC.Save.autoOk(stageId),
      usedAuto: false,    // 1回でも AUTO にしたか（自分で勝った回数に数えない）
      srnd: seeded('cadenza:' + stageId),
      log: { dmg: {}, minHp: 1 },
      result: null,
    };
    if (st.auto) st.usedAuto = true;
    // はじめの立ち位置
    const xs = { 1: [180], 2: [130, 230], 3: [90, 180, 270], 4: [66, 142, 218, 294] }[allies.length];
    allies.forEach((a, i) => { a.x = xs[i]; a.y = 528; });
    // 1番の子の特性（全員の防御・攻撃）
    const first = allies[0];
    first.c.traits.filter((t) => t.k === 'firstTeamDef').forEach((t) => st.teamDef.push({ pct: t.pct, until: Infinity, src: 'first' }));
    first.c.traits.filter((t) => t.k === 'firstTeamAtk').forEach((t) => st.teamAtk.push({ pct: t.pct, until: Infinity, src: 'first' }));
    // はじめからノーツ（特性）
    allies.forEach((a) => a.c.traits.filter((t) => t.k === 'startNotes').forEach((t) => fillNotes(a, t.n)));   // ★ 12-16 入れ物へ
    run();
    return st;
  };
  B.stop = function () { waits.forEach((w) => w.res()); waits = []; st = null; };

  const ui = (name, ...a) => { const f = st && st.hooks[name]; if (f) { try { f(...a); } catch (e) { console.warn('cadenza ui', name, e); } } };

  async function run() {
    await nextWave();
    beginTurn();
  }

  // ── ウェーブ ──
  async function nextWave() {
    st.waveIdx++;
    const W = st.S.waves[st.waveIdx];
    st.wave = W;
    st.floor = W.floor || st.S.floor;
    st.measInWave = 0;
    const lv = st.S.lv;
    // ★ 12-15 ご指摘「次の WAVE に移ったとき音符が残る」：前のウェーブのブロック・輪・壁は消す（ぱっとはじける）
    st.blocks.forEach((b) => { if (b.alive) { b.alive = false; shards(b.x, b.y, MC.EL[b.el].col); } });
    st.blocks = [];
    st.warps = (W.warps || []).map(([x1, y1, x2, y2], i) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, hue: i }));
    st.walls = (W.walls || []).map(([x1, y1, x2, y2]) => ({ x1, y1, x2, y2 }));
    // 2つめからのウェーブの敵は、攻撃までが1小節みじかい（待ちかまえていた）
    W.enemies.forEach(([kind, el, x, y], i) => { const e = spawnEnemy(kind, el, x, y, lv); e.cd += i % 2; if (st.waveIdx > 0) e.cd = Math.max(2, e.cd - 1); clearSpot(e); });   // ★ 12-15 はじめの攻撃を1回ずつずらす
    (W.blocks || []).forEach(([y, row]) => {
      [...row].forEach((ch, col) => {
        if (ch === '.' || ch === ' ') return;
        const el = MC.BLOCK_EL[ch.toLowerCase()];
        if (!el) return;
        const x = 30 + col * 50;
        // 仲間が立っている所には置かない（2つめからのウェーブは、前に止まった所から始まる）
        if (st.allies.some((a) => Math.hypot(a.x - x, a.y - y) < a.r + R_BLOCK + 4)) return;
        const hp = ch === ch.toUpperCase() ? 2 : 1;
        st.blocks.push({ x, y, r: R_BLOCK, el, hp, maxHp: hp, alive: true, pop: 0, born: st.gt });
      });
    });
    // 仲間が敵やブロックに重なっていたらどかす
    st.allies.forEach(unstick);
    st.phase = 'intro';
    const total = st.S.waves.length;
    ui('banner', W.boss ? 'BOSS' : (total > 1 ? `WAVE ${st.waveIdx + 1}/${total}` : 'START'), W.boss ? 'boss' : '');
    if (!st.sim) MC.BGM.wave(W.boss ? 'boss' : 'battle');   // ★ 12-15 BGM：ボスはボスの曲・ウェーブが変わると曲の頭から
    ui('refresh');
    await wait(W.boss ? 1500 : 1000);
  }
  function spawnEnemy(kind, el, x, y, lv) {
    const E = MC.ENEMY[kind];
    const s = MC.enemyStats(kind, lv);
    const e = { kind, E, el, x, y, r: E.r, hp: s.hp, maxHp: s.hp, atk: s.atk, def: s.def, cd: E.cd, cdMax: E.cd, rage: 0, angry: false, alive: true, dying: 0, flash: 0, lunge: 0, born: st.gt, summonN: 0 };
    st.enemies.push(e);
    return e;
  }
  /** 敵が仲間に重ならないよう、少しずらす（2つめからのウェーブ・途中で出てくるザコ） */
  function clearSpot(e) {
    for (let k = 0; k < 12; k++) {
      const hit = st.allies.find((a) => dist(a, e) < a.r + e.r + 8);
      if (!hit) return;
      const ang = Math.atan2(e.y - hit.y, e.x - hit.x) || -Math.PI / 2;
      e.x = clamp(e.x + Math.cos(ang) * 20, e.r, MC.W - e.r);
      e.y = clamp(e.y + Math.sin(ang) * 20 - 6, e.r + 30, MC.H - 120);
    }
  }

  // ── 番 ──
  function aliveAllies() { return st.allies.filter((a) => a.alive); }
  function beginTurn() {
    if (!st || st.phase === 'end') return;
    if (st.hp <= 0) return lose();
    // ★ 念のため：敵が1体もいない（追撃などで倒しきった）なら、先にウェーブを進める
    if (!st.enemies.some((e) => e.alive)) { st.phase = 'busy'; afterBeat(true); return; }
    const a = st.allies[st.turn % st.allies.length];
    st.turn = st.allies.indexOf(a);
    st.cur = a;
    // 自分の番：技の待ちが1つ減る
    a.cds = a.cds.map((n) => Math.max(0, n - 1));
    st.sel = null;      // ★ 技は毎回かならず選んでからはじく（ご指定）
    // 自分の番のはじめ：特性の回復・ディフェンダーの盾
    a.c.traits.filter((t) => t.k === 'regenTurn').forEach((t) => healAll(t.pct, true));
    if (role(a) === 'def' && st.guards < 3) { st.guards++; ui('float', a.x, a.y - 44, `盾 +1（${st.guards}枚）`, '#ffd76b'); }
    respawnBlocks();
    st.phase = 'aim';
    ui('refresh');
    ui('turn', a);
    if (st.auto) autoPlay();
  }
  /** ★ 12-17 壊れてから RESPAWN 拍たったブロックを、もとの所にもどす（仲間・敵が上にいるあいだは待つ） */
  function respawnBlocks() {
    let n = 0;
    for (const b of st.blocks) {
      if (b.alive || b.back == null || st.beat < b.back) continue;
      if (st.allies.some((o) => o.alive && dist(o, b) < o.r + b.r + 2) || st.enemies.some((e) => e.alive && dist(e, b) < e.r + b.r)) continue;
      b.alive = true; b.hp = b.maxHp; b.back = null; b.born = st.gt; b.pop = 1; n++;
      st.fx.rings.push({ x: b.x, y: b.y, r: 4, max: 30, life: 0.4, col: MC.EL[b.el].col, thin: true });
    }
    if (n && !st.sim) MC.Sound.block();
  }
  B.measureBeat = () => (st ? st.beat % MC.BEATS : 0);   // 0＝小節の1拍目
  /** ★ 12-15 その敵の攻撃まで、あと何回はじくか（1＝この1回のあとに攻撃） */
  B.beatsLeft = (e) => (st ? Math.max(1, e.cd) : 0);   // ★ 12-15 敵の cd は「はじく回数」

  // ── ノーツ ──
  const NK = MC.NOTE_ORDER;
  /** a の必殺技に使える、入れ物のノーツの数（必要な数まで） */
  B.noteCount = (a) => NK.reduce((s, k) => s + Math.min(st.pool[k], a.c.need[k] || 0), 0);
  /** 必殺技を使える？（入れ物に、その子の必要なノーツがそろっている） */
  B.ultReady = (a) => !!a && !!st && a.alive && NK.every((k) => st.pool[k] >= (a.c.need[k] || 0));
  B.pool = () => (st ? st.pool : null);
  B.skillReady = B.ultReady;
  /** 色つきの技 i を使える？ */
  B.techReady = (a, i) => !!a && !!a.c.techs[i] && a.cds[i] === 0;
  /** 色 k のノーツを入れ物に n こ（POOL_MAX まで）→ 入った数 */
  function giveNotes(k, n, from) {
    const add = Math.max(0, Math.min(n, MC.POOL_MAX - st.pool[k]));
    st.pool[k] += add;
    if (from) ui('float', from.x + 18, from.y - 46, `♪${MC.NOTE[k].ja}${add ? ` +${add}` : '（満タン）'}`, MC.NOTE[k].col);
    if (add) { MC.Sound.note(7, true); ui('notes', k); }
    return add;
  }
  /** 入れ物に n こ。a を渡すと a に足りない色から、渡さないと みんなに足りない色から → 入った数 */
  function fillNotes(a, n) {
    let left = n;
    const short = (k) => (a ? (a.c.need[k] || 0) - st.pool[k] : lack(k));
    while (left > 0) {
      const ks = NK.filter((k) => st.pool[k] < MC.POOL_MAX);
      if (!ks.length) break;
      const k = ks.sort((x, y) => short(y) - short(x))[0];
      st.pool[k]++; left--;
    }
    return n - left;
  }
  /** みんな（生きている子）の必殺技に、入れ物の色 k が足りない数の合計 */
  function lack(k) { return st.allies.reduce((s, o) => s + (o.alive ? Math.max(0, (o.c.need[k] || 0) - st.pool[k]) : 0), 0); }
  /** 番のはじめに選んでおく技：使える色つきのうち、みんなが足りない色のもの（なければ白い攻撃） */
  function defaultSel(a) {
    let best = 'atk', bv = -1;
    a.c.techs.forEach((t, i) => {
      if (!B.techReady(a, i)) return;
      const v = lack(MC.TECH[t.t].note);
      if (v > bv) { bv = v; best = i; }
    });
    return best;
  }
  /** 技を選ぶ（はじく前だけ）。k＝0〜2・'atk'・'ult'。★ 12-15 選んでいる技をもう一度押すと選びなおせる（はずす） */
  B.select = function (k) {
    if (!st || st.phase !== 'aim' || !st.cur) return false;
    const a = st.cur;
    if (k === 'ult') { if (!B.ultReady(a)) return false; st.sel = st.sel === 'ult' ? null : 'ult'; }
    else if (k === 'atk') st.sel = st.sel === 'atk' ? null : 'atk';
    else { const i = Number(k); if (!B.techReady(a, i)) return false; st.sel = st.sel === i ? null : i; }
    MC.Sound.tap();
    ui('refresh');
    return true;
  };
  B.setAuto = function (on) {
    if (!st) return;
    if (on && !MC.Save.autoOk(st.stageId)) {
      const n = MC.AUTO_WINS - MC.Save.wins(st.stageId);
      if (MC.UI && MC.UI.toast) MC.UI.toast(`このクエストを自分で${MC.AUTO_WINS}回勝つと AUTO が使えます（あと${n}回）`);
      return;
    }
    st.auto = !!on;
    if (st.auto) st.usedAuto = true;
    MC.Save.get().auto = st.auto; MC.Save.write();
    if (st.auto && st.phase === 'aim') autoPlay();
    ui('refresh');
  };
  B.pause = (on) => { if (st) st.paused = !!on; };

  /** HP を回復（最大 HP の pct%）。ヒーラーの回復は 1.3倍（m.healMul） */
  function healAll(pct, quiet, mul) {
    if (!st || st.hp >= st.maxHp) return 0;
    const n = Math.round(st.maxHp * pct / 100 * (mul || 1));
    const before = st.hp;
    st.hp = Math.min(st.maxHp, st.hp + n);
    st.healT = 1;
    st.allies.forEach((a) => { a.healT = 1; });
    if (!quiet) MC.Sound.heal();
    ui('heal', pct, st.hp - before);
    return st.hp - before;
  }
  const activeSum = (list) => Math.min(60, list.filter((b) => b.until > st.beat).reduce((s, b) => s + b.pct, 0));
  /** ★ 12-15 いま効いている強化（画面の札に出す）：[{ k, pct, left }] left＝あと何回（Infinity＝ずっと） */
  B.buffs = function () {
    if (!st) return [];
    const out = [];
    const sum = (list, k) => {
      const on = list.filter((b) => b.until > st.beat);
      if (!on.length) return;
      const left = Math.min(...on.map((b) => b.until - st.beat));
      out.push({ k, pct: activeSum(list), left });
    };
    sum(st.teamAtk, 'atk');
    sum(st.teamDef, 'def');
    if (st.barrier && st.barrier.n > 0) out.push({ k: 'barrier', n: st.barrier.n, cut: st.barrier.cut });
    if (st.guards > 0) out.push({ k: 'guard', n: st.guards });
    if (st.hp < st.maxHp / 2 && st.allies.some((a) => a.c.traits.some((t) => t.k === 'lowHpAtk'))) out.push({ k: 'lowhp' });
    return out;
  };

  // ── はじく ──
  B.aimStart = function () { if (st && st.phase === 'aim' && st.sel != null) st.aim = { dx: 0, dy: -1, p: 0, cancel: true }; };
  B.aimMove = function (dx, dy, p, cancel) { if (st && st.aim) st.aim = { dx, dy, p, cancel: !!cancel }; };
  B.aimEnd = function (launch) {
    if (!st || !st.aim) return false;
    const a = st.aim;
    st.aim = null;
    if (launch && !a.cancel && st.phase === 'aim' && a.p > 0.12) { B.launch(a.dx, a.dy, a.p); return true; }
    return false;
  };
  B.launch = async function (dx, dy, p) {
    if (!st || st.phase !== 'aim' || st.sel == null) return;
    const a = st.cur;
    st.phase = 'move';
    const m = { a, vx: 0, vy: 0, t: 0, hitN: 0, hits: 0, hitPop: 0, squash: 0, bounces: 0, clones: 0, delayed: false, pierce: a.c.type === 'pie', mul: 1, spd: 1, echo: 0, blast: null, chainPct: 0, combo: 0, roleUp: 0, healN: 0, shotT: 0, warpLock: null, wallLast: 0, inside: new Set(), touched: new Set(), skill: false, tech: null };
    // 連携
    a.c.traits.forEach((t) => {
      if (t.k === 'chain' && st.prevRole === t.after) { m.chainPct += t.pct; ui('float', a.x, a.y - 40, `連携 +${t.pct}%`, '#7ff3ff'); }
      if (t.k === 'chainNote' && st.prevRole === t.after && fillNotes(a, t.n)) { ui('float', a.x, a.y - 40, `連携 ノーツ+${t.n}`, '#ffe066'); ui('notes'); }
    });
    const sel = st.sel;
    st.sel = null;
    if (sel === 'ult' && B.ultReady(a)) {
      // 必殺技：その子の必要なぶんを入れ物から使う（★ 12-16 ノーツはみんなで1つ）
      NK.forEach((k) => { st.pool[k] = Math.max(0, st.pool[k] - (a.c.need[k] || 0)); });
      m.skill = true;
      MC.Sound.skill();
      ui('skill', a);
      for (const f of a.c.skill.fx) applySkill(a, f, m);
      ui('refresh');
      await wait(650);
      if (!st) return;
    } else if (typeof sel === 'number' && B.techReady(a, sel)) {
      // 色つきの技：その色のノーツを全員に・その子の番を ct 回休む
      const T = a.c.techs[sel], K = MC.TECH[T.t];
      a.cds[sel] = T.ct + 1;
      m.tech = T;
      MC.Sound.cmd();
      ui('float', a.x, a.y - 44, K.ja, MC.NOTE[K.note].col, 'tech');   // ★ 12-15 ご指定「技を打つときに少し大きく」
      for (const f of T.fx) applySkill(a, f, m);
      giveNotes(K.note, MC.NOTE_GAIN, a);
    }
    const sp = V_BASE * (a.s.spd / 100) * m.spd * (0.25 + 0.75 * clamp(p, 0, 1));
    const L = Math.hypot(dx, dy) || 1;
    m.vx = dx / L * sp; m.vy = dy / L * sp;
    st.mover = m;
    if (has(a, 'cloneStart')) spawnClone(m, a.x, a.y, 0.55);   // ★ 12-16 美月:Christmas の固有の力
    MC.Sound.flick();
    ui('refresh');
  };
  function applySkill(a, f, m) {
    const hm = role(a) === 'heal' ? 1.3 : 1;   // ヒーラーの回復は 1.3倍
    switch (f.k) {
      case 'power': m.mul *= f.mul; if (f.spd) m.spd *= f.spd; break;
      case 'pierce': m.pierce = true; break;
      case 'echo': m.echo = f.mul; break;
      case 'blast': m.blast = f; break;
      case 'heal': healAll(f.pct, false, hm); break;
      case 'teamAtk': st.teamAtk.push({ pct: f.pct, until: st.beat + f.beats }); ui('float', a.x, a.y - 50, `攻撃 +${f.pct}%`, '#ff9a6b'); break;
      case 'teamDef': st.teamDef.push({ pct: f.pct, until: st.beat + f.beats }); ui('float', a.x, a.y - 66, `防御 +${f.pct}%`, '#8fd0ff'); break;
      case 'barrier': st.barrier = { n: f.n, cut: f.cut }; ui('float', a.x, a.y - 50, `結界 ×${f.n}`, '#ffd76b'); break;
      case 'volley': {
        const targets = st.enemies.filter((e) => e.alive);
        for (let i = 0; i < f.n && targets.length; i++) {
          const e = targets[Math.floor(Math.random() * targets.length)];
          st.fx.projs.push({ x: a.x, y: a.y, sx: a.x, sy: a.y, e, a, mul: f.mul, t: 0, dur: 0.45 + i * 0.12, el: a.c.el });
        }
        break;
      }
      case 'delay': st.enemies.forEach((e) => { if (e.alive) { e.cd += f.m * MC.BEATS; if (f.clear) e.rage = 0; } }); ui('float', 180, 60, '敵の攻撃をおくらせた', '#d6b8ff'); break;
      case 'clear': {
        const al = st.enemies.filter((e) => e.alive);
        if (al.some((e) => e.rage > 0)) ui('float', 180, 44, '敵の強化を消した', '#d6b8ff');
        al.forEach((e) => { e.rage = 0; });
        const soon = al.slice().sort((x, y) => x.cd - y.cd)[0];
        if (soon) { soon.cd += MC.BEATS; soon.slow = 1; ui('float', soon.x, soon.y - soon.r - 24, 'おくれた', '#d6b8ff'); }
        break;
      }
      case 'notes': {
        if (fillNotes(null, f.n) > 0) { ui('float', a.x, a.y - 66, `ノーツ +${f.n}`, '#ffe066'); ui('notes'); }
        break;
      }
      default: break;
    }
  }

  // ── 当たり ──
  function atkOf(a, m) {
    let pct = activeSum(st.teamAtk) + (m ? m.chainPct + m.combo + m.roleUp : 0);
    a.c.traits.forEach((t) => {
      if (t.k === 'lowHpAtk' && st.hp < st.maxHp / 2) pct += t.pct;
      if (t.k === 'bounceUp' && m) pct += Math.min(t.max, t.pct * m.bounces);
    });
    return a.s.atk * (1 + pct / 100);
  }
  function damageEnemy(e, a, mul, opts) {
    if (!e.alive) return 0;
    const o = opts || {};
    let d = atkOf(a, o.m) * mul * MC.elemMul(a.c.el, e.el);
    if (o.pierce && e.E.pieWeak) d *= e.E.pieWeak;
    const crit = Math.random() * 100 < a.s.crit;
    if (crit) d *= 1.5;
    d *= 200 / (200 + e.def);
    d = Math.max(1, Math.round(d * rnd(0.95, 1.05)));
    e.hp -= d;
    e.flash = 1;
    st.log.dmg[a.id] = (st.log.dmg[a.id] || 0) + d;
    const em = MC.elemMul(a.c.el, e.el);
    ui('dmg', e.x + rnd(-10, 10), e.y - e.r * 0.4, d, crit, em > 1 ? 'good' : (em < 1 ? 'bad' : ''));
    burst(e.x, e.y, MC.EL[a.c.el].col, crit ? 12 : 7);
    if (e.E.boss) st.fx.shake = Math.max(st.fx.shake, crit ? 7 : 4);
    if (e.E.angry && !e.angry && e.hp > 0 && e.hp < e.maxHp * e.E.angry) {
      e.angry = true;
      e.atk = Math.round(e.atk * 1.3);
      e.cdMax = Math.max(3, e.cdMax - 1);   // ★ 12-15 怒ると攻撃も早くなる
      ui('banner', '怒った！', 'warn');
    }
    if (e.hp <= 0) kill(e);
    return d;
  }
  function kill(e) {
    e.hp = 0; e.alive = false; e.dying = 1;
    // ★ ボスを倒したら、ザコが残っていてもクリア（ザコもいっしょに消える・ご指定）
    if (e.E.boss) {
      st.enemies.forEach((o) => { if (o.alive) { o.alive = false; o.hp = 0; o.dying = 1; burst(o.x, o.y, '#ffffff', 10); } });
      ui('banner', 'BOSS DOWN!', 'boss');
    }
    MC.Sound.defeat();
    burst(e.x, e.y, '#ffffff', 16);
    if (e.E.boss) st.fx.shake = 12;
  }
  function hitBlock(b, a, m, byClone) {
    b.hp--; b.pop = 1;
    if (b.hp <= 0) {
      b.alive = false;
      b.back = st.beat + 1 + RESPAWN;   // ★ 12-17 この拍のあと RESPAWN 回はじいたら もどる
      // ★ 12-16 カノン：はじいた子と同じ属性のブロック（結月はどの色でも）を壊すと、分身が生まれる（分身が壊したときは生まれない）
      if (m && !byClone && st.mover === m && (b.el === a.c.el || has(a, 'cloneAny'))) cloneBurst(m, b.x, b.y);
      // 壊すと、その1回の威力 +5%（有利な属性のブロックは +8%・最大 +40%）
      if (m && m.combo < 40) {
        const good = MC.elemMul(a.c.el, b.el) > 1;
        m.combo = Math.min(40, m.combo + (good ? 8 : 5));
        ui('float', b.x, b.y - 26, `${good ? '有利 ' : ''}+${m.combo}%`, good ? '#ffb4a8' : '#fff3a8');
        if (good) stars(b.x, b.y, 3);
      }
      shards(b.x, b.y, MC.EL[b.el].col);
      MC.Sound.breakB();
    } else MC.Sound.block();
  }
  // ── ★ 12-16 カノン（分身） ──
  function has(a, k) { return a.c.traits.some((t) => t.k === k); }
  const cloneCap = (a) => CLONE_MAX + (has(a, 'cloneMore') ? 2 : 0);
  /** ★ 12-17 ブロック1つ → 分身 CLONE_PER 体（左右へ）。盾・ノーツの固有の力は、ブロック1つで1度 */
  function cloneBurst(m, x, y) {
    const a = m.a;
    let n = 0;
    for (let i = 0; i < CLONE_PER; i++) if (spawnClone(m, x, y, i ? -0.62 : 0.62, true)) n++;
    if (!n) return;
    if (has(a, 'cloneGuard') && st.guards < 3) { st.guards++; ui('float', x, y - 48, `盾 +1（${st.guards}枚）`, '#ffd76b'); }
    if (has(a, 'cloneNote') && (m.cloneNotes || 0) < 2 && fillNotes(a, 1)) { m.cloneNotes = (m.cloneNotes || 0) + 1; ui('float', x, y - 48, 'ノーツ+1', '#ffe066'); ui('notes'); }
    if (has(a, 'cloneCheer') && (m.cheers || 0) < 2) {   // ★ 12-21 千尋
      m.cheers = (m.cheers || 0) + 1;
      st.teamAtk.push({ pct: 5, until: st.beat + MC.BEATS }); st.teamDef.push({ pct: 5, until: st.beat + MC.BEATS });
      ui('float', x, y - 48, 'みんなの攻撃・防御 +5%', '#ffd76b');
    }
    ui('refresh');
  }
  function spawnClone(m, x, y, off, quiet) {
    const a = m.a;
    if (m.clones >= cloneCap(a)) return false;
    m.clones++;
    const sp = Math.max(560, Math.hypot(m.vx, m.vy) * 0.95);
    const ang = Math.atan2(m.vy, m.vx) + (off != null ? off : (m.clones % 2 ? 0.62 : -0.62));
    st.clones.push({ m, x, y, r: R_ALLY * 0.82, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, pierce: m.pierce || has(a, 'clonePierce'), inside: new Set(), n: m.clones, born: st.gt });
    ui('float', x, y - 30, 'カノン!', MC.EL[a.c.el].col);
    st.fx.rings.push({ x, y, r: 6, max: 44, life: 0.4, col: '#ffffff', thin: true });
    st.fx.rings.push({ x, y, r: 4, max: 30, life: 0.34, col: MC.EL[a.c.el].col, thin: true });
    stars(x, y, 5);
    MC.Sound.note(9, true);
    if (!quiet) ui('refresh');
    return true;
  }
  /** 分身の1歩（止まったら true） */
  function stepClone(c, dt) {
    const m = c.m, a = m.a, r = c.r;
    if (has(a, 'cloneHoming') && c.t > 0.12) {   // ★ 12-21 たきな：近くの（まだ中に入っていない）敵のほうへ曲がる
      const e = st.enemies.filter((q) => q.alive && !c.inside.has(q)).sort((p, q) => dist(c, p) - dist(c, q))[0];
      if (e) {
        const sp0 = Math.hypot(c.vx, c.vy), ag = Math.atan2(c.vy, c.vx), want = Math.atan2(e.y - c.y, e.x - c.x);
        const da = clamp(Math.atan2(Math.sin(want - ag), Math.cos(want - ag)), -5 * dt, 5 * dt);
        c.vx = Math.cos(ag + da) * sp0; c.vy = Math.sin(ag + da) * sp0;
      }
    }
    c.x += c.vx * dt; c.y += c.vy * dt; c.t += dt;
    let sp = Math.hypot(c.vx, c.vy);
    const ns = Math.max(0, sp - DEC * 1.15 * dt);
    if (sp > 0) { c.vx *= ns / sp; c.vy *= ns / sp; }
    sp = ns;
    if (c.x < r) { c.x = r; c.vx = Math.abs(c.vx); }
    if (c.x > MC.W - r) { c.x = MC.W - r; c.vx = -Math.abs(c.vx); }
    if (c.y < r) { c.y = r; c.vy = Math.abs(c.vy); }
    if (c.y > MC.H - r) { c.y = MC.H - r; c.vy = -Math.abs(c.vy); }
    for (const w of st.walls) {
      const q = segNear(w, c.x, c.y), d = Math.hypot(c.x - q.x, c.y - q.y);
      if (d < r + 5) {
        const nx = (c.x - q.x) / (d || 1), ny = (c.y - q.y) / (d || 1);
        c.x = q.x + nx * (r + 5.5); c.y = q.y + ny * (r + 5.5);
        const dot = c.vx * nx + c.vy * ny;
        if (dot < 0) { c.vx -= 2 * dot * nx; c.vy -= 2 * dot * ny; }
      }
    }
    for (const b of st.blocks) {
      if (!b.alive) continue;
      const d = dist(c, b);
      if (d < r + b.r) {
        if (c.pierce) { if (c.inside.has(b)) continue; c.inside.add(b); } else reflect(c, c, b, d);
        hitBlock(b, a, m, true);
        MC.Sound.note(m.hitN++, false);
        popFx(m, b.x, b.y, MC.EL[b.el].col, 'block');
      } else if (c.pierce) c.inside.delete(b);
    }
    for (const e of st.enemies) {
      if (!e.alive) continue;
      const d = dist(c, e);
      if (d < r + e.r) {
        if (c.pierce) { if (c.inside.has(e)) continue; c.inside.add(e); } else reflect(c, c, e, d);
        damageEnemy(e, a, m.mul * (has(a, 'cloneFull') ? 1 : CLONE_MUL) * (c.pierce ? 1.15 : 1), { m, pierce: c.pierce });   // ★ 12-17 結月:Christmas は 1倍
        MC.Sound.note(m.hitN++, false);
        e.jelly = 1;
        popFx(m, (c.x + e.x) / 2, (c.y + e.y) / 2, MC.EL[a.c.el].col, 'enemy');
        st.stopT = Math.max(st.stopT, 25);
        // 紗奈の固有の力：分身が最初に当てた敵の攻撃を1回おくらせる（1回はじくあいだに1度）
        if (has(a, 'cloneDelay') && !m.delayed && e.alive) { m.delayed = true; e.cd += 1; ui('float', e.x, e.y - e.r - 24, 'おくれた', '#d6b8ff'); }
      } else if (c.pierce) c.inside.delete(e);
    }
    // 美月の固有の力：分身が仲間にふれてもハーモニー（+10%・1回に1人1度）
    if (has(a, 'cloneHarmony')) {
      for (const o of st.allies) {
        if (o === a || !o.alive || m.touched.has(o) || dist(c, o) >= r + o.r) continue;
        m.touched.add(o);
        m.chainPct += 10;
        o.land = 1;
        ui('float', o.x, o.y - 34, 'ハーモニー +10%', '#a8f0ff');
        burst(o.x, o.y, '#bff6ff', 6);
      }
    }
    if (Math.random() < 0.5) st.fx.parts.push({ x: c.x + rnd(-5, 5), y: c.y + rnd(-5, 5), vx: 0, vy: 0, life: 0.3, max: 0.3, col: MC.EL[a.c.el].col, k: 'trail', s: rnd(3, 6) });
    return sp < 30 || c.t > 4;
  }
  /** 分身が止まって消える */
  function endClone(c) {
    const a = c.m.a;
    burst(c.x, c.y, MC.EL[a.c.el].col, 8);
    st.fx.rings.push({ x: c.x, y: c.y, r: 6, max: 26, life: 0.3, col: '#ffffff', thin: true });
    if (has(a, 'cloneHeal') && healAll(2, true)) ui('float', c.x, c.y - 30, 'HP 回復', '#7dffb0');
    if (has(a, 'cloneBlast')) {
      st.fx.rings.push({ x: c.x, y: c.y, r: 8, max: 64, life: 0.4, col: MC.EL[a.c.el].col });
      MC.Sound.boom();
      st.fx.shake = Math.max(st.fx.shake, 5);
      st.enemies.forEach((e) => { if (e.alive && dist(c, e) - e.r < 64) damageEnemy(e, a, 0.45, {}); });
    }
  }
  B.clones = () => (st ? st.clones : []);

  // ── はね返りの見た目（ポップに）：輪・星・ぷるん・HIT の数 ──
  const POP_COLS = ['#ff8fc7', '#ffd84d', '#7fe3ff', '#b79bff', '#7dffb0', '#ffffff'];
  function stars(x, y, n, sp) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, v = rnd(70, sp || 210);
      st.fx.parts.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 40, life: rnd(0.4, 0.75), max: 0.75, col: POP_COLS[Math.floor(Math.random() * POP_COLS.length)], k: 'star', s: rnd(4, 7.5), rot: Math.random() * 6 });
    }
  }
  function popFx(m, x, y, col, kind) {
    m.hits++; m.hitPop = 1; m.squash = 1;
    const big = kind === 'enemy';
    st.fx.rings.push({ x, y, r: 6, max: big ? 48 : 30, life: 0.3, col: '#ffffff', thin: true });
    st.fx.rings.push({ x, y, r: 4, max: big ? 34 : 20, life: 0.26, col, thin: true });
    stars(x, y, big ? 7 : 4);
  }
  function wallFx(m, x, y) {
    MC.Sound.wall();
    m.squash = Math.max(m.squash, 0.7);
    st.fx.rings.push({ x, y, r: 4, max: 22, life: 0.22, col: '#ffffff', thin: true });
    stars(x, y, 2, 140);
  }
  function burst(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, v = rnd(60, 220);
      st.fx.parts.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: rnd(0.35, 0.7), max: 0.7, col, k: Math.random() < 0.35 ? 'note' : 'spark', s: rnd(3, 6) });
    }
  }
  function shards(x, y, col) {
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2, v = rnd(80, 240);
      st.fx.parts.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 60, life: rnd(0.4, 0.8), max: 0.8, col, k: 'shard', s: rnd(4, 8), rot: Math.random() * 6 });
    }
  }

  // ── 動き（1歩） ──
  function stepMove(m, dt) {
    const a = m.a;
    a.x += m.vx * dt; a.y += m.vy * dt;
    m.t += dt;
    // 減速
    let sp = Math.hypot(m.vx, m.vy);
    const ns = Math.max(0, sp - DEC * dt);
    if (sp > 0) { m.vx *= ns / sp; m.vy *= ns / sp; }
    sp = ns;
    // 壁
    const r = a.r;
    if (a.x < r) { a.x = r; m.vx = Math.abs(m.vx); wallFx(m, 0, a.y); }
    if (a.x > MC.W - r) { a.x = MC.W - r; m.vx = -Math.abs(m.vx); wallFx(m, MC.W, a.y); }
    if (a.y < r) { a.y = r; m.vy = Math.abs(m.vy); wallFx(m, a.x, 0); }
    if (a.y > MC.H - r) { a.y = MC.H - r; m.vy = -Math.abs(m.vy); wallFx(m, a.x, MC.H); }
    // ★ 12-15 不協和音の壁（はね返る・当たるたびに HP が少し減る。LEGATO でもつらぬけない）
    for (const w of st.walls) {
      const q = segNear(w, a.x, a.y);
      const d = Math.hypot(a.x - q.x, a.y - q.y);
      if (d < r + 5) {
        const nx = (a.x - q.x) / (d || 1), ny = (a.y - q.y) / (d || 1);
        a.x = q.x + nx * (r + 5.5); a.y = q.y + ny * (r + 5.5);
        const dot = m.vx * nx + m.vy * ny;
        if (dot < 0) { m.vx -= 2 * dot * nx; m.vy -= 2 * dot * ny; }
        hurtWall(m, w, q);
      }
    }
    // ★ 12-15 ワープの輪：入ると対の輪から出る（出た輪から離れるまでは入らない）
    for (const p of st.warps) {
      for (const [from, to] of [[p.a, p.b], [p.b, p.a]]) {
        const d = Math.hypot(a.x - from.x, a.y - from.y);
        if (m.warpLock === from) { if (d > R_WARP + r) m.warpLock = null; continue; }
        if (d < R_WARP * 0.75 && !m.warpLock) {
          st.fx.rings.push({ x: from.x, y: from.y, r: 8, max: 46, life: 0.35, col: '#b6f3ff', thin: true });
          a.x = to.x; a.y = to.y;
          m.warpLock = to;
          st.fx.rings.push({ x: to.x, y: to.y, r: 8, max: 52, life: 0.4, col: '#ffffff', thin: true });
          stars(to.x, to.y, 6);
          MC.Sound.warp();
          ui('float', to.x, to.y - 34, 'ワープ!', '#b6f3ff');
          break;
        }
      }
    }
    // ブロック
    for (const b of st.blocks) {
      if (!b.alive) continue;
      const d = dist(a, b);
      if (m.pierce) {
        if (d < r + b.r) {
          if (!m.inside.has(b)) { m.inside.add(b); hitBlock(b, a, m); MC.Sound.note(m.hitN++, false); popFx(m, b.x, b.y, MC.EL[b.el].col, 'block'); m.vx *= 0.94; m.vy *= 0.94; }
        } else m.inside.delete(b);
      } else if (d < r + b.r) {
        reflect(m, a, b, d);
        hitBlock(b, a, m);
        MC.Sound.note(m.hitN++, false);
        popFx(m, (a.x + b.x) / 2, (a.y + b.y) / 2, MC.EL[b.el].col, 'block');
        m.bounces++;
      }
    }
    // 敵
    for (const e of st.enemies) {
      if (!e.alive) continue;
      const d = dist(a, e);
      if (m.pierce) {
        if (d < r + e.r) {
          if (!m.inside.has(e)) {
            m.inside.add(e);
            hitEnemyBy(m, e);
          }
        } else m.inside.delete(e);
      } else if (d < r + e.r) {
        reflect(m, a, e, d);
        m.bounces++;
        hitEnemyBy(m, e);
      }
    }
    // 仲間にふれる（ハーモニー：その1回の威力 +10%・サポーターは +20% とノーツ +1・ヒーラーは HP 3% 回復・1回に1人1度）
    for (const o of st.allies) {
      if (o === a || m.touched.has(o)) continue;
      if (dist(a, o) < r + o.r) {
        m.touched.add(o);
        const sup = role(a) === 'sup';
        const up = sup ? 20 : 10;
        m.chainPct += up;
        ui('float', o.x, o.y - 34, `ハーモニー +${up}%`, '#a8f0ff');
        burst(o.x, o.y, '#bff6ff', 6);
        o.land = 1;
        if ((sup || a.c.traits.some((t) => t.k === 'harmonyNote')) && fillNotes(o, 1)) { ui('float', o.x, o.y - 52, 'ノーツ+1', '#ffe066'); ui('notes'); }
        if (role(a) === 'heal' && m.healN < 3) { m.healN++; if (healAll(3, true)) ui('float', o.x, o.y - 66, 'HP 回復', '#7dffb0'); }
      }
    }
    // ★ 12-15 シューター：動いているあいだ 0.45 秒ごとに、いちばん近い敵へ音符の弾（攻撃×0.35）
    if (role(a) === 'sht') {
      m.shotT += dt;
      if (m.shotT >= 0.45) {
        m.shotT = 0;
        const foes = st.enemies.filter((e) => e.alive);
        if (foes.length) {
          const e = foes.reduce((p, q) => (dist(a, q) < dist(a, p) ? q : p), foes[0]);
          st.fx.projs.push({ x: a.x, y: a.y, sx: a.x, sy: a.y, e, a, mul: 0.35, t: 0, dur: 0.28, el: a.c.el, shot: true });
          MC.Sound.shot();
        }
      }
    }
    // しっぽの光
    if (Math.random() < 0.6) st.fx.parts.push({ x: a.x + rnd(-6, 6), y: a.y + rnd(-6, 6), vx: 0, vy: 0, life: 0.35, max: 0.35, col: MC.EL[a.c.el].col, k: 'trail', s: rnd(4, 7) });
    return sp < 22 || m.t > 7;
  }
  /** 線分 w のうち、点 (x, y) にいちばん近い点 */
  function segNear(w, x, y) {
    const vx = w.x2 - w.x1, vy = w.y2 - w.y1;
    const L2 = vx * vx + vy * vy || 1;
    const t = clamp(((x - w.x1) * vx + (y - w.y1) * vy) / L2, 0, 1);
    return { x: w.x1 + vx * t, y: w.y1 + vy * t };
  }
  function hurtWall(m, w, q) {
    if (m.wallLast && st.gt - m.wallLast < 220) return;   // 同じ壁にこすれているあいだは1回
    m.wallLast = st.gt;
    if ((m.wallN = (m.wallN || 0) + 1) > 3) { MC.Sound.wall(); return; }   // 1回はじくあいだに減るのは3度まで
    const d = Math.max(1, Math.round(st.maxHp * WALL_HURT));
    st.hp = Math.max(0, st.hp - d);
    st.hurtT = 1;
    st.log.minHp = Math.min(st.log.minHp, st.hp / st.maxHp);
    st.fx.rings.push({ x: q.x, y: q.y, r: 4, max: 30, life: 0.3, col: '#d65cff', thin: true });
    burst(q.x, q.y, '#d65cff', 6);
    MC.Sound.hurt();
    ui('float', q.x, q.y - 18, `不協和音 -${d}`, '#e7a6ff');
    ui('hurt', null, d);
  }
  function hitEnemyBy(m, e) {
    const a = m.a;
    damageEnemy(e, a, m.mul * (m.pierce && !m.skill ? 1.15 : 1), { m, pierce: m.pierce });
    // ★ アタッカー：敵に当たるたびに、その1回の威力 +5%（最大 +40%）
    if (role(a) === 'atk' && m.roleUp < 40) m.roleUp = Math.min(40, m.roleUp + 5);
    MC.Sound.note(m.hitN++, false);
    e.jelly = 1;
    popFx(m, (a.x + e.x) / 2, (a.y + e.y) / 2, MC.EL[a.c.el].col, 'enemy');
    st.stopT = Math.max(st.stopT, e.E.boss ? 70 : 45);
    if (m.echo && e.alive) {
      const ee = e;
      st.pend++;
      wait(120).then(() => {
        if (!st) return;
        st.pend = Math.max(0, st.pend - 1);
        if (ee.alive) { damageEnemy(ee, a, m.echo, { m }); MC.Sound.note(m.hitN++, true); ice(ee.x, ee.y); }
      });
    }
  }
  function ice(x, y) { for (let i = 0; i < 6; i++) st.fx.parts.push({ x, y, vx: rnd(-120, 120), vy: rnd(-160, 40), life: 0.5, max: 0.5, col: '#bfe9ff', k: 'shard', s: rnd(3, 6), rot: Math.random() * 6 }); }
  function reflect(m, a, o, d) {
    const nx = (a.x - o.x) / (d || 1), ny = (a.y - o.y) / (d || 1);
    const over = a.r + o.r - d;
    a.x += nx * (over + 0.5); a.y += ny * (over + 0.5);
    const dot = m.vx * nx + m.vy * ny;
    if (dot < 0) { m.vx -= 2 * dot * nx; m.vy -= 2 * dot * ny; m.vx *= 0.97; m.vy *= 0.97; }
  }
  function unstick(a) {
    for (let k = 0; k < 8; k++) {
      let moved = false;
      for (const o of [...st.enemies.filter((e) => e.alive), ...st.blocks.filter((b) => b.alive), ...st.allies.filter((o) => o !== a)]) {
        const d = dist(a, o);
        if (d < a.r + o.r) {
          const nx = d ? (a.x - o.x) / d : 0, ny = d ? (a.y - o.y) / d : 1;
          a.x += nx * (a.r + o.r - d + 1); a.y += ny * (a.r + o.r - d + 1);
          moved = true;
        }
      }
      // 壁の線・ワープの輪の上にも止まらない
      for (const w of st.walls) {
        const q = segNear(w, a.x, a.y), d = Math.hypot(a.x - q.x, a.y - q.y);
        if (d < a.r + 6) { const nx = d ? (a.x - q.x) / d : 0, ny = d ? (a.y - q.y) / d : 1; a.x = q.x + nx * (a.r + 7); a.y = q.y + ny * (a.r + 7); moved = true; }
      }
      a.x = clamp(a.x, a.r, MC.W - a.r); a.y = clamp(a.y, a.r, MC.H - a.r);
      if (!moved) break;
    }
  }

  async function endMove(m) {
    st.mover = null;
    st.phase = 'busy';
    const a = m.a;
    unstick(a);
    a.land = 1;
    if (m.hits >= 5) ui('float', a.x, a.y - 58, m.hits >= 10 ? `${m.hits} HIT!! すごい!` : `${m.hits} HIT!`, '#ffe066', true);
    if (m.blast) {
      st.fx.rings.push({ x: a.x, y: a.y, r: 10, max: m.blast.r, life: 0.5, col: MC.EL[a.c.el].col });
      MC.Sound.boom();
      st.fx.shake = 9;
      st.enemies.forEach((e) => { if (e.alive && dist(a, e) - e.r < m.blast.r) damageEnemy(e, a, m.blast.mul, {}); });
      st.blocks.forEach((b) => { if (b.alive && dist(a, b) < m.blast.r) { b.hp = 1; hitBlock(b, a, null); } });
      await wait(450);
    }
    // 光の弾・追撃が終わるまで待つ（★ 追撃で最後の敵を倒したときに止まらないように）
    while (st && (st.fx.projs.length || st.pend > 0 || st.clones.length)) await wait(60);   // ★ 12-16 分身が消えるまでも待つ
    if (!st) return;
    st.prevRole = role(a);
    // 拍が進む
    st.beat++;
    st.turn = (st.allies.indexOf(a) + 1) % st.allies.length;
    ui('refresh');
    if (st.hp <= 0) { await wait(300); return lose(); }
    afterBeat(false);
  }
  /** 1拍のあと：ウェーブを倒した？ → 小節の終わりなら敵の番 → 次の番 */
  async function afterBeat(skipEnemy) {
    if (!st || st.phase === 'end') return;
    if (!st.enemies.some((e) => e.alive)) {
      await wait(750);
      if (!st) return;
      if (st.waveIdx + 1 < st.S.waves.length) {
        st.enemies = st.enemies.filter((e) => e.alive);
        await nextWave();
        if (!st) return;
      } else return win();
    }
    if (!skipEnemy) {
      await enemyPhase(st.beat % MC.BEATS === 0);
      if (!st || st.phase === 'end') return;
    }
    beginTurn();
  }

  // ── 敵の番 ──
  // ★ 12-15 ご指定「ザコ敵などの攻撃スパンはもっと早く」：敵は1回はじくごとに数を減らし、0 になったら攻撃（前は小節の終わりだけ動いた）。
  //   攻撃↑・仲間を呼ぶ・ザコの増援・小節の数は、いままでどおり小節の終わり
  async function enemyPhase(measEnd) {
    const list = st.enemies.filter((e) => e.alive);
    const go = [];
    list.forEach((e) => { e.cd--; if (e.cd <= 0) go.push(e); });
    if (!go.length && !measEnd) { ui('refresh'); return; }
    st.phase = 'enemy';
    ui('refresh');
    await wait(go.length ? 220 : 120);
    for (const e of go) {
      if (!st) return;
      if (!e.alive) continue;
      e.slow = 0;
      e.cd = e.cdMax;
      e.lunge = 1;
      MC.Sound.enemy();
      await wait(240);
      if (!st) return;
      enemyAttack(e);
      ui('refresh');
      await wait(go.length > 2 ? 300 : 380);
      if (!st) return;
      if (st.hp <= 0) break;
    }
    if (!st) return;
    if (!measEnd) {
      if (st.hp <= 0) { await wait(400); return lose(); }
      return;
    }
    for (const e of st.enemies.filter((x) => x.alive)) {
      if (e.E.rage) { e.rage = Math.min(5, e.rage + 1); ui('float', e.x, e.y - e.r - 26, '攻撃↑', '#ff9f43'); }
      if (e.E.summon) {
        e.summonN++;
        if (e.summonN % e.E.summon === 0 && st.enemies.filter((x) => x.alive && !x.E.boss).length < 3) {
          const els = [...new Set(st.wave.enemies.map((x) => x[1]))];   // ★ 12-15 ご指定：敵の属性はそのステージの1〜2種類だけ
          if (callZako(e.x, e.y - e.r - 10, 'onpu', els[Math.floor(st.srnd() * els.length)], '仲間を呼んだ')) await wait(400);
          if (!st) return;
        }
      }
    }
    // ★ 12-15 ご指定「途中でザコが出てきてもよい」：ウェーブの call（every 小節ごとに、max 体まで）
    st.measInWave++;
    const C = st.wave && st.wave.call;
    if (C && st.hp > 0 && st.measInWave % C.every === 0 && st.enemies.filter((x) => x.alive && !x.E.boss).length < C.max) {
      const [kind, el] = C.list[Math.floor(st.srnd() * C.list.length)];
      if (callZako(180, 60, kind, el, 'ノイズがあらわれた')) await wait(450);
    }
    // 小節が終わる
    st.measure++;
    st.teamDef = st.teamDef.filter((b) => b.until > st.beat);
    st.teamAtk = st.teamAtk.filter((b) => b.until > st.beat);
    if (st.hp <= 0) { await wait(400); return lose(); }
    ui('measure', st.measure);
    if (!st.sim) MC.BGM.measure();   // ★ 12-15 小節が進むと、BGM の次の小節の頭でシンバル
    ui('refresh');
    await wait(200);
  }
  /** ザコを空いている所に呼ぶ（出せたら true） */
  function callZako(fx, fy, kind, el, label) {
    const spots = [[50, 250], [310, 250], [180, 290], [90, 330], [270, 330], [60, 160], [300, 160], [180, 200], [60, 420], [300, 420], [180, 450]];   // ★ 12-15 ご指定：下のほうにも
    // ★ 12-16 場所は、ステージの種で並べた順に、空いている最初の所（毎回同じ順番）
    const order = spots.map((p) => [p, st.srnd()]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    const spot = order.find(([x, y]) => !st.enemies.some((o) => o.alive && Math.hypot(o.x - x, o.y - y) < 60) && !st.allies.some((o) => Math.hypot(o.x - x, o.y - y) < 56) && !st.blocks.some((b) => b.alive && Math.hypot(b.x - x, b.y - y) < 40));
    if (!spot) return false;
    const [x, y] = spot;
    const e = spawnEnemy(kind, el, x, y, st.S.lv);
    clearSpot(e);
    st.fx.rings.push({ x: e.x, y: e.y, r: 6, max: 50, life: 0.4, col: '#ffb3e0', thin: true });
    ui('float', fx, fy, label, '#ffb3e0');
    return true;
  }
  function enemyAttack(e) {
    const alive = aliveAllies();
    if (!alive.length) return;
    let targets;
    if (e.E.hit === 'all') targets = alive;
    else {
      const w = alive.map((a) => (role(a) === 'def' ? 3 : 1));   // ディフェンダーはねらわれやすい
      let r = Math.random() * w.reduce((s, x) => s + x, 0);
      let pick = alive[0];
      for (let i = 0; i < alive.length; i++) { r -= w[i]; if (r <= 0) { pick = alive[i]; break; } }
      targets = [pick];
    }
    const defPct = activeSum(st.teamDef);
    let cut = 1;
    if (st.barrier && st.barrier.n > 0) { cut *= 1 - st.barrier.cut / 100; st.barrier.n--; if (!st.barrier.n) st.barrier = null; ui('float', 180, 470, '結界でへらした', '#ffd76b'); }
    if (st.guards > 0) { cut *= 0.8; st.guards--; ui('float', 180, 490, '盾でへらした', '#ffd76b'); }
    // 全体攻撃は、人数で割って 1.6倍ぶん（4人でも1人でも、1回の攻撃のおよそ 1.6倍が HP から減る）
    const raw = e.atk * (1 + 0.15 * e.rage) * (e.E.hit === 'all' ? 1.6 / targets.length : 1);
    let total = 0;
    targets.forEach((a) => {
      const d = Math.max(1, Math.round(raw * 200 / (200 + a.s.def * (1 + defPct / 100)) * cut * rnd(0.92, 1.08)));
      total += d;
      a.hurtT = 1;
      ui('hurt', a, d);
    });
    st.hp = Math.max(0, st.hp - total);
    st.hurtT = 1;
    st.log.minHp = Math.min(st.log.minHp, st.hp / st.maxHp);
    ui('float', 180, 430, `-${total.toLocaleString('ja-JP')}`, '#ff8080', true);
    MC.Sound.hurt();
    st.fx.shake = Math.max(st.fx.shake, 6);
  }

  // ── おしまい ──
  function finish(win) {
    st.phase = 'end';
    st.mover = null;
    const S = st.S;
    let stars = 0, xeva = 0, gem = 0, first = false, exp = [], over = null, starRw = [], autoNew = false;
    const hpRate = st.hp / st.maxHp;
    if (win) {
      // ★ 12-15 HP 共有：★2＝HP を半分より多く残してクリア
      stars = 1 + (hpRate > 0.5 ? 1 : 0) + (st.measure <= S.par ? 1 : 0);
      first = MC.Save.stars(st.stageId) === 0;
      // ★ 12-16 ご指定「複数回プレイして得られる報酬は、経験値などこのゲームの中のものだけ」：XEVA・💎は はじめてのクリアだけ
      xeva = first ? S.xeva : 0;
      gem = first ? MC.FIRST_GEM : 0;   // ★ 12-15 はじめてのクリアで 💎5
      MC.Save.setStars(st.stageId, stars);
      if (!st.usedAuto && !st.sim) autoNew = MC.Save.addWin(st.stageId) === MC.AUTO_WINS;   // ★ 12-16 自分で勝った回数（AUTO の開放）
      const ov = st.sim ? 0 : st.allies.reduce((s, a) => s + MC.Save.over(a.id, S.exp), 0);   // 足す前に数える
      exp = st.allies.map((a) => ({ id: a.id, ...MC.Save.addExp(a.id, S.exp) }));
      over = MC.Save.addOver(ov);
      MC.Save.write();
      starRw = MC.Save.claimStarRw();   // ★ 12-15 星を集めたごほうび
      try { if ((xeva > 0 || gem > 0) && window.X2) X2.earn(gem ? { xeva, gem } : { xeva }, `MagiCadenza ${st.stageId} ${first ? 'はじめての' : ''}クリア`); } catch (e) { /* 試作 */ }
    }
    // MVP＝いちばんダメージを出した子
    let mvp = st.allies[0].id, best = -1;
    Object.entries(st.log.dmg).forEach(([id, d]) => { if (d > best) { best = d; mvp = id; } });
    // ★ 12-15 イベントの聖夜ステージ：はじめてのクリア・はじめての ★3 でポータルのイベントのコイン（X2.event.mark が数を返す）
    let evCoin = 0;
    if (win && S.event) {
      try {
        if (window.X2 && X2.event) {
          evCoin += X2.event.mark('cad:clear') || 0;
          if (stars >= 3) evCoin += X2.event.mark('cad:s3') || 0;
        }
      } catch (e) { /* 手元 */ }
    }
    // ★ 12-16 ご指定「① 右下から技をえらぶ などは毎度出さなくてよい」：手引きは、自分ではじいた戦いが2回になるまで
    if (!st.usedAuto && st.beat > 0 && !st.sim) { const sv = MC.Save.get(); sv.helpN = (sv.helpN || 0) + 1; MC.Save.write(); }
    st.result = { win, stars, xeva, gem, first, exp, over, starRw, autoNew, mvp, measure: st.measure, par: S.par, hpRate, stageId: st.stageId, event: S.event || null, evCoin };
    ui('result', st.result);
  }
  async function win() { if (!st || st.phase === 'end') return; MC.Sound.win(); finish(true); }
  async function lose() {
    if (!st || st.phase === 'end') return;
    if (st.hp <= 0) st.allies.forEach((a) => { a.alive = false; });   // みんなの HP が 0＝全員たおれる
    MC.Sound.lose();
    finish(false);
  }
  B.retire = function () { if (st && st.phase !== 'end') finish(false); };

  // ── おまかせ ──
  async function autoPlay() {
    const me = st.cur;
    await wait(520);
    if (!st || !st.auto || st.phase !== 'aim' || st.cur !== me) return;
    // 技を選ぶ：必殺技 → 危ないときの回復・解除・防御 → みんなが足りない色
    if (B.ultReady(me)) st.sel = 'ult';
    else {
      const pick = (f) => me.c.techs.findIndex((t, i) => B.techReady(me, i) && f(t));
      const hpRate = st.hp / st.maxHp;
      const foes = st.enemies.filter((e) => e.alive);
      let i = -1;
      if (hpRate < 0.55) i = pick((t) => t.t === 'heal');
      if (i < 0 && foes.some((e) => e.rage >= 2)) i = pick((t) => t.t === 'clear');
      if (i < 0 && foes.some((e) => B.beatsLeft(e) <= 1)) i = pick((t) => t.t === 'guard' || t.t === 'shield');
      st.sel = i >= 0 ? i : defaultSel(me);
    }
    ui('refresh');
    await wait(260);
    if (!st || !st.auto || st.phase !== 'aim' || st.cur !== me) return;
    const foes = st.enemies.filter((e) => e.alive);
    if (!foes.length) { st.phase = 'busy'; afterBeat(true); return; }
    const boss = foes.find((e) => e.E.boss);
    const t = boss || foes.reduce((p, e) => (e.hp < p.hp ? e : p), foes[0]);
    let ang = Math.atan2(t.y - me.y, t.x - me.x) + rnd(-0.12, 0.12);
    // 不協和音の壁がまっすぐ先にあるときは、よけられる向きをさがす（ほかの敵・少しずらした向き）
    if (st.walls.length && blocked(me, ang)) {
      const tries = foes.map((e) => Math.atan2(e.y - me.y, e.x - me.x));
      for (let d = 0.15; d < 1.3; d += 0.15) tries.push(ang + d, ang - d);
      const ok = tries.find((g) => !blocked(me, g));
      if (ok != null) ang = ok;
    }
    B.launch(Math.cos(ang), Math.sin(ang), 0.9);
  }

  /** a から角度 ang へまっすぐ 420 進むあいだに、不協和音の壁に当たる？ */
  function blocked(a, ang) {
    const ux = Math.cos(ang), uy = Math.sin(ang);
    for (let s = 10; s < 420; s += 8) {
      const x = a.x + ux * s, y = a.y + uy * s;
      if (st.walls.some((w) => { const q = segNear(w, x, y); return Math.hypot(x - q.x, y - q.y) < a.r + 6; })) return true;
    }
    return false;
  }

  // ── 毎コマ（main.js のループから） ──
  B.update = function (ms) {
    if (!st || st.paused) return;
    const dt = Math.min(0.05, ms / 1000) * st.speed;
    st.gt += dt * 1000;
    // 待ち
    if (waits.length) {
      const due = waits.filter((w) => w.at <= st.gt);
      if (due.length) { waits = waits.filter((w) => w.at > st.gt); due.forEach((w) => w.res()); }
    }
    if (!st) return;
    // 動き（当たった瞬間は少し止まる）
    if (st.stopT > 0) st.stopT -= dt * 1000;
    else if (st.mover) {
      let left = dt;
      while (left > 1e-6 && st.mover) {
        const h = Math.min(STEP, left);
        left -= h;
        if (stepMove(st.mover, h)) { const m = st.mover; endMove(m); break; }
      }
    }
    // ★ 12-16 分身
    if (st.stopT <= 0 && st.clones.length) {
      let left = dt;
      while (left > 1e-6 && st && st.clones.length) {
        const h = Math.min(STEP, left);
        left -= h;
        st.clones = st.clones.filter((c) => { if (stepClone(c, h)) { endClone(c); return false; } return true; });
      }
    }
    if (!st) return;
    // 光の弾
    st.fx.projs = st.fx.projs.filter((p) => {
      p.t += dt;
      const k = Math.min(1, p.t / p.dur);
      const ex = p.e.x, ey = p.e.y;
      p.x = p.sx + (ex - p.sx) * k; p.y = p.sy + (ey - p.sy) * k - Math.sin(k * Math.PI) * (p.shot ? 18 : 60);
      if (k >= 1) { if (p.e.alive) { damageEnemy(p.e, p.a, p.mul, {}); MC.Sound.note(6, true); } return false; }
      return true;
    });
    // 見た目
    const fx = st.fx;
    fx.parts = fx.parts.filter((q) => { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.k === 'shard' ? 420 : 60) * dt; q.vx *= 0.98; return q.life > 0; });
    fx.rings = fx.rings.filter((q) => { q.life -= dt; q.r += (q.max - q.r) * Math.min(1, dt * 10); return q.life > 0; });
    fx.shake = Math.max(0, fx.shake - dt * 30);
    if (st.mover) { const m = st.mover; m.squash = Math.max(0, m.squash - dt * 4.5); m.hitPop = Math.max(0, m.hitPop - dt * 3); }
    st.enemies.forEach((e) => { e.jelly = Math.max(0, (e.jelly || 0) - dt * 2.2); e.flash = Math.max(0, e.flash - dt * 4); e.lunge = Math.max(0, e.lunge - dt * 2.2); if (e.dying) e.dying = Math.max(0, e.dying - dt * 1.4); });
    st.enemies = st.enemies.filter((e) => e.alive || e.dying > 0);
    st.blocks.forEach((b) => { b.pop = Math.max(0, b.pop - dt * 2.6); });
    st.allies.forEach((a) => { a.hurtT = Math.max(0, a.hurtT - dt * 2); a.healT = Math.max(0, a.healT - dt * 1.5); a.land = Math.max(0, (a.land || 0) - dt * 2.4); });
    st.hurtT = Math.max(0, st.hurtT - dt * 2); st.healT = Math.max(0, st.healT - dt * 1.5);
  };
})(window.MC);
