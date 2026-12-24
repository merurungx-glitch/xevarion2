// MagiMusic — 曲の絵：自動のデザイン（形6つ × 色8つ・自作）・写真や動画の場面を小さくする・画面を包む色（★ 2026-12-24）
const PAL = [   // [上, 中, 下, さし色]
  ['#ff8a5c', '#c23c8e', '#3b1f7a', '#fff1c4'], ['#28c5e8', '#0a63d8', '#0b2a8c', '#dffaff'], ['#37d6a0', '#0e8f86', '#0b3f63', '#e9ffd9'], ['#7a5cff', '#3b2fb0', '#1a1550', '#ffd9f6'],
  ['#ffd05a', '#ff7aa8', '#8a3df0', '#fffbe6'], ['#8fd3ff', '#5a7bff', '#3a2f9e', '#ffffff'], ['#ff9fb8', '#e0457b', '#5b1a5e', '#ffe9c9'], ['#b6e35a', '#2fa36b', '#0d4a5a', '#fdffe0'],
];
const KINDS = 6;
export const KEYS = Array.from({ length: KINDS * PAL.length }, (_, i) => `${i % KINDS}-${(i * 5) % PAL.length}`);
/** 名前などから、いつも同じ絵に決まる */
export function keyOf(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return `${h % KINDS}-${(h >>> 9) % PAL.length}`; }
const ok = (k) => (/^[0-5]-[0-7]$/.test(k || '') ? k : '0-0');

