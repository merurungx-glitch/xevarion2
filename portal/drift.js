// XEVARION II — 舞う花びら・雪・光の粒（ホームとガチャのうしろ・★ 2026-12-09 相談ボード 第9回のご回答で入れた）
// ・canvas に描く（DOM は動かさない）。動きは core/power.js の loop（1本の requestAnimationFrame・コマ数の上限・裏では止まる）
// ・数は動作モードの particles をかける（高画質＝そのまま・バランス＝半分）。省電力・「演出を短く」・動きを減らす → 止まった1コマだけ
// ・3分さわらないと止める（さわればまた動く）
// ★ 2026-12-17（Windows PC の電力）：コマ数は動作モードの ambient（バランス 30）・画素は devicePixelRatio 1.5 まで（ぼかした花びらなので見た目は同じ）
import * as power from '../core/power.js';

const IDLE = 3 * 60000;

function petalSprite(size, blur, c1, c2) {
  const c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const x = c.getContext('2d');
  x.translate(size, size);
  if (blur) x.filter = `blur(${blur}px)`;
  const g = x.createLinearGradient(0, -size * 0.7, 0, size * 0.7);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(0, -size * 0.72);
  x.bezierCurveTo(size * 0.62, -size * 0.5, size * 0.56, size * 0.34, 0, size * 0.72);
  x.bezierCurveTo(-size * 0.56, size * 0.34, -size * 0.62, -size * 0.5, 0, -size * 0.72);
  x.fill();
  x.globalAlpha = 0.55;
  x.strokeStyle = '#fff';
  x.lineWidth = size * 0.05;
  x.beginPath();
  x.moveTo(0, -size * 0.6);
  x.quadraticCurveTo(size * 0.12, 0, 0, size * 0.55);
  x.stroke();
  return c;
}
function dotSprite(size, soft) {
  const c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size, size, 0, size, size, size);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(soft ? 0.15 : 0.5, 'rgba(255,255,255,.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, size * 2, size * 2);
  return c;
}

/** canvas の中に舞わせる。kind：'petal' 花びら・'snow' 雪・'spark' 光の粒（上へ）。near＝手前（大きく・ぼかす）。
 *  colors＝花びらの色（[上, 下] の組）。on＝いま動かすか（ガチャの見えていない面は止める）。返すもの＝止める関数 */
export function drift(canvas, { kind = 'petal', n = 14, near = false, on = null, colors = [['#ffffff', '#cfe0ff'], ['#9cc0ff', '#4f84f0'], ['#eaf2ff', '#a9c6ff']] } = {}) {
  const x = canvas.getContext('2d');
  if (!x) return () => {};
  const sp = kind === 'petal' ? colors.map(([a, b]) => petalSprite(near ? 26 : 13, near ? 3.5 : 0.4, a, b)) : [dotSprite(near ? 18 : 8, near)];
  const D = Math.min(1.5, window.devicePixelRatio || 1);
  let W = 0, H = 0;
  const fit = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * D);
    canvas.height = Math.round(H * D);
    x.setTransform(D, 0, 0, D, 0, 0);
  };
  // 同じ散らばり方（毎回ちがう乱数にしない）
  let seed = near ? 31 : 7;
  const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const P = Array.from({ length: n }, () => ({ x: R(), y: R(), s: 0.55 + R() * 0.75, v: 0.018 + R() * 0.03, d: R() * 6.28, r: R() * 6.28, rv: (R() - 0.5) * 1.4, f: R() * 6.28, k: Math.floor(R() * sp.length) }));
  let t = 0;
  const moving = () => !power.shortFx() && power.profile().particles > 0;
  const count = () => Math.round(n * (moving() ? power.profile().particles : 0.5));
  function draw(dt) {
    t += dt;
    x.clearRect(0, 0, W, H);
    const m = count();
    for (let i = 0; i < m; i++) {
      const p = P[i];
      if (dt) {
        const up = kind === 'spark' ? -1 : 1;
        p.y += p.v * (near ? 1.7 : 1) * dt * (kind === 'snow' ? 1.6 : 1) * up;
        p.x += (kind === 'snow' ? Math.sin(t * 0.6 + p.d) * 0.006 : -0.012 + Math.sin(t * 0.8 + p.d) * 0.022) * dt;
        p.r += p.rv * dt;
        p.f += dt * 1.6;
        if (p.y > 1.08) { p.y = -0.08; p.x = R(); }
        if (p.y < -0.08 && up < 0) { p.y = 1.06; p.x = R(); }
        if (p.x < -0.08) p.x = 1.06;
        if (p.x > 1.1) p.x = -0.06;
      }
      const S = sp[p.k], w = (S.width / 2) * p.s;
      x.save();
      x.translate(p.x * W, p.y * H);
      if (kind === 'petal') {
        x.rotate(p.r);
        x.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.f)));
        x.globalAlpha = near ? 0.72 : 0.92;
      } else x.globalAlpha = kind === 'spark' ? 0.35 + 0.55 * Math.abs(Math.sin(p.f)) : near ? 0.55 : 0.85;
      x.drawImage(S, -w, -w, w * 2, w * 2);
      x.restore();
    }
  }
  let off = null;
  const run = () => {
    if (moving() && !off) off = power.loop((ms) => { if (power.idleMs() < IDLE && W && (!on || on())) draw(ms / 1000); }, { ambient: true });
    if (!moving() && off) { off(); off = null; }
    draw(0);
  };
  const ro = new ResizeObserver(() => { fit(); draw(0); });
  ro.observe(canvas);
  fit();
  run();
  const offPower = power.onChange(run);
  return () => { off?.(); off = null; offPower(); ro.disconnect(); };
}
