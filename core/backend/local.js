// XEVARION II — 手元の試験用の裏方
// この端末の localStorage の「x2dev.」の中だけで、アカウントとクラウドのまねをする。
// 本物の Firebase には何も送らない。合わせ方は本物と同じ merge.js を使う。
import { mergeRec } from '../merge.js';

export const name = 'local';
const K = 'x2dev.server';
const SK = 'x2dev.session';
const wait = (ms = 140) => new Promise((r) => setTimeout(r, ms));

class BackendError extends Error {
  constructor(code) { super(code); this.code = code; }
}

function load() {
  try { return JSON.parse(localStorage.getItem(K)) || { users: {}, ids: {} }; } catch { return { users: {}, ids: {} }; }
}
function save(d) { localStorage.setItem(K, JSON.stringify(d)); }
async function hash(id, pass) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`x2dev:${id}:${pass}`));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

let user = null;
let authCb = null;
function setUser(u) {
  user = u;
  if (u) localStorage.setItem(SK, JSON.stringify(u)); else localStorage.removeItem(SK);
  if (authCb) authCb(u);
}

export async function init() {
  const slow = Number(localStorage.getItem('x2dev.slowInit')) || 0;   // 試験用：サインインの確かめを遅らせる（ミリ秒・マイナス＝できない）
  if (slow < 0) throw new BackendError('network');
  if (slow) await wait(slow);
  try { user = JSON.parse(localStorage.getItem(SK)); } catch { user = null; }
  if (user && !load().users[user.uid]) user = null; // 試験データを消したあと
}
export function onAuth(cb) {
  authCb = cb;
  setTimeout(() => cb(user), 0);
  return () => { authCb = null; };
}

export async function signUp(id, pass, profile) {
  await wait();
  const d = load();
  if (d.ids[id]) throw new BackendError('id-taken');
  const uid = 'dev_' + Math.random().toString(36).slice(2, 10);
  d.ids[id] = uid;
  d.users[uid] = { id, pass: await hash(id, pass), profile: { ...profile, id, createdAt: Date.now() }, data: {} };
  save(d);
  const u = { uid, id };
  setUser(u);
  return u;
}
export async function signIn(id, pass) {
  await wait();
  const d = load();
  const uid = d.ids[id];
  if (!uid || d.users[uid].pass !== (await hash(id, pass))) throw new BackendError('bad-login');
  const u = { uid, id };
  setUser(u);
  return u;
}
export async function signOut() { setUser(null); }
/** 合言葉を変える（本物と同じく、今の合言葉がちがえば 'bad-old'） */
export async function changePass(id, oldPass, newPass) {
  await wait();
  if (!user) throw new BackendError('no-auth');
  const d = load();
  const u = d.users[user.uid];
  if (!u || u.id !== id || u.pass !== (await hash(id, oldPass))) throw new BackendError('bad-old');
  if (String(newPass).length < 6) throw new BackendError('weak-pass');
  u.pass = await hash(id, newPass);
  save(d);
}

export async function getProfile(uid) { await wait(40); return load().users[uid]?.profile || null; }
export async function setProfile(uid, part) {
  await wait(40);
  const d = load();
  if (d.users[uid]) { Object.assign(d.users[uid].profile, part); save(d); }
}

export async function pull(uid) {
  await wait();
  return JSON.parse(JSON.stringify(load().users[uid]?.data || {}));
}
/** 小さい記録を見はる（本物は Firebase の onValue・手元は別のタブで書かれたとき） */
export function watch(uid, names, cb) {
  const on = (e) => { if (e.key !== K) return; const d = load().users[uid]?.data || {}; names.forEach((n) => d[n] && cb(n, JSON.parse(JSON.stringify(d[n])))); };
  addEventListener('storage', on);
  return () => removeEventListener('storage', on);
}
/** 送られた記録をクラウド側で合わせて、合わせた結果を返す（本物はトランザクション） */
export async function push(uid, recs, kinds) {
  await wait();
  const d = load();
  const u = d.users[uid];
  if (!u) throw new BackendError('no-user');
  const out = {};
  for (const [n, r] of Object.entries(recs)) {
    u.data[n] = mergeRec(kinds[n] || 'lww', u.data[n] || null, r);
    out[n] = u.data[n];
  }
  save(d);
  return out;
}

/** パーティーの連携：その人の ID と合言葉を確かめる（この端末のサインインは切りかえない） */
export async function verifyLogin(id, pass) {
  await wait();
  const d = load();
  const uid = d.ids[id];
  if (!uid || d.users[uid].pass !== (await hash(id, pass))) throw new BackendError('bad-login');
  const u = d.users[uid];
  return { uid, id, name: u.profile?.name || id, partner: u.data?.partner?.v || null, icon: u.data?.icon?.v || null };
}

