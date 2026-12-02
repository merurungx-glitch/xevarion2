// XEVARION II — 起動ロゴ（第3回で決定：A　NGX → ISHIDA Production → …）
// ★ 2026-11-24 第6回で変更：2社のあとの「軌道の輪が描かれてロゴになる」部分はやめた
// ★ 2026-12-02 夜 ご指定「NGX と ISHIDA Production のロゴを一度に上下に表示・光るのもやめた方が良い」：
//   2社を上下にならべて1回で出す（前は NGX → ISHIDA の順に1社ずつ・ロゴに光が走り、最後に白い光がひらいていた）。
//   光の演出はやめて、黒の上に静かに出て消える → タイトルも黒から絵が出る（title.js の .tt-white.dark＝つなぎ目が見えない）
// ・アプリを開いたときだけ（このページの読みこみで1回）。裏から戻ったときは出さない
// ・タップでとばせる。省電力・「演出を短く」では約半分の時間
import { anim, runner, preloadAll, short, SKIP, STOP } from '../ui/fx.js';

const SRC = {
  ngx: 'assets/brand/ngx-on-dark-480.webp',
  ishida: 'assets/brand/ishida-on-dark-480.webp',
};
let played = false;
export const introPlayed = () => played;

export async function playIntro() {
  played = true;
  const el = document.createElement('div');
  el.className = 'fx-intro';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'NGX × ISHIDA Production');
  el.innerHTML = `<div class="cos"><img class="co ngx" src="${SRC.ngx}" alt="" decoding="async"><img class="co ishida" src="${SRC.ishida}" alt="" decoding="async"></div>`;
  document.body.appendChild(el);
  const box = el.querySelector('.cos');
  const R = runner();
  el.addEventListener('click', () => {
    R.skip();
    el.getAnimations?.({ subtree: true }).forEach((a) => a.cancel());
  });
  const k = short() ? 0.45 : 1;
  await preloadAll(Object.values(SRC), 1200);
  try {
    await R.wait(200 * k);
    anim(box, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { d: 520 * k });   // ふわっと出る（光は付けない）
    await R.wait(1700 * k);
    await anim(box, [{ opacity: 1 }, { opacity: 0 }], { d: 360 * k });
  } catch (e) {
    if (e !== SKIP && e !== STOP) console.error(e);
  }
  // とばしたときも、最後は黒のまま消える（タイトルは黒から絵が出る）
  box.style.opacity = '0';
  await anim(el, [{ opacity: 1 }, { opacity: 0 }], { d: 160 });
  el.remove();
}
