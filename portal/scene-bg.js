// XEVARION II — ホームとロビーの景色（★ 2026-12-28 いただいた絵：夜明け前・日の出・昼・夕方・夜 × ふだん・お正月 × 縦・横＝20枚）
// ・時間帯（端末の時計）：夜明け前 4〜5時・日の出 6〜7時・昼 8〜15時・夕方 16〜18時・夜 19〜3時。絵はいただいたまま（色を重ねない）
//   設定の「いつも昼の明るさにする」（core/prefs.js）がオンなら、いつも昼
// ・お正月の景色：毎年 1/1 0:00〜1/15（日本の時刻）
// ・時間ごとの絵は、形のずれが1〜2px → 重ねて、なめらかに入れかえる
import * as prefs from '../core/prefs.js';
import { serverNow } from '../core/clock.js';

const DAY = { false: 'assets/lobby/terrace-940.webp', true: 'assets/lobby/terrace-wide-1672.webp' };

export function timeOf() {
  if (prefs.homeDay()) return 'day';
  const h = new Date(serverNow()).getHours();
  return h < 4 || h >= 19 ? 'night' : h < 6 ? 'dawn' : h < 8 ? 'sunrise' : h < 16 ? 'day' : 'eve';
}
export function isNewYear(t = serverNow()) {
  const d = new Date(t + 9 * 3600e3);
  return d.getUTCMonth() === 0 && d.getUTCDate() <= 15;
}
/** 景色の絵。wide＝横長 */
export function picOf(time, ny, wide) {
  return !ny && time === 'day' ? DAY[!!wide] : `assets/lobby/${ny ? 'newyear' : 'terrace'}-${time}-${wide ? 'wide-1672' : '940'}.webp`;
}
/** いまの景色 { time, ny, src } */
export function sceneNow(wide) {
  const time = timeOf(), ny = isNewYear();
  return { time, ny, src: picOf(time, ny, wide) };
}
/** 梅の花びらの色（お正月。portal/drift.js の colors） */
export const UME = [['#ffffff', '#ffe1e8'], ['#ff93a4', '#d9334c'], ['#fff3f6', '#ffbccb']];

/** box の中の絵を src に。はじめの1枚はすぐ、2枚目からは重ねて入れかえる。読めないときは、ふだんの昼の絵 */
export function swapPic(box, src, wide) {
  if (box.dataset.pic === src) return;
  box.dataset.pic = src;
  const old = [...box.querySelectorAll('img')];
  const im = old.length === 1 && !old[0].getAttribute('src') ? old[0] : new Image();
  im.alt = '';
  im.decoding = 'async';
  im.onerror = () => { im.onerror = null; im.src = DAY[!!wide]; };
  im.src = src;
  if (im === old[0]) return;
  im.style.opacity = '0';
  im.decode().catch(() => {}).then(() => {
    if (box.dataset.pic !== src || !box.isConnected) return;
    old.at(-1).after(im);
    const a = im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1400, easing: 'ease-in-out' });
    im.style.opacity = '';
    a.finished.catch(() => {}).then(() => old.forEach((x) => x.remove()));
  });
}
