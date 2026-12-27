// MagiBurst II — 戦いのしくみ（画面と音は持たない。状態 G はふつうの JSON にできる＝途中から続き・機械の試し打ち）
//   Eng.create(ステージ, 編成) → G ／ Eng.shoot(G, 角度, フルバースト) ／ Eng.step(G, 秒) ／ Eng.predict(G, 角度)＝ねらいの線
//   起きたことは G.ev に入る（draw.js・hud.js・sound.js が見る）。G.phase：intro → aim → (cut) → move → enemy → aim … → win／lose
//   ★ 2026-12-21 ご指定：エーテルは拾った回だけ・つぎの WAVE へは早く（番の子も先に入れかわる）・その WAVE のボスがみんなたおれたら、小さな敵は引きあげる
// ★ 運で決まることは入れない（同じ状態から同じ向きにはじけば、同じ結果になる）
// ★ 2026-12-21 ご指定「マルチでは HP や止まる位置や打つ方向などを、すべて同期」：sin・cos・atan2・exp・hypot は、機種（ブラウザ）ごとに
//   さいごのけたがちがうことがあり、はね返りをくり返すと大きなずれになる → 足し算とかけ算だけの式で計算する（どの機種でも同じ答え）。
//   この箱の中の Math は、ぜんぶこれを使う
window.MB.DMath = (function (N) {
  'use strict';
  const PI = 3.141592653589793, H = 1.5707963267341256, L = 6.077100506506192e-11;   // π/2 を2つに分けたもの（引き算でけたが落ちないように）
  const ks = (x) => { const z = x * x; return x + x * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); };
  const kc = (x) => { const z = x * x; return 1 - 0.5 * z + z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 - z * 1.13596475577881948265e-11))))); };
  const turn = (x, q) => { const k = N.round(x / (PI / 2)), r = x - k * H - k * L; switch ((((k + q) % 4) + 4) % 4) { case 0: return ks(r); case 1: return kc(r); case 2: return -ks(r); default: return -kc(r); } };
  const A = [3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.11111104054623557880e-1, 9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2, 4.97687799461593236017e-2, -3.65315727442169155270e-2, 1.62858201153657823623e-2];
  function atan(x) {   // x ≧ 0
    let hi = 0;
    if (x >= 2.4375) { hi = 1.5707963267948966; x = -1 / x; } else if (x >= 1.1875) { hi = 0.9827937232473290; x = (x - 1.5) / (1 + 1.5 * x); } else if (x >= 0.6875) { hi = 0.7853981633974483; x = (x - 1) / (x + 1); } else if (x >= 0.4375) { hi = 0.4636476090008061; x = (2 * x - 1) / (2 + x); }
    const z = x * x;
    let s = 0;
    for (let i = 10; i >= 0; i--) s = A[i] + z * s;
    return hi + (x - x * z * s);
  }
  function atan2(y, x) {
    if (x === 0 && y === 0) return 0;
    const a = x === 0 ? PI / 2 : atan(N.abs(y / x)), b = x < 0 ? PI - a : a;
    return y < 0 ? -b : b;
  }
  function exp(x) {
    let n = 0;
    while (N.abs(x) > 0.5) { x /= 2; n++; }
    let s = 1;
    for (let i = 14; i > 0; i--) s = 1 + (x / i) * s;
    while (n--) s *= s;
    return s;
  }
  return { PI, abs: N.abs, min: N.min, max: N.max, round: N.round, floor: N.floor, ceil: N.ceil, sqrt: N.sqrt, sign: N.sign, sin: (x) => turn(x, 0), cos: (x) => turn(x, 1), atan2, exp, hypot: (x, y) => N.sqrt(x * x + y * y) };   // ルートは、どの機種でも同じ
})(Math);

