// MagiMusic — 音の中身をあつかう：波の絵・無音をさがす・作り直し（フェード・イコライザ・AAC にする）（★ 2026-12-24）
// ・長い動画でもメモリを使いすぎないように、少しずつ解いて、少しずつ作る
// ・作り直しは AudioEncoder（iPhone は Safari 26 から）。無い端末では canEncode() が false → その機能を出さない
import { packets, range, cut, m4aHead, mp4aEntry, esds } from './media.js';
import { BANDS, HALL, coef, isFlat, pre, soft } from './eq.js';
import * as hall from './hall.js';

export const PPS = 50;   // 波の絵：1秒に山を何個
const fail = (code, e) => Object.assign(new Error(code + (e ? '：' + (e.message || e) : '')), { code });
const mc = new MessageChannel();
const waits = [];
mc.port1.onmessage = () => waits.shift()?.();
/** ひと休み（画面が裏にあっても待たされない） */
const tick = () => new Promise((r) => { waits.push(r); mc.port2.postMessage(0); });
const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;
const decode = (ab, rate, ch = 2) => new (OAC())(ch, 1, rate).decodeAudioData(ab);

// ---------- 解く ----------
const decCfg = (T) => T && T.cs && { codec: T.cs, sampleRate: T.rate, numberOfChannels: T.ch, ...(T.desc ? { description: T.desc } : {}) };
async function canDecode(T) {
  const c = decCfg(T);
  if (!c || !window.AudioDecoder) return null;
  try { return (await AudioDecoder.isConfigSupported(c)).supported ? c : null; } catch { return null; }
}
/** t0〜t1（秒）の音を、少しずつ出す。{ ch: [Float32Array, …], rate } */
async function* pcm(src, t0, t1, signal) {
  const T = src.trk, cfg = await canDecode(T), r = T && range(src, t0, t1);
  if (cfg && r) {
    const out = [];
    let err = null;
    const dec = new AudioDecoder({ output: (d) => out.push(d), error: (e) => { err = e; } });
    try {
      dec.configure(cfg);
      let skip = -1, left = -1;
      const take = function* () {
        while (out.length) {
          const d = out.shift(), n = d.numberOfFrames, rate = d.sampleRate;
          if (skip < 0) { skip = Math.round((r.skip / T.scale) * rate); left = Math.round((r.keep / T.scale) * rate); }
          const a = Math.min(n, skip), b = Math.min(n, a + left);
          skip -= a;
          if (b > a) {
            const ch = [];
            for (let c = 0; c < d.numberOfChannels; c++) { const x = new Float32Array(n); d.copyTo(x, { planeIndex: c, format: 'f32-planar' }); ch.push(a || b < n ? x.subarray(a, b) : x); }
            left -= b - a;
            d.close();
            yield { ch, rate };
          } else d.close();
        }
      };
      for (let i = r.i; i < r.j; i += 256) {
        const j = Math.min(r.j, i + 256), data = await packets(src, i, j);
        for (let k = i, p = 0; k < j; k++) { dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round((k * T.D[k] * 1e6) / T.scale), data: data.subarray(p, p + T.N[k]) })); p += T.N[k]; }
        while (dec.decodeQueueSize > 32 && !err) { await tick(); yield* take(); }
        if (err) throw err;
        if (signal?.aborted) throw fail('stop');
        yield* take();
      }
      await dec.flush();
      if (err) throw err;
      yield* take();
      return;
    } catch (e) { if (e.code === 'stop') throw e; throw fail('decode', e); } finally { out.forEach((d) => d.close()); if (dec.state !== 'closed') dec.close(); }
  }
  // 全部いちどに解く（WebM・WAV など）
  if ((src.dur || 0) > 1500 || src.file.size > 420e6) throw fail('big');
  let buf;
  try { buf = await decode(await src.file.arrayBuffer(), 48000); } catch (e) { throw fail('decode', e); }
  const a = Math.round(t0 * 48000), b = Math.min(buf.length, t1 === Infinity ? buf.length : Math.round(t1 * 48000));
  for (let p = a; p < b; p += 48000) { if (signal?.aborted) throw fail('stop'); yield { ch: Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c).subarray(p, Math.min(b, p + 48000))), rate: 48000 }; await tick(); }
}

