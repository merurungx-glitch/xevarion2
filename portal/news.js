// XEVARION II — お知らせ（お知らせ・更新内容を1か所に・タブで分ける。docs/decisions.md「初代の機能の引きつぎ」）
// ★ 2026-11-25 第7回 DN1：デベロッパーノートは開発チームからの手紙として別に作った（portal/devnotes.js・メニューから）。
//   ★ 2026-12-01 ご指定：前にデベロッパーノートの一覧の下に出していた「開発メモ」（tab:'dev'）はやめた。Firebase に 'dev' が残っていても出さない
// ・中身は2か所から：
//     ① portal/news-data.js … 版といっしょに配る（★ 版を出すたびに「更新内容」を1つ足す＝docs/release.md）
//     ② Firebase の news/<id> … 運営が書く（管理画面は段階2）。だれでも読める・運営だけ書ける（firebase/database.rules.json）
//        形：{ at: ミリ秒, tab: 'news'|'update', title, body, act?, until?: ミリ秒（これを過ぎたら出さない） }。同じ id なら②が勝つ
// ・②は板やホームを開いたときに読み（10分に1回まで）、この端末に写しを持つ（電波がなくても前に読んだぶんは出る）
// ・読んだ印は core/news.js（newsSeen＝読んだ中でいちばん新しい時刻・アカウントで同期）
import { t, addWords } from '../core/i18n.js';
import * as store from '../core/store.js';
import * as seenMark from '../core/news.js';
import * as vet from '../core/veteran.js';
import * as router from '../core/router.js';
import { backend } from '../core/backend/index.js';
import { serverNow } from '../core/clock.js';
import { openSheet } from '../ui/sheet.js';
import { esc, loadCSS } from '../ui/dom.js';
import { NEWS } from './news-data.js';
import { birthdayNews } from '../core/bond.js';
import { emptyHTML } from './empty.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'news.tab.news': 'お知らせ',
  'news.tab.update': '更新内容',
  'news.tab.notes': 'デベロッパーノート',
  'news.act.gacha': 'ガチャへ',
  'news.act.missions': 'ミッションを見る',
  'news.act.logbo': 'ログインボーナス',
  'news.act.veteran': '受け取る',
  'news.act.vetDone': '受け取りずみ',
  'news.act.install': '入れ方を見る',
  'news.act.mail': 'メールを見る',
  'news.act.profile': 'ID カードを見る',
  'news.act.shop': 'ショップを見る',
  'news.act.event': 'イベントを見る',
  'news.act.half': '特設ページへ',
  'news.act.link': 'MagiLink をひらく',
  'news.act.derby': 'MagiDerby をひらく',
  'news.act.music': 'MagiMusic をひらく', 'news.act.xevynar': 'XEVYNAR をひらく',
  'news.act.burst': 'MagiBurst II をひらく', 'news.act.lex': 'MagiLex をひらく',
  'news.act.menu': 'メニューをひらく', 'news.act.notify': '通知の設定へ',
});

store.define('newsRemote', { scope: 'device', sync: false }); // ②の写し（この端末だけ）

export const TABS = ['news', 'update'];   // 中身の種類＝この板のタブ（★ 2026-12-01 'dev' 開発メモはやめた＝出さない）
// ★ 2026-12-17 ご指定「ホームのお知らせのボタンでデベロッパーノートもみられるように」：板の3つ目のタブ（中身は portal/devnotes.js の一覧・手紙は上にひらく）
//   ★ 同じ日のご指定「お知らせのボタンを押すと、デベロッパーノートがはじめに開くように」：いちばん左・開いたときはこのタブ
const BOARD = ['notes', ...TABS];
const ACTS = ['gacha', 'missions', 'logbo', 'veteran', 'install', 'mail', 'profile', 'shop', 'event', 'half', 'link', 'derby', 'music', 'burst', 'lex', 'xevynar', 'menu', 'notify'];   // ★ 2026-12-24 link・derby＝そのアプリをひらく　★ 2026-12-17 half＝HALF ANNIVERSARY の特設ページ（#/half）
   // ★ 2026-12-15 event＝月替わりのイベント（#/event）   // ★ 2026-12-01 profile＝ID カード（プロフィール）   // install＝アプリとして入れる（2026-11-28）・mail＝メール（2026-11-30 誕生日）
