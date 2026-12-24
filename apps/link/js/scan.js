// MagiLink — QR コードを読む（自前・★ 2026-12-24）。ブラウザに読む機能（BarcodeDetector）があればそれを・なければここで読む（iPhone・PC）
// 流れ：白黒にする → 角の印（1:1:3:1:1）を3つさがす → 位置合わせの印でゆがみを直す → ます目を読む → 誤り訂正 → 文字
import { EC, ALIGN, MASKS, EXP, LOG, mul, formatBits, versionBits, reserved, zigzag, formatPos } from './qr.js';

/** 画素（RGBA）→ 白黒（1＝黒）。まわりの明るさとくらべる（かげ・照明のむらに強い） */
function binarize(img) {
  const { width: w, height: h, data: d } = img, g = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 151 + d[j + 2] * 28) >> 8;
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
  const R = Math.max(12, Math.round(Math.min(w, h) / 14)), b = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), n = (y1 - y0) * (x1 - x0);
      const m = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / n;
      b[y * w + x] = g[y * w + x] < m - 7 ? 1 : 0;
    }
  }
  return { w, h, b };
}
const ratio = (s) => {
  const t = s[0] + s[1] + s[2] + s[3] + s[4];
  if (t < 7) return 0;
  const u = t / 7, v = u * 0.55;
  return Math.abs(s[0] - u) < v && Math.abs(s[1] - u) < v && Math.abs(s[2] - 3 * u) < 3 * v && Math.abs(s[3] - u) < v && Math.abs(s[4] - u) < v ? u : 0;
};
/** (x, y) から向き (dx, dy) に、黒白黒の長さを両側へ数える → [u（1ますの大きさ）, 中心のずれ] か null */
function cross(M, x, y, dx, dy) {
  const at = (i) => { const X = Math.round(x + dx * i), Y = Math.round(y + dy * i); return X < 0 || Y < 0 || X >= M.w || Y >= M.h ? -1 : M.b[Y * M.w + X]; };
  if (at(0) !== 1) return null;
  const s = [0, 0, 1, 0, 0];
  let i = 1, a = 0, b = 0;
  while (at(i) === 1) { s[2]++; i++; } a = i;
  while (at(i) === 0) { s[3]++; i++; }
  while (at(i) === 1) { s[4]++; i++; }
  i = 1;
  while (at(-i) === 1) { s[2]++; i++; } b = i;
  while (at(-i) === 0) { s[1]++; i++; }
  while (at(-i) === 1) { s[0]++; i++; }
  const u = ratio(s);
  return u ? [u, (a - b) / 2] : null;
}
function finders(M) {
  const out = [];
  const step = Math.max(1, Math.floor(M.h / 400));
  for (let y = 0; y < M.h; y += step) {
    const row = y * M.w;
    let s = [0, 0, 0, 0, 0], k = 0;
    for (let x = 0; x <= M.w; x++) {
      const v = x < M.w ? M.b[row + x] : -1;
      if (v === (k % 2 === 0 ? 1 : 0)) { s[k]++; continue; }
      if (k === 0 && !s[0]) continue;
      if (k < 4) { k++; s[k] = v >= 0 ? 1 : 0; continue; }
      if (ratio(s)) {
        let cx = x - s[4] - s[3] - s[2] / 2, cy = y;
        const V = cross(M, cx, cy, 0, 1);
        if (V) {
          cy += V[1];
          const H = cross(M, cx, cy, 1, 0);
          if (H) {
            cx += H[1];
            if (cross(M, cx, cy, 0.7071, 0.7071) || cross(M, cx, cy, 0.7071, -0.7071)) {
              const u = (H[0] + V[0]) / 2, o = out.find((p) => Math.hypot(p.x - cx, p.y - cy) < u * 3 && p.u / u < 1.8 && u / p.u < 1.8);
              if (o) { o.x = (o.x * o.n + cx) / (o.n + 1); o.y = (o.y * o.n + cy) / (o.n + 1); o.u = (o.u * o.n + u) / (o.n + 1); o.n++; } else out.push({ x: cx, y: cy, u, n: 1 });
            }
          }
        }
      }
      s = [s[2], s[3], s[4], v >= 0 ? 1 : 0, 0]; k = 3;
    }
  }
  return out.sort((a, b) => b.n - a.n).slice(0, 8);
}
/** 4つの点の組から、ます目 → 画像 の変え方（射影） */
function homography(src, dst) {
  const A = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-9) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; }
  }
  const h = A.map((r, i) => r[8] / r[i]);
  return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
}
const px = (M, x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= M.w || y >= M.h ? 0 : M.b[y * M.w + x]; };

