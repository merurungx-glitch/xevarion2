// MagiMusic — イコライザの数字（★ 2026-12-24）。その場で効かせるとき（player.js の Web Audio）と、曲にかけてしまうとき（pcm.js）で、同じ音にする
import { room, kindOf } from './hall.js';

export const BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const Q = 1.41;
export const MAX = 12;
export const HALL = BANDS.length;   // g の中で、響きの印の場所
export const FLAT = Object.freeze(BANDS.map(() => 0));
/** 決まった形 10（＋そのまま）。g の11番目＝会場の響き（hall.js）：1＝ライブ（★ 2026-12-25）・2＝コンサートホール（★ 2026-12-30） */
export const PRESETS = [
  { id: 'flat', name: 'そのまま', g: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bass', name: '低音', g: [6, 6, 5, 3, 0.5, 0, 0, 0, 0, 0] },
  { id: 'treble', name: '高音', g: [0, 0, 0, 0, 0, 0.5, 2, 3.5, 5, 5.5] },
  { id: 'vocal', name: 'ボーカル', g: [-3, -2, -1, 0.5, 2.5, 4, 4, 2.5, 0.5, 0] },
  { id: 'night', name: '夜', g: [4, 3.5, 2, 0.5, 0, 1, 1.5, 0.5, -1.5, -3] },
  { id: 'rock', name: 'ロック', g: [4.5, 3.5, 2, 0, -1, -0.5, 1, 2.5, 3.5, 4] },
  { id: 'live', name: 'ライブ', g: [3, 3, 2, 0, -1, 0, 1.5, 2.5, 3, 3, 1] },
  { id: 'orch', name: 'オーケストラ', g: [1.5, 2, 2, 1, 0, -0.5, 0, 1, 2, 2.5, 2] },
  { id: 'acoustic', name: 'アコースティック', g: [2, 2.5, 2, 1, 1.5, 1, 2, 2.5, 2.5, 1.5] },
  { id: 'dance', name: 'ダンス', g: [6, 5, 2, 0, 0, -1, 0.5, 2, 3, 3] },
  { id: 'talk', name: '話し声', g: [-8, -6, -3, 0, 2, 3.5, 4, 3, 0, -3] },
];
export const clean = (g) => [...BANDS.map((_, i) => Math.max(-MAX, Math.min(MAX, Math.round((Number(g?.[i]) || 0) * 2) / 2))), ...(g?.[HALL] ? [kindOf(g[HALL])] : [])];
export const isFlat = (g) => !g || g.every((x) => !x);
export const sig = (g) => clean(g).join(',');

/** 1つの高さのふくらみ（Web Audio の peaking と同じ式） */
export function coef(f, g, rate) {
  const A = 10 ** (g / 40), w = (2 * Math.PI * Math.min(f, rate * 0.49)) / rate, al = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + al / A;
  return [(1 + al * A) / a0, (-2 * c) / a0, (1 - al * A) / a0, (-2 * c) / a0, (1 - al / A) / a0];
}
/** 高さ f での、全部を合わせた大きさ（dB） */
export function gainAt(g, f, rate = 48000) {
  const w = (2 * Math.PI * f) / rate;
  let db = 0;
  for (let i = 0; i < BANDS.length; i++) {
    if (!g[i]) continue;
    const [b0, b1, b2, a1, a2] = coef(BANDS[i], g[i], rate), c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
    const nr = b0 + b1 * c1 + b2 * c2, ni = b1 * s1 + b2 * s2, dr = 1 + a1 * c1 + a2 * c2, di = a1 * s1 + a2 * s2;
    db += 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di));
  }
  return db;
}
/** 大きくしすぎて割れないように、先に下げておく大きさ（かけ算の数） */
export function pre(g) {
  let m = 0;
  for (let i = 0; i <= 60; i++) m = Math.max(m, gainAt(g, 20 * 1000 ** (i / 60)));
  return 10 ** ((-0.6 * m) / 20) * room(kindOf(g[HALL]));
}
/** はみ出しそうな所だけ、まるくおさえる（0.7 まではそのまま） */
export const soft = (x) => { const a = Math.abs(x); return a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3)); };