/** 受け取り箱へ送る（パーティーの賞金など）。同じ印で送り直しても1つ（送った人だけが上書きできる） */
export async function sendInbox(to, mid, msg) {
  await wait(60);
  if (!user) throw new BackendError('no-auth');
  const d = load();
  if (!d.users[to] || to === user.uid) throw new BackendError('denied');
  const box = ((d.inbox ||= {})[to] ||= {});
  if (box[mid] && box[mid].from !== user.uid) throw new BackendError('denied');
  box[mid] = { ...msg, from: user.uid };
  save(d);
}
/** 自分の受け取り箱から取り出す（取り出したものはクラウドから消える） */
export async function takeInbox(uid) {
  await wait(60);
  if (!user || user.uid !== uid) return [];
  const d = load();
  const box = d.inbox?.[uid] || {};
  const out = Object.entries(box).map(([mid, m]) => ({ mid, ...m }));
  if (out.length) { delete d.inbox[uid]; save(d); }
  return out;
}

// ---- 初代のアカウント（はじまり特典の確認・core/veteran.js）：手元は試験用の表だけ（本物の初代は読まない）----
// ★ 試験用の初代アカウントの表示名と PIN は docs/testing.md に書いてある。PIN の形は初代と同じ（SHA-256「xevarion-pin:」＋PIN）
// 'OldNetFail' は「通信できない」を試すためのもの
const OLD_TEST = [['-x2devOld01', 'OldTester', '1234'], ['-x2devOld02', 'OldNoPin', ''], ['-x2devOld03', 'OldTester2', '5678']];
async function oldPin(pin) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('xevarion-pin:' + pin));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export async function oldAccounts(lower) {
  await wait(300);
  if (lower === 'oldnetfail') throw new BackendError('network');
  const out = [];
  for (const [uid, name, pin] of OLD_TEST) if (name.toLowerCase() === lower) out.push({ uid, name, h: pin ? await oldPin(pin) : '' });
  return out;
}

/** ★ 2026-12-01 ⑥ 運営の管理画面：ほかの人の記録を読む（本物は users/<uid> を読む＝ルールで運営だけ）。{ profile, data } か null */
export async function readUser(uid) {
  await wait(60);
  if (!user || getAt(rtLoad(), `admins/${user.uid}`) !== true) throw new BackendError('denied');   // 本物のルールと同じく、運営だけ
  const u = load().users[uid];
  return u ? JSON.parse(JSON.stringify({ profile: u.profile || null, data: u.data || {} })) : null;
}

/** 試験用：このアカウントを消す */
export async function deleteAccount(uid) {
  const d = load();
  const id = d.users[uid]?.id;
  delete d.users[uid];
  if (id) delete d.ids[id];
  if (d.inbox) delete d.inbox[uid];
  save(d);
  // はじまり特典の「受け取った初代アカウント」の記録も消す（試験をくり返せるように）
  const tree = rtLoad();
  for (const [old, r] of Object.entries(tree.veteran || {})) if (r && r.uid === uid) delete tree.veteran[old];
  if (tree.dir) delete tree.dir[uid];   // ★ 2026-12-01 運営の名簿の行も
  if (tree.link) {   // ★ 2026-12-24 MagiLink のぶんも（トークの中身は相手のぶんなので残す）
    if (id && tree.link.ids) delete tree.link.ids[id];
    for (const k of ['pf', 'card', 'fol', 'fan', 'block', 'box', 'img', 'ix']) if (tree.link[k]) delete tree.link[k][uid];
    for (const k of ['fol', 'fan', 'nm', 'ip']) for (const m of Object.values(tree.link[k] || {})) delete m[uid];
  }
  rtSave(tree);
  setUser(null);
}

export async function startAnalytics() {}

