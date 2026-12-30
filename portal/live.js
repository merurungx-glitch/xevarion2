// XEVARION II — 動くキャラ（2026-11-25 第7回 M2：ホームのパートナーの板・ロビー）
// 初代 XEVARION の完凸ロビー（XEVARION/home-lobby.js）と同じしくみ：
//   全身の絵（背景なし）を格子に分け、髪・スカート（色と範囲＝live-rigs.js）・頭・胸・体の重心をばねでゆらす。押すと小さくはずむ。
// ・絵は chara.art(id, 'full-1024')。格子と骨組みは元の絵（941×1672）の座標で持ち、読んだ絵の画素はその割合で引く
// ・電池：見えていない（IntersectionObserver）・タブが裏・1分さわらない → 止める。省電力（power の lobbyMotion が false）→ 動かさない
// ・WebGL が使えない・失敗した・とちゅうで失われた → 止めた絵のまま（呼ぶ側が stage の中に img.still を置いておく。動き出すと stage に .lv-on）
// ★ 2026-12-01 ご指定「ホームのメインの子の LD の絵が出ないことがある → どの設定でも出す」：止めた絵（img.still）を隠すのは、
//   canvas に絵が描けたと「確かめられた」ときだけにした（守りを3つ）：
//   ① 確かめ（probe）：描いたコマの中から、キャラの不透明な所（顔・胸・腰のあたり）の画素を読んで、透明なら止めた絵のまま（3回続けば GL をやめる）。
//      はじめのコマ・止まっていたあとに動き出したコマ・裏からもどったコマ・その後は4秒ごとに確かめる
//   ② 見張り（watchdog）：canvas を見せているのに 1.2 秒コマが描かれていない（iPhone のホーム画面アプリで、裏からもどったあと
//      requestAnimationFrame が止まったままになる・canvas の中身が捨てられる）→ 止めた絵にもどして、描くのをやり直す
//   ③ 裏に回ったとき・画面の外に出たときは、すぐ止めた絵にもどす（前は次のコマまで canvas を見せたままだった＝もどった瞬間に空の canvas）
// ★ 2026-12-14 ご指定「live（β版）で拡充した美月の動きを LD に反映」：美月（'miduki'）だけ、新しいエンジン（portal/live-miduki.js）で動かす
//   （まばたき・目線・口・表情・袖や髪の層・押すと胸元の布とペンダントがゆれる・仕草 おかえり／ほほえみ／ウインク／潮風／照れる）。
//   舞台・止めた絵・守り①②③・止める条件は、ほかの子と同じこのファイル。WebGL2 が使えない・描けない → いままでの動き（格子とばね）にもどす
import * as chara from '../core/chara.js';
import * as power from '../core/power.js';
import { IS_DEV } from '../core/config.js';
import { RIGS, RIG_SIZE } from './live-rigs.js';

