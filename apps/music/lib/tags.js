// MagiMusic — ファイルに入っている曲の情報を読む（曲名・アーティスト・アルバム・ジャンル・年・メモ・歌詞・絵・ふりがな）
// ・MP3・AAC＝ID3（2.2・2.3・2.4 と、おしりの古い形）／FLAC・Ogg・Opus＝Vorbis comment／WAV＝LIST INFO と id3／AIFF＝ID3 と NAME（★ 2026-12-25。前は media.js の中で MP3・AAC だけ）
// ・MP4・M4A の箱（ilst）は media.js が読み、しあげ（neat）だけここを使う
// ・入れるかどうかは、画面のスイッチ（設定 tags）が決める。ここは読むだけ
const lat = new TextDecoder('latin1');
const u8t = (b) => new TextDecoder('utf-8').decode(b);
const be = (b, p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
const le = (b, p) => ((b[p + 3] << 24) | (b[p + 2] << 16) | (b[p + 1] << 8) | b[p]) >>> 0;
const s4 = (b, p) => lat.decode(b.subarray(p, p + 4));
const rd = async (f, a, z) => new Uint8Array(await f.slice(a, z).arrayBuffer());
const BIG = 24e6;   // これより大きい情報（絵）は読まない

/** 日本の古いファイルは、決まりとちがって Shift_JIS で書かれていることが多い */
function sjis(b) { if (b.every((c) => c < 128)) return lat.decode(b); try { return new TextDecoder('shift_jis', { fatal: true }).decode(b); } catch { return lat.decode(b); } }
/** どの字の決まりか書いていないもの：UTF-8 → Shift_JIS の順にためす */
const free = (b) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return sjis(b); } };