const subs = new Set();
let remote = null;
let lastFetch = 0;
let fetching = null;

function norm(id, x) {
  if (!x || typeof x !== 'object' || typeof x.title !== 'string' || !Number.isFinite(Number(x.at))) return null;
  if (x.tab === 'dev') return null;   // ★ 2026-12-01 前の「開発メモ」は出さない
  const tab = TABS.includes(x.tab) ? x.tab : 'news';
  return {
    id, tab, at: Number(x.at),
    title: x.title.slice(0, 80),
    body: typeof x.body === 'string' ? x.body.slice(0, 2000) : '',
    act: ACTS.includes(x.act) ? x.act : '',
    g: typeof x.g === 'string' && /^[a-z0-9-]{1,40}$/.test(x.g) ? x.g : '',   // ★ 2026-11-29 act 'gacha' でひらくガチャ（例 'holy-night'）
    until: Number(x.until) || 0,
  };
}

/** 全部（新しい順・期限の過ぎたものはのぞく） */
export function items() {
  const map = new Map();
  for (const x of NEWS) { const n = norm(x.id, x); if (n) map.set(x.id, n); }
  for (const x of birthdayNews()) { const n = norm(x.id, x); if (n) map.set(x.id, n); }   // ★ 2026-11-30 段階3：誕生日のお知らせ（その日だけ）
  const r = remote || store.get('newsRemote') || {};
  for (const [id, x] of Object.entries(r)) { const n = norm(id, x); if (n) map.set(id, n); }
  const now = serverNow();
  return [...map.values()].filter((x) => (!x.until || x.until > now) && x.at <= now)   // ★ 2026-12-21 先の時刻（at）のものは、その時刻になってから（12-28 1分早く出ていたのを、ちょうどに）
   .sort((a, b) => b.at - a.at);
}
/** そのタブのいちばん新しいもの */
export const latest = (tab = 'news', list = items()) => list.find((x) => x.tab === tab) || null;
/** まだ読んでいないもの */
export function unread(list = items()) {
  const s = seenMark.seen();
  return list.filter((x) => x.at > s);
}
/** 中身か読んだ印が変わったら知らせる。止める関数を返す */
export function onChange(fn) {
  subs.add(fn);
  const off = seenMark.onSeen(fn);
  return () => { subs.delete(fn); off(); };
}
const emit = () => { for (const fn of [...subs]) fn(); };

/** ②（Firebase の news）を読みなおす。10分に1回まで（force で今すぐ） */
export function refresh({ force = false } = {}) {
  if (fetching) return fetching;
  if (!force && Date.now() - lastFetch < 600000) return Promise.resolve(false);
  fetching = (async () => {
    try {
      const be = await backend();
      const v = await Promise.race([be.rt.get('news'), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))]);
      remote = v && typeof v === 'object' ? v : {};
      lastFetch = Date.now();
      store.set('newsRemote', remote);
      emit();
      return true;
    } catch (e) {
      console.warn('news: 読めませんでした', e);
      return false;
    } finally { fetching = null; }
  })();
  return fetching;
}

// ---- 板 ----
const dateOf = (at) => {
  const d = new Date(at + 9 * 3600000);
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
};
function actHTML(x) {
  if (!x.act) return '';
  if (x.act === 'veteran' && vet.mark()) return `<span class="nw-st">${t('news.act.vetDone')}</span>`;
  return `<button type="button" class="x-btn secondary small" data-nw-act="${x.act}"${x.g ? ` data-nw-g="${x.g}"` : ''}>${t('news.act.' + x.act)}</button>`;
}
function listHTML(tab, list, seenAt) {
  const xs = list.filter((x) => x.tab === tab);
  if (!xs.length) return emptyHTML('news', t('news.empty'));   // ★ 2026-12-01 段階5：空のときはメインの子のひとこと
  return xs.map((x) => `<article class="nw-i${x.at > seenAt ? ' new' : ''}">
      <div class="nw-d">${dateOf(x.at)}${x.at > seenAt ? `<em>${t('news.new')}</em>` : ''}</div>
      <h3>${esc(x.title)}</h3>
      ${x.body ? `<p>${esc(x.body).replace(/\n/g, '<br>')}</p>` : ''}
      ${actHTML(x)}
    </article>`).join('');
}

