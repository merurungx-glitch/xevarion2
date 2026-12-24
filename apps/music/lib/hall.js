// MagiMusic — 会場の響き（イコライザの「ライブ」・★ 2026-12-25 ご要望）
// ・その場で効かせるとき（player.js の ConvolverNode）と、曲にかけてしまうとき（pcm.js）で同じ音にする：
//   響きの計算は make() の1つだけ。Web Audio には、「パン」と1回だけ鳴らしたときの響き（ir）を写して渡す
// ・しくみ：左右をまぜる → 低い所を切る → 22ミリ秒おくれて、壁に当たった音（taps）と、長くのこる響き（くし形 8つ → ならす 4つ）
const COMB = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], ALL = [556, 441, 341, 225], SPREAD = 23, BACK = 0.87, DAMP = 0.34;   // 44.1kHz のときの長さ
const PRE = 0.022, TAPS = [[[0.031, 3.4], [0.053, 2.2]], [[0.037, 3.2], [0.061, 2]]];
const LEN = 2.4, WET = 0.34;   // WET＝もとの音にくらべた、響きの大きさ
/** 響きが足されるぶん、先に下げておく */
export const ROOM = 0.88;

/** 少しずつ渡すと、響きだけを返す：run(左, 右) → [左, 右] */
export function make(rate) {
  const k = rate / 44100, N = 1 << 13 << (rate > 96000 ? 1 : 0), ring = new Float32Array(N), hp = Math.exp((-2 * Math.PI * 170) / rate);
  const line = (n) => ({ b: new Float32Array(Math.max(1, Math.round(n * k))), i: 0, s: 0 });
  const side = [0, SPREAD].map((d) => ({ comb: COMB.map((n) => line(n + d)), all: ALL.map((n) => line(n + d)) }));
  const pre = Math.round(PRE * rate), taps = TAPS.map((t) => t.map(([s, g]) => [Math.round(s * rate), g]));
  let w = 0, x1 = 0, y1 = 0;
  return (l, r = l) => {
    const n = l.length, out = [new Float32Array(n), new Float32Array(n)], M = N - 1;
    for (let p = 0; p < n; p += 1024) {   // ring をこえないように、少しずつ
      const m = Math.min(1024, n - p);
      for (let i = 0; i < m; i++) { const x = 0.5 * (l[p + i] + r[p + i]); y1 = hp * (y1 + x - x1); x1 = x; ring[(w + i) & M] = y1; }
      for (let c = 0; c < 2; c++) {
        const y = out[c].subarray(p, p + m);
        for (const f of side[c].comb) {
          const b = f.b, z = b.length;
          let q = f.i, s = f.s;
          for (let i = 0; i < m; i++) {
            const v = b[q];
            s = v * (1 - DAMP) + s * DAMP;
            b[q] = ring[(w + i - pre) & M] + s * BACK + 1e-20;   // 1e-20＝とても小さい数の計算でおそくならないように
            if (++q === z) q = 0;
            y[i] += v;
          }
          f.i = q; f.s = s;
        }
        for (const [d, g] of taps[c]) for (let i = 0; i < m; i++) y[i] += g * ring[(w + i - d) & M];
        for (const f of side[c].all) {
          const b = f.b, z = b.length;
          let q = f.i;
          for (let i = 0; i < m; i++) { const v = b[q], x = y[i]; b[q] = x + v * 0.5; y[i] = v - x * 0.5; if (++q === z) q = 0; }
          f.i = q;
        }
      }
      w = (w + m) & M;
    }
    return out;
  };
}
const made = new Map();
/** 「パン」と1回だけ鳴らしたときの響き → { ch: [左, 右], k: 大きさをそろえる数 }。ch には k をかけてある */
export function ir(rate) {
  let v = made.get(rate);
  if (v) return v;
  const one = new Float32Array(Math.ceil(LEN * rate));
  one[0] = 1;
  const ch = make(rate)(one), k = WET / Math.sqrt(ch.reduce((a, y) => a + y.reduce((b, x) => b + x * x, 0), 0) / 2);
  ch.forEach((y) => { for (let i = 0; i < y.length; i++) y[i] *= k; });
  made.set(rate, (v = { ch, k }));
  return v;
}
