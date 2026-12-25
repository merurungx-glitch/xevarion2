// XEVARION II — 月替わりのイベント（★ 2026-12-15 ご指定：毎月のイベント。12月＝Starlit Christmas・1月＝First Sunrise）
// ・期間：公開から 12/31 23:59（日本の時刻）まで。コインはイベントごと（終わったら使えない）
// ・コインの集め方：ログイン（1日1回）・アプリで遊ぶ（1日の上限あり）・イベントのミッション・MagiCadenza の聖夜ステージ（はじめてのクリア・★3）
// ・コインの使い道：ルーレットだけ（1回 10枚）。景品は XEVA・💎・🎫
// ・限定：称号（ミッション「ルーレットを10回」）・アイコンのわく（ミッション「聖夜ステージを★3」）。わくは図鑑のアイコンのまわりに付く（上のバー・メニュー）
// ・MagiLex：期間中は XEVA が lexMul 倍（12月 2倍・1月 3倍。apps/lex の mult() が X2.event.lexMul() を読む）
// ・ホームの飾りは無し（ご回答）
// ★ キーは起動のとき（boot.js）に登録する（同期の最初の読みこみより前）。画面は portal/event.js
import * as store from './store.js';
import * as wallet from './wallet.js';
import { serverNow } from './clock.js';

store.define('evCoin', { kind: 'counter' });   // `${ev}`＝コインの残り（足す・使う）・`${ev}:earn`＝もらった合計・`${ev}:app:${日}`＝その日アプリでもらった数・`${ev}:plays`＝遊んだ回数・`${ev}:spin`＝ルーレットの回数
store.define('evGot', { kind: 'flags' });      // `${ev}:login:${日}`・`${ev}:m:${ミッション}`・`${ev}:mark:${印}`（アプリから＝cad:clear など）
store.define('iconFr', { kind: 'lww', def: null });   // アイコンのわく（null＝なし・'starlit'・'half'・'sunrise'）

const JST = 9 * 3600e3;
const dayKey = (t = serverNow()) => new Date(t + JST).toISOString().slice(0, 10);

