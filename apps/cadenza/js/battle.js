// MagiCadenza — 戦いのしくみ（物理・拍と小節・技とノーツ・必殺技・敵の番）
// 画面（DOM）は hud.js・盤の絵は draw.js。ここは数字と流れだけ。
//   1回はじく＝1拍。4拍＝1小節。小節の終わりに敵の番（攻撃の予告 cd が 0 になった敵が攻撃）
//   技：はじく前に1つ選ぶ（色つき3つ＋白い「攻撃」）。色つきは使うとその色のノーツが全員に1つ入り、その子の番を ct 回休む
//   必殺技：その子の必要なノーツ（赤・青・緑）がそろうと選べる。使うとノーツは 0 にもどる
//   ブロックはノーツにならない：壊すたびに、その1回の威力 +5%（有利な属性のブロックは +8%・最大 +40%）。仲間にふれる（ハーモニー）と +10%
(function (MC) {
  'use strict';
  const B = MC.Battle = {};
  const R_ALLY = 20;
  const R_BLOCK = 19;
  const DEC = 520;          // 減速（u/s²）
  const V_BASE = 1000;      // はじく速さ（速さ 100・いっぱいに引いたとき）
  const STEP = 1 / 120;     // 物理の1歩（秒）

  let st = null;
  B.state = () => st;

  // ── 時間（一時停止でとまる・待つのは戦いの時間） ──
  let waits = [];
  const wait = (ms) => new Promise((res) => { if (!st) return res(); waits.push({ at: st.gt + ms, res }); });

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ── はじめる ──
  B.start = function (stageId, partyIds, hooks) {
    const S = MC.STAGES[stageId];
    waits = [];
    st = {
      stageId, S, hooks: hooks || {},
      gt: 0, paused: false, speed: 1,
      waveIdx: -1, wave: null, floor: S.floor,
      allies: partyIds.map((id, i) => {
        const s = MC.statsOf(id);
        return { id, i, c: MC.byId(id), s, hp: s.hp, maxHp: s.hp, x: 0, y: 0, r: R_ALLY, alive: true, notes: { r: 0, b: 0, g: 0 }, cds: [0, 0, 0], hurtT: 0, healT: 0 };
      }),
      turn: 0,            // 次にはじく子（allies の番号から数える）
      cur: null,
      beat: 0,            // ここまでの拍（はじいた回数）
      measure: 1,
      sel: null,          // 選んでいる技：0〜2（色つき）・'atk'（白い攻撃）・'ult'（必殺技）
      teamAtk: [], teamDef: [], barrier: null,
      enemies: [], blocks: [],
      mover: null, prevRole: null,
      phase: 'intro',
      fx: { parts: [], floats: [], rings: [], projs: [], shake: 0 },
      stopT: 0,           // 当たった瞬間に止まる時間（ms・ヒットストップ）
      aim: null,
      auto: !!MC.Save.get().auto,
      log: { dmg: {}, ko: false },
      result: null,
    };
    // はじめの立ち位置
    const xs = { 1: [180], 2: [130, 230], 3: [90, 180, 270], 4: [66, 142, 218, 294] }[st.allies.length];
    st.allies.forEach((a, i) => { a.x = xs[i]; a.y = 528; });
    // 1番の子の特性（全員の防御）
    const first = st.allies[0];
    first.c.traits.filter((t) => t.k === 'firstTeamDef').forEach((t) => st.teamDef.push({ pct: t.pct, until: Infinity, src: 'first' }));
    // はじめからノーツ（特性）
    st.allies.forEach((a) => a.c.traits.filter((t) => t.k === 'startNotes').forEach((t) => fillNotes(a, t.n)));
    run();
    return st;
  };
  B.stop = function () { waits.forEach((w) => w.res()); waits = []; st = null; };

  const ui = (name, ...a) => { const f = st && st.hooks[name]; if (f) f(...a); };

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
    const lv = st.S.lv;
    W.enemies.forEach(([kind, el, x, y]) => spawnEnemy(kind, el, x, y, lv));
    (W.blocks || []).forEach(([y, row]) => {
      [...row].forEach((ch, col) => {
        if (ch === '.' || ch === ' ') return;
        const el = MC.BLOCK_EL[ch.toLowerCase()];
        if (!el) return;
        const x = 30 + col * 50;
        if (st.blocks.some((b) => b.alive && Math.abs(b.x - x) < 30 && Math.abs(b.y - y) < 30)) return;
        const hp = ch === ch.toUpperCase() ? 2 : 1;
        st.blocks.push({ x, y, r: R_BLOCK, el, hp, maxHp: hp, alive: true, pop: 0, born: st.gt });
      });
    });
    // 仲間が敵やブロックに重なっていたらどかす
    st.allies.forEach(unstick);
    st.phase = 'intro';
    const total = st.S.waves.length;
    ui('banner', W.boss ? 'BOSS' : (total > 1 ? `WAVE ${st.waveIdx + 1}/${total}` : 'START'), W.boss ? 'boss' : '');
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

  // ── 番 ──
  function aliveAllies() { return st.allies.filter((a) => a.alive); }
  function beginTurn() {
    if (!st) return;
    const alive = aliveAllies();
    if (!alive.length) return lose();
    // 次の生きている子
    let a = null;
    for (let k = 0; k < st.allies.length; k++) {
      const c = st.allies[(st.turn + k) % st.allies.length];
      if (c.alive) { a = c; st.turn = (st.turn + k) % st.allies.length; break; }
    }
    st.cur = a;
    // 自分の番：技の待ちが1つ減る
    a.cds = a.cds.map((n) => Math.max(0, n - 1));
    st.sel = null;      // ★ 技は毎回かならず選んでからはじく（ご指定）
    // 自分の番のはじめに全員を回復（特性）
    a.c.traits.filter((t) => t.k === 'regenTurn').forEach((t) => healAll(t.pct, true));
    st.phase = 'aim';
    ui('refresh');
    ui('turn', a);
    if (st.auto) autoPlay();
  }
  B.measureBeat = () => (st ? st.beat % MC.BEATS : 0);   // 0＝小節の1拍目

  // ── ノーツ ──
  const NK = MC.NOTE_ORDER;
  /** a が持っているノーツの数（必要な数まで） */
  B.noteCount = (a) => NK.reduce((s, k) => s + Math.min(a.notes[k], a.c.need[k] || 0), 0);
  /** 必殺技を使える？ */
  B.ultReady = (a) => !!a && a.alive && NK.every((k) => a.notes[k] >= (a.c.need[k] || 0));
  B.skillReady = B.ultReady;
  /** 色つきの技 i を使える？ */
  B.techReady = (a, i) => !!a && !!a.c.techs[i] && a.cds[i] === 0;
  /** 色 k のノーツを、足りない子みんなに n こ */
  function giveNotes(k, n, from) {
    const got = [];
    st.allies.forEach((o) => {
      if (!o.alive) return;
      const need = o.c.need[k] || 0;
      const add = Math.min(n, need - o.notes[k]);
      if (add > 0) { o.notes[k] += add; got.push(o); }
    });
    if (from) ui('float', from.x + 18, from.y - 46, `♪${MC.NOTE[k].ja}${got.length ? '' : '（満タン）'}`, MC.NOTE[k].col);
    if (got.length) { MC.Sound.note(7, true); ui('notes', k, got); }
    return got;
  }
  /** a の足りないノーツを n こ（足りない数の多い色から） */
  function fillNotes(a, n) {
    let left = n;
    while (left > 0) {
      const k = NK.slice().sort((x, y) => ((a.c.need[y] || 0) - a.notes[y]) - ((a.c.need[x] || 0) - a.notes[x]))[0];
      if ((a.c.need[k] || 0) - a.notes[k] <= 0) break;
      a.notes[k]++; left--;
    }
    return n - left;
  }
  /** みんなが足りない色ほど大きい */
  function lack(k) { return st.allies.reduce((s, o) => s + (o.alive ? Math.max(0, (o.c.need[k] || 0) - o.notes[k]) : 0), 0); }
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
  /** 技を選ぶ（はじく前だけ）。k＝0〜2・'atk'・'ult' */
  B.select = function (k) {
    if (!st || st.phase !== 'aim' || !st.cur) return false;
    const a = st.cur;
    if (k === 'ult') { if (!B.ultReady(a)) return false; st.sel = st.sel === 'ult' ? null : 'ult'; }
    else if (k === 'atk') st.sel = 'atk';
    else { const i = Number(k); if (!B.techReady(a, i)) return false; st.sel = i; }
    MC.Sound.tap();
    ui('refresh');
    return true;
  };
  B.setAuto = function (on) {
    if (!st) return;
    st.auto = !!on;
    MC.Save.get().auto = st.auto; MC.Save.write();
    if (st.auto && st.phase === 'aim') autoPlay();
    ui('refresh');
  };
  B.pause = (on) => { if (st) st.paused = !!on; };

  function healAll(pct, quiet) {
    let any = false;
    st.allies.forEach((a) => {
      if (!a.alive) return;
      const n = Math.round(a.maxHp * pct / 100);
      if (a.hp < a.maxHp) any = true;
      a.hp = Math.min(a.maxHp, a.hp + n);
      a.healT = 1;
    });
    if (any && !quiet) MC.Sound.heal();
    if (any) ui('heal', pct);
  }
  const activeSum = (list) => Math.min(60, list.filter((b) => b.until > st.beat).reduce((s, b) => s + b.pct, 0));

  // ── はじく ──
  B.aimStart = function () { if (st && st.phase === 'aim' && st.sel != null) st.aim = { dx: 0, dy: -1, p: 0 }; };
  B.aimMove = function (dx, dy, p) { if (st && st.aim) st.aim = { dx, dy, p }; };
  B.aimEnd = function (launch) {
    if (!st || !st.aim) return;
    const a = st.aim;
    st.aim = null;
    if (launch && st.phase === 'aim' && a.p > 0.12) B.launch(a.dx, a.dy, a.p);
  };
  B.launch = async function (dx, dy, p) {
    if (!st || st.phase !== 'aim' || st.sel == null) return;
    const a = st.cur;
    st.phase = 'move';
    const m = { a, vx: 0, vy: 0, t: 0, hitN: 0, hits: 0, hitPop: 0, squash: 0, bounces: 0, pierce: a.c.type === 'pie', mul: 1, spd: 1, echo: 0, blast: null, chainPct: 0, combo: 0, inside: new Set(), touched: new Set(), skill: false, tech: null };
    // 連携
    a.c.traits.forEach((t) => {
      if (t.k === 'chain' && st.prevRole === t.after) { m.chainPct += t.pct; ui('float', a.x, a.y - 40, `連携 +${t.pct}%`, '#7ff3ff'); }
      if (t.k === 'chainNote' && st.prevRole === t.after && fillNotes(a, t.n)) { ui('float', a.x, a.y - 40, `連携 ノーツ+${t.n}`, '#ffe066'); ui('notes', null, [a]); }
    });
    const sel = st.sel;
    st.sel = null;
    if (sel === 'ult' && B.ultReady(a)) {
      // 必殺技：ノーツを使いきる
      NK.forEach((k) => { a.notes[k] = 0; });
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
      giveNotes(K.note, 1, a);
    }
    const sp = V_BASE * (a.s.spd / 100) * m.spd * (0.25 + 0.75 * clamp(p, 0, 1));
    const L = Math.hypot(dx, dy) || 1;
    m.vx = dx / L * sp; m.vy = dy / L * sp;
    st.mover = m;
    MC.Sound.flick();
    ui('refresh');
  };
  function applySkill(a, f, m) {
    switch (f.k) {
      case 'power': m.mul *= f.mul; if (f.spd) m.spd *= f.spd; break;
      case 'pierce': m.pierce = true; break;
      case 'echo': m.echo = f.mul; break;
      case 'blast': m.blast = f; break;
      case 'heal': healAll(f.pct); break;
      case 'teamAtk': st.teamAtk.push({ pct: f.pct, until: st.beat + f.beats }); ui('float', a.x, a.y - 50, `攻撃 +${f.pct}%`, '#ff9a6b'); break;
      case 'teamDef': st.teamDef.push({ pct: f.pct, until: st.beat + f.beats }); ui('float', a.x, a.y - 66, `防御 +${f.pct}%`, '#8fd0ff'); break;
      case 'barrier': st.barrier = { n: f.n, cut: f.cut }; ui('float', a.x, a.y - 50, `盾 ×${f.n}`, '#ffd76b'); break;
      case 'volley': {
        const targets = st.enemies.filter((e) => e.alive);
        for (let i = 0; i < f.n && targets.length; i++) {
          const e = targets[Math.floor(Math.random() * targets.length)];
          st.fx.projs.push({ x: a.x, y: a.y, sx: a.x, sy: a.y, e, a, mul: f.mul, t: 0, dur: 0.45 + i * 0.12, el: a.c.el });
        }
        break;
      }
      case 'delay': st.enemies.forEach((e) => { if (e.alive) { e.cd += f.m; if (f.clear) e.rage = 0; } }); ui('float', 180, 60, '敵の攻撃をおくらせた', '#d6b8ff'); break;
      case 'clear': {
        const al = st.enemies.filter((e) => e.alive);
        if (al.some((e) => e.rage > 0)) ui('float', 180, 44, '敵の強化を消した', '#d6b8ff');
        al.forEach((e) => { e.rage = 0; });
        const soon = al.slice().sort((x, y) => x.cd - y.cd)[0];
        if (soon) { soon.cd += 1; ui('float', soon.x, soon.y - soon.r - 24, 'おくれた', '#d6b8ff'); }
        break;
      }
      case 'notes': {
        const got = st.allies.filter((o) => o !== a && o.alive && fillNotes(o, f.n) > 0);
        if (got.length) { ui('float', a.x, a.y - 66, `ノーツ +${f.n}`, '#ffe066'); ui('notes', null, got); }
        break;
      }
      default: break;
    }
  }

  // ── 当たり ──
  function atkOf(a, m) {
    let pct = activeSum(st.teamAtk) + (m ? m.chainPct + m.combo : 0);
    a.c.traits.forEach((t) => {
      if (t.k === 'lowHpAtk' && a.hp < a.maxHp / 2) pct += t.pct;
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
  function hitBlock(b, a, m) {
    b.hp--; b.pop = 1;
    if (b.hp <= 0) {
      b.alive = false;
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
    // 仲間にふれる（ハーモニー：その1回の威力 +10%・1回に1人1度）
    for (const o of st.allies) {
      if (o === a || !o.alive || m.touched.has(o)) continue;
      if (dist(a, o) < r + o.r) {
        m.touched.add(o);
        m.chainPct += 10;
        ui('float', o.x, o.y - 34, 'ハーモニー +10%', '#a8f0ff');
        burst(o.x, o.y, '#bff6ff', 6);
        if (a.c.traits.some((t) => t.k === 'harmonyNote') && fillNotes(o, 1)) { ui('float', o.x, o.y - 52, 'ノーツ+1', '#ffe066'); ui('notes', null, [o]); }
      }
    }
    // しっぽの光
    if (Math.random() < 0.6) st.fx.parts.push({ x: a.x + rnd(-6, 6), y: a.y + rnd(-6, 6), vx: 0, vy: 0, life: 0.35, max: 0.35, col: MC.EL[a.c.el].col, k: 'trail', s: rnd(4, 7) });
    return sp < 22 || m.t > 7;
  }
  function hitEnemyBy(m, e) {
    const a = m.a;
    damageEnemy(e, a, m.mul * (m.pierce && !m.skill ? 1.15 : 1), { m, pierce: m.pierce });
    MC.Sound.note(m.hitN++, false);
    e.jelly = 1;
    popFx(m, (a.x + e.x) / 2, (a.y + e.y) / 2, MC.EL[a.c.el].col, 'enemy');
    st.stopT = Math.max(st.stopT, e.E.boss ? 70 : 45);
    if (m.echo && e.alive) {
      const ee = e;
      wait(120).then(() => { if (st && ee.alive) { damageEnemy(ee, a, m.echo, { m }); MC.Sound.note(m.hitN++, true); ice(ee.x, ee.y); } });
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
      for (const o of [...st.enemies.filter((e) => e.alive), ...st.blocks.filter((b) => b.alive), ...st.allies.filter((o) => o !== a && o.alive)]) {
        const d = dist(a, o);
        if (d < a.r + o.r) {
          const nx = d ? (a.x - o.x) / d : 0, ny = d ? (a.y - o.y) / d : 1;
          a.x += nx * (a.r + o.r - d + 1); a.y += ny * (a.r + o.r - d + 1);
          moved = true;
        }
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
    while (st && st.fx.projs.length) await wait(60);
    if (!st) return;
    st.prevRole = a.c.role;
    // 拍が進む
    st.beat++;
    st.turn = (st.allies.indexOf(a) + 1) % st.allies.length;
    ui('refresh');
    // ウェーブを倒した？
    if (!st.enemies.some((e) => e.alive)) {
      await wait(750);
      if (!st) return;
      if (st.waveIdx + 1 < st.S.waves.length) {
        st.enemies = st.enemies.filter((e) => e.alive);
        await nextWave();
        if (!st) return;
      } else return win();
    }
    if (st.beat % MC.BEATS === 0) {
      await enemyPhase();
      if (!st || st.phase === 'end') return;
    }
    beginTurn();
  }

  // ── 敵の番（小節の終わり） ──
  async function enemyPhase() {
    st.phase = 'enemy';
    ui('refresh');
    await wait(250);
    const list = st.enemies.filter((e) => e.alive);
    for (const e of list) {
      if (!st) return;
      if (!e.alive) continue;
      if (e.E.rage) { e.rage = Math.min(5, e.rage + 1); ui('float', e.x, e.y - e.r - 26, '攻撃↑', '#ff9f43'); }
      if (e.E.summon) {
        e.summonN++;
        if (e.summonN % e.E.summon === 0 && st.enemies.filter((x) => x.alive && !x.E.boss).length < 3) {
          const spots = [[50, 270], [310, 270], [180, 300], [90, 330], [270, 330]];
          const free = spots.filter(([x, y]) => !st.enemies.some((o) => o.alive && Math.hypot(o.x - x, o.y - y) < 60) && !st.allies.some((o) => Math.hypot(o.x - x, o.y - y) < 50));
          if (free.length) {
            const [x, y] = free[Math.floor(Math.random() * free.length)];
            spawnEnemy('onpu', ['flare', 'tide', 'terra'][Math.floor(Math.random() * 3)], x, y, st.S.lv);
            ui('float', e.x, e.y - e.r - 10, '仲間を呼んだ', '#ffb3e0');
            await wait(400);
          }
        }
      }
      e.cd--;
      if (e.cd <= 0) {
        e.cd = e.cdMax;
        e.lunge = 1;
        MC.Sound.enemy();
        await wait(260);
        if (!st) return;
        enemyAttack(e);
        ui('refresh');
        await wait(420);
      }
    }
    if (!st) return;
    // 小節が終わる
    st.measure++;
    st.teamDef = st.teamDef.filter((b) => b.until > st.beat);
    st.teamAtk = st.teamAtk.filter((b) => b.until > st.beat);
    if (!aliveAllies().length) { await wait(400); return lose(); }
    ui('measure', st.measure);
    ui('refresh');
    await wait(200);
  }
  function enemyAttack(e) {
    const alive = aliveAllies();
    if (!alive.length) return;
    let targets;
    if (e.E.hit === 'all') targets = alive;
    else {
      const w = alive.map((a) => (a.c.role === 'def' ? 3 : 1));
      let r = Math.random() * w.reduce((s, x) => s + x, 0);
      let pick = alive[0];
      for (let i = 0; i < alive.length; i++) { r -= w[i]; if (r <= 0) { pick = alive[i]; break; } }
      targets = [pick];
    }
    const defPct = activeSum(st.teamDef);
    let cut = 1;
    if (st.barrier && st.barrier.n > 0) { cut *= 1 - st.barrier.cut / 100; st.barrier.n--; if (!st.barrier.n) st.barrier = null; }
    const raw = e.atk * (1 + 0.15 * e.rage) * (e.E.hit === 'all' ? 0.7 : 1);
    targets.forEach((a) => {
      const d = Math.max(1, Math.round(raw * 200 / (200 + a.s.def * (1 + defPct / 100)) * cut * rnd(0.92, 1.08)));
      a.hp = Math.max(0, a.hp - d);
      a.hurtT = 1;
      ui('hurt', a, d);
      if (a.hp <= 0) { a.alive = false; st.log.ko = true; }
    });
    MC.Sound.hurt();
    st.fx.shake = Math.max(st.fx.shake, 6);
  }

  // ── おしまい ──
  function finish(win) {
    st.phase = 'end';
    st.mover = null;
    const S = st.S;
    let stars = 0, xeva = 0, gem = 0, first = false, exp = [], starRw = [];
    if (win) {
      stars = 1 + (st.log.ko ? 0 : 1) + (st.measure <= S.par ? 1 : 0);
      first = MC.Save.stars(st.stageId) === 0;
      xeva = first ? S.xeva[0] : S.xeva[1];
      gem = first ? MC.FIRST_GEM : 0;   // ★ 12-15 はじめてのクリアで 💎5
      MC.Save.setStars(st.stageId, stars);
      exp = st.allies.map((a) => ({ id: a.id, ...MC.Save.addExp(a.id, S.exp) }));
      MC.Save.write();
      starRw = MC.Save.claimStarRw();   // ★ 12-15 星を集めたごほうび
      try { if ((xeva > 0 || gem > 0) && window.X2) X2.earn(gem ? { xeva, gem } : { xeva }, `MagiCadenza ${st.stageId} ${first ? 'はじめての' : ''}クリア`); } catch (e) { /* 試作 */ }
    }
    // MVP＝いちばんダメージを出した子
    let mvp = st.allies[0].id, best = -1;
    Object.entries(st.log.dmg).forEach(([id, d]) => { if (d > best) { best = d; mvp = id; } });
    st.result = { win, stars, xeva, gem, first, exp, starRw, mvp, measure: st.measure, par: S.par, ko: st.log.ko, stageId: st.stageId };
    ui('result', st.result);
  }
  async function win() { MC.Sound.win(); finish(true); }
  async function lose() { if (!st || st.phase === 'end') return; MC.Sound.lose(); finish(false); }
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
      const alive = aliveAllies();
      const hpRate = alive.reduce((s, a) => s + a.hp / a.maxHp, 0) / alive.length;
      const foes = st.enemies.filter((e) => e.alive);
      let i = -1;
      if (hpRate < 0.55) i = pick((t) => t.t === 'heal');
      if (i < 0 && foes.some((e) => e.rage >= 2)) i = pick((t) => t.t === 'clear');
      if (i < 0 && st.beat % MC.BEATS === MC.BEATS - 1 && foes.some((e) => e.cd <= 1)) i = pick((t) => t.t === 'guard' || t.t === 'shield');
      st.sel = i >= 0 ? i : defaultSel(me);
    }
    ui('refresh');
    await wait(260);
    if (!st || !st.auto || st.phase !== 'aim' || st.cur !== me) return;
    const foes = st.enemies.filter((e) => e.alive);
    if (!foes.length) return;
    const boss = foes.find((e) => e.E.boss);
    const t = boss || foes.reduce((p, e) => (e.hp < p.hp ? e : p), foes[0]);
    const ang = Math.atan2(t.y - me.y, t.x - me.x) + rnd(-0.12, 0.12);
    B.launch(Math.cos(ang), Math.sin(ang), 0.9);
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
    // 光の弾
    st.fx.projs = st.fx.projs.filter((p) => {
      p.t += dt;
      const k = Math.min(1, p.t / p.dur);
      const ex = p.e.x, ey = p.e.y;
      p.x = p.sx + (ex - p.sx) * k; p.y = p.sy + (ey - p.sy) * k - Math.sin(k * Math.PI) * 60;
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
  };
})(window.MC);