const smooth = (e0, e1, x) => { let t = (x - e0) / (e1 - e0); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 0) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? d / mx : 0, mx / 255];
}
const inR = (v, r) => !r || (r[0] <= r[1] ? v >= r[0] && v <= r[1] : v >= r[0] || v <= r[1]);
const inBox = (b, x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
function bustW(x, y, b) {
  if (!b) return 0;
  if (b.cut && b.cut.some((c) => inBox(c, x, y))) return 0;
  let w = 0;
  // ★ 2026-11-29 円ごとの半径（3つ目）・縦の伸び（4つ目）・more（ほかの円）
  for (const c of [b.l, b.r, ...(b.more || [])]) {
    const R = c[2] || b.R, ry = c[3] || b.ry || 1;
    const d = Math.hypot((x - c[0]) / R, (y - c[1]) / (R * ry));
    w = Math.max(w, 1 - smooth(0.3, 1, d));
  }
  return w;
}
const loadImg = (src) => new Promise((ok, ng) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = ng; i.src = src; });
// ★ 2026-12-14 新しいエンジンで動かす子（★ 2026-12-15 美月（クリスマス）も）。使うかどうか（完凸・ロビー設定）は呼ぶ側が opts.rich で決める（chara.liveBetaOk）
const RICH = { miduki: () => import('./live-miduki.js'), 'miduki-xmas': () => import('./live-miduki-xmas.js') };
// ★ 2026-12-22 5人の LIVE β（部品は2人ずつ1つ＝live-five.js が、その子のぶんだけ読む）
for (const id of ['takina', 'chihiro', 'mana-xmas', 'yuduki-xmas', 'yuduki']) RICH[id] = () => import('./live-five.js').then((m) => m.load(id));
const IDLE_MS = 3 * 60000;   // さわらないで動かしつづける長さ（★ 2026-11-30 1分 → 3分）
const reduced = () => { try { return power.shortFx() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

// ★ 2026-12-28 全画面の演出（新春のごあいさつ）のあいだ、下にいる動くキャラを休ませる。返す関数でもどす（その画面の上のキャラは opts.free か opts.over を付ける）
let covers = 0;
export function cover() { covers++; let on = true; return () => { if (on) { on = false; covers--; } }; }

class Live {
  constructor(stage, id, o) {
    this.stage = stage; this.id = id; this.def = RIGS[id]; this.rig = this.def.rig; this.opts = o;
    this.view = o.view || 'normal'; this.padT = o.padT ?? 20; this.padB = o.padB ?? 16;
    this.grid = o.grid || 8; this.fpsCap = o.fps || 60; this.dprMax = o.dpr || 2;
    this.texName = o.tex || 'full-1024';   // ★ 2026-11-30 ロビーは大きく映すので 'full-1672'（いただいた絵の大きさそのまま）
    this.t = Math.random() * 10; this.seed = Math.random() * 100;
    this.hop = { y: 0, v: 0 }; this.jolt = { x: 0, v: 0 }; this.bs = { x: 0, y: 0, vx: 0, vy: 0 }; this.prevHopV = 0;
    this.talkUntil = 0; this.frame = null; this.frameTo = null; this.dead = false; this.visible = true; this.on = false;
  }

  /* 色で髪・スカートを見分ける（7×7 の範囲の 16点の割合）。座標は骨組みの座標・画素は読んだ絵の割合で引く */
  labelAt(x, y) {
    const D = this.px, IW = this.IW, IH = this.IH, k = this.k, hr = this.def.hair, cr = this.def.cloth;
    let hairN = 0, clothN = 0, n = 0;
    for (let j = -3; j <= 3; j += 2) for (let i = -3; i <= 3; i += 2) {
      const xx = x + i, yy = y + j;
      const px = Math.max(0, Math.min(IW - 1, Math.round(xx * k))), py = Math.max(0, Math.min(IH - 1, Math.round(yy * k)));
      const q = (py * IW + px) * 4; if (D[q + 3] < 40) continue;
      n++;
      const [h, s, v] = hsv(D[q], D[q + 1], D[q + 2]);
      if (hr) {
        let ok = inR(s, hr.sat) && inR(v, hr.val) && (!hr.hue || inR(h, hr.hue));
        if (ok && hr.boxes) ok = hr.boxes.some((b) => inBox(b, xx, yy));
        if (ok && hr.cut) ok = !hr.cut.some((b) => inBox(b, xx, yy));
        if (ok && hr.noFace) { const f = hr.noFace; if (((xx - f[0]) / f[2]) ** 2 + ((yy - f[1]) / f[3]) ** 2 < 1) ok = false; }
        if (ok) hairN++;
      }
      if (cr) {
        let ok = inR(h, cr.hue) && inR(s, cr.sat) && inR(v, cr.val) && yy >= cr.y0 && yy <= cr.y1;
        if (ok && cr.boxes) ok = cr.boxes.some((b) => inBox(b, xx, yy));
        if (ok && cr.cut) ok = !cr.cut.some((b) => inBox(b, xx, yy));
        if (ok) clothN++;
      }
    }
    return n ? [hairN / n, clothN / n] : [0, 0];
  }

  alphaAt(x, y) {
    const px = Math.max(0, Math.min(this.IW - 1, Math.round(x * this.k))), py = Math.max(0, Math.min(this.IH - 1, Math.round(y * this.k)));
    return this.px[(py * this.IW + px) * 4 + 3];
  }

  buildMesh() {
    const [W, H] = RIG_SIZE, S = this.grid, r = this.rig;
    const cols = Math.ceil(W / S), rows = Math.ceil(H / S);
    const idx = new Int32Array((cols + 1) * (rows + 1)).fill(-1);
    const rest = [], tris = [];
    const V = (i, j) => { const q = j * (cols + 1) + i; if (idx[q] < 0) { idx[q] = rest.length / 2; rest.push(Math.min(i * S, W), Math.min(j * S, H)); } return idx[q]; };
    const step = Math.max(2, S / 4);
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
      let any = false;
      for (let y = cy * S - 1; y <= cy * S + S && !any; y += step) for (let x = cx * S - 1; x <= cx * S + S; x += step) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue; if (this.alphaAt(x, y) > 4) { any = true; break; }
      }
      if (!any) continue;
      const a = V(cx, cy), b = V(cx + 1, cy), c = V(cx + 1, cy + 1), d = V(cx, cy + 1);
      tris.push(a, b, c, a, c, d);
    }
    const n = rest.length / 2;
    this.rest = new Float32Array(rest); this.pos = new Float32Array(rest.length);
    this.uv = new Float32Array(rest.length); this.tris = n > 65535 ? new Uint32Array(tris) : new Uint16Array(tris);
    const hair = new Float32Array(n), cloth = new Float32Array(n), bust = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = rest[i * 2], y = rest[i * 2 + 1];
      this.uv[i * 2] = x / W; this.uv[i * 2 + 1] = y / H;
      const [h, c] = this.labelAt(x, y); hair[i] = h; cloth[i] = c;
      bust[i] = bustW(x, y, this.def.bust);
    }
    // となりと平均を何回か取って、境目をなだらかに（髪・スカートだけが動いて三角形がのびるのを防ぐ）
    const nb = new Array(n);
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const q = idx[j * (cols + 1) + i]; if (q < 0) continue;
      const list = [];
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii > cols || jj > rows) continue;
        const qq = idx[jj * (cols + 1) + ii]; if (qq >= 0) list.push(qq);
      }
      nb[q] = list;
    }
    const relax = (arr, passes) => {
      let cur = arr, nxt = new Float32Array(n);
      for (let p = 0; p < passes; p++) {
        for (let i = 0; i < n; i++) {
          const L = nb[i]; if (!L || !L.length) { nxt[i] = cur[i]; continue; }
          let sum = 0; for (let q = 0; q < L.length; q++) sum += cur[L[q]];
          nxt[i] = cur[i] * 0.5 + (sum / L.length) * 0.5;
        }
        const t = cur; cur = nxt; nxt = t;
      }
      return cur;
    };
    // 格子があらいときは、ならす回数を減らす（同じ距離をならす）
    const pf = 8 / S;
    const hairS = relax(hair, Math.max(2, Math.round((this.def.hairBlur || 7) * pf))), clothS = relax(cloth, Math.max(2, Math.round(8 * pf))), bustS = this.def.bust ? relax(bust, Math.max(1, Math.round(4 * pf))) : bust;
    this.w = new Array(n);
    for (let i = 0; i < n; i++) {
      const y = rest[i * 2 + 1];
      const fall = smooth(r.neck[1] - 80, r.neck[1] + 300, y);
      this.w[i] = {
        head: smooth(r.neck[1] + 40, r.neck[1] - 34, y),
        torso: smooth(r.waistY, r.shoulderY, y),
        hip: smooth(r.pivot[1], r.waistY, y),
        hair: Math.min(1, hairS[i] * 1.25) * (0.25 + 0.75 * fall),
        cloth: Math.min(1, clothS[i] * 1.3) * smooth(r.waistY - 20, r.hemY + 10, y),
        bust: bustS[i],
      };
    }
    this.vcount = n;
    this.buildHit();
  }

  /** 押した所がキャラの上か（16px ごとの alpha）・描けたか確かめる点 */
  buildHit() {
    const [W, H] = RIG_SIZE;
    const gw = Math.ceil(W / 16), gh = Math.ceil(H / 16), hit = new Uint8Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) hit[j * gw + i] = this.alphaAt(Math.min(W - 1, i * 16 + 8), Math.min(H - 1, j * 16 + 8)) > 40 ? 1 : 0;
    this.hitMap = hit; this.hitW = gw; this.hitH = gh;
    this.pickProbes();
  }

  /** ★ 2026-12-01 描けたか確かめる点（元の絵でまわり ±24px も不透明な所＝ゆれても外れない）：顔・胸・腰のあたりから近い所を探す */
  pickProbes() {
    const r = this.rig;
    const want = [r.face || [r.neck[0], r.neck[1] - 100], [r.neck[0], r.shoulderY + 70], [r.centerX ?? r.neck[0], r.waistY - 40]];
    const ring = [[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]];
    const solid = (x, y) => ring.every(([a, b]) => this.alphaAt(x + a, y + b) > 230);
    this.probes = [];
    for (const [x0, y0] of want) {
      let hit = null;
      for (let d = 0; d <= 120 && !hit; d += 8) {
        for (const [dx, dy] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) {
          if (solid(x0 + dx, y0 + dy)) { hit = [x0 + dx, y0 + dy]; break; }
        }
      }
      if (hit) this.probes.push(hit);
    }
  }

  /** 描いたばかりのコマの画素を読んで、キャラが写っているか（true＝写っている・false＝透明・null＝確かめる点が画面の外） */
  probe(dpr, cw, ch) {
    const gl = this.gl, F = this.frame;
    if (!this.probes || !this.probes.length) return null;
    const px = this.probeBuf || (this.probeBuf = new Uint8Array(4));
    let seen = 0;
    for (const [x, y] of this.probes) {
      const X = Math.round((F.ox + x * F.s) * dpr), Y = Math.round((F.oy + y * F.s) * dpr);
      if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue;
      seen++;
      gl.readPixels(X, ch - 1 - Y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (px[3] >= 40) return true;
    }
    return seen ? false : null;
  }

  deform(x, y, w, o) {
    const r = this.rig;
    let qx = x, qy = y;
    qy -= o.breath * w.torso;
    qy += this.hop.y * w.hip;
    if (w.bust) { qx += o.bustX * w.bust; qy += o.bustY * w.bust; }
    if (w.head > 0) {
      const ang = (o.tilt + this.jolt.x) * w.head * Math.PI / 180;
      const nx = r.neck[0], ny = r.neck[1] - o.breath + this.hop.y;
      const dx = qx - nx, dy = qy - ny, cs = Math.cos(ang), sn = Math.sin(ang);
      qx = nx + dx * cs - dy * sn; qy = ny + dx * sn + dy * cs;
    }
    qx += o.hairX * w.hair; qy += Math.abs(o.hairX) * 0.15 * w.hair;
    qx += o.clothX * w.cloth; qy += Math.abs(o.clothX) * 0.1 * w.cloth;
    qx += o.hipX * w.hip;
    if (o.lean) {
      const la = o.lean * Math.PI / 180, dx = qx - r.pivot[0], dy = qy - r.pivot[1], cs = Math.cos(la), sn = Math.sin(la);
      qx = r.pivot[0] + dx * cs - dy * sn; qy = r.pivot[1] + dx * sn + dy * cs;
    }
    return [qx, qy];
  }

  update(dt) {
    if (this.rich) { this.rich.update(dt); return; }
    const t = (this.t += dt), amp = reduced() ? 0.45 : 1, sd = this.seed;
    const breath = (1 - Math.cos(t * 2 * Math.PI / 4.4)) * 0.5;
    this.hop.v += (-this.hop.y * 60 - this.hop.v * 7) * dt; this.hop.y += this.hop.v * dt;
    this.jolt.v += (-this.jolt.x * 50 - this.jolt.v * 6.5) * dt; this.jolt.x += this.jolt.v * dt;
    const talk = performance.now() < this.talkUntil ? 1 : 0;
    const o = {
      breath: breath * 3.6 * amp * (this.def.breathAmp || 1),   // ★ 2026-12-21 breathAmp＝息の深さ（肩から上半身ぜんたい）
      tilt: (0.8 * Math.sin(t * 0.52 + sd) + 0.3 * Math.sin(t * 1.21) + talk * 0.7 * Math.sin(t * 7.3)) * amp,
      hairX: (7 * Math.sin(t * 0.74 + sd) + 2.8 * Math.sin(t * 1.73 + 1)) * amp * (this.def.hairAmp || 1),   // ★ 2026-12-21 hairAmp＝髪のなびき方（たきなのポニーテール）
      clothX: (3 * Math.sin(t * 0.9 + 2) + 1.2 * Math.sin(t * 2.1)) * amp,
      hipX: 2.2 * Math.sin(t * 0.33 + sd) * amp,
      lean: 0.25 * Math.sin(t * 0.41 + sd) * amp,
      bustX: 0, bustY: 0,
    };
    if (this.mo) {   // 特別な動き（motion）：0→1→0 の山で足す
      const M = this.mo; M.t += dt;
      const k = Math.min(1, M.t / M.dur), env = Math.sin(Math.PI * k);
      if (M.kind === 'shy') { o.tilt += 6 * env * amp; o.lean -= 1.4 * env * amp; o.hairX += 2.5 * env * Math.sin(t * 6) * amp; }
      else { o.lean += 2.8 * env * Math.sin(M.t * 13) * amp; o.tilt += 1.6 * env * Math.sin(M.t * 13 + 0.6) * amp; o.hipX += 2 * env * Math.sin(M.t * 13) * amp; }
      if (k >= 1) this.mo = null;
    }
    const bd = this.def.bust;
    if (bd) {
      const B = this.bs, a = bd.amt == null ? 1 : bd.amt;
      const dv = this.hop.v - this.prevHopV; this.prevHopV = this.hop.v;
      B.vy -= dv * 1.85; B.vx += this.jolt.v * 0.04;
      const anchorY = -o.breath * 0.5;
      B.vx += (-B.x * 70 - B.vx * 4.6) * dt; B.vy += (-(B.y - anchorY) * 58 - B.vy * 3.6) * dt;
      B.x += B.vx * dt; B.y += B.vy * dt;
      B.x = Math.max(-7, Math.min(7, B.x)); B.y = Math.max(-14, Math.min(14, B.y));
      o.bustX = B.x * a * amp; o.bustY = B.y * a * amp;
    }
    const R = this.rest, Q = this.pos;
    for (let i = 0; i < this.vcount; i++) {
      const q = this.deform(R[i * 2], R[i * 2 + 1], this.w[i], o);
      Q[i * 2] = q[0]; Q[i * 2 + 1] = q[1];
    }
  }

  initGL(canvas) {
    const opt = { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: false };
    let gl = canvas.getContext('webgl2', opt);
    const v2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', opt);
    if (!gl) return false;
    this.gl = gl;
    const vs = 'attribute vec2 p;attribute vec2 u;uniform vec2 s;uniform vec2 o;varying vec2 vu;void main(){vu=u;gl_Position=vec4(p*s+o,0.,1.);}';
    const fs = 'precision mediump float;varying vec2 vu;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vu);}';
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    this.loc = { p: gl.getAttribLocation(pr, 'p'), u: gl.getAttribLocation(pr, 'u'), s: gl.getUniformLocation(pr, 's'), o: gl.getUniformLocation(pr, 'o') };
    if (this.tris instanceof Uint32Array && !v2 && !gl.getExtension('OES_element_index_uint')) return false;
    this.bPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bPos); gl.bufferData(gl.ARRAY_BUFFER, this.rest, gl.DYNAMIC_DRAW);
    this.bUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bUv); gl.bufferData(gl.ARRAY_BUFFER, this.uv, gl.STATIC_DRAW);
    this.bIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.tris, gl.STATIC_DRAW);
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (v2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }

  /* 舞台のどこに映すか：panel＝頭〜腰の下（ホームの板）／normal＝頭〜ひざ／up＝頭〜すそ／full＝足もとまで */
  layout() {
    if (this.opts.free) return;   // ★ 2026-12-28 置き場所は呼ぶ側が決める（place）
    const st = this.stage.getBoundingClientRect();
    if (!st.width || !st.height) return;
    const r = this.rig, v = this.view;
    const y0 = r.headTop[1] - 20;
    const y1 = v === 'panel' ? r.waistY + 300 : v === 'up' ? r.hemY + 30 : v === 'full' ? r.pivot[1] + 14 : r.kneeY + 60;
    // ★ 2026-12-09 上下のあきは関数でもよい（舞台の大きさ st を受けて px を返す＝ホームの全画面の舞台は、画面の高さの割合であける）
    const padT = typeof this.padT === 'function' ? this.padT(st) : this.padT;
    const padB = typeof this.padB === 'function' ? this.padB(st) : this.padB;
    const s = Math.max(60, st.height - padT - padB) / (y1 - y0);
    this.frameTo = { s, ox: st.width / 2 - (r.centerX ?? r.pivot[0]) * s, oy: padT - y0 * s };
    if (!this.frame) this.frame = { ...this.frameTo };
    // 止めた絵（img.still）も同じ大きさ・位置に（動き出す前・省電力・WebGL が使えないときも、映り方がそろう）
    const still = this.stage.querySelector('img.still');
    if (still) Object.assign(still.style, { left: this.frameTo.ox + 'px', top: this.frameTo.oy + 'px', width: RIG_SIZE[0] * s + 'px', height: 'auto', translate: 'none' });
  }

  /** ★ 2026-12-28 置き場所をそのまま決める（opts.free のとき・毎コマ呼んでよい）：s＝元の絵 1px が何px か・ox, oy＝絵の左上（舞台の中の px）。
   *  止めた絵は、CSS で幅を元の絵の大きさ（941px）・transform-origin を左上にしておく */
  place(s, ox, oy) {
    this.frame = this.frameTo = { s, ox, oy };
    if (!this.shownLive) { const im = this.stage.querySelector('img.still'); if (im) im.style.transform = `translate(${ox}px,${oy}px) scale(${s})`; }
  }

  /** 1コマ描く。描けたら true（舞台の大きさがまだ 0・映す位置が決まっていない・GL が失われた → false） */
  draw(dt) {
    if (this.rich) return this.drawRich(dt);
    const gl = this.gl, cv = this.canvas;
    if (!gl || !cv || gl.isContextLost()) return false;
    const dpr = Math.min(this.dprMax, window.devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (!cw || !ch) return false;
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; this.layout(); }
    if (!this.frameTo) return false;
    const F = this.frame, T = this.frameTo, q = 1 - Math.exp(-dt * 6);
    F.s += (T.s - F.s) * q; F.ox += (T.ox - F.ox) * q; F.oy += (T.oy - F.oy) * q;
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(this.loc.s, (2 * F.s) / W, (-2 * F.s) / H);
    gl.uniform2f(this.loc.o, (2 * F.ox) / W - 1, 1 - (2 * F.oy) / H);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pos);
    gl.enableVertexAttribArray(this.loc.p); gl.vertexAttribPointer(this.loc.p, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bUv);
    gl.enableVertexAttribArray(this.loc.u); gl.vertexAttribPointer(this.loc.u, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bIdx);
    gl.drawElements(gl.TRIANGLES, this.tris.length, this.tris instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
    // はじめの1コマだけ：絵が GL に載らなかった（大きな絵で失敗するなど）ら、止めた絵にもどす
    if (!this.checked) {
      this.checked = true;
      const err = gl.getError();
      if (err !== gl.NO_ERROR) { console.warn('live: 描けませんでした', err); this.stop(); return false; }
    }
    return this.checkDrawn(dpr, cw, ch);
  }

  /** ★ 2026-12-01 ①：はじめ・動き出したとき・4秒ごとに、描けた画素を確かめる（透明なら、止めた絵のまま） */
  checkDrawn(dpr, cw, ch) {
    if (this.needProbe || performance.now() - (this.probedAt || 0) > 4000) {
      const ok = this.probe(dpr, cw, ch);
      this.probedAt = performance.now();
      if (ok === false) {
        this.blank = (this.blank || 0) + 1;
        if (this.blank >= 3) {
          if (this.rich) { console.warn('live: 新しい動きの絵が写りません（いままでの動きにします）'); this.dropRich(); this.stop(); this.start(); return false; }
          console.warn('live: 描いた絵が写りません（止めた絵にします）'); this.gaveUp = true; this.stop();
        }
        return false;   // needProbe はそのまま＝次のコマでまた確かめる
      }
      this.blank = 0;
      this.needProbe = false;
    }
    this.lastDraw = performance.now();
    return true;
  }

  /** ★ 2026-12-14 美月の新しいエンジン：1コマ描く（canvas の大きさはエンジンが合わせる） */
  drawRich(dt) {
    const gl = this.gl, cv = this.canvas;
    if (!gl || !cv || gl.isContextLost()) return false;
    const dpr = Math.min(this.dprMax, window.devicePixelRatio || 1);
    const cw = Math.round(cv.clientWidth * dpr), ch = Math.round(cv.clientHeight * dpr);
    if (!cw || !ch) return false;
    if (!this.frameTo) { this.layout(); if (!this.frameTo) return false; }
    const F = this.frame, T = this.frameTo, q = 1 - Math.exp(-dt * 6);
    F.s += (T.s - F.s) * q; F.ox += (T.ox - F.ox) * q; F.oy += (T.oy - F.oy) * q;
    if (!this.rich.render(cw, ch, F.s * dpr, F.ox * dpr, F.oy * dpr)) {
      if (!this.checked) { this.checked = true; console.warn('live: 新しい動きを描けませんでした（いままでの動きにします）'); this.dropRich(); this.stop(); this.start(); }
      return false;
    }
    this.checked = true;
    return this.checkDrawn(dpr, cw, ch);
  }

  /** 新しいエンジンをやめて、いままでの動き（格子とばね）にする（画素・地図は読み直す） */
  dropRich() {
    this.rich?.dispose(); this.rich = null; this.richNo = true; this.px = null; this.blank = 0;
    this.opts.onRich?.(false);
  }

  /** ★ 2026-11-29 ご報告「ホームのパートナーが表示されないことがある」の直し：
   *  前は動き出す前（start のとき）に止めた絵を消していた → 1コマも描かないうち（1分さわっていない・裏にいる・見えていない）は、
   *  canvas が空のまま絵が消えていた（アプリから II にもどったとき＝アプリの中で押したのは数えていなかった・iPhone で裏から戻ったとき など）。
   *  いまは「描けたコマがあるときだけ canvas を見せる」。止まるとき（さわらない・裏・見えない）は止めた絵にもどす（.lv-on をはずす＝重ねて切りかえ） */
  showLive(on) {
    if (this.shownLive === on) return;
    this.shownLive = on;
    this.stage.classList.toggle('lv-on', on);
  }

  /** 押した所がキャラの上か（画面の座標） */
  hitAt(clientX, clientY) {
    const b = this.stage.getBoundingClientRect(), F = this.frame;
    if (!F || !this.hitMap) return false;
    const x = (clientX - b.left - F.ox) / F.s, y = (clientY - b.top - F.oy) / F.s;
    const i = Math.floor(x / 16), j = Math.floor(y / 16);
    const hit = i >= 0 && j >= 0 && i < this.hitW && j < this.hitH && !!this.hitMap[j * this.hitW + i];
    if (hit && this.rich) this.rich.tap(x, y);   // ★ 2026-12-14 新しいエンジン：押した所から胸元の布とペンダントがゆれる
    return hit;
  }

  /** ★ 2026-12-14 仕草（新しいエンジンの美月だけ）：kind＝'next'（ほほえみ→ウインク→潮風→照れる の順）か 'welcome' など。
   *  返すもの：{ id, line, ms }（その仕草のセリフと長さ）。ほかの子・新しいエンジンが使えないとき → 小さくはずんで null */
  cue(kind = 'next') {
    if (this.rich) return this.rich.play(kind);
    if (this.richP && !this.richNo) { this.pendCue = { kind, at: performance.now() }; return null; }   // まだ読みこみ中：動き出したら（1.5秒以内なら）する
    this.poke(2400);
    return null;
  }

  /** ★ 2026-11-30 段階3：なかよし度 Lv.7 の特別な動き。kind：'shy'（照れる＝首をかしげて身をよせる）・'wave'（手をふる＝うれしそうに体を左右にゆらす）
   *  ★ 絵に動かせる腕が無いので、手をふるは体のゆれ＋手の印（lobby.js）で見せる */
  motion(kind) {
    this.mo = { kind: kind === 'shy' ? 'shy' : 'wave', t: 0, dur: kind === 'shy' ? 1.9 : 1.6 };
    this.talkUntil = performance.now() + 1800;
    if (kind !== 'shy') this.hop.v -= 70;
  }

  /** 押したとき：小さくはずんで、話しているあいだ小さくうなずく */
  poke(talkMs = 1800) {
    this.hop.v -= 95; this.jolt.v += (Math.random() < 0.5 ? -1 : 1) * 26;
    this.talkUntil = performance.now() + talkMs;
  }

  // ★ 2026-11-30 ご報告「ホームのパートナーの動くキャラが表示されないことがある」：さわらずに見ているだけで1分たつと止まる（止めた絵）のも
  //   「動かない」と見えていた → 止まるまでを3分に（電池のための決まりは残す・押せばすぐ動き出す）
  canRun() { return !this.dead && this.on && this.visible && !document.hidden && power.idleMs() < IDLE_MS && (!covers || !!this.opts.free || !!this.opts.over); }

  /** ★ 2026-12-01 ③：裏に回った・画面の外に出た → すぐ止めた絵にもどす（もどったときは、確かめてから canvas を見せる） */
  toStill() { this.showLive(false); this.needProbe = true; }

  /** ★ 2026-12-01 ②：canvas を見せているのに 1.2 秒コマが描かれていない → 止めた絵にもどす。
   *  見えているのに 1.5 秒くり返し（tick）が来ていない → くり返しをやり直す（止まったままにしない・来るまで何度でも） */
  watch() {
    if (!this.on || this.dead) return;
    const now = performance.now();
    if (this.shownLive && now - (this.lastDraw || 0) > 1200) this.toStill();
    if (!document.hidden && now - (this.lastTick || 0) > 1500) this.kick();
  }
  kick() {
    if (!this.tick) return;
    cancelAnimationFrame(this.raf); clearTimeout(this.sleepT);
    this.last = performance.now();
    this.lastTick = this.last;   // やり直した時刻から数える（すぐ何度もやり直さない）
    this.raf = requestAnimationFrame(this.tick);
  }

  /** 動かし始める（同時に2回呼ばれても1回だけ＝動作モードの知らせと重なったとき canvas が2枚になっていた） */
  start() {
    if (this.dead || this.on || this.gaveUp || !this.def || !power.profile().lobbyMotion) return Promise.resolve(false);
    if (!this.starting) this.starting = this.start1().finally(() => { this.starting = null; });
    return this.starting;
  }

  async start1() {
    if (this.richP && !this.richNo) {
      if (await this.startRich()) return true;
      if (this.dead) return false;
    }
    try {
      if (!this.px) {
        // ★ 2026-12-24 大きい絵が読めないときは、ホームと同じ絵（full-1024）で動かす（前は動かず、絵も出なかった）
        const img = await loadImg(chara.art(this.id, this.texName)).catch((e) => { if (this.texName === 'full-1024') throw e; return loadImg(chara.art(this.id, 'full-1024')); });
        if (this.dead) return false;
        const IW = img.naturalWidth, IH = img.naturalHeight;
        const c = document.createElement('canvas'); c.width = IW; c.height = IH;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
        this.img = img; this.IW = IW; this.IH = IH; this.k = IW / RIG_SIZE[0];
        this.px = x.getImageData(0, 0, IW, IH).data;
        this.buildMesh();
      }
      if (this.dead || !power.profile().lobbyMotion) return false;
      const cv = document.createElement('canvas');
      cv.className = 'lv-cv';
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.canvas !== cv) return; this.lost = (this.lost || 0) + 1; this.stop(); });   // ★ 2026-12-14 自分で止めた（前の canvas）の知らせでは止めない（動かし直した新しい方まで止まっていた）
      this.stage.appendChild(cv);
      this.canvas = cv;
      this.checked = false;
      if (!this.initGL(cv)) { this.stop(); return false; }
      this.on = true;
      this.needProbe = true;   // ★ 2026-12-01 はじめのコマは、写ったことを確かめてから止めた絵を隠す
      this.layout();
      this.loop();   // ★ 止めた絵（.still）は、1コマ描けてから隠す（showLive）
      clearInterval(this.watchT);
      this.watchT = setInterval(() => this.watch(), 600);
      return true;
    } catch (e) {
      console.warn('live: 動かせませんでした', e);
      this.stop();
      return false;
    }
  }

  loop() {
    let acc = 0;
    this.last = performance.now();
    this.tick = (now) => {
      if (this.dead || !this.on) return;
      this.lastTick = performance.now();
      const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000); this.last = now;
      if (!this.canRun()) {
        // 止まっているあいだは止めた絵を見せる（iPhone は裏にいるあいだに canvas の中身を捨てることがある）
        this.toStill();
        this.sleepT = setTimeout(() => { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }, 500);
        return;
      }
      acc += dt;
      const minDt = 1 / Math.min(this.fpsCap, power.profile().fps || 60) - 0.004;
      if (acc >= minDt || !this.shownLive) {
        this.update(acc || 1 / 60);
        const ok = this.draw(acc || 1 / 60);
        acc = 0;
        if (!this.on) return;   // 描けなかったので止めた（draw の中で stop）
        this.showLive(ok);
      }
      this.raf = requestAnimationFrame(this.tick);
    };
    this.raf = requestAnimationFrame(this.tick);
  }

  /** ★ 2026-12-14 美月の新しいエンジンで動かし始める（だめなら false＝いままでの動きにする） */
  async startRich() {
    let cv = null;
    try {
      const R = await this.richP;
      if (this.dead) return false;
      if (!R) { this.richNo = true; return false; }
      if (!this.rich) {
        const img = await loadImg(chara.art(this.id, 'full-1672'));   // エンジンは元の絵の大きさ（941×1672）の座標で描く
        if (this.dead) return false;
        if (img.naturalWidth !== RIG_SIZE[0] || img.naturalHeight !== RIG_SIZE[1]) throw new Error('絵の大きさ ' + img.naturalWidth + '×' + img.naturalHeight);
        const c = document.createElement('canvas'); c.width = RIG_SIZE[0]; c.height = RIG_SIZE[1];
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
        this.img = img; this.IW = RIG_SIZE[0]; this.IH = RIG_SIZE[1]; this.k = 1;
        this.px = x.getImageData(0, 0, this.IW, this.IH).data;
        this.buildHit();
        this.rich = R.create(img, this.stage, () => this.frame);
        this.opts.onRich?.(true);
      }
      if (this.dead || !power.profile().lobbyMotion) return false;
      const skin = this.rich.skin();   // WebGL2 が使えない → 投げる
      cv = skin.canvas;
      cv.className = 'lv-cv';
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.canvas !== cv) return; this.lost = (this.lost || 0) + 1; this.stop(); });   // ★ 2026-12-14 自分で止めた（前の canvas）の知らせでは止めない（動かし直した新しい方まで止まっていた）
      this.stage.appendChild(cv);
      this.canvas = cv; this.gl = skin.gl;
      this.checked = false;
      this.on = true;
      this.needProbe = true;
      const P = this.pendCue; this.pendCue = null;
      if (P && performance.now() - P.at < 1500) this.rich.play(P.kind);
      this.layout();
      this.loop();
      clearInterval(this.watchT);
      this.watchT = setInterval(() => this.watch(), 600);
      return true;
    } catch (e) {
      console.warn('live: 新しい動きを使えませんでした（いままでの動きにします）', e);
      cv?.remove();
      if (this.canvas === cv) { this.canvas = null; this.gl = null; }
      this.on = false;
      this.dropRich();
      return false;
    }
  }

  /** 止めた絵にもどす（GL を捨てる・骨組みは残すので、また start できる） */
  stop() {
    this.on = false;
    cancelAnimationFrame(this.raf); clearTimeout(this.sleepT); clearInterval(this.watchT);
    try { this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* なし */ }
    this.gl = null;
    this.canvas?.remove(); this.canvas = null;
    this.showLive(false);
  }

  destroy() {
    this.stop();
    this.dead = true;
    this.rich?.dispose();
    this.io?.disconnect(); this.offPower?.(); this.offVis?.(); this.ro?.disconnect();
  }
}

