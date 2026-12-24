// XEVARION II — タイトル（2026-11-24 第6回で決定：T1 ひかりの中から）
// ・いただいた絵（art/title/title-miduki.webp・ロゴ入り）をそのまま使う。ロゴは絵の中にあるので、ロゴを別に動かさない
//   （前の「輪がロゴになる」動きは、描く輪とロゴの絵の形が合っておらずズレて見えた）
// ・iPhone など縦長：絵を横いっぱいより少し大きく（白い飾り枠もロゴも切れない）・時計の下から・絵の下のはしは地へぼかして TAP TO START を重ねる（★ 2026-12-09 d）
//   iPad 縦：絵をまん中に・左右は同じ絵をぼかしたもの／PC・iPad 横：絵をまん中に大きく・左右はぼかした絵・TAP は右下
//   （ぼかしは tools/build_assets.py で先に絵にしてある＝画面で計算しない）
// ・演出：白い光から（★ 2026-12-02 夜：起動ロゴのあとは黒から・★ 2026-12-10 タイトル動画のあとは白から）絵がふわっと出て少しだけ引く → 絵の全体に光が1回走る（★ 2026-12-02 夜：前はロゴだけ）→ 花びらが少し舞う（約2.5秒）。タップでとばせる
//   省電力・「演出を短く」では短い版（ふわっと出るだけ）
import { t, addWords } from '../core/i18n.js';
import { VERSION } from '../core/config.js';
import * as account from '../core/account.js';
import * as router from '../core/router.js';
import * as viewport from '../core/viewport.js';
import { firstTenDone } from '../core/gacha.js';
import * as install from '../core/install.js';
import { short } from '../ui/fx.js';
import { ico } from '../ui/icons.js';
import { showLoading } from '../ui/loading.js';
import { playIntro, introPlayed } from './intro.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'title.tap': 'TAP TO START',
  'title.credit': 'NGX × ISHIDA PRODUCTION',
  'title.loading': '準備しています…',
  'ia.pill': 'アプリとして入れる',
});

// ★ 2026-12-24 ご指定「サーバーの名前を表記・今後ひろげていくため」（はじめ JAPAN1 → ご指定で JP-01）。★ ほかのサーバーがまだ無いことは、画面にもお知らせにも書かない（ご指定）
const SERVER = 'JP-01';
const PIC = 'assets/title/miduki-940.webp';
const RATIO = 1672 / 940;   // 絵の 縦 ÷ 横
const PETALS = [[12, 0], [30, 1.4], [52, 2.6], [70, 0.7], [88, 3.6], [42, 4.6], [62, 5.6]];

