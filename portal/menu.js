// XEVARION II — メニュー（★ 2026-12-28 作り直し：ご提案「設定が増えて探しづらい → 検索と、iPhone の設定画面のような形に・アカウントは少し大きめ・押すとくわしく」）
// ・#/menu＝一覧（さがす欄・大きなアカウントの札・色のついた印の行）／#/menu/<page>＝くわしい画面
// ・幅 900px から（iPad 横・PC）は、左に一覧・右にくわしい画面
// ・行は表 R に1つ足すと、さがす欄にも出る（kw＝さがす言葉・p＝その行があるくわしい画面）
// ・通知（notify.js）と思い出（memory.js）は、開いたときに読む別のファイル
import { t } from '../core/i18n.js';
import { VERSION, BUILD, IS_DEV } from '../core/config.js';
import * as store from '../core/store.js';
import * as power from '../core/power.js';
import * as account from '../core/account.js';
import * as sync from '../core/sync.js';
import * as wallet from '../core/wallet.js';
import * as daily from '../core/daily.js';
import * as vet from '../core/veteran.js';
import * as mail from '../core/mail.js';
import * as install from '../core/install.js';
import * as swc from '../core/swc.js';
import * as bond from '../core/bond.js';
import * as chara from '../core/chara.js';
import * as prefs from '../core/prefs.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, loadCSS } from '../ui/dom.js';
import { openSheet, ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import * as snd from '../ui/tap.js';
import { headHTML, decoHTML } from './shell.js';
import { openBirthday, birthdayText } from './bond-ui.js';
import { auto as iconAuto, openIconPick } from './icon-pick.js';
import { APPS, SITES } from './routes.js';
import { list as scenes } from './memory-data.js';

const GLYPH = {   // ここだけの印（起動で読む ui/icons.js には入れない）
  sound: '<path d="M4 9.6v4.8h3.3L12 18.4V5.6L7.3 9.6z"/><path d="M15.3 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/>',
  film: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.6"/><path d="m10.3 9.2 4.9 2.8-4.9 2.8z"/>',
  purse: '<path d="M4 8V7a2 2 0 0 1 2-2h10.5v3"/><rect x="4" y="8" width="16" height="11.5" rx="2.4"/><circle class="f" cx="16" cy="13.8" r="1.2"/>',
  flask: '<path d="M9.5 4h5M10.5 4v5.2L5.6 17.6A1.9 1.9 0 0 0 7.3 20.5h9.4a1.9 1.9 0 0 0 1.7-2.9L13.5 9.2V4"/><path d="M8 15h8"/>',
};
const icon = (n) => (GLYPH[n] ? `<svg class="x-i" viewBox="0 0 24 24" aria-hidden="true">${GLYPH[n]}</svg>` : ico(n));
const C = { blue: '#3d8bff', sky: '#28b0e8', green: '#34b85c', orange: '#ff9330', red: '#ff5468', pink: '#ff6fa8', purple: '#9a6bff', indigo: '#5b6cf0', gold: '#eaa61a', grey: '#8d94ad', teal: '#22b3a4' };

const kb = (n) => (n >= 1024 * 1024 ? (n / 1048576).toFixed(1) + 'MB' : Math.round(n / 1024) + 'KB');
/** 起動の読み込み量（タイトルが「TAP TO START」になるまでに読んだもの）→ { code: プログラム, all: 絵もふくむ全部 } */
function startupBytes() {
  const until = window.__x2ready || performance.now();
  const size = (e) => e.encodedBodySize || e.transferSize || 0;
  const isCode = (u) => /\.(js|css|html|webmanifest)(\?|#|$)/.test(u) || /\/(\?|#|$)/.test(u);
  let all = 0, code = 0;
  for (const e of performance.getEntriesByType('navigation')) { all += size(e); code += size(e); }
  for (const e of performance.getEntriesByType('resource')) {
    if (e.startTime > until) continue;
    all += size(e);
    if (isCode(e.name)) code += size(e);
  }
  return { all, code };
}

// ---- あとから読むもの・聞くもの（読めたら描きなおす） ----
let N = null, D = null, A = null, admin = false, fpsText = '';
const POWER = { auto: '自動', high: '高画質', balanced: 'バランス', saver: '省電力' };
const THEME = { auto: '自動', light: '明るい', dark: '暗い' };
const VOLS = { 1: '小さい', 2: 'ふつう', 3: '大きい' };
const syncText = () => (account.backendName() === 'local' ? '手元の試験' : { idle: '同期ずみ', busy: '同期中…', offline: '通信なし' }[sync.getStatus()] || '');
const cnt = (n) => (n ? String(n) : '');
const kindName = () => snd.KINDS.find(([k]) => k === prefs.tap().kind)?.[1] || '';

/** くわしい画面：t＝見出し・ic と c＝印・rows＝行のまとまり（配列の配列。文字だけの要素は小さな説明）・load＝別のファイルの画面 */
const PAGES = {
  todo: { t: '確認してほしいこと', ic: 'check', c: C.red },
  account: { t: 'アカウント', ic: 'user', c: C.blue, rows: () => [['ach', 'icon', 'name', 'birthday', 'lobbyset'], ['pass', 'veteran'], ['signout']] },
  wallet: { t: 'お財布', ic: 'purse', c: C.gold, rows: () => [['shop', 'exchange']] },
  power: { t: '動作モード', ic: 'bolt', c: C.orange },
  look: { t: '画面の見た目', ic: 'nova', c: C.indigo },
  sound: { t: '音', ic: 'sound', c: C.pink },
  notify: { t: '通知', ic: 'bell', c: C.red, load: () => import('./notify.js') },
  memory: { t: '思い出', ic: 'film', c: C.purple, load: () => import('./memory.js') },
  state: { t: 'この端末の状態', ic: 'phone', c: C.grey },
  dev: { t: '試験用（手元だけに出ます）', ic: 'flask', c: C.grey, rows: () => [['devGive', 'devAdmin', 'devReset']] },
};

/** 行の表：t 見出し・s 小さな説明・v 右の今の値・n 赤い数・page くわしい画面・act 押したときにすること・sw 入り切り・p その行がある画面・hide 出さないとき */
const R = {
  todo: { p: 'account', find: false, ic: 'check', c: C.red, t: '確認してほしいこと', page: 'todo', n: () => cnt(todoN()) },
  // お知らせ・メール
  news: { ic: 'bell', c: C.red, t: 'お知らせ', kw: 'おしらせ 更新内容 アップデート 情報 ニュース バージョン', n: () => (N && N.unread().length ? 'NEW' : ''), act: 'news' },
  mail: { ic: 'mail', c: C.blue, t: 'メール', kw: 'プレゼント 受け取り 配布 ボックス', n: () => cnt(mail.ready()), act: 'mail' },
  notes: { ic: 'note', c: C.orange, t: 'デベロッパーノート', kw: '開発チームからの手紙 ノート', n: () => (D && D.unread().length ? 'NEW' : ''), act: 'devnotes' },
  code: { ic: 'key', c: C.grey, t: 'コード入力', kw: 'こーどにゅうりょく シリアル プレゼント 特典 合い言葉', act: 'code' },
  // お財布・毎日
  wallet: { ic: 'purse', c: C.gold, t: 'お財布', kw: 'おさいふ XEVA ジェム チケット 残高 所持 お金 アイテム 育成', v: () => fmt(wallet.get().xeva) + ' XEVA', page: 'wallet' },
  missions: { ic: 'mission', c: C.green, t: 'ミッション', kw: '今日 今週 デイリー ウィークリー 毎日 達成', v: () => { const m = daily.missions(); return `今日 ${m.daily.filter((x) => x.done).length}/${m.daily.length}`; }, n: () => cnt(daily.missions().ready), act: 'missions' },
  logbo: { ic: 'star', c: C.pink, t: 'ログインボーナス', kw: 'ログボ 毎日 受け取り', v: () => (daily.logbo().claimed ? '受け取りずみ' : '受け取れます'), act: 'logbo' },
  memory: { ic: 'film', c: C.purple, t: '思い出', kw: 'おもいで シーン 振り返り 新年 新春 ごあいさつ 動画 アニメーション もう一度見る', v: () => scenes().length + '本', page: 'memory', hide: () => !scenes().length },
  // 設定
  power: { ic: 'bolt', c: C.orange, t: '動作モード', kw: 'どうさもーど でんち 電池 バッテリー 省電力 高画質 バランス 軽くする 重い カクつく fps 発熱', v: () => POWER[power.setting()], page: 'power' },
  look: { ic: 'nova', c: C.indigo, t: '画面の見た目', kw: 'がめんのみため せってい dark ダークモード 色 テーマ 明るい 暗い 背景 昼 夜', v: () => THEME[power.theme()], page: 'look' },
  sound: { ic: 'sound', c: C.pink, t: '音', kw: 'おと サウンド 効果音 ボタン タップ 音量 消音', v: () => (prefs.tap().on ? kindName() : 'オフ'), page: 'sound' },
  guide: { ic: 'info', c: C.teal, t: 'はじめのご案内', s: '誕生日・お知らせ・ボタンの音を、順番にえらびます', kw: 'へるぷ ヘルプ 使い方 説明 チュートリアル 最初 誕生日 通知 タップ音', act: 'guide' },
  notify: { ic: 'bell', c: C.red, t: '通知', kw: 'つうち プッシュ お知らせ リマインダー 端末 バッジ', page: 'notify' },
  // この端末
  install: { ic: 'install', c: C.sky, t: 'アプリとして入れる', kw: 'いれる ホーム画面に追加 インストール アイコン 全画面 PWA', v: () => (install.standalone() ? '入っています' : '入れ方'), act: 'install' },
  device: { ic: 'sync', c: C.green, t: '更新とダウンロード', kw: 'こうしん だうんろーど アップデート 最新 版 バージョン オフライン 容量 片づけ 削除 キャッシュ', v: () => (swc.info().waiting ? '新しい版があります' : ''), n: () => (swc.info().waiting ? '1' : ''), act: 'device' },
  state: { ic: 'phone', c: C.grey, t: 'この端末の状態', kw: 'たんまつ じょうたい どうき 同期 保存 読み込み fps コマ数 容量', v: syncText, page: 'state' },
  // 運営・試験用
  admin: { ic: 'gear', c: C.indigo, t: '管理画面', s: 'お知らせ・メール・コード・合言葉の再設定', act: 'admin', hide: () => !admin },
  dev: { ic: 'flask', c: C.grey, t: '試験用', page: 'dev', find: false, hide: () => !IS_DEV },
  // アカウントの中
  ach: { p: 'account', t: '称号と実績', s: 'アプリをまたいだやりこみ。段に届くとごほうびと称号', kw: 'しょうごう じっせき アチーブメント ごほうび やりこみ', v: () => (A && A.current() ? esc(A.current().name) : ''), n: () => cnt(A ? A.readyCount() : 0), act: 'ach' },
  icon: { p: 'account', t: 'アイコン', kw: '顔 プロフィール 写真 キャラ', v: () => esc(chara.iconChar()?.name || '') + (iconAuto() ? '（メインの子）' : ''), act: 'icon', hide: () => !chara.iconChar() },
  name: { p: 'account', t: '表示名', kw: 'ひょうじめい なまえ 名前 ニックネーム 変更', v: () => esc(account.profile().name), act: 'rename' },
  birthday: { p: 'account', t: 'あなたの誕生日', s: 'その日に、メインの子がお祝いしてくれます', kw: 'たんじょうび バースデー 生年月日', v: () => esc(birthdayText() || '入れる'), act: 'birthday' },
  lobbyset: { p: 'account', t: 'ホームのキャラ', s: 'メイン1人・サブ2人・LIVE β', kw: 'ロビー設定 パートナー メイン サブ LIVE 動く', v: () => esc(chara.partner()?.name || ''), act: 'lobbyset' },
  pass: { p: 'account', t: '合言葉を変える', s: '今の合言葉を入れてから変えます', kw: 'あいことば パスワード 変更 セキュリティ サインイン', act: 'pass' },
  veteran: { p: 'account', t: 'はじまり特典', kw: 'はじまりとくてん しょだい 初代 XEVARION 引きつぎ 旧', s: () => (vet.mark() ? `初代のアカウント「${esc(vet.mark().name)}」` : '初代 XEVARION のアカウントをお持ちの方へ'), v: () => (vet.mark() ? '受け取りずみ' : '受け取る'), act: 'veteran' },
  signout: { p: 'account', t: 'サインアウト', kw: 'ログアウト 切りかえ 別のアカウント', act: 'signout', red: true },
  // お財布の中
  shop: { p: 'wallet', t: 'ショップをひらく', kw: '買う 今日のチケット 育成パック 購入', act: 'shop' },
  exchange: { p: 'wallet', t: '両替する', s: 'XEVA をジェムに', kw: 'ジェム 交換', act: 'exchange' },
  // 動作モード・見た目・音・状態の中
  pmode: { p: 'power', t: '自動・高画質・バランス・省電力', kw: '動作モード 電池 バッテリー' },
  fps: { p: 'power', t: 'コマ数をはかる', s: '5秒のあいだ、画面のなめらかさをはかります', kw: 'fps なめらか 重い', v: () => fpsText, act: 'fps' },
  theme: { p: 'look', t: '中身の色', kw: 'いろ ダークモード テーマ 明るい 暗い ライト' },
  homeDay: { p: 'look', t: 'ホームをいつも昼の明るさに', s: 'オフのときは、端末の時計に合わせて、夜明け前・日の出・昼・夕方・夜と変わります', kw: 'はいけい ひる 背景 固定 明るい 夜 昼 ロビー 景色', sw: prefs.homeDay, act: 'homeDay' },
  shortFx: { p: 'look', t: '演出を短くする', s: 'ガチャなどの演出を短い版にします', kw: 'えんしゅつ スキップ ガチャ 早送り アニメーション', sw: () => !!store.get('shortFx'), act: 'shortFx' },
  tap: { p: 'sound', t: 'ボタンの音', s: 'ボタンを押したときに、小さな音を鳴らします', kw: 'ぼたんのおと タップ音 効果音 クリック 消す', sw: () => prefs.tap().on, act: 'tap' },
  hush: { p: 'sound', t: 'MagiMusic を聞くときは、ゲームの曲を消す', s: 'MagiBurst II などの曲だけを止めます。効果音は、そのまま鳴ります', kw: 'びーじーえむ BGM 音楽 マギミュージック 曲 きょく 消す かさなる', sw: () => prefs.hush(), act: 'hush' },
  tapKind: { p: 'sound', t: '音の種類', kw: 'クリスタル ポップ オルゴール ウッド' },
  tapVol: { p: 'sound', t: '音の大きさ', kw: 'おんりょう 音量 ボリューム' },
  syncNow: { p: 'state', t: 'いま同期する', s: 'ほかの端末との記録を、いま合わせます', kw: 'どうき 引きつぎ クラウド 保存', v: syncText, act: 'syncNow' },
  analytics: { p: 'state', t: '利用状況の送信', kw: 'アナリティクス 分析 プライバシー', sw: () => !!store.get('analytics'), act: 'analytics', hide: () => IS_DEV },
  // 通知の中（くわしい画面は notify.js。さがす欄のための名前だけ）
  ...Object.fromEntries([['n-link', 'MagiLink の通知', 'メッセージ 友だち フォロー'], ['n-daily', '毎日の受け取り忘れの通知', 'ログボ ミッション 時刻 リマインダー'], ['n-event', 'イベントとガチャの通知', '始まり 終わり 期間'], ['n-gift', 'プレゼントの通知', 'メール 配布 受け取り'], ['n-bday', '誕生日の通知', 'キャラ'], ['n-ver', '新しい版の通知', 'アップデート 更新'], ['n-derby', 'MagiDerby の通知', '発売 締切 GⅠ GⅡ 重賞 レース 馬券'], ['n-lex', 'MagiLex の復習の通知', '勉強'], ['n-hour', '通知の時刻', '何時 時間 リマインダー'], ['n-night', '夜は鳴らさない', '通知 時間 深夜 おやすみ']].map(([k, tt, kw]) => [k, { p: 'notify', t: tt, kw: '通知 ' + kw }])),
  devGive: { p: 'dev', t: 'XEVA +10,000・ジェム +100', act: 'devGive', find: false },
  devAdmin: { p: 'dev', t: 'このアカウントを運営にする／やめる', act: 'devAdmin', find: false },
  devReset: { p: 'dev', t: 'このアカウントの試験データを消す', act: 'devReset', find: false, red: true },
};
const ROOT = [
  ['お知らせ・メール', ['news', 'mail', 'notes', 'code']],
  ['お財布・毎日', ['wallet', 'missions', 'logbo', 'memory']],
  ['設定', ['power', 'look', 'sound', 'notify', 'guide']],
  ['この端末', ['install', 'device', 'state']],
  ['運営', ['admin']],
  ['', ['dev']],
];
const shown = (k) => R[k] && !(R[k].hide && R[k].hide());

// ---- 確認してほしいこと（iPhone の「設定の提案」のように、まとめて数える） ----
const TODO = [
  { k: 'mail', n: () => mail.ready(), t: (n) => `受け取れるメールが ${n}件あります` },
  { k: 'ach', n: () => (A ? A.readyCount() : 0), t: (n) => `受け取れる実績が ${n}つあります` },
  { k: 'missions', n: () => daily.missions().ready, t: (n) => `受け取れるミッションが ${n}つあります` },
  { k: 'logbo', n: () => (daily.logbo().claimed ? 0 : 1), t: () => '今日のログインボーナスを受け取れます' },
  { k: 'device', n: () => (swc.info().waiting ? 1 : 0), t: () => '新しい版があります' },
];
const HINT = [
  { k: 'install', on: () => !install.standalone() && install.platform().kind !== 'pc', t: 'ホーム画面に入れると、全画面で開けます' },
  { k: 'notify', on: () => 'Notification' in window && Notification.permission === 'default', t: '受け取り忘れや、イベントの始まりを、この端末にお知らせできます' },
  { k: 'birthday', on: () => !birthdayText(), t: 'あなたの誕生日を入れておくと、お祝いがあります' },
];
const todoN = () => TODO.reduce((s, x) => s + (x.n() ? 1 : 0), 0);

// ---- 行の形 ----
const sq = (r) => (r.ic ? `<i class="mn-ic" style="--c:${r.c}">${icon(r.ic)}</i>` : '');
function row(k, o = {}) {
  if (!shown(k)) return '';
  const r = R[k], sub = o.s || (typeof r.s === 'function' ? r.s() : r.s) || '', v = o.v ?? (r.v ? r.v() : ''), n = r.n ? r.n() : '', sw = r.sw ? !!r.sw() : null;
  return `<button type="button" class="mn-r${r.red ? ' red' : ''}${o.cls || ''}" data-r="${k}"${sw === null ? '' : ` role="switch" aria-checked="${sw}"`}>${o.bare ? '' : sq(r)}<span class="tx"><b>${o.t || r.t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${v ? `<span class="v">${v}</span>` : ''}${n ? `<em class="p-new">${n}</em>` : ''}${sw === null ? (r.red ? '' : `<i class="go">${ico('next')}</i>`) : `<i class="x-switch${sw ? ' on' : ''}"></i>`}</button>`;
}
const group = (list, h = '') => { const s = list.map((k) => row(k)).join(''); return s ? `${h ? `<h2 class="mn-h">${h}</h2>` : ''}<div class="mn-g">${s}</div>` : ''; };
/** 1つえらぶ行（印つき）。opts＝[値, 見出し, 説明, 右の小さな字] */
const picks = (key, cur, opts, mute = '') => `<div class="mn-g" role="radiogroup" data-r="${key}"${mute}>${opts.map(([v, tt, s, tag]) => `<button type="button" class="mn-r" role="radio" aria-checked="${v === cur}" data-pick="${key}" data-v="${v}"><span class="tx"><b>${tt}${tag ? `<em class="tag">${tag}</em>` : ''}</b>${s ? `<small>${s}</small>` : ''}</span><i class="ck">${v === cur ? ico('check') : ''}</i></button>`).join('')}</div>`;
const seg = (key, cur, opts) => `<div class="x-seg" data-seg="${key}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('')}</div>`;
const note = (s) => `<p class="mn-n">${s}</p>`;
const ava = () => {
  const ic = chara.iconChar(), fr = store.get('iconFr') || '';
  return ic ? `<span class="p-avw"><img class="mn-me-ava${chara.isMax(ic.id) ? ' p-mx x-fx' : ''}${/^[a-z0-9]{1,16}$/.test(fr) ? ' fr-' + fr : ''}" src="${chara.art(ic.id, 'face-256')}" alt=""></span>` : `<span class="mn-me-ava">${ico('user')}</span>`;
};
const who = () => { const u = account.current(), tt = A ? A.current() : null; return `<span class="tx"><b>${esc(account.profile().name)}${vet.mark() ? `<i class="p-vet">${t('vet.badge')}</i>` : ''}</b>${tt ? `<span class="p-ttl r-${tt.r}">${esc(tt.name)}</span>` : ''}<small>ID ${esc(u ? u.id : '')}</small></span>`; };

/** くわしい画面の中身（rows だけの画面は、ここに無くてよい） */
const BODY = {
  todo: () => {
    const a = TODO.filter((x) => x.n()), h = HINT.filter((x) => x.on() && shown(x.k));
    return `${a.length ? `<div class="mn-g">${a.map((x) => row(x.k, { t: x.t(x.n()), v: '', s: '', bare: !R[x.k].ic })).join('')}</div>` : note('いまは、確認してほしいことはありません。')}${h.length ? `<h2 class="mn-h">おすすめ</h2><div class="mn-g">${h.map((x) => row(x.k, { t: R[x.k].t, s: x.t, v: '' })).join('')}</div>` : ''}`;
  },
  account: () => `<button type="button" class="mn-id" data-do="profile">${ava()}${who()}<span class="mn-idb">ID カードを見る</span></button>`,
  wallet: () => (W ? W.balancesHTML() : ''),
  power: () => {
    const m = power.setting();
    return `${picks('pmode', m, [
      ['auto', '自動', 'ふだんはバランス。端末の性能が低いとき・電池が 20% 以下のとき・動きがカクついたときは、自動で省電力に', 'おすすめ'],
      ['high', '高画質', 'いちばん豪華に。光の粒を全部出します。電池は多めに使います', '60fps'],
      ['balanced', 'バランス', 'なめらかさはそのまま、光の粒を半分にして電池を少し節約', '60fps'],
      ['saver', '省電力', '1秒30コマ・演出は短く・キャラは止めた絵に。電池が長持ちします', '30fps'],
    ])}${m === 'auto' ? note(`いまは「${POWER[power.currentMode()]}」で動いています（${power.reason()}）`) : ''}${group(['fps'])}`;
  },
  look: () => `<div class="mn-g" data-r="theme"><div class="mn-b"><b>${R.theme.t}</b>${seg('theme', power.theme(), Object.entries(THEME))}</div></div>${group(['homeDay', 'shortFx'])}`,
  sound: () => {
    const c = prefs.tap();
    return `${group(['tap'])}${c.on ? `<h2 class="mn-h">${R.tapKind.t}</h2>${picks('tapKind', c.kind, snd.KINDS.map(([k, n]) => [k, n, { crystal: 'すきとおった、短い音', pop: '丸くて、はずむ音', melody: '押すたびに、音が1つずつ進みます', wood: '木をたたいたような、かるい音' }[k]]), ' data-mute')}
      <div class="mn-g" data-r="tapVol" data-mute><div class="mn-b"><b>${R.tapVol.t}</b>${seg('tapVol', c.vol, Object.entries(VOLS))}</div></div>` : ''}
      ${note(`${c.on ? 'えらぶと、ためしに鳴ります。' : 'オンにすると、音の種類と大きさを選べます。'}アプリの中と、MagiMusic で曲を流しているあいだは鳴りません。iPhone は、消音モードのときも鳴りません。`)}
      <h2 class="mn-h">アプリの曲</h2>${group(['hush'])}${note('MagiMusic で曲を流しながら、ゲームで遊べます。MagiMusic を止めると、ゲームの曲にもどります。')}`;
  },
  state: () => {
    const b = startupBytes();
    return `<div class="mn-g"><div class="mn-meter">
        <div><b>${kb(b.code)}</b><small>起動の読み込み</small></div>
        <div><b>${kb(b.all)}</b><small>絵をふくむと</small></div>
        <div><b>${kb(store.usedBytes())}</b><small>保存している記録</small></div>
        <div><b>${VERSION}</b><small>${BUILD === 'dev' ? '手元の版' : BUILD}</small></div>
      </div></div>${group(['syncNow'])}${group(['analytics'])}`;
  },
};
let W = null;   // wallet-sheet.js（お財布をひらいたとき）

// ---- さがす ----
const norm = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\sー・\-（）()「」]/g, '');
const APP_KW = { lex: 'べんきょう 勉強 問題 英語 化学 数学 地理 学習 マギレックス', quiz: 'はやおし 早押し クイズ マギクイズ', derby: 'けいば 競馬 馬券 レース GⅠ GⅡ 重賞 マギダービー', shift: 'ボードゲーム 対戦 マギシフト', chain: '陣取り パーティー チェインパーティー', gura: 'バランス おはじき マギグラプレート', yacht: 'サイコロ ヨット マギヨット', cadenza: '音楽 リズム RPG マギカデンツァ', burst: 'はじく ボス クエスト マルチ マギバースト', link: 'ともだち メッセージ トーク 友だち チャット マギリンク', music: 'おんがく 音楽 きょく 曲 プレイリスト 再生 マギミュージック', xevynar: 'けいば 競馬 予想 よそう AI 人工知能 当たる 印 重賞' };
const PLACES = [['chara', 'キャラ図鑑', 'キャラクター 一覧 なかよし 育成 レベル', 'chara'], ['gacha', 'ガチャ', '召喚 10連 ピックアップ チケット', 'gacha'], ['event', 'イベント', '期間限定 コイン 交換', 'star'], ['apps', 'アプリの一覧', 'ゲーム', 'apps'], ['lobby', 'ロビー', 'パートナーと話す', 'heart']];
function findAll(q) {
  const ws = q.split(/\s+/).map(norm).filter(Boolean);
  if (!ws.length) return [];
  const out = [];
  const add = (o, name, kw) => {
    const a = norm(name), b = norm(kw);
    let s = 0;
    for (const w of ws) { const v = a.startsWith(w) ? 4 : a.includes(w) ? 3 : b.includes(w) ? 1 : 0; if (!v) return; s += v; }
    out.push({ ...o, name, s });
  };
  for (const [k, r] of Object.entries(R)) if (r.find !== false && shown(k)) add({ r: k, at: r.p ? PAGES[r.p].t : '', pic: sq(r.ic ? r : PAGES[r.p]) }, r.t, (r.kw || '') + (r.p ? PAGES[r.p].t : ''));
  for (const a of APPS) add({ to: 'app/' + a.id, at: 'アプリ', pic: `<img class="mn-ap" src="assets/apps/${a.id}-96.webp" alt="">` }, a.name, APP_KW[a.id] || '');
  for (const s of SITES) add({ to: 'app/' + s.id, at: '公式サイト', pic: `<img class="mn-ap" src="assets/apps/${s.id}-96.webp" alt="">` }, s.name, '公式サイト ホームページ');
  for (const [to, name, kw, ic] of PLACES) add({ to, at: '画面', pic: sq({ ic, c: C.purple }) }, name, kw);
  return out.sort((a, b) => b.s - a.s).slice(0, 24);
}
/** 見出しの中で、さがした言葉と同じところに色をつける（そのままの字で見つかったときだけ） */
function mark(name, q) {
  const w = q.trim().split(/\s+/)[0], i = w ? name.toLowerCase().indexOf(w.toLowerCase()) : -1;
  return i < 0 ? esc(name) : `${esc(name.slice(0, i))}<mark>${esc(name.slice(i, i + w.length))}</mark>${esc(name.slice(i + w.length))}`;
}

