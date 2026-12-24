// MagiMusic — 音の入れ物を読む・作り直さずに切る・.m4a を作る（★ 2026-12-24）
// ・動画（MP4・MOV）の中の音のこまを、そのまま新しい .m4a へ写す＝音は悪くならない・速い
// ・読めるもの：MP4／MOV／M4A（AAC・ALAC・Opus・FLAC）・AAC（ADTS）・MP3・WAV。ほか（WebM・FLAC・Ogg など）は中身を開かず、ブラウザにまかせる（kind: 'other'）
// ・大きい動画でも、目次（moov）と音のこまの所だけを読む（全部は読まない）
// open(file) → { file, kind, video, dur, tag, trk } trk＝{ codec, ch, rate, scale, entry, desc, cs, O, N, D, off }
//   O・N・D＝こまの場所・大きさ・長さ（scale 分の1秒）・off＝「画面の時刻 ＋ off ＝ 音の時刻」（秒）

const lat = new TextDecoder('latin1');
const u32 = (b, p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
const u16 = (b, p) => (b[p] << 8) | b[p + 1];
const u64 = (b, p) => u32(b, p) * 4294967296 + u32(b, p + 4);
const cc = (b, p) => lat.decode(b.subarray(p, p + 4));
const rd = async (f, a, z) => new Uint8Array(await f.slice(a, z).arrayBuffer());
const fail = (code, why = code) => Object.assign(new Error(why), { code });

// ---------- MP4 の箱 ----------
function* boxes(b, p, end) {
  while (p + 8 <= end) {
    let n = u32(b, p), h = 8;
    const t = cc(b, p + 4);
    if (n === 1) { n = u64(b, p + 8); h = 16; } else if (n === 0) n = end - p;
    if (n < h || p + n > end) return;
    yield { t, s: p + h, e: p + n };
    p += n;
  }
}
const kid = (b, bx, t) => { if (bx) for (const k of boxes(b, bx.s, bx.e)) if (k.t === t) return k; return null; };
const path = (b, bx, ...ts) => ts.reduce((x, t) => x && kid(b, x, t), bx);

/** esds の中から、解く人に渡す設定（AudioSpecificConfig）と種類を取り出す */
function readEsds(b, bx) {
  let p = bx.s + 4, oti = 0x40, asc = null;
  while (p + 2 <= bx.e) {
    const tag = b[p++];
    let n = 0, c;
    do { c = b[p++]; n = (n << 7) | (c & 127); } while (c & 128 && p < bx.e);
    if (tag === 3) { const f = b[p + 2]; p += 3 + (f & 128 ? 2 : 0) + (f & 64 ? 1 + b[p + 3] : 0) + (f & 32 ? 2 : 0); }
    else if (tag === 4) { oti = b[p]; p += 13; }
    else if (tag === 5) { asc = b.slice(p, p + n); break; }
    else p += n;
  }
  return { oti, asc };
}
const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];

