// XEVARION II — 起動ロゴ（第3回で決定：A　NGX → ISHIDA Production → …）
// ★ 2026-11-24 第6回で変更：2社のあとの「軌道の輪が描かれてロゴになる」部分はやめた
// ★ 2026-12-02 夜 ご指定「NGX と ISHIDA Production のロゴを一度に上下に表示・光るのもやめた方が良い」：
//   2社を上下にならべて1回で出す（前は NGX → ISHIDA の順に1社ずつ・ロゴに光が走り、最後に白い光がひらいていた）。
//   光の演出はやめて、黒の上に静かに出て消える → タイトルも黒から絵が出る（title.js の .tt-white.dark＝つなぎ目が見えない）
// ★ 2026-12-10 ご指定「始めのタイトルのアニメーション動画をダウンロードに置いたので使用してください」：
//   2社のロゴのあとに、光の輪から XEVARION II のロゴが現れる動画（8秒・縦 720×1280）→ 動画は白にとけて終わる → タイトルは白から絵が出る
//   ・assets/title/opening-720.mp4（元は art/title/title-anim.mp4）
//   ・2社のロゴのあいだに丸ごと読む（fetch → blob：SW から Range なしで受け取れる・iPhone でも再生できる）。
//     ロゴが終わって 1.5 秒たっても読めていなければ、この回は出さない（遅い回線で待たせない。次からは保存したものですぐ出る）
//   ・タップでとばせる（ロゴのときはロゴだけ・動画のときは動画）。省電力・「演出を短く」・再生できない端末では出さない
//   ・動画は切らずにまん中へ。あいたところ（縦長は上下・横長は左右）は動画のはしの色をのばした地（小さなキャンバスに1コマずつ写す）
//   ★ 2026-12-14 ご指定「iPhone でのみ、企業ロゴの次の動画が一度押さないと表示されない → 自動で始まるように」：
//     iPhone（WebKit）は、再生を始めるまで動画を読まない（preload="auto" でも loadeddata が来ない）ことがあり、
//     前は loadeddata を待ってから play() していた → 待ちきれずに出さない／タップしてから動く、になっていた。
//     → すぐ play()（autoplay も付ける）・「playing」（絵が動き出した）を待つ（3秒まで。来なければ出さない＝黒のまま止まらない）。
//     見えない動画は止められることがあるので、幕（.op）は最初から見せて、上にかぶせた黒（.op-cv）を消して出す
//   ★ 2026-12-21 ご指定で動画を新しくした（前は art/old/2026-12-21）。新しい動画はロゴと「Powered by NGX」が出たまま終わる → 消える時間を少し長く
//   ★ 2026-12-21 ご指定「2つの動画は音ありで・音はもとの動画のものをそのまま」：もとの動画（絵も音もそのまま）を置いた。まず音つきで始める →
//     ブラウザが「押す前の音」を止めたとき（iPhone など）は音なしで始めて「タップで音が出ます」を出す（1回目のタップ＝音・そのあとのタップ＝とばす）。
//     右上のボタンで音を消せる（この端末に覚える：titleSnd）
//   ★ 2026-12-24 ご指摘「飛ばしたいとき押すと強制的に音が出ちゃう」：動画のどこを押しても、とばすだけ（音は出さない）。
//     音を出すのは右上のボタンだけ → 端末が音を止めて始まったときは、そのボタンが「音を出す」の形になる（下の「タップで音が出ます」はやめた）
// ・アプリを開いたときだけ（このページの読みこみで1回）。裏から戻ったときは出さない
// ・タップでとばせる。省電力・「演出を短く」では約半分の時間
import * as store from '../core/store.js';
import { anim, runner, preloadAll, short, SKIP, STOP } from '../ui/fx.js';

const SRC = {
  ngx: 'assets/brand/ngx-on-dark-480.webp',
  ishida: 'assets/brand/ishida-on-dark-480.webp',
  kawagani: 'assets/brand/kawagani-on-dark-480.webp',
  doga: 'assets/brand/studiodoga-on-dark-480.webp',
};
const OPENING = 'assets/title/opening-720.mp4';
store.define('titleSnd', { scope: 'device', sync: false, def: true });
const SND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"/><path class="w" d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
const WIDE = matchMedia('(min-aspect-ratio: 9/16)');   // fx.css の .op-v と同じ決まり（横に広い＝左右に地・縦に長い＝上下に地）
let played = false;
export const introPlayed = () => played;

/** 動画を丸ごと読む（とちゅうでやめられる） */
function loadOpening() {
  const ac = new AbortController();
  const p = fetch(OPENING, { signal: ac.signal })
    .then((r) => (r.ok ? r.blob() : null))
    .then((b) => (b && b.size > 1000 ? b : null))
    .catch(() => null);
  return { p, abort: () => ac.abort() };
}

/**
 * @param {{ light?: () => void }} o light … 動画を出したとき、最後に消える前に呼ぶ（タイトルの幕を白にする）
 * @returns {Promise<{ opening: boolean }>}
 */
