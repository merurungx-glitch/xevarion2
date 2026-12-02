// XEVARION II — 全端末の最高記録（★ 2026-12-01 ⑧ ご指定「MagiLex の反応経路スコアアタックで、全端末の最高スコアを出す（名前などは出さない）」）
// ・置き場：tops/<名前>/<モード> = { s: 点, at: 記録した時刻 }。だれの記録かは持たない（名前・ID・uid は書かない）
//   Firebase のルール（firebase/database.rules.json の tops）：読む＝サインインした人／書く＝サインインした人が「いまより高い点」のときだけ／運営は直せる（ずるの点を消すなど）
// ・名前・モード・点の上限はここの表 TOPS だけ（アプリから好きな場所には書けない）。アプリは橋の X2.tops（portal/bridge.js）で使う
// ・書くのはトランザクション（2台が同時に書いても、高いほうだけ残る）。この端末に写し（topsCache）を持つ（電波がなくても前に読んだぶんは出る）
// ・起動では読まない（橋が使うときに読む）
import * as store from './store.js';
import { backend } from './backend/index.js';
import { serverNow } from './clock.js';

store.define('topsCache', { scope: 'device', sync: false });

/** 名前 → { app: 使えるアプリの id, modes: モード, max: 点の上限（ルールの上限 60000 の中） }
 *  lexRoute＝MagiLex のケミカル・ルート（反応経路スコアアタック）。n＝NORMAL・h＝HARD（満点は NORMAL 約 26,000・HARD 約 40,500） */
//  ★ 2026-12-02 夜 lexGas＝MagiLex の気体スコアアタック（問題拡充アップデート第一弾・満点は NORMAL 約 21,000・HARD 約 33,000）。ルールの tops/lexGas を貼るまで書けない（読むのは null）
//  ★★ 2026-12-03 ルールは tops/$board（lex＋大文字で始まる名前すべて）に1つの決まり。MagiLex のスコアアタックを足すときは、ここに1行足すだけ（ルールの貼り直しは要らない・この形を一度貼れば）
export const TOPS = { lexRoute: { app: 'lex', modes: ['n', 'h'], max: 60000 }, lexGas: { app: 'lex', modes: ['n', 'h'], max: 60000 } };

const timeout = (ms) => new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms));
const norm = (x) => (x && Number(x.s) > 0 ? { s: Math.floor(Number(x.s)), at: Number(x.at) || 0 } : null);
const cacheOf = (name) => ({ ...((store.get('topsCache') || {})[name] || {}) });
function cacheSet(name, v) {
  const c = { ...(store.get('topsCache') || {}) };
  c[name] = v;
  store.set('topsCache', c);
}

/** 全端末の最高 → { n: { s, at }|null, h: …, cached（読めずに写しを出した）}。使えない名前・写しも無いときは null */
export async function get(appId, name) {
  const T = TOPS[name];
  if (!T || T.app !== appId) return null;
  try {
    const be = await backend();
    const v = await Promise.race([be.rt.get(`tops/${name}`), timeout(8000)]);
    const out = {};
    for (const m of T.modes) out[m] = norm(v && v[m]);
    cacheSet(name, out);
    return { ...out, cached: false };
  } catch (e) {
    console.warn('tops: 読めませんでした', e?.message || e);
    const c = cacheOf(name);
    return Object.keys(c).length ? { ...c, cached: true } : null;
  }
}

/** 点を出す：いまの全端末の最高より高ければ書く。→ { best: { s, at }（いまの最高）, rec: 自分の点で更新したか } か null（書けない・通信できない） */
export async function submit(appId, name, mode, score) {
  const T = TOPS[name];
  const s = Math.floor(Number(score) || 0);
  if (!T || T.app !== appId || !T.modes.includes(mode) || s < 1 || s > T.max || !store.userId()) return null;
  try {
    const be = await backend();
    let rec = false;
    const r = await Promise.race([be.rt.txn(`tops/${name}/${mode}`, (cur) => {
      const c = norm(cur);
      if (c && c.s >= s) { rec = false; return undefined; }   // いまの最高より高くない → 書かない
      rec = true;
      return { s, at: serverNow() };
    }), timeout(10000)]);
    const best = norm(r && r.value);
    const c = cacheOf(name);
    c[mode] = best;
    cacheSet(name, c);
    return { best, rec: !!(r && r.committed && rec) };
  } catch (e) {
    console.warn('tops: 書けませんでした', e?.message || e);
    return null;
  }
}
