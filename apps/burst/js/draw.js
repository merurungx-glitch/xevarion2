// MagiBurst II — 盤の絵（canvas・720×960 の座標。状態 G を読むだけで、G は変えない）
//   Draw.attach(canvas) ／ Draw.fit(cssの幅, 高さ) ／ Draw.enter(G)＝盤が変わった ／ Draw.frame(G, 秒, 見せ方) ／ Draw.on(G, できごと) ／ Draw.fresh(G)＝下ごしらえの絵を作り直す
// ★ 2026-12-21 ご指定：重力バリアとワープの絵（番号なし）・減速壁の流れる矢印・地雷は持っている子のまわりを回る・LINK SKILL の印はボール絵の左上・いまの番の子は大きな矢印と輪
(function (MB) {
  'use strict';
  const { W, H, L, T, R, B, BR } = MB.BOARD, GEO = MB.GEO, TAU = Math.PI * 2;
  const D = MB.Draw = {};
  const IMG = {};
  let cv = null, c = null, K = 1, now = 0;
  let floor = null;              // 床・わく・動かないしかけ（WAVE ごとに1枚に描いておく）
  let P = [], NUM = [], TX = [], RG = [], TRAIL = {}, SHK = 0, FLASH = null, bad = 0;
  let VE = [], VA = [];          // 敵・味方の見え方（ゆれ・光り）
  const FONT = '"Noto Serif JP","Hiragino Mincho ProN","Yu Mincho",serif';   // ★ 12-18 太い明朝体（CSS と同じ・盤の字は横を少しつめる）
  const THEME = {
    garden: { edge: '#c9b4ff', page: '#140f3d' },
    hourai: { edge: '#ffe08a', page: '#3a1410' },
    ex: { edge: '#ff9ab0', page: '#16040c' },
    judge: { edge: '#ffeaa0', page: '#3a2f5c' },
    guren: { edge: '#ffb878', page: '#2a0a12' },   // ★ 2026-12-26 紅蓮の祭壇・深海の竜宮
    ryugu: { edge: '#b4f4ff', page: '#06263f' },
  };
  // ボスのわく（四角）：外の線・わくの色の上下
  const FRAME = { nether: ['#1c1240', ['#f1e8ff', '#b79bff', '#5a3bb8']], hourai: ['#2a1608', ['#fff2b8', '#e9ac3a', '#8a5210']], ex: ['#1a0208', ['#ffd2dc', '#e0355a', '#5a0a20']], judge: ['#4a3510', ['#ffffff', '#ffe6a0', '#b98a2a']], guren: ['#1c0504', ['#ffe9b0', '#e8622c', '#6e1408']], ryugu: ['#04162e', ['#f6fdff', '#63cfe2', '#1b4f92']] };

  // ── 絵の読みこみ ──
  MB.preload = (list) => Promise.all(list.map((u) => {
    if (IMG[u] && IMG[u].complete && IMG[u].naturalWidth) return null;
    if (IMG[u] && !IMG[u].complete) return new Promise((ok) => { IMG[u].addEventListener('load', ok); IMG[u].addEventListener('error', ok); });   // もう読んでいるとちゅう
    return new Promise((ok) => { const i = new Image(); IMG[u] = i; i.onload = i.onerror = () => ok(); i.src = u; });
  }));
  MB.img = (u) => pic(u);
  const pic = (u) => { const i = IMG[u]; return i && i.complete && i.naturalWidth ? i : null; };
  /** FULL BURST の絵（はじめに読んで、開いておく） */
  MB.cutUrl = (id, w) => X2.asset(`chara/${id}/banner-${w || 940}.webp`);
  MB.preCut = (ids) => MB.preload(ids.map((id) => MB.cutUrl(id, 470))).then(() => MB.preload(ids.map((id) => MB.cutUrl(id)))).then(() => ids.forEach((id) => { const i = pic(MB.cutUrl(id)); if (i && i.decode) i.decode().catch(() => {}); }));
  MB.faceUrl = (id) => X2.asset(`chara/${id}/face-256.webp`);
  const boardUrl = MB.boardUrl = (st) => `img/board/${st.board || st.world}.webp`;
  /** 小さく出すときの絵（ボス＝顔） */
  MB.enemyFace = (e) => (MB.ENEMY[e.k].boss ? `img/boss/${MB.ENEMY[e.k].pic}-face.webp` : MB.enemyUrl(e));
  MB.enemyUrl = (e) => (MB.ENEMY[e.k].boss ? `img/boss/${MB.ENEMY[e.k].pic}.webp` : `img/enemy/${e.k}-${e.el}.webp`);
  /** その戦いで使う絵 */
  MB.urlsOf = function (st, ids) {
    const s = new Set([boardUrl(st)]);
    ids.forEach((id) => s.add(MB.faceUrl(id)));
    st.waves.forEach((w) => w.en.forEach((e) => { s.add(MB.enemyUrl(e)); s.add(MB.enemyFace(e)); }));
    Object.keys(MB.EL).forEach((e) => s.add(`img/icon/el-${e}.webp`));
    return [...s];
  };

  // ── 下ごしらえ ──
  const saver = () => { try { return X2.power.mode() === 'saver'; } catch (e) { return false; } };
  D.attach = (el) => { cv = el; c = el.getContext('2d'); };
  D.fit = function (w, h) {
    const d = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    K = cv.width / W;
    SPR.clear();
  };
  const mk = (w, h) => { const o = document.createElement('canvas'); o.width = Math.ceil(w); o.height = Math.ceil(h); return o; };
  const GLOW = new Map(), SPR = new Map();
  /** やわらかい光（色ごとに1枚だけ作る） */
  function glow(col) {
    let o = GLOW.get(col);
    if (o) return o;
    o = mk(128, 128);
    const g = o.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.22, col); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    GLOW.set(col, o);
    return o;
  }
  const lit = (x, y, r, col, a) => { c.globalAlpha = a == null ? 1 : Math.max(0, Math.min(1, a)); c.globalCompositeOperation = 'lighter'; c.drawImage(glow(col), x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  function text(s, x, y, size, fill, line, lw, al) {
    c.font = `900 ${size}px ${FONT}`;
    c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.save(); c.translate(x, y); c.scale(0.88, 1.04);
    if (line) { c.strokeStyle = line; c.lineWidth = lw || size * 0.28; c.strokeText(s, 0, 0); }
    c.fillStyle = fill; c.fillText(s, 0, 0);
    c.restore();
  }
  const star = (g, x, y, r, n, in_, rot) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * in_ : r, a = rot + (i * Math.PI) / n; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };

  /** 床・わく・動かないしかけを1枚に */
  function bakeFloor(G) {
    const st = MB.STAGES[G.st], th = THEME[st.world], fw = Math.ceil(W * K), fh = Math.ceil(H * K);
    if (!floor) floor = document.createElement('canvas');
    if (floor.width !== fw || floor.height !== fh) { floor.width = fw; floor.height = fh; }   // 1枚を使いまわす（WAVE ごとに作ると、iPhone でメモリがいっぱいになる）
    const g = floor.getContext('2d');
    if (!g) { floor = null; return; }
    g.setTransform(K, 0, 0, K, 0, 0);
    g.globalAlpha = 1;
    const im = pic(boardUrl(st));
    if (im) g.drawImage(im, 0, 0, W, H); else { g.fillStyle = th.page; g.fillRect(0, 0, W, H); }
    // はね返る壁の線（★ 12-21 ご指定：わくも床の絵のまま。庭園・蓬莱・EX で同じ見せ方）
    g.beginPath(); g.rect(0, 0, W, H); g.rect(L, T, R - L, B - T); g.fillStyle = 'rgba(6,2,14,.34)'; g.fill('evenodd');
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 9; g.strokeRect(L + 3.5, T + 3.5, R - L - 7, B - T - 7);
    g.strokeStyle = th.edge; g.lineWidth = 3; g.strokeRect(L - 1, T - 1, R - L + 2, B - T + 2); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.strokeRect(L - 1, T - 1, R - L + 2, B - T + 2);
    // ブロック
    G.gim.blocks.forEach((b) => {
      g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, b.x + 3, b.y + 9, b.w, b.h, 12); g.fill();
      const q = g.createLinearGradient(0, b.y, 0, b.y + b.h); q.addColorStop(0, '#e9ecfb'); q.addColorStop(1, '#8990b8');
      g.fillStyle = q; rr(g, b.x, b.y, b.w, b.h, 12); g.fill(); g.strokeStyle = '#3a4070'; g.lineWidth = 3.5; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; rr(g, b.x + 6, b.y + 6, b.w - 12, b.h - 12, 8); g.stroke();
    });
  }
  const segBox = (q, w) => (q.s === 'L' ? [L - w, q.a, w, q.b - q.a] : q.s === 'R' ? [R, q.a, w, q.b - q.a] : q.s === 'T' ? [q.a, T - w, q.b - q.a, w] : [q.a, B, q.b - q.a, w]);

  /** 盤が変わった（はじめ・WAVE・続きから） */
  D.enter = function (G) {
    bakeFloor(G);
    VE = G.en.map((e, i) => ({ hit: 0, ko: e.hp > 0 ? 0 : 9, hp: e.hp, pop: -i * 0.05, atk: 0, late: e.late, x: e.x, y: e.y, hid: e.hid ? 1 : 0, fl: 0 }));
    VA = G.al.map((a) => ({ hit: 0, link: 0, x: a.x, y: a.y }));
  };
  D.clear = () => { FX2.length = 0; P = []; NUM = []; TX = []; RG = []; TRAIL = {}; SHK = 0; FLASH = null; };

  // ── つぶ・数字・ことば ──
  function burst(x, y, n, col, o) {
    o = o || {};
    if (saver()) n = Math.ceil(n * 0.4);
    if (P.length > 260) return;
    for (let i = 0; i < n; i++) {
      const a = o.a == null ? Math.random() * TAU : o.a + (Math.random() - 0.5) * (o.sp || 1), v = (o.v || 260) * (0.35 + Math.random() * 0.8);
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g || 0, t: 0, d: (o.d || 0.5) * (0.6 + Math.random() * 0.6), r: (o.r || 7) * (0.5 + Math.random() * 0.8), col, k: o.k || 'dot', q: Math.random() * TAU, w: (Math.random() - 0.5) * 12 });
    }
  }
  const ring = (x, y, r0, r1, col, d, w) => RG.push({ x, y, r0, r1, col, d: d || 0.4, t: 0, w: w || 8 });
  const say = (s, x, y, size, fill, line, d, up) => TX.push({ s, x: Math.max(90, Math.min(W - 90, x)), y: Math.max(60, y), size, fill, line, t: 0, d: d || 0.9, up: up == null ? 34 : up });
  let nk = 0;
  function num(x, y, n, o) {
    if (NUM.length > 60) NUM.shift();
    nk++;
    const a = nk * 2.4, r = o.spread == null ? 26 : o.spread;
    NUM.push({ s: (o.pre || '') + n.toLocaleString('ja-JP'), x: Math.max(60, Math.min(W - 60, x + Math.cos(a) * r)), y: Math.max(56, y + Math.sin(a) * r * 0.6), t: 0, d: o.d || 0.75, size: o.size || 26, fill: o.fill || '#fff', line: o.line || '#1b2050' });
  }
  // ★ 2026-12-21 ご指定「属性友情は属性の色で」：LINK・SUB の色 → [こい色, うすい色, 中の白]。無属性は白と銀
  const NEU = ['#aeb9e2', '#eef2ff', '#ffffff'];
  const palOf = (G, own, kind) => { if (kind === 'linkN' || own == null) return NEU; const E = MB.EL[G.al[own].el]; return [E.col, E.lt, '#ffffff']; };
  const colOf = (G, i) => MB.EL[G.al[i].el].col, ltOf = (G, i) => MB.EL[G.al[i].el].lt;

  /** できごと → 見た目 */
  D.on = function (G, e) {
    const E = e.e != null ? G.en[e.e] : null, v = e.e != null ? VE[e.e] : null, av = e.i != null ? VA[e.i] : null;
    switch (e.t) {
      case 'wave': D.enter(G); break;
      case 'join': G.en.forEach((q, i) => { if (!VE[i] || !VE[i].late) return; const lt = MB.EL[q.el].lt; VE[i].late = false; VE[i].pop = -0.05 - i * 0.03; ring(q.x, q.y, q.r * 2, q.r * 0.7, lt, 0.5, 10); ring(q.x, q.y, 12, q.r * 1.9, '#fff', 0.55, 6); burst(q.x, q.y, 10, lt, { k: 'star', v: 260, g: -160, d: 0.8, r: 10 }); }); SHK = 12; break;
      case 'flee': if (v) v.fl = 0.001; burst(e.x, e.y + 20, 8, '#d7dcf6', { v: 150, d: 0.5, r: 9 }); break;
      case 'hit': {
        if (v) v.hit = 1;
        const col = colOf(G, e.o), big = e.weak || e.n >= 2500;
        num(e.x, e.y - 12, e.n, { size: e.kind === 'direct' ? (e.weak ? 46 : 34) : 25, fill: e.weak ? '#ffe14d' : e.good ? '#fff' : e.bad ? '#c9cfe6' : '#fff', line: e.weak ? '#c22a2a' : e.kind === 'linkN' ? '#5b6488' : e.good || e.kind === 'link' ? col : '#1b2050', d: big ? 0.95 : 0.7 });
        burst(e.x, e.y, e.kind === 'direct' ? 9 : 5, e.kind === 'linkN' ? '#ffffff' : ltOf(G, e.o), { v: 340, d: 0.42, r: 6.5 });
        if (e.kind === 'link' || e.kind === 'linkN') ring(e.x, e.y, 8, 50, palOf(G, e.o, e.kind)[0], 0.24, 7);
        if (e.kind === 'direct') { ring(e.x, e.y, 10, e.weak ? 92 : 58, e.weak ? '#ffe14d' : ltOf(G, e.o), 0.28, e.weak ? 12 : 7); if (e.weak) { say('WEAK', e.x, e.y - 58, 26, '#ffe14d', '#c22a2a', 0.6); SHK = Math.max(SHK, 8); } }
        if (e.v === 'tree') burst(e.x, e.y, 18, '#9df0a2', { v: 420, k: 'leaf', d: 0.9, r: 10 });
        if (e.v === 'flameBig') { ring(e.x, e.y, 20, 190, '#ff9b4a', 0.5, 18); burst(e.x, e.y, 22, '#ffb35c', { v: 520, d: 0.7, r: 12 }); SHK = 16; }
        if (e.v === 'meteor' || e.v === 'bell') { ring(e.x, e.y, 10, 90, '#fff2a8', 0.35, 8); SHK = Math.max(SHK, 6); }
        if (e.v === 'splash') burst(e.x, e.y, 5, '#bfe9ff', { k: 'bub', v: 190, d: 0.5, r: 8 });
        if (e.v === 'bell5') burst(e.x, e.y, 6, '#b9c0ff', { k: 'leaf', v: 260, d: 0.6, r: 8 });
        if (e.v === 'sunray') { ring(e.x, e.y, 14, 130, '#ffd06a', 0.4, 12); burst(e.x, e.y, 14, '#ffb15c', { k: 'star', v: 420, d: 0.7, r: 11 }); SHK = Math.max(SHK, 10); }
        if (e.v === 'orb') { ring(e.x, e.y, 8, 66, ltOf(G, e.o), 0.26, 8); burst(e.x, e.y, 6, ltOf(G, e.o), { k: 'star', v: 260, d: 0.5, r: 8 }); }
        if (e.v === 'mark' || e.v === 'chime') { ring(e.x, e.y, 60, 14, '#ffffff', 0.28, 6); burst(e.x, e.y, 5, '#eef2ff', { k: 'star', v: 200, d: 0.5, r: 8 }); }
        if (e.v === 'flame' && e.kind === 'link') { ring(e.x, e.y, 14, 120, '#ff7a3d', 0.4, 14); burst(e.x, e.y, 14, '#ffb35c', { v: 460, d: 0.6, r: 10 }); SHK = Math.max(SHK, 9); }
        if (['void', 'candle', 'sun', 'line'].includes(e.v)) { ring(e.x, e.y, 12, 96, palOf(G, e.o, e.kind)[1], 0.3, 11); burst(e.x, e.y, 10, palOf(G, e.o, e.kind)[1], { k: 'star', v: 420, d: 0.55, r: 9 }); }
        if (e.v === 'ice' || e.v === 'snow') burst(e.x, e.y, 5, '#dff6ff', { k: 'star', v: 200, d: 0.6, r: 9 });
        break;
      }
      case 'ko': if (v) v.ko = 0.001; burst(e.x, e.y, e.boss ? 46 : 18, MB.EL[E.el].lt, { v: e.boss ? 620 : 380, d: e.boss ? 1.1 : 0.6, r: e.boss ? 13 : 9 }); burst(e.x, e.y, e.boss ? 20 : 6, '#ffffff', { k: 'star', v: 300, d: 0.8, r: 12 }); ring(e.x, e.y, 20, e.boss ? 330 : 130, '#fff', e.boss ? 0.7 : 0.4, e.boss ? 22 : 10); SHK = Math.max(SHK, e.boss ? 26 : 8); if (e.boss) FLASH = { col: '#fff', t: 0, d: 0.3, a: 0.4 }; break;
      case 'launch': TRAIL = {}; ring(G.al[e.i].x, G.al[e.i].y, 30, 110, ltOf(G, e.i), 0.35, 10); if (e.fb) { FLASH = { col: ltOf(G, e.i), t: 0, d: 0.4, a: 0.5 }; SHK = 14; } break;
      case 'wall': burst(e.x, e.y, 5, '#ffffff', { v: 200, d: 0.35, r: 5 }); break;
      case 'block': burst(e.x, e.y, 5, '#d7dcf6', { v: 200, d: 0.35, r: 5 }); break;
      case 'link': { if (av) av.link = 1; const id = G.al[e.i].id, l = MB.byId(id).link, q = palOf(G, e.i, l.el ? 'link' : 'linkN'); ring(e.x, e.y, 26, 128, q[0], 0.42, 13); ring(e.x, e.y, 14, 86, '#fff', 0.3, 6); burst(e.x, e.y, 14, q[1], { k: 'star', v: 420, d: 0.55, r: 10 }); FX2.push({ k: 'pillar', x: e.x, y: e.y, t: 0, d: 0.42, c: q }); say(l.n, e.x, e.y - 62, 25, '#fff', l.el ? colOf(G, e.i) : '#5b6488', 1.05, 26); SHK = Math.max(SHK, 6); break; }
      case 'sub': { const s = MB.byId(G.al[e.i].id).sub, y = e.y > 800 ? e.y - 92 : e.y + 66; say(`＋ ${s.n}`, e.x, y, 18, s.el ? ltOf(G, e.i) : '#eef2ff', '#1b2050', 0.95, 12); break; }
      case 'heal': if (e.n > 0) { num(e.x, e.y - 30, e.n, { pre: '+', size: 28, fill: '#b9ffcb', line: '#0c6b3c', spread: 16, d: 0.9 }); burst(e.x, e.y, 5, '#a8ffc4', { v: 130, g: -160, d: 0.7, r: 6 }); } if (e.why) say(e.why, e.x, e.y - 64, 22, '#d8ffe2', '#0c6b3c', 1); break;
      case 'wheal': G.al.forEach((a, k) => { burst(a.x, a.y, 8, '#a8ffc4', { v: 150, g: -200, d: 0.9, r: 7 }); ring(a.x, a.y, 24, 80, '#9dffc0', 0.6, 7); }); break;
      case 'march': { const a = G.al[e.i]; ring(a.x, a.y, 24, 120, '#c9d4ff', 0.45, 12); burst(a.x, a.y, 10, '#b9c0ff', { k: 'leaf', v: 300, d: 0.7, r: 9 }); if (!TX.some((t) => t.s === '号令！')) say('号令！', W / 2, 470, 60, '#fff', '#3a3fc8', 1); break; }
      case 'nip': say('はさまった！', e.x, Math.max(80, e.y - 56), 25, '#fff', '#a8400a', 0.7); ring(e.x, e.y, 20, 84, '#ffd24a', 0.35, 8); break;
      case 'flip': { const px = e.s === 'L' ? 100 : e.s === 'R' ? W - 100 : Math.max(110, Math.min(W - 110, e.x)), py = e.s === 'T' ? 74 : e.s === 'B' ? H - 80 : e.y + 34; say(e.c === 'red' ? '壁が赤に' : '壁が青に', px, py, 19, '#fff', e.c === 'red' ? '#c2291c' : '#1559c9', 0.8); break; }
      case 'chain': say(e.n >= 8 ? 'CHAIN MAX　3倍' : `CHAIN ${e.n}`, e.x, e.y - 74, e.n >= 8 ? 30 : 20 + e.n, e.n >= 8 ? '#ffe14d' : '#ffd9f4', '#8a1f6a', 0.5, 16); if (e.n >= 8) { ring(e.x, e.y, 30, 190, '#ffe14d', 0.5, 16); SHK = Math.max(SHK, 14); } break;
      case 'cb': ring(e.x, e.y, 10, 90 + e.n * 10, '#ffd24a', 0.4, 12); burst(e.x, e.y, 8 + e.n * 2, '#ffe9a0', { k: 'star', v: 280, d: 0.6, r: 9 }); say(`COUNT ${e.n}　+${Math.round(MB.CB_UP * e.n * 100)}%`, G.al[e.i].x, G.al[e.i].y - 60, 22 + e.n, '#fff3b0', '#9a5a00', 0.8); break;
      case 'weigh': ring(e.x, e.y, 70, 30, e.by === 'boss' ? '#d9b8ff' : '#ffe9a0', 0.45, 8); say(`＋${e.w}`, e.x, e.y - 44, 32, '#fff', e.by === 'boss' ? '#5a2bc4' : '#9a5a00', 0.9); break;
      case 'open': FLASH = { col: '#fff2b0', t: 0, d: 0.35, a: 0.45 }; ring(W / 2, e.y - 200, 30, 620, '#ffe9a0', 0.7, 26); say('天秤がつりあった！', W / 2, e.y - 60, 40, '#fff', '#9a5a00', 1.2); SHK = 14; break;
      case 'zone': say(e.up ? '業火の線が おりてくる' : '大波の線が あがってくる', W / 2, e.z + (e.up ? 34 : -34), 30, '#fff', e.up ? '#a8320a' : '#0f56a8', 1.3, 8); break;
      case 'refl': num(e.x, e.y, e.n, { size: 48, fill: '#ffe14d', line: '#9a5a00', d: 1.1 }); say('判決が返った！', e.x, e.y - 70, 32, '#fff', '#9a5a00', 1.2); ring(e.x, e.y, 20, 260, '#ffe9a0', 0.6, 20); if (v) v.hit = 1; SHK = 18; break;
      case 'fbdown': say(`FB ＋${e.n}`, G.al[e.i].x, G.al[e.i].y - 44, 23, '#e9dcff', '#5a2bc4', 1); burst(G.al[e.i].x, G.al[e.i].y, 8, '#b48bff', { v: 160, g: 160, d: 0.8 }); break;
      case 'bubble': burst(e.x, e.y, 14, '#9fdcff', { k: 'bub', v: 240, g: -120, d: 0.9, r: 10 }); break;
      case 'barrier': ring(G.al[e.i].x, G.al[e.i].y, 70, 46, '#9fd8ff', 0.4, 6); break;
      case 'hurt': if (av) av.hit = 1; if (e.n > 0) num(e.x, e.y - 24, e.n, { pre: '-', size: 32, fill: '#ff6a6a', line: '#fff', spread: 14, d: 0.95 }); else if (e.g > 0) say('GUARD', e.x, e.y - 40, 22, '#bfe6ff', '#1559c9', 0.6); SHK = Math.max(SHK, 9); burst(e.x, e.y, 7, '#ff9a9a', { v: 260, d: 0.4 }); break;
      case 'up': say(e.w, G.al[e.i].x, G.al[e.i].y - 60, 23, '#ffe9a8', '#b0560a', 0.8); break;
      case 'fbup': say(`FB −${e.n}`, G.al[e.i].x, G.al[e.i].y - 44, 21, '#ffe14d', '#7a4a00', 0.8); break;
      case 'fbready': ring(G.al[e.i].x, G.al[e.i].y, 30, 96, '#ffe14d', 0.5, 8); break;
      case 'warp': burst(e.x, e.y, 12, '#d0b0ff', { v: 260, d: 0.5 }); burst(e.x2, e.y2, 14, '#d0b0ff', { v: 340, d: 0.5 }); ring(e.x2, e.y2, 10, 80, '#c79bff', 0.35, 8); TRAIL = []; break;
      case 'pick': burst(e.x, e.y, 8, '#ffe9a8', { v: 200, d: 0.5 }); say(`地雷 ×${e.n}`, e.x, e.y - 42, 22, '#ffe9a8', '#7a4a00', 0.8); break;
      case 'mine': ring(e.x, e.y, 10, 130, '#ff9b4a', 0.4, 18); burst(e.x, e.y, 20, '#ffb35c', { v: 420, d: 0.6, r: 10 }); SHK = 16; break;
      case 'boom': ring(e.x, e.y, 10, 80, '#ffd06a', 0.3, 12); break;
      case 'dw': burst(e.x, e.y, 14, '#ff6fa0', { v: 320, d: 0.45 }); break;
      case 'slow': say('減速', e.x, e.y - 24, 22, '#bfe6ff', '#1d3f8a', 0.6); break;
      case 'guard': burst(e.x, e.y, 6, '#aef0ff', { k: 'star', v: 180, d: 0.4, r: 8 }); break;
      case 'grav': burst(e.x, e.y, 3, '#c79bff', { v: 120, d: 0.4, r: 6 }); break;
      case 'poison': say('毒', e.x, e.y - 50, 24, '#e6b8ff', '#5a1f9a', 0.7); break;
      case 'ptick': num(e.x, e.y, e.n, { size: 27, fill: '#e6b8ff', line: '#5a1f9a' }); burst(e.x, e.y, 5, '#c98bff', { k: 'bub', g: -120, v: 110, d: 0.7 }); break;
      case 'bubbly': burst(G.al[e.i].x, G.al[e.i].y, 20, '#bfeaff', { k: 'bub', v: 280, d: 0.9, r: 12 }); ring(G.al[e.i].x, G.al[e.i].y, 20, 90, '#bfeaff', 0.45, 8); say('減速しにくい', G.al[e.i].x, G.al[e.i].y - 60, 22, '#e6f8ff', '#1d5fb8', 0.9); break;
      case 'box': burst(e.x, e.y, 16, '#ffc4e6', { k: 'leaf', v: 300, d: 0.7, r: 9 }); ring(e.x, e.y, 14, 70, '#ffe0f2', 0.3, 7); break;
      case 'orb': burst(e.x, e.y, 10, '#8ff3ff', { v: 220, d: 0.5 }); say('エーテル', e.x, e.y - 44, 22, '#d8fbff', '#0a6fa0', 0.8); break;
      case 'break': ring(e.x, e.y, 60, 190, '#bff6ff', 0.5, 16); burst(e.x, e.y, 30, '#d8fbff', { k: 'star', v: 460, d: 0.8, r: 12 }); say('守りが割れた', e.x, e.y - 50, 28, '#fff', '#0a6fa0', 1); SHK = Math.max(SHK, 14); break;
      case 'guardup': ring(e.x, e.y, 170, 70, '#8ff3ff', 0.5, 10); break;
      case 'tint': burst(e.x, e.y, 14, e.c === 'red' ? '#ff9a8a' : '#8ac8ff', { v: 300, d: 0.5 }); say(e.c === 'red' ? '赤：じかに当てる力アップ' : '青：LINK SKILL アップ', G.al[e.i].x, G.al[e.i].y - 60, 22, '#fff', e.c === 'red' ? '#c2291c' : '#1559c9', 0.8); break;
      case 'lay': ring(e.x, e.y, 60, 20, '#ffb35c', 0.35, 5); break;
      case 'call': e.l.forEach((i) => { const q = G.en[i]; if (VE[i]) { VE[i].ko = 0; VE[i].pop = 0; } ring(q.x, q.y, 20, 100, MB.EL[q.el].lt, 0.5, 8); }); break;
      case 'back': if (v) { v.ko = 0; v.pop = 0; v.hp = 0; } ring(e.x, e.y, 110, 30, '#ffe9a8', 0.5, 9); burst(e.x, e.y, 14, '#ffe9a8', { k: 'star', v: 220, d: 0.8, r: 10 }); say('もどってきた', e.x, e.y - 46, 22, '#fff3c4', '#8a4a00', 1); break;
      case 'shift': burst(e.x, e.y, 12, MB.EL[E.el].lt, { v: 200, d: 0.6 }); break;
      case 'delay': G.en.forEach((q) => { if (MB.Engine.alive(q)) { say('行動 +2', q.x, q.y - 66, 24, '#e9dcff', '#5a2bc4', 1.1); ring(q.x, q.y, 100, 40, '#c79bff', 0.6, 8); } }); break;
      case 'charge': if (v) v.atk = 1; break;
      case 'eatk': onAtk(G, e); break;
      case 'beam': SHK = Math.max(SHK, 5); break;
      default: break;
    }
  };
  const FX2 = [];  // 見せるだけの光（LINK の柱）
  const EA = [];   // 敵のこうげきの絵 { k, t, d, … }
  function onAtk(G, e) {
    const col = MB.EL[e.el].col, lt = MB.EL[e.el].lt;
    if (e.k === 'shot') EA.push({ k: 'shot', x: e.x, y: e.y, i: e.i, t: 0, d: 0.28, col, lt });
    else if (e.k === 'spread') { for (let i = 0; i < 18; i++) EA.push({ k: 'dotray', x: e.x, y: e.y, a: (i / 18) * TAU, t: 0, d: 0.5, col, lt }); }
    else if (e.k === 'call') { ring(e.x, e.y, 40, 420, lt, 0.7, 14); burst(e.x, e.y, 22, lt, { k: 'star', v: 380, d: 0.9, r: 12 }); }
    else if (e.k === 'blow') { SHK = 26; for (let i = 0; i < 26; i++) EA.push({ k: 'wind', x: L + ((i * 131) % (R - L)), y: T - (i % 7) * 60, t: 0, d: 0.55, col, lt }); }
    else if (e.k === 'end') { FLASH = { col: '#1a0010', t: 0, d: 1, a: 0.95 }; SHK = 40; ring(e.x, e.y, 40, 1100, '#ff2a4a', 1, 60); ring(e.x, e.y, 20, 900, '#fff', 0.8, 20); }
    else if (e.k === 'crush') { FLASH = { col: '#ff5a2a', t: 0, d: 0.5, a: 0.55 }; SHK = 34; for (let i = 0; i < 9; i++) EA.push({ k: 'crack', x: W / 2, y: 600, a: (i / 9) * TAU + 0.3, t: 0, d: 0.7, col: '#ff6a3d', lt: '#fff' }); ring(W / 2, 600, 30, 620, '#ff9b5c', 0.6, 30); }
    else if (e.k === 'fbd') { ring(e.x, e.y, 40, 900, '#b48bff', 0.8, 16); G.al.forEach((a) => EA.push({ k: 'clock', x: a.x, y: a.y, t: 0, d: 0.9, col: '#b48bff', lt: '#fff' })); }
    else if (e.k === 'judge') { FLASH = { col: '#fff2b0', t: 0, d: 0.5, a: 0.5 }; SHK = 24; if (e.half) for (let i = 0; i < 6; i++) EA.push({ k: 'wind', x: (e.half > 0 ? L + 30 : 390) + i * 56, y: T - (i % 3) * 80, t: 0, d: 0.6, col: '#ffd24a', lt: '#ffe9a0' }); }
    else if (e.k === 'blaze' || e.k === 'flood') { FLASH = { col: e.up ? '#ff6a2a' : '#4fc8ff', t: 0, d: 0.5, a: 0.42 }; SHK = 30; EA.push({ k: 'zone', up: e.up, z: e.z, t: 0, d: 0.85 }); }
    else if (e.k === 'doom') { FLASH = { col, t: 0, d: 0.7, a: 0.65 }; SHK = 30; ring(e.x, e.y, 40, 900, lt, 0.8, 40); ring(e.x, e.y, 20, 700, '#fff', 0.7, 16); }
    else if (e.k === 'ring') { EA.push({ k: 'disc', x: e.x, y: e.y, r: e.r, q: G.en[e.e].q + e.r - G.en[e.e].r, t: 0, d: 0.42, col, lt }); SHK = Math.max(SHK, 10); }
    else (e.ln || []).forEach(([a, len]) => EA.push({ k: 'ray', x: e.x, y: e.y, a, len, t: 0, d: 0.42, col, lt }));
  }

  // ── 部品 ──
  /** 丸い顔のコマ（1回だけ描いて使いまわす） */
  function token(key, url, r, ringCol, style) {
    const k = `${key}|${Math.round(r * K)}`;
    let o = SPR.get(k);
    const im = pic(url);
    if (o && (o.ok || !im)) return o.cv;
    const s = (r + 14) * 2;
    o = { cv: mk(s * K, s * K), ok: !!im };
    const g = o.cv.getContext('2d');
    g.scale(K, K); g.translate(s / 2, s / 2);
    if (style) {   // 四角いボス：背景つきの全身の絵を、そのまま出す。style＝{ q, race }
      const F = FRAME[style.race] || FRAME.hourai, b = 8;
      rr(g, -r - 3, -r - 3, r * 2 + 6, r * 2 + 6, style.q + 3); g.fillStyle = F[0]; g.fill();
      const q = g.createLinearGradient(-r, -r, r, r); q.addColorStop(0, F[1][0]); q.addColorStop(0.45, F[1][1]); q.addColorStop(1, F[1][2]);
      rr(g, -r, -r, r * 2, r * 2, style.q); g.fillStyle = q; g.fill();
      g.save(); rr(g, -r + b, -r + b, (r - b) * 2, (r - b) * 2, style.q - b + 2); g.fillStyle = '#26305c'; g.fill(); g.clip();
      if (im) g.drawImage(im, -r + b, -r + b, (r - b) * 2, (r - b) * 2);
      const v = g.createLinearGradient(0, 0, 0, r); v.addColorStop(0.35, 'rgba(8,6,30,0)'); v.addColorStop(1, 'rgba(8,6,30,.5)'); g.fillStyle = v; g.fillRect(-r, 0, r * 2, r);
      g.restore();
      rr(g, -r + b, -r + b, (r - b) * 2, (r - b) * 2, style.q - b + 2); g.strokeStyle = ringCol; g.lineWidth = 5; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.stroke();   // 属性の色の線
      const z = r - 7; [[-z, -z], [z, -z], [-z, z], [z, z]].forEach(([x, y]) => { star(g, x * 0.95, y * 0.95, 11, 4, 0.46, 0); g.fillStyle = F[1][0]; g.fill(); g.strokeStyle = F[0]; g.lineWidth = 1.5; g.stroke(); });
      SPR.set(k, o);
      return o.cv;
    }
    circ(g, 0, 0, r + 3); g.fillStyle = '#fff'; g.fill();
    circ(g, 0, 0, r); g.fillStyle = ringCol; g.fill();
    g.save(); circ(g, 0, 0, r - 5); g.fillStyle = '#26305c'; g.fill(); g.clip();
    const q = r - 4; if (im) g.drawImage(im, -q, -q, q * 2, q * 2);
    const sh = g.createLinearGradient(0, -r, 0, r); sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(0.75, 'rgba(10,10,50,0)'); sh.addColorStop(1, 'rgba(10,10,50,.38)');
    g.fillStyle = sh; g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
    SPR.set(k, o);
    return o.cv;
  }
  /** 四角い小さな敵の足もとの石（★ 12-21 ご指定「なぜ囲われているのか」→ わくの線をやめて、当たる形がわかるくらいの平たい石にする） */
  function plate(r, q, el) {
    const k = `plate|${el}|${Math.round(r * K)}`;
    let o = SPR.get(k);
    if (o) return o.cv;
    const s = (r + 12) * 2;
    o = { cv: mk(s * K, s * K), ok: true };
    const g = o.cv.getContext('2d'), E = MB.EL[el];
    g.scale(K, K); g.translate(s / 2, s / 2);
    rr(g, -r, -r + 6, r * 2, r * 2, q); g.fillStyle = 'rgba(6,6,30,.4)'; g.fill();
    const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, 'rgba(126,132,176,.5)'); gr.addColorStop(1, 'rgba(58,62,104,.82)');
    rr(g, -r, -r, r * 2, r * 2, q); g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(16,18,48,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r, -r * 0.3); g.lineTo(r, -r * 0.36); g.moveTo(-r, r * 0.4); g.lineTo(r, r * 0.34); g.moveTo(-r * 0.25, -r); g.lineTo(-r * 0.2, -r * 0.33); g.moveTo(r * 0.3, -r * 0.34); g.lineTo(r * 0.24, r * 0.36); g.moveTo(-r * 0.35, r * 0.38); g.lineTo(-r * 0.3, r); g.stroke();
    const gl = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.3); gl.addColorStop(0, E.col + '66'); gl.addColorStop(1, E.col + '00'); g.fillStyle = gl; g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
    SPR.set(k, o);
    return o.cv;
  }
  /** 重力バリア（★ 12-21 作り直し）：星をすいこむ重い光の膜。うずの線と、ふちの光（動くぶんは drawGrav） */
  function gravSpr(e) {
    const k = `grav|${Math.round(e.r)}|${Math.round(e.q)}|${e.grav}|${Math.round(K * 100)}`;
    let o = SPR.get(k);
    if (o) return o;
    const z = e.r + e.grav, s = (z + 14) * 2, q = Math.min(z, e.q + e.grav);
    o = { cv: mk(s * K, s * K), sw: mk(z * 2.1 * K, z * 2.1 * K), ok: true };
    let g = o.cv.getContext('2d');
    g.scale(K, K); g.translate(s / 2, s / 2);
    const gr = g.createRadialGradient(0, 0, e.r * 0.7, 0, 0, z * (e.q < e.r ? 1.22 : 1));
    gr.addColorStop(0, 'rgba(14,2,60,.72)'); gr.addColorStop(0.5, 'rgba(40,8,130,.62)'); gr.addColorStop(0.82, 'rgba(98,30,232,.6)'); gr.addColorStop(0.95, 'rgba(168,96,255,.82)'); gr.addColorStop(1, 'rgba(236,206,255,.95)');
    rr(g, -z, -z, z * 2, z * 2, q); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(150,96,255,.4)'; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#c9a8ff'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke();
    rr(g, -z + 9, -z + 9, z * 2 - 18, z * 2 - 18, Math.max(4, q - 9)); g.strokeStyle = 'rgba(214,190,255,.45)'; g.lineWidth = 1.5; g.stroke();
    g = o.sw.getContext('2d');   // うず（まわす絵）
    g.scale(K, K); g.translate(z * 1.05, z * 1.05);
    for (let i = 0; i < 9; i++) {
      g.rotate(TAU / 9);
      const l = g.createLinearGradient(0, 0, z, 0); l.addColorStop(0.3, 'rgba(160,230,255,0)'); l.addColorStop(0.7, i % 3 ? 'rgba(214,180,255,.75)' : 'rgba(150,235,255,.9)'); l.addColorStop(1, 'rgba(255,220,255,.1)');
      g.beginPath(); g.moveTo(e.r * 0.75, 0); g.bezierCurveTo(e.r * 1.05, 4, z * 0.96, z * 0.22, z * 0.86, z * 0.56); g.strokeStyle = l; g.lineWidth = i % 3 ? 2 : 4.5; g.lineCap = 'round'; g.stroke();
    }
    SPR.set(k, o);
    return o;
  }
  function drawGrav(e, x, y, weak) {
    const o = gravSpr(e), z = e.r + e.grav, a = weak ? 0.5 : 1, peri = 8 * Math.max(0, e.r - e.q) + TAU * Math.min(z, e.q + e.grav);
    c.save(); c.globalAlpha = a; c.drawImage(o.cv, x - o.cv.width / K / 2, y - o.cv.height / K / 2, o.cv.width / K, o.cv.height / K);
    shape(c, e, x, y, e.grav - 2); c.clip();
    c.translate(x, y); c.rotate(now * 0.7); c.drawImage(o.sw, -z * 1.05, -z * 1.05, z * 2.1, z * 2.1); c.restore();
    for (let k = 0; k < 2; k++) { const p = (now * 0.55 + k * 0.5) % 1; shape(c, e, x, y, e.grav * (1 - p * p)); c.globalAlpha = a * 0.6 * Math.sin(p * Math.PI); c.strokeStyle = '#ead9ff'; c.lineWidth = 2.5; c.stroke(); }
    // ふちを走る光
    c.globalAlpha = a; c.lineCap = 'round'; shape(c, e, x, y, e.grav); c.setLineDash([peri * 0.09, peri * 0.91 / 3 - peri * 0.06]); c.lineDashOffset = -now * 150; c.strokeStyle = '#fff'; c.lineWidth = 4.5; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    c.globalAlpha = 1;
  }
  /** ワープ（★ 12-21 作り直し・番号なし）：星のうずの門。出る先は、ねらったときに光る（drawAim） */
  function warpSpr() {
    const k = 'warp|' + Math.round(K * 100);
    let o = SPR.get(k);
    if (o) return o;
    const r = GEO.WARP_R + 4, s = (r + 8) * 2;
    o = { cv: mk(s * K, s * K), sw: mk(s * K, s * K), ok: true };
    let g = o.cv.getContext('2d');
    g.scale(K, K); g.translate(s / 2, s / 2);
    const d = g.createRadialGradient(0, 0, 2, 0, 0, r); d.addColorStop(0, '#02010c'); d.addColorStop(0.55, '#150a4a'); d.addColorStop(1, '#3a1fa8');
    circ(g, 0, 0, r); g.fillStyle = d; g.fill();
    g = o.sw.getContext('2d');
    g.scale(K, K); g.translate(s / 2, s / 2); g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const col = ['#8fe9ff', '#b48bff', '#ff9af0'][i % 3];
      g.save(); g.rotate((i / 6) * TAU);
      for (let j = 0; j < 26; j++) { const t = j / 26, a0 = t * 2.7, a1 = (j + 1.4) / 26 * 2.7, r0 = 5 + t * (r - 7), r1 = 5 + (j + 1.4) / 26 * (r - 7); g.globalAlpha = 0.15 + t * 0.8; g.strokeStyle = t > 0.82 ? '#fff' : col; g.lineWidth = (i % 2 ? 1.4 : 3) * (0.5 + t * 0.9); g.beginPath(); g.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); g.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1); g.stroke(); }
      g.restore();
    }
    g.globalAlpha = 1;
    SPR.set(k, o);
    return o;
  }
  function drawWarp(p, i, dim) {
    const o = warpSpr(), w = o.cv.width / K, r = GEO.WARP_R + 4, a = dim ? 0.45 : 1, sp = now * 2.4 + i;
    lit(p.x, p.y, r * 2, '#7a4bff', a * 0.6);
    c.save(); c.translate(p.x, p.y); c.globalAlpha = a;
    c.drawImage(o.cv, -w / 2, -w / 2, w, w);
    c.rotate(-sp); c.drawImage(o.sw, -w / 2, -w / 2, w, w); c.rotate(sp);
    c.rotate(-sp * 1.9); c.drawImage(o.sw, -w * 0.29, -w * 0.29, w * 0.58, w * 0.58); c.rotate(sp * 1.9);
    circ(c, 0, 0, 5 + Math.sin(now * 5 + i)); c.fillStyle = '#fff'; c.fill();
    circ(c, 0, 0, r); c.strokeStyle = '#d9c6ff'; c.lineWidth = 3; c.stroke();
    c.lineCap = 'round'; c.strokeStyle = '#8ff3ff'; c.lineWidth = 4.5; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(0, 0, r + 5, now * 1.5 + (k * TAU) / 3, now * 1.5 + (k * TAU) / 3 + 0.8); c.stroke(); }
    for (let k = 0; k < 4; k++) { const q = (now * 0.8 + k / 4) % 1, z = r + 16 - q * (r + 8), t = k * 1.7 + q * 2.6 + i; c.globalAlpha = a * Math.sin(q * Math.PI); circ(c, Math.cos(-t) * z, Math.sin(-t) * z, 3.2 - q * 2); c.fillStyle = k % 2 ? '#8ff3ff' : '#ffd0fa'; c.fill(); }
    c.restore(); c.globalAlpha = 1;
  }
  /** 地雷1つ（床の上・持っている子のまわり） */
  function mineSpr() {
    const k = 'mine|' + Math.round(K * 100);
    let o = SPR.get(k);
    if (o) return o.cv;
    o = { cv: mk(64 * K, 64 * K), ok: true };
    const g = o.cv.getContext('2d');
    g.scale(K, K); g.translate(32, 32);
    // 外がわの明るいふち → とげ → 玉（床の絵が細かくても、形がわかるように）
    for (const [col, w] of [['#ffe2b0', 3.5], ['#3a3f66', 0]]) { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; circ(g, Math.cos(a) * 19, Math.sin(a) * 19, 5 + w); g.fillStyle = col; g.fill(); } circ(g, 0, 0, 18 + w); g.fill(); }
    const q = g.createRadialGradient(-6, -8, 2, 0, 0, 19); q.addColorStop(0, '#c9cff2'); q.addColorStop(0.45, '#666ea8'); q.addColorStop(1, '#2b3060');
    circ(g, 0, 0, 18); g.fillStyle = q; g.fill(); g.strokeStyle = '#12153c'; g.lineWidth = 3; g.stroke();
    SPR.set(k, o);
    return o.cv;
  }
  /** ボール絵の左上の、LINK SKILL の印 */
  function linkChip(id) {
    const k = `lk|${id}|${Math.round(K * 100)}`;
    let o = SPR.get(k);
    if (o) return o.cv;
    o = { cv: mk(36 * K, 36 * K), ok: true };
    const g = o.cv.getContext('2d'), ch = MB.byId(id), l = ch.link, E = l.el ? MB.EL[ch.el] : { col: '#8a94ba', lt: '#ffffff' };
    g.scale(K, K); g.translate(18, 18);
    circ(g, 0, 0, 16); g.fillStyle = '#fff'; g.fill(); circ(g, 0, 0, 14); g.fillStyle = l.el ? E.col : '#4a5270'; g.fill(); circ(g, 0, 0, 10.5); g.fillStyle = 'rgba(12,10,50,.5)'; g.fill();
    g.scale(0.86, 0.86); g.translate(-12, -12); g.fillStyle = g.strokeStyle = E.lt; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round';
    if (l.f) g.fill(new Path2D(l.f)); if (l.s) g.stroke(new Path2D(l.s));
    SPR.set(k, o);
    return o.cv;
  }
  const put = (o, x, y, s) => { const w = (o.width / K) * (s || 1), h = (o.height / K) * (s || 1); c.drawImage(o, x - w / 2, y - h / 2, w, h); };

  // こうげきの種類の印（数字のよこ）
  function atkIcon(k, x, y, s) {
    c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = s * 0.22; c.lineCap = 'round';
    c.beginPath();
    if (k === 'shot') { circ(c, x, y, s * 0.42); c.fill(); }
    else if (k === 'spread') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; circ(c, x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.2); c.fill(); } }
    else if (k === 'laser') { c.moveTo(x - s * 0.7, y + s * 0.5); c.lineTo(x + s * 0.7, y - s * 0.5); c.stroke(); }
    else if (k === 'cross') { c.moveTo(x - s * 0.75, y); c.lineTo(x + s * 0.75, y); c.moveTo(x, y - s * 0.75); c.lineTo(x, y + s * 0.75); c.stroke(); }
    else if (k === 'ring') { c.arc(x, y, s * 0.6, 0, TAU); c.stroke(); }
    else if (k === 'call') { c.arc(x, y, s * 0.6, 0.5, TAU - 0.9); c.stroke(); c.beginPath(); c.moveTo(x + s * 0.95, y - s * 0.55); c.lineTo(x + s * 0.25, y - s * 0.5); c.lineTo(x + s * 0.75, y + s * 0.1); c.closePath(); c.fill(); }
    else if (k === 'blow') { for (let i = -1; i < 2; i++) { c.moveTo(x + i * s * 0.62, y - s * 0.75); c.lineTo(x + i * s * 0.62, y + s * 0.55); } c.stroke(); c.beginPath(); c.moveTo(x - s * 0.9, y + s * 0.3); c.lineTo(x, y + s); c.lineTo(x + s * 0.9, y + s * 0.3); c.closePath(); c.fill(); }
    else if (k === 'crush') { c.moveTo(x - s * 0.8, y - s * 0.7); c.lineTo(x - s * 0.1, y - s * 0.1); c.lineTo(x - s * 0.35, y + s * 0.2); c.lineTo(x + s * 0.7, y + s * 0.8); c.moveTo(x + s * 0.1, y - s * 0.8); c.lineTo(x + s * 0.75, y - s * 0.1); c.stroke(); }
    else if (k === 'fbd') { circ(c, x, y, s * 0.72); c.stroke(); c.beginPath(); c.moveTo(x, y - s * 0.4); c.lineTo(x, y); c.lineTo(x + s * 0.32, y + s * 0.18); c.stroke(); }
    else if (k === 'judge') { c.moveTo(x, y - s * 0.8); c.lineTo(x, y + s * 0.8); c.moveTo(x - s * 0.8, y - s * 0.45); c.lineTo(x + s * 0.8, y - s * 0.45); c.moveTo(x - s * 0.95, y + s * 0.2); c.quadraticCurveTo(x - s * 0.65, y + s * 0.65, x - s * 0.35, y + s * 0.2); c.moveTo(x + s * 0.35, y + s * 0.2); c.quadraticCurveTo(x + s * 0.65, y + s * 0.65, x + s * 0.95, y + s * 0.2); c.stroke(); }
    else if (k === 'blaze') { c.moveTo(x, y - s * 1.05); c.quadraticCurveTo(x + s * 0.95, y - s * 0.1, x + s * 0.6, y + s * 0.6); c.quadraticCurveTo(x, y + s * 1.2, x - s * 0.6, y + s * 0.6); c.quadraticCurveTo(x - s * 0.95, y, x - s * 0.35, y - s * 0.35); c.quadraticCurveTo(x - s * 0.2, y - s * 0.05, x, y - s * 1.05); c.fill(); }
    else if (k === 'flood') { for (let i = 0; i < 2; i++) { const q = y - s * 0.3 + i * s * 0.75; c.moveTo(x - s, q); c.quadraticCurveTo(x - s * 0.5, q - s * 0.7, x, q); c.quadraticCurveTo(x + s * 0.5, q + s * 0.7, x + s, q); } c.stroke(); }
    else if (k === 'end') { c.moveTo(x - s * 0.65, y - s * 0.65); c.lineTo(x + s * 0.65, y + s * 0.65); c.moveTo(x + s * 0.65, y - s * 0.65); c.lineTo(x - s * 0.65, y + s * 0.65); c.stroke(); }
    else { star(c, x, y, s * 0.95, 8, 0.45, now * 2); c.fill(); }
  }

  function drawGim(G) {
    const g = G.gim;
    // ダメージウォール・減速壁
    g.dw.forEach((q) => {
      const [x, y, w, h] = segBox(q, 22), a = 0.72 + 0.28 * Math.sin(now * 7);
      c.fillStyle = '#5a0a3a'; c.fillRect(x, y, w, h);
      c.globalAlpha = a; c.fillStyle = '#ff3d7a'; c.fillRect(x, y, w, h); c.globalAlpha = 1;
      const ver = w < h, n = Math.round((ver ? h : w) / 30);
      c.fillStyle = '#ffd0e2'; c.beginPath();
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, z = 9 + 3 * Math.sin(now * 9 + i * 1.7);
        if (ver) { const px = q.s === 'L' ? L : R, s = q.s === 'L' ? 1 : -1, py = y + h * t; c.moveTo(px, py - 11); c.lineTo(px + s * z, py); c.lineTo(px, py + 11); }
        else { const py = q.s === 'T' ? T : B, s = q.s === 'T' ? 1 : -1, px = x + w * t; c.moveTo(px - 11, py); c.lineTo(px, py + s * z); c.lineTo(px + 11, py); }
      }
      c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
    });
    // 減速壁：矢印が、とぎれずに流れつづける（★ 12-21 直し：前は少し動いてはもどっていた）
    g.slow.forEach((q) => {
      const [x, y, w, h] = segBox(q, 22), ver = w < h, len = ver ? h : w, gap = 30, off = (now * 46) % gap;
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      const gr = c.createLinearGradient(x, y, x + (ver ? w : 0), y + (ver ? 0 : h)); gr.addColorStop(0, '#0e2f86'); gr.addColorStop(0.5, '#2b6ee0'); gr.addColorStop(1, '#0e2f86');
      c.fillStyle = gr; c.fillRect(x, y, w, h);
      c.strokeStyle = '#d8f1ff'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      for (let t = off - gap; t < len + gap; t += gap) { if (ver) { c.moveTo(x + 5, y + t - 5); c.lineTo(x + w / 2, y + t + 4); c.lineTo(x + w - 5, y + t - 5); } else { c.moveTo(x + t - 5, y + 5); c.lineTo(x + t + 4, y + h / 2); c.lineTo(x + t - 5, y + h - 5); } }
      c.stroke(); c.restore();
      c.strokeStyle = '#9fd6ff'; c.lineWidth = 3; c.strokeRect(x, y, w, h);
    });
    // 色の壁：赤＝じかに当てる力（剣の形）・青＝LINK SKILL（輪の形）
    g.tint.forEach((q) => {
      const [x, y, w, h] = segBox(q, 20), red = q.c === 'red', ver = w < h, n = Math.round((ver ? h : w) / 64), a = 0.75 + 0.25 * Math.sin(now * 3);
      const gr = c.createLinearGradient(x, y, x + (ver ? w : 0), y + (ver ? 0 : h)); gr.addColorStop(0, red ? '#a3140c' : '#0d3fa8'); gr.addColorStop(1, red ? '#ff5b4a' : '#3f9dff');
      c.globalAlpha = a; c.fillStyle = gr; c.fillRect(x, y, w, h); c.globalAlpha = 1; c.strokeStyle = red ? '#ffd2c8' : '#cfe8ff'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h);
      if (g.flip) { c.setLineDash([10, 10]); c.lineDashOffset = -now * 30; c.strokeStyle = red ? '#5fb0ff' : '#ff7a6a'; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, w - 4, h - 4); c.setLineDash([]); }   // ウォールチェンジ：つぎの色の点線
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, px = ver ? x + w / 2 : x + w * t, py = ver ? y + h * t : y + h / 2;
        c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 2.6; c.beginPath();
        if (red) { c.moveTo(px, py - 8); c.lineTo(px + 6, py + 2); c.lineTo(px, py + 8); c.lineTo(px - 6, py + 2); c.closePath(); c.fill(); } else { c.arc(px, py, 5.5, 0, TAU); c.stroke(); }
      }
    });
    // カウントブーストウォール：金の壁。あと何回反応するかを、玉で見せる
    g.cb.forEach((q, i) => {
      const [x, y, w, h] = segBox(q, 22), ver = w < h, left = MB.CB_PER - ((G.phase === 'move' && G.sh && G.sh.cbN[i]) || 0), n = Math.round((ver ? h : w) / 70);
      const gr = c.createLinearGradient(x, y, x + (ver ? w : 0), y + (ver ? 0 : h)); gr.addColorStop(0, left ? '#a86400' : '#4a4030'); gr.addColorStop(0.5, left ? '#ffd24a' : '#7a705a'); gr.addColorStop(1, left ? '#a86400' : '#4a4030');
      c.fillStyle = gr; c.fillRect(x, y, w, h); c.strokeStyle = left ? '#fff3b0' : '#a89c80'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h);
      if (left) { c.globalAlpha = 0.35 + 0.25 * Math.sin(now * 5); c.fillStyle = '#fff'; const p = ((now * 0.5) % 1); if (ver) c.fillRect(x, y + h * p - 26, w, 52); else c.fillRect(x + w * p - 26, y, 52, h); c.globalAlpha = 1; }
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, px = ver ? x + w / 2 : x + w * t, py = ver ? y + h * t : y + h / 2; for (let z = 0; z < MB.CB_PER; z++) { const o = (z - (MB.CB_PER - 1) / 2) * 13; circ(c, px + (ver ? 0 : o), py + (ver ? o : 0), 4.6); c.fillStyle = z < left ? '#fff' : 'rgba(0,0,0,.4)'; c.fill(); } }
    });
    if (G.sc) drawScale(G);
    // 氷の壁：いま立っている組と、つぎに立つ組（うすい点線）
    g.ice.forEach((b) => {
      const on = b.g === G.beat % 2;
      if (on) {
        const q = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h); q.addColorStop(0, '#f4fdff'); q.addColorStop(0.5, '#9adcff'); q.addColorStop(1, '#4a9be8');
        c.fillStyle = 'rgba(0,10,50,.35)'; rr(c, b.x + 3, b.y + 8, b.w, b.h, 10); c.fill();
        c.fillStyle = q; rr(c, b.x, b.y, b.w, b.h, 10); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath();
        const ver = b.w < b.h, n = Math.max(2, Math.round((ver ? b.h : b.w) / 46));
        for (let i = 0; i < n; i++) { const t = (i + 0.4) / n; if (ver) { c.moveTo(b.x + 6, b.y + b.h * t); c.lineTo(b.x + b.w - 6, b.y + b.h * t + 14); } else { c.moveTo(b.x + b.w * t, b.y + 5); c.lineTo(b.x + b.w * t + 13, b.y + b.h - 5); } }
        c.stroke();
      } else { c.globalAlpha = 0.35 + 0.15 * Math.sin(now * 4); c.setLineDash([12, 9]); c.strokeStyle = '#cfeeff'; c.lineWidth = 3; rr(c, b.x, b.y, b.w, b.h, 10); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.12; c.fillStyle = '#cfeeff'; c.fill(); c.globalAlpha = 1; }
    });
    // 花の箱
    g.boxes.forEach((b) => {
      if (!b.on) return;
      const z = GEO.BOX;
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, b.x - z + 3, b.y - z + 8, z * 2, z * 2, 10); c.fill();
      const q = c.createLinearGradient(0, b.y - z, 0, b.y + z); q.addColorStop(0, '#ffe9f6'); q.addColorStop(1, '#f08cc4');
      c.fillStyle = q; rr(c, b.x - z, b.y - z, z * 2, z * 2, 10); c.fill(); c.strokeStyle = '#8a2a68'; c.lineWidth = 3.5; c.stroke();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; circ(c, b.x + Math.cos(a) * 10, b.y + Math.sin(a) * 10, 7.5); c.fillStyle = '#fff'; c.fill(); }
      circ(c, b.x, b.y, 6); c.fillStyle = '#ffc93d'; c.fill();
    });
    // エーテル
    g.orbs.forEach((p) => {
      if (!p.on) { c.globalAlpha = 0.3; c.setLineDash([5, 6]); circ(c, p.x, p.y, GEO.ORB_R - 4); c.strokeStyle = '#8ff3ff'; c.lineWidth = 2; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; return; }
      const y = p.y + Math.sin(now * 2.4 + p.x) * 3;
      lit(p.x, y, 46, '#3fdcff', 0.75);
      c.save(); c.translate(p.x, y); c.beginPath(); c.moveTo(0, -20); c.lineTo(14, -3); c.lineTo(0, 20); c.lineTo(-14, -3); c.closePath();
      const q = c.createLinearGradient(-12, -16, 12, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.5, '#5fe6ff'); q.addColorStop(1, '#1478d8'); c.fillStyle = q; c.fill(); c.strokeStyle = '#063a78'; c.lineWidth = 3; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-14, -3); c.lineTo(14, -3); c.moveTo(0, -20); c.lineTo(-4, -3); c.lineTo(0, 20); c.stroke(); c.restore();
    });
    // ワープ
    const me = G.al[G.who], dim = me && (MB.hasAnti(me.id, 'warp'));
    g.warps.forEach((p, i) => drawWarp(p, i, dim));
    g.mines.forEach((p) => {
      if (!p.on) { c.globalAlpha = 0.3; c.setLineDash([5, 7]); circ(c, p.x, p.y, 18); c.strokeStyle = '#ffd06a'; c.lineWidth = 2; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; return; }
      const b = Math.sin(now * 6 + p.x) > 0.3;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(p.x, p.y + 14, 20, 8, 0, 0, TAU); c.fill();
      lit(p.x, p.y, 40, '#ff8a4a', 0.35);
      put(mineSpr(), p.x, p.y);
      circ(c, p.x, p.y, 8); c.fillStyle = b ? '#ff5b4a' : '#8a2626'; c.fill(); if (b) lit(p.x, p.y, 22, '#ff5b4a', 0.7);
    });
    g.balls.forEach((p) => { if (!p.on) return; const y = p.y + Math.sin(now * 2 + p.x) * 4; lit(p.x, y, 40, '#7dffb0', 0.5); circ(c, p.x, y, GEO.BALL_R); c.fillStyle = 'rgba(200,255,220,.8)'; c.fill(); c.strokeStyle = '#2bbf70'; c.lineWidth = 4; c.stroke(); text('+', p.x, y, 34, '#12935a'); });
  }

  /** ★ 2026-12-26 業火・大波の線：線の向こう側をぬって、ふちに炎（波）を立てる。あと何回かの数字と、つぎの線（うすい点線）。数字がへるほど、こくなる */
  function drawZone(G) {
    if (G.phase === 'win' || G.phase === 'lose') return;
    let k = '', n = 99;
    G.en.forEach((e) => { if (e.hp <= 0 || e.late) return; e.at.forEach((q) => { if (q.k !== 'blaze' && q.k !== 'flood') return; const m = q.c + (e.hid ? 1 : 0); if (m < n) { n = m; k = q.k; } }); });
    if (!k) return;
    const up = k === 'blaze', y = MB.Engine.zoneY(G, k), y2 = MB.Engine.zoneY(G, k, 1), hot = n <= 1, z = 0.5 + 0.5 * Math.sin(now * (hot ? 7 : 2.6)), al = hot ? 0.5 + z * 0.16 : n === 2 ? 0.42 : n === 3 ? 0.33 : 0.24, wall = up ? T : B, s = up ? 1 : -1;
    const col = up ? ['255,86,24', '255,196,92', '#ff7a2e', '#ffe9a8'] : ['26,120,232', '120,226,255', '#3aa8ff', '#e2fbff'];
    const g = c.createLinearGradient(0, wall, 0, y); g.addColorStop(0, `rgba(${col[0]},${al * 0.75})`); g.addColorStop(0.6, `rgba(${col[0]},${al * 0.6})`); g.addColorStop(1, `rgba(${col[1]},${al})`);
    c.fillStyle = g; c.fillRect(L, Math.min(wall, y), R - L, Math.abs(y - wall));
    // ふち：線から上へ立つ炎の舌／線の上へもり上がる波がしら
    const t = saver() ? 0 : now, hh = hot ? 1.3 : 1, N = 13, wd = (R - L) / N;
    for (let q = 0; q < 2; q++) {
      const top = up ? y - (q ? 34 : 66) * hh : y - 16 * hh, gr = c.createLinearGradient(0, top, 0, up ? y : y + 54);
      c.beginPath(); c.moveTo(L, y);
      if (up) {
        gr.addColorStop(0, q ? 'rgba(255,214,110,.15)' : 'rgba(255,70,20,.1)'); gr.addColorStop(1, q ? 'rgba(255,242,190,.95)' : 'rgba(255,120,36,.95)');
        for (let i = 0; i < N; i++) { const x = L + wd * i, h = (q ? 30 : 60) * hh * (0.74 + 0.26 * Math.sin(t * 5 + i * 2.3 + q * 1.4)), tip = x + wd * (0.5 + 0.16 * Math.sin(t * 3 + i * 1.9 + q)); c.quadraticCurveTo(x + wd * 0.1, y - h * 0.4, tip, y - h); c.quadraticCurveTo(x + wd * 0.9, y - h * 0.4, x + wd, y); }
      } else {
        gr.addColorStop(0, q ? 'rgba(236,253,255,.95)' : 'rgba(120,214,255,.9)'); gr.addColorStop(1, 'rgba(30,120,230,0)');
        for (let x = L; x <= R; x += 9) c.lineTo(Math.min(x, R), y - (Math.sin(x * 0.034 + t * 2.6 + q * 1.8) * 8 + (q ? 2 : 9)) * hh);
        c.lineTo(R, y + 54); c.lineTo(L, y + 54);
      }
      c.closePath(); c.globalAlpha = Math.min(1, 0.5 + al); c.fillStyle = gr; c.fill();
    }
    c.globalAlpha = 1; c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.strokeStyle = 'rgba(16,4,20,.6)'; c.lineWidth = 7; c.stroke(); c.strokeStyle = col[3]; c.lineWidth = 3; c.stroke();
    if (y2 !== y) { c.setLineDash([14, 14]); c.lineDashOffset = -t * 24; c.globalAlpha = 0.5; c.strokeStyle = col[3]; c.lineWidth = 3; c.beginPath(); c.moveTo(L, y2); c.lineTo(R, y2); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.75; text('つぎの線', R - 46, y2 + s * 14, 15, '#fff', up ? '#7a2408' : '#0d4a8a', 5); c.globalAlpha = 1; }
    if (G.phase === 'move') return;
    // 札：業火まで あと n
    const w = 148, py = y + s * 26 - 16, at = [L + 10, R - w - 10, W / 2 - w / 2, 180, W - 180 - w], bar = [...G.gim.ice, ...G.gim.blocks],   // 敵・氷の道・石の壁と重ならない所
      foe = (x) => G.en.every((e) => !MB.Engine.alive(e) || MB.Engine.sd(e, Math.max(x, Math.min(x + w, e.x)), py + 16) > 20), px = at.find((x) => foe(x) && bar.every((b) => x + w < b.x || x > b.x + b.w || py + 32 < b.y || py > b.y + b.h)) || at.find(foe) || L + 10; rr(c, px, py, w, 32, 16); c.fillStyle = hot ? '#c2183a' : up ? 'rgba(122,30,6,.92)' : 'rgba(8,62,130,.92)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
    atkIcon(k, px + 20, py + 16, 9); text(`${MB.ATK[k].n}まで`, px + 70, py + 17, 19, '#fff'); text(String(n), px + 128, py + 17, 27, '#ffe14d');
    // 線の向こうにいる味方
    if (n <= 3) G.al.forEach((a) => { if (!MB.Engine.inZone(G, k, a)) return; const bx = a.x + BR * 0.8, by = a.y + BR * 0.72; circ(c, bx, by, 14 + (hot ? z * 3 : 0)); c.fillStyle = up ? '#d63a10' : '#1766c4'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); });
  }

  /** 天秤：左右の皿・いまのかたむき・つぎの3つの重り */
  function drawScale(G) {
    const s = G.sc, r = GEO.PLATE, open = s.d === 0 || (G.phase === 'move' && G.sh && G.sh.open), cx = W / 2, cy = s.p[0].y - 6, tilt = Math.max(-1, Math.min(1, s.d / 4)) * 0.16;
    // 支えと、さお
    c.save(); c.translate(cx, cy); c.globalAlpha = 0.9;
    c.strokeStyle = 'rgba(40,20,60,.55)'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 60); c.stroke(); c.strokeStyle = '#ffe9a0'; c.lineWidth = 6; c.stroke();
    c.rotate(-tilt); c.strokeStyle = 'rgba(40,20,60,.55)'; c.lineWidth = 13; c.beginPath(); c.moveTo(-186, 0); c.lineTo(186, 0); c.stroke(); c.strokeStyle = open ? '#fff7cf' : '#e0b84a'; c.lineWidth = 7; c.stroke();
    c.restore(); c.globalAlpha = 1;
    star(c, cx, cy, 20, 4, 0.45, now); c.fillStyle = open ? '#fff' : '#ffd24a'; c.fill();
    if (open) lit(cx, cy, 120, '#ffe08a', 0.7);
    s.p.forEach((q, k) => {
      const heavy = k ? s.d < 0 : s.d > 0, n = heavy ? Math.abs(s.d) : 0, used = G.phase === 'move' && G.sh && G.sh.pl[k];
      lit(q.x, q.y, r * 1.8, open ? '#ffe9a0' : heavy ? '#ff7a5a' : '#8ac8ff', 0.45 + 0.15 * Math.sin(now * 3 + k));
      const g = c.createRadialGradient(q.x, q.y - 12, 4, q.x, q.y, r); g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(0.65, 'rgba(226,186,90,.88)'); g.addColorStop(1, 'rgba(130,84,20,.92)');
      c.globalAlpha = used ? 0.55 : 1; circ(c, q.x, q.y, r); c.fillStyle = g; c.fill(); c.strokeStyle = '#fff6d0'; c.lineWidth = 4; c.stroke(); circ(c, q.x, q.y, r - 9); c.strokeStyle = 'rgba(110,64,10,.6)'; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
      text(heavy ? `＋${n}` : s.d === 0 ? '＝' : '0', q.x, q.y + 1, heavy ? 36 : 28, heavy ? '#c2291c' : '#5a3a00', '#fff', 7);
      text(k ? '右の皿' : '左の皿', q.x, q.y + r + 15, 17, '#fff', '#3a2a10', 5);
    });
    // ボスがつぎにのせる重り（3つ先まで）
    if (G.phase !== 'move') { const n = 3; for (let i = 0; i < n; i++) { const [a, w] = s.plan[(s.i + i) % s.plan.length], x = cx + (i - 1) * 66, y = cy + 84; rr(c, x - 30, y - 15, 60, 30, 15); c.fillStyle = i ? 'rgba(30,16,60,.72)' : '#5a2bc4'; c.fill(); c.strokeStyle = i ? 'rgba(255,255,255,.5)' : '#fff'; c.lineWidth = 2; c.stroke(); text(`${a ? '右' : '左'}${w}`, x, y + 1, i ? 18 : 21, '#fff'); } text('つぎの重り', cx, cy + 60, 15, '#ffe9a0', '#2a1540', 5); }
  }

  /** 敵の形の線（d＝外へ広げる長さ）。まるは q＝r なので、そのまま円になる */
  const shape = (g, e, x, y, d, s) => { const r = (e.r + d) * (s || 1), q = Math.min(r, (e.q + d) * (s || 1)); rr(g, x - r, y - r, r * 2, r * 2, q); };

  /** 盤がかわるしかけの印：つぎに動く場所・つぎに出る敵・双子の鎖（敵の下に描く） */
  function drawMarks(G) {
    const A = MB.Engine.alive, tw = {};
    G.en.forEach((e, i) => {
      if (e.late) return;
      const lt = MB.EL[e.el].lt, p = 0.5 + 0.5 * Math.sin(now * 4);
      if (e.tw) (tw[e.tw] = tw[e.tw] || []).push(i);
      if (e.hp > 0 && e.mv) {
        const n = e.mv[(e.mi + 1) % e.mv.length];
        lit(n[0], n[1], e.r * 1.3, lt, 0.16 + 0.1 * p);
        c.globalAlpha = 0.5 + 0.3 * p; c.setLineDash([16, 12]); c.lineDashOffset = -now * 30; c.strokeStyle = lt; c.lineWidth = 4; shape(c, e, n[0], n[1], 0); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
        text('つぎ', n[0], n[1], 26, '#fff', '#1b2050');
      }
      if (e.hp > 0 && e.hid) {   // いまは消えている：つぎのターンに出る
        lit(e.x, e.y, e.r * 1.4, lt, 0.22 + 0.14 * p);
        const im = pic(MB.enemyUrl(e)), w = e.r * 2.2; c.globalAlpha = 0.2 + 0.1 * p; if (im) c.drawImage(im, e.x - w / 2, e.y - w / 2, w, w);
        c.globalAlpha = 0.65; c.setLineDash([9, 9]); c.strokeStyle = lt; c.lineWidth = 3; shape(c, e, e.x, e.y, 2); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      }
    });
    // 双子：鎖でつなぐ。片方だけたおれているときは、たおれた所に「もどる」
    Object.values(tw).forEach((l) => {
      const live = l.filter((i) => G.en[i].hp > 0);
      if (!live.length || l.length < 2) return;
      for (let k = 0; k < l.length - 1; k++) {
        const p = G.en[l[k]], q = G.en[l[k + 1]], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), n = Math.floor(d / 20), on = p.hp > 0 && q.hp > 0;
        c.globalAlpha = on ? 0.9 : 0.4; c.lineWidth = 4; c.strokeStyle = on ? '#ffe08a' : '#aab0d8';
        for (let j = 0; j <= n; j++) { c.save(); c.translate(p.x + (dx * j) / n, p.y + (dy * j) / n); c.rotate(Math.atan2(dy, dx)); c.beginPath(); c.ellipse(0, 0, 11, j % 2 ? 3 : 7, 0, 0, TAU); c.stroke(); c.restore(); }
        c.globalAlpha = 1;
      }
      if (G.phase !== 'move') l.forEach((i) => { const e = G.en[i]; if (e.hp > 0) return; c.globalAlpha = 0.6; c.setLineDash([8, 8]); c.strokeStyle = '#ffe08a'; c.lineWidth = 3; shape(c, e, e.x, e.y, 0); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; text('もどる', e.x, e.y, 22, '#fff3c4', '#8a4a00'); });
    });
  }

  /** 弱点の印（四角＝その辺のまんなか・まる＝そのふち・内がわ＝まん中の近く） */
  function drawWeak(e, x, y) {
    const a = e.w, z = 0.5 + 0.5 * Math.sin(now * 5), sq = e.q < e.r, hue = e.core ? ['#8ff3ff', '#0a6fa0', '#063a78'] : ['#ffe14d', '#ff4f6a', '#a01b1b'];
    let k = e.r + 12;
    c.lineCap = 'round';
    if (e.core) {
      k = e.r * GEO.CORE;
      c.save(); c.translate(x + Math.cos(a) * k, y + Math.sin(a) * k); c.rotate(now * 1.2); c.setLineDash([9, 7]); circ(c, 0, 0, 25 + z * 4); c.strokeStyle = hue[0]; c.lineWidth = 4; c.stroke(); c.setLineDash([]); c.restore();
    } else {
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); if (sq) { c.moveTo(e.r + 8, -e.r * 0.6); c.lineTo(e.r + 8, e.r * 0.6); } else c.arc(0, 0, e.r + 9, -0.6, 0.6);
      c.strokeStyle = `rgba(255,225,77,${0.65 + z * 0.35})`; c.lineWidth = 10; c.stroke(); c.strokeStyle = hue[1]; c.lineWidth = 3.5; c.stroke();
      c.restore();
    }
    const wx = x + Math.cos(a) * k, wy = y + Math.sin(a) * k;
    c.save(); c.translate(wx, wy); c.rotate(a + Math.PI / 2); c.scale(1 + z * 0.12, 1 + z * 0.12);
    c.beginPath(); c.moveTo(0, -17); c.lineTo(15, 0); c.lineTo(0, 17); c.lineTo(-15, 0); c.closePath(); c.fillStyle = hue[0]; c.fill(); c.strokeStyle = e.core ? hue[1] : '#c22a2a'; c.lineWidth = 4; c.stroke();
    c.restore(); text('弱', wx, wy + 1, 17, hue[2]);
  }

  function drawEnemy(G, e, i, dt) {
    const v = VE[i] || (VE[i] = { hit: 0, ko: 0, hp: e.hp, pop: 1, atk: 0, x: e.x, y: e.y, hid: 0 }), E = MB.ENEMY[e.k];
    if (e.late) return;
    v.pop = Math.min(1, v.pop + dt * 3.2);
    v.hit = Math.max(0, v.hit - dt * 7); v.atk = Math.max(0, v.atk - dt * 2.6);
    v.hp += (e.hp - v.hp) * Math.min(1, dt * 9);
    { const k = Math.min(1, dt * 9); v.x += (e.x - v.x) * k; v.y += (e.y - v.y) * k; v.hid += ((e.hid ? 1 : 0) - v.hid) * Math.min(1, dt * 8); }
    const FL = 0.6;   // 撤退にかかる秒
    if (e.hp <= 0) { if (v.fl) { v.fl += dt; if (v.fl >= FL) return; } else { if (!v.ko) return; v.ko += dt; if (v.ko >= 0.4) return; } } else { v.ko = 0; v.fl = 0; }
    if (v.pop <= 0 || (e.hid && v.hid > 0.94)) return;
    const p = v.pop, ease = 1 - (1 - p) * (1 - p), el = MB.EL[e.el], sq = e.q < e.r;
    const bob = sq ? 0 : Math.sin(now * 2 + i * 1.9) * 3;
    let s = (0.4 + 0.6 * ease) * (1 + v.hit * (sq ? 0.05 : 0.1) + v.atk * (E.boss ? 0.09 : 0.16));
    let al = Math.min(1, p * 2) * (1 - v.hid);
    if (v.ko) { s *= 1 + v.ko * 1.6; al *= 1 - v.ko / 0.4; }
    const fp = v.fl ? v.fl / FL : 0;   // 撤退：くるっと背をむけて、外がわへ走って消える
    if (fp) { al *= 1 - fp; s *= 1 - fp * 0.35; }
    const x = v.x + (v.hit > 0.2 ? Math.sin(now * 90) * 4 * v.hit : 0) + (v.x < W / 2 ? -1 : 1) * fp * fp * 210, y = v.y + bob - fp * fp * 90 - Math.abs(Math.sin(fp * 12)) * 12 * (1 - fp);
    if (e.grav && !v.ko && e.hp > 0) drawGrav(e, v.x, v.y, G.al[G.who] && MB.hasAnti(G.al[G.who].id, 'grav'));
    c.globalAlpha = al * 0.35; c.fillStyle = '#000';
    if (sq) { if (E.boss) { shape(c, e, v.x + 3, v.y + 10, 2); c.fill(); } } else { c.beginPath(); c.ellipse(v.x, v.y + e.r * 0.86, e.r * 0.85, e.r * 0.3, 0, 0, TAU); c.fill(); }
    c.globalAlpha = al;
    if (E.boss) {
      lit(x, y, e.r * 1.75, el.col, al * (0.45 + 0.1 * Math.sin(now * 3)));
      c.globalAlpha = al;
      put(token(e.k + e.el, MB.enemyUrl(e), e.r, el.col, { q: e.q, race: e.race }), x, y, s);
    } else {
      const im = pic(MB.enemyUrl(e));
      if (sq) { if (!v.fl) put(plate(e.r, e.q, e.el), v.x, v.y, 1); const w = e.r * 2.5 * s; if (im) c.drawImage(im, x - w / 2, y - w / 2 - e.r * 0.12, w, w); }
      else { lit(x, y, e.r * 1.5, el.col, al * 0.4); c.globalAlpha = al; const w = e.r * 2.5 * s; if (im) c.drawImage(im, x - w / 2, y - w / 2, w, w); else { circ(c, x, y, e.r * s); c.fillStyle = el.col; c.fill(); } }
    }
    if (v.hit > 0.05) { c.globalAlpha = al * v.hit * (E.boss ? 0.5 : 0.7); c.globalCompositeOperation = 'lighter'; shape(c, e, x, y, -2, s); c.fillStyle = '#fff'; c.fill(); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = 1;
    if (v.ko || v.fl) return;
    // 光の守り
    if (e.sh) {
      const z = 0.5 + 0.5 * Math.sin(now * 3 + i);
      shape(c, e, x, y, 9 + z * 2); c.globalAlpha = 0.15; c.fillStyle = '#3fdcff'; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = '#d8fbff'; c.lineWidth = 4; c.stroke(); shape(c, e, x, y, 15 + z * 2); c.strokeStyle = 'rgba(90,220,255,.7)'; c.lineWidth = 2.5; c.stroke(); c.globalAlpha = 1;
      text('守', x - e.r + 6, y - e.r + 8, 22, '#eaffff', '#0a6fa0', 6);
    } else if (e.shC > 0) text(`守り あと${e.shC}`, x, y - e.r - (E.boss ? 12 : 2), 18, '#d8fbff', '#0a6fa0', 5);
    // ★ 2026-12-21 天外の五宮のしるし：連鎖・じかだけ／LINK だけ・番号の封印
    if (e.ch) { const n = Math.min(8, (G.phase === 'move' && G.sh && G.sh.ch[i]) || 0), z = e.r + 7; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU - Math.PI / 2 + (sq ? TAU / 16 : 0), f = sq ? 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : 1, px = x + Math.cos(a) * z * f, py = y + Math.sin(a) * z * f; circ(c, px, py, 7.5); c.fillStyle = k < n ? '#ffe14d' : 'rgba(60,10,60,.85)'; c.fill(); c.strokeStyle = k < n ? '#fff' : '#ff9ae0'; c.lineWidth = 2.6; c.stroke(); } if (n >= 8) lit(x, y, e.r * 1.6, '#ffe14d', 0.5); }
    const lock = MB.Engine.locked(G, e);
    if (e.only || lock) {
      const cc = lock ? '#c9b4ff' : e.only === 'd' ? '#ff6a55' : '#4fa8ff';
      shape(c, e, x, y, 6); c.globalAlpha = lock ? 0.3 : 0.12; c.fillStyle = lock ? '#1a1040' : cc; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = cc; c.lineWidth = 5; if (lock) c.setLineDash([13, 9]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    }
    if (e.only) { const px = x + e.r - 8, py = y - e.r + 10, rd = e.only === 'd'; circ(c, px, py, 17); c.fillStyle = rd ? '#c2291c' : '#1559c9'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); if (rd) { c.moveTo(px - 7, py + 7); c.lineTo(px + 7, py - 7); c.moveTo(px - 7, py + 1); c.lineTo(px - 1, py + 7); c.stroke(); } else { circ(c, px - 4, py, 5); c.stroke(); circ(c, px + 4, py, 5); c.stroke(); } }
    if (e.od) { const px = x - e.r + 10, py = y - e.r + 12; circ(c, px, py, 19); c.fillStyle = lock ? '#3a2a6a' : '#ffd24a'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke(); text(String(e.od), px, py + 1, 25, lock ? '#d9ccff' : '#5a2a00'); }
    if (e.w != null) drawWeak(e, x, y);
    if (e.ps > 0) { for (let k = 0; k < 3; k++) { const q = (now * 0.7 + k / 3) % 1; c.globalAlpha = 1 - q; circ(c, x + Math.sin(k * 2.2 + now) * e.r * 0.6, y + e.r * 0.3 - q * e.r, 6 - q * 3); c.fillStyle = '#c070ff'; c.fill(); } c.globalAlpha = 1; }
    const me = G.al[G.who];
    if (E.boss) { if (G.last === i && me && me.ab.includes('counterkiller')) text('カウンター', x, y - e.r + 24, 20, '#ffb0b0', '#7a1020', 5); }
    else {   // 小さな敵の HP（ボスは盤の上の大きなゲージ）
      const bw = sq ? e.r * 1.6 : Math.max(70, e.r * 1.6), bh = 9, bx = x - bw / 2, by = y + e.r + (sq ? -14 : 7);
      c.fillStyle = 'rgba(8,10,40,.88)'; rr(c, bx - 3, by - 3, bw + 6, bh + 6, (bh + 6) / 2); c.fill();
      const f = Math.max(0, v.hp / e.max), f2 = Math.max(0, e.hp / e.max);
      if (f > 0.01) { c.fillStyle = '#fff'; rr(c, bx, by, Math.max(bh, bw * f), bh, bh / 2); c.fill(); }
      if (f2 > 0) { const q = c.createLinearGradient(0, by, 0, by + bh); q.addColorStop(0, f2 > 0.5 ? '#ffd86a' : '#ff9a6a'); q.addColorStop(1, f2 > 0.5 ? '#ff8a2e' : '#e0243c'); c.fillStyle = q; rr(c, bx, by, Math.max(bh, bw * f2), bh, bh / 2); c.fill(); }
      if (!sq) { const ic = pic(`img/icon/el-${e.el}.webp`); if (ic) c.drawImage(ic, bx - 16, by + bh / 2 - 12, 24, 24); }
      if (G.last === i && me && me.ab.includes('counterkiller')) text('カウンター', x, by + bh + 14, 17, '#ffb0b0', '#7a1020', 5);
    }
    // 行動までのターン（ボス＝コマの下の中・小さな敵＝頭の上）
    const n = e.at.length, gap = 54;
    e.at.forEach((q, k) => {
      const px = x + (k - (n - 1) / 2) * gap, py = E.boss ? y + e.r - 30 : y - e.r - (sq ? 2 : 12), hot = q.c <= 1, z = hot ? 1 + 0.1 * Math.sin(now * 10) : 1, big = ['doom', 'end', 'crush', 'judge', 'blaze', 'flood'].includes(q.k);
      c.save(); c.translate(px, py); c.scale(z, z);
      c.fillStyle = 'rgba(8,10,40,.5)'; rr(c, -24, -13, 48, 30, 15); c.fill();
      c.fillStyle = hot ? '#e0243c' : q.k === 'end' ? '#1a0a12' : q.k === 'crush' ? '#a8400a' : q.k === 'judge' ? '#9a6a00' : q.k === 'blaze' ? '#b83a08' : q.k === 'flood' ? '#0f62b8' : big || q.k === 'fbd' ? '#6a2bd0' : '#2b3580'; rr(c, -24, -16, 48, 30, 15); c.fill(); c.strokeStyle = q.k === 'end' ? '#ff5b7a' : '#fff'; c.lineWidth = 2.5; c.stroke();
      atkIcon(q.k, -10, -1, 9); text(String(q.c), 11, 0, 22, hot ? '#ffe14d' : '#fff');
      c.restore();
    });
  }

  /** つぎに当たるこうげきの予告 */
  function drawDanger(G) {
    const a = 0.2 + 0.14 * Math.sin(now * 8), mark = new Set();
    G.en.forEach((e, i) => {
      if (!MB.Engine.alive(e)) return;
      e.at.forEach((q) => {
        if (q.c > 1) return;
        const m = MB.Engine.aimOf(G, i, q.k);
        c.fillStyle = `rgba(255,50,80,${a})`;
        if (m.dirs) m.dirs.forEach((t) => { const len = MB.Engine.toWall(e.x, e.y, t); c.save(); c.translate(e.x, e.y); c.rotate(t); c.fillRect(0, -GEO.LASER_W, len, GEO.LASER_W * 2); c.restore(); });
        else if (m.r) { shape(c, e, e.x, e.y, m.r - e.r); c.fill(); c.strokeStyle = `rgba(255,90,110,${a + 0.3})`; c.lineWidth = 3; c.stroke(); }
        else if (m.half != null) { if (m.half) { c.fillRect(m.half > 0 ? L : W / 2, T, W / 2 - L, B - T); text('判決', m.half > 0 ? 190 : 530, 730, 34, '#fff', '#b01c34', 8); } else text('つりあい：判決はボスに返る', W / 2, 700, 28, '#fff3b0', '#9a5a00', 7); }
        else if (m.z != null) G.al.forEach((x, k) => { if (m.up ? x.y < m.z : x.y > m.z) mark.add(k); });
        else if (m.i != null) mark.add(m.i);
        else if (!m.none) G.al.forEach((x, k) => mark.add(k));
      });
    });
    mark.forEach((i) => { const p = G.al[i], r = BR + 13 + Math.sin(now * 8) * 3; c.strokeStyle = 'rgba(255,60,90,.9)'; c.lineWidth = 4; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(p.x, p.y, r, k * Math.PI / 2 + 0.35, k * Math.PI / 2 + 1.2); c.stroke(); } });
  }

  function drawAlly(G, i, dt, view) {
    const a = G.al[i], v = VA[i] || (VA[i] = { hit: 0, link: 0, x: a.x, y: a.y });
    const me = i === G.who, moving = G.phase === 'move' && (me || MB.Engine.moving(G, i));   // 号令（たきなの FB）のあいだは、ほかの3人も動く
    if (moving || view.snap) { v.x = a.x; v.y = a.y; } else { const k = Math.min(1, dt * 14); v.x += (a.x - v.x) * k; v.y += (a.y - v.y) * k; }
    v.hit = Math.max(0, v.hit - dt * 4); v.link = Math.max(0, v.link - dt * 2.6);
    const cur = i === G.who && (G.adv || G.phase === 'aim' || G.phase === 'move' || G.phase === 'cut'), col = MB.EL[a.el].col, lt = MB.EL[a.el].lt, wait = cur && !moving, fbOk = a.fb <= 0;
    const x = v.x + (v.hit > 0 ? Math.sin(now * 80) * 6 * v.hit : 0), y = v.y;
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y + BR * 0.8, BR * 0.85, BR * 0.3, 0, 0, TAU); c.fill();
    // ★ 12-21 ご指定「FB がたまっているとき、順番の子がわかりにくい」：いまの番＝まわる太い輪・上の矢印・足もとの光／FB がたまった子＝金の細い輪と下の「FB」の札だけ
    if (fbOk) { circ(c, x, y, BR + 6); c.strokeStyle = `rgba(255,212,60,${0.75 + 0.25 * Math.sin(now * 5 + i)})`; c.lineWidth = 4; c.stroke(); }
    if (wait) {
      const z = 0.5 + 0.5 * Math.sin(now * 4.5);
      lit(x, y, BR * 2.5, lt, 0.5 + z * 0.2);
      circ(c, x, y, BR + 11); c.strokeStyle = 'rgba(12,10,50,.6)'; c.lineWidth = 10; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke();
      c.lineCap = 'round'; for (let k = 0; k < 3; k++) { const t = now * 2.6 + (k * TAU) / 3; c.beginPath(); c.arc(x, y, BR + 21, t, t + 1.15); c.strokeStyle = 'rgba(12,10,50,.6)'; c.lineWidth = 9; c.stroke(); c.strokeStyle = fbOk ? '#ffd24a' : lt; c.lineWidth = 5.5; c.stroke(); }
      const ay = y - BR - 42 - z * 9;
      c.beginPath(); c.moveTo(x, ay + 19); c.lineTo(x - 19, ay - 8); c.lineTo(x, ay - 1); c.lineTo(x + 19, ay - 8); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#141044'; c.lineWidth = 9; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.stroke();
    } else if (moving) lit(x, y, BR * 1.8, lt, 0.4);
    put(token('a' + a.id, MB.faceUrl(a.id), BR, col), x, y, 1 + v.link * 0.22 + (moving ? 0.04 : 0));
    if (moving && me && G.sh.bub) { const z = BR + 13 + Math.sin(now * 14) * 2, gr = c.createRadialGradient(x - 12, y - 14, 6, x, y, z); gr.addColorStop(0, 'rgba(255,255,255,.15)'); gr.addColorStop(0.75, 'rgba(150,220,255,.12)'); gr.addColorStop(1, 'rgba(210,245,255,.85)'); circ(c, x, y, z); c.fillStyle = gr; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.arc(x, y, z - 8, 3.6, 4.5); c.lineWidth = 5; c.stroke(); }
    if (moving && me && G.sh.cb) { const n = G.sh.cb; circ(c, x, y, BR + 12); c.strokeStyle = '#ffd24a'; c.lineWidth = 3 + n; c.stroke(); lit(x, y, BR * (1.5 + n * 0.12), '#ffd24a', 0.3 + n * 0.06); }
    if (moving && me && G.sh.tint) { circ(c, x, y, BR + 6); c.strokeStyle = G.sh.tint === 'red' ? '#ff5b4a' : '#3f9dff'; c.lineWidth = 5; c.stroke(); }
    if (v.link > 0) { c.globalAlpha = v.link * 0.5; c.globalCompositeOperation = 'lighter'; circ(c, x, y, BR); c.fillStyle = lt; c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (v.hit > 0) { c.globalAlpha = v.hit * 0.5; circ(c, x, y, BR); c.fillStyle = '#ff2a4a'; c.fill(); c.globalAlpha = 1; }
    if (a.bar > 0) {
      const gr = c.createRadialGradient(x, y, BR * 0.6, x, y, BR + 9); gr.addColorStop(0, 'rgba(140,210,255,0)'); gr.addColorStop(1, 'rgba(140,210,255,.75)');
      circ(c, x, y, BR + 9); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(225,246,255,.95)'; c.lineWidth = 2.5; c.stroke();
      if (!moving) text(a.bar.toLocaleString('ja-JP'), x, y + BR + (fbOk ? 21 : 11), 18, '#d9f3ff', '#1559c9', 5);
    }
    // 撃ち方の印（右上）
    if (!moving) { c.save(); c.translate(x + BR * 0.76, y - BR * 0.76); circ(c, 0, 0, 13); c.fillStyle = a.ty === 'pierce' ? '#ff6a4d' : '#2e8bff'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); if (a.ty === 'pierce') { c.moveTo(-6, 5); c.lineTo(5, -5); c.moveTo(0, -6); c.lineTo(5.5, -5.5); c.lineTo(5, 0); } else { c.moveTo(-6, -4); c.lineTo(0, 5); c.lineTo(6, -4); } c.stroke(); c.restore(); }
    // 持っている地雷は、まわりを回る（★ 12-21 ご指定・6つまで見せる）
    if (a.mines > 0) { const n = Math.min(6, a.mines), z = BR + (wait ? 34 : 13), o = mineSpr(); for (let k = 0; k < n; k++) { const t = now * 2 + (k * TAU) / n, mx = x + Math.cos(t) * z, my = y + Math.sin(t) * z; put(o, mx, my, 0.5); circ(c, mx, my, 3.6); c.fillStyle = Math.sin(now * 7 + k) > 0 ? '#ff6a55' : '#8a2626'; c.fill(); } }
    // LINK SKILL の印（左上・この回にもう出した子は、うすく）
    if (!moving) { const used = G.phase === 'move' && G.sh && G.sh.lk.includes(i); c.globalAlpha = used ? 0.35 : 1; put(linkChip(a.id), x - BR * 0.76, y - BR * 0.76, 1 + v.link * 0.5); c.globalAlpha = 1; }
    // ★ 2026-12-22 ご指摘「FB がオンなのかオフなのか、区別しづらい」「ボールの絵にも FB OFF と出すのは大きくてダサい」：
    //    OFF＝ほかの子と同じ、小さな「FB」の札だけ／ON＝ボールが金の炎と星につつまれて、札が赤く光る（このボールを押しても切りかわる）
    const on = fbOk && wait && view.arm;
    if (on) {
      const z = 0.5 + 0.5 * Math.sin(now * 6);
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 14; k++) { const t = (k * TAU) / 14 + now * 0.7, u = (now * 1.5 + k * 0.37) % 1, q = BR + 9 + u * 25, w = 9 * (1 - u) + 1; c.globalAlpha = 0.6 * (1 - u); circ(c, x + Math.cos(t) * q, y + Math.sin(t) * q - u * 13, w); c.fillStyle = k % 2 ? '#ff9a1f' : '#ffd24a'; c.fill(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      circ(c, x, y, BR + 4); c.strokeStyle = '#fff3b8'; c.lineWidth = 5 + z * 2; c.stroke();
      for (let k = 0; k < 6; k++) { const t = -now * 2.2 + (k * TAU) / 6, q = BR + 25 + Math.sin(now * 8 + k * 2) * 4; star(c, x + Math.cos(t) * q, y + Math.sin(t) * q, 8, 4, 0.36, t); c.fillStyle = '#fff6c4'; c.fill(); }
    }
    if (fbOk && !moving) { const py = y + BR - 1, k = on ? 1.2 : 1; rr(c, x - 21 * k, py - 10 * k, 42 * k, 21 * k, 10 * k); c.fillStyle = on ? '#fff' : '#141044'; c.fill(); rr(c, x - 19 * k, py - 8 * k, 38 * k, 17 * k, 8 * k); c.fillStyle = on ? '#e0243c' : '#ffd24a'; c.fill(); text('FB', x, py + 1, 17 * k, on ? '#fff' : '#3a1a00'); }
    if (a.eth > 0) { const ex = x + BR * 0.8, ey = y + BR * 0.7; lit(ex, ey, 26, '#3fdcff', 0.8); c.beginPath(); c.moveTo(ex, ey - 14); c.lineTo(ex + 10, ey - 2); c.lineTo(ex, ey + 14); c.lineTo(ex - 10, ey - 2); c.closePath(); c.fillStyle = '#5fe6ff'; c.fill(); c.strokeStyle = '#063a78'; c.lineWidth = 2.5; c.stroke(); if (a.eth > 1) text(String(a.eth), ex, ey, 15, '#063a78'); }
    if (a.chg > 0) text('1.5倍', x, y - BR - (wait ? 70 : 14), 19, '#ffe14d', '#b0460a', 6);
  }

  function drawFX2(dt) {
    for (let i = FX2.length - 1; i >= 0; i--) {
      const f = FX2[i]; f.t += dt; const p = f.t / f.d;
      if (p >= 1) { FX2.splice(i, 1); continue; }
      const w = 46 * (1 - p), h = 190 * Math.min(1, p * 5);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75 * (1 - p);
      const g = c.createLinearGradient(0, f.y + 26, 0, f.y - h); g.addColorStop(0, f.c[0]); g.addColorStop(0.35, f.c[1]); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(f.x, f.y - h / 2 + 26, w, h / 2 + 10, 0, 0, TAU); c.fill();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }
  function drawTrail(G, dt) {
    G.al.forEach((b, i) => trailOf(G, dt, i, b));
  }
  function trailOf(G, dt, k, b) {
    const mv = MB.Engine.moving(G, k), TR = TRAIL[k] || (TRAIL[k] = []);
    if (mv) TR.push({ x: b.x, y: b.y, t: 0 });
    TR.forEach((p) => { p.t += dt; });
    while (TR.length && (TR[0].t > 0.3 || TR.length > 40)) TR.shift();
    if (TR.length < 2) return;
    const col = MB.EL[b.el].lt, fb = G.sh && G.sh.fb;
    // 先が細い帯（外がわの色と、中の白）
    c.globalCompositeOperation = 'lighter';
    [[BR * (fb ? 1.05 : 0.8), col, 0.5], [BR * 0.34, '#ffffff', 0.55]].forEach(([w, cc, al]) => {
      const n = TR.length, l = [], r = [];
      for (let i = 0; i < n; i++) { const p = TR[Math.max(0, i - 1)], q = TR[Math.min(n - 1, i + 1)], d = Math.hypot(q.x - p.x, q.y - p.y) || 1, k = (w * i) / (n - 1), nx = (-(q.y - p.y) / d) * k, ny = ((q.x - p.x) / d) * k; l.push([TR[i].x + nx, TR[i].y + ny]); r.push([TR[i].x - nx, TR[i].y - ny]); }
      c.beginPath(); l.concat(r.reverse()).forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath();
      c.globalAlpha = al; c.fillStyle = cc; c.fill();
    });
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (mv && k === G.who && G.sh.bub && Math.random() < 0.5) burst(b.x, b.y, 1, '#d8f4ff', { v: 70, d: 0.7, k: 'bub', r: 11 });
    if (mv && fb && Math.random() < 0.7) burst(b.x, b.y, 1, '#ffe9a8', { v: 90, d: 0.5, k: 'star', r: 10 });
  }

  const VC = { voidBig: ['#7a3bff', '#f6ecff'] };
  /** ★ 2026-12-21 まっすぐな光：外の光・こい色・うすい色・まん中の白の4重＋走るつぶ＋根もとと先のはじける光（属性の色・無属性は白と銀） */
  function drawBeam(G, f) {
    const p = f.t / f.d, big = f.kind === 'fb', q = VC[f.v] ? [VC[f.v][0], VC[f.v][1], '#fff'] : palOf(G, f.own, f.kind), z = p < 0.16 ? p / 0.16 : 1 - Math.pow((p - 0.16) / 0.84, 1.6), w = f.wd * 1.25 * z * (1 + 0.08 * Math.sin(now * 70)), len = f.len * Math.min(1, p / 0.1);
    if (w <= 0.4) return;
    c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.lineCap = 'round';
    const L1 = (ww, col, al, op) => { c.globalAlpha = al; c.globalCompositeOperation = op || 'source-over'; c.strokeStyle = col; c.lineWidth = ww; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke(); };
    L1(w * 2.7, q[0], 0.26, 'lighter'); L1(w * 1.7, q[0], 0.5, 'lighter'); L1(w, q[0], 1); L1(w * 0.68, q[1], 1); L1(w * 0.34, '#fff', 1);
    // うずまく線と、走るつぶ
    c.globalAlpha = 0.85 * z; c.strokeStyle = q[1]; c.lineWidth = Math.max(2, w * 0.09);
    for (let k = 0; k < 2; k++) { c.beginPath(); for (let x = 0; x <= len; x += 16) c[x ? 'lineTo' : 'moveTo'](x, Math.sin(x * 0.035 - now * 34 + k * Math.PI) * w * 0.78); c.stroke(); }
    c.fillStyle = '#fff'; for (let k = 0; k < (big ? 12 : 7); k++) { const x = ((k * 137 + now * 2600) % Math.max(1, len)), y = Math.sin(k * 2.3 + now * 9) * w * 0.8; star(c, x, y, 5 + w * 0.09, 4, 0.36, now * 8 + k); c.fill(); }
    c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    lit(f.x, f.y, w * 2.3 + 20, q[0], z); lit(f.x, f.y, w * 1.1 + 10, '#ffffff', z);
    const ex = f.x + Math.cos(f.a) * len, ey = f.y + Math.sin(f.a) * len; lit(ex, ey, w * 2 + 16, q[0], z); star(c, ex, ey, w * 0.9 + 8, 6, 0.3, now * 12); c.globalAlpha = z; c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1;
    if (Math.random() < 0.5) burst(ex, ey, 2, q[1], { v: 320, d: 0.4, r: 7, a: f.a + Math.PI, sp: 2 });
  }
  function drawFx(G) {
    c.lineCap = 'round';
    G.fx.forEach((f) => {
      if (f.w > 0) return;
      const pal = palOf(G, f.own, f.kind);
      if (f.k === 'home' && f.vis === 'orb') {   // 追いかける属性の玉（SUB LINK）
        lit(f.x, f.y, 34, pal[0], 1); c.strokeStyle = pal[1]; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - Math.cos(f.a) * 38, f.y - Math.sin(f.a) * 38); c.stroke(); circ(c, f.x, f.y, 9); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = pal[0]; c.lineWidth = 3; c.stroke();
        if (Math.random() < 0.6) burst(f.x, f.y, 1, pal[1], { v: 40, d: 0.4, r: 7 });
      } else if (f.k === 'chime') { const p = f.t / f.d; for (let k = 0; k < 3; k++) { const q = p * 1.3 - k * 0.15; if (q <= 0 || q >= 1) continue; c.globalAlpha = (1 - q) * 0.9; circ(c, f.x, f.y, 30 + q * 760); c.strokeStyle = k % 2 ? '#c9d4ff' : '#fff'; c.lineWidth = 12 * (1 - q) + 2; c.stroke(); } c.globalAlpha = 1; }
      else if (f.k === 'home' && f.vis) {   // ★ 2026-12-21 たきな：水のしずく（リンク）・桔梗の花（フルバースト）
        const bl = f.vis === 'bell5';
        lit(f.x, f.y, 30, bl ? '#8f9bff' : '#5cc4ff', 0.95);
        c.save(); c.translate(f.x, f.y); c.rotate(bl ? now * 8 + f.n : f.a);
        if (bl) { star(c, 0, 0, 17, 5, 0.62, 0); c.fillStyle = '#7b83ff'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); circ(c, 0, 0, 4); c.fillStyle = '#fff6c0'; c.fill(); }
        else { c.beginPath(); c.moveTo(-24, 0); c.quadraticCurveTo(-4, -4, 4, -9.5); c.arc(6, 0, 9.5, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(-4, 4, -24, 0); c.closePath(); c.fillStyle = '#d9f3ff'; c.fill(); c.strokeStyle = '#1f7fe0'; c.lineWidth = 2.5; c.stroke(); }
        c.restore();
        if (Math.random() < 0.45) burst(f.x, f.y, 1, bl ? '#c3c8ff' : '#bfe9ff', { v: 30, d: 0.35, r: 5 });
      } else if (f.k === 'home') { lit(f.x, f.y, 26, '#7dffa8', 0.9); c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.beginPath(); c.moveTo(16, 0); c.quadraticCurveTo(0, -11, -16, 0); c.quadraticCurveTo(0, 11, 16, 0); c.fillStyle = '#eafff0'; c.fill(); c.strokeStyle = '#1b9a55'; c.lineWidth = 2; c.stroke(); c.restore(); if (Math.random() < 0.4) burst(f.x, f.y, 1, '#a8ffc0', { v: 30, d: 0.35, r: 5 }); }
      else if (f.k === 'arrow') { const ne = f.kind === 'linkN', z = ne ? 74 : 46; lit(f.x, f.y, ne ? 46 : 34, ne ? '#dfe6ff' : '#ffe08a', 1); if (ne) { c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.beginPath(); c.moveTo(18, 0); c.lineTo(-8, -13); c.lineTo(-2, 0); c.lineTo(-8, 13); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#7f8cc0'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#e04b5a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-z, 0); c.lineTo(-z + 20, 0); c.lineTo(-z + 8, s * 11); c.lineTo(-z - 10, s * 11); c.closePath(); c.fill(); } c.restore(); if (Math.random() < 0.7) burst(f.x, f.y, 1, '#eef2ff', { k: 'star', v: 60, d: 0.5, r: 8 }); } c.strokeStyle = ne ? '#fff' : '#fff8d0'; c.lineWidth = 6; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - Math.cos(f.a) * z, f.y - Math.sin(f.a) * z); c.stroke(); }
      else if (f.k === 'shard') { const vx = f.vx, vy = f.vy, m = Math.hypot(vx, vy) || 1; lit(f.x, f.y, 38, pal[0], 0.95); c.globalAlpha = 0.55; c.strokeStyle = pal[1]; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - (vx / m) * 44, f.y - (vy / m) * 44); c.stroke(); c.globalAlpha = 1; star(c, f.x, f.y, 17, 5, 0.46, now * 9); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = pal[0]; c.lineWidth = 3; c.stroke(); }
      else if (f.k === 'ring') { const p = f.r / f.max, cc = [pal[0], pal[1]]; lit(f.x, f.y, f.r * 1.15, pal[0], 0.4 * (1 - p)); for (let k = 0; k < 2; k++) { circ(c, f.x, f.y, f.r * (0.86 - k * 0.2)); c.globalAlpha = Math.max(0, 0.6 - p * 0.6) / (k + 1); c.strokeStyle = pal[1]; c.lineWidth = 10 - k * 4; c.stroke(); } c.globalAlpha = Math.max(0, 1 - p * 0.75); if (f.v === 'flame') { const gr = c.createRadialGradient(f.x, f.y, f.r * 0.3, f.x, f.y, f.r); gr.addColorStop(0, 'rgba(255,200,110,0)'); gr.addColorStop(1, 'rgba(255,90,40,.7)'); circ(c, f.x, f.y, f.r); c.fillStyle = gr; c.fill(); } circ(c, f.x, f.y, f.r); c.strokeStyle = cc[0]; c.lineWidth = 18 * (1 - p) + 5; c.stroke(); c.strokeStyle = cc[1]; c.lineWidth = 5; c.stroke(); if (f.v === 'wind') for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(f.x, f.y, f.r * (0.6 + k * 0.07), now * 9 + k, now * 9 + k + 0.9); c.lineWidth = 4; c.stroke(); } c.globalAlpha = 1; }
      else if (f.k === 'blade') { lit(f.x, f.y, 52, pal[0], 0.95); c.globalAlpha = 0.5; c.strokeStyle = pal[1]; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - Math.cos(f.a) * 64, f.y - Math.sin(f.a) * 64); c.stroke(); c.globalAlpha = 1; c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.beginPath(); c.arc(-22, 0, 40, -0.85, 0.85); c.arc(-40, 0, 46, 0.62, -0.62, true); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = pal[0]; c.lineWidth = 4; c.stroke(); c.restore(); }
      else if (f.k === 'beam') drawBeam(G, f);
      else if (f.k === 'strike') {
        const left = f.d - f.t, e = G.en[f.e];
        if ((f.v === 'meteor' || f.v === 'snow') && e && left < 0.3 && left > 0) { const k = left / 0.3, x = e.x + f.ox + k * 190, y = e.y + f.oy - k * 420, cc = f.v === 'snow' ? [pal[0], '#fff'] : ['#ffd24d', '#fffbe0']; c.strokeStyle = cc[0]; c.globalAlpha = 0.6; c.lineWidth = 15; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 46, y - 100); c.stroke(); c.globalAlpha = 1; lit(x, y, 36, cc[0], 1); star(c, x, y, 17, 5, 0.46, now * 10); c.fillStyle = cc[1]; c.fill(); }
        if (f.v === 'blade' && e && left < 0.08) { const a = f.t * 40 + f.ox; c.strokeStyle = '#e4f7ff'; c.lineWidth = 7; c.beginPath(); c.moveTo(e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90); c.lineTo(e.x - Math.cos(a) * 90, e.y - Math.sin(a) * 90); c.stroke(); c.strokeStyle = '#3ba6ff'; c.lineWidth = 2.5; c.stroke(); }
        if (f.v === 'flame' && e && left < 0.07) lit(e.x + f.ox, e.y + f.oy, 74, '#ff8a3d', 0.9);
      }
      else if (f.k === 'tree') { const p = f.t / f.d, g0 = Math.min(1, p * 3.2), al = p > 0.7 ? (1 - p) / 0.3 : 1, h = 250 * g0; c.save(); c.globalAlpha = al; c.translate(f.x, f.y + 70); c.fillStyle = '#7a4a24'; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-8, -h * 0.5, -13, -h); c.lineTo(13, -h); c.quadraticCurveTo(8, -h * 0.5, 26, 0); c.closePath(); c.fill(); c.strokeStyle = '#3d210c'; c.lineWidth = 4; c.stroke(); [[0, -1.06, 84], [-62, -0.84, 62], [62, -0.84, 62], [-34, -1.25, 56], [36, -1.22, 58]].forEach(([dx, dy, r], k) => { circ(c, dx * g0, h * dy, r * g0); c.fillStyle = ['#2fb56c', '#24a05c', '#3ccb7c', '#52dd8e', '#2fb56c'][k]; c.fill(); }); c.restore(); lit(f.x, f.y - 80, 220 * g0, '#7dffa8', 0.4 * al); }
      else if (f.k === 'sea') { const p = f.t / f.d, y = B + 120 - p * (B - T + 260); c.globalAlpha = 0.85; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(L, B + 40); for (let x = L; x <= R; x += 24) c.lineTo(x, y + k * 44 + Math.sin(x * 0.02 + now * 8 + k * 1.4) * 18); c.lineTo(R, y + 210); c.lineTo(L, y + 210); c.closePath(); c.fillStyle = ['rgba(190,236,255,.75)', 'rgba(80,170,255,.5)', 'rgba(40,110,235,.35)'][k]; c.fill(); } c.globalAlpha = 1; }
      else if (f.k === 'bell') { const p = f.t / f.d; c.globalAlpha = 1 - p; circ(c, f.x, f.y, 40 + p * 560); c.strokeStyle = '#ffe08a'; c.lineWidth = 26 * (1 - p) + 4; c.stroke(); c.strokeStyle = '#ff6a4d'; c.lineWidth = 5; c.stroke(); c.globalAlpha = 1; }
      else if (f.k === 'sunrise') {   // ★ 2026-12-21 千尋：下から日がのぼり、光の筋が広がる
        const p = f.t / f.d, up = Math.min(1, p * 2.2), al = p > 0.6 ? (1 - p) / 0.4 : 1, cx = W / 2, cy = B + 150 - 190 * (1 - (1 - up) * (1 - up));
        c.save(); c.globalAlpha = al; c.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 15; k++) { const a = -Math.PI + (Math.PI / 14) * k + Math.sin(now * 0.8) * 0.04, w = k % 2 ? 0.035 : 0.06, r = 1150 * up; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - w) * r, cy + Math.sin(a - w) * r); c.lineTo(cx + Math.cos(a + w) * r, cy + Math.sin(a + w) * r); c.closePath(); const g = c.createRadialGradient(cx, cy, 90, cx, cy, r + 1); g.addColorStop(0, 'rgba(255,190,90,.85)'); g.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = g; c.fill(); }
        c.globalCompositeOperation = 'source-over';
        const g = c.createRadialGradient(cx, cy - 30, 20, cx, cy, 170); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.55, '#ffb54a'); g.addColorStop(1, '#f2503a'); circ(c, cx, cy, 165); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; c.stroke();
        c.restore();
      }
      else if (f.k === 'storm') { c.strokeStyle = 'rgba(235,250,255,.85)'; c.lineWidth = 4; const p = f.t / f.d; c.globalAlpha = Math.sin(p * Math.PI); for (let k = 0; k < 34; k++) { const x = ((k * 97 + now * 900) % (W + 200)) - 100, y = (k * 151 + now * 420) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 52, y - 24); c.stroke(); } c.globalAlpha = 0.22 * Math.sin(p * Math.PI); c.fillStyle = '#bfe6ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    });
  }
  function drawEA(G, dt) {
    for (let i = EA.length - 1; i >= 0; i--) {
      const f = EA[i]; f.t += dt;
      if (f.t >= f.d) { EA.splice(i, 1); continue; }
      const p = f.t / f.d;
      if (f.k === 'shot') { const a = G.al[f.i], x = f.x + (a.x - f.x) * p, y = f.y + (a.y - f.y) * p; lit(x, y, 54, f.col, 1); circ(c, x, y, 13); c.fillStyle = '#fff'; c.fill(); }
      else if (f.k === 'dotray') { const r = 50 + p * 760, x = f.x + Math.cos(f.a) * r, y = f.y + Math.sin(f.a) * r; c.globalAlpha = 1 - p; lit(x, y, 30, f.col, 1 - p * 0.6); }
      else if (f.k === 'crack') { const r = 80 + p * 620; c.globalAlpha = 1 - p; c.strokeStyle = f.col; c.lineWidth = 12 * (1 - p) + 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(f.x, f.y); for (let k = 1; k < 7; k++) { const q = (r * k) / 6, a = f.a + (k % 2 ? 0.12 : -0.12); c.lineTo(f.x + Math.cos(a) * q, f.y + Math.sin(a) * q); } c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; }
      else if (f.k === 'clock') { c.globalAlpha = Math.sin(p * Math.PI); circ(c, f.x, f.y, BR + 14); c.strokeStyle = f.col; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; const a = -Math.PI / 2 - p * TAU * 2; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(a) * 34, f.y + Math.sin(a) * 34); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(a / 6) * 22, f.y + Math.sin(a / 6) * 22); c.stroke(); c.globalAlpha = 1; }
      else if (f.k === 'disc') { c.globalAlpha = 1 - p; { const z = Math.min(1, p * 2.4), r = f.r * z; rr(c, f.x - r, f.y - r, r * 2, r * 2, Math.min(r, f.q * z)); } c.fillStyle = f.col; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.stroke(); c.globalAlpha = 1; }
      else if (f.k === 'zone') {   // 業火＝上から炎の幕／大波＝下から波
        const q = Math.min(1, p * 2.6), al = p > 0.6 ? (1 - p) / 0.4 : 1, wall = f.up ? T : B, y = wall + (f.z - wall) * q, s = f.up ? 1 : -1, C = f.up ? ['#fff3c0', '#ffae3a', '#e0340c'] : ['#f2feff', '#6fd6ff', '#1566c8'];
        c.save(); c.beginPath(); c.rect(L, T, R - L, B - T); c.clip(); c.globalAlpha = al * 0.92;
        for (let k = 0; k < 3; k++) {
          const d = (2 - k) * 24 * s; c.beginPath(); c.moveTo(L, wall);
          if (f.up) for (let i = 0; i <= 18; i++) { const x = L + ((R - L) * i) / 18; c.lineTo(x, y + d + (i % 2 ? 46 + 26 * Math.sin(now * 13 + i * 2.1 + k) : -12)); }
          else for (let x = L; x <= R; x += 14) c.lineTo(x, y + d - Math.sin(x * 0.026 + now * 10 + k * 1.5) * 20);
          c.lineTo(R, wall); c.closePath(); c.fillStyle = C[2 - k]; c.globalAlpha = al * [0.55, 0.6, 0.42][k]; c.fill();
        }
        c.restore(); c.globalAlpha = 1;
        if (Math.random() < 0.8) burst(L + Math.random() * (R - L), y, 2, f.up ? '#ffb35c' : '#d8f7ff', { k: f.up ? 'dot' : 'bub', v: 240, g: f.up ? 60 : -160, d: 0.6, r: 10 });
      }
      else if (f.k === 'wind') { const y = f.y + p * 1100; c.globalAlpha = Math.sin(p * Math.PI) * 0.85; c.strokeStyle = f.lt; c.lineWidth = 7; c.beginPath(); c.moveTo(f.x, y); c.lineTo(f.x, y + 150); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.globalAlpha = 1; }
      else { const w = GEO.LASER_W * 2 * (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85); c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.strokeStyle = f.col; c.lineWidth = w * 1.3; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(0, 0); c.lineTo(f.len, 0); c.stroke(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = w * 0.5; c.stroke(); c.restore(); }
    }
  }
  function drawBits(dt) {
    for (let i = RG.length - 1; i >= 0; i--) { const f = RG[i]; f.t += dt; const p = f.t / f.d; if (p >= 1) { RG.splice(i, 1); continue; } const q = 1 - (1 - p) * (1 - p); c.globalAlpha = 1 - p; circ(c, f.x, f.y, Math.max(1, f.r0 + (f.r1 - f.r0) * q)); c.strokeStyle = f.col; c.lineWidth = f.w * (1 - p) + 1; c.stroke(); }
    c.globalAlpha = 1;
    for (let i = P.length - 1; i >= 0; i--) {
      const f = P[i]; f.t += dt; const p = f.t / f.d;
      if (p >= 1) { P.splice(i, 1); continue; }
      f.vx *= 1 - 2.2 * dt; f.vy = f.vy * (1 - 2.2 * dt) + f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.q += f.w * dt;
      const r = f.r * (1 - p * 0.7);
      c.globalAlpha = 1 - p * p; c.fillStyle = f.col;
      if (f.k === 'dot') { circ(c, f.x, f.y, r); c.fill(); }
      else if (f.k === 'star') { star(c, f.x, f.y, r * 1.3, 4, 0.36, f.q); c.fill(); }
      else if (f.k === 'bub') { circ(c, f.x, f.y, r); c.strokeStyle = f.col; c.lineWidth = 2.5; c.stroke(); }
      else { c.save(); c.translate(f.x, f.y); c.rotate(f.q); c.beginPath(); c.moveTo(r * 1.5, 0); c.quadraticCurveTo(0, -r, -r * 1.5, 0); c.quadraticCurveTo(0, r, r * 1.5, 0); c.fill(); c.restore(); }
    }
    c.globalAlpha = 1;
    for (let i = NUM.length - 1; i >= 0; i--) { const f = NUM[i]; f.t += dt; const p = f.t / f.d; if (p >= 1) { NUM.splice(i, 1); continue; } const s = p < 0.14 ? 0.6 + (p / 0.14) * 0.65 : p < 0.26 ? 1.25 - ((p - 0.14) / 0.12) * 0.25 : 1; c.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; text(f.s, f.x, f.y - p * 42, f.size * s, f.fill, f.line, f.size * 0.24); }
    for (let i = TX.length - 1; i >= 0; i--) { const f = TX[i]; f.t += dt; const p = f.t / f.d; if (p >= 1) { TX.splice(i, 1); continue; } c.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : Math.min(1, p * 9); text(f.s, f.x, f.y - Math.min(1, p * 2.4) * f.up, f.size, f.fill, f.line, f.size * 0.3); }
    c.globalAlpha = 1;
  }

  /** ねらいの線（1回目のはね返りまで） */
  function drawAim(G, aim, arm) {
    const b = G.al[G.who], col = MB.EL[b.el].lt, p = MB.Engine.predict(G, aim.a);
    const ux = Math.cos(aim.a), uy = Math.sin(aim.a);
    // 引っぱったぶんの帯
    const pl = Math.min(150, aim.d * 0.9);
    c.save(); c.translate(b.x, b.y); c.rotate(aim.a + Math.PI); c.globalAlpha = 0.85; const gr = c.createLinearGradient(0, 0, BR + pl, 0); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, -24); c.lineTo(BR + pl, -5); c.lineTo(BR + pl, 5); c.lineTo(0, 24); c.closePath(); c.fill(); c.restore(); c.globalAlpha = 1;
    const line = (x0, y0, x1, y1, w, al) => { c.setLineDash([2, 22]); c.lineDashOffset = -now * 120; c.lineCap = 'round'; c.globalAlpha = al; c.strokeStyle = 'rgba(10,14,60,.75)'; c.lineWidth = w + 6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = arm ? '#ffe14d' : '#fff'; c.lineWidth = w; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; };
    line(b.x + ux * (BR + 14), b.y + uy * (BR + 14), p.x1, p.y1, 10, 1);
    if (p.x2 != null) line(p.x1, p.y1, p.x2, p.y2, 7, 0.75);
    if (p.hit) { circ(c, p.x1, p.y1, BR); c.globalAlpha = 0.3; c.fillStyle = col; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke(); c.globalAlpha = 1; }
    // ★ 2026-12-22 色の壁をねらっているとき：当たると何色がつくか（ウォールチェンジなら、そのあとの壁の色も）
    const sd = p.x1 <= L + BR + 2 ? 'L' : p.x1 >= R - BR - 2 ? 'R' : p.y1 <= T + BR + 2 ? 'T' : p.y1 >= B - BR - 2 ? 'B' : '', tw = sd && G.gim.tint.find((q) => q.s === sd && (sd === 'L' || sd === 'R' ? p.y1 : p.x1) >= q.a && (sd === 'L' || sd === 'R' ? p.y1 : p.x1) <= q.b);
    if (tw) {
      const red = tw.c === 'red', bx = Math.max(150, Math.min(W - 150, p.x1)), by = p.y1 > 150 ? p.y1 - BR - 30 : p.y1 + BR + 30, s1 = red ? '赤がつく' : '青がつく', s2 = G.gim.flip ? `壁は${red ? '青' : '赤'}に` : red ? 'じかの力' : 'LINK';
      rr(c, bx - 122, by - 21, 244, 42, 21); c.fillStyle = 'rgba(12,10,50,.92)'; c.fill(); c.strokeStyle = red ? '#ff8a78' : '#7cc0ff'; c.lineWidth = 3; c.stroke();
      circ(c, bx - 99, by, 11); c.fillStyle = red ? '#ff4b38' : '#2e8bff'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
      text(s1, bx - 40, by + 1, 23, '#fff'); text(s2, bx + 65, by + 1, 21, G.gim.flip ? (red ? '#8ac8ff' : '#ff9a8a') : '#ffe9a8');
    }
    if (p.hit === 'warp' && p.wp != null) {   // 出る先が光る
      const w = G.gim.warps, q = w[p.wp], t = w[(p.wp + 1) % w.length], z = 0.5 + 0.5 * Math.sin(now * 7), d = Math.hypot(t.x - q.x, t.y - q.y) || 1, mx = (q.x + t.x) / 2 - ((t.y - q.y) / d) * 46, my = (q.y + t.y) / 2 + ((t.x - q.x) / d) * 46;
      c.setLineDash([3, 18]); c.lineDashOffset = -now * 130; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.quadraticCurveTo(mx, my, t.x, t.y); c.strokeStyle = 'rgba(20,8,70,.8)'; c.lineWidth = 13; c.stroke(); c.strokeStyle = '#8ff3ff'; c.lineWidth = 7; c.stroke(); c.setLineDash([]);
      lit(t.x, t.y, 92, '#8ff3ff', 0.45 + z * 0.3); circ(c, t.x, t.y, GEO.WARP_R + 15 + z * 5); c.strokeStyle = '#eaffff'; c.lineWidth = 5; c.stroke();
    }
    // 向きの三角
    c.save(); c.translate(b.x + ux * (BR + 30), b.y + uy * (BR + 30)); c.rotate(aim.a); c.beginPath(); c.moveTo(22, 0); c.lineTo(-12, -19); c.lineTo(-4, 0); c.lineTo(-12, 19); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = MB.EL[b.el].col; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); c.restore();
  }

  /** 下ごしらえの絵をぜんぶ作り直す（裏から もどったとき：iPhone は、裏にいるあいだに絵のメモリを空にすることがある） */
  D.fresh = function (G) { GLOW.clear(); SPR.clear(); if (cv) cv.width = cv.width; if (G) bakeFloor(G); };   // eslint-disable-line no-self-assign
  /** 1コマ。view＝{ aim:{ a, d }|null, snap }
      ★ 2026-12-21 直し：「急に白くなって残像が残る」＝途中でつまずくと、光を足す重ね方がつぎのコマへ残っていた／床の絵が消えると前のコマの上に描きつづけていた。
      → 毎コマ、重ね方をもどして地の色でぬりつぶす・つまずいたら、まっさらにして作り直す */
  D.frame = function (G, dt, view) {
    if (!c) return;
    now += dt;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.setLineDash([]);
    c.fillStyle = THEME[MB.STAGES[G.st].world].page; c.fillRect(0, 0, cv.width, cv.height);
    try { paint(G, dt, view); bad = 0; } catch (e) {
      if (bad++ % 30 === 0) { D.fresh(G); if (window.console) console.warn('[burst] 盤を描き直しました', e); }
    }
  };
  function paint(G, dt, view) {
    c.setTransform(K, 0, 0, K, 0, 0);
    let sx = 0, sy = 0;
    if (SHK > 0.3) { sx = (Math.random() - 0.5) * SHK; sy = (Math.random() - 0.5) * SHK; SHK *= Math.pow(0.0025, dt); if (saver()) sx = sy = 0; }
    c.save(); c.translate(sx, sy);
    if (floor) c.drawImage(floor, 0, 0, W, H); else { const im = pic(boardUrl(MB.STAGES[G.st])); if (im) c.drawImage(im, 0, 0, W, H); }
    drawZone(G);
    drawGim(G);
    if (G.phase === 'aim') drawDanger(G);
    drawMarks(G);
    G.en.forEach((e, i) => drawEnemy(G, e, i, dt));
    drawTrail(G, dt);
    if (G.phase === 'aim' && view.aim) drawAim(G, view.aim, view.arm);
    G.al.forEach((a, i) => { if (i !== G.who) drawAlly(G, i, dt, view); });
    drawAlly(G, G.who, dt, view);
    drawFX2(dt);
    drawFx(G);
    drawEA(G, dt);
    drawBits(dt);
    c.restore();
    if (FLASH && dt > 0) { FLASH.t += dt; const p = FLASH.t / FLASH.d; if (p >= 1) FLASH = null; else { c.globalAlpha = FLASH.a * (1 - p); c.fillStyle = FLASH.col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
  }
  D.page = (w) => THEME[w].page;
})(window.MB);
