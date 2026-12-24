// MagiLink — QR コードを作る（自前・★ 2026-12-24）。文字は UTF-8 の「バイト」・誤り訂正は M・型番 1〜10（URL には 5 で足りる）
// 表（誤り訂正のことばの数・ブロックの分け方・位置合わせの印の場所）は規格（JIS X 0510）どおり
export const EC = {   // 型番ごと・[1ブロックの訂正の数, [ブロックの数, 中身の数], …]（L・M・Q・H）
  1: { L: [7, [1, 19]], M: [10, [1, 16]], Q: [13, [1, 13]], H: [17, [1, 9]] },
  2: { L: [10, [1, 34]], M: [16, [1, 28]], Q: [22, [1, 22]], H: [28, [1, 16]] },
  3: { L: [15, [1, 55]], M: [26, [1, 44]], Q: [18, [2, 17]], H: [22, [2, 13]] },
  4: { L: [20, [1, 80]], M: [18, [2, 32]], Q: [26, [2, 24]], H: [16, [4, 9]] },
  5: { L: [26, [1, 108]], M: [24, [2, 43]], Q: [18, [2, 15], [2, 16]], H: [22, [2, 11], [2, 12]] },
  6: { L: [18, [2, 68]], M: [16, [4, 27]], Q: [24, [4, 19]], H: [28, [4, 15]] },
  7: { L: [20, [2, 78]], M: [18, [4, 31]], Q: [18, [2, 14], [4, 15]], H: [26, [4, 13], [1, 14]] },
  8: { L: [24, [2, 97]], M: [22, [2, 38], [2, 39]], Q: [22, [4, 18], [2, 19]], H: [26, [4, 14], [2, 15]] },
  9: { L: [30, [2, 116]], M: [22, [3, 36], [2, 37]], Q: [20, [4, 16], [4, 17]], H: [24, [4, 12], [4, 13]] },
  10: { L: [18, [2, 68], [2, 69]], M: [26, [4, 43], [1, 44]], Q: [24, [6, 19], [2, 20]], H: [28, [6, 15], [2, 16]] },
};
export const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
export const MASKS = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0, (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];

// 256 の数の体（誤り訂正の計算）
export const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
export const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function ecc(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((v, j) => { h[j] ^= v; h[j + 1] ^= mul(v, EXP[i]); }); g = h; }
  const r = [...data, ...new Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const k = r[i]; if (k) for (let j = 1; j < g.length; j++) r[i + j] ^= mul(g[j], k); }
  return r.slice(data.length);
}
const bch = (v, poly, bits) => { let d = v << bits; const top = 32 - Math.clz32(poly); while (32 - Math.clz32(d) >= top) d ^= poly << (32 - Math.clz32(d) - top); return (v << bits) | d; };
/** 形式の15ビット（ec：L=1・M=0・Q=3・H=2）と、型番の18ビット（7から） */
export const formatBits = (ec, mask) => bch((ec << 3) | mask, 0x537, 10) ^ 0x5412;
export const versionBits = (v) => bch(v, 0x1f25, 12);

/** 中身を置かない場所（印・形式・型番）の表。[r][c] = true */
export function reserved(ver) {
  const n = 17 + ver * 4, m = Array.from({ length: n }, () => new Array(n).fill(false));
  const box = (r0, c0, h, w) => { for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = true; };
  box(0, 0, 9, 9); box(0, n - 8, 9, 8); box(n - 8, 0, 8, 9);
  for (let i = 0; i < n; i++) m[6][i] = m[i][6] = true;
  const A = ALIGN[ver];
  for (const r of A) for (const c of A) if (!((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6))) box(r - 2, c - 2, 5, 5);
  if (ver >= 7) { box(0, n - 11, 6, 3); box(n - 11, 0, 3, 6); }
  return m;
}
/** 中身の並ぶ順（右下から、2列ずつ、上下に） */
export function* zigzag(n) {
  let up = true;
  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; yield [r, c]; yield [r, c - 1]; }
    up = !up;
  }
}
/** 形式の15ビットの場所（2か所・上の位から） */
export function formatPos(n) {
  const a = [], b = [];
  for (let i = 0; i < 6; i++) a.push([8, i]);
  a.push([8, 7], [8, 8], [7, 8]);
  for (let i = 5; i >= 0; i--) a.push([i, 8]);
  for (let i = 0; i < 7; i++) b.push([n - 1 - i, 8]);
  for (let i = 0; i < 8; i++) b.push([8, n - 8 + i]);
  return [a, b];
}

