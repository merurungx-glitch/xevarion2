// XEVARION II — ロビー設定（★ 2026-11-25 ご指定：ホームに出すキャラ＝メイン1人・サブ2人を選ぶ。初代の「ロビーに設定」の II 版）
// ・メイン＝ホームのいちばん大きな板で動く子（MY PARTNER・LD の全身）。サブ＝右の小さな2枚（LD なしの絵）。サブは「おまかせ」もできる
// ・選べるのは持っている子だけ。メインとサブ・サブどうしを入れかえるときは自動で入れかわる（core/chara.js の setPartner・setSub）
// ・開くところ：ホームのパートナーの行の入れかえボタン・図鑑の「ロビー設定」
// ・完凸の子の顔は光る（.p-mx）
import { t, addWords } from '../core/i18n.js';
import * as chara from '../core/chara.js';
import { ico } from '../ui/icons.js';
import { esc, loadCSS } from '../ui/dom.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'ls.lead': 'ホームに出すキャラを選べます。メインはいちばん大きな板で動き、サブは右の2枚に出ます。',
  'ls.main': 'メイン',
  'ls.mainNote': 'MY PARTNER・ログボもこの子から',
  'ls.sub': 'サブ{n}',
  'ls.subNote': 'おまかせ＝お気に入り・新しい子・日替わり',
  'ls.auto': 'おまかせ',
  'ls.live': 'LIVE β（新しい動き）',
  'ls.liveNote': '完凸にすると、まばたき・表情・仕草つきで動きます（β版）。いま動くのは {names}',
  'ls.on': 'ON',
  'ls.off': 'OFF',
});

let open = null;
export async function openLobbySet() {
  await loadCSS('portal/lobby.css');   // ロビー設定の見た目（起動では読まない・2026-12-03）
  if (open) return open;
  const html = () => {
    const own = chara.CHARS.filter((c) => chara.owned(c.id)).sort((a, b) => chara.isFav(b.id) - chara.isFav(a.id));   // お気に入りの子が先（12-22）
    const p = chara.partner();
    const s = chara.subsChosen();
    const face = (c, on, attrs, tag = '') => `<button type="button" class="ls-f${on ? ' on' : ''}" ${attrs} aria-pressed="${on}">
        <span class="ls-i ${c.el}${chara.isMax(c.id) ? ' p-mx x-fx' : ''}"><img src="${chara.art(c.id, 'face-96')}" alt=""></span><small>${esc(c.name)}</small>${tag ? `<em>${tag}</em>` : ''}</button>`;
    const auto = (k) => `<button type="button" class="ls-f${s[k] ? '' : ' on'}" data-ls-sub="${k}" data-id="" aria-pressed="${!s[k]}">
        <span class="ls-i auto">${ico('sync')}</span><small>${t('ls.auto')}</small></button>`;
    return `<div class="ls">
      <p class="ls-lead">${t('ls.lead')}</p>
      <div class="ls-h">${t('ls.main')}<small>${t('ls.mainNote')}</small></div>
      <div class="ls-row x-scroll">${own.map((c) => face(c, p?.id === c.id, `data-ls-main data-id="${c.id}"`)).join('')}</div>
      ${[0, 1].map((k) => `<div class="ls-h">${t('ls.sub', { n: k + 1 })}<small>${t('ls.subNote')}</small></div>
        <div class="ls-row x-scroll">${auto(k)}${own.map((c) => face(c, s[k] === c.id, `data-ls-sub="${k}" data-id="${c.id}"`, p?.id === c.id ? t('ls.main') : '')).join('')}</div>`).join('')}
      <div class="ls-h">${t('ls.live')}</div>
      <div class="ls-lv"><p>${t('ls.liveNote', { names: [...chara.LIVE_BETA].map(chara.byId).filter(chara.shown).map((c) => c.name).join('・') })}</p>
        <div class="ls-sw" role="group" aria-label="${t('ls.live')}">${[true, false].map((v) => `<button type="button" data-ls-live="${v ? 1 : 0}" class="${chara.liveBetaOn() === v ? 'on' : ''}" aria-pressed="${chara.liveBetaOn() === v}">${t(v ? 'ls.on' : 'ls.off')}</button>`).join('')}</div></div>
    </div>`;
  };
  open = openSheet({ title: t('ls.title'), body: html() });
  const sheet = open;
  const b = sheet.el.querySelector('.x-sheet-b');
  // ★ 2026-12-22 ご報告「キャラを選ぶと、選ぶ列がいちばん左にもどる」：描きなおすときに、3つの列の横の位置と、押したボタンも引きつぐ
  const paint = () => {
    const y = b.scrollTop, xs = [...b.querySelectorAll('.ls-row')].map((r) => r.scrollLeft);
    const f = b.contains(document.activeElement) ? document.activeElement.dataset : null;
    b.innerHTML = html();
    b.querySelectorAll('.ls-row').forEach((r, i) => { r.scrollLeft = xs[i] || 0; });
    b.scrollTop = y;
    if (f) [...b.querySelectorAll('button')].find((e) => JSON.stringify(e.dataset) === JSON.stringify(f))?.focus({ preventScroll: true });
  };
  sheet.el.addEventListener('click', (e) => {
    const m = e.target.closest('[data-ls-main]');
    if (m) { chara.setPartner(m.dataset.id); return; }
    const lv = e.target.closest('[data-ls-live]');
    if (lv) { chara.setLiveBeta(lv.dataset.lsLive === '1'); return; }
    const sb = e.target.closest('[data-ls-sub]');
    if (sb && !chara.setSub(Number(sb.dataset.lsSub), sb.dataset.id || null)) toast(t('ls.cant'));
  });
  const off = chara.onChange(paint);
  sheet.closed.then(() => { off(); open = null; });
  return sheet;
}