const COPY = { mp4a: 9, alac: 6, Opus: 7, fLaC: 5 };   // 作り直さずに写せるもの（数字＝選ぶ順。iPhone の動画は AAC と空間オーディオの2本が入っていることがある）
function readTrack(b, tk, mvScale, trex, moofs) {
  const tkhd = kid(b, tk, 'tkhd'), md = kid(b, tk, 'mdia'), mh = kid(b, md, 'mdhd');
  const id = u32(b, tkhd.s + (b[tkhd.s] ? 20 : 12)), scale = u32(b, mh.s + (b[mh.s] ? 20 : 12));
  const st = path(b, md, 'minf', 'stbl'), sd = kid(b, st, 'stsd');
  const e0 = sd.s + 8, en = u32(b, e0), codec = cc(b, e0 + 4), ver = u16(b, e0 + 16);
  let ch = u16(b, e0 + 24), rate = u16(b, e0 + 32);
  const T = { id, codec, ch, rate, scale, off: 0, desc: null, cs: '', entry: null, O: null, N: null, D: null };
  if (!COPY[codec]) return T;
  const inner = { s: e0 + 36 + (ver === 1 ? 16 : ver === 2 ? 36 : 0), e: e0 + en };
  if (codec === 'mp4a') {
    const es = kid(b, inner, 'esds') || path(b, inner, 'wave', 'esds');
    if (!es) { T.codec = 'mp4a?'; return T; }
    const { oti, asc } = readEsds(b, es);
    if (oti === 0x40 && asc && asc.length >= 2) {
      let aot = asc[0] >> 3;
      const si = ((asc[0] & 7) << 1) | (asc[1] >> 7), cn = (asc[1] >> 3) & 15;
      if (RATES[si]) rate = T.rate = RATES[si];
      if (cn >= 1 && cn <= 6) ch = T.ch = cn;
      if (aot > 30) aot = 2;
      T.cs = 'mp4a.40.' + aot;
      T.desc = asc;
    } else if (oti === 0x6b || oti === 0x69) T.cs = 'mp3';
    else { T.codec = 'mp4a?'; return T; }
    T.entry = mp4aEntry(ch, rate, box('esds', b.slice(es.s, es.e)));   // 動画の側の余分な箱を落とした、きれいな見出し
  } else {
    T.entry = b.slice(e0, e0 + en);
    const x = kid(b, inner, { alac: 'alac', Opus: 'dOps', fLaC: 'dfLa' }[codec]);
    T.cs = { alac: 'alac', Opus: 'opus', fLaC: 'flac' }[codec];
    if (x && codec === 'alac') T.desc = b.slice(x.s + 4, x.e);
  }
  // 目次：こまの場所・大きさ・長さ
  const O = [], N = [], D = [];
  const stts = kid(b, st, 'stts'), stsz = kid(b, st, 'stsz'), stsc = kid(b, st, 'stsc'), co = kid(b, st, 'stco') || kid(b, st, 'co64');
  const cnt = stsz ? u32(b, stsz.s + 8) : 0;
  if (cnt && co && stsc && stts) {
    const fix = u32(b, stsz.s + 4), nc = u32(b, co.s + 4), sn = u32(b, stsc.s + 4), tn = u32(b, stts.s + 4);
    let i = 0, k = 0, ti = 0, left = 0, d = 1024;
    for (let c = 1; c <= nc && i < cnt; c++) {
      while (k + 1 < sn && u32(b, stsc.s + 8 + (k + 1) * 12) <= c) k++;
      let o = co.t === 'stco' ? u32(b, co.s + 4 + c * 4) : u64(b, co.s + c * 8);
      for (let j = u32(b, stsc.s + 12 + k * 12); j-- && i < cnt; i++) {
        while (!left && ti < tn) { left = u32(b, stts.s + 8 + ti * 8); d = u32(b, stts.s + 12 + ti * 8); ti++; }
        if (left) left--;
        const n = fix || u32(b, stsz.s + 12 + i * 4);
        O.push(o); N.push(n); D.push(d);
        o += n;
      }
    }
  }
  // 細切れの動画（moof）
  for (const m of moofs) for (const tf of boxes(m.b, 8, m.b.length)) {
    const B = m.b, th = tf.t === 'traf' && kid(B, tf, 'tfhd');
    if (!th || u32(B, th.s + 4) !== id) continue;
    const fl = u32(B, th.s) & 0xffffff;
    let q = th.s + 8, base = m.at, dd = trex[id]?.d || 0, dz = trex[id]?.n || 0;
    if (fl & 1) { base = u64(B, q); q += 8; }
    if (fl & 2) q += 4;
    if (fl & 8) { dd = u32(B, q); q += 4; }
    if (fl & 16) dz = u32(B, q);
    let run = base;
    for (const r of boxes(B, tf.s, tf.e)) {
      if (r.t !== 'trun') continue;
      const f = u32(B, r.s) & 0xffffff, c = u32(B, r.s + 4);
      let w = r.s + 8;
      if (f & 1) { run = base + (u32(B, w) | 0); w += 4; }
      if (f & 4) w += 4;
      for (let i = 0; i < c; i++) {
        let d = dd, n = dz;
        if (f & 0x100) { d = u32(B, w); w += 4; }
        if (f & 0x200) { n = u32(B, w); w += 4; }
        if (f & 0x400) w += 4;
        if (f & 0x800) w += 4;
        O.push(run); N.push(n); D.push(d);
        run += n;
      }
    }
  }
  T.O = Float64Array.from(O); T.N = Uint32Array.from(N); T.D = Uint32Array.from(D);
  T.total = T.D.reduce((a, x) => a + x, 0);
  // ずらし（elst）：動画の0秒と、音の0秒のちがい
  const el = path(b, tk, 'edts', 'elst');
  if (el) {
    const v1 = b[el.s] === 1, n = u32(b, el.s + 4);
    let empty = 0;
    for (let i = 0, p = el.s + 8; i < n; i++, p += v1 ? 20 : 12) {
      const len = v1 ? u64(b, p) : u32(b, p), at = v1 ? (u32(b, p + 8) === 0xffffffff ? -1 : u64(b, p + 8)) : u32(b, p + 4) | 0;
      if (at < 0) { empty += len / mvScale; continue; }
      T.off = at / scale - empty;
      if (len) T.play = len / mvScale;
      break;
    }
  }
  return T;
}

