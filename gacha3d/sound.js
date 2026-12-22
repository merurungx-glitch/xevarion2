// XEVARION II — ガチャの3D演出の音（★ 2026-12-22）
// ・曲と効果音は、この演出のためのオリジナル（もとの計算＝docs/gacha3d/gacha3d-sound.js）。
//   前もって音のファイル（snd/*.m4a）にしてある＝tools/build_gacha_snd.py。ここでは鳴らすだけなので、スマホでも軽い
// ・ホールのひびき（リバーブ）のもとだけは、ここで計算する（圧縮すると音が変わるため。0.02秒ほど）
// ・使い方：const s = createSound(音を出すか) → s.load('base')（裏で読む）→ s.open(ctx) → s.prepare([音の名前…]) → s.cue('名前')・s.hush(秒)
// ・音を消しているあいだは、ファイルを読まない。どの音が鳴っているはずかだけは数えておく（とちゅうで音を出したら、その場所から聞こえる。読みこみが間に合わなかった音も同じ）
import { MAP, MARK } from './snd-map.js';

const SR = 44100;
const DIR = new URL('./snd/', import.meta.url).href;
/** 音ごとの [大きさ, ホールのひびき, なかま]。なかま＝m：曲・bed：めくるあいだの下地・x：効果音 */
const MIX = {
  press: [0.8, 0.25, 'x'], spin: [0.9, 0.3, 'm'], open: [0.85, 0.3, 'm'], gather: [0.82, 0.3, 'm'], hit0: [1, 0.35, 'm'], gold: [0.85, 0.3, 'm'], hit1: [0.85, 0.35, 'm'], dark: [1, 0.35, 'm'], hit2: [1, 0.4, 'm'],
  deal: [1.1, 0.3, 'x'], flip: [1.35, 0.25, 'x'], bed: [1.05, 0.25, 'bed'], roll: [1, 0.25, 'm'], smash: [1, 0.3, 'x'], hero: [1, 0.3, 'm'], leave: [0.9, 0.35, 'x'], end: [0.9, 0.35, 'm'],
};
const LEVEL = 0.7;

/** ホールのひびき（左右 2.9秒）。毎回同じ形になるように、決まった乱数で作る */
export function hall() {
  let sd = 20261222;
  const rnd = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296; };
  const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const n = Math.ceil(2.9 * SR), pre = Math.round(0.016 * SR), out = [new Float32Array(n), new Float32Array(n)];
  for (const D of out) {
    let l1 = 0, l2 = 0, h = 0;
    for (let i = pre; i < n; i++) {
      const s = (i - pre) / SR, x = (rnd() * 2 - 1) * Math.exp((-6.9 * s) / 2.5), c = 0.10 + 0.55 * Math.exp(-s * 2.6);
      l1 += (x - l1) * c; l2 += (l1 - l2) * Math.min(1, c * 1.8); h += (l2 - h) * 0.012;
      D[i] = (l2 - h) * ss(0, 0.03, s) * (1 - ss(2.3, 2.85, s));
    }
    for (let i = 0; i < 9; i++) { const j = Math.round((0.011 + 0.0085 * i + 0.006 * rnd()) * SR), g = (rnd() < 0.5 ? -1 : 1) * 0.42 * 0.8 ** i; for (let k = 0; k < 24; k++) D[j + k] += g * Math.exp(-k / 6) * (k ? 0.5 : 1); }
  }
  const f = Math.round(0.03 * SR);
  for (const D of out) for (let i = n - f + 1; i < n; i++) D[i] *= (n - i) / f;
  return out;
}
const bufOf = (chs) => { const b = new AudioBuffer({ length: chs[0].length, numberOfChannels: chs.length, sampleRate: SR }); chs.forEach((c, i) => b.copyToChannel(c, i)); return b; };

/** 出口：鳴らす音 →（まとめ・ホールのひびき）→ 大きすぎる所をおさえる → 音量 */
export function graph(c, level) {
  const b = c.createGain(), v = c.createConvolver(), g = c.createGain(), k = c.createDynamicsCompressor(), o = c.createGain();
  g.gain.value = 0.9; b.gain.value = 0.5; o.gain.value = level;
  k.threshold.value = -10; k.knee.value = 8; k.ratio.value = 5; k.attack.value = 0.003; k.release.value = 0.16;
  b.connect(k); v.connect(g); g.connect(b); k.connect(o); o.connect(c.destination);
  v.normalize = true;
  const ir = bufOf(hall());
  if (c.sampleRate === SR) v.buffer = ir;
  else {   // 44100Hz で開けなかった端末：ひびきのもとを、その端末の細かさに直してから入れる
    const oc = new OfflineAudioContext(2, Math.ceil(ir.duration * c.sampleRate), c.sampleRate), s = oc.createBufferSource();
    s.buffer = ir; s.connect(oc.destination); s.start(); oc.startRendering().then((x) => { v.buffer = x; }).catch(() => {});
  }
  return { b, v, o };
}