export async function mount(el, { go }) {
  el.classList.add('tt');
  el.innerHTML = `
    <div class="tt-bg"></div>
    <div class="tt-card"><img class="tt-pic" src="${PIC}" alt="XEVARION II" decoding="async"><i class="tt-shine"></i></div>
    <div class="tt-pts x-fx" aria-hidden="true">${PETALS.map(([x, d]) => `<i style="left:${x}%;animation-delay:${d}s"></i>`).join('')}</div>
    <div class="tt-scrim" aria-hidden="true"></div>
    <div class="tt-foot">
      <div class="tt-wait"><div class="x-spin"></div>${t('title.loading')}</div>
      <div class="tt-tap" hidden>${t('title.tap')}</div>
      <div class="tt-cred"><div class="tt-sv" aria-label="サーバー ${SERVER}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c5 5.4 5 11.8 0 17.2c-5-5.4-5-11.8 0-17.2"/></svg>SERVER<b>${SERVER}</b></div>${t('title.credit')}<span>VER ${VERSION}</span></div>
    </div>
    ${install.standalone() ? '' : `<button type="button" class="tt-inst">${ico('install')}<span>${t('ia.pill')}</span></button>`}
    <div class="tt-white"></div>`;
  // ★ 2026-11-28 ご指定「アプリダウンロードができることを表示」：ブラウザで開いているときだけ右上に札（押すと入れ方の板・タイトルの「はじめる」にはしない）
  el.querySelector('.tt-inst')?.addEventListener('click', (e) => {
    e.stopPropagation();
    import('./install.js').then((m) => m.openInstall());
  });

  const card = el.querySelector('.tt-card');
  const pic = el.querySelector('.tt-pic');
  const wait = el.querySelector('.tt-wait');
  const tap = el.querySelector('.tt-tap');
  let alive = true;
  let busy = false;

  /** 絵の大きさと置き場所：縦長＝横いっぱい（下に帯を残す）／横長＝高さいっぱいでまん中 */
  function layout() {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    const ins = viewport.insets();
    const st = ins.t || 0, sb = ins.b || 0;
    const wide = W / H > 0.8;
    let w, h, top;
    if (!wide) {
      // ★ 2026-12-09 ご回答（相談ボード 第9回「d 下をなじませる」）：前は絵を横いっぱい・下に TAP の帯（84px）を空けていた＝絵が上に寄って見えた。
      //   → 少し大きく（横の 1.06 倍まで・白い枠とロゴは切れない）時計の下から置き、絵の下のはしを地へぼかす（fx.css の .tt.fade）
      w = Math.min(W * 1.06, (H - st) / RATIO);
      h = w * RATIO;
      top = st;
    } else {
      const pad = Math.max(16, Math.round(H * 0.035));
      h = H - st - sb - pad * 2;
      w = h / RATIO;
      top = st + pad;
    }
    el.classList.toggle('wide', wide);
    el.classList.toggle('fade', !wide);
    // ★ 2026-11-28（11-24 に見つけた分）：横長でもせまい窓（幅 800px ほど）では、右の空きに TAP TO START が入りきらず絵にかかっていた → 下のまん中へ
    el.classList.toggle('narrow', wide && (W - w) / 2 < 300);
    card.style.cssText = `width:${Math.round(w)}px;height:${Math.round(h)}px;top:${Math.round(top)}px;left:${Math.round((W - w) / 2)}px`;
  }
  layout();
  const offVp = viewport.onChange(layout);
  addEventListener('resize', layout);

  // アプリを開いたときだけ、先に起動ロゴ（★ 2026-12-02 夜：NGX と ISHIDA Production を上下に1回で・光はなし → この画面は黒から絵へ）
  if (!introPlayed()) {
    const white = el.querySelector('.tt-white');
    white.classList.add('dark');
    // ★ 2026-12-10 2社のロゴのあとにタイトル動画（白にとけて終わる）を出せたときは、白から絵が出る（幕を白にもどす）
    await playIntro({ light: () => white.classList.remove('dark') });
  }
  if (!alive) return;
  // 絵が読めてから始める（白から出るので、途中で絵が抜けて見えないように）。遅いときも 1.5 秒で始める
  await Promise.race([pic.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  if (!alive) return;
  el.classList.add(short() ? 'go-short' : 'go');
  const t0 = performance.now();

  account.whenReady().then(() => {
    if (!alive) return;
    wait.hidden = true;
    // TAP TO START は絵が出きったころ（1.9秒）に出す。準備がそれより遅ければ、すぐ出す
    tap.style.setProperty('--td', Math.max(0, 1.9 - (performance.now() - t0) / 1000).toFixed(2) + 's');
    tap.hidden = false;
    if (!window.__x2ready) window.__x2ready = performance.now(); // 起動の読み込み量をはかる区切り
  });

  el.addEventListener('click', async () => {
    if (!account.isReady() || busy) return;
    busy = true;
    if (!account.current()) { go('auth'); return; }
    const L = showLoading();
    await account.whenSynced();
    L.done();
    if (!alive) return;
    go(firstTenDone() ? router.takePending() || 'home' : 'first');
  });

  return () => {
    alive = false;
    offVp();
    removeEventListener('resize', layout);
  };
}
