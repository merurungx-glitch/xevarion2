// MagiMusic — 曲の台帳：登録・まとめて直す・プレイリスト・イコライザの形・歌詞・控え（★ 2026-12-24）
// ・アカウントごと（uid）に分けて、この端末の中だけにしまう（db.js）。サインアウトしても消さない
import * as db from './db.js';
import * as art from './art.js';
import * as pcm from './pcm.js';
import * as zip from './zip.js';
import { open, cut } from './media.js';
import { PRESETS, clean as cleanG, isFlat } from './eq.js';

const DEF = { eqOn: false, eq: 'flat', g: PRESETS[0].g, eqMode: 'auto', rate: 1, vol: 1, rep: 'off', shuf: false, sort: 'new', lyBig: false, fcLy: false, lvC: 'rain', soft: null, lev: true, tags: true, nap: null };
export const S = { uid: '', ready: false, songs: new Map(), lists: [], eqs: [], set: { ...DEF } };
const subs = new Set();
export function on(fn) { subs.add(fn); return () => subs.delete(fn); }
const emit = (what, x) => subs.forEach((f) => { try { f(what, x); } catch (e) { console.error(e); } });
const uidNew = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('x2-music') : null;   // 同じ端末のほかのタブ
export const tell = (m) => bc?.postMessage(m);
if (bc) bc.onmessage = (e) => { if (e.data === 'lib' && S.uid) load(S.uid); else emit('tab', e.data); };

// ---------- 読む ----------
const urls = new Map();   // 絵の番号 → URL
const kv = (k) => `${S.uid}:${k}`;
export async function load(uid) {
  S.uid = uid;
  S.ready = false;
  const l = uid ? await db.songsOf(uid) : [];
  const [lists, eqs, set] = uid ? await Promise.all(['lists', 'eqs', 'set'].map((k) => db.get('kv', `${uid}:${k}`))) : [];
  if (S.uid !== uid) return;
  S.songs = new Map(l.map((s) => [s.id, s]));
  S.lists = lists || [];
  S.eqs = eqs || [];
  S.set = { ...DEF, ...(set || {}) };
  for (const a of new Set([...l, ...S.lists].map((s) => s.art).filter(Boolean))) if (!urls.has(a)) { const b = await db.get('art', a); if (b) urls.set(a, URL.createObjectURL(b)); }
  if (S.uid !== uid) return;
  S.ready = true;
  emit('lib');
}
export const get = (id) => S.songs.get(id) || null;
export const all = () => [...S.songs.values()];
export const artOf = (s, big = false) => (s && s.art && urls.get(s.art)) || art.url(s?.ak || '0-0', big);
export const colOf = (s) => (s && s.art && urls.has(s.art) && s.col) || art.colOf(s?.ak || '0-0');

