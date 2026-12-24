// MagiMusic — 鳴らすところ（★ 2026-12-24）。**親の窓**で動く：アプリの窓（iframe）を閉じても、II のほかの画面でも鳴りつづける
//
// ・道は2本：
//     d … <audio> だけ（イコライザなし・かけおわった音）。iPhone で画面を閉じても、いちばん止まりにくい
//     w … <audio> → Web Audio（その場でイコライザ）。navigator.audioSession を 'playback' にしておくと、閉じても止めない作り（WebKit の AudioContext.cpp）
//   閉じたときに w だけが止まった端末では（d に切りかえると鳴る＝電話などのせいではない）、つぎからイコライザを曲にかけてから d で鳴らす（liveBad）
// ・つぎの曲は、いまの曲のあいだに端末から読んでおく（nx）→ 終わった瞬間に、同じ <audio> の中身だけ入れかえる（画面が閉じていても進める）
// ・iPhone は <audio> の音量を画面から変えられない → だんだん小さく（スリープタイマー）は、w の道か iPhone のほかだけ
import * as lib from './songs.js';
import * as db from './db.js';
import * as store from '../../../core/store.js';
import { BANDS, Q, pre, soft, sig } from './eq.js';
import { open } from './media.js';
import { render, canEncode } from './pcm.js';

export const P = { q: [], base: [], i: -1, on: false, wait: false, pos: 0, dur: 0, ab: null, sleep: null, from: '', bake: null, volOk: true };
const subs = new Set();
export function on(fn) { subs.add(fn); return () => subs.delete(fn); }
const emit = (what, x) => subs.forEach((f) => { try { f(what, x); } catch (e) { console.error(e); } });
const S = lib.S;
let D = null, W = null, cur = null, nx = null, tok = 0, seq = 0, errs = 0, seekTo = -1, heard = 0, lastT = 0, counted = false, savedAt = 0, hidAt = 0, noise = '';
export const song = () => (P.q[P.i] ? lib.get(P.q[P.i].id) : null);

