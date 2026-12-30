// MagiCadenza — 効果音と BGM（WebAudio で作る・音のファイルなし）
// 1回はじくあいだに当たるたびに、音階を1つずつ上がる＝はじくとメロディになる
(function (MC) {
  'use strict';
  let ctx = null;
  let master = null;
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

  /** 音の土台（効果音・BGM どちらでも使う）。ブラウザは、さわるまで鳴らさない */
  function ctxGet() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    return ctx;
  }
  function ac() {
    if (!MC.Save.get().snd) return null;
    return ctxGet();
  }
  function tone(f, dur, type, vol, when, slide) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, when, hp) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime + (when || 0);
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp || 900;
    const g = c.createGain();
    g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }


  // ══ ★ 12-15 ご指定「ゲーム中に音楽も流れたら面白い」：BGM（WebAudio で作る・音のファイルなし・曲はすべてこのゲームのオリジナル） ══
  //   前画面・ステージ・編成＝やさしいオルゴール（ヘ長調 96）／戦い＝イ短調のバンド（132）／ボス＝ニ短調の速い曲（148）
  //   戦いとそろえる：小節（4回はじく）が進むと、次の小節の頭でシンバル・ウェーブが変わると曲の頭から・
  //   「つぎ攻撃!」の敵がいると刻みが細かくなる・はじいて当たる音は、いま流れている曲の音階（ペンタトニック）
  //   効果音とは別に ON／OFF（MC.Save.get().bgm）。裏に回ったら止める
  const NI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + NI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CH = {};
  const chordOf = (s) => {
    if (CH[s]) return CH[s];
    const m = /^([A-G][#b]?)(m?)$/.exec(s);
    const r = midi(m[1] + '3');
    return (CH[s] = [r, r + (m[2] ? 3 : 4), r + 7]);
  };
  /** メロディ：8分音符ごとに1つ（音名・「-」のばす・「.」休み・「|」は小節の区切りで読みとばす） */
  function melody(str) {
    const tk = str.trim().split(/\s+/).filter((x) => x !== '|');
    const at = {};
    let last = null;
    tk.forEach((x, i) => {
      if (x === '-') { if (last && last.end === i) { last.len++; last.end++; } return; }
      if (x === '.') { last = null; return; }
      last = { m: midi(x), len: 1, end: i + 1 };
      at[i] = last;
    });
    return at;
  }
  const TRACKS = {
    title: {
      bpm: 96, kind: 'box', pent: [5, 7, 9, 0, 2],
      sec: {
        A: { ch: ['F', 'Dm', 'Bb', 'C'], mel: melody('C5 - F5 - A5 - G5 F5 | A5 - - - D5 - E5 F5 | D5 - F5 - Bb5 - A5 G5 | G5 - - - E5 - C5 .') },
        B: { ch: ['Bb', 'C', 'Dm', 'C'], mel: melody('F5 - D5 - F5 - Bb5 - | A5 - G5 - E5 - G5 - | F5 - E5 - D5 - A5 - | G5 - - - - - . .') },
      },
    },
    battle: {
      bpm: 132, kind: 'band', pent: [9, 0, 2, 4, 7],
      sec: {
        A: { ch: ['Am', 'F', 'C', 'G'], mel: melody('E5 - A5 - B5 C6 B5 A5 | A5 - - G5 F5 - E5 - | G5 - E5 - G5 - C6 - | B5 - - A5 G5 - D5 -') },
        B: { ch: ['Dm', 'Am', 'F', 'E'], mel: melody('F5 - A5 - D6 - C6 - | C6 - B5 A5 E5 - - . | F5 - A5 - C6 - D6 - | B5 - G#5 - E5 - - .') },
      },
    },
    boss: {
      bpm: 148, kind: 'heavy', pent: [2, 5, 7, 9, 0],
      sec: {
        A: { ch: ['Dm', 'Bb', 'C', 'A'], mel: melody('D5 - F5 - A5 - D6 C6 | Bb5 - A5 - F5 - D5 - | E5 - G5 - C6 - Bb5 A5 | C#6 - - - A5 - E5 -') },
        B: { ch: ['Gm', 'Dm', 'Eb', 'A'], mel: melody('G5 - Bb5 - D6 - C6 Bb5 | A5 - F5 - D5 - - . | Eb5 - G5 - Bb5 - Eb6 - | C#6 - E6 - A5 - C#6 -') },
      },
    },
  };
  const BGM_VOL = 0.32;   // 効果音より少し小さく
  const BG = { want: null, name: null, T: null, step: 0, sec: 'A', next: 0, timer: 0, bus: null, ch: null, tension: false, crash: false, restart: false };
  let nbuf = null;
  function noiseBuf(c) {
    if (nbuf) return nbuf;
    const n = c.sampleRate;
    nbuf = c.createBuffer(1, n, n);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return nbuf;
  }
  function initBus(c) {
    if (BG.bus) return;
    BG.bus = c.createGain();
    BG.bus.gain.value = 0.0001;
    BG.bus.connect(c.destination);
    const lp = (f) => { const x = c.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = f; x.connect(BG.bus); return x; };
    BG.ch = { pad: lp(1200), bass: lp(900), arp: lp(2600), mel: lp(3400), drum: BG.bus };
  }
  function setFilters(c, kind) {
    const f = { box: [2400, 1200, 3800, 5000], band: [1000, 800, 2400, 3400], heavy: [1300, 600, 2200, 2800] }[kind];
    ['pad', 'bass', 'arp', 'mel'].forEach((k, i) => BG.ch[k].frequency.setValueAtTime(f[i], c.currentTime));
  }
  function v(ch, f, t, dur, type, vol, atk) {
    const c = ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (atk || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, (atk || 0.008) + 0.02));
    o.connect(g); g.connect(BG.ch[ch]);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function nz(t, dur, vol, type, freq) {
    const c = ctx;
    const s = c.createBufferSource();
    s.buffer = noiseBuf(c);
    const f = c.createBiquadFilter();
    f.type = type; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(BG.ch.drum);
    s.start(t, Math.random() * 0.6, dur + 0.03);
  }
  function kick(t, vol) {
    const c = ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(vol || 0.34, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(BG.ch.drum);
    o.start(t); o.stop(t + 0.2);
  }
  const snare = (t, m) => { nz(t, 0.14, 0.12 * (m || 1), 'bandpass', 1900); v('drum', 190, t, 0.07, 'triangle', 0.06 * (m || 1)); };
  const hat = (t, vol) => nz(t, 0.035, vol, 'highpass', 7500);
  const crash = (t) => nz(t, 1.3, 0.07, 'highpass', 4500);

  function playStep(t) {
    const T = BG.T;
    if (BG.restart && (BG.step & 15) === 0) { BG.restart = false; BG.step = 0; BG.sec = 'A'; BG.crash = true; }
    const S = T.sec[BG.sec];
    const bar = BG.step >> 4, s = BG.step & 15;
    const cd = chordOf(S.ch[bar]);
    const beat = 60 / T.bpm, e8 = beat / 2, s16 = beat / 4;
    const k = T.kind;
    if (s === 0) {
      cd.forEach((m) => v('pad', hz(m + 12), t, beat * 3.9, k === 'box' ? 'sine' : 'sawtooth', k === 'box' ? 0.028 : 0.02, k === 'box' ? 0.25 : 0.06));
      if (BG.crash) { BG.crash = false; crash(t); if (k !== 'box') kick(t, 0.4); }
    }
    // ベース
    const r = cd[0] - 12;
    if (k === 'box') { if (s === 0 || s === 8) v('bass', hz(r), t, beat * 1.7, 'sine', 0.15, 0.01); }
    else if (s % 2 === 0) {
      const pat = k === 'heavy' ? [0, 0, 12, 0, 0, 12, 0, 10] : [0, 0, 12, 0, 0, 0, 12, 0];
      v('bass', hz(r + pat[s >> 1]), t, s16 * 1.8, k === 'heavy' ? 'sawtooth' : 'triangle', k === 'heavy' ? 0.09 : 0.16, 0.005);
    }
    // 分散和音（「つぎ攻撃!」の敵がいると16分で細かく）
    const every = k === 'box' ? 2 : (BG.tension ? 1 : 2);
    if (s % every === 0) {
      const tones = [cd[0], cd[1], cd[2], cd[0] + 12];
      const idx = [0, 1, 2, 3, 2, 1][(s / every) % 6];
      const m = tones[idx] + (k === 'box' ? 24 : 12);
      if (k === 'box') v('arp', hz(m), t, 0.55, 'triangle', 0.045);
      else v('arp', hz(m), t, s16 * 1.5, k === 'heavy' ? 'sawtooth' : 'square', BG.tension ? 0.022 : 0.018);
    }
    // メロディ（8分音符の頭だけ）
    if (s % 2 === 0) {
      const n = S.mel[bar * 8 + (s >> 1)];
      if (n) {
        const f = hz(n.m), dur = n.len * e8 * 0.95;
        if (k === 'box') { v('mel', f, t, dur + 0.25, 'triangle', 0.085, 0.01); v('mel', f * 2, t, dur * 0.6 + 0.2, 'sine', 0.018); }
        else if (k === 'band') { v('mel', f, t, dur, 'square', 0.035, 0.01); v('mel', f, t, dur, 'triangle', 0.055, 0.01); }
        else { v('mel', f, t, dur, 'sawtooth', 0.035, 0.01); v('mel', f * 1.003, t, dur, 'square', 0.022, 0.01); }
      }
    }
    // ドラム
    if (k !== 'box') {
      const kk = k === 'heavy' ? [0, 4, 8, 12, 14] : [0, 8, 10];
      if (kk.includes(s)) kick(t);
      if (s === 4 || s === 12) snare(t);
      if (BG.tension || s % 2 === 0) hat(t, s % 4 === 2 ? 0.045 : 0.026);
      if (k === 'heavy' && bar === 3 && s >= 12) snare(t, 0.55);
    } else if (s === 4 || s === 12) hat(t, 0.012);
    BG.step++;
    if (BG.step >= 64) { BG.step = 0; BG.sec = BG.sec === 'A' ? 'B' : 'A'; }
  }
  function sched() {
    const c = ctx;
    if (!c || !BG.name) return;
    if (c.state !== 'running') return;
    if (BG.next < c.currentTime) BG.next = c.currentTime + 0.05;   // 止まっていたら、いまから
    const s16 = 60 / BG.T.bpm / 4;
    while (BG.next < c.currentTime + 0.3) { playStep(BG.next); BG.next += s16; }
  }
  function busTo(c, vol, sec) {
    const g = BG.bus.gain;
    const now = c.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.exponentialRampToValueAtTime(Math.max(0.0001, vol), now + sec);
  }
  function start(name) {
    const c = ctx;
    if (!c || BG.name === name) return;
    initBus(c);
    const T = TRACKS[name];
    BG.name = name; BG.T = T; BG.step = 0; BG.sec = 'A'; BG.restart = false; BG.crash = name !== 'title';
    BG.next = c.currentTime + 0.08;
    setFilters(c, T.kind);
    busTo(c, BGM_VOL, 0.35);
    if (!BG.timer) BG.timer = setInterval(sched, 60);
    sched();
  }
  function halt(sec) {
    BG.name = null;
    clearInterval(BG.timer); BG.timer = 0;
    if (ctx && BG.bus) busTo(ctx, 0.0001, sec == null ? 0.4 : sec);
  }
  const bgmSet = () => MC.Save.get().bgm !== false, bgmOn = () => bgmSet() && !X2.bgm.hush;   // ★ 2026-12-30 MagiMusic の曲が鳴っているあいだは、BGM だけ鳴らさない（bgmSet＝このゲームの設定）
  /** 勝ち・負けの短い曲（BGM を止めてから） */
  function jingle(win) {
    const c = ctxGet();
    if (!c) return false;
    initBus(c);
    halt(0.05);
    BG.want = null;
    setFilters(c, 'band');
    const t0 = c.currentTime + 0.12;
    BG.bus.gain.cancelScheduledValues(t0 - 0.05);
    BG.bus.gain.setValueAtTime(BGM_VOL, t0 - 0.02);
    const N = (x) => hz(midi(x));
    if (win) {
      [['G4', 0, 0.12], ['C5', 0.12, 0.12], ['E5', 0.24, 0.12], ['G5', 0.36, 0.48], ['E5', 0.9, 0.14], ['G5', 1.04, 0.14], ['C6', 1.2, 1.1]]
        .forEach(([n, d, l]) => { v('mel', N(n), t0 + d, l + 0.2, 'square', 0.04, 0.01); v('mel', N(n), t0 + d, l + 0.3, 'triangle', 0.07, 0.01); });
      [[['C4', 'E4', 'G4'], 0, 0.85], [['F4', 'A4', 'C5'], 0.9, 0.3], [['C4', 'E4', 'G4', 'C5'], 1.2, 1.5]]
        .forEach(([ns, d, l]) => ns.forEach((n) => v('pad', N(n), t0 + d, l, 'sawtooth', 0.022, 0.03)));
      [['C3', 0, 0.8], ['F2', 0.9, 0.3], ['C3', 1.2, 1.3]].forEach(([n, d, l]) => v('bass', N(n), t0 + d, l, 'triangle', 0.16));
      kick(t0); kick(t0 + 0.36); [0.9, 0.98, 1.06, 1.14].forEach((d) => snare(t0 + d, 0.6)); kick(t0 + 1.2, 0.42); crash(t0 + 1.2);
    } else {
      [['E5', 0, 0.42], ['D5', 0.45, 0.42], ['C5', 0.9, 0.42], ['B4', 1.35, 0.42], ['A4', 1.8, 1.3]]
        .forEach(([n, d, l]) => { v('mel', N(n), t0 + d, l + 0.2, 'triangle', 0.08, 0.02); v('mel', N(n) * 2, t0 + d, l * 0.5, 'sine', 0.012); });
      [[['A3', 'C4', 'E4'], 0, 0.9], [['F3', 'A3', 'C4'], 0.9, 0.9], [['E3', 'G#3', 'B3'], 1.35, 0.45], [['A3', 'C4', 'E4'], 1.8, 1.6]]
        .forEach(([ns, d, l]) => ns.forEach((n) => v('pad', N(n), t0 + d, l, 'sine', 0.03, 0.1)));
      [['A2', 0, 0.9], ['F2', 0.9, 0.45], ['E2', 1.35, 0.45], ['A2', 1.8, 1.5]].forEach(([n, d, l]) => v('bass', N(n), t0 + d, l, 'sine', 0.15));
    }
    return true;
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });
  // さわったら音を出せるようにする（ブラウザは、さわるまで音を出させない）
  document.addEventListener('pointerdown', () => { if (bgmOn() && BG.want && !BG.name) { ctxGet(); start(BG.want); } }, true);

  MC.BGM = {
    /** 曲を流す（'title'・'battle'・'boss'）。同じ曲なら何もしない */
    play(name) {
      BG.want = name;
      if (!bgmOn() || !ctx) return;
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
      start(name);
    },
    /** ウェーブの頭：同じ曲なら次の小節で曲の頭から、ちがう曲なら切りかえ */
    wave(name) {
      if (BG.name === name) BG.restart = true;
      else this.play(name);
    },
    /** 小節が進んだ：次の小節の頭でシンバル */
    measure() { if (BG.name) BG.crash = true; },
    tension(on) { BG.tension = !!on; },
    stop(sec) { BG.want = null; halt(sec); },
    on: bgmSet,
    toggle() {
      const s = MC.Save.get();
      s.bgm = !bgmSet();
      MC.Save.write();
      if (s.bgm) { const w = BG.want; ctxGet(); if (w && bgmOn()) start(w); }
      else { const w = BG.want; halt(0.2); BG.want = w; }
      return s.bgm;
    },
    jingle,
  };
  X2.bgm.on((h) => { if (h) { const w = BG.want; if (BG.name) halt(0.8); BG.want = w; } else if (bgmOn() && BG.want && ctx) start(BG.want); });

  // はじいて当たる音：いま流れている曲の音階（ペンタトニック）で、C5 から上へ 11音
  const scaleCache = {};
  function curScale() {
    const T = BG.T && BG.name ? BG.T : null;
    if (!T) return SCALE;
    const key = T.pent.join(',');
    if (scaleCache[key]) return scaleCache[key];
    const out = [];
    for (let m = 72; out.length < 11; m++) if (T.pent.includes(m % 12)) out.push(hz(m));
    return (scaleCache[key] = out);
  }

  MC.Sound = {
    unlock() { ac(); if (bgmOn() && BG.want && !BG.name) { ctxGet(); start(BG.want); } },
    flick() { tone(320, 0.18, 'sine', 0.25, 0, 2.4); noise(0.12, 0.08, 0, 2000); },
    note(i, crit) { const sc = curScale(); const f = sc[Math.min(sc.length - 1, i)]; tone(f, 0.22, 'triangle', crit ? 0.34 : 0.24); if (crit) tone(f * 2, 0.16, 'sine', 0.12, 0.02); },
    wall() { tone(220, 0.06, 'sine', 0.12); },
    block() { tone(1400, 0.08, 'square', 0.06); noise(0.08, 0.1, 0, 3000); },
    breakB() { noise(0.18, 0.16, 0, 1500); tone(1900, 0.12, 'triangle', 0.1); },
    skill() { [0, 4, 7, 12].forEach((s, i) => tone(523.25 * Math.pow(2, s / 12), 0.3, 'triangle', 0.22, i * 0.06)); },
    cmd() { tone(784, 0.12, 'sine', 0.2); tone(1175, 0.2, 'sine', 0.18, 0.08); },
    heal() { [0, 7, 12].forEach((s, i) => tone(659.25 * Math.pow(2, s / 12), 0.35, 'sine', 0.16, i * 0.08)); },
    boom() { tone(120, 0.5, 'sawtooth', 0.22, 0, 0.3); noise(0.4, 0.22, 0, 300); },
    enemy() { tone(196, 0.25, 'sawtooth', 0.16, 0, 0.6); noise(0.15, 0.12, 0.05, 600); },
    hurt() { tone(150, 0.2, 'square', 0.12, 0, 0.7); },
    defeat() { tone(880, 0.1, 'square', 0.1); tone(440, 0.3, 'triangle', 0.16, 0.06, 0.5); },
    // ★ 12-15 BGM が ON なら、勝ち・負けは短い曲（BGM を止めて）。OFF なら今までの効果音
    win() { if (bgmOn() && jingle(true)) return; MC.BGM.stop(0.2); [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(523.25 * Math.pow(2, s / 12), 0.35, 'triangle', 0.2, i * 0.09)); },
    lose() { if (bgmOn() && jingle(false)) return; MC.BGM.stop(0.2); [12, 8, 5, 0].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.4, 'sine', 0.18, i * 0.18)); },
    tap() { tone(1046.5, 0.05, 'sine', 0.12); },
    warp() { tone(660, 0.16, 'sine', 0.18, 0, 2.2); tone(1320, 0.18, 'triangle', 0.1, 0.08, 0.5); },   // ★ 12-15 ワープの輪
    shot() { tone(1568, 0.06, 'square', 0.05); },                                                     // ★ 12-15 シューターの弾
  };
})(window.MC);
