// MagiMusic — 画面の共通の道具（★ 2026-12-24）。人が入れた文字（曲名など）は、かならず esc() を通す
export const X = window.X2, M = X.music, S = M.S, P = M.P;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const F = {   // 塗りの絵
  play: '<path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z"/>', pause: '<rect x="6" y="4.5" width="4.4" height="15" rx="1.6"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.6"/>',
  next: '<path d="M5 6v12c0 .9 1 1.3 1.7.8l8.3-6c.6-.4.6-1.2 0-1.6l-8.3-6C6 4.7 5 5.1 5 6Z"/><rect x="16.5" y="4.8" width="3" height="14.4" rx="1.5"/>', prev: '<path d="M19 6v12c0 .9-1 1.3-1.7.8L9 12.8c-.6-.4-.6-1.2 0-1.6l8.3-6C18 4.7 19 5.1 19 6Z"/><rect x="4.5" y="4.8" width="3" height="14.4" rx="1.5"/>',
  more: '<circle cx="12" cy="5.5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="18.5" r="1.9"/>', heartOn: '<path d="M12 20.3S3.5 15.4 3.5 9.3A4.7 4.7 0 0 1 12 6.7a4.7 4.7 0 0 1 8.5 2.6c0 6.1-8.5 11-8.5 11Z"/>',
};
const I = {   // 線の絵
  beam: '<rect x="3" y="5" width="10" height="8" rx="1.8"/><path d="M6 16.5h5M8.5 13v3.5"/><rect x="16" y="9" width="5.5" height="10.5" rx="1.6"/><path d="M15.5 5.2h3.2M17.3 3.6l1.6 1.6-1.6 1.6"/>',
  stage: '<path d="M4.5 20v-5M8.3 20V9.5M12 20v-7M15.7 20V8M19.5 20v-6"/><path d="M3 5.5 5.2 7M12 2.8v2.6M21 5.5 18.8 7"/>', tint: '<path d="M12 3.5c3.6 4 5.8 6.9 5.8 10a5.8 5.8 0 0 1-11.6 0c0-3.1 2.2-6 5.8-10z"/><path d="M12 16.8a3 3 0 0 0 3-3"/>',
  big: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>', small: '<path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/>',
  heart: F.heartOn, back: '<path d="M15 5 8 12l7 7"/>', down: '<path d="m5 9 7 7 7-7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  shuf: '<path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.7 0 2.9-1.2 3.9-2.7M13.6 9.5C14.6 8 15.8 7 17.5 7H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/>', rep: '<path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19M16.5 3.5 19 6l-2.5 2.5M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M7.5 20.5 5 18l2.5-2.5"/>',
  moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10Z"/>', cut: '<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="m8 8 12 9M8 16l12-9"/>', list: '<path d="M4 6h11M4 12h11M4 18h7M18 11v7"/><circle cx="16" cy="18" r="2"/>', note: '<path d="M9 17V6l10-2v11"/><circle cx="6.5" cy="17" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>',
  pen: '<path d="M4.5 19.5 5.6 15 16 4.6a1.8 1.8 0 0 1 2.6 0l.8.8a1.8 1.8 0 0 1 0 2.6L9 18.4Z"/>', bin: '<path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/>', span: '<path d="M5 4.8h14M5 19.2h14M12 8v8M9.4 10.4 12 7.8l2.6 2.6M9.4 13.6 12 16.2l2.6-2.6"/>', check: '<path d="m5.5 12.5 4.2 4.2 8.8-9.2"/>', grip: '<path d="M5 9h14M5 15h14"/>', sort: '<path d="M8 5v14M8 19l-3.5-3.5M8 19l3.5-3.5M16 19V5M16 5l-3.5 3.5M16 5l3.5 3.5"/>',
  save: '<path d="M12 4v11M7.5 10.8 12 15.2l4.5-4.4M5 19.5h14"/>', open: '<path d="M12 15.5v-11M7.5 8.7 12 4.3l4.5 4.4M5 19.5h14"/>', photo: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="8.8" cy="10" r="1.6"/><path d="m4.5 17 4.7-4 3.3 2.6L16 12l4 3.6"/>', film: '<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><path d="M8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h0M15.5 8.5h0M12 12h0M8.5 15.5h0M15.5 15.5h0" stroke-width="2.8"/>',
  lev: '<path d="M3.5 7h17" stroke-dasharray="2.2 2.6"/><path d="M6.5 20v-9M12 20v-9M17.5 20v-9"/>',
  soft: '<path d="M4 6.5v11M8 9v6M12 11.2v1.6M16 9v6M20 6.5v11"/>',
  live: '<circle cx="12" cy="12" r="2"/><path d="M8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 18.7a9.5 9.5 0 0 1 0-13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>',
  lyric: '<path d="M4 6h16M4 10.5h11M4 15h13M4 19.5h7"/>', speed: '<path d="M4.5 17a8.5 8.5 0 1 1 15 0M12 14l3.8-4.8"/><circle cx="12" cy="14.5" r="1.4"/>', ab: '<path d="M3.5 16.5 6.8 7l3.3 9.5M4.7 13.5h4.2M14 7v9.5h3a2.5 2.5 0 0 0 0-5h-3 2.7a2.2 2.2 0 0 0 0-4.5H14"/>', eq: '<path d="M6 4v16M12 4v16M18 4v16"/><circle cx="6" cy="14" r="2.2" fill="currentColor"/><circle cx="12" cy="8" r="2.2" fill="currentColor"/><circle cx="18" cy="15" r="2.2" fill="currentColor"/>',
  soon: '<path d="M4 6h11M4 12h7M4 18h7M17.5 10v8M13.5 14h8"/>', last: '<path d="M4 6h15M4 12h15M4 18h6M16.5 15.5v5M14 18h5"/>', user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 19.5c.8-3.7 3.5-5.6 7.2-5.6s6.4 1.9 7.2 5.6"/>', box: '<path d="M4 8.5 12 4.5l8 4v8l-8 4-8-4ZM4 8.5l8 4 8-4M12 12.5v8"/>', vol: '<path d="M4 9.8v4.4h3.3L12 18V6L7.3 9.8ZM15 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.5 7.5 0 0 1 0 10.4"/>', tap: '<path d="M9 11V5.7a1.7 1.7 0 0 1 3.4 0V11l5 1.2c1.3.3 2 1.4 1.8 2.7l-.9 5.1H10L6.3 15a1.5 1.5 0 0 1 2.3-1.9Z"/>', undo: '<path d="M7 6.5 3.5 10 7 13.5M4 10h10a5 5 0 0 1 0 10h-3"/>',
};
export const ic = (k, c = '') => (F[k] ? `<svg class="f ${c}" viewBox="0 0 24 24" aria-hidden="true">${F[k]}</svg>` : `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`);
export const WIDE = matchMedia('(min-width: 900px)');
export const FINE = matchMedia('(hover: hover) and (pointer: fine)');