// ---------- 道具 ----------
const AC = () => window.AudioContext || window.webkitAudioContext;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
P.volOk = !IOS;
store.define('musicBad', { scope: 'device', sync: false, def: false });   // この端末では、閉じるとその場のイコライザが止まる
const liveBad = () => !!store.get('musicBad');
const setBad = (v) => store.set('musicBad', v);
let enc = false;
canEncode().then((v) => { enc = v; });
/** その場で効かせるか（false＝曲にかけてから鳴らす） */
export const live = () => !!AC() && !(enc && (S.set.eqMode === 'bake' || liveBad()));
export const eqState = () => ({ live: live(), bad: liveBad(), enc, web: !!AC() });
const session = (t) => { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch { /* 古い端末 */ } };
/** ごく短い無音（はじめて押したときに、この <audio> を使えるようにするため） */
function hush() {
  if (noise) return noise;
  const b = new Uint8Array(44 + 400).fill(128), v = new DataView(b.buffer), T = (p, s) => [...s].forEach((c, i) => { b[p + i] = c.charCodeAt(0); });
  T(0, 'RIFF'); v.setUint32(4, 436, true); T(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); T(36, 'data'); v.setUint32(40, 400, true);
  return (noise = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
}

function mk() {
  const a = document.createElement('audio');
  a.preload = 'auto';
  a.dataset.magimusic = '';
  document.body.appendChild(a);
  const mine = () => cur && cur.el === a && a.k === cur.k;
  a.addEventListener('timeupdate', () => { if (mine()) step(a); });
  a.addEventListener('loadedmetadata', () => { if (mine()) { if (seekTo > 0) { a.currentTime = seekTo; seekTo = -1; } dur(a); } });
  a.addEventListener('durationchange', () => { if (mine()) dur(a); });
  a.addEventListener('playing', () => { if (!mine()) return; errs = 0; P.wait = false; if (!P.on) P.on = true; session('playback'); state(); });
  a.addEventListener('waiting', () => { if (mine() && P.on) { P.wait = true; emit('state'); } });
  a.addEventListener('pause', () => { if (!mine() || a.ended || a.still || !a.paused) return; if (P.on) stopped(); });
  a.addEventListener('ended', () => { if (mine()) ended(); });
  a.addEventListener('error', () => { if (mine() && a.error) broken(); });
  return a;
}
/** ユーザーが押した瞬間に呼ぶ：<audio> と Web Audio を使えるようにする（iPhone は、押したときにしか許してくれない） */
export function wake() {
  const prime = (a) => { if (a.ok) return; a.ok = true; if (!a.k) { a.src = hush(); a.play().catch(() => {}); } };
  D ||= mk();
  prime(D);
  if (S.set.eqOn && live()) { web(); prime(W.el); if (W.ctx.state !== 'running') W.ctx.resume().catch(() => {}); }
}
function web() {
  if (W && W.ctx.state !== 'closed') return W;
  session('playback');
  const ctx = new (AC())({ latencyHint: 'playback' }), el = mk(), g = ctx.createGain(), sh = ctx.createWaveShaper(), vol = ctx.createGain();
  const fil = BANDS.map((f) => { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = Math.min(f, ctx.sampleRate * 0.49); b.Q.value = Q; return b; });
  sh.curve = Float32Array.from({ length: 2049 }, (_, i) => soft((i / 1024 - 1) * 4));   // −4〜4 を、−1〜1 におさめる
  const half = ctx.createGain();
  half.gain.value = 0.25;
  [ctx.createMediaElementSource(el), ...fil, g, half, sh, vol, ctx.destination].reduce((a, b) => (a.connect(b), b));
  W = { ctx, el, fil, g, vol };
  ctx.addEventListener('statechange', () => { if (cur?.el === el && P.on && ctx.state !== 'running') setTimeout(lost, 250); });
  return W;
}
function tune(g, now) {
  if (!W) return;
  const t = W.ctx.currentTime, set = (p, v) => { if (now) p.value = v; else p.setTargetAtTime(v, t, 0.03); };
  W.fil.forEach((f, i) => set(f.gain, g ? g[i] : 0));
  set(W.g.gain, g ? pre(g) : 1);
}

// ---------- 曲を用意する ----------
const ver = (s) => `${s.rev}|${S.set.eqOn ? sig(lib.eqFor(s) || []) : '-'}|${live() ? 'l' : 'b'}`;
const bkey = (s, g) => `${s.id}|${s.rev}|${sig(g)}`;
async function prep(e, s) {
  const v = ver(s), g = lib.eqFor(s);
  let blob = null, path = 'd', need = null;
  if (g && !live()) { const b = await db.get('bake', bkey(s, g)); if (b) blob = b.blob; else if (enc) need = g; }
  if (!blob) { blob = await db.get('audio', s.id); if (g && live()) path = 'w'; }
  if (!blob) throw Object.assign(new Error('gone'), { code: 'gone' });
  return { k: e.k, id: s.id, v, path, need, g, blob, url: URL.createObjectURL(blob) };
}
const drop = (x) => { if (x) setTimeout(() => URL.revokeObjectURL(x.url), 4000); };
const nextIndex = (auto) => (auto && S.set.rep === 'one' ? P.i : P.i + 1 < P.q.length ? P.i + 1 : S.set.rep === 'all' ? 0 : -1);
let readyT = 0;
/** つぎの曲を先に読んでおく */
function ready() {
  clearTimeout(readyT);
  readyT = setTimeout(async () => {
    readyT = 0;
    const i = nextIndex(false), e = P.q[i], s = e && lib.get(e.id), my = tok;
    if (!s) { drop(nx); nx = null; return; }
    if (nx && nx.k === e.k && nx.v === ver(s) && !nx.need) return;
    try {
      let x = await prep(e, s);
      if (x.need && (await bake(s, x.need))) { drop(x); x = await prep(e, s); }
      if (my !== tok || P.q[nextIndex(false)]?.k !== e.k) { drop(x); return; }
      drop(nx);
      nx = x;
    } catch { /* 鳴らすときに、もう一度読む */ }
  }, 700);
}
/** イコライザを曲にかけて、しまっておく → できたら true */
const jobs = new Map();
function bake(s, g) {
  const key = bkey(s, g);
  if (jobs.has(key)) return jobs.get(key);
  const p = (async () => {
    try {
      if (await db.get('bake', key)) return true;
      const b = await db.get('audio', s.id);
      const r = await render(await open(b), { g }, (x) => { P.bake = { id: s.id, p: x }; emit('bake'); });
      await db.put('bake', { blob: r.blob, at: Date.now() }, key);
      prune(key).catch(() => {});
      return true;
    } catch (e) { console.warn('music bake', e); return false; } finally { jobs.delete(key); P.bake = null; emit('bake'); }
  })();
  jobs.set(key, p);
  return p;
}
/** かけおわった音は 300MB まで（古いものから消す） */
async function prune(keep) {
  const l = [];
  await db.tx('bake', 'readonly', (o) => { o.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { l.push([c.key, c.value.at, c.value.blob.size]); c.continue(); } }; });
  let n = l.reduce((a, x) => a + x[2], 0);
  const del = [];
  for (const [k, , z] of l.sort((a, b) => a[1] - b[1])) { if (n <= 300e6) break; if (k !== keep && k !== cur?.bk) { del.push(k); n -= z; } }
  if (del.length) await db.del('bake', del);
}