// ---------- 書く ----------
const LEN = { title: 120, kana: 120, artist: 120, album: 120, genre: 60, year: 4, memo: 1000 };
/** 人が入れた情報を、決まった形にそろえる */
export function tidy(m) {
  const o = {};
  for (const k in LEN) if (k in m) o[k] = String(m[k] ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, LEN[k]);
  if ('year' in o && !/^\d{4}$/.test(o.year)) o.year = '';
  return o;
}
async function putSongs(l) { await db.tx('songs', 'readwrite', (o) => { l.forEach((s) => o.put(s)); }); l.forEach((s) => S.songs.set(s.id, s)); }
async function putArt(a) { const id = uidNew(); await db.put('art', a.blob, id); urls.set(id, URL.createObjectURL(a.blob)); return id; }
async function sweepArt() {
  const used = new Set([...(await db.allSongs()), ...S.lists].map((s) => s.art).filter(Boolean));
  for (const k of await db.tx('kv', 'readonly', (o) => o.getAllKeys())) if (/:lists$/.test(k)) for (const x of (await db.get('kv', k)) || []) if (x.art) used.add(x.art);   // プレイリストの絵（ほかのアカウントの分も残す）
  const ks = await db.tx('art', 'readonly', (o) => o.getAllKeys());
  const old = ks.filter((k) => !used.has(k));
  if (old.length) await db.del('art', old);
  old.forEach((k) => { const u = urls.get(k); if (u) { urls.delete(k); setTimeout(() => URL.revokeObjectURL(u), 3000); } });
}
let asked = false;
/** 曲をしまう。f＝{ blob, dur, ext }・m＝情報・a＝絵 { blob, col } か null */
export async function add(f, m, a) {
  if (!asked) { asked = true; db.keep(); }
  const id = uidNew(), t = tidy({ title: '', kana: '', artist: '', album: '', genre: '', year: '', memo: '', ...m });
  t.title ||= '名前のない曲';
  const s = { id, uid: S.uid, ...t, ak: art.keyOf(m.ak || t.title + id), art: '', col: null, dur: f.dur, size: f.blob.size, ext: f.ext, rev: 1, at: Date.now(), n: 0, last: 0, fav: !!m.fav, eq: null, ly: m.ly || null };
  if (/^[0-5]-[0-7]$/.test(m.ak || '')) s.ak = m.ak;
  const artId = a ? await putArt(a) : '';
  s.art = artId;
  s.col = a ? a.col : null;
  try {
    await db.tx(['songs', 'audio'], 'readwrite', (o, au) => { au.put(f.blob, id); o.put(s); });
  } catch (e) { if (artId) db.del('art', artId).catch(() => {}); throw db.isFull(e) ? Object.assign(e, { code: 'full' }) : e; }
  S.songs.set(id, s);
  tell('lib');
  emit('lib');
  return s;
}
/** 何曲かまとめて直す。p＝情報（あるものだけ）・fav・eq・ly・ak */
export async function edit(ids, p, a) {
  const t = tidy(p), l = [], artId = a ? await putArt(a) : null;
  for (const id of ids) {
    const s = get(id);
    if (!s) continue;
    const n = { ...s, ...t };
    if ('title' in t && !t.title) n.title = s.title;
    for (const k of ['fav', 'eq', 'ly', 'n', 'last']) if (k in p) n[k] = p[k];
    if (p.ak) { n.ak = p.ak; n.art = ''; n.col = null; }
    if (artId) { n.art = artId; n.col = a.col; }
    l.push(n);
  }
  await putSongs(l);
  if (artId || p.ak) sweepArt().catch(() => {});
  tell('lib');
  emit('lib', ids);
}
/** 音を入れかえる（切り抜きなおし）。t0＝前の音の何秒から始まるか（歌詞の時刻もずらす） */
export async function swap(id, f, t0 = 0) {
  const s = get(id);
  if (!s) return;
  const n = { ...s, dur: f.dur, size: f.blob.size, ext: f.ext, rev: s.rev + 1 };
  if (s.ly) n.ly = { l: s.ly.l.map(([t, x]) => [t === null ? null : Math.max(0, Math.round((t - t0) * 100) / 100), x]) };
  await db.tx(['songs', 'audio'], 'readwrite', (o, au) => { au.put(f.blob, id); o.put(n); });
  S.songs.set(id, n);
  dropBake([id]);
  tell('lib');
  emit('lib', [id]);
  emit('swap', id);
}
export async function remove(ids) {
  await db.tx(['songs', 'audio'], 'readwrite', (o, au) => ids.forEach((id) => { o.delete(id); au.delete(id); }));
  ids.forEach((id) => S.songs.delete(id));
  if (S.lists.some((x) => x.songs.some((i) => ids.includes(i)))) { S.lists = S.lists.map((x) => ({ ...x, songs: x.songs.filter((i) => !ids.includes(i)) })); await db.put('kv', S.lists, kv('lists')); }
  dropBake(ids);
  sweepArt().catch(() => {});
  tell('lib');
  emit('gone', ids);
  emit('lib');
}
const dropBake = (ids) => db.tx('bake', 'readwrite', (o) => { const q = o.getAllKeys(); q.onsuccess = () => q.result.forEach((k) => { if (ids.includes(String(k).split('|')[0])) o.delete(k); }); }).catch(() => {});
export const dropBakes = () => db.tx('bake', 'readwrite', (o) => { o.clear(); });
let setT = 0;
export function set(p, quiet = false) {
  S.set = { ...S.set, ...p };
  clearTimeout(setT);
  const k = kv('set');
  setT = setTimeout(() => db.put('kv', S.set, k).catch(() => {}), 250);
  if (!quiet) emit('set', p);
}

