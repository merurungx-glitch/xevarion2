// MagiBurst II — 効果音と BGM（WebAudio で作る・音のファイルなし・曲はすべてこのゲームのオリジナル）
// ・庭園＝夜のオルゴールとハープ（ホ短調）／庭園のボス＝ワルツ風の速い曲／蓬莱＝琴と笛（ニの五音音階）／蓬莱のボス＝太鼓と笛
// ・はじいて当たるたびに、いま流れている曲の音階を1つずつ上がる。味方のリンクスキルは和音
(function (MB) {
  'use strict';
  let ctx = null, master = null, comp = null;

  function ctxGet() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.connect(ctx.destination);
      master = ctx.createGain();
      master.gain.value = 0.34;
      master.connect(comp);
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    return ctx;
  }
  const sOn = () => MB.Save.get().snd, bOn = () => MB.Save.get().bgm;
  const NI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + NI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ── 楽器（out＝出口） ──
  function osc(out, f, t, dur, type, vol, atk, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + (atk || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, (atk || 0.006) + 0.02));
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  let nb = null;
  function nbuf() {
    if (nb) return nb;
    const n = ctx.sampleRate;
    nb = ctx.createBuffer(1, n, n);
    const d = nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return nb;
  }
  function noise(out, t, dur, vol, type, f1, f2, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = nbuf();
    f.type = type; f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(f1, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, Math.random() * 0.5, dur + 0.03);
  }
  const bellN = (out, f, t, dur, vol) => { osc(out, f, t, dur, 'triangle', vol); osc(out, f * 2.01, t, dur * 0.6, 'sine', vol * 0.35); osc(out, f * 4.1, t, dur * 0.25, 'sine', vol * 0.12); };
  const koto = (out, f, t, dur, vol) => { osc(out, f * 1.012, t, dur, 'triangle', vol, 0.003, 0.988); osc(out, f * 2, t, dur * 0.35, 'sawtooth', vol * 0.14, 0.002); noise(out, t, 0.018, vol * 0.5, 'bandpass', 2600); };
  const flute = (out, f, t, dur, vol) => { const o = osc(out, f, t, dur, 'sine', vol, 0.05); osc(out, f * 2, t, dur * 0.9, 'sine', vol * 0.18, 0.06); if (dur > 0.5) { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 5.4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * 0.011, t + 0.45); l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + dur); } noise(out, t, 0.05, vol * 0.18, 'bandpass', 3200); };
  const drum = (out, t, vol, f) => { osc(out, f || 130, t, 0.24, 'sine', vol, 0.003, 0.34); noise(out, t, 0.03, vol * 0.35, 'lowpass', 900); };
  const hat = (out, t, vol) => noise(out, t, 0.04, vol, 'highpass', 7000);
  const clap = (out, t, vol) => noise(out, t, 0.12, vol, 'bandpass', 1700, 900);

  // ── BGM ── 8分音符ごとに1つ（音名・「-」のばす・「.」休み・「|」小節）
  function mel(str) {
    const at = {}; let last = null;
    str.trim().split(/\s+/).filter((x) => x !== '|').forEach((x, i) => {
      if (x === '-') { if (last) last.len++; return; }
      if (x === '.') { last = null; return; }
      last = { m: midi(x), len: 1 };
      at[i] = last;
    });
    return at;
  }
  const chord = (s) => { const m = /^([A-G][#b]?)(m|s)?$/.exec(s), r = midi(m[1] + '3'); return [r, r + (m[2] === 'm' ? 3 : m[2] === 's' ? 5 : 4), r + 7]; };
  const sec = (ch, m) => ({ ch: ch.split(' ').map(chord), mel: mel(m) });
  const TR = {
    // 前画面・庭園のステージ：ゆれるオルゴール
    garden: { bpm: 88, kind: 'box', pent: [4, 7, 9, 11, 2], sec: [
      sec('Em C G D', 'B5 - E5 G5 - - F#5 E5 | G5 - - E5 D5 - E5 - | B4 - D5 G5 - - A5 B5 | A5 - - - F#5 - D5 -'),
      sec('C D Bm Em', 'E5 - G5 C6 - - B5 A5 | F#5 - A5 D6 - - C6 B5 | B5 - - F#5 D5 - F#5 - | E5 - - - - - . .'),
    ] },
    gardenB: { bpm: 126, kind: 'night', pent: [4, 7, 9, 11, 2], sec: [
      sec('Em Em C B', 'E5 - B5 - G5 - F#5 E5 | B4 - E5 - G5 - B5 - | C6 - B5 A5 G5 - E5 - | F#5 - D#5 - B4 - . .'),
      sec('Am Em D B', 'A5 - C6 - E6 - D6 C6 | B5 - G5 - E5 - G5 - | A5 - F#5 - D5 - A5 - | B5 - A5 F#5 D#5 - B4 -'),
    ] },
    gardenBoss: { bpm: 152, kind: 'boss', pent: [4, 7, 9, 11, 2], sec: [
      sec('Em C Am B', 'E5 E5 - G5 B5 - E6 - | D6 - C6 B5 G5 - E5 - | A5 A5 - C6 E6 - C6 - | B5 - D#6 - F#6 - D#6 B5'),
      sec('C D G B', 'G5 - C6 - E6 - D6 C6 | A5 - D6 - F#6 - E6 D6 | B5 - G6 - - F#6 E6 D6 | D#6 - B5 - F#5 - B5 -'),
    ] },
    hourai: { bpm: 96, kind: 'koto', pent: [2, 4, 7, 9, 11], sec: [
      sec('D G A D', 'A4 - D5 E5 F#5 - E5 D5 | B4 - - D5 E5 - D5 - | E5 - A5 - F#5 E5 D5 E5 | D5 - - - - - . .'),
      sec('G A F#m Bm', 'B5 - A5 F#5 E5 - F#5 - | A5 - - F#5 E5 - D5 - | F#5 - A5 - B5 - A5 F#5 | E5 - F#5 - B4 - - .'),
    ] },
    houraiB: { bpm: 120, kind: 'taiko', pent: [2, 4, 7, 9, 11], sec: [
      sec('D G D A', 'D5 - F#5 A5 - F#5 E5 D5 | B5 - A5 - G5 - E5 - | F#5 - A5 D6 - A5 F#5 E5 | E5 - - - C#5 - E5 -'),
      sec('Bm G Em A', 'B5 - D6 - B5 A5 F#5 - | G5 - B5 - D6 - B5 - | E5 - G5 B5 - G5 E5 - | A5 - C#6 - E6 - - .'),
    ] },
    houraiBoss: { bpm: 148, kind: 'taikoBoss', pent: [2, 4, 7, 9, 11], sec: [
      sec('Bm G A F#', 'B5 - F#5 B5 D6 - C#6 B5 | D6 - B5 - G5 - B5 - | C#6 - A5 C#6 E6 - D6 C#6 | A#5 - C#6 - F#6 - E6 C#6'),
      sec('G A Bm F#', 'G5 - B5 - D6 - G6 - | F#6 - E6 C#6 A5 - C#6 - | D6 - C#6 B5 F#5 - B5 - | A#5 - F#5 - C#6 - A#5 -'),
    ] },
    // EX：短調のオルガンと太鼓（月下・カジノ・楽団のどれにも合うように）
    exB: { bpm: 132, kind: 'night', pent: [2, 5, 7, 9, 0], sec: [
      sec('Dm Bb Gm A', 'D5 - F5 A5 - G5 F5 E5 | F5 - D5 - Bb4 - D5 F5 | G5 - Bb5 D6 - C6 Bb5 G5 | A5 - C#6 - E6 - - .'),
      sec('Bb C Dm A', 'D6 - Bb5 - F5 - Bb5 - | E6 - C6 - G5 - C6 - | F6 - E6 D6 A5 - D6 - | C#6 - A5 - E5 - . .'),
    ] },
    exBoss: { bpm: 160, kind: 'boss', pent: [2, 5, 7, 9, 0], sec: [
      sec('Dm Bb C A', 'D5 A5 D6 - F6 - E6 D6 | D6 - Bb5 F5 Bb5 - D6 - | E6 - C6 G5 C6 - E6 - | C#6 - E6 - A6 - G6 E6'),
      sec('Gm Dm Bb A', 'G5 Bb5 D6 - G6 - F6 D6 | F6 - D6 - A5 - D6 F6 | D6 - F6 - Bb6 - A6 F6 | E6 - C#6 - A5 C#6 E6 -'),
    ] },
  };
  const BG = { want: null, name: null, T: null, step: 0, next: 0, timer: 0, bus: null, n: 0 };
  function initBus() {
    if (BG.bus) return;
    BG.bus = ctx.createGain();
    BG.bus.gain.value = 0.0001;
    BG.bus.connect(comp);
    BG.lp = ctx.createBiquadFilter(); BG.lp.type = 'lowpass'; BG.lp.frequency.value = 3200; BG.lp.connect(BG.bus);
    // やわらかいひびき（短いこだま）
    const d = ctx.createDelay(0.6), g = ctx.createGain();
    d.delayTime.value = 0.28; g.gain.value = 0.24;
    BG.lp.connect(d); d.connect(g); g.connect(BG.bus); g.connect(d);
  }
  function stepAt(t) {
    const T = BG.T, S = T.sec[(BG.n >> 2) % T.sec.length], bar = BG.n & 3, s = BG.step, o = BG.lp, b = BG.bus, e8 = 30 / T.bpm;   // s＝16分の番号
    const c = S.ch[bar], k = T.kind, e = s >> 1;
    const m = s % 2 === 0 ? S.mel[bar * 8 + e] : null;
    if (k === 'box' || k === 'koto') {
      if (s === 0) c.forEach((n) => osc(o, hz(n), t, e8 * 7.8, 'sine', 0.045, 0.3));
      if (s === 0 || s === 8) osc(o, hz(c[0] - 12), t, e8 * 3.4, 'sine', 0.16, 0.01);
      if (s % 2 === 0) { const n = [c[0], c[2], c[1] + 12, c[2], c[0] + 12, c[2], c[1] + 12, c[2]][e] + 12; if (k === 'box') bellN(o, hz(n), t, 0.6, 0.035); else if (e % 2 === 0 || e === 5) koto(o, hz(n - 12), t, 0.7, 0.06); }
      if (m) { const d = m.len * e8; if (k === 'box') bellN(o, hz(m.m), t, d + 0.5, 0.11); else { flute(o, hz(m.m), t, d * 0.96, 0.1); if (m.len > 1) koto(o, hz(m.m - 12), t, 0.6, 0.035); } }
      if (k === 'koto' && s === 0 && bar === 0) bellN(o, hz(c[0] + 36), t, 1.4, 0.03);
      return;
    }
    const boss = k === 'boss' || k === 'taikoBoss', wa = k === 'taiko' || k === 'taikoBoss';
    if (s === 0) c.forEach((n) => osc(o, hz(n + 12), t, e8 * 7.4, boss ? 'sawtooth' : 'triangle', boss ? 0.016 : 0.03, 0.05));
    if (s % 2 === 0) { const n = c[0] - 12 + (boss ? [0, 0, 12, 0, 7, 0, 12, 10][e] : [0, 0, 7, 0, 12, 0, 7, 0][e]); osc(o, hz(n), t, e8 * 0.9, boss ? 'sawtooth' : 'triangle', boss ? 0.075 : 0.14, 0.005); }
    if (boss || s % 2 === 0) { const a = [c[0], c[1], c[2], c[0] + 12][(boss ? s : e) % 4] + 12; if (wa) koto(o, hz(a), t, 0.28, 0.034); else bellN(o, hz(a + 12), t, 0.3, 0.022); }
    if (m) { const d = m.len * e8 * 0.95; if (wa) { flute(o, hz(m.m), t, d, 0.1); koto(o, hz(m.m - 12), t, d, 0.04); } else { osc(o, hz(m.m), t, d, boss ? 'sawtooth' : 'triangle', boss ? 0.045 : 0.09, 0.01); osc(o, hz(m.m) * 1.004, t, d, 'square', 0.022, 0.01); } }
    if (wa) {
      if ([0, 6, 8].includes(s) || (boss && (s === 3 || s === 11))) drum(b, t, 0.34, 105);
      if (s === 4 || s === 12) drum(b, t, 0.2, 190);
      if (boss && bar === 3 && s >= 12) drum(b, t, 0.16 + (s - 12) * 0.04, 150);
      if (s % 4 === 2) hat(b, t, 0.03);
    } else {
      if (s === 0 || s === 8 || (boss && (s === 6 || s === 14))) drum(b, t, 0.34, 135);
      if (s === 4 || s === 12) clap(b, t, 0.13);
      if (s % 2 === 0) hat(b, t, s % 4 === 2 ? 0.04 : 0.02);
    }
  }
  function sched() {
    if (!ctx || !BG.name || ctx.state !== 'running') return;
    if (BG.next < ctx.currentTime) BG.next = ctx.currentTime + 0.05;
    const s16 = 15 / BG.T.bpm;
    while (BG.next < ctx.currentTime + 0.32) { stepAt(BG.next); BG.next += s16; if (++BG.step > 15) { BG.step = 0; BG.n++; } }
  }
  function busTo(v, s) { const g = BG.bus.gain, n = ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(Math.max(0.0001, g.value), n); g.exponentialRampToValueAtTime(Math.max(0.0001, v), n + s); }
  function start(name) {
    if (!ctx || BG.name === name) return;
    initBus();
    BG.name = name; BG.T = TR[name]; BG.step = 0; BG.n = 0; BG.next = ctx.currentTime + 0.08;
    busTo(0.36, 0.4);
    if (!BG.timer) BG.timer = setInterval(sched, 60);
    sched();
  }
  function halt(s) { BG.name = null; clearInterval(BG.timer); BG.timer = 0; if (ctx && BG.bus) busTo(0.0001, s == null ? 0.4 : s); }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
  // ブラウザは、さわるまで音を出させない
  document.addEventListener('pointerdown', () => { if (!ctx) { if (bOn() || sOn()) ctxGet(); } else if (ctx.state === 'suspended') ctx.resume().catch(() => {}); if (bOn() && BG.want && !BG.name && ctx) start(BG.want); }, true);

  MB.BGM = {
    play(n) { BG.want = n; if (bOn() && ctx) start(n); },
    stop(s) { BG.want = null; halt(s); },
    toggle() { const s = MB.Save.get(); s.bgm = !s.bgm; MB.Save.write(); if (s.bgm) { ctxGet(); if (BG.want) start(BG.want); } else { const w = BG.want; halt(0.2); BG.want = w; } return s.bgm; },
    on: bOn,
  };

  // ── 効果音 ──
  let lastT = {}, rise = 0;
  const gate = (k, ms) => { const n = performance.now(); if (n - (lastT[k] || 0) < ms) return false; lastT[k] = n; return true; };
  const run = (f) => { if (!sOn() || !ctxGet() || ctx.state !== 'running') return; f(ctx.currentTime + 0.002, master); };
  function scale(i) {
    const p = (BG.T || TR.garden).pent.slice().sort((a, b) => a - b), n = Math.min(i, 14);
    return hz(72 + p[n % 5] + 12 * Math.floor(n / 5));
  }
  MB.Sound = {
    tap() { run((t, o) => osc(o, 880, t, 0.07, 'triangle', 0.16)); },
    ok() { run((t, o) => { bellN(o, 784, t, 0.2, 0.2); bellN(o, 1175, t + 0.07, 0.3, 0.2); }); },
    back() { run((t, o) => osc(o, 520, t, 0.1, 'triangle', 0.16, 0.004, 0.7)); },
    ng() { run((t, o) => osc(o, 200, t, 0.16, 'square', 0.08, 0.004, 0.8)); },
    pull() { if (gate('pull', 60)) run((t, o) => osc(o, 420, t, 0.05, 'sine', 0.1, 0.004, 1.3)); },
    launch(fb) { rise = 0; run((t, o) => { noise(o, t, 0.3, 0.28, 'bandpass', 600, 3800, 1.2); osc(o, 220, t, 0.24, 'triangle', 0.3, 0.004, 3); if (fb) { drum(o, t, 0.8, 90); noise(o, t, 0.7, 0.24, 'highpass', 900, 6000); } }); },
    hit(kind, weak) { if (!gate('hit', 34)) return; run((t, o) => { const f = scale(rise++); if (kind === 'direct') { drum(o, t, weak ? 0.75 : 0.5, weak ? 200 : 160); bellN(o, f, t, 0.24, weak ? 0.26 : 0.18); if (weak) noise(o, t, 0.14, 0.24, 'highpass', 3000); } else { bellN(o, f, t, 0.18, 0.11); noise(o, t, 0.06, 0.1, 'bandpass', 2200); } }); },
    wall() { if (gate('wall', 50)) run((t, o) => osc(o, 300, t, 0.07, 'triangle', 0.2, 0.003, 0.7)); },
    link() { if (gate('link', 40)) run((t, o) => { const b = scale(5); [1, 1.25, 1.5].forEach((m, i) => bellN(o, b * m, t + i * 0.03, 0.35, 0.13)); }); },
    heal() { if (gate('heal', 120)) run((t, o) => [659, 784, 988].forEach((f, i) => osc(o, f, t + i * 0.06, 0.28, 'sine', 0.13, 0.02))); },
    barrier() { if (gate('bar', 120)) run((t, o) => { osc(o, 520, t, 0.35, 'sine', 0.16, 0.03, 1.8); noise(o, t, 0.3, 0.05, 'highpass', 5000); }); },
    hurt(big) { if (gate('hurt', 60)) run((t, o) => { drum(o, t, big ? 0.9 : 0.6, 110); noise(o, t, big ? 0.4 : 0.2, big ? 0.4 : 0.26, 'lowpass', 1400, 300); }); },
    beam() { if (gate('beam', 60)) run((t, o) => { osc(o, 1400, t, 0.26, 'sawtooth', 0.1, 0.004, 0.35); noise(o, t, 0.22, 0.16, 'bandpass', 3000, 900); }); },
    ko(boss) { run((t, o) => { noise(o, t, boss ? 1.3 : 0.35, boss ? 0.5 : 0.28, 'lowpass', 3200, 200); drum(o, t, boss ? 1 : 0.6, boss ? 80 : 140); if (boss) { drum(o, t + 0.18, 0.8, 70); drum(o, t + 0.4, 0.8, 60); } else bellN(o, 1318, t + 0.04, 0.4, 0.14); }); },
    cut() { run((t, o) => { noise(o, t, 0.6, 0.22, 'bandpass', 400, 5000, 1.4); [392, 523, 659, 784].forEach((f, i) => osc(o, f, t + i * 0.06, 0.6, 'sawtooth', 0.06, 0.01)); }); },
    ready() { if (gate('rdy', 200)) run((t, o) => [784, 1047, 1319].forEach((f, i) => bellN(o, f, t + i * 0.07, 0.3, 0.15))); },
    warp() { run((t, o) => osc(o, 300, t, 0.3, 'sine', 0.24, 0.01, 4)); },
    mine() { run((t, o) => { drum(o, t, 1, 90); noise(o, t, 0.45, 0.45, 'lowpass', 2600, 200); }); },
    pick() { run((t, o) => bellN(o, 1568, t, 0.16, 0.18)); },
    wave(boss) { run((t, o) => { if (boss) { [0, 0.28, 0.56].forEach((d) => { osc(o, 110, t + d, 0.24, 'sawtooth', 0.2); osc(o, 116.5, t + d, 0.24, 'sawtooth', 0.16); }); } else [523, 784].forEach((f, i) => bellN(o, f, t + i * 0.09, 0.35, 0.16)); }); },
    win() { MB.BGM.stop(0.15); run((t, o) => { [['G4', 0], ['C5', 0.13], ['E5', 0.26], ['G5', 0.39], ['E5', 0.72], ['G5', 0.85], ['C6', 1]].forEach(([n, d]) => { bellN(o, hz(midi(n)), t + d, d === 1 ? 1.4 : 0.4, 0.26); osc(o, hz(midi(n) - 12), t + d, d === 1 ? 1.2 : 0.25, 'sawtooth', 0.05, 0.01); }); drum(o, t, 0.6, 120); drum(o, t + 0.39, 0.6, 120); drum(o, t + 1, 0.9, 90); noise(o, t + 1, 1.2, 0.16, 'highpass', 4500); }); },
    lose() { MB.BGM.stop(0.3); run((t, o) => [['E5', 0], ['D5', 0.4], ['C5', 0.8], ['A4', 1.2]].forEach(([n, d]) => { osc(o, hz(midi(n)), t + d, d === 1.2 ? 1.4 : 0.45, 'triangle', 0.2, 0.02); osc(o, hz(midi(n) - 12), t + d, 0.6, 'sine', 0.14, 0.03); })); },
    star(i) { run((t, o) => { bellN(o, [784, 988, 1319][i] || 1319, t, 0.7, 0.3); }); },
    toggle() { const s = MB.Save.get(); s.snd = !s.snd; MB.Save.write(); return s.snd; },
  };
})(window.MB);
