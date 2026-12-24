// XEVARION II — ガチャのしくみ（GRAND DEBUT GACHA ＋ 期間限定のフェス）。経緯は docs/decisions.md
// ・キャラ以外は、ジェム（gems）か育成のアイテム（ITEMS・★ 2026-12-21 ご指定）。天井のチケットは毎回＋1。凸：同じ子が出るたびに1つ・4人目で完凸（3凸）。完凸のあとに出たら限界突破の星1つ（★ 2026-12-24 ご指定・全員が完凸ならジェム overGem）
// ・天井：1回ごとに1枚 → 100枚で、そのチケットがもらえるガチャのピックアップの子1人と交換（ショップ）。期間限定＝ゴールド・いつでも＝シルバー
// ・払い方（★ 2026-12-21 ご指定）：期間限定＝限定ガチャチケット（wallet の ticket）・いつでも＝恒常ガチャチケット（ticketS）。足りないぶんはジェム
// ・最初の10連：10回目が美月（FIRST_CHAR）・1〜9回目は FIRST_EXTRA で美月以外の恒常の子
// ・期間限定のガチャには、恒常の子も合計 EXTRA で入る。期間（start〜end・日本の時刻）が終わったら一覧から消える
// ・記録 'orbit'（counter）：gold・silver＝天井のチケット／n＝ひいた回数／pt＝前のオービットの残り（ショップで引きかえ）
// ★ 数字を変えるときは各ガチャの表だけ直す（提供割合の表も同じ数字から作る）
import * as store from './store.js';
import * as wallet from './wallet.js';
import { t } from './i18n.js';
import { serverNow } from './clock.js';
import { MAX_COPIES, copies, isMax, list, setPartner } from './chara.js';

store.define('orbit', { kind: 'counter' });
store.define('gflags', { kind: 'flags' }); // welcome（リリース記念を受け取った）・firstTen（最初の10連をひいた）
store.define('glog', { kind: 'lww', def: [] });

export const GRAND_DEBUT = {
  id: 'grand-debut',
  name: 'GRAND DEBUT GACHA',
  kind: 'always',              // いつでも
  banner: 'assets/gacha/grand-debut-1200.webp',
  bannerSmall: 'assets/gacha/grand-debut-600.webp',
  // ★ 2026-12-09 ガチャの画面（相談ボード 第9回 案1 全画面スライド）：文字のロゴ（バナーから切り抜いた題字・並べて出す）・舞うもの（petal 花びら／snow 雪）
  // ★ 2026-12-10 ご指定「GRAND DEBUT GACHA バナーを新しくした・ガチャロゴも変更」：新しいバナーの王冠つきのプレート1枚（tools/build_assets.py の build_grand）
  logo: ['assets/gacha/logo-grand-debut.webp'],
  fx: 'petal',
  price: 5,                    // ジェム／1回（チケットは1枚で1回）
  charRate: 0.18,              // ★ 2026-12-02 ご指定「全体18%」（前は 5人で 10%）
  tenthRate: 1 / 3,
  pity: 100,
  overGem: 25,
  welcomeTickets: 10,
  chars: ['yuzuha', 'minase', 'miduki', 'sui', 'mana', 'sana', 'yuduki', 'rion'],   // ★ 2026-12-02 夜 莉音（全体 18% のまま＝1人 2.25%・ご回答）
  gems: [{ n: 5, p: 0.01 }, { n: 3, p: 0.02 }, { n: 1, p: 0.05 }],
  newChars: ['sana', 'yuduki', 'rion'],   // ★ 2026-12-02 夜 ご指定「莉音を前回の2人と共に NEW に」   // 新しく参戦した子（ガチャとホームのイベントの札に NEW）。前は翠・愛菜（11-25〜）
  newUntil: '2027-01-01',      // この日まで NEW を出す（日本の日付）
};