export function createSound(on = true) {
  const files = new Map();   // ファイルの名前 → 読みこみの Promise（中身＝{buf, d}・d＝頭のずれ〔秒〕）
  const ready = new Map();
  let ctx = null, out = null, want = [], act = [];   // want＝この回で使うファイル・act＝いま鳴っている（はずの）音 {id, tag, t, sec, h}
  const S = { now: () => performance.now() / 1000 };

  /** 頭の合図の「ピッ」のまん中をはかって、ずれを出す（圧縮した音は、端末によって頭が少しずれる） */
  function shift(b) {
    const D = b.getChannelData(0), n = Math.min(D.length, Math.round(0.2 * b.sampleRate));
    let e = 0, m = 0;
    for (let i = 0; i < n; i++) { const x = D[i] * D[i]; e += x; m += x * i; }
    const d = e > 1e-6 ? m / e / b.sampleRate - MARK : 0;
    return Math.abs(d) < 0.09 ? d : 0;
  }
  function load(name) {
    if (!files.has(name)) {
      files.set(name, (async () => {
        const r = await fetch(DIR + name + '.m4a');
        if (!r.ok) throw new Error(name + ' ' + r.status);
        const raw = await r.arrayBuffer();
        const b = await new Promise((res, rej) => { const p = new OfflineAudioContext(2, 1, SR).decodeAudioData(raw, res, rej); if (p && p.catch) p.catch(rej); });
        ready.set(name, { buf: b, d: shift(b) });
        catchUp();
      })().catch((e) => { files.delete(name); console.warn('音が読めません', e); }));
    }
    return files.get(name);
  }

  function start(a, from = 0) {
    const [f, at, , gain] = MAP[a.id], F = ready.get(f), [v, wet] = MIX[a.id.split(':')[0]], t = ctx.currentTime;
    const s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(), amp = v * gain;
    s.buffer = F.buf; w.gain.value = wet;
    if (from) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.04); } else g.gain.value = amp;
    s.connect(g); g.connect(out.b); g.connect(w); w.connect(out.v);
    a.h = { s, g }; s.onended = () => { g.disconnect(); w.disconnect(); };
    s.start(0, Math.max(0, at + F.d + from), a.sec - from);
  }
  /** まだ鳴っていないけれど、鳴っているはずの音を、いまの場所から鳴らす */
  function catchUp() {
    const n = S.now(); act = act.filter((a) => n - a.t < a.sec);
    if (ctx && on) for (const a of act) if (!a.h && ready.has(MAP[a.id][0]) && a.sec - (n - a.t) > 0.3) start(a, Math.max(0, n - a.t));
  }

  const api = {   // Object.assign で移すと on の get・set がただの値になって効かないので、そのままの形で移す（下）
    load, MIX,
    /** 音の出口をつなぐ（ctx＝押したときに作った AudioContext） */
    open(c) { if (c && c !== ctx) { ctx = c; out = graph(c, on ? LEVEL : 0); } catchUp(); },
    get on() { return on; },
    set on(v) { on = v; if (out) out.o.gain.setTargetAtTime(v ? LEVEL : 0, ctx.currentTime, 0.02); if (v) { ['base', ...want].forEach(load); catchUp(); } },
    /** この回で使う音のファイルを読む。今回使わない登場の曲は、場所をとるので捨てる */
    prepare(ids) {
      want = [...new Set(ids.map((id) => MAP[id] && MAP[id][0]).filter(Boolean))];
      for (const f of [...files.keys()]) if (f.startsWith('hero') && !want.includes(f)) { files.delete(f); ready.delete(f); }
      if (on) want.forEach(load);
    },
    cue(id) {
      const m = MAP[id]; if (!m) { console.warn('音がありません', id); return; }
      const n = S.now(); act = act.filter((a) => n - a.t < a.sec);
      const a = { id, tag: MIX[id.split(':')[0]][2], t: n, sec: m[2], h: null }; act.push(a);
      if (!on) return;
      if (ctx && ready.has(m[0])) start(a); else load(m[0]);
    },
    /** いま鳴っている音を、sec 秒で小さくして止める（ホールのひびきは残る） */
    hush(sec = 0.1, tag = null) {
      act = act.filter((a) => {
        if (tag && a.tag !== tag) return true;
        if (a.h && ctx) { const n = ctx.currentTime, g = a.h.g.gain, x = g.value; g.cancelScheduledValues(n); g.setValueAtTime(x, n); g.linearRampToValueAtTime(0, n + sec); try { a.h.s.stop(n + sec + 0.02); } catch (e) { /* もう止まっている */ } }
        return false;
      });
    },
    /** 片づける（読んだ音を手ばなす） */
    drop() { S.hush(0.01); files.clear(); ready.clear(); want = []; ctx = out = null; },
  };
  return Object.defineProperties(S, Object.getOwnPropertyDescriptors(api));
}
