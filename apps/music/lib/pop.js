// MagiMusic — ほかのアプリで遊んでいるあいだ、右下にうかぶプレーヤー（★ 2026-12-25 ご要望）
// ・この起動で1回でも鳴らしたあと、アプリと公式サイトの画面にだけ出る（ホームなどの画面は mini.js・MagiMusic の中は自分のプレーヤー）
// ・広げた形（open）・小さな丸（min）・出さない（off＝「音の設定」のスイッチ）。引いて動かせる（左右の端に付く）。形と場所は、この端末で覚える
// ・★ 2026-12-26 ✕ は、音楽を止めてからしまう（前は、鳴ったままプレーヤーだけが消えて、止めるボタンがなくなっていた）。つぎに鳴らすと、また出る。鳴らしたままかくすのは、画面の外へ引く
// ・★ 2026-12-25 ご要望：画面の外へ引くと、端に矢印だけを残してしまえる（t）。矢印を押すと、もとの形でもどる
// ・★ 2026-12-25 ご要望：絵と曲名を押すと、MagiMusic をひらく（アプリで遊んでいるときは、とじてよいか聞いてから）。MagiMusic の「もどる」で、元のアプリに帰る（portal/app-host.js）
import { P, on, song, toggle, next, prev, shuffle } from './player.js';
import { S, set, artOf, on as onLib } from './songs.js';
import * as store from '../../../core/store.js';
import { esc, loadCSS } from '../../../ui/dom.js';
import { toast } from '../../../ui/toast.js';
import { ask } from '../../../ui/sheet.js';
import { flow } from './flow.js';
import { go } from '../../../core/router.js';
import { APPS } from '../../../portal/routes.js';

store.define('musicPop', { scope: 'device', sync: false, def: null });   // { m: 'open'|'min'|'off', s: 'r'|'l', y: 0（上）〜1（下）, t: 1＝外へしまってある }
const conf = () => ({ m: 'open', s: 'r', y: 0.88, ...(store.get('musicPop') || {}) });
const put = (p) => { store.set('musicPop', { ...conf(), ...p }); paint(); };
/** MagiMusic の設定から：ほかのアプリの中にも出すか */
export const shown = () => conf().m !== 'off';
export const show = (v) => put({ m: v ? 'open' : 'off', t: 0 });

