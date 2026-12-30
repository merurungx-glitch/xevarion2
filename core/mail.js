// XEVARION II — メール（受け取り期限つき）とコード入力（段階2・2026-11-24）
// ・メールは運営が管理画面（portal/admin.js）から送る：
//     みんなへ＝mail/all/<id>（サインインした人はだれでも読める）・ひとりへ＝mail/to/<ID>/<id>（本人だけ読める）
//     形：{ at, title, body?, items: { xeva?, gem?, ticket? }, until?（ミリ秒・過ぎたら受け取れない＝出さない） }
// ・コードは運営が作る：codes/<コード>（A〜Z と 0〜9 の4〜16文字）＝ { at, title?, items, until? }。コードを知っている人だけが読める（一覧は運営だけ）
// ・受け取った印はアカウントで同期：mailgot（flags：'a:<id>'＝みんなへ・'t:<id>'＝ひとりへ）・codegot（flags：コード）。1つのアカウントで1回
// ・受け取る前にクラウドの最新を読む（ほかの端末で受け取りずみなら二度もらわない）。書いたらすぐ送る
// ・メールの一覧は、ホームやメールの板を開いたときに読む（5分に1回まで）。この端末に写し（mailCache）を持つ（電波がなくても前に読んだぶんは出る）
// ・キーは boot.js でこのファイルを読みこんで、同期の最初の読みこみより前に登録する
import * as store from './store.js';
import * as wallet from './wallet.js';
import * as sync from './sync.js';
import * as account from './account.js';
import { backend } from './backend/index.js';
import { serverNow } from './clock.js';

store.define('mailgot', { kind: 'flags' });
store.define('codegot', { kind: 'flags' });
store.define('mailCache', { scope: 'user', sync: false }); // 読んだメールの写し（このアカウント・この端末だけ）

const ID_RE = /^[A-Za-z0-9_-]{4,40}$/;
export const CODE_RE = /^[A-Z0-9]{4,16}$/;
/** コードの書き方をそろえる（大文字・空白とハイフンをとる） */
export const normCode = (s) => String(s ?? '').toUpperCase().replace(/[\s\-ー－]/g, '');

/** もらえるものを数だけにそろえる（お財布にあるものの、正の整数だけ） */
export function normItems(o) {
  const out = {};
  for (const k of wallet.FIELDS) {
    const n = Math.floor(Number(o && o[k]) || 0);
    if (n > 0) out[k] = Math.min(n, 1e9);
  }
  return out;
}
function parse(prefix, obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj).map(([id, m]) => {
    if (!ID_RE.test(id) || !m || typeof m.title !== 'string' || !Number.isFinite(Number(m.at))) return null;
    const items = normItems(m.items);
    if (!Object.keys(items).length) return null;
    return {
      key: `${prefix}:${id}`, id, to: prefix === 't', at: Number(m.at),
      title: m.title.slice(0, 80), body: typeof m.body === 'string' ? m.body.slice(0, 2000) : '',
      items, until: Number(m.until) || 0,
    };
  }).filter(Boolean);
}

