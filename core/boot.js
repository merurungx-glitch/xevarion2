// XEVARION II — 起動
// 順番：見た目の準備 → 動作モード → 画面の枠 → 画面の切りかえ開始 → アカウント（裏で準備）
import { IS_DEV } from './config.js';
import * as store from './store.js';
import * as power from './power.js';
import * as viewport from './viewport.js';
import * as account from './account.js';
import * as router from './router.js';
import { firstTenDone } from './gacha.js';
import { t } from './i18n.js';
import { installIconDefs } from '../ui/icons.js';
import { showLoading } from '../ui/loading.js';
import * as party from './party.js';
import './appdata.js'; // アプリの同期する記録（MagiLex・MagiDerby）のキーを、同期の最初の読みこみより前に登録する
import './daily.js';   // ログボ・ミッション・今日のチケットのキーも同じく（appdata のあと：ミッションが MagiLex の記録を読む）
import './news.js';    // お知らせの読んだ印（newsSeen）も同じく
import './devnotes.js'; // デベロッパーノートの読んだ印（dnSeen）も同じく
import './veteran.js'; // はじまり特典の記録（vet＝プロフィールの「初代」の印）も同じく
import './mail.js';    // メール・コードの受け取った印（mailgot・codegot）も同じく
import './bond-keys.js'; // ★ 2026-11-30 段階3：なかよし度・誕生日（bond・bondDay・bondGot・bday）も同じく（決まりとセリフの bond.js はホームなどを開いたときに読む）
import './achieve-keys.js'; // ★ 2026-12-01 段階4：称号と実績（achGot・myTitle・recMax・recN）も同じく（実績の表の achieve.js はメニューなどを開いたときに読む）
import './level.js';       // ★ 2026-12-18 キャラのレベル（chExp・lvDay）も同じく
import './event.js';       // ★ 2026-12-15 月替わりのイベント（evCoin・evGot・iconFr）も同じく（画面は portal/event.js）
import { toast } from '../ui/toast.js';
import { fmt } from '../ui/dom.js';
import * as swc from './swc.js';
import './install.js'; // アプリとして入れる：Chrome の「インストール」の出し方は起動のときにしか来ないので、先に受け取っておく（2026-11-28）
import { buildShell, onRoute, TABS } from '../portal/shell.js';
import '../ui/feel.js'; // ★ 2026-12-01 段階5：押した所の光の輪・読みこみ中の仮の板・通信できないときの札
import { ROUTES, appById } from '../portal/routes.js';

store.define('linkPref');   // MagiLink の好み（core/link.js）
installIconDefs();
viewport.init();
power.init();
buildShell(document.getElementById('app'));

if (IS_DEV) {
  const bar = document.createElement('div');
  bar.className = 'x-devbar';
  bar.textContent = t('dev.bar');
  document.body.appendChild(bar);
}

/** ★ 2026-12-01 段階5：画面の切りかわりの向き。深さ＝タブの画面 0・図鑑の詳細／ロビー／プロフィールなど 1・アプリの窓 2（タイトルなどは -1＝フェード）
 *  深くなる＝fwd（右から）・浅くなる＝back（左から）・となりのタブ＝下のタブの並びで right／left */
function depth(name, params) {
  const R = ROUTES[name];
  if (!R || R.public || name === 'first') return -1;
  if (R.app) return 2;
  if (R.tab) return params.length || R.sub ? 1 : 0;
  return 1;
}
function motion(a, ap, b, bp) {
  const da = depth(a, ap), db = depth(b, bp);
  if (da < 0 || db < 0) return 'fade';
  if (db > da) return 'fwd';
  if (db < da) return 'back';
  if (da === 0 && a !== b) return TABS.indexOf(ROUTES[b].tab) > TABS.indexOf(ROUTES[a].tab) ? 'right' : 'left';
  return a === b ? '' : 'fade';
}

let swap = false;   // 別のタブで新しい版に入れかわった（swc の onSwap）
router.configure({
  routes: ROUTES,
  onShow: (name, R) => {
    onRoute(name, R);
    if (updGo) setTimeout(showUpdate, 600); // 新しい版の知らせ：アプリからもどったときなどに
  },
  loading: () => showLoading({ delay: 400 }), // 画面の読みこみが 0.4 秒をこえたらロード画面（C）
  motion, // ★ 2026-12-01 段階5：画面の切りかわりの向き
  guard(name, params) {
    if (swap && router.currentName()) { swap = false; location.reload(); }   // 別のタブで更新した＝次の画面を開く前に読みなおす（古い画面に新しいファイルを混ぜない）
    const R = ROUTES[name];
    const signed = !!account.current();
    if (!R.public && !signed) {
      if (name !== 'title') router.setPending([name, ...params].join('/'));
      return 'title';
    }
    if (name === 'auth' && signed) return 'home';
    if (signed && (R.tab || R.app) && !firstTenDone()) return 'first'; // 最初の10連をひくまではホームにもアプリにも入らない
    return null;
  },
});