(function (MB) {
  'use strict';
  const Math = MB.DMath;
  const W = 720, H = 960, L = 26, T = 26, R = 694, B = 934, BR = 40;   // 盤（px）・壁の内がわ・味方の半径
  MB.BOARD = { W, H, L, T, R, B, BR };
  // はじく速さ＝base＋spd×スピード。おそくなり方＝速さ×fr＋dec（毎秒）
  // ★ 2026-12-18 ご指定「ふつうの子はおそく、ダッシュやスピードモード持ちは速くて、おそくならなさすぎる」→ ふつうの子を速く・1回で進む長さの差を 2.6倍から 1.4倍ほどに
  const V = { base: 2250, spd: 7.5, fr: 0.3, dec: 440, max: 4000, stop: 80 };
  const BUB = 0.62;          // 泡（Bubbly Gift）の中：おそくなり方が 0.62倍
  const PIERCE = 1.5;        // PIERCE は通りぬける1回ごとに当たる → 1回を重く
  const CB_UP = 0.35, CB_PER = 2;          // カウントブーストウォール：1回ごとに ＋35%・1つの壁で2回まで
  const CH = (n) => Math.min(3, (1 + n) / 3); // 連鎖の印：はじめ 3分の1 → 同じ回に当てるほど上がって、9回目から 3倍
  const CRUSH = 0.2, FBD = 2;                 // クラッシュ：HP が2割まで・FB 遅延：2ターン
  const PLATE = 46, JUDGE = 0.1;              // 天秤の皿の半径・判決が返ったときの、ボスへのダメージ（HP の割合）
  const WARP_R = 34, MINE_R = 22, BALL_R = 26, RING_R = 170, LASER_W = 24, ORB_R = 22, BOX = 30, CORE = 0.46;   // BOX＝花の箱の半分・CORE＝内がわの弱点の位置（体の半径の何倍か）
  Object.assign(MB, { CB_UP, CB_PER, CHAIN: CH });
  MB.GEO = { PLATE, WARP_R, MINE_R, BALL_R, RING_R, LASER_W, ORB_R, BOX, CORE };
  const GUARD = 0.1;         // 守りのある敵に通るダメージ
  const RUB = 0.988;         // 敵ではね返るたびに、少しだけおそくなる（すきまに入りっぱなしにならないように）
  // ★ 2026-12-22 ご指定「どの角度から入っても、できるだけ抜けずに挟まれるように」・★ 2026-12-28 ご報告「挟まれないことがある」→ 作り直し（下の「はさまり」）
  //   ★ 同じ日のご指定「挟まって倒せるくらいにしたいので、当たる回数は多めでよい」→ 小さな敵どうし・小さな敵と壁なら、どちらかをたおすまで続ける（長くても NIP_S 秒）
  //   NIP_W＝向かいの面までの、球が動ける長さがこれより短い所を「すきま」とみる・ボスがいるすきまは、NIP_T 秒と NIP_N 回はさまったら（長くても NIP_L 秒）、入ってきた向きへ抜ける
  //   NIP_M＝口の角に当たったときに中へ引きこむ、ずれの長さ・NIP_C＝どこにもふれずに通りぬけるだけのときもはさまる、すきまの長さ
  const NIP_W = 112, NIP_T = 0.45, NIP_N = 14, NIP_L = 1, NIP_S = 1.4, NIP_M = 38, NIP_C = 96;
  const RUN = 4000;          // 助走ブーストM：この長さ（px）走ると 2倍
  const CD = 0.04;           // 同じ敵に続けて当たるときの、いちばん短い間
  const hyp = Math.hypot;
  const PW = (id, k, i) => MB.byId(id)[k].pw[i || 0][0];   // 威力（攻撃の何倍）＝data.js の pw。画面に出す数字と同じもの
  const has = (a, k) => a.ab.includes(k);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const Eng = MB.Engine = { V, VER: 5 };

  const ev = (G, t, d) => { G.ev.push(Object.assign({ t }, d || {})); };
  const stage = (G) => MB.STAGES[G.st];
  const world = (G) => MB.WORLDS[stage(G).world];
  const alive = (e) => e.hp > 0 && !e.late && !e.hid;
  Eng.alive = alive;
  /** この WAVE に、まだたおしていない敵がいるか（いまは消えている敵も数える） */
  const remain = (G) => G.en.some((e) => e.hp > 0 && !e.late);

  // ── 敵の形 ── r＝半分の大きさ・q＝角の丸み。まる（小さな敵）は q＝r、四角（ボスと石だたみの敵）は q＜r。式は同じ
  /** 点から敵のふちまでの長さ（中にいるとマイナス） */
  const sd = (e, x, y) => { const i = e.r - e.q, ax = Math.abs(x - e.x) - i, ay = Math.abs(y - e.y) - i; return hyp(Math.max(ax, 0), Math.max(ay, 0)) + Math.min(Math.max(ax, ay), 0) - e.q; };
  /** その点での、外向きの向き */
  const nrm = (e, x, y) => {
    const i = e.r - e.q, dx = x - e.x, dy = y - e.y, ax = Math.abs(dx) - i, ay = Math.abs(dy) - i, sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    if (ax <= 0 && ay <= 0) return ax > ay ? [sx, 0] : [0, sy];
    const px = Math.max(ax, 0) * sx, py = Math.max(ay, 0) * sy, d = hyp(px, py) || 1;
    return [px / d, py / d];
  };
  /** 向き (nx, ny) に見たときの、半分のはば */
  const ext = (e, nx, ny) => (e.r - e.q) * (Math.abs(nx) + Math.abs(ny)) + e.q;
  const isSq = (e) => e.q < e.r;
  Eng.sd = sd;

  // ── はじまり ──
  /** o.mx＝持っている完凸のキャラの数（WAVE CLEAR の回復がふえる・★ 2026-12-22） */
  Eng.create = function (stId, team, o) {
    const al = team.map((m) => {
      const c = MB.byId(m.id), s = MB.stats(m.id, m.lv, m.awk);
      return { id: m.id, el: c.el, ty: c.type, ro: c.role, lv: m.lv, sk: m.sk || 1, hp: s.hp, atk: s.atk, spd: s.spd, ab: c.ab.slice(), x: 0, y: 0, fb: c.fb.turn, fbM: c.fb.turn, bar: 0, mines: 0, eth: 0, chg: 0, sm: 0 };
    });
    const hp = al.reduce((n, a) => n + a.hp, 0), sup = al.filter((a) => a.ro === 'sup').length;
    al.forEach((a) => { a.fb = Math.max(0, a.fb - sup); });   // サポーター：みんなの FULL BURST がたまって始まる
    const G = {
      v: Eng.VER, st: stId, wave: -1, phase: 'intro', t: 0, wait: 0, turn: 0, who: 0, hp, hpMax: hp, wh: MB.waveHeal(team.map((m) => m.id), (o && o.mx) || 0), al, en: [], gim: {}, sh: null, fx: [], q: [], last: -1,
      stat: { hurt: {}, by: al.map(() => 0), best: 0, heal: 0 }, ev: [], adv: false,   // adv＝つぎの番の子へ、もう入れかわっている
    };
    placeAllies(G, null);
    nextWave(G);
    return G;
  };
  /** 保存する形（できごとは入れない） */
  Eng.save = (G) => JSON.stringify(G, (k, v) => (k === 'ev' ? [] : v));
  Eng.load = (j) => { const G = JSON.parse(j); G.ev = []; return G; };
  Eng.clone = (G) => Eng.load(Eng.save(G));

  function placeAllies(G, pos) {
    const n = G.al.length;
    const P = pos || [[130, 800], [283, 862], [437, 862], [590, 800]];
    G.al.forEach((a, i) => { const p = P[i % P.length]; a.x = p[0]; a.y = p[1]; if (n < 3 && !pos) { a.x = 240 + i * 240; a.y = 840; } });
  }

  function nextWave(G) {
    const st = stage(G);
    G.wave++;
    const w = st.waves[G.wave];
    const rad = (d) => (d * Math.PI) / 180;
    G.en = w.en.map((d) => {
      const E = MB.ENEMY[d.k], s = MB.enemyStat(st, d);
      return {
        k: d.k, el: d.el, x: d.x, y: d.y, r: s.r, q: s.q, hp: s.hp, max: s.hp, atk: s.atk, boss: !!E.boss, race: E.race || '', grav: d.grav || 0,
        w: d.w == null ? null : rad(d.w), wk: rad(d.wk || 0), core: !!d.core, late: !!d.late, ps: 0, psd: 0,
        sh: d.shield ? 1 : 0, shM: typeof d.shield === 'number' ? d.shield : 0, shC: 0,   // 光の守り：sh＝いまある・shM＝割れてからもどるまでのターン（0＝もどらない）
        tw: d.tw || 0,                                    // 双子の組の番号：同じショットで両方たおさないと、もどってくる
        bt: d.bt == null ? -1 : d.bt, hid: d.bt === 1,    // 拍子：bt＝0・1 が1ターンごとに入れかわって出る
        mv: d.mv || null, mi: 0,                          // 動く：[[x, y]…] を1ターンごとにまわる
        ch: !!d.chain, only: d.only || '', od: d.od || 0,   // 連鎖の印・only＝'d' じかだけ／'l' LINK だけ通る・od＝番号の封印
        at: (d.at || E.at).map(([k, n, c, p]) => ({ k, n, c, p })),
      };
    });
    const g = w.gim || {};
    G.gim = {
      warps: (g.warps || []).map((p) => ({ x: p.x, y: p.y })),
      dw: (g.dw || []).map((p) => ({ ...p })), slow: (g.slow || []).map((p) => ({ ...p })),
      mines: (g.mines || []).map((p) => ({ x: p.x, y: p.y, on: true })),
      blocks: (g.blocks || []).map((p) => ({ ...p })),
      balls: (g.balls || []).map((p) => ({ ...p, on: true })),
      boxes: (g.boxes || []).map((p) => ({ x: p.x, y: p.y, on: true })),   // 花の箱：当たると、はね返って消える
      orbs: (g.orbs || []).map((p) => ({ x: p.x, y: p.y, on: true })),     // エーテル：拾って、守りのある敵に当てる
      tint: (g.tint || []).map((p) => ({ ...p })),                          // 色の壁：c＝red（じかに当てる力）・blue（リンクスキル）
      ice: (g.ice || []).map((p) => ({ ...p })),                            // 氷の壁：g＝0・1 が1ターンごとに入れかわって立つ
      cb: (g.cb || []).map((p) => ({ ...p })),                              // カウントブーストウォール
      flip: !!g.flip,                                                       // ウォールチェンジ：当たった壁の色が、赤と青で入れかわる
      spin: !!g.spin,                                                       // ルーレット：色の壁が1ターンごとに、となりの壁へ移る
    };
    // 天秤：p＝左右の皿・plan＝ボスがのせる重り [皿, 重さ]…・d＝左が重いほど大きい・i＝つぎの重り
    G.sc = g.scale ? { p: g.scale.p.map((q) => ({ ...q })), plan: g.scale.plan.map((q) => q.slice()), i: 0, d: 0 } : null;
    if (G.sc) weigh(G);
    G.zn = g.zone ? { y: g.zone.slice(), i: 0 } : null;   // ★ 2026-12-26 業火・大波の線：1回ごとに、つぎの線へ進む
    G.beat = 0;
    G.al.forEach((a) => { a.eth = 0; });
    G.last = -1;
    if (w.al) placeAllies(G, w.al);
    unstick(G);
    const boss = G.en.some((e) => e.boss);
    ev(G, 'wave', { n: G.wave + 1, max: st.waves.length, boss });
    G.al.forEach((a, i) => {
      if (has(a, 'barrier')) { const n = MB.num(MB.AB.barrier.num, a.lv, a.sk); a.bar = Math.max(a.bar, n); ev(G, 'barrier', { i, n }); }
      if (has(a, 'superms')) { a.mines = Math.max(a.mines, 4); ev(G, 'pick', { i, x: a.x, y: a.y, n: a.mines }); }
      if (has(a, 'speedmode')) a.sm = 2;
      if (w.fbFull) a.fb = 0;
      if (boss && has(a, 'pray')) heal(G, i, MB.num(MB.AB.pray.num, a.lv, a.sk), '治癒の祈り');
    });
    G.phase = 'intro';
    G.wait = boss ? 1.3 : G.wave ? 0.6 : 0.9;
  }

  let main = null;   // 号令のあいだ：はじいた子のショット（ほかの3人を動かしているあいだだけ入る）
  /** 天秤：ボスが、つぎの重りをのせる */
  function weigh(G) { const c = G.sc, [s, w] = c.plan[c.i % c.plan.length]; c.i++; c.d += s ? -w : w; ev(G, 'weigh', { s, w, by: 'boss', x: c.p[s].x, y: c.p[s].y }); }
  /** ★ 2026-12-26 業火（blaze＝線より上が焼ける）・大波（flood＝線より下がのまれる）の、つぎの線（n＝何回さきか） */
  const zoneY = (G, k, n) => (G.zn ? G.zn.y[Math.min(G.zn.i + (n || 0), G.zn.y.length - 1)] : k === 'blaze' ? 430 : 530);
  const inZone = (G, k, a, n) => (k === 'blaze' ? a.y < zoneY(G, k, n) : a.y > zoneY(G, k, n));
  Eng.zoneY = zoneY; Eng.inZone = inZone;
  /** 番号の封印：もっと小さい番号の敵が、まだいるか */
  const locked = (G, e) => e.od > 0 && G.en.some((q) => q.od > 0 && q.od < e.od && q.hp > 0 && !q.late);
  Eng.locked = locked;
  /** いま、守りで1割しか通らないか（kind＝direct・link・linkN・fb） */
  function guarded(G, e, kind) {
    const lk = kind === 'link' || kind === 'linkN';
    if (e.sh || locked(G, e)) return true;
    if (e.only === 'd' && lk) return true;
    if (e.only === 'l' && kind === 'direct') return true;
    const m = main || G.sh;
    return !!(G.sc && !(m && m.open));
  }

  /** 重なりをほどく（味方が敵・ブロック・味方の上で止まったとき） */
  function unstick(G) {
    for (let it = 0; it < 24; it++) {
      let moved = false;
      G.al.forEach((a, i) => {
        G.en.forEach((e) => {
          if (!alive(e)) return;
          const s = sd(e, a.x, a.y);
          if (s < BR + 2) { const [nx, ny] = nrm(e, a.x, a.y); a.x += nx * (BR + 2 - s); a.y += ny * (BR + 2 - s); moved = true; }
        });
        solids(G).forEach((b) => {
          const q = near(b, a.x, a.y), dx = a.x - q.x, dy = a.y - q.y, d = hyp(dx, dy);
          if (d < BR) {
            if (d > 0.01) { a.x = q.x + (dx / d) * (BR + 1); a.y = q.y + (dy / d) * (BR + 1); } else a.y = b.y + b.h + BR + 1;
            moved = true;
          }
        });
        G.al.forEach((c, j) => {
          if (j <= i) return;
          const dx = c.x - a.x, dy = c.y - a.y, d = hyp(dx, dy) || 0.01, m = BR * 1.9;
          if (d < m) { const k = (m - d) / 2 + 0.5, ux = d < 0.02 ? 1 : dx / d, uy = d < 0.02 ? 0 : dy / d; a.x -= ux * k; a.y -= uy * k; c.x += ux * k; c.y += uy * k; moved = true; }
        });
        a.x = clamp(a.x, L + BR, R - BR);
        a.y = clamp(a.y, T + BR, B - BR);
      });
      if (!moved) break;
    }
  }
  const boxRect = (q) => ({ x: q.x - BOX, y: q.y - BOX, w: BOX * 2, h: BOX * 2, box: q });
  /** はね返る箱（石のブロックと、まだある花の箱） */
  const solids = (G) => G.gim.blocks.concat(G.gim.ice.filter((q) => q.g === G.beat % 2), G.gim.boxes.filter((q) => q.on).map(boxRect));
  const near = (b, x, y) => ({ x: clamp(x, b.x, b.x + b.w), y: clamp(y, b.y, b.y + b.h) });

  // ── 回復・ダメージ ──
  function heal(G, i, n, why) {
    const v = Math.min(n, G.hpMax - G.hp);
    G.hp += v;
    G.stat.heal += v;
    ev(G, 'heal', { i, n, why, x: G.al[i].x, y: G.al[i].y });
  }
  /** 味方 i が受ける。kind＝内わけの名前（shot・doom・dw・mine…） */
  function hurt(G, i, base, kind, el) {
    const a = G.al[i];
    let m = el ? MB.hurtMul(el, a.el) : 1;
    if (has(a, 'allres')) m *= 0.75;
    if (a.ro === 'def') m *= 0.85;
    let d = Math.round(base * m);
    if (d <= 0) return;
    let g = 0;
    if (a.bar > 0) { g = Math.min(a.bar, d); a.bar -= g; d -= g; }
    G.hp = Math.max(0, G.hp - d);
    G.stat.hurt[kind] = (G.stat.hurt[kind] || 0) + d;
    ev(G, 'hurt', { i, n: d, g, kind, x: a.x, y: a.y });
  }

  const TINT = { red: [1.5, 1], blue: [1, 3] };
  /** 敵 ei に当てる。kind＝direct（じか）・link（LINK・SUB の属性つき）・linkN（無属性）・fb。p＝攻撃の何倍 */
  function hitEnemy(G, o, ei, p, kind, weak, x, y, v) {
    const a = G.al[o], e = G.en[ei], s = G.sh, w = world(G);
    if (!e || !alive(e)) return 0;
    const el = kind === 'linkN' ? 1 : MB.elemMul(a.el, e.el), gd = guarded(G, e, kind);
    let m = p * el;
    if (gd) m *= GUARD;
    const tm = s && s.tint ? (stage(G).tintM || TINT)[s.tint] : null;   // 色の壁：[じかに当てる力, リンクスキル]
    if (kind === 'link' || kind === 'linkN') {
      m *= w.link;
      if (a.ro === 'sht') m *= 1.15;
      if (tm) m *= tm[1];
      m *= MB.skMul(a.sk);
      if (has(a, 'fsboost')) m *= 1.5;
      if (has(a, 'fsboostM')) m *= 2;
    } else {
      const mine = o === G.who && s;
      if (kind === 'direct') { m *= w.direct; if (a.ro === 'atk') m *= 1.15; if (mine && tm) m *= tm[0]; if (mine && s.cb) m *= 1 + CB_UP * s.cb; } else m *= MB.skMul(a.sk);
      if (weak) m *= has(a, 'weakkiller') ? 3 : 2;
      if (e.grav && has(a, 'gravkiller')) m *= 1.5;
      if (G.last === ei && has(a, 'counterkiller')) m *= 1.5;
      if (e.ps > 0 && has(a, 'poisonkiller')) m *= 1.5;
      if (!e.boss && has(a, 'mobkiller')) m *= 1.5;
      if (e.boss && has(a, 'bosskillerM')) m *= 2;
      if (e.race === 'nether' && has(a, 'netherkillerM')) m *= 2;
      if (e.race === 'hourai' && has(a, 'houraikillerM')) m *= 2;
      if (e.hp >= e.max / 2 && has(a, 'vital')) m *= 1.5;
      if (e.hp <= e.max / 2 && has(a, 'fatalkillerM')) m *= 2;
      if (mine && s.first === ei && has(a, 'firstkiller')) m *= 1.5;
      if (mine && has(a, 'combokillerM')) {
        if (s.cId === ei) s.cN++; else { s.cId = ei; s.cN = 0; }
        m *= 1 + Math.min(1, 0.25 * s.cN);
      }
      if (G.hp <= G.hpMax / 2 && has(a, 'sokojikara')) m *= 1.5;
      if (G.hp >= G.hpMax / 2 && has(a, 'aura')) m *= 1.5;
      if (has(a, 'superaw')) m *= 1 + 0.1 * G.gim.warps.length;
      if (a.chg > 0) m *= 1.5;
      if (mine) {
        m *= s.mul;
        if (s.dwB) m *= 1.3;
        if (s.up) m *= s.up;
        if (has(a, 'wallboostM')) m *= 1 + Math.min(1, 0.2 * s.walls);
        if (has(a, 'runboostM')) m *= 1 + Math.min(1, (s.dist || 0) / RUN);
      }
      if (kind === 'direct' && a.mines > 0) { a.mines--; m *= 1.5; ev(G, 'boom', { x, y }); }
    }
    if (e.ch) {   // 連鎖の印：この回に、じかに当てた数だけ強くなる
      const c = s ? s.ch[ei] || 0 : 0;
      m *= CH(c);
      if (s && kind === 'direct') { s.ch[ei] = c + 1; if (c < 8) ev(G, 'chain', { e: ei, n: c + 1, x: e.x, y: e.y }); }
    }
    const d = Math.max(1, Math.round(a.atk * m));
    e.hp -= d;
    G.stat.by[o] += d;
    if (s) { s.dmg += d; s.hits++; }
    ev(G, 'hit', { e: ei, o, n: d, weak: !!weak, kind, x, y, good: el > 1, bad: el < 1 || gd, gd, v });
    if (e.hp <= 0) { e.hp = 0; ev(G, 'ko', { e: ei, x: e.x, y: e.y, boss: e.boss }); }
    return d;
  }

  // ── はじく ──
  Eng.canFb = (G) => G.al[G.who].fb <= 0;
  /** ★ 2026-12-21 ご指定：はじかないで1ターン使う（マルチプレイの時間切れ）→ すぐ敵の番 */
  Eng.pass = function (G) {
    if (G.phase !== 'aim') return false;
    ready(G, 0, false);
    G.sh.on = false;
    ev(G, 'pass', { i: G.who });
    endShot(G);
    return true;
  };
  Eng.shoot = function (G, ang, useFb) {
    if (G.phase !== 'aim') return false;
    const a = G.al[G.who];
    const fb = !!useFb && a.fb <= 0;
    ready(G, ang, fb);
    if (fb) { a.fb = a.fbM; a.fbU = true; G.phase = 'cut'; G.wait = 1.0; ev(G, 'cut', { i: G.who }); } else launch(G);
    return true;
  };
  /** 1人ぶんのショット。n0・nt＝はさまり始めた時と、さいごにはさまった時・nk＝そのすきま・nd＝抜けていく向き・nc＝はさまってから当たった回数・ins と cds＝敵ごとの「いま通りぬけ中」「続けて当たるまでの間」・sb＝もう出した SUB LINK */
  const shotOf = (i, ang, fb) => ({ o: i, ang, fb, vx: 0, vy: 0, on: true, walls: 0, hits: 0, dmg: 0, tl: [], lk: [], sb: [], n0: 0, nt: -1, nk: '', nd: 0, nc: 0, ins: {}, cds: {}, first: -1, cId: -1, cN: 0, dr: 0, dwB: false, grU: false, slU: false, bub: false, mul: 1, tint: '', rays: 0, tc: false, t: 0, wz: -1, dwT: 0, dist: 0, up: 0, cb: 0, cbN: {}, ch: {}, open: false, pl: [false, false], pin: [false, false] });
  function ready(G, ang, fb) {
    const a = G.al[G.who];
    G.sh = shotOf(G.who, ang, fb);
    G.sh.open = !!(G.sc && G.sc.d === 0);
    if (G.sc) G.sc.p.forEach((q, k) => { G.sh.pin[k] = hyp(a.x - q.x, a.y - q.y) < BR * 0.4 + PLATE; });   // はじめから上にいる皿は、いちど出てから
  }
  /** その子の、いまのスピード（アビリティこみ） */
  Eng.speedOf = function (G, i) {
    const a = G.al[i];
    let sp = a.spd;
    if (has(a, 'dash')) sp *= 1.5;
    if (has(a, 'speedmode') && a.sm > 0) sp *= 1.5;
    if (has(a, 'aura') && G.hp >= G.hpMax / 2) sp *= 1.5;
    if (has(a, 'superaw')) sp *= 1 + 0.1 * G.gim.warps.length;
    return sp;
  };
  function launch(G) {
    const a = G.al[G.who], s = G.sh;
    let sp = Eng.speedOf(G, G.who);
    if (s.fb && a.id === 'rion') sp *= 1.6;
    const v = Math.min(V.max, V.base + V.spd * sp);
    s.vx = Math.cos(s.ang) * v;
    s.vy = Math.sin(s.ang) * v;
    s.co = null;
    G.phase = 'move';
    ev(G, 'launch', { i: G.who, fb: s.fb });
    if (s.fb && FB[a.id].go) FB[a.id].go(G, G.who);
  }

  function boost(G, k) {
    const s = G.sh, v = hyp(s.vx, s.vy) || 1, n = Math.min(V.max, v * k);
    s.vx *= n / v; s.vy *= n / v;
  }

  /** 球が1コマ進む */
  function moveBall(G, dt) {
    const s = G.sh, b = G.al[G.who];
    let v = hyp(s.vx, s.vy);
    // 重力バリア
    let inG = false;
    if (!s.free) G.en.forEach((e) => { if (e.grav && alive(e) && sd(e, b.x, b.y) < e.grav + BR * 0.4) inG = true; });
    if (inG) {
      if (has(b, 'sgrav')) { if (!s.grU) { s.grU = true; boost(G, 1.5); ev(G, 'up', { i: G.who, w: 'スピードアップ' }); } }
      else if (!has(b, 'agrav')) { const k = Math.exp(-3.6 * dt); s.vx *= k; s.vy *= k; if (!s.gT || s.t - s.gT > 0.4) { s.gT = s.t; ev(G, 'grav', { x: b.x, y: b.y }); } }
    }
    v = hyp(s.vx, s.vy);
    const n = Math.max(1, Math.ceil((v * dt) / 8));
    for (let i = 0; i < n; i++) {
      b.x += (s.vx * dt) / n;
      b.y += (s.vy * dt) / n;
      s.dist = (s.dist || 0) + (v * dt) / n;
      touch(G, dt / n);
      if (!s.on) return;
    }
    v = hyp(s.vx, s.vy);
    const nv = v - (v * V.fr + V.dec) * (s.bub ? BUB : 1) * dt;
    if (nv <= V.stop) { s.vx = s.vy = 0; s.on = false; ev(G, 'stop', { i: G.who }); return; }
    s.vx *= nv / v; s.vy *= nv / v;
  }

  // ── はさまり ──
  // ・敵も壁も石も「四角のしん（半分の大きさ hx・hy）＋角の丸み q」→ 1つの式で、2つの面のすきま（面にまっすぐな向き・球が動ける長さ・向きあっている はば）が出る
  // ・すきまの面ではね返ったら、向かいの面の、向きあっている はばの中へ打ち返す（丸い敵どうしでも、横へこぼれない）。NIP_T 秒たったら、入ってきた向きへ抜けていく
  // ・口の角に当たったとき（nip の NIP_M）と、どこにもふれずに通りぬけるだけのとき（slip）も、中へ引きこむ
  const WALLS = { L: { k: 'L', x: L - 2000, y: H / 2, hx: 2000, hy: 4000, q: 0 }, R: { k: 'R', x: R + 2000, y: H / 2, hx: 2000, hy: 4000, q: 0 }, T: { k: 'T', x: W / 2, y: T - 2000, hx: 4000, hy: 2000, q: 0 }, B: { k: 'B', x: W / 2, y: B + 2000, hx: 4000, hy: 2000, q: 0 } };
  const body = (e, i) => ({ k: 'e' + i, b: e.boss, x: e.x, y: e.y, hx: e.r - e.q, hy: e.r - e.q, q: e.q });
  const slab = (q) => ({ k: 's' + q.x + '.' + q.y, x: q.x + q.w / 2, y: q.y + q.h / 2, hx: q.w / 2, hy: q.h / 2, q: 0 });
  /** 面 a から面 b を見たすきま → { ux, uy（b への向き）, px, py（通り道の向き）, T（球が動ける長さ）, lo, hi（向きあっている はば。通り道の目もり）, f（b にふれる所。ux・uy の目もり） } */
  function slit(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, gx = Math.abs(dx) - a.hx - b.hx, gy = Math.abs(dy) - a.hy - b.hy, sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    if (gx <= 0 && gy <= 0) return null;
    let ux = sx, uy = 0, px = 0, py = 1, d = gx, lo, hi;
    if (gx > 0 && gy > 0) { d = hyp(gx, gy); ux = (sx * gx) / d; uy = (sy * gy) / d; px = -uy; py = ux; lo = hi = (a.x + sx * a.hx) * px + (a.y + sy * a.hy) * py; }
    else if (gx > 0) { lo = Math.max(a.y - a.hy, b.y - b.hy); hi = Math.min(a.y + a.hy, b.y + b.hy); }
    else { ux = 0; uy = sy; px = 1; py = 0; d = gy; lo = Math.max(a.x - a.hx, b.x - b.hx); hi = Math.min(a.x + a.hx, b.x + b.hx); }
    return { ux, uy, px, py, T: d - a.q - b.q - BR * 2, lo, hi, f: b.x * ux + b.y * uy - b.hx * Math.abs(ux) - b.hy * Math.abs(uy) - b.q - BR };
  }
  /** 面 a の向かいになれる面（敵のほか、a が敵なら壁と石も）。すりぬける子には、石は入れない */
  function facing(G, a) {
    const l = [];
    G.en.forEach((e, i) => { if (alive(e) && a.k !== 'e' + i) l.push(body(e, i)); });
    if (a.k[0] === 'e') { l.push(WALLS.L, WALLS.R, WALLS.T, WALLS.B); if (!has(G.al[G.who], 'ablock')) G.gim.blocks.concat(G.gim.ice.filter((q) => q.g === G.beat % 2)).forEach((q) => l.push(slab(q))); }
    return l;
  }
  /** 面 a（球の所の外向き nx, ny）ではね返ったあとの、はさまり。(ox, oy)＝当たる前の向き・st＝いままでのはさまり { k, d, t（秒）, n（回） } → { k, dx, dy（新しい向き）, d（抜けていく向き）, len（向かいの面にふれるまで） } か null */
  function nipTo(G, a, x, y, nx, ny, ox, oy, st) {
    let z = null, top = -1e9;
    facing(G, a).forEach((b) => {
      const g = slit(a, b);
      if (!g || g.T < 0 || g.T > NIP_W) return;
      const n = nx * g.ux + ny * g.uy, c = x * g.px + y * g.py, off = c < g.lo ? g.lo - c : c > g.hi ? c - g.hi : 0;
      if (n < 0.7 || off > NIP_M || n * 100 - g.T <= top) return;
      const k = a.k < b.k ? a.k + b.k : b.k + a.k, w = ox * g.px + oy * g.py, on = st && st.k === k;
      const out = on && (a.b || b.b ? (st.t >= NIP_T && st.n >= NIP_N) || st.t > NIP_L : st.t > NIP_S);   // もう抜けるところか
      if (off > 24 && (on ? out : w * (c > g.hi ? 1 : -1) > -0.12)) return;   // 外へ出ていくところは、引きもどさない
      top = n * 100 - g.T; z = { g, c, k, w, on, out };
    });
    if (!z) return null;
    const { g, c, w } = z, d = z.on ? st.d : w < 0 ? -1 : 1, t = Math.max(3, g.f - x * g.ux - y * g.uy), q = Math.min(12, (g.hi - g.lo) / 2);
    const p = z.out ? d * Math.max(t * 1.2, 14) : clamp(c + d * Math.min(t * 0.4, 10), g.lo + q, g.hi - q) - c, m = hyp(t, p);
    return { k: z.k, d, len: m, dx: (g.ux * t + g.px * p) / m, dy: (g.uy * t + g.py * p) / m };
  }
  /** はね返ったあとに呼ぶ。a＝その面・(ox, oy)＝当たる前の速さ */
  function nip(G, a, nx, ny, ox, oy) {
    const s = G.sh, b = G.al[G.who], v = hyp(s.vx, s.vy) || 1, o = hyp(ox, oy) || 1, old = s.nt >= 0 && s.t - s.nt < Math.max(0.15, 180 / v);
    if (b.ty !== 'bounce') {   // 通りぬける子は、はさまらない。壁のすぐ前に敵がいるときだけ、そちらへ少し寄せる（前からの動き）
      const x = b.x + nx * 86, y = b.y + ny * 86, d = s.vx * nx + s.vy * ny, tx = s.vx - d * nx, ty = s.vy - d * ny, m = hyp(tx, ty), k = Math.max(0.03, Math.min((m / v) * 0.5, 0.4)), f = Math.sqrt(1 - k * k) * v;
      if (m / v > 0.03 && G.en.some((e) => alive(e) && sd(e, x, y) < BR)) { s.vx = nx * f + (tx / m) * k * v; s.vy = ny * f + (ty / m) * k * v; }
      return;
    }
    const z = nipTo(G, a, b.x, b.y, nx, ny, ox / o, oy / o, old ? { k: s.nk, d: s.nd, t: s.t - s.n0, n: s.nc } : null);
    if (!z) return;
    if (s.nk !== z.k || !old) { s.n0 = s.t; s.nk = z.k; s.nd = z.d; s.nc = 0; ev(G, 'nip', { i: G.who, x: b.x, y: b.y }); }
    s.nt = s.t; s.nc++;
    s.vx = z.dx * v; s.vy = z.dy * v;
  }
  /** せまいすきまの中を、どちらの面にもふれずに通りぬけるところか → 少しだけ曲げて、向かいあう面のどちらかにふれさせる { k, dx, dy, d } か null。(ox, oy)＝いまの向き */
  function slip(G, x, y, ox, oy) {
    const l = [];
    G.en.forEach((e, i) => { if (alive(e) && sd(e, x, y) < BR + NIP_C) l.push(body(e, i)); });
    if (!l.length) return null;
    for (let i = 0; i < l.length; i++) {
      const wl = [];
      if (x < L + BR + NIP_C) wl.push(WALLS.L); if (x > R - BR - NIP_C) wl.push(WALLS.R); if (y < T + BR + NIP_C) wl.push(WALLS.T); if (y > B - BR - NIP_C) wl.push(WALLS.B);
      if (!has(G.al[G.who], 'ablock')) G.gim.blocks.concat(G.gim.ice.filter((q) => q.g === G.beat % 2)).forEach((q) => { const p = near(q, x, y); if (hyp(x - p.x, y - p.y) < BR + NIP_C) wl.push(slab(q)); });
      for (const o of l.slice(i + 1).concat(wl)) {
        const a = l[i], g = slit(a, o);
        if (!g || g.T < 0 || g.T > NIP_C) continue;
        const c = x * g.px + y * g.py, p = ox * g.px + oy * g.py, w = p < 0 ? -1 : 1, u = ox * g.ux + oy * g.uy;
        if (c < g.lo - 5 || c > g.hi + 5) continue;
        const to = g.f - x * g.ux - y * g.uy, bk = g.T - to, len = (w > 0 ? g.hi - c : c - g.lo) + 22;   // to・bk＝o の面・a の面まで・len＝口を出るまで
        if (to < -2 || bk < -2 || (u > 0 ? to : bk) * Math.abs(p) <= Math.abs(u) * len) continue;   // このまま進めばふれる
        // 曲げる角度が小さいほうの面へ
        const h1 = to + 242 / (o.q + BR) + 2, h2 = bk + 242 / (a.q + BR) + 2, m1 = hyp(h1, len), m2 = hyp(h2, len);   // 242＝22²÷2：丸い面は、口のほうで少し引っこむ
        const q = (h1 * u + len * Math.abs(p)) / m1 > (-h2 * u + len * Math.abs(p)) / m2, h = q ? h1 : -h2, m = q ? m1 : m2;
        return { k: a.k < o.k ? a.k + o.k : o.k + a.k, d: w, len: m, dx: (g.ux * h + g.px * w * len) / m, dy: (g.uy * h + g.py * w * len) / m };
      }
    }
    return null;
  }

  function wallHit(G, side, pos, x, y, ox, oy) {
    const s = G.sh, b = G.al[G.who];
    s.walls++;
    ev(G, 'wall', { s: side, x, y });
    nip(G, WALLS[side], side === 'L' ? 1 : side === 'R' ? -1 : 0, side === 'T' ? 1 : side === 'B' ? -1 : 0, ox, oy);
    if (s.free) return;   // 号令で走る3人は、ギミックの壁を受けない
    const on = (l) => l.some((q) => q.s === side && pos >= q.a && pos <= q.b);
    if (on(G.gim.dw)) {
      if (has(b, 'adw') || has(b, 'superadw')) {
        if (has(b, 'superadw') && !s.dwB) { s.dwB = true; ev(G, 'up', { i: G.who, w: '攻撃 1.3倍' }); }
        ev(G, 'guard', { x, y });
      } else if (s.t - s.dwT > 0.08 || s.dwT === 0) { s.dwT = s.t || 0.001; ev(G, 'dw', { x, y }); hurt(G, G.who, MB.dwOf(stage(G), G.hpMax), 'dw'); }
    }
    if (on(G.gim.slow)) {
      if (has(b, 'aslow') || has(b, 'superaslow')) {
        if (has(b, 'superaslow') && !s.slU) { s.slU = true; boost(G, 1.5); ev(G, 'up', { i: G.who, w: 'スピードアップ' }); }
        ev(G, 'guard', { x, y });
      } else { s.vx *= 0.5; s.vy *= 0.5; ev(G, 'slow', { x, y }); }
    }
    const tn = G.gim.tint.find((q) => q.s === side && pos >= q.a && pos <= q.b);
    if (tn && s.tint !== tn.c) { s.tint = tn.c; ev(G, 'tint', { i: G.who, c: tn.c, x, y }); }
    if (tn && G.gim.flip) { tn.c = tn.c === 'red' ? 'blue' : 'red'; ev(G, 'flip', { c: tn.c, s: side, x, y }); }
    const cb = G.gim.cb.findIndex((q) => q.s === side && pos >= q.a && pos <= q.b);
    if (cb >= 0 && (s.cbN[cb] || 0) < CB_PER) { s.cbN[cb] = (s.cbN[cb] || 0) + 1; s.cb++; ev(G, 'cb', { i: G.who, n: s.cb, x, y }); }
    ray(G);
  }
  /** 追いかける弾（t＝ねらう敵。たおれていたら近くの敵へ） */
  const homing = (G, o, x, y, a, p, kind, n, t, v) => G.fx.push({ k: 'home', x, y, a, v: 620, t: 0, own: o, p, kind, n, e: t, vis: v });
  /** ★ 2026-12-22 ご指定：たきなのフルバースト＝号令。のこりの3人も、同じ向きへいっせいに走りだす（4人とも攻撃 {m}倍・3人はギミックを受けない・LINK SKILL は1人1回） */
  function march(G, o) {
    const s = G.sh;
    s.mul = MB.fbMul('takina', G.al[o].sk);
    s.co = [];
    G.al.forEach((a, i) => {
      if (i === o) return;
      const c = shotOf(i, s.ang, false), v = Math.min(V.max, V.base + V.spd * Eng.speedOf(G, i));
      c.free = true; c.mul = s.mul; c.lk = s.lk; c.sb = s.sb;   // LINK と SUB の「もう出した」は4人で1つ
      c.vx = Math.cos(s.ang) * v; c.vy = Math.sin(s.ang) * v;
      s.co.push(c);
      ev(G, 'march', { i });
    });
  }
  /** いま走っている子か（号令の3人も） */
  Eng.moving = (G, i) => G.phase === 'move' && !!G.sh && (i === G.sh.o ? G.sh.on : !!(G.sh.co && G.sh.co.some((c) => c.o === i && c.on)));
  /** 号令の3人を、1人ずつ「その子の番」として1コマ動かす */
  function moveCo(G, dt, slow) {
    const s = G.sh, w = G.who;
    main = s;
    s.co.forEach((c) => {
      if (!c.on) return;
      G.sh = c; G.who = c.o; c.t += dt;
      moveBall(G, dt);
      if (c.t > 14) c.on = false;
      if (slow && c.on) boost(G, 1 - 2.2 * dt);
      s.hits += c.hits; s.dmg += c.dmg; c.hits = c.dmg = 0;
    });
    G.sh = s; G.who = w; main = null;
  }
  /** 愛菜のフルバースト：壁や敵に当たるたびに光の矢 */
  function ray(G) {
    const s = G.sh, b = G.al[G.who];
    if (!s.fb || b.id !== 'mana' || s.rays >= 16) return;
    const t = nearest(G, b.x, b.y);
    if (t < 0) return;
    s.rays++;
    const e = G.en[t];
    G.fx.push({ k: 'arrow', x: b.x, y: b.y, e: t, v: 1500, own: G.who, p: PW('mana', 'fb'), kind: 'fb', a: Math.atan2(e.y - b.y, e.x - b.x) });
  }

  /** 当たり（壁・ブロック・敵・味方・地雷・ワープ・風船） */
  function touch(G, dt) {
    const s = G.sh, b = G.al[G.who];
    let ox = s.vx, oy = s.vy;   // 当たる前の速さ（はさまりが見る）
    if (b.x < L + BR) { b.x = L + BR; s.vx = Math.abs(s.vx); wallHit(G, 'L', b.y, L, b.y, ox, oy); }
    else if (b.x > R - BR) { b.x = R - BR; s.vx = -Math.abs(s.vx); wallHit(G, 'R', b.y, R, b.y, ox, oy); }
    ox = s.vx; oy = s.vy;
    if (b.y < T + BR) { b.y = T + BR; s.vy = Math.abs(s.vy); wallHit(G, 'T', b.x, b.x, T, ox, oy); }
    else if (b.y > B - BR) { b.y = B - BR; s.vy = -Math.abs(s.vy); wallHit(G, 'B', b.x, b.x, B, ox, oy); }

    const pass = has(b, 'ablock');
    if (!pass || G.gim.boxes.length) {
      for (const q of pass ? G.gim.boxes.filter((z) => z.on).map(boxRect) : solids(G)) {
        const p = near(q, b.x, b.y), dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy);
        if (d >= BR) continue;
        if (q.box) { q.box.on = false; ev(G, 'box', { x: q.box.x, y: q.box.y }); if (pass) continue; }
        let nx, ny;
        if (d > 0.01) { nx = dx / d; ny = dy / d; } else { nx = 0; ny = 1; }
        b.x = p.x + nx * (BR + 0.1); b.y = p.y + ny * (BR + 0.1);
        const dot = s.vx * nx + s.vy * ny;
        if (dot < 0) { ox = s.vx; oy = s.vy; s.vx -= 2 * dot * nx; s.vy -= 2 * dot * ny; if (!q.box) nip(G, slab(q), nx, ny, ox, oy); ev(G, 'block', { x: p.x, y: p.y }); ray(G); }
      }
    }

    for (let i = 0; i < G.en.length; i++) {
      const e = G.en[i];
      if (!alive(e)) continue;
      if (s.cds[i] > 0) s.cds[i] -= dt;
      const d = sd(e, b.x, b.y);
      if (d >= BR) { if (s.ins[i]) s.ins[i] = false; continue; }
      const [nx, ny] = nrm(e, b.x, b.y);
      if (b.ty === 'bounce') {
        const px = b.x - nx * d, py = b.y - ny * d;   // ふれた所
        b.x += nx * (BR + 0.1 - d); b.y += ny * (BR + 0.1 - d);
        const dot = s.vx * nx + s.vy * ny, f = s.cds[i] > 0 ? 1 : RUB;   // おそくなるのは、当たったと数えるときだけ（せまいすきまで、すぐ止まらないように）
        if (dot < 0) { ox = s.vx; oy = s.vy; s.vx = (s.vx - 2 * dot * nx) * f; s.vy = (s.vy - 2 * dot * ny) * f; nip(G, body(e, i), nx, ny, ox, oy); }
        if (!(s.cds[i] > 0)) { s.cds[i] = CD; meet(G, i, weakAt(e, nx, ny, px, py), px, py); ray(G); }
      } else if (!s.ins[i]) {
        s.ins[i] = true;
        // 通りぬける線が、弱点の近くを通るか
        let wk = false;
        if (e.w != null) {
          const v = hyp(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v;
          const wr = e.r * (e.core ? CORE : 0.78);
          const wx = e.x + Math.cos(e.w) * wr - b.x, wy = e.y + Math.sin(e.w) * wr - b.y;
          wk = wx * ux + wy * uy > -10 && Math.abs(wx * uy - wy * ux) < BR * 0.95;
        }
        meet(G, i, wk, b.x - nx * BR * 0.6, b.y - ny * BR * 0.6);
        s.vx *= 0.985; s.vy *= 0.985;
        ray(G);
      }
    }
    if (b.ty === 'bounce' && (s.nt < 0 || s.t - s.nt > 0.1)) {
      const v = hyp(s.vx, s.vy) || 1, z = slip(G, b.x, b.y, s.vx / v, s.vy / v);
      if (z && !(s.nk === z.k && s.nt >= 0 && s.t - s.nt < 0.6)) { s.n0 = s.nt = s.t; s.nk = z.k; s.nd = z.d; s.nc = 0; s.vx = z.dx * v; s.vy = z.dy * v; ev(G, 'nip', { i: G.who, x: b.x, y: b.y }); }
    }

    for (let j = 0; j < G.al.length; j++) {
      if (j === G.who || s.tl.includes(j)) continue;
      const c = G.al[j];
      if (hyp(b.x - c.x, b.y - c.y) < BR * 2 - 6) ally(G, j);
    }
    if (s.free) return;   // 号令で走る3人は、地雷・エーテル・皿・風船・ワープにふれない

    for (const q of G.gim.mines) {
      if (!q.on || hyp(b.x - q.x, b.y - q.y) > BR + MINE_R) continue;
      q.on = false;
      if (has(b, 'ms') || has(b, 'superms')) { b.mines++; ev(G, 'pick', { i: G.who, x: q.x, y: q.y, n: b.mines }); }
      else { ev(G, 'mine', { x: q.x, y: q.y }); hurt(G, G.who, stage(G).mine || stage(G).dmg * 1.4, 'mine'); }
    }
    for (const q of G.gim.orbs) {
      if (!q.on || hyp(b.x - q.x, b.y - q.y) > BR + ORB_R) continue;
      q.on = false;
      b.eth++;
      ev(G, 'orb', { i: G.who, x: q.x, y: q.y });
    }
    if (G.sc) {
      G.sc.p.forEach((q, k) => {
        if (hyp(b.x - q.x, b.y - q.y) > BR * 0.4 + PLATE) { s.pin[k] = false; return; }
        if (s.pin[k] || s.pl[k]) return;
        s.pl[k] = true;
        const w = b.ty === 'pierce' ? 2 : 1;
        G.sc.d += k ? -w : w;
        ev(G, 'weigh', { s: k, w, by: 'ally', x: q.x, y: q.y });
        if (G.sc.d === 0 && !s.open) { s.open = true; ev(G, 'open', { x: 360, y: q.y }); }
      });
    }
    for (const q of G.gim.balls) {
      if (!q.on || hyp(b.x - q.x, b.y - q.y) > BR + BALL_R) continue;
      q.on = false;
      heal(G, G.who, q.n, '花の風船');
    }
    const wp = G.gim.warps;
    if (wp.length > 1 && !has(b, 'aw') && !has(b, 'superaw')) {
      if (s.wz >= 0 && hyp(b.x - wp[s.wz].x, b.y - wp[s.wz].y) > WARP_R + BR * 0.7) s.wz = -1;
      for (let i = 0; i < wp.length; i++) {
        if (i === s.wz || hyp(b.x - wp[i].x, b.y - wp[i].y) > WARP_R + BR * 0.2) continue;
        const to = (i + 1) % wp.length;
        ev(G, 'warp', { x: wp[i].x, y: wp[i].y, x2: wp[to].x, y2: wp[to].y });
        b.x = wp[to].x; b.y = wp[to].y;
        s.wz = to;
        break;
      }
    }
  }
  /** はね返るとき：当たった所が弱点か（まる＝向きが ±34度・四角＝その辺のまんなか 6割ほど） */
  const weakAt = (e, nx, ny, px, py) => {
    if (e.w == null || e.core) return false;
    const c = Math.cos(e.w), s = Math.sin(e.w), dot = nx * c + ny * s;
    return isSq(e) ? dot > 0.7 && Math.abs((px - e.x) * s - (py - e.y) * c) < e.r * 0.62 : dot > 0.825;
  };

  /** 敵にじかに当たった */
  function meet(G, ei, weak, x, y) {
    const s = G.sh, b = G.al[G.who], e = G.en[ei];
    if (s.first < 0) s.first = ei;
    if (has(b, 'drain') && s.dr < 10) { s.dr++; heal(G, G.who, MB.num(MB.AB.drain.num, b.lv, b.sk), ''); }
    if (e.sh && b.eth > 0) { b.eth--; e.sh = 0; e.shC = e.shM; ev(G, 'break', { e: ei, x: e.x, y: e.y }); }
    hitEnemy(G, G.who, ei, b.ty === 'pierce' ? PIERCE : 1, 'direct', weak, x, y);
    if (has(b, 'darkmatch') && alive(e)) { if (e.ps <= 0) ev(G, 'poison', { e: ei, x: e.x, y: e.y, on: true }); e.ps = 2; e.psd = Math.round(b.atk * 0.6); }
    if (s.fb && !s.tc) { s.tc = true; const f = FB[b.id]; if (f.touch) f.touch(G, G.who, ei, weak, x, y); }
  }

  /** 味方にふれた */
  function ally(G, j) {
    const s = G.sh, b = G.al[G.who], c = G.al[j];
    s.tl.push(j);
    if (has(b, 'ssboost') && c.fb > 0) { c.fb--; ev(G, 'fbup', { i: j, n: 1 }); }
    if (s.tl.length === 3) {
      if (has(b, 'atkcharge')) { c.chg = 1; ev(G, 'up', { i: j, w: '攻撃 1.5倍' }); }
      if (has(b, 'sscharge') && c.fb > 0) { c.fb = Math.max(0, c.fb - 2); ev(G, 'fbup', { i: j, n: 2 }); }
    }
    link(G, j, 1);
    const id = c.id;
    if (s.sb.includes(j)) return;
    s.sb.push(j);
    ev(G, 'sub', { i: j, x: c.x, y: c.y });
    SUB[id](G, j);
  }
  /** 味方 j のリンクスキル（1回のショットで1人1回） */
  function link(G, j, m) {
    const s = G.sh;
    if (s.lk.includes(j)) return;
    s.lk.push(j);
    ev(G, 'link', { i: j, x: G.al[j].x, y: G.al[j].y, m });
    LINK[G.al[j].id](G, j, m);
  }

  // ── ねらう相手 ──
  function living(G) { const o = []; G.en.forEach((e, i) => { if (alive(e)) o.push(i); }); return o; }
  function nearest(G, x, y) {
    let k = -1, m = 1e9;
    G.en.forEach((e, i) => { if (!alive(e)) return; const d = sd(e, x, y); if (d < m) { m = d; k = i; } });
    return k;
  }
  const byDist = (G, x, y) => living(G).sort((a, b) => hyp(G.en[a].x - x, G.en[a].y - y) - hyp(G.en[b].x - x, G.en[b].y - y));
  /** 点 (x,y) から角度 a にのばして、壁に当たるまでの長さ */
  function toWall(x, y, a) {
    const c = Math.cos(a), s = Math.sin(a);
    let m = 1e9;
    if (c > 1e-6) m = Math.min(m, (R - x) / c); if (c < -1e-6) m = Math.min(m, (L - x) / c);
    if (s > 1e-6) m = Math.min(m, (B - y) / s); if (s < -1e-6) m = Math.min(m, (T - y) / s);
    return Math.max(0, m);
  }
  Eng.toWall = toWall;
  /** まっすぐな光：線の上の敵ぜんぶに1回 */
  function beam(G, o, x, y, a, len, wd, p, kind, v) {
    const c = Math.cos(a), s = Math.sin(a);
    G.fx.push({ k: 'beam', x, y, a, len, wd, t: 0, d: kind === 'fb' ? 0.5 : 0.38, own: o, v, kind });
    ev(G, 'beam', { x, y, a, len, wd, o, v });
    G.en.forEach((e, i) => {
      if (!alive(e)) return;
      const dx = e.x - x, dy = e.y - y, f = dx * c + dy * s;
      if (f < -e.r || f > len + e.r || Math.abs(dx * s - dy * c) > ext(e, -s, c) + wd / 2) return;
      hitEnemy(G, o, i, p, kind, false, e.x, e.y, v);
    });
  }
  /** おくれて当たる1発 */
  const strike = (G, o, e, d, p, kind, v, weak, ox, oy) => { G.fx.push({ k: 'strike', e, d, t: 0, own: o, p, kind, v, weak: !!weak, ox: ox || 0, oy: oy || 0 }); };

  // ── リンクスキル ──（m＝強さ。柚葉の爆発につられたときは 0.5）
  const LINK = {
    takina(G, j, m) {   // ★ 2026-12-21 追いかける水の弾12こ（敵みんなに分ける）
      const c = G.al[j], l = living(G);
      for (let i = 0; i < 12; i++) homing(G, j, c.x, c.y, (i / 12) * Math.PI * 2 - Math.PI / 2, PW('takina', 'link') * m, 'link', i, l.length ? l[i % l.length] : -1, 'splash');
    },
    chihiro(G, j, m) {   // ★ 2026-12-21 上へ、おうぎ形に5本（24°おき）
      const c = G.al[j];
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.42; beam(G, j, c.x, c.y, a, toWall(c.x, c.y, a), 34, PW('chihiro', 'link') * m, 'link', 'sun'); }
      heal(G, j, Math.round(MB.num(MB.byId('chihiro').link.num, c.lv, c.sk) * m), '');
    },
    miduki(G, j, m) {
      const c = G.al[j];
      for (let i = 0; i < 8; i++) G.fx.push({ k: 'home', x: c.x, y: c.y, a: (i / 8) * Math.PI * 2 - Math.PI / 2, v: 620, t: 0, own: j, p: PW('miduki', 'link') * m, kind: 'link', n: i });
    },
    yuzuha(G, j, m) {
      const c = G.al[j], r = 210;
      G.fx.push({ k: 'ring', x: c.x, y: c.y, r: 20, rv: 1300, max: r, hit: [], own: j, p: PW('yuzuha', 'link') * m, kind: 'link', v: 'flame' });
      G.al.forEach((q, i) => { if (i !== j && i !== G.who && hyp(q.x - c.x, q.y - c.y) < r + BR) link(G, i, m * 0.5); });
    },
    minase(G, j, m) {
      heal(G, j, Math.round(MB.num(MB.byId('minase').link.num, G.al[j].lv, G.al[j].sk) * m), '');
      ev(G, 'bubble', { i: j, x: G.al[j].x, y: G.al[j].y });
    },
    sui(G, j, m) {
      const c = G.al[j], l = living(G).sort((a, b) => G.en[b].hp - G.en[a].hp);
      if (!l.length) return;
      const e = G.en[l[0]], a = Math.atan2(e.y - c.y, e.x - c.x);
      beam(G, j, c.x, c.y, a, toWall(c.x, c.y, a), 34, PW('sui', 'link') * m, 'link', 'void');
    },
    mana(G, j, m) {
      const c = G.al[j];
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.2; G.fx.push({ k: 'shard', x: c.x, y: c.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, bn: 1, hit: [], t: 0, own: j, p: PW('mana', 'link') * m, kind: 'link' }); }
    },
    sana(G, j, m) {
      const n = Math.round(MB.num(MB.byId('sana').link.num, G.al[j].lv, G.al[j].sk) * m);
      [j, G.who].forEach((i) => { G.al[i].bar += n; ev(G, 'barrier', { i, n }); });
    },
    yuduki(G, j, m) {
      const c = G.al[j];
      byDist(G, c.x, c.y).slice(0, 3).forEach((i, n) => {
        const e = G.en[i], a = Math.atan2(e.y - c.y, e.x - c.x);
        G.fx.push({ k: 'blade', x: c.x, y: c.y, a, v: 1250, len: toWall(c.x, c.y, a), go: 0, hit: [], w: n * 0.06, own: j, p: PW('yuduki', 'link') * m, kind: 'link' });
      });
    },
    rion(G, j, m) {
      const c = G.al[j];
      G.fx.push({ k: 'ring', x: c.x, y: c.y, r: 20, rv: 900, max: 330, hit: [], own: j, p: PW('rion', 'link') * m, kind: 'linkN', v: 'wind' });
      if (G.sh.on) boost(G, 1.15);
    },
    'miduki-xmas'(G, j, m) { living(G).forEach((i, n) => strike(G, j, i, 0.25 + n * 0.07, PW('miduki-xmas', 'link') * m, 'link', 'snow')); },
    'mana-xmas'(G, j, m) {
      const c = G.al[j];
      for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; beam(G, j, c.x, c.y, a, toWall(c.x, c.y, a), 56, PW('mana-xmas', 'link') * m, 'link', 'candle'); }
    },
    'yuduki-xmas'(G, j, m) {   // ★ 12-18 ご指定「限定の子1人にバブリーギフト」：ふれた味方が、とまるまで減速しにくい
      const c = G.al[j];
      if (G.sh.on) { G.sh.bub = true; ev(G, 'bubbly', { i: G.who, x: c.x, y: c.y }); }
      for (let i = 0; i < 6; i++) beam(G, j, c.x, c.y, (i * Math.PI) / 3 - Math.PI / 2, Math.min(430, toWall(c.x, c.y, (i * Math.PI) / 3 - Math.PI / 2)), 26, PW('yuduki-xmas', 'link') * m, 'linkN', 'ice');
    },
  };

  // ── サブリンク ──（★ 2026-12-21 ご提案。味方にふれたとき、LINK SKILL といっしょに出る。柚葉の爆発につられたときは出ない）
  const pulse = (G, j, max, p, kind, v) => G.fx.push({ k: 'ring', x: G.al[j].x, y: G.al[j].y, r: 20, rv: 800, max, hit: [], own: j, p, kind, v });
  const SP = (id) => MB.byId(id).sub.pw[0][0], SN = (G, j) => MB.num(MB.byId(G.al[j].id).sub.num, G.al[j].lv, G.al[j].sk);
  const SUB = {
    miduki(G, j) { heal(G, j, SN(G, j), ''); },
    yuzuha(G, j) { const c = G.al[j], t = nearest(G, c.x, c.y); for (let i = 0; i < 3; i++) homing(G, j, c.x, c.y, -Math.PI / 2 + (i - 1) * 0.9, SP('yuzuha'), 'link', i, t, 'orb'); },
    minase(G, j) { pulse(G, j, 270, SP('minase'), 'link', 'pulse'); },
    sui(G, j) {
      const c = G.al[j], k = nearest(G, c.x, c.y);
      if (k < 0) return;
      const e = G.en[k];
      if (e.ps <= 0) ev(G, 'poison', { e: k, x: e.x, y: e.y, on: true });
      e.ps = 2; e.psd = Math.max(e.psd, Math.round(c.atk * 0.6));
      strike(G, j, k, 0.22, SP('sui'), 'linkN', 'mark');
    },
    mana(G, j) { const c = G.al[j]; [0, Math.PI].forEach((a) => beam(G, j, c.x, c.y, a, toWall(c.x, c.y, a), 26, SP('mana'), 'link', 'line')); },
    sana(G, j) { pulse(G, j, 280, SP('sana'), 'link', 'pulse'); },
    yuduki(G) { if (G.sh.on) { boost(G, 1.12); ev(G, 'up', { i: G.who, w: 'スピードアップ' }); } },
    rion(G, j) { const c = G.al[j]; byDist(G, c.x, c.y).slice(0, 2).forEach((i, n) => { const e = G.en[i], a = Math.atan2(e.y - c.y, e.x - c.x); G.fx.push({ k: 'blade', x: c.x, y: c.y, a, v: 1150, len: toWall(c.x, c.y, a), go: 0, hit: [], w: 0.08 + n * 0.07, own: j, p: SP('rion'), kind: 'link' }); }); },
    'miduki-xmas'(G) { G.sh.up = (G.sh.up || 1) * 1.15; ev(G, 'up', { i: G.who, w: '攻撃 1.15倍' }); },
    'mana-xmas'(G, j) { const n = SN(G, j); G.al[G.who].bar += n; ev(G, 'barrier', { i: G.who, n }); },
    'yuduki-xmas'(G, j) { const c = G.al[j]; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; G.fx.push({ k: 'shard', x: c.x, y: c.y, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, bn: 1, hit: [], t: 0, own: j, p: SP('yuduki-xmas'), kind: 'link' }); } },
    takina(G, j) { G.fx.push({ k: 'chime', x: G.al[j].x, y: G.al[j].y, t: 0, d: 0.55, own: j, kind: 'linkN' }); living(G).forEach((i, n) => strike(G, j, i, 0.2 + n * 0.05, SP('takina'), 'linkN', 'chime')); },
    chihiro(G, j) { const c = G.al[j], l = living(G).sort((a, b) => G.en[b].hp - G.en[a].hp); if (l.length) { const e = G.en[l[0]]; G.fx.push({ k: 'arrow', x: c.x, y: c.y, e: l[0], v: 1700, own: j, p: SP('chihiro'), kind: 'linkN', a: Math.atan2(e.y - c.y, e.x - c.x) }); } },
  };

  // ── フルバースト ── go＝はじいたとき・touch＝最初に敵に当たったとき
  const FB = {
    miduki: {
      touch(G, o, ei, weak) {
        const e = G.en[ei];
        G.fx.push({ k: 'tree', x: e.x, y: e.y, t: 0, d: 1.1 });
        strike(G, o, ei, 0.45, PW('miduki', 'fb'), 'fb', 'tree', weak);
        G.en.forEach((q, i) => { if (i !== ei && alive(q) && sd(q, e.x, e.y) < 260) strike(G, o, i, 0.5, PW('miduki', 'fb', 1), 'fb', 'tree'); });
        heal(G, o, MB.num(MB.byId('miduki').fb.num, G.al[o].lv, G.al[o].sk), 'Great Yggdrasil');
      },
    },
    yuzuha: { touch(G, o, ei, weak) { for (let i = 0; i < 12; i++) strike(G, o, ei, 0.08 + i * 0.075, PW('yuzuha', 'fb'), 'fb', 'flame', weak, Math.cos(i * 2.4) * 34, Math.sin(i * 2.4) * 34); strike(G, o, ei, 1.15, PW('yuzuha', 'fb', 1), 'fb', 'flameBig', weak); } },
    minase: { go(G, o) { heal(G, o, MB.num(MB.byId('minase').fb.num, G.al[o].lv, G.al[o].sk), 'Healing Tide'); G.fx.push({ k: 'sea', t: 0, d: 0.9 }); living(G).forEach((i) => strike(G, o, i, 0.15 + (G.en[i].y / H) * 0.4, PW('minase', 'fb'), 'fb', 'wave')); } },
    sui: { go(G, o) { const b = G.al[o], a = G.sh.ang; G.sh.mul = MB.fbMul('sui', b.sk); beam(G, o, b.x, b.y, a, toWall(b.x, b.y, a), 110, PW('sui', 'fb'), 'fb', 'voidBig'); } },
    mana: { go(G) { G.sh.rays = 0; } },
    sana: { go(G, o) { G.sh.mul = MB.fbMul('sana', G.al[o].sk); G.en.forEach((e) => { if (alive(e)) e.at.forEach((q) => { q.c += 2; }); }); ev(G, 'delay', {}); } },
    yuduki: { touch(G, o, ei, weak) { for (let i = 0; i < 14; i++) strike(G, o, ei, 0.06 + i * 0.065, PW('yuduki', 'fb'), 'fb', 'blade', weak, Math.cos(i * 1.3) * 40, Math.sin(i * 1.3) * 40); } },
    rion: { go(G, o) { G.sh.mul = MB.fbMul('rion', G.al[o].sk); } },
    takina: { go: march },
    chihiro: { go(G, o) {
      const a = G.al[o];
      heal(G, o, MB.num(MB.byId('chihiro').fb.num, a.lv, a.sk), 'First Sunrise');
      G.al.forEach((c, i) => { if (i !== o && c.fb > 0) { c.fb--; ev(G, 'fbup', { i, n: 1 }); } });
      G.fx.push({ k: 'sunrise', t: 0, d: 1.1 });
      living(G).forEach((i) => strike(G, o, i, 0.35 + (1 - G.en[i].y / H) * 0.25, PW('chihiro', 'fb'), 'fb', 'sunray'));
    } },
    'miduki-xmas': { touch(G, o) { const l = living(G).sort((a, b) => (G.en[b].boss ? 1 : 0) - (G.en[a].boss ? 1 : 0)); for (let i = 0; i < 12; i++) strike(G, o, l[i % l.length], 0.2 + i * 0.09, PW('miduki-xmas', 'fb'), 'fb', 'meteor', false, (i % 3 - 1) * 26, ((i >> 1) % 3 - 1) * 22); } },
    'mana-xmas': { touch(G, o, ei, weak, x, y) { for (let k = 0; k < 3; k++) { G.fx.push({ k: 'bell', x, y, w: k * 0.34, t: 0, d: 0.5 }); living(G).forEach((i) => strike(G, o, i, 0.2 + k * 0.34, PW('mana-xmas', 'fb'), 'fb', 'bell')); } } },
    'yuduki-xmas': { go(G, o) { const n = MB.num(MB.byId('yuduki-xmas').fb.num, G.al[o].lv, G.al[o].sk); G.al.forEach((a, i) => { a.bar += n; ev(G, 'barrier', { i, n }); }); G.fx.push({ k: 'storm', t: 0, d: 1.0 }); living(G).forEach((i, k) => strike(G, o, i, 0.25 + k * 0.06, PW('yuduki-xmas', 'fb'), 'fb', 'ice')); } },
  };

  // ── 飛んでいるもの ──
  function moveFx(G, dt) {
    for (const f of G.fx) {
      if (f.w > 0) { f.w -= dt; continue; }
      if (f.k === 'home') {
        f.t += dt;
        const k = f.e >= 0 && G.en[f.e] && alive(G.en[f.e]) ? f.e : nearest(G, f.x, f.y);
        if (k < 0 || f.t > 3) { f.end = true; continue; }
        const e = G.en[k], want = Math.atan2(e.y - f.y, e.x - f.x);
        let da = Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a));
        const turn = (3 + f.t * 16) * dt;
        f.a += clamp(da, -turn, turn);
        const v = f.v + f.t * 900;
        f.x += Math.cos(f.a) * v * dt; f.y += Math.sin(f.a) * v * dt;
        if (sd(e, f.x, f.y) < 8) { hitEnemy(G, f.own, k, f.p, f.kind, false, f.x, f.y, f.vis || 'leaf'); f.end = true; }
      } else if (f.k === 'arrow') {
        const e = G.en[f.e];
        if (!e || !alive(e)) { const k = nearest(G, f.x, f.y); if (k < 0) { f.end = true; continue; } f.e = k; continue; }
        f.a = Math.atan2(e.y - f.y, e.x - f.x);
        f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt;
        if (sd(e, f.x, f.y) < 10) { hitEnemy(G, f.own, f.e, f.p, f.kind, false, f.x, f.y, 'light'); f.end = true; }
      } else if (f.k === 'shard') {
        f.t += dt;
        f.x += f.vx * dt; f.y += f.vy * dt;
        let bn = false;
        if (f.x < L || f.x > R) { f.vx *= -1; f.x = clamp(f.x, L, R); bn = true; }
        if (f.y < T || f.y > B) { f.vy *= -1; f.y = clamp(f.y, T, B); bn = true; }
        if (bn) { if (f.bn-- <= 0) { f.end = true; continue; } f.hit = []; }
        G.en.forEach((e, i) => { if (f.end || !alive(e) || f.hit.includes(i) || sd(e, f.x, f.y) > 10) return; f.hit.push(i); hitEnemy(G, f.own, i, f.p, f.kind, false, f.x, f.y, 'star'); });
        if (f.t > 2.4) f.end = true;
      } else if (f.k === 'ring') {
        f.r += f.rv * dt;
        G.en.forEach((e, i) => { if (!alive(e) || f.hit.includes(i) || sd(e, f.x, f.y) > f.r) return; f.hit.push(i); hitEnemy(G, f.own, i, f.p, f.kind, false, e.x, e.y, f.v); });
        if (f.r >= f.max) f.end = true;
      } else if (f.k === 'blade') {
        const d = f.v * dt;
        f.x += Math.cos(f.a) * d; f.y += Math.sin(f.a) * d; f.go += d;
        G.en.forEach((e, i) => { if (!alive(e) || f.hit.includes(i) || sd(e, f.x, f.y) > 16) return; f.hit.push(i); hitEnemy(G, f.own, i, f.p, f.kind, false, f.x, f.y, 'blade'); });
        if (f.go >= f.len) f.end = true;
      } else if (f.k === 'strike') {
        f.t += dt;
        if (f.t < f.d) continue;
        let k = f.e;
        if (!G.en[k] || !alive(G.en[k])) k = nearest(G, G.en[k] ? G.en[k].x : 360, G.en[k] ? G.en[k].y : 300);
        if (k >= 0) { const e = G.en[k]; hitEnemy(G, f.own, k, f.p, f.kind, f.weak && k === f.e, e.x + f.ox, e.y + f.oy, f.v); }
        f.end = true;
      } else { // 見せるだけ（beam・tree・sea・bell・storm・sunrise）
        f.t += dt;
        if (f.t >= f.d) f.end = true;
      }
    }
    if (G.fx.some((f) => f.end)) G.fx = G.fx.filter((f) => !f.end);
  }

  // ── ショットの終わり → 敵の番 ──
  function endShot(G) {
    const s = G.sh, i = G.who, a = G.al[i];
    s.co = null;
    if (a.chg > 0) a.chg--;
    if (a.sm > 0) a.sm--;
    G.al.forEach((c) => { c.eth = 0; });   // ★ 12-21 エーテルは、拾ったそのターンだけ
    for (const k of ['regen', 'regenM']) if (has(a, k) && G.hp > 0) heal(G, i, MB.num(MB.AB[k].num, a.lv, a.sk), MB.AB[k].n);
    G.al.forEach((c, j) => {
      if (c.fbU) { c.fbU = false; return; }
      if (c.fb > 0) { c.fb--; if (c.fb === 0) ev(G, 'fbready', { i: j }); }
    });
    G.turn++;
    if (s.dmg > G.stat.best) G.stat.best = s.dmg;
    ev(G, 'shotend', { hits: s.hits, dmg: s.dmg, i });
    unstick(G);
    if (G.hp <= 0) return lose(G);
    if (waveDone(G)) return;
    G.q = [];
    G.en.forEach((e, k) => {
      if (!alive(e)) return;   // 消えているあいだは、数字もへらない
      e.at.forEach((q) => { q.c--; if (q.c <= 0) { G.q.push({ e: k, k: q.k, p: q.p, t: 0, f: false }); q.c = q.n; } });
    });
    G.phase = 'enemy';
    G.wait = G.q.length ? 0.25 : 0.12;
  }
  /** ★ 2026-12-21 ご指定：その WAVE のボスがみんなたおれたら、のこりの小さな敵は引きあげる（増援も来ない） */
  function rout(G) {
    if (!G.en.some((e) => e.boss) || G.en.some((e) => e.boss && e.hp > 0)) return;
    G.en.forEach((e, i) => {
      if (e.boss || e.hp <= 0) return;
      const seen = alive(e);
      e.hp = 0; e.late = false; e.hid = false;
      if (seen) ev(G, 'flee', { e: i, x: e.x, y: e.y });
    });
  }
  /** 敵がいなくなったか（増援がいれば、出す） */
  function waveDone(G) {
    if (remain(G)) return false;
    const late = G.en.filter((e) => e.late);
    if (late.length) {
      late.forEach((e) => { e.late = false; });
      unstick(G);
      ev(G, 'join', { boss: late.some((e) => e.boss) });
      next(G);
      G.phase = 'pause';
      G.wait = late.some((e) => e.boss) ? 1.3 : 0.8;
      return true;
    }
    if (G.wave >= stage(G).waves.length - 1) { G.phase = 'win'; ev(G, 'win', {}); return true; }
    ev(G, 'clear', { n: G.wave + 1 });
    { const n = Math.round(G.hpMax * G.wh / 10) * 10, v = Math.min(n, G.hpMax - G.hp); G.hp += v; G.stat.heal += v; ev(G, 'wheal', { n, v }); }   // ★ 2026-12-21 WAVE CLEAR の回復
    next(G);
    G.phase = 'next';
    G.wait = 1.25;   // ★ 2026-12-22 ご指定「回復の演出が速すぎて分かりづらい」（前は 0.4秒）→ WAVE CLEAR と回復の量を読める長さに
    return true;
  }
  function lose(G) { G.phase = 'lose'; ev(G, 'lose', {}); }
  /** つぎの番の子へ、先に入れかわる（WAVE のあいだの待ちのうちに、下のカードも光る） */
  function next(G) { if (G.adv) return; G.adv = true; G.who = (G.who + 1) % G.al.length; ev(G, 'swap', { i: G.who }); }

  /** 光の線の上の味方（近い順） */
  function onLine(G, x, y, a, wd) {
    const c = Math.cos(a), s = Math.sin(a), o = [];
    G.al.forEach((q, i) => { const dx = q.x - x, dy = q.y - y, f = dx * c + dy * s; if (f > 0 && Math.abs(dx * s - dy * c) < BR * 0.8 + wd) o.push([f, i]); });
    return o.sort((p, q) => p[0] - q[0]);
  }
  const nearAlly = (G, e) => { let k = 0, m = 1e9; G.al.forEach((a, i) => { const d = hyp(a.x - e.x, a.y - e.y); if (d < m) { m = d; k = i; } }); return k; };
  /** 敵 ei のつぎのこうげき k が、どこに当たるか（予告の絵にも使う） */
  Eng.aimOf = function (G, ei, k) {
    const e = G.en[ei];
    if (k === 'laser') { const a = G.al[nearAlly(G, e)], t = Math.atan2(a.y - e.y, a.x - e.x); return { dirs: [t] }; }
    if (k === 'cross') return { dirs: [0, Math.PI / 2, Math.PI, -Math.PI / 2] };
    if (k === 'ring') return { r: e.r + RING_R };
    if (k === 'shot') return { i: nearAlly(G, e) };
    if (k === 'call' || k === 'fbd') return { none: true };
    if (k === 'judge') return { half: G.sc ? Math.sign(G.sc.d) : 0 };   // 天秤の重いほうの側（1＝左・-1＝右・0＝つりあい）
    if (k === 'blaze' || k === 'flood') return { z: zoneY(G, k), up: k === 'blaze' };
    return {};
  };
  function enemyAct(G, q) {
    const e = G.en[q.e], base = e.atk * q.p, aim = Eng.aimOf(G, q.e, q.k);
    G.last = q.e;
    const d = { e: q.e, k: q.k, x: e.x, y: e.y, el: e.el };
    if (q.k === 'shot') { d.i = aim.i; ev(G, 'eatk', d); hurt(G, aim.i, base, q.k, e.el); }
    else if (q.k === 'call') { // 仲間を呼ぶ：この WAVE でたおした小さな敵が、HP 6割でもどる
      const l = [];
      G.en.forEach((m, i) => { if (m.boss || m.late || m.hp > 0 || m.tw) return; m.hp = Math.round(m.max * 0.6); m.ps = 0; m.at.forEach((z) => { z.c = z.n; }); l.push(i); });
      ev(G, 'eatk', d); ev(G, 'call', { l }); unstick(G);
    } else if (q.k === 'blow') { // 吹きとばし：みんなダメージを受けて、下まで飛ばされる
      ev(G, 'eatk', d); G.al.forEach((a, i) => { hurt(G, i, base, q.k, e.el); a.y = B - BR; }); unstick(G);
    } else if (q.k === 'crush') { // クラッシュ：HP が2割まで削られる（たおれはしない）
      ev(G, 'eatk', d); const to = Math.round(G.hpMax * CRUSH), n = Math.max(0, G.hp - to);
      G.hp -= n; G.stat.hurt.crush = (G.stat.hurt.crush || 0) + n; if (n) ev(G, 'hurt', { i: G.who, n, g: 0, kind: 'crush', x: 360, y: 640 });
    } else if (q.k === 'fbd') { // FB 遅延：みんなの FULL BURST が2ターンのびる
      ev(G, 'eatk', d); G.al.forEach((a, i) => { const n = Math.min(FBD, a.fbM - a.fb); if (n > 0) { a.fb += n; ev(G, 'fbdown', { i, n }); } });
    } else if (q.k === 'judge') { // 判決：重いほうの側にいる味方だけが受ける。つりあっていれば、ボスに返る
      d.half = aim.half; ev(G, 'eatk', d);
      if (d.half) G.al.forEach((a, i) => { if ((a.x < 360) === (d.half > 0)) hurt(G, i, base, q.k, e.el); });
      else { const n = Math.min(e.hp, Math.round(e.max * JUDGE)); e.hp -= n; ev(G, 'refl', { e: q.e, n, x: e.x, y: e.y }); if (e.hp <= 0) ev(G, 'ko', { e: q.e, x: e.x, y: e.y, boss: e.boss }); }
    } else if (q.k === 'blaze' || q.k === 'flood') { // 業火・大波：線の向こうにいる味方だけが受ける。そのあと、線が進む
      d.z = aim.z; d.up = aim.up; ev(G, 'eatk', d);
      G.al.forEach((a, i) => { if (inZone(G, q.k, a)) hurt(G, i, base, q.k, e.el); });
      if (G.zn) { G.zn.i++; if (G.zn.i < G.zn.y.length) ev(G, 'zone', { z: zoneY(G, q.k), up: aim.up }); }
    } else if (q.k === 'end') { // 終の一撃：受けると負け
      ev(G, 'eatk', d); G.stat.hurt.end = (G.stat.hurt.end || 0) + G.hp; G.hp = 0; G.al.forEach((a, i) => ev(G, 'hurt', { i, n: a.hp, g: 0, kind: 'end', x: a.x, y: a.y }));
    } else if (q.k === 'spread' || q.k === 'doom') { ev(G, 'eatk', d); G.al.forEach((a, i) => hurt(G, i, base, q.k, e.el)); }
    else if (q.k === 'ring') { d.r = aim.r; ev(G, 'eatk', d); G.al.forEach((a, i) => { if (sd(e, a.x, a.y) < RING_R + BR * 0.5) hurt(G, i, base, q.k, e.el); }); }
    else {
      d.ln = aim.dirs.map((t) => {
        const l = onLine(G, e.x, e.y, t, LASER_W);
        let len = toWall(e.x, e.y, t);
        for (const [f, i] of l) {
          if (has(G.al[i], 'laserstop')) { len = f; heal(G, i, MB.num(MB.AB.laserstop.num, G.al[i].lv, G.al[i].sk), '超レーザーストップ'); break; }
          hurt(G, i, base, q.k, e.el);
        }
        return [t, len];
      });
      ev(G, 'eatk', d);
    }
  }
  function enemyStep(G, dt) {
    if (G.q.length) {
      const q = G.q[0], e = G.en[q.e];
      if (!alive(e)) { G.q.shift(); return; }
      if (!q.c) { q.c = true; ev(G, 'charge', { e: q.e, k: q.k }); }
      q.t += dt;
      const big = ['doom', 'end', 'blow', 'crush', 'judge', 'blaze', 'flood'].includes(q.k), lead = big ? 0.75 : 0.34;
      if (!q.f && q.t >= lead) { q.f = true; enemyAct(G, q); }
      if (q.t >= lead + (big ? 0.75 : 0.4)) { G.q.shift(); if (G.hp <= 0) lose(G); }
      return;
    }
    // 毒
    let tick = false;
    G.en.forEach((e, i) => {
      if (e.ps > 0 && alive(e)) { e.ps--; const d = Math.min(e.hp, Math.max(1, Math.round(e.psd * (guarded(G, e, 'fb') ? GUARD : 1)))); e.hp -= d; tick = true; ev(G, 'ptick', { e: i, n: d, x: e.x, y: e.y }); if (e.hp <= 0) ev(G, 'ko', { e: i, x: e.x, y: e.y, boss: e.boss }); }
    });
    rout(G);
    // 弱点がまわる
    G.en.forEach((e) => { if (e.w != null && e.wk) e.w = Math.atan2(Math.sin(e.w + e.wk), Math.cos(e.w + e.wk)); });
    if (waveDone(G)) return;
    // 双子：片方だけたおしたら、もう片方がいるかぎり、もどってくる
    let wt = 0;
    G.en.forEach((e, i) => {
      if (!e.tw || e.hp > 0 || e.late || !G.en.some((m) => m.tw === e.tw && m.hp > 0)) return;
      e.hp = Math.round(e.max * (stage(G).waves[G.wave].back || stage(G).back || 0.5)); e.ps = 0; e.at.forEach((z) => { z.c = Math.max(1, z.n); });
      ev(G, 'back', { e: i, x: e.x, y: e.y }); wt = 0.7;
    });
    // 盤がかわる：拍子・動く敵・氷の壁・ルーレット
    G.beat++;
    if (stage(G).hop && G.en.some((e) => e.bt >= 0 && e.hp > 0 && !e.late) && !G.en.some((e) => e.hp > 0 && !e.late && (e.bt < 0 || G.beat % 2 === e.bt))) G.beat++;   // ★ 2026-12-26 対のクエスト：だれも出てこない拍は、とばす
    let ch = false;
    G.en.forEach((e, i) => {
      if (e.hp <= 0 || e.late) return;
      if (e.bt >= 0) { e.hid = G.beat % 2 !== e.bt; ch = true; }
      if (e.mv) { e.mi = (e.mi + 1) % e.mv.length; e.x = e.mv[e.mi][0]; e.y = e.mv[e.mi][1]; ch = true; ev(G, 'shift', { e: i, x: e.x, y: e.y }); }
    });
    if (G.gim.ice.length) ch = true;
    if (G.gim.spin) { G.gim.tint.forEach((q) => { q.s = { L: 'T', T: 'R', R: 'B', B: 'L' }[q.s]; }); ch = true; }
    if (ch || wt) { unstick(G); ev(G, 'beat', { n: G.beat }); wt = Math.max(wt, 0.45); }
    // 守りがもどる・エーテルは毎ターン元の場所に出る・地雷は2ターンに1つ、しきなおす（味方のいる所には出ない）
    const clear = (p, r) => G.al.every((a) => hyp(a.x - p.x, a.y - p.y) > BR + r + 4);
    G.en.forEach((e, i) => { if (alive(e) && !e.sh && e.shC > 0 && --e.shC === 0) { e.sh = 1; ev(G, 'guardup', { e: i, x: e.x, y: e.y }); } });
    if (G.sc) weigh(G);
    G.gim.orbs.forEach((p) => { if (!p.on && clear(p, ORB_R)) p.on = true; });
    if (G.turn % 2 === 0) { const p = G.gim.mines.find((q) => !q.on && clear(q, MINE_R)); if (p) { p.on = true; ev(G, 'lay', { x: p.x, y: p.y }); } }
    G.phase = 'pause';
    G.wait = Math.max(wt, tick ? 0.35 : 0.06);
  }

  function turnTo(G) {
    if (G.adv) G.adv = false; else G.who = (G.who + 1) % G.al.length;
    G.phase = 'aim';
    ev(G, 'turn', { i: G.who });
  }

  /** 時間を進める */
  Eng.step = function (G, dt) {
    G.t += dt;
    if (G.phase === 'aim' || G.phase === 'win' || G.phase === 'lose') return;
    if (G.phase === 'move') {
      const s = G.sh, slow = !remain(G) && !G.fx.length && s.t > 0.4;   // 敵がいなくなったら早めに止まる
      s.t += dt;
      if (s.on) {
        moveBall(G, dt);
        if (s.t > 14) s.on = false;   // 念のため
        if (slow) boost(G, 1 - 2.2 * dt);
      }
      if (s.co) moveCo(G, dt, slow);
      moveFx(G, dt);
      rout(G);
      if (!s.on && !G.fx.length && !(s.co && s.co.some((c) => c.on))) endShot(G);
      return;
    }
    if (G.wait > 0) { G.wait -= dt; return; }
    if (G.phase === 'intro') { if (G.turn === 0 && G.wave === 0) { G.phase = 'aim'; ev(G, 'turn', { i: G.who }); } else turnTo(G); }
    else if (G.phase === 'cut') launch(G);
    else if (G.phase === 'enemy') enemyStep(G, dt);
    else if (G.phase === 'next') nextWave(G);
    else if (G.phase === 'pause') turnTo(G);
  };

  /** ねらいの線：1回目のはね返りまで → { x, y, x1, y1（当たる所の中心）, x2, y2（はね返った先）, hit:'wall'|'enemy'|'block'|'warp'|'', wp＝入るワープの番号 } */
  Eng.predict = function (G, ang) {
    const b = G.al[G.who];
    let x = b.x, y = b.y, vx = Math.cos(ang), vy = Math.sin(ang);
    const o = { x, y, hit: '' };
    const sol = solids(G), warpOn = G.gim.warps.length > 1 && !has(b, 'aw') && !has(b, 'superaw');
    let on = null, far = 230;   // 当たった面・2本めの線の長さ（はさまる所では、向かいの面まで）
    const into = (a, nx, ny, ax, ay) => { const z = b.ty === 'bounce' && nipTo(G, a, x, y, nx, ny, ax, ay, null); if (z) { vx = z.dx; vy = z.dy; far = z.len; } };
    for (let n = 0; n < 400; n++) {
      x += vx * 4; y += vy * 4;
      let nx = 0, ny = 0;
      if (x < L + BR) { x = L + BR; nx = 1; } else if (x > R - BR) { x = R - BR; nx = -1; }
      if (y < T + BR) { y = T + BR; ny = 1; } else if (y > B - BR) { y = B - BR; ny = -1; }
      if (nx || ny) { o.hit = 'wall'; const ax = vx, ay = vy; if (nx) vx = Math.abs(vx) * nx; if (ny) vy = Math.abs(vy) * ny; if (!(nx && ny)) into(WALLS[nx > 0 ? 'L' : nx < 0 ? 'R' : ny > 0 ? 'T' : 'B'], nx, ny, ax, ay); break; }
      if (!has(b, 'ablock')) {
        for (const q of sol) {
          const p = near(q, x, y), dx = x - p.x, dy = y - p.y, d = hyp(dx, dy);
          if (d < BR) { nx = d > 0.01 ? dx / d : 0; ny = d > 0.01 ? dy / d : 1; o.hit = 'block'; on = q.box ? null : slab(q); break; }
        }
      }
      if (!o.hit && b.ty === 'bounce') {
        for (let i = 0; i < G.en.length; i++) { const e = G.en[i]; if (!alive(e)) continue; if (sd(e, x, y) < BR) { [nx, ny] = nrm(e, x, y); o.hit = 'enemy'; on = body(e, i); break; } }
        if (!o.hit) { const z = slip(G, x, y, vx, vy); if (z) { vx = z.dx; vy = z.dy; far = z.len; o.hit = 'enemy'; break; } }
      }
      if (o.hit) { const dot = vx * nx + vy * ny, ax = vx, ay = vy; if (dot < 0) { vx -= 2 * dot * nx; vy -= 2 * dot * ny; if (on) into(on, nx, ny, ax, ay); } break; }
      if (warpOn) { const k = G.gim.warps.findIndex((w) => hyp(x - w.x, y - w.y) < WARP_R + BR * 0.2); if (k >= 0) { o.hit = 'warp'; o.wp = k; break; } }
    }
    o.x1 = x; o.y1 = y;
    if (o.hit && o.hit !== 'warp') {
      const len = Math.min(far, toWall(x, y, Math.atan2(vy, vx)));
      o.x2 = clamp(x + vx * len, L + BR, R - BR); o.y2 = clamp(y + vy * len, T + BR, B - BR);
    }
    return o;
  };
})(window.MB);