// ---------- プレイリスト ----------
export const AUTO = [
  { id: 'a:fav', name: 'お気に入り', pick: (l) => l.filter((s) => s.fav).sort((a, b) => b.at - a.at) },
  { id: 'a:most', name: 'よく聴く', pick: (l) => l.filter((s) => s.n > 0).sort((a, b) => b.n - a.n || b.last - a.last).slice(0, 25) },
  { id: 'a:new', name: '最近入れた', pick: (l) => l.slice().sort((a, b) => b.at - a.at).slice(0, 30) },
  { id: 'a:last', name: '最近聴いた', pick: (l) => l.filter((s) => s.last).sort((a, b) => b.last - a.last).slice(0, 30) },
];
export function lists() { const l = all(); return [...AUTO.map((a) => ({ id: a.id, name: a.name, auto: true, songs: a.pick(l).map((s) => s.id) })), ...S.lists]; }
export const listOf = (id) => lists().find((x) => x.id === id) || null;
async function saveLists(l) { S.lists = l; await db.put('kv', l, kv('lists')); tell('lib'); emit('lib'); }
export async function listNew(name, songs = []) { const x = { id: 'p' + uidNew(), name: String(name).trim().slice(0, 60) || 'プレイリスト', songs: [...new Set(songs)], sleep: 0, at: Date.now() }; await saveLists([...S.lists, x]); return x; }
export const listEdit = (id, p) => saveLists(S.lists.map((x) => (x.id === id ? { ...x, ...p } : x)));
export async function listAdd(id, ids) { const x = S.lists.find((y) => y.id === id), add = ids.filter((i) => !x.songs.includes(i)); if (add.length) await listEdit(id, { songs: [...x.songs, ...add] }); return add.length; }
export async function listDel(id) { await saveLists(S.lists.filter((x) => x.id !== id)); sweepArt().catch(() => {}); }
/** プレイリストに付けた絵の URL（付けていなければ ''＝はじめの曲の絵を出す） */
export const listArt = (x, big = false) => (x?.art && urls.get(x.art)) || (x?.ak ? art.url(x.ak, big) : '');
/** プレイリストの絵を決める：{ pic: { blob, col } }・{ ak: 自動のデザイン }・{ song: 曲の id }・{}＝はじめの曲の絵にもどす・{ keep }＝いまの絵のまま。
 *  all＝中の曲にも同じ絵を付ける（★ 2026-12-25 ご要望） */
export async function listPic(id, { pic, ak = '', song = '', keep = false, all = false } = {}) {
  const s = song && get(song);
  if (!keep) await listEdit(id, pic ? { art: await putArt(pic), col: pic.col, ak: '' } : s ? { art: s.art || '', col: s.col, ak: s.art ? '' : s.ak } : { art: '', col: null, ak });
  if (all) {
    const x = S.lists.find((y) => y.id === id), l = x.songs.map(get).filter(Boolean), w = x.art || x.ak ? x : l[0];
    await putSongs(l.map((t) => ({ ...t, art: w.art || '', col: w.art ? w.col || null : null, ak: w.art ? t.ak : w.ak })));
    tell('lib');
    emit('lib', l.map((t) => t.id));
  }
  sweepArt().catch(() => {});
}

// ---------- イコライザ ----------
export const presets = () => [...PRESETS, ...S.eqs];
/** この曲に効かせる形（10の数字）。効かせないときは null */
export function eqFor(s) {
  if (!S.set.eqOn) return null;
  const g = s?.eq || S.set.g;
  return isFlat(g) ? null : cleanG(g);
}
export async function eqSave(name, g) { const x = { id: 'u' + uidNew(), name: String(name).trim().slice(0, 16) || 'じぶんの形', g: cleanG(g), own: true }; S.eqs = [...S.eqs, x]; await db.put('kv', S.eqs, kv('eqs')); set({ eq: x.id, g: x.g }); return x; }
export async function eqDel(id) { S.eqs = S.eqs.filter((x) => x.id !== id); await db.put('kv', S.eqs, kv('eqs')); emit('set', {}); }

