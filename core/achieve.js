// XEVARION II — 称号と実績（★ 2026-12-01 段階4・第7回の N3「アプリをまたいだやりこみの記録・称号を ID カードやメニューに飾る」）
//
// ・実績：アプリをまたいだやりこみ（ログイン・キャラ・ガチャ・アプリめぐり・MagiLex・MagiDerby・MagiBurst II・MagiCadenza・パーティー・MagiYacht）。1つの実績に3〜4段
//   ★ 2026-12-26 ご指定「最新に」：12/1 のままだった表を、いまの13人・11アプリに合わせた（14個43段 → 23個84段・ランクに XEVARION II）
//   ★ 前からある実績の id・段の番号・称号の名前は変えない（受け取った印と、飾っている称号が id を見る）。段は後ろに足すだけ
//   段に届くと「受け取る」→ ごほうび（REWARD）とその段の称号。受けとった印は achGot（flags・同期）
// ・数はアカウントで同期している記録からその場で数える（2台で遊んでも同じ数になる）。アプリの記録は core/achieve-keys.js
// ・称号：実績の段（受け取ったもの）＋ なかよし度 Lv.10 の「○○の親友」（段階3）＋ はじまり特典の「初代からの仲間」。飾れるのは1つ（myTitle）
// ・ID カードのランク：受け取った段の数で NORMAL → BRONZE → SILVER → GOLD → XEVARION → XEVARION II（カードのふちの色）
// ★ 数（段・ごほうび・ランク）は叩き台のまま決定（2026-12-01 ご回答「このままでよい」）。変えるときはこのファイルの表だけ直す
// 記録のキー（core/achieve-keys.js が起動で登録＝同期の最初の読みこみより前）：
//     achGot  flags   … 受け取った段 'a:<実績>:<段>'（段は 1 から）
//     myTitle lww     … 飾っている称号の id（null＝飾らない）
//     recMax  max     … アプリから届いた「いちばん高い」記録 { yachtBest: ふつうの最高点, yachtBest1: 1回モードの最高点 }（ヨットの満点は 375 ほど）
//     recN    counter … アプリから届いた回数 { partyWin: パーティーゲームの1位, yachtYacht: ヨット（5つそろい）, yachtGame: MagiYacht の試合 }
//     joined          … アカウントを作った時刻の控え（クラウドの profile/createdAt を1回読んで、この端末に覚える）
//   ★ Firebase のキーに「.」は使えない → 項目の名前は英字だけ。アプリからは本人（この端末でサインインしている人）の結果だけを送る
import * as store from './store.js';
import * as chara from './chara.js';
import * as wallet from './wallet.js';
import * as sync from './sync.js';
import * as account from './account.js';
import * as vet from './veteran.js';
import * as bond from './bond.js';
import { backend } from './backend/index.js';
import './achieve-keys.js';
import { LEX_KEYS } from './appdata.js';
import { LV_MAX, SK_MAX, need } from './level.js';
import { titles as evTitles } from './event.js';   // ★ 2026-12-15 イベントの限定の称号

// ── 表 ──
/** 段ごとのごほうび（1段目・2段目・3段目・4段目） */
export const REWARD = [{ gem: 3 }, { gem: 10 }, { ticket: 2, ticketS: 2, skup: 1 }, { ticket: 3, ticketS: 3, skup: 2, limsh: 1 }];
/** 段ごとの称号の色（b＝銅・s＝銀・g＝金・r＝虹）。特別な称号：h＝親友（桃）・v＝初代（紺と金） */
export const RARITY = ['b', 's', 'g', 'r'];

