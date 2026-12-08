// XEVARION II — オフライン（Service Worker）の窓口
// ・release/ から配った版（BUILD が 'dev' でない）だけで使う。手元の src（試験用サーバー 8800）では登録しない
//   ＝直したものがいつもそのまま出る（初代では SW の古い保存で何度も悩んだ）
// ・新しい版が届いて待っているときは onUpdate(go) を呼ぶ。画面で「更新する」を押したら go() → 入れかわって読みなおす
// ・画面が見えたとき、前に見に行ってから30分たっていたら、新しい版を見に行く（起動のたびにも自動で見に行く）
// ★ 2026-11-28 ご指定「自分の端末の更新状況やダウンロード状況を見られるように」（メニューの「更新とダウンロード」＝portal/device.js）
//   info()（いまの状態）・onState(fn)・checkNow()（新しい版を確かめる）・applyUpdate()（更新する）・latest()（配っている版＝version.json）
//   ask(msg, onProgress)：動いている SW に聞く（{t:'status'} 入っているもの・{t:'get', groups} ダウンロード）。答えは MessageChannel で
// ★ 2026-12-02 夜 ご指定「起動時に、オンラインで最新でないときは更新の表示を毎度（古い版だとアプリの進行に不具合が出るかもしれない）」
//   checkLatest()：配っている版（version.json・SW を通さない）と比べ、ちがえば新しい版の受け取りを始める（起動のたび・裏から戻ったとき）
//   onResume：1分以上裏にいて戻った＝ひらき直した（iPhone のアプリ表示は読みなおさず裏から戻るだけ）→ boot.js がもう一度聞く
// ★★ 2026-12-09 ご指定「オンラインのときに、全部ダウンロードする形に」（sw.js を作り直した・くわしくは sw.js の頭）
//   ・新しい版は、SW が**全部（本体・アプリ・公式サイト・絵）受け取ってから**「待っている」になる＝「更新する」を聞くときには、もう全部入っている。
//     受け取っているあいだは info().inst に進み（{ done, total, bytes, all }）。途中で止まったら、間をあけて続きから（again）
//   ・この版のものがまだ全部は入っていないとき（はじめて入れた端末など）は、通信できるときに自動で取る（fill → onFill＝portal/device.js の downloadAll）。
//     全部入った版は updFull に覚える。前の「全部まとめてダウンロード」のスイッチ（updApps）はなくした＝いつも全部
//   ・別のタブで「更新する」を押したとき：開いたままの古い画面が、新しい版のファイルを混ぜて読まないように onSwap（boot.js が次の画面の前に読みなおす）
import { BUILD } from './config.js';
import * as power from './power.js';
import * as store from './store.js';

store.define('updFull', { scope: 'device', sync: false });   // 全部入りおわった版（BUILD）

let want = false;
let onUpd = null;   // 新しい版が待っているときに呼ぶ（start の onUpdate）
let onFillFn = null;
let lastCheck = 0;   // 前に見に行った時刻（30分ごとの間引き）
let lastOk = 0;      // うまく確かめられた時刻（画面に出す）
let reg = null;
let checking = false;
let failed = false;
let inst = null;     // 新しい版の受け取りの進み { done, total, bytes, all }
let stopped = false; // 受け取りが途中で止まった（続きを待っている）
let retry = 0;
const subs = new Set();
const emit = () => { for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } } };

export const enabled = () => BUILD !== 'dev' && 'serviceWorker' in navigator;

/** いまの状態：{ enabled, dev, ready（登録できた）, waiting（新しい版が全部そろって待っている）, installing（受け取り中）, inst（受け取りの進み）,
 *  stopped（受け取りが途中で止まった）, checking, failed, lastOk（うまく確かめた時刻）, build } */
export function info() {
  return {
    enabled: enabled(), dev: BUILD === 'dev', ready: !!reg, build: BUILD,
    waiting: !!(reg && reg.waiting && navigator.serviceWorker.controller),
    installing: !!(reg && reg.installing && navigator.serviceWorker.controller), inst, stopped, checking, failed, lastOk,
  };
}
export function onState(fn) { subs.add(fn); return () => subs.delete(fn); }

