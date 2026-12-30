// MagiBurst II — 効果音と BGM（WebAudio で作る・音のファイルなし・曲はすべてこのゲームのオリジナル）
// ・★ 2026-12-21 BGM はオーケストラ風（弦・金管・ホルン・木管・ハープ・合唱・ティンパニ。蓬莱は琴・尺八風の笛・大太鼓も）。1曲ずつ裏で組み立てて、くり返す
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
  const sOn = () => MB.Save.get().snd, bSet = () => MB.Save.get().bgm, bOn = () => bSet() && !X2.bgm.hush;   // ★ 2026-12-30 MagiMusic の曲が鳴っているあいだは、BGM だけ鳴らさない（bSet＝このゲームの設定）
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
  const drum = (out, t, vol, f) => { osc(out, f || 130, t, 0.24, 'sine', vol, 0.003, 0.34); noise(out, t, 0.03, vol * 0.35, 'lowpass', 900); };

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
    // ★ 2026-12-21 ご提案「ホームの BGM は、もっとテンポ早めの緊張感ある感じ」：タイトル・世界えらび・キャラ・マルチの部屋（ハ短調・きざむ弦と、時計のような音）
    home: { bpm: 144, kind: 'chase', pent: [0, 3, 5, 7, 10], sec: [
      sec('Cm Ab Fm G', 'C5 - G5 - - F#5 G5 - | Ab5 - G5 Eb5 - C5 - . | F5 - Ab5 - - G5 Ab5 C6 | B5 - Ab5 G5 - D5 F5 -'),
      sec('Ab Bb Cm G', 'Eb5 - Ab5 - C6 - Bb5 Ab5 | F5 - Bb5 - D6 - C6 Bb5 | Eb6 - D6 C6 - G5 C6 - | D6 - B5 - G5 - . .'),
      sec('Fm Cm Db G', 'C6 C6 - Ab5 F5 - Ab5 C6 | Eb6 - C6 - G5 - Eb5 G5 | F6 - Eb6 Db6 - Ab5 Db6 - | D6 - B5 G5 B5 - D6 F6'),
    ] },
    // 庭園のステージえらび・編成：ゆれるオルゴール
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
    // ★ 2026-12-21 天界の審判：合唱とホルン（イ短調）
    judgeB: { bpm: 138, kind: 'holy', pent: [9, 0, 2, 4, 7], sec: [
      sec('Am F G Em', 'A5 - E5 A5 C6 - B5 A5 | A5 - F5 - C6 - A5 - | B5 - G5 D5 G5 - B5 - | G5 - E5 - B4 - E5 -'),
      sec('F G C E', 'C6 - A5 F5 A5 - C6 - | D6 - B5 G5 B5 - D6 - | E6 - D6 C6 G5 - C6 - | B5 - G#5 - E5 - . .'),
    ] },
    judgeBoss: { bpm: 156, kind: 'holyBoss', pent: [9, 0, 2, 4, 7], sec: [
      sec('Am F Dm E', 'A5 A5 - C6 E6 - A6 - | G6 - F6 E6 C6 - A5 - | F6 - D6 A5 D6 - F6 - | E6 - G#5 B5 E6 - D6 B5'),
      sec('F G Em Am', 'F6 - C6 F6 A6 - G6 F6 | G6 - D6 B5 D6 - G6 - | G6 - E6 B5 E6 - G6 F#6 | E6 - C6 - A5 - . .'),
    ] },
    // ★ 2026-12-26 紅蓮の祭壇（和太鼓と笛・上へ燃えあがる歌）と 深海の竜宮（ハープと合唱・下へしずむ歌）：対になる2組
    guren: { bpm: 86, kind: 'koto', pent: [7, 10, 0, 2, 5], sec: [
      sec('Gm Eb F D', 'D5 - G5 - Bb5 - A5 G5 | G5 - - Eb5 Bb4 - Eb5 - | F5 - A5 - C6 - A5 F5 | F#5 - - - D5 - . .'),
      sec('Cm Gm Eb D', 'Eb5 - G5 C6 - - Bb5 G5 | D5 - - G5 Bb5 - G5 - | Bb5 - G5 - Eb5 - G5 - | A5 - - F#5 D5 - - .'),
    ] },
    gurenB: { bpm: 132, kind: 'taiko', pent: [7, 10, 0, 2, 5], sec: [
      sec('Gm Eb Cm D', 'D5 - G5 - Bb5 A5 G5 - | G5 - Bb5 - Eb6 D6 Bb5 - | C6 - Eb6 D6 C6 - G5 - | A5 - - F#5 D5 - . .'),
      sec('Eb F Gm D', 'Bb5 - G5 Bb5 Eb6 - D6 C6 | A5 - C6 - F6 - Eb6 C6 | D6 - Bb5 G5 D6 - G6 - | F#6 - D6 A5 F#5 - A5 -'),
    ] },
    gurenBoss: { bpm: 162, kind: 'taikoBoss', pent: [7, 10, 0, 2, 5], sec: [
      sec('Gm Cm Eb D', 'G5 G5 - Bb5 D6 - C6 Bb5 | C6 - Eb6 C6 G5 - C6 D6 | Eb6 - D6 Bb5 G5 - Bb5 Eb6 | D6 - F#6 - A6 - F#6 D6'),
      sec('Eb F Gm D', 'G6 - Eb6 Bb5 Eb6 - G6 - | A6 - F6 C6 F6 - A6 - | Bb6 - A6 G6 D6 - G6 - | F#6 - D6 - A5 - . .'),
      sec('Cm Gm Ab D', 'Eb6 - D6 C6 G5 - C6 Eb6 | D6 - Bb5 G5 D5 - G5 Bb5 | C6 - Ab5 C6 Eb6 - Ab6 - | F#6 - Eb6 D6 A5 - D6 -'),
    ] },
    ryugu: { bpm: 82, kind: 'box', pent: [2, 4, 6, 9, 11], sec: [
      sec('Bm G D A', 'F#6 - B5 - G5 - A5 B5 | B5 - - D6 G5 - D5 - | A5 - F#5 - D5 - F#5 A5 | C#5 - - - E5 - . .'),
      sec('G A Bm F#m', 'D6 - B5 G5 - - A5 B5 | C#6 - - A5 E5 - A5 - | B5 - - F#5 D5 - F#5 - | C#5 - - - - - . .'),
    ] },
    ryuguB: { bpm: 122, kind: 'holy', pent: [2, 4, 6, 9, 11], sec: [
      sec('Bm G D A', 'F#6 - D6 - B5 C#6 D6 - | D6 - B5 - G5 A5 B5 - | A5 - F#5 G5 A5 - D6 - | C#6 - - E6 A5 - . .'),
      sec('G A Bm F#m', 'B5 - D6 B5 G5 - A5 B5 | C#6 - A5 - E5 - F#5 A5 | B5 - D6 F#6 D6 - B5 - | C#6 - A5 F#5 C#5 - F#5 -'),
    ] },
    ryuguBoss: { bpm: 154, kind: 'holyBoss', pent: [2, 4, 6, 9, 11], sec: [
      sec('Bm G Em F#', 'B5 B5 - D6 F#6 - E6 D6 | D6 - B5 G5 B5 - D6 G6 | G6 - E6 B5 E6 - G6 - | F#6 - C#6 A#5 C#6 - F#6 -'),
      sec('G A D F#', 'D6 - G6 - F#6 E6 D6 B5 | E6 - C#6 A5 C#6 - E6 - | F#6 - D6 A5 D6 - F#6 A6 | A#6 - F#6 - C#6 - . .'),
      sec('Em Bm G F#', 'G6 - F#6 E6 B5 - E6 G6 | F#6 - D6 B5 F#5 - B5 D6 | B5 - G5 B5 D6 - G6 - | F#6 - E6 C#6 A#5 - F#5 -'),
    ] },
  };

  // ── オーケストラ ──（★ 2026-12-21 ご提案「BGM をオーケストラ風に」。はじめに裏で1曲ぶんを組み立てて〔OfflineAudioContext〕、つなぎ目なくくり返す＝戦いのあいだは、音をならすだけで軽い）
  // 1曲＝8小節 × 2〜3回。回ごとに楽器のくみあわせを変える（数字＝大きさ）
  const ARR = {
    chase: [{ ost16: 0.9, bass8: 0.9, tick: 1, violin: 0.9, timp: 0.6, crash: 0.6 }, { ost16: 1, bass8: 1, tick: 0.8, brass: 0.8, choir: 0.7, taiko: 0.7, snare: 0.5, crash: 0.9 }],
    box: [{ harp: 1, pad: 0.7, flute: 1, bass: 0.6 }, { harp: 1, pad: 1, violin: 1, flute: 0.4, horn: 0.6, bass: 1, glock: 0.7 }],
    koto: [{ koto: 1, pad: 0.7, shaku: 1, bass: 0.6 }, { koto: 0.8, harp: 0.5, pad: 1, shaku: 0.6, violin: 0.9, horn: 0.5, bass: 1, glock: 0.5 }],
    night: [{ ost8: 1, bass8: 1, violin: 1, pad: 0.5, timp: 0.7, crash: 1 }, { ost8: 1, bass8: 1, brass: 1, violin: 0.6, choir: 0.6, timp: 1, snare: 0.7, crash: 1 }, { pizz: 1, harp: 0.7, choir: 0.9, horn: 1, flute: 0.8, bass: 1, timp: 0.4 }],
    boss: [{ ost16: 1, bass8: 1, brass: 1, timp: 1, snare: 0.8, crash: 1 }, { ost16: 1, bass8: 1, brass: 0.9, violin: 0.9, choir: 1, timp: 1, snare: 1, crash: 1 }, { ost8: 1, bass8: 0.8, choir: 1.1, horn: 1, violin: 0.7, timp: 0.8, crash: 1 }],
    taiko: [{ ost8: 0.8, bass8: 0.9, shaku: 1, koto: 1, taiko: 0.9, crash: 0.7 }, { ost8: 1, bass8: 1, brass: 0.8, violin: 0.9, koto: 0.6, taiko: 1, choir: 0.4, crash: 1 }, { koto: 1, shaku: 1, pad: 0.8, bass: 1, taiko: 0.5, choir: 0.5 }],
    taikoBoss: [{ ost16: 1, bass8: 1, brass: 0.9, shaku: 0.6, taiko: 1, crash: 1 }, { ost16: 1, bass8: 1, brass: 0.9, violin: 1, choir: 0.9, taiko: 1, timp: 0.7, crash: 1 }, { ost8: 1, koto: 1, shaku: 1, choir: 0.9, horn: 0.8, taiko: 0.9, bass8: 0.8 }],
    holy: [{ harp: 0.8, choir: 0.8, ost8: 1, violin: 1, bass8: 0.9, timp: 0.6, glock: 0.5, crash: 1 }, { ost8: 1, brass: 1, choir: 1, violin: 0.7, bass8: 1, timp: 1, snare: 0.6, crash: 1 }, { choir: 1.2, harp: 1, horn: 0.9, flute: 0.9, bass: 1, glock: 0.6 }],
    holyBoss: [{ ost16: 1, bass8: 1, brass: 1, choir: 0.7, timp: 1, snare: 0.8, crash: 1 }, { ost16: 1, bass8: 1, brass: 0.9, violin: 1, choir: 1.1, glock: 0.6, timp: 1, snare: 1, crash: 1 }, { ost8: 1, bass8: 0.8, harp: 0.8, choir: 1.3, horn: 1, violin: 0.6, timp: 0.8, crash: 1 }],
  };
  const TAIL = 2.6, LOUD = 0.12;
  let SH = null;   // ホールのひびきと、ざらざらの音（みんなで使う）
  /** 1曲のうちの4小節（pi 回目の si 番目）を組み立てる → AudioBuffer（うしろに、ひびきの TAIL 秒つき）。分けるのは、音の部品が少ないほど速いから */
  function part(name, pi, si, only) {
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, T = TR[name], pass = ARR[T.kind], s16 = 15 / T.bpm, bar = s16 * 16, L = bar * 4;
    let sr = 32000, c;
    try { c = new Off(2, Math.ceil((L + TAIL) * sr), sr); } catch (e) { sr = 44100; c = new Off(2, Math.ceil((L + TAIL) * sr), sr); }
    // 出口とホールのひびき
    const out = c.createGain(), wet = c.createConvolver(), wg = c.createGain();
    if (!SH || SH.sr !== sr) {
      const ir = c.createBuffer(2, Math.round(sr * 2.3), sr), nz = c.createBuffer(1, sr * 2, sr);
      for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < d.length; i++) { const p = i / d.length; lp += ((Math.random() * 2 - 1) - lp) * (0.75 - 0.6 * p); d[i] = lp * Math.pow(1 - p, 3.2) * (i < sr * 0.012 ? 0.2 : 1); } }
      const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      SH = { sr, ir, nz };
    }
    const nz = SH.nz;
    wet.buffer = SH.ir; wg.gain.value = 0.42; wet.connect(wg); wg.connect(out); out.connect(c.destination);
    const wave = (h) => c.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
    const W = {
      str: wave(Array.from({ length: 18 }, (_, i) => (1 / (i + 1)) * (i > 9 ? 0.45 : 1) * (i === 1 || i === 4 ? 1.25 : 1))),
      brs: wave([0.7, 1, 0.92, 0.75, 0.6, 0.42, 0.3, 0.2, 0.13, 0.08, 0.05]), hrn: wave([1, 0.62, 0.34, 0.17, 0.08, 0.04]),
      flt: wave([1, 0.22, 0.09, 0.03]), voc: wave([1, 0.7, 0.55, 0.45, 0.36, 0.28, 0.2, 0.15, 0.1, 0.08]), hrp: wave([1, 0.5, 0.22, 0.12, 0.05]), kto: wave([0.8, 1, 0.6, 0.5, 0.35, 0.22, 0.15, 0.1]),
    };
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.3; vg.gain.value = 7; vib.connect(vg); vib.start();
    /** 楽器の席（大きさ・左右・ひびき・高い音のまるさ） */
    const seat = (key, vol, pan, send, lpf, more) => {
      const g = c.createGain(), f = c.createBiquadFilter(), s = c.createGain(); g.gain.value = only && only !== key ? 0 : vol; f.type = 'lowpass'; f.frequency.value = lpf; f.Q.value = 0.4; g.connect(f);
      let o = f; if (more) o = more(f); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; o.connect(p); o = p; }
      o.connect(out); s.gain.value = send; o.connect(s); s.connect(wet); return g;
    };
    const form = (f) => { const m = c.createGain(); [[640, 3.2, 1], [1080, 5, 0.75], [2650, 6, 0.3]].forEach(([q, w, v]) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = w; g.gain.value = v * 2.2; f.connect(b); b.connect(g); g.connect(m); }); return m; };
    const S = {
      pad: seat('pad', 0.5, -0.15, 0.7, 2100), ost: seat('ost', 0.62, -0.3, 0.32, 3300), bass: seat('bass', 0.95, 0.28, 0.25, 900), violin: seat('violin', 0.95, -0.34, 0.6, 3900), brass: seat('brass', 1.95, 0.3, 0.55, 3100), horn: seat('horn', 0.95, 0.18, 0.75, 1700),
      flute: seat('flute', 0.85, 0.06, 0.65, 6000), choir: seat('choir', 1, 0, 0.9, 4200, form), harp: seat('harp', 1.25, 0.36, 0.55, 5200), glock: seat('glock', 0.5, -0.1, 0.7, 9000), koto: seat('koto', 1.35, -0.24, 0.4, 5600), perc: seat('perc', 0.84, 0.04, 0.34, 9000),
    };
    /** 音（いくつかの高さを、1つの強さの線で）。at＝立ち上がり・re＝消えぎわ */
    const tone = (to, w, ms, t, dur, v, at, re, det, vb) => {
      const g = c.createGain(), e = Math.max(t + at + 0.01, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.linearRampToValueAtTime(v * 0.82, e); g.gain.linearRampToValueAtTime(0, e + re); g.connect(to);
      ms.forEach((m) => (det || [0]).forEach((d) => { const o = c.createOscillator(); o.setPeriodicWave(w); o.frequency.value = hz(m); o.detune.value = d; if (vb) vg.connect(o.detune); o.connect(g); o.start(t); o.stop(e + re + 0.02); }));
    };
    const pluck = (to, w, m, t, dur, v) => { const g = c.createGain(), o = c.createOscillator(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); o.setPeriodicWave(w); o.frequency.value = hz(m); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.02); };
    const nse = (t, dur, v, type, f1, f2, at) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = nz; s.loop = true; f.type = type; f.frequency.setValueAtTime(f1, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (at || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(S.perc); s.start(t, (t * 7.31) % 1.5); s.stop(t + dur + 0.02); };
    const skin = (m, t, dur, v, drop) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(hz(m) * drop, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); o.connect(g); g.connect(S.perc); o.start(t); o.stop(t + dur + 0.02); nse(t, 0.05, v * 0.3, 'lowpass', 1200); };
    const timp = (m, t, v) => skin(m, t, 0.95, v, 1.12), taiko = (t, v, m) => skin(m || 33, t, 0.62, v, 1.7), snr = (t, v) => { nse(t, 0.13, v, 'bandpass', 2300, 1500); nse(t, 0.05, v * 0.6, 'highpass', 5000); };
    const low = (r) => (r >= 53 ? r - 12 : r);   // ティンパニとコントラバスの高さ
    const P = pass[pi], Q = T.sec[si];
    Q.ch.forEach((ch, b) => {
      const t0 = b * bar, [r, th, fi] = ch, at = (s) => t0 + s * s16, last = b === 3, acc = (s) => (s % 8 === 0 ? 1 : s % 4 === 0 ? 0.85 : 0.68), B = low(r) - 12;
      if (P.pad) tone(S.pad, W.str, [r, fi, th + 12, r + 12], t0, bar * 0.96, 0.055 * P.pad, 0.22, 0.4, [-7, 6], true);
      if (P.bass) { tone(S.bass, W.str, [B, B + 12], t0, bar * 0.48, 0.13 * P.bass, 0.06, 0.2, [-4, 4]); tone(S.bass, W.str, [last ? B + 7 : B], at(8), bar * 0.46, 0.12 * P.bass, 0.06, 0.25, [-4, 4]); }
      if (P.bass8) [0, 0, 12, 0, 7, 0, 12, 7].forEach((d, i) => tone(S.bass, W.str, [B + d], at(i * 2), s16 * 1.25, (i % 4 ? 0.13 : 0.19) * P.bass8, 0.012, 0.07, [-5, 5]));
      if (P.ost8) [r, fi, th + 12, fi, r + 12, fi, th + 12, fi].forEach((n, i) => tone(S.ost, W.str, [n, n + 12], at(i * 2), s16 * 0.95, 0.075 * P.ost8 * acc(i * 2), 0.012, 0.08, [-6, 6]));
      if (P.ost16) for (let i = 0; i < 16; i++) { const n = [r, r, fi, r, th + 12, r, fi, r, r + 12, r, fi, r, th + 12, fi, r + 12, fi][i]; tone(S.ost, W.str, i % 4 ? [n + 12] : [n, n + 12], at(i), s16 * 0.55, 0.085 * P.ost16 * acc(i), 0.008, 0.06, [-6, 6]); }
      if (P.pizz) [r, fi, th + 12, fi, r + 12, fi, th + 12, fi].forEach((n, i) => pluck(S.ost, W.hrp, n, at(i * 2), 0.3, 0.24 * P.pizz * acc(i * 2)));
      if (P.choir) tone(S.choir, W.voc, [r, th, fi, r + 12, th + 12], t0, bar * 0.95, 0.05 * P.choir, 0.16, 0.45, [-9, 0, 8], true);
      if (P.harp) { const a = [r, fi, r + 12, th + 12, fi + 12, th + 12, r + 12, fi]; for (let i = 0; i < 8; i++) pluck(S.harp, W.hrp, a[i] + (T.kind === 'box' ? 12 : 0), at(i * 2), 1.3, 0.15 * P.harp * (i ? 0.8 : 1)); if (last && si) for (let i = 0; i < 9; i++) pluck(S.harp, W.hrp, [r, th, fi][i % 3] + 12 + 12 * ((i / 3) | 0), at(12) + i * s16 * 0.42, 1.2, 0.09 * P.harp); }
      if (P.koto) [[0, r + 12], [3, fi + 12], [6, th + 12], [8, r + 24], [11, fi + 12], [14, th + 12]].forEach(([s, n]) => pluck(S.koto, W.kto, n, at(s), 0.9, 0.15 * P.koto * (s ? 0.8 : 1)));
      if (P.horn) { tone(S.horn, W.hrn, [fi, r + 12], t0, bar * 0.47, 0.1 * P.horn, 0.09, 0.2, [-3, 4]); tone(S.horn, W.hrn, [last ? fi : th + 12, r + 12], at(8), bar * 0.45, 0.1 * P.horn, 0.09, 0.25, [-3, 4]); }
      if (P.timp) { timp(B + 12, t0, 0.5 * P.timp); timp(B + 12, at(8), 0.34 * P.timp); timp(B + 7, at(14), 0.26 * P.timp); if (last) for (let i = 0; i < 6; i++) timp(B + 12, at(10) + i * s16, (0.14 + i * 0.05) * P.timp); }
      if (P.taiko) { [[0, 0.62, 31], [3, 0.26, 38], [6, 0.4, 33], [8, 0.52, 31], [11, 0.26, 38], [14, 0.34, 36]].forEach(([s, v, m]) => taiko(at(s), v * P.taiko, m)); if (last) for (let i = 0; i < 4; i++) taiko(at(12 + i), (0.26 + i * 0.09) * P.taiko, 38); }
      if (P.snare) { [4, 12].forEach((s) => snr(at(s), 0.2 * P.snare)); [2, 7, 10, 15].forEach((s) => snr(at(s), 0.07 * P.snare)); if (last) for (let i = 0; i < 8; i++) snr(at(12) + (i * s16) / 2, (0.05 + i * 0.018) * P.snare); }
      if (P.tick) for (let i = 0; i < 16; i++) { const v = [0.13, 0.03, 0.07, 0.03, 0.1, 0.03, 0.07, 0.05][i % 8] * P.tick; nse(at(i), 0.028, v, 'highpass', i % 4 ? 8200 : 6400); if (i % 4 === 0) pluck(S.perc, W.flt, i % 8 ? 91 : 96, at(i), 0.05, 0.05 * P.tick); }   // 時計のように、きざむ
      if (P.crash && b === 0) nse(t0, si ? 1.5 : 2.4, 0.15 * P.crash * (si ? 0.7 : 1), 'highpass', 4200);
      if (P.crash && last && si) nse(at(8), bar * 0.5, 0.09 * P.crash, 'highpass', 5200, 3600, bar * 0.48);   // 次の回へ、シンバルがふくらむ
      // 歌（8分音符ごと）
      for (let i = 0; i < 8; i++) {
        const m = Q.mel[b * 8 + i]; if (!m) continue;
        const t = at(i * 2), d = m.len * s16 * 2 * 0.94, a = m.len > 1 ? 0.05 : 0.018, v = i === 0 ? 1 : i % 2 ? 0.84 : 0.93;
        if (P.violin) tone(S.violin, W.str, [m.m, m.m - 12], t, d, 0.092 * P.violin * v, a + 0.02, 0.13, [-8, 0, 7], true);
        if (P.brass) { tone(S.brass, W.brs, [m.m - 12, m.m - 24], t, d, 0.085 * P.brass * v, a, 0.1, [-4, 5]); if (m.len > 1) tone(S.brass, W.brs, [ch.reduce((p, q) => { const n = q + 12; return n < m.m - 13 && n > p ? n : p; }, r)], t, d, 0.055 * P.brass, a, 0.1, [0]); }
        if (P.flute) { tone(S.flute, W.flt, [m.m], t, d, 0.17 * P.flute * v, a, 0.12, [0], m.len > 1); tone(S.flute, W.flt, [m.m + 12], t, d, 0.02 * P.flute, a, 0.1); }
        if (P.shaku) { tone(S.flute, W.flt, [m.m], t, d, 0.18 * P.shaku * v, a, 0.14, [-3, 3], m.len > 1); tone(S.flute, W.hrn, [m.m - 12], t, d, 0.04 * P.shaku, a, 0.1); }
        if (P.glock) { pluck(S.glock, W.flt, m.m + 12, t, 1.1, 0.3 * P.glock); }
      }
    });
    return new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); try { const p = c.startRendering(); if (p && p.catch) p.catch(no); } catch (e) { no(e); } });
  }
  /** 1曲ぶん → { b: AudioBuffer, g: 大きさ, … }（2つずつ並べて組み立てて、ひびきを重ねてつなぐ） */
  async function render(name, only) {
    const T = TR[name], np = ARR[T.kind].length, ns = T.sec.length, one = (60 / T.bpm) * 16, L = one * np * ns, jobs = [];
    for (let k = 0; k < np * ns; k++) jobs.push(k);
    let q = null, n = 0, sr = 0;
    const put = (k, r) => {
      if (!q) { sr = r.sampleRate; n = Math.round(L * sr); q = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }); }
      const o = Math.round(k * one * sr);
      for (let h = 0; h < 2; h++) { const s = r.getChannelData(h), d = q.getChannelData(h); for (let i = 0, j = o % n; i < s.length; i++) { d[j] += s[i]; if (++j >= n) j = 0; } }   // 最後のひびきは、曲の頭へ重ねる＝つなぎ目がない
    };
    const run1 = async () => { while (jobs.length) { const k = jobs.shift(); put(k, await part(name, Math.floor(k / ns), k % ns, only)); } };
    await Promise.all([run1(), run1()]);
    {
      let sq = 0, pk = 0, cnt = 0;
      for (let k = 0; k < 2; k++) { const d = q.getChannelData(k); for (let i = 0; i < n; i += 5) { sq += d[i] * d[i]; cnt++; const a = Math.abs(d[i]); if (a > pk) pk = a; } }
      const rms = Math.sqrt(sq / cnt) || 1;
      return { b: q, g: Math.min(LOUD / rms, 0.95 / pk), rms, pk, L };
    }
  }
  // 組み立ては1曲ずつ・3曲ぶんまで持っておく
  const BUF = new Map();
  let chain = Promise.resolve();
  function get(name) {
    const h = BUF.get(name);
    if (h) { BUF.delete(name); BUF.set(name, h); return h; }
    const p = chain.then(() => render(name)).catch((e) => { BUF.delete(name); console.warn('BGM', e); return null; });
    chain = p; BUF.set(name, p);
    while (BUF.size > 3) BUF.delete(BUF.keys().next().value);
    return p;
  }
  const BG = { want: null, name: null, T: null, src: null, g: null };
  const fade = (g, v, s) => { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(v, n + s); };
  function halt(s) { BG.name = null; if (!ctx || !BG.src) return; const { src, g } = BG, d = s == null ? 0.5 : s; BG.src = BG.g = null; fade(g, 0, Math.max(0.03, d)); try { src.stop(ctx.currentTime + d + 0.06); } catch (e) { /* 止まっている */ } }
  function start(name) {
    if (!ctx || BG.name === name || !TR[name]) return;
    const cut = BG.src; BG.name = name; BG.T = TR[name];
    get(name).then((r) => {
      if (!r || BG.name !== name || !bOn() || BG.src !== cut) return;
      if (cut) { halt(0.6); BG.name = name; }
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = r.b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(comp); s.start();
      BG.src = s; BG.g = g; fade(g, r.g * 0.32, cut ? 0.5 : 0.25);
      if (TR[name + 'oss']) get(name + 'oss');   // 戦いの曲（…B）が鳴ったら、ボスの曲（…Boss）を先に作っておく
    });
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
  // ブラウザは、さわるまで音を出させない
  document.addEventListener('pointerdown', () => { if (!ctx) { if (bOn() || sOn()) ctxGet(); } else if (ctx.state === 'suspended') ctx.resume().catch(() => {}); if (bOn() && BG.want && !BG.name && ctx) start(BG.want); }, true);

  MB.BGM = {
    play(n) { BG.want = n; if (bOn() && ctx) start(n); else if (bOn()) get(n); },
    /** 先に作っておく（編成の画面から） */
    prep(n) { if (bOn() && TR[n]) get(n); },
    stop(s) { BG.want = null; halt(s); },
    toggle() { const s = MB.Save.get(); s.bgm = !s.bgm; MB.Save.write(); if (s.bgm) { ctxGet(); if (BG.want && bOn()) start(BG.want); } else { const w = BG.want; halt(0.2); BG.want = w; } return s.bgm; },
    on: bSet,
    _render: render, _names: Object.keys(TR),
  };

  X2.bgm.on((h) => { if (h) { const w = BG.want; halt(0.8); BG.want = w; } else if (bOn() && BG.want && ctx) start(BG.want); });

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
    blaze() { run((t, o) => { drum(o, t, 1, 72); drum(o, t + 0.16, 0.7, 60); noise(o, t, 1.1, 0.5, 'bandpass', 260, 2600, 0.7); noise(o, t + 0.1, 0.9, 0.22, 'highpass', 2600, 7000); }); },
    flood() { run((t, o) => { drum(o, t, 0.8, 58); noise(o, t, 1.4, 0.6, 'lowpass', 300, 2400, 0.6); noise(o, t + 0.45, 0.9, 0.2, 'highpass', 5200, 2600); [523, 392, 294].forEach((f, i) => osc(o, f, t + i * 0.12, 0.5, 'sine', 0.09, 0.03, 0.7)); }); },
    pick() { run((t, o) => bellN(o, 1568, t, 0.16, 0.18)); },
    wave(boss) { run((t, o) => { if (boss) { [0, 0.28, 0.56].forEach((d) => { osc(o, 110, t + d, 0.24, 'sawtooth', 0.2); osc(o, 116.5, t + d, 0.24, 'sawtooth', 0.16); }); } else [523, 784].forEach((f, i) => bellN(o, f, t + i * 0.09, 0.35, 0.16)); }); },
    win() { MB.BGM.stop(0.15); run((t, o) => { [['G4', 0], ['C5', 0.13], ['E5', 0.26], ['G5', 0.39], ['E5', 0.72], ['G5', 0.85], ['C6', 1]].forEach(([n, d]) => { bellN(o, hz(midi(n)), t + d, d === 1 ? 1.4 : 0.4, 0.26); osc(o, hz(midi(n) - 12), t + d, d === 1 ? 1.2 : 0.25, 'sawtooth', 0.05, 0.01); }); drum(o, t, 0.6, 120); drum(o, t + 0.39, 0.6, 120); drum(o, t + 1, 0.9, 90); noise(o, t + 1, 1.2, 0.16, 'highpass', 4500); }); },
    lose() { MB.BGM.stop(0.3); run((t, o) => [['E5', 0], ['D5', 0.4], ['C5', 0.8], ['A4', 1.2]].forEach(([n, d]) => { osc(o, hz(midi(n)), t + d, d === 1.2 ? 1.4 : 0.45, 'triangle', 0.2, 0.02); osc(o, hz(midi(n) - 12), t + d, 0.6, 'sine', 0.14, 0.03); })); },
    star(i) { run((t, o) => { bellN(o, [784, 988, 1319][i] || 1319, t, 0.7, 0.3); }); },
    toggle() { const s = MB.Save.get(); s.snd = !s.snd; MB.Save.write(); return s.snd; },
  };
})(window.MB);