/** ★ 2026-11-29 期間限定：HOLY NIGHT FEST（Downloads の HOLY NIGHT FEST.png・左から愛菜:Christmas・美月:Christmas） */
export const HOLY_NIGHT = {
  id: 'holy-night',
  name: 'HOLY NIGHT FEST',
  kind: 'fest',                // 期間限定
  banner: 'assets/gacha/holy-night-1200.webp',
  bannerSmall: 'assets/gacha/holy-night-600.webp',
  logo: ['assets/gacha/logo-holy.webp'],
  fx: 'snow',
  price: 5,
  charRate: 0.09,              // 3人で 9%＝1人 3%（★ 2026-12-17 結月:Christmas を足した・1人の確率は前のまま）
  tenthRate: 0.3,              // 10回目は 3人で 30%＝1人 10%
  pity: 100,
  overGem: 25,
  chars: ['miduki-xmas', 'mana-xmas', 'yuduki-xmas'],   // ★ 2026-12-17 ご指定：新キャラ 結月:Christmas
  newChars: ['yuduki-xmas'],
  newUntil: '2026-12-31',
  catch: '美月・愛菜・結月が、クリスマスの衣装で登場！',   // ホームのイベントの札のひとこと
  start: '2026-11-29T00:00:00+09:00',
  end: '2027-01-01T00:00:00+09:00',   // ★ 2026-12-21 ご指定で、正月のガチャに切りかわる時刻まで延長（前は 12/25 いっぱい）。12/31 いっぱい（この時刻になったら終わり）
};

/** ★ 2026-12-21 ご指定：新春の2人。1/1 0:00 から（いただいたバナー） */
export const PLUM_BLOSSOM = {
  id: 'plum-blossom',
  name: 'Plum Blossom FEST',
  kind: 'fest',
  banner: 'assets/gacha/plum-blossom-1200.webp',
  bannerSmall: 'assets/gacha/plum-blossom-600.webp',
  logo: ['assets/gacha/logo-plum.webp'],
  fx: 'petal',
  price: 5,
  charRate: 0.06,              // 2人で 6%＝1人 3%（HOLY NIGHT FEST と同じ）
  tenthRate: 0.2,              // 10回目は 2人で 20%＝1人 10%
  pity: 100,
  overGem: 25,
  chars: ['takina', 'chihiro'],
  newChars: ['takina', 'chihiro'],
  newUntil: '2027-01-31',
  catch: '新しい仲間、たきなと千尋が新春に登場！',
  start: '2027-01-01T00:00:00+09:00',
  end: '2027-02-01T00:00:00+09:00',   // 1/31 いっぱい
};

/** ★ 2026-12-09 期間限定のガチャに入る恒常の子：確率の合計（これから足す期間限定のガチャにも自動で入る。ガチャごとに変えるなら、その表に extra: 0.04 のように書く・0 で入れない） */
const EXTRA = 0.04;
export const extraOf = (g) => (g && g.kind === 'fest' ? { rate: g.extra ?? EXTRA, chars: GRAND_DEBUT.chars } : { rate: 0, chars: [] });

/** キャラ・ジェム以外で出るアイテム（どのガチャも同じ・p＝ひく回数ぜんぶに対する確率・最後の1つ＝残りぜんぶ） */
export const ITEMS = [{ k: 'limsh', n: 1, p: 0.03 }, { k: 'skup', n: 1, p: 0.1 }, { k: 'lvup', n: 3, p: 0.25 }, { k: 'lvup', n: 1 }];

/** ガチャの一覧（ガチャの画面の並び＝期間限定を先に） */
export const GACHAS = [PLUM_BLOSSOM, HOLY_NIGHT, GRAND_DEBUT];
export const byId = (id) => GACHAS.find((g) => g.id === id) || null;
export const now = () => serverNow();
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

