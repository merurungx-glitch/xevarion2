// XEVARION II — アプリが持つ、アカウントごとの同期する記録（アプリは橋の X2.appData で使う）
//
// ・MagiLex の学習の記録（lex）と MagiDerby の馬券の記録（derby）・★ 2026-12-15 MagiCadenza の記録（cadenza）。合わせ方は merge.js の lex・derby・cadenza
//   （lex＝問題ごと・印ごと／derby＝馬券ごと／cadenza＝キャラの Lv・ステージの星ごと。2台で別々に使っても消えない）
// ・クラウドは users/<uid>/data/<キー>（ルールはほかの記録と同じ）。手元は x2.u.<uid>.<キー>
// ・アプリとは JSON の文字でやりとりする（iframe の中のオブジェクトと親のオブジェクトを混ぜない）
// ・RAW のキーは、中身を JSON の文字のまま持つ（Firebase は配列を {0:…} にしたり空の配列を消したりする → 馬券の買い目が崩れない）
// ★ 起動のとき（boot.js）に読みこむ：同期の最初の読みこみより前にキーを登録しておかないと、新しい端末でクラウドの記録が入らない
import * as store from './store.js';

const DATA = { lex: 'lex', derby: 'derby', cadenza: 'cadenza', burst: 'burst' }; // アプリの id → 記録のキー
// ★ 2026-12-03 MagiLex の科目ごとの記録（化学＝lex のまま・物理＝lexPhy・2026-12-07 英語＝lexEng・2026-12-14 国語＝lexJpn・2026-12-16 地理＝lexGeo）。アプリは X2.appData.sub('phy') で使う
// ★ 2026-12-16 国語は廃止（MagiLex の一覧から外した）。記録 lexJpn は消さずに残し、ミッション・実績・なかよし度の合計にも入れたまま（もう増えない）
const SUB = { lex: { phy: 'lexPhy', eng: 'lexEng', jpn: 'lexJpn', geo: 'lexGeo' } };
export const LEX_KEYS = ['lex', 'lexPhy', 'lexEng', 'lexJpn', 'lexGeo'];   // MagiLex の記録ぜんぶ（ミッション・実績・なかよし度は科目の合計で数える）
const RAW = new Set(['derby']);
store.define('lex', { kind: 'lex', def: null });
store.define('lexPhy', { kind: 'lex', def: null });
store.define('lexEng', { kind: 'lex', def: null });
store.define('lexJpn', { kind: 'lex', def: null });   // ★ 2026-12-14 国語（12-16 廃止・記録は残す）
store.define('lexGeo', { kind: 'lex', def: null });   // ★ 2026-12-16 地理
store.define('derby', { kind: 'derby', def: null });
store.define('cadenza', { kind: 'cadenza', def: null });   // ★ 2026-12-15 MagiCadenza（Lv・星・星のごほうび・編成）
store.define('burst', { kind: 'burst', def: null });   // ★ 2026-12-18 MagiBurst II（星・最短ターン・編成）

export const keyOf = (appId, sub) => (sub ? (SUB[appId] && SUB[appId][sub]) || null : DATA[appId] || null);

/** MagiLex で、その日（YYYY-MM-DD）にといた数（科目の合計） */
export function lexDay(day) {
  let n = 0;
  for (const k of LEX_KEYS) { const v = store.get(k), d = v && typeof v === 'object' && v.days; if (d) n += Number(d[day]) || 0; }
  return n;
}

/** 記録を JSON の文字で（無ければ null） */
export function load(appId, sub) {
  const k = keyOf(appId, sub);
  if (!k) return null;
  const v = store.get(k);
  if (v == null) return null;
  return RAW.has(k) && typeof v === 'string' ? v : JSON.stringify(v);
}

/** 記録を書く（JSON の文字）。書けたら true */
export function save(appId, json, sub) {
  const k = keyOf(appId, sub);
  if (!k || !store.userId()) return false;
  let v;
  try { v = JSON.parse(json); } catch { return false; }
  if (!v || typeof v !== 'object') return false;
  store.set(k, RAW.has(k) ? String(json) : v);
  return true;
}

/** 変わったら知らせる（ほかの端末の記録が同期で入ったときも）。止める関数を返す */
export function on(appId, fn, sub) {
  const k = keyOf(appId, sub);
  return k ? store.on(k, () => fn()) : () => {};
}
