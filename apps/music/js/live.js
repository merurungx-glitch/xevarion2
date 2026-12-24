// MagiMusic — ライブモード（仮の名前・★ 2026-12-25 ご要望）：音に合わせて、音の高さのバーと、画面のまわりの光が動く
//
// ・音の大きさは親の窓（player.js の spectrum）から読む。読めない端末（OS が古い iPhone）では、ゆっくりゆれる光だけにする
// ・光（まわり・照明）は小さな画（lo・長いほうが220）にかいて引きのばす＝ぼかしを使わずにやわらかく見え、電池も使わない。バーと細い線だけ、くっきりした画（hi）にかく
// ・★ 光のちかちかは体によくない人がいる → 画面全体を光らせない・明るさは急に変えない（1拍で 0.12秒かけて上がり、0.4秒かけて下がる）
import { M, S, P } from './ui.js';

const box = document.createElement('div');
box.className = 'stg';
box.setAttribute('aria-hidden', 'true');
box.innerHTML = '<canvas></canvas><canvas></canvas>';
const [lo, hi] = box.children, l = lo.getContext('2d', { alpha: false }), h = hi.getContext('2d');
let host = null, raf = 0, last = 0, t = 0, w = 0, ht = 0, dpr = 1, lw = 0, lh = 0, base = 0, tall = 0, n = 0;
let bar = [], cap = [], top = [], bits = [], beat = 0, slow = 0, all = 0, side = 0, lock = null, hue = [200, 320], sat = 92, line = null;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || window.parent.document.documentElement.dataset.motion === 'reduced';
const saver = () => document.documentElement.dataset.power === 'saver';
const TAU = Math.PI * 2, lerp = (a, b, x) => a + (b - a) * x;
/** 色：u＝画面の左右の場所（0〜1）。にじいろ／曲の絵の色 */
const hueAt = (u) => (S.set.lvC === 'art' ? lerp(hue[0], hue[1], 0.5 - 0.5 * Math.cos((u + t * 0.03) * TAU)) : (u * 300 + t * 14) % 360);
const ink = (u, li, a = 1) => `hsl(${hueAt(u).toFixed(0)} ${sat}% ${li}% / ${a})`;

