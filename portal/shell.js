// XEVARION II — 画面の枠（下のタブ／左のメニュー）と、上のバー（アイコン・名前・お金）
// ★ 2026-11-24 第6回の刷新（D1 幅で組みかえる）：iPhone・iPad 縦＝下のタブ／PC・iPad 横＝左に縦のメニュー（ロゴ・タブ・プロフィール）
//   どちらも同じ <nav>。形は ui/components.css の幅の決まり（1024px 以上の横向き・または 1200px 以上）で変わる
import { fmt, esc } from '../ui/dom.js';
import { t } from '../core/i18n.js';
import * as router from '../core/router.js';
import * as store from '../core/store.js';
import * as wallet from '../core/wallet.js';
import * as account from '../core/account.js';
import * as chara from '../core/chara.js';
import * as vet from '../core/veteran.js';

// ★ 2026-11-25 第7回：下のタブは「キャラ・アプリ・ホーム・ガチャ・メニュー」（同じ大きさ）。
//   PC・iPad 横の左のメニューはホームが上（ホーム・キャラ・アプリ・ガチャ・メニュー）＝ components.css の order で並べかえる
export const TABS = ['chara', 'apps', 'home', 'gacha', 'menu'];   // ★ 2026-12-01 段階5：画面の切りかわりの向き（左右）にも使う（boot.js）
const EN = { home: 'HOME', apps: 'APPS', gacha: 'GACHA', chara: 'CHARA', menu: 'MENU' };
// ★ 2026-11-30 第8回 案A 初代風カラフル：塗りのアイコン（p＝タブの色・s＝2つ目の色・w＝白・k＝線）。色は components.css の .x-tab[data-tab]
const TAB_ICO = {
  chara: '<circle class="s k" cx="12" cy="8.2" r="4.3"/><path class="p k" d="M4 20.6c.7-4.6 3.8-7.2 8-7.2s7.3 2.6 8 7.2Z"/>',
  apps: '<rect class="p k" x="3.4" y="3.4" width="7.6" height="7.6" rx="2.2"/><rect class="s k" x="13" y="3.4" width="7.6" height="7.6" rx="2.2"/><rect class="s k" x="3.4" y="13" width="7.6" height="7.6" rx="2.2"/><rect class="p k" x="13" y="13" width="7.6" height="7.6" rx="2.2"/>',
  home: '<path class="s k" d="M15.4 4.6h2.8v4.2l-2.8-2.4Z"/><path class="p k" d="M3.4 11.2 12 4l8.6 7.2v8.4a1.4 1.4 0 0 1-1.4 1.4H4.8a1.4 1.4 0 0 1-1.4-1.4Z"/><path class="w k" d="M9.6 21v-5.6h4.8V21Z"/>',
  gacha: '<path class="s k" d="M3.4 12a8.6 8.6 0 0 1 17.2 0Z"/><path class="w k" d="M3.4 12a8.6 8.6 0 0 0 17.2 0Z"/><path class="p k" d="M3 10.9h18v2.4H3z"/><circle class="w k" cx="12" cy="12.1" r="2.4"/>',
  menu: '<rect class="p k" x="3.6" y="4.4" width="16.8" height="3.8" rx="1.9"/><rect class="s k" x="3.6" y="10.1" width="16.8" height="3.8" rx="1.9"/><rect class="p k" x="3.6" y="15.8" width="11" height="3.8" rx="1.9"/>',
};
const tabIco = (k) => `<svg class="x-ti" viewBox="0 0 24 24" aria-hidden="true">${TAB_ICO[k]}</svg>`;
let bar = null;

