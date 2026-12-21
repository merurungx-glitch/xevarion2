// XEVARION II — キャラのレベル（★ 2026-12-18 ご指定「MagiBurst や MagiCadenza などで共通化・キャラ詳細でも上げられる・上げるアイテムはいろいろな方法で」）
//
// ・Lv 1〜60。つぎの Lv までの経験値は 60＋40×Lv（前の MagiCadenza と同じ式＝いまの Lv がそのまま続く）
// ・経験値の合計 ＝ MagiCadenza の前の記録（cadenza の lv・もう書きたさない）＋ chExp（counter＝端末ごとの足し引き）
//   → 移しかえをしないので、2台で別々に使っても、二重に数えたり消えたりしない
// ・増える道：① レベルアップクリスタル（お財布の lvup・1個＝EXP）をキャラ詳細で使う ② 戦うアプリは出た子に（X2.level.add）
//   ③ アプリで遊び終えたとき、メインの子に少し（played・1日 DAY_EXP 回まで）。クリスタルももらえる（1日 DAY_BOTTLE 回まで・1回 PLAY_BOTTLE 個）
// ★ キーは同期の最初の読みこみより前に登録する（boot.js が読む）。画面の言葉は portal/chara.js
import * as store from './store.js';
import * as wallet from './wallet.js';
import * as chara from './chara.js';
import { dayKey } from './daily.js';

store.define('chExp', { kind: 'counter' });            // 経験値（キャラの id ごと）
store.define('skLv', { kind: 'counter' });             // ★ 2026-12-21 スキルレベル（上げた回数・キャラの id ごと）
store.define('lvDay', { kind: 'lww', def: null });     // 今日の数え { d, b（ボトル）, x（メインの子の経験値） }

export const LV_MAX = 60;
/** クリスタル1個の経験値 */
export const EXP = 500;
/** アプリで遊び終えるごとに：メインの子の経験値・クリスタル（1日 DAY_BOTTLE 回まで） */
export const PLAY_EXP = 150;    // ★ 2026-12-22 80 → 150
export const PLAY_BOTTLE = 2;   // ★ 2026-12-22 1回につき 1個 → 2個
export const DAY_BOTTLE = 10;   // ★ 2026-12-21 ご指定「入手できる数をふやす」5 → 10
export const DAY_EXP = 10;
export const DAY_BOOK = 5;      // ★ 2026-12-21 この数だけ遊ぶごとに、スキルアップの書 1冊（12-22 1日2冊まで＝5回目と10回目）

/** lv → lv+1 にいる経験値 */
export const need = (lv) => 60 + 40 * lv;
/** その Lv になるまでの合計 */
const upTo = (lv) => 60 * (lv - 1) + 20 * (lv - 1) * lv;
const TOP = upTo(LV_MAX);

/** 前の MagiCadenza の Lv のぶん */
function base(id) {
  const r = store.get('cadenza')?.lv?.[id];
  if (!r) return 0;
  return upTo(Math.max(1, Math.min(LV_MAX, Math.floor(Number(r.lv)) || 1))) + Math.max(0, Math.floor(Number(r.exp)) || 0);
}
const total = (id) => Math.max(0, Math.min(TOP, base(id) + (store.get('chExp')[id] || 0)));
function of(sum) {
  let lv = 1;
  while (lv < LV_MAX && sum >= upTo(lv + 1)) lv++;
  return { lv, exp: lv < LV_MAX ? sum - upTo(lv) : 0, need: lv < LV_MAX ? need(lv) : 0 };
}
/** いまのレベル { lv, exp（この Lv になってから）, need（つぎまで。最大は 0） } */
export const get = (id) => of(total(id));
export const level = (id) => get(id).lv;
/** n 本使ったらどうなるか */
export const preview = (id, n) => of(Math.min(TOP, total(id) + n * EXP));
/** 最大まであと何本 */
export const bottlesToMax = (id) => Math.ceil((TOP - total(id)) / EXP);