/** 実績の分け方（並び＝画面の順） */
export const CATS = [
  { id: 'day', name: 'まいにち', en: 'DAILY', ico: 'star' },
  { id: 'chara', name: 'キャラ', en: 'CHARACTER', ico: 'heart' },
  { id: 'gacha', name: 'ガチャ', en: 'GACHA', ico: 'gacha' },
  { id: 'apps', name: 'アプリ', en: 'APPS', ico: 'apps' },
  { id: 'lex', name: 'MagiLex', en: 'MAGILEX', app: 'lex' },
  { id: 'derby', name: 'MagiDerby', en: 'MAGIDERBY', app: 'derby' },
  { id: 'burst', name: 'MagiBurst II', en: 'MAGIBURST II', app: 'burst' },
  { id: 'cadenza', name: 'MagiCadenza', en: 'MAGICADENZA', app: 'cadenza' },
  { id: 'party', name: 'パーティーゲーム', en: 'PARTY', ico: 'gift' },
  { id: 'yacht', name: 'MagiYacht', en: 'MAGIYACHT', app: 'yacht' },
];

/** 実績（name＝実績の名前・how＝数え方・unit＝数のあとの字・at＝段の数・titles＝段ごとの称号・v＝数え方の名前） */
export const ACH = [
  { id: 'login', cat: 'day', name: 'まいにちログイン', how: 'ログインボーナスを受け取った日', unit: '日', v: 'login', at: [7, 30, 100, 365], titles: ['かけだしの旅人', 'いつもの顔ぶれ', '百日の常連', '一年の相棒'] },
  { id: 'daily', cat: 'day', name: '今日のミッション', how: '今日のミッションを3つとも達成して受け取った日', unit: '日', v: 'daily', at: [5, 30, 100, 300], titles: ['コツコツ屋さん', '日課の達人', '継続は力なり', '努力の結晶'] },
  { id: 'week', cat: 'day', name: '今週のミッション', how: '今週のミッションを3つとも達成して受け取った週', unit: '週', v: 'week', at: [1, 5, 20, 50], titles: ['はじめの一週間', '週末のしめくくり', '毎週の達人', '一年の計画家'] },
  { id: 'meet', cat: 'chara', name: '出会い', how: '持っているキャラ', unit: '人', v: 'meet', at: [3, 5, 7, 10], titles: ['にぎやかな毎日', 'みんなの仲間', '全員集合', '図鑑の主'] },
  { id: 'max', cat: 'chara', name: '完凸', how: '完凸したキャラ', unit: '人', v: 'max', at: [1, 3, 5, 8], titles: ['推しの極み', '完凸コレクター', '極めし者', '頂をこえた者'] },
  { id: 'bond', cat: 'chara', name: 'なかよし度', how: '持っている子のなかよし度 Lv の合計（美月:Christmas などはもとの子と同じ）', unit: '', pre: 'Lv.', v: 'bond', at: [10, 25, 50, 80], titles: ['なかよしさん', 'みんなの人気者', 'XEVARION の絆', 'みんなの親友'] },
  { id: 'lvSum', cat: 'chara', name: 'レベル', how: '持っているキャラの Lv の合計（1人 Lv.60 まで）', unit: '', pre: 'Lv.', v: 'lvSum', at: [30, 120, 300, 600], titles: ['育成はじめました', '育て上手', '育成の名人', 'みんなを育てた人'] },
  { id: 'skMax', cat: 'chara', name: 'スキルレベル', how: 'スキルレベルを最大の5まで上げたキャラ', unit: '人', v: 'skMax', at: [1, 3, 6], titles: ['技のきらめき', '技の使い手', '技の極致'] },
  { id: 'pull', cat: 'gacha', name: 'ガチャ', how: 'ガチャをひいた回数（どのガチャも）', unit: '回', v: 'pull', at: [10, 100, 500, 1000], titles: ['ガチャデビュー', '百連の挑戦者', 'オービットの申し子', '千連の伝説'] },
  { id: 'apps', cat: 'apps', name: 'アプリめぐり', how: 'ひらいたアプリの数（MagiLink・MagiMusic も数える）', unit: '個', v: 'apps', at: [4, 8, 11], titles: ['アプリめぐり', 'なんでも遊ぶ人', 'XEVARION の案内人'] },
  { id: 'lexQ', cat: 'lex', name: 'とけた問題', how: 'MagiLex でといた問題の数（同じ問題も1回ずつ数える）', unit: '問', v: 'lexQ', at: [100, 1000, 5000, 10000], titles: ['学びのはじまり', '千問の努力家', '知の探究者', '万問の賢者'] },
  { id: 'lexM', cat: 'lex', name: '習得', how: 'MagiLex で習得した問題（日をあけて2回正解）', unit: '問', v: 'lexM', at: [30, 200, 500, 1000], titles: ['覚えたて', '物知り', '博識', '生き字引'] },
  { id: 'derbyHit', cat: 'derby', name: '的中', how: 'MagiDerby で当たった馬券', unit: '枚', v: 'derbyHit', at: [1, 10, 50, 200], titles: ['はじめての的中', '勝負師', '名予想家', '予想の神さま'] },
  { id: 'derbyBig', cat: 'derby', name: '大きな払い戻し', how: 'MagiDerby のいちばん大きい払い戻し', unit: ' XEVA', v: 'derbyBig', at: [10000, 100000, 1000000], titles: ['ちょっとした当たり', '大穴ハンター', '伝説の馬券師'] },
  { id: 'burstC', cat: 'burst', name: 'クリアしたクエスト', how: 'MagiBurst II でクリアしたクエスト（練習・EX・天界の審判も数える）', unit: '個', v: 'burstC', at: [3, 10, 20, 30], titles: ['庭園の新入り', '蓬莱への旅人', 'クエストの名人', '星々の踏破者'] },
  { id: 'burstS', cat: 'burst', name: '集めた星', how: 'MagiBurst II で集めた星（1つのクエストで3つまで）', unit: '個', v: 'burstS', at: [10, 30, 60, 80], titles: ['星あつめの見習い', '星あつめの名人', '星空の案内人', '満天の星'] },
  { id: 'burstM', cat: 'burst', name: '滅絶級', how: '紅蓮の祭壇・深海の竜宮でクリアしたクエスト', unit: '個', v: 'burstM', at: [1, 5, 10], titles: ['滅絶級に挑む者', '対をなす者', '紅蓮と深海の覇者'] },
  { id: 'cadC', cat: 'cadenza', name: 'クリアしたステージ', how: 'MagiCadenza でクリアしたステージ', unit: '個', v: 'cadC', at: [3, 7, 11], titles: ['はじめての楽章', '音の旅人', 'カデンツァの奏者'] },
  { id: 'cadS', cat: 'cadenza', name: '集めた星', how: 'MagiCadenza で集めた星（1つのステージで3つまで）', unit: '個', v: 'cadS', at: [9, 20, 33], titles: ['五線譜の星', '星のしらべ', 'きらめく大合奏'] },
  { id: 'party', cat: 'party', name: 'あそんだ回数', how: 'パーティーゲーム（MagiQuiz・Shift・ChainParty・GuraPlate・Yacht）で結果が出た回数', unit: '回', v: 'party', at: [5, 30, 100, 300], titles: ['パーティー好き', '盛り上げ役', 'パーティーの主役', 'パーティーの伝説'] },
  { id: 'win', cat: 'party', name: '1位', how: 'パーティーゲームであなたが1位になった回数（この端末でサインインしている人）', unit: '回', v: 'win', at: [1, 10, 50, 100], titles: ['はじめての1位', '勝ち上手', '無敵のチャンピオン', '百勝の王者'] },
  { id: 'yacht', cat: 'yacht', name: '最高点', how: 'MagiYacht のふつう（3回ふる）であなたが出した最高点', unit: '点', v: 'yacht', at: [200, 250, 300], titles: ['サイコロ好き', 'ダイスの名手', 'ヨットの王者'] },
  { id: 'yachtY', cat: 'yacht', name: 'ヨット', how: 'MagiYacht であなたが出したヨット（5つそろい）', unit: '回', v: 'yachtY', at: [1, 10, 30], titles: ['ヨット！', 'そろえの名人', 'ゾロ目の神さま'] },
];
export const achById = (id) => ACH.find((a) => a.id === id) || null;
/** 段の数の合計（ID カードの「実績 n / N」） */
export const TOTAL = ACH.reduce((s, a) => s + a.at.length, 0);

