// XEVYNAR — 画面の共通の道具（★ 2026-12-31）
export const X = window.X2;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = (n) => Math.round(Number(n) || 0).toLocaleString('ja-JP');
/** 割合の書き方（1% より小さいときは「1%未満」） */
export const pct = (p) => (p > 0 && p < 0.005 ? '<small>1%未満</small>' : `${Math.round(p * 100)}<i>%</i>`);
export const pctT = (p) => (p > 0 && p < 0.005 ? '1%未満' : `${Math.round(p * 100)}%`);
export const WIDE = matchMedia('(min-width: 960px)');
export const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export const still = () => CALM.matches || X.power.mode() === 'saver';

const IC = {
  back: '<path d="M15 5 8 12l7 7"/>', go: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m5 9 7 7 7-7"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.500"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chart: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V5M17 16V9"/>', ticket: '<path d="M4 7h16v3.200a1.900 1.900 0 0 0 0 3.600V17H4v-3.200a1.900 1.900 0 0 0 0-3.600z"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle class="f" cx="9" cy="9" r="1.300"/><circle class="f" cx="15" cy="15" r="1.300"/><circle class="f" cx="12" cy="12" r="1.300"/>',
};
export const ic = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || ''}</svg>`;

// ---- 重なり（ひらいた画面）と、ブラウザの「戻る」：何か重なっているあいだだけ、履歴を1つ足しておく。戻ると上の1枚を閉じる（MagiMusic の ui.js と同じ） ----
const layers = [];
let extra = false, leaving = false;
const hold = () => { if (!extra) { extra = true; history.pushState({ xn: 1 }, ''); } };
export function layer(close) { const o = { close }; layers.push(o); hold(); return o; }
export function shut(o) { const i = layers.indexOf(o); if (i >= 0) layers.splice(i, 1); }
export function backTop() { const t = layers.pop(); if (!t) return false; t.close(); return true; }
addEventListener('popstate', () => {
  extra = false;
  if (leaving || !layers.length) { X.exit(); return; }
  backTop();
  if (layers.length) hold();
});
export function exit() {
  layers.length = 0;
  if (!extra) { X.exit(); return; }
  leaving = true;
  history.back();   // 足した履歴をもどす → popstate → X.exit()
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) backTop(); });

/** 画面を1枚、上にひらく。build(el) で中身を作る。返す close() で閉じる */
export function page(cls, build, onClose) {
  const el = document.createElement('section');
  el.className = 'pg ' + cls;
  $('#root').append(el);
  build(el);
  void el.offsetWidth;
  el.classList.add('on');
  let open = true;
  const gone = () => { if (!open) return; open = false; el.classList.remove('on'); el.inert = true; onClose?.(); setTimeout(() => el.remove(), still() ? 0 : 300); };
  const lay = layer(gone);
  return { el, close() { shut(lay); gone(); } };
}

let tt = 0;
export function toast(s, ms = 2600) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = s; t.classList.add('on');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms);
}
/** はい・いいえを聞く板 */
export function ask(title, text, yes, no = 'やめる') {
  return new Promise((r) => {
    let v = false;
    const d = document.createElement('div');
    d.className = 'ask';
    d.innerHTML = `<div class="ask-b" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2><p>${esc(text)}</p><div><button type="button" class="bt" data-v="">${esc(no)}</button><button type="button" class="bt on" data-v="1">${esc(yes)}</button></div></div>`;
    document.body.append(d);
    void d.offsetWidth; d.classList.add('on');
    const gone = () => { d.classList.remove('on'); setTimeout(() => d.remove(), 200); r(v); }, lay = layer(gone);
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b || e.target === d) { v = !!(b && b.dataset.v); shut(lay); gone(); } });
    $('.on', d.firstChild)?.focus({ preventScroll: true });
  });
}
