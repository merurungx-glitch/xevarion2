// XEVARION II — ガチャのしくみ（GRAND DEBUT GACHA ＋ 期間限定のフェス）
// ・みんなまとめて（案1）：キャラ 6%（3人で等分）・10連の10回目は 20%
//   ★ 2026-11-25 第7回：翠・愛菜を足して5人（G1）。1人あたりはいまと同じ 2%（10回目 6.7%）になるよう、キャラ 10%・10回目 1/3 に上げた
// ・それ以外は何も出ない（天井のチケット＋1 だけ）。★ 2026-11-24 第5回の相談で決定（前は XEVA 200〜5,000＝平均 約610 が戻っていた）
// ・天井：1回ごとに天井のチケット1枚 → 100枚で好きな子1人（下の ★ 2026-12-09）
// ・凸：4人目で完凸（3凸・★ 2026-11-25 ご指定で 4凸→3凸）。完凸のあとに出たらジェム25 に変わる
// ・最初の10連は、キャラが1人かならず出る（どのガチャでも・最初の1回だけ）
//   ★ 2026-12-14 ご指定「最初に入手できるキャラを美月に固定」：最初の10連は 10回目が美月（FIRST_CHAR）・パートナーも美月
//     同日ご指定「はじめの10連でも道中で恒常キャラが少しの確率で出るように」：1〜9回目は1回ごとに FIRST_EXTRA（3%）で美月以外の恒常の子・ほかはジェムかチケット
// ★ 2026-11-29 ご指定：期間限定の HOLY NIGHT FEST（美月:Christmas・愛菜:Christmas＝別仕様の2人）を足した → ガチャは GACHAS の表で複数
//   ・フェスは 1人あたり 3%（GRAND DEBUT の 1.5倍）・10回目は 1人 10%。値段・天井・完凸のあとのジェムは同じ
//   ・（前は、オービット〔天井〕がガチャ共通だった → ★ 2026-12-09 からゴールド・シルバーの2つ）
//   ・期間（start〜end・日本の時刻）が終わったフェスは一覧から消え、ひけない・交換できない（出た子はそのまま）
// ★ 2026-12-02 ご指定：GRAND DEBUT に紗奈・結月を足して7人・**キャラ全体 18%**（1人 約2.57%・10回目は前のまま全体 1/3）。
//   **キャラが出なかったときに、低い確率でジェム 1・3・5 個**（gems の表＝ひいた回数ぜんぶに対する確率：💎5 1%・💎3 2%・💎1 5%）。
//   ジェムの回も天井のチケットは +1（どの回も +1）。ひいた記録（glog）はキャラだけのまま
// ★★ 2026-12-09 ご指定：天井は オービット（ガチャ共通）をやめて、ゴールドチケットとシルバーチケットの2つに
//   ・期間限定のガチャ（kind: 'fest'）＝ゴールドチケット（期間限定のガチャ全部で共通・ガチャが終わってもなくならない）
//   ・GRAND DEBUT GACHA（kind: 'always'）＝シルバーチケット
//   ・1回ひくごとに1枚（キャラが出た回も）・100枚で、そのチケットがもらえるガチャ（いま開いているもの）のピックアップの子1人と交換＝ホームのショップ（portal/shop.js）
//   ・前のオービットの残りはなくさない：ショップで1つ＝1枚、ゴールドかシルバーに引きかえられる（swapOrbit）
//   ・記録は前と同じキー 'orbit'（counter）の中の欄：gold・silver＝枚数／n＝ひいた回数（1.7.0 から・実績「ガチャ」で使う）／pt＝前のオービット（1.6.0 までは1回 +1）
// ★ 2026-12-09 ご指定「期間限定ガチャの中に、恒常キャラをあまり高すぎない確率で」：期間限定のガチャに、恒常の子（GRAND DEBUT GACHA の全員）を合計 4%（EXTRA）で入れた。
//   ピックアップの確率はそのまま（何も出なかった回から 4% を分ける）・10連の10回目も同じ 4%・ゴールドチケットの交換はピックアップの子だけ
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
  // ★ 2026-12-09 ガチャの画面（相談ボード 第9回 案1 全画面スライド）：文字のロゴ（バナーから切り抜いた題字・並べて出す）・舞うもの（petal 花びら／snow 雪）
  // ★ 2026-12-10 ご指定「GRAND DEBUT GACHA バナーを新しくした・ガチャロゴも変更」：新しいバナーの王冠つきのプレート1枚（tools/build_assets.py の build_grand）
  logo: ['assets/gacha/logo-grand-debut.webp'],
  fx: 'petal',
  price: 5, // ジェム／1回（ガチャチケットは1枚で1回）
  charRate: 0.18,              // ★ 2026-12-02 ご指定「全体18%」（前は 5人で 10%）
  tenthRate: 1 / 3,
  pity: 100,
  overGem: 25,
  welcomeTickets: 10,
  chars: ['yuzuha', 'minase', 'miduki', 'sui', 'mana', 'sana', 'yuduki', 'rion'],   // ★ 2026-12-02 夜 莉音（全体 18% のまま＝1人 2.25%・ご回答）
  gems: [{ n: 5, p: 0.01 }, { n: 3, p: 0.02 }, { n: 1, p: 0.05 }],   // ★ 2026-12-02 キャラ以外で低い確率のジェム（ひく回数ぜんぶに対する確率）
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
  newUntil: '2026-12-26',
  catch: '美月・愛菜・結月が、クリスマスの衣装で登場！',   // ホームのイベントの札のひとこと
  start: '2026-11-29T00:00:00+09:00',
  end: '2026-12-26T00:00:00+09:00',   // 12/25 いっぱい（この時刻になったら終わり）
};