export function buildShell(app) {
  app.innerHTML = `<main id="screen"></main>
    <nav class="x-tabbar" id="tabbar" hidden>
      <div class="x-side-logo"><img class="mk" src="assets/brand/mark-256.webp" alt=""><img class="wm" src="assets/brand/wordmark-navy-560.webp" alt="XEVARION II"></div>
      ${TABS.map((k) => `<button type="button" class="x-tab" data-tab="${k}">${tabIco(k)}<span>${t('tab.' + k)}<small>${EN[k]}</small></span></button>`).join('')}
      <button type="button" class="x-side-me" data-go="profile" aria-label="${t('pf.title')}"><img alt="" data-sm="ava" hidden><div class="p-who"><b><span data-sm="name"></span><i class="p-ttl" data-sm="ttl" hidden></i></b><small><i class="p-vet" data-sm="vet" hidden>${t('vet.badge')}</i><span data-sm="id"></span></small></div></button>
    </nav>`;
  bar = app.querySelector('#tabbar');
  bar.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { router.go(g.dataset.go); return; }   // ★ 2026-12-01 段階4：左のメニューの自分の札 → プロフィール（ID カード）
    const b = e.target.closest('[data-tab]');
    if (b) router.go(b.dataset.tab);
  });
  // 左のメニューのプロフィール（PC・iPad 横だけ見える）
  const q = (k) => bar.querySelector(`[data-sm="${k}"]`);
  const paintMe = () => {
    const u = account.current();
    q('name').textContent = u ? account.profile().name : '';
    q('id').textContent = u ? 'ID ' + u.id : '';
    q('vet').hidden = !vet.mark();
    paintTitle(q('ttl'));
    paintAva(q('ava'));
    paintDot();
  };
  paintMe();
  chara.onChange(paintMe);
  store.on('profile', paintMe);
  account.onChange(paintMe);
  vet.onMark(paintMe);
  onAch(paintMe);
}

// ★ 2026-12-01 段階4：称号（飾っている称号の名前）と、受け取れる実績の印（メニューのタブの赤い点）
//   決まりの core/achieve.js は起動では読まない（重い）→ はじめて使うときに読む。読み終えたら描き直す
let A = null;
let aP = null;
const aSubs = new Set();
function loadAch() {
  if (A || aP) return;
  aP = import('../core/achieve.js').then((m) => {
    A = m;
    m.onChange(() => aSubs.forEach((fn) => fn()));
    aSubs.forEach((fn) => fn());
  }).catch((e) => { aP = null; console.warn('achieve', e); });
}
function onAch(fn) { aSubs.add(fn); return () => aSubs.delete(fn); }
/** 飾っている称号を名前の行の横に出す（★ 2026-12-02 ご指摘「称号が ID の表示をつぶしている・位置が少しずれる」：
 *  前は ID の代わりに2行目に出していた＝ID が見えず、札の高さで枠の高さも変わっていた → 名前の横の小さな札に・ID はいつも2行目） */
function paintTitle(ttl) {
  if (!account.current()) { ttl.hidden = true; return; }
  if (!A) { loadAch(); return; }
  const c = A.current();
  ttl.hidden = !c;
  ttl.textContent = c ? c.name : '';
  ttl.title = c ? c.name : '';
  ttl.className = 'p-ttl' + (c ? ' r-' + c.r : '');
}
function paintDot() {
  const tab = bar && bar.querySelector('.x-tab[data-tab="menu"]');
  if (!tab) return;
  const n = account.current() && A ? A.readyCount() : 0;
  let d = tab.querySelector('.x-dot');
  if (n && !d) { d = document.createElement('i'); d.className = 'x-dot'; tab.appendChild(d); }
  if (!n && d) d.remove();
}

export function onRoute(name, R) {
  bar.hidden = !R.tab;
  for (const b of bar.querySelectorAll('.x-tab')) b.classList.toggle('on', b.dataset.tab === R.tab);
}

/** 明るい画面のうしろの飾り（ななめの帯・花びら・きらきら・止まっている）。位置は % なので、どの幅でも同じ散らばり方 */
export function decoHTML() {
  const pts = [[8, 15, 20], [86, 11, -30], [91, 53, 60], [5, 57, 10], [53, 8, 80], [72, 79, -20], [24, 88, 40]];
  const sps = [[6, 13], [88, 19], [94, 47], [41, 4], [17, 71]];
  return `<div class="p-deco" aria-hidden="true"><i class="band"></i>${pts.map(([x, y, r]) => `<i class="pt" style="left:${x}%;top:${y}%;transform:rotate(${r}deg)"></i>`).join('')}${sps.map(([x, y]) => `<i class="sp" style="left:${x}%;top:${y}%"></i>`).join('')}</div>`;
}

