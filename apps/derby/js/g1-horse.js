// MagiDerby — G1 の演出（g1-stage.js）の馬と騎手（★ 2026-12-24 ご指定「馬のデザイン」「人の形も少しおかしい」→ 作り直し）
// ・形は tools/build_g1_horse.py が計算で作った g1-horse.bin（片側だけ入っている。反対側はここで作る）
// ・動き：骨は28本。横から見た動きだけなので、骨1本＝回転と移動（2D）。重なる所は、体積がへらない混ぜ方（半分の角度の複素数で混ぜる）
// ・走り方は、本物の駆け足の順番：後ろ脚→後ろ脚→前脚→前脚→4本とも浮く。1まわり STRIDE 秒。ひづめが地面に着くように、体の高さとかたむきを合わせる
// ・騎手は、足があぶみに、手が馬の首についたままで、ひざとひじの曲がりを計算する
export const STRIDE = 0.44, NB = 28;
const TAU = Math.PI * 2;
const BODY = 0, PELVIS = 1, NECK1 = 2, NECK2 = 3, HEAD = 4, FA = 5, HA = 13, JT = 21, JH = 22, JU = 23, JF = 24, JK = 25, JS = 26, TAIL = 27;

/* ══ 形を読む ══ */
/** g1-horse.bin → { n, pos, nrm, bone(4：骨3つ＋部品の種類), wt(4：重み2つ・かげ・0), uv, idx }。左右あわせた1頭ぶん */
export function parse(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, false) !== 0x47314831 || dv.getUint16(6, true) !== NB) throw new Error('g1-horse.bin の形がちがいます');
  const nv = dv.getUint32(8, true), nt = dv.getUint32(12, true), pad = nv % 2 ? 2 : 0;
  let o = 16;
  const p16 = new Int16Array(buf, o, nv * 3); o += nv * 6 + pad;
  const n8 = new Int8Array(buf, o, nv * 4); o += nv * 4;
  const b8 = new Uint8Array(buf, o, nv * 4); o += nv * 4;
  const w8 = new Uint8Array(buf, o, nv * 4); o += nv * 4;
  const u8 = new Uint8Array(buf, o, nv * 2); o += nv * 2 + pad;
  const ix = new Uint16Array(buf, o, nt * 3);
  const n = nv * 2, pos = new Float32Array(n * 3), nrm = new Int8Array(n * 4), bone = new Uint8Array(n * 4), wt = new Uint8Array(n * 4), uv = new Uint8Array(n * 2), idx = new Uint16Array(nt * 6);
  for (let i = 0; i < nv; i++) {
    const j = i + nv;
    for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p16[i * 3 + k] / 10000; pos[j * 3 + k] = k === 2 ? -pos[i * 3 + k] : pos[i * 3 + k]; }
    for (let k = 0; k < 4; k++) {
      nrm[i * 4 + k] = n8[i * 4 + k]; nrm[j * 4 + k] = k === 2 ? -n8[i * 4 + k] : n8[i * 4 + k];
      const b = b8[i * 4 + k]; bone[i * 4 + k] = b; bone[j * 4 + k] = k < 3 && ((b >= FA && b < FA + 4) || (b >= HA && b < HA + 4)) ? b + 4 : b;   // 反対側の脚の骨
      wt[i * 4 + k] = wt[j * 4 + k] = w8[i * 4 + k];
    }
    uv[i * 2] = u8[i * 2]; uv[j * 2] = b8[i * 4 + 3] === 5 ? 255 - u8[i * 2] : u8[i * 2]; uv[i * 2 + 1] = uv[j * 2 + 1] = u8[i * 2 + 1];   // ゼッケンの数字が裏返らないように
  }
  for (let i = 0; i < nt; i++) { for (let k = 0; k < 3; k++) idx[i * 3 + k] = ix[i * 3 + k]; idx[(nt + i) * 3] = ix[i * 3] + nv; idx[(nt + i) * 3 + 1] = ix[i * 3 + 2] + nv; idx[(nt + i) * 3 + 2] = ix[i * 3 + 1] + nv; }
  return { n, nv, pos, nrm, bone, wt, uv, idx };
}