/** stage（position:relative の箱）の中でキャラを動かす。stage には止めた絵（img.still）を先に置いておく。
 *  opts：view（'panel'|'normal'|'up'|'full'）・padT・padB（上下のあき px）・grid（格子の目・既定 8）・fps（上限）・dpr（上限）・tex（絵の大きさ・既定 'full-1024'・ロビーは 'full-1672'）
 *  ★ 2026-12-14 opts.onRich(on)：美月の新しいエンジン（LIVE β）が使えるようになった・やめた（呼ぶ側の「LIVE β」の札）・opts.rich＝false でいままでの動き
 *  返すもの：{ poke(ms), motion(k), cue(k), isRich(), hitAt(x, y), setView(v), destroy() } */
export function mountLive(stage, id, opts = {}) {
  if (!RIGS[id]) return null;
  const L = new Live(stage, id, opts);
  // ★ 2026-12-14 美月は新しいエンジン（LIVE β）。opts.rich === false ならいままでの動き
  if (RICH[id] && opts.rich !== false) L.richP = RICH[id]().catch((e) => { console.warn('live: 新しい動きを読めませんでした', e); return null; });
  // GL が失われた（iPhone で裏にいるあいだ・GL の数の上限など）ときは、また見えたときに3回まで動かし直す（そのあいだは止めた絵）
  const retry = () => { if (!L.dead && !L.on && L.lost && L.lost <= 3 && power.profile().lobbyMotion) L.start(); };
  // ★ 2026-12-01 ③：見えなくなったら・裏に回ったら、すぐ止めた絵に（もどったら、確かめてから canvas）
  L.io = new IntersectionObserver((es) => { L.visible = es.some((e) => e.isIntersecting); if (L.visible) retry(); else L.toStill(); }, { threshold: 0.01 });
  L.io.observe(stage);
  L.offVis = power.onVisible((v) => { if (v) { retry(); if (L.on) L.kick(); } else L.toStill(); });
  L.ro = new ResizeObserver(() => L.layout());
  L.ro.observe(stage);
  // 動作モードが変わったら：省電力なら止めた絵に・もどったらまた動かす
  L.offPower = power.onChange(() => { if (!power.profile().lobbyMotion) L.stop(); else if (!L.on) L.start(); });
  L.layout();
  L.start();
  if (IS_DEV) window.__x2live = L;   // 手元の試験だけ：いちばん新しく作った動くキャラ（docs/testing.md「パートナーの絵の守り」）
  return {
    poke: (ms) => L.poke(ms),
    motion: (k) => L.motion(k),
    cue: (k) => L.cue(k),
    // ★ 2026-12-28 新春のごあいさつ：好きな言葉を話す・表情・目線・置き場所（opts.free）。新しい動きが使えないときは、うなずくだけ
    talk: (beats, o) => { if (L.rich) L.rich.talk(beats, o); else L.poke(beats.length ? beats[beats.length - 1][0] * 1000 : 0); },
    mood: (m) => L.rich?.mood(m),
    quiet: () => L.rich?.quiet(),
    look: (x, y) => L.rich?.look(x, y),
    place: (s, ox, oy) => L.place(s, ox, oy),
    shown: () => !!L.shownLive,
    isRich: () => !!L.rich,
    hitAt: (x, y) => L.hitAt(x, y),
    setView(v) { L.view = v; L.layout(); },
    destroy: () => L.destroy(),
  };
}