// ---- 部屋（core/rooms.js だけが使う）：手元の試験用のリアルタイムのデータ ----
// localStorage の x2dev.rtdb に1本の木で持つ。同じパソコンのタブどうしは storage の知らせでつながる
// （タブ A＝tester_1・タブ B＝tester_2 のようにして、部屋番号の対戦を1台で試せる）
const RK = 'x2dev.rtdb';
const segs = (path) => String(path).split('/').filter(Boolean);
const copy = (v) => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
function rtLoad() { try { return JSON.parse(localStorage.getItem(RK)) || {}; } catch { return {}; } }
function rtSave(tree) { localStorage.setItem(RK, JSON.stringify(tree)); }
function getAt(tree, path) {
  let n = tree;
  for (const k of segs(path)) { if (n === null || typeof n !== 'object') return null; n = n[k]; }
  return n === undefined ? null : copy(n);
}
function setAt(tree, path, v) {
  const ks = segs(path);
  let n = tree;
  for (let i = 0; i < ks.length - 1; i++) {
    if (n[ks[i]] === null || typeof n[ks[i]] !== 'object') { if (v === null) return; n[ks[i]] = {}; }
    n = n[ks[i]];
  }
  const k = ks[ks.length - 1];
  if (v === null || v === undefined) delete n[k]; else n[k] = plus(copy(v), n[k]);
}
/** 「足す」（rt.inc）を、いまの数に足した数にする */
function plus(v, old) {
  if (v === null || typeof v !== 'object') return v;
  if ('.inc' in v) return (Number(old) || 0) + v['.inc'];
  for (const k of Object.keys(v)) v[k] = plus(v[k], old && typeof old === 'object' ? old[k] : null);
  return v;
}
/** ★ 2026-12-24 試験のときだけ：本物のルール（firebase/database.rules.json）をかける。tools/rules-sim.js の install() が globalThis.__x2rules を入れる */
const allowed = (op, paths, before, after) => !globalThis.__x2rules || globalThis.__x2rules(op, paths, before, after, user);
const guard = (...a) => { if (!allowed(...a)) throw new BackendError('PERMISSION_DENIED: Permission denied'); };
const lastOf = (o, n, before) => {
  const ks = Object.keys(o || {}).filter((k) => !before || k < before).sort().slice(-n);
  return ks.length ? Object.fromEntries(ks.map((k) => [k, o[k]])) : null;
};
const rtSubs = new Set();
function rtNotify() {
  const tree = rtLoad();
  for (const s of [...rtSubs]) {
    const v = s.pick(getAt(tree, s.path));
    const j = JSON.stringify(v);
    if (j !== s.last) { s.last = j; try { s.cb(v); } catch (e) { console.error(e); } }
  }
}
addEventListener('storage', (e) => { if (e.key === RK) rtNotify(); });
const offline = new Map();
addEventListener('pagehide', () => {
  if (!offline.size) return;
  const tree = rtLoad();
  for (const [p, v] of offline) setAt(tree, p, v);
  rtSave(tree);
});

export const rt = {
  async get(path) { await wait(40); const t = rtLoad(); guard('read', [path], t); return getAt(t, path); },
  async set(path, v) { await wait(40); const t = rtLoad(); setAt(t, path, v); guard('write', [path], rtLoad(), t); rtSave(t); rtNotify(); },
  async update(path, obj) {
    await wait(40);
    const t = rtLoad();
    for (const [k, v] of Object.entries(obj)) setAt(t, `${path}/${k}`, v);
    guard('write', Object.keys(obj).map((k) => `${path}/${k}`), rtLoad(), t);
    rtSave(t);
    rtNotify();
  },
  async txn(path, fn) {
    await wait(40);
    const t = rtLoad();
    const cur = getAt(t, path);
    const next = fn(cur);
    if (next === undefined) return { committed: false, value: cur };
    setAt(t, path, next);
    rtSave(t);
    rtNotify();
    return { committed: true, value: copy(next) };
  },
  on(path, cb, bad, pick = (v) => v) {
    const s = { path, cb, pick, last: undefined };
    rtSubs.add(s);
    setTimeout(() => {
      if (!rtSubs.has(s)) return;
      const t = rtLoad();
      if (!allowed('read', [path], t)) { rtSubs.delete(s); bad?.(new BackendError('PERMISSION_DENIED: Permission denied')); return; }
      const v = pick(getAt(t, path)); s.last = JSON.stringify(v); cb(v);
    }, 0);
    return () => rtSubs.delete(s);
  },
  // ★ 2026-12-24 MagiLink：うしろの n 件・その前の n 件・数を足す（firebase.js と同じ口）
  last(path, n, cb, bad) { return this.on(path, cb, bad, (v) => lastOf(v, n)); },
  async older(path, key, n) { await wait(40); const t = rtLoad(); guard('read', [path], t); return lastOf(getAt(t, path), n, key); },
  inc: (n) => ({ '.inc': n }),
  token: async () => '',
  onDisconnectSet(path, v) { offline.set(path, v); },
  cancelDisconnect(path) { offline.delete(path); },
  connected(cb) { setTimeout(() => cb(true), 0); return () => {}; },
  offset(cb) { setTimeout(() => cb(0), 0); return () => {}; },   // 手元は同じ時計（差 0）
  now: () => Date.now(),
};