let open = null;
/** お知らせの板を開く（tab：'notes' デベロッパーノート・'news'・'update'） */
export async function openNews(tab = 'notes') {
  await loadCSS('portal/news.css');   // お知らせの板の見た目（起動では読まない・2026-12-03）
  if (open) return open;
  const D = await import('./devnotes.js');   // デベロッパーノートのタブ（手紙の中身は小さいので、先に読んでおく）
  await D.loadStyle();
  const seenAt = seenMark.seen(); // 開いたときの印（NEW の印は、この板を閉じるまで残す）
  let cur = BOARD.includes(tab) ? tab : 'notes';
  const html = () => {
    const list = items();
    const dot = (k) => (k === 'notes' ? D.unread().length > 0 : list.some((x) => x.tab === k && x.at > seenAt));
    return `<div class="nw">
        <div class="x-seg nw-tabs">${BOARD.map((k) => `<button type="button" data-nw-tab="${k}" class="${k === cur ? 'on' : ''}">${t('news.tab.' + k)}${dot(k) ? '<i class="nw-dot"></i>' : ''}</button>`).join('')}</div>
        <div class="nw-list">${cur === 'notes' ? D.listHTML() : listHTML(cur, list, seenAt)}</div>
      </div>`;
  };
  open = openSheet({ title: t('news.title'), body: html() });
  const sheet = open;
  const b = sheet.el.querySelector('.x-sheet-b');
  const paint = () => { const y = b.scrollTop; b.innerHTML = html(); b.scrollTop = y; };
  const readAll = () => { const l = unread(items()); if (l.length) seenMark.markSeen(l[0].at); }; // 板に出るぶん
  readAll();
  sheet.el.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-nw-tab]');
    if (tb) { cur = tb.dataset.nwTab; paint(); b.scrollTop = 0; return; }
    const dno = e.target.closest('[data-dn-open]');
    if (dno) { D.openNote(dno.dataset.dnOpen); return; }
    const ab = e.target.closest('[data-nw-act]');
    if (!ab) return;
    const a = ab.dataset.nwAct;
    if (a === 'gacha') { sheet.close(null); router.go(ab.dataset.nwG ? 'gacha/' + ab.dataset.nwG : 'gacha'); }
    else if (a === 'missions') import('./missions.js').then((m) => m.openMissions());
    else if (a === 'logbo') import('./logbo.js').then((m) => m.openLogbo());
    else if (a === 'veteran') import('./veteran.js').then((m) => m.openVeteran());
    else if (a === 'install') import('./install.js').then((m) => m.openInstall());
    else if (a === 'mail') import('./mail.js').then((m) => m.openMail());
    else if (a === 'profile' || a === 'shop' || a === 'event' || a === 'half') { sheet.close(null); router.go(a); }
    else if (a === 'menu' || a === 'notify') { sheet.close(null); router.go(a === 'menu' ? 'menu' : 'menu/notify'); }   // ★ 2026-12-28 メニュー・通知の設定
    else if (a === 'link' || a === 'derby' || a === 'music' || a === 'burst' || a === 'lex' || a === 'xevynar') { sheet.close(null); router.go('app/' + a + (a === 'burst' ? '/world' : '')); }
  });
  // ②が届いたとき・特典を受け取ったときに描きなおす（読んだ印の変化では描きなおさない）
  const onItems = () => { paint(); readAll(); };
  subs.add(onItems);
  const offVet = vet.onMark(paint);
  const offDn = D.onChange(paint);   // 手紙を読んだら NEW の印を消す
  refresh();
  sheet.closed.then(() => { subs.delete(onItems); offVet(); offDn(); open = null; });
  return sheet;
}