const F = {
  play: '<path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z"/>', pause: '<rect x="6" y="4.5" width="4.4" height="15" rx="1.6"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.6"/>',
  next: '<path d="M5 6v12c0 .9 1 1.3 1.7.8l8.3-6c.6-.4.6-1.2 0-1.6l-8.3-6C6 4.7 5 5.1 5 6Z"/><rect x="16.5" y="4.8" width="3" height="14.4" rx="1.5"/>', prev: '<path d="M19 6v12c0 .9-1 1.3-1.7.8L9 12.8c-.6-.4-.6-1.2 0-1.6l8.3-6C18 4.7 19 5.1 19 6Z"/><rect x="4.5" y="4.8" width="3" height="14.4" rx="1.5"/>',
};
const L = {
  shuf: '<path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.7 0 2.9-1.2 3.9-2.7M13.6 9.5C14.6 8 15.8 7 17.5 7H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/>', rep: '<path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19M16.5 3.5 19 6l-2.5 2.5M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M7.5 20.5 5 18l2.5-2.5"/>',
  min: '<path d="M6 12h12"/>', toL: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', toR: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', close: '<path d="M7 7l10 10M17 7 7 17"/>', out: '<path d="M8 16 16.5 7.5M9.5 7h7.5v7.5"/>',
};
export const ic = (k) => (F[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${F[k]}</svg>` : `<svg class="l" viewBox="0 0 24 24" aria-hidden="true">${L[k]}</svg>`);
export const REP = { off: 'くり返しなし', all: '全部くり返す', one: '1曲をくり返す' };
const NEXT = { off: 'all', all: 'one', one: 'off' };
/** 鳴らすボタン（本体の帯＝mini.js と同じもの） */
export function press(m) {
  if (m === 'toggle') toggle(); else if (m === 'next') next(); else if (m === 'prev') prev();
  else if (m === 'shuf') { shuffle(!S.set.shuf); toast(S.set.shuf ? 'シャッフルします' : '元の順にもどしました'); } else if (m === 'rep') { const v = NEXT[S.set.rep]; set({ rep: v }); toast(REP[v]); }
}
const btn = (m, k, t, c = '') => `<button type="button" class="mp-b ${c}" data-m="${m}" aria-label="${t}">${ic(k)}`;
let el = null, seen = false, sig = '';

export function init() {
  if (el) return;
  loadCSS('apps/music/css/mini.css');
  el = document.createElement('section');
  el.className = 'mm-pop';
  el.hidden = true;
  el.setAttribute('aria-label', '再生中の曲（MagiMusic）');
  document.getElementById('app').appendChild(el);
  el.addEventListener('click', (e) => {
    if (moved) return;
    const m = e.target.closest('[data-m]')?.dataset.m;
    press(m);
    if (m === 'open' || m === 'min') put({ m });
    else if (m === 'back') put({ t: 0 });
    else if (m === 'go') jump();
    else if (m === 'close') { const was = P.on; if (was) toggle(); seen = false; paint(); toast(was ? '音楽を止めて、プレーヤーをしまいました' : 'プレーヤーをしまいました'); }
  });
  drag();
  on((w) => { if (w === 'time') bar(); else paint(); });
  onLib(() => paint());
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-app'] });
  paint();
}
/** MagiMusic をひらく。遊ぶアプリは、とじるととちゅうの所が残らないことがあるので、先に聞く */
async function jump() {
  const id = document.documentElement.dataset.app, a = APPS.find((x) => x.id === id);
  if (a && !a.tool && !(await ask({ title: 'MagiMusic をひらきますか？', text: `${esc(a.name)} はいったんとじます。遊んでいるとちゅうの所は、残らないことがあります。<br>MagiMusic の「もどる」で、${esc(a.name)} に帰れます。`, ok: 'ひらく', cancel: 'やめる' }))) return;
  if (id && document.documentElement.dataset.app === id) go('app/music/now/' + id);
}
function paint() {
  if (!el) return;
  if (P.on) seen = true;
  const s = song(), app = document.documentElement.dataset.app, c = conf(), vis = !!s && seen && !!app && app !== 'music' && c.m !== 'off';
  el.hidden = !vis;
  if (!vis) return;
  el.style.setProperty('--y', c.y);
  el.classList.toggle('lt', c.s === 'l');
  el.classList.toggle('mn', c.m === 'min' && !c.t);
  el.classList.toggle('tk', !!c.t);
  const k = [c.m, c.t, c.s, s.id, s.title, s.artist, s.art, s.ak, P.on, S.set.shuf, S.set.rep].join('|');
  if (k !== sig) {
    const f = el.contains(document.activeElement) && document.activeElement.dataset.m;
    sig = k;
    el.innerHTML = c.t ? `<button type="button" class="mp-k" data-m="back" aria-label="プレーヤーを出す（${esc(s.title)}）">${ic(c.s === 'l' ? 'toR' : 'toL')}</button>` : c.m === 'min' ? `<button type="button" class="mp-m" data-m="open" aria-label="プレーヤーを広げる（${esc(s.title)}）"><img src="${esc(artOf(s))}" alt="" draggable="false"></button>`
      : `<div class="mp-t"><button type="button" class="mp-o" data-m="go" aria-label="MagiMusic をひらく（${esc(s.title)}）"><i><img src="${esc(artOf(s))}" alt="" draggable="false">${ic('out')}</i><span><b>${esc(s.title)}</b><small>${esc(s.artist || s.album || 'MagiMusic')}</small></span></button>${btn('min', 'min', 'プレーヤーを小さくする', 's')}</button>${btn('close', 'close', '音楽を止めて、プレーヤーをしまう', 's')}</button></div>
        <div class="mp-c">${btn('shuf', 'shuf', 'シャッフル', S.set.shuf ? 'on' : '')}</button>${btn('prev', 'prev', '前の曲')}</button>${btn('toggle', P.on ? 'pause' : 'play', P.on ? '一時停止' : '再生', 'p')}</button>${btn('next', 'next', 'つぎの曲')}</button>${btn('rep', 'rep', REP[S.set.rep], S.set.rep !== 'off' ? 'on' : '')}${S.set.rep === 'one' ? '<i>1</i>' : ''}</button></div><i class="mp-g"></i>`;
    flow(el.querySelector('.mp-o b'));
    if (f) (el.querySelector(`[data-m="${f}"]`) || el.querySelector('button')).focus({ preventScroll: true });
  }
  bar();
}
function bar() { if (el && !el.hidden) el.style.setProperty('--p', P.dur ? Math.min(1, P.pos / P.dur).toFixed(4) : 0); }

let moved = false;
/** 引いて動かす。離すと、近いほうの端に付く */
function drag() {
  let id = null, x0 = 0, y0 = 0, on = false;
  el.addEventListener('pointerdown', (e) => { if (e.button || id !== null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; on = moved = false; });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!on) { if (Math.hypot(dx, dy) < 7) return; on = moved = true; el.setPointerCapture(id); el.classList.add('dg'); }
    el.style.translate = `${dx}px ${dy}px`;
  });
  const up = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!on) return;
    const r = el.getBoundingClientRect(), b = el.parentNode.getBoundingClientRect(), cs = getComputedStyle(document.documentElement), v = (k) => parseFloat(cs.getPropertyValue(k)) || 0;
    el.classList.remove('dg');
    el.style.translate = '';
    const top = v('--st') + 10, room = b.height - top - v('--sb') - 10 - r.height;
    const tk = conf().t, cut = Math.max(b.left - r.left, r.right - b.right) / r.width;   // 画面の外へ出た割合
    const edge = Math.abs(e.clientX - x0) > 24 && (e.clientX > b.right - 8 || e.clientX < b.left + 8);   // 端の近くをつかんで、端まで引いた
    if (e.type === 'pointerup') put({ t: tk ? (Math.abs(e.clientX - x0) > 40 ? 0 : 1) : cut > (conf().m === 'min' ? 0.45 : 0.3) || edge ? 1 : 0, s: r.left + r.width / 2 < b.left + b.width / 2 ? 'l' : 'r', y: Math.round(Math.max(0, Math.min(1, (r.top - b.top - top) / Math.max(1, room))) * 1000) / 1000 });
    setTimeout(() => { moved = false; }, 60);   // 離したあとの click は、押したことにしない
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
