// XEVARION II — 新キャラの登場の演出の曲（★ 2026-12-30）
// ・曲と効果音はオリジナル（tools/build_debut_snd.py が計算して作る → assets/debut/bgm.m4a）：はじめの 16 小節（場面に合わせた音も入っている）→ おわりの場面（はじめの1回だけの2小節 → 8 小節のくり返し）
// ・seek(小節)＝その場所から鳴らす（場面を飛ばしたとき・はじめ）。音を出す許可や読みこみが遅れたときは、鳴っているはずの場所から鳴らす
import { BAR, HEAD, MARK, MAIN, FIRST, LOOP } from './debut-map.js';
export { BAR };

const FILE = 'assets/debut/bgm.m4a', SR = 44100, LEVEL = 0.78;
const now = () => performance.now() / 1000;

export function createSound(on = true) {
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
      if (!r.ok) throw new Error('debut bgm ' + r.status);
      const raw = await r.arrayBuffer();
      const b = await new Promise((res, rej) => { const p = new OfflineAudioContext(2, 1, SR).decodeAudioData(raw, res, rej); if (p && p.catch) p.catch(rej); });
      if (dead) return;
      shift = measure(b); buf = b; sync();
    })().catch((e) => { loading = null; console.warn('曲が読めません', e); });
    return loading;
  }
  function hush(sec) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const { s, g } of live.splice(0)) { const v = g.gain.value; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + sec); try { s.stop(t + sec + 0.05); } catch { /* まだ始まっていない音 */ } }
  }
  function sync(sec = 0.09) {
    if (dead || !on || !ctx || !buf || !want || ctx.state !== 'running') return;
    hush(sec);
    const main = (MAIN + FIRST) * BAR, loop = LOOP * BAR;
    let p = want.pos + Math.max(0, now() - want.at);
    if (p >= main) p = main + ((p - main) % loop);
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.015, h = HEAD + shift;
    s.buffer = buf; s.loop = true; s.loopStart = h + main; s.loopEnd = h + main + loop;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (p < 0.05 ? 0.01 : 0.05));
    s.connect(g); g.connect(out); s.start(t, h + p);
    live.push({ s, g });
    s.onended = () => { g.disconnect(); live = live.filter((x) => x.s !== s); };
  }
  return {
    get on() { return on; },
    open() {
      if (dead) return;
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; }
        out = ctx.createGain(); out.gain.value = on ? LEVEL : 0; out.connect(ctx.destination);
        ctx.addEventListener('statechange', () => { if (ctx && ctx.state === 'running' && !live.length) sync(); });
      }
      if (on) load();
      if (ctx.state !== 'running') ctx.resume().then(() => { if (!live.length) sync(); }).catch(() => {});
    },
    seek(bar) { want = { pos: bar * BAR, at: now() }; sync(); },
    set(v) { on = v; if (v) this.open(); if (out) out.gain.setTargetAtTime(v ? LEVEL : 0, ctx.currentTime, 0.05); if (v && !live.length) sync(); },
    nap(v) { if (!ctx) return; if (v) ctx.suspend().catch(() => {}); else ctx.resume().then(() => sync(0.2)).catch(() => {}); },
    end(sec = 0.7) { dead = true; hush(sec); const c = ctx; ctx = out = null; if (c) setTimeout(() => c.close().catch(() => {}), sec * 1000 + 200); },
  };
}