// パーティーの賞金：送り待ちを送る・自分あての受け取り箱を取り出す（サインインのあと・画面にもどったとき）
party.init();
party.onGift(({ sum, apps }) => {
  const names = apps.map((id) => appById(id)?.name || id).join('・') || 'XEVARION II';
  toast(t('party.got', { n: fmt(sum), apps: names }));
  import('../ui/earn.js').then((m) => m.earnFly({ xeva: sum })).catch(() => {});
});

// オフライン（Service Worker）：配った版だけ。新しい版が待っていたら「更新する／あとで」を聞く
// ★ アプリで遊んでいるあいだ・サインインの画面では聞かない（もどったときに聞く）
// ★ 2026-12-02 夜 ご指定：タイトルでも聞く（起動ロゴと絵が出てから）・「あとで」のあとも、ひらき直したら（1分以上裏にいて戻ったら）また聞く
// ★★ 2026-12-09 ご指定「オンラインのときに、全部ダウンロードする形に」：新しい版は全部受け取ってから聞く（sw.js・swc.js）＝前のスイッチはなくした
// ★★ 2026-12-15 ご指摘「更新するを押す前にダウンロードが始まっている」：新しい版は知らせるだけ。「更新する」を押してからダウンロード（進みの板）→ 終わったら自動で入れかわる（swc.beginUpdate・device.js の openProgress）
let updGo = null;
let updAsked = false;
function showUpdate() {
  const name = router.currentName();
  if (!updGo || updAsked || name === 'app' || name === 'auth' || name === '') return;
  if (name === 'title' && !document.querySelector('.tt.go, .tt.go-short')) { setTimeout(showUpdate, 1200); return; }   // 起動ロゴのあと、タイトルの絵が出てから
  updAsked = true;
  import('../portal/device.js').then((m) => m.openUpdate()).catch((e) => { console.warn('update', e); updAsked = false; });
}

router.start();
account.start().then(() => {
  // 利用状況の送信は、起動が落ちついてから（公開版で、設定がオンのときだけ）
  if (!IS_DEV && store.get('analytics') !== false) setTimeout(() => account.analytics(true), 8000);
  // Service Worker は起動が落ちついてから（最初の画面の読みこみとぶつけない）
  setTimeout(() => swc.start((go) => { updGo = go; showUpdate(); }, {
    // ★ 2026-12-09：この版のもの（アプリ・公式サイト・絵）がまだ全部は入っていない端末は、自動で全部ダウンロードする（サインインしてから・下に進みぐあいの札）
    onFill: () => { if (account.current()) import('../portal/device.js').then((m) => m.downloadAll()).catch((e) => console.warn('dl', e)); },
    // ★ 2026-12-02 夜：ひらき直したら（1分以上裏にいて戻ったら）もう一度聞く
    onResume: () => { updAsked = false; if (updGo) setTimeout(showUpdate, 800); },
    onSwap: () => { swap = true; },
  }), 2500);
  account.onChange((u) => { if (u) setTimeout(swc.fill, 4000); });   // はじめてサインインした端末
  // 新しい版を受け取っているあいだ、下に進みぐあいの札
  const offInst = swc.onState(() => {
    if (!swc.info().inst) return;
    offInst();
    import('../portal/device.js').then((m) => m.watchInstall()).catch((e) => console.warn('dl', e));
  });
  // ★ 2026-11-30 夜 ご指定：MagiDerby の一覧と結果を先に取っておく（開いていなくても・オフラインで見られるように）
  import('../portal/derby-sign.js').then((m) => m.startPrefetch(account.onChange)).catch((e) => console.warn('derby prefetch', e));
  // ★ 2026-11-30 段階3：なかよし度の Lv が上がったときの知らせ（Lv.10 は手紙）
  import('../portal/bond-ui.js').then((m) => m.init()).catch((e) => console.warn('bond-ui', e));
  import('../portal/link-sign.js').then((m) => m.init()).catch((e) => console.warn('link', e));   // ★ 12-24 MagiLink の未読と知らせ
  import('../ui/tap.js').catch((e) => console.warn('tap', e));   // ★ 2026-12-28 ボタンの音（メニューの「音」）
  // ★ 2026-12-01 ⑥：運営の名簿（dir/<uid>）に自分の行を書く
  import('./dir.js').then((m) => m.start()).catch((e) => console.warn('dir', e));
});

// サインアウトしたら（別のタブ・期限切れなども）タイトルへ
account.onChange((u) => {
  if (!u && account.isReady() && !ROUTES[router.currentName()]?.public) router.go('title', { replace: true });
});