/** ID カードのランク（受け取った段の数） */
export const RANKS = [
  { id: 'normal', name: 'NORMAL', ja: 'ノーマル', at: 0 },
  { id: 'bronze', name: 'BRONZE', ja: 'ブロンズ', at: 5 },
  { id: 'silver', name: 'SILVER', ja: 'シルバー', at: 15 },
  { id: 'gold', name: 'GOLD', ja: 'ゴールド', at: 28 },
  { id: 'xeva', name: 'XEVARION', ja: 'XEVARION', at: 40 },
  { id: 'xeva2', name: 'XEVARION II', ja: 'XEVARION II', at: 65 },   // ★ 2026-12-26 段がふえたぶん、上に1つ（前のランクの数は変えない＝下がる人を出さない）
];

// ── 数える ──
const num = (v) => Math.max(0, Number(v) || 0);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const flagCount = (o, re) => Object.keys(o || {}).filter((k) => o[k] && re.test(k)).length;
/** counter の記録 r の「足した合計」（引いたぶんを引かない＝ひいた回数など） */
function plusTotal(r, field) {
  let n = 0;
  for (const f of Object.values((r && r.v) || {})) n += num(f && f[field] && f[field][0]);
  return n;
}
function lexNums(v) {
  if (!v || typeof v !== 'object') return { q: 0, m: 0 };
  let q = 0, m = 0, byQ = 0;
  for (const n of Object.values(v.days || {})) q += num(n);
  for (const r of Object.values(v.q || {})) {
    if (!r || typeof r !== 'object') continue;
    byQ += num(r.n);
    if (num(r.lv) >= 2 && r.last) m++;
  }
  return { q: Math.max(q, byQ), m };
}
/** アプリの記録（JSON の文字のこともある）→ オブジェクト */
function objOf(v) {
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { v = null; } }
  return v && typeof v === 'object' ? v : {};
}
/** { 場所: 星の数 } → [星の数…]（クリアしたところだけ） */
const starsOf = (o) => Object.values(o || {}).map(num).filter((n) => n > 0);
const sum = (a) => a.reduce((s, n) => s + n, 0);
/** 経験値の合計 → Lv（core/level.js と同じ式。ほかの人の記録でも数えられるように、ここで計算する） */
function lvOf(n) {
  let l = 1;
  while (l < LV_MAX && n >= need(l)) n -= need(l++);
  return l;
}
/** 前の MagiCadenza の { lv, exp } → 経験値の合計 */
function lvPts(r) {
  let n = num(r && r.exp);
  for (let l = Math.min(LV_MAX, num(r && r.lv)) - 1; l > 0; l--) n += need(l);
  return n;
}
function derbyNums(v) {
  const st = objOf(v).st || {};
  return { hit: num(st.hit), big: num(st.best && st.best.pay), n: num(st.n) };
}
/** いまの数（ID カード・記録の画面・実績の判定で使う） */
export const stats = () => statsOf(store.get, store.rec);
/** 記録を渡して数える（★ 2026-12-01 ⑥：運営の管理画面が、ほかの人のクラウドの記録で同じ数を出す＝core/admin.js の rawGetter）
 *  get(名前)＝store.get と同じ形の値・rec(名前)＝記録そのまま { v, t } */