/** ★ 2026-12-09 期間限定のガチャに入る恒常の子：確率の合計（これから足す期間限定のガチャにも自動で入る。ガチャごとに変えるなら、その表に extra: 0.04 のように書く・0 で入れない） */
const EXTRA = 0.04;
export const extraOf = (g) => (g && g.kind === 'fest' ? { rate: g.extra ?? EXTRA, chars: GRAND_DEBUT.chars } : { rate: 0, chars: [] });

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
  if (c.tickets && !wallet.spend('ticket', c.tickets)) return null;
  if (c.gems && !wallet.spend('gem', c.gems)) {
    wallet.add('ticket', c.tickets);
    return null;
  }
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
      const gem = gemOf(g, rnd() * Math.max(0, 1 - rate - X.rate));
      out.push(gem ? { type: 'gem', n: gem, g: g.id } : { type: 'tk', g: g.id });
      continue;
    }
    if (hit) { out.push({ type: 'char', id: oneOf(g.chars), g: g.id }); continue; }
    // ピックアップ以外：同じ乱数のつづき（u − rate）で決める＝ふつうの回も10回目も、書いてある確率そのまま
    //   ★ 2026-12-09 期間限定のガチャの恒常の子 → ★ 2026-12-02 ジェム 5・3・1 個 → チケットだけ
    const rest = Math.max(0, u - rate);
    if (rest < X.rate) { out.push({ type: 'char', id: oneOf(X.chars), g: g.id }); continue; }
    const gem = gemOf(g, rest - X.rate);
    out.push(gem ? { type: 'gem', n: gem, g: g.id } : { type: 'tk', g: g.id });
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

/** キャラが出なかった回のジェム（v＝0 から 1−キャラの確率 までの数）→ 個数か 0 */
function gemOf(g, v) {
  let acc = 0;
  for (const x of g.gems || []) { acc += x.p; if (v < acc) return x.n; }
  return 0;
}

function apply(r, g = GRAND_DEBUT) {
  if (r.type === 'tk') return;                                    // キャラ以外：天井のチケット（上でまとめて足した）だけ
  if (r.type === 'gem') { wallet.add('gem', r.n); return; }       // ★ 2026-12-02 キャラ以外で低い確率のジェム（チケットも +1）
  if (r.type === 'xeva') { wallet.add('xeva', r.n); return; }     // （2026-11-24 より前の記録の形）
  const before = copies(r.id);
  if (before >= MAX_COPIES) { r.over = g.overGem; wallet.add('gem', g.overGem); return; }
  store.add('copies', r.id, 1);
  r.isNew = before === 0;
  r.awk = before; // 1人目＝0凸
  r.max = before + 1 >= MAX_COPIES;
  if (!store.get('partner')) setPartner(r.id); // はじめての子はそのままパートナーに
}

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
  const gemSum = gems.reduce((s, x) => s + x.p, 0);
  const X = extraOf(g);
  return {
    each: g.charRate / g.chars.length,
    eachTenth: g.tenthRate / g.chars.length,
    gems,
    extra: X.rate ? { rate: X.rate, each: X.rate / X.chars.length, chars: X.chars } : null,   // ★ 2026-12-09 期間限定のガチャの恒常の子（ふつうも10回目も同じ）
    miss: 1 - g.charRate - X.rate - gemSum,          // キャラ以外（天井のチケット＋1 だけ）
    missTenth: 1 - g.tenthRate - X.rate - gemSum,
  };
}

/** リリース記念（アカウントを作ったときに1回だけ） */
export function grantWelcome() {
  if (store.get('gflags').welcome) return false;
  wallet.add('ticket', GRAND_DEBUT.welcomeTickets);
  store.flag('gflags', 'welcome');
  return true;
}