let Q = '', rootY = 0, fromRoot = false;   // さがしている言葉・一覧の位置・一覧から来たか（くわしい画面からもどったときのために覚える。メニューから出たら忘れる）
let lit = { k: '', at: 0 };   // さがして開いた行（少しのあいだ光る）

export async function mount(el, { params, go }) {
  await Promise.all([loadCSS('portal/menu.css'), loadCSS('portal/wallet.css')]);
  const WIDE = matchMedia('(min-width: 900px)');
  let page = PAGES[params[0]] ? params[0] : '';
  let gone = false, sub = null, stopFps = null;   // sub＝別のファイルの画面の片づけ
  if (page === 'dev' && !IS_DEV) page = '';
  el.classList.add('mn');
  el.innerHTML = `${decoHTML()}
    <div class="mn-l">${headHTML('menu')}
      <div class="mn-q">${ico('search')}<input type="search" placeholder="設定やアプリをさがす" aria-label="設定やアプリをさがす" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="40"><button type="button" data-clear aria-label="消す" hidden>${ico('close')}</button></div>
      <div class="p-body x-scroll mn-ls"><div class="mn-root"></div></div></div>
    <div class="mn-d"><header class="x-head"><button type="button" class="mn-back" data-back aria-label="もどる">${ico('back')}</button><h1></h1></header>
      <div class="p-body x-scroll mn-ds"><div class="mn-page"></div></div></div>`;
  const $ = (s) => el.querySelector(s);
  const inp = $('.mn-q input'), root = $('.mn-root'), pg = $('.mn-page'), ls = $('.mn-ls'), ds = $('.mn-ds');
  const cur = () => page || (WIDE.matches ? 'account' : '');   // 横に広いときは、右にいつも何かを出す

  function paintRoot() {
    const q = Q.trim();
    if (q) {
      const f = findAll(q);
      root.innerHTML = f.length ? `<div class="mn-g">${f.map((x) => `<button type="button" class="mn-r" ${x.r ? `data-hit="${x.r}"` : `data-to="${x.to}"`}>${x.pic}<span class="tx"><b>${mark(x.name, q)}</b>${x.at ? `<small>${esc(x.at)}</small>` : ''}</span><i class="go">${ico('next')}</i></button>`).join('')}</div>`
        : `<div class="mn-no">${ico('search')}<b>「${esc(q)}」は見つかりませんでした</b><small>ちがう言葉でも、さがしてみてください（例：電池・音・通知・合言葉）</small></div>`;
      return;
    }
    root.innerHTML = `<div class="mn-g mn-meg"><button type="button" class="mn-me${WIDE.matches && cur() === 'account' ? ' on' : ''}" data-r="account">${ava()}${who()}<i class="go">${ico('next')}</i></button>${todoN() ? row('todo', { bare: true, cls: ' sub' }) : ''}</div>
      ${ROOT.map(([h, l]) => group(l, h)).join('')}
      <p class="mn-ver">XEVARION II　VER ${VERSION}<small>${BUILD === 'dev' ? '手元の版' : BUILD}</small></p>`;
    if (WIDE.matches) root.querySelectorAll('.mn-r').forEach((b) => b.classList.toggle('on', R[b.dataset.r]?.page === cur()));
  }
  async function paintPage(first) {
    const k = cur(), P = PAGES[k];
    el.classList.toggle('in', !!page);
    if (!P) return;
    $('.mn-d h1').textContent = P.t;
    if (P.load) {
      if (!first) return;   // 別のファイルの画面は、自分で描きなおす
      sub?.(); sub = null;
      pg.innerHTML = '';
      const m = await P.load();
      if (gone || cur() !== k) return;
      sub = m.mountPage(pg, { go, icon, sq, note }) || null;
    } else {
      if (k === 'wallet' && !W) { W = await import('./wallet-sheet.js'); if (gone || cur() !== k) return; }
      if (first) { sub?.(); sub = null; }
      const f = pg.contains(document.activeElement) ? document.activeElement.dataset : null;
      pg.innerHTML = (BODY[k] ? BODY[k]() : '') + (P.rows ? P.rows().map((l) => group(l)).join('') : '');
      glow(false);
      if (f) [...pg.querySelectorAll('button')].find((b) => b.dataset.r === f.r && b.dataset.v === f.v && b.dataset.do === f.do)?.focus({ preventScroll: true });
    }
    if (first) { ds.scrollTop = 0; glow(true); }
  }
  /** さがして開いた行を、2秒光らせる（とちゅうで描きなおしても、つづきから） */
  function glow(first) {
    if (!lit.k) return;
    if (first) lit.at = performance.now();
    const ms = performance.now() - lit.at, hit = pg.querySelector(`[data-r="${CSS.escape(lit.k)}"]`);
    if (!lit.at || !hit) return;
    if (ms > 2000) { lit = { k: '', at: 0 }; return; }
    if (first) hit.scrollIntoView({ block: 'center' });
    hit.style.animationDelay = -ms + 'ms';
    hit.classList.add('hl');
  }
  const paint = () => { if (!gone) { paintRoot(); paintPage(false); } };
  function open(k, hl = '') {
    lit = { k: hl, at: 0 };
    if (WIDE.matches) { page = k; history.replaceState(null, '', '#/menu/' + k); paintRoot(); paintPage(true); return; }
    rootY = ls.scrollTop;
    fromRoot = true;
    inp.blur();
    go('menu/' + k);
  }

  const acts = {
    birthday() { openBirthday(); },
    icon() { loadCSS('portal/profile.css').then(openIconPick); },
    profile() { go('profile'); },
    ach() { go('profile/title'); },
    lobbyset() { import('./lobbyset.js').then((m) => m.openLobbySet()); },
    rename() {
      const s = openSheet({
        title: t('auth.name'),
        body: `<label class="x-field"><span>${t('auth.name')}</span><input maxlength="24" value="${esc(account.profile().name)}"><small>${t('auth.nameHint')}</small></label>`,
        actions: [{ label: t('btn.cancel'), value: false }, { label: t('btn.ok'), kind: 'primary', value: true }],
        onAction: async (a, api) => {
          if (!a.value) { api.close(); return; }
          try { await account.rename(api.el.querySelector('input').value); api.close(); paint(); } catch (e) { toast(e.message); }
        },
      });
      setTimeout(() => s.el.querySelector('input')?.focus(), 300);
    },
    async signout() {
      if (!(await ask({ title: 'サインアウト', text: 'サインアウトしますか？ この端末に残ったデータは、次にサインインしたときに使われます。', ok: 'サインアウト' }))) return;
      // 通知：サインアウトしたあとも、この端末に前の人の知らせが届きつづけないように（★ 2026-12-24）
      await Promise.race([Promise.all([import('../core/link-push.js').then((p) => p.pause()), import('./note-plan.js').then((p) => p.pause())]).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
      await account.signOut();
    },
    /** 合言葉を変える（★ 2026-11-28）：今の合言葉 → 新しい合言葉 ×2。まちがいは板の中に出す（板は閉じない） */
    pass() {
      const f = (k, l, ac) => `<label class="x-field" data-f="${k}"><span>${l}</span><input type="password" autocomplete="${ac}" maxlength="64"></label>`;
      const s = openSheet({
        title: '合言葉を変える',
        body: `<p class="mn-note" style="margin:0 2px 12px">まず今の合言葉を入れてください。合っていれば、新しい合言葉に変わります。</p>
          <input type="text" name="username" autocomplete="username" value="${esc(account.current()?.id || '')}" hidden>
          ${f('old', '今の合言葉', 'current-password')}${f('new', '新しい合言葉', 'new-password')}${f('new2', '新しい合言葉（もう一度）', 'new-password')}
          <p class="mn-err" role="alert"></p>
          <p class="mn-note">ほかの端末やブラウザでは、次に開いたときに新しい合言葉でサインインし直すことがあります。パーティーの連携も新しい合言葉になります。</p>`,
        actions: [{ label: t('btn.cancel'), value: false }, { label: '変える', kind: 'primary', value: true }],
        onAction: async (a, api) => {
          if (!a.value) { api.close(); return; }
          const v = (k) => api.el.querySelector(`[data-f="${k}"] input`).value;
          const err = api.el.querySelector('.mn-err'), b = api.el.querySelector('.x-sheet-f .primary');
          err.textContent = '';
          b.disabled = true;
          try {
            await account.changePass({ old: v('old'), pass: v('new'), pass2: v('new2') });
            api.close();
            toast('合言葉を変えました');
          } catch (e) { err.textContent = e.message; } finally { b.disabled = false; }
        },
      });
      s.el.addEventListener('keydown', (e) => {   // 入れ終えて Enter（キーボードの「開く」）で変える
        if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); s.el.querySelector('.x-sheet-f .primary')?.click(); }
      });
      setTimeout(() => s.el.querySelector('[data-f="old"] input')?.focus(), 300);
    },
    install() { import('./install.js').then((m) => m.openInstall()); },
    guide() { import('./guide.js').then((m) => m.play({ again: true })).then(paint); },   // ★ 2026-12-30
    device() { import('./device.js').then((m) => m.openDevice()); },
    shop() { go('shop'); },
    exchange() { import('./wallet-sheet.js').then((m) => m.openWallet({ only: true })); },
    missions() { import('./missions.js').then((m) => m.openMissions()); },
    logbo() { Promise.all([import('./logbo.js'), loadCSS('portal/home.css')]).then(([m]) => m.openLogbo()); },
    news() { import('./news.js').then((m) => m.openNews()); },
    devnotes() { import('./devnotes.js').then((m) => m.openList()); },
    veteran() { import('./veteran.js').then((m) => m.openVeteran()); },
    mail() { import('./mail.js').then((m) => m.openMail()); },
    code() { import('./mail.js').then((m) => m.openCode()); },
    admin() { go('admin'); },
    homeDay() { prefs.setHomeDay(!prefs.homeDay()); paint(); },
    shortFx() { power.setShortFx(!store.get('shortFx')); paint(); },
    hush() { prefs.setHush(!prefs.hush()); paint(); },
    tap() { prefs.setTap({ on: !prefs.tap().on }); if (prefs.tap().on) snd.play('on'); paint(); },
    async syncNow() {
      toast('同期しています…');
      await sync.pushNow().catch(() => {});
      const ok = await sync.pullNow().then(() => true).catch(() => false);
      toast(ok && sync.getStatus() !== 'offline' ? '同期しました' : '通信できませんでした。電波のよいところで、もう一度どうぞ');
    },
    analytics() {
      const on = !store.get('analytics');
      store.set('analytics', on);
      if (on) account.analytics(true);
      toast(on ? '利用状況の送信をオンにしました' : '次の起動から送らなくなります');
      paint();
    },
    fps() {
      if (stopFps) return;
      fpsText = 'はかっています…';
      paint();
      stopFps = power.loop(() => {});
      setTimeout(() => { fpsText = power.fps + ' fps'; stopFps?.(); stopFps = null; paint(); }, 5000);
    },
    devGive() {
      wallet.add('xeva', 10000);
      wallet.add('gem', 100);
      import('../ui/earn.js').then((m) => m.earnCard({ xeva: 10000, gem: 100 }, { sub: '試験用' }));
    },
    async devAdmin() {
      const m = await import('../core/admin.js');
      await m.devSetAdmin(!admin);
      admin = await m.isAdmin();
      toast(admin ? '運営にしました（試験用）' : '運営をやめました（試験用）');
      paint();
    },
    async devReset() {
      if (await ask({ title: 'このアカウントの試験データを消す', text: '手元の試験用のアカウントとデータを消します。本物のデータには影響しません。', ok: '消す', danger: true })) { await account.devDelete(); go('title'); }
    },
  };
  const press = (k) => { const r = R[k]; if (k === 'account') open('account'); else if (r?.page) open(r.page); else if (r?.act) acts[r.act](); };

  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    if (b.matches('[data-back]')) { if (fromRoot) history.back(); else go('menu'); return; }
    if (b.matches('[data-clear]')) { Q = inp.value = ''; b.hidden = true; paintRoot(); inp.focus(); return; }
    if (sub && pg.contains(b)) return;   // 別のファイルの画面
    if (b.dataset.to) { go(b.dataset.to); return; }
    if (b.dataset.hit) { const k = b.dataset.hit, r = R[k]; if (r.p) open(r.p, k); else press(k); return; }
    if (b.dataset.pick) {
      if (b.dataset.pick === 'pmode') power.setSetting(b.dataset.v);
      if (b.dataset.pick === 'tapKind') { prefs.setTap({ kind: b.dataset.v }); snd.play('ok'); }
      paint();
      return;
    }
    const sg = b.closest('[data-seg]');
    if (sg) {
      if (sg.dataset.seg === 'theme') power.setTheme(b.dataset.v);
      if (sg.dataset.seg === 'tapVol') { prefs.setTap({ vol: Number(b.dataset.v) }); snd.play('ok'); }
      paint();
      return;
    }
    if (b.dataset.do) { acts[b.dataset.do]?.(); return; }
    if (b.dataset.r) press(b.dataset.r);
  };
  const onFind = () => { Q = inp.value; $('[data-clear]').hidden = !Q; paintRoot(); ls.scrollTop = 0; };
  el.addEventListener('click', onClick);
  inp.addEventListener('input', onFind);
  root.addEventListener('touchmove', (e) => { if (document.activeElement === inp && !e.target.closest('.mn-q')) inp.blur(); }, { passive: true });   // 結果の一覧をなぞったら、キーボードをしまう（下の行がかくれないように）
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { const h = findAll(Q); if (h.length === 1) root.querySelector('.mn-r')?.click(); else inp.blur(); } });

  inp.value = Q;
  $('[data-clear]').hidden = !Q;
  paintRoot();
  if (!page) { ls.scrollTop = rootY; fromRoot = false; }
  await paintPage(true);
  const onWide = () => { paintRoot(); paintPage(true); };
  WIDE.addEventListener('change', onWide);

  const offs = [wallet.on(paint), power.onChange(paint), sync.onStatus(paint), store.on('profile', paint), vet.onMark(paint), mail.onChange(paint), install.onChange(paint), swc.onState(paint), bond.onChange(paint), chara.onChange(paint), daily.onChange(paint), prefs.on('homeDay', paint)];
  const late = (p, name) => p.catch((e) => console.warn(name, e));
  mail.refresh();
  late(import('../core/admin.js').then((m) => m.isAdmin()).then((v) => { if (v !== admin) { admin = v; paint(); } }), 'admin');
  late(import('./news.js').then((m) => { if (gone) return; N = m; paint(); offs.push(m.onChange(paint)); m.refresh(); }), 'news');
  late(import('../core/achieve.js').then((m) => { if (gone) return; A = m; paint(); offs.push(m.onChange(paint)); }), 'achieve');
  late(import('./devnotes.js').then((m) => { if (gone) return; D = m; paint(); offs.push(m.onChange(paint)); }), 'devnotes');
  return () => { if (!location.hash.startsWith('#/menu')) { Q = ''; rootY = 0; fromRoot = false; } gone = true; stopFps?.(); sub?.(); offs.forEach((f) => f()); WIDE.removeEventListener('change', onWide); el.removeEventListener('click', onClick); };
}