/** 頂点の計算に足す字（骨の動き）。skin(p, n) で、置く場所と向きが動く */
export const SKIN = `attribute vec4 aB,aW; uniform vec4 uBn[${NB}];
vec2 cm2(vec2 a,vec2 b){ return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
void skin(inout vec3 p,inout vec3 n){ vec4 b=uBn[int(aB.x+.5)]*aW.x+uBn[int(aB.y+.5)]*aW.y+uBn[int(aB.z+.5)]*(1.-aW.x-aW.y); float l=1./length(b.xy); vec2 r=b.xy*l,d=b.zw*l,R=cm2(r,r); p.xy=cm2(R,p.xy)+2.*cm2(d,r); n.xy=cm2(R,n.xy); }
`;

/* ══ 走り方 ══ 表＝[1まわりの中の場所（0＝ひづめが着いた時）, 角度（ラジアン・＋＝前へ）] */
const F = {   // 前脚
  a: [[0, 0.24], [0.115, 0], [0.235, -0.27], [0.36, -0.16], [0.52, 0.10], [0.70, 0.36], [0.86, 0.36]],                                              // 肩〜ひじ
  b: [[0, 0.50], [0.115, -0.02], [0.235, -0.60], [0.33, -0.66], [0.45, -0.28], [0.57, 0.42], [0.69, 1.02], [0.80, 1.10], [0.90, 0.86]],              // うで（地面に対して）
  c: [[0, 0], [0.115, 0.03], [0.235, -0.10], [0.33, -0.90], [0.45, -1.72], [0.57, -1.72], [0.69, -1.06], [0.80, -0.36], [0.90, -0.02]],             // ひざ
  d: [[0, 0.12], [0.115, 0.58], [0.235, -0.12], [0.33, -0.95], [0.45, -1.15], [0.57, -1.05], [0.69, -0.70], [0.80, -0.30], [0.90, 0]],              // 足首
};
const H = {   // 後ろ脚
  a: [[0, 0.50], [0.11, 0.12], [0.22, -0.36], [0.33, -0.32], [0.45, 0], [0.57, 0.36], [0.70, 0.62], [0.82, 0.72], [0.92, 0.64]],                     // もも
  b: [[0, -0.12], [0.11, -0.22], [0.22, 0.10], [0.33, -0.32], [0.45, -0.72], [0.57, -0.88], [0.70, -0.68], [0.82, -0.32], [0.92, -0.13]],            // すね
  c: [[0, -0.06], [0.11, -0.02], [0.22, -0.48], [0.33, 0.28], [0.45, 0.86], [0.57, 0.98], [0.70, 0.68], [0.82, 0.22], [0.92, -0.02]],                // 飛節
  d: [[0, 0.12], [0.11, 0.58], [0.22, -0.05], [0.33, -0.88], [0.45, -1.1], [0.57, -0.92], [0.70, -0.6], [0.82, -0.25], [0.92, 0]],
};
const LEAP = { F: [0.42, 1.12, -1.78, -0.8], F2: [0.34, 0.78, -1.98, -0.9], H: [-0.34, 0.12, -0.42, -0.30], H2: [-0.20, 0.02, -0.34, -0.22] };   // 踏みきって跳ぶ形
/** ★ 2026-12-30 立ち上がる形（星座の馬＝g1-star.js）：後ろ脚で立って、前脚をたたむ。F・F2＝前脚2本・H・H2＝後ろ脚2本・hoof＝後ろのひづめを置く場所 */
const REAR = { F: [0.62, 0.95, -1.62, -0.7], F2: [0.30, 1.05, -1.95, -0.9], H: [-0.52, 0.10, -0.06, 0.10], H2: [-0.30, -0.16, 0.10, 0.06], pit: 0.92, neck: [0.02, -0.12, -0.42], hoof: -0.60 };
/** くり返す表を、なめらかに読む */
function at(tb, x) {
  x -= Math.floor(x);
  const n = tb.length; let i = n - 1; while (i > 0 && tb[i][0] > x) i--;
  const g = (k) => { const m = ((k % n) + n) % n; return [tb[m][0] + Math.floor(k / n), tb[m][1]]; };
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], h = c[0] - b[0], t = (x - b[0]) / h, m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h, m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m1;
}
/* 骨の付け根（曲がる所）。build_g1_horse.py の形に合わせた場所 */
const PV = { pelvis: [-0.15, 1.42], neck1: [0.55, 1.38], neck2: [0.99, 1.60], head: [1.35, 1.84], fA: [0.50, 1.32], fB: [0.425, 0.965], fC: [0.476, 0.545], fD: [0.466, 0.225], hA: [-0.62, 1.30], hB: [-0.43, 0.985], hC: [-0.715, 0.585], hD: [-0.683, 0.225], tail: [-0.93, 1.45],
  jT: [-0.06, 1.82], jH: [0.47, 2.02], jU: [0.388, 1.958], jF: [0.460, 1.714], hand: [0.695, 1.70], jK: [-0.06, 1.815], jS: [0.296, 1.594], foot: [0.03, 1.27] };
