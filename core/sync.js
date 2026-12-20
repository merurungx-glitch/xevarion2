// XEVARION II — 同期（この端末 ⇄ クラウド）
// ・起動とサインインのときに全部読み、merge.js の決まりで合わせる
// ・書いたキーには「未送信」の印が付く → 2.5秒まとめてから送る（送るのは印の付いたキーだけ）
// ・画面を離れるときは、その場で送る（★ 古いデータを丸ごと送らない＝初代の上書き事故を防ぐ）
// ・送れなかったら印は残り、15秒後・通信が戻ったとき・次の起動でまた送る
// ・★ 2026-12-21 ご報告「端末を変えると、キャラのレベルが同期されないことがある」：
//   ① 読めなかったとき（スマホを裏からもどした直後は、まだつながっていない）は、3秒・6秒・12秒…とまた読む（前は、読めないまま古い記録だった）
//   ② レベル・お財布・キャラなど小さい記録（LIVE）は、ほかの端末で変わったらすぐ届く（前は、開いたままのPCには届かなかった）
//   ③ 書きつづけているあいだも、6秒に1回は送る（前は、書くたびに待ちなおしていた）
import * as store from './store.js';
import * as power from './power.js';

let be = null;
let uid = null;
let running = false;
let timer = 0;
let offStore = null;
let offVis = null;
let lastPull = 0;
let offLive = null;
let dueAt = 0;       // この時刻までには送る
let fails = 0;       // 続けて読めなかった回数
let again = 0;
const LIVE = ['chExp', 'wallet', 'copies', 'orbit', 'gflags', 'logbo', 'mclaim', 'shopd', 'mailgot'];
let status = 'idle';
const subs = new Set();

export const getStatus = () => status;
export function onStatus(fn) { subs.add(fn); return () => subs.delete(fn); }
function setStatus(s) {
  if (status === s) return;
  status = s;
  for (const fn of subs) fn(s);
}
const kinds = () => Object.fromEntries(store.syncNames().map((n) => [n, store.kindOf(n)]));

/** 同期を始める（最初の読み込みが終わるまで待てる） */
export async function start(backend, id) {
  stop();
  be = backend;
  uid = id;
  running = true;
  offStore = store.on('*', (n) => { if (running && n !== '*' && store.isSync(n) && store.dirty().includes(n)) later(2500); });
  offVis = power.onVisible((visible) => {
    if (!running) return;
    if (!visible) pushNow();
    else if (Date.now() - lastPull > 10000) pullAll();
  });
  addEventListener('online', onOnline);
  await pullAll();
  if (!running || uid !== id) return;
  later(200);
  offLive = be.watch?.(id, LIVE, (n, r) => { if (running && uid === id && store.userId() === id && r) { store.merge(n, r); if (store.dirty().includes(n)) later(2500); } });
}

export function stop() {
  running = false;
  clearTimeout(timer);
  clearTimeout(again);
  dueAt = fails = 0;
  offLive?.();
  offLive = null;
  offStore?.();
  offVis?.();
  offStore = offVis = null;
  removeEventListener('online', onOnline);
}

function onOnline() { if (running) { pullAll(); later(500); } }
function later(ms) {
  const now = Date.now();
  dueAt ||= now + 6000;
  clearTimeout(timer);
  timer = setTimeout(pushNow, Math.max(0, Math.min(ms, dueAt - now)));
}

async function pullAll() {
  const me = uid;
  try {
    setStatus('busy');
    const data = (await be.pull(me)) || {};
    if (!running || uid !== me || store.userId() !== me) return false;
    lastPull = Date.now();
    fails = 0;
    for (const n of store.syncNames()) if (data[n]) store.merge(n, data[n]);
    setStatus('idle');
    if (store.dirty().length) later(400);
    return true;
  } catch (e) {
    console.warn('sync: 読めませんでした', e);
    setStatus('offline');
    clearTimeout(again);
    if (running && uid === me) again = setTimeout(() => { if (running && !document.hidden && navigator.onLine !== false) pullAll(); }, Math.min(60000, 3000 * 2 ** fails++));
    return false;
  }
}

/** クラウドの最新を今すぐ読んで合わせる（MagiDerby が払い戻しの前に使う＝ほかの端末で払い戻しずみの券を二度払わない）。読めたら true */
export async function pullNow() {
  if (!running) return false;
  return pullAll();
}

/** ★ 2026-12-16 ご指定「オフライン時に報酬やアイテムを受け取れない」→ 受け取り・買い物の前に使う：
 *  通信がないときは待たない・遅いときも ms（既定 3.5秒）で先へ進む（読みはそのまま続き、届いたら合わせる＝フラグと数は足し合わせの決まりなので消えない）。
 *  ★ MagiDerby の払い戻しの確かめ（X2.appData.pull）は、いままでどおり pullNow（読み終わるまで待つ） */
export async function pullQuick(ms = 3500) {
  if (!running || navigator.onLine === false) return false;
  return Promise.race([pullAll(), new Promise((r) => setTimeout(() => r(false), ms))]);
}

/** 未送信のキーを今すぐ送る */
export async function pushNow() {
  if (!running) return;
  dueAt = 0;
  const me = uid;
  const recs = {};
  for (const n of store.dirty()) { const r = store.rec(n); if (r) recs[n] = r; }
  if (!Object.keys(recs).length) return;
  try {
    setStatus('busy');
    const merged = await be.push(me, recs, kinds());
    if (store.userId() !== me) return;
    store.markClean(recs);
    for (const [n, r] of Object.entries(merged || {})) if (r) store.merge(n, r);
    setStatus('idle');
  } catch (e) {
    console.warn('sync: 送れませんでした', e);
    setStatus('offline');
    if (running) { clearTimeout(timer); timer = setTimeout(pushNow, 15000); }
  }
}