/** 文字 → 白黒の表（true＝黒） */
export function make(text) {
  const bytes = new TextEncoder().encode(text);
  let ver = 0, spec;
  for (let v = 1; v <= 10 && !ver; v++) {
    spec = EC[v].M;
    const cap = spec.slice(1).reduce((s, [k, d]) => s + k * d, 0);
    if (bytes.length * 8 + 4 + (v < 10 ? 8 : 16) <= cap * 8) ver = v;
  }
  if (!ver) throw new Error('qr: 長すぎます');
  const total = spec.slice(1).reduce((s, [k, d]) => s + k * d, 0);
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  for (let i = 0; i < 4 && bits.length < total * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; data.length < total; i++) data.push(i % 2 ? 0x11 : 0xec);
  // ブロックに分けて、訂正を付けて、混ぜる
  const D = [], E = [];
  let at = 0;
  for (const [k, d] of spec.slice(1)) for (let i = 0; i < k; i++) { const b = data.slice(at, (at += d)); D.push(b); E.push(ecc(b, spec[0])); }
  const out = [];
  for (let i = 0; i < Math.max(...D.map((x) => x.length)); i++) for (const b of D) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < spec[0]; i++) for (const b of E) out.push(b[i]);
  // 並べる
  const n = 17 + ver * 4, res = reserved(ver), m = Array.from({ length: n }, () => new Array(n).fill(false));
  const finder = (r0, c0) => { for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) m[r0 + r][c0 + c] = r === 0 || r === 6 || c === 0 || c === 6 || (r > 1 && r < 5 && c > 1 && c < 5); };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  for (let i = 8; i < n - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  const A = ALIGN[ver];
  for (const r of A) for (const c of A) if (!((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6))) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) m[r + y][c + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1;
  m[n - 8][8] = true;
  if (ver >= 7) { const v = versionBits(ver); for (let i = 0; i < 18; i++) { const b = ((v >> i) & 1) === 1, r = Math.floor(i / 3), c = n - 11 + (i % 3); m[r][c] = m[c][r] = b; } }
  let i = 0;
  const base = m.map((r) => [...r]);
  for (const [r, c] of zigzag(n)) if (!res[r][c]) { base[r][c] = i < out.length * 8 && ((out[i >> 3] >> (7 - (i & 7))) & 1) === 1; i++; }
  let best = null, low = Infinity;
  MASKS.forEach((f, k) => {
    const g = base.map((row, r) => row.map((v, c) => (res[r][c] ? v : v !== f(r, c))));
    const fb = formatBits(0, k), [pa, pb] = formatPos(n);
    for (let j = 0; j < 15; j++) { const b = ((fb >> (14 - j)) & 1) === 1; g[pa[j][0]][pa[j][1]] = b; g[pb[j][0]][pb[j][1]] = b; }
    g[n - 8][8] = true;
    const p = penalty(g);
    if (p < low) { low = p; best = g; }
  });
  return best;
}
function penalty(g) {
  const n = g.length;
  let p = 0, dark = 0;
  const line = (get) => {
    let run = 1;
    for (let i = 1; i <= n; i++) { if (i < n && get(i) === get(i - 1)) run++; else { if (run >= 5) p += run - 2; run = 1; } }
    for (let i = 0; i + 11 <= n; i++) {
      let s = '';
      for (let j = 0; j < 11; j++) s += get(i + j) ? 1 : 0;
      if (s === '10111010000' || s === '00001011101') p += 40;
    }
  };
  for (let r = 0; r < n; r++) { line((i) => g[r][i]); line((i) => g[i][r]); }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (g[r][c]) dark++;
    if (r && c && g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) p += 3;
  }
  return p + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
}