// ── 版といっしょに配るメール（★ 2026-12-01 ⑦）──
// ご指定「正式リリース記念に 7,000 XEVA と 200 ジェムを全員へ（メールで）」・ご回答「受け取り期限は 12/31（木）23:59 まで」
// ・Firebase の mail/all に書かずに（運営が公開版でサインインしなくても）、どの端末でも同じメールができる（誕生日のメールと同じ作り）
// ・key は 'e:<id>'（受け取った印は mailgot＝アカウントで同期・1つのアカウントで1回）。at より前は出さない・until を過ぎたら消える
// ・期限までに新しく始めた人も受け取れる。★ at は送る版の公開の時刻（先の時刻にしない＝docs/release.md）
const jst = (s) => Date.parse(s.replace(' ', 'T') + ':00+09:00');
export const EVENT_MAILS = [
  {
    id: 'release-100', at: jst('2026-12-02 00:35'), until: jst('2027-01-01 00:00'),   // at＝VER 1.1.0（2026-12-02-1）を送った時刻
    title: '正式リリース記念プレゼント',
    body: 'XEVARION II は β版を終えて、正式版（VER 1.0.0）になりました。いつも遊んでくださって、ありがとうございます。\n記念に、みなさんへ 7,000 XEVA と 💎200 をお届けします。ガチャやショップで使ってください。\n受け取り期限は 12/31（木）23:59 です。\nNGX × ISHIDA Production',
    items: { xeva: 7000, gem: 200 },
  },
  {
    id: 'jef-kashima-1207', at: jst('2026-12-07 01:55'), until: jst('2027-01-01 00:00'),
    title: 'ジェフ千葉 勝利記念プレゼント',
    body: 'ジェフユナイテッド市原・千葉が、鹿島アントラーズに 3-2 で勝利しました！\n勝利を記念して、みなさんへ 3,000 XEVA をお届けします。\n受け取り期限は 12/31（木）23:59 です。\nNGX × ISHIDA Production',
    items: { xeva: 3000 },
  },
  {
    id: 'jef-kyoto-1215', at: jst('2026-12-15 02:45'),
    until: jst('2027-01-01 00:00'),
    title: 'ジェフ千葉 勝利記念プレゼント',
    body: 'ジェフユナイテッド市原・千葉が、京都サンガF.C.に 3-1 で勝利しました！\n勝利を記念して、みなさんへ 3,000 XEVA をお届けします。\n受け取り期限は 12/31（木）23:59 です。\nNGX × ISHIDA Production',
    items: { xeva: 3000 },
  },
  // これからのサッカーの配布は、管理画面の「サッカーの勝利記念」でできる
  {
    id: 'jef-cosaka-1219', at: jst('2026-12-21 01:44'),
    until: jst('2027-02-01 00:00'),
    title: 'ジェフ千葉 勝利記念プレゼント',
    body: 'ジェフユナイテッド市原・千葉が、セレッソ大阪に 1-0 で勝利しました！\n勝利を記念して、みなさんへ 3,000 XEVA をお届けします。\n受け取り期限は 1/31（日）23:59 です。\nNGX × ISHIDA Production',
    items: { xeva: 3000 },
  },
  // ★ 2026-12-22 ご指定「有馬記念などの重賞があるので、2,000 XEVA 分の馬券チケットを10枚」（受け取り期限 1/31・使う期限は無し）
  {
    id: 'derby-ticket-1222', at: jst('2026-12-22 01:37'), until: jst('2027-02-01 00:00'),
    title: '有馬記念 記念プレゼント',
    body: '12/26（土）はホープフルステークス、12/27（日）は有馬記念です。\n記念に、MagiDerby で使える馬券チケットを10枚お届けします。\n1枚で 2,000 XEVA 分の馬券が買えます。当たったときの払い戻しは、XEVA で買ったときと同じです。\n受け取り期限は 1/31（日）23:59 です。\nNGX × ISHIDA Production',
    items: { dtk: 10 },
  },
  {
    id: 'half-anniv', at: jst('2026-12-18 11:33'),
    until: jst('2027-01-13 00:00'),
    title: 'HALF ANNIVERSARY 記念プレゼント',
    body: 'XEVARION は 6/13 の誕生から半年をむかえました。いつも遊んでくださって、本当にありがとうございます。\n感謝の気持ちをこめて、みなさんへ 💎300・🎫10・10,000 XEVA をお届けします。\n特設ページでは、記念ログインボーナスとスタンプラリーも開催中です（1/12 まで）。\n受け取り期限は 1/12（火）23:59 です。\nNGX × ISHIDA Production',
    items: { xeva: 10000, gem: 300, ticket: 10 },
  },
  // ★ 2026-12-30 ご依頼「レガレイラとフォーエバーヤングのラストランを終えたのでお疲れ様の配布を」：1頭につき 5,000 XEVA と馬券チケット5枚
  {
    id: 'derby-thanks-1231', at: jst('2026-12-31 01:55'), until: jst('2027-02-01 00:00'),
    title: 'レガレイラ・フォーエバーヤング お疲れさま',
    body: '12/27（日）の有馬記念でレガレイラが、12/29（火）の東京大賞典でフォーエバーヤングが、それぞれ最後のレースを走り終えました。\nレガレイラは、ホープフルステークス・有馬記念・エリザベス女王杯と、GⅠ を3つ。フォーエバーヤングは、日本の馬でいちばん多い、海外の GⅠ を4つ。たくさんの走りを、ありがとうございました。\n2頭への「お疲れさま」の気持ちをこめて、みなさんへ 10,000 XEVA と、MagiDerby で使える馬券チケット10枚（1枚で 2,000 XEVA 分）をお届けします。\n受け取り期限は 1/31（日）23:59 です。\nNGX × ISHIDA Production',
    items: { xeva: 10000, dtk: 10 },
  },
  // ★ 2026-12-28 ご指定「1/1の0:00に新年として豪華な配布を」（ジェムは「少し多すぎ？」で 500 → 300）：時刻になったら、自動でとどく（新春のごあいさつ＝portal/newyear.js のおわりでも受け取れる）
  {
    id: 'newyear27', at: jst('2027-01-01 00:00'), until: jst('2027-02-01 00:00'),
    title: 'お年玉 2027',
    body: 'あけましておめでとうございます。\n昨年は XEVARION II で遊んでくださって、本当にありがとうございました。\n新しい年のはじまりに、みなさんへ 💎300・🎫20・20,270 XEVA と、育成アイテム（レベルアップクリスタル100・スキルアップの書10・限界突破の星1）をお届けします。\n今年も、どうぞよろしくお願いします。\n受け取り期限は 1/31（日）23:59 です。\nNGX × ISHIDA Production',
    items: { xeva: 20270, gem: 300, ticket: 20, lvup: 100, skup: 10, limup: 1 },
  },
];
function eventMails(now) {
  return EVENT_MAILS.filter((m) => now >= m.at && (!m.until || now < m.until))
    .map((m) => ({ key: `e:${m.id}`, id: m.id, to: false, at: m.at, until: m.until || 0, title: m.title, body: m.body, items: normItems(m.items), from: null }));
}

