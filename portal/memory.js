// XEVARION II — メニューの「思い出」（★ 2026-12-28 ご依頼「どこかから振り返って見られるように」）
// 見おわったシーンを、いつでも見返せる。何があるか・いつから出るか＝portal/memory-data.js
import { list } from './memory-data.js';
import { toast } from '../ui/toast.js';
import { esc } from '../ui/dom.js';

export function mountPage(el, { note }) {
  const all = list();
  el.innerHTML = `<div class="mm">${all.map((s) => `<button type="button" class="mm-c" data-id="${s.id}">
      <img src="${s.pic}" alt="" decoding="async">
      <span class="mm-p"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 5.6v12.8c0 .9 1 1.4 1.7.9l9-6.4c.6-.4.6-1.4 0-1.8l-9-6.4c-.7-.5-1.7 0-1.7.9z"/></svg></span>
      <span class="mm-t"><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></span></button>`).join('')}</div>
    ${note('イベントなどで流れた特別なシーンが、ここに残ります。')}`;
  const on = async (e) => {
    const b = e.target.closest('.mm-c'), s = b && all.find((x) => x.id === b.dataset.id);
    if (!s || b.classList.contains('wait')) return;
    b.classList.add('wait');
    try { await s.play(); } catch (err) { console.error('memory', err); toast('読みこめませんでした。通信を確かめて、もう一度ためしてください', 3200); }
    b.classList.remove('wait');
  };
  el.addEventListener('click', on);
  return () => el.removeEventListener('click', on);
}