export async function playIntro({ light } = {}) {
  played = true;
  const op = short() || document.hidden ? null : loadOpening();
  const el = document.createElement('div');
  el.className = 'fx-intro';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'NGX・ISHIDA Production・Kawagani・STUDIO DOGA');
  el.innerHTML = `<div class="cos">${Object.entries(SRC).map(([k, u]) => `<img class="co ${k}" src="${u}" alt="" decoding="async">`).join('')}</div>`;   // ★ 2026-12-21 ご指定：初代と同じく Kawagani と STUDIO DOGA も
  document.body.appendChild(el);
  const box = el.querySelector('.cos');
  const R = runner();
  let phase = 'logo', endOp = null, opAt = 0;
  el.addEventListener('click', () => {
    if (phase === 'logo') {
      R.skip();
      el.getAnimations?.({ subtree: true }).forEach((a) => a.cancel());
    } else if (phase === 'video' && performance.now() - opAt > 400) endOp?.();   // ロゴをとばした指で、動画まですぐとばさない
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
  // とばしたときも、最後は黒のまま（タイトルは黒から絵が出る・動画は黒からふわっと出る）
  box.style.opacity = '0';
  let opening = false;
  if (op) {
    phase = 'video';
    opening = await playOpening(el, op, (f) => { endOp = f; opAt = performance.now(); });
    phase = 'end';
  }
  if (opening) light?.();
  await anim(el, [{ opacity: 1 }, { opacity: 0 }], { d: opening ? 700 : 160 });
  el.remove();
  return { opening };
}

/** 動画を出す。出せなかったら false（黒のまま次へ） */
async function playOpening(el, op, setEnd) {
  const blob = await Promise.race([op.p, new Promise((r) => setTimeout(() => r(null), 1500))]);
  if (!blob || !el.isConnected || document.hidden) { op.abort(); return false; }
  const url = URL.createObjectURL(blob);
  const wrap = document.createElement('div');
  wrap.className = 'op';
  wrap.innerHTML = '<canvas class="op-bg" width="9" height="16" aria-hidden="true"></canvas><video class="op-v" playsinline webkit-playsinline disablepictureinpicture preload="auto"></video><i class="op-cv" aria-hidden="true"></i>'
    + `<button type="button" class="op-snd">${SND}<b>音を出す</b></button>`;
  const v = wrap.querySelector('video');
  v.playsInline = true;
  v.src = url;
  el.appendChild(wrap);
  const cv = wrap.querySelector('canvas');
  const g = cv.getContext('2d');
  let rv = 0, live = true;
  const finish = () => {
    live = false;
    if (v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(rv); else cancelAnimationFrame(rv);
    v.pause();
    URL.revokeObjectURL(url);
  };
  // ★ 2026-12-14 読みこみを待たずに再生を始めて、絵が動き出すのを待つ（iPhone は再生を始めるまで読まないことがある）
  const start = (mute) => new Promise((res) => {
    v.muted = v.defaultMuted = v.autoplay = mute;   // 音つきは自分で play()・音なしは autoplay も付ける
    let end = false;
    const fin = (ok) => { if (!end) { end = true; clearTimeout(to); res(ok); } };
    const to = setTimeout(() => fin(!v.paused && v.currentTime > 0), 3000);
    v.addEventListener('playing', () => fin(true), { once: true });
    v.addEventListener('error', () => fin(false), { once: true });
    let pr;
    try { pr = v.play(); } catch (e) { fin(false); }
    if (pr && pr.then) pr.then(() => { if (!v.paused && v.readyState >= 3) fin(true); }, () => fin(false));   // 自動再生できない（iPhone の低電力モードなど）→ 出さない
  });
  const sb = wrap.querySelector('.op-snd');
  const want = store.get('titleSnd') !== false;
  let started = want && await start(false), hush = false;
  if (!started && el.isConnected) { started = await start(true); hush = want; }
  const look = () => { sb.classList.toggle('off', v.muted); sb.classList.toggle('ask', hush); sb.setAttribute('aria-label', v.muted ? '音を出す' : '音を消す'); };
  /** 音を出す（始まってすぐなら、はじめから） */
  const unmute = () => { hush = false; v.muted = false; if (v.currentTime < 3) v.currentTime = 0; look(); };
  sb.addEventListener('click', (e) => { e.stopPropagation(); if (v.muted) unmute(); else { v.muted = true; look(); } store.set('titleSnd', !v.muted); });
  look();
  if (!started || !el.isConnected) {
    finish();
    wrap.remove();
    return false;
  }
  el.setAttribute('aria-label', 'XEVARION II');
  // 地＝動画のはしの色を 9×16 のキャンバスに写して広げる（ぼかしは CSS）
  const paint = () => {
    if (!live) return;
    if (v.videoWidth) {
      const w = v.videoWidth, h = v.videoHeight;
      try {
        if (!WIDE.matches) { g.drawImage(v, 0, 0, w, h * 0.06, 0, 0, 9, 8); g.drawImage(v, 0, h * 0.94, w, h * 0.06, 0, 8, 9, 8); } else {
        g.drawImage(v, 0, 0, w * 0.08, h, 0, 0, 4, 16);
        g.drawImage(v, w * 0.92, 0, w * 0.08, h, 5, 0, 4, 16);
        g.drawImage(v, w * 0.46, 0, w * 0.08, h, 4, 0, 1, 16);
        }
      } catch (e) { /* まだ絵がない */ }
    }
    rv = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
  };
  paint();
  const cv0 = wrap.querySelector('.op-cv');
  anim(cv0, [{ opacity: 1 }, { opacity: 0 }], { d: 380, ease: 'ease-out' }).then(() => { cv0.style.opacity = '0'; }, () => {});
  await new Promise((res) => {
    const to = setTimeout(res, ((v.duration || 8) + 5) * 1000);   // 念のため（ended が来ないとき）
    const done = () => { clearTimeout(to); res(); };
    v.addEventListener('ended', done, { once: true });
    setEnd(done);
  });
  finish();
  return true;
}