/** 秒 → 3:42・1:02:03。d＝小数の数（切り抜きの 0:18.4） */
export function mss(t, d = 0) {
  const k = 10 ** d;
  t = Math.max(0, Math.round((Number(t) || 0) * k) / k);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${s.toFixed(d).padStart(d ? 3 + d : 2, '0')}`;
}
/** 秒 → 「31分」「1時間2分」「45秒」 */
export function long(t) { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.round((t % 3600) / 60); return t < 60 ? `${t}秒` : h ? `${h}時間${m ? m + '分' : ''}` : `${m}分`; }
export const mb = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + 'GB' : n >= 1e8 ? Math.round(n / 1e6) + 'MB' : (n / 1e6).toFixed(1) + 'MB');
export const img = (s, c = '', big = false) => `<img class="art ${c}" src="${esc(M.art(s, big))}" alt="" loading="lazy" decoding="async">`;
const ERR = {
  noaudio: 'この動画には、音が入っていません。', drm: 'コピーガードのある動画です。取りこめません。', broken: 'ファイルが壊れているか、とちゅうまでしかありません。', empty: '空のファイルです。', decode: 'この端末では読めない音の形です。',
  big: 'ファイルが大きすぎて、この端末ではひらけません。', full: '端末の空きが足りません。いらない曲やアプリを消してから、もう一度ためしてください。', noenc: 'この端末では、フェードなどの作り直しができません（iPhone・iPad は iOS 26 から）。フェードを「なし」にすると、しまえます。', format: 'この形の音は、この端末では変えられません。', gone: '曲のファイルが、端末から消えています。', nozip: 'MagiMusic の控えのファイルではないようです。', encode: '作り直しのとちゅうで止まりました。もう一度ためしてください。',
};
export const why = (e) => { if (!ERR[e?.code]) console.warn('MagiMusic', e); return ERR[e?.code] || 'うまくいきませんでした。もう一度ためしてください。'; };
export const oops = (e) => { if (e?.code !== 'stop') M.toast(why(e), 4200); };

// ---- 重なり（再生中・切り抜き・板）と、ブラウザの「戻る」：何か重なっているあいだだけ、履歴を1つ足しておく。戻ると上の1枚を閉じる ----
const layers = [];
let extra = false;
const hold = () => { if (!extra) { extra = true; history.pushState({ mm: 1 }, ''); } };
/** ok＝閉じてよいか聞く（切り抜きのとちゅうなど）。false なら閉じない */
export function layer(close, ok) { const o = { close, ok }; layers.push(o); hold(); return o; }
export function shut(o) { const i = layers.indexOf(o); if (i >= 0) layers.splice(i, 1); }
export async function backTop() {
  const t = layers[layers.length - 1];
  if (!t) return false;
  if (t.ok && !(await t.ok())) return true;
  shut(t); t.close();
  return true;
}
let leaving = false;
addEventListener('popstate', async () => {
  extra = false;
  const t = layers[layers.length - 1];
  if (!t || leaving) { X.exit(); return; }
  if (t.ok) { hold(); await backTop(); return; }   // 閉じる前に聞くことがある
  shut(t); t.close();
  if (layers.length) hold();
});
export function exit() {
  layers.length = 0;
  if (!extra) { X.exit(); return; }
  leaving = true;
  history.back();   // 足した履歴をもどす → popstate → X.exit()
}

// ---- 板 ----
let sheets = 0;
export function sheet(title, html, { onClose, cls = '', ok } = {}) {
  const bd = document.createElement('div'), el = document.createElement('div');
  bd.className = 'sbd'; el.className = 'sh ' + cls;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="sh-h"><h2>${esc(title)}</h2><button type="button" class="rb" data-x aria-label="とじる">${ic('close')}</button></div><div class="sh-b scr">${html}</div>`;
  bd.style.zIndex = 60 + sheets * 2; el.style.zIndex = 61 + sheets * 2;
  sheets++;
  document.body.append(bd, el);
  void el.offsetWidth;
  bd.classList.add('on'); el.classList.add('on');
  let open = true;
  const gone = () => { if (!open) return; open = false; sheets--; bd.classList.remove('on'); el.classList.remove('on'); setTimeout(() => { bd.remove(); el.remove(); }, 270); onClose?.(); };
  const lay = layer(gone, ok);
  const s = { el, body: $('.sh-b', el), get open() { return open; }, close() { shut(lay); gone(); } };
  const ask = async () => { if (!ok || (await ok())) s.close(); };
  bd.addEventListener('click', ask);
  $('[data-x]', el).addEventListener('click', ask);
  return s;
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { if (pm) menuOff(); else backTop(); } });
/** 1つえらぶ板。items＝[{ t, s, i, on, v }] → えらんだ v（閉じたら undefined） */
export function pick(title, items, head = '') {
  return new Promise((r) => {
    let v;
    const s = sheet(title, `${head}<div class="ls">${items.map((x, n) => `<button type="button" data-n="${n}"${x.on ? ' aria-current="true"' : ''}>${x.i ? ic(x.i) : ''}<span>${esc(x.t)}${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>${x.on ? ic('check', 'ok') : ''}</button>`).join('')}</div>`, { onClose: () => r(v) });
    s.body.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { v = items[+b.dataset.n].v; s.close(); } });
  });
}