/** 位置合わせの印（黒・白・黒の 5×5）を、だいたいの場所のまわりでさがす */
function alignAt(M, ex, ey, ux, uy, vx, vy) {
  let best = null, top = 0;
  const R = 5;
  for (let a = -R; a <= R; a += 0.34) for (let b = -R; b <= R; b += 0.34) {
    const x = ex + ux * a + vx * b, y = ey + uy * a + vy * b;
    if (!px(M, x, y)) continue;
    let ok = 0;
    for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) if (px(M, x + ux * c + vx * r, y + uy * c + vy * r) === (Math.max(Math.abs(r), Math.abs(c)) !== 1 ? 1 : 0)) ok++;
    const s = ok - Math.hypot(a, b) * 0.12;
    if (ok >= 21 && s > top + 0.01) { top = s; best = [[x, y]]; } else if (best && ok >= 21 && Math.abs(s - top) <= 0.5) best.push([x, y]);
  }
  if (!best) return null;
  const near = best.filter((p) => Math.hypot(p[0] - best[0][0], p[1] - best[0][1]) < Math.hypot(ux, uy) * 1.2);
  return [near.reduce((s, p) => s + p[0], 0) / near.length, near.reduce((s, p) => s + p[1], 0) / near.length];
}

/** 誤り訂正（リード・ソロモン）。直した中身か null */
function correct(cw, n) {
  const N = cw.length, S = [];
  let bad = false;
  for (let i = 0; i < n; i++) { let s = 0; for (const c of cw) s = mul(s, EXP[i]) ^ c; S.push(s); if (s) bad = true; }
  if (!bad) return cw;
  let C = [1], B = [1], L = 0, m = 1, b = 1;   // 低い位から
  for (let i = 0; i < n; i++) {
    let d = S[i];
    for (let j = 1; j <= L; j++) d ^= mul(C[j] || 0, S[i - j]);
    if (!d) { m++; continue; }
    const T = [...C], f = mul(d, EXP[255 - LOG[b]]);
    for (let j = 0; j < B.length; j++) C[j + m] = (C[j + m] || 0) ^ mul(f, B[j]);
    for (let j = 0; j < C.length; j++) C[j] = C[j] || 0;
    if (2 * L <= i) { L = i + 1 - L; B = T; b = d; m = 1; } else m++;
  }
  if (L > n / 2) return null;
  const val = (p, x) => { let s = 0; for (let i = p.length - 1; i >= 0; i--) s = mul(s, x) ^ p[i]; return s; };
  const om = new Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j <= Math.min(i, C.length - 1); j++) om[i] ^= mul(C[j], S[i - j]);
  const out = [...cw];
  let found = 0;
  for (let i = 0; i < N; i++) {
    const xi = EXP[(255 - i) % 255];   // 位置 i（うしろから）の逆数
    if (val(C, xi)) continue;
    let dn = 0;
    for (let j = 1; j < C.length; j += 2) dn ^= mul(C[j], EXP[(LOG[xi] * (j - 1)) % 255]);
    if (!dn) return null;
    out[N - 1 - i] ^= mul(mul(val(om, xi), EXP[(255 - LOG[dn]) % 255]), EXP[i % 255]);
    found++;
  }
  if (found !== L) return null;
  for (let i = 0; i < n; i++) { let s = 0; for (const c of out) s = mul(s, EXP[i]) ^ c; if (s) return null; }
  return out;
}

/** ます目 → 文字 */
export function decode(g) {
  const n = g.length, ver = (n - 17) / 4;
  if (!EC[ver]) return null;
  const pop = (x) => { let c = 0; while (x) { x &= x - 1; c++; } return c; };
  let best = null, low = 4;
  for (const pos of formatPos(n)) {
    let v = 0;
    for (const [r, c] of pos) v = (v << 1) | (g[r][c] ? 1 : 0);
    for (let ec = 0; ec < 4; ec++) for (let k = 0; k < 8; k++) { const d = pop(v ^ formatBits(ec, k)); if (d < low) { low = d; best = ['M', 'L', 'H', 'Q'][ec] + k; } }
  }
  if (!best) return null;
  const spec = EC[ver][best[0]], f = MASKS[+best[1]], res = reserved(ver), bytes = [];
  let cur = 0, k = 0;
  for (const [r, c] of zigzag(n)) if (!res[r][c]) { cur = (cur << 1) | (g[r][c] !== f(r, c) ? 1 : 0); if (++k === 8) { bytes.push(cur); cur = 0; k = 0; } }
  const B = [];
  for (const [cnt, d] of spec.slice(1)) for (let i = 0; i < cnt; i++) B.push({ d, x: [] });
  let at = 0;
  for (let i = 0; i < Math.max(...B.map((b) => b.d)); i++) for (const b of B) if (i < b.d) b.x.push(bytes[at++]);
  for (let i = 0; i < spec[0]; i++) for (const b of B) b.x.push(bytes[at++]);
  const data = [];
  for (const b of B) { const o = correct(b.x, spec[0]); if (!o) return null; data.push(...o.slice(0, b.d)); }
  let p = 0;
  const take = (c) => { let v = 0; for (let i = 0; i < c; i++, p++) v = (v << 1) | ((data[p >> 3] >> (7 - (p & 7))) & 1); return v; };
  const AN = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:', left = () => data.length * 8 - p;
  let out = '';
  while (left() >= 4) {
    const mode = take(4);
    if (!mode) break;
    if (mode === 4) { const len = take(ver < 10 ? 8 : 16); if (len * 8 > left()) return null; out += new TextDecoder().decode(Uint8Array.from({ length: len }, () => take(8))); }
    else if (mode === 2) { let len = take(ver < 10 ? 9 : 11); for (; len > 1; len -= 2) { const v = take(11); out += AN[Math.floor(v / 45)] + AN[v % 45]; } if (len) out += AN[take(6)]; }
    else if (mode === 1) { let len = take(ver < 10 ? 10 : 12); for (; len >= 3; len -= 3) out += String(take(10)).padStart(3, '0'); if (len) out += String(take(len === 2 ? 7 : 4)).padStart(len, '0'); }
    else if (mode === 7) take(8);
    else return out || null;
  }
  return out || null;
}

