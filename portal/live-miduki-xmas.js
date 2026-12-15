// XEVARION II — 美月（クリスマス）の LIVE β の橋（★ 2026-12-15 ご指定「美月(Xmas) LIVE β」）
// ・エンジンは live-miduki-xmas-engine.js（tools/build_live.py が art/live/miduki-xmas/ から作る）・橋の中身は live-rich.js
// ・仕草：おかえり（メリークリスマス）・ほほえみ・ウインク・冬の風・照れる（押すたびに順に）
import * as E from './live-miduki-xmas-engine.js';
import { makeCreate } from './live-rich.js';

export const create = makeCreate(E, ['laugh', 'wink', 'breeze', 'shy'], [505, 208]);
