// XEVARION II — 手ごたえと待ち時間（★ 2026-12-01 段階5・第7回 Q2・Q3）。起動で1回だけ（boot.js）
// ・光の輪：ボタンや札を押した所に、白い光の輪がひろがって消える（相談の見本と同じ）。省電力・動きを減らすでは出さない
// ・読みこみ中の灰色の仮の板（.x-sk）：絵が届いたら .x-ld を付けて、ゆらめきを止める
// ・通信できない／もどった：上に小さな札（数秒で消える）。記録はこの端末に残り、つながったら送る（core/sync.js）
const RING = '.x-btn, .x-pill, .x-seg button, .x-tab, .p-me, .hm-app, .hm-set, .hm-sub, .hm-lob, .hm-bb, .hm-med button, .ap-row, .mn-me, .pf-tl, .gc-pull, .gc-tab, .gc-fc, .gc-pn, .ch-card, .cc, .ch-on, .ch-slot, .ls-f, .dn-it';
const calm = () => {
  const d = document.documentElement.dataset;
  return d.power === 'saver' || d.motion === 'reduced';
};

addEventListener('pointerdown', (e) => {
  if (e.button > 0 || calm()) return;
  const b = e.target instanceof Element && e.target.closest(RING);
  if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
  const r = document.createElement('i');
  r.className = 'x-ring';
  r.style.left = e.clientX + 'px';
  r.style.top = e.clientY + 'px';
  document.body.appendChild(r);
  setTimeout(() => r.remove(), 620);
}, { passive: true, capture: true });

const done = (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('x-sk')) t.classList.add('x-ld'); };
addEventListener('load', done, true);
addEventListener('error', done, true);

let pill = null;
let hideT = 0;
function show(on) {
  if (!pill) {
    pill = document.createElement('div');
    pill.className = 'x-off hide';
    pill.setAttribute('role', 'status');
    pill.innerHTML = '<i></i><span></span>';
    document.body.appendChild(pill);
  }
  pill.classList.toggle('on', on);
  pill.querySelector('span').textContent = on ? '通信がもどりました' : '通信できません（つながったら記録を送ります）';
  requestAnimationFrame(() => pill.classList.remove('hide'));
  clearTimeout(hideT);
  hideT = setTimeout(() => pill.classList.add('hide'), on ? 2400 : 5200);
}
addEventListener('offline', () => show(false));
addEventListener('online', () => show(true));
if (navigator.onLine === false) setTimeout(() => show(false), 1500);