async function openMp4(file) {
  let p = 0, moov = null;
  const moofs = [];
  while (p + 8 <= file.size) {
    const h = await rd(file, p, p + 16);
    let n = u32(h, 0);
    const t = cc(h, 4);
    if (n === 1) n = u64(h, 8); else if (n === 0) n = file.size - p;
    if (n < 8) break;
    if (t === 'moov') moov = await rd(file, p, p + n);
    else if (t === 'moof') moofs.push({ at: p, b: await rd(file, p, p + n) });
    p += n;
  }
  if (!moov) throw fail('broken');
  const root = [...boxes(moov, 0, moov.length)][0], mv = kid(moov, root, 'mvhd');
  const mvScale = u32(moov, mv.s + (moov[mv.s] ? 20 : 12)) || 1000;
  const mvDur = (moov[mv.s] ? u64(moov, mv.s + 24) : u32(moov, mv.s + 16)) / mvScale;
  const trex = {}, mvex = kid(moov, root, 'mvex');
  if (mvex) for (const x of boxes(moov, mvex.s, mvex.e)) if (x.t === 'trex') trex[u32(moov, x.s + 4)] = { d: u32(moov, x.s + 12), n: u32(moov, x.s + 16) };
  let video = false, has = false;
  const l = [];
  for (const tk of boxes(moov, root.s, root.e)) {
    if (tk.t !== 'trak') continue;
    const hd = path(moov, tk, 'mdia', 'hdlr'), kind = hd ? cc(moov, hd.s + 8) : '';
    if (kind === 'vide') { const h = kid(moov, tk, 'tkhd'); video = video || u32(moov, h.e - 8) > 0; }   // 音楽ファイルの絵（1枚だけの動画）は、大きさ0のことがある
    if (kind === 'soun') { has = true; l.push(readTrack(moov, tk, mvScale, trex, moofs)); }
  }
  if (!has) throw fail('noaudio');
  if (l.every((t) => t.codec === 'enca')) throw fail('drm');
  const trk = l.filter((t) => t.O && t.O.length).sort((a, b) => COPY[b.codec] - COPY[a.codec])[0] || null;
  const end = trk ? trk.total / trk.scale - trk.off : mvDur;
  return { file, kind: 'mp4', video, dur: video ? Math.max(mvDur, 0) || end : Math.min(trk?.play || end, end) || mvDur, tag: ilst(moov, path(moov, root, 'udta', 'meta')), trk };
}

