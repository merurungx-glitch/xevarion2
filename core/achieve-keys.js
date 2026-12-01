// XEVARION II — 称号と実績の記録のキー（★ 2026-12-01 段階4・起動で登録する。説明と決まりは core/achieve.js）
import * as store from './store.js';

store.define('achGot', { kind: 'flags' });
store.define('myTitle', { kind: 'lww', def: null });
store.define('recMax', { kind: 'max' });
store.define('recN', { kind: 'counter' });
store.define('joined', { scope: 'user', sync: false });

// アプリが送れる記録（X2.record）：アプリ → { 名前: [キー, 項目, max|add, 1回の上限] }
const REC = {
  yacht: {
    best: ['recMax', 'yachtBest', 'max', 400],
    best1: ['recMax', 'yachtBest1', 'max', 400],
    yacht: ['recN', 'yachtYacht', 'add', 13],
    game: ['recN', 'yachtGame', 'add', 1],
  },
};

/** アプリからの記録（橋の X2.record・本人の結果だけ）。書けたら true */
export function record(appId, name, value) {
  const r = REC[appId] && REC[appId][name];
  if (!r || !store.userId()) return false;
  const n = Math.floor(Number(value) || 0);
  if (!(n > 0)) return false;
  const [key, field, how, cap] = r;
  if (how === 'max') return store.max(key, field, Math.min(n, cap));
  store.add(key, field, Math.min(n, cap));
  return true;
}

/** パーティーゲームで本人が1位（橋の X2.party.award から） */
export function partyWin() {
  if (store.userId()) store.add('recN', 'partyWin', 1);
}
