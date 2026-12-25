// XEVARION II — アプリの一覧（移しかえずみのアプリは #/app/<id> で開く。まだのものは「準備中」）
// 公式サイト（SITES・src/sites/<id>/）も、★ 2026-11-28 からアプリと同じ窓（#/app/<id>）で開く（前は新しいタブ）
import { t, addWords } from '../core/i18n.js';
import { esc, bindActs, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { APPS, SITES, appById, siteById } from './routes.js';
import { onSign, leftStr } from './derby-sign.js';
import { headHTML, decoHTML } from './shell.js';
import { onCount } from './link-sign.js';   // ★ 2026-12-24 MagiLink の未読

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'apps.games': 'あそぶ',
  'apps.talk': 'つながる・聴く',
  'app.link': '友だちとメッセージ・ID カード',
  'app.music': '動画の音を取り出して聴く',
  'apps.sitesTitle': '公式サイト',
  'apps.soon': '準備中',
  'apps.play': 'あそぶ',
  'apps.site': 'ひらく',
  'derby.rowSale': '{name} 発売中',
  'derby.rowSoon': '{name} 締切間近・あと{t}',
  'derby.rowRes': '結果 {n}枚・押して確認',
});

const chip = (a) => (a.site || a.tool ? `<span class="x-chip site">${t('apps.site')}</span>`
  : a.path ? `<span class="x-chip play">${t('apps.play')}</span>`
    : `<span class="x-chip">${t('apps.soon')}</span>`);
const row = (a) => `
  <button type="button" class="ap-row" data-act="open" data-id="${a.id}" data-name="${esc(a.name)}">
    <img class="x-appic" src="assets/apps/${a.id}-192.webp" alt="" loading="lazy" decoding="async">
    <div><b>${esc(a.name)}${a.trial || a.mark ? `<i class="ap-trial${a.mark ? ' mk' : ''}">${a.mark || t('app.trial')}</i>` : ''}</b><small>${t('app.' + a.id)}</small>${a.id === 'derby' || a.id === 'link' ? '<span class="ds-chips"></span>' : ''}</div>
    ${chip(a)}
  </button>`;

export async function mount(el, { go, params = [] }) {
  await loadCSS('portal/apps.css');   // アプリの一覧の見た目（起動では読まない・2026-12-03）
  el.innerHTML = `${decoHTML()}
    ${headHTML('apps')}
    <div class="p-body x-scroll"><div class="ap-list">
      <div class="ap-h">${t('apps.talk')}</div>${APPS.filter((a) => a.tool).map(row).join('')}
      <div class="ap-h">${t('apps.games')}</div>${APPS.filter((a) => !a.tool).map(row).join('')}
      <div class="ap-h" data-sec="sites">${t('apps.sitesTitle')}</div>${SITES.map(row).join('')}
    </div></div>`;

  // MagiDerby の札（portal/derby-sign.js）：発売中・締切間近・結果
  const chips = el.querySelector('.ap-row[data-id="derby"] .ds-chips');
  const ic = el.querySelector('.ap-row[data-id="derby"] .x-appic');
  let sig = '';
  const paintDerby = (s) => {
    if (!chips || s.sig === sig) return;
    sig = s.sig;
    const sale = s.sale;
    ic?.classList.toggle('ds-ring', !!sale && !sale.soon);
    ic?.classList.toggle('ds-ring-soon', !!(sale && sale.soon));
    chips.innerHTML =
      (sale ? `<span class="x-chip ds-c ${sale.soon ? 'soon' : 'sale'}">${esc(sale.soon ? t('derby.rowSoon', { name: sale.short, t: leftStr(sale.left) }) : t('derby.rowSale', { name: sale.short }))}</span>` : '') +
      (s.res ? `<span class="x-chip ds-c res">${esc(t('derby.rowRes', { n: s.res }))}</span>` : '');
  };

  const lk = el.querySelector('.ap-row[data-id="link"] .ds-chips');
  const offs = [
    onSign(paintDerby),
    onCount((c) => {
      if (lk) lk.innerHTML = (c.n ? `<span class="x-chip ds-c soon">未読 ${c.n}</span>` : '') + (c.fans ? `<span class="x-chip ds-c res">新しいフォロワー ${c.fans}</span>` : '');
    }),
    bindActs(el, {
      open(b) {
        if ((appById(b.dataset.id) || siteById(b.dataset.id))?.path) go('app/' + b.dataset.id);
        else toast(t('soon', { name: b.dataset.name }));
      },
    }),
  ];
  if (params[0] === 'sites') offs.push(toSites(el));
  return () => offs.forEach((f) => f());
}

/** ★ 2026-12-26 ご指摘「すべて → 公式サイトで一番上のまま」：#/apps/sites は「公式サイト」の見出しを上に合わせて開く。
 *  いちばん下の節なので、上まで届くだけの余白を下に足す。あとから MagiDerby の札などが入って高さが変わったら、さわられるまでは合わせ直す */
function toSites(el) {
  const box = el.querySelector('.p-body'), list = el.querySelector('.ap-list'), h = el.querySelector('[data-sec="sites"]');
  const base = parseFloat(getComputedStyle(list).paddingBottom) || 0;
  const fit = () => {
    list.style.paddingBottom = base + 'px';
    const top = h.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 6;
    const lack = top + box.clientHeight - box.scrollHeight;
    if (lack > 0) list.style.paddingBottom = base + lack + 'px';
    box.scrollTop = top;
  };
  const ro = new ResizeObserver(fit);
  const stop = () => ro.disconnect();
  for (const x of el.querySelectorAll('.ap-row')) ro.observe(x);
  ro.observe(box);
  for (const e of ['pointerdown', 'wheel', 'keydown', 'touchstart']) box.addEventListener(e, stop, { once: true, passive: true });
  h.classList.add('hi');
  return stop;
}