// ── メール ──
// ★ 2026-11-30 段階3：この端末で作るメール（誕生日）。core/bond.js が読みこまれたときに addLocal で渡す（起動の読みこみを軽くするため、ここからは読まない）
// ★ 2026-12-01：作り手を1つから「いくつでも」に（版といっしょに配るメール eventMails ＋ 誕生日）
const locals = new Set([eventMails]);
export function addLocal(fn) { if (typeof fn === 'function') { locals.add(fn); emit(); } }
const subs = new Set();
let raw = null; // { all, to }（読めたもの）
let rawUid = null;
let last = 0;
let fetching = null;
let failUid = null; // ★ 2026-12-01 段階5：読めなかった（通信できない）アカウント
const emit = () => { for (const fn of [...subs]) fn(); };

/** 受け取れる期間のメール（新しい順）。claimed＝受け取りずみ */
export function list() {
  const uid = store.userId();
  if (!uid) return [];
  const r = rawUid === uid && raw ? raw : store.get('mailCache') || {};
  const got = store.get('mailgot');
  const now = serverNow();
  // ★ 2026-11-30 段階3：誕生日のメール（その子の誕生日・あなたの誕生日）はこの端末で作って混ぜる（key は 'b:<子>-<年>'・'p:<年>'）
  return [...parse('a', r.all), ...parse('t', r.to), ...[...locals].flatMap((f) => f(now))]
    .filter((m) => !m.until || m.until > now)
    .map((m) => ({ ...m, claimed: !!got[m.key] }))
    .sort((a, b) => b.at - a.at);
}
/** ★ 2026-12-01 段階5：メールの板の見せ方。'loading'＝はじめて読んでいる（写しもない）・'off'＝読めなかった（写しもない）・'ok' */
export function state() {
  const uid = store.userId();
  if (!uid || rawUid === uid || store.get('mailCache')) return 'ok';
  if (fetching) return 'loading';
  return failUid === uid ? 'off' : 'ok';
}
/** 受け取れる（まだ受け取っていない）数 */
export const ready = (l = list()) => l.filter((m) => !m.claimed).length;
/** メールか受け取った印が変わったら知らせる。止める関数を返す */
export function onChange(fn) {
  subs.add(fn);
  const off = store.on('mailgot', fn);
  return () => { subs.delete(fn); off(); };
}