/** 絵（ImageData）から QR を読む。読めなければ null */
export function read(img) {
  const M = binarize(img), F = finders(M);
  for (let a = 0; a < F.length; a++) for (let b = a + 1; b < F.length; b++) for (let c = b + 1; c < F.length; c++) {
    const P = [F[a], F[b], F[c]], us = P.map((p) => p.u);
    if (Math.max(...us) / Math.min(...us) > 1.9) continue;
    // いちばん長い辺の向かいが、左上
    const D = (i, j) => Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y), d = [D(1, 2), D(0, 2), D(0, 1)];
    const t = d.indexOf(Math.max(...d)), TL = P[t];
    let [TR, BL] = P.filter((_, i) => i !== t);
    if ((TR.x - TL.x) * (BL.y - TL.y) - (TR.y - TL.y) * (BL.x - TL.x) < 0) [TR, BL] = [BL, TR];
    const l1 = Math.hypot(TR.x - TL.x, TR.y - TL.y), l2 = Math.hypot(BL.x - TL.x, BL.y - TL.y), u = (us[0] + us[1] + us[2]) / 3;
    if (l1 / l2 > 1.8 || l2 / l1 > 1.8) continue;
    const g0 = Math.round(((l1 + l2) / 2 / u + 7 - 17) / 4);
    for (const ver of [g0, g0 + 1, g0 - 1, g0 + 2]) {
      if (!EC[ver]) continue;
      const n = 17 + ver * 4, k = n - 7;
      const ux = (TR.x - TL.x) / k, uy = (TR.y - TL.y) / k, vx = (BL.x - TL.x) / k, vy = (BL.y - TL.y) / k;
      const tries = [];
      if (ver > 1) {   // 右下の位置合わせの印（ます目の n-6.5）
        const e = n - 10, q = alignAt(M, TL.x + ux * e + vx * e, TL.y + uy * e + vy * e, ux, uy, vx, vy);
        if (q) tries.push([[n - 6.5, n - 6.5], q]);
      }
      tries.push([[n - 3.5, n - 3.5], [TR.x + BL.x - TL.x, TR.y + BL.y - TL.y]]);
      for (const [s4, d4] of tries) {
        const H = homography([[3.5, 3.5], [n - 3.5, 3.5], [3.5, n - 3.5], s4], [[TL.x, TL.y], [TR.x, TR.y], [BL.x, BL.y], d4]);
        if (!H) continue;
        const grid = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_x, c) => {
          let s = 0;
          for (const [oy, ox] of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7]]) { const [x, y] = H(c + ox, r + oy); s += px(M, x, y); }
          return s >= 3;
        }));
        if (ver >= 7) { let v = 0; for (let i = 17; i >= 0; i--) v = (v << 1) | (grid[Math.floor(i / 3)][n - 11 + (i % 3)] ? 1 : 0); let x = v ^ versionBits(ver), c2 = 0; while (x) { x &= x - 1; c2++; } if (c2 > 3) continue; }
        const t2 = decode(grid);
        if (t2) return t2;
      }
    }
  }
  return null;
}

let det;   // ブラウザの読む機能（1回だけ調べる）
async function detector() {
  if (det !== undefined) return det;
  try { det = 'BarcodeDetector' in window && (await window.BarcodeDetector.getSupportedFormats()).includes('qr_code') ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null; } catch { det = null; }
  return det;
}
const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
/** 絵か動画の1コマを読む。max＝長いほうの辺 */
export async function scan(src, w, h, max = 640) {
  const D = await detector();
  if (D) { try { const r = await D.detect(src); if (r[0]) return r[0].rawValue; } catch { /* 自前で */ } }
  for (const m of max > 700 ? [640, max] : [max]) {
    const k = Math.min(1, m / Math.max(w, h));
    cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    cx.drawImage(src, 0, 0, cv.width, cv.height);
    const t = read(cx.getImageData(0, 0, cv.width, cv.height));
    if (t) return t;
  }
  return null;
}
