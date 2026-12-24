// XEVARION II — MagiLink の中心（★ 2026-12-24 新作・友だちとのメッセージ）
//
// ・決まり（ご指定）：メッセージを送れるのは、自分がフォローした相手だけ。返信する人も、相手のフォローが要る（知らない人から届くことはある）
//   画面だけでなく、Firebase のルール（firebase/database.rules.json の link）でも止めている
// ・この部品は II の本体で動く（サインインしているあいだ、ずっと）。画面は src/apps/link/（橋の X2.link ＝ portal/link-api.js）、
//   未読の印と知らせは portal/link-sign.js、閉じているときの通知は core/link-push.js
// ・場所（Realtime Database の link/）：
//     ids/<ID> = uid                         ID から相手を引く（ID がぴったり合ったときだけ・一覧は読めない）
//     pf/<uid> = { id, name, face, mx, ttl, ttr, msg, at }   名前とアイコン（サインインした人が読める）
//     nm/<2文字>/<uid> = 探す用の名前・ip/<ID のはじめの2文字>/<uid> = ID   検索のさくいん（★ 2026-12-24 ご要望）。「名前でも見つかるようにする」をオフにした人は書かない
//     card/<uid> = { v, d, at }              ID カードの中身（v：fol＝自分がフォローした人だけ・all＝だれでも・no＝見せない）
//     fol/<自分>/<相手>・fan/<相手>/<自分> = 時刻   フォロー（fan はフォローされた側の一覧）
//     block/<自分>/<相手> = true             ブロック（その相手からは送れない・フォローもできない）
//     box/<自分>/<相手> = { at, k, t, f, m, n }    トークの一覧の1行（最後のメッセージ・n＝未読の数）。送った人が相手の n を1つ足す
//     msg/<uid:uid>/<mid> = { f, k, t, at, rm, rf, rt }  メッセージ。k：t 文字・s スタンプ・c ID カード・x 取り消した
//     msg/<uid:uid>/<mid>/r/<uid> = 番号     リアクション（★ 2026-12-24 ご要望・1人1つ・番号は画面の RX の並び）。知らせは鳴らさない
//     img/<uid>/s<番号>・ix/<uid>/s<番号>     画像（★ 2026-12-24 ご要望）。くわしくは core/link-img.js。メッセージは k:t・t:PIC_T・i＝画像の場所
//       （文字のメッセージに i を足した形＝前の版の画面や、置いてある通知の送信役でも「画像を送りました」と出る）
//     read/<uid:uid>/<uid> = 時刻            どこまで読んだか（既読）
// ・軽さ：見はるのは自分の box・fol・fan・block（どれも小さい）だけ。メッセージの本体は、開いているトークのうしろの40件だけ
// ・送るときは、まず端末に置く（linkOut）→ 送れたら消す。電波がなくても消えない・同じものが2通にならない（mid が同じ）
import * as store from './store.js';
import * as account from './account.js';
import * as chara from './chara.js';
import { backend } from './backend/index.js';
import { serverNow } from './clock.js';

// linkPref（pin・mute・nick・read・card・msg・enter・find・nk・so＝スタンプのキャラの順・sug＝入力に合うスタンプ）は boot.js が登録する（同期の最初の読みこみより前）
store.define('linkOut', { sync: false, def: [] });     // 送り待ち [{ peer, mid, k, t, rm, rf, rt, at, err }]
store.define('linkCache', { sync: false, def: null });  // この端末の写し { box, fol, fan, block, pf, msg }（すぐ出す・電波がないとき）
store.define('linkMark', { sync: false, def: '' });     // 名前・アイコンを書いた印
store.define('linkFan', { sync: false, def: [] });      // 見たことのあるフォロワー（新しい人の印）

export const PAGE = 40;
export const TEXT_MAX = 1000;
const PIC_T = '画像を送りました', PIC_KEEP = 30 * 86400000;
const pics = () => import('./link-img.js');
const PF_TTL = 10 * 60000, LIVE_MAX = 80;
const KEEP_TALK = 20, KEEP_MSG = 30;

