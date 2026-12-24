// MagiMusic — II のほかの画面（ホーム・ガチャなど）に出る、小さなプレーヤー（★ 2026-12-24）
// ・この起動で1回でも鳴らしたあと、下のタブがある画面にだけ出る（アプリで遊んでいるあいだは pop.js）。止めているときは ✕ でしまえる
// ・★ 2026-12-25 ご要望でボタンを足した：スマホは「前の曲・再生・つぎの曲」、幅のある画面はシャッフルとくり返しも（class w）
import { P, on, song } from './player.js';
import { S, artOf, on as onLib } from './songs.js';
import { ic, press, REP } from './pop.js';
import { flow } from './flow.js';
import { esc, loadCSS } from '../../../ui/dom.js';
import { go } from '../../../core/router.js';

const btn = (m, k, t, c = '', x = '') => `<button type="button" class="mm-b ${c}" data-m="${m}" aria-label="${t}">${ic(k)}${x}</button>`;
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
    press(b);
    if (b === 'close') { seen = false; paint(); } else if (b === 'open') go('app/music/now');
  });
  on((w) => { if (w === 'time') bar2(); else paint(); });
  onLib(() => paint());
  new MutationObserver(paint).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
  function paint() {
    if (P.on) seen = true;
    const s = song(), show = !!s && seen && !bar.hidden;
    if (el.hidden === show) { el.hidden = !show; dispatchEvent(new Event('resize')); }   // 画面の高さが変わった（ホームのパートナーの大きさを合わせ直す）
    if (!show) return;
    const k = [s.id, s.title, s.artist, s.art, s.ak, P.on, S.set.shuf, S.set.rep].join('/');
    if (k !== sig) {
      sig = k;
      const f = el.contains(document.activeElement) && document.activeElement.dataset.m;
      el.innerHTML = `<div class="mm-c${P.on ? '' : ' st'}"><button type="button" class="mm-t" data-m="open" aria-label="MagiMusic をひらく（${esc(s.title)}）"><img src="${esc(artOf(s))}" alt=""><span><b>${esc(s.title)}</b><small>${esc(s.artist || s.album || 'MagiMusic')}</small></span></button>
        ${btn('shuf', 'shuf', 'シャッフル', S.set.shuf ? 'w on' : 'w')}${btn('prev', 'prev', '前の曲')}${btn('toggle', P.on ? 'pause' : 'play', P.on ? '一時停止' : '再生')}${btn('next', 'next', 'つぎの曲', P.on ? '' : 'w')}${btn('rep', 'rep', REP[S.set.rep], S.set.rep !== 'off' ? 'w on' : 'w', S.set.rep === 'one' ? '<em>1</em>' : '')}${P.on ? '' : btn('close', 'close', 'プレーヤーをしまう')}<i></i></div>`;
      flow(el.querySelector('.mm-t b'));
      if (f) (el.querySelector(`[data-m="${f}"]`) || el.querySelector('button')).focus({ preventScroll: true });
    }
    bar2();
  }
  function bar2() { if (el && !el.hidden) el.querySelector('.mm-c > i')?.style.setProperty('--p', P.dur ? (P.pos / P.dur).toFixed(4) : 0); }
}