/** 曲の音を、はじめから順に出す（音量を測る用・loud.js）。8分より長い曲は、まんべんなく12か所だけ */
export async function* hear(src, signal) {
  const web = await canDecode(src.trk), SEG = 40;
  if (!src.trk && !src.wav) { yield* pcm(src, 0, Infinity, signal); return; }
  const long = src.dur > 480, n = long ? 12 : web ? 1 : Math.ceil(src.dur / SEG);
  for (let i = 0; i < n; i++) {
    const a = long ? ((src.dur - SEG) * i) / 11 : i * SEG, b = web && !long ? Infinity : Math.min(src.dur, a + SEG);
    if (signal?.aborted) throw fail('stop');
    if (web) { yield* pcm(src, a, b, signal); continue; }
    const c = await cut(src, a, b);
    if (!c) continue;
    let x;
    try { x = await decode(await c.blob.arrayBuffer(), 48000); } catch (e) { throw fail('decode', e); }
    yield { ch: Array.from({ length: x.numberOfChannels }, (_, k) => x.getChannelData(k)), rate: x.sampleRate };
  }
}

// ---------- 波の絵 ----------
function peaks(ch, rate, to, at) {
  const st = rate / PPS, n = Math.ceil(ch[0].length / st);
  for (let i = 0; i < n && at + i < to.length; i++) {
    let m = 0;
    for (const x of ch) for (let p = Math.floor(i * st), e = Math.min(x.length, Math.floor((i + 1) * st)); p < e; p++) { const v = x[p] < 0 ? -x[p] : x[p]; if (v > m) m = v; }
    if (m > to[at + i]) to[at + i] = m;
  }
}
/** 波の絵を作る。少しできるたびに onPart(山の数字, できた所まで 0〜1) */
export async function wave(src, onPart, signal) {
  if (!src.trk && !src.wav) {
    if (src.file.size > 420e6) throw fail('big');
    let b;
    try { b = await decode(await src.file.arrayBuffer(), 8000); } catch (e) { throw fail('decode', e); }
    src.dur = b.duration;
    const w = new Float32Array(Math.ceil(b.duration * PPS) + 1);
    peaks(Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c)), b.sampleRate, w, 0);
    onPart?.(w, 1);
    return w;
  }
  const w = new Float32Array(Math.ceil(src.dur * PPS) + 1), SEG = 40;
  for (let t = 0; t < src.dur; t += SEG) {
    if (signal?.aborted) throw fail('stop');
    const e = Math.min(src.dur, t + SEG), c = await cut(src, t, e);
    if (c) {
      const lead = src.trk ? Math.max(0, -(t + src.trk.off)) : 0;   // 音が動画より遅れて始まるぶん
      try { const b = await decode(await c.blob.arrayBuffer(), 8000); peaks(Array.from({ length: b.numberOfChannels }, (_, k) => b.getChannelData(k)), b.sampleRate, w, Math.round((t + lead) * PPS)); } catch (x) {
        let at = t + lead;   // iPhone の一部の版は、正しい .m4a を読めないことがある → 別の道でもう一度
        if (!(await canDecode(src.trk))) throw fail('decode', x);
        for await (const b of pcm(src, t, e, signal)) { peaks(b.ch, b.rate, w, Math.round(at * PPS)); at += b.ch[0].length / b.rate; }
      }
    }
    onPart?.(w, Math.min(1, e / src.dur));
    await tick();
  }
  return w;
}
/** 無音でない所のはじめと終わり（秒）。全部が無音なら null */
export function sound(w, t0, t1) {
  const a = Math.max(0, Math.floor(t0 * PPS)), b = Math.min(w.length, Math.ceil(t1 * PPS));
  let mx = 0;
  for (let i = a; i < b; i++) if (w[i] > mx) mx = w[i];
  const th = Math.max(0.006, mx * 0.02);
  let i = a, j = b - 1;
  while (i < b && w[i] < th) i++;
  while (j > i && w[j] < th) j--;
  if (i >= b || mx < 0.004) return null;
  return [Math.max(t0, i / PPS - 0.08), Math.min(t1, (j + 1) / PPS + 0.25)];
}