// ---------- 鳴らす ----------
async function load(i, { play: go = true, at = 0 } = {}) {
  const e = P.q[i], s = e && lib.get(e.id);
  if (!s) return;
  const my = ++tok;
  P.i = i; P.pos = at; P.dur = s.dur; P.ab = null; P.on = go; P.wait = go;
  heard = 0; counted = false;
  let x = nx && nx.k === e.k && nx.v === ver(s) ? nx : null;
  if (x) nx = null;
  emit('track');
  if (!x) {
    try { x = await prep(e, s); } catch (er) { if (my === tok) { console.warn('music', er); broken(); } return; }
    if (my !== tok) { drop(x); return; }
  }
  put(x, go, at);
}
function put(x, go, at) {
  const el = x.path === 'w' ? web().el : (D ||= mk()), old = cur;
  if (old && old.el !== el) { old.el.still = true; old.el.pause(); old.el.k = ''; }
  cur = { ...x, el };
  el.still = true;
  el.k = x.k;
  el.loop = false;
  el.src = x.url;
  el.defaultPlaybackRate = el.playbackRate = S.set.rate;
  el.preservesPitch = true;
  if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
  seekTo = at > 0 ? at : -1;
  lastT = at;
  el.still = false;
  vol();
  if (x.path === 'w') tune(x.g, true);
  drop(old);
  meta();
  if (go) run(); else state();
  if (x.need) bakeCur();
  ready();
}
/** いまの曲にイコライザをかけて、できたら同じ場所から入れかえる */
async function bakeCur() {
  const k = cur.k, s = lib.get(cur.id), g = cur.need;
  if (!s || !(await bake(s, g)) || !cur || cur.k !== k || sig(lib.eqFor(s) || []) !== sig(g) || live()) return;
  again();
}
/** いまの曲を、いまの設定で用意しなおす（同じ場所から） */
async function again() {
  const e = P.q[P.i], s = song();
  if (!e || !s) return;
  const my = ++tok, x = await prep(e, s).catch(() => null);
  if (!x || my !== tok) { drop(x); return; }
  put(x, P.on, cur?.el && cur.k === e.k ? cur.el.currentTime || P.pos : P.pos);
}
function run() {
  const el = cur.el, x = cur;
  P.on = true;
  session('playback');
  lib.tell('play');
  if (x.path === 'w' && W.ctx.state !== 'running') W.ctx.resume().catch(() => {});
  const p = el.play();
  p?.catch((e) => {
    if (cur !== x || e.name === 'AbortError') return;
    if (e.name === 'NotAllowedError') { stopped(); if (!document.hidden) emit('say', '▶ を押すと鳴ります'); }   // 押さずに鳴らそうとした
  });
  state();
}
function stopped() { P.on = false; P.wait = false; state(); save(); }
function broken() {
  const s = song();
  errs++;
  emit('say', s ? `「${s.title}」を鳴らせませんでした` : '鳴らせませんでした');
  const i = nextIndex(false);
  if (errs < 4 && P.on && i >= 0 && i !== P.i) load(i); else { stopped(); cur = null; }
}

