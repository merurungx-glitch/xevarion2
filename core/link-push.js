// XEVARION II — MagiLink の通知（アプリを閉じているとき・★ 2026-12-24）
//
// ・閉じている端末に知らせるには、インターネットの側に「送信役」が要る。Firebase の無料プランではサーバーのプログラムを置けないので、
//   Cloudflare Workers の無料枠に小さな送信役を置く（中身は tools/push-worker/worker.js・置き方は docs/magilink-push.md）
// ・PUSH_URL が空のあいだは、この通知は切れている（ひらいているとき・裏のタブにあるときの知らせは、これがなくても出る＝portal/link-sign.js）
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
async function call(path, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const res = await fetch(base().replace(/\/+$/, '') + path, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...body, token: await token() }), signal: ctl.signal, keepalive: true } : { signal: ctl.signal });
    return res.ok ? await res.json() : { error: res.status };
  } catch { return { error: 'net' }; } finally { clearTimeout(timer); }
}
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const reg = async () => (await navigator.serviceWorker.getRegistration()) || null;
const same = (a, b) => { a = a && new Uint8Array(a); return !!a && a.length === b.length && a.every((x, i) => x === b[i]); };

/** この端末の宛先を作って、送信役に預ける（もう同じものを預けていれば何もしない）→ true か false。★ 通知の許可を取ったあとに呼ぶ */
export async function enable({ mutes = [], force = false } = {}) {
  if (!canPush() || Notification.permission !== 'granted') return false;
  const r = await reg();
  if (!r) return false;
  try {
    const k = await call('/');
    if (!k || !k.key) return false;
    const key = b64(k.key);
    let sub = await r.pushManager.getSubscription();
    if (sub && !same(sub.options?.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; }   // 送信役を置きなおした
    sub ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const j = sub.toJSON();
    const c = conf();
    const row = { dev: deviceId(), sub: { e: j.endpoint, p: j.keys.p256dh, a: j.keys.auth }, body: c.body, mutes: mutes.slice(0, 50) };
    const sig = JSON.stringify(row);
    if (!force && c.on && c.sig === sig) return true;
    const res = await call('/sub', row);
    if (!res.ok) return false;
    setConf({ on: true, sig });
    return true;
  } catch (e) { console.warn('link-push', e?.message || e); return false; }
}
export async function disable() {
  const was = conf().on;
  setConf({ on: false, sig: '' });
  if (was && hasServer()) await call('/unsub', { dev: deviceId() });
}
/** サインアウトの前：この端末への通知を止める（「オン」の印は残すので、またサインインすると、もとにもどる） */
export async function pause() {
  if (!conf().on || !hasServer()) return;
  setConf({ sig: '' });
  await call('/unsub', { dev: deviceId() });
}
export function setBody(on) { setConf({ body: !!on }); }

/** 起動のとき・ミュートを変えたとき：預けた宛先を新しくしておく（通知がオンの端末だけ） */
export async function refresh(mutes) { if (conf().on) await enable({ mutes }); }

/** メッセージを送れた：相手の端末へ知らせてもらう（送信役がなければ何もしない） */
export async function ping(to, mid) { if (hasServer()) await call('/send', { to, mid }); }
