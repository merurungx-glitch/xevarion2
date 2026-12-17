// XEVARION II — ロード画面
// ★ 2026-12-09 ご指定で作り直し：キャラは いただいたおじぎの子に固定（art/load/bow.gif → assets/load/bow-4.webp・4コマ横ならび）。
//   コラム（TIPS の札）と動く線は、前と同じ働きで残す。見た目は fx.css の .fx-load（.ld-…）
// ・delay（既定 300ms）より早く終われば出さない（ちらつかせない）
// ・set(0〜1) を呼ぶと進みぐあいの線と％、呼ばなければ流れる線
// ・ヒントは i18n の tip.1〜tip.N（「見出し|本文」）。7秒で次へ・札を押しても次へ
import { t } from '../core/i18n.js';

const N = 12;
const ART = 'assets/load/bow-4.webp';
// ★ 2026-12-17 ご指摘「ロード中に出る表示で、キャラが出ないことがあります」：絵（約150KB）がまだ届いていないうちにロード画面が開き、
//   短いロードだと絵が届く前に閉じていた → 起動のあと手があいたときに読んでデコードまでしておく（この Image を持ちつづける＝すぐ描ける）
let pre = null;
export function preload() {
  if (pre) return;
  pre = new Image();
  pre.decoding = 'async';
  pre.src = ART;
  pre.decode?.().catch(() => {});
}
(window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(preload, { timeout: 4000 });
const NEXT = 7000;
let last = Math.floor(Math.random() * N);   // 前に出したヒント（順にめぐる＝つづけて同じものが出ない）

// うしろの輪（2枚を逆に回す）・きらきら（x%・y%・大きさ・おくれ秒）
const ring = (cls, inner) => `<svg class="ld-ring ${cls} x-fx" viewBox="-200 -200 400 400" fill="none" stroke="#fff" aria-hidden="true">${inner}</svg>`;
const RINGS = ring('a', '<circle r="194" stroke-opacity=".3"/><circle r="181" stroke-width="5" stroke-opacity=".42" stroke-dasharray="1.6 9.2"/><path d="M-166 0A166 166 0 0 1 0-166M166 0A166 166 0 0 1 0 166" stroke-width="2.5" stroke-opacity=".95"/>')
  + ring('b', '<circle r="152" stroke-opacity=".5" stroke-dasharray="90 16 3 16"/><circle r="126" stroke-opacity=".3"/><g fill="#fff" stroke="none"><circle cx="152" r="5"/><circle cx="-126" r="3.5"/><path d="M0-138l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></g>');
const STARS = [[10, 14, 18, 0], [84, 10, 13, .9], [93, 37, 20, 1.7], [6, 46, 13, 2.2], [21, 30, 9, 1.2], [77, 25, 9, .4], [88, 58, 11, 2.7], [14, 64, 10, .7]]
  .map(([x, y, s, d]) => `<i class="ld-st x-fx" style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;animation-delay:-${d}s"></i>`).join('');
const WORDS = 'NOW LOADING<s></s>XEVARION II<s></s>'.repeat(4);
const CAP = [...'NOW LOADING'].map((c, i) => (c === ' ' ? '&nbsp;' : `<i class="x-fx" style="animation-delay:${(i * 0.09).toFixed(2)}s">${c}</i>`)).join('');

export function showLoading({ delay = 300 } = {}) {
  let el = null;
  let bar = null;
  let pc = null;
  let p = -1;
  let finished = false;
  let tipTimer = 0;

  const nextTip = (first) => {
    last = (last + 1) % N;
    const [h, b] = t('tip.' + (last + 1)).split('|');
    const box = el.querySelector('.ld-tip');
    const put = () => {
      box.querySelector('.no').textContent = `${String(last + 1).padStart(2, '0')} / ${N}`;
      box.querySelector('h4').textContent = h;
      box.querySelector('p').textContent = b || '';
      box.classList.remove('chg');
    };
    clearTimeout(tipTimer);
    if (first) put(); else { box.classList.add('chg'); setTimeout(put, 180); }
    tipTimer = setTimeout(() => el && nextTip(), NEXT);
  };
  const paint = () => {
    if (!bar || p < 0) return;
    const v = Math.round(p * 100) + '%';
    bar.classList.remove('ind');
    bar.firstChild.style.width = v;
    pc.textContent = v;
  };
  const open = () => {
    if (finished) return;
    el = document.createElement('div');
    el.className = 'fx-load';
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="ld-bg"><div class="ld-band"><div class="x-fx"><span>${WORDS}</span><span>${WORDS}</span></div></div>${STARS}</div>
      <div class="ld-stage">${RINGS}<div class="ld-floor"></div><div class="ld-ch"><div><img src="${ART}" alt=""></div></div></div>
      <div class="ld-b">
        <div class="ld-big" aria-hidden="true">NOW<br>LOADING</div>
        <div class="ld-tip"><span class="lb"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.4 6.6L19 10l-6.6 2.4L10 19l-2.4-6.6L1 10l6.6-2.4z"/></svg>TIPS</span><span class="no"></span><h4></h4><p></p></div>
        <div class="ld-cap"><span>${CAP}</span><b></b></div>
        <div class="bar ind"><i></i></div>
      </div>`;
    bar = el.querySelector('.bar');
    pc = el.querySelector('.ld-cap b');
    preload();
    const img = el.querySelector('img');
    const on = () => img.classList.add('on');
    if (img.complete && img.naturalWidth) on(); else img.addEventListener('load', on, { once: true });
    el.querySelector('.ld-tip').addEventListener('click', () => el && nextTip());
    nextTip(true);
    paint();
    document.body.appendChild(el);
    requestAnimationFrame(() => el && el.classList.add('show'));
  };
  const timer = setTimeout(open, delay);
  return {
    set(v) {
      p = Math.min(1, Math.max(0, v));
      paint();
    },
    done() {
      finished = true;
      clearTimeout(timer);
      clearTimeout(tipTimer);
      if (el) {
        const e = el;
        el = null;
        e.classList.remove('show');
        setTimeout(() => e.remove(), 300);
      }
    },
  };
}