function draw(key, S) {
  const [kind, pi] = ok(key).split('-').map(Number), [a, b, c, w] = PAL[pi], cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = cv.height = S;
  g.scale(S / 100, S / 100);
  const bg = g.createLinearGradient(kind % 2 ? 100 : 0, 0, kind % 2 ? 10 : 70, 100);
  bg.addColorStop(0, a); bg.addColorStop(0.55, b); bg.addColorStop(1, c);
  g.fillStyle = bg;
  g.fillRect(0, 0, 100, 100);
  g.fillStyle = g.strokeStyle = w;
  g.lineCap = 'round';
  const dot = (x, y, r, al) => { g.globalAlpha = al; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (kind === 0) {   // 夕日と波
    dot(68, 34, 17, 0.95);
    for (let i = 0; i < 4; i++) { g.globalAlpha = 0.16 + i * 0.07; g.beginPath(); g.moveTo(0, 100); for (let x = 0; x <= 100; x += 2) g.lineTo(x, 62 + i * 9 + Math.sin(x / 11 + i * 1.7) * 4.5); g.lineTo(100, 100); g.fill(); }
  } else if (kind === 1) {   // 音の柱
    for (let i = 0; i < 9; i++) { const h = 16 + 46 * Math.abs(Math.sin(i * 1.13 + 0.6)); g.globalAlpha = 0.35 + 0.07 * i; g.lineWidth = 5.4; g.beginPath(); g.moveTo(14 + i * 9, 50 - h / 2); g.lineTo(14 + i * 9, 50 + h / 2); g.stroke(); }
  } else if (kind === 2) {   // レコード
    for (let i = 0; i < 6; i++) { g.globalAlpha = 0.18 + i * 0.05; g.lineWidth = 1.5; g.beginPath(); g.arc(50, 50, 40 - i * 4.6, 0, 7); g.stroke(); }
    dot(50, 50, 13, 0.95);
    g.globalAlpha = 1; g.fillStyle = b; g.beginPath(); g.arc(50, 50, 3.4, 0, 7); g.fill();
  } else if (kind === 3) {   // 夜空
    for (let i = 0; i < 26; i++) dot((i * 37.7) % 100, (i * 23.3) % 74, i % 5 ? 0.8 : 1.7, i % 3 ? 0.55 : 0.95);
    dot(72, 26, 11, 0.95);
    g.globalAlpha = 1; g.fillStyle = a; g.beginPath(); g.arc(77, 22.5, 9.6, 0, 7); g.fill();
    g.fillStyle = c; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(0, 100); g.lineTo(0, 80); g.lineTo(26, 62); g.lineTo(46, 79); g.lineTo(68, 58); g.lineTo(100, 84); g.lineTo(100, 100); g.fill();
  } else if (kind === 4) {   // ななめの帯
    g.lineWidth = 7;
    for (let i = 0; i < 7; i++) { g.globalAlpha = 0.1 + i * 0.065; g.beginPath(); g.moveTo(-10 + i * 19, 108); g.lineTo(26 + i * 19, -8); g.stroke(); }
    dot(30, 32, 8, 0.95);
  } else {   // 音符
    for (let i = 0; i < 3; i++) { g.globalAlpha = 0.16; g.lineWidth = 1.4; g.beginPath(); for (let x = 0; x <= 100; x += 3) g.lineTo(x, 26 + i * 11 + Math.sin(x / 17) * 6); g.stroke(); }
    g.globalAlpha = 0.96;
    for (const [x, y] of [[34, 70], [64, 63]]) { g.save(); g.translate(x, y); g.rotate(-0.36); g.beginPath(); g.ellipse(0, 0, 9.4, 6.9, 0, 0, 7); g.fill(); g.restore(); }
    g.lineWidth = 3.6; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(41.6, 68); g.lineTo(41.6, 33); g.moveTo(71.6, 61); g.lineTo(71.6, 26); g.stroke();
    g.beginPath(); g.moveTo(39.8, 31.5); g.lineTo(73.4, 23.6); g.lineTo(73.4, 33.4); g.lineTo(39.8, 41.3); g.fill();
  }
  g.globalAlpha = 1;
  return cv;
}
const cache = new Map();
/** 自動の絵の URL（同じ絵は1回だけ作る） */
export function url(key, big = false) {
  const k = ok(key) + (big ? 'L' : '');
  if (!cache.has(k)) cache.set(k, draw(key, big ? 512 : 160).toDataURL('image/jpeg', big ? 0.9 : 0.86));
  return cache.get(k);
}
export const colOf = (key) => { const p = PAL[+ok(key).split('-')[1]]; return dark([p[1], p[2]]); };

// ---------- 色 ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lum = (c) => { const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
/** 白い字が読める暗さまで落とす */
function dark(l) { return l.map((h, i) => { let c = rgb(h); const max = i ? 0.035 : 0.12; for (let n = 0; n < 40 && lum(c) > max; n++) c = c.map((v) => v * 0.94); return hex(c); }); }
function colors(cv) {
  const s = document.createElement('canvas'), g = s.getContext('2d', { willReadFrequently: true });
  s.width = s.height = 12;
  g.drawImage(cv, 0, 0, 12, 12);
  const d = g.getImageData(0, 0, 12, 12).data, b = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < d.length; i += 4) {
    const [r, gg, bb] = [d[i], d[i + 1], d[i + 2]], mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb), ch = mx - mn, w = 0.05 + (ch / 255) * (mx / 255);
    const h = !ch ? 0 : mx === r ? ((gg - bb) / ch + 6) % 6 : mx === gg ? (bb - r) / ch + 2 : (r - gg) / ch + 4, k = b[Math.floor(h * 2) % 12];
    k[0] += r * w; k[1] += gg * w; k[2] += bb * w; k[3] += w;
  }
  const top = b.sort((x, y) => y[3] - x[3]), one = (k) => hex([k[0] / k[3], k[1] / k[3], k[2] / k[3]]);
  return dark([one(top[0]), one(top[1][3] > top[0][3] * 0.3 ? top[1] : top[0])]);
}

/** 絵（Blob・video・canvas）を 640×640 の正方形にする → { blob, col }。暗すぎる（真っ黒な場面）ときは dim: true */
export async function shrink(x) {
  let im = x, u = '';
  if (x instanceof Blob || Object.prototype.toString.call(x) === '[object Blob]' || Object.prototype.toString.call(x) === '[object File]') {
    u = URL.createObjectURL(x);
    im = new Image();
    im.src = u;
    await im.decode();
  }
  try {
    const W = im.videoWidth || im.naturalWidth || im.width, H = im.videoHeight || im.naturalHeight || im.height, s = Math.min(W, H), S = Math.min(640, Math.max(200, s));
    if (!s) throw new Error('size');
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = cv.height = S;
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, S, S);
    g.drawImage(im, (W - s) / 2, (H - s) / 2, s, s, 0, 0, S, S);
    const t = document.createElement('canvas'), h = t.getContext('2d');
    t.width = t.height = 8;
    h.drawImage(cv, 0, 0, 8, 8);
    const d = h.getImageData(0, 0, 8, 8).data;
    let mx = 0;
    for (let i = 0; i < d.length; i += 4) mx = Math.max(mx, d[i], d[i + 1], d[i + 2]);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.86));
    if (!blob) throw new Error('jpeg');
    return { blob, col: colors(cv), dim: mx < 40 };
  } finally { if (u) URL.revokeObjectURL(u); }
}
