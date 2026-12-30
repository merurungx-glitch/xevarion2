// MagiMusic — 鳴らすところ（★ 2026-12-24）。**親の窓**で動く：アプリの窓（iframe）を閉じても、II のほかの画面でも鳴りつづける
//
// ・道は2本：
//     d … <audio> だけ（イコライザなし・かけおわった音）。iPhone で画面を閉じても、いちばん止まりにくい
//     w … <audio> → Web Audio（その場でイコライザ）。navigator.audioSession を 'playback' にしておくと、閉じても止めない作り（WebKit の AudioContext.cpp）
//   閉じたときに w だけが止まった端末では（d に切りかえると鳴る＝電話などのせいではない）、つぎからイコライザを曲にかけてから d で鳴らす（liveBad）
// ・つぎの曲は、いまの曲のあいだに端末から読んでおく（nx）→ 終わった瞬間に、同じ <audio> の中身だけ入れかえる（画面が閉じていても進める）
// ・iPhone は <audio> の音量を画面から変えられない → だんだん小さく（スリープタイマー）は、w の道か iPhone のほかだけ
// ・なめらかに止める・始める（★ 2026-12-25 ご要望）：止めるときは 0.2秒で小さくしてから止め、つづきは**止まった、その所から**（場所は1ミリ秒も戻さない）0.05秒で元の大きさへ＝どこも1回しか聞こえない（下の「2回鳴る」）。はじめからオン（ご指定）。iPhone では、そのために w の道を通る（閉じると止まった端末では d にもどし、フェードは休む）
// ・iPhone のロック画面のバー（★ 2026-12-25 ご報告「つぎの曲は効くのに、バーで進められない」）：バーを動かせるかは、WebKit が「いちばん最後に鳴らしはじめたもの」で決める（MediaSessionManagerInterface::computeSupportsSeeking）。
//   Web Audio は「動かせない」扱い（AudioContext::supportsSeeking = false）→ w の道では、**Web Audio を先に動かしてから <audio> を鳴らす**（wake・run・front）
// ・★ 2026-12-26 ご報告「止めたのに鳴る・鳴らないときがある・止めてつづけるとずれる」：
//     止める … つぎの曲を読んでいるあいだに押しても止まる（pause）・読めなかったときに前の曲を鳴らしたままにしない（broken）・画面が閉じているときは、タイマーが動かないことがあるので、小さくせずにすぐ止める
//     鳴る …… 状態の名前ではなく、時計が進んだかで、音が出ているかを見る（look）。だめなら、その場で d の道にかえる
// ・★ 2026-12-26 ご報告「止めてつづけると、同じ所が2回鳴る・曲の切りかわりがおくれる」：
//     2回鳴る① 小さくしながら 0.45秒先まで聞こえているのに、つづきを「押した所の 0.2秒前 − 出口のおくれ」から始めていた＝毎回 0.65秒（イヤホンでは 1秒近く）重なっていた。VER 1.26.1 で「押した 0.1秒あと」にしたが、消えぎわの 0.15秒がまだ重なり「たまに2回」（言葉の頭がそこに当たると聞こえる）→ VER 1.26.2 で、戻すこと自体をやめた（settle）
//     2回鳴る② Web Audio の起きるのがおそいとき、d の道へかえる用意のあいだに鳴りはじめ、もう一度はじめから鳴っていた → かえると決めたら、w の出口を閉じる（plain・shut）
//     切りかわり … えらんだ曲を読んでいるあいだ、前の曲が鳴っていた → 押したら、すぐ小さくする（load）。場所を動かしたときも同じ（dip）。バーと歌詞は、耳に届いている所（heardAt）
import * as lib from './songs.js';
import * as db from './db.js';
import * as loud from './loud.js';
import * as store from '../../../core/store.js';
import { BANDS, HALL, Q, pre, soft, sig } from './eq.js';
import { ir, kindOf } from './hall.js';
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
let tired = false, fails = 0;   // この起動のあいだに、Web Audio から何度も音が出なくなった → 終わるまで d の道
const liveBad = () => tired || !!store.get('musicBad');
const setBad = (v) => store.set('musicBad', v);
let enc = false;
canEncode().then((v) => { enc = v; });
let shows = false;   // ライブモード（光を音に合わせる）のあいだ
const canShow = () => !!AC() && (P.volOk || !!navigator.audioSession);
/** その場で効かせるか（false＝曲にかけてから鳴らす） */
export const live = () => !!AC() && ((shows && canShow()) || !(enc && (S.set.eqMode === 'bake' || liveBad())));
/** なめらかに止める・始める：はじめからオン（★ 2026-12-25 ご指定） */
export const gentle = () => S.set.soft ?? true;
/** この端末で、いま効かせられるか */
export const gentleOk = () => P.volOk || (live() && !liveBad() && !!navigator.audioSession);   // audioSession のない古い iPhone は、w の道だと消音スイッチで消え、閉じると止まる
/** w の道を通すか。up＝元より大きくする曲（<audio> の音量は、下げることしかできない） */
const viaW = (up = false) => (shows && canShow()) || (!P.volOk && (gentle() || S.set.lev) && gentleOk()) || (up && live());
const boost = (s) => live() && loud.gain(s) > 0;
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
  a.addEventListener('timeupdate', () => { if (mine() && here()) step(a); });   // here：つぎの曲を読んでいるあいだ、前の曲の場所を入れない
  a.addEventListener('loadedmetadata', () => { if (mine()) { if (seekTo > 0) { a.currentTime = seekTo; seekTo = -1; } dur(a); } });
  a.addEventListener('durationchange', () => { if (mine()) dur(a); });
  a.addEventListener('playing', () => {
    if (!mine() || !here()) return;   // here：つぎの曲を読んでいるあいだに、前の曲が動いても、数えない
    errs = 0; waits(false);
    if (out) return;
    if (!P.on) {
      if (ms && !(cut && Date.now() - cut < 600000)) { quiet(); return; }   // 自分で止めたあと・10分より長くたってから、端末がひとりでに鳴らしはじめた → 鳴らさない（電話のあとなどの、短いとぎれだけ、つづける）
      P.on = true; look();
    }
    rise(); session('playback'); state();
  });
  a.addEventListener('seeked', () => { if (mine() && P.on && !out) rise(); });
  a.addEventListener('waiting', () => { if (mine() && P.on) waits(true); });
  a.addEventListener('pause', () => { if (!mine() || !here() || a.ended || a.still || a.hold || !a.paused) return; if (P.on) cutBy(Date.now()); });
  a.addEventListener('ended', () => { if (!mine() || !here()) return; if (out) settle(); else ended(); });
  a.addEventListener('error', () => { if (mine() && here() && a.error) broken(); });
  return a;
}
let waitT = 0;
/** 待っている印（くるくる）。場所を動かしただけのときの、ごく短い待ちでは出さない */
function waits(v) { clearTimeout(waitT); if (!v) P.wait = false; else waitT = setTimeout(() => { if (P.on) { P.wait = true; emit('state'); } }, 350); }
/** ユーザーが押した瞬間に呼ぶ：<audio> と Web Audio を使えるようにする（iPhone は、押したときにしか許してくれない） */
export function wake() {
  const prime = (a) => { if (a.ok) return; a.ok = true; if (!a.k) { a.src = hush(); a.play().catch(() => {}); } };
  D ||= mk();
  prime(D);
  if (W?.stuck && cur?.el !== W.el) scrap();   // 音が出なくなっていた → 押したいま、作り直す
  if ((S.set.eqOn || viaW(loud.ups())) && live()) { web(); if (W.ctx.state !== 'running') W.ctx.resume().catch(() => {}); prime(W.el); }
}
/** Web Audio を捨てる（つぎに使うときに web() で作り直す） */
function scrap() {
  const w = W;
  W = null;
  w.el.still = true; w.el.pause(); w.el.k = '';
  w.el.remove();
  w.ctx.close().catch(() => {});
}
function web() {
  if (W && W.ctx.state !== 'closed') return W;
  session('playback');
  const ctx = new (AC())({ latencyHint: 'playback' }), el = mk(), g = ctx.createGain(), sh = ctx.createWaveShaper(), vol = ctx.createGain(), fd = ctx.createGain();
  const fil = BANDS.map((f) => { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = Math.min(f, ctx.sampleRate * 0.49); b.Q.value = Q; return b; });
  sh.curve = Float32Array.from({ length: 2049 }, (_, i) => soft((i / 1024 - 1) * 4));   // −4〜4 を、−1〜1 におさめる
  const half = ctx.createGain();
  half.gain.value = 0.25;
  vol.gain.value = P.volOk ? S.set.vol : 1;
  [ctx.createMediaElementSource(el), ...fil, g, half, sh, vol, fd, ctx.destination].reduce((a, b) => (a.connect(b), b));
  W = { ctx, el, fil, g, vol, fd, sh, an: null, tap: false };
  ctx.addEventListener('statechange', () => {
    if (cur?.el !== el || !P.on) return;
    if (ctx.state !== 'running') setTimeout(lost, 250); else if (!P.volOk && !el.paused && !out && performance.now() - goAt > 400) front(el);
  });
  if (shows) tap(true);
  return W;
}
/** w の道の出口を閉じる・開く（閉じているあいだは、あとから Web Audio が起きても、音が出ない） */
function shut(w, off) { if (!!w.off === off) return; w.off = off; if (off) w.fd.disconnect(); else w.fd.connect(w.ctx.destination); }
/** Web Audio だけがあとから動きだした（電話のあとなど）→ <audio> を鳴らしなおして、ロック画面のバーを動かせるようにもどす */
function front(el) { if (document.hidden) return; el.still = true; el.pause(); el.play().catch(() => {}); el.still = false; }
/** Web Audio が動きだすまで待つ（長くて 0.7秒） */
const up = (ctx) => Promise.race([ctx.resume().catch(() => {}), new Promise((r) => { setTimeout(r, 700); })]);
/** ライブモード：音の高さごとの大きさを読む口。使うときだけつなぐ（電池）。イコライザのあと・音量の前 */
function tap(on) {
  if (!W || on === W.tap) return;
  if (!W.an) { const a = W.ctx.createAnalyser(); a.fftSize = 4096; a.smoothingTimeConstant = 0.6; a.minDecibels = -84; a.maxDecibels = -18; W.an = a; W.bins = new Uint8Array(a.frequencyBinCount); }
  if (on) W.sh.connect(W.an); else W.sh.disconnect(W.an);
  W.tap = on;
}
/** ライブモードに入る・出る（押したときに呼ぶ）。入ると w の道にかわる。出たあとも、いまの曲はそのまま */
export async function show(on) {
  if (!on && !shows) return;
  shows = on;
  if (on && canShow()) { wake(); await up(W.ctx); if (!shows) return; tap(true); } else tap(false);
  eqMoved();
}
/** いまの音の、高さごとの大きさ（0〜255）と、1つぶんの幅（Hz）。読めないときは null */
export function spectrum() {
  if (!shows || !W?.tap || cur?.path !== 'w' || W.ctx.state !== 'running') return null;
  W.an.getByteFrequencyData(W.bins);
  return { f: W.bins, hz: W.ctx.sampleRate / W.an.fftSize };
}
/** 会場の響き：使うときだけつなぐ（電池）。左右をまぜて ConvolverNode へ → もとの音に足す。kind＝0 なし・1 ライブ・2 コンサートホール（種類ごとに1つ作り、大きさをいれかえる） */
function room(kind, set) {
  const X = W, { ctx } = X, last = X.fil[X.fil.length - 1];
  X.rv ||= {};
  if (kind && !X.rv[kind]) {
    const mono = ctx.createGain(), c = ctx.createConvolver(), wet = ctx.createGain(), r = ir(ctx.sampleRate, kind), b = ctx.createBuffer(2, r.ch[0].length, ctx.sampleRate);
    r.ch.forEach((y, i) => b.getChannelData(i).set(y));
    mono.channelCount = 1; mono.channelCountMode = 'explicit';
    c.normalize = false; c.buffer = b;
    wet.gain.value = 0;
    mono.connect(c); c.connect(wet); wet.connect(X.g);
    X.rv[kind] = { mono, wet, on: false, t: 0 };
  }
  for (const k in X.rv) {
    const v = X.rv[k], on = +k === kind;
    clearTimeout(v.t);
    if (on && !v.on) { last.connect(v.mono); v.on = true; }
    if (!on && v.on) v.t = setTimeout(() => { try { last.disconnect(v.mono); v.on = false; } catch { /* 古い端末：つないだまま（響きは 0） */ } }, 400);
    set(v.wet.gain, on ? 1 : 0);
  }
}
function tune(g, now) {
  if (!W) return;
  const t = W.ctx.currentTime, set = (p, v) => { if (now) p.value = v; else p.setTargetAtTime(v, t, 0.03); };
  W.fil.forEach((f, i) => set(f.gain, g ? g[i] : 0));
  set(W.g.gain, (g ? pre(g) : 1) * lin());
  room(kindOf(g?.[HALL]), set);
}

