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
import * as appdata from '../core/appdata.js';
import { BUILD, IS_DEV } from '../core/config.js';
import * as swc from '../core/swc.js';
import { esc } from '../ui/dom.js';
import * as level from '../core/level.js';
import * as chara from '../core/chara.js';
import { toast, holdToast } from '../ui/toast.js';

/** ★ 2026-12-01 段階5：アプリ（公式サイト）のファイルがこの端末に**全部**入っているか（Service Worker に聞く・★ 2026-12-09 前は入口のファイルだけを見ていた） */
const hasApp = (a) => swc.has(a.path.startsWith('apps/') ? 'app:' + a.path.split('/')[1] : 'sites').catch(() => false);
/** ★ 2026-12-01 段階5「通信できないときの画面」（第7回 Q3）：通信できず、アプリもまだダウンロードしていないとき。もどる／もう一度（つながったら自動で開く）
 *  手元の試験では localStorage の x2dev.offApp に何か入れると、この画面になる */
async function offline(el, a, exit, retry) {
  const { emptyHTML } = await import('./empty.js');
  el.classList.add('ah-off');
  const icon = `assets/apps/${a.id}-192.webp`;
  el.innerHTML = `<div class="ah-offb">
      <img class="x-appic" src="${icon}" alt="">
      <h2>${esc(a.name)}</h2>
      ${emptyHTML('off', 'まだ全部はこの端末に入っていないため、通信できないときは開けません。')}
      <p class="ah-offn">通信できるときに XEVARION II をひらいておくと、自動で全部ダウンロードします（進みぐあいは「メニュー → この端末の状態 → 更新とダウンロード」）。つながったら自動で開きます。</p>
      <div class="ah-offa"><button type="button" class="x-btn secondary" data-x="back">もどる</button><button type="button" class="x-btn primary" data-x="retry">もう一度</button></div>
    </div>`;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-x]');
    if (b) (b.dataset.x === 'back' ? exit : retry)();
  });
  addEventListener('online', retry);
  return () => removeEventListener('online', retry);
}

