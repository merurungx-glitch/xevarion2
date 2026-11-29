// XEVARION II — ガチャのしくみ（GRAND DEBUT GACHA ＋ 期間限定のフェス）
// ・みんなまとめて（案1）：キャラ 6%（3人で等分）・10連の10回目は 20%
//   ★ 2026-11-25 第7回：翠・愛菜を足して5人（G1）。1人あたりはいまと同じ 2%（10回目 6.7%）になるよう、キャラ 10%・10回目 1/3 に上げた
// ・それ以外は何も出ない（オービット＋1 だけ）。★ 2026-11-24 第5回の相談で決定（前は XEVA 200〜5,000＝平均 約610 が戻っていた）
// ・天井：1回ごとにオービット1つ → 100 で好きな子1人
// ・凸：4人目で完凸（3凸・★ 2026-11-25 ご指定で 4凸→3凸）。完凸のあとに出たらジェム25 に変わる
// ・最初の10連は、キャラが1人かならず出る（どのガチャでも・最初の1回だけ）
// ★ 2026-11-29 ご指定：期間限定の HOLY NIGHT FEST（美月:Christmas・愛菜:Christmas＝別仕様の2人）を足した → ガチャは GACHAS の表で複数
//   ・フェスは 1人あたり 3%（GRAND DEBUT の 1.5倍）・10回目は 1人 10%。値段・天井・完凸のあとのジェムは同じ
//   ・オービット（天井）はガチャ共通（どのガチャでひいてもたまる・なくならない）。交換できる子は、交換するガチャの子
//   ・期間（start〜end・日本の時刻）が終わったフェスは一覧から消え、ひけない・交換できない（出た子はそのまま）
// ★ 数字は叩き台。変えるときは各ガチャの表（GRAND_DEBUT・HOLY_NIGHT）だけ直せばよい（提供割合の表も同じ数字から作る）
import * as store from './store.js';
import * as wallet from './wallet.js';
import { serverNow } from './clock.js';
import { MAX_COPIES, copies, setPartner } from './chara.js';

store.define('orbit', { kind: 'counter' });
store.define('gflags', { kind: 'flags' }); // welcome（リリース記念を受け取った）・firstTen（最初の10連をひいた）
store.define('glog', { kind: 'lww', def: [] });

export const GRAND_DEBUT = {
  id: 'grand-debut',
  name: 'GRAND DEBUT GACHA',
  kind: 'always',              // いつでも
  banner: 'assets/gacha/grand-debut-1200.webp',
  bannerSmall: 'assets/gacha/grand-debut-600.webp',
  price: 5, // ジェム／1回（ガチャチケットは1枚で1回）
  charRate: 0.1,
  tenthRate: 1 / 3,
  pity: 100,
  overGem: 25,
  welcomeTickets: 10,
  chars: ['yuzuha', 'minase', 'miduki', 'sui', 'mana'],
  newChars: ['sui', 'mana'],   // 新しく参戦した子（ガチャとホームのイベントの札に NEW）
  newUntil: '2026-12-25',      // この日まで NEW を出す（日本の日付）
};

/** ★ 2026-11-29 期間限定：HOLY NIGHT FEST（Downloads の HOLY NIGHT FEST.png・左から愛菜:Christmas・美月:Christmas） */
export const HOLY_NIGHT = {
  id: 'holy-night',
  name: 'HOLY NIGHT FEST',
  kind: 'fest',                // 期間限定
  banner: 'assets/gacha/holy-night-1200.webp',
  bannerSmall: 'assets/gacha/holy-night-600.webp',
  price: 5,
  charRate: 0.06,              // 2人で 6%＝1人 3%
  tenthRate: 0.2,              // 10回目は 2人で 20%＝1人 10%
  pity: 100,
  overGem: 25,
  chars: ['miduki-xmas', 'mana-xmas'],
  catch: '美月と愛菜が、クリスマスの衣装で登場！',   // ホームのイベントの札のひとこと
  start: '2026-11-29T00:00:00+09:00',
  end: '2026-12-26T00:00:00+09:00',   // 12/25 いっぱい（この時刻になったら終わり）
};