// ---------- 曲ごとの音量をそろえる（どれだけ動かすかは loud.js が決める） ----------
const lin = () => 10 ** ((cur?.lv || 0) / 20);
let lk = 1, lt = 0;   // <audio> にかける数（下げるだけ）
/** いまの曲の大きさを、鳴らしながら ms かけて変える */
function lift(ms) {
  clearInterval(lt);
  const a = lk, b = lin(), t = performance.now();
  if (cur?.path === 'w') W.g.gain.setTargetAtTime((cur.g ? pre(cur.g) : 1) * b, W.ctx.currentTime, ms / 4000);
  lt = setInterval(() => { const p = Math.min(1, (performance.now() - t) / ms); lk = a + (b - a) * p; volD(); if (p === 1) clearInterval(lt); }, 30);
}
/** いまの曲を何 dB 動かしているか */
export const levNow = () => (cur && cur.k === P.q[P.i]?.k ? (cur.path === 'w' ? cur.lv : P.volOk ? Math.min(0, cur.lv) : 0) : loud.gain(song()));
export const levels = () => loud.info();
loud.first(() => P.q.slice(Math.max(0, P.i)).map((x) => x.id));
loud.on(() => {
  const g = loud.gain(song());
  if (cur && cur.k === P.q[P.i]?.k && Math.abs(g - cur.lv) >= 1.5 && (g <= 0 || cur.path === 'w')) { cur.lv = g; lift(1500); }   // 測りおわった。鳴らす道は、曲の途中では変えない（音がとぎれるので）
  if (nx) ready();
  emit('loud');
});

