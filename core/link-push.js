// XEVARION II — MagiLink の通知（アプリを閉じているとき・★ 2026-12-24）
//
// ・閉じている端末に知らせるには、インターネットの側に「送信役」が要る。Firebase の無料プランではサーバーのプログラムを置けないので、
//   Cloudflare Workers の無料枠に小さな送信役を置く（中身は tools/push-worker/worker.js・置き方は docs/magilink-push.md）
// ・PUSH_URL が空のあいだは、この通知は切れている（ひらいているとき・裏のタブにあるときの知らせは、これがなくても出る＝portal/link-sign.js）
// ・★ 2026-12-28 時刻を決めた通知（毎日の受け取り忘れ・イベントなど）の予定は portal/note-plan.js。宛先と送信役は、ここのものをいっしょに使う
// ・流れ：① この端末の宛先（ブラウザが作る）を送信役に預ける ② メッセージを送れたら、送った端末が「この相手に知らせて」と頼む
//   ③ 送信役は、Firebase に本当にそのメッセージがあるかを、送った人のサインインの証明で確かめてから、相手の端末へ送る
import * as store from './store.js';
import { backend } from './backend/index.js';
import { deviceId } from './store.js';
import { IS_DEV } from './config.js';

/** 送信役の場所（例 'https://xevarion2-push.〇〇.workers.dev'）。空＝閉じているときの通知は切れている */
export const PUSH_URL = 'https://xevarion2-push.meruru-ngx.workers.dev';   // ★ 2026-12-24 ユーザーが置いた（Cloudflare Workers の無料枠）

store.define('linkPush', { sync: false, def: null });   // この端末・このアカウントの通知 { on, body, sig }
export const conf = () => ({ on: false, body: true, sig: '', ...(store.get('linkPush') || {}) });
const setConf = (part) => store.set('linkPush', { ...conf(), ...part });

/** 送信役の場所（手元の試験では localStorage の x2dev.push） */
const base = () => { if (IS_DEV) { try { return localStorage.getItem('x2dev.push') || ''; } catch { return ''; } } return PUSH_URL; };
export const hasServer = () => !!base();
export const canPush = () => hasServer() && 'serviceWorker' in navigator && 'PushManager' in window;

const token = async () => { const be = await backend(); return be.rt.token ? be.rt.token() : ''; };
/** 送信役に頼む（サインインの証明つき）→ 答え か { error }（通信できない＝'net'） */
export async function post(path, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const res = await fetch(base().replace(/\/+$/, '') + path, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...body, token: await token() }), signal: ctl.signal, keepalive: true } : { signal: ctl.signal });
    return res.ok ? await res.json() : { error: res.status };
  } catch { return { error: 'net' }; } finally { clearTimeout(timer); }
}
// 送信役のようす { key, v（2＝時刻の通知ができる）, cron（時計が最後に動いた時刻） }。10分は、前に聞いたものを使う
let infoP = null, infoAt = 0;
export function info(fresh = false) {
  if (!fresh && infoP && Date.now() - infoAt < 600000) return infoP;
  infoAt = Date.now();
  const p = (infoP = post('/').then((j) => (j && j.key ? j : null)));
  p.then((j) => { if (!j && infoP === p) infoP = null; });
  return p;
}
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const reg = async () => (await navigator.serviceWorker.getRegistration()) || null;
const same = (a, b) => { a = a && new Uint8Array(a); return !!a && a.length === b.length && a.every((x, i) => x === b[i]); };

/** この端末の宛先（なければ作る）→ { e, p, a } か null。★ 通知の許可を取ったあとに呼ぶ。MagiLink と、時刻の通知（portal/note-plan.js）で同じものを使う */
export async function address() {
  if (!canPush() || Notification.permission !== 'granted') return null;
  if (IS_DEV) { try { const t = localStorage.getItem('x2dev.sub'); if (t) return JSON.parse(t); } catch { /* 下へ */ } }   // 手元の試験
  const r = await reg();
  if (!r) return null;
  try {
    const k = await info();
    if (!k) return null;
    const key = b64(k.key);
    let sub = await r.pushManager.getSubscription();
    if (sub && !same(sub.options?.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; }   // 送信役を置きなおした
    sub ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const j = sub.toJSON();
    return { e: j.endpoint, p: j.keys.p256dh, a: j.keys.auth };
  } catch (e) { console.warn('link-push', e?.message || e); return null; }
}
/** この端末の宛先を、MagiLink の通知のために預ける（もう同じものを預けていれば何もしない）→ true か false */
export async function enable({ mutes = [], force = false } = {}) {
  try {
    const sub = await address();
    if (!sub) return false;
    const c = conf();
    const row = { dev: deviceId(), sub, body: c.body, mutes: mutes.slice(0, 50) };
    const sig = JSON.stringify(row);
    if (!force && c.on && c.sig === sig) return true;
    const res = await post('/sub', row);
    if (!res.ok) return false;
    setConf({ on: true, sig });
    return true;
  } catch (e) { console.warn('link-push', e?.message || e); return false; }
}
export async function disable() {
  const was = conf().on;
  setConf({ on: false, sig: '' });
  if (was && hasServer()) await post('/unsub', { dev: deviceId() });
}
/** サインアウトの前：この端末への通知を止める（「オン」の印は残すので、またサインインすると、もとにもどる） */
export async function pause() {
  if (!conf().on || !hasServer()) return;
  setConf({ sig: '' });
  await post('/unsub', { dev: deviceId() });
}
export function setBody(on) { setConf({ body: !!on }); }

/** 起動のとき・ミュートを変えたとき：預けた宛先を新しくしておく（通知がオンの端末だけ） */
export async function refresh(mutes) { if (conf().on) await enable({ mutes }); }

/** メッセージを送れた：相手の端末へ知らせてもらう（送信役がなければ何もしない） */
export async function ping(to, mid) { if (hasServer()) await post('/send', { to, mid }); }