/** ガチャの一覧（ガチャの画面の並び＝期間限定を先に） */
export const GACHAS = [HOLY_NIGHT, GRAND_DEBUT];
export const byId = (id) => GACHAS.find((g) => g.id === id) || null;
const now = () => serverNow();
/** いまひけるか（期間のないガチャはいつでも） */
export function isOpen(g, at = now()) {
  if (!g) return false;
  if (g.start && at < Date.parse(g.start)) return false;
  if (g.end && at >= Date.parse(g.end)) return false;
  return true;
}
/** いまひけるガチャ（並びは GACHAS の順） */
export const active = (at = now()) => GACHAS.filter((g) => isOpen(g, at));
/** 終わる時刻の1分前（「12/25 23:59 まで」の表示用・ミリ秒）。期間のないガチャは null */
export const lastMinute = (g) => (g && g.end ? Date.parse(g.end) - 60e3 : null);
/** 「12/25（木）23:59」（日本の時刻・ms はミリ秒） */
export function untilStr(ms) {
  const d = new Date(ms + 9 * 3600e3);
  const wd = '日月火水木金土'[d.getUTCDay()];
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${wd}）${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
/** そのキャラが出るガチャ（一覧の順で最初のもの・ひけるものを先に） */
export function gachaOf(charId) {
  const has = (g) => g.chars.includes(charId);
  return active().find(has) || GACHAS.find(has) || null;
}

const rnd = () => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
};

/** n回ひくときの払い方：チケットを先に使い、足りないぶんをジェムで（値段はどのガチャも同じ） */
export function cost(n, g = GRAND_DEBUT) {
  const tickets = Math.min(wallet.get().ticket, n);
  return { tickets, gems: (n - tickets) * g.price };
}
export const shortBy = (n, g = GRAND_DEBUT) => Math.max(0, cost(n, g).gems - wallet.get().gem);
export const orbit = () => Math.max(0, store.get('orbit').pt || 0);
export const firstTenDone = () => !!store.get('gflags').firstTen;
export const log = () => store.get('glog') || [];

/** ひく（g＝ガチャの表・既定は GRAND DEBUT）。払えない・期間外なら null。結果の配列を返す（お財布・凸・天井・記録まで反映ずみ） */
export function pull(n, g = GRAND_DEBUT) {
  if (!isOpen(g)) return null;
  const c = cost(n, g);
  if (wallet.get().gem < c.gems) return null;
  if (c.tickets && !wallet.spend('ticket', c.tickets)) return null;
  if (c.gems && !wallet.spend('gem', c.gems)) {
    wallet.add('ticket', c.tickets);
    return null;
  }
  const guarantee = n === 10 && !firstTenDone();
  const out = [];
  for (let i = 0; i < n; i++) {
    const tenth = n === 10 && i === 9;
    let hit = rnd() < (tenth ? g.tenthRate : g.charRate);
    if (guarantee && tenth && !out.some((r) => r.type === 'char')) hit = true;
    out.push(hit ? { type: 'char', id: g.chars[Math.floor(rnd() * g.chars.length)], g: g.id } : { type: 'orbit' });
  }
  store.add('orbit', 'pt', n);
  if (guarantee) store.flag('gflags', 'firstTen');
  out.forEach((r) => apply(r, g));
  addLog(out.filter((r) => r.type === 'char'));   // 記録はキャラだけ（キャラ以外は何も出ないので）
  pulled(n);
  return out;
}

/* ガチャをひいた回数を知らせる（ミッション「ガチャを10回ひく」など・core/mission.js が聞く） */
const pullSubs = new Set();
export function onPull(fn) { pullSubs.add(fn); return () => pullSubs.delete(fn); }
function pulled(n) { for (const fn of pullSubs) { try { fn(n); } catch (e) { console.error(e); } } }

function apply(r, g = GRAND_DEBUT) {
  if (r.type === 'orbit') return;                                 // キャラ以外：オービット（上でまとめて足した）だけ
  if (r.type === 'xeva') { wallet.add('xeva', r.n); return; }     // （2026-11-24 より前の記録の形）
  const before = copies(r.id);
  if (before >= MAX_COPIES) { r.over = g.overGem; wallet.add('gem', g.overGem); return; }
  store.add('copies', r.id, 1);
  r.isNew = before === 0;
  r.awk = before; // 1人目＝0凸
  r.max = before + 1 >= MAX_COPIES;
  if (!store.get('partner')) setPartner(r.id); // はじめての子はそのままパートナーに
}

/** 天井：オービット100 で、そのガチャの好きな子1人（完凸の子・期間外のガチャは選べない） */
export function exchangePity(id, g = GRAND_DEBUT) {
  if (!isOpen(g) || !g.chars.includes(id)) return null;
  if (orbit() < g.pity || copies(id) >= MAX_COPIES) return null;
  store.add('orbit', 'pt', -g.pity);
  const r = { type: 'char', id, pity: true, g: g.id };
  apply(r, g);
  addLog([r]);
  return r;
}

function addLog(rs) {
  if (!rs.length) return;
  const at = Date.now();
  const items = rs.map((r) => ({ ...r, at })).reverse();
  store.set('glog', [...items, ...log()].slice(0, 50));
}

/** 新しく参戦した子か（GRAND DEBUT のバナーとホームのイベントの札の NEW）。日付は日本の日付で newUntil まで */
const jstDay = () => new Date(now() + 9 * 3600e3).toISOString().slice(0, 10);
export const isNew = (id, g = GRAND_DEBUT) => !!g.newChars?.includes(id) && jstDay() <= g.newUntil;
export const newChars = (g = GRAND_DEBUT) => (g.newChars || []).filter((id) => isNew(id, g));
/** ホームのサブの「おまかせ」で先に見せる子：いま開いているフェスの子 → GRAND DEBUT の NEW の子 */
export function freshChars() {
  const fest = active().filter((g) => g.kind === 'fest').flatMap((g) => g.chars);
  return [...new Set([...fest, ...newChars()])];
}

/** 提供割合（表と見出しは必ずここから作る） */
export function rates(g = GRAND_DEBUT) {
  return {
    each: g.charRate / g.chars.length,
    eachTenth: g.tenthRate / g.chars.length,
    miss: 1 - g.charRate,          // キャラ以外（何も出ない・オービット＋1 だけ）
    missTenth: 1 - g.tenthRate,
  };
}

/** リリース記念（アカウントを作ったときに1回だけ） */
export function grantWelcome() {
  if (store.get('gflags').welcome) return false;
  wallet.add('ticket', GRAND_DEBUT.welcomeTickets);
  store.flag('gflags', 'welcome');
  return true;
}