// ---------- 歌詞 ----------
const TAG = /^\s*((?:\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]\s*)+)(.*)$/;
/** 貼り付けた文字 → 行（[時刻つきの .lrc の形] もそのまま読む）。old＝前の歌詞（同じ行は、付けた時刻を引きつぐ） */
export function lyParse(text, old) {
  let off = 0, any = false;
  const l = [];
  for (const raw of String(text || '').replace(/\r\n?/g, '\n').slice(0, 40000).split('\n')) {
    const h = /^\s*\[(ar|ti|al|by|offset|length|re|ve|au|la|id)\s*:(.*)\]\s*$/i.exec(raw);
    if (h) { if (/offset/i.test(h[1])) off = (Number(h[2]) || 0) / 1000; continue; }
    const m = TAG.exec(raw);
    if (!m) { l.push([null, raw.trim().slice(0, 300)]); continue; }
    any = true;
    for (const t of m[1].matchAll(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)) l.push([Math.max(0, +t[1] * 60 + +t[2] + (t[3] ? +t[3] / 10 ** t[3].length : 0) - off), m[2].replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim().slice(0, 300)]);
  }
  if (any) {   // 時刻の順にならべる。時刻のない行（空の行など）は、すぐ前の行についていく
    let k = 0;
    const o = l.map((x, i) => [(k = x[0] ?? k), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    o.forEach((x, i) => { l[i] = x[2]; });
  }
  while (l.length && !l[0][1]) l.shift();
  while (l.length && !l[l.length - 1][1]) l.pop();
  const r = any ? l : l.filter((x, i) => x[1] || l[i - 1]?.[1]);
  if (!any && old?.l) { let p = 0; for (const x of r) { const k = old.l.findIndex((o, i) => i >= p && o[1] === x[1]); if (k >= 0) { x[0] = old.l[k][0]; p = k + 1; } } }
  return r.length ? { l: r } : null;
}
const mmss = (t) => `[${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}]`;
export const lyText = (ly, timed = false) => (ly ? ly.l.map(([t, x]) => (timed && t !== null ? mmss(t) : '') + x).join('\n') : '');

// ---------- 取りこむ ----------
/** 端末が鳴らせる形か、読みこんで確かめる（だめ＝false。待っても分からないときは、鳴らせるとみなす） */
const plays = (blob) => new Promise((r) => {
  const a = new Audio(), u = URL.createObjectURL(blob), end = (v) => { clearTimeout(t); a.removeAttribute('src'); a.load(); URL.revokeObjectURL(u); r(v); }, t = setTimeout(() => end(true), 3500);
  a.preload = 'metadata';
  a.onloadedmetadata = () => end(true);
  a.onerror = () => end(false);
  a.src = u;
});
/** 開いたファイル（media.open）の t0〜t1 を、しまえる音にする → { blob, dur, ext } */
export async function take(src, { t0 = 0, t1 = Infinity, fi = 0, fo = 0, aac = false } = {}, onProg, signal) {
  const whole = t0 <= 0.02 && t1 >= src.dur - 0.05, need = fi > 0 || fo > 0 || aac;
  if (!need) {
    let f = null;
    if (whole && !src.video && src.kind !== 'mp4' && src.kind !== 'aac') { const ext = (/\.([a-z0-9]{2,4})$/i.exec(src.file.name || '') || [0, src.kind === 'other' ? 'm4a' : src.kind])[1].toLowerCase(); f = { blob: new Blob([await src.file.arrayBuffer()], { type: src.file.type || { mp3: 'audio/mpeg', wav: 'audio/wav' }[src.kind] || 'audio/' + ext }), dur: src.dur, ext }; } else f = await cut(src, whole ? 0 : t0, whole ? Infinity : t1);
    if (f && f.dur > 0 && (await plays(f.blob))) return f;   // 長さの分からない形（録音の WebM など）は、下で作り直す
  }
  if (!(await pcm.canEncode())) throw Object.assign(new Error('encode'), { code: need ? 'noenc' : 'format' });
  return pcm.render(src, { t0, t1, fi, fo }, onProg, signal);
}

// ---------- 書き出し・控え ----------
const fname = (s) => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+|[. ]+$/g, '').slice(0, 80) || '曲';
/** 1曲を、名前と絵の入ったファイルにする */
export async function file(id) {
  const s = get(id), b = await db.get('audio', id);
  if (!b) throw Object.assign(new Error('gone'), { code: 'gone' });
  let out = b;
  if (s.ext === 'm4a') {
    try {
      const src = await open(b), a = s.art ? await db.get('art', s.art) : await (await fetch(art.url(s.ak, true))).blob();
      const f = src.trk && (await cut(src, 0, Infinity, { title: s.title, artist: s.artist, album: s.album, genre: s.genre, year: s.year, memo: s.memo, lyrics: lyText(s.ly), art: a && { b: new Uint8Array(await a.arrayBuffer()), mime: a.type } }));
      if (f) out = f.blob;
    } catch (e) { console.warn('music tag', e); }
  }
  return new File([out], `${fname(s.title)}.${s.ext}`, { type: out.type || 'audio/mp4' });
}
/** 控えを、1つ limit バイトまでに分ける → [{ ids, bytes }] */
export function backupPlan(limit) {
  const out = [];
  let c = null;
  for (const s of all().sort((a, b) => a.at - b.at)) { if (!c || (c.bytes + s.size > limit && c.ids.length)) out.push((c = { ids: [], bytes: 0 })); c.ids.push(s.id); c.bytes += s.size; }
  return out;
}
/** lists・eqs＝入れるもの（なければ全部）・held＝相手がもう持っている曲（音は入れず、プレイリストの並びのために番号だけ）＝beam.js 用 */
export async function backup(ids, no, all, onProg, { lists: which = null, eqs = true, held = [] } = {}) {
  const ent = [], songs = [], arts = new Map(), used = new Set(), total = ids.reduce((a, i) => a + (get(i)?.size || 0), 0) || 1;
  for (const id of ids) {
    const s = get(id), b = s && (await db.get('audio', id));
    if (!b) continue;
    let n = `songs/${fname([s.artist, s.title].filter(Boolean).join(' - '))}`;
    for (let i = 2, m = n; used.has(n.toLowerCase()); i++) n = `${m} (${i})`;
    used.add(n.toLowerCase());
    if (s.art && !arts.has(s.art)) { const a = await db.get('art', s.art); if (a) { arts.set(s.art, `art/${s.art}.jpg`); ent.push({ name: `art/${s.art}.jpg`, blob: a }); } }
    ent.push({ name: `${n}.${s.ext}`, blob: b });
    const { uid, art: a, ...m } = s;
    songs.push({ ...m, file: `${n}.${s.ext}`, type: b.type, artFile: arts.get(a) || '' });
  }
  for (const id of held) songs.push({ id, file: '' });
  const lists = [];
  for (const { art: a, ...x } of S.lists.filter((y) => !which || which.includes(y.id))) {
    if (a && !arts.has(a)) { const b = await db.get('art', a); if (b) { arts.set(a, `art/${a}.jpg`); ent.push({ name: `art/${a}.jpg`, blob: b }); } }
    lists.push({ ...x, artFile: arts.get(a) || '' });
  }
  const meta = { app: 'MagiMusic', v: 1, at: Date.now(), part: [no, all], songs, lists, eqs: eqs ? S.eqs : [] };
  ent.unshift({ name: 'magimusic.json', blob: new Blob([JSON.stringify(meta)], { type: 'application/json' }) });
  let done = 0;
  const d = new Date(), p = (x) => String(x).padStart(2, '0');
  const blob = await zip.make(ent, (n) => { done += n; onProg?.(Math.min(1, done / total)); });
  return new File([blob], `MagiMusic-控え-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${all > 1 ? `-${no}` : ''}.zip`, { type: 'application/zip' });
}
/** 控えからもどす → { add, skip }。同じ曲はとばす */
export async function restore(f, onProg) {
  const z = await zip.read(f), j = z?.get('magimusic.json');
  if (!j) throw Object.assign(new Error('zip'), { code: 'nozip' });
  let d;
  try { d = JSON.parse(await (await j.blob()).text()); } catch { d = null; }
  if (d?.app !== 'MagiMusic' || !Array.isArray(d.songs)) throw Object.assign(new Error('zip'), { code: 'nozip' });
  const num = (x, a, b) => Math.max(a, Math.min(b, Number(x) || 0)), OK = /^[a-z0-9]{6,24}$/;
  const mine = new Map((await db.allSongs()).map((s) => [s.id, s.uid])), arts = new Map(), as = new Map();
  const picOf = async (f) => { if (!f || !z.has(f)) return ''; if (!arts.has(f)) arts.set(f, await putArt({ blob: new Blob([await (await z.get(f).blob()).arrayBuffer()], { type: 'image/jpeg' }) })); return arts.get(f); };
  let add = 0, skip = 0, n = 0;
  for (const x of d.songs) {
    onProg?.(n++ / d.songs.length);
    const e = z.get(x?.file);
    if (OK.test(x?.id || '') && mine.get(x.id) === S.uid) { skip++; as.set(x.id, x.id); continue; }
    if (!e || !OK.test(x.id || '')) { skip++; continue; }
    const id = mine.has(x.id) ? uidNew() : x.id;   // 同じ端末の、ほかのアカウントにある曲
    const b = new Blob([await (await e.blob()).arrayBuffer()], { type: /^audio\/[\w.+-]+$/.test(x.type) ? x.type : 'audio/mp4' });
    const a = await picOf(x.artFile);
    const s = { id, uid: S.uid, title: '', kana: '', artist: '', album: '', genre: '', year: '', memo: '', ...tidy(x), ak: /^[0-5]-[0-7]$/.test(x.ak) ? x.ak : '0-0', art: a, col: Array.isArray(x.col) && x.col.every((c) => /^#[0-9a-f]{6}$/.test(c)) ? x.col.slice(0, 2) : null, dur: num(x.dur, 0, 1e6), size: b.size, ext: /^[a-z0-9]{2,4}$/.test(x.ext) ? x.ext : 'm4a', rev: 1, at: num(x.at, 0, Date.now()), n: num(x.n, 0, 1e9), last: num(x.last, 0, Date.now()), fav: !!x.fav, eq: Array.isArray(x.eq) ? cleanG(x.eq) : null, ly: Array.isArray(x.ly?.l) ? { l: x.ly.l.slice(0, 2000).map((r) => [Number.isFinite(r?.[0]) ? r[0] : null, String(r?.[1] ?? '').slice(0, 300)]) } : null };
    s.title ||= '名前のない曲';
    try { await db.tx(['songs', 'audio'], 'readwrite', (o, au) => { au.put(b, id); o.put(s); }); } catch (er) { await load(S.uid); throw db.isFull(er) ? Object.assign(er, { code: 'full' }) : er; }
    as.set(x.id, id);
    add++;
  }
  // プレイリスト：同じものには足りない曲だけ足す・無いものは作る（分けた控えは、もどすたびに曲がそろっていく）
  const l = S.lists.slice();
  for (const x of Array.isArray(d.lists) ? d.lists : []) {
    if (!/^p[a-z0-9]{6,24}$/.test(x?.id || '')) continue;
    const ids = (x.songs || []).map((i) => as.get(i)).filter(Boolean), k = l.findIndex((y) => y.id === x.id);
    if (k >= 0) { const have = new Set([...l[k].songs, ...ids]), od = x.songs.map((i) => as.get(i) || i).filter((i) => have.has(i)); l[k] = { ...l[k], songs: [...new Set([...od, ...l[k].songs])] }; } else l.push({ id: x.id, name: String(x.name || 'プレイリスト').slice(0, 60), songs: ids, sleep: num(x.sleep, 0, 600), at: num(x.at, 0, Date.now()) });
    const y = l.findIndex((t) => t.id === x.id);
    if (!l[y].art && !l[y].ak) l[y] = { ...l[y], art: await picOf(x.artFile), ak: !x.artFile && /^[0-5]-[0-7]$/.test(x.ak) ? x.ak : '' };
  }
  const eqs = S.eqs.slice();
  for (const x of Array.isArray(d.eqs) ? d.eqs : []) if (/^u[a-z0-9]{6,24}$/.test(x?.id || '') && !eqs.some((y) => y.id === x.id)) eqs.push({ id: x.id, name: String(x.name || '').slice(0, 16), g: cleanG(x.g), own: true });
  await db.put('kv', l, kv('lists'));
  await db.put('kv', eqs, kv('eqs'));
  tell('lib');
  await load(S.uid);
  return { add, skip };
}
/** この端末から記録を消したアカウントの曲（自動では消さない・設定から消せる） */
export async function orphans() {
  const ls = Object.keys(localStorage), l = (await db.allSongs()).filter((s) => s.uid !== S.uid && !ls.some((k) => k.includes(`u.${s.uid}.`)));
  return { n: l.length, bytes: l.reduce((a, s) => a + s.size, 0), async drop() { await db.tx(['songs', 'audio'], 'readwrite', (o, au) => l.forEach((s) => { o.delete(s.id); au.delete(s.id); })); await sweepArt(); } };
}