// ---------- 作り直し ----------
const aac = (rate, ch, br) => ({ codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: ch, bitrate: br, aac: { format: 'aac' } });
async function encCfg(rate, ch) {
  if (!window.AudioEncoder) return null;
  for (const br of ch === 1 ? [128000, 96000] : [256000, 192000, 160000, 128000]) {
    const c = aac(rate, ch, br);
    try { if ((await AudioEncoder.isConfigSupported(c)).supported) return c; } catch { /* つぎ */ }
  }
  return null;
}
let encOk = null;
/** この端末で作り直しができるか */
export const canEncode = async () => (encOk ??= !!(await encCfg(48000, 2)));

/** t0〜t1（秒）を作り直す → { blob, dur, ext: 'm4a' }。g＝イコライザ・fi・fo＝フェードの秒数 */
export async function render(src, { t0 = 0, t1 = Infinity, g = null, fi = 0, fo = 0 } = {}, onProg, signal) {
  const len = Math.min(t1, src.dur) - t0, sizes = [], durs = [], parts = [];
  let en = null, cfg = null, asc = null, err = null, done = 0, st = null, k = 1, rv = null, rk = 0;
  const flat = isFlat(g);
  const start = async (rate, ch) => {
    cfg = await encCfg(rate, ch);
    if (!cfg) throw fail('encode');
    en = new AudioEncoder({
      output: (c, m) => {
        if (m?.decoderConfig?.description) { const d = m.decoderConfig.description; asc = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); }
        const b = new Uint8Array(c.byteLength);
        c.copyTo(b);
        parts.push(b); sizes.push(b.length); durs.push(1024);
      },
      error: (e) => { err = e; },
    });
    en.configure(cfg);
    if (!flat) { k = pre(g); st = BANDS.map((f, i) => (g[i] ? { c: coef(f, g[i], rate), z: Array.from({ length: ch }, () => [0, 0]) } : null)).filter(Boolean); if (g[HALL]) { const h = hall.kindOf(g[HALL]); rv = hall.make(rate, h); rk = hall.ir(rate, h).k; } }
  };
  const work = async (ch, rate) => {
    const n = ch[0].length;
    if (!n) return;
    if (!en) await start(rate, Math.min(2, ch.length));
    const C = cfg.numberOfChannels, out = new Float32Array(n * C);
    for (let c = 0; c < C; c++) {
      const y = out.subarray(c * n, (c + 1) * n);
      y.set(ch[c]);
      if (ch.length > 2) for (let i = 0; i < n; i++) y[i] = 0.5 * y[i] + 0.35 * ch[2][i] + (ch.length >= 5 ? 0.35 * ch[ch.length - 2 + c][i] : 0);   // 5.1ch → 2ch
      if (st) {
        for (const f of st) {
          const [b0, b1, b2, a1, a2] = f.c, zz = f.z[c];
          let [z1, z2] = zz;
          for (let i = 0; i < n; i++) { const x = y[i], v = b0 * x + z1; z1 = b1 * x - a1 * v + z2; z2 = b2 * x - a2 * v; y[i] = v; }
          zz[0] = z1; zz[1] = z2;
        }
      }
    }
    if (rv) rv(out.subarray(0, n), out.subarray((C - 1) * n)).forEach((x, c) => { if (c < C) { const y = out.subarray(c * n, (c + 1) * n); for (let i = 0; i < n; i++) y[i] += x[i] * rk; } });   // 会場の響き
    for (let c = 0; c < C; c++) {
      const y = out.subarray(c * n, (c + 1) * n);
      if (st) for (let i = 0; i < n; i++) y[i] = soft(y[i] * k);
      const T = len * rate;
      if (fi && done < fi * rate) for (let i = 0; i < n; i++) { const p = (done + i) / (fi * rate); if (p < 1) y[i] *= Math.sin((p * Math.PI) / 2); }
      if (fo && done + n > T - fo * rate) for (let i = 0; i < n; i++) { const p = (T - done - i) / (fo * rate); if (p < 1) y[i] *= p <= 0 ? 0 : 1 - Math.cos((p * Math.PI) / 2); }
    }
    const d = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: n, numberOfChannels: C, timestamp: Math.round((done / rate) * 1e6), data: out });
    en.encode(d);
    d.close();
    done += n;
    while (en.encodeQueueSize > 24 && !err) await tick();
    if (err) throw fail('encode', err);
  };
  try {
    let last = performance.now(), shape = '';
    for await (const b of pcm(src, t0, t1, signal)) {
      if (!shape) {
        shape = b.rate + '/' + b.ch.length;
        if (b.rate !== 44100 && b.rate !== 48000 && src.kind !== 'pcm48') {   // めずらしい速さの音は、48kHz にそろえてから
          return await render(await to48(src), { t0, t1, g, fi, fo }, onProg, signal);
        }
      }
      await work(b.ch, b.rate);
      if (performance.now() - last > 40) { onProg?.(Math.min(0.99, done / b.rate / len)); await tick(); last = performance.now(); }
    }
    if (!en) throw fail('empty');
    await en.flush();
    if (err) throw fail('encode', err);
    if (!asc) throw fail('encode');
    const rate = cfg.sampleRate, all = sizes.length * 1024, pad = Math.max(0, Math.min(2112, all - done));   // はじめに入る、作る人の都合の無音
    const skip = pad >= 1024 ? Math.min(pad, 1024) : 0;
    const head = m4aHead({ entry: mp4aEntry(cfg.numberOfChannels, rate, esds(asc, cfg.bitrate / 1000)), scale: rate, sizes, durs, skip, keep: Math.min(all - skip, done) });
    onProg?.(1);
    return { blob: new Blob([head, ...parts], { type: 'audio/mp4' }), dur: Math.min(all - skip, done) / rate, ext: 'm4a' };
  } finally { if (en && en.state !== 'closed') en.close(); }
}
/** 48kHz の音にして、WAV のかわりに持つ（めずらしい速さのファイル用） */
async function to48(src) {
  if (src.dur > 1500) throw fail('big');
  const b = await decode(await (src.trk ? (await cut(src)).blob : src.file).arrayBuffer(), 48000), n = b.length, C = Math.min(2, b.numberOfChannels), o = new Float32Array(n * C);
  for (let c = 0; c < C; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) o[i * C + c] = x[i]; }
  const fmt = new Uint8Array(16), v = new DataView(fmt.buffer);
  v.setUint16(0, 3, true); v.setUint16(2, C, true); v.setUint32(4, 48000, true); v.setUint32(8, 48000 * C * 4, true); v.setUint16(12, C * 4, true); v.setUint16(14, 32, true);
  const L = (s, k) => { const h = new Uint8Array(8); for (let i = 0; i < 4; i++) h[i] = s.charCodeAt(i); new DataView(h.buffer).setUint32(4, k, true); return h; };
  return { file: new Blob([L('RIFF', 36 + o.byteLength), Uint8Array.of(87, 65, 86, 69), L('fmt ', 16), fmt, L('data', o.byteLength), o], { type: 'audio/wav' }), kind: 'pcm48', dur: b.duration, trk: null, video: false, tag: {} };
}