export function statsOf(get, rec) {
  const base = chara.list().filter((c) => !c.base);
  const cp = get('copies') || {}, bp = get('bond') || {};
  const has = (id) => num(cp[id]) > 0;
  const lv = (id) => bond.levelOf(num(bp[id]));   // もとの子の点（美月:Christmas などはもとの子と同じ＝bond.js の baseId）
  const ownsAny = (id) => chara.CHARS.some((c) => (c.id === id || c.base === id) && has(c.id));
  const lx = LEX_KEYS.map((k) => lexNums(get(k))).reduce((a, b) => ({ q: a.q + b.q, m: a.m + b.m }), { q: 0, m: 0 });   // ★ 2026-12-03 科目の合計
  const dy = derbyNums(get('derby'));
  const mx = get('recMax') || {}, rn = get('recN') || {};
  const mc = get('mcount') || {};
  const partyN = Object.entries(mc).reduce((s, [k, n]) => (k.startsWith('party:') ? s + num(n) : s), 0);
  // ★ 2026-12-26 キャラの Lv・スキルレベル・MagiBurst II・MagiCadenza・ひらいたアプリ
  const ca = objOf(get('cadenza')), ce = get('chExp') || {}, sk = get('skLv') || {};
  const lvs = chara.CHARS.filter((c) => has(c.id)).map((c) => lvOf(lvPts(ca.lv && ca.lv[c.id]) + num(ce[c.id])));
  const bs = starsOf(objOf(get('burst')).stars), cs = starsOf(ca.clear);
  // ひらいた印は app-host が mflag の 'ap:<アプリ>' に書く。印を付けはじめる前（〜12/25）のぶんは、スタンプラリーの印と、アプリの記録から
  const seen = new Set();
  for (const [name, pre] of [['mflag', 'ap:'], ['evGot', 'half26:st:']]) for (const [k, on] of Object.entries(get(name) || {})) if (on && k.startsWith(pre)) seen.add(k.slice(pre.length));
  for (const [id, n] of Object.entries({ lex: lx.q, derby: dy.n, yacht: num(rn.yachtGame), burst: bs.length, cadenza: cs.length })) if (n) seen.add(id);
  return {
    login: flagCount(get('logbo'), DAY_RE),
    daily: flagCount(get('mclaim'), /^d:\d{4}-\d{2}-\d{2}:all$/),
    week: flagCount(get('mclaim'), /^w:W\d{4}-\d{2}-\d{2}:all$/),
    meet: chara.CHARS.filter((c) => has(c.id)).length,
    charsAll: chara.list().length,
    max: chara.CHARS.filter((c) => num(cp[c.id]) >= chara.MAX_COPIES).length,
    bond: base.filter((c) => ownsAny(c.id)).reduce((s, c) => s + lv(c.id), 0),
    bondTop: base.reduce((s, c) => Math.max(s, ownsAny(c.id) ? lv(c.id) : 0), 0),
    lvSum: sum(lvs),
    lvTop: Math.max(0, ...lvs),
    skMax: chara.CHARS.filter((c) => has(c.id) && num(sk[c.id]) >= SK_MAX - 1).length,
    apps: seen.size,
    burstC: bs.length,
    burstS: sum(bs),
    burstM: starsOf(Object.fromEntries(Object.entries(objOf(objOf(get('burst')).stars)).filter(([k]) => /^(guren|ryugu)-/.test(k)))).length,
    cadC: cs.length,
    cadS: sum(cs),
    pull: plusTotal(rec('orbit'), 'pt') + plusTotal(rec('orbit'), 'n'),   // はじめからのひいた回数：1.6.0 までのオービット（1回 +1）＋ 1.7.0 からの回数 n（★ 2026-12-09・core/gacha.js）
    lexQ: lx.q,
    lexM: lx.m,
    derbyHit: dy.hit,
    derbyBig: dy.big,
    derbyN: dy.n,
    party: partyN,
    win: num(rn.partyWin),
    yacht: num(mx.yachtBest),
    yacht1: num(mx.yachtBest1),
    yachtY: num(rn.yachtYacht),
    yachtG: num(rn.yachtGame),
  };
}

