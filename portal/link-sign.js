// XEVARION II — MagiLink の知らせ（★ 2026-12-24）：未読の印（アプリのタブ・ホーム・画面の題名・ホーム画面のアイコン）と、届いたときの知らせ
// ・II の画面が見えているとき＝上から小さな札（押すとトークへ）。ほかのアプリで遊んでいるときは、じゃまをしない1行の知らせ（問題をといているあいだは、ためておく）
// ・裏のタブ・うしろのウィンドウのとき＝端末の通知（通知をオンにした端末だけ）
// ・II を閉じているとき＝core/link-push.js（送信役を置いたとき）。その端末では、同じ通知を2つ出さない（tag が同じ）
// ・起動の読みこみには入れない（boot.js がサインインのあとで読む）
import * as store from '../core/store.js';
import * as account from '../core/account.js';
import * as chara from '../core/chara.js';
import * as router from '../core/router.js';
import * as link from '../core/link.js';
import * as push from '../core/link-push.js';
import { esc, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { closeTop } from '../ui/sheet.js';

store.define('linkNote', { sync: false, def: false });   // この端末・このアカウントで、通知を出すか

const TITLE = document.title;
const FINE = matchMedia('(pointer: fine)');
const nav = navigator;
let opener = null, sees = null;   // MagiLink を開いているとき：トークを開く口／いま一覧が見えているか（portal/link-api.js が入れる）

export const setOpener = (fn, seeing = null) => { opener = fn; sees = fn ? seeing : null; };
/** トークを開く（MagiLink をひらいていれば、その中で） */
export function openTalk(uid) {
  while (closeTop());   // 板や手紙をひらいたままでも、その下でトークがひらかないように
  document.querySelector('.dn-ov [data-dn-x]')?.click();
  if (opener) opener(uid); else router.go(uid ? 'app/link/' + uid : 'app/link');
}
/** 新しいメッセージの文（一覧・知らせで使う） */
export const textOf = (x) => ({ t: x.t || 'メッセージ', s: 'スタンプを送りました', c: 'ID カードを送りました', x: 'メッセージを取り消しました' }[x.k] || 'メッセージ');

// ---- 数の印 ----
const subs = new Set();
/** 未読が変わるたび fn({ n, fans })。すぐ1回呼ぶ */
export function onCount(fn) { subs.add(fn); fn(count()); return () => subs.delete(fn); }
export const count = () => ({ n: link.unread(), fans: link.newFans().length });
/** 読み終わったトークの、端末に残っている通知を消す（★ 2026-12-25 Android のアイコンの数字は、残っている通知の数） */
async function tidyNotes() {
  try {
    if (document.hidden || link.state() !== 'ok') return;
    const reg = await nav.serviceWorker?.getRegistration?.();
    const l = (await reg?.getNotifications?.()) || [];
    if (!l.length) return;
    const left = new Set(link.talks().filter((t) => t.n > 0).map((t) => t.peer));
    for (const x of l) if (String(x.tag).startsWith('x2link-') && x.data?.u && !left.has(x.data.u)) x.close();
  } catch { /* 使えない端末 */ }
}
let shown = '', seenAt = document.hidden ? 0 : Date.now(), againT = 0;
/** 数字を数え直して、出し直す（通知の係が、あとから書きかえているかもしれないとき） */
function again(ms = 0) { clearTimeout(againT); againT = setTimeout(() => { shown = ''; paint(); }, ms); }
function paint() {
  const c = count();
  const key = c.n + '/' + c.fans;
  if (key === shown) return;
  shown = key;
  document.title = c.n ? `(${c.n > 99 ? '99+' : c.n}) ${TITLE}` : TITLE;
  try { if (c.n) nav.setAppBadge?.(c.n)?.catch?.(() => {}); else nav.clearAppBadge?.()?.catch?.(() => {}); } catch { /* 使えない端末 */ }
  try { nav.serviceWorker?.controller?.postMessage({ t: 'badge', n: c.n }); } catch { /* なし */ }
  tidyNotes();
  const tab = document.querySelector('.x-tab[data-tab="apps"]');
  if (tab) {
    let d = tab.querySelector('.lk-n');
    if (c.n || c.fans) {
      if (!d) { d = document.createElement('i'); d.className = 'lk-n'; tab.appendChild(d); }
      d.textContent = c.n ? (c.n > 99 ? '99+' : c.n) : '';
      d.classList.toggle('dot', !c.n);
    } else d?.remove();
  }
  for (const fn of subs) { try { fn(c); } catch (e) { console.error(e); } }
}

// ---- 届いたとき ----
let ban = null, banT = 0;
function banner(x, text) {
  ban?.remove();
  const b = (ban = document.createElement('button')), note = x.kind === 'note';   // note＝時刻の通知（portal/note-plan.js）
  b.type = 'button';
  b.className = 'lk-ban' + (note ? ' note' : '');
  const src = x.face && chara.byId(x.face) ? chara.art(x.face, 'face-96') : '';
  b.innerHTML = `${src ? `<img src="${src}" alt="">` : `<i class="lk-ini">${esc([...x.name][0] || '?')}</i>`}<span><b>${esc(x.name)}</b><small>${esc(text)}</small></span>${note ? '' : '<img class="ap" src="assets/apps/link-96.webp" alt="MagiLink">'}`;
  b.addEventListener('click', () => { hide(); if (note) openNote(x.go); else openTalk(x.kind === 'msg' ? x.peer : ''); });
  document.body.appendChild(b);
  void b.offsetWidth;
  b.classList.add('show');
  const hide = () => { clearTimeout(banT); b.classList.remove('show'); setTimeout(() => b.remove(), 260); };
  clearTimeout(banT);
  banT = setTimeout(hide, note ? 7000 : 4600);
}
// 演出・起動のロゴ・ロード中は、じゃまをしない（終わってから、いちばん新しいものを1つだけ出す）
const BUSY = '.gx, .g1i, .fx-intro, .fx-load, .fx-get';
let held = null, heldT = 0;
function tell(x, text) {
  if (document.querySelector(BUSY)) {
    held = [x, text];
    heldT ||= setInterval(() => {
      if (document.querySelector(BUSY)) return;
      clearInterval(heldT);
      heldT = 0;
      const h = held;
      held = null;
      if (h && !document.hidden) tell(...h);
    }, 700);
    return;
  }
  // ほかのアプリで遊んでいるとき＝名前だけ（1台を囲むゲームで、メッセージの中身がみんなに見えないように）
  if (router.currentName() === 'app' && !opener && x.kind === 'note') { toast(`${x.name}：${text}`, 4200); return; }
  if (router.currentName() === 'app' && !opener) { toast(`MagiLink：${x.name} ${x.kind === 'fan' ? 'があなたをフォローしました' : 'からメッセージ'}`, 3200); return; }
  if (x.kind === 'msg' && sees?.()) return;   // 一覧を見ているとき＝一覧のほうが動くので、札は出さない
  banner(x, text);
}
/** 端末の通知を1つ出す → 出せたら true。onTap＝Service Worker がない手元の版だけで使う */
async function osShow(title, opt, onTap) {
  try {
    const reg = await nav.serviceWorker?.getRegistration?.();
    if (reg && reg.active) { await reg.showNotification(title, opt); return true; }
  } catch { /* 下へ */ }
  try {
    const n = new Notification(title, opt);
    n.onclick = () => { n.close(); window.focus(); onTap(); };
    return true;
  } catch (e) { console.warn('通知を出せませんでした', e?.message); return false; }
}
const abs = (p) => new URL(p, document.baseURI).href;
const noteOn = () => 'Notification' in window && Notification.permission === 'granted' && !!store.get('linkNote');
function osNote(x, text) {
  const u = x.kind === 'msg' ? x.peer : '';
  return osShow(x.name, { body: text, tag: 'x2link-' + x.peer, renotify: true, icon: abs('assets/apps/link-192.webp'), badge: abs('assets/ui/note-badge.png'), data: { u } }, () => openTalk(u));
}
const away = () => document.hidden || (FINE.matches && !document.hasFocus());

// ---- 時刻の通知（★ 2026-12-28・予定は portal/note-plan.js・x＝{ k 種類, n 見出し, b 文, g ひらく画面, i 絵の子 }） ----
/** ひらいてよい画面の書き方（Service Worker の NOTE_GO と同じ） */
const NOTE_GO = /^[a-z]{2,10}(\/[A-Za-z0-9_-]{1,24}){0,2}$/;
function openNote(g) {
  while (closeTop());
  document.querySelector('.dn-ov [data-dn-x]')?.click();
  router.go(NOTE_GO.test(g) ? g : 'home');
}
const noteCard = (x) => tell({ kind: 'note', name: x.n, face: x.i, go: x.g }, String(x.b).split('\n').join('　'));
const osPlan = (x) => osShow(x.n, { body: x.b, tag: 'x2note-' + x.k, renotify: true, icon: x.i && chara.byId(x.i) ? abs(chara.art(x.i, 'face-256')) : abs('assets/brand/icon-192.png'), badge: abs('assets/ui/note-badge.png'), data: { g: x.g } }, () => openNote(x.g));
function arrive(x) {
  const text = x.kind === 'fan' ? (x.both ? 'フォローが返ってきました。メッセージを送り合えます' : 'あなたをフォローしました') : textOf(x);
  if (away() && noteOn()) {
    // メッセージは、送信役からの通知が来る端末ではそちらに任せる（両方で出すと、音が2回鳴る）。フォローの知らせは送信役からは来ない
    if (!(x.kind === 'msg' && push.conf().on && push.canPush())) osNote(x, text);
    if (document.hidden) return;
  }
  if (!document.hidden) tell(x, text);
}

// ---- 通知の設定（portal/link-notify.js の板から） ----
export const notes = {
  /** 'none'（この端末では使えない）・'install'（iPhone・iPad：ホーム画面に追加してから）・'blocked'・'off'・'on' */
  state() {
    if (!('Notification' in window)) return /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1) ? 'install' : 'none';
    if (Notification.permission === 'denied') return 'blocked';
    return noteOn() ? 'on' : 'off';
  },
  /** ★ 押したその場で呼ぶ（許可の質問は、押したときにしか出せない） */
  async turnOn() {
    let p = Notification.permission;
    if (p === 'default') p = await Notification.requestPermission();
    if (p !== 'granted') return false;
    store.set('linkNote', true);
    await ready(true);
    return true;
  },
  async turnOff() { store.set('linkNote', false); await push.disable(); },
  /** 閉じているあいだの通知の用意（オンの端末だけ）→ できたら true */
  ready: (force) => ready(force),
};
const ready = async (force = false) => noteOn() && push.canPush() && push.enable({ mutes: mutes(), force });
const mutes = () => Object.keys(link.pref().mute || {});