export function play() {
  wake();
  if (!song()) return;
  if (P.sleep && P.sleep.at && P.sleep.at < Date.now()) P.sleep = null;
  if (!cur || cur.k !== P.q[P.i].k) { load(P.i, { at: P.pos }); return; }
  if (cur.path === 'w' && W && (W.ctx.state === 'closed' || W.stuck)) { const at = cur.el.currentTime; W.el.k = ''; W.el.remove(); W.ctx.close().catch(() => {}); W = null; cur = null; wake(); load(P.i, { at }); return; }
  if (cur.el.ended) cur.el.currentTime = 0;
  run();
  if (cur.path === 'w') { const w = W; setTimeout(() => { if (W === w && P.on && w.ctx.state !== 'running') w.stuck = true; }, 1500); }   // 電話のあとなどに、もどらなくなった → つぎに押したときに作り直す
}
export function pause() {
  if (cur) { cur.el.still = true; cur.el.pause(); cur.el.still = false; }
  stopped();
}
/** いまの場所（秒）。timeupdate を待たない、いちばん新しい数 */
export const at = () => (cur && cur.k === P.q[P.i]?.k && !(seekTo > 0) ? cur.el.currentTime : P.pos);
export const toggle = () => (P.on ? pause() : play());
export function next() { wake(); const i = nextIndex(false); if (i >= 0) load(i, { play: true }); else if (P.q.length) load(0, { play: false }); }
export function prev() {
  wake();
  if ((cur ? cur.el.currentTime : P.pos) > 3 || (P.i <= 0 && S.set.rep !== 'all')) { seek(0); if (!P.on) play(); return; }
  load(P.i > 0 ? P.i - 1 : P.q.length - 1);
}
export function seek(t) {
  t = Math.max(0, Math.min(t, Math.max(0, (P.dur || 0) - 0.05)));
  P.pos = lastT = t;
  if (cur) { if (cur.el.readyState >= 1) cur.el.currentTime = t; else seekTo = t; }
  place();
  emit('time');
}
function ended() {
  if (P.sleep?.end) { P.sleep = null; stopped(); load(Math.max(0, nextIndex(false)), { play: false }); emit('say', 'おやすみなさい（スリープタイマー）'); return; }
  const i = nextIndex(true);
  count(true);
  if (i === P.i) { heard = 0; counted = false; cur.el.currentTime = 0; run(); return; }
  if (i >= 0) load(i); else { P.on = false; load(0, { play: false }); }
}