/** イベントの一覧（新しいものを足すときはここに1つ） */
export const EVENTS = [
  {
    id: 'xmas26',
    name: 'Starlit Christmas',
    ja: 'スターリット・クリスマス',
    start: Date.parse('2026-12-15T00:00:00+09:00'),
    end: Date.parse('2026-12-31T23:59:59+09:00'),
    coin: 'スターコイン',
    coinImg: 'assets/event/starlit-xmas/coin-64.webp',
    coinBig: 'assets/event/starlit-xmas/coin-128.webp',
    banner: 'assets/event/starlit-xmas/banner-600.webp',
    bannerBig: 'assets/event/starlit-xmas/banner-1200.webp',
    lexMul: 2,
    login: 10,                 // ログイン（1日1回）
    app: 5, appDay: 20,        // アプリで遊ぶ（1回・1日の上限）
    cad: { clear: 30, s3: 20 },   // MagiCadenza の聖夜ステージ（はじめてのクリア・はじめての★3）
    spin: 10,                  // ルーレット1回のコイン
    // 景品（w＝重み・合計 100）
    wheel: [
      { k: 'x100', xeva: 100, w: 36, col: '#3d6be0' },
      { k: 'g1', gem: 1, w: 14, col: '#c8365a' },
      { k: 'x200', xeva: 200, w: 26, col: '#2f9d6a' },
      { k: 't1', ticket: 1, w: 5, col: '#7a4dd8' },
      { k: 'x500', xeva: 500, w: 10, col: '#3d6be0' },
      { k: 'g3', gem: 3, w: 6, col: '#c8365a' },
      { k: 'x2000', xeva: 2000, w: 2, col: '#d49a1c' },
      { k: 'g10', gem: 10, w: 1, col: '#d49a1c' },
    ],
    title: { id: 'ev:xmas26', name: '星夜のマエストロ', from: 'Starlit Christmas（2026年12月）のミッション「ルーレットを10回まわす」' },
    frame: { id: 'starlit', name: 'Starlit のわく', from: 'Starlit Christmas（2026年12月）のミッション「聖夜ステージを★3でクリア」' },
    missions: [
      { id: 'login3', name: 'ログインする（3日）', n: 3, of: 'login', rw: { coin: 30 } },
      { id: 'login7', name: 'ログインする（7日）', n: 7, of: 'login', rw: { gem: 5 } },
      { id: 'play10', name: 'アプリで遊ぶ（10回）', n: 10, of: 'plays', rw: { coin: 30 } },
      { id: 'play30', name: 'アプリで遊ぶ（30回）', n: 30, of: 'plays', rw: { xeva: 1000 } },
      { id: 'cad', name: 'MagiCadenza の聖夜ステージをクリア', n: 1, of: 'cad:clear', rw: { coin: 50 } },
      { id: 'cad3', name: '聖夜ステージを ★3 でクリア', n: 1, of: 'cad:s3', rw: { frame: true } },
      { id: 'spin10', name: 'ルーレットを10回まわす', n: 10, of: 'spin', rw: { title: true } },
    ],
  },
  // ★ 2026-12-21 ご指定「1月の正月イベント」（1/1 0:00〜）。育成のアイテムが集まるイベント
  {
    id: 'sunrise27',
    name: 'First Sunrise',
    ja: 'ファースト・サンライズ',
    start: Date.parse('2027-01-01T00:00:00+09:00'),
    end: Date.parse('2027-01-31T23:59:59+09:00'),
    theme: 'sun',               // 画面の色（portal/event.css の .ev-sun）
    coin: '梅花コイン',
    coinImg: 'assets/event/first-sunrise/coin-64.webp',
    coinBig: 'assets/event/first-sunrise/coin-128.webp',
    banner: 'assets/event/first-sunrise/banner-600.webp',
    bannerBig: 'assets/event/first-sunrise/banner-1200.webp',
    lexMul: 3,                  // ★ 2026-12-26 ご指定「1月のイベントでは3倍に」
    login: 10,
    app: 5, appDay: 20,
    burst: 3,                   // MagiBurst II のクエストを自分でクリアするごとのコイン（1日 burstDay まで）
    burstDay: 15,
    spin: 10,
    wheel: [
      { k: 'x300', xeva: 300, w: 30, col: '#c8364f' },
      { k: 'lv3', lvup: 3, w: 20, col: '#e0902a' },
      { k: 'g1', gem: 1, w: 12, col: '#8f2742' },
      { k: 'sk1', skup: 1, w: 12, col: '#2f7fc4' },
      { k: 'x1000', xeva: 1000, w: 12, col: '#c8364f' },
      { k: 't1', ticket: 1, w: 6, col: '#e0902a' },
      { k: 'g5', gem: 5, w: 5, col: '#8f2742' },
      { k: 'ls1', limsh: 1, w: 3, col: '#c99a1a' },
    ],
    title: { id: 'ev:sunrise27', name: '初日の出に願う人', from: 'First Sunrise（2027年1月）のミッション「ルーレットを10回まわす」' },
    frame: { id: 'sunrise', name: '初日の出のわく', from: 'First Sunrise（2027年1月）のミッション「MagiBurst II のクエストを10回クリア」' },
    missions: [
      { id: 'login3', name: 'ログインする（3日）', n: 3, of: 'login', rw: { coin: 30 } },
      { id: 'login7', name: 'ログインする（7日）', n: 7, of: 'login', rw: { skup: 3 } },
      { id: 'login15', name: 'ログインする（15日）', n: 15, of: 'login', rw: { limsh: 2 } },
      { id: 'play10', name: 'アプリで遊ぶ（10回）', n: 10, of: 'plays', rw: { lvup: 10 } },
      { id: 'play30', name: 'アプリで遊ぶ（30回）', n: 30, of: 'plays', rw: { skup: 3 } },
      { id: 'play60', name: 'アプリで遊ぶ（60回）', n: 60, of: 'plays', rw: { limsh: 2 } },
      { id: 'bst3', name: 'MagiBurst II のクエストをクリア（3回）', n: 3, of: 'n:burst', rw: { coin: 50 } },
      { id: 'bst10', name: 'MagiBurst II のクエストをクリア（10回）', n: 10, of: 'n:burst', rw: { frame: true } },
      { id: 'spin10', name: 'ルーレットを10回まわす', n: 10, of: 'spin', rw: { title: true } },
      { id: 'spin30', name: 'ルーレットを30回まわす', n: 30, of: 'spin', rw: { limsh: 1 } },
    ],
  },
];

