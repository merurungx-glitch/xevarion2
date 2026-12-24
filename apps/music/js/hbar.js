// MagiMusic — 横に流れる列（.chips）の下に出る、横のスライドバー（★ 2026-12-25 ご要望）
// ・列が画面に収まらないときだけ出る。指でもマウスでも引ける（iPhone は標準の棒を出せないので、自前で描く）
// ・列は画面のあちこちで作り直されるので、増えたのを見つけて、すぐ下に付ける
const all = new Map();   // 列 → 棒

function fit(c, b) {
  const over = c.scrollWidth - c.clientWidth;
  b.classList.toggle('no', over < 3);
  const w = b.clientWidth;   // 出してから測る
  if (over < 3 || !w) return;
  const p = Math.max(0.16, c.clientWidth / c.scrollWidth);
  b.style.setProperty('--w', (p * 100).toFixed(2) + '%');
  b.style.setProperty('--x', (Math.max(0, Math.min(1, c.scrollLeft / over)) * w * (1 - p)).toFixed(1) + 'px');
}
function make(c) {
  const b = document.createElement('div');
  b.className = 'hbar no';
  b.setAttribute('aria-hidden', 'true');   // 中のボタンは、キーボードでも順に選べる
  b.innerHTML = '<i></i>';
  let id = null, x0 = 0, s0 = 0;
  const go = (e) => { const t = b.firstChild.offsetWidth; c.scrollLeft = s0 + ((e.clientX - x0) / Math.max(1, b.clientWidth - t)) * (c.scrollWidth - c.clientWidth); };
  b.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    const r = b.firstChild.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right) { x0 = r.left + r.width / 2; s0 = c.scrollLeft; go(e); }   // 棒のないところを押したら、そこまで動かす
    id = e.pointerId; x0 = e.clientX; s0 = c.scrollLeft;
    b.setPointerCapture(id);
    b.classList.add('on');
  });
  b.addEventListener('pointermove', (e) => { if (e.pointerId === id) go(e); });
  const up = (e) => { if (e.pointerId === id) { id = null; b.classList.remove('on'); } };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  return b;
}
let t = 0;
function look() {
  cancelAnimationFrame(t);
  t = 0;
  for (const [c, b] of all) if (!c.isConnected) { all.delete(c); b.remove(); }
  for (const c of document.querySelectorAll('.chips')) {
    let b = all.get(c);
    if (!b) all.set(c, (b = make(c)));
    if (c.nextSibling !== b) c.after(b);
    fit(c, b);
  }
}
const soon = () => { t ||= requestAnimationFrame(look); };
new MutationObserver((l) => { if (l.some((m) => m.target.closest?.('.chips') || [...m.addedNodes].some((n) => n.querySelector && (n.matches('.chips') || n.querySelector('.chips'))))) look(); }).observe(document.getElementById('root'), { childList: true, subtree: true });
document.addEventListener('scroll', (e) => { const b = all.get(e.target); if (b) fit(e.target, b); }, { capture: true, passive: true });
addEventListener('resize', soon);
document.fonts?.ready.then(soon);
soon();
