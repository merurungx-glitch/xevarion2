// MagiMusic — II のほかの画面（ホーム・ガチャなど）に出る、小さなプレーヤー（★ 2026-12-24）
// ・この起動で1回でも鳴らしたあと、下のタブがある画面にだけ出る（アプリで遊んでいるあいだは pop.js）。止めているときは ✕ でしまえる
import { P, on, song, toggle, next } from './player.js';
import { artOf, on as onLib } from './songs.js';
import { esc, loadCSS } from '../../../ui/dom.js';
import { go } from '../../../core/router.js';

const I = {
  play: '<path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z"/>',
  pause: '<rect x="6" y="4.5" width="4.4" height="15" rx="1.6"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.6"/>',
  next: '<path d="M5 6v12c0 .9 1 1.3 1.7.8l8.3-6c.6-.4.6-1.2 0-1.6l-8.3-6C6 4.7 5 5.1 5 6Z"/><rect x="16.5" y="4.8" width="3" height="14.4" rx="1.5"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};
const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
let el = null, seen = false, sig = '';

export function init() {
  const bar = document.getElementById('tabbar');
  if (el || !bar) return;
  loadCSS('apps/music/css/mini.css');
  el = document.createElement('section');
  el.className = 'mm-mini';
  el.hidden = true;
  el.setAttribute('aria-label', '再生中の曲（MagiMusic）');
  bar.before(el);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]')?.dataset.m;
    if (b === 'toggle') toggle(); else if (b === 'next') next(); else if (b === 'close') { seen = false; paint(); } else if (b === 'open') go('app/music/now');
  });
  on((w) => { if (w === 'time') bar2(); else paint(); });
  onLib(() => paint());
  new MutationObserver(paint).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
  function paint() {
    if (P.on) seen = true;
    const s = song(), show = !!s && seen && !bar.hidden;
    if (el.hidden === show) { el.hidden = !show; dispatchEvent(new Event('resize')); }   // 画面の高さが変わった（ホームのパートナーの大きさを合わせ直す）
    if (!show) return;
    const k = [s.id, s.title, s.artist, s.art, P.on].join('/');
    if (k !== sig) {
      sig = k;
      el.innerHTML = `<div class="mm-c"><button type="button" class="mm-t" data-m="open" aria-label="MagiMusic をひらく"><img src="${esc(artOf(s))}" alt=""><span><b>${esc(s.title)}</b><small>${esc(s.artist || s.album || 'MagiMusic')}</small></span></button>
        <button type="button" class="mm-b" data-m="toggle" aria-label="${P.on ? '一時停止' : '再生'}">${ic(P.on ? 'pause' : 'play')}</button><button type="button" class="mm-b" data-m="${P.on ? 'next' : 'close'}" aria-label="${P.on ? 'つぎの曲' : 'プレーヤーをしまう'}">${ic(P.on ? 'next' : 'close')}</button><i></i></div>`;
    }
    bar2();
  }
  function bar2() { if (el && !el.hidden) el.querySelector('i')?.style.setProperty('--p', P.dur ? (P.pos / P.dur).toFixed(4) : 0); }
}