/** 経験値を足す → { from, to }（前とあとの Lv） */
export function add(id, n) {
  const a = total(id);
  const g = Math.max(0, Math.min(TOP - a, Math.floor(Number(n)) || 0));
  if (g && store.userId() && chara.owned(id)) store.add('chExp', id, g);
  return { from: of(a).lv, to: level(id) };
}
/** ボトルを使う（持っている数・最大までの数でとめる）。使えたら { n, from, to }・だめなら null */
export function useBottles(id, n) {
  n = Math.min(Math.floor(n), wallet.get().lvup, bottlesToMax(id));
  if (!(n > 0) || !chara.owned(id) || !wallet.spend('lvup', n)) return null;
  return { n, ...add(id, n * EXP) };
}

// ── スキルレベル（★ 2026-12-21 ご指定「レベルが変われば効果の量も変わるはず・最大5」）──
// ・1〜5。上げられるのは キャラの Lv が SK_AT まで来たとき・スキルアップの書を SK_COST 冊使う
// ・効き目：アビリティの回復やバリア・LINK SKILL・FULL BURST（MagiBurst II）／技と必殺技（MagiCadenza）の数字が SK_MUL 倍
export const SK_MAX = 5;
export const SK_AT = [1, 20, 40, 50, 60];
export const SK_COST = [0, 1, 3, 6, 10];
export const SK_MUL = [1, 1.08, 1.16, 1.25, 1.35];
export const skill = (id) => Math.min(SK_MAX, 1 + Math.max(0, Math.floor(store.get('skLv')[id] || 0)));
/** つぎのスキルレベル { sk, at（いるキャラの Lv）, cost（書の数）, ok（いま上げられる） }。最大なら null */
export function skillNext(id) {
  const s = skill(id);
  if (s >= SK_MAX) return null;
  return { sk: s + 1, at: SK_AT[s], cost: SK_COST[s], ok: level(id) >= SK_AT[s] && wallet.get().skup >= SK_COST[s] };
}
/** 1つ上げる → 新しいスキルレベル（だめなら 0） */
export function skillUp(id) {
  const n = skillNext(id);
  if (!n || !n.ok || !chara.owned(id) || !wallet.spend('skup', n.cost)) return 0;
  store.add('skLv', id, 1);
  return skill(id);
}
// ── 限界突破（★ 2026-12-21 ご指定「選んだキャラの凸を1つ上げられるアイテム・かけら5つで1つ」）──
export const SHARDS = 5;
/** かけらを星にする（n＝作る星の数）→ 作れた数 */
export function fuseShards(n = 1) {
  n = Math.min(Math.floor(n), Math.floor(wallet.get().limsh / SHARDS));
  if (!(n > 0) || !wallet.spend('limsh', n * SHARDS)) return 0;
  wallet.add('limup', n);
  return n;
}
/** 持っている子の凸を1つ上げる → 新しい凸（だめなら 0） */
export function limitUp(id) {
  if (!chara.owned(id) || chara.isMax(id) || !wallet.spend('limup', 1)) return 0;
  store.add('copies', id, 1);
  return chara.awk(id);
}

/** 今日の数え */
export function today() {
  const d = dayKey(), v = store.get('lvDay');
  return v && v.d === d ? { d, b: Number(v.b) || 0, x: Number(v.x) || 0 } : { d, b: 0, x: 0 };
}
/** アプリで遊び終えた（app-host）→ { lvup（もらったボトル）, skup（書）, id・exp（メインの子）, from, to } か null */
export function played() {
  if (!store.userId()) return null;
  const s = today(), p = chara.partner();
  const b = s.b < DAY_BOTTLE ? 1 : 0;
  const x = p && s.x < DAY_EXP && level(p.id) < LV_MAX ? PLAY_EXP : 0;
  if (!b && !x) return null;
  store.set('lvDay', { d: s.d, b: s.b + b, x: s.x + (x ? 1 : 0) });
  if (b) wallet.add('lvup', PLAY_BOTTLE);
  const k = b && (s.b + 1) % DAY_BOOK === 0 ? 1 : 0;
  if (k) wallet.add('skup', 1);
  return { lvup: b * PLAY_BOTTLE, skup: k, id: p?.id, exp: x, ...(x ? add(p.id, x) : { from: 0, to: 0 }) };
}

export const onChange = (fn) => {
  const offs = ['chExp', 'skLv', 'cadenza', 'wallet', 'lvDay'].map((k) => store.on(k, fn));
  return () => offs.forEach((f) => f());
};