// ---------- 曲を用意する ----------
const ver = (s, up = boost(s)) => `${s.rev}|${S.set.eqOn ? sig(lib.eqFor(s) || []) : '-'}|${live() ? 'l' : 'b'}${viaW(up) ? 's' : ''}`;
const bkey = (s, g) => `${s.id}|${s.rev}|${sig(g)}`;
async function prep(e, s) {
  const up = boost(s), v = ver(s, up), g = lib.eqFor(s);
  let blob = null, path = 'd', need = null;
  if (g && !live()) { const b = await db.get('bake', bkey(s, g)); if (b) blob = b.blob; else if (enc) need = g; }
  if (!blob) { blob = await db.get('audio', s.id); if ((g || viaW(up)) && live()) path = 'w'; }
  if (!blob) throw Object.assign(new Error('gone'), { code: 'gone' });
  return { k: e.k, id: s.id, v, up, path, need, g, blob, url: URL.createObjectURL(blob) };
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
  settle();
  P.i = i; P.pos = at; P.dur = s.dur; P.ab = null; P.on = go; P.wait = go;
  heard = 0; counted = false;
  let x = nx && nx.k === e.k && nx.v === ver(s) ? nx : null;
  if (x) nx = null;
  if (!x && cur && !here() && !cur.el.paused && !document.hidden) { if (cur.path === 'w' || P.volOk) glide(0, 60); else quiet(); }   // 読んでいるあいだ、前の曲を鳴らしておかない（画面が閉じているときは、鳴らす権利をなくさないように、そのまま）
  emit('track');
  if (!x) {
    try { x = await prep(e, s); } catch (er) { if (my === tok) { console.warn('music', er); broken(); } return; }
    if (my !== tok) { drop(x); return; }
  }
  put(x, P.on, P.pos, true);   // 読んでいるあいだに止めた・場所を動かしたときは、そのとおりに
}
function put(x, go, at, soft) {
  settle();
  if (x.path === 'w' && W?.stuck) x = { ...x, path: 'd' };   // Web Audio から音が出ない → つぎに押して作り直すまでは、<audio> だけで
  const el = x.path === 'w' ? web().el : (D ||= mk()), old = cur;
  if (x.path === 'w') shut(W, false);
  if (old && old.el !== el) { old.el.still = true; old.el.pause(); old.el.k = ''; }
  cur = { ...x, el, lv: loud.gain(lib.get(x.id)) };
  clearInterval(lt);
  lk = lin();
  el.still = true;
  if (!el.k && !el.paused && !document.hidden) { el.hold = true; el.pause(); }   // はじめの無音の途中：止めてから鳴らしなおすと、ロック画面で「動かせる音」になる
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
  if (go) run(soft); else state();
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
  put(x, P.on, at());
}
let runs = 0, goAt = 0;
/** soft＝とちゅうから始めるときは、だんだん大きく */
function run(soft) {
  if (out && out.el === cur.el && !out.el.paused) { back(); return; }   // 止めてすぐ押し直した：まだ進んでいるので、止めずに元の大きさへ
  settle();
  const el = cur.el, x = cur, my = ++runs, t = seekTo > 0 ? seekTo : el.currentTime;
  P.on = true;
  cut = 0;
  began = t;
  glide(soft && el.paused && gentle() && !document.hidden && t > 0.3 && (x.path === 'w' || P.volOk) ? 0 : 1, 0);   // 画面が閉じているとき（ロック画面から）は、はじめからフルで
  safe();
  session('playback');
  lib.tell('play');
  const go = () => {
    if (my !== runs) return;
    el.hold = false;
    if (cur !== x || !P.on) return;
    goAt = performance.now();
    const p = el.play();
    p?.then(() => { if (cur === x) rise(); }, () => {});
    p?.catch((e) => {
      if (cur !== x || e.name === 'AbortError') return;
      if (e.name === 'NotAllowedError') { stopped(); if (!document.hidden) emit('say', '▶ を押すと鳴ります'); }   // 押さずに鳴らそうとした
    });
    look(true);
  };
  if (x.path !== 'w' || W.ctx.state === 'running') go();
  else if (document.hidden) { W.ctx.resume().catch(() => {}); go(); }   // 閉じているあいだは、待つと鳴らす機会をのがす
  else { el.hold = true; up(W.ctx).then(go); }
  state();
}
function stopped() { P.on = false; waits(false); if (!out) glide(0, 0); state(); save(); }
let cut = 0;   // 端末が止めた時刻（自分で止めたときは 0）
/** 端末が止めた（電話・ほかのアプリの音・イヤホンを外した） */
function cutBy(t) {
  const el = cur?.el, g = lag();
  if (here() && !(seekTo > 0) && el.readyState > 0 && !el.ended) { P.pos = heardAt(el.currentTime); if (g > 0.05) el.currentTime = lastT = P.pos; }   // 急に消えた：出口にたまっていたぶんは、耳に届いていない
  stopped();
  cut = t;
}
/** 鳴っているものを、その場で止める（知らせは出さない） */
function quiet() { if (cur) { cur.el.still = true; cur.el.pause(); cur.el.still = false; } }
function broken() {
  const s = song();
  errs++;
  if (cur) { quiet(); cur.el.k = ''; }   // 前の曲を止める（鳴ったままになり、止めるボタンも効かなくなっていた）
  emit('say', s ? `「${s.title}」を鳴らせませんでした` : '鳴らせませんでした');
  const i = nextIndex(false);
  if (errs < 4 && P.on && i >= 0 && i !== P.i) load(i); else { stopped(); cur = null; }
}