let on = false;
export function init() {
  if (on) return;
  on = true;
  loadCSS('portal/link.css');
  link.onChange((what) => {
    paint();
    if (what === 'pref') push.refresh(mutes()).catch(() => {});
  });
  link.onNews(arrive);
  nav.serviceWorker?.addEventListener?.('message', (e) => { const d = e.data || {}; if (d.t === 'link-open') openTalk(/^[A-Za-z0-9_-]{4,64}$/.test(d.u) ? d.u : ''); if (d.t === 'link-pushed') again(2500); if (d.t === 'note-open') openNote(d.g); if (d.t === 'note-pushed' && d.d) noteCard(d.d); });
  // 見えたとき＝つながり直して新しい数が届くのを少し待つ（古い 0 で、まだ読んでいない印を消さない）。かくれるとき＝いまの数を置いていく
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { seenAt = Date.now(); again(1500); } else if (seenAt && Date.now() - seenAt > 4000 && link.state() === 'ok') { clearTimeout(againT); shown = ''; paint(); }
  });
  const who = (u) => { if (u) { link.start(u); setTimeout(() => { if (account.current()?.uid === u.uid) ready().catch(() => {}); }, 12000); } else { link.stop(); shown = ''; paint(); } };
  account.onChange(who);
  if (account.current()) who(account.current());
  // ★ 2026-12-28 時刻の通知（毎日の受け取り忘れ・イベント・MagiDerby など）
  import('./note-plan.js').then((m) => m.init({ show: (n) => (away() ? osPlan(n) : noteCard(n)), osShow: osPlan })).catch((e) => console.warn('note-plan', e));
}