let S = null;        // { uid, id, box, fol, fan, block, pf, msg, offs, err, ready, t0 }
let active = null;   // いま開いているトーク（uid）
let talk = null;     // 開いているトークの中身
let rtP = null;
const rt = () => (rtP ||= backend().then((be) => be.rt).catch((e) => { rtP = null; throw e; }));
const subs = new Set();
const news = new Set();
const emit = (what, x) => { for (const fn of subs) { try { fn(what, x); } catch (e) { console.error(e); } } };
export function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }
/** 新しいメッセージが届いた（ひらいているトークのぶんは来ない）・フォローされた：fn({ kind:'msg'|'fan', peer, k, t }) */
export function onNews(fn) { news.add(fn); return () => news.delete(fn); }
const tell = (x) => { for (const fn of news) { try { fn(x); } catch (e) { console.error(e); } } };

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const cidOf = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`);
const denied = (e) => /permission/i.test(String(e?.message || e?.code || e || ''));
const goodUid = (u) => typeof u === 'string' && /^[A-Za-z0-9_-]{4,64}$/.test(u);

// ---- 好み（端末どうしで同期）----
export const pref = () => obj(store.get('linkPref'));
export function setPref(part) { store.set('linkPref', { ...pref(), ...part }); emit('pref'); }
const inMap = (k, uid) => !!obj(pref()[k])[uid];
export const pinned = (uid) => inMap('pin', uid);
export const muted = (uid) => inMap('mute', uid);
export function toggle(k, uid, on) {
  const m = { ...obj(pref()[k]) };
  if (on) m[uid] = 1; else delete m[uid];
  setPref({ [k]: m });
}
export function setNick(uid, s) {
  const m = { ...obj(pref().nick) };
  s = String(s || '').trim().slice(0, 16);
  if (s) m[uid] = s; else delete m[uid];
  setPref({ nick: m });
}

// ---- 端末の写し ----
let saveT = 0;
function cache() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    if (!S || store.userId() !== S.uid) return;
    const talks = Object.entries(S.box).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, KEEP_TALK).map(([u]) => u);
    const msg = {};
    for (const u of talks) if (S.msg[u]) msg[u] = Object.fromEntries(Object.entries(S.msg[u]).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-KEEP_MSG));
    const near = (u) => S.fol[u] || S.fan[u] || S.block[u] || S.box[u];   // 検索で見ただけの人は残さない
    store.set('linkCache', { box: S.box, fol: S.fol, fan: S.fan, block: S.block, pf: Object.fromEntries(Object.entries(S.pf).filter(([u]) => near(u))), msg });
  }, 600);
}

// ---- 始める・止める ----
export function start(u) {
  if (S && S.uid === u.uid) return;
  stop();
  const c = obj(store.get('linkCache'));
  const me = (S = { uid: u.uid, id: u.id, box: obj(c.box), fol: obj(c.fol), fan: obj(c.fan), block: obj(c.block), pf: obj(c.pf), msg: obj(c.msg), offs: [], err: '', ready: false, t0: 0 });
  rt().then((r) => {
    if (S !== me) return;
    const watch = (k, fn) => me.offs.push(r.on(`link/${k}/${me.uid}`, (v) => { if (S === me) fn(obj(v)); }, (e) => { if (S === me) { me.err = denied(e) ? 'denied' : 'net'; emit('state'); } }));
    watch('box', (v) => {
      const first = !me.ready, old = me.box;
      me.box = v;
      me.ready = true;
      me.err = '';
      for (const [p, b] of Object.entries(v)) {
        if (b.f !== p || b.k === 'x' || !(b.n > 0) || me.block[p] || (old[p] && old[p].m === b.m)) continue;
        if (p === active && !document.hidden) continue;
        // ひらいたときに、もう届いていたぶんは、1件ずつは知らせない（未読の印だけ）
        if (!first && !muted(p)) person(p, (q) => tell({ kind: 'msg', peer: p, name: q.name, face: q.face, k: b.k, t: b.t || '', m: b.m }));
      }
      if (active) markRead();
      cache();
      emit('box');
    });
    watch('fan', (v) => {
      const first = !me.fanReady, old = me.fan;
      me.fan = v;
      me.fanReady = true;
      if (!first) for (const p of Object.keys(v)) if (!old[p]) person(p, (q) => tell({ kind: 'fan', peer: p, name: q.name, face: q.face, both: !!me.fol[p] }));
      cache();
      emit('people');
    });
    watch('fol', (v) => { me.fol = v; cache(); emit('people'); });
    watch('block', (v) => { me.block = v; cache(); emit('people'); });
    flush();
  }).catch((e) => console.warn('link', e));
  setTimeout(() => { if (S === me) publish(); }, 5000);
  setTimeout(() => { if (S === me) tidyPics(); }, 20000);
}
export function stop() {
  if (!S) return;
  closeTalk();
  S.offs.splice(0).forEach((f) => { try { f(); } catch { /* もう止まっている */ } });
  idx.clear();
  clearTimeout(saveT);
  if (live) livePeople(true);
  S = null;
  emit('state');
  setTimeout(() => pics().then((P) => P.sweep()).catch(() => {}), 3000);
}
addEventListener('online', () => { if (S) publish(); setTimeout(markRead, 1500); if (S) setOut((l) => l.map((o) => (o.err === 'net' ? { ...o, err: '' } : o))); flush(); });

/** 'off'（サインインしていない）・'denied'（ルールをまだ貼っていない）・'wait'・'ok' */
export const state = () => (!S ? 'off' : S.err === 'denied' ? 'denied' : S.ready ? 'ok' : 'wait');
export const me = () => (S ? { uid: S.uid, id: S.id, name: account.profile().name || S.id, face: chara.iconChar()?.id || '' } : null);

// ---- 自分の名前とアイコンを書く（変わったときだけ）----
let pubBusy = false;
export async function publish() {
  if (!S || navigator.onLine === false) return false;
  if (pubBusy) { pubSoon(); return false; }   // 書いているあいだに、また変わった → 終わってから書く
  const my = S, m = me();
  const ic = chara.iconChar();
  let title = null;
  try { title = (await import('./achieve.js')).current(); } catch { /* 称号なしで書く */ }
  if (S !== my) return false;
  pubName();
  const row = { id: m.id, name: m.name.slice(0, 24), face: m.face, mx: !!(ic && chara.isMax(ic.id)), msg: String(pref().msg || '').slice(0, 60) };
  if (title) { row.ttl = String(title.name).slice(0, 40); row.ttr = String(title.r || 'b').slice(0, 2); }
  const sig = JSON.stringify(row);
  if (store.get('linkMark') === sig) return true;
  pubBusy = true;
  try {
    const r = await rt();
    await r.update('link', { [`ids/${m.id}`]: my.uid, [`pf/${my.uid}`]: { ...row, at: r.now() } });
    if (S === my) store.set('linkMark', sig);
    return true;
  } catch (e) {
    console.warn('link: 名前を書けませんでした（Firebase のルールに link を貼る前は、こうなります）', e?.message || e);
    if (!denied(e)) pubSoon(60000);
    return false;
  } finally { pubBusy = false; }
}
let pubT = 0;
const pubSoon = (ms = 500) => { clearTimeout(pubT); pubT = setTimeout(publish, ms); };
// ---- 名前と、ID の途中までの検索（★ 2026-12-24 ご要望「ID が分からなくても名前で」「ID も、すべて入力していなくても候補を」）----
// 名前のさくいん（nm）は、となり合う2文字ずつ（「みづき」→「みづ」「づき」）＝途中の文字でも見つかる。名前が1文字の人は、その1文字
// ID のさくいん（ip）は、はじめの2文字だけ＝はじめから順に入れれば見つかる
/** 探す用の形：全角と半角・大文字と小文字・ひらがなとカタカナ・空白や記号のちがいを気にしない */
export const nameKey = (s) => [...String(s || '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[^\p{L}\p{N}\p{M}\p{Emoji_Presentation}]|\ufe0f/gu, '')].slice(0, 24).join('');
const grams = (k) => { const c = [...k]; return c.length < 2 ? c : [...new Set(c.slice(1).map((x, i) => c[i] + x))]; };
let nmBusy = false;
/** 自分のさくいんを書く（名前か設定が変わったときだけ）。いま書いてあるものは linkPref.nk＝「名前|」（端末どうしで同期）・オフなら空
 *  名前とアイコンとは別に書く：Firebase のルールに nm・ip を貼る前は、ここだけが断られる（ID ぜんぶでの検索とメッセージは、そのまま使える） */
async function pubName() {
  const my = S, on = pref().find !== false, now = nameKey(me().name), want = on ? now + '|' : '', had = String(pref().nk || '');
  if (nmBusy || had === want) return;
  nmBusy = true;
  const part = { [`ip/${my.id.slice(0, 2)}/${my.uid}`]: on ? my.id : null };
  for (const g of [...grams(had.split('|')[0]), ...grams(now)]) part[`nm/${g}/${my.uid}`] = null;
  if (on) for (const g of grams(now)) part[`nm/${g}/${my.uid}`] = now;
  try {
    await (await rt()).update('link', part);
    if (S === my) setPref({ nk: want });
  } catch (e) { console.warn('link: 名前での検索の用意ができませんでした（Firebase のルールに nm・ip を貼る前は、こうなります）', e?.message || e); } finally { nmBusy = false; }
}
// copies＝完凸になったとき（アイコンが光る）
for (const k of ['profile', 'icon', 'partner', 'copies', 'myTitle', 'linkPref']) store.on(k, () => pubSoon());

// ---- 相手 ----
const clean = (v) => {
  v = obj(v);
  const s = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
  const id = /^[a-z0-9_]{3,16}$/.test(v.id) ? v.id : '';
  return { id, name: s(v.name, 24) || id, face: chara.byId(v.face) ? v.face : '', mx: v.mx === true, ttl: s(v.ttl, 40), ttr: /^[bsgrhv]$/.test(v.ttr) ? v.ttr : 'b', msg: s(v.msg, 80) };
};
const asking = new Map();
function gotPf(my, uid, v) {
  if (!v || S !== my || !my) return null;
  const q = { ...clean(v), ts: Date.now() }, old = my.pf[uid];
  my.pf[uid] = q;
  if (!old || JSON.stringify({ ...old, ts: 0 }) !== JSON.stringify({ ...q, ts: 0 })) emit('people');
  cache();
  return q;
}
// ★ 2026-12-25 ご指摘「相手がアイコンを変えても反映されない」：前は読んでから10分は読み直さず、画面を開いたままだと読み直すきっかけもなかった。
//   MagiLink をひらいているあいだは、画面に出した人の名前とアイコンを見はり、変わったらすぐ直す（LIVE_MAX 人まで・とじたらやめる）
let live = null;   // uid → やめる関数
export function livePeople(on) {
  if (live) for (const f of live.values()) try { f?.(); } catch { /* もう止まっている */ }
  live = on ? new Map() : null;
}
function watchPf(uid) {
  const my = S, L = live;
  if (!L || !my || L.has(uid) || L.size >= LIVE_MAX || !goodUid(uid) || !(my.fol[uid] || my.fan[uid] || my.box[uid])) return;
  L.set(uid, null);
  rt().then((r) => { if (live === L && S === my) L.set(uid, r.on(`link/pf/${uid}`, (v) => { if (live === L) gotPf(my, uid, v); }, () => L.delete(uid))); }).catch(() => L.delete(uid));
}
function fetchPf(uid) {
  if (asking.has(uid)) return asking.get(uid);
  const my = S;
  const p = rt().then((r) => r.get(`link/pf/${uid}`)).then((v) => gotPf(my, uid, v)).catch(() => null).finally(() => asking.delete(uid));
  asking.set(uid, p);
  return p;
}
const nameOf = (uid, q) => obj(pref().nick)[uid] || (q && q.name) || '…';
/** 相手の名前とアイコン（すぐ返す・古ければ裏で読み直して 'people' を知らせる）。cb があれば、名前が分かってから呼ぶ */
export function person(uid, cb) {
  watchPf(uid);
  const q = S && S.pf[uid];
  const p = q && Date.now() - q.ts < PF_TTL ? null : S && goodUid(uid) ? fetchPf(uid) : null;
  const out = (v) => ({ uid, id: v?.id || '', name: nameOf(uid, v), real: v?.name || '', face: v?.face || '', mx: !!v?.mx, ttl: v?.ttl || '', ttr: v?.ttr || 'b', msg: v?.msg || '',
    fol: !!(S && S.fol[uid]), fan: !!(S && S.fan[uid]), block: !!(S && S.block[uid]), pin: pinned(uid), mute: muted(uid), nick: obj(pref().nick)[uid] || '' });
  // 知らせに出す名前と顔：古いときは、新しいのを少しだけ待つ
  if (cb) { if (!p) cb(out(q)); else Promise.race([p, new Promise((r) => setTimeout(r, 2500))]).then((v) => cb(out(v || q))); }
  return out(q);
}
export const follows = () => (S ? Object.keys(S.fol).filter((u) => !S.block[u]) : []);
export const fans = () => (S ? Object.entries(S.fan).filter(([u]) => !S.fol[u] && !S.block[u]).sort((a, b) => b[1] - a[1]).map(([u]) => u) : []);
export const blocks = () => (S ? Object.keys(S.block) : []);
export const newFans = () => { const seen = new Set(store.get('linkFan') || []); return fans().filter((u) => !seen.has(u)); };
export function seeFans() { if (newFans().length) { store.set('linkFan', Object.keys(S.fan)); emit('people'); } }

/** ID から相手を探す → { uid, … } か { error: 'format'|'self'|'none'|'net'|'denied' } */
export async function find(id) {
  id = String(id || '').trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9_]{3,16}$/.test(id)) return { error: 'format' };
  if (!S) return { error: 'net' };
  if (id === S.id) return { error: 'self' };
  if (navigator.onLine === false) return { error: 'net' };
  try {
    const uid = await (await rt()).get(`link/ids/${id}`);
    if (!goodUid(uid)) return { error: 'none' };
    delete S.pf[uid];
    if (!(await fetchPf(uid))) return { error: 'none' };
    return person(uid);
  } catch (e) { return { error: denied(e) ? 'denied' : 'net' }; }
}
const HITS = 20;
const idx = new Map();   // さくいんの控え（1分）：1文字足すたびに読み直さない
function readIdx(path) {
  const c = idx.get(path);
  if (c && Date.now() - c.at < 60000) return c.p;
  const p = rt().then((r) => r.get('link/' + path)).then(obj);
  idx.set(path, { p, at: Date.now() });
  p.catch(() => idx.delete(path));
  return p;
}
/** ID か名前で探す（2文字から）→ { list: [相手…], more, hit }。順＝ID がぴったり（hit がその uid）→ 名前が同じ → ID のはじめが同じ → 名前のはじめが同じ → 名前の途中
 *  だめなとき { error: 'empty'|'short'|'self'|'nobody'|'names'（ルールを貼る前＝ID をぜんぶ入れたときだけ探せる）|'net'|'denied' } */
export async function search(text) {
  text = String(text || '').trim();
  const id = text.toLowerCase().replace(/^@/, ''), k = nameKey(text), full = /^[a-z0-9_]{3,16}$/.test(id), head = /^[a-z0-9_]{2,16}$/.test(id);
  if (!head && !k) return { error: 'empty' };
  if (offline()) return offline();
  const my = S;
  let bad = '';
  const soft = (path) => readIdx(path).catch((e) => { bad = denied(e) ? 'names' : 'net'; return {}; });
  const [a, ids, names] = await Promise.all([full ? find(id) : null, head ? soft('ip/' + id.slice(0, 2)) : {}, k ? soft('nm/' + [...k].slice(0, 2).join('')) : {}]);
  if (S !== my) return { error: 'net' };
  const hit = a && !a.error ? a.uid : '', rank = new Map(hit ? [[hit, [0, 0, '']]] : []);
  const add = (u, n, t) => { const r = rank.get(u); if (goodUid(u) && u !== my.uid && (!r || n < r[0])) rank.set(u, [n, t.length, t]); };
  for (const [u, v] of Object.entries(ids)) if (typeof v === 'string' && v.startsWith(id)) add(u, 2, v);
  for (const [u, v] of Object.entries(names)) if (typeof v === 'string' && v.includes(k)) add(u, v === k ? 1 : v.startsWith(k) ? 3 : 4, v);
  const line = [...rank].sort(([, x], [, y]) => x[0] - y[0] || x[1] - y[1] || (x[2] < y[2] ? -1 : 1)).map(([u]) => u), top = line.slice(0, HITS + 10);
  await Promise.all(top.map((u) => (my.pf[u] && Date.now() - my.pf[u].ts < PF_TTL ? null : fetchPf(u))));
  if (S !== my) return { error: 'net' };
  // 名前を変えた人の、前の名前のさくいんが残っていることがある → いまの名前でもう一度たしかめる
  const ok = top.filter((u) => my.pf[u] && (u === hit || (head && my.pf[u].id.startsWith(id)) || (k && nameKey(my.pf[u].name).includes(k))));
  if (ok.length) return { list: ok.slice(0, HITS).map((u) => person(u)), more: ok.length > HITS || line.length > top.length, hit };
  if (a && a.error !== 'none') return a;
  return { error: bad || (!head && [...k].length < 2 ? 'short' : 'nobody') };
}
async function put(part) {
  try { await (await rt()).update('link', part); return { ok: true }; } catch (e) { console.warn('link', e?.message || e); return { error: denied(e) ? 'denied' : 'net' }; }
}
const offline = () => (!S || navigator.onLine === false ? { error: 'net' } : null);
export async function follow(uid) {
  if (offline()) return offline();
  if (!goodUid(uid) || uid === S.uid) return { error: 'denied' };
  await publish();   // 相手の画面に名前が出るように、先に自分の名前を書いておく
  const n = (await rt()).now();
  return put({ [`fol/${S.uid}/${uid}`]: n, [`fan/${uid}/${S.uid}`]: n });
}
export const unfollow = async (uid) => offline() || put({ [`fol/${S.uid}/${uid}`]: null, [`fan/${uid}/${S.uid}`]: null });
/** ブロック：フォローも外す・相手のフォローの一覧からも消える（相手には知らせない） */
export const block = async (uid, on) => offline() || put(on
  ? { [`block/${S.uid}/${uid}`]: true, [`fol/${S.uid}/${uid}`]: null, [`fan/${uid}/${S.uid}`]: null, [`fan/${S.uid}/${uid}`]: null }
  : { [`block/${S.uid}/${uid}`]: null });

// ---- ID カード ----
export async function putCard(data) {
  if (!S) return false;
  const v = ['all', 'no'].includes(pref().card) ? pref().card : 'fol';
  const row = { v, at: 0 };
  if (v !== 'no') row.d = JSON.stringify(data);
  const r = await rt();
  row.at = r.now();
  return put({ [`card/${S.uid}`]: row });
}
/** → { d } か { error: 'private'|'net' } */
export async function getCard(uid) {
  try {
    const v = await (await rt()).get(`link/card/${uid}`);
    if (!v || typeof v.d !== 'string') return { error: 'private' };
    return { d: JSON.parse(v.d) };
  } catch (e) { return { error: denied(e) ? 'private' : 'net' }; }
}

// ---- トークの一覧 ----
export function talks() {
  if (!S) return [];
  const out = store.get('linkOut') || [];
  const wait = {};
  for (const o of out) wait[o.peer] = o;   // 送り待ちの最後の1つ
  const row = (peer) => {
    const b = S.box[peer] || {}, w = wait[peer];
    const l = w && w.at > (b.at || 0) ? { at: w.at, k: w.k, t: w.t, f: S.uid, wait: w.err ? 'err' : 'wait' } : { at: b.at || 0, k: b.k, t: b.t || '', f: b.f, wait: '' };
    return { peer, ...l, n: b.n > 0 ? b.n : 0 };
  };
  return [...new Set([...Object.keys(S.box), ...Object.keys(wait)])].filter((p) => !S.block[p]).map(row)
    .sort((a, b) => (pinned(b.peer) - pinned(a.peer)) || b.at - a.at);
}
/** 未読の合計（ミュートした相手・ブロックした相手は数えない） */
export const unread = () => (S ? Object.entries(S.box).reduce((s, [p, b]) => s + (b.n > 0 && !S.block[p] && !muted(p) ? b.n : 0), 0) : 0);
/** 一覧から消す（メッセージは残る・新しく届くか送ると、また出る） */
export const hideTalk = async (peer) => offline() || put({ [`box/${S.uid}/${peer}`]: null });

// ---- トーク ----
const view = () => {
  if (!S || !talk) return null;
  const waiting = (store.get('linkOut') || []).filter((o) => o.peer === talk.peer);
  const sent = S.msg[talk.peer] || {};
  const list = Object.entries(sent).filter(([, m]) => m && typeof m === 'object').map(([mid, m]) => ({ mid, ...m }));
  for (const o of waiting) if (!sent[o.mid]) list.push({ mid: o.mid, f: S.uid, k: o.k, t: o.t, i: o.i, at: o.at, rm: o.rm, rf: o.rf, rt: o.rt, wait: o.err || 'wait' });
  list.sort((a, b) => (a.mid < b.mid ? -1 : 1));
  return { peer: talk.peer, list, more: talk.more, readAt: talk.readAt, first: talk.first };
};
const paint = () => { if (talk && talk.cb) { const v = view(); if (v) talk.cb(v); } };

/** トークを開く。cb({ peer, list, more, readAt, first }) が、変わるたびに来る。first＝ひらいたときの、未読の1つめの mid */
export async function openTalk(peer, cb) {
  closeTalk();
  if (!S || !goodUid(peer) || peer === S.uid) return;
  const my = S, T = (talk = { peer, cb, cid: cidOf(S.uid, peer), more: false, readAt: 0, offs: [], first: '', live: false, sentRead: 0 });
  const un = S.box[peer]?.n || 0;
  if (!un) T.sentRead = S.box[peer]?.at || 0;   // 未読がなければ、既読はもう書いてある
  active = peer;
  paint();   // 写しから、すぐ出す
  const r = await rt();
  if (talk !== T || S !== my) return;
  T.offs.push(r.last(`link/msg/${T.cid}`, PAGE, (v) => {
    if (talk !== T) return;
    v = obj(v);
    const keys = Object.keys(v).sort();
    const old = my.msg[peer] || {}, undone = keys.filter((k) => v[k].k === 'x' && old[k]?.i);
    if (undone.length) pics().then((P) => P.del(my.uid, undone)).catch(() => {});   // 取り消された画像は、この端末からも消す
    // 端末の写しのうち、いま届いた範囲より前のものは、間が空いているかもしれない → はじめて届いたときは写しを入れかえる
    if (!T.live) {
      T.live = true;
      my.msg[peer] = v;
      T.more = keys.length >= PAGE;
      const got = keys.filter((k) => v[k].f === peer && v[k].k !== 'x');
      if (un > 0 && got.length) T.first = got[Math.max(0, got.length - un)];
    } else my.msg[peer] = { ...my.msg[peer], ...v };
    cache();
    paint();
    markRead();
  }, () => { T.err = true; paint(); }));
  T.offs.push(r.on(`link/read/${T.cid}/${peer}`, (v) => { if (talk === T) { T.readAt = Number(v) || 0; paint(); } }));
}
export function closeTalk() {
  if (!talk) return;
  talk.offs.splice(0).forEach((f) => f());
  talk = null;
  active = null;
}
/** 前のメッセージを読む。読めた数を返す */
export async function older() {
  const T = talk, my = S;
  if (!T || !T.more || T.busy) return 0;
  const first = Object.keys(my.msg[T.peer] || {}).sort()[0];
  if (!first) return 0;
  T.busy = true;
  try {
    const v = obj(await (await rt()).older(`link/msg/${T.cid}`, first, PAGE));
    if (talk !== T) return 0;
    const n = Object.keys(v).length;
    T.more = n >= PAGE;
    my.msg[T.peer] = { ...v, ...my.msg[T.peer] };
    paint();
    return n;
  } catch { return 0; } finally { T.busy = false; }
}
/** 読んだ：画面が見えていて、そのトークを開いているときだけ。★ 2026-12-25 書けなかったら、少しあとにもう一度（前は、つぎに何か届くまで未読の数が残った） */
let readT = 0;
export async function markRead() {
  if (!S || !talk || document.hidden || !talk.live || navigator.onLine === false) return;
  const T = talk, b = S.box[T.peer];
  if (!b) return;
  const up = {};
  if (b.n > 0) up[`box/${S.uid}/${T.peer}/n`] = 0;
  if (b.f === T.peer && pref().read !== false && (b.at || 0) > T.sentRead) up[`read/${T.cid}/${S.uid}`] = (await rt()).now();
  if (!Object.keys(up).length || talk !== T) return;
  const was = T.sentRead, key = `box/${S.uid}/${T.peer}/n`;
  T.sentRead = b.at || 0;
  let res = await put(up);
  if (res.error === 'denied' && key in up && Object.keys(up).length > 1) res = await put({ [key]: 0 });
  if (res.error === 'net' && talk === T) { T.sentRead = was; clearTimeout(readT); readT = setTimeout(markRead, 6000); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { markRead(); flush(); } });
for (const k of ['pageshow', 'focus']) addEventListener(k, () => { if (S && talk) markRead(); });

// ---- 送る ----
let lastT = 0;
function newMid() {
  lastT = Math.max(lastT + 1, Math.floor(serverNow()));
  const b = crypto.getRandomValues(new Uint8Array(8));
  return lastT.toString(36).padStart(9, '0') + [...b].map((x) => (x % 36).toString(36)).join('');
}
const setOut = (fn) => store.set('linkOut', fn(store.get('linkOut') || []));
/** 送る。o＝{ k:'t'|'s'|'c', t, reply:{ mid, f, t } }。端末に置いてから送るので、すぐ画面に出る */
export function send(peer, { k = 't', t = '', reply = null } = {}) {
  if (!S || !goodUid(peer)) return { error: 'net' };
  t = String(t).slice(0, TEXT_MAX);
  if (k !== 'c' && !t.trim()) return { error: 'empty' };
  if (!S.fol[peer]) return { error: 'follow' };
  const o = { peer, mid: newMid(), k, t, at: Math.floor(serverNow()) };
  if (reply) { o.rm = String(reply.mid).slice(0, 24); o.rf = String(reply.f).slice(0, 64); o.rt = String(reply.t).slice(0, 80); }
  setOut((l) => [...l, o]);
  paint();
  emit('box');
  flush();
  return { ok: true, mid: o.mid };
}
/** 画像を送る。list＝link-img.js の shrink() の結果。端末にしまってから送るので、電波がなくても消えない */
export async function sendPics(peer, list) {
  if (!S || !goodUid(peer) || !list.length) return { error: 'net' };
  if (!S.fol[peer]) return { error: 'follow' };
  if (!S.fan[peer]) return { error: 'both' };
  const my = S, P = await pics();
  if (navigator.onLine !== false) {
    try {
      const n = (await P.room(await rt(), my.uid)) - (store.get('linkOut') || []).filter((o) => o.i).length;
      if (n < list.length) return { error: 'many', left: Math.max(0, n) };
    } catch (e) { return { error: denied(e) ? 'soon' : 'net' }; }
  }
  for (const x of list) {
    if (S !== my) return { error: 'net' };
    const o = { peer, mid: newMid(), k: 't', t: PIC_T, i: P.tag('-', x), at: Math.floor(serverNow()) };
    await P.put(my.uid, o.mid, x.d);
    if (S === my) setOut((l) => [...l, o]);
  }
  paint();
  emit('box');
  flush();
  return { ok: true };
}
/** ひらいているトークの画像を読む → { blob } か { error: 'gone'|'net' } */
export async function pic(mid) {
  const my = S, T = talk, o = (store.get('linkOut') || []).find((x) => x.mid === mid), m = my && T && (my.msg[T.peer]?.[mid] || (o && { ...o, f: my.uid }));
  if (!m || !m.i) return { error: 'gone' };
  try { return await (await pics()).load(rt, my.uid, { mid, ...m }); } catch (e) { console.warn('link pic', e); return { error: 'net' }; }
}
/** 30日たった自分の画像を、置き場から消す */
async function tidyPics() {
  const my = S;
  if (navigator.onLine === false) return;
  try {
    const v = obj(await (await rt()).get(`link/ix/${my.uid}`)), part = {};
    for (const [s, at] of Object.entries(v)) if (serverNow() - at > PIC_KEEP) part[`img/${my.uid}/${s}`] = part[`ix/${my.uid}/${s}`] = null;
    if (S === my && Object.keys(part).length) put(part);
  } catch { /* ルールを貼る前・電波がない → つぎにひらいたとき */ }
}
export function retry(mid) { setOut((l) => l.map((o) => (o.mid === mid ? { ...o, err: '' } : o))); paint(); flush(); }
export function dropOut(mid) {
  const my = S, o = (store.get('linkOut') || []).find((x) => x.mid === mid);
  if (my && o?.i) pics().then((P) => P.del(my.uid, [mid])).catch(() => {});
  setOut((l) => l.filter((x) => x.mid !== mid));
  paint();
  emit('box');
}

async function flush() {
  if (!S || S.flushing || navigator.onLine === false) return;
  const my = S;
  my.flushing = true;
  try {
    for (;;) {
      const o = (store.get('linkOut') || []).find((x) => !x.err);
      if (!o || S !== my) break;
      const r = await rt();
      const cid = cidOf(my.uid, o.peer), n = r.now();
      const m = { f: my.uid, k: o.k, at: n };
      for (const f of ['t', 'rm', 'rf', 'rt']) if (o[f]) m[f] = o[f];
      const b = { at: n, k: o.k, f: my.uid, m: o.mid };
      if (o.k === 't') b.t = o.t.replace(/\s+/g, ' ').slice(0, 80);
      let err = '', more = null;
      if (o.i) {
        const x = await (await pics()).ready(r, my.uid, o);
        if (S !== my) break;
        if (x.err) err = x.err; else { m.i = x.i; more = x.part; }
      }
      if (!err) try {
        await r.update('link', { ...more, [`msg/${cid}/${o.mid}`]: m, [`box/${o.peer}/${my.uid}`]: { ...b, n: r.inc(1) }, [`box/${my.uid}/${o.peer}`]: { ...b, n: 0 } });
      } catch (e) {
        // 前に送れていて、返事だけ届かなかったときは、もう入っている（同じ mid には書けない）
        const there = denied(e) && (await r.get(`link/msg/${cid}/${o.mid}`).catch(() => null));
        if (!there) err = denied(e) ? 'denied' : 'net';
      }
      if (S !== my) break;
      if (err) { setOut((l) => l.map((x) => (x.mid === o.mid ? { ...x, err } : x))); paint(); emit('box'); continue; }
      (my.msg[o.peer] ||= {})[o.mid] ||= { ...m, at: o.at };   // 見はりが届くまでのあいだ、消えて見えないように
      setOut((l) => l.filter((x) => x.mid !== o.mid));
      paint();
      emit('box');
      import('./link-push.js').then((p) => p.ping(o.peer, o.mid)).catch(() => {});
    }
  } catch (e) { console.warn('link: 送れませんでした', e); } finally { my.flushing = false; }
}

/** リアクションを付ける（n＝番号・null＝外す）。先に画面を変えて、だめならもどす */
export async function react(mid, n) {
  if (!S || !talk) return { error: 'net' };
  if (offline()) return offline();
  const T = talk, my = S, m = my.msg[T.peer]?.[mid];
  if (!m || m.k === 'x') return { error: 'denied' };
  if (n !== null && !my.fol[T.peer]) return { error: 'follow' };
  const was = obj(m.r), set = (r) => { if (my.msg[T.peer]?.[mid]) my.msg[T.peer][mid] = { ...my.msg[T.peer][mid], r }; cache(); paint(); };
  const { [my.uid]: mine, ...rest } = was;
  set(n === null ? rest : { ...rest, [my.uid]: n });
  const res = await put({ [`msg/${T.cid}/${mid}/r/${my.uid}`]: n });
  if (res.error && S === my) set(was);
  return res;
}

/** 送信を取り消す（自分のメッセージだけ・相手の画面からも消える） */
export async function unsend(mid) {
  if (!S || !talk) return { error: 'net' };
  if (offline()) return offline();
  const T = talk, my = S, m = my.msg[T.peer]?.[mid];
  if (!m || m.f !== my.uid) return { error: 'denied' };
  const part = { [`msg/${T.cid}/${mid}`]: { f: my.uid, k: 'x', at: m.at } };
  if (m.i) {   // 置き場の画像も消す（もう上書きされて、ちがう画像になっているときは、さわらない）
    const P = await pics(), s = P.slotOf(m.i);
    if (s && (await (await rt()).get(`link/img/${my.uid}/${s}/m`).catch(() => '')) === mid) part[`img/${my.uid}/${s}`] = part[`ix/${my.uid}/${s}`] = null;
    P.del(my.uid, [mid]);
  }
  const res = await put(part);
  if (res.error) return res;
  // 一覧の最後の1行も直す（相手の一覧は、最後がこのメッセージのときだけ書ける＝ルール）
  const mine = my.box[T.peer];
  if (mine && mine.m !== mid) return { ok: true };   // 最後のメッセージではない（相手の一覧にも出ていない）
  if (mine) put({ [`box/${my.uid}/${T.peer}/k`]: 'x', [`box/${my.uid}/${T.peer}/t`]: null });
  put({ [`box/${T.peer}/${my.uid}/m`]: mid, [`box/${T.peer}/${my.uid}/k`]: 'x', [`box/${T.peer}/${my.uid}/t`]: null });
  return { ok: true };
}