export function play() {
  wake();
  if (!song()) return;
  if (P.sleep && P.sleep.at && P.sleep.at < Date.now()) P.sleep = null;
  if (!cur || cur.k !== P.q[P.i].k) { load(P.i, { at: P.pos }); return; }
  if (cur.path === 'w' && W && (W.ctx.state === 'closed' || W.stuck)) { settle(); const at = cur.el.currentTime; scrap(); cur = null; wake(); load(P.i, { at }); return; }
  if (cur.el.ended && !out) cur.el.currentTime = 0;
  run(true);
}
/** 止める。なめらかにするときは、画面はすぐ「止まった」にして、音だけ小さくしてから止める */
export function pause() {
  cut = 0;
  if (out) return;
  const el = cur?.el;
  if (!here() || !P.on || el.paused || seekTo > 0 || !gentle() || document.hidden || !(cur.path === 'w' ? W.ctx.state === 'running' : P.volOk)) { halt(); return; }
  P.pos = heardAt(el.currentTime);
  out = { el };
  stopped();
  emit('time');
  glide(0, OUT, settle);
}
/** すぐ止める */
function halt() {
  if (out) { settle(); return; }
  if (here() && !cur.el.paused && !(seekTo > 0)) P.pos = heardAt(cur.el.currentTime);   // つづきは、止まった所からちょうど
  quiet();
  stopped();
}

