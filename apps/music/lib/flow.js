// MagiMusic — 入りきらない長い曲名を、ゆっくり横に流す（★ 2026-12-25 ご要望）。親の窓（帯・右下のプレーヤー）と MagiMusic の画面の両方で使う
// ・少し止まってから、つなぎ目なしで1周する。収まる名前は動かさない。省電力と「動きをへらす」のときは、いままでどおり「…」
const GAP = 44, WAIT = 2200, SPEED = 30;   // すきま（px）・止まっている長さ（ミリ秒）・速さ（1秒に何px）

/** e＝1行で「…」になる要素（中は字だけ） */
export function flow(e) {
  if (!e) return;
  const text = e.textContent;
  let an = null, was = -1;
  const fit = () => {
    const w = e.clientWidth;
    if (w === was) return;
    was = w;
    an?.cancel(); an = null;
    if (e.firstElementChild) e.textContent = text;
    e.style.textOverflow = e.style.maskImage = e.style.webkitMaskImage = '';
    if (!w || e.scrollWidth - w < 3 || document.documentElement.dataset.power === 'saver' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('span'), one = document.createElement('span'), two = document.createElement('span');
    box.style.cssText = 'display:inline-block;flex:none;vertical-align:top;white-space:nowrap;will-change:transform';
    one.textContent = two.textContent = text;
    two.style.marginLeft = GAP + 'px';
    two.setAttribute('aria-hidden', 'true');
    box.append(one, two);
    e.replaceChildren(box);
    e.style.textOverflow = 'clip';
    e.style.maskImage = e.style.webkitMaskImage = 'linear-gradient(90deg, #000 calc(100% - 18px), transparent)';
    const d = two.getBoundingClientRect().left - one.getBoundingClientRect().left, ms = WAIT + (d / SPEED) * 1000;
    an = box.animate([{ transform: 'none' }, { transform: 'none', offset: WAIT / ms }, { transform: `translateX(${-d}px)` }], { duration: ms, iterations: Infinity });
  };
  new ResizeObserver(fit).observe(e);
}