// ── 実績 ──
const gotFlags = () => store.get('achGot') || {};
const key = (id, tier) => `a:${id}:${tier}`;
/** ★ 2026-12-21 ご指定「報酬が増えたら、前に達成した人にも、増えたぶんを」：育成アイテムが増えた段と、そのぶん。
 *  前に受け取った段につき1回（印は achGot の 'ua:…'）。実績の画面を開いたときにまとめて届く（portal/profile.js） */
const RAISE = { 3: { skup: 1 }, 4: { skup: 2, limsh: 1 } };
const raised = () => { const f = gotFlags(); return ACH.flatMap((a) => a.at.map((_, i) => [key(a.id, i + 1), RAISE[i + 1]])).filter(([k, it]) => it && f[k] && !f['u' + k]); };
export async function raise() {
  if (!raised().length) return null;
  await sync.pullQuick().catch(() => false);
  if (!store.userId()) return null;
  const items = {};
  for (const [k, it] of raised()) {
    store.flag('achGot', 'u' + k);
    for (const [c, n] of Object.entries(it)) { wallet.add(c, n); items[c] = (items[c] || 0) + n; }
  }
  sync.pushNow().catch(() => {});
  return Object.keys(items).length ? { items } : null;
}
/** 実績ごとの今：[{ ...実績, val, tiers:[{ tier, at, title, r, items, got, ready }], done（受け取った段の数）, next（次の段 or null）, ready（受け取れる段の数） }] */
export function list(S = stats()) {
  const f = gotFlags();
  return ACH.map((a) => {
    const val = num(S[a.v]);
    const tiers = a.at.map((at, i) => {
      const got = !!f[key(a.id, i + 1)];
      return { tier: i + 1, at, title: a.titles[i], r: RARITY[i], items: REWARD[i], got, ready: !got && val >= at };
    });
    return { ...a, val, tiers, done: tiers.filter((x) => x.got).length, next: tiers.find((x) => !x.got) || null, ready: tiers.filter((x) => x.ready).length };
  });
}
/** 受け取れる段の数（メニューの印） */
export const readyCount = () => list().reduce((s, a) => s + a.ready, 0) + (raised().length ? 1 : 0);
/** 受け取った段の数 */
export const gotCount = () => flagCount(gotFlags(), /^a:/);
/** ID カードのランク */
export function rank(n = gotCount()) {
  let r = RANKS[0];
  for (const x of RANKS) if (n >= x.at) r = x;
  const i = RANKS.indexOf(r);
  return { ...r, i, n, next: RANKS[i + 1] || null };
}