// ---------- 鳴っているあいだ ----------
function step(el) {
  if (seekTo > 0) return;   // まだ、前の場所へ動かしていない
  const t = el.currentTime;
  if (t > lastT && t - lastT < 2) heard += t - lastT;
  lastT = P.pos = t;
  if (P.ab && P.ab.b !== null && (t >= P.ab.b || t < P.ab.a - 1)) { el.currentTime = P.ab.a; lastT = P.ab.a; }
  count(false);
  sleepCheck();
  if (P.on && Date.now() - savedAt > 10000) save();
  if (!nx && !readyT && P.dur - t < 30 && nextIndex(false) >= 0) ready();
  emit('time');
}
/** 聴いた回数：半分か30秒きいたら1回 */
function count(end) {
  const s = song();
  if (counted || !s || !(end || heard >= Math.min(30, s.dur / 2))) return;
  counted = true;
  lib.edit([s.id], { n: (s.n || 0) + 1, last: Date.now() }).catch(() => {});
}
function dur(el) { if (Number.isFinite(el.duration) && el.duration > 0) P.dur = el.duration; place(); emit('time'); }
let abT = 0;
/** A〜B のくり返し。null＝なし・{ a, b: null }＝A だけ決めた */
export function setAB(x) {
  P.ab = x;
  clearInterval(abT);
  if (x && x.b !== null) abT = setInterval(() => { if (!P.ab || P.ab.b === null) { clearInterval(abT); return; } if (cur && P.on && cur.el.currentTime >= P.ab.b) cur.el.currentTime = lastT = P.ab.a; }, 40);
  emit('state');
}

// ---------- 音量・速さ・イコライザ ----------
const fade = () => (P.sleep?.at ? Math.max(0, Math.min(1, (P.sleep.at - Date.now()) / 10000)) : 1);
function vol() {
  const v = (P.volOk ? S.set.vol : 1) * fade();
  if (D && P.volOk) D.volume = Math.max(0, Math.min(1, v));
  if (W) W.vol.gain.setTargetAtTime(v, W.ctx.currentTime, 0.05);
}
let eqT = 0;
lib.on((what, x) => {
  if (what === 'set') {
    if ('vol' in x) vol();
    if ('rate' in x && cur) { cur.el.defaultPlaybackRate = cur.el.playbackRate = S.set.rate; place(); }
    if ('rep' in x || 'shuf' in x) ready();
    if (['eqOn', 'eq', 'g', 'eqMode'].some((k) => k in x)) eqMoved();
  }
  if (what === 'lib' && Array.isArray(x) && x.includes(song()?.id)) { meta(); eqMoved(); emit('track'); }
  if (what === 'swap' && x === song()?.id && cur) { P.pos = 0; cur.el.still = true; cur.el.pause(); cur.el.still = false; load(P.i, { play: false }); }
  if (what === 'gone') gone(x);
  if (what === 'tab' && x === 'play' && P.on) pause();   // ほかのタブで鳴らしはじめた
});
function eqMoved() {
  const s = song();
  clearTimeout(eqT);
  if (!cur || !s) return;
  const g = lib.eqFor(s);
  if (cur.path === 'w' && live()) { cur.g = g; cur.v = ver(s); tune(g); ready(); return; }   // もう通っている：その場で変える
  if (cur.path === 'd' && !g && !cur.g) { cur.v = ver(s); ready(); return; }
  if (cur.v === ver(s)) return;
  eqT = setTimeout(() => { if (cur && song() === s) again(); }, live() ? 60 : 900);   // 曲にかけるときは、つまみが止まってから
}

// ---------- 画面を閉じたとき ----------
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hidAt = Date.now(); save(); return; }
  if (P.on && cur?.path === 'w' && W.ctx.state !== 'running') W.ctx.resume().catch(() => {});
  if (P.on && cur && cur.el.paused && !cur.el.ended) stopped();
  if (!P.on) session('auto');   // 止まっているあいだは、ほかのアプリの音の決まり（消音スイッチ）をじゃましない
  emit('track');
});
/** その場のイコライザが止められた。すぐ d の道にかえてみて、鳴れば「閉じたから止まった」＝つぎからは曲にかけて鳴らす */
async function lost() {
  if (!cur || cur.path !== 'w' || !P.on || W.ctx.state === 'running') return;
  if (!document.hidden) { W.ctx.resume().catch(() => {}); return; }
  const soon = Date.now() - hidAt < 6000, at = cur.el.currentTime, k = cur.k, my = ++tok;
  const x = await db.get('audio', cur.id).catch(() => null);
  if (!x || my !== tok || !cur || cur.k !== k) return;
  const c = { ...cur, path: 'd', blob: x, url: URL.createObjectURL(x), v: '' };
  put(c, true, at);
  setTimeout(() => { if (cur?.k === k && cur.path === 'd' && !cur.el.paused && soon) { setBad(true); emit('state'); if (enc) ready(); } }, 1200);
}
export const clearBad = () => { setBad(false); eqMoved(); emit('state'); };

