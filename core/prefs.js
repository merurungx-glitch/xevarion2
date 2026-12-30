// XEVARION II — この端末の好み（★ 2026-12-28・起動では読まない。ホーム・設定・ボタンの音が読む）
import * as store from './store.js';

store.define('homeDay', { scope: 'device', def: false });   // ホームの背景を、いつも昼の明るさに（ご指定。ふだんは朝・夕方・夜で変わる）
store.define('tap', { scope: 'device', def: null });        // ボタンの音 { on, kind, vol }
store.define('guide', { sync: false, def: 0 });             // ★ 2026-12-30 ホームの「はじめのご案内」（portal/guide.js）を見た時刻（この端末・このアカウント）

store.define('bgmHush', { scope: 'device', def: true });    // ★ 2026-12-30 MagiMusic の曲が鳴っているあいだ、ゲームの曲を消す（core/bgm.js）

export const homeDay = () => !!store.get('homeDay');
export const setHomeDay = (on) => store.set('homeDay', !!on);

/** ボタンの音：kind＝音の種類（ui/tap.js の KINDS）・vol＝大きさ 1〜3 */
export const tap = () => ({ on: true, kind: 'crystal', vol: 2, ...(store.get('tap') || {}) });
export const setTap = (part) => store.set('tap', { ...tap(), ...part });
export const guide = () => store.get('guide') || 0;
export const setGuide = () => { if (!guide()) store.set('guide', Date.now()); };
export const hush = () => store.get('bgmHush') !== false;
export const setHush = (on) => store.set('bgmHush', !!on);
export const on = store.on;