// ---- 小さなメニュー ----
let pm = null;
export const menuOff = () => { pm?.remove(); pm = null; };
export function menu(at, items, head = '') {
  menuOff();
  items = items.filter(Boolean);
  pm = document.createElement('div');
  pm.className = 'pm scr';
  pm.innerHTML = head + items.map((x, i) => `<button type="button" data-i="${i}" class="${x.bad ? 'bad' : ''}">${ic(x.i)}${esc(x.t)}</button>`).join('');
  document.body.appendChild(pm);
  const r = at.getBoundingClientRect(), w = pm.offsetWidth, h = pm.offsetHeight, v = $('#root').getBoundingClientRect(), cs = getComputedStyle(document.documentElement), st = parseFloat(cs.getPropertyValue('--x2-st')) || 0, sb = parseFloat(cs.getPropertyValue('--x2-sb')) || 0;
  pm.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.right - w > 10 && r.left > innerWidth / 3 ? r.right - w : r.left)) + 'px';
  pm.style.top = Math.max(v.top + st + 8, Math.min(v.bottom - sb - h - 10, r.bottom + h + 12 < v.bottom - sb ? r.bottom + 4 : r.top - h - 4)) + 'px';
  pm.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { menuOff(); items[+b.dataset.i].f(); } });
}
addEventListener('pointerdown', (e) => { if (pm && !pm.contains(e.target)) { menuOff(); eat = performance.now(); } }, true);
let eat = -1e9;
addEventListener('click', (e) => { if (performance.now() - eat < 500) { eat = -1e9; e.stopPropagation(); e.preventDefault(); } }, true);   // メニューの外を押したときは、閉じるだけ