/** いま開いているイベント（無ければ null） */
export function active(t = serverNow()) {
  return EVENTS.find((e) => t >= e.start && t <= e.end) || null;
}
const C = () => store.get('evCoin');
const G = () => store.get('evGot');
export const coins = (ev = active()) => (ev ? Math.max(0, C()[ev.id] || 0) : 0);
export const spins = (ev) => C()[ev.id + ':spin'] || 0;
export const plays = (ev) => C()[ev.id + ':plays'] || 0;
export const loginDays = (ev) => Object.keys(G()).filter((k) => k.startsWith(ev.id + ':login:')).length;
export const marked = (ev, k) => !!G()[`${ev.id}:mark:${k}`];
export const onChange = (fn) => {
  const offs = ['evCoin', 'evGot', 'iconFr'].map((k) => store.on(k, fn));
  return () => offs.forEach((f) => f());
};

const giveItems = (it) => { for (const f of wallet.FIELDS) if (it && it[f]) wallet.add(f, it[f]); };
function give(ev, n) {
  n = Math.floor(n);
  if (!ev || n <= 0) return 0;
  store.add('evCoin', ev.id, n);
  store.add('evCoin', ev.id + ':earn', n);
  return n;
}

/** ログインのコイン（1日1回）。もらえたら数を返す（0＝今日はもらった・イベントなし） */
export function dailyCoin() {
  const ev = active();
  if (!ev) return 0;
  const k = `${ev.id}:login:${dayKey()}`;
  if (G()[k]) return 0;
  store.flag('evGot', k);
  return give(ev, ev.login);
}

/** アプリで遊んだ（portal/app-host.js の「遊び終えた」）。1日の上限まで */
export function appPlayed() {
  const ev = active();
  if (!ev) return 0;
  store.add('evCoin', ev.id + ':plays', 1);
  const dk = `${ev.id}:app:${dayKey()}`;
  const today = C()[dk] || 0;
  const n = Math.min(ev.app, ev.appDay - today);
  if (n <= 0) return 0;
  store.add('evCoin', dk, n);
  return give(ev, n);
}

/** アプリからの印（MagiCadenza の聖夜ステージ：'cad:clear'・'cad:s3'）。はじめての印ならコインを渡して数を返す */
export function mark(k) {
  const ev = active();
  if (!ev || !/^[a-z0-9:]{1,24}$/.test(k)) return 0;
  const key = `${ev.id}:mark:${k}`;
  if (G()[key]) return 0;
  store.flag('evGot', key);
  const m = /^cad:(clear|s3)$/.exec(k);
  return m && ev.cad ? give(ev, ev.cad[m[1]]) : 0;
}
/** ★ 2026-12-21 数えるもの（MagiBurst II のクエストを自分でクリア＝'burst'）。回数を足して、その日の上限までコイン → もらった数 */
export function count(k) {
  const ev = active();
  if (!ev || k !== 'burst' || !ev[k]) return 0;
  store.add('evCoin', `${ev.id}:n:${k}`, 1);
  const dk = `${ev.id}:${k}:${dayKey()}`, n = Math.min(ev[k], ev[k + 'Day'] - (C()[dk] || 0));
  if (n <= 0) return 0;
  store.add('evCoin', dk, n);
  return give(ev, n);
}

