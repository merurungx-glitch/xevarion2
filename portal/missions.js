// XEVARION II — ミッションの板（毎日3つ＋毎週3つ・2026-11-24 第5回で決定）
// ・達成したものを押して受け取る（XEVA などはお財布へ飛ぶ）。「まとめて受け取る」も
// ・中身・数・数え方は core/daily.js
import { t, addWords } from '../core/i18n.js';
import * as daily from '../core/daily.js';
import { ICON, cls } from '../core/wallet.js';
import { openSheet } from '../ui/sheet.js';
import { earnFly } from '../ui/earn.js';
import { esc, fmt, loadCSS } from '../ui/dom.js';
import { ico } from '../ui/icons.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'ms.today': '今日のミッション',
  'ms.todayNote': '0:00 に入れかわる',
  'ms.week': '今週のミッション',
  'ms.weekNote': '月曜 0:00 に入れかわる',
  'ms.dailyAll': '今日の3つとも達成',
  'ms.weeklyAll': '今週の3つとも達成',
  'ms.recv': '受け取る',
  'ms.got': '受け取りずみ',
  'ms.recvAll': 'まとめて受け取る（{n}）',
  'ms.clear': '達成',
  'ms.weekHint': '3つとも達成すると、下の「今週の3つとも達成」で受け取れます',
  'ms.weekLeft': 'あと{n}つ',
});

const reward = (items) => Object.entries(items || {}).map(([k, n]) => `<span class="ms-rw"><img class="${cls(k)}" src="${ICON[k]}" alt="">${k === 'xeva' ? fmt(n) : '×' + n}</span>`).join('');

function btn(m) {
  if (m.claimed) return `<span class="ms-st got">${t('ms.got')}</span>`;
  if (m.done) return `<button type="button" class="x-btn primary small" data-claim="${m.key}">${t('ms.recv')}</button>`;
  return '';
}
/** 1つのミッションの行。今日のもの（withReward）は1つずつ受け取る。
 *  ★ 2026-11-28 ご報告「今週のミッションの受け取りができません」：今週の3つは1つずつには受け取るものがない（3つとも達成で 🎫1）のに、
 *    達成した行にも「受け取る」が出ていて、押しても何も起きなかった（key が無い）→ 今週の行は「達成」の印にして、下の行で受け取る */
function row(m, withReward) {
  const pct = Math.round((100 * m.have) / m.need);
  const right = withReward ? reward(m.items) + btn(m) : m.done ? `<span class="ms-st clear">${ico('check')}${t('ms.clear')}</span>` : '';
  return `<div class="ms-r${m.done ? ' done' : ''}${m.claimed ? ' claimed' : ''}">
    <div class="ms-t"><b>${esc(m.name)}</b><small>${fmt(m.have)} / ${fmt(m.need)}</small></div>
    ${right}
    <div class="ms-bar"><i style="width:${pct}%"></i></div>
  </div>`;
}
function allRow(a, text, left = 0) {
  const tail = a.claimed ? `<span class="ms-st got">${t('ms.got')}</span>`
    : a.done ? `<button type="button" class="x-btn primary small" data-claim="${a.key}">${t('ms.recv')}</button>`
      : left ? `<span class="ms-st left">${t('ms.weekLeft', { n: left })}</span>` : '';
  // ★ 2026-12-28 ご指摘「スマホで『今週の3つとも達成』が縦に並ぶ」：ごほうびの種類がふえて、題の幅が足りなくなっていた → せまい画面では、ごほうびを2段目に
  return `<div class="ms-all${a.done ? ' done' : ''}"><b>${text}</b><span class="ms-rws">${reward(a.items)}</span>${tail}</div>`;
}
function body() {
  const M = daily.missions();
  const wLeft = M.weekly.filter((m) => !m.done).length;
  return `<div class="ms">
    ${M.ready ? `<button type="button" class="x-btn primary block" data-claim-all>${t('ms.recvAll', { n: M.ready })}</button>` : ''}
    <div class="ms-h"><b>${t('ms.today')}</b><small>${t('ms.todayNote')}</small></div>
    ${M.daily.map((m) => row(m, true)).join('')}
    ${allRow(M.dailyAll, t('ms.dailyAll'))}
    <div class="ms-h"><b>${t('ms.week')}</b><small>${t('ms.weekNote')}</small></div>
    <p class="ms-hint">${t('ms.weekHint')}</p>
    ${M.weekly.map((m) => row(m, false)).join('')}
    ${allRow(M.weeklyAll, t('ms.weeklyAll'), wLeft)}
  </div>`;
}

let open = null;
export async function openMissions() {
  await loadCSS('portal/missions.css');   // ミッションの板の見た目（起動では読まない・2026-12-03）
  if (open) return open;
  open = openSheet({ title: t('ms.title'), body: body() });
  const b = open.el.querySelector('.x-sheet-b');
  const paint = () => { b.innerHTML = body(); };
  let busy = false;
  open.el.addEventListener('click', async (e) => {
    const one = e.target.closest('[data-claim]');
    const all = e.target.closest('[data-claim-all]');
    if ((!one && !all) || busy) return;
    busy = true;
    const from = (one || all).getBoundingClientRect();
    try {
      const got = one ? await daily.claimMission(one.dataset.claim) : await daily.claimAllMissions();
      paint();
      if (got && Object.keys(got).length) earnFly(got, { from: { x: from.left + from.width / 2, y: from.top + from.height / 2 } });
    } finally { busy = false; }
  });
  const off = daily.onChange(paint);
  open.closed.then(() => { off(); open = null; });
  return open;
}