/** そのガチャで使うチケット（限定＝ticket・恒常＝ticketS。最初の10連がまだなら、前にもらった ticket も使える） */
export const payKinds = (g = GRAND_DEBUT) => (g.kind === 'fest' ? ['ticket'] : firstTenDone() ? ['ticketS'] : ['ticketS', 'ticket']);
/** n回ひくときの払い方：チケットを先に使い、足りないぶんをジェムで → { tk: { 種類: 枚数 }, gems } */
export function cost(n, g = GRAND_DEBUT) {
  const w = wallet.get(), tk = {};
  for (const k of payKinds(g)) { const m = Math.min(w[k], n); if (m) { tk[k] = m; n -= m; } }
  return { tk, gems: n * g.price };
}
export const shortBy = (n, g = GRAND_DEBUT) => Math.max(0, cost(n, g).gems - wallet.get().gem);
/** 天井のチケット（★ 2026-12-09）：絵は img＝小さな印・big＝カードやショップ */
export const TICKETS = {
  gold: { id: 'gold', name: 'ゴールドチケット', img: 'assets/ui/gold-128.webp', big: 'assets/ui/gold-360.webp' },
  silver: { id: 'silver', name: 'シルバーチケット', img: 'assets/ui/silver-128.webp', big: 'assets/ui/silver-360.webp' },
};
/** そのガチャでもらえるチケット（期間限定＝gold・いつでも＝silver） */
export const ticketOf = (g) => (g && g.kind === 'fest' ? 'gold' : 'silver');
/** 持っているチケットの枚数 */
export const tickets = (k) => Math.max(0, store.get('orbit')[k] || 0);
export const onTickets = (fn) => store.on('orbit', fn);
/** そのチケットで、いま交換できる子 → [{ id, g }]（開いているガチャのピックアップの子。期間限定が開いていなければ gold は空） */
export function exchangeList(k) {
  const out = [];
  for (const g of active()) if (ticketOf(g) === k) for (const id of g.chars) if (!out.some((x) => x.id === id)) out.push({ id, g });
  return out;
}
/** いま、そのチケットで交換できる子がいるか（枚数が足りていて、完凸でない子がいる） */
export const canExchange = (k) => exchangeList(k).some((x) => tickets(k) >= x.g.pity && copies(x.id) < MAX_COPIES);
/** 前のオービットの残り（★ 2026-12-09 からはふえない。ショップでチケットに引きかえる） */
export const orbit = () => Math.max(0, store.get('orbit').pt || 0);
/** オービット n 個 → ゴールド（シルバー）チケット n 枚。引きかえた数を返す */
export function swapOrbit(k, n) {
  n = Math.min(orbit(), Math.floor(Number(n) || 0));
  if (!TICKETS[k] || n <= 0) return 0;
  store.add('orbit', 'pt', -n);
  store.add('orbit', k, n);
  return n;
}
export const firstTenDone = () => !!store.get('gflags').firstTen;
export const FIRST_CHAR = 'miduki';   // ★ 2026-12-14 最初の10連で出る子（そのままパートナーになる）
export const FIRST_EXTRA = 0.03;      // ★ 2026-12-14 最初の10連の1〜9回目で、美月以外の恒常の子が出る確率（1回ごと）
export const log = () => store.get('glog') || [];

/** ひく（g＝ガチャの表・既定は GRAND DEBUT）。払えない・期間外なら null。結果の配列を返す（お財布・凸・天井・記録まで反映ずみ） */
export function pull(n, g = GRAND_DEBUT) {
  if (!isOpen(g)) return null;
  const c = cost(n, g);
  if (wallet.get().gem < c.gems) return null;
  for (const [k, m] of [...Object.entries(c.tk), ['gem', c.gems]]) wallet.spend(k, m);   // 枚数は、いまのお財布から数えたもの（かならず足りる）
  const guarantee = n === 10 && !firstTenDone();
  const X = extraOf(g);
  const oneOf = (a) => a[Math.floor(rnd() * a.length)];
  const out = [];
  for (let i = 0; i < n; i++) {
    const tenth = n === 10 && i === 9;
    const rate = tenth ? g.tenthRate : g.charRate;
    const u = rnd();
    let hit = u < rate;
    if (guarantee) {   // ★ 2026-12-14 最初の10連：10回目は美月・1〜9回目は 3% で美月以外の恒常の子・ほかはキャラ以外（キャラが出なかったときの割合のまま）
      if (tenth) { out.push({ type: 'char', id: FIRST_CHAR, g: g.id }); continue; }
      const pool = GRAND_DEBUT.chars.filter((id) => id !== FIRST_CHAR);
      if (u < FIRST_EXTRA && pool.length) { out.push({ type: 'char', id: oneOf(pool), g: g.id }); continue; }
      out.push(other(g, rnd() * Math.max(0, 1 - rate - X.rate)));
      continue;
    }
    if (hit) { out.push({ type: 'char', id: oneOf(g.chars), g: g.id }); continue; }
    // ピックアップ以外：同じ乱数のつづき（u − rate）で決める＝ふつうの回も10回目も、書いてある確率そのまま
    //   ★ 2026-12-09 期間限定のガチャの恒常の子 → ★ 2026-12-02 ジェム → アイテム
    const rest = Math.max(0, u - rate);
    if (rest < X.rate) { out.push({ type: 'char', id: oneOf(X.chars), g: g.id }); continue; }
    out.push(other(g, rest - X.rate));
  }
  store.add('orbit', ticketOf(g), n);   // 天井のチケット（ゴールドかシルバー）を1回ごとに1枚
  store.add('orbit', 'n', n);           // ひいた回数（実績）
  if (guarantee) store.flag('gflags', 'firstTen');
  const hadPartner = !!store.get('partner');
  out.forEach((r) => apply(r, g));
  if (guarantee && !hadPartner) setPartner(FIRST_CHAR);   // ★ 2026-12-14 道中でほかの子が先に出ても、パートナーは美月
  addLog(out.filter((r) => r.type === 'char'));   // 記録はキャラだけ（ジェム・チケットは「ひいた記録」に残さない）
  pulled(n);
  return out;
}

