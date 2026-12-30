// MagiMusic — 会場の響き（イコライザの「ライブ」・★ 2026-12-25 ご要望／「オーケストラ」の大きなホール・★ 2026-12-30 ご要望）
// ・その場で効かせるとき（player.js の ConvolverNode）と、曲にかけてしまうとき（pcm.js）で同じ音にする：
//   響きの計算は make() の1つだけ。Web Audio には、「パン」と1回だけ鳴らしたときの響き（ir）を写して渡す
// ・しくみ：左右をまぜる → 低い所を切る → 少しおくれて、壁に当たった音（taps）と、長くのこる響き（くし形 8つ → ならす 4つ）
const COMB = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], ALL = [556, 441, 341, 225];   // 44.1kHz のときの長さ
/** 会場の種類。size＝広さ・back＝のこり方・damp＝高い音の消え方・pre＝おくれ・taps＝壁から来る音（左・右）・len＝長さ・wet＝もとの音にくらべた大きさ・room＝足されるぶん、先に下げておく数・hp／lp＝響きにしない低い音・高い音・wide＝左右のちがい */
const KIND = {
  1: { size: 1, back: 0.87, damp: 0.34, pre: 0.022, taps: [[[0.031, 3.4], [0.053, 2.2]], [[0.037, 3.2], [0.061, 2]]], len: 2.4, wet: 0.34, room: 0.88, hp: 170, lp: 0, wide: 23 },
  // コンサートホール：横の壁から来る音を左右でずらして広げ、弦と管の余韻をゆっくり長くのこす（低い音もやわらかく響く）
  2: { size: 1.37, back: 0.872, damp: 0.25, pre: 0.036, taps: [[[0.019, 3.6], [0.029, 2.9], [0.043, 2.4], [0.059, 1.8], [0.081, 1.2]], [[0.023, 3.5], [0.034, 2.8], [0.049, 2.2], [0.067, 1.6], [0.089, 1.1]]], len: 3.6, wet: 0.46, room: 0.82, hp: 105, lp: 6800, wide: 41 },
};
/** 響きが足されるぶん、先に下げておく数 */
export const room = (kind) => KIND[kind]?.room || 1;
/** 知らない数は「ライブ」にする（新しい形のしるしを、前の版の端末が読んでもよいように） */
export const kindOf = (v) => (v ? (KIND[v] ? +v : 1) : 0);

/** 少しずつ渡すと、響きだけを返す：run(左, 右) → [左, 右] */
export function make(rate, kind = 1) {
  const { size, back: BACK, damp: DAMP, pre: PRE, taps: TAPS, hp: HP, lp: LP, wide: SPREAD } = KIND[kind];
  const k = (rate / 44100) * size, N = 1 << Math.ceil(Math.log2(0.1 * rate + 1024)), ring = new Float32Array(N), hp = Math.exp((-2 * Math.PI * HP) / rate), lp = LP ? Math.exp((-2 * Math.PI * LP) / rate) : 0;
  const line = (n) => ({ b: new Float32Array(Math.max(1, Math.round(n * k))), i: 0, s: 0 });
  const side = [0, SPREAD].map((d) => ({ comb: COMB.map((n) => line(n + d)), all: ALL.map((n) => line(n + d)) }));
  const pre = Math.round(PRE * rate), taps = TAPS.map((t) => t.map(([s, g]) => [Math.round(s * rate), g]));
  let w = 0, x1 = 0, y1 = 0, z1 = 0;
  return (l, r = l) => {
    const n = l.length, out = [new Float32Array(n), new Float32Array(n)], M = N - 1;
    for (let p = 0; p < n; p += 1024) {   // ring をこえないように、少しずつ
      const m = Math.min(1024, n - p);
      for (let i = 0; i < m; i++) { const x = 0.5 * (l[p + i] + r[p + i]); y1 = hp * (y1 + x - x1); x1 = x; z1 = y1 + (z1 - y1) * lp; ring[(w + i) & M] = z1; }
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
export function ir(rate, kind = 1) {
  const id = `${rate}:${kind}`, K = KIND[kind];
  let v = made.get(id);
  if (v) return v;
  const one = new Float32Array(Math.ceil(K.len * rate));
  one[0] = 1;
  const ch = make(rate, kind)(one), k = K.wet / Math.sqrt(ch.reduce((a, y) => a + y.reduce((b, x) => b + x * x, 0), 0) / 2);
  ch.forEach((y) => { for (let i = 0; i < y.length; i++) y[i] *= k; });
  made.set(id, (v = { ch, k }));
  return v;
}
