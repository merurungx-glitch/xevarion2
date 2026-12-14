// MagiCadenza — 効果音（WebAudio で作る・音のファイルなし）
// 1回はじくあいだに当たるたびに、音階を1つずつ上がる＝はじくとメロディになる
(function (MC) {
  'use strict';
  let ctx = null;
  let master = null;
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

  function ac() {
    if (!MC.Save.get().snd) return null;
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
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

  MC.Sound = {
    unlock() { ac(); },
    flick() { tone(320, 0.18, 'sine', 0.25, 0, 2.4); noise(0.12, 0.08, 0, 2000); },
    note(i, crit) { const f = SCALE[Math.min(SCALE.length - 1, i)]; tone(f, 0.22, 'triangle', crit ? 0.34 : 0.24); if (crit) tone(f * 2, 0.16, 'sine', 0.12, 0.02); },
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
    win() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(523.25 * Math.pow(2, s / 12), 0.35, 'triangle', 0.2, i * 0.09)); },
    lose() { [12, 8, 5, 0].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.4, 'sine', 0.18, i * 0.18)); },
    tap() { tone(1046.5, 0.05, 'sine', 0.12); },
  };
})(window.MC);