/* ガチャをひいた回数を知らせる（ミッション「ガチャを10回ひく」など・core/mission.js が聞く） */
const pullSubs = new Set();
export function onPull(fn) { pullSubs.add(fn); return () => pullSubs.delete(fn); }
function pulled(n) { for (const fn of pullSubs) { try { fn(n); } catch (e) { console.error(e); } } }

/** キャラが出なかった回の中身（v＝0 から 1−キャラの確率 までの数）：ジェムかアイテム */
function other(g, v) {
  let acc = 0;
  for (const x of g.gems || []) { acc += x.p; if (v < acc) return { type: 'gem', n: x.n, g: g.id }; }
  const x = ITEMS.find((y) => !y.p || v < (acc += y.p));
  return { type: 'item', k: x.k, n: x.n, g: g.id };
}

function apply(r, g = GRAND_DEBUT) {
  if (r.type !== 'char') { wallet.add(r.k || 'gem', r.n); return; }
  const before = copies(r.id);
  if (before >= MAX_COPIES) {   // ★ 2026-12-24 ご指定：完凸のあとは、ジェム 25 → 限界突破の星1つ（ほかの子の凸を上げられる）。画面に出ている子が全員完凸のときだけ、使い道がないのでジェム
    [r.ok, r.over] = list().every((c) => isMax(c.id)) ? ['gem', g.overGem] : ['limup', 1];
    wallet.add(r.ok, r.over);
    return;
  }
  store.add('copies', r.id, 1);
  r.isNew = before === 0;
  r.awk = before; // 1人目＝0凸
  r.max = before + 1 >= MAX_COPIES;
  if (!store.get('partner')) setPartner(r.id); // はじめての子はそのままパートナーに
}

/** 完凸のあとに出たときの印の文字（r.ok が無い＝12-24 より前の記録はジェム） */
export const overText = (r) => t(r.ok === 'limup' ? 'gacha.overS' : 'gacha.over', { n: r.over });

/** 天井の交換（ショップ）：そのガチャでもらえるチケット 100枚で、そのガチャの好きな子1人（完凸の子・期間外のガチャは選べない） */
export function exchangePity(id, g = GRAND_DEBUT) {
  if (!isOpen(g) || !g.chars.includes(id)) return null;
  const k = ticketOf(g);
  if (tickets(k) < g.pity || copies(id) >= MAX_COPIES) return null;
  store.add('orbit', k, -g.pity);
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
  const gems = (g.gems || []).map((x) => ({ n: x.n, p: x.p }));   // ★ 2026-12-02 ジェム（ふつうも10回目も同じ確率）
  const X = extraOf(g), sum = (a) => a.reduce((s, x) => s + (x.p || 0), 0);
  const left = 1 - X.rate - sum(gems) - sum(ITEMS);
  return {
    each: g.charRate / g.chars.length,
    eachTenth: g.tenthRate / g.chars.length,
    gems,
    extra: X.rate ? { rate: X.rate, each: X.rate / X.chars.length, chars: X.chars } : null,   // ★ 2026-12-09 期間限定のガチャの恒常の子（ふつうも10回目も同じ）
    items: ITEMS.map((x) => ({ k: x.k, n: x.n, p: x.p || left - g.charRate, q: x.p || left - g.tenthRate })),   // q＝10回目
  };
}

/** リリース記念（アカウントを作ったときに1回だけ） */
export function grantWelcome() {
  if (store.get('gflags').welcome) return false;
  wallet.add('ticketS', GRAND_DEBUT.welcomeTickets);
  store.flag('gflags', 'welcome');
  return true;
}