/** 各画面の上の見出し：日本語を大きく・英字は小さな飾り（第6回の「日本語が先」）。right＝右に置くもの（お金の札など） */
export const headHTML = (tab, right = '') =>
  `<header class="x-head"><h1>${esc(t('tab.' + tab))}<small>${EN[tab] || ''}</small></h1>${right}</header>`;

export const topbarHTML = () => `
  <div class="p-topbar">
    <button type="button" class="p-me" data-me aria-label="${t('pf.title')}">
      <img class="p-ava" data-tb="ava" alt="" hidden>
      <div class="p-who"><b><span data-tb="name"></span><i class="p-ttl" data-tb="ttl" hidden></i></b><small><i class="p-vet" data-tb="vet" hidden>${t('vet.badge')}</i><span data-tb="id"></span></small></div>
    </button>
    <span class="p-gap"></span>
    <button type="button" class="x-pill" data-wallet data-earn="xeva" aria-label="${t('cur.xeva')}"><i class="x-cur xeva"></i><span data-tb="xeva" data-num></span></button>
    <button type="button" class="x-pill" data-wallet data-earn="gem" aria-label="${t('cur.gem')}"><i class="x-cur gem"></i><span data-tb="gem" data-num></span></button>
  </div>`;

/** プロフィールの顔（★ 2026-11-25 図鑑の「アイコンにする」で選んだ子・選んでいなければメイン）。完凸の子は光る（.p-mx） */
function paintAva(ava) {
  const c = chara.iconChar();
  if (!c) { ava.hidden = true; return; }
  const src = chara.art(c.id, 'face-96');
  if (ava.getAttribute('src') !== src) ava.src = src;
  ava.hidden = false;
  const mx = chara.isMax(c.id);
  ava.classList.toggle('p-mx', mx);
  ava.classList.toggle('x-fx', mx);
}

/** 数字を今の表示から to まで数えあがらせる（0.65秒・はじめ速く終わりゆっくり）。演出を短く・省電力・動きを減らすでは、すぐ */
function countTo(el, to) {
  const from = Number(String(el.textContent).replace(/[^0-9-]/g, '')) || 0;
  cancelAnimationFrame(el._cnt || 0);
  const ds = document.documentElement.dataset;
  if (from === to || !el.isConnected || store.get('shortFx') || ds.power === 'saver' || ds.motion === 'reduced' || !el.textContent.trim()) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 650);
    el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
    if (k < 1) el._cnt = requestAnimationFrame(step);
  };
  el._cnt = requestAnimationFrame(step);
}

/** 上のバーの数字を最新に保つ。片づけの関数を返す */
export function bindTopbar(root) {
  const q = (k) => root.querySelector(`[data-tb="${k}"]`);
  const paint = () => {
    const w = wallet.get();
    const u = account.current();
    // 入手の演出で数え上げているあいだ（data-hold）は描きなおさない。★ 2026-12-01 段階5：変わったときは数えあがる（減るときも）
    for (const k of ['xeva', 'gem']) if (!q(k).dataset.hold) countTo(q(k), w[k]);
    q('name').textContent = account.profile().name;
    q('id').textContent = u ? 'ID ' + u.id : '';
    q('vet').hidden = !vet.mark(); // はじまり特典の「初代」の印
    paintTitle(q('ttl'));   // ★ 2026-12-01 段階4：飾っている称号（★ 2026-12-02 名前の横に・ID は消さない）
    paintAva(q('ava'));
  };
  paint();
  const offs = [wallet.on(paint), chara.onChange(paint), store.on('profile', paint), account.onChange(paint), vet.onMark(paint), onAch(paint)];
  const open = () => import('./wallet-sheet.js').then((m) => m.openWallet());
  root.querySelectorAll('[data-wallet]').forEach((b) => b.addEventListener('click', open));
  root.querySelector('[data-me]')?.addEventListener('click', () => router.go('profile'));   // ★ 2026-12-01 段階4：自分の札 → プロフィール（ID カード）
  return () => offs.forEach((f) => f());
}
