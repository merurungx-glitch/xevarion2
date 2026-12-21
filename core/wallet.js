// XEVARION II — お財布（お金とアイテム）
// ★ counter（端末ごとの足し引き）で持つので、2台で同時に増やしても減らしても消えない。
// ★ 2026-12-21 ご指定：ガチャチケットを2種類に。ticket＝限定ガチャチケット（それまでのチケットはこちら）・ticketS＝恒常ガチャチケット／lvup＝レベルアップクリスタル
//   ★ 同じ日のご指定：skup＝スキルアップの書・limup＝限界突破の星（選んだ子の凸 ＋1）・limsh＝限界突破のかけら（5つで星1つ）
import * as store from './store.js';

store.define('wallet', { kind: 'counter' });

/** 両替：200 XEVA → ジェム 1（一方通行） */
export const RATE = 200;
/** 入っているもの（メール・ごほうび・管理画面も、この並びで読む）と絵 */
export const FIELDS = ['xeva', 'gem', 'ticket', 'ticketS', 'lvup', 'skup', 'limup', 'limsh', 'dtk'];   // ★ 12-22 dtk＝馬券チケット（1枚 2,000 XEVA 分・MagiDerby）
/** 育てるアイテム（ログボの板などで、お金・チケットと分けて小さく出す） */
export const GROW = ['lvup', 'skup', 'limup', 'limsh'];
const u = (s) => `assets/ui/${s}.webp`;
export const ICON = { xeva: u('xeva-64'), gem: u('gem-64'), ticket: u('ticket-128'), ticketS: u('ticketstd-128'), lvup: u('lvup-128'), skup: u('skup-128'), limup: u('limup-128'), limsh: u('limsh-128'), dtk: u('dtk-128') };
/** 絵のクラス（恒常のチケットは、大きさは ticket と同じで絵だけちがう） */
export const cls = (k) => (k === 'ticketS' ? 'ticket std' : k);

export function get() {
  const t = store.get('wallet');
  return Object.fromEntries(FIELDS.map((k) => [k, Math.max(0, t[k] || 0)]));
}
export function add(field, n) {
  n = Math.floor(n);
  if (n > 0) store.add('wallet', field, n);
}
/** 足りなければ false（何も減らさない） */
export function spend(field, n) {
  n = Math.floor(n);
  if (n <= 0) return true;
  if (get()[field] < n) return false;
  store.add('wallet', field, -n);
  return true;
}
/** XEVA をジェムに両替する。両替できたジェムの数を返す */
export function exchange(xeva) {
  const gems = Math.floor(xeva / RATE);
  if (gems <= 0 || !spend('xeva', gems * RATE)) return 0;
  add('gem', gems);
  return gems;
}
export const on = (fn) => store.on('wallet', fn);