// ── ミッション ──
function progress(ev, M) {
  if (M.of === 'login') return loginDays(ev);
  if (M.of === 'plays') return plays(ev);
  if (M.of === 'spin') return spins(ev);
  if (M.of.startsWith('n:')) return C()[`${ev.id}:${M.of}`] || 0;
  return marked(ev, M.of) ? 1 : 0;
}
/** [{ ...M, have, done（達成）, got（受け取りずみ） }] */
export function missions(ev = active()) {
  if (!ev) return [];
  const g = G();
  return ev.missions.map((M) => {
    const have = Math.min(M.n, progress(ev, M));
    return { ...M, have, done: have >= M.n, got: !!g[`${ev.id}:m:${M.id}`] };
  });
}
export const readyCount = (ev = active()) => missions(ev).filter((m) => m.done && !m.got).length;
/** ミッションのごほうびを受け取る。受け取れたら rw を返す */
export function claim(id) {
  const ev = active();
  const M = ev && missions(ev).find((m) => m.id === id);
  if (!M || !M.done || M.got) return null;
  store.flag('evGot', `${ev.id}:m:${M.id}`);
  const r = M.rw;
  if (r.coin) give(ev, r.coin);
  giveItems(r);
  if (r.frame) store.flag('evGot', `${ev.id}:frame`);
  if (r.title) store.flag('evGot', `${ev.id}:title`);
  return r;
}

// ── ルーレット ──
/** n 回まわす（コインが足りなければ null）。[{ 景品 }] を返す（お財布へはここで入れる） */
export function spin(n = 1) {
  const ev = active();
  if (!ev || n < 1 || coins(ev) < ev.spin * n) return null;
  store.add('evCoin', ev.id, -ev.spin * n);
  store.add('evCoin', ev.id + ':spin', n);
  const sum = ev.wheel.reduce((s, p) => s + p.w, 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    let r = Math.random() * sum;
    const p = ev.wheel.find((x) => (r -= x.w) < 0) || ev.wheel[0];
    giveItems(p);
    out.push(p);
  }
  return out;
}

// ── ★★ 2026-12-17 XEVARION HALF ANNIVERSARY（ご指定「特設ページの開設と、特別イベントの開催と、豪華な配布」・誕生日は 6/13＝半年は 12/13）──
// ・月替わりのイベント（EVENTS・ルーレット）とは別に、同じ時期に開く記念のイベント。印はすべて evGot の 'half26:…'（アカウントで同期）
//     'half26:lb:<1〜7>'＝記念ログインボーナスの n 日目を受け取った・'half26:lbd:<日>'＝その日に受け取った（1日1つ）
//     'half26:st:<アプリ>'＝スタンプ・'half26:sm:<数>'＝スタンプのごほうびを受け取った・'half26:title'／'half26:frame'＝限定の称号・わく
// ・記念ログインボーナス：7日ぶん（1日1つ・休んでも次の日はつづきから・特設ページで受け取る）
// ・スタンプラリー：期間中に9つのアプリ（★ 12-18 MagiBurst II を足した）のうち8つで遊ぶ（遊び終えた・または1分あそんだ＝portal/app-host.js）。2・4・6・8個でごほうび、8個で限定の称号とわく
// ・記念のプレゼントはメール（core/mail.js の EVENT_MAILS 'half-anniv'）。画面は portal/half.js（#/half）
export const HALF = {
  id: 'half26',
  name: 'XEVARION HALF ANNIVERSARY',
  start: Date.parse('2026-12-13T00:00:00+09:00'),
  end: Date.parse('2027-01-12T23:59:59+09:00'),
  banner: 'assets/event/half26/banner-600.webp',
  bannerBig: 'assets/event/half26/banner-1200.webp',
  face: 'assets/event/half26/face-96.webp',
  login: [{ ticket: 3 }, { xeva: 3000 }, { gem: 30 }, { ticket: 3 }, { xeva: 3000 }, { gem: 30 }, { ticket: 10 }],
  apps: ['lex', 'quiz', 'derby', 'shift', 'chain', 'gura', 'yacht', 'cadenza', 'burst'],
  stamps: [
    { n: 2, rw: { gem: 30 } },
    { n: 4, rw: { ticket: 5 } },
    { n: 6, rw: { gem: 50 } },
    { n: 8, rw: { ticket: 10, title: true, frame: true } },
  ],
  title: { id: 'ev:half26', name: '半年をともに歩んだ人', from: 'XEVARION HALF ANNIVERSARY（2026年12月〜2027年1月）のスタンプラリーをコンプリート' },
  frame: { id: 'half', name: 'HALF ANNIVERSARY のわく', from: 'XEVARION HALF ANNIVERSARY（2026年12月〜2027年1月）のスタンプラリーをコンプリート' },
};
const H = HALF.id;
export const halfOpen = (t = serverNow()) => t >= HALF.start && t <= HALF.end;
/** 記念ログインボーナス：{ idx＝受け取った日数, today＝今日もう受け取った, done＝7日ぜんぶ, can＝いま受け取れる } */
export function halfLogin() {
  const g = G();
  const idx = HALF.login.filter((_, i) => g[`${H}:lb:${i + 1}`]).length;
  const today = !!g[`${H}:lbd:${dayKey()}`];
  return { idx, today, done: idx >= HALF.login.length, can: halfOpen() && idx < HALF.login.length && !today };
}
/** 今日のぶんを受け取る（お財布へ入れる）。{ idx, items } か null */
export function claimHalfLogin() {
  const s = halfLogin();
  if (!s.can) return null;
  store.flag('evGot', `${H}:lbd:${dayKey()}`);
  store.flag('evGot', `${H}:lb:${s.idx + 1}`);
  const items = HALF.login[s.idx];
  giveItems(items);
  return { idx: s.idx, items };
}
export const stamped = (appId) => !!G()[`${H}:st:${appId}`];
export const stampCount = () => HALF.apps.filter(stamped).length;
/** スタンプを押す（期間中・はじめてのアプリだけ）。押せたら true */
export function stamp(appId) {
  if (!halfOpen() || !HALF.apps.includes(appId) || stamped(appId)) return false;
  store.flag('evGot', `${H}:st:${appId}`);
  return true;
}
/** スタンプのごほうび [{ n, rw, done, got }] */
export function halfStamps() {
  const n = stampCount(), g = G();
  return HALF.stamps.map((s) => ({ ...s, done: n >= s.n, got: !!g[`${H}:sm:${s.n}`] }));
}
export function claimHalfStamp(n) {
  const s = halfStamps().find((x) => x.n === Number(n));
  if (!halfOpen() || !s || !s.done || s.got) return null;
  store.flag('evGot', `${H}:sm:${s.n}`);
  giveItems(s.rw);
  if (s.rw.title) store.flag('evGot', `${H}:title`);
  if (s.rw.frame) store.flag('evGot', `${H}:frame`);
  return s.rw;
}
/** ホームの札の数（今日の記念ログボ ＋ 受け取れるスタンプのごほうび） */
export const halfReady = () => (halfOpen() ? (halfLogin().can ? 1 : 0) + halfStamps().filter((s) => s.done && !s.got).length : 0);

