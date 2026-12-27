// XEVARION II — 新春のごあいさつの曲（★ 2026-12-28）
// ・曲はオリジナル（tools/build_newyear_snd.py が計算して作る → assets/newyear/bgm.m4a）。どこに何が入っているかは newyear-map.js
// ・go('dawn')＝夜明け前（くり返す）／go('rise')＝日の出 → 終わったら day（くり返す）へ、すき間なく／go('end')＝おわり
// ・読みこみや、音を出す許可が遅れたときは、鳴っているはずの場所から鳴らす。音を消しているあいだは、ファイルを読まない
import { MAP, MARK } from './newyear-map.js';

const FILE = 'assets/newyear/bgm.m4a', SR = 44100, LEVEL = 0.8;
const LOOP = new Set(['dawn', 'day']);
const now = () => performance.now() / 1000;

export function createBgm(on = true) {
  let ctx = null, out = null, buf = null, shift = 0, loading = null, want = null, live = [], dead = false;

  /** 頭の合図の「ピッ」のまん中をはかって、ずれを出す（圧縮した音は、端末によって頭が少しずれる） */
  function measure(b) {
    const D = b.getChannelData(0), n = Math.min(D.length, Math.round(0.2 * b.sampleRate));
    let e = 0, m = 0;
    for (let i = 0; i < n; i++) { const x = D[i] * D[i]; e += x; m += x * i; }
    const d = e > 1e-6 ? m / e / b.sampleRate - MARK : 0;
    return Math.abs(d) < 0.09 ? d : 0;
  }
  function load() {
    loading ||= (async () => {
      const r = await fetch(FILE);
      if (!r.ok) throw new Error('bgm ' + r.status);
      const raw = await r.arrayBuffer();
      const b = await new Promise((res, rej) => { const p = new OfflineAudioContext(2, 1, SR).decodeAudioData(raw, res, rej); if (p && p.catch) p.catch(rej); });
      if (dead) return;
      shift = measure(b);
      buf = b;
      sync();
    })().catch((e) => { loading = null; console.warn('曲が読めません', e); });
    return loading;
  }
  function start(name, when, off) {
    const [a, len, full] = MAP[name], s = ctx.createBufferSource(), g = ctx.createGain(), loop = LOOP.has(name), h = a + shift;
    s.buffer = buf;
    if (loop) { s.loop = true; s.loopStart = h; s.loopEnd = h + len; s.start(when, h + (off % len)); } else s.start(when, h + off, Math.max(0.01, full - off));
    const at = Math.max(when, ctx.currentTime);
    if (off > 0.05 || name === 'dawn') { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + (name === 'dawn' && off < 0.05 ? 1.6 : 0.3)); }
    s.connect(g); g.connect(out);
    live.push({ s, g });
    s.onended = () => { g.disconnect(); live = live.filter((x) => x.s !== s); };
  }
  function hush(sec) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const { s, g } of live.splice(0)) {
      const v = g.gain.value;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + sec);
      try { s.stop(t + sec + 0.05); } catch { /* まだ始まっていない音 */ }
    }
  }
  /** いま鳴っているはずの部分を、いまの場所から鳴らす */
  function sync(sec = 0.25) {
    if (dead || !on || !ctx || !buf || !want || ctx.state !== 'running') return;
    hush(sec);
    const off = Math.max(0, now() - want.at), t = ctx.currentTime + 0.03, [, bar, full] = MAP[want.name];
    if (want.name === 'rise') {
      if (off < full - 0.1) start('rise', t, off);
      if (off < bar) start('day', t + bar - off, 0); else start('day', t, off - bar);
    } else if (LOOP.has(want.name) || off < full - 0.1) start(want.name, t, off);
  }

  return {
    get on() { return on; },
    load: () => (on ? load() : null),
    /** 音を出す許可（押したときに呼ぶ） */
    open() {
      if (dead) return;
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        try { ctx = new A({ latencyHint: 'playback' }); } catch { return; }
        out = ctx.createGain();
        out.gain.value = on ? LEVEL : 0;
        out.connect(ctx.destination);
        ctx.addEventListener('statechange', () => { if (ctx && ctx.state === 'running' && !live.length) sync(); });
      }
      if (on) load();
      if (ctx.state !== 'running') ctx.resume().then(() => { if (!live.length) sync(); }).catch(() => {});
    },
    go(name) { want = { name, at: now() }; sync(name === 'rise' ? 1.2 : name === 'end' ? 0.5 : 0.3); },
    set(v) {
      on = v;
      if (v) this.open();
      if (out) out.gain.setTargetAtTime(v ? LEVEL : 0, ctx.currentTime, 0.05);
      if (v && !live.length) sync();
    },
    /** 走ってくる足音（右から近づく） */
    steps(n = 9, gap = 0.17) {
      if (!on || !ctx || ctx.state !== 'running') return;
      const len = Math.round(ctx.sampleRate * 0.09), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012));
      for (let i = 0; i < n; i++) {
        const t = ctx.currentTime + 0.05 + i * gap, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), k = (i + 1) / n;
        s.buffer = b; f.type = 'bandpass'; f.frequency.value = i % 2 ? 640 : 520; f.Q.value = 0.9; g.gain.value = 0.1 + 0.5 * k * k;
        s.connect(f); f.connect(g);
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = 0.95 - 0.6 * k; g.connect(p); p.connect(out); } else g.connect(out);
        s.start(t);
      }
    },
    /** 画面が見えていないあいだは止める（もどったら、つづきから） */
    nap(v) { if (!ctx) return; if (v) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
    end(sec = 0.7) {
      dead = true;
      hush(sec);
      const c = ctx;
      ctx = out = null;
      if (c) setTimeout(() => c.close().catch(() => {}), sec * 1000 + 200);
    },
  };
}