// ---------- なめらかに止める・始める ----------
const OUT = 200, IN = 50;   // 小さくする長さ・大きくする長さ（ミリ秒）。戻さないので、長くすると「そこだけ小さい音しか聞いていない」所がふえる
let out = null, began = 0, gt = 0, safeT = 0, gl = { a: 1, b: 1, t: 0, ms: 0 };
/** 用意してある音が、いまの曲のものか（つぎの曲を読んでいるあいだは、まだ前の曲） */
const here = () => !!cur && cur.k === P.q[P.i]?.k;
/** Web Audio の出口のおくれ（曲の長さで・秒）。イヤホンでは 0.2秒くらいになる。<audio> だけの道は、はじめから数えに入っている */
const lag = () => (cur?.path === 'w' && W ? Math.min(0.4, W.ctx.outputLatency || W.ctx.baseLatency || 0) * S.set.rate : 0);
/** 曲が t まで進んだとき、耳に届いている所（始めた所・動かした所より前には、もどらない）。時間・バー・歌詞はこれを出す */
const heardAt = (t) => Math.max(Math.min(t, began), t - lag());
export const pos = () => (P.on && here() && !out && !(seekTo > 0) ? heardAt(cur.el.currentTime) : P.pos);
const curve = (x) => x * x * (3 - 2 * x);
/** いまの大きさ（0〜1） */
const level = () => gl.a + (gl.b - gl.a) * curve(gl.ms ? Math.min(1, (performance.now() - gl.t) / gl.ms) : 1);
/** 大きさを b へ、ms かけて動かす（0＝すぐ） */
function glide(b, ms, done) {
  clearInterval(gt);
  const a = ms ? level() : b;
  gl = { a, b, t: performance.now(), ms };
  if (W) {
    const p = W.fd.gain, t = W.ctx.currentTime;
    p.cancelScheduledValues(t);
    p.setValueAtTime(a, t);
    if (ms) for (let i = 1; i <= 8; i++) p.linearRampToValueAtTime(a + (b - a) * curve(i / 8), t + (ms * i) / 8000);
  }
  volD();
  if (ms) gt = setInterval(() => { volD(); if (performance.now() - gl.t >= ms + (done ? 25 : 0)) { clearInterval(gt); done?.(); } }, 15);
}
/** 音が出はじめたら、だんだん大きく（画面が閉じているあいだは、タイマーがおそいので、すぐ）。場所を動かしている途中・つぎの曲を読んでいるあいだは、まだ */
const rise = (sure) => { if (gl.b === 0 && !out && P.on && here() && (sure === true || !cur.el.seeking)) glide(1, document.hidden ? 0 : IN); };
/** 念のため：知らせ（seeked など）が来なかったときも、小さいままにしない */
function safe() { clearTimeout(safeT); safeT = setTimeout(() => { if (cur && !cur.el.paused) rise(true); }, 1200); }
/** 場所を動かしたとき：動かす前の音が残らないように、すぐ小さく → 動いたら（seeked）元の大きさへ */
function dip() { if (P.on && !document.hidden && !cur.el.paused && gl.b === 1 && (cur.path === 'w' ? W?.ctx.state === 'running' : P.volOk)) { glide(0, 20); safe(); } }
/** 小さくしている途中に、止めるのをやめる */
function back() {
  out = null;
  lastT = cur.el.currentTime;
  P.on = true;
  cut = 0;
  session('playback');
  lib.tell('play');
  glide(1, IN);
  look();
  state();
}
/** 小さくしている途中なら、そこで止めきる。★ 場所は戻さない（少しでも戻すと、同じ所が2回聞こえる） */
function settle() {
  if (!out) return;
  const { el } = out;
  out = null;
  clearInterval(gt);
  glide(0, 0);
  el.still = true; el.pause(); el.still = false;
  if (cur && cur.el === el) { if (el.ended) el.currentTime = Math.max(0, el.duration - 0.05); lastT = el.currentTime; }   // 小さくしているあいだに終わった：つぎに押したら、つぎの曲へ
}
/** いまの場所（秒）。timeupdate を待たない、いちばん新しい数 */
export const at = () => (cur && !out && cur.k === P.q[P.i]?.k && !(seekTo > 0) ? cur.el.currentTime : P.pos);
export const toggle = () => (P.on ? pause() : play());
export function next() { wake(); const i = nextIndex(false); if (i >= 0) load(i, { play: true }); else if (P.q.length) load(0, { play: false }); }
export function prev() {
  wake();
  if (at() > 3 || (P.i <= 0 && S.set.rep !== 'all')) { if (here()) { seek(0); if (!P.on) play(); } else load(P.i); return; }
  load(P.i > 0 ? P.i - 1 : P.q.length - 1);
}
export function seek(t) {
  settle();
  t = Math.max(0, Math.min(t, Math.max(0, (P.dur || 0) - 0.05)));
  P.pos = lastT = began = t;
  if (here()) { if (cur.el.readyState >= 1) { dip(); cur.el.currentTime = t; } else seekTo = t; }   // 読んでいるあいだは、load() が P.pos から始める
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
  if (seekTo > 0 || out) return;   // まだ、前の場所へ動かしていない・小さくしている途中
  const t = el.currentTime;
  if (t > lastT) { redo = false; if (t - lastT < 2) heard += t - lastT; }
  lastT = t;
  P.pos = heardAt(t);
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
function volD(v = (P.volOk ? S.set.vol : 1) * fade()) { if (D && P.volOk) D.volume = Math.max(0, Math.min(1, v * level() * Math.min(1, lk))); }
function vol() {
  const v = (P.volOk ? S.set.vol : 1) * fade();
  volD(v);
  if (W) W.vol.gain.setTargetAtTime(v, W.ctx.currentTime, 0.05);
}
let eqT = 0;
lib.on((what, x) => {
  if (what === 'set') {
    if ('vol' in x) vol();
    if ('rate' in x && cur) { cur.el.defaultPlaybackRate = cur.el.playbackRate = S.set.rate; place(); }
    if ('rep' in x || 'shuf' in x) ready();
    if (['eqOn', 'eq', 'g', 'eqMode', 'soft', 'lev'].some((k) => k in x)) { if ('lev' in x && cur && song()) { cur.up = boost(song()); if (!cur.up || cur.path === 'w') { cur.lv = loud.gain(song()); lift(500); } } eqMoved(); }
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
  if (cur.path === 'w' && live()) { cur.g = g; cur.v = ver(s, cur.up); tune(g); ready(); return; }   // もう通っている：その場で変える
  if (cur.path === 'd' && !g && !cur.g && !(viaW(cur.up) && live())) { cur.v = ver(s, cur.up); ready(); return; }
  if (cur.v === ver(s, cur.up)) return;
  eqT = setTimeout(() => { if (cur && song() === s) again(); }, live() ? 60 : 900);   // 曲にかけるときは、つまみが止まってから
}

// ---------- 画面を閉じたとき ----------
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hidAt = Date.now(); if (out) settle(); save(); return; }   // 小さくしている途中で閉じた：止めきっておく（閉じると、タイマーが止まることがある）
  if (P.on && cur?.path === 'w' && W.ctx.state !== 'running') {
    if (!P.volOk && Date.now() - hidAt > 3000) { setBad(true); again(); emit('state'); } else W.ctx.resume().catch(() => {});   // 閉じているあいだ止められていた（lost() も動けなかった）→ つぎからは d の道
  }
  if (P.on && here() && cur.el.paused && !cur.el.ended && !cur.el.hold) cutBy(hidAt);
  if (P.on) look(); else { session('auto'); check(); }   // auto：止まっているあいだは、ほかのアプリの音の決まり（消音スイッチ）をじゃましない
  emit('track');
});
/** その場のイコライザが止められた。すぐ d の道にかえてみて、鳴れば「閉じたから止まった」＝つぎからは曲にかけて鳴らす */
async function lost() {
  if (!here() || cur.path !== 'w' || !P.on || W.ctx.state === 'running') return;
  if (!document.hidden) { W.ctx.resume().catch(() => {}); look(); return; }
  const soon = Date.now() - hidAt < 6000, k = cur.k;
  if (!(await plain(cur.el.currentTime))) return;
  setTimeout(() => { if (cur?.k === k && cur.path === 'd' && !cur.el.paused && soon) { setBad(true); emit('state'); if (enc) ready(); } }, 1200);
}
/** いまの曲を、<audio> だけの道で、at から鳴らしなおす。読んでいるあいだに止めたら、鳴らさない */
async function plain(at) {
  const k = cur.k, my = ++tok, w = cur.path === 'w' ? W : null;
  if (w) shut(w, true);   // 読んでいるあいだに Web Audio が起きても、鳴らさない（鳴ると、同じ所が2回聞こえる）
  const x = await db.get('audio', cur.id).catch(() => null);
  if (!x || my !== tok || cur?.k !== k || !P.on) { if (w && W === w && my === tok) shut(w, false); return false; }   // あとから来た切りかえがあるときは、そちらの put() が開く
  put({ ...cur, path: 'd', blob: x, url: URL.createObjectURL(x), v: '' }, true, at);
  return true;
}
export const clearBad = () => { tired = false; fails = 0; setBad(false); eqMoved(); emit('state'); };