/** start(onUpdate, { onFill, onResume, onSwap })：onFill＝この版の足りないものをまとめてダウンロードする */
export function start(onUpdate, { onFill, onResume, onSwap } = {}) {
  if (!enabled()) return;
  const sw = navigator.serviceWorker;
  let had = !!sw.controller;
  // 入れかわったら読みなおす（★ 自分で「更新する」を押したときだけ。初めて入ったときは読みなおさない）
  sw.addEventListener('controllerchange', () => {
    if (want) { location.reload(); return; }
    if (had) ask({ t: 'build' }).then((r) => { if (r && r.build && r.build !== BUILD && onSwap) onSwap(); });   // 別のタブで更新した
    else setTimeout(fill, 1500);   // はじめて入った＝残りを取る
    had = true;
    emit();
  });
  sw.addEventListener('message', (e) => {
    const d = e.data || {};
    if (!d.x2sw) return;
    if (d.t === 'stale') { checkLatest(); return; }   // この版のファイルを取りに行ったら、サーバーはもう新しい版だった
    if (d.t !== 'install') return;
    inst = d.fail ? null : { done: d.done, total: d.total, bytes: d.bytes, all: d.all };
    if (!d.fail) stopped = false;
    emit();
  });
  sw.register('sw.js').then((r) => {
    reg = r;
    onUpd = onUpdate;
    onFillFn = onFill || null;
    ready();
    // ★ 2026-12-02 夜：ページを開いた直後に、ブラウザが登録の終わる前から新しい版を受け取り始めていると updatefound を聞きのがし、
    //   受け取り終わっても聞かなかった（試して見つけた）→ 受け取り中のものにも、その場で耳をつける
    watch(reg.installing);
    reg.addEventListener('updatefound', () => { watch(reg.installing); emit(); });
    lastCheck = Date.now();
    fill();   // ★ 配っている版と比べて（古ければすぐ受け取りを始める）、この版のものが足りなければ取る
    addEventListener('online', () => setTimeout(() => { retry = 0; fill(); }, 1500));
    let hiddenAt = 0;
    power.onVisible((v) => {
      if (!v) { hiddenAt = Date.now(); return; }
      const back = hiddenAt > 0 && Date.now() - hiddenAt > 60 * 1000;   // ★ 1分以上裏にいた＝ひらき直した
      hiddenAt = 0;
      if (back) { retry = 0; if (onResume) onResume(); }
      if (back || stopped) setTimeout(fill, 1500);   // 裏にいるあいだに止まったダウンロードの続き
      else if (Date.now() - lastCheck > 30 * 60 * 1000) checkNow();
    });
    emit();
  }).catch((e) => console.warn('sw: 登録できませんでした', e));
}

/** この版のものがまだ全部は入っていなければ、まとめてダウンロードする（onFill）。新しい版が来ている・来るときは、そちらで全部そろうので取らない。
 *  起動・サインイン・画面にもどった・通信がもどったときに呼ぶ（何度呼んでもよい） */
export async function fill() {
  if (!reg || navigator.onLine === false) return;
  const newer = await checkLatest();
  if (newer || !onFillFn || !navigator.serviceWorker.controller || reg.waiting || reg.installing || store.get('updFull') === BUILD) return;
  onFillFn();
}
/** 全部入った（この版を覚える） */
export function fullDone() { if (store.get('updFull') !== BUILD) store.set('updFull', BUILD); }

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

/** 待っている新しい版に入れかえて読みなおす（「更新する」）。全部もう入っているので、すぐ終わる */
export function applyUpdate() {
  if (!reg || !reg.waiting) return false;
  want = true;
  reg.waiting.postMessage({ t: 'skip' });
  setTimeout(() => location.reload(), 6000);   // 入れかわった知らせ（controllerchange）が来ないことがある端末のため
  return true;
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
/** 受け取り中の新しい版に耳をつける（受け取り終わったら ready・途中で止まったら again）。同じものに2回つけない */
const watched = new WeakSet();
function watch(w) {
  if (!w || watched.has(w)) return;
  watched.add(w);
  let st = w.state;
  w.addEventListener('statechange', () => {
    const was = st;
    st = w.state;
    if (st !== 'installing') inst = null;
    if (st === 'installed') { retry = 0; stopped = false; ready(); return; }
    if (st === 'redundant' && was === 'installing' && navigator.serviceWorker.controller) again();
    emit();
  });
}
/** 受け取りが途中で止まった：間をあけて、続きから（5回まで。そのあとは、画面にもどったとき・通信がもどったとき・次の起動に） */
function again() {
  stopped = true;
  if (retry >= 5) return;
  retry++;
  setTimeout(() => { if (navigator.onLine !== false) checkNow(); }, 15000 * retry);
}

/** 配っている版（サーバーの version.json）。読めなければ null */
export async function latest() {
  try {
    const r = await fetch('version.json', { cache: 'no-store' });
    if (!r.ok) return null;
    const v = await r.json();
    lastOk = Date.now();
    return v;
  } catch { return null; }
}

/** 組 g（'app:lex' など）が全部この端末に入っているか（通信できないときに、アプリを開けるか） */
export const has = (g) => ask({ t: 'has', g }).then((r) => !!(r && r.ok));

/** 動いている SW に聞く。onProgress があれば途中の知らせ（{t:'progress'}）も受ける。答えがなければ null（30秒・ダウンロードは1つも進まないまま60秒。
 *  ★ 2026-12-07 前は10分＝iPhone で裏に回して SW が止まると、もどっても10分は続きを取れなかった） */
export function ask(msg, onProgress) {
  const ctl = enabled() && navigator.serviceWorker.controller;
  if (!ctl) return Promise.resolve(null);
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const get = msg.t === 'get';
    const stop = () => { ch.port1.close(); resolve(null); };
    let limit = setTimeout(stop, get ? 60000 : 30000);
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