// ---------- MP3・AAC（ADTS）・WAV ----------
const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
function mp3Head(b, p) {
  if (b[p] !== 0xff || (b[p + 1] & 0xe0) !== 0xe0) return null;
  const v = (b[p + 1] >> 3) & 3, ly = (b[p + 1] >> 1) & 3, bi = b[p + 2] >> 4, ri = (b[p + 2] >> 2) & 3;
  if (v === 1 || ly !== 1 || !bi || bi === 15 || ri === 3) return null;
  const rate = [44100, 48000, 32000][ri] >> (v === 3 ? 0 : v === 2 ? 1 : 2), spf = v === 3 ? 1152 : 576;
  return { v, rate, spf, ch: b[p + 3] >> 6 === 3 ? 1 : 2, n: Math.floor(((spf / 8) * (v === 3 ? BR1 : BR2)[bi] * 1000) / rate) + ((b[p + 2] >> 1) & 1) };
}
const xingAt = (h) => 4 + (h.v === 3 ? (h.ch === 1 ? 17 : 32) : h.ch === 1 ? 9 : 17);
async function openMp3(file, b0) {
  const b = await rd(file, 0, file.size);
  let p = 0;
  if (lat.decode(b0.subarray(0, 3)) === 'ID3') p = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) + (b[5] & 16 ? 10 : 0);
  const O = [], N = [];
  let h0 = null, bad = 0;
  while (p + 4 <= b.length && bad < 65536) {
    const h = mp3Head(b, p);
    if (!h || (h0 && h.rate !== h0.rate) || (!h0 && p + h.n + 4 < b.length && !mp3Head(b, p + h.n))) { p++; bad++; continue; }
    bad = 0;
    if (!h0) { h0 = h; const x = lat.decode(b.subarray(p + xingAt(h), p + xingAt(h) + 4)); if (x === 'Xing' || x === 'Info') { p += h.n; continue; } }
    if (p + h.n > b.length) break;
    O.push(p); N.push(h.n);
    p += h.n;
  }
  if (!O.length) return null;
  const trk = { codec: 'mp3', cs: 'mp3', ch: h0.ch, rate: h0.rate, scale: h0.rate, off: 0, desc: null, O: Float64Array.from(O), N: Uint32Array.from(N), D: new Uint32Array(O.length).fill(h0.spf), total: O.length * h0.spf };
  return { file, kind: 'mp3', video: false, dur: trk.total / trk.scale, tag: id3(b), trk };
}
async function openAdts(file) {
  const b = await rd(file, 0, file.size), O = [], N = [];
  let p = 0, asc = null, rate = 0, ch = 2;
  if (lat.decode(b.subarray(0, 3)) === 'ID3') p = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  while (p + 7 <= b.length && b[p] === 0xff && (b[p + 1] & 0xf6) === 0xf0) {
    const n = ((b[p + 3] & 3) << 11) | (b[p + 4] << 3) | (b[p + 5] >> 5), h = b[p + 1] & 1 ? 7 : 9;
    if (n <= h || p + n > b.length) break;
    if (!asc) { const aot = (b[p + 2] >> 6) + 1, si = (b[p + 2] >> 2) & 15; ch = ((b[p + 2] & 1) << 2) | (b[p + 3] >> 6); rate = RATES[si] || 44100; asc = Uint8Array.of((aot << 3) | (si >> 1), ((si & 1) << 7) | (ch << 3)); }
    O.push(p + h); N.push(n - h);
    p += n;
  }
  if (!asc) return null;
  const trk = { codec: 'mp4a', cs: 'mp4a.40.' + (asc[0] >> 3), ch: ch || 2, rate, scale: rate, off: 0, desc: asc, entry: mp4aEntry(ch || 2, rate, esds(asc)), O: Float64Array.from(O), N: Uint32Array.from(N), D: new Uint32Array(O.length).fill(1024), total: O.length * 1024 };
  return { file, kind: 'aac', video: false, dur: trk.total / rate, tag: id3(b), trk };
}
async function openWav(file) {
  const L = async (p) => { const v = new DataView(await file.slice(p, p + 8).arrayBuffer()); return [lat.decode(new Uint8Array(v.buffer, 0, 4)), v.getUint32(4, true)]; };
  let p = 12, fmt = null;
  while (p + 8 <= file.size) {
    const [t, n] = await L(p);
    if (t === 'fmt ') fmt = await rd(file, p + 8, p + 8 + n);
    if (t === 'data' && fmt) {
      const v = new DataView(fmt.buffer), rate = v.getUint32(4, true), ba = v.getUint16(12, true), len = Math.min(n || Infinity, file.size - p - 8);
      if (!rate || !ba) return null;
      return { file, kind: 'wav', video: false, dur: len / ba / rate, tag: {}, trk: null, wav: { fmt, at: p + 8, len, ba, rate } };
    }
    p += 8 + n + (n & 1);
  }
  return null;
}
const wavHead = (fmt, n) => { const v = new DataView(new ArrayBuffer(28 + fmt.length)), S = (p, s) => { for (let i = 0; i < 4; i++) v.setUint8(p + i, s.charCodeAt(i)); }; S(0, 'RIFF'); v.setUint32(4, 20 + fmt.length + n, true); S(8, 'WAVE'); S(12, 'fmt '); v.setUint32(16, fmt.length, true); new Uint8Array(v.buffer).set(fmt, 20); S(20 + fmt.length, 'data'); v.setUint32(24 + fmt.length, n, true); return new Uint8Array(v.buffer); };