/** クラウドのメールを読みなおす。5分に1回まで（force で今すぐ） */
export function refresh({ force = false } = {}) {
  const uid = store.userId();
  const me = account.current();
  if (!uid || !me) return Promise.resolve(false);
  if (fetching) return fetching;
  if (!force && rawUid === uid && Date.now() - last < 300000) return Promise.resolve(false);
  fetching = (async () => {
    try {
      const be = await backend();
      const get = (p) => Promise.race([be.rt.get(p), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))]);
      const [all, to] = await Promise.all([get('mail/all'), get(`mail/to/${me.id}`)]);
      if (store.userId() !== uid) return false;
      raw = { all: all || {}, to: to || {} };
      rawUid = uid;
      failUid = null;
      last = Date.now();
      store.set('mailCache', raw);
      emit();
      return true;
    } catch (e) {
      console.warn('mail: 読めませんでした', e);
      failUid = uid;
      return false;
    } finally { fetching = null; emit(); }
  })();
  return fetching;
}

/** ★ 2026-12-16 受け取る前の読みなおし：通信がないときは読まない・遅いときは 3.5秒で写し（mailCache）のまま進む */
function refreshQuick() {
  if (navigator.onLine === false) return Promise.resolve(false);
  return Promise.race([refresh({ force: true }), new Promise((r) => setTimeout(() => r(false), 3500))]);
}

/** 1つ受け取る。受け取れたら items・だめなら null */
export async function claim(key) {
  const uid = store.userId();
  if (!uid) return null;
  await sync.pullQuick().catch(() => false);
  await refreshQuick(); // 消されたメール・期限を最新に（読めなければ写しで・★ 通信がないときは待たない）
  const m = list().find((x) => x.key === key);
  if (!m || m.claimed || store.userId() !== uid) return null;
  store.flag('mailgot', m.key);
  give(m.items);
  sync.pushNow().catch(() => {});
  return m.items;
}
/** 受け取れるものを全部。もらったものの合計を返す（なければ {}） */
export async function claimAll() {
  const uid = store.userId();
  if (!uid) return {};
  await sync.pullQuick().catch(() => false);
  await refreshQuick();
  if (store.userId() !== uid) return {};
  const sum = {};
  for (const m of list()) {
    if (m.claimed) continue;
    store.flag('mailgot', m.key);
    give(m.items);
    for (const [k, n] of Object.entries(m.items)) sum[k] = (sum[k] || 0) + n;
  }
  if (Object.keys(sum).length) sync.pushNow().catch(() => {});
  return sum;
}

// ── コード入力 ──
/**
 * コードを入れて受け取る。
 * @returns {Promise<{ok:true, items, title}|{ok:false, code}>} code：'format'・'done'（このアカウントは受け取りずみ）・'notfound'・'expired'・'network'・'denied'
 */
export async function redeem(input) {
  const uid = store.userId();
  if (!uid) return { ok: false, code: 'no-auth' };
  const c = normCode(input);
  if (!CODE_RE.test(c)) return { ok: false, code: 'format' };
  await sync.pullNow().catch(() => false);
  if (store.get('codegot')[c]) return { ok: false, code: 'done' };
  const be = await backend();
  let v;
  try { v = await be.rt.get(`codes/${c}`); } catch (e) {
    return { ok: false, code: /permission|denied/i.test(String(e?.code || e?.message || '')) ? 'denied' : 'network' };
  }
  if (!v || typeof v !== 'object') return { ok: false, code: 'notfound' };
  if (Number(v.until) && Number(v.until) <= serverNow()) return { ok: false, code: 'expired' };
  const items = normItems(v.items);
  if (!Object.keys(items).length) return { ok: false, code: 'notfound' };
  if (store.userId() !== uid) return { ok: false, code: 'no-auth' };
  if (store.get('codegot')[c]) return { ok: false, code: 'done' };
  store.flag('codegot', c);
  give(items);
  sync.pushNow().catch(() => {});
  return { ok: true, items, title: typeof v.title === 'string' ? v.title.slice(0, 60) : '' };
}

function give(items) { for (const [k, n] of Object.entries(items || {})) wallet.add(k, n); }