export async function mount(el, { params, go }) {
  const a = APPS.find((x) => x.id === params[0]) || SITES.find((x) => x.id === params[0]);
  if (!a || !a.path) { go('apps', { replace: true }); return null; }

  // もどる先：II の画面から開いたなら履歴をもどる（ブラウザの「戻る」と同じ）。直接開いたならホームへ
  const from = router.currentName();
  // ★ 2026-12-25 ほかのアプリのプレーヤーから MagiMusic をひらいたとき（#/app/music/now/<アプリ>）は、そのアプリに帰る
  const hop = a.id === 'music' && from === 'app' ? [...APPS, ...SITES].find((x) => x.id === params[2]) : null;
  const exit = () => { if (hop || ROUTES[from]?.tab) history.back(); else go('home', { replace: true }); };
  let devOff = false;
  try { devOff = IS_DEV && !!localStorage.getItem('x2dev.offApp'); } catch {}
  if (devOff || (navigator.onLine === false && BUILD !== 'dev' && !(await hasApp(a)))) {
    return offline(el, a, exit, () => go('app/' + a.id, { replace: true }));
  }

  const de = document.documentElement;
  de.dataset.app = a.id;
  de.style.setProperty('--app-bg', a.bg || '#000');
  el.classList.add('ah');

  const fr = document.createElement('iframe');
  const L = showLoading({ delay: 200 });
  let shown = false;
  // ★ 2026-12-18 ご報告「キャラがしゃべる表示が中途半端なタイミングで出る」：MagiLex は10問ごとに「遊び終えた」＝問題のとちゅうに出ていた。
  //   アプリが X2.busy(true) のあいだ（問題をといているところ）は、ひとことも知らせもためて、終わったところで出す
  let busy = false, later = null;
  const setBusy = (on) => {
    if (on === busy) return;
    busy = on;
    holdToast(on);
    if (!on && later) { const k = later; later = null; setTimeout(() => { if (fr.isConnected && !busy) cheer(k); }, 900); }
  };
  const cheer = (kind) => {
    if (busy) { if (kind === 'done') later = kind; return; }
    import('./bond-ui.js').then((m) => m.cheer(kind, a.id)).catch(() => {});
  };
  const ready = () => {
    if (shown) return;
    shown = true;
    L.done();
    fr.classList.add('on');
    if (!a.site && !a.tool) setTimeout(() => { if (fr.isConnected) cheer('open'); }, 700);
  };
  // 遊び終えた（同じ終わりで何度も呼ばれても 20秒に1回＝MagiDerby は馬券ごとに払い戻す）
  let lastDone = 0;
  const done = () => {
    if (a.site || Date.now() - lastDone < 20000) return;
    lastDone = Date.now();
    bond.appPlayed();
    cheer('done');
    // ★ 2026-12-15 イベントのコイン（アプリで遊ぶ・1日の上限まで）
    // ★ 2026-12-18 レベルアップクリスタルとメインの子の経験値（1日の上限まで）。知らせは1つにまとめる
    const L = level.played(), say = [];
    if (L?.lvup) say.push(`クリスタル +${L.lvup}`);
    if (L?.skup) say.push(`書 +${L.skup}`);
    if (L?.exp) say.push(L.to > L.from ? `${chara.byId(L.id).name} Lv.${L.to} に！` : `${chara.byId(L.id).name} EXP +${L.exp}`);
    import('../core/event.js').then((ev) => { const n = ev.appPlayed(); if (n) say.push(`${ev.active()?.coin || 'コイン'} +${n}`); }).catch(() => {}).then(() => { if (say.length) toast(say.join('・'), 3200); });
    halfStamp();
  };
  // ★ 2026-12-17 ハーフアニバーサリーのスタンプラリー：遊び終えた・または1分あそんだら、そのアプリのスタンプ（期間中・はじめてだけ）
  const halfStamp = () => {
    if (a.site) return;
    import('../core/event.js').then((ev) => { if (ev.stamp(a.id)) toast(`HALF ANNIVERSARY スタンプ GET！（${ev.stampCount()} / ${ev.HALF.apps.length}）`); }).catch(() => {});
  };
  const halfT = a.site || a.tool ? 0 : setTimeout(halfStamp, 60000);
  // MagiLex：今日といた数が10問ごとに「遊び終えた」（記録 lex・lexPhy・lexEng・lexJpn の days[今日] の合計＝ミッションと同じ数え方）
  let offLex = null;
  if (a.id === 'lex') {
    const cnt = () => appdata.lexDay(daily.dayKey());
    let tens = Math.floor(cnt() / 10);
    const offs = appdata.LEX_KEYS.map((k) => store.on(k, () => { const n = Math.floor(cnt() / 10); if (n > tens) { tens = n; done(); } }));
    offLex = () => offs.forEach((f) => f());
  }
  // II の画面へ切りかえる（公式サイトの「XEVARION II のアプリ」などのリンク）。ホームやタブの画面・ほかのアプリへ
  const goTo = (route) => {
    const r = String(route || '').replace(/^#?\/?/, '');
    if (!r) { exit(); return; }
    go(r, { replace: true });
  };
  // ★ 2026-12-24 MagiLink（tool＝遊ぶアプリではない）：ミッション・スタンプ・応援には数えない。#/app/link/<uid>・#/app/link/add/<ID> で、その場所をひらく
  const link = a.id === 'link' ? (await import('./link-api.js')).make(params.slice(1)) : null;
  // ★ 2026-12-24 MagiMusic：鳴らすところは親の窓（src/apps/music/lib/）に置く＝アプリの窓を閉じても鳴りつづける。はじめてひらいたときにだけ読む
  const music = a.id === 'music' ? await (await import('../apps/music/lib/api.js')).make(hop ? ['now', hop.name, hop.id] : params.slice(1, 2)) : null;
  const bridge = makeBridge(a, { exit, ready, go: goTo, done, busy: setBusy, link: link || music, param: params.slice(1) });
  window.X2 = bridge.api;
  if (!a.site && !a.tool) daily.note('app');   // ミッション「アプリで1回あそぶ」（公式サイトは数えない）
  if (!a.site) store.flag('mflag', 'ap:' + a.id);   // ★ 2026-12-26 実績「アプリめぐり」（はじめてひらいたときだけ書く）

  fr.className = 'ah-frame';
  fr.title = a.name;
  fr.setAttribute('allow', 'autoplay; fullscreen' + (a.tool ? '; camera; clipboard-write; web-share' : ''));
  fr.addEventListener('load', () => setTimeout(ready, 2500), { once: true }); // アプリが ready を呼べなくても出す
  // ★ 2026-11-29 アプリの中で押したのも「さわった」に数える（もどったときにホームのパートナーが止まったままにならないように・core/power.js）
  fr.addEventListener('load', () => {
    try { for (const t of ['pointerdown', 'keydown', 'wheel']) fr.contentWindow.addEventListener(t, noteInput, { passive: true, capture: true }); } catch { /* よその窓 */ }
  });
  fr.src = a.path;
  el.appendChild(fr);

  return () => {
    clearTimeout(halfT);
    offLex?.();
    later = null;
    setBusy(false);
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