/** 押しているあいだくり返す（−0.1・＋0.1 など） */
export function repeat(el, fn) {
  let t = 0;
  const stop = () => clearTimeout(t);
  el.addEventListener('pointerdown', () => { let ms = 380; const go = () => { fn(); ms = Math.max(50, ms * 0.72); t = setTimeout(go, ms); }; stop(); t = setTimeout(go, 420); });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(k, stop);
  el.addEventListener('click', fn);
}
/** つまみ（.gr）を引いて、行の並びをかえる。done(もとの番号, 新しい番号)。行は [data-row] */
export function sortable(box, done) {
  box.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.gr'), row = g?.closest('[data-row]');
    if (!row) return;
    e.preventDefault();
    const rows = $$('[data-row]', box), from = rows.indexOf(row), h = row.offsetHeight + (parseFloat(getComputedStyle(row).marginTop) || 0), y0 = e.clientY, sc = box.closest('.scr'), s0 = sc?.scrollTop || 0;
    let to = from, y = y0, raf = 0;
    g.setPointerCapture(e.pointerId);
    row.classList.add('drag');
    const put = () => {
      const d = y - y0 + (sc ? sc.scrollTop - s0 : 0);
      to = Math.max(0, Math.min(rows.length - 1, from + Math.round(d / h)));
      rows.forEach((r, i) => { r.style.transform = r === row ? `translateY(${d}px)` : i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : ''; });
    };
    const roll = () => { if (sc) { const b = sc.getBoundingClientRect(), v = y < b.top + 50 ? -7 : y > b.bottom - 50 ? 7 : 0; if (v) { sc.scrollTop += v; put(); } } raf = requestAnimationFrame(roll); };
    const mv = (ev) => { y = ev.clientY; put(); };
    const up = (ev) => { cancelAnimationFrame(raf); g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); row.classList.remove('drag'); rows.forEach((r) => { r.style.transform = ''; }); if (ev.type === 'pointerup' && to !== from) done(from, to); };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    raf = requestAnimationFrame(roll);
  });
  box.addEventListener('keydown', (e) => { const g = e.target.closest('.gr'); if (!g || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); const rows = $$('[data-row]', box), i = rows.indexOf(g.closest('[data-row]')), j = i + (e.key === 'ArrowUp' ? -1 : 1); if (j >= 0 && j < rows.length) { done(i, j); setTimeout(() => $$('[data-row] .gr', box)[j]?.focus(), 60); } });
}
export const sw = (on, a, t, s = '', i = '', more = '') => `<button type="button" role="switch" aria-checked="${!!on}" data-a="${a}" ${more}>${i ? ic(i) : ''}<span>${t}${s ? `<small>${s}</small>` : ''}</span><i class="sw"></i></button>`;