/** 受け取る（1つの実績の、届いている段を全部）。→ { items, titles:[称号の名前] } か null */
export async function claim(id) {
  return claimWhere((a) => a.id === id);
}
/** 受け取れるものを全部 */
export async function claimAll() {
  return claimWhere(() => true);
}
async function claimWhere(pick) {
  await sync.pullQuick().catch(() => false);
  if (!store.userId()) return null;
  const items = {}, titles = [];
  for (const a of list()) {
    if (!pick(a)) continue;
    for (const x of a.tiers) {
      if (!x.ready) continue;
      store.flag('achGot', key(a.id, x.tier));
      if (RAISE[x.tier]) store.flag('achGot', 'u' + key(a.id, x.tier));   // いまの数で受け取った
      for (const [k, n] of Object.entries(x.items)) { wallet.add(k, n); items[k] = (items[k] || 0) + n; }
      titles.push({ id: `${a.id}:${x.tier}`, name: x.title, r: x.r });
    }
  }
  if (!titles.length) return null;
  if (!current()) {   // まだ何も飾っていなければ、いま受け取った称号のうち、いちばん上の色（銅＜銀＜金＜虹）のものを飾る
    const best = titles.reduce((b, x) => (RARITY.indexOf(x.r) > RARITY.indexOf(b.r) ? x : b), titles[0]);
    store.set('myTitle', best.id);
  }
  sync.pushNow().catch(() => {});
  return { items, titles };
}

// ── 称号 ──
/** ★ 2026-12-19 MagiBurst II の EX・★ 12-21 天外 五ノ宮と天界の審判をはじめてクリアした人の称号（名前は apps/burst/js/stages.js の ttl と同じ） */
const BURST_EX = [['ex-shion', '氷牢をとかした人', 'EX「月下の氷牢」'], ['ex-viola', '運命をはじいた人', 'EX「深夜のルーレット」'], ['ex-aira', '大楽団の指揮者', 'EX「狂騒の大楽団」'],
  ['hourai-15', '天外にとどいた人', '蓬莱の九重「蓬莱神天」'], ['judge-1', '天秤を読む人', '天界の審判「天秤の間」'],
  ['guren-5', '鳳凰をしずめた人', '紅蓮の祭壇「紅蓮の御座」'], ['ryugu-5', '竜をしずめた人', '深海の竜宮「深淵の御座」']];
