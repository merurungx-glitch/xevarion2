// XEVARION II — オフライン（Service Worker）の窓口
// ・release/ から配った版（BUILD が 'dev' でない）だけで使う。手元の src（試験用サーバー 8800）では登録しない
//   ＝直したものがいつもそのまま出る（初代では SW の古い保存で何度も悩んだ）
// ・新しい版が届いて待っているときは onUpdate(go) を呼ぶ。画面で「更新する」を押したら go() → 入れかわって読みなおす
// ・画面が見えたとき、前に見に行ってから30分たっていたら、新しい版を見に行く（起動のたびにも自動で見に行く）
// ★ 2026-11-28 ご指定「自分の端末の更新状況やダウンロード状況を見られるように」（メニューの「更新とダウンロード」＝portal/device.js）
//   info()（いまの状態）・onState(fn)・checkNow()（新しい版を確かめる）・applyUpdate()（更新する）・latest()（配っている版＝version.json）
//   ask(msg, onProgress)：動いている SW に聞く（{t:'status'} 入っているもの・{t:'get', groups} ダウンロード）。答えは MessageChannel で
// ★ 2026-12-01 ご指定「更新のときに、全部のアプリをオフライン用にダウンロードも選べるように」
//   applyUpdate({ apps: true }) → 印 updGet（前の版）を置いて入れかえる → 読みなおした新しい版で start() が印を見て onApps()（portal/device.js の downloadApps）
//   ＝新しい版の SW が、新しいファイルを取る（古い SW に取らせると古い版を取ってしまう）。スイッチの選んだ値は updApps に覚える
//   askWaiting(msg)：待っている新しい版の SW に聞く（更新の板で「あと何 MB」を出す）
//   ★ 2026-12-07 ご指定「更新する・アプリもダウンロードにチェックを入れても、サイトなどのダウンロードが全部は済まない」：
//   ダウンロードするもの＝アプリだけ → **足りないもの全部**（公式サイト・キャラの大きな絵なども＝portal/device.js の downloadAll）。
//   スイッチが入のままなら、「更新する」を押さずに（閉じて開き直して）新しい版になったときも取る。全部入った版は updFull に覚える。
//   途中で切れたら、画面にもどったとき・通信がもどったときに続きから
// ★ 2026-12-02 夜 ご指定「起動時に、オンラインで最新でないときは更新の表示を毎度（古い版だとアプリの進行に不具合が出るかもしれない）」
//   checkLatest()：配っている版（version.json・SW を通さない）と比べ、ちがえば新しい版の受け取りを始める（起動のたび・裏から戻ったとき）
//   onResume：1分以上裏にいて戻った＝ひらき直した（iPhone のアプリ表示は読みなおさず裏から戻るだけ）→ boot.js がもう一度聞く
import { BUILD } from './config.js';
import * as power from './power.js';
import * as store from './store.js';

store.define('updApps', { scope: 'device', sync: false });   // 更新のとき「アプリもまとめてダウンロード」のスイッチ（true／false・null＝まだ選んでいない）
store.define('updGet', { scope: 'device', sync: false });    // 更新のあとにダウンロードする印 { from: 前の版, at }
store.define('updFull', { scope: 'device', sync: false });   // 全部入りおわった版（BUILD）
const GET_TTL = 86400000;                                   // 印は1日で捨てる（更新できないまま残ったとき）

let want = false;
let onUpd = null;   // 新しい版が待っているときに呼ぶ（start の onUpdate）
let lastCheck = 0;   // 前に見に行った時刻（30分ごとの間引き）
let lastOk = 0;      // うまく確かめられた時刻（画面に出す）
let reg = null;
let checking = false;
let failed = false;
const subs = new Set();
const emit = () => { for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } } };

export const enabled = () => BUILD !== 'dev' && 'serviceWorker' in navigator;

/** いまの状態：{ enabled, dev, ready（登録できた）, waiting（新しい版が待っている）, installing（受け取り中）, checking, failed, lastOk（うまく確かめた時刻）, build } */
export function info() {
  return {
    enabled: enabled(), dev: BUILD === 'dev', ready: !!reg, build: BUILD,
    waiting: !!(reg && reg.waiting && navigator.serviceWorker.controller),
    installing: !!(reg && reg.installing), checking, failed, lastOk,
  };
}
export function onState(fn) { subs.add(fn); return () => subs.delete(fn); }

/** まとめてダウンロードするか：①更新のときに選んだ印（updGet）があって、新しい版になった
 *  ②スイッチが入のままで、この版がまだ全部は入っていない（★ 2026-12-07・新しい版が待っているあいだは、古い版のものを取らない） */
function wantAll() {
  const p = store.get('updGet');
  if (p && !(Date.now() - Number(p.at) < GET_TTL)) store.set('updGet', null);
  else if (p && p.from !== BUILD) return true;
  return appsPref() === true && store.get('updFull') !== BUILD && !(reg && reg.waiting);
}

