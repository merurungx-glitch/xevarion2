// XEVARION II — 美月の新しい動き（LIVE β）を portal/live.js から使うための橋（★ 2026-12-14 ご指定「live で拡充した美月の動きを LD に反映」）
// ・エンジンは live-miduki-engine.js（tools/build_live.py が art/live/miduki/ から作る）・橋の中身は live-rich.js（★ 2026-12-15 クリスマスと共通にした）
// ・仕草：おかえり（あいさつ）・ほほえみ・ウインク・潮風・照れる（押すたびに順に）。手を振る・びっくりは調整中なので使わない
import * as E from './live-miduki-engine.js';
import { makeCreate } from './live-rich.js';

export const create = makeCreate(E, ['laugh', 'wink', 'breeze', 'shy'], [480, 170]);