const GEN = 'Blues,Classic Rock,Country,Dance,Disco,Funk,Grunge,Hip-Hop,Jazz,Metal,New Age,Oldies,Other,Pop,R&B,Rap,Reggae,Rock,Techno,Industrial,Alternative,Ska,Death Metal,Pranks,Soundtrack,Euro-Techno,Ambient,Trip-Hop,Vocal,Jazz+Funk,Fusion,Trance,Classical,Instrumental,Acid,House,Game,Sound Clip,Gospel,Noise,AlternRock,Bass,Soul,Punk,Space,Meditative,Instrumental Pop,Instrumental Rock,Ethnic,Gothic,Darkwave,Techno-Industrial,Electronic,Pop-Folk,Eurodance,Dream,Southern Rock,Comedy,Cult,Gangsta,Top 40,Christian Rap,Pop/Funk,Jungle,Native American,Cabaret,New Wave,Psychadelic,Rave,Showtunes,Trailer,Lo-Fi,Tribal,Acid Punk,Acid Jazz,Polka,Retro,Musical,Rock & Roll,Hard Rock'.split(',');
/** ジャンルの番号 → 名前（番号だけの古い書き方） */
export const genre = (n) => (n === 12 ? '' : n === 146 ? 'J-Pop' : GEN[n] || '');
/** しあげ：余分な字を取る・年は4けた・並べ替え用の名前は、かなのときだけ */
export function neat(t) {
  const o = {};
  for (const k in t) if (k === 'art') o.art = t.art; else { const v = String(t[k] ?? '').replace(/^\ufeff/, '').replace(/\0/g, '').trim(); if (v) o[k] = v; }
  if (o.year) o.year = (/\d{4}/.exec(o.year) || [''])[0];
  if (o.genre) o.genre = o.genre.replace(/^\((\d+)\)\s*(.*)$/, (_, n, r) => r || genre(+n)).replace(/^\d+$/, (n) => genre(+n));
  if (!o.artist && o.band) o.artist = o.band;
  if (o.kana && !/^[\u3041-\u3096\u30a1-\u30fa\u30fc\u30fb\s\d!?！？a-z・\-.,'’&]*[\u3041-\u3096\u30a1-\u30fa][\u3041-\u3096\u30a1-\u30fa\u30fc\u30fb\s\d!?！？a-z・\-.,'’&]*$/i.test(o.kana)) delete o.kana;
  delete o.band;
  for (const k in o) if (!o[k]) delete o[k];
  return o;
}
const pic = (b, mime) => new Blob([b.slice()], { type: /^image\//.test(mime) ? mime : b[0] === 0x89 ? 'image/png' : 'image/jpeg' });

// ---------- ID3 ----------
const F3 = { TIT2: 'title', TPE1: 'artist', TPE2: 'band', TALB: 'album', TCON: 'genre', TYER: 'year', TDRC: 'year', TSOT: 'kana', TT2: 'title', TP1: 'artist', TP2: 'band', TAL: 'album', TCO: 'genre', TYE: 'year', TST: 'kana' };
/** 0xFF のあとに入れてある 0 を取る（unsynchronisation） */
function plain(b) { const o = new Uint8Array(b.length); let n = 0; for (let i = 0; i < b.length; i++) { o[n++] = b[i]; if (b[i] === 0xff && b[i + 1] === 0) i++; } return o.subarray(0, n); }
function text(x) {
  const e = x[0], y = x.subarray(1);
  return (e === 0 ? sjis(y) : e === 3 ? u8t(y) : new TextDecoder(e === 2 || y[0] === 0xfe ? 'utf-16be' : 'utf-16le').decode(y)).replace(/^\ufeff/, '');
}
/** 字の終わりの印（0）のつぎの場所 */
function past(x, q) { if (x[0] === 1 || x[0] === 2) { while (q + 1 < x.length && (x[q] || x[q + 1])) q += 2; return q + 2; } while (q < x.length && x[q]) q++; return q + 1; }
function v2(b) {
  const t = {};
  if (lat.decode(b.subarray(0, 3)) !== 'ID3' || b[3] < 2 || b[3] > 4) return t;
  const v = b[3], sy = (p) => (b[p] << 21) | (b[p + 1] << 14) | (b[p + 2] << 7) | b[p + 3];
  let end = Math.min(b.length, 10 + sy(6)), p = 10;
  if (b[5] & 128 && v < 4) { const y = plain(b.subarray(10, end)); b = new Uint8Array(10 + y.length); b.set(y, 10); end = b.length; }
  const H = v === 2 ? 6 : 10, L = v === 2 ? 3 : 4, id = (q) => lat.decode(b.subarray(q, q + L)), ok = (q) => q >= end - H || !b[q] || /^[A-Z0-9]+$/.test(id(q));
  if (v > 2 && b[5] & 64) p += v === 4 ? sy(10) : 4 + be(b, 10);
  while (p + H < end) {
    const k = id(p);
    if (!/^[A-Z0-9]+$/.test(k)) break;
    let n = v === 2 ? (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5] : v === 4 ? sy(p + 4) : be(b, p + 4);
    if (v === 4 && !ok(p + H + n) && ok(p + H + be(b, p + 4))) n = be(b, p + 4);   // 大きさの書き方をまちがえている 2.4（古い iTunes）
    if (n < 0 || p + H + n > end) break;
    let x = b.subarray(p + H, p + H + n);
    if (v === 4) { const f = b[p + 9]; if (f & 1) x = x.subarray(4); if (f & 2) x = plain(x); }
    if (x.length > 1) {
      if (F3[k]) { const l = text(x).split('\0').map((s) => s.trim()).filter(Boolean); t[F3[k]] ||= F3[k] === 'artist' ? l.join(', ') : l[0] || ''; }
      if (k === 'USLT' || k === 'ULT') { const q = past(x, 4), y = new Uint8Array(1 + Math.max(0, x.length - q)); y[0] = x[0]; y.set(x.subarray(q), 1); t.lyrics ||= text(y); }
      if (k === 'APIC' || k === 'PIC') {
        let q = 4, m = '';
        if (k === 'APIC') { q = 1; while (q < x.length && x[q]) q++; m = lat.decode(x.subarray(1, q)).toLowerCase(); q++; }
        const front = x[q] === 3, d = x.subarray(past(x, q + 1));
        if (d.length > 100 && m !== '-->' && (!t.art || front)) t.art = pic(d, m);
      }
    }
    p += H + n;
  }
  return t;
}
/** おしりの 128 バイト（いちばん古い形・1つ30字まで） */
function v1(b) {
  const p = b.length - 128, s = (a, n) => { const x = b.subarray(p + a, p + a + n), z = x.indexOf(0); return sjis(z < 0 ? x : x.subarray(0, z)); };
  return p < 0 || lat.decode(b.subarray(p, p + 3)) !== 'TAG' ? {} : { title: s(3, 30), artist: s(33, 30), album: s(63, 30), year: s(93, 4), genre: b[p + 127] < 255 ? genre(b[p + 127]) : '' };
}
/** b＝ファイル全部（か、ID3 の所だけ） */
export const id3 = (b) => { const o = neat(v1(b)); return { ...o, ...neat(v2(b)) }; };

// ---------- Vorbis comment（FLAC・Ogg・Opus） ----------
const FV = { TITLE: 'title', ARTIST: 'artist', ALBUMARTIST: 'band', 'ALBUM ARTIST': 'band', ALBUM: 'album', GENRE: 'genre', DATE: 'year', YEAR: 'year', TITLESORT: 'kana', LYRICS: 'lyrics', UNSYNCEDLYRICS: 'lyrics', COMMENT: 'memo', DESCRIPTION: 'memo' };
function picture(b) {
  const m = be(b, 4), d = 8 + m, n = d + 4 + be(b, d) + 16;
  return n + 4 > b.length ? null : { front: be(b, 0) === 3, blob: pic(b.subarray(n + 4, n + 4 + be(b, n)), lat.decode(b.subarray(8, d))) };
}
function vorbis(b) {
  const t = {};
  let p = 4 + le(b, 0), n = le(b, p);
  for (p += 4; n-- > 0 && p + 4 <= b.length;) {
    const z = le(b, p), x = b.subarray(p + 4, p + 4 + z), e = x.indexOf(61);
    p += 4 + z;
    if (e < 1) continue;
    const k = lat.decode(x.subarray(0, e)).toUpperCase(), v = u8t(x.subarray(e + 1));
    if (k === 'METADATA_BLOCK_PICTURE') { try { const q = picture(Uint8Array.from(atob(v.trim()), (c) => c.charCodeAt(0))); if (q && (!t.art || q.front)) t.art = q.blob; } catch { /* こわれた絵 */ } } else if (FV[k] === 'artist' && t.artist) t.artist += ', ' + v; else if (FV[k]) t[FV[k]] ||= v;
  }
  return t;
}
async function flac(f, p) {
  let t = {}, art = null, last = false;
  for (p += 4; !last && p + 4 < f.size;) {
    const h = await rd(f, p, p + 4), n = (h[1] << 16) | (h[2] << 8) | h[3], k = h[0] & 127;
    last = h[0] > 127;
    if ((k === 4 || k === 6) && n < BIG) { const b = await rd(f, p + 4, p + 4 + n); if (k === 4) t = { ...vorbis(b), ...t }; else { const q = picture(b); if (q && (!art || q.front)) art = q.blob; } }
    p += 4 + n;
  }
  return art ? { ...t, art } : t;
}
/** Ogg：音の流れの、2つ目のかたまりに情報がある */
async function ogg(f) {
  const b = await rd(f, 0, Math.min(f.size, BIG)), st = new Map();
  for (let p = 0; p + 27 < b.length && s4(b, p) === 'OggS';) {
    const id = be(b, p + 14), n = b[p + 26], x = st.get(id) || { l: [[]], ok: false };
    let q = p + 27 + n;
    st.set(id, x);
    for (let i = 0; i < n; i++) { const z = b[p + 27 + i]; x.l[x.l.length - 1].push(b.subarray(q, q + z)); q += z; if (z < 255) { x.l.push([]); if (x.l.length === 2) x.ok = /^(OpusHead|\x01vorbis)/.test(lat.decode(x.l[0][0].subarray(0, 8))); if (x.l.length === 3 && x.ok) { const y = new Uint8Array(x.l[1].reduce((a, c) => a + c.length, 0)); let w = 0; for (const c of x.l[1]) { y.set(c, w); w += c.length; } return vorbis(y.subarray(s4(y, 0) === 'Opus' ? 8 : 7)); } } }
    p = q;
  }
  return {};
}

// ---------- WAV・AIFF ----------
const FW = { INAM: 'title', IART: 'artist', IPRD: 'album', IGNR: 'genre', ICRD: 'year', ICMT: 'memo' };
function info(b) { const t = {}; for (let p = 4; p + 8 <= b.length;) { const n = le(b, p + 4), k = FW[s4(b, p)], x = b.subarray(p + 8, p + 8 + n), z = x.indexOf(0); if (k) t[k] ||= free(z < 0 ? x : x.subarray(0, z)); p += 8 + n + (n & 1); } return t; }
/** かたまりを順に見ていく。num＝大きさの読み方（WAV＝le・AIFF＝be） */
async function chunks(f, num) {
  let t = {};
  for (let p = 12, i = 0; p + 8 <= f.size && i < 200; i++) {
    const h = await rd(f, p, p + 12), k = s4(h, 0), n = num(h, 4), get = () => rd(f, p + 8, p + 8 + n);
    if (n < BIG) {
      if (k === 'LIST' && s4(h, 8) === 'INFO') t = { ...neat(info(await get())), ...t };
      if (/^id3 $/i.test(k)) t = { ...t, ...id3(await get()) };
      if (num === be && (k === 'NAME' || k === 'AUTH')) t[k === 'NAME' ? 'title' : 'artist'] ||= free(await get());
    }
    p += 8 + n + (n & 1);
  }
  return t;
}
/** MP3・MP4 のほかのファイルの情報。読めない・入っていないときは {} */
export async function other(f) {
  try {
    const h = await rd(f, 0, 12), k = s4(h, 0);
    if (k === 'RIFF') return neat(await chunks(f, le));
    if (k === 'FORM') return neat(await chunks(f, be));
    if (k === 'OggS') return neat(await ogg(f));
    const p = k.startsWith('ID3') ? 10 + ((h[6] << 21) | (h[7] << 14) | (h[8] << 7) | h[9]) : 0;   // 頭に ID3 が付いた FLAC
    if (s4(p ? await rd(f, p, p + 4) : h, 0) === 'fLaC') return { ...(p ? id3(await rd(f, 0, p)) : {}), ...neat(await flac(f, p)) };
  } catch (e) { console.warn('music tag', e); }
  return {};
}