/** start(onUpdate, { onApps })：onApps＝足りないものをまとめてダウンロードする（wantAll のとき） */
export function start(onUpdate, { onApps, onResume } = {}) {
  if (!enabled()) return;
  // 入れかわったら読みなおす（★ 自分で「更新する」を押したときだけ。初めて入ったときは読みなおさない）
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (want) location.reload(); else emit(); });
  navigator.serviceWorker.register('sw.js').then((r) => {
    reg = r;
    const auto = () => { if (onApps && navigator.serviceWorker.controller && navigator.onLine !== false && wantAll()) onApps(); };
    auto();   // 新しい版になった＝ダウンロードする（全部入ったら印を消す＝appsDone）
    addEventListener('online', () => setTimeout(auto, 1500));
    onUpd = onUpdate;
    ready();
    // ★ 2026-12-02 夜：ページを開いた直後に、ブラウザが登録の終わる前から新しい版を受け取り始めていると updatefound を聞きのがし、
    //   受け取り終わっても聞かなかった（試して見つけた）→ 受け取り中のものにも、その場で耳をつける
    watch(reg.installing);
    reg.addEventListener('updatefound', () => { watch(reg.installing); emit(); });
    lastCheck = Date.now();
    if (navigator.onLine !== false) lastOk = lastCheck;   // 登録のときにも新しい版を見に行っている（通信があれば）
    checkLatest();   // ★ 2026-12-02 夜：配っている版と比べて、古ければすぐ受け取りを始める（受け取れたら ready() → 聞く）
    let hiddenAt = 0;
    power.onVisible((v) => {
      if (!v) { hiddenAt = Date.now(); return; }
      setTimeout(auto, 1500);   // 裏にいるあいだに止まったダウンロードの続き
      const back = hiddenAt > 0 && Date.now() - hiddenAt > 60 * 1000;   // ★ 1分以上裏にいた＝ひらき直した
      hiddenAt = 0;
      if (back) { if (onResume) onResume(); checkLatest(); }
      else if (Date.now() - lastCheck > 30 * 60 * 1000) checkNow();
    });
    emit();
  }).catch((e) => console.warn('sw: 登録できませんでした', e));
}

/** 新しい版を今すぐ確かめる（メニューの「新しい版を確かめる」・30分ごと）。確かめられたら true */
export async function checkNow() {
  if (!reg || checking) return false;
  checking = true;
  emit();
  try {
    await reg.update();
    failed = false;
    lastOk = Date.now();
    return true;
  } catch (e) {
    failed = true;
    return false;
  } finally {
    checking = false;
    lastCheck = Date.now();
    emit();
  }
}

/** 待っている新しい版に入れかえて読みなおす（「更新する」）。apps：true＝読みなおしたあとに、全部まとめてダウンロード（スイッチの値は覚える） */
export function applyUpdate({ apps } = {}) {
  if (!reg || !reg.waiting) return false;
  if (apps !== undefined) store.set('updApps', !!apps);
  store.set('updGet', apps ? { from: BUILD, at: Date.now() } : null);
  want = true;
  reg.waiting.postMessage({ t: 'skip' });
  return true;
}
/** 「全部まとめてダウンロード」のスイッチ（前に選んだ値・null＝まだ選んでいない） */
export const appsPref = () => { const v = store.get('updApps'); return typeof v === 'boolean' ? v : null; };
export const setAppsPref = (v) => store.set('updApps', !!v);
/** 全部入った（印を消して、この版を覚える） */
export function appsDone() {
  if (store.get('updGet')) store.set('updGet', null);
  if (store.get('updFull') !== BUILD) store.set('updFull', BUILD);
}

/** ★ 2026-12-02 夜：配っている版と比べる。通信できて、この版とちがう版が配られていれば、新しい版の受け取りを始めて（待っている版が古いときも取り直す）
 *  その版の名前を返す。同じ・読めない・通信できない＝null */
export async function checkLatest() {
  if (!enabled() || navigator.onLine === false) return null;
  const v = await latest();
  if (!v || !v.build || v.build === BUILD) return null;
  if (reg) {
    if (reg.installing) watch(reg.installing);   // 受け取り中＝終わったら聞く
    else checkNow();                              // 待っている版が古いときも、新しいほうを取り直す
    ready();                                      // もう待っている版があれば、すぐ聞く
  }
  return v.build;
}

/** 待っている新しい版があれば知らせる（start の onUpdate）。何度呼んでもよい（聞くかどうかは boot.js の showUpdate が決める） */
function ready() {
  emit();
  if (!reg || !reg.waiting || !navigator.serviceWorker.controller || !onUpd) return;
  onUpd(applyUpdate);
}
/** 受け取り中の新しい版に耳をつける（受け取り終わったら ready）。同じものに2回つけない */
const watched = new WeakSet();
function watch(w) {
  if (!w || watched.has(w)) return;
  watched.add(w);
  w.addEventListener('statechange', () => { if (w.state === 'installed') ready(); else emit(); });
}

/** 配っている版（サーバーの version.json）。読めなければ null */
export async function latest() {
  try {
    const r = await fetch('version.json', { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

/** 動いている SW に聞く。onProgress があれば途中の知らせ（{t:'progress'}）も受ける。答えがなければ null（30秒・ダウンロードは1つも進まないまま60秒。
 *  ★ 2026-12-07 前は10分＝iPhone で裏に回して SW が止まると、もどっても10分は続きを取れなかった） */
export function ask(msg, onProgress) {
  return askTo(enabled() && navigator.serviceWorker.controller, msg, onProgress);
}
/** 待っている新しい版の SW に聞く（{t:'status'}＝新しい版の一覧で、この端末に足りないもの）。答えがなければ null（ms まで） */
export function askWaiting(msg, ms = 5000) {
  return askTo(enabled() && reg && reg.waiting, msg, null, ms);
}
function askTo(ctl, msg, onProgress, ms) {
  if (!ctl) return Promise.resolve(null);
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const get = msg.t === 'get';
    const stop = () => { ch.port1.close(); resolve(null); };
    let limit = setTimeout(stop, ms || (get ? 60000 : 30000));
    ch.port1.onmessage = (e) => {
      const d = e.data || {};
      if (d.t === 'progress') {
        if (get) { clearTimeout(limit); limit = setTimeout(stop, 60000); }
        if (onProgress) onProgress(d);
        return;
      }
      clearTimeout(limit);
      ch.port1.close();
      resolve(d);
    };
    ctl.postMessage(msg, [ch.port2]);
  });
}