// ---------- スリープタイマー ----------
let slT = 0;
/** min＝分・'end'＝いまの曲の終わりまで・0＝なし */
export function sleep(min) {
  clearInterval(slT);
  P.sleep = min === 'end' ? { end: true } : min > 0 ? { at: Date.now() + min * 60000, min } : null;
  if (P.sleep?.at) slT = setInterval(sleepCheck, 1000);
  vol();
  emit('state');
}
function sleepCheck() {
  if (!P.sleep?.at) return;
  const left = P.sleep.at - Date.now();
  if (left <= 10000) vol();
  if (left > 0) return;
  clearInterval(slT);
  P.sleep = null;
  if (P.on) pause();
  setTimeout(vol, 400);
  emit('state');
}

// ---------- 流す曲の列 ----------
const ent = (id) => ({ k: ++seq, id });
const mix = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** ids を流す。at＝何番目から・shuf＝まぜる（省くと今の設定）・from＝どこの曲か（名前） */
export function playList(ids, { at = 0, shuf, from = '', go = true } = {}) {
  wake();
  ids = ids.filter((i) => lib.get(i));
  if (!ids.length) return;
  if (shuf !== undefined) lib.set({ shuf }, true);
  P.base = ids.map(ent);
  P.from = from;
  if (S.set.shuf) { const f = shuf ? Math.floor(Math.random() * ids.length) : Math.max(0, Math.min(at, ids.length - 1)), c = P.base[f]; P.q = [c, ...mix(P.base.filter((x) => x !== c))]; at = 0; } else P.q = P.base.slice();
  load(Math.max(0, Math.min(at, P.q.length - 1)), { play: go });
}
export const jump = (i) => { wake(); load(i); };
export function shuffle(on) {
  lib.set({ shuf: on }, true);
  const c = P.q[P.i];
  if (c) { if (on) { P.q = [c, ...mix(P.base.filter((x) => x.k !== c.k))]; P.i = 0; } else { P.q = P.base.slice(); P.i = Math.max(0, P.q.findIndex((x) => x.k === c.k)); } }
  ready(); save();
  emit('queue');
}
export function add(ids, soon) {
  const l = ids.filter((i) => lib.get(i)).map(ent);
  if (!P.q.length) { P.base = l; P.q = l.slice(); P.from = ''; P.i = 0; P.pos = 0; P.dur = song().dur; emit('track'); save(); return; }
  if (soon) { const b = P.base.findIndex((x) => x.k === P.q[P.i].k); P.q.splice(P.i + 1, 0, ...l); P.base.splice(b + 1, 0, ...l); } else { P.q.push(...l); P.base.push(...l); }
  ready(); save();
  emit('queue');
}
export function move(from, to) {
  if (from === to || !P.q[from]) return;
  const c = P.q[P.i], [x] = P.q.splice(from, 1);
  P.q.splice(to, 0, x);
  P.i = P.q.indexOf(c);
  if (!S.set.shuf) P.base = P.q.slice();
  ready(); save();
  emit('queue');
}
export function cutOut(i) {
  const x = P.q[i];
  if (!x || i === P.i) return;
  P.q.splice(i, 1);
  P.base = P.base.filter((y) => y.k !== x.k);
  if (i < P.i) P.i--;
  ready(); save();
  emit('queue');
}
export function clearNext() { const keep = new Set(P.q.slice(0, P.i + 1).map((x) => x.k)); P.q = P.q.slice(0, P.i + 1); P.base = P.base.filter((x) => keep.has(x.k)); ready(); save(); emit('queue'); }
/** 消した曲を、列から外す */
function gone(ids) {
  const c = P.q[P.i], hit = c && ids.includes(c.id);
  if (!P.q.some((x) => ids.includes(x.id))) return;
  const was = P.on, i = P.q.slice(0, P.i).filter((x) => !ids.includes(x.id)).length;
  if (hit && cur) { cur.el.still = true; cur.el.pause(); cur.el.k = ''; drop(cur); cur = null; }
  P.q = P.q.filter((x) => !ids.includes(x.id));
  P.base = P.base.filter((x) => !ids.includes(x.id));
  P.i = i;
  if (hit) { if (P.q.length) load(Math.min(i, P.q.length - 1), { play: was && i < P.q.length }); else reset(); }
  save();
  emit('queue');
}
function reset() {
  tok++;
  if (cur) { cur.el.still = true; cur.el.pause(); cur.el.k = ''; cur.el.removeAttribute('src'); cur.el.load(); cur.el.still = false; drop(cur); cur = null; }
  drop(nx); nx = null;
  Object.assign(P, { q: [], base: [], i: -1, on: false, wait: false, pos: 0, dur: 0, ab: null, sleep: null, from: '' });
  clearInterval(slT);
  session('auto');
  meta();
  emit('track');
}