/** 曲の絵の色から、光の色を2つ決める */
export function song(s) {
  const hs = M.col(s).map((c) => {
    h.fillStyle = '#000'; h.fillStyle = c;
    const v = parseInt(h.fillStyle.slice(1), 16), [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255].map((x) => x / 255), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    return [d ? (((mx === r ? (g - b) / d : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60) + 360) % 360 : 220, d];
  });
  let [a, b] = [hs[0][0], hs[1][0]];
  if (b - a > 180) b -= 360; else if (a - b > 180) b += 360;
  if (Math.abs(b - a) < 34) b = a + (b >= a ? 34 : -34);   // 似た色どうしのときは、少しはなす
  hue = [a, b];
  sat = S.set.lvC === 'art' && Math.max(hs[0][1], hs[1][1]) < 0.09 ? 30 : 92;
}
/** 画面の大きさと、バーの根もと（曲名のすぐ上）を測る */
export function fit() {
  if (!host) return;
  const r = host.getBoundingClientRect(), f = host.querySelector('.nw-b')?.getBoundingClientRect();
  if (!r.width) return;
  w = r.width; ht = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
  if (hi.width !== Math.round(w * dpr) || hi.height !== Math.round(ht * dpr)) { hi.width = Math.round(w * dpr); hi.height = Math.round(ht * dpr); }
  const k = 220 / Math.max(w, ht);
  lw = Math.round(w * k); lh = Math.round(ht * k);
  if (lo.width !== lw || lo.height !== lh) { lo.width = lw; lo.height = lh; }
  const low = ht <= 500 || !f, ly = host.classList.contains('ly');   // low＝横向きのスマホ：いちばん下から。ly＝歌詞が出ている：字に重ならないように、ひくく
  base = low ? ht : f.top - r.top - 10;
  tall = low ? ht * (ly ? 0.3 : 0.5) : Math.min(base * (ly ? (ht > w ? 0.2 : 0.3) : 0.46), 380);
  const m = Math.max(24, Math.min(72, Math.round(w / (w > 700 ? 21 : 13))));
  if (m !== n) { n = m; bar = Array(n).fill(0); cap = Array(n).fill(0); top = Array(n).fill(0.4); }
  line = null;
}
const seen = new ResizeObserver(fit);

/** 音を読んで、バーの高さと拍を決める */
function hear(dt) {
  const s = P.on ? M.spectrum() : null, F0 = 45, F1 = 14000;
  let sum = 0, bass = 0;
  for (let i = 0; i < n; i++) {
    let v = 0;
    if (s) {
      const a = (F0 * (F1 / F0) ** (i / n)) / s.hz, b = (F0 * (F1 / F0) ** ((i + 1) / n)) / s.hz;
      if (b - a < 1.6) { const m = (a + b) / 2, j = Math.floor(m); v = lerp(s.f[j], s.f[j + 1], m - j); }   // 低い音：1本のはばより目が粗い → あいだをなめらかに
      else for (let j = Math.ceil(a), e = Math.min(s.f.length - 1, Math.floor(b)); j <= e; j++) if (s.f[j] > v) v = s.f[j];
      v = (v / 255) ** 1.7;
      top[i] = Math.max(0.24, v, top[i] - dt * 0.035);   // 小さな音の曲でも、ほどよく動くように（高さごとの、このごろのいちばん大きい音にそろえる）
      v = Math.min(1, v / lerp(1, top[i], 0.72)) * 0.96;
    } else if (P.on && !P.wait) v = 0.2 + 0.14 * Math.sin(t * 1.7 + i * 0.5) + 0.1 * Math.sin(t * 2.9 - i * 0.23);
    bar[i] += (v - bar[i]) * Math.min(1, dt * (v > bar[i] ? 26 : 7.5));
    cap[i] = Math.max(bar[i], cap[i] - dt * 0.32);
    sum += bar[i];
    if (i < n * 0.22) bass += bar[i];
  }
  bass /= n * 0.22;
  all += (sum / n - all) * Math.min(1, dt * 5);
  slow += (bass - slow) * Math.min(1, dt * 1.6);
  const hit = Math.max(0, Math.min(1, (bass - slow) * 3.4));
  beat += (hit - beat) * Math.min(1, dt * (hit > beat ? 9 : 2.6));
}

/** 光（小さな画） */
function glow() {
  const m = Math.min(lw, lh), still = saver() || calm();
  l.globalCompositeOperation = 'source-over';
  l.fillStyle = '#070818'; l.fillRect(0, 0, lw, lh);
  l.globalCompositeOperation = 'lighter';
  // 上からの照明：ゆっくり首をふる
  if (!still) {
    for (let i = 0; i < 5; i++) {
      const x = ((i + 0.5) / 5) * lw, a = Math.sin(t * (0.34 + i * 0.05) + i * 1.9) * 0.52, len = lh * 1.05, sp = 0.085 + 0.03 * Math.sin(t * 0.5 + i), p = (0.05 + 0.2 * bar[Math.floor(((i + 0.5) / 5) * n)] + 0.06 * beat);
      const g = l.createLinearGradient(x, 0, x + Math.sin(a) * len, Math.cos(a) * len);
      g.addColorStop(0, ink(i / 5, 74, p)); g.addColorStop(1, ink(i / 5 + 0.08, 60, 0));
      l.fillStyle = g;
      l.beginPath(); l.moveTo(x - 0.6, -1); l.lineTo(x + Math.sin(a - sp) * len, Math.cos(a - sp) * len); l.lineTo(x + Math.sin(a + sp) * len, Math.cos(a + sp) * len); l.lineTo(x + 0.6, -1); l.fill();
    }
  }
  // 画面のまわり：場所ごとに、ちがう高さの音で光る
  const N = still ? 24 : 40, per = 2 * (lw + lh);
  for (let i = 0; i < N; i++) {
    let d = ((i / N + (still ? 0 : t * 0.012)) % 1) * per, x, y;
    if (d < lw) { x = d; y = 0; } else if ((d -= lw) < lh) { x = lw; y = d; } else if ((d -= lh) < lw) { x = lw - d; y = lh; } else { x = 0; y = lh - (d - lw); }
    const e = bar[Math.min(n - 1, Math.floor(Math.abs((i / N) * 2 - 1) * n))], r = m * (0.19 + 0.15 * e + 0.06 * beat), u = i / N;
    const g = l.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, ink(u, 56, 0.09 + 0.24 * e + 0.1 * beat)); g.addColorStop(0.45, ink(u, 50, 0.035 + 0.1 * e + 0.04 * beat)); g.addColorStop(1, ink(u, 50, 0));
    l.fillStyle = g;
    l.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // バーのうしろの、やわらかい光
  const k = lw / w, s = lw / n;
  for (let i = 0; i < n; i++) { const y = bar[i] * tall * k; l.fillStyle = ink(i / n, 58, 0.2 + 0.24 * bar[i]); l.fillRect(i * s, base * k - y, s, y + 2); }
}
/** バーと、まわりの細い線（くっきりした画） */
function draw(dt) {
  h.setTransform(dpr, 0, 0, dpr, 0, 0);
  h.clearRect(0, 0, w, ht);
  const pad = Math.max(10, side), s = (w - pad * 2) / n, bw = Math.max(3, s * 0.62), r = Math.min(bw / 2, 7);
  for (let i = 0; i < n; i++) {
    const x = pad + i * s + (s - bw) / 2, y = Math.max(bw, bar[i] * tall), u = i / n;
    h.fillStyle = ink(u, 64, 0.95);
    h.beginPath(); h.roundRect(x, base - y, bw, y, [r, r, 2, 2]); h.fill();
    if (cap[i] > 0.04) { h.fillStyle = ink(u, 86, 0.9); h.fillRect(x, base - Math.max(bw, cap[i] * tall) - 5, bw, 2.5); }
    if (base < ht - 40) { h.fillStyle = ink(u, 62, 0.13); h.beginPath(); h.roundRect(x, base + 4, bw, y * 0.3, [2, 2, r, r]); h.fill(); }   // 床にうつった光
  }
  // つや：上ほど明るく
  h.globalCompositeOperation = 'source-atop';
  const g = h.createLinearGradient(0, base - tall, 0, base);
  g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.55, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(10,10,60,.26)');
  h.fillStyle = g; h.fillRect(0, base - tall - 8, w, tall + 8);
  h.globalCompositeOperation = 'source-over';
  // 拍に合わせて、バーから光のつぶが上がる
  if (!saver() && !calm()) {
    if (beat > 0.3 && bits.length < 46 && Math.random() < beat * dt * 60) { const i = Math.floor(Math.random() * n); bits.push({ x: pad + (i + 0.5) * s, y: base - cap[i] * tall, v: 40 + Math.random() * 90, d: (Math.random() - 0.5) * 30, r: 1.2 + Math.random() * 2.6, a: 1, u: i / n }); }
    bits = bits.filter((b) => { b.y -= b.v * dt; b.x += b.d * dt; b.a -= dt * 0.62; if (b.a <= 0) return false; h.fillStyle = ink(b.u, 82, b.a * 0.85); h.beginPath(); h.arc(b.x, b.y, b.r, 0, TAU); h.fill(); return true; });
  }
  if (!h.createConicGradient) return;
  if (!line || S.set.lvC === 'art' || t - line.t > 0.12) { const c = h.createConicGradient(0, w / 2, ht / 2); for (let i = 0; i <= 12; i++) c.addColorStop(i / 12, ink((i % 12) / 12, 68)); line = { c, t }; }
  const lwid = 2.5 + 3 * beat, q = matchMedia('(pointer: coarse)').matches ? 34 : 14;
  h.strokeStyle = line.c; h.lineWidth = lwid; h.globalAlpha = 0.45 + 0.5 * Math.min(1, all + beat);
  h.beginPath(); h.roundRect(lwid / 2, lwid / 2, w - lwid, ht - lwid, q); h.stroke();
  h.globalAlpha = 1;
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = (now - last) / 1000;
  if (saver() && dt < 0.04) return;   // 省電力：1秒に24コマまで
  last = now;
  if (!w || !n) { fit(); return; }
  const d = Math.min(0.1, dt);
  t += calm() ? d * 0.25 : d;
  hear(d); glow(); draw(d);
  host.style.setProperty('--bp', calm() || saver() ? 0 : beat.toFixed(3));
}

const awake = () => { if (!host || document.hidden || lock) return; navigator.wakeLock?.request('screen').then((x) => { if (host) { lock = x; x.addEventListener('release', () => { lock = null; }); } else x.release(); }).catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (host && !document.hidden) { awake(); M.show(true); } });

/** 入る：#now の中に画を置いて、動かしはじめる。中身を書きかえたあとも、もう一度呼ぶ */
export function on(el, s) {
  song(s);
  if (box.parentNode !== el || el.firstChild !== box) el.prepend(box);
  side = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--x2-sl')) || 0;
  seen.disconnect(); seen.observe(el);
  const f = el.querySelector('.nw-b'); if (f) seen.observe(f);
  if (host) { fit(); return; }
  host = el; bits = []; beat = slow = all = 0; last = performance.now();
  awake(); fit();
  raf = requestAnimationFrame(frame);
}
export function off() {
  if (!host) return;
  cancelAnimationFrame(raf);
  seen.disconnect();
  host.style.removeProperty('--bp');
  host = null;
  box.remove();
  lock?.release().catch(() => {}); lock = null;
}
