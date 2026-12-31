// MagiDerby — GⅠ のレース名の演出の3D（★ 2026-12-24 ご指定「G1で出る演出も豪華に変えたい（3Dなども可）」）
// 流れ：夜の競馬場に投光器がともる（遠くから馬が走ってくる）→ カメラが馬にならんで走る（さいごはゆっくり）→ 馬が金の粉にほどける → 粉が集まって、立体の金の文字（レース名）になる
// ★★ 2026-12-24 ご報告「走った馬が途中で途切れて出てくる」：前は、馬が画面の外から 0.4 秒ですべりこんでいた（地面の流れより速い＝足もすべる）。
//   いまは 0 秒から遠くを走っていて、カメラがむかえに行き、そのままならんで走る。馬の速さ（地面に対して）はずっと同じ・カメラも切れ目なし
// ・この部品は絵だけ。字の説明（第◯回・コース・締切…）・ボタン・音は md-intro.js（ここは、その場所〔四角〕に合わせて紋章とレース名を置く）
// ・動きは、ぜんぶ「はじまってからの秒」だけで決まる（draw(t) を呼べば、いつでも同じ絵。試験で好きな秒を見られる）
// ・使い方：const s = await createG1({ q, scene }) → await s.set({ …, scene }) → s.mount(箱) → s.draw(秒) … → s.unmount() → s.dispose()
// ★★ 2026-12-30 ご依頼「GⅡ の演出を GⅠ とは別に…現在のものと新しく豪華に作るものを比べて、良い方を GⅠ に」→ うしろの世界を2つから選べる形に分けた
//   scene:'night'＝夜の競馬場（ここの night()）・scene:'star'＝星座の馬（g1-star.js）。文字・紋章・後処理は同じもの。どちらも o.met＝0 金（GⅠ）・1 銀（GⅡ）で出せる
//   描く道具（WebGL）は1つのまま、set({ scene }) で世界だけを切りかえる（はじめて使う世界は、そのとき作る）。できごとの時刻は s.AT（世界ごとにちがう）
// ・馬・競馬場・紋章は、計算で作ったオリジナル。文字は「しっぽり明朝」の形を読みとって、厚みとふちをつけている
import '../../../gacha3d/three.min.js';
import { parse, Rig, SKIN } from './g1-horse.js';

const T = globalThis.THREE;
const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const outBack = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const MINCHO = '"Shippori Mincho B1","Noto Serif JP","Yu Mincho","Hiragino Mincho ProN",serif';

/** 夜の競馬場の、できごとの時刻（秒）。lamps＝投光器・run＝馬が目の前まで来る・slow＝ゆっくりになる・burst＝ほどける・hit＝文字ができあがる */
export const AT = { lamps: [0.12, 0.34, 0.56, 0.78], run: 0.95, slow: 2.35, burst: 3.0, hit: 3.7 };

const Q = [{ dpr: 1.25, ms: 0, bloom: 0, pt: 0.4, cap: 0.7e6 }, { dpr: 1.5, ms: 2, bloom: 1, pt: 0.7, cap: 1.4e6 }, { dpr: 2, ms: 4, bloom: 1, pt: 1, cap: 2.4e6 }];