// ---------- つづきから ----------
function save() {
  savedAt = Date.now();
  if (!S.uid || !S.ready) return;
  const at = new Map(P.q.map((x, i) => [x.k, i]));
  db.put('kv', { ids: P.q.map((x) => x.id), base: P.base.map((x) => at.get(x.k)).filter((x) => x !== undefined), i: P.i, pos: P.pos, from: P.from }, `${S.uid}:now`).catch(() => {});
}
addEventListener('pagehide', save);
/** アカウントが決まった（変わった）とき：台帳を読み、前のつづきを、止まった形で出す */
export async function user(uid) {
  if (S.uid === uid && S.ready) return;
  reset();
  await lib.load(uid);
  if (!uid || S.uid !== uid) return;
  const n = await db.get('kv', `${uid}:now`).catch(() => null);
  if (!n?.ids?.length || P.q.length || S.uid !== uid) return;
  const all = n.ids.map(ent), ok = (x) => lib.get(x.id);
  const c = all[n.i];
  P.base = (n.base?.length === all.length ? n.base.map((i) => all[i]).filter(Boolean) : all).filter(ok);
  P.q = all.filter(ok);
  P.i = Math.max(0, P.q.indexOf(c));
  P.pos = P.q[P.i] === c ? n.pos || 0 : 0;
  P.from = n.from || '';
  P.dur = song()?.dur || 0;
  if (!P.q.length) P.i = -1;
  emit('track');
}

// ---------- ロック画面・イヤホン・キーボードの再生ボタン ----------
const ms = navigator.mediaSession;
function meta() {
  if (!ms) return;
  const s = song();
  if (!s || !window.MediaMetadata) { ms.metadata = null; return; }
  ms.metadata = new MediaMetadata({ title: s.title, artist: s.artist || '', album: s.album || '', artwork: [{ src: lib.artOf(s, true), sizes: '512x512', type: 'image/jpeg' }] });
  for (const [k, f] of Object.entries({ play, pause, previoustrack: prev, nexttrack: next, seekto: (d) => seek(d.seekTime || 0) })) { try { ms.setActionHandler(k, f); } catch { /* 無い端末 */ } }
  place();
}
function place() {
  try { if (ms && song() && P.dur > 0) ms.setPositionState({ duration: P.dur, playbackRate: S.set.rate, position: Math.max(0, Math.min(P.pos, P.dur)) }); } catch { /* 無い端末 */ }
}
function state() { if (ms) ms.playbackState = song() ? (P.on ? 'playing' : 'paused') : 'none'; place(); emit('state'); }
