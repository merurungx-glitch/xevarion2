// XEVYNAR — 入口の画面（★ 2026-12-31）。できることの札をならべる（一覧は features.js）
import { X, $, $$, esc, ic, exit } from './ui.js';
import { FEATURES } from './features.js';

const root = $('#root');
root.innerHTML = `
<section class="pg hub on">
  <div class="hub-bg" aria-hidden="true"></div>
  <header class="tp"><button type="button" class="hd-back" data-a="exit" aria-label="XEVARION II へもどる">${ic('back')}<span>XEVARION II</span></button></header>
  <div class="scr"><div class="hub-in">
    <div class="hub-id"><img src="img/mark.webp" alt="" width="96" height="96"><div><h1>XEVYNAR</h1><p>たくさんの記録を読みこんで、これから起きることを予想します。</p></div></div>
    <div class="feats">${FEATURES.map((f) => `<article class="fc" data-f="${f.id}" style="--art:url('../${f.art}')"><button type="button" class="fc-h" data-open="${f.id}"><b>${esc(f.nm)}</b><span>${esc(f.lead)}</span></button><div class="fc-b"><i class="wait"></i></div></article>`).join('')}</div>
    <p class="hub-more">できることは、これから増えていきます。</p>
  </div></div>
</section>`;

const mods = {};
const load = (id) => (mods[id] ||= FEATURES.find((f) => f.id === id).load().catch((e) => { delete mods[id]; throw e; }));
const open = (id, ...param) => load(id).then((m) => m.open(param)).catch(broken);
const broken = (e) => { console.error(e); import('./ui.js').then((u) => u.toast('ひらけませんでした。通信できるところで、もう一度ためしてください。', 4000)); };

root.addEventListener('click', (e) => {
  const b = e.target.closest('.hub [data-a], .hub [data-open]');
  if (!b) return;
  if (b.dataset.a === 'exit') exit();
  else if (b.dataset.open) open(b.dataset.open);
});

for (const el of $$('.fc')) {
  const box = $('.fc-b', el);
  load(el.dataset.f).then((m) => m.card(box)).catch((e) => { console.error(e); box.innerHTML = '<p class="no">いまは読めません。通信できるところで、もう一度ひらいてください。</p>'; });
}

// #/app/xevynar/keiba/<race_id>（/derby＝MagiDerby から来た）
const p = [...(X.param || [])];
if (p[0] && FEATURES.some((f) => f.id === p[0])) open(...p);

const fonts = document.fonts?.ready || Promise.resolve();
Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).then(() => requestAnimationFrame(() => X.ready()));