/** 1つの字の形（輪かくの線）を読みとる。1em＝1・字のまん中が原点。[{ pts:[[x,y]…], hole }]・adv＝字の幅 */
const glyphs = new Map();
function glyph(ch) {
  if (glyphs.has(ch)) return glyphs.get(ch);
  const S = 176, F = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `800 ${F}px ${MINCHO}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  const m = g.measureText(ch), adv = Math.min(1, m.width / F);
  g.fillText(ch, S / 2, S / 2 + F * 0.36);
  const D = g.getImageData(0, 0, S, S).data, at = (x, y) => (x < 0 || y < 0 || x >= S || y >= S ? 0 : D[(y * S + x) * 4 + 3] / 255);
  // 濃さ 0.5 の線をたどる（マスごとに線分を作って、つなぐ）
  const seg = new Map(), key = (x, y) => Math.round(x * 512) * 262144 + Math.round(y * 512);
  const L = (p, q) => seg.set(key(p[0], p[1]), [p, q]);
  for (let y = -1; y < S; y++) for (let x = -1; x < S; x++) {
    const a = at(x, y), b = at(x + 1, y), d = at(x + 1, y + 1), e = at(x, y + 1), k = (a > 0.5 ? 1 : 0) | (b > 0.5 ? 2 : 0) | (d > 0.5 ? 4 : 0) | (e > 0.5 ? 8 : 0);
    if (!k || k === 15) continue;
    const t = [x + (0.5 - a) / (b - a || 1), y], r = [x + 1, y + (0.5 - b) / (d - b || 1)], u = [x + (0.5 - e) / (d - e || 1), y + 1], l = [x, y + (0.5 - a) / (e - a || 1)];
    // 中身を左に見て進む向き
    switch (k) {
      case 1: L(l, t); break; case 2: L(t, r); break; case 3: L(l, r); break; case 4: L(r, u); break;
      case 5: L(l, t); L(r, u); break; case 6: L(t, u); break; case 7: L(l, u); break; case 8: L(u, l); break;
      case 9: L(u, t); break; case 10: L(t, r); L(u, l); break; case 11: L(u, r); break; case 12: L(r, l); break;
      case 13: L(r, t); break; case 14: L(t, l); break;
    }
  }
  const out = [];
  while (seg.size) {
    const first = seg.keys().next().value, pts = [];
    let k = first;
    for (let n = 0; n < 6000; n++) { const s = seg.get(k); if (!s) break; seg.delete(k); pts.push(s[0]); k = key(s[1][0], s[1][1]); if (k === first) break; }
    if (pts.length < 8) continue;
    let p = pts.map((q, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });   // 点々のでこぼこをならす
    p = simplify(p, 0.3);
    if (p.length < 3) continue;
    let area = 0;
    p.forEach((q, i) => { const b = p[(i + 1) % p.length]; area += q[0] * b[1] - b[0] * q[1]; });
    if (Math.abs(area) < 14) continue;
    out.push({ pts: p.map(([x, y]) => [(x + 0.5 - S / 2) / F, (S / 2 - y - 0.5) / F]).reverse(), hole: area > 0 });   // 外の線＝時計まわり
  }
  const r = { loops: out, adv };
  glyphs.set(ch, r);
  return r;
}
/** 点をへらす（ずれが e 画素まで）。輪なので、いちばん遠い2点で半分ずつ */
function simplify(p, e) {
  const rdp = (a, b, out) => {
    const [x1, y1] = p[a % p.length], [x2, y2] = p[b % p.length], dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
    let m = 0, k = -1;
    for (let i = a + 1; i < b; i++) { const [x, y] = p[i % p.length], d = Math.abs((x - x1) * dy - (y - y1) * dx) / l; if (d > m) { m = d; k = i; } }
    if (m > e && k > 0) { rdp(a, k, out); rdp(k, b, out); } else out.push(p[a % p.length]);
  };
  let far = 0, d = 0;
  p.forEach((q, i) => { const n = Math.hypot(q[0] - p[0][0], q[1] - p[0][1]); if (n > d) { d = n; far = i; } });
  const out = [];
  if (!far) return p;
  rdp(0, far, out); rdp(far, p.length, out);
  return out;
}

/** 輪かく → 厚みのある立体。前の面・丸いふち（bev）・横の面。前の面の向きは少し丸めて、金の映りこみが上下に流れるようにする */
function solid(loops, { depth = 0.2, bev = 0.022, steps = 3, pillow = 0.28, lean = 0, half = 0.5 } = {}) {
  const P = [], N = [], I = [];
  const v = (x, y, z, nx, ny, nz) => { P.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; N.push(nx / l, ny / l, nz / l); return P.length / 3 - 1; };
  const outer = loops.filter((l) => !l.hole).map((l) => ({ p: l.pts, h: [] })), inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const size = (p) => Math.abs(p.reduce((s, q, i) => { const b = p[(i + 1) % p.length]; return s + q[0] * b[1] - b[0] * q[1]; }, 0));
  for (const l of loops) if (l.hole) { const o = outer.filter((x) => inside(l.pts[0], x.p)).sort((a, b) => size(a.p) - size(b.p))[0]; if (o) o.h.push(l.pts); }
  const v2 = (p) => p.map(([x, y]) => new T.Vector2(x, y));
  for (const o of outer) {
    const c = v2(o.p), hs = o.h.map(v2), base = P.length / 3;
    for (const q of [...c, ...hs.flat()]) v(q.x, q.y, depth / 2, q.x * 0.12, (q.y / half) * pillow + lean, 1);
    for (const f of T.ShapeUtils.triangulateShape(c, hs)) {
      const [a, b, d] = f.map((i) => base + i), cr = (P[b * 3] - P[a * 3]) * (P[d * 3 + 1] - P[a * 3 + 1]) - (P[d * 3] - P[a * 3]) * (P[b * 3 + 1] - P[a * 3 + 1]);
      cr > 0 ? I.push(a, b, d) : I.push(a, d, b);
    }
  }
  for (const { pts } of loops) {   // ふちと横：となりの辺との角がゆるければなめらかに、きつければ角を立てる
    const n = pts.length, e = pts.map((a, i) => { const b = pts[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; });
    const prof = [];
    for (let s = 0; s <= steps; s++) { const a = (s / steps) * Math.PI / 2; prof.push([Math.sin(a) * bev, depth / 2 - (1 - Math.cos(a)) * bev, Math.sin(a), Math.cos(a)]); }
    prof.push([bev, -depth / 2, 1, 0]);
    const nv = pts.map((_, i) => { const a = e[(i + n - 1) % n], b = e[i], d = a[0] * b[0] + a[1] * b[1], k = Math.min(1.7, 1 / Math.max(0.35, (1 + d) / 2)) / 2; return { m: [(a[0] + b[0]) * k, (a[1] + b[1]) * k], soft: d > 0.72, a, b }; });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = nv[i], B = nv[j], na = A.soft ? A.m : A.b, nb = B.soft ? B.m : B.a;
      let p0 = -1, p1 = -1;
      for (const [off, z, k, kz] of prof) {
        const a = v(pts[i][0] + A.m[0] * off, pts[i][1] + A.m[1] * off, z, na[0] * k, na[1] * k, kz), b = v(pts[j][0] + B.m[0] * off, pts[j][1] + B.m[1] * off, z, nb[0] * k, nb[1] * k, kz);
        if (p0 >= 0) I.push(p0, b, a, p0, p1, b);
        p0 = a; p1 = b;
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return g;
}

/** 形の表面に、点をまんべんなく打つ（文字になる粉） */
function sprinkle(geo, n, lift = 0, rnd = Math.random) {
  const p = geo.attributes.position, nm = geo.attributes.normal, ix = geo.index, m = ix.count / 3, acc = new Float32Array(m);
  const a = V(), b = V(), c = V(), u = V(), w = V();
  let s = 0;
  for (let i = 0; i < m; i++) { a.fromBufferAttribute(p, ix.getX(i * 3)); b.fromBufferAttribute(p, ix.getX(i * 3 + 1)); c.fromBufferAttribute(p, ix.getX(i * 3 + 2)); s += u.subVectors(b, a).cross(w.subVectors(c, a)).length(); acc[i] = s; }
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const r = rnd() * s; let lo = 0, hi = m - 1;
    while (lo < hi) { const q = (lo + hi) >> 1; if (acc[q] < r) lo = q + 1; else hi = q; }
    let x = rnd(), y = rnd(); if (x + y > 1) { x = 1 - x; y = 1 - y; }
    for (let j = 0; j < 3; j++) {
      const f = (at) => at.array[ix.getX(lo * 3) * 3 + j] * (1 - x - y) + at.array[ix.getX(lo * 3 + 1) * 3 + j] * x + at.array[ix.getX(lo * 3 + 2) * 3 + j] * y;
      out[k * 3 + j] = f(p) + (lift ? f(nm) * lift : 0);
    }
  }
  return out;
}

let HD = null;
const horseData = () => (HD ||= fetch(new URL('g1-horse.bin?v=1', import.meta.url)).then((r) => { if (!r.ok) throw new Error('g1-horse.bin ' + r.status); return r.arrayBuffer(); }).then(parse).catch((e) => { HD = null; throw e; }));

export async function createG1({ q = 2, scene = 'night' } = {}) {
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  let sd = 20261227;
  const rnd = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296; };

  /* ───────── 描く道具 ───────── */
  const cv = document.createElement('canvas');
  cv.className = 'g1i-cv'; cv.setAttribute('aria-hidden', 'true');
  const attrs = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true };
  const gl = cv.getContext('webgl2', attrs);
  if (!gl) throw new Error('この端末では3Dを描けません');
  const R3 = new T.WebGLRenderer({ ...attrs, canvas: cv, context: gl });
  R3.toneMapping = T.NoToneMapping; R3.autoClear = false;
  let lost = false, gone = false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });

  const ti = new T.Scene();   // ti＝文字と紋章（うしろの世界の手前に重ねる）
  const bc = new T.PerspectiveCamera(40, 1, 0.1, 260), tc = new T.PerspectiveCamera(30, 1, 1, 90);
  const TD = 5 / Math.tan((15 * Math.PI) / 180);   // ti：z=0 の面で、画面の高さ＝10

  const U = {
    uT: { value: 0 }, uG: { value: 0 }, uRun: { value: 0 }, uA: { value: new T.Color('#04281a') }, uB: { value: new T.Color('#ffd65c') },   // uG＝馬の時間（ゆっくりになる）・uRun＝走った長さ（m）
    uDirt: { value: 0 }, uLit: { value: 0 }, uDim: { value: 1 }, uPx: { value: 1 }, uSweep: { value: -99 }, uHot: { value: 0 }, uCity: { value: 0 }, uGlow: { value: 0 }, uMet: { value: 0 }, uHp: { value: [V(), V(), V()] },   // uHp＝馬の場所（x・z・見えるぐあい）：地面のかげ
  };
  const COMMON = /* glsl */`
  uniform float uT,uG,uRun,uDirt,uLit,uDim,uPx,uSweep,uHot,uCity,uGlow,uMet; uniform vec3 uA,uB,uHp[3];
  vec3 met(vec3 c){ return mix(c,vec3(dot(c,vec3(.36,.50,.14)))*vec3(.90,1.,1.16)*1.06,uMet); }   // 金の色 → GⅡ は銀の色
  float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  vec3 studio(vec3 r){   // 金に映る、まわりの明かり
    vec3 c=mix(vec3(.16,.06,.02),vec3(1.0,.68,.32),smoothstep(-.60,-.05,r.y));
    c=mix(c,vec3(.085,.035,.018),smoothstep(-.02,.035,r.y)*(1.-smoothstep(.06,.34,r.y)));
    c+=vec3(1.45,1.28,1.02)*smoothstep(.14,.44,r.y);
    c+=uB*.8*smoothstep(.55,.95,abs(r.x))*smoothstep(-.5,.3,r.y);
    return c; }
  vec3 goldOf(vec3 n,vec3 v){ vec3 r=reflect(-v,n); float f=pow(1.-max(dot(n,v),0.),4.); return studio(r)*mix(vec3(.80,.475,.155),vec3(1.05,.92,.7),f); }
  `;
  const mat = (o) => new T.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: COMMON + o.vertexShader, fragmentShader: COMMON + o.fragmentShader });
  const ADD = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const V_UV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

  /* 後処理：光のにじみ・まわりを暗く・画面の色へ */
  const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new T.BufferGeometry();
  fsGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const fsMesh = new T.Mesh(fsGeo); fsMesh.frustumCulled = false;
  const fsScene = new T.Scene(); fsScene.add(fsMesh);
  const fsMat = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv;' + fragmentShader });
  const pass = (m, target) => { fsMesh.material = m; R3.setRenderTarget(target); R3.render(fsScene, fsCam); };
  const mBright = fsMat({ tx: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D tx; uniform vec2 px;
   void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2==0?-1.:1., i<2?-1.:1.)*px; vec3 s=min(texture2D(tx,vUv+o).rgb,vec3(7.)); float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(1.05,1.9,l); } gl_FragColor=vec4(c*.25,1.); }`);
  const mBlur = fsMat({ tx: { value: null }, dir: { value: new T.Vector2() } }, `uniform sampler2D tx; uniform vec2 dir;
   void main(){ vec3 c=texture2D(tx,vUv).rgb*.227; c+=(texture2D(tx,vUv+dir*1.385).rgb+texture2D(tx,vUv-dir*1.385).rgb)*.316; c+=(texture2D(tx,vUv+dir*3.231).rgb+texture2D(tx,vUv-dir*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`);
  const mBack = fsMat({ tx: { value: null }, k: { value: 0 } }, 'uniform sampler2D tx; uniform float k; void main(){ gl_FragColor=vec4(texture2D(tx,vUv).rgb,k); }'); mBack.transparent = true;   // 文字のうしろの景色を、ぼかす
  const mComp = fsMat({ tx: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, bloom: { value: 1 }, flash: { value: 0 }, fade: { value: 1 }, fcol: { value: new T.Color(1, 0.9, 0.7) }, ca: { value: 0 } }, `uniform sampler2D tx,b1,b2,b3; uniform float bloom,flash,fade,ca; uniform vec3 fcol;
   void main(){ vec2 q=vUv-.5; vec3 c=texture2D(tx,vUv).rgb;
    if(ca>.0005){ c.r=texture2D(tx,vUv-q*ca).r; c.b=texture2D(tx,vUv+q*ca).b; }
    if(bloom>0.) c+=(texture2D(b1,vUv).rgb*.42+texture2D(b2,vUv).rgb*.34+texture2D(b3,vUv).rgb*.26)*bloom;
    c*=1.-dot(q,q)*.9;
    float fg=mix(.12,1.,exp(-dot(q,q)*9.)); c=c*(1.+flash*2.4*fg)+fcol*fcol*(flash*flash*1.25*fg*fg); c*=fade;
    vec3 s=.78+.22*(1.-exp(-(c-.78)/.22)); c=mix(c,s,step(vec3(.78),c));
    c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
    gl_FragColor=vec4(c,1.); }`);

  let W0 = null, burst = 3, hit = 3.7;   // うしろの世界（worlds のうち、いま使っているもの）と、その時刻
  const worlds = {};
  let rtMain = null, rtB = [], W = 1, H = 1, cw = 1, ch = 1, aspect = 1, portrait = false, box = null;
  const half = { type: T.HalfFloatType, magFilter: T.LinearFilter, minFilter: T.LinearFilter, depthBuffer: false };
  function freeTargets() { [rtMain, ...rtB].forEach((t) => t && t.dispose()); rtMain = null; rtB = []; for (const w of Object.values(worlds)) w.free?.(); }
  function resize() {
    const r = box ? box.getBoundingClientRect() : { width: innerWidth, height: innerHeight }, p = Q[q];
    cw = Math.max(1, r.width); ch = Math.max(1, r.height); aspect = cw / ch; portrait = aspect < 0.9;
    const dpr = Math.min(devicePixelRatio || 1, p.dpr, Math.sqrt(p.cap / (cw * ch)));
    W = Math.max(2, Math.round(cw * dpr)); H = Math.max(2, Math.round(ch * dpr));
    R3.setPixelRatio(1); R3.setSize(W, H, false);
    bc.aspect = tc.aspect = aspect; bc.fov = portrait ? 58 : 38; bc.updateProjectionMatrix(); tc.updateProjectionMatrix();
    freeTargets();
    rtMain = new T.WebGLRenderTarget(W, H, { ...half, depthBuffer: true, samples: p.ms });
    if (p.bloom) for (const d of [4, 8, 20]) for (let i = 0; i < 2; i++) rtB.push(new T.WebGLRenderTarget(Math.max(2, (W / d) | 0), Math.max(2, (H / d) | 0), half));
    W0?.resize?.(W, H, p);
  }

  /* ───────── みんなで使うもの（馬の形・粉の場所・つぶの入れ物） ───────── */
  const hd = await horseData(), NP = 15000, M4 = new T.Matrix4();
  /** 体の表面に、粉の場所を打つ（毛・脚には多め） */
  function sow(n) {
    const g = new T.BufferGeometry(), m = hd.idx.length / 3, acc = new Float32Array(m), P = new Float32Array(n * 3), A = new Uint8Array(n * 4), W8 = new Uint8Array(n * 4), S = new Float32Array(n * 4), p = hd.pos; let s = 0;
    for (let i = 0; i < m; i++) { const [a, b, c] = [hd.idx[i * 3] * 3, hd.idx[i * 3 + 1] * 3, hd.idx[i * 3 + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], k = hd.bone[(a / 3) * 4 + 3]; s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * (k === 1 ? 1.1 : p[a + 1] < 0.9 ? 1.7 : 1); acc[i] = s; }
    for (let k = 0; k < n; k++) {
      const r = rnd() * s; let lo = 0, hi = m - 1; while (lo < hi) { const q = (lo + hi) >> 1; if (acc[q] < r) lo = q + 1; else hi = q; }
      let x = rnd(), y = rnd(); if (x + y > 1) { x = 1 - x; y = 1 - y; } const z = 1 - x - y, v = [hd.idx[lo * 3], hd.idx[lo * 3 + 1], hd.idx[lo * 3 + 2]], w = z > x ? (z > y ? 0 : 2) : x > y ? 1 : 2;
      for (let j = 0; j < 3; j++) P[k * 3 + j] = p[v[0] * 3 + j] * z + p[v[1] * 3 + j] * x + p[v[2] * 3 + j] * y;
      for (let j = 0; j < 4; j++) { A[k * 4 + j] = hd.bone[v[w] * 4 + j]; W8[k * 4 + j] = hd.wt[v[w] * 4 + j]; S[k * 4 + j] = rnd(); }
    }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aB', new T.BufferAttribute(A, 4)); g.setAttribute('aW', new T.BufferAttribute(W8, 4, true)); g.setAttribute('aS', new T.BufferAttribute(S, 4));
    return g;
  }
  const cloud = (n, geoFn) => { const g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = rnd(); if (geoFn) geoFn(p, s); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 4)); return g; };
  /* ───────── 文字と紋章 ───────── */
  const V_G = 'varying vec3 vN,vV,vP,vW; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }';
  /** 金。uForm＝できていくぐあい（0→1：下から、熱い光のふちといっしょに固まる）・uFl＝小さい字ほど 1（映りこみの暗い帯で字が細く見えるので、表の面を明るい金にする） */
  const uFlat = { value: 0 };
  const goldMat = (flat = { value: 0 }) => mat({ uniforms: { uForm: { value: 1 }, uK: { value: 1 }, uFl: flat }, vertexShader: V_G, fragmentShader: `varying vec3 vN,vV,vP,vW; uniform float uForm,uK,uFl; void main(){
    float e=(vP.y+.55)*.62+vn(vP.xy*9.)*.34-uForm*1.12; if(e>0.) discard; vec3 c=goldOf(normalize(vN),normalize(vV))*uK;
    c=mix(c,max(c*.8,mix(vec3(.92,.50,.13),vec3(1.42,1.12,.60),smoothstep(-.42,.40,vP.y))),uFl*smoothstep(.35,.75,normalize(vN).z));
    float s=vW.x+vW.y*.55-uSweep; c+=vec3(1.9,1.35,.62)*(exp(-pow(s*1.5,2.))+.4*exp(-pow((s+1.1)*4.,2.)));   // 左から右へ走る光
    c+=vec3(5.5,2.7,.8)*exp(e*17.)*step(uForm,.999); c+=vec3(2.2,1.2,.45)*uHot; gl_FragColor=vec4(met(c),1.); }` });
  const enamel = mat({ vertexShader: V_G, fragmentShader: 'varying vec3 vN,vV,vP,vW; void main(){ vec3 n=normalize(vN),v=normalize(vV); vec3 r=reflect(-v,n); float d=length(vP.xy); float g=.5+.5*cos(atan(vP.y,vP.x)*36.); vec3 c=mix(uA*1.9,uA*.28,smoothstep(.1,.8,d))*(.72+.28*g); c+=studio(r)*(.018+.3*pow(1.-max(dot(n,v),0.),3.)); gl_FragColor=vec4(c,1.); }' });
  const word = new T.Group(), medal = new T.Group(); ti.add(word, medal);
  // 紋章の台（ふちの輪・玉のふち・色の面・月桂樹・王冠）
  const mGold = goldMat(), wheel = new T.Group(); medal.add(wheel);
  const lathe = (pts) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 72).rotateX(Math.PI / 2);
  const ringG = lathe([[0.80, 0.02], [0.82, 0.09], [0.86, 0.135], [0.93, 0.14], [0.98, 0.10], [1.0, 0.03], [1.0, -0.08], [0.94, -0.12]]); ringG.computeVertexNormals();
  wheel.add(new T.Mesh(ringG, mGold));
  const face = new T.CircleGeometry(0.82, 48); { const n = face.attributes.normal, p = face.attributes.position; for (let i = 0; i < n.count; i++) { const x = p.getX(i) * 0.35, y = p.getY(i) * 0.35, l = Math.hypot(x, y, 1); n.setXYZ(i, x / l, y / l, 1 / l); } }
  wheel.add(new T.Mesh(face, enamel));
  const beads = new T.InstancedMesh(new T.SphereGeometry(0.034, 8, 6), mat({ vertexShader: 'varying vec3 vN,vV; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 vN,vV; void main(){ gl_FragColor=vec4(met(goldOf(normalize(vN),normalize(vV))*1.15),1.); }' }), 48);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; beads.setMatrixAt(i, M4.makeTranslation(Math.cos(a) * 0.755, Math.sin(a) * 0.755, 0.04)); }
  wheel.add(beads);
  const poly = (pts) => { let a = 0; pts.forEach((p, i) => { const b = pts[(i + 1) % pts.length]; a += p[0] * b[1] - b[0] * p[1]; }); return [{ pts: a < 0 ? pts : pts.slice().reverse(), hole: false }]; };   // solid() の向き（時計まわり）にそろえる
  { // 月桂樹：左右に11枚ずつ
    const leaf = solid(poly([...Array(14)].map((_, i) => { const t = (i / 14) * TAU, x = Math.cos(t), y = Math.sin(t); return [x * 0.155, y * 0.056 * (1 - 0.35 * x)]; })), { depth: 0.05, bev: 0.02, steps: 2, pillow: 0.5, half: 0.06 });
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) for (const k of [0, 1]) {
      const a = (-0.42 + i * 0.105 - k * 0.03) * Math.PI, r = 1.13 + k * 0.13, m = new T.Mesh(leaf, mGold);
      m.position.set(Math.cos(a) * r * s, Math.sin(a) * r, 0.02 + k * 0.05); m.rotation.z = s > 0 ? a + Math.PI / 2 - 0.55 + k * 0.9 : Math.PI - (a + Math.PI / 2 - 0.55 + k * 0.9); m.scale.setScalar(1.12 - i * 0.035); medal.add(m);
    }
    const crown = new T.Mesh(solid(poly([[-0.34, 0], [-0.43, 0.34], [-0.2, 0.17], [0, 0.46], [0.2, 0.17], [0.43, 0.34], [0.34, 0]]), { depth: 0.14, bev: 0.028, steps: 3, pillow: 0.4, half: 0.4 }), mGold); crown.position.set(0, 1.05, 0.06); medal.add(crown);
    for (const [x, y, r] of [[-0.43, 0.38, 0.055], [0, 0.51, 0.07], [0.43, 0.38, 0.055]]) { const b = new T.Mesh(new T.SphereGeometry(r, 14, 10), mGold); b.position.set(x, 1.05 + y, 0.06); medal.add(b); }
  }
  const gText = new T.Group(); wheel.add(gText);
  // 文字になる粉（馬の粉の場所から → 文字の表面へ）
  const ND = Math.round(NP * Q[q].pt), dustG = new T.BufferGeometry(), dA = new Float32Array(ND * 3), dB = new Float32Array(ND * 3), dS = new Float32Array(ND * 4);
  for (let i = 0; i < dS.length; i++) dS[i] = rnd();
  dustG.setAttribute('position', new T.BufferAttribute(dB, 3)); dustG.setAttribute('aA', new T.BufferAttribute(dA, 3)); dustG.setAttribute('aS', new T.BufferAttribute(dS, 4)); const dD = new Float32Array(ND); dustG.setAttribute('aD', new T.BufferAttribute(dD, 1));   // aD＝流れ出す順番（しっぽ 0 → 鼻先 1）
  const uK = { value: 0 }, TILT = -0.2;   // TILT＝文字を少しあおむけに（下の面が見えて、厚みが分かる）
  const dust = new T.Points(dustG, mat({ ...ADD, uniforms: { uK }, vertexShader: `attribute vec3 aA; attribute vec4 aS; attribute float aD; varying float vA,vC; uniform float uK; void main(){ float ws=length(modelMatrix[0].xyz)/1.77;
    float k=clamp((uK+.02-aD*.27-aS.x*.05)/.50,0.,1.), e=k*k*(3.-2.*k), h=sin(k*3.1416), wd=aS.w*aS.w;
    vec3 c1=aA+vec3(.9+1.5*aS.y,.7+1.5*aS.z,.8*(aS.w-.4)); vec3 p=mix(mix(aA,c1,e),mix(c1,position,e),e);   // まず走る向きへ流れて、文字へ
    p+=vec3(sin(p.y*1.5+uT*2.6+aS.y*1.6),cos(p.x*1.2-uT*2.1+aS.z*1.6),sin(p.x*.9+p.y+aS.w*6.))*h*(.16+.62*wd);
    float stay=step(.86,aS.w), t=uK-.8; float idle=stay*smoothstep(0.,.5,t); p+=idle*vec3(sin(uT*.7+aS.x*50.)*.25,mod(uT*.22+aS.y,1.)*1.6-.4,.5*aS.z+.15);
    vA=(1.-smoothstep(.62,1.,uK))*(.35+.75*aS.z*aS.z)*mix(.10,.50,smoothstep(.0,.35,k*(1.-k)*4.))*step(.0001,k)*clamp(ws,.5,1.)+idle*.75*pow(.5+.5*sin(uT*(3.+4.*aS.x)+aS.y*40.),6.)*sin(mod(uT*.22+aS.y,1.)*3.1416); vC=aS.z;
    vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp((.026+.10*wd*aS.w)*clamp(ws,.66,1.1)*uPx/-m.z*(1.+.8*h),1.,44.); }`,
    fragmentShader: 'varying float vA,vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(met(mix(vec3(1.7,.92,.28),mix(vec3(2.,1.7,1.2),uB*1.8,.35),vC*vC))*a*a*vA,1.); }' }));
  dust.frustumCulled = false; dust.renderOrder = 6; ti.add(dust);
  // 小さい字のうしろの、ぼんやり暗い地（粉や背景の光に字がまぎれないように）
  const uPl = { value: 0 }, plate = new T.Mesh(new T.PlaneGeometry(1, 1), mat({ transparent: true, depthWrite: false, uniforms: { uPl }, vertexShader: V_UV, fragmentShader: 'varying vec2 vUv; uniform float uPl; void main(){ vec2 p=abs(vUv-.5)*2.; gl_FragColor=vec4(uA*.12,smoothstep(1.,.55,p.x)*smoothstep(1.,.35,p.y)*uPl); }' }));
  plate.renderOrder = 7; ti.add(plate);
  // うしろの光のすじ・広がる輪・きらめき
  const uRay = { value: 0 }, uC = { value: new T.Vector2() };
  const rays = new T.Mesh(new T.PlaneGeometry(64, 64), mat({ ...ADD, depthTest: false, uniforms: { uRay }, vertexShader: V_UV, fragmentShader: `varying vec2 vUv; uniform float uRay; void main(){ vec2 p=(vUv-.5)*64.; float r=length(p), a=atan(p.y,p.x); float s=pow(vn(vec2(a*5.2+uT*.10,1.))*.6+vn(vec2(a*13.-uT*.16,4.))*.4,2.4);
    s*=smoothstep(1.,4.,r)*exp(-r*.115); float g=exp(-r*r*.045)*.32; gl_FragColor=vec4((mix(uA*6.5,met(vec3(1.,.60,.20)),.16)*s*2.1+mix(uA*5.,met(vec3(1.,.60,.2)),.22)*g*1.5)*uRay,1.); }` }));
  rays.position.z = -7; ti.add(rays);
  const uSh = { value: 0 }, shock = new T.Mesh(new T.PlaneGeometry(40, 40), mat({ ...ADD, depthTest: false, uniforms: { uSh }, vertexShader: V_UV, fragmentShader: 'varying vec2 vUv; uniform float uSh; void main(){ float r=length((vUv-.5)*40.), R=uSh*17.; float a=exp(-pow((r-R)/(.10+uSh*.8),2.))+.35*exp(-pow((r-R*.72)/(.3+uSh),2.)); gl_FragColor=vec4(mix(met(vec3(1.8,1.3,.6)),uB*1.6,.4)*a*pow(1.-uSh,1.7)*step(.001,uSh),1.); }' }));
  shock.position.z = -1; ti.add(shock);
  const NG = 9, glG = new T.BufferGeometry(), glP = new Float32Array(NG * 3), glS = new Float32Array(NG * 4);
  for (let i = 0; i < glS.length; i++) glS[i] = rnd();
  glG.setAttribute('position', new T.BufferAttribute(glP, 3)); glG.setAttribute('aS', new T.BufferAttribute(glS, 4));
  const uHt = { value: -9 };
  const glint = new T.Points(glG, mat({ ...ADD, depthTest: false, uniforms: { uHt }, vertexShader: 'attribute vec4 aS; varying float vA; uniform float uHt; void main(){ float t=uHt-aS.x*1.3; float a=fract(t/(1.7+aS.y)); vA=step(0.,t)*pow(sin(min(a*3.4,1.)*3.1416),3.); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min((.7+.8*aS.z)*uPx/-m.z,150.); }', fragmentShader: 'varying float vA; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float s=exp(-abs(p.x)*22.)*exp(-abs(p.y)*3.6)+exp(-abs(p.y)*22.)*exp(-abs(p.x)*3.6)+exp(-dot(p,p)*46.)*1.5; s*=smoothstep(1.,.6,length(p)); gl_FragColor=vec4(met(vec3(1.7,1.5,1.1))*s*vA,1.); }' }));
  glint.renderOrder = 8; glint.frustumCulled = false; ti.add(glint);
  // 花火
  const SH = 9, PF = Math.round(190 * Q[q].pt), fwG = new T.BufferGeometry();
  { const n = SH * PF, p = new Float32Array(n * 3), s = new Float32Array(n * 4), c = new Float32Array(n * 4), h = [];
    for (let i = 0; i < SH; i++) h.push([(i % 2 ? 1 : -1) * (1.6 + 4.6 * rnd()), 1.6 + 3.6 * rnd(), i * 0.42 + rnd() * 0.18, rnd()]);
    for (let i = 0; i < n; i++) { const j = (i / PF) | 0, z = rnd() * 2 - 1, a = rnd() * TAU, r = Math.sqrt(1 - z * z), k = 0.82 + 0.18 * rnd(); p.set([Math.cos(a) * r * k, Math.sin(a) * r * k, z * k], i * 3); for (let u = 0; u < 4; u++) s[i * 4 + u] = rnd(); c.set(h[j], i * 4); }
    fwG.setAttribute('position', new T.BufferAttribute(p, 3)); fwG.setAttribute('aS', new T.BufferAttribute(s, 4)); fwG.setAttribute('aC', new T.BufferAttribute(c, 4)); }
  const uAsp = { value: 1 };
  const fire = new T.Points(fwG, mat({ ...ADD, depthTest: false, uniforms: { uHt, uAsp }, vertexShader: `attribute vec4 aS,aC; varying vec4 vC; uniform float uHt,uAsp; void main(){ float t=uHt-aC.z; float n=floor(max(t,0.)/4.2), a=t-n*4.2; vec2 j=vec2(h21(vec2(aC.w,n))-.5,h21(vec2(n,aC.w+3.))-.5)*n*0.+vec2(sin(n*2.1+aC.w*9.),cos(n*1.7+aC.w*7.))*step(.5,n)*vec2(1.6,.7);
    vec3 c=vec3((aC.x+j.x)*uAsp,aC.y+j.y,-9.); float R=(1.7+1.5*aC.w)*(1.-exp(-3.4*a)); vec3 p=c+position*R; p.y-=.38*a*a; float l=step(0.,t)*smoothstep(2.1+aS.x*.6,.35,a); l*=mix(1.,.35+.65*step(.45,h21(vec2(aS.y*90.,floor(uT*18.)))),smoothstep(.9,1.6,a))*mix(.05,1.,smoothstep(.02,.34,a));
    vec3 g=mix(met(vec3(1.6,1.,.4)),uB*1.6,step(.45,aC.w)); g=mix(g,vec3(1.8,1.7,1.5),smoothstep(.25,0.,a)); vC=vec4(g,l); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp((.075+.085*aS.z)*uPx/-m.z,1.5,26.); }`,
    fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vC.rgb*a*a*vC.a*2.1,1.); }' }));
  fire.frustumCulled = false; ti.add(fire);
  // 季節のかざり（花びら・もみじ・雪・金の紙ふぶき…）
  const fallTex = new T.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 128, height: 128 })); fallTex.colorSpace = T.NoColorSpace;
  const NF = Math.round(130 * (0.5 + 0.5 * Q[q].pt)), uF1 = { value: new T.Color() }, uF2 = { value: new T.Color() }, uFl = { value: 1 }, uFs = { value: 1 };
  const fall = new T.Points(cloud(NF), mat({ transparent: true, depthWrite: false, depthTest: false, uniforms: { tx: { value: fallTex }, uF1, uF2, uFl, uFs, uHt, uAsp }, vertexShader: `attribute vec4 aS; varying float vA; varying vec3 vC; varying vec2 vR; uniform vec3 uF1,uF2; uniform float uFl,uFs,uHt,uAsp; void main(){
    float z=mix(-3.,7.,aS.z*aS.z), H=13.5, v=(.55+.75*aS.w)*uFl; float y=H*.5-mod(aS.y*H+uT*v,H); float x=(aS.x-.5)*(10.*max(uAsp,.6)+4.)+sin(uT*(.7+aS.w)+aS.x*30.)*.55*uFl;
    float r=uT*(.6+1.9*aS.w)*uFl+aS.y*20.; float f=.35+.65*abs(cos(uT*(1.1+1.3*aS.x)*uFl+aS.z*17.)); vR=vec2(r,f); vA=smoothstep(-.5,.7,uHt)*(z>4.?.62:1.); vC=mix(uF1,uF2,aS.w)*(.65+.5*f);
    vec4 m=modelViewMatrix*vec4(x,y,z,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp((.16+.20*aS.w)*uFs*uPx/-m.z,2.,90.); }`,
    fragmentShader: 'uniform sampler2D tx; varying float vA; varying vec3 vC; varying vec2 vR; void main(){ vec2 p=gl_PointCoord-.5; float c=cos(vR.x),s=sin(vR.x); p=mat2(c,-s,s,c)*p; p.y/=vR.y; if(abs(p.x)>.5||abs(p.y)>.5) discard; vec4 t=texture2D(tx,p+.5); gl_FragColor=vec4(vC*(.55+.6*t.r),t.a*vA); }' }));
  fall.frustumCulled = false; fall.renderOrder = 9; ti.add(fall);
  const FALL = {   // [形, 色1, 色2, 落ちる速さ, 大きさ]
    sakura: ['petal', '#ffd3e4', '#ff9fc4', 1, 1], rose: ['petal', '#ff9ac0', '#e0457e', 1, 1.05], momiji: ['maple', '#ff7a2e', '#d8301c', 1.05, 1.25], kiku: ['kiku', '#ffe9a0', '#ffc23d', 0.9, 1.05],
    snow: ['snow', '#ffffff', '#cfe4ff', 0.75, 0.9], gold: ['paper', '#ffe089', '#e6a42a', 1.5, 0.85], leaf: ['leaf', '#c8f08a', '#58b84a', 1.1, 1], star: ['star', '#fff3b8', '#9fe0ff', 0.7, 0.9], sand: ['dot', '#ffd79a', '#ffb45e', 0.5, 0.5],
  };
  function drawFall(kind) {
    const c = fallTex.image, g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.save(); g.translate(64, 64);
    const gr = g.createLinearGradient(0, -56, 0, 56); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#8a8a8a'); g.fillStyle = gr;
    const path = (f) => { g.beginPath(); f(); g.closePath(); g.fill(); };
    if (kind === 'petal') path(() => { g.moveTo(0, 54); g.bezierCurveTo(-46, 20, -40, -40, -12, -52); g.lineTo(0, -38); g.lineTo(12, -52); g.bezierCurveTo(40, -40, 46, 20, 0, 54); });
    else if (kind === 'maple') path(() => { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + ((i - 3) / 7) * TAU * 0.86, r = 56 - Math.abs(i - 3) * 6, b = a + 0.37; g[i ? 'lineTo' : 'moveTo'](Math.cos(a - 0.12) * r * 0.62, Math.sin(a - 0.12) * r * 0.62); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 0.12) * r * 0.62, Math.sin(a + 0.12) * r * 0.62); if (i < 6) g.lineTo(Math.cos(b) * 17, Math.sin(b) * 17); } g.lineTo(3, 20); g.lineTo(2, 58); g.lineTo(-2, 58); g.lineTo(-3, 20); });
    else if (kind === 'kiku') for (let i = 0; i < 16; i++) { g.save(); g.rotate((i / 16) * TAU); g.beginPath(); g.ellipse(0, -34, 7.5, 21, 0, 0, TAU); g.fill(); g.restore(); }
    else if (kind === 'snow') { const r = g.createRadialGradient(0, 0, 4, 0, 0, 58); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); }
    else if (kind === 'paper') g.fillRect(-24, -44, 48, 88);
    else if (kind === 'leaf') path(() => { g.moveTo(0, 56); g.bezierCurveTo(-42, 14, -26, -34, 0, -56); g.bezierCurveTo(26, -34, 42, 14, 0, 56); });
    else if (kind === 'star') path(() => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 23 : 56; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } });
    else path(() => g.arc(0, 0, 40, 0, TAU));
    g.restore(); fallTex.needsUpdate = true;
  }
  await breathe();

  /* ───────── レースごとの用意 ───────── */
  let chars = [], cur = null, wordScale = 1, rows = [];
  const geoCache = new Map(), charGeo = (c, o) => { const k = c + JSON.stringify(o); if (!geoCache.has(k)) geoCache.set(k, solid(glyph(c).loops, o)); return geoCache.get(k); };
  const dropText = () => { word.clear(); gText.clear(); chars.forEach((c) => c.m.material.dispose()); chars = []; };
  /** o＝{ lines:[レース名の行…], grade:'GI', bg, ac, dirt, city, fall } */
  async function set(o) {
    try { await Promise.race([document.fonts.load(`800 128px "Shippori Mincho B1"`, o.lines.join('') + o.grade), new Promise((r) => setTimeout(r, 900))]); } catch {}
    dropText(); cur = o;
    U.uA.value.set(o.bg); { const h = {}; U.uA.value.getHSL(h); U.uA.value.setHSL(h.h, Math.min(0.92, h.s), Math.min(0.2, h.l * 1.45)); } U.uB.value.set(o.ac);   // 地の色は、光が当たるぶん少し明るく
    if (o.scene && o.scene !== W0.name) await use(o.scene);
    U.uMet.value = o.met ? 1 : 0; mComp.uniforms.fcol.value.setRGB(...(o.met ? [0.8, 0.9, 1] : [1, 0.9, 0.7])); W0.set(o);
    const f = FALL[o.fall] || FALL.gold; drawFall(f[0]); uF1.value.set(f[1]); uF2.value.set(f[2]); uFl.value = f[3]; uFs.value = f[4];
    rows = o.lines.map((l) => { const cs = Array.from(l).map((c) => ({ c, w: /[（）]/.test(c) ? 0.56 : Math.max(0.42, glyph(c).adv) })); return { cs, w: cs.reduce((s, x) => s + x.w, 0) }; });
    const opt = { depth: 0.42, bev: 0.021, steps: q > 1 ? 3 : 2, pillow: 0.25, half: 0.45, lean: -0.17 };
    let n = 0;
    for (const [i, r] of rows.entries()) {
      let x = -r.w / 2;
      for (const k of r.cs) {
        const m = new T.Mesh(charGeo(k.c, opt), goldMat(uFlat)); m.material.uniforms.uForm.value = 0;
        const shift = k.c === '（' ? -0.2 : k.c === '）' ? 0.2 : 0;
        chars.push({ m, x: x + k.w / 2 + shift, y: ((rows.length - 1) / 2 - i) * 1.13, i: n++ }); word.add(m); x += k.w;
        await breathe();
      }
    }
    const gs = Array.from(o.grade), gw = gs.map((c) => (/[A-Z]/.test(c) ? Math.max(0.4, glyph(c).adv) : 1)), tot = gw.reduce((a, b) => a + b, 0), k = Math.min(1.02, 1.32 / tot);
    let gx = -tot / 2;
    gs.forEach((c, i) => { const m = new T.Mesh(charGeo(c, { depth: 0.16, bev: 0.024, steps: 3, pillow: 0.3, half: 0.45 }), mGold); m.position.x = gx + gw[i] / 2; gx += gw[i]; gText.add(m); });
    gText.scale.setScalar(k); gText.position.set(0, -0.02, 0.1);
    // 粉の行き先：文字の表面（字の大きさのわりあいで分ける）
    const cnt = chars.length || 1;
    chars.forEach((c, i) => { const a = Math.floor((i / cnt) * ND), b = Math.floor(((i + 1) / cnt) * ND), p = sprinkle(c.m.geometry, b - a, 0.02, rnd); for (let j = 0; j < b - a; j++) { dB[(a + j) * 3] = p[j * 3] + c.x; dB[(a + j) * 3 + 1] = p[j * 3 + 1] + c.y; dB[(a + j) * 3 + 2] = p[j * 3 + 2]; } });
    for (let i = 0; i < ND; i++) { const j = (rnd() * (i + 1)) | 0; for (let u = 0; u < 3; u++) { const t = dB[i * 3 + u]; dB[i * 3 + u] = dB[j * 3 + u]; dB[j * 3 + u] = t; } }   // まぜる（馬の体のどこからでも、どの字へも行く）
    dustG.attributes.position.needsUpdate = true;
    for (let i = 0; i < NG; i++) { const c = chars[(i * 7 + 3) % cnt], p = c.m.geometry.attributes.position, a = (rnd() * TAU), dx = Math.cos(a), dy = Math.sin(a); let best = -9, bi = 0; for (let j = 0; j < p.count; j += 3) { const v = p.getX(j) * dx + p.getY(j) * dy; if (v > best) { best = v; bi = j; } } glP.set([p.getX(bi) + c.x, p.getY(bi) + c.y, 0.24], i * 3); }
    glG.attributes.position.needsUpdate = true;
    burstAt = -1;
    if (rects) layout(rects);
  }
  let rects = null;
  /** 字の説明のあいだの、置く場所（画面の px）。name＝レース名・emb＝紋章 */
  function layout(r) {
    rects = r;
    const u = 10 / ch, X = (x) => (x - cw / 2) * u, Y = (y) => (ch / 2 - y) * u;
    const w = Math.max(...rows.map((x) => x.w), 1), n = rows.length || 1;
    wordScale = Math.min((r.name.w * u) / (w + 0.12), (r.name.h * u) / (n * 1.13));
    for (const o of [word, dust, glint]) o.rotation.x = TILT;
    word.scale.setScalar(wordScale); word.position.set(X(r.name.x + r.name.w / 2), Y(r.name.y + r.name.h / 2), 0);
    uFlat.value = clamp((78 - wordScale / u) / 34);   // 1字が 44px より小さければ 1・78px より大きければ 0
    plate.scale.set((w + 1.6) * wordScale, (n * 1.13 + 1.1) * wordScale, 1); plate.position.set(word.position.x, word.position.y, -0.45 * wordScale);
    dust.scale.setScalar(wordScale); dust.position.copy(word.position); glint.scale.setScalar(wordScale); glint.position.copy(word.position);
    const s = (r.emb.w * u) / 2 / 1.3; medal.userData = { s, x: X(r.emb.x + r.emb.w / 2), y: Y(r.emb.y + r.emb.h / 2) - 0.12 * s };
    rays.position.x = shock.position.x = word.position.x; rays.position.y = shock.position.y = word.position.y;
    W0.layout?.({ word, medal: medal.userData, aspect });
    uAsp.value = Math.min(1.25, Math.max(0.42, aspect * 0.8));
  }

  /* ───────── 時刻 → 絵 ───────── */
  let burstAt = -1;
  /** 馬の粉の、いまの場所を文字の世界へ写す（ほどける瞬間がつながって見えるように） */
  function catchDust() {
    W0.place();
    const e = tc.position.clone(); tc.position.set(0, 0, TD); tc.lookAt(0, 0, 0); tc.updateMatrixWorld();
    dust.updateMatrixWorld(true); const inv = dust.matrixWorld.clone().invert(), o = V(), ag = W0.seeds.attributes, P = ag.position.array, A = ag.aB.array, W8 = ag.aW.array, xy = [0, 0], mw = W0.hero.mesh.matrixWorld, G = 6; let k = 0;
    for (let b = 0; b < G; b++) {   // しっぽ → 鼻先の6組。それぞれ、離れる時刻の体の形で
      const at = burst + ((b + 0.5) / G) * 0.27; W0.pose(at);
      for (let i = 0; i < ag.position.count && k < ND; i++) {
        const d = clamp((P[i * 3] + 1.7) / 3.6); if (Math.min(G - 1, (d * G) | 0) !== b) continue;
        W0.hero.rig.skin(P[i * 3], P[i * 3 + 1], A[i * 4], A[i * 4 + 1], A[i * 4 + 2], W8[i * 4] / 255, W8[i * 4 + 1] / 255, xy); o.set(xy[0], xy[1], P[i * 3 + 2]).applyMatrix4(mw).project(bc); o.z = 0.5; o.unproject(tc).sub(tc.position); o.multiplyScalar(TD / -o.z).add(tc.position).applyMatrix4(inv);
        dA[k * 3] = o.x; dA[k * 3 + 1] = o.y; dA[k * 3 + 2] = 0; dD[k++] = d;
      }
    }
    while (k < ND) { const j = (rnd() * k) | 0; for (let u = 0; u < 3; u++) dA[k * 3 + u] = dA[j * 3 + u]; dD[k] = dD[j]; k++; }
    dustG.attributes.aA.needsUpdate = dustG.attributes.aD.needsUpdate = true; tc.position.copy(e); burstAt = cw * 10000 + ch;
  }
  function update(t) {
    const after = t - burst, h = t - hit;
    if (burstAt !== cw * 10000 + ch) catchDust();   // はじまる前（暗いうち）にすませる。走っているとちゅうで計算すると、一瞬止まって見えるため
    U.uT.value = t;
    const fx = W0.update(t, after, h);   // うしろの世界（馬・カメラ・明かり）
    U.uPx.value = H / (2 * Math.tan((bc.fov * Math.PI) / 360));
    // 文字
    const on = after >= 0; word.visible = dust.visible = medal.visible = rays.visible = on; uK.value = after; uHt.value = h;
    glint.visible = fall.visible = h > -0.5; fire.visible = h > -0.5 && W0.fire !== 0; shock.visible = h > 0 && h < 1; uSh.value = clamp(h / 0.95);
    const n = Math.max(1, chars.length);
    for (const c of chars) {
      const a = after - 0.30 - (c.i / n) * 0.22, k = clamp(a / 0.34), m = c.m; m.visible = a > 0;
      m.material.uniforms.uForm.value = k >= 1 ? 1.2 : k; m.position.set(c.x, c.y, (1 - ss(0, 1, k)) * 0.8); const pop = h > 0 ? 0.1 * Math.exp(-h * 7) * Math.cos(h * 26) : 0; m.scale.setScalar(1 + pop); m.rotation.y = (1 - ss(0, 1, k)) * -0.5;
    }
    U.uHot.value = h > 0 ? 0.3 * Math.exp(-h * 7) : 0.3 * ss(-0.3, 0, h);
    const wd = Math.max(...rows.map((r) => r.w), 1) * wordScale / 2 + 3;
    U.uSweep.value = h < 0 ? -99 : mix(-wd, wd, h < 1.7 ? ss(0.15, 1.2, h) : ss(0, 1, ((h - 1.7) % 3.4) / 1.3));
    const md = medal.userData, mk = clamp((h + 0.12) / 0.5), me = mk ? outBack(mk) : 0;
    if (md.s) { medal.visible = on && mk > 0; medal.scale.setScalar(Math.max(0.001, md.s * mix(2.6, 1, me))); medal.position.set(md.x, md.y, (1 - Math.min(1, me)) * 4); wheel.rotation.y = (1 - ss(0, 1, mk)) * -1.5 + 0.2 * Math.sin(h * 1.3); medal.rotation.z = (1 - me) * 0.3; }
    uPl.value = 0.62 * uFlat.value * ss(-0.1, 0.4, h); plate.visible = on && uPl.value > 0;
    uRay.value = ss(-0.15, 0.25, h) * (0.26 + 0.7 * Math.exp(-Math.max(0, h) * 2.4));
    tc.position.set(Math.sin(t * 0.55) * 0.55, Math.sin(t * 0.41 + 1) * 0.22, TD + (h > 0 ? 0.6 * Math.exp(-h * 5) : 0)); tc.lookAt(0, 0, 0);
    const c = mComp.uniforms;
    c.flash.value = Math.max(fx.flash, after > 0 ? 0.42 * Math.exp(-after * 11) : 0.42 * ss(-0.08, 0, after) * (t > 2 ? 1 : 0), h > 0 ? 0.42 * Math.exp(-h * 8) : 0);
    c.ca.value = after < 0 ? fx.ca : h > 0 ? 0.02 * Math.exp(-h * 6) : 0; c.fade.value = ss(0, 0.12, t);
  }
  function draw(t) {
    if (lost || gone || !rtMain) return;
    update(t);
    W0.pre?.();   // 水面に映る絵（星座の馬）
    R3.setRenderTarget(rtMain); R3.clear(); R3.render(W0.sc, bc);
    const soft = Q[q].bloom && word.visible ? ss(0.05, 0.6, t - burst) * (W0.soft ?? 1) : 0;
    if (soft) {
      const a = rtB[0], b = rtB[1]; mBlur.uniforms.tx.value = rtMain.texture; mBlur.uniforms.dir.value.set(0.5 / a.width, 0.5 / a.height); pass(mBlur, a);
      for (let k = 1; k < 4; k++) { mBlur.uniforms.tx.value = a.texture; mBlur.uniforms.dir.value.set(k / a.width, 0); pass(mBlur, b); mBlur.uniforms.tx.value = b.texture; mBlur.uniforms.dir.value.set(0, k / a.height); pass(mBlur, a); }
      mBack.uniforms.tx.value = a.texture; mBack.uniforms.k.value = soft; pass(mBack, rtMain);
    }
    if (word.visible) { U.uPx.value = H / (2 * Math.tan((tc.fov * Math.PI) / 360)); R3.clearDepth(); R3.render(ti, tc); }
    if (Q[q].bloom) {
      let src = rtMain;
      for (let i = 0; i < 3; i++) {
        const a = rtB[i * 2], b = rtB[i * 2 + 1];
        if (!i) { mBright.uniforms.tx.value = src.texture; mBright.uniforms.px.value.set(1 / a.width / 4, 1 / a.height / 4); pass(mBright, a); } else { mBlur.uniforms.tx.value = src.texture; mBlur.uniforms.dir.value.set(0, 0); pass(mBlur, a); }
        for (let k = 0; k < 2; k++) { mBlur.uniforms.tx.value = a.texture; mBlur.uniforms.dir.value.set((k + 1) / a.width, 0); pass(mBlur, b); mBlur.uniforms.tx.value = b.texture; mBlur.uniforms.dir.value.set(0, (k + 1) / a.height); pass(mBlur, a); }
        src = a;
      }
      mComp.uniforms.b1.value = rtB[0].texture; mComp.uniforms.b2.value = rtB[2].texture; mComp.uniforms.b3.value = rtB[4].texture;
    }
    mComp.uniforms.bloom.value = Q[q].bloom; mComp.uniforms.tx.value = rtMain.texture; pass(mComp, null);
  }

  /** うしろの世界を使えるようにする（はじめてなら作って、材料も全部用意しておく＝とちゅうで止まらないように） */
  async function use(name) {
    let w = worlds[name]; const neu = !w;
    if (neu) {
      const sc = new T.Scene();
      w = name === 'star'
        ? await (await import('./g1-star.js?v=1')).build({ T, V, TAU, clamp, ss, mix, bg: sc, bc, U, COMMON, mat, ADD, V_UV, Q, q, rnd, hd, sow, cloud, NP, breathe, R3, pass, fsMat, half, view: () => ({ W, H, portrait, aspect }) })
        : await night(sc);
      w.sc = sc; w.name = name; worlds[name] = w; w.title?.(ti);   // 文字の世界に足すもの（天球の輪）
    }
    if (W0 && W0 !== w) { W0.off?.(); W0.free?.(); }
    W0 = w; ({ burst, hit } = w.AT); burstAt = -1; if (rtMain) w.resize?.(W, H, Q[q]);
    if (neu && rects) { if (cur) w.set(cur); await ready(); }
  }
  async function ready() {
    layout(rects); update(hit + 0.4);
    const hid = []; for (const s of [W0.sc, ti]) s.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } });
    R3.setRenderTarget(rtMain); await R3.compileAsync(W0.sc, bc); await R3.compileAsync(ti, tc);
    hid.forEach((o) => { o.visible = false; });
    if (gl.isContextLost()) lost = true;
    if (lost) throw new Error('3Dの用意の途中で止まりました');
    draw(W0.AT.run + 0.65); draw(hit + 0.4);
  }

  /* はじめに全部の材料を用意しておく */
  resize(); await use(scene);
  await set({ lines: ['GI'], grade: 'GI', bg: '#04281a', ac: '#ffd65c', fall: 'gold' });
  layout({ name: { x: 0, y: ch * 0.4, w: cw, h: ch * 0.2 }, emb: { x: cw * 0.4, y: ch * 0.2, w: cw * 0.2, h: cw * 0.2 } });
  for (const [m, t] of [[mBright, rtB[0]], [mBlur, rtB[0]], [mComp, null]]) { fsMesh.material = m; R3.setRenderTarget(t || null); await R3.compileAsync(fsScene, fsCam); }
  try { await ready(); } catch (e) { R3.dispose(); throw e; }

  return {
    canvas: cv, set, layout, draw, use,
    get AT() { return W0.AT; }, get scene() { return W0.name; },
    get q() { return q; }, get lost() { return lost; }, get size() { return [W, H]; }, info: R3.info,
    setQ(n) { q = n; resize(); if (rects) layout(rects); },
    mount(el) { box = el; el.prepend(cv); resize(); },
    resize() { resize(); burstAt = -1; },
    unmount() { cv.remove(); box = null; if (!lost) { freeTargets(); R3.setSize(2, 2, false); } },
    dispose() {
      if (gone) return; gone = true; cv.remove(); freeTargets(); dropText();
      for (const s of [...Object.values(worlds).map((w) => w.sc), ti]) s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      geoCache.forEach((g) => g.dispose()); fallTex.dispose(); for (const w of Object.values(worlds)) w.dispose?.(); R3.dispose(); gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };

  /* ═════════ うしろの世界1：夜の競馬場 ═════════ */
  async function night(bg) {
    /* ───────── 夜の競馬場 ───────── */
    const sky = new T.Mesh(new T.SphereGeometry(200, 24, 16), mat({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vD; void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
      vec3 c=mix(uA*1.5+uB*.05,uA*.22,smoothstep(0.,.42,y)); c+=uB*.16*uLit*exp(-y*9.);
      float n=vn(d.xz/(d.y+.25)*2.6+uT*.03)*.6+vn(d.xz/(d.y+.25)*6.)*.4; c+=(uA*.9+uB*.05)*smoothstep(.45,.95,n)*smoothstep(.0,.25,y);
      vec2 g=d.xz/(abs(d.y)+.3)*120.; float s=h21(floor(g)); c+=vec3(.9,.95,1.1)*step(.988,s)*smoothstep(.5,.1,length(fract(g)-.5))*(.6+.4*sin(uT*3.+s*400.))*smoothstep(.06,.3,y);
      gl_FragColor=vec4(c*uDim,1.); }` }));
    bg.add(sky);
    const ground = new T.Mesh(new T.PlaneGeometry(260, 120), mat({ vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vP; void main(){
      float x=vP.x+uRun, d=length(vP-cameraPosition), far=smoothstep(8.,46.,d);
      float band=smoothstep(.46,.54,abs(fract(x/9.)-.5)*2.)*.5+.5;
      float bl=vn(vec2(x*26.,vP.z*9.))*.55+vn(vec2(x*70.,vP.z*34.))*.45;
      vec3 turf=mix(vec3(.014,.062,.020),vec3(.040,.118,.034),band)*(.45+1.1*bl*(1.-far)+.4*far);
      float rake=.5+.5*sin(vP.z*17.+vn(vec2(x*.8,vP.z*2.))*2.2);
      vec3 sand=mix(vec3(.105,.068,.040),vec3(.22,.150,.090),rake*.5+bl*.5)*(.6+.55*vn(vec2(x*7.,vP.z*7.)));
      vec3 c=mix(turf,sand,uDirt);
      float pool=.32+1.5*exp(-pow((vP.z+1.)/8.,2.))*exp(-pow(vP.x/22.,2.));
      c*=pool*(uLit*1.05+.05)*vec3(1.05,1.,.9); c+=uB*.02*uLit*exp(-pow((vP.z+1.)/5.,2.)); c+=vec3(1.,.56,.17)*uGlow*(.35+.9*bl)*.34*exp(-pow((vP.z)/2.1,2.))*exp(-pow((vP.x+.7)/3.4,2.));
      for(int i=0;i<3;i++){ vec2 q=vP.xz-uHp[i].xy; vec2 a=q/vec2(1.15,.36), b=(q-vec2(-.25,.75))/vec2(1.35,.75); c*=1.-uHp[i].z*(.62*exp(-dot(a,a)*1.3)+.34*exp(-dot(b,b)*1.5)); }   // 馬のかげ
      c=mix(c,uA*.8+uB*.05*uLit,smoothstep(18.,70.,d)*.85);
      gl_FragColor=vec4(c*uDim,1.); }` }));
    ground.rotation.x = -Math.PI / 2; bg.add(ground);
    // さく（内らち）
    const railMat = mat({ vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n p=instanceMatrix*p; p.x-=mod(uRun,2.5);\n#endif\n vec4 w=modelMatrix*p; vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 vN; varying vec3 vP; void main(){ float l=.35+.65*max(0.,dot(normalize(vN),normalize(vec3(.2,.8,.6)))); vec3 c=vec3(.92,.94,.98)*l*(uLit*.9+.03); c=mix(c,uA,smoothstep(16.,60.,length(vP-cameraPosition))*.8); gl_FragColor=vec4(c*uDim,1.); }' });
    const rail = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 220, 8).rotateZ(Math.PI / 2), railMat); rail.position.set(0, 1.12, -3.4); bg.add(rail);
    const posts = new T.InstancedMesh(new T.CylinderGeometry(0.035, 0.035, 1.12, 6), railMat, 84);
    for (let i = 0; i < 84; i++) posts.setMatrixAt(i, M4.makeTranslation((i - 42) * 2.5, 0.56, -3.4));
    posts.frustumCulled = false; bg.add(posts);
    // 観客席：段・窓の明かり・屋根の灯り・カメラのフラッシュ（東京大賞典は、うしろに街の灯り）
    const stand = new T.Mesh(new T.PlaneGeometry(680, 46), mat({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 vP; void main(){
      float hz=length(vec3(vP,-40.)-cameraPosition), fz=smoothstep(48.,120.,hz); hz=smoothstep(60.,230.,hz);   // 遠くほど、かすむ
      float x=vP.x+uRun*.8, y=vP.y; float k=fract(x/58.), id=floor(x/58.); float m=smoothstep(.03,.05,k)*(1.-smoothstep(.80,.82,k)); float top=mix(6.5,16.+2.*h11(id+3.),m);
      vec3 c=vec3(0.); float a=0.;
      if(uCity>.5){ float bx=floor(x*.35), bh=18.+17.*h11(bx+7.)*step(.35,h11(bx*1.7+2.)); if(y<bh){ a=1.; vec2 w=vec2(x*1.9,y*1.35); float o=step(.52,h21(floor(w))); vec2 f=fract(w); c=uA*.5+mix(vec3(1.,.78,.45),vec3(.65,.82,1.),h21(floor(w)+9.))*o*step(.2,f.x)*step(.3,f.y)*.34; c+=vec3(1.4,.1,.08)*step(bh-.35,y)*step(.4,h11(bx))*step(.42,abs(fract(x*.35)-.5)*-1.+.5)*(.5+.5*sin(uT*2.5+bx)); } }
      if(y<top){ a=1.; float dk=smoothstep(top,1.,y); vec3 body=uA*(.05+.20*dk)+vec3(.007,.006,.008);   // 上ほど暗い
        float row=floor(y*1.75), f=fract(y*1.75), xx=x*2.7+h11(row)*5.; vec2 cell=vec2(floor(xx),row); float r=h21(cell); vec2 cf=vec2(fract(xx),f)-.5+(vec2(r,fract(r*7.))-.5)*vec2(.42,.30); cf.y+=.05*step(.6,fract(r*13.))*sin(uT*9.+r*50.);
        float head=smoothstep(.24,.12,length((cf-vec2(0.,.10))*vec2(1.,.74))), bodyS=smoothstep(.02,-.10,cf.y+cf.x*cf.x*.9), here=step(.08,r), al=smoothstep(.0,.02,abs(fract(x/8.7)-.5)-.035);
        vec3 coat=mix(vec3(.10,.09,.10),mix(uB*.34,mix(vec3(.30,.10,.07),vec3(.08,.13,.26),step(.5,fract(r*31.))),step(.35,fract(r*17.))),.75*step(.42,fract(r*23.)));
        vec3 crowd=mix(vec3(.022,.018,.018),mix(coat*(.55+.6*vn(vec2(x*.7,y*.8))),vec3(.40,.235,.145)*(.6+.6*fract(r*53.)),head),here*max(head,bodyS))*(.14+.52*dk*dk)*(.45+.55*al);
        crowd=mix(crowd,vec3(.034,.027,.026)*(.6+.8*dk),fz);
        float ph=step(.93,fract(r*41.))*smoothstep(.13,.05,length(cf-vec2(.16,.02))); crowd+=vec3(.7,.85,1.2)*ph*.55;   // スマホの光
        float fl=step(.9975,h21(cell+floor(uT*7.+r*7.)*3.1)); crowd+=vec3(6.,6.4,7.4)*fl*smoothstep(.45,.0,length(cf));
        float glass=step(6.6,y)*step(y,8.6)*m; vec2 g=vec2(fract(x*.42),(y-6.6)*.5); float pn=h11(floor(x*.42)); vec3 win=vec3(1.25,.80,.42)*(.05+.10*pn+.62*pow(g.y,4.)+.5*smoothstep(.10,.03,abs(g.y-.86))*smoothstep(.5,.2,abs(fract(g.x*3.)-.5)))*(1.-.75*smoothstep(.16,.10,length(vec2(fract(g.x*4.+pn)-.5,(g.y-.12)*1.6)))); win*=step(.035,g.x)*step(.06,g.y);
        body+=mix(crowd,win,glass)*uLit; body*=1.-.75*m*smoothstep(1.1,.0,y-8.6)*step(8.6,y)*.6; float rf=smoothstep(top-.62,top-.52,y)*m; body=mix(body,vec3(1.9,1.65,1.25)*uLit*(.10+.9*smoothstep(.30,.18,abs(fract(x*.8)-.5))),rf);
        c=mix(c,body,1.); }
      c=mix(c,uA*.42+vec3(.012,.009,.008),.26+.62*hz); gl_FragColor=vec4(c*uDim,a); }` }));
    stand.position.set(0, 23, -40); stand.renderOrder = 1; bg.add(stand);
    // 投光器：高い塔・灯りの板・横にのびる光
    // 奥から手前へ 18m おきに14本。4つの組（遠く → 近く）に分けて、順番にともす
    const LAMPN = 14, LAMPW = LAMPN * 18, lampOn = AT.lamps.map(() => ({ value: 0 }));
    const lampG = new T.PlaneGeometry(46, 46), poleG = new T.CylinderGeometry(0.28, 0.5, 26, 6), beamG = new T.PlaneGeometry(30, 40), poleM = new T.MeshBasicMaterial({ color: 0x05070c });
    const lampM = lampOn.map((on) => [mat({ ...ADD, uniforms: { uOn: on }, vertexShader: V_UV, fragmentShader: `varying vec2 vUv; uniform float uOn; void main(){ vec2 p=(vUv-.5)*46.; float r=length(p);
        vec2 l=p/vec2(1.25,1.05); vec2 c=floor(l+.5); float bulb=step(abs(c.x),2.)*step(abs(c.y),1.)*smoothstep(.42,.2,length(l-c));
        float g=.55*exp(-r*.42)+.12*exp(-r*.13)+.9*exp(-abs(p.y)*2.6)*exp(-abs(p.x)*.16)*.5; float rays=pow(.5+.5*sin(atan(p.y,p.x)*14.),6.)*exp(-r*.24)*.16;
        gl_FragColor=vec4((vec3(1.,.94,.82)*(bulb*5.+g+rays)+uB*g*.35)*uOn*mix(.25,1.,uDim)*smoothstep(23.,12.,max(abs(p.x),abs(p.y))),1.); }` }),
      mat({ ...ADD, uniforms: { uOn: on }, vertexShader: V_UV, fragmentShader: 'varying vec2 vUv; uniform float uOn; void main(){ float y=1.-vUv.y, w=.04+y*.42, x=abs(vUv.x-.5); float a=smoothstep(w,w*.15,x)*exp(-y*2.1)*.17; gl_FragColor=vec4(mix(vec3(1.,.95,.85),uB,.35)*a*uOn*mix(.35,1.,uDim),1.); }' })]);
    const lamps = Array.from({ length: LAMPN }, (_, j) => {
      const k = j < 5 ? 0 : j < 8 ? 1 : j < 11 ? 2 : 3, g = new T.Group(), m = new T.Mesh(lampG, lampM[k][0]), beam = new T.Mesh(beamG, lampM[k][1]), pole = new T.Mesh(poleG, poleM);
      pole.position.y = -13; beam.position.set(0, -19, 0.2); g.add(pole, beam, m); m.renderOrder = 3; beam.renderOrder = 2;
      g.userData = { x0: 27 - (LAMPN - 1 - j) * 18 }; g.position.set(0, 27, -37); bg.add(g);
      return g;
    });
    await breathe();

    /* ───────── 馬と騎手 ───────── 形と動きは g1-horse.js（★ 2026-12-24 作り直し） */
    const horseG = new T.BufferGeometry();
    horseG.setAttribute('position', new T.BufferAttribute(hd.pos, 3)); horseG.setAttribute('normal', new T.BufferAttribute(hd.nrm, 4, true)); horseG.setAttribute('aB', new T.BufferAttribute(hd.bone, 4)); horseG.setAttribute('aW', new T.BufferAttribute(hd.wt, 4, true)); horseG.setAttribute('aT', new T.BufferAttribute(hd.uv, 2, true)); horseG.setIndex(new T.BufferAttribute(hd.idx, 1));
    const uHorse = { uVis: { value: 1 }, uGold: { value: 0 }, uDis: { value: 0 } };   // uGold＝金に変わるぐあい（鼻先から）・uDis＝ほどけるぐあい
    // ゼッケン：レースの色の地に、金の字（番号は入れない＝どの馬が来るという意味に見えないように）
    const clothC = document.createElement('canvas'); clothC.width = clothC.height = 256;
    const clothTex = new T.CanvasTexture(clothC); clothTex.anisotropy = 4;
    const paintCloth = (name, grade, col) => {
      const g = clothC.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#f0c665'; g.lineWidth = 7; g.strokeRect(6, -20, 244, 268); g.lineWidth = 2; g.strokeRect(15, -20, 226, 259);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffdf8e';
      g.font = "800 66px 'Shippori Mincho B1','Yu Mincho',serif"; g.fillText(grade, 84, 146, 124);
      g.font = "800 26px 'Shippori Mincho B1','Yu Mincho',serif"; g.fillText(name, 84, 206, 122); clothTex.needsUpdate = true;
    };
    // o.fd＝見えるぐあい（1〜0）。金になってほどけるのは先頭の1頭だけで、ライバルの2頭は夜にとけていく（あみ目でうすくする。うしろのぼけで、なめらかに見える）
    const NONE = { value: 0 }, plain = (o) => (o.x ? { uGold: NONE, uDis: NONE } : {});
    const skinOf = (o) => mat({ uniforms: { ...uHorse, ...plain(o), uFd: o.fd, uBn: { value: o.rig.u }, uTex: { value: clothTex }, uCoat: { value: o.coat }, uHair: { value: o.hair }, uSk: { value: o.sk }, uSk2: { value: o.sk2 }, uCap: { value: o.cap }, uK3: { value: new T.Vector3(o.pts, o.mark, o.pat) } },
      vertexShader: SKIN + `attribute vec2 aT; varying vec3 vN,vW,vB; varying vec2 vT; varying float vAo; flat varying float vM; void main(){ vec3 p=position,n=normal; float m=aB.w;
      if(m>.5&&m<1.5){ float s=aT.x, w=uG*17.+aT.y*41., k=s*s*(p.x<-.7?1.6:1.); p.y+=(sin(w-s*5.5)+.5*sin(w*1.9-s*9.))*.030*k; p.z+=(sin(w*.8-s*4.2+aT.y*9.)+.4)*.036*k*(p.z<0.?-1.:1.); }
      else if(m>5.5&&m<6.5) p+=n*(sin(uG*52.-p.x*44.+p.y*31.)*.5+.5)*.0045*smoothstep(.45,.0,p.x);
      else if(m>4.5&&m<5.5) p.z+=(p.z<0.?-1.:1.)*(.5+.5*sin(uG*38.+aT.x*9.+aT.y*4.))*.016*(1.-aT.x)*aT.y*aT.y;
      vB=position; vT=aT; vAo=aW.z; vM=m; skin(p,n); vec4 w4=modelMatrix*vec4(p,1.); vW=w4.xyz; vN=n; gl_Position=projectionMatrix*viewMatrix*w4; }`,
      fragmentShader: `varying vec3 vN,vW,vB; varying vec2 vT; varying float vAo; flat varying float vM; uniform float uVis,uGold,uDis,uFd; uniform vec3 uCoat,uHair,uSk,uSk2,uCap,uK3; uniform sampler2D uTex;
      vec3 soft(vec3 r){ vec3 c=mix(vec3(.17,.065,.02),vec3(.95,.60,.26),smoothstep(-.8,-.05,r.y)); c=mix(c,vec3(.10,.042,.018),.86*smoothstep(-.16,.10,r.y)*(1.-smoothstep(.10,.58,r.y))); return c+vec3(1.45,1.26,.98)*smoothstep(.20,.80,r.y)+uB*.5*smoothstep(.6,1.,abs(r.x))*smoothstep(-.5,.3,r.y); }
      void main(){ if(uFd<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=uFd) discard; int m=int(vM+.5); vec3 n=normalize(vN),v=normalize(cameraPosition-vW),b=vB; float az=abs(b.z), ao=vAo;
        float dn=1.; if(uDis>.001){ dn=(vn(b.xy*15.+b.z*11.)*.6+vn(b.xy*41.-b.z*23.)*.4)*.36+.64*clamp((b.x+1.7)/3.6,0.,1.)-uDis*1.04; if(dn<0.) discard; }
        vec3 al=vec3(.03); float gl=.25,sh=26.,sb=.0;   // al＝色・gl＝つや・sh＝つやの鋭さ・sb＝短い毛のやわらかい光
        if(m==0){ float lg=smoothstep(.80,.40,b.y); al=uCoat*(.80+.36*vn(b.xy*19.+b.z*7.))*(.82+.30*smoothstep(1.02,1.5,b.y)); al=mix(al,uCoat*.13+.004,lg*uK3.x);
          vec2 h=b.xy-vec2(1.375,1.885), q=vec2(dot(h,vec2(.788,-.616)),dot(h,vec2(-.616,-.788)));   // 頭の中の座標
          if(b.x>1.25){ al=mix(al,al*.30+.004,smoothstep(.47,.60,q.x)*max(uK3.x,.4)); float bz=smoothstep(.024,.017,az+.007*vn(q*40.))*step(q.y,.02)*smoothstep(.11,.15,q.x)*smoothstep(.55,.49,q.x); al=mix(al,vec3(.72,.70,.66),bz*uK3.y); }
          float sock=smoothstep(.36,.34,b.y+.02*vn(b.xz*60.))*step(b.x,-.4)*step(0.,b.z); al=mix(al,vec3(.70,.68,.64),sock*uK3.y); gl=.42; sh=46.; sb=.35; }
        else if(m==1){ al=uHair*(.45+1.1*vn(vec2(vT.y*97.,vT.x*2.5)))*(.75+.5*vT.x); gl=.16; sh=12.; n=normalize(n*.75+vec3(0.,.7,0.)); }
        else if(m==2){ al=vec3(.055,.045,.038)*(.7+.5*vn(vec2(b.y*90.,3.))); gl=.3; sh=20.; }
        else if(m==3){ al=vec3(.028,.017,.012); gl=.5; sh=34.; }
        else if(m==5){ al=texture2D(uTex,vec2(vT.x,1.-vT.y)).rgb; al*=al; gl=.12; sh=12.; }
        else if(m==6){ float sl=max(step(.176,az)*step(.34,b.x)*step(b.y,1.925),step(b.y,1.775)*step(.4,b.x)), k=0.;
          if(uK3.z<.5) k=mix(smoothstep(.050,.042,abs(b.x-.165+az*.25))+smoothstep(.012,.006,abs(b.x-.255+az*.25)),smoothstep(.04,.08,abs(fract(b.y*9.)-.5)*2.-.45),sl);
          else if(uK3.z<1.5) k=mix(step(0.,sin(b.x*34.)*sin(az*34.+1.57)),1.,sl); else k=mix(step(.5,fract(az*8.5+.25)),step(.5,fract(b.y*8.)),sl);
          al=mix(uSk,uSk2,clamp(k,0.,1.)); gl=.42; sh=24.; sb=.25; }
        else if(m==7){ al=vec3(.70,.69,.66); gl=.10; sh=12.; } else if(m==8){ al=vec3(.92,.56,.38); gl=.13; sh=16.; ao=max(ao,.72); }
        else if(m==9){ al=uCap; gl=.75; sh=70.; } else if(m==10){ al=vec3(.012,.016,.028); gl=2.2; sh=120.; } else if(m==11){ al=vec3(.006); gl=1.6; sh=150.; }
        vec3 l1=normalize(vec3(.30,.66,-.70)),l2=normalize(vec3(.42,.62,.66)),up=vec3(0.,1.,0.); float nv=max(dot(n,v),0.), f=1.-nv, oc=ao*ao;
        float d1=max(dot(n,l1),0.), d2=max(dot(n,l2)*.8+.2,0.);
        vec3 c=al*(vec3(1.25,1.13,.92)*d1*2.1*ao+vec3(1.,.95,.86)*d2*d2*1.25*mix(.35,1.,oc)+(uA*2.2+vec3(.05,.055,.07))*(.55+.45*n.y)*oc+vec3(.045,.075,.03)*max(-n.y,0.)*oc)*uLit;
        vec3 h1=normalize(l1+v),h2=normalize(l2+v); c+=vec3(1.2,1.08,.88)*(pow(max(dot(n,h1),0.),sh)*1.3+pow(max(dot(n,h2),0.),sh)*.75)*gl*mix(.3,1.,oc)*uLit; c+=mix(al,vec3(.5,.42,.32),.25)*sb*pow(f,2.4)*1.4*uLit*ao;
        if(m==8) c+=al*vec3(.30,.22,.17)*(.55+.45*f)*uLit;   // 肌：光がまわりこむ（かげでも灰色にしずまない）
        if(m==4){ c=met(goldOf(n,v))*uLit; } if(m==10){ vec3 r=reflect(-v,n); c+=(uB*.5+vec3(.3))*smoothstep(.1,.5,r.y)*.5; }
        c+=vec3(1.15,.66,.26)*pow(f,3.2)*(.18+.82*smoothstep(-.35,.6,dot(n,normalize(vec3(-.15,.62,-.77)))))*1.5*uLit*ao*(m==1?.22:1.);   // 金のふち
        float s=(1.9-b.x)/3.6, gk=smoothstep(s*.80,s*.80+.20,uGold);
        if(gk>0.){ vec3 g=soft(reflect(-v,n))*mix(vec3(.80,.475,.155),vec3(1.05,.92,.7),pow(f,4.))*(.10+.62*oc)*(m==1?.7:1.)+vec3(1.2,.62,.17)*(.03+.85*pow(f,3.)); c=mix(c,met(g),gk)+met(vec3(3.6,1.9,.6))*gk*(1.-gk)*1.35; }
        if(uDis>.001) c+=met(vec3(5.,2.5,.75))*exp(-dn*34.);
        c=mix(c,uA*.5+uB*.02*uLit,smoothstep(14.,60.,length(vW-cameraPosition))*.62);   // 遠くは、夜の空気にかすむ
        gl_FragColor=vec4(c*uVis,1.); }` });
    const dustOf = (o) => mat({ ...ADD, uniforms: { ...uHorse, ...plain(o), ...(o.x ? { uVis: o.fd } : {}), uBn: { value: o.rig.u }, uSz: { value: 1 } }, vertexShader: SKIN + `attribute vec4 aS; varying float vA,vC; uniform float uSz,uVis,uGold,uDis; void main(){ vec3 q=position,n=vec3(0.,1.,0.); skin(q,n); vec4 w=modelMatrix*vec4(q,1.);
      float age=fract(uG*1.15+aS.x), tr=step(.42,aS.y); w.x-=tr*age*age*(1.6+3.4*aS.z); w.y+=tr*(age*(.75*aS.w-.18)+.12*sin(uG*9.+aS.x*40.)*age); w.z+=tr*age*(aS.z-.5)*1.1;
      vA=mix((.42+.5*step(.93,aS.w)*(.5+.5*sin(uT*14.+aS.x*80.)))*mix(.08,.30,uGold),pow(1.-age,1.6)*.95*mix(.45,.85,uGold),tr)*uVis*(1.-uDis); vC=aS.z; vec4 m=viewMatrix*w; gl_Position=projectionMatrix*m; gl_PointSize=clamp(uSz*(.45+aS.w*.9)*uPx/-m.z,1.,46.); }`,
      fragmentShader: 'varying float vA,vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(met(mix(vec3(1.5,.80,.24),mix(vec3(1.9,1.6,1.1),uB*1.7,.4),vC*vC))*a*a*vA,1.); }' });
    const sown = [sow(Math.round(NP * Q[q].pt)), sow(Math.round(NP * 0.4 * Q[q].pt))], lin = (r, g, b) => new T.Color(r, g, b);
    const herd = [   // 栗毛に近い鹿毛・青鹿毛・芦毛
      { x: 0, z: 0, off: 0, coat: lin(.235, .085, .028), hair: lin(.018, .012, .010), pts: 1, mark: 1, pat: 0, sk: lin(.6, .02, .04), sk2: lin(.92, .64, .22), cap: lin(.90, .60, .16) },
      { x: -2.9, z: -0.8, off: 0.37, coat: lin(.050, .026, .018), hair: lin(.010, .008, .008), pts: .8, mark: 0, pat: 1, sk: lin(.02, .07, .34), sk2: lin(.80, .80, .80), cap: lin(.04, .12, .55) },
      { x: -1.55, z: -1.8, off: 0.71, coat: lin(.40, .40, .42), hair: lin(.17, .17, .185), pts: .75, mark: 0, pat: 2, sk: lin(.02, .23, .09), sk2: lin(.85, .62, .06), cap: lin(.02, .30, .12) },
    ].map((o, i) => {
      o.fd = { value: 1 }; o.rig = new Rig(o.off); o.mesh = new T.Mesh(horseG, skinOf(o)); o.mesh.frustumCulled = false; o.dm = dustOf(o); o.pts2 = new T.Points(sown[i ? 1 : 0], o.dm); o.pts2.frustumCulled = false;
      o.root = new T.Group(); o.root.position.set(o.x, 0, o.z); o.root.scale.setScalar(i ? 0.985 : 1); o.root.add(o.mesh, o.pts2); bg.add(o.root);
      return o;
    });
    await breathe();
    // けり上げる芝（砂）・横に流れる光の線
    const spray = new T.Points(cloud(Math.round(1500 * Q[q].pt)), mat({ transparent: true, depthWrite: false, uniforms: uHorse, vertexShader: `attribute vec4 aS; varying float vA,vS; uniform float uVis; void main(){ float a=fract(uG*1.7+aS.x), i=floor(aS.y*3.);
      vec3 o=vec3(uHp[int(i)].x,0.,uHp[int(i)].y); vec3 p=o+vec3(.3-1.5*aS.z-a*(4.+5.*aS.w),.02+a*(1.7+2.*aS.z)-a*a*2.6,(fract(aS.x*7.)-.5)*(.5+a*1.5)); p.y=max(p.y,.0);
      vA=(1.-a)*uVis; vS=aS.w; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp((.03+.055*aS.z)*uPx/-m.z*(1.+a),1.,40.); }`,
      fragmentShader: 'varying float vA,vS; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; vec3 c=mix(mix(vec3(.10,.22,.05),vec3(.62,.60,.24),vS),mix(vec3(.42,.28,.15),vec3(1.1,.80,.45),vS),uDirt); gl_FragColor=vec4(c*uLit*uDim,smoothstep(.5,.2,d)*vA*.85); }' }));
    spray.frustumCulled = false; bg.add(spray);
    const lines = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat({ ...ADD, uniforms: { uSp: { value: 0 } }, vertexShader: `varying vec2 vUv; varying float vA; uniform float uSp; void main(){ vUv=uv; float i=float(gl_InstanceID), a=h11(i+1.), b=h11(i+31.), c=h11(i+77.); float x=mod(a*60.-uRun*(1.3+b),60.)-30.; vec3 p=vec3(x+position.x*(3.+7.*b),.25+c*c*5.,mix(-7.,3.2,b)+(c-.5)); p.y+=position.y*(.012+.03*c); vA=uSp*(.25+.75*c); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: 'varying vec2 vUv; varying float vA; void main(){ float a=smoothstep(0.,.5,vUv.x)*smoothstep(1.,.7,vUv.x)*smoothstep(.5,.1,abs(vUv.y-.5)); gl_FragColor=vec4(mix(vec3(1.4,1.,.5),uB*1.4,.4)*a*vA*.6,1.); }' }), 46);
    lines.frustumCulled = false; bg.add(lines);
    await breathe();

    /* 馬の時間と、走った長さ（★★ 2026-12-24 作り直し）
       ・馬は、0 秒からずっと地面に対して SPD（m/秒）で走る。さいごは時間がゆっくりになる（なめらかに 0.3 倍へ）
       ・カメラははじめ、馬をむかえに近づき（近づく速さ NEAR）、T1〜T2 秒で馬とならぶ。relOf＝カメラの場所から見た、馬のおくれ（m・0＝ならんだ）
       ・uRun＝カメラの走った長さ＝馬の走った長さ − relOf。だから、足と地面はいつもずれない */
    const { slow, burst } = AT, SPD = 17, NEAR = 30, T1 = 0.75, T2 = 1.75, SLO = 0.3, STEP = 240, LEN = 8;
    const inSS = (a, b, t) => { const k = clamp((t - a) / (b - a)); return (b - a) * (k * k * k - (k * k * k * k) / 2) + Math.max(0, t - b); };   // ss を足しあわせたもの
    const relOf = (t) => (t >= T2 ? 0 : -NEAR * (T2 - Math.min(t, T1) - (T2 - T1) / 2 - (t > T1 ? t - T1 - inSS(T1, T2, t) : 0)));
    const gOf = (t) => t - (1 - SLO) * inSS(slow, slow + 0.32, t);
    const RUN0 = SPD * 1.25 - relOf(1.25), runT = new Float32Array(STEP * LEN + 1);
    for (let i = 1; i < runT.length; i++) { const t = i / STEP, a = t - burst; runT[i] = runT[i - 1] + (a < 0 ? 0 : mix(SPD * SLO, 1.4, ss(0, 0.6, a)) / STEP); }   // ほどけたあとは、だんだんゆっくり
    const runOf = (t) => (t <= burst ? SPD * gOf(t) - relOf(t) : SPD * gOf(burst) + (t < LEN ? runT[Math.round(t * STEP)] : runT[runT.length - 1] + (t - LEN) * 1.4)) - RUN0;
    /* カメラ [秒, 場所 xyz, 馬の見る所 xyz（先頭の馬から）, 右へふる角度, 上へふる角度（度）]。なめらかな曲線でつなぐ（とちゅうで止まらない） */
    const KEY = [
      [0, 7.6, 1.5, 5.6, 0, 1.3, 0, 15, 6.5], [0.7, 6.5, 1.05, 4.5, 0.1, 1.35, 0, 8, 4], [1.08, 5.6, 0.74, 3.7, 0.3, 1.4, 0, 2.5, 1], [1.36, 5.0, 0.64, 3.7, 0.45, 1.42, 0, 0, 0],
      [2.1, 1.9, 1.1, 6.3, -0.5, 1.3, 0, 0, 0], [2.55, 3.0, 0.95, 5.2, 0.15, 1.42, 0, 0, 0], [3.0, 4.5, 0.72, 3.2, 0.4, 1.62, 0, 0, 0],
    ];
    const KEYP = [   // 縦長の画面：馬のななめ前から、低く近く（せまい横幅に、馬が大きく入るように）
      [0, 5.7, 1.0, 3.2, 0, 1.3, 0, 5, 9], [0.7, 5.7, 0.7, 2.7, 0.1, 1.35, 0, 3, 6], [1.08, 5.7, 0.52, 2.45, 0.15, 1.44, -0.05, 1, 2], [1.36, 5.75, 0.5, 2.7, 0.15, 1.45, -0.1, 0, 0],
      [2.1, 5.1, 0.82, 4.75, 0.25, 1.42, 0, 0, 0], [2.55, 5.4, 0.62, 3.4, 0.25, 1.52, 0, 0, 0], [3.0, 5.1, 0.46, 2.1, 0.35, 1.8, 0, 0, 0],
    ];
    const pA = V(), lA = V(), vT = V(), vU = V(), cA = new Float32Array(9);
    function camAt(t) {
      const K = portrait ? KEYP : KEY, n = K.length; let i = 0; while (i < n - 2 && t >= K[i + 1][0]) i++;
      const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n - 1, i + 2)], h = c[0] - b[0], k = clamp((t - b[0]) / h), k2 = k * k, k3 = k2 * k;
      for (let j = 1; j < 9; j++) {
        const m0 = ((c[j] - a[j]) / (c[0] - a[0])) * h, m1 = i + 2 >= n ? 0 : ((d[j] - b[j]) / (d[0] - b[0])) * h;   // さいごは、息をのむように止まる
        cA[j] = (2 * k3 - 3 * k2 + 1) * b[j] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * c[j] + (k3 - k2) * m1;
      }
      pA.set(cA[1], cA[2], cA[3]);
      const x = relOf(t) + cA[4] - cA[1], y = cA[5] - cA[2], z = cA[6] - cA[3], yaw = Math.atan2(-z, -x) + (cA[7] * Math.PI) / 180, up = Math.atan2(y, Math.hypot(x, z)) + (cA[8] * Math.PI) / 180;
      lA.set(pA.x - Math.cos(yaw) * Math.cos(up) * 10, pA.y + Math.sin(up) * 10, pA.z - Math.sin(yaw) * Math.cos(up) * 10);
    }
    /** ライバルの2頭は、だんだんおくれる（先頭の馬がぬけ出す） */
    const fallOf = (t) => -1.9 * inSS(1.3, 1.9, t);
    const leapOf = (t) => ss(2.45, 2.98, t) + 0.16 * inSS(2.78, 3.1, t);   // 踏みきって跳ぶ形。ほどけているあいだも、少しずつ伸びあがる（ぴたりと止まらない）
    return {
      AT, set(o) { U.uDirt.value = o.dirt ? 1 : 0; U.uCity.value = o.city ? 1 : 0; paintCloth(o.short || o.lines.join(''), o.grade, '#' + U.uA.value.clone().multiplyScalar(0.55).getHexString()); },
      /** ほどける瞬間の、カメラと先頭の馬（粉の場所を文字の世界へ写すため） */
      hero: herd[0], seeds: sown[0], place() { camAt(burst); bc.position.copy(pA); bc.lookAt(lA); bc.updateMatrixWorld(); herd[0].root.position.x = 0; herd[0].root.updateMatrixWorld(true); }, pose(at) { herd[0].rig.pose(gOf(at), leapOf(at)); },
      update(t, after, h) {
        U.uG.value = gOf(t); U.uRun.value = runOf(t);
        // 明かり
        let lit = 0;
        AT.lamps.forEach((a, i) => { const k = t < a ? 0 : t < a + 0.09 ? 0.35 + 0.9 * Math.abs(Math.sin((t - a) * 70)) : 1 + 0.5 * Math.exp(-(t - a - 0.09) * 9); lampOn[i].value = k * (after < 0 ? 1 : mix(1, 0.22, ss(0, 0.5, after))); lit += Math.min(1, k) / 4; });
        U.uLit.value = lit; U.uDim.value = after < 0 ? 1 : mix(1, 0.17, ss(0, 0.5, after));
        // カメラ
        if (after < 0) { camAt(t); } else {
          const k = ss(0.22, 1.1, after); camAt(burst); pA.lerp(vT.set(-1 + after * 0.12, 2.6, 13), k); lA.lerp(vU.set(0, portrait ? 13 : 9.5, -34), k);
        }
        const near = ss(T1, T2, t);   // 馬とならんだぐあい
        const shake = after < 0 ? AT.lamps.reduce((s, a) => s + (t > a ? 0.03 * Math.exp(-(t - a) * 16) : 0), 0.018 * near) : 0.1 * Math.exp(-Math.max(0, h) * 7) * (h > 0 ? 1 : 0);
        bc.position.copy(pA); bc.position.x += Math.sin(t * 61) * shake; bc.position.y += Math.sin(t * 47 + 2) * shake; bc.lookAt(lA);
        for (const l of lamps) { const x = l.userData.x0 - U.uRun.value * 0.8 - 45, w = LAMPW; l.position.x = (((x % w) + w) % w) + 45 - w; l.position.y = portrait ? 25 : 21; l.children[2].quaternion.copy(bc.quaternion); }
        // 馬
        const rel = relOf(t), vis = after < 0.46 ? 1 : 0;
        herd.forEach((o, i) => { o.root.visible = vis > 0; o.root.position.x = o.x + rel + (i ? fallOf(t) : 0); if (i) o.fd.value = 1 - ss(0, 0.42, after); o.rig.pose(gOf(t), i ? 0 : leapOf(t)); o.dm.uniforms.uSz.value = 0.034; U.uHp.value[i].set(o.root.position.x, o.z, vis * (1 - ss(0, 0.25, after))); });
        uHorse.uGold.value = clamp((t - 2.3) / 0.5); uHorse.uDis.value = clamp((after + 0.03) / 0.42);
        uHorse.uVis.value = vis; U.uGlow.value = vis * near * mix(0.25, 1, uHorse.uGold.value); spray.visible = vis > 0;
        lines.material.uniforms.uSp.value = after < 0 ? near * mix(1, 0.35, ss(slow, slow + 0.3, t)) : 0; lines.visible = after < 0 && near > 0;
        return { ca: 0.004 * near, flash: 0 };
      },
    };
  }
}
