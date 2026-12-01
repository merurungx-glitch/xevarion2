// XEVARION II — 運営（管理画面 portal/admin.js とメニューだけが使う・起動では読まない）
// ・運営かどうか＝ admins/<uid> が true（Firebase コンソールの Realtime Database で運営が自分で入れる。ルールで本人だけ読める）
// ・書く場所：お知らせ news/<id>・メール mail/all/<id>／mail/to/<ID>/<id>・コード codes/<コード>（どれもルールで運営だけが書ける）
// ・手元（localhost）は x2dev.rtdb の中だけ（メニューの「試験用：運営にする」で admins/<uid> を入れる）
// ★ 2026-12-01 ⑥ ご回答「一覧＋くわしく」：名簿 dir（core/dir.js が本人の端末で書く）を読む listUsers・ほかの人の記録を読む readUser
//   （users/<uid>・ルールで運営だけ）・記録を store.get と同じ形で読む rawGetter（数え方は core/achieve.js の statsOf をそのまま使う）
import * as store from './store.js';
import { backend } from './backend/index.js';
import { serverNow } from './clock.js';
import { counterTotals } from './merge.js';

let yes = null; // 運営だと分かった uid（いいえは毎回聞きなおす＝コンソールで入れたあと、すぐ出るように）

/** このアカウントは運営か */
export async function isAdmin() {
  const uid = store.userId();
  if (!uid) return false;
  if (yes === uid) return true;
  try {
    const be = await backend();
    const v = await be.rt.get(`admins/${uid}`);
    if (v === true && store.userId() === uid) { yes = uid; return true; }
  } catch (e) { console.warn('admin: 読めませんでした', e); }
  return false;
}

/** 新しい記録の名前（時刻＋でたらめ・ルールの形 A〜Z a〜z 0〜9 _ - に合う） */
export const newId = () => serverNow().toString(36) + Math.random().toString(36).slice(2, 8);

/** 読む（無ければ {}） */
export async function read(path) {
  const be = await backend();
  const v = await be.rt.get(path);
  return v && typeof v === 'object' ? v : {};
}
/** 書く（null で消す） */
export async function write(path, value) {
  const be = await backend();
  await be.rt.set(path, value);
}

/** 名簿（dir）→ [{ uid, id, name, face, at（作った時刻）, seen（最後に開いた時刻）, ver }]（最後に開いた順） */
export async function listUsers() {
  const v = await read('dir');
  const s = (x, n = 40) => (typeof x === 'string' ? x.slice(0, n) : '');
  return Object.entries(v)
    .filter(([, x]) => x && typeof x === 'object' && typeof x.id === 'string')
    .map(([uid, x]) => ({ uid, id: s(x.id, 16), name: s(x.name, 24) || s(x.id, 16), face: s(x.face, 24), at: Number(x.at) || 0, seen: Number(x.seen) || 0, ver: s(x.ver, 24) }))
    .sort((a, b) => b.seen - a.seen);
}
/** ほかの人の記録 { profile, data }（無ければ null）。Firebase のルールで運営だけ読める */
export async function readUser(uid) {
  const be = await backend();
  return be.readUser(uid);
}
/** 記録（users/<uid>/data）を store.get と同じ形で読む口 → { get(名前), rec(名前), last（いちばん新しい記録の時刻） } */
export function rawGetter(data) {
  const d = data && typeof data === 'object' ? data : {};
  const rec = (name) => (d[name] && typeof d[name] === 'object' ? d[name] : null);
  const get = (name) => {
    let kind = 'lww';
    try { kind = store.kindOf(name); } catch { /* 登録のないキー */ }
    const r = rec(name);
    if (kind === 'counter') return counterTotals(r);
    if (kind === 'flags' || kind === 'max') return { ...((r && r.v && typeof r.v === 'object') ? r.v : {}) };
    return r && r.v !== undefined ? r.v : null;
  };
  const last = Object.values(d).reduce((m, r) => Math.max(m, Number(r && r.t) || 0), 0);
  return { get, rec, last };
}

/** コードを作るときの文字（見まちがえやすい 0 O 1 I L はのぞく） */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function randomCode(n = 8) {
  const a = new Uint32Array(n);
  crypto.getRandomValues(a);
  return [...a].map((x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
}

/** 試験用（手元だけ）：このアカウントを運営にする／やめる */
export async function devSetAdmin(on) {
  const uid = store.userId();
  if (!uid) return;
  const be = await backend();
  if (be.name !== 'local') throw new Error('手元の試験モードだけ');
  await be.rt.set(`admins/${uid}`, on ? true : null);
  yes = on ? uid : null;
}
