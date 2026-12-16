// MagiCadenza — 盤を描く（canvas・論理の大きさ MC.W×MC.H を画面の大きさに合わせる）
(function (MC) {
  'use strict';
  const D = MC.Draw = {};
  const IMG = {};
  /** 絵（img/ の下）。読みこみ中は null */
  MC.img = function (p) {
    let o = IMG[p];
    if (!o) {
      o = IMG[p] = { im: new Image(), ok: false };
      o.im.decoding = 'async';
      o.im.onload = () => { o.ok = true; };
      o.im.src = 'img/' + p + '.webp';
    }
    return o.ok ? o.im : null;
  };
  /** 先に読んでおく（ぜんぶ読めたら resolve） */
  MC.preload = function (list) {
    return Promise.all(list.map((p) => new Promise((res) => {
      MC.img(p);
      const o = IMG[p];
      if (o.ok) return res();
      o.im.addEventListener('load', res, { once: true });
      o.im.addEventListener('error', res, { once: true });
    })));
  };

  let cv = null, ctx = null, cssW = 0, cssH = 0, dpr = 1, k = 1;
  let floats = [];
  D.attach = function (canvas) { cv = canvas; ctx = cv.getContext('2d'); D.resize(); };
  D.resize = function () {
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    cssW = r.width; cssH = r.height;
    dpr = Math.min(2.5, window.devicePixelRatio || 1);   // ★ 12-17 ご指摘「バトル中の画質が低い？」で 2.5 にもどした（電力の直しで 2 にしていた・Windows の PC はふつう 2 以下なので変わらない）
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    k = cssW / MC.W;
  };
  /** 画面の点 → 盤の点 */
  D.toBoard = function (clientX, clientY) {
    const r = cv.getBoundingClientRect();
    return { x: (clientX - r.left) / k, y: (clientY - r.top) / k };
  };
  D.scale = () => k;
  D.float = function (x, y, text, col, big) { floats.push({ x, y, text, col: col || '#fff', life: big === 'tech' ? 1.25 : 1, big: !!big, tech: big === 'tech' }); };
  D.dmg = function (x, y, n, crit, rel) {
    floats.push({ x, y, text: String(n), col: crit ? '#ffe14d' : (rel === 'good' ? '#ffb4a8' : '#ffffff'), life: 1, big: crit, dmg: true });
    if (crit) floats.push({ x, y: y - 20, text: '会心!', col: '#ffe14d', life: 0.9 });
    if (rel === 'good' && Math.random() < 0.4) floats.push({ x: x + 22, y: y + 8, text: '有利', col: '#ff8a7a', life: 0.8, small: true });
  };
  D.clear = () => { floats = []; };

  // ── 描く ──
  D.frame = function (st, dt) {
    if (!ctx || !st) return;
    floats = floats.filter((f) => { f.life -= dt * 1.1; f.y -= dt * 38; return f.life > 0; });
    const t = st.gt / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    // ★ 12-17 ご指摘「画質が低い？」：絵（ミニキャラ 256px・敵・ブロック）を小さく描くとき、きめ細かく縮める（既定の low だと、ぎざぎざ・ちらつき）
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const sh = st.fx.shake;
    const sx = sh ? (Math.random() - 0.5) * sh : 0, sy = sh ? (Math.random() - 0.5) * sh : 0;
    ctx.setTransform(dpr * k, 0, 0, dpr * k, sx * dpr, sy * dpr);
    floor(st);
    gimmicks(st, t);
    // 影＋ブロック・敵・仲間を y の順に
    const items = [];
    st.blocks.forEach((b) => { if (b.alive) items.push({ y: b.y, f: () => block(b, st) }); });
    st.enemies.forEach((e) => items.push({ y: e.y + (e.E.boss ? 40 : 0), f: () => enemy(e, st, t) }));
    st.allies.forEach((a) => { if (!st.mover || st.mover.a !== a) items.push({ y: a.y, f: () => ally(a, st, t) }); });
    items.sort((p, q) => p.y - q.y).forEach((it) => it.f());
    if (st.mover) mover(st.mover, t);
    (st.clones || []).forEach((c) => clone(c, t));   // ★ 12-16 カノン（分身）
    aim(st, t);
    fx(st);
    bossBar(st);
    floats.forEach(drawFloat);
  };

  function floor(st) {
    const xmas = st.floor === 'xmas';   // ★ 12-15 イベントの聖夜ステージ：ポップな床を夜の色に染めて、雪をふらせる
    const im = MC.img(st.floor === 'boss' ? 'floor-boss' : 'floor-pop');
    if (im) {
      const s = Math.max(MC.W / im.width, MC.H / im.height);
      const w = im.width * s, h = im.height * s;
      ctx.drawImage(im, (MC.W - w) / 2, (MC.H - h) / 2, w, h);
    } else {
      ctx.fillStyle = st.floor === 'boss' ? '#3a2a8a' : '#b8d8ff';
      ctx.fillRect(0, 0, MC.W, MC.H);
    }
    if (xmas) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#5a64b8';
      ctx.fillRect(0, 0, MC.W, MC.H);
      ctx.restore();
      snow();
    }
    // 下の発射ゾーンのやわらかい光
    const g = ctx.createLinearGradient(0, MC.H - 120, 0, MC.H);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, st.floor === 'boss' ? 'rgba(120,90,255,.22)' : 'rgba(255,255,255,.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, MC.H - 120, MC.W, 120);
  }
  /** 雪（時刻から位置を決める＝状態を持たない）。省電力では少なく */
  function snow() {
    const t = performance.now() / 1000;
    const n = document.documentElement.dataset.power === 'saver' ? 14 : 36;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < n; i++) {
      const sp = 18 + (i * 37) % 23, r = 1.2 + (i * 13) % 5 * 0.45;
      const y = ((i * 97) % MC.H + t * sp) % (MC.H + 20) - 10;
      const x = ((i * 53) % MC.W) + Math.sin(t * 0.8 + i) * 10;
      ctx.globalAlpha = 0.45 + (i % 4) * 0.13;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function shadow(x, y, rx, a) {
    ctx.save();
    ctx.globalAlpha = a == null ? 0.22 : a;
    ctx.fillStyle = '#1a2470';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function sprite(im, x, y, size, rot, alpha, sx, sy) {
    if (!im) return;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (sx || sy) ctx.scale(sx || 1, sy || 1);
    ctx.drawImage(im, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  /** ぷるん（j が 1→0 に減るあいだ、ゆれながらおさまる） */
  const jel = (j) => (j > 0 ? j * Math.sin((1 - j) * 22) : 0);
  function block(b, st) {
    const frame = Math.min(2, (b.maxHp - b.hp) * (b.maxHp >= 2 ? 1 : 2));
    const born = Math.min(1, (st.gt - b.born) / 300);
    const s = 46 * (0.6 + 0.4 * born);
    const w = jel(b.pop) * 0.32 + b.pop * 0.08;
    shadow(b.x, b.y + 16, 15, 0.16);
    sprite(MC.img(`block/${b.el}-${frame}`), b.x, b.y - 2, s, 0, null, 1 + w, 1 - w * 0.8);
  }
  function enemy(e, st, t) {
    const E = e.E;
    const born = Math.min(1, (st.gt - e.born) / 400);
    const bob = Math.sin(t * 2.4 + e.x) * (E.boss ? 3 : 2);
    const lunge = Math.sin(e.lunge * Math.PI) * (E.boss ? 22 : 16);
    const x = e.x + (e.flash ? (Math.random() - 0.5) * 4 * e.flash : 0);
    const y = e.y + bob + lunge;
    let size = E.size * (0.5 + 0.5 * born) * (1 + e.flash * 0.06);
    let alpha = 1;
    let state = 'n';
    if (!e.alive) { state = 'ko'; alpha = Math.min(1, e.dying * 1.6); size *= 1 + (1 - e.dying) * 0.15; }
    else if (MC.Battle.beatsLeft(e) <= 1 || e.angry) state = 'a';
    shadow(e.x, e.y + E.size * 0.34, E.size * 0.36, 0.2 * alpha);
    const jw = jel(e.jelly || 0) * (E.boss ? 0.12 : 0.24);
    const breathe = Math.sin(t * 3.2 + e.x * 0.05) * 0.025;
    sprite(MC.img(`${E.img}-${state}`), x, y, size, 0, alpha, 1 + jw - breathe, 1 - jw * 0.85 + breathe);
    if (!e.alive || E.boss) return;
    // HP バー
    const w = 46, top = e.y - E.size * 0.48 - 8;
    roundRect(e.x - w / 2 - 2, top - 2, w + 4, 9, 4, 'rgba(20,24,80,.75)');
    roundRect(e.x - w / 2, top, w * Math.max(0, e.hp / e.maxHp), 5, 3, '#ff4d6d');
    // 属性の点
    const ic = MC.img(`icon/el-${e.el}`);
    if (ic) ctx.drawImage(ic, e.x - w / 2 - 15, top - 5, 13, 13);
    // 攻撃の予告（★ 12-15 ご指摘「回数が進まない」：小節ではなく、はじく回数で数える）
    const n = MC.Battle.beatsLeft(e);
    bubble(e.x, top - 10, n <= 1 ? 'つぎ攻撃!' : `あと${n}回`, n <= 1);
    if (e.rage) badge(e.x + w / 2 + 22, top + 2, `攻撃↑×${e.rage}`);
  }
  function bossBar(st) {
    const b = st.enemies.find((e) => e.E.boss && e.alive);
    if (!b) return;
    // ★ 12-16 ご指定「ボスゲージで属性表示」：ゲージの左に属性のマーク（名前の横にも属性の英字）
    const x = 46, y = 14, w = MC.W - 74;
    const ic = MC.img(`icon/el-${b.el}`);
    if (ic) {
      ctx.beginPath(); ctx.arc(26, y + 5, 15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30,14,60,.9)'; ctx.fill();
      ctx.strokeStyle = '#e8b84a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.drawImage(ic, 14, y - 7, 24, 24);
    }
    roundRect(x - 4, y - 4, w + 8, 18, 9, 'rgba(30,14,60,.82)');
    ctx.strokeStyle = '#e8b84a'; ctx.lineWidth = 1.5;
    rr(x - 4, y - 4, w + 8, 18, 9); ctx.stroke();
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#ff4d6d'); g.addColorStop(1, b.angry ? '#ff2bd6' : '#ff8a5c');
    roundRect(x, y, w * Math.max(0, b.hp / b.maxHp), 10, 5, g);
    text(`${b.E.name}`, x + 6, y + 28, 11, '#fff', 'left');
    text(MC.EL[b.el].en, 12, y + 36, 10, MC.EL[b.el].col, 'left');
    const n = MC.Battle.beatsLeft(b);
    bubble(MC.W - 70, y + 34, n <= 1 ? 'つぎ攻撃!' : `あと${n}回`, n <= 1);
    if (b.rage) badge(MC.W - 30, y + 30, `攻撃↑×${b.rage}`);
  }
  function ally(a, st, t) {
    const cur = st.cur === a && st.phase !== 'end';
    if (!a.alive) {
      shadow(a.x, a.y + 24, 18, 0.14);
      sprite(MC.img(`chibi/${a.id}-ko`), a.x, a.y, 60, 0, 0.55);
      return;
    }
    if (cur) {
      const p = 0.5 + 0.5 * Math.sin(t * 5);
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.3 * p;
      ctx.strokeStyle = MC.EL[a.c.el].col;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(a.x, a.y + 27, 27 + p * 3, 10 + p, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    shadow(a.x, a.y + 27, 20, 0.2);
    // ふだんもリズムにのって小さくはねる・番の子は大きく・止まった直後はぷるん
    const hop = Math.abs(Math.sin(t * (cur ? 4.2 : 3) + a.i * 1.3));
    const bob = -hop * (cur ? 4 : 1.6);
    const hurt = a.hurtT ? (Math.random() - 0.5) * 5 * a.hurtT : 0;
    const w = jel(a.land || 0) * 0.28 + (cur ? (1 - hop) * 0.04 : 0);
    // ★ 12-15 ご指定「はじくキャラをもう少し大きく」56/66→62/74
    sprite(MC.img(`chibi/${a.id}-ready`), a.x + hurt, a.y + bob, cur ? 74 : 62, 0, cur ? 1 : 0.82, 1 + w, 1 - w);
    if (a.healT) { ctx.save(); ctx.globalAlpha = a.healT * 0.5; ctx.fillStyle = '#7dffb0'; ctx.beginPath(); ctx.arc(a.x, a.y, 31, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    // 番号
    const n = st.allies.indexOf(a) + 1;
    ctx.save();
    ctx.fillStyle = cur ? '#ffd34d' : 'rgba(26,36,112,.8)';
    ctx.beginPath(); ctx.arc(a.x - 25, a.y - 27, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    text(String(n), a.x - 25, a.y - 23.5, 10, cur ? '#1a2470' : '#fff');
  }
  /** ★ 12-16 分身：すこし小さく・すけて・属性の色の光をまとう */
  function clone(c, t) {
    const a = c.m.a, col = MC.EL[a.c.el].col;
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 6 + Math.sin(t * 18 + c.n) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const rot = Math.atan2(c.vx, -c.vy);
    sprite(MC.img(`chibi/${a.id}-fly`), c.x, c.y, 60, rot, 0.68);
  }
  function mover(m, t) {
    const a = m.a;
    const sp = Math.hypot(m.vx, m.vy);
    const rot = Math.atan2(m.vx, -m.vy);
    if (m.skill) {
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = MC.EL[a.c.el].col;
      ctx.beginPath(); ctx.arc(a.x, a.y, 34 + Math.sin(t * 20) * 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    shadow(a.x, a.y + 29, 18, 0.16);
    // 速いとのびる・当たるとつぶれる（向きは飛ぶ向き）
    const stretch = Math.min(0.14, sp / 6000);
    const sq = m.squash * 0.3;
    sprite(MC.img(`chibi/${a.id}-fly`), a.x, a.y, 72 + Math.min(8, sp / 140), rot, null, 1 - stretch * 0.6 + sq, 1 + stretch - sq);
    // HIT の数（2つめから・当たるたびにはねる）
    if (m.hits >= 2) {
      const s = 1 + m.hitPop * 0.5;
      ctx.save();
      ctx.translate(a.x, a.y - 46);
      ctx.scale(s, s);
      ctx.rotate(-0.08);
      ctx.font = '900 15px "Cinzel", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.strokeText(`${m.hits} HIT`, 0, 0);
      const g = ctx.createLinearGradient(-30, -12, 30, 4);
      g.addColorStop(0, '#ff5fa2'); g.addColorStop(0.5, '#ff9f1c'); g.addColorStop(1, '#7b5cff');
      ctx.fillStyle = g; ctx.fillText(`${m.hits} HIT`, 0, 0);
      ctx.restore();
    }
  }
  function aim(st) {
    if (!st.aim || st.phase !== 'aim' || !st.cur) return;
    const a = st.cur, d = st.aim;
    // ★ 12-15 引っぱりをもどした：はなすと、やめる
    if (d.cancel) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      rr(a.x - 56, a.y - 70, 112, 26, 13);
      ctx.fillStyle = 'rgba(26,20,80,.85)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.restore();
      text('✕ はなすと、やめる', a.x, a.y - 52, 11.5, '#ffffff');
      return;
    }
    if (d.p < 0.05) return;
    const L = 50 + d.p * 190;
    const ux = d.dx, uy = d.dy;
    ctx.save();
    ctx.fillStyle = 'rgba(120,255,230,.9)';
    ctx.shadowColor = 'rgba(80,255,220,.9)'; ctx.shadowBlur = 8;
    for (let s = 34; s < L - 20; s += 15) {
      ctx.save();
      ctx.translate(a.x + ux * s, a.y + uy * s);
      ctx.rotate(Math.atan2(uy, ux));
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    // 矢印の頭
    const hx = a.x + ux * L, hy = a.y + uy * L;
    ctx.translate(hx, hy);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.beginPath();
    ctx.moveTo(14, 0); ctx.lineTo(-10, -15); ctx.lineTo(-10, -6); ctx.lineTo(-22, -6); ctx.lineTo(-22, 6); ctx.lineTo(-10, 6); ctx.lineTo(-10, 15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 強さ
    text(`${Math.round(d.p * 100)}%`, a.x, a.y + 46, 11, '#ffffff');
  }
  function fx(st) {
    const F = st.fx;
    F.rings.forEach((r) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, r.life * (r.thin ? 3 : 2)); ctx.strokeStyle = r.col; ctx.lineWidth = r.thin ? 2.5 : 8;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      if (!r.thin) { ctx.globalAlpha = Math.max(0, r.life) * 0.5; ctx.fillStyle = r.col; ctx.fill(); }
      ctx.restore();
    });
    F.parts.forEach((p) => {
      const a = Math.max(0, p.life / p.max);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p.col;
      if (p.k === 'note') { ctx.font = `bold ${p.s * 3}px sans-serif`; ctx.fillText('♪', p.x, p.y); }
      else if (p.k === 'shard') { ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.life * 8); ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); }
      else if (p.k === 'star') { ctx.translate(p.x, p.y); ctx.rotate(p.rot + (1 - a) * 3); star4(p.s * (0.5 + 0.5 * a)); }
      else if (p.k === 'trail') { ctx.globalAlpha = a * 0.55; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * a, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * a, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    F.projs.forEach((p) => {
      ctx.save(); ctx.fillStyle = '#fff6c2'; ctx.shadowColor = MC.EL[p.el].col; ctx.shadowBlur = 14;
      if (p.shot) { ctx.font = '900 17px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♪', p.x, p.y + 6); }   // シューターの弾
      else { ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
  }
  // ★ 12-15 第3章のギミック：ワープの輪（対ごとに同じ色・まわる）と不協和音の壁（むらさきのギザギザ）
  const WARP_COL = ['#7fe9ff', '#ffb3f0', '#ffe27a'];
  function gimmicks(st, t) {
    st.walls.forEach((w) => {
      const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1;
      const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(60,10,90,.55)'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(w.x1, w.y1 + 3); ctx.lineTo(w.x2, w.y2 + 3); ctx.stroke();
      const g = ctx.createLinearGradient(w.x1, w.y1, w.x2, w.y2);
      g.addColorStop(0, '#b040ff'); g.addColorStop(0.5, '#ff4fd8'); g.addColorStop(1, '#b040ff');
      ctx.strokeStyle = g; ctx.lineWidth = 8;
      ctx.shadowColor = '#e05cff'; ctx.shadowBlur = 10 + Math.sin(t * 6) * 4;
      ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke();
      // ギザギザ（ふるえる）
      ctx.shadowBlur = 0; ctx.strokeStyle = '#fff0ff'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let s = 0; s <= L; s += 8) {
        const j = (s / 8) % 2 ? 3.2 : -3.2;
        const q = Math.sin(t * 18 + s) * 0.8;
        ctx.lineTo(w.x1 + ux * s - uy * (j + q), w.y1 + uy * s + ux * (j + q));
      }
      ctx.stroke();
      ctx.restore();
    });
    st.warps.forEach((p) => {
      const col = WARP_COL[p.hue % WARP_COL.length];
      [p.a, p.b].forEach((q, i) => {
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, 22, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.rotate(t * (i ? -2.4 : 2.4));
        ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.shadowColor = col; ctx.shadowBlur = 12;
        ctx.setLineDash([9, 6]);
        ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, 12 + Math.sin(t * 5) * 2, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      });
    });
  }
  function star4(s) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? s * 0.38 : s;
      const an = i * Math.PI / 4;
      ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r);
    }
    ctx.closePath(); ctx.fill();
  }
  function drawFloat(f) {
    const a = Math.min(1, f.life * 2);
    ctx.save();
    ctx.globalAlpha = a;
    // 出た瞬間に大きく、はねてもどる
    const pop = f.tech ? (f.life > 1.05 ? 1 + (f.life - 1.05) * 4 : 1) : (f.life > 0.82 ? 1 + (f.life - 0.82) * 3.2 : 1);
    ctx.translate(f.x, f.y); ctx.scale(pop, pop); ctx.translate(-f.x, -f.y);
    // ★ 12-15 技の名前：大きな字＋その色の帯（ご指定「技を打つときの演出を少し大きく」）
    if (f.tech) {
      ctx.font = '900 22px "Cinzel", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
      const w = ctx.measureText(f.text).width + 30;
      rr(f.x - w / 2, f.y - 22, w, 30, 15);
      ctx.fillStyle = 'rgba(26,20,80,.78)'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = f.col; ctx.stroke();
    }
    const size = f.tech ? 22 : f.dmg ? (f.big ? 22 : 17) : (f.big ? 16 : (f.small ? 10 : 12));
    ctx.font = `900 ${size}px "Cinzel", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = f.dmg ? 4 : 3.5;
    ctx.strokeStyle = 'rgba(26,20,80,.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.col;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  // 小さな部品
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function roundRect(x, y, w, h, r, fill) { if (w <= 0) return; rr(x, y, w, h, Math.min(r, w / 2, h / 2)); ctx.fillStyle = fill; ctx.fill(); }
  function text(s, x, y, size, col, align) {
    ctx.save();
    ctx.font = `800 ${size}px "Cinzel", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif`;
    ctx.textAlign = align || 'center';
    ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(26,20,80,.85)';
    ctx.strokeText(s, x, y);
    ctx.fillStyle = col; ctx.fillText(s, x, y);
    ctx.restore();
  }
  function bubble(x, y, s, hot) {
    ctx.save();
    ctx.font = '800 9.5px "Cinzel", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
    const w = ctx.measureText(s).width + 12;
    rr(x - w / 2, y - 11, w, 15, 7.5);
    ctx.fillStyle = hot ? '#ff4d6d' : 'rgba(255,255,255,.95)'; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = hot ? '#fff' : 'rgba(26,36,112,.35)'; ctx.stroke();
    ctx.fillStyle = hot ? '#fff' : '#1a2470'; ctx.textAlign = 'center';
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  function badge(x, y, s) {
    ctx.save();
    ctx.font = '900 9px "Cinzel", "M PLUS Rounded 1c", sans-serif';
    const w = ctx.measureText(s).width + 10;
    x = Math.max(w / 2 + 2, Math.min(MC.W - w / 2 - 2, x));
    rr(x - w / 2, y - 9, w, 13, 6.5);
    ctx.fillStyle = '#ff9f43'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(s, x, y + 1);
    ctx.restore();
  }
})(window.MC);