const TOE = [[0.60, 0], [0.50, 0]], TOEH = [[-0.545, 0], [-0.65, 0]];   // ひづめの底（先とかかと）
export const PH = [0.36, 0.48, 0, 0.115];   // 脚が着く順番：前（右・左）・後ろ（右・左）
const mix = (a, b, t) => a + (b - a) * t;

export class Rig {
  constructor(off = 0) {
    this.off = off; this.u = new Float32Array(NB * 4); this.th = new Float32Array(NB); this.tx = new Float32Array(NB); this.ty = new Float32Array(NB);
    this.base = Rig.base || (Rig.base = this.#ground());
  }
  /** 骨 i を、親 p の下で、場所 c のまわりに a だけ回す（ox・oy＝親から見たずれ） */
  #put(i, p, c, a, ox = 0, oy = 0) {
    const P = p < 0 ? 0 : this.th[p], X = p < 0 ? 0 : this.tx[p], Y = p < 0 ? 0 : this.ty[p], ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(P), sp = Math.sin(P);
    const x = c[0] + ox - (ca * c[0] - sa * c[1]), y = c[1] + oy - (sa * c[0] + ca * c[1]);
    this.th[i] = P + a; this.tx[i] = cp * x - sp * y + X; this.ty[i] = sp * x + cp * y + Y;
  }
  /** 骨 i についた点の、いまの場所 */
  at(i, c) { const k = Math.cos(this.th[i]), s = Math.sin(this.th[i]); return [k * c[0] - s * c[1] + this.tx[i], s * c[0] + k * c[1] + this.ty[i]]; }
  /** 点 A（骨 i の根元）から T へ、長さ2本ぶんで届かせる。bend＝曲がる向き。もとの形の3点＝a0・b0・c0 */
  #ik(i, j, A, Tg, a0, b0, c0, bend) {
    const l1 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), l2 = Math.hypot(c0[0] - b0[0], c0[1] - b0[1]);
    let dx = Tg[0] - A[0], dy = Tg[1] - A[1], d = Math.hypot(dx, dy) || 1e-6; const m = Math.min(Math.max(d, Math.abs(l1 - l2) * 1.02 + 1e-4), (l1 + l2) * 0.995); dx *= m / d; dy *= m / d; d = m;
    const q = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * bend, a = Math.atan2(dy, dx) + q, K = [A[0] + Math.cos(a) * l1, A[1] + Math.sin(a) * l1];
    const set = (n, ang, p, w) => { this.th[n] = ang; const c = Math.cos(ang), s = Math.sin(ang); this.tx[n] = w[0] - (c * p[0] - s * p[1]); this.ty[n] = w[1] - (s * p[0] + c * p[1]); };
    set(i, a - Math.atan2(b0[1] - a0[1], b0[0] - a0[0]), a0, A);
    set(j, Math.atan2(A[1] + dy - K[1], A[0] + dx - K[0]) - Math.atan2(c0[1] - b0[1], c0[0] - b0[0]), b0, K);
  }
  #legs(p, leap = 0, rear = 0) {
    for (let k = 0; k < 4; k++) {
      const f = k < 2, i = (f ? FA : HA) + (k % 2) * 4, T = f ? F : H, x = p - PH[k], par = f ? BODY : PELVIS, L = f ? (k ? LEAP.F2 : LEAP.F) : (k === 3 ? LEAP.H2 : LEAP.H);
      const a = mix(at(T.a, x), L[0], leap); let b = at(T.b, x);
      if (f) b -= a + this.th[BODY] * 0.7;   // うでの角度は、地面に対して
      b = mix(b, f ? L[1] - a : L[1], leap);
      const v = f ? ['fA', 'fB', 'fC', 'fD'] : ['hA', 'hB', 'hC', 'hD'];
      const R = f ? (k ? REAR.F2 : REAR.F) : (k === 3 ? REAR.H2 : REAR.H), r = (v0, j) => (rear ? mix(v0, R[j], rear) : v0);
      this.#put(i, par, PV[v[0]], r(a, 0)); this.#put(i + 1, i, PV[v[1]], r(b, 1)); this.#put(i + 2, i + 1, PV[v[2]], r(mix(at(T.c, x), L[2], leap), 2)); this.#put(i + 3, i + 2, PV[v[3]], r(mix(at(T.d, x), L[3], leap), 3));
    }
  }
  /** 1まわりの、体の高さと かたむき（着いているひづめが地面にのるように） */
  #ground() {
    const N = 72, fr = new Float32Array(N).fill(NaN), re = new Float32Array(N).fill(NaN);
    for (let k = 0; k < N; k++) {
      const p = k / N; this.#put(BODY, -1, [0, 0], 0); this.#put(PELVIS, BODY, PV.pelvis, this.#flex(p)); this.#legs(p);
      for (let l = 0; l < 4; l++) { const x = (p - PH[l] + 2) % 1; if (x > 0.225) continue; const i = (l < 2 ? FA : HA) + (l % 2) * 4 + 3, y = -Math.min(...(l < 2 ? TOE : TOEH).map((c) => this.at(i, c)[1])), t = l < 2 ? fr : re; t[k] = Number.isNaN(t[k]) ? y : Math.max(t[k], y); }
    }
    const fill = (a, up) => {   // 浮いているあいだは、前後をつないで少し持ちあげる → なめらかに
      const o = Float32Array.from(a);
      for (let k = 0; k < N; k++) if (Number.isNaN(a[k])) { let l = 1, r = 1; while (Number.isNaN(a[(k - l + N) % N])) l++; while (Number.isNaN(a[(k + r) % N])) r++; const t = l / (l + r); o[k] = mix(a[(k - l + N) % N], a[(k + r) % N], t * t * (3 - 2 * t)) + up * Math.sin(Math.PI * t); }
      const s = new Float32Array(N), W = 5;
      for (let k = 0; k < N; k++) { let c = 0; for (let j = -W * 2; j <= W * 2; j++) { const w = Math.exp(-((j / W) ** 2)); s[k] += o[(k + j + N) % N] * w; c += w; } s[k] /= c; }
      return s;
    };
    return { N, f: fill(fr, 0.05), r: fill(re, 0.05) };
  }
  #flex(p) { return 0.045 + 0.11 * Math.cos((p - 0.90) * TAU); }   // 腰の曲がり：4本がまとまる時に丸まる
  /** g＝馬の時間（秒）・leap＝0〜1：踏みきって跳ぶ形・rear＝0〜1：後ろ脚で立ち上がる形 → this.u（骨の値） */
  pose(g, leap = 0, rear = 0) {
    const p0 = g / STRIDE + this.off, p = p0 - Math.floor(p0), { N, f, r } = this.base, q = p * N, i = Math.floor(q) % N, t = q - Math.floor(q), yf = mix(f[i], f[(i + 1) % N], t), yr = mix(r[i], r[(i + 1) % N], t);
    const pit = mix(mix(Math.atan2(yf - yr, 1.12), 0.30, leap), REAR.pit, rear), h0 = mix(yr + ((yf - yr) * 0.62) / 1.12, 0.30, leap);
    this.th[BODY] = pit; this.tx[BODY] = 0; this.ty[BODY] = 0; { const c = Math.cos(pit), s = Math.sin(pit); this.tx[BODY] = s * 1.2; this.ty[BODY] = h0 + 1.2 - c * 1.2; }
    this.#put(PELVIS, BODY, PV.pelvis, mix(this.#flex(p), -0.10, leap)); this.#legs(p, leap, rear);
    const nk = Math.cos((p - 0.06) * TAU);   // 首のふり：前脚が着くときに下がる
    const rn = (v, j) => (rear ? mix(v, REAR.neck[j], rear) : v);
    this.#put(NECK1, BODY, PV.neck1, rn(mix(-0.09 + 0.11 * nk, 0.06, leap) - pit * 0.35, 0)); this.#put(NECK2, NECK1, PV.neck2, rn(mix(-0.05 + 0.06 * nk, 0.08, leap), 1)); this.#put(HEAD, NECK2, PV.head, rn(mix(0.17 - 0.08 * nk, -0.16, leap), 2));
    this.#put(TAIL, PELVIS, PV.tail, mix(0.10 + 0.10 * Math.sin((p - 0.1) * TAU), 0.16, leap));
    // 騎手：腰は、馬のゆれをやわらげて、あまり動かない。足はあぶみ・手は馬の首
    const hip = this.at(BODY, PV.jT), mean = this.mean ??= f.reduce((a, b) => a + b, 0) / N * 0.45 + r.reduce((a, b) => a + b, 0) / N * 0.55, k = 0.55 * (1 - leap);
    const hx = mix(hip[0], PV.jT[0], k) + 0.018 * Math.sin((p + 0.05) * TAU) * (1 - leap), hy = mix(hip[1], PV.jT[1] + mean, k), ja = mix(-0.03 + 0.030 * Math.sin((p + 0.18) * TAU), 0.10, leap);
    this.th[JT] = ja; { const c = Math.cos(ja), s = Math.sin(ja); this.tx[JT] = hx - (c * PV.jT[0] - s * PV.jT[1]); this.ty[JT] = hy - (s * PV.jT[0] + c * PV.jT[1]); }
    this.#put(JH, JT, PV.jH, -ja * 0.8 + mix(0.02, 0.06, leap));
    this.#ik(JK, JS, this.at(JT, PV.jK), this.at(BODY, PV.foot), PV.jK, PV.jS, PV.foot, 1);
    const hd = this.at(NECK1, PV.hand); this.#ik(JU, JF, this.at(JT, PV.jU), [hd[0] + 0.012 * nk, hd[1]], PV.jU, PV.jF, PV.hand, -1);
    if (rear) {   // 後ろのひづめを、水面の決まった場所に置く
      const pt = [HA + 3, HA + 7].map((i) => TOEH.map((c) => this.at(i, c)).sort((a, b) => a[1] - b[1])[0]), lo = pt[0][1] < pt[1][1] ? pt[0] : pt[1];
      for (let b = 0; b < NB; b++) { this.tx[b] += (REAR.hoof - lo[0]) * rear; this.ty[b] -= lo[1] * rear; }
    }
    for (let b = 0; b < NB; b++) { const c = Math.cos(this.th[b] / 2), s = Math.sin(this.th[b] / 2), x = this.tx[b], y = this.ty[b]; this.u[b * 4] = c; this.u[b * 4 + 1] = s; this.u[b * 4 + 2] = (x * c + y * s) / 2; this.u[b * 4 + 3] = (y * c - x * s) / 2; }
    return this.u;
  }
  /** もとの形の点（骨3つ・重み2つ）→ いまの場所（粉を文字へ飛ばすときに使う） */
  skin(x, y, b0, b1, b2, w0, w1, out) {
    const u = this.u, w2 = 1 - w0 - w1, s = [0, 1, 2, 3].map((k) => u[b0 * 4 + k] * w0 + u[b1 * 4 + k] * w1 + u[b2 * 4 + k] * w2), l = 1 / Math.hypot(s[0], s[1]), rx = s[0] * l, ry = s[1] * l, dx = s[2] * l, dy = s[3] * l, Rx = rx * rx - ry * ry, Ry = 2 * rx * ry;
    out[0] = Rx * x - Ry * y + 2 * (dx * rx - dy * ry); out[1] = Rx * y + Ry * x + 2 * (dx * ry + dy * rx);
    return out;
  }
}