// ── 限定の称号・わく（終わったあとも残る） ──
// ★ 2026-12-17 ハーフアニバーサリー（HALF）の称号・わくも同じ並びに入れる
const LIM = () => [...EVENTS, HALF].filter((e) => serverNow() >= e.start);   // ★ 2026-12-21 始まる前のイベントのものは出さない
/** 手に入れたイベントの称号 [{ id, name, from, got }]（core/achieve.js の titles が読む） */
export function titles() {
  const g = G();
  return LIM().filter((e) => e.title).map((e) => ({ ...e.title, got: !!g[`${e.id}:title`] }));
}
/** 持っているわく [{ id, name, from, ev }] */
export function frames() {
  const g = G();
  return LIM().filter((e) => e.frame && g[`${e.id}:frame`]).map((e) => ({ ...e.frame, ev: e.id }));
}
/** ★ 2026-12-16 ご指定「イベントの称号やアイコン設定をイベント後でも可能に」：すべてのわく [{ id, name, from, ev, got }]（プロフィールの「称号」に並べる） */
export function allFrames() {
  const g = G();
  return LIM().filter((e) => e.frame).map((e) => ({ ...e.frame, ev: e.id, got: !!g[`${e.id}:frame`] }));
}
/** 付けているわく（持っていなければ null） */
export function frame() {
  const v = store.get('iconFr');
  return v && frames().some((f) => f.id === v) ? v : null;
}
export function setFrame(id) {
  if (id && !frames().some((f) => f.id === id)) return false;
  store.set('iconFr', id || null);
  return true;
}