// ---------- ほんとうに音が出ているか（★ 2026-12-26） ----------
// iPhone の Web Audio は、電話・ほかのアプリ・画面を閉じたあとに、「動いている」と言いながら時計が止まったままのことがある（WebKit の不具合 276016・263627・281955）＝曲は進むのに、音が出ない
let lookT = 0, stallT = 0, redo = false;
/** 鳴らしはじめて少ししたら確かめる。start＝押した所から鳴らしなおす（聞こえていなかったので） */
function look(start) {
  clearTimeout(lookT);
  clearTimeout(stallT);
  if (!cur) return;
  const x = cur, w = W, t = x.el.currentTime, c = w?.ctx.currentTime, same = () => cur === x && here() && P.on && !out;
  if (x.path === 'w') {
    const dead = () => same() && W === w && !x.el.paused;
    lookT = setTimeout(async () => {
      if (!dead()) return;
      if (w.ctx.state === 'running' && w.ctx.currentTime > c) { fails = 0; return; }
      const c1 = w.ctx.currentTime;   // 状態の名前だけがおくれていることもある：時計が進んでいれば、鳴っている（鳴らしなおすと、2回聞こえる）
      await new Promise((r) => { setTimeout(r, 80); });
      if (!dead() || w.ctx.currentTime > c1) return;
      if (++fails > 2) tired = true;
      wakeUp(w);
      plain(start ? began : x.el.currentTime);
    }, start && (w.ctx.state !== 'running' || document.hidden) ? 350 : 700);
  }
  stallT = setTimeout(() => {   // 曲そのものが進まない：いちど用意しなおす → それでもだめなら、知らせる
    if (!same() || document.hidden || x.el.currentTime !== t || x.el.seeking) return;
    if (!redo) { redo = true; again(); } else { redo = false; halt(); emit('say', '音を出せませんでした。アプリをいちど終わらせてから、もう一度ひらいてみてください'); }
  }, 3500);
}
/** 止まった Web Audio を起こす：いちど休ませてから起こすと、もどることが多い。もどらなければ stuck のまま＝つぎに押したときに作り直す */
async function wakeUp(w) {
  const wait = (n) => new Promise((r) => { setTimeout(r, n); });
  w.stuck = true;
  await Promise.race([w.ctx.suspend().catch(() => {}), wait(250)]);
  await wait(250);
  await Promise.race([w.ctx.resume().catch(() => {}), wait(500)]);
  const c = w.ctx.currentTime;
  await wait(200);
  if (w.ctx.state === 'running' && w.ctx.currentTime > c) w.stuck = false;
}
/** 止まっているあいだに画面へもどってきた：Web Audio の時計が止まっていたら、いまのうちに起こしておく（つぎに押したとき、すぐ鳴るように） */
function check() {
  const w = W, c = w?.ctx.currentTime;
  if (w && !w.stuck) setTimeout(() => { if (W === w && !P.on && !w.stuck && !(w.ctx.state === 'running' && w.ctx.currentTime > c)) wakeUp(w); }, 500);
}

// ---------- スリープタイマー ----------
let slT = 0;
/** min＝分・'end'＝いまの曲の終わりまで・0＝なし。clock＝時刻で決めたときの '23:30' */
export function sleep(min, clock = '') {
  clearInterval(slT);
  P.sleep = min === 'end' ? { end: true } : min > 0 ? { at: Date.now() + min * 60000, min, clock } : null;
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
  if (P.on || out) halt();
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
  if (hit) settle();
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
  settle();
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
