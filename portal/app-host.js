// XEVARION II — アプリの窓（#/app/<id>）
// ・アプリは routes.js の APPS の path（src/apps/<フォルダ>/index.html）を iframe で開く。II の機能は window.X2（bridge.js）で使う
// ・下のタブは出さない（全画面）。開いているあいだ、html の地の色をアプリの色にする（iPhone の描けない下の帯も同じ色に）
// ・閉じたら iframe ごと捨てる → アプリの描画・音・タイマーが全部止まる（電池）
// ・読みこみのあいだは II のロード画面（C）。アプリが X2.ready() を呼んだら消す
// ★ 2026-11-28 公式サイト（routes.js の SITES）もこの窓で開く。サイトはミッション「アプリで1回あそぶ」に数えない
// ★ 2026-11-30 段階3「アプリで応援」：アプリが出たとき・遊び終えたとき（パーティーの結果・MagiLex で10問ごと・MagiDerby の払い戻し）に、
//   メインの子が上に小さくひとこと（2.5秒・portal/bond-ui.js の cheer）。遊び終えたときは、メインの子のなかよし度 ＋3（1日3回まで・core/bond.js）
import { APPS, SITES, ROUTES } from './routes.js';
import * as router from '../core/router.js';
import { showLoading } from '../ui/loading.js';
import { makeBridge } from './bridge.js';
import * as daily from '../core/daily.js';
import { noteInput } from '../core/power.js';
import * as store from '../core/store.js';
import * as bond from '../core/bond.js';

export async function mount(el, { params, go }) {
  const a = APPS.find((x) => x.id === params[0]) || SITES.find((x) => x.id === params[0]);
  if (!a || !a.path) { go('apps', { replace: true }); return null; }

  // もどる先：II の画面から開いたなら履歴をもどる（ブラウザの「戻る」と同じ）。直接開いたならホームへ
  const from = router.currentName();
  const exit = () => { if (ROUTES[from]?.tab) history.back(); else go('home', { replace: true }); };

  const de = document.documentElement;
  de.dataset.app = a.id;
  de.style.setProperty('--app-bg', a.bg || '#000');
  el.classList.add('ah');

  const fr = document.createElement('iframe');
  const L = showLoading({ delay: 200 });
  let shown = false;
  const cheer = (kind) => import('./bond-ui.js').then((m) => m.cheer(kind, a.id)).catch(() => {});
  const ready = () => {
    if (shown) return;
    shown = true;
    L.done();
    fr.classList.add('on');
    if (!a.site) setTimeout(() => { if (fr.isConnected) cheer('open'); }, 700);
  };
  // 遊び終えた（同じ終わりで何度も呼ばれても 20秒に1回＝MagiDerby は馬券ごとに払い戻す）
  let lastDone = 0;
  const done = () => {
    if (a.site || Date.now() - lastDone < 20000) return;
    lastDone = Date.now();
    bond.appPlayed();
    cheer('done');
  };
  // MagiLex：今日といた数が10問ごとに「遊び終えた」（記録 lex の days[今日]＝ミッションと同じ数え方）
  let offLex = null;
  if (a.id === 'lex') {
    const cnt = () => { const v = store.get('lex'); const d = v && typeof v === 'object' && v.days; return d ? Number(d[daily.dayKey()]) || 0 : 0; };
    let tens = Math.floor(cnt() / 10);
    offLex = store.on('lex', () => { const k = Math.floor(cnt() / 10); if (k > tens) { tens = k; done(); } });
  }
  // II の画面へ切りかえる（公式サイトの「XEVARION II のアプリ」などのリンク）。ホームやタブの画面・ほかのアプリへ
  const goTo = (route) => {
    const r = String(route || '').replace(/^#?\/?/, '');
    if (!r) { exit(); return; }
    go(r, { replace: true });
  };
  const bridge = makeBridge(a, { exit, ready, go: goTo, done });
  window.X2 = bridge.api;
  if (!a.site) daily.note('app');   // ミッション「アプリで1回あそぶ」（公式サイトは数えない）

  fr.className = 'ah-frame';
  fr.title = a.name;
  fr.setAttribute('allow', 'autoplay; fullscreen');
  fr.addEventListener('load', () => setTimeout(ready, 2500), { once: true }); // アプリが ready を呼べなくても出す
  // ★ 2026-11-29 アプリの中で押したのも「さわった」に数える（もどったときにホームのパートナーが止まったままにならないように・core/power.js）
  fr.addEventListener('load', () => {
    try { for (const t of ['pointerdown', 'keydown', 'wheel']) fr.contentWindow.addEventListener(t, noteInput, { passive: true, capture: true }); } catch { /* よその窓 */ }
  });
  fr.src = a.path;
  el.appendChild(fr);

  return () => {
    offLex?.();
    bridge.leave();
    if (window.X2 === bridge.api) delete window.X2;
    L.done();
    fr.remove();
    if (de.dataset.app === a.id) {
      delete de.dataset.app;
      de.style.removeProperty('--app-bg');
    }
  };
}