const burstFirst = () => objOf(store.get('burst')).first || {};
/** すべての称号 [{ id, name, r, from（手に入れ方）, got, cat }]。並び＝実績の順 → 親友 → 初代 */
export function titles() {
  const f = gotFlags();
  const out = [];
  for (const a of ACH) {
    a.at.forEach((at, i) => out.push({ id: `${a.id}:${i + 1}`, name: a.titles[i], r: RARITY[i], cat: a.cat, from: `${a.name}　${a.pre || ''}${at.toLocaleString('ja-JP')}${a.unit}`, got: !!f[key(a.id, i + 1)] }));
  }
  for (const c of chara.list().filter((x) => !x.base)) {
    out.push({ id: 'bond:' + c.id, name: `${c.name}の親友`, r: 'h', cat: 'bond', from: `${c.name}のなかよし度 Lv.10`, got: !!bond.titleOf(c.id) });
  }
  out.push({ id: 'vet', name: '初代からの仲間', r: 'v', cat: 'vet', from: 'はじまり特典（初代 XEVARION のアカウント）を受け取る', got: !!vet.mark() });
  const bf = burstFirst();
  for (const [id, name, q] of BURST_EX) out.push({ id: 'mb:' + id, name, r: 'r', cat: 'burst', from: `MagiBurst II の ${q}をクリア`, got: !!bf[id + ':c'] });
  // ★ 2026-12-15 イベントの限定の称号（core/event.js）
  for (const x of evTitles()) out.push({ id: x.id, name: x.name, r: 'e', cat: 'event', from: x.from, got: x.got });
  return out;
}
export const titleById = (id) => (id ? titles().find((x) => x.id === id) || null : null);
/** 飾っている称号（手に入れていないものは飾れない）か null */
export function current() {
  const t = titleById(store.get('myTitle'));
  return t && t.got ? t : null;
}
/** 飾る（null で外す） */
export function setTitle(id) {
  if (id && !titleById(id)?.got) return false;
  store.set('myTitle', id || null);
  return true;
}

// ── はじめた日 ──
/** アカウントを作った時刻（ms）。クラウドの profile/createdAt を1回読んでこの端末に覚える。読めなければ最初のログボの日 */
export async function joinedAt() {
  const c = Number(store.get('joined'));
  if (c > 0) return c;
  const u = account.current();
  if (!u) return null;
  try {
    const be = await backend();
    const p = await be.getProfile(u.uid);
    const at = Number(p && p.createdAt);
    if (at > 0) { store.set('joined', at); return at; }
  } catch (e) { console.warn('achieve: はじめた日を読めませんでした', e); }
  const days = Object.keys(store.get('logbo') || {}).filter((k) => DAY_RE.test(k)).sort();
  return days.length ? Date.parse(days[0] + 'T00:00:00+09:00') : null;
}
/** 「2026.11.23」（日本の日付） */
export function dateStr(ms) {
  if (!ms) return '—';
  const d = new Date(ms + 9 * 3600e3);
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** どれかが変わったら知らせる（ほかの端末から同期で届いたときも）。止める関数を返す */
export function onChange(fn) {
  let tm = 0;
  const later = () => { clearTimeout(tm); tm = setTimeout(fn, 60); };   // 受け取りで続けて書くので、まとめて1回
  const keys = ['achGot', 'myTitle', 'recMax', 'recN', 'logbo', 'mclaim', 'mcount', 'copies', 'bond', 'bondGot', ...LEX_KEYS, 'derby', 'burst', 'cadenza', 'chExp', 'skLv', 'mflag', 'evGot', 'orbit', 'vet', 'profile', 'partner', 'icon'];
  const offs = keys.map((k) => store.on(k, later));
  return () => { clearTimeout(tm); offs.forEach((f) => f()); };
}
