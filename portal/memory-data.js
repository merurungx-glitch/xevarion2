// XEVARION II — 「思い出」で見返せるシーンの台帳（★ 2026-12-28 ご指定「どこかから振り返って見られるように」）
// from の時刻をすぎたものだけ、メニューの「思い出」に並ぶ（画面は portal/memory.js）
import { serverNow } from '../core/clock.js';

export const SCENES = [
  { id: 'newyear27', title: '新春のごあいさつ 2027', sub: 'たきなと千尋から、はじめてのごあいさつ', from: Date.parse('2027-01-01T00:00:00+09:00'), pic: 'assets/lobby/newyear-sunrise-wide-1672.webp', who: ['takina', 'chihiro'], play: () => import('./newyear.js').then((m) => m.play({ again: true })) },
];
export const list = (now = serverNow()) => SCENES.filter((s) => now >= s.from).sort((a, b) => b.from - a.from);