/** ファイルを開く。だめなとき：code＝'noaudio'（音が入っていない）・'drm'（コピーガード）・'broken'・'empty' */
export async function open(file) {
  if (!file || !file.size) throw fail('empty');
  const h = await rd(file, 0, 64), t4 = cc(h, 4), t0 = cc(h, 0), video = /^video\//.test(file.type || '') || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(file.name || '');
  let r = null;
  if (['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip', 'pnot'].includes(t4)) r = await openMp4(file);
  else if (t0 === 'RIFF' && cc(h, 8) === 'WAVE') r = await openWav(file);
  else if (t0.startsWith('ID3') || (h[0] === 0xff && (h[1] & 0xe0) === 0xe0)) r = (h[0] === 0xff && (h[1] & 0xf6) === 0xf0 ? null : await openMp3(file, h)) || (await openAdts(file));
  return r || { file, kind: 'other', video, dur: 0, tag: {}, trk: null };
}

// ---------- .m4a を作る ----------
const enc = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const n4 = (n) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n), n2 = (n) => Uint8Array.of(n >>> 8, n);
function cat(...a) {
  a = a.flat().map((x) => (typeof x === 'string' ? enc(x) : typeof x === 'number' ? n4(x) : x));
  const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0));
  let p = 0;
  for (const x of a) { o.set(x, p); p += x.length; }
  return o;
}
function box(t, ...c) { const b = cat(...c); return cat(b.length + 8, t, b); }
const z = (n) => new Uint8Array(n), MAT = () => cat(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
export function esds(asc, kbps = 192) {
  const d5 = cat(Uint8Array.of(5, asc.length), asc), d4 = cat(Uint8Array.of(4, 13 + d5.length, 0x40, 0x15, 0, 0, 0), kbps * 1000, kbps * 1000, d5);
  return box('esds', 0, cat(Uint8Array.of(3, 3 + d4.length + 3, 0, 1, 0), d4, Uint8Array.of(6, 1, 2)));
}
export function mp4aEntry(ch, rate, cfg) { return box('mp4a', z(6), n2(1), z(8), n2(ch), n2(16), z(4), n2(rate > 65535 ? 0 : rate), z(2), cfg); }

const PER = 21;   // 1つのかたまりに入れるこまの数（音楽ファイルのふつうの形）
/** 見出し（mdat の手前まで）を作る。tag＝{ title, artist, album, genre, year, memo, lyrics, art: { b, mime } } */
export function m4aHead({ entry, scale, sizes, durs, tag = {}, skip = 0, keep = 0 }) {
  const N = sizes.length, total = durs.reduce((a, b) => a + b, 0), bytes = sizes.reduce((a, b) => a + b, 0), play = keep || total - skip;
  const rl = [];
  for (const d of durs) { const l = rl[rl.length - 1]; if (l && l[1] === d) l[0]++; else rl.push([1, d]); }
  const at = [];
  for (let i = 0, o = 0; i < N; i++) { if (i % PER === 0) at.push(o); o += sizes[i]; }
  const last = N % PER, sc = !last || N < PER ? [[1, Math.min(N, PER), 1]] : [[1, PER, 1], [at.length, last, 1]];
  const it = (k, t, v) => box(k, box('data', t, 0, v)), U = (s) => new TextEncoder().encode(s);
  const il = [['\xa9nam', tag.title], ['\xa9ART', tag.artist], ['\xa9alb', tag.album], ['\xa9gen', tag.genre], ['\xa9day', tag.year], ['\xa9cmt', tag.memo], ['\xa9lyr', tag.lyrics]].filter((x) => x[1]).map(([k, v]) => it(k, 1, U(String(v))));
  if (tag.art) il.push(it('covr', tag.art.mime === 'image/png' ? 14 : 13, tag.art.b));
  const udta = il.length ? box('udta', box('meta', 0, box('hdlr', 0, 0, 'mdir', 'appl', z(9)), box('ilst', ...il))) : z(0);
  const ftyp = box('ftyp', 'M4A ', 0x200, 'M4A mp42isom');
  const u32s = (l) => { const o = new Uint8Array(l.length * 4), v = new DataView(o.buffer); for (let i = 0; i < l.length; i++) v.setUint32(i * 4, l[i]); return o; };
  const sz = u32s(sizes);
  const moov = (base) => box('moov',
    box('mvhd', 0, 0, 0, scale, play, 0x10000, n2(0x100), z(10), MAT(), z(24), 2),
    box('trak', box('tkhd', 7, 0, 0, 1, 0, play, z(8), n2(0), n2(0), n2(0x100), n2(0), MAT(), 0, 0), box('edts', box('elst', 0, 1, play, skip, 0x10000)),
      box('mdia', box('mdhd', 0, 0, 0, scale, total, n2(0x55c4), n2(0)), box('hdlr', 0, 0, 'soun', z(12), z(1)),
        box('minf', box('smhd', 0, 0), box('dinf', box('dref', 0, 1, box('url ', 1))),
          box('stbl', box('stsd', 0, 1, entry), box('stts', 0, rl.length, u32s(rl.flat())), box('stsc', 0, sc.length, u32s(sc.flat())), box('stsz', 0, 0, N, sz), box('stco', 0, at.length, u32s(at.map((o) => o + base))))))), udta);
  const len = moov(0).length;
  return cat(ftyp, moov(ftyp.length + len + 8), bytes + 8, 'mdat');
}

/** こま i〜j の中身を読む → 1つにつながった Uint8Array（となりあう所はまとめて読む） */
export async function packets(src, i, j) {
  const { O, N } = src.trk, out = [];
  let parts = [], o = -1, e = -1;
  const flush = async () => { if (parts.length) { out.push(new Uint8Array(await new Blob(parts).arrayBuffer())); parts = []; } };
  for (let k = i; k < j; k++) {
    if (O[k] === e) { e += N[k]; continue; }
    if (o >= 0) { parts.push(src.file.slice(o, e)); if (parts.length >= 400) await flush(); }
    o = O[k]; e = o + N[k];
  }
  if (o >= 0) parts.push(src.file.slice(o, e));
  await flush();
  return out.length === 1 ? out[0] : cat(...out);
}
/** 画面の時刻 t0〜t1（秒）に入るこま → { i, j, skip（はじめの余分・scale）, keep（鳴らす長さ・scale） } */
export function range(src, t0 = 0, t1 = Infinity) {
  const T = src.trk, a = Math.max(0, Math.round((t0 + T.off) * T.scale)), b = Math.min(T.total, t1 === Infinity ? T.total : Math.round((t1 + T.off) * T.scale));
  let t = 0, i = -1, j = 0, first = 0;
  for (let k = 0; k < T.D.length; k++) {
    if (t >= b) break;
    if (i < 0 && t + T.D[k] > a) { i = k; first = t; }
    t += T.D[k];
    j = k + 1;
  }
  if (i < 0 || b <= a) return null;
  // 前のこまを少し足す（はじめのこまは、前のこまが無いと正しい音にならない）。足したぶんは鳴らさない印を付ける
  for (let n = T.codec === 'mp3' ? 3 : 2; n-- && i > 0;) { i--; first -= T.D[i]; }
  return { i, j, first, skip: a - first, keep: b - a };
}

/** t0〜t1（秒）を、作り直さずに切り出す → { blob, dur, ext }。写せない形のときは null（pcm.js の render で作り直す） */
export async function cut(src, t0 = 0, t1 = Infinity, tag) {
  if (src.wav) {
    const w = src.wav, a = Math.round(t0 * w.rate) * w.ba, b = Math.min(w.len, t1 === Infinity ? w.len : Math.round(t1 * w.rate) * w.ba);
    if (b <= a) return null;
    return { blob: new Blob([wavHead(w.fmt, b - a), await src.file.slice(w.at + a, w.at + b).arrayBuffer()], { type: 'audio/wav' }), dur: (b - a) / w.ba / w.rate, ext: 'wav' };
  }
  const T = src.trk, r = T && range(src, t0, t1);
  if (!r) return null;
  if (T.codec === 'mp3') {
    const n = r.j - r.i, data = await packets(src, r.i, r.j);
    return { blob: new Blob([xing(data, T, src, r), data], { type: 'audio/mpeg' }), dur: (n * T.D[0]) / T.scale, ext: 'mp3' };
  }
  const head = m4aHead({ entry: T.entry, scale: T.scale, sizes: Array.from(T.N.subarray(r.i, r.j)), durs: Array.from(T.D.subarray(r.i, r.j)), tag, skip: r.skip, keep: r.keep });
  return { blob: new Blob([head, await packets(src, r.i, r.j)], { type: 'audio/mp4' }), dur: r.keep / T.scale, ext: 'm4a' };
}
/** 切った MP3 の頭に付ける目次（これが無いと、長さと早送りの場所がずれる） */
function xing(data, T, src, r) {
  const h = mp3Head(data, 0);
  if (!h) return new Uint8Array(0);
  const hd = data.slice(0, 4), n = r.j - r.i;
  hd[1] |= 1;   // 検査の数字なし
  // 目次が入る大きさのこまにする（まわりと同じ速さでは足りないことがある）
  let f = null;
  for (let bi = 1; bi < 15; bi++) { const q = hd.slice(); q[2] = (bi << 4) | (q[2] & 0x0c); const y = mp3Head(q, 0); if (y && y.n >= xingAt(y) + 120) { f = y; hd[2] = q[2]; break; } }
  if (!f) return new Uint8Array(0);
  const o = new Uint8Array(f.n), v = new DataView(o.buffer), p = xingAt(f), total = f.n + data.length;
  o.set(hd); o.set(enc('Xing'), p);
  v.setUint32(p + 4, 7); v.setUint32(p + 8, n); v.setUint32(p + 12, total);
  let pos = f.n, k = 0;
  for (let i = 0; i < 100; i++) { const to = Math.floor((i * n) / 100); while (k < to) pos += T.N[r.i + k++]; o[p + 16 + i] = Math.min(255, Math.floor((pos * 256) / total)); }
  return o;
}

// ---------- 曲の情報（ファイルに入っているもの） ----------
const u8t = (b) => new TextDecoder('utf-8').decode(b);
function ilst(b, meta) {
  if (!meta) return {};
  const m = cc(b, meta.s + 4) === 'hdlr' ? meta : { s: meta.s + 4, e: meta.e }, il = kid(b, m, 'ilst'), t = {};
  if (!il) return t;
  const K = { '\xa9nam': 'title', '\xa9ART': 'artist', '\xa9alb': 'album', '\xa9gen': 'genre', '\xa9day': 'year', '\xa9cmt': 'memo', '\xa9lyr': 'lyrics' };
  for (const x of boxes(b, il.s, il.e)) {
    const d = kid(b, x, 'data');
    if (!d) continue;
    if (K[x.t]) t[K[x.t]] = u8t(b.subarray(d.s + 8, d.e)).trim();
    if (x.t === 'covr') t.art = new Blob([b.slice(d.s + 8, d.e)], { type: u32(b, d.s) === 14 ? 'image/png' : 'image/jpeg' });
  }
  if (t.year) t.year = (/\d{4}/.exec(t.year) || [''])[0];
  return t;
}
function id3(b) {
  const t = {};
  if (lat.decode(b.subarray(0, 3)) !== 'ID3' || b[3] < 3) return t;
  const v4 = b[3] === 4, sy = (p) => (b[p] << 21) | (b[p + 1] << 14) | (b[p + 2] << 7) | b[p + 3], end = Math.min(b.length, 10 + sy(6));
  const text = (x) => { const e = x[0], y = x.subarray(1); return (e === 0 ? sjis(y) : e === 3 ? u8t(y) : new TextDecoder(e === 2 ? 'utf-16be' : y[0] === 0xfe ? 'utf-16be' : 'utf-16le').decode(y)).replace(/^\ufeff/, ''); };
  const K = { TIT2: 'title', TPE1: 'artist', TALB: 'album', TCON: 'genre', TYER: 'year', TDRC: 'year' };
  for (let p = 10 + (b[5] & 64 ? 4 + u32(b, 10) : 0); p + 10 < end;) {
    const k = cc(b, p), n = v4 ? sy(p + 4) : u32(b, p + 4);
    if (!/^[A-Z0-9]{4}$/.test(k) || !n || p + 10 + n > end) break;
    const x = b.subarray(p + 10, p + 10 + n);
    if (K[k]) t[K[k]] ||= text(x).replace(/\0[\s\S]*$/, '').trim();
    if (k === 'USLT') { const wide = x[0] === 1 || x[0] === 2; let q = 4; if (wide) { while (q + 1 < n && (x[q] || x[q + 1])) q += 2; q += 2; } else { while (q < n && x[q]) q++; q++; } t.lyrics = text(cat(x.slice(0, 1), x.slice(q))).replace(/\0+$/, '').trim(); }
    if (k === 'APIC') {
      let q = 1;
      while (q < n && x[q]) q++;
      const mime = lat.decode(x.subarray(1, q)) || 'image/jpeg';
      q += 2;
      if (x[0] === 1 || x[0] === 2) { while (q + 1 < n && (x[q] || x[q + 1])) q += 2; q += 2; } else { while (q < n && x[q]) q++; q++; }
      t.art = new Blob([x.slice(q)], { type: mime.includes('/') ? mime : 'image/' + mime.toLowerCase() });
    }
    p += 10 + n;
  }
  if (t.year) t.year = (/\d{4}/.exec(t.year) || [''])[0];
  if (/^\(\d+\)$/.test(t.genre || '')) t.genre = '';
  return t;
}
/** 日本の古い MP3 は、決まりとちがって Shift_JIS で書かれていることが多い */
function sjis(b) { if (b.every((c) => c < 128)) return lat.decode(b); try { return new TextDecoder('shift_jis', { fatal: true }).decode(b); } catch { return lat.decode(b); } }
