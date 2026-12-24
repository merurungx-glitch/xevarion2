// XEVARION II — アイコンの子をえらぶ板（メニューの「アイコン」・★ 2026-12-25 ご要望。前は図鑑の「アイコンにする」だけだった）
import * as chara from '../core/chara.js';
import * as store from '../core/store.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { esc } from '../ui/dom.js';
import { ico } from '../ui/icons.js';

/** メインの子に合わせている（自分でえらんでいない）か */
export const auto = () => { const v = store.get('icon'); return !(v && chara.owned(v) && chara.byId(v)); };

export function openIconPick() {
  const mine = chara.list().filter((c) => chara.owned(c.id)), main = chara.partner();
  const s = openSheet({ title: 'アイコンをえらぶ', body: '<div class="ip"></div>' });
  const box = s.el.querySelector('.ip');
  const face = (id) => `<span class="p-avw"><img class="ip-f${chara.isMax(id) ? ' p-mx x-fx' : ''}" src="${chara.art(id, 'face-256')}" alt="" loading="lazy"></span>`;
  const draw = () => {
    const a = auto(), now = chara.iconChar()?.id;
    box.innerHTML = `<p class="ip-l">ホームの左上・ID カード・MagiLink に出ます。</p>
      ${main ? `<button type="button" class="ip-a${a ? ' on' : ''}" data-ip="" aria-pressed="${a}">${face(main.id)}<span><b>メインの子に合わせる</b><small>メインの子を変えると、アイコンも変わります（いまは ${esc(main.name)}）</small></span>${a ? ico('check') : ''}</button>` : ''}
      <div class="ip-g">${mine.map((c) => { const on = !a && c.id === now; return `<button type="button" class="${on ? 'on' : ''}" data-ip="${c.id}" aria-pressed="${on}">${face(c.id)}<b>${esc(c.name)}</b></button>`; }).join('')}</div>`;
  };
  draw();
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ip]');
    if (!b) return;
    if (b.dataset.ip) chara.setIcon(b.dataset.ip); else store.set('icon', null);
    const c = chara.iconChar();
    toast(b.dataset.ip ? `アイコンを ${c.name} にしました` : 'アイコンをメインの子に合わせました');
    s.close();
  });
  return s;
}
