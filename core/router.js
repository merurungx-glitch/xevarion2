// XEVARION II — 画面の切りかえ（#/home のようなハッシュ）
// 画面は開くときにだけ読み込む（import）。各画面は mount(要素, ctx) を持ち、片づけの関数を返す。
let routes = {};
let guard = null;
let onShow = null;
let loadingFn = null;
let motionFn = null;   // ★ 2026-12-01 段階5：画面の切りかわりの向き（boot.js）
let cur = null;
let seq = 0;
let pending = '';

/** タイトルを通る前に開こうとした画面（タップしたあとにそこへ行く） */
export const setPending = (p) => { pending = p; };
export function takePending() {
  const p = pending;
  pending = '';
  return p;
}

export function configure(o) {
  routes = o.routes;
  guard = o.guard || null;
  onShow = o.onShow || null;
  loadingFn = o.loading || null; // 画面の読みこみが長いときのロード画面
  motionFn = o.motion || null;   // (前の画面, 前の params, 次の画面, 次の params) → 'fwd'|'back'|'right'|'left'|'fade'|''
}

export function parse() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  return { name: p[0] || '', params: p.slice(1) };
}
export const currentName = () => (cur ? cur.name : '');

/** 画面へ行く（'home'・'chara/yuzuha' など） */
export function go(path, { replace = false } = {}) {
  const h = '#/' + String(path).replace(/^#?\/?/, '');
  if (location.hash === h) render();
  else if (replace) { history.replaceState(null, '', h); render(); }
  else location.hash = h;
}

async function render() {
  const my = ++seq;
  let { name, params } = parse();
  if (!routes[name]) name = 'title';
  const redirect = guard ? guard(name, params) : null;
  if (redirect && redirect !== name) {
    history.replaceState(null, '', '#/' + redirect);
    name = redirect;
    params = [];
  }
  const R = routes[name];
  let mod;
  const L = loadingFn ? loadingFn() : null;
  try { mod = await R.load(); } catch (e) { console.error('画面を読めませんでした', name, e); return; } finally { L?.done(); }
  if (my !== seq) return;

  const screen = document.getElementById('screen');
  const el = document.createElement('section');
  el.className = 'x-page';
  el.dataset.screen = name;
  const dir = cur && motionFn ? motionFn(cur.name, cur.params || [], name, params) || '' : '';
  if (dir) el.dataset.in = dir;
  screen.appendChild(el);
  if (onShow) onShow(name, R);

  let cleanup = null;
  try { cleanup = await mod.mount(el, { params, go }); } catch (e) { console.error('画面を開けませんでした', name, e); }
  if (my !== seq) { try { cleanup?.(); } catch {} el.remove(); return; }

  const old = cur;
  cur = { name, params, el, cleanup };
  if (old) {
    try { old.cleanup?.(); } catch (e) { console.error(e); }
    // ★ 2026-12-01 段階5：前の画面はすぐ消さず、うすくなって消える（新しい画面が上からすべりこむ）。省電力・動きを減らすでは、すぐ消す
    const ds = document.documentElement.dataset;
    if (dir && ds.power !== 'saver' && ds.motion !== 'reduced') {
      old.el.dataset.out = dir;
      old.el.classList.add('x-leave');
      old.el.inert = true;
      setTimeout(() => old.el.remove(), 240);
    } else old.el.remove();
  }
}

export function start() {
  addEventListener('hashchange', render);
  render();
}
