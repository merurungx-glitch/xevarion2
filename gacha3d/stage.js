// XEVARION II — ガチャの3D演出「星と音楽の大劇場」（★ 2026-12-22 ご指示で本体のガチャに入れた。もとの試作＝docs/gacha3d/）
// 流れ：幕 → 幕が開いてカメラが舞台へ → 横に流れる楽譜の両はしが寄ってきて輪になる → カードが飛び出して並ぶ → めくる（途中で昇格）
//       → キャラのカードが前へ出てくだける → 登場 → 結果
// 昇格：① 五線譜の輪で（ためてから金に変わることがある）② めくる途中で（3枚で金・アイテムを全部めくってから虹）
//       虹だけは暗転＝灯りが手前から奥へ消える → カードが道をあける → 天の川が窓から流れこむ → はじけて虹の灯りがともる（空にオーロラ・舞台に星の虹が残る）
// ・この部品は絵だけ。ひいた結果は portal/gacha3d.js が「カードの一覧」にして渡す（ここではガチャの中身・保存・画面の言葉にさわらない）
//     {type:'char', name:[…], en, el, elName, tag, max, art} ／ {type:'item', k, name:[…], n, art}
// ・音は、できごとと同時に snd.cue('名前') を呼ぶだけ（鳴らすのは sound.js）。場面の長さは ♩＝120（1拍＝0.5秒・1小節＝2秒）の拍に合わせてある
// ・使い方：const s = await createStage({ snd, q }) → s.mount(箱) → await s.play(カード, { plate, result, area }) → s.unmount() → s.dispose()
// ・カメラは、ひとりでにほんの少しゆれるだけ（マウスや指の位置は追わない＝2026-12-22 ご指定）
// ・めくるまでは、カードの両面とも裏の柄（回るときに中身が先に見えないように＝2026-12-22 ご指摘）
import './three.min.js';

const T = globalThis.THREE;
const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);

/** 属性の色 [色, うすい色] */
export const EL = { flare: ['#ff5b4a', '#ffc3a0'], tide: ['#2e9bff', '#b6e8ff'], terra: ['#25b871', '#d4f7b0'], nova: ['#f0a91c', '#ffeaa8'], void: ['#8e5cff', '#dccbff'] };
/** 育成のアイテムの色（結果の一覧と同じ） */
const ITEM_RGB = { lvup: '214,150,40', skup: '70,140,255', limsh: '236,78,96', gem: '70,190,255' };
/** 1＝キャラなし（青）・2＝キャラ1人（金）・3＝2人以上か完凸（虹） */
const levelOf = (rs) => { const c = rs.filter((r) => r.type === 'char'); return c.length >= 2 || c.some((r) => r.max) ? 3 : c.length ? 2 : 1; };

/* ───────── 音の名前（tools/build_gacha_snd.py の一覧と同じ） ───────── */
const keyOf = (lv) => (lv > 2.5 ? 2 : 0);   // 虹に上がったあとは、曲も1音高くなる
const heroCue = (r, lv) => `hero:el=${r.el}:key=${keyOf(lv)}:max=${+!!(r.max && lv > 2.5)}`;
/** めくる順番と、段階が上がる所（to）を先に決める。up＝五線譜の輪で、もう上がっている段階。
 *  金は3枚めくったところで。虹はアイテムを全部めくってから＝虹のあとに残るのはキャラのカードだけ（虹の光にまぎれて、いつの間にかめくれたように見えないように＝2026-12-22 ご指摘） */
function stepsOf(rs, up) {
  const lv = levelOf(rs), out = []; let cur = up, k = 0;
  const rise = (to) => { if (lv >= to && cur < to) { cur = to; out.push({ to }); } };
  if (rs.length === 1) { rise(2); rise(3); }
  rs.forEach((r, i) => { if (r.type === 'char') return; if (k === 3) rise(2); out.push({ i, k: k++, lv: cur }); });
  rise(2); rise(3);
  return out;
}
/** この回で使う音を、使う順にならべる（裏で先に作っておくため） */
function soundsOf(rs, up) {
  const lv = levelOf(rs), n = rs.length, key = `key=${keyOf(lv)}`, rise = (to) => (to === 3 ? ['dark', 'hit2'] : ['gold', 'hit1']);
  return ['spin', 'open', 'gather', ...(up === 1 ? ['hit0'] : rise(up)), `deal:key=${keyOf(up)}:n=${n}`]
    .concat(stepsOf(rs, up).flatMap((s) => (s.to ? rise(s.to) : [`bed:lv=${s.lv}:key=${keyOf(s.lv)}`, `flip:i=${n === 1 ? 4 : s.k}:key=${keyOf(s.lv)}`])))
    .concat(rs.filter((r) => r.type === 'char').flatMap((r) => ['roll:' + key, 'smash', heroCue(r, lv), 'leave:' + key]), 'end:lv=' + lv);
}

const SKIP = new Error('skip');
const E = {
  lin: (k) => k, sin: (k) => 0.5 - 0.5 * Math.cos(k * Math.PI), out: (k) => 1 - (1 - k) ** 3, in: (k) => k ** 3, io: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2),
  back: (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, expo: (k) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)),
};

/* ───────── 画質（重い端末では、演出の途中でも自動で下げる）。0＝軽い・1＝ふつう・2＝高い。cap＝描く点の数の上限（大きな画面でも重くしない） ───────── */
const Q = [{ dpr: 1, ms: 0, bloom: 0, mir: 0, dust: 0.45, cap: 0.9e6 }, { dpr: 1.5, ms: 2, bloom: 1, mir: 0.4, dust: 0.75, cap: 1.6e6 }, { dpr: 2, ms: 4, bloom: 1, mir: 0.6, dust: 1, cap: 2.6e6 }];
const F = '"Hiragino Maru Gothic ProN","M PLUS Rounded 1c","BIZ UDPGothic",sans-serif';

/**
 * 舞台を用意する（ガチャの画面を開いたあとに、裏で1回）。3Dを描けない端末では、エラーを投げる
 * @param {object} o  snd＝音（sound.js の createSound）・q＝画質 0〜2・base＝この端末の画面のコマ数（30 か 60）・onLost＝3Dが止まったときに呼ぶ
 */
export async function createStage({ snd = null, q = 2, base = 60, onLost = () => {} } = {}) {

  const SND = snd || { prepare() {}, cue() {}, hush() {} };
  const breathe = () => new Promise((r) => setTimeout(r, 0));   // 用意のあいだ、下の画面が固まらないように、ときどき手をはなす

  /* ───────── 時間（タイムライン） ───────── */
  const jobs = new Set();
  let skipping = false;
  function tween(d, fn, ease = E.io, delay = 0, tap = false) {
    const p = new Promise((res, rej) => jobs.add({ t: -delay, d, fn, ease, res, rej, tap }));
    p.catch(() => {});
    return p;
  }
  let clock = 0, due = 0;   // due＝前の wait がおわるはずだった時刻。コマの切れ目のずれをためずに、拍に合わせつづける
  const wait = (d) => { if (skipping) return Promise.reject(SKIP); if (due > clock || clock - due > 0.06) due = clock; due += d; return tween(Math.max(0.001, due - clock), () => {}, E.lin); };
  const tapOr = (d) => tween(d, () => {}, E.lin, 0, true);
  const after = (d, fn) => { tween(0.001, () => {}, E.lin, d).then(fn, () => {}); };   // d 秒たったら1回だけ（とちゅうでスキップしたら、何もしない）
  function runJobs(dt) {
    clock += dt;
    for (const j of [...jobs]) {
      j.t += dt;
      if (j.t < 0) continue;
      const k = clamp(j.t / j.d);
      j.fn(j.ease(k));
      if (k >= 1) { jobs.delete(j); j.res(); }
    }
  }
  function cancelJobs() { const l = [...jobs]; jobs.clear(); l.forEach((j) => j.rej(SKIP)); }
  function onTap() { for (const j of [...jobs]) if (j.tap) { jobs.delete(j); j.res(); } }

  /* ───────── 描く道具 ───────── */
  const cv = document.createElement('canvas'); cv.className = 'g3-cv'; cv.setAttribute('role', 'img');
  const attrs = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true };   // さいごの1つ＝GPUを使えない端末（とても遅い）では、はじめから使わない
  const gl = cv.getContext('webgl2', attrs);
  if (!gl) throw new Error('この端末では3Dを描けません');
  const R3 = new T.WebGLRenderer({ ...attrs, canvas: cv, context: gl });
  R3.toneMapping = T.NoToneMapping;
  R3.autoClear = true;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 220);
  const mirCam = new T.PerspectiveCamera(40, 1, 0.1, 220);
  // みんなで使う値
  const U = {
    uT: { value: 0 }, uLv: { value: 1 }, uPulse: { value: -5 }, uGather: { value: 0 }, uRib: { value: 1 }, uStage: { value: 1 },
    uRun: { value: 0 }, uRing: { value: 0 }, uAmb: { value: 0 },            // 五線譜：流れの先頭の場所・流れと輪の明るさ・カードの後ろの飾りの明るさ
    uEl: { value: new T.Color('#8e5cff') }, uElOn: { value: 0 }, uPx: { value: 1 }, uMirP: { value: 0 },   // uMirP＝1：鏡の中を描いているとき
    uKick: { value: 0 },                                                    // 五線譜の輪の大きさ（−＝ちぢむ・＋＝広がる）
    uDark: { value: 0 },                                                    // 暗転（0＝ふつう・1＝灯りが全部消えた）
    uFlow: { value: 0 }, uHead: { value: V(0, 4, -1) }, uRiv: { value: 0 }, uC: { value: V(0, 3.3, 0) }, uSq: { value: 0 }, uVt: { value: 0 }, uWide: { value: 5 },   // 天の川：進みぐあい・先頭の場所と明るさ・集まる場所・渦のちぢみ・流れはじめてからの秒・横の広がり
    uAur: { value: 0 }, uOrb: { value: 0 }, uArc: { value: V(5, 3.7, 3.5) }, uArcC: { value: new T.Vector2(3, -0.8) },   // 虹のあと：空のオーロラ・舞台にかかる星の虹（大きさ・中心）
  };
  const GL_COMMON = /* glsl */`
  uniform float uT,uLv,uPulse,uGather,uRib,uRun,uRing,uAmb,uStage,uElOn,uPx,uMirP,uKick,uDark,uFlow,uRiv,uSq,uVt,uWide,uAur,uOrb; uniform vec3 uEl,uHead,uC,uArc; uniform vec2 uArcC;
  vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
  vec3 lvCol(float h){
    vec3 b=vec3(.16,.42,1.25), g=vec3(1.5,.86,.24), r=mix(vec3(.9),hue(h)*1.5,.78);
    vec3 c = uLv<2. ? mix(b,g,clamp(uLv-1.,0.,1.)) : mix(g,r,clamp(uLv-2.,0.,1.));
    return mix(c,uEl*1.4,uElOn);
  }
  float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float lamp(float z){ float i=floor(clamp((-5.5-z)/7.,0.,.999)*5.); return 1.-smoothstep(0.,.08,uDark-1.+pow(.7,i)); }   // 客席の灯り：手前から奥へ5つに分けて消える
  `;
  const mat = (o) => new T.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: GL_COMMON + o.vertexShader, fragmentShader: GL_COMMON + o.fragmentShader });
  const ADD = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const V_UV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

  /* 画面ぜんたいの後処理 */
  const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsGeo = new T.BufferGeometry();
  fsGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const fsMesh = new T.Mesh(fsGeo); fsMesh.frustumCulled = false;
  const fsScene = new T.Scene(); fsScene.add(fsMesh);
  const fsMat = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv;' + fragmentShader });
  function pass(m, target) { fsMesh.material = m; R3.setRenderTarget(target); R3.render(fsScene, fsCam); }
  const mBright = fsMat({ tx: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D tx; uniform vec2 px;
   void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2==0?-1.:1., i<2?-1.:1.)*px; vec3 s=min(texture2D(tx,vUv+o).rgb,vec3(6.)); float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(1.02,1.6,l); } gl_FragColor=vec4(c*.25,1.); }`);
  const mBlur = fsMat({ tx: { value: null }, dir: { value: new T.Vector2() } }, `uniform sampler2D tx; uniform vec2 dir;
   void main(){ vec3 c=texture2D(tx,vUv).rgb*.227; c+=(texture2D(tx,vUv+dir*1.385).rgb+texture2D(tx,vUv-dir*1.385).rgb)*.316; c+=(texture2D(tx,vUv+dir*3.231).rgb+texture2D(tx,vUv-dir*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`);
  const mComp = fsMat({ tx: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, bloom: { value: 1 }, flash: { value: 0 }, fcol: { value: new T.Color(1, 1, 1) }, vig: { value: 1 } }, `uniform sampler2D tx,b1,b2,b3; uniform float bloom,flash,vig; uniform vec3 fcol;
   void main(){ vec3 c=texture2D(tx,vUv).rgb;
    if(bloom>0.) c+=(texture2D(b1,vUv).rgb*.40+texture2D(b2,vUv).rgb*.30+texture2D(b3,vUv).rgb*.20)*bloom;
    vec2 q=vUv-.5; c*=1.-vig*dot(q,q)*.85;
    c=c*(1.+flash*2.6)+fcol*fcol*(flash*flash*.75+flash*.03);   // 露出が上がるような光（灰色にかすませない）
    // 0.8 までは絵の色のまま。明るすぎる所だけなめらかにおさえる
    vec3 s=.8+.2*(1.-exp(-(c-.8)/.2)); c=mix(c,s,step(vec3(.8),c));
    c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
    gl_FragColor=vec4(c,1.); }`);

  /* 大きさ */
  let rtMain = null, rtMir = null, rtB = [], box = null;   // box＝いま描いている箱（ガチャの演出の板）。無いあいだは画面の大きさで用意する
  const half = { type: T.HalfFloatType, magFilter: T.LinearFilter, minFilter: T.LinearFilter, depthBuffer: false };
  let W = 1, H = 1, cw = 1, ch = 1, aspect = 1, portrait = false, ht = 0.36, hw = 0.6;   // W・H＝描く点の数／cw・ch＝見た目の大きさ（px）
  function freeTargets() { [rtMain, rtMir, ...rtB].forEach((t) => t && t.dispose()); rtMain = rtMir = null; rtB = []; }
  function resize() {
    const r = box ? box.getBoundingClientRect() : { width: innerWidth, height: innerHeight }, p = Q[q];
    cw = Math.max(1, r.width); ch = Math.max(1, r.height);
    const dpr = Math.min(devicePixelRatio || 1, p.dpr, Math.sqrt(p.cap / (cw * ch)));
    W = Math.max(2, Math.round(cw * dpr)); H = Math.max(2, Math.round(ch * dpr));
    R3.setPixelRatio(1); R3.setSize(W, H, false);
    aspect = cw / ch; portrait = aspect < 1;
    camera.aspect = aspect; camera.fov = portrait ? 56 : 38; camera.updateProjectionMatrix();
    ht = Math.tan((camera.fov * Math.PI) / 360); hw = ht * aspect;
    U.uPx.value = H / (2 * ht);
    freeTargets();
    rtMain = new T.WebGLRenderTarget(W, H, { ...half, depthBuffer: true, samples: p.ms });
    const m = p.mir || 0.1;
    rtMir = new T.WebGLRenderTarget(Math.max(2, Math.round(W * m)), Math.max(2, Math.round(H * m)), { ...half, depthBuffer: true });
    for (const d of [4, 8, 20]) for (let i = 0; i < 2; i++) rtB.push(new T.WebGLRenderTarget(Math.max(2, W / d | 0), Math.max(2, H / d | 0), half));
    floor.material.uniforms.tMir.value = rtMir.texture; floor.material.uniforms.uMir.value = p.mir ? 1 : 0;
    dust.geometry.setDrawRange(0, Math.round(DUST * p.dust)); river.geometry.setDrawRange(0, Math.round(RIVER * p.dust));
  }
  /** 幅 w・高さ h が画面に入る距離 */
  const fit = (w, h) => Math.max(w / 2 / hw, h / 2 / ht);

  /* ───────── 絵（canvas で描くテクスチャ） ───────── */
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  function tex(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  const imgs = {};
  /** 絵を読む（読めない・5秒たっても来ないときは null＝絵なしで続ける） */
  const loadImg = (p) => (imgs[p] ||= new Promise((res) => { const i = new Image(), to = setTimeout(() => { delete imgs[p]; res(null); }, 5000); i.decoding = 'async'; i.onload = () => { clearTimeout(to); const ok = () => res(i); if (i.decode) i.decode().then(ok, ok); else ok(); }; i.onerror = () => { clearTimeout(to); delete imgs[p]; console.warn('絵が読めません', p); res(null); }; i.src = p; }));
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function star4(g, x, y, r, w = 0.16) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? r * w : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); g.fill(); }

  /** カードの裏（青・金・虹）。登場の額の裏は縦長で描く */
  function backCanvas(lv, mark, cw = 384, ch = 512) {
    return canvas(cw, ch, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w, h);
      const stops = [['#27307f', '#171a55', '#0b0c30'], ['#8a5a16', '#5a3408', '#2b1503'], ['#e0588e', '#6a4ed8', '#1799b8']][lv - 1];
      stops.forEach((c, i) => bg.addColorStop(i / 2, c)); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const line = ['#a9c4ff', '#ffe3a1', '#ffffff'][lv - 1];
      g.save(); g.translate(w / 2, h / 2); g.strokeStyle = line;
      g.globalAlpha = 0.16; g.lineWidth = 1.5;
      for (let i = 0; i < 48; i++) { g.rotate(TAU / 48); g.beginPath(); g.moveTo(0, 118); g.lineTo(0, i % 2 ? 330 : 250); g.stroke(); }
      g.globalAlpha = 0.55; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0, 0, 124 + i * 7, 0, TAU); g.stroke(); }   // 五線の輪
      g.fillStyle = line; g.globalAlpha = 0.95;
      for (let i = 0; i < 8; i++) { g.save(); g.rotate((i * TAU) / 8); star4(g, 0, -138, i % 2 ? 13 : 24); g.restore(); }
      g.restore();
      g.strokeStyle = line; g.globalAlpha = 0.9; g.lineWidth = 3; rr(g, 20, 20, w - 40, h - 40, 24); g.stroke();
      g.globalAlpha = 0.45; g.lineWidth = 1.5; rr(g, 29, 29, w - 58, h - 58, 18); g.stroke();
      g.globalAlpha = 0.95; g.fillStyle = line;
      for (const [x, y] of [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]]) star4(g, x, y, 17);
      if (mark) { g.globalAlpha = 1; g.drawImage(mark, w / 2 - 88, h / 2 - 88, 176, 176); }
    });
  }
  /** カードの表。スマホでは横 100px ほどに見えるので、字は大きめに描く（はみ出すときは小さくする） */
  async function frontTex(r) {
    const char = r.type === 'char', [im, badge] = await Promise.all([loadImg(r.art), char ? loadImg(`assets/ui/el-${r.el}.webp`) : null]);
    return tex(canvas(384, 512, (g, w, h) => {
      const say = (s, x, y, size, max = w - 44) => { g.font = `900 ${size}px ${F}`; const m = g.measureText(s).width; if (m > max) g.font = `900 ${Math.floor((size * max) / m)}px ${F}`; g.fillText(s, x, y); };
      g.textAlign = 'center';
      if (char) {
        g.fillStyle = '#1a1c4c'; g.fillRect(0, 0, w, h);
        if (im) { const s = w / im.width; g.drawImage(im, 0, -im.height * s * 0.03, w, im.height * s); }
        const gr = g.createLinearGradient(0, h * 0.56, 0, h); gr.addColorStop(0, 'rgba(8,8,34,0)'); gr.addColorStop(0.72, 'rgba(8,8,34,.88)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff'; if (r.name[1]) { say(r.name[0], w / 2, h - 86, 58); say(r.name[1], w / 2, h - 38, 40); } else say(r.name[0], w / 2, h - 50, 66);
        // 左上＝NEW・1凸・完凸など／右上＝属性
        g.font = `900 38px ${F}`; const tw = Math.min(250, g.measureText(r.tag).width + 40);
        if (r.max) { const rb = g.createLinearGradient(22, 0, 22 + tw, 0); ['#ff9ec0', '#ffe08a', '#9af3ff', '#c3a8ff'].forEach((c, i) => rb.addColorStop(i / 3, c)); g.fillStyle = rb; }
        rr(g, 22, 22, tw, 58, 29); g.fill(); g.fillStyle = '#2a2350'; say(r.tag, 22 + tw / 2, 65, 38, tw - 24);
        if (badge) g.drawImage(badge, w - 100, 20, 80, 80);
        g.strokeStyle = (EL[r.el] || EL.void)[0]; g.lineWidth = 12; rr(g, 6, 6, w - 12, h - 12, 32); g.stroke();
      } else {
        const rgb = ITEM_RGB[r.k] || ITEM_RGB.gem, bg = g.createRadialGradient(w / 2, h * 0.36, 20, w / 2, h * 0.44, 340);
        bg.addColorStop(0, '#3f54bd'); bg.addColorStop(0.55, '#1f2976'); bg.addColorStop(1, '#0e1240'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
        const tint = g.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h * 0.35, 250); tint.addColorStop(0, `rgba(${rgb},.78)`); tint.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = tint; g.fillRect(0, 0, w, h);
        if (im) { const s = im.width < 200 ? 200 : 244; g.drawImage(im, (w - s) / 2, 178 - s / 2, s, (s * im.height) / im.width); }
        g.fillStyle = '#fff'; if (r.name[1]) { say(r.name[0], w / 2, 352, 42); say(r.name[1], w / 2, 399, 42); } else say(r.name[0], w / 2, 380, 50);
        g.fillStyle = '#ffe9a8'; say('×' + r.n, w / 2, 474, 64);
        g.strokeStyle = `rgba(${rgb},.95)`; g.lineWidth = 6; rr(g, 15, 15, w - 30, h - 30, 26); g.stroke();
      }
    }));
  }
  /** 楽譜の記号（白・横に6つ）。0〜3＝音符（4分・8分・つながった8分・付点4分）で、1つめのたまの中心が (52, 98)／4＝ト音記号と♯2つ・5＝小節線で、まん中が第3線・1マスが五線のすきま8つ分 */
  const GLYPH = 6;
  const noteTex = tex(canvas(GLYPH * 192, 192, (g) => {
    g.scale(1.5, 1.5); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
    const head = (x, y) => { g.save(); g.translate(x, y); g.rotate(-0.38); g.scale(1, 0.72); g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); g.restore(); };
    const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    head(52, 98); line(7, [66, 92], [66, 24]);
    head(180, 98); g.beginPath(); g.moveTo(194, 92); g.lineTo(194, 22); g.quadraticCurveTo(200, 46, 218, 60); g.stroke();
    head(290, 100); head(346, 90); line(7, [304, 94], [304, 34]); line(7, [360, 84], [360, 24]); line(15, [305, 38], [359, 28]);
    head(436, 98); line(7, [450, 92], [450, 24]); g.beginPath(); g.arc(470, 92, 6, 0, TAU); g.fill();
    // ト音記号：[横, 高さ, 太さ] の点をなめらかにつなぎ、丸いペンでなぞる（高さは第2線＝ソの線が0）
    const X = (x) => 576 + (x - 3.3) * 16, Y = (y) => 64 - (y - 1) * 16;
    const C = [[1.42, -0.52, 0.1], [1, -0.2, 0.16], [0.98, 0.42, 0.2], [1.45, 0.88, 0.24], [2.1, 0.66, 0.32], [2.42, 0, 0.36], [2.14, -0.68, 0.32], [1.42, -0.99, 0.26], [0.62, -0.72, 0.34], [0.18, 0.1, 0.42], [0.4, 1, 0.42], [1.02, 1.86, 0.36], [1.62, 2.62, 0.28], [1.84, 3.42, 0.2], [1.62, 4.14, 0.14], [1.24, 3.92, 0.26], [1.02, 3.1, 0.34], [1.1, 2.1, 0.24], [1.36, 0.5, 0.17], [1.64, -1.1, 0.17], [1.7, -1.86, 0.18], [1.4, -2.44, 0.2], [0.94, -2.46, 0.24]];
    for (let i = 0; i < C.length - 1; i++) for (let k = 0; k < 40; k++) {
      const p = [C[Math.max(0, i - 1)], C[i], C[i + 1], C[Math.min(C.length - 1, i + 2)]], t = k / 40;
      const [x, y, w] = [0, 1, 2].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t ** 3));
      g.beginPath(); g.arc(X(x), Y(y), w * 8, 0, TAU); g.fill();
    }
    g.beginPath(); g.arc(X(0.86), Y(-2.12), 5.4, 0, TAU); g.fill();
    for (const [x, y] of [[3.75, 3], [4.85, 1.5]]) { for (const d of [-0.22, 0.22]) line(2.4, [X(x + d), Y(y - 1.3 + d * 0.5)], [X(x + d), Y(y + 1.3 + d * 0.5)]); for (const d of [-0.5, 0.5]) line(5, [X(x - 0.42), Y(y + d - 0.12)], [X(x + 0.42), Y(y + d + 0.12)]); }   // ♯（ファとド）
    g.lineCap = 'butt'; line(2.6, [704, 32], [704, 96]);
  }));
  await breathe();

  /* ───────── 世界 ───────── */
  // 環境の光（金の映りこみ用）
  {
    const es = new T.Scene(); es.background = new T.Color(0.02, 0.025, 0.09);
    const box = (c, k, p, s) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(...p); es.add(m); };
    box('#ffdca0', 9, [0, 9, 2], [8, 0.4, 5]); box('#7fa0ff', 5, [-9, 3, 0], [0.4, 6, 7]); box('#c08bff', 5, [9, 3, 0], [0.4, 6, 7]); box('#fff2d8', 6, [0, 2, 10], [5, 2, 0.4]); box('#3a50c0', 1.4, [0, -7, 0], [18, 0.4, 18]);
    const pm = new T.PMREMGenerator(R3); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
  }
  const gold = new T.MeshStandardMaterial({ color: '#f1bd62', metalness: 1, roughness: 0.27, envMapIntensity: 1.15 });
  const goldDim = new T.MeshStandardMaterial({ color: '#b98842', metalness: 1, roughness: 0.42, envMapIntensity: 0.62 });
  const marble = new T.MeshStandardMaterial({ color: '#23266a', metalness: 0.15, roughness: 0.46, envMapIntensity: 0.5 });
  const marbleDeep = new T.MeshStandardMaterial({ color: '#15174a', metalness: 0.1, roughness: 0.55, envMapIntensity: 0.55 });
  const goldArch = gold.clone(), goldSky = gold.clone(); goldSky.emissive.set('#ffb545'); goldSky.emissiveIntensity = 0;   // 窓のふち（暗転でも星明かりで見える）・天球儀（暗転で光る）
  const ENV = [[gold, 0.95], [goldDim, 0.95], [marble, 0.94], [marbleDeep, 0.96], [goldArch, 0.72]].map(([m, d]) => [m, m.envMapIntensity, d]);   // 暗転でどれだけ暗くするか
  const theatre = new T.Group(); scene.add(theatre);

  // 空：天の川は1回だけ描いて絵にする（毎コマ計算しない）
  const NOISE = /* glsl */`
     float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
     float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
     float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }`;
  // 天の川の帯（よこ長・左右がつながる）。窓のむこうの空と、舞台へ流れこむ川の両方に使う
  const milk = new T.WebGLRenderTarget(2048, 512, { ...half, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 });
  milk.texture.wrapS = T.RepeatWrapping;
  pass(fsMat({}, NOISE + /* glsl */`
     float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
     vec3 stars(float s,float th,float rad,float seed,float dens){ vec2 g=vec2(vUv.x*8.*s,(vUv.y-.5)*2.*s), id=floor(g); id.x=mod(id.x,8.*s); float r=h2(id+seed);
      vec2 o=vec2(h2(id+seed+3.1),h2(id+seed+7.7))*.6+.2; float d=length(fract(g)-o); float k=step(1.-th*dens,r); return mix(vec3(.72,.86,1.35),vec3(1.35,1.,.72),h2(id+seed+11.3))*k*exp(-d*d/(rad*rad))*(.35+2.2*pow(h2(id+seed+5.),6.)); }
     void main(){ float a=vUv.x*6.28318, y=(vUv.y-.5)*2.; vec3 d=vec3(cos(a)*1.273,sin(a)*1.273,y);
      float w=fb(d*1.1+3.), w2=fb(d*2.3+11.), f=fb(d*2.9+w*1.6+20.), fi=fb(d*7.5+30.);
      float b=y+(w-.5)*.75, band=exp(-b*b*6.5), core=exp(-b*b*30.);
      float rd=abs(fb(d*2.2+vec3(7.,1.,3.)+w2*.9)-.5)*2., rd2=abs(fb(d*5.+vec3(2.,9.,4.)+f)-.5)*2.;
      float dust=(smoothstep(.20,.02,rd)*.85+smoothstep(.16,.0,rd2)*.55)*exp(-(b+.05)*(b+.05)*16.);          // 暗いちりのすじ
      vec3 c=vec3(.010,.022,.105)*band*(.4+1.4*f);
      c+=mix(vec3(.05,.13,.70),vec3(.62,.12,.58),smoothstep(.40,.62,w2))*band*pow(f,2.4)*2.3;                 // 青〜紫のもや
      c+=mix(vec3(1.25,.74,.52),vec3(.62,.82,1.45),smoothstep(.40,.60,w2*.5+f*.5))*core*pow(f,1.9)*(.35+1.5*fi*fi)*3.1;   // まん中の明るい星の雲
      c+=vec3(1.3,.25,.55)*pow(smoothstep(.56,.80,fb(d*3.7+50.)),2.)*band*1.1;                                // 赤い星雲
      c*=1.-min(dust,1.)*.90;
      float dn=.10+band*.9; c+=stars(22.,.10,.13,1.,dn)*1.6+stars(40.,.22,.17,40.,dn)*.8+stars(64.,.42,.24,90.,dn)*.42;
      gl_FragColor=vec4(c,1.); }`), milk);
  {
    const rt = new T.WebGLRenderTarget(1024, 512, half); rt.texture.wrapS = T.RepeatWrapping;
    const d0 = V(0, 0.42, -0.9).normalize(), n = d0.clone().cross(V(0.75, 1, 0)).normalize();
    pass(fsMat({ n: { value: n } }, 'uniform vec3 n;' + NOISE + /* glsl */`
     void main(){ float th=vUv.x*6.28318, ph=(vUv.y-.5)*3.14159; vec3 d=vec3(cos(ph)*sin(th),sin(ph),cos(ph)*cos(th));
      float y=clamp(d.y,0.,1.); vec3 c=mix(vec3(.085,.045,.20),vec3(.012,.016,.075),pow(y,.55));
      c=c*.34+vec3(.075,.022,.12)*exp(-y*7.);
      float w=fb(d*3.+5.), b=dot(d,n)+(w-.5)*.30; float band=exp(-b*b*16.), core=exp(-b*b*70.);
      float f=fb(d*6.+w*2.), dk=smoothstep(.42,.70,fb(d*8.+20.));
      c+=band*(mix(vec3(.03,.08,.42),vec3(.30,.05,.34),smoothstep(.38,.62,w))*pow(f,2.6)*.95); c+=core*vec3(.74,.60,.86)*pow(f,4.)*1.7; c*=1.-dk*core*.88;
      gl_FragColor=vec4(c*vec3(.50,.52,.50),1.); }`), rt);
    R3.setRenderTarget(null);
    const sky = new T.Mesh(new T.SphereGeometry(100, 48, 24), mat({ side: T.BackSide, depthWrite: false, uniforms: { tx: { value: rt.texture } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D tx; varying vec3 d; void main(){ vec3 n=normalize(d); vec2 u=vec2(atan(n.x,n.z)/6.28318,asin(clamp(n.y,-1.,1.))/3.14159+.5); vec3 c=textureLod(tx,u,0.).rgb*(.9+.25*uStage)*mix(vec3(1.),vec3(.30,.42,.80),uDark)+lvCol(.6)*.035*exp(-max(n.y,0.)*6.)*(1.-uDark);'
        + ' if(uAur>0.){ float x=atan(n.x,-n.z), w1=sin(x*4.+uT*.22+sin(x*9.-uT*.31)*.8), h0=.13+.06*w1, e=n.y-h0; float cur=.35+.65*pow(.5+.5*sin(x*30.+w1*4.+uT*.6),2.); c+=hue(.40+e*1.5+x*.16+uT*.015)*cur*smoothstep(-.05,.02,e)*exp(-max(e,0.)*5.)*uAur*.42; }'   // オーロラ
        + ' gl_FragColor=vec4(c,1.); }' }));
    sky.renderOrder = -10; scene.add(sky);
    // 窓のむこうの天の川。灯りがついているあいだは うっすら、消えると はっきり見える。川が流れこむと、帯は窓のまん中へ吸いこまれる
    const m = new T.Mesh(new T.PlaneGeometry(76, 19), mat({ ...ADD, uniforms: { tx: { value: milk.texture } },
      vertexShader: 'varying vec2 vUv; varying float y; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform sampler2D tx; varying vec2 vUv; varying float y; void main(){ float dr=smoothstep(.02,.62,uFlow), s=(vUv.x-.5)*2.; float s2=s*(1.+dr*5.), v=(vUv.y-.5)*(1.+dr*1.6); if(abs(v)>.5) discard; vec3 c=texture2D(tx,vec2(.5+s2*.5*.98+uT*.0012,v+.5),uMirP*2.6).rgb; c=mix(c,c*c*1.5,.35*uDark); gl_FragColor=vec4(c*mix(.34,1.45,uDark)*(1.-dr*.55)*smoothstep(1.,.72,abs(s2))*smoothstep(-.5,2.5,y),1.); }' }));
    m.position.set(0, 13.5, -60); m.rotation.z = 2.12; m.renderOrder = -9.5; scene.add(m);
  }
  // 星（またたく）
  {
    const N = 2100, p = new Float32Array(N * 3), a = new Float32Array(N * 2);   // うしろの700個は、アーチの窓から見える所に
    for (let i = 0; i < N; i++) { const w = i >= 1400, y = w ? rnd(0, 0.42) : Math.random() ** 1.2, th = w ? Math.PI + rnd(-0.42, 0.42) : rnd(0, TAU), r = Math.sqrt(1 - y * y); p.set([Math.sin(th) * r * 95, y * 95 + 1, Math.cos(th) * r * 95], i * 3); a.set([Math.random() ** 5, Math.random()], i * 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 2));
    const m = new T.Points(g, mat({ ...ADD, vertexShader: 'attribute vec2 a; varying float vA; varying vec3 vC; void main(){ vA=(.55+a.x*3.)*(.65+.35*sin(uT*(1.+a.y*3.)+a.y*60.))*mix(1.,.05-.05*uDark,uMirP)*(1.+uDark*1.4); vC=mix(vec3(.75,.85,1.3),vec3(1.3,1.,.8),a.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*.0016*(1.4+a.x*3.4)*mix(1.,.74,uDark); }',
      fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*vA*smoothstep(1.,.1,d),1.); }' }));
    m.frustumCulled = false; m.renderOrder = -9; scene.add(m);
  }
  await breathe();
  // 床（鏡）
  const floor = new T.Mesh(new T.CircleGeometry(70, 96), mat({
    uniforms: { tMir: { value: null }, uMir: { value: 1 }, uTM: { value: new T.Matrix4() }, uFoot: { value: 0 } },
    vertexShader: 'uniform mat4 uTM; varying vec3 w; varying vec4 m; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; m=uTM*p; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */`uniform sampler2D tMir; uniform float uMir,uFoot; varying vec3 w; varying vec4 m;
    float ln(float d,float t){ float f=fwidth(d); return 1.-smoothstep(t,t+f*1.4,abs(d)); }
    void main(){ float r=length(w.xz), a=atan(w.x,w.z); vec3 vd=normalize(cameraPosition-w); float fr=pow(1.-clamp(vd.y,0.,1.),3.);
     vec3 base=mix(vec3(.018,.022,.085),vec3(.008,.010,.045),smoothstep(2.,9.,r));
     float g=0.;
     for(int i=0;i<5;i++) g+=ln(r-4.35-float(i)*.16,.008)*.75;                  // 五線の輪
     g+=ln(r-3.2,.022)+ln(r-3.05,.007)+ln(r-6.6,.03)+ln(r-6.85,.009);
     float s8=abs(mod(a+3.14159/8.,3.14159/4.)-3.14159/8.); float st=r*cos(s8)*.55+r*sin(s8)*1.9; g+=ln(st-2.45,.018)*step(r,3.05);
     float tk=abs(fract(a/6.28318*72.)-.5); g+=(1.-smoothstep(.06,.1,tk))*step(6.62,r)*step(r,6.83)*.8;
     g=min(g,1.)*smoothstep(26.,8.,length(cameraPosition-w)*.8);
     vec2 u=m.xy/m.w; vec2 rip=vec2(sin(w.x*3.+uT*.6)+sin(w.z*4.1-uT*.5),0.)*.0010*smoothstep(6.,14.,r);
     vec3 ref=vec3(.05,.045,.16)*(.4+fr)*(1.-.72*uDark);
     if(uMir>0.){ float bl=.0016+.0022*smoothstep(3.,12.,r); ref=vec3(0.); for(int i=-2;i<=2;i++) ref+=texture2D(tMir,u+rip+vec2(.4*float(i),float(i)*1.6)*bl).rgb; ref=min(ref/5.,vec3(3.)); }
     vec3 c=base+ref*mix(.30,.92,fr)*mix(vec3(.72,.78,1.),vec3(1.),fr);
     vec3 gc=vec3(1.,.70,.32); c=mix(c,(gc*.36+lvCol(a/6.28318+uT*.05)*.32)*(1.-.93*uDark)+ref*gc*.9,g*.85);
     c+=lvCol(a/6.28318)*.16*exp(-r*r*.045)*uStage*(1.-uDark);
     vec3 hd=w-uHead; c+=vec3(.30,.42,1.)*uRiv*(.55+g*1.6)/(1.+dot(hd,hd)*.22);     // 天の川の先頭が床を照らす
     float p=r-uPulse; c+=lvCol(a/6.28318+.1)*(exp(-p*p*3.)*1.1+smoothstep(0.,-4.,p)*smoothstep(-5.,0.,p)*.18)*step(0.,uPulse)*smoothstep(26.,8.,uPulse);
     c+=uEl*uFoot*1.1*exp(-dot(w.xz-vec2(0.,1.),(w.xz-vec2(0.,1.))*vec2(.5,2.2)));
     c=mix(c,(vec3(.075,.040,.17)+lvCol(.6)*.03)*(1.-.8*uDark),smoothstep(20.,64.,r)*(1.-.75*uDark));
     gl_FragColor=vec4(c,1.); }`,
  }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);

  // 客席のバルコニーと柱（左右）
  {
    const deg = Math.PI / 180;
    const add = (g, m) => { const o = new T.Mesh(g, m); theatre.add(o); return o; };
    // 手すりの下からの暖かい灯り
    const warm = mat({ ...ADD, side: T.DoubleSide, vertexShader: 'varying vec2 vUv; varying float z; void main(){ vUv=uv; z=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; varying float z; void main(){ float a=fract(vUv.x*19.)-.5; float p=exp(-a*a*22.); gl_FragColor=vec4(vec3(1.,.40,.10)*(p*exp(-vUv.y*2.4)*.80+.05*(1.-vUv.y))*lamp(z),1.); }' });
    const arc = (pts, p0, len, m) => add(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 48, p0 * deg, len * deg), m);
    for (const s of [0, 1]) {
      const p0 = s ? 202 : 40, len = 118;
      for (let k = 0; k < 3; k++) {
        const r = 13 + k * 1.3, y = 2.3 + k * 3.1;
        const m = arc([[r + 4, y - 0.35], [r + 0.25, y - 0.35], [r, y - 0.1], [r - 0.18, y + 0.35], [r - 0.05, y + 0.8], [r + 0.1, y + 0.95]], p0, len, marble); m.material.side = T.DoubleSide;
        arc([[r - 0.06, y + 0.9], [r - 0.14, y + 0.97], [r - 0.06, y + 1.06], [r + 0.12, y + 1.06]], p0, len, gold);
        arc([[r + 0.2, y - 0.38], [r - 0.05, y - 0.22], [r - 0.03, y - 0.1]], p0, len, goldDim);
        const w = arc([[r - 0.02, y - 0.08], [r - 0.2, y + 0.35], [r - 0.07, y + 0.88]], p0, len, warm); w.renderOrder = 2;
      }
      arc([[17, 11.6], [12.6, 11.6], [12.4, 11.9], [12.4, 12.5], [12.1, 12.8], [17, 12.8]], p0, len, marble);
      arc([[12.42, 11.75], [12.28, 11.85], [12.42, 11.98]], p0, len, gold); arc([[12.14, 12.7], [11.98, 12.82], [12.14, 12.95]], p0, len, gold);
      arc([[22, 0], [18, 0], [18, 12]], p0, len, marble);
    }
    const prof = [[0.62, 0], [0.62, 0.35], [0.48, 0.5], [0.4, 0.75], [0.36, 6], [0.33, 10.7], [0.5, 11], [0.6, 11.35], [0.6, 11.7]].map(([x, y]) => new T.Vector2(x, y));
    const angs = []; for (const b of [48, 70, 92, 114, 136, 157]) angs.push(b, 360 - b);
    const inst = (g, m) => { const o = new T.InstancedMesh(g, m, angs.length), M = new T.Matrix4(); angs.forEach((a, i) => o.setMatrixAt(i, M.makeTranslation(Math.sin(a * deg) * 12.55, 0, Math.cos(a * deg) * 12.55))); o.frustumCulled = false; theatre.add(o); };
    inst(new T.LatheGeometry(prof, 20), marble);
    for (const [y, r] of [[0.42, 0.56], [0.78, 0.43], [10.9, 0.45], [11.4, 0.63]]) { const g = new T.TorusGeometry(r, 0.055, 8, 28); g.rotateX(Math.PI / 2); g.translate(0, y, 0); inst(g, gold); }
    // 客席の光（段階の色で光る・ゆれる）と、手すりのあかり
    const P = [], A = [];
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 46; i++) { const a = rnd(44, 157) * deg, r = 13.5 + k * 1.3 + rnd(0, 2.2); P.push(s * Math.sin(a) * r, 2.3 + k * 3.1 + 1.25 + (r - 13 - k * 1.3) * 0.18 + rnd(0, 0.25), Math.cos(a) * r); A.push(Math.random(), 0); }
      for (let i = 0; i < 20; i++) { const a = (42 + i * 6.05) * deg, r = 12.8 + k * 1.3; P.push(s * Math.sin(a) * r, 2.3 + k * 3.1 + 0.28, Math.cos(a) * r); A.push(Math.random(), 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 2));
    const pts = new T.Points(g, mat({ ...ADD, vertexShader: 'attribute vec2 a; varying vec3 c; void main(){ vec3 p=position; float s=1.-a.y; p.x+=s*.16*sin(uT*3.+a.x*1.2); p.y+=s*.08*abs(cos(uT*3.+a.x*1.2)); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*mix(.16,.42,a.y)/-m.z; c=mix(lvCol(a.x+uT*.08)*(.55+.45*sin(uT*2.+a.x*9.))*.75,vec3(1.5,.74,.26),a.y)*lamp(position.z); }',
      fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*(exp(-d*d*5.)+exp(-d*d*40.)*1.4)*smoothstep(1.,.7,d),1.); }' }));
    pts.frustumCulled = false; theatre.add(pts);
  }
  const hemi = new T.HemisphereLight('#8ea0ff', '#2a1a50', 0.75); scene.add(hemi);
  const sun = new T.DirectionalLight('#ffe2b4', 1.1); sun.position.set(3, 9, 8); scene.add(sun);
  const heart = new T.PointLight('#6f9bff', 60, 26, 1.6); heart.position.set(0, 4, -1); scene.add(heart);

  // 奥の大きなアーチの窓（上のかざりは五線の弧）
  {
    const Z = -11.9, R = 4.0, Y = 5.6, w = 6.4;
    const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(-R, 0); s.lineTo(-R, Y); s.absarc(0, Y, R, Math.PI, 0, true); s.lineTo(R, 0); s.lineTo(w, 0); s.lineTo(w, 12.8); s.lineTo(-w, 12.8); s.closePath();
    const wall = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false, curveSegments: 48 }), marbleDeep); wall.position.z = Z - 0.7; theatre.add(wall);
    const put = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); theatre.add(o); return o; };
    for (const [r, t, m] of [[R + 0.02, 0.11, goldArch], [R + 0.32, 0.05, goldArch], [R + 0.78, 0.09, goldDim]]) {
      put(new T.TorusGeometry(r, t, 10, 72, Math.PI), m, 0, Y, Z + 0.04);
      for (const q of [-1, 1]) put(new T.CylinderGeometry(t, t, Y, 10), m, q * r, Y / 2, Z + 0.04);
    }
    for (const [y, h, d, m] of [[11.7, 0.1, 0.35, gold], [12.3, 1.1, 0.3, marble], [12.85, 0.12, 0.5, gold], [0.35, 0.7, 0.25, marble], [0.74, 0.07, 0.32, gold]]) for (const q of y < 2 ? [-1, 1] : [0]) put(new T.BoxGeometry(y < 2 ? 1.5 : 12.8, h, d), m, q * 5.6, y, Z + 0.05);
    for (let i = 0; i < 5; i++) put(new T.TorusGeometry(R - 0.35 - i * 0.17, 0.016, 6, 72, Math.PI), goldArch, 0, Y, Z);
    put(new T.CylinderGeometry(0.03, 0.03, R * 2, 8), goldArch, 0, Y, Z).rotation.z = Math.PI / 2;
    const st = new T.Shape(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, q = i % 2 ? 0.26 : i % 4 ? 0.62 : 0.95; st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } st.closePath();
    put(new T.ExtrudeGeometry(st, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.06, bevelSegments: 2 }), goldArch, 0, Y + R + 0.35, Z + 0.1);
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.ExtrudeGeometry(st, { depth: 0.04, bevelEnabled: false }), goldDim); m.scale.setScalar(0.34); m.position.set(q * 5.55, 3 + i * 3.1, Z + 0.02); theatre.add(m); }
  }
  // 奥の天球儀（窓のむこう）
  const orrery = new T.Group(); orrery.position.set(0, 6.1, -18); theatre.add(orrery);
  const rings = [], balls = [];
  {
    [[4.3, 0.1], [3.7, 0.055], [3.1, 0.075], [2.45, 0.045]].forEach(([r, w], i) => {
      const h = new T.Group(); h.add(new T.Mesh(new T.TorusGeometry(r, w, 10, 120), goldSky));
      if (i % 2 === 0) { const n = 48, b = new T.InstancedMesh(new T.BoxGeometry(0.05, i ? 0.22 : 0.34, 0.05), goldSky, n), M = new T.Matrix4(); for (let k = 0; k < n; k++) { M.makeRotationZ((k * TAU) / n).multiply(new T.Matrix4().makeTranslation(0, r - 0.25, 0)); b.setMatrixAt(k, M); } h.add(b); }
      const ball = new T.Mesh(new T.SphereGeometry(0.14 + i * 0.04, 20, 14), new T.MeshBasicMaterial({ color: new T.Color(['#ffd98a', '#9fc4ff', '#e5a8ff', '#fff3d6'][i]).multiplyScalar(2) })); ball.position.x = r; h.add(ball); balls.push([ball.material.color, ball.material.color.clone()]);
      orrery.add(h); rings.push(h);
    });
  }
  const glowPlane = (s, frag, o = {}) => new T.Mesh(new T.PlaneGeometry(s, s), mat({ ...ADD, ...o, vertexShader: V_UV, fragmentShader: frag }));
  { const g = glowPlane(26, 'varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*2.; float d=length(p), a=atan(p.y,p.x); float ray=.5+.5*sin(a*12.+uT*.2)*sin(a*7.-uT*.13); vec3 c=lvCol(a/6.283+uT*.03); gl_FragColor=vec4((c*(exp(-d*d*14.)*.07+exp(-d*5.)*ray*.11)+vec3(1.,.85,.6)*(exp(-d*d*1300.)*1.2+exp(-d*d*150.)*.16))*smoothstep(1.,.5,d)*uStage*(1.-.7*uDark),1.); }'); orrery.add(g); }

  // 光の柱
  const beams = [];
  for (const [x, z] of [[-7.5, -6], [-3.2, -8], [3.2, -8], [7.5, -6]]) {
    const g = new T.CylinderGeometry(0.12, 2.1, 15, 36, 1, true); g.translate(0, -7.5, 0);
    const b = new T.Mesh(g, mat({ ...ADD, side: T.DoubleSide, uniforms: { h: { value: x * 0.1 } }, vertexShader: 'varying vec3 n,v; varying float y; void main(){ y=uv.y; vec4 m=modelViewMatrix*vec4(position,1.); v=-normalize(m.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float h; varying vec3 n,v; varying float y; void main(){ float f=pow(abs(dot(normalize(n),v)),2.4); gl_FragColor=vec4(lvCol(h+uT*.06)*f*(.05+.42*y*y)*smoothstep(0.,.25,y)*smoothstep(1.,.72,y)*uStage*(1.-uDark)*(1.-uDark),1.); }' }));
    b.position.set(x, 14.8, z); scene.add(b); beams.push(b);
  }
  await breathe();
  /* 五線譜。2つに分けて描く
     ① 流れる楽譜（幕が開いてから輪になるまで）：左右の端が画面の外でつながった、1本の長い輪。上と下の段が、ふつうの楽譜と同じ横向きで流れている（2026-12-22 ご指定「縦ではなく、普通の横スタート」）。
        音符は、いま鳴っている主題（レ ミ ファ♯ ラ｜シ ララシ ド♯）そのもの。まん中を通るときに、その音が鳴って光る。
        そのあと、まっすぐな所が短くなり、左右の端が画面の外から寄ってきて、そのまま丸い輪になる（下の段は左へ・上の段は右へ＝同じ向きに回る）。
        はじめからおわりまで1つの輪なので、途中で線が切れない・つぶれない（2026-12-22 ご指摘「途中で途切れるのもおかしい」）
     ② 奥の飾り（カードが並んだあと）：カードの後ろを、ゆっくりただよう */
  const FLOW = 2.1, RR = 1.75, LAP = TAU * RR, rib = { v: 0 };   // 楽譜が流れる速さ（1拍で 1.05 進む）・輪の半径・輪の1周の長さ・いまの速さ
  // s＝段のまん中からの長さ（流れる向きがプラス）・j＝0：下の段（左へ流れる）／1：上の段（右へ流れる）・l＝五線の上の高さ（第3線＝0・すきま1つ＝1）
  // uL＝まっすぐな所の長さの半分（0＝丸い輪）・HF＝輪の4分の1周（段の受けもちは、まっすぐな所と、その両はしの4分の1周ずつ）
  const STAFF_GL = /* glsl */`uniform float uSp,uL,uE; const float RR=${RR}, HF=RR*1.57079633, WD=RR*9.42477796;
  vec3 staff(float s,float j,float l,out vec3 tg){ float sg=1.-2.*j, m=abs(s), f=max(m-uL,0.)/RR*sign(s)+j*3.14159265, r=(RR-l*uSp*sg)*(1.+uKick);
    float w=smoothstep(0.,4.,m)*smoothstep(0.,3.,uL-m), p=s*.8-uT*1.2+j*2.4; tg=normalize(vec3(-cos(f),sin(f)+.10*cos(p)*w,0.));   // まっすぐな所は、布のように、ほんの少しだけゆれる
    return vec3(-clamp(s,-uL,uL)*sg-sin(f)*r,3.3-cos(f)*r+.13*sin(p)*w,.22*sin(s*.5+uT*1.1)*w+.10*sin(f*2.+uT*1.3)*smoothstep(1.5,0.,uL)); }
  float tape(float q){ return mod(uRun-q+WD,2.*WD)-WD; }   // 楽譜の上の場所 q → いまの場所 s（輪の1周ごとに、同じ楽譜がくり返す）
  float edge(float s){ float e=uL+HF*(1.+uE); return 1.-smoothstep(e-.8*(1.-uE)-.001,e,abs(s)); }   // 音符：段の受けもちの端で消える（輪がとじたら uE＝1 で、輪をまるごと回る）
  float fadeS(float z){ return smoothstep(.8,3.,z)*uRing*(1.-uDark); }`;
  const uStaff = { uSp: { value: 0.24 }, uL: { value: 13 }, uE: { value: 0 } };   // uSp＝五線のすきま（輪になりながら、細くなる）
  const PATH = /* glsl */`
  vec3 path(float u,float l){ float a=u*8.6+uT*.10; float r=6.2+1.5*sin(u*9.+uT*.30); return vec3(sin(a)*r,.9+u*6.2+.45*sin(u*12.+uT*.7)+l*.17,cos(a)*r*.72-1.6); }
  float fadeP(vec3 p,float u){ return smoothstep(0.,.08,u)*smoothstep(1.,.92,u)*smoothstep(.4,-2.,p.z)*.55*uAmb*uRib*(1.-uDark); }`;
  const staffs = [], ambient = [];
  {
    const S = 300, NOTE = /* glsl */`uniform sampler2D tx; varying vec2 vUv; varying float f; varying vec3 c; void main(){ gl_FragColor=vec4(c*texture2D(tx,vUv).a*f,1.); }`;
    const quad = (list, attrs) => { const g = new T.InstancedBufferGeometry(), pg = new T.PlaneGeometry(1, 1); g.index = pg.index; g.setAttribute('position', pg.attributes.position); g.setAttribute('uv', pg.attributes.uv); for (const k in attrs) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(attrs[k][0]), attrs[k][1])); g.instanceCount = list; return g; };
    const put = (o, to) => { o.frustumCulled = false; scene.add(o); to.push(o); return o; };
    // ① 流れの線（u＝-1〜1：まん中の3分の1がまっすぐな所、残りが両はしの丸い所）
    const u = [], J = [], idx = [], N0 = 156;
    for (let j = 0; j < 2; j++) for (let l = -2; l <= 2; l++) for (let i = 0; i <= N0; i++) { const v = u.length / 3, x = (i / N0) * 2 - 1; u.push(x, l, -1, x, l, 1); J.push(j, j); if (i < N0) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(u, 3)); g.setAttribute('j', new T.Float32BufferAttribute(J, 1)); g.setIndex(idx);
    put(new T.Mesh(g, mat({ ...ADD, side: T.DoubleSide, uniforms: uStaff, vertexShader: STAFF_GL + `attribute float j; varying float f,e,vs,vm; void main(){ float t=abs(position.x)*3., s=sign(position.x)*(t<1.?t*uL:uL+(t-1.)*.5*HF); vec3 tg, p=staff(s,j,position.y,tg); vec4 a=viewMatrix*vec4(p,1.), b=viewMatrix*vec4(p+tg*.05,1.); vec2 d=normalize(b.xy/-b.z-a.xy/-a.z+vec2(1e-7,0.)); a.xy+=vec2(-d.y,d.x)*position.z*.024; gl_Position=projectionMatrix*a; f=fadeS(-a.z); e=position.z; vs=s; vm=s+j*2.*HF; }`,
      fragmentShader: STAFF_GL + `varying float f,e,vs,vm; void main(){ float fl=pow(.5+.5*sin((vm-uRun)*5./RR-uT*3.),6.)*mix(1.,smoothstep(0.,1.,uL+HF-abs(vs)),smoothstep(0.,.5,uL));
        float d=mod(uRun-vs,2.*(uL+HF)); vec3 c=mix(vec3(1.25,.72,.26),lvCol(vm/RR*.159155+uT*.1)*1.15,.18+.62*uGather);   // d＝走る星のうしろ（尾が光る）
        gl_FragColor=vec4(c*smoothstep(0.,.7,1.-abs(e))*(mix(.75,.40,uGather)+1.1*fl+uGather*.30+2.2*smoothstep(1.2,0.,d)*smoothstep(0.,1.,uRun)*(1.-smoothstep(13.,18.,uRun)))*f*(1.-.35*clamp(uLv-1.,0.,1.)),1.); }` })), staffs);
    // 楽譜の中身。[拍, 記号, 高さ]＝主題の2小節と、ト音記号・小節線で、ちょうど輪の1周。1小節目は幕が開くあいだ（1.0〜3.0秒）に、まん中を通る。上の段も下の段も同じ
    const TUNE = [[0, 3, -2.5], [1.5, 1, -2], [2, 0, -1.5], [3, 0, -0.5], [4, 3, 0], [5.5, 1, -0.5], [6, 2, -0.5], [7, 0, 0.5]], B = FLOW / 2, a = [], aj = [];
    const add = (q, k, l) => { for (const r of [-1, 0, 1]) for (let j = 0; j < 2; j++) { a.push(q + r * LAP + (k === 2 ? 0.17 + j * 0.18 : 0) + (j && q > 1 ? 0.35 : 0), k, l, Math.random()); aj.push(j); } };   // 上の段は流れが逆なので、記号とぶつからないように少しずらす
    for (const [b, k, l] of TUNE) add(b < 4 ? (b - 4) * B : 1.95 + (b - 4) * B, k, l);
    add(-0.4 * B, 5, 0); add(0.95, 4, 0); add(1.95 + 3.6 * B, 5, 0);   // 小節線・ト音記号・小節線
    put(new T.Mesh(quad(aj.length, { a: [a, 4], j: [aj, 1] }), mat({ ...ADD, uniforms: { ...uStaff, tx: { value: noteTex } }, vertexShader: STAFF_GL + `attribute vec4 a; attribute float j; varying vec2 vUv; varying float f; varying vec3 c;
     void main(){ float s=tape(a.x), sg=1.-2.*j, big=step(3.5,a.y); vec3 tg, p=staff(s,j,a.z,tg); vec4 m=viewMatrix*vec4(p,1.);
      float hit=exp(-max(s,0.)*1.6)*smoothstep(-.10,0.,s)*(1.-big)*(1.-uGather);   // まん中を通ったところ＝その音が鳴ったところで光る
      float r=.12*sin(uT*1.4+a.w*20.)*uGather*(1.-big); vec2 x=mat2(cos(r),sin(r),-sin(r),cos(r))*normalize((mat3(viewMatrix)*tg).xy*-sg+vec2(1e-5,0.));
      vec2 o=(position.xy+mix(vec2(.094,.266),vec2(0.),big))*mix(5.,8.,big)*uSp*(1.+uKick)*(1.+.25*hit); m.xy+=x*o.x+vec2(-x.y,x.x)*o.y; gl_Position=projectionMatrix*m; vUv=vec2((uv.x+a.y)/${GLYPH}.,uv.y); f=fadeS(-m.z)*edge(s);
      c=mix(vec3(2.,1.45,.85),mix(vec3(1.9,1.12,.42),lvCol(a.w)*1.5+vec3(.12,.16,.2),step(.55,a.w)),uGather)*(1.+2.2*hit); }`, fragmentShader: NOTE })), staffs);
    // 楽譜の上を走る2つの星（まん中から走り出して、半周ずつ回ると、ちょうど輪がとじる）と、こぼれる光の粉
    const P = [], A = []; for (let i = 0; i < 360; i++) { const h = i < 2; P.push(h ? 0 : rnd(-1.5, 1.5) * LAP, h ? 0 : rnd(-1, 1), h ? 0 : rnd(-1, 1)); A.push(h ? 2 : Math.random(), i % 2); }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); pg.setAttribute('a', new T.Float32BufferAttribute(A, 2));
    put(new T.Points(pg, mat({ ...ADD, uniforms: uStaff, vertexShader: STAFF_GL + `attribute vec2 a; varying vec4 c; varying float hd;
     void main(){ hd=step(1.5,a.x); float h=fract(a.x*7.3), g=fract(a.x*31.7), P=4.*(uL+HF), s=mod(uRun+a.y*P*.5+P*.25,P)-P*.25, j=step(P*.25,s); s-=j*P*.5; if(hd<.5){ j=a.y; s=tape(position.x); }
      vec3 tg, p=staff(s,j,0.,tg); p+=vec3(position.yz,h*2.-1.)*(.10+.36*g)*(1.-hd); p.y-=.4*g*g*uGather*(1.-hd); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float z=max(-m.z,.1);
      gl_PointSize=min(uPx*mix(.05+.10*a.x*a.x,1.5*smoothstep(-.3,.1,uRun)*(1.+exp(-abs(uRun)*1.5)),hd)/z,uPx*.2);
      c.rgb=mix(vec3(1.6,1.2,.7),lvCol(a.x)*1.5+.25,.25+.55*uGather); c.a=fadeS(z)*mix((.55+.45*sin(uT*(4.+h*6.)+h*70.))*edge(s),(1.-smoothstep(13.,18.,uRun))*smoothstep(-.3,.1,uRun),hd)*mix(1.,.08,uMirP); }`,
      fragmentShader: 'varying vec4 c; varying float hd; void main(){ vec2 p=abs(gl_PointCoord-.5)*2.; float d=length(p); float s=mix(exp(-d*d*6.)+exp(-d*d*50.),exp(-d*d*150.)*2.4+exp(-d*7.)*.30+(exp(-p.x*70.)*exp(-p.y*4.5)+exp(-p.y*70.)*exp(-p.x*4.5))*.6,hd); gl_FragColor=vec4(c.rgb*c.a*s*smoothstep(1.,.6,d),1.); }' })), staffs);
    // ② 奥の飾り
    const w = [], wi = [];
    for (let l = 0; l < 5; l++) for (let i = 0; i <= S; i++) { w.push(i / S, l - 2, -1, i / S, l - 2, 1); if (i < S) { const b = (l * (S + 1) + i) * 2; wi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(w, 3)); wg.setIndex(wi);
    put(new T.Mesh(wg, mat({ ...ADD, side: T.DoubleSide, vertexShader: PATH + 'varying float f,s,vu; void main(){ float u=position.x; vec3 p=path(u,position.y), n=path(u+.003,position.y); vec4 a=viewMatrix*vec4(p,1.), b=viewMatrix*vec4(n,1.); vec2 d=normalize(b.xy-a.xy+1e-5); a.xy+=vec2(-d.y,d.x)*position.z*.024; gl_Position=projectionMatrix*a; f=fadeP(p,u); s=position.z; vu=u; }',
      fragmentShader: 'varying float f,s,vu; void main(){ float fl=pow(.5+.5*sin(vu*30.-uT*2.4),6.); vec3 c=mix(vec3(1.25,.72,.26),lvCol(vu*2.+uT*.1)*1.15,.18); gl_FragColor=vec4(c*smoothstep(0.,.7,1.-abs(s))*(.36+1.1*fl)*f,1.); }' })), ambient);
    const N = 44, b = []; for (let i = 0; i < N; i++) b.push((i + Math.random() * 0.6) / N, i % 3, Math.floor(rnd(-2, 3)) * 0.8, Math.random());
    put(new T.Mesh(quad(N, { a: [b, 4] }), mat({ ...ADD, uniforms: { tx: { value: noteTex } }, vertexShader: PATH + 'attribute vec4 a; varying vec2 vUv; varying float f; varying vec3 c; void main(){ float u=fract(a.x+uT*.018); vec3 p=path(u,a.z); vec4 m=viewMatrix*vec4(p,1.); float r=.18*sin(uT*1.4+a.w*20.); vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy; m.xy+=(q+vec2(0.,.2))*.62*(.8+a.w*.4); gl_Position=projectionMatrix*m; vUv=vec2((uv.x+a.y)/' + GLYPH + '.,uv.y); f=fadeP(p,u); c=mix(vec3(1.9,1.12,.42),lvCol(a.w)*1.5+vec3(.12,.16,.2),step(.55,a.w)); }', fragmentShader: NOTE })), ambient);
  }
  // 集まる光の玉
  const orb = glowPlane(9, 'uniform float k; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*2.; float d=length(p),a=atan(p.y,p.x); float r=.5+.5*sin(a*9.+uT*1.5)*sin(a*5.-uT*2.); gl_FragColor=vec4((lvCol(a/6.283+uT*.2)*(exp(-d*d*30.)*.42+exp(-d*6.5)*r*.62)+vec3(1.3,1.2,1.1)*exp(-d*d*420.)*1.8)*k*max(0.,1.-uKick*2.)*(1.-.55*clamp(uLv-1.,0.,1.))*smoothstep(1.,.6,d),1.); }', { uniforms: { k: { value: 0 } }, depthTest: false });   // 金はまぶしいので、輪の線が見えるように弱くする
  orb.position.set(0, 3.3, 0); scene.add(orb);
  // ただよう光の粒
  const DUST = 420;
  const dust = (() => {
    const p = []; for (let i = 0; i < DUST; i++) p.push(rnd(-9, 9), rnd(0, 10), rnd(-10, 9));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const m = new T.Points(g, mat({ ...ADD, vertexShader: 'varying float f; varying vec3 c; void main(){ float r=h11(position.x*91.7+position.z*17.3); vec3 p=position; p.y=mod(p.y+uT*(.10+.22*r),10.); p.x+=.5*sin(uT*.4+r*30.); p.z+=.4*cos(uT*.3+r*50.); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(uPx*(.05+.09*r*r)/-m.z,40.); f=(.4+.6*sin(uT*(1.+r*2.)+r*80.))*smoothstep(0.,1.,p.y)*smoothstep(10.,8.,p.y)*smoothstep(1.,3.5,-m.z)*(1.-uMirP)*(1.-.85*uDark); c=mix(vec3(1.2,.95,.6),lvCol(r),.6); }',
      fragmentShader: 'varying float f; varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*max(f,0.)*exp(-d*d*5.)*smoothstep(1.,.7,d),1.); }' }));
    m.frustumCulled = false; scene.add(m); return m;
  })();

  // 天の川：窓のむこうの空 → 窓をくぐる → 舞台のまわりを回りながら中心へ（虹の暗転）。はじけたあとは、舞台をめぐる星の輪になる
  const RIV_GL = /* glsl */`
  vec3 riv(float u){
    if(u<.24){ float t=u/.24; vec3 a=vec3(0.,14.,-60.), b=vec3(0.,6.4,-17.), c=vec3(0.,4.8,-6.52); return mix(mix(a,b,t),mix(b,c,t),t); }
    float w=(u-.24)/.76, an=3.14159+7.6*pow(w,1.2), r=pow(max(1.-w,0.),.8), y=mix(4.8,1.1,smoothstep(0.,.42,w)); y=mix(y,uC.y,smoothstep(.45,.95,w));
    return vec3(sin(an)*r*uWide*1.3,y,cos(an)*r*6.12-.4*(1.-w)+uC.z*w); }`;
  /** 上の riv と同じ道（先頭の光と、舞台を照らす灯りの場所） */
  function rivPath(u, c, wide) {
    const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    if (u < 0.24) { const t = u / 0.24, b = V(0, 6.4, -17); return V(0, 14, -60).lerp(b, t).lerp(b.clone().lerp(V(0, 4.8, -6.52), t), t); }
    const w = (u - 0.24) / 0.76, an = 3.14159 + 7.6 * w ** 1.2, r = Math.max(1 - w, 0) ** 0.8;
    return V(Math.sin(an) * r * wide * 1.3, lerp(lerp(4.8, 1.1, ss(0, 0.42, w)), c.y, ss(0.45, 0.95, w)), Math.cos(an) * r * 6.12 - 0.4 * (1 - w) + c.z * w);
  }
  // 川の本体（天の川の絵をそのまま流す帯）
  const flow = (() => {
    const S = 260, p = [], idx = []; for (let i = 0; i <= S; i++) { p.push(i / S, -1, 0, i / S, 1, 0); if (i < S) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const m = new T.Mesh(g, mat({ ...ADD, side: T.DoubleSide, uniforms: { tx: { value: milk.texture } }, vertexShader: RIV_GL + /* glsl */`varying vec2 vUv; varying float al,q;
     void main(){ float x=position.x, u=uFlow*1.55-x*.55; q=clamp(u,0.,.995); vec3 p=riv(q), n=riv(q+.004); vec4 a=viewMatrix*vec4(p,1.), b=viewMatrix*vec4(n,1.);
      vec2 d=normalize(b.xy/-b.z-a.xy/-a.z+vec2(1e-6,0.)); float w=mix(7.,1.15,smoothstep(0.,.24,q))*mix(1.,.30,smoothstep(.55,1.,q))*smoothstep(0.,.10,x);
      float eo=abs(dot(normalize(b.xyz-a.xyz),normalize(a.xyz)));      // こちらへまっすぐ来る所は、帯が扇のように開いて見えるので うすくする
      a.xy+=vec2(-d.y,d.x)*position.y*w; gl_Position=projectionMatrix*a; vUv=vec2(x*1.15,position.y*.5+.5);
      al=smoothstep(.0,.05,u)*smoothstep(1.02,.94,u)*smoothstep(0.,.05,x)*smoothstep(1.,.78,x)*smoothstep(1.2,4.2,-a.z)*(1.-smoothstep(.42,.76,eo))*step(1e-5,uFlow); }`,
    fragmentShader: 'uniform sampler2D tx; varying vec2 vUv; varying float al,q; void main(){ vec3 c=texture2D(tx,vUv).rgb+vec3(.05,.09,.30)*exp(-pow((vUv.y-.5)*4.6,2.))*.8; c/=1.+dot(c,vec3(.22)); float l=dot(c,vec3(.35,.45,.2)); c=mix(c*vec3(.72,.92,1.35),hue(vUv.x*.9+q*.8+vUv.y*.25)*l*1.7+c*.18,smoothstep(.30,.80,q)*.88); gl_FragColor=vec4(c*al*mix(.30,1.,smoothstep(.10,.32,q)),1.); }' }));
    m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  })();
  // 中心で回る、虹色の渦（小さな銀河）。腕の形は、下の星の粒と同じ式
  const ARM = 'float armA(float r){ return r*2.1-uVt*4.2/(.6+r); }';
  const vortex = new T.Mesh(new T.PlaneGeometry(4.6, 4.6), mat({ ...ADD, side: T.DoubleSide,
    vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(uC+vec3(1.12,.20,0.)*q.x+vec3(0.,.50,.80)*q.y,1.); }',
    fragmentShader: ARM + /* glsl */`varying vec2 q; void main(){ float on=smoothstep(.62,.98,uFlow), z=max(on*(1.-.90*uSq),.03), r=length(q)/z; float f=atan(q.y,q.x)-armA(r);
     float arm=pow(.5+.5*cos(f*2.),2.2), ed=smoothstep(2.1,1.1,r); vec3 c=hue(r*.55+.55+f*.02)*(arm*.85+.10)*exp(-r*.70)*ed*.66; c+=vec3(1.5,1.3,1.15)*(exp(-r*r*16.)*.55+exp(-r*2.8)*.12);
     gl_FragColor=vec4(c*on*(1.+uSq*1.5)*smoothstep(2.3,1.9,max(abs(q.x),abs(q.y))),1.); }` }));
  vortex.frustumCulled = false; vortex.visible = false; scene.add(vortex);
  // はじけたあとに舞台にかかる、星の虹。カードの列をかこむ、角のまるいアーチ（an＝0 が頂上・f＝−0.5 が内がわ 〜 0.5 が外がわ）
  const ARC = 'vec3 arcAt(float an,float f){ float sn=sin(an),cs=cos(an),r=1.+f*.15; vec2 e=vec2(sign(sn)*pow(abs(sn)+1e-5,.64),sign(cs)*pow(abs(cs)+1e-5,.64)); return vec3(e.x*uArc.x*r,uArcC.x+e.y*uArc.y*r,uArcC.y-cs*uArc.z); }';
  const arch = (() => {
    const S = 220, p = [], idx = []; for (let i = 0; i <= S; i++) { p.push(i / S - 0.5, -0.5, 0, i / S - 0.5, 0.5, 0); if (i < S) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const m = new T.Mesh(g, mat({ ...ADD, side: T.DoubleSide, vertexShader: ARC + 'varying vec2 v; varying float y; void main(){ vec3 p=arcAt(position.x*6.2832,position.y*1.5); v=vec2(position.x,position.y+.5); y=p.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'varying vec2 v; varying float y; void main(){ float e=smoothstep(0.,.32,v.y)*smoothstep(1.,.68,v.y), gl=.72+.28*sin(v.x*46.-uT*1.3+v.y*3.)*sin(v.x*17.+uT*.7); float grow=smoothstep(0.,.12,uOrb*1.15-abs(v.x)*2.); gl_FragColor=vec4(hue((1.-v.y)*.95-.08)*e*gl*grow*smoothstep(0.,1.6,y)*.30*(1.-.6*uElOn),1.); }' }));
    m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  })();
  const RIVER = 3600;
  const river = (() => {
    const p = [], a = [];   // p＝(遅れ, 太さ, 向き)・a＝(乱数, もや か)
    for (let i = 0; i < RIVER; i++) { p.push(Math.random() ** 1.25, Math.sqrt(Math.random()) * (Math.random() < 0.12 ? 1.7 : 0.75), Math.random()); a.push(Math.random(), i % 45 === 0 ? 1 : 0); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('a', new T.Float32BufferAttribute(a, 2));
    const m = new T.Points(g, mat({ ...ADD, vertexShader: RIV_GL + ARM + ARC + /* glsl */`attribute vec2 a; varying vec4 c; varying float big;
     void main(){ big=a.y; vec3 p, o=vec3(cos(position.z*6.2832),sin(position.z*6.2832),cos(a.x*47.)); float al;
      if(uFlow>0.){ float u=uFlow*1.55-position.x*.55, q=clamp(u,0.,1.); p=riv(q)+o*position.y*mix(mix(4.,.85,smoothstep(0.,.24,q)),.10,smoothstep(.55,1.,q));
        vec3 tg=normalize(mat3(viewMatrix)*(riv(min(q+.004,1.))-riv(q-.001))), vw=normalize((viewMatrix*vec4(p,1.)).xyz);   // まっすぐこちらへ来る所は、粒が重なって白くなるので うすくする
        al=smoothstep(0.,.03,u)*mix(.13,.85,smoothstep(.10,.34,q))*mix(1.,.22,smoothstep(.45,.95,abs(dot(tg,vw))))*mix(1.,.22,smoothstep(.80,1.,q)); vec3 rb=hue(position.x*.9+q*.8)*1.7+.25; c.rgb=mix(vec3(.70,.92,1.75),rb,smoothstep(.30,.80,q)*.85);
        if(u>1.){   // 中心についた星は、虹色の渦（小さな銀河）になって回る。はじける前に、ぎゅっとちぢむ
          float s=smoothstep(0.,.24,u-1.), r0=.10+1.75*pow(fract(a.x*17.3+position.z*5.1),.75), rr=r0*s*(1.-.90*uSq), an=floor(position.z*2.)*3.14159+o.z*(.75-.2*r0)+armA(r0);
          p=uC+vec3(cos(an)*rr*1.12,sin(an)*rr*.50+cos(an)*rr*.20+o.x*.05*s,sin(an)*rr*.80); c.rgb=mix(vec3(1.5,1.35,1.2),hue(r0*.55+.55)*1.8+.30,smoothstep(.05,.55,r0)); al=mix(1.,.62,s)*(1.-big)*mix(.22,1.,smoothstep(.05,.60,rr)); } }
      else {      // はじけたあとは、舞台にかかる星の虹（外が赤・内がむらさき）
        float an=(position.x-.5)*6.2832+uT*(.045+.03*position.z), f=fract(a.x*13.7+position.z*3.3)-.5; p=arcAt(an,f*1.25+o.x*position.y*.12);
        al=uOrb*(1.-big)*.95*(1.-.55*uElOn)*smoothstep(0.,1.2,p.y); c.rgb=mix(vec3(1.),hue((.5-f)*.78),.80)*1.6; }
      vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float tw=.55+.45*sin(uT*(3.+a.x*5.)+a.x*90.);
      if(uFlow<=0.) al*=smoothstep(4.,8.,-m.z);
      gl_PointSize=min(uPx*mix(.05+.13*a.x*a.x*a.x,2.1,big)/max(-m.z,.1),mix(uPx*.03,uPx*.16,big))*(1.-.4*uMirP); c.a=al*mix(tw,.045,big)*smoothstep(.6,2.4,-m.z)*mix(1.,.05,uMirP); }`,
    fragmentShader: 'varying vec4 c; varying float big; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c.rgb*c.a*(exp(-d*d*mix(6.,3.2,big))+exp(-d*d*50.)*(1.-big))*smoothstep(1.,.7,d),1.); }' }));
    m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  })();
  const comet = glowPlane(4.4, 'uniform float k; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*2.; float d=length(p); float s=exp(-d*d*160.)*1.8+exp(-d*8.)*.30+(exp(-abs(p.x)*110.)*exp(-abs(p.y)*4.5)+exp(-abs(p.y)*110.)*exp(-abs(p.x)*4.5))*.6; gl_FragColor=vec4(vec3(.72,.92,1.6)*s*k*smoothstep(1.,.6,d),1.); }', { uniforms: { k: { value: 0 } } });
  comet.visible = false; scene.add(comet);
  await breathe();
  /* ───────── 幕 ───────── */
  const curtain = new T.Group(); scene.add(curtain); curtain.position.z = 8;
  const uOpen = { value: 0 };
  for (const s of [-1, 1]) {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1, 260, 28), mat({ side: T.DoubleSide, uniforms: { uOpen, s: { value: s } },
      vertexShader: /* glsl */`uniform float uOpen,s; varying vec2 q; varying vec3 n,wp; varying float o;
       void main(){ float u=uv.x, v=uv.y; o=smoothstep(0.,1.,clamp(uOpen*1.45-(1.-v)*.45,0.,1.)); float span=mix(15.25,3.2,o);
        float ph=u*16.*6.28318+sin(v*4.+u*5.)*.35, A=mix(.17,.42,o)*(1.-.35*v);
        float X=15.-u*span; float z=A*sin(ph)+.35*A*sin(ph*.5+1.)+.05*sin(uT*.8+u*9.+v*3.)*(1.-v);
        z+=o*(1.-o)*1.6*(1.-v)*u;
        float dz=(A*cos(ph)+.175*A*cos(ph*.5+1.))*16.*6.28318/span; n=normalize(vec3(s*dz,0.,1.));
        vec3 p=vec3(s*X, v*17., z+(s>0.?.0:.12)); q=vec2(u,v); vec4 w=modelMatrix*vec4(p,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`varying vec2 q; varying vec3 n,wp; varying float o;
       void main(){ vec3 N=normalize(n), vd=normalize(cameraPosition-wp), L=normalize(vec3(.35,.75,.75)); float df=clamp(dot(N,L),0.,1.), nz=abs(N.z);
        vec3 velvet=vec3(.016,.024,.150); vec3 c=velvet*(.10+1.75*pow(df,3.)); c+=vec3(.10,.15,.62)*pow(1.-clamp(dot(N,vd),0.,1.),2.6)*.42;   // ビロードのふちの光
        float spot=exp(-dot(wp.xy-vec2(0.,4.),(wp.xy-vec2(0.,4.))*vec2(.022,.030))); c*=.22+1.5*spot;
        vec3 gd=vec3(.95,.52,.14)*(.10+1.0*pow(df,2.2)+.9*pow(clamp(dot(reflect(-L,N),vd),0.,1.),10.))*(.30+.85*spot)*(.82+.18*sin(q.y*900.+q.x*2400.));
        float X=q.x*15.25, Y=q.y*17., e=15.25-X;                                      // 合わせ目からの長さ
        float t=0.; t=max(t,smoothstep(.02,.0,abs(e-.62)-.035)); t=max(t,smoothstep(.02,.0,abs(e-.78)-.010)); t=max(t,smoothstep(.02,0.,abs(e-1.62)-.025));
        float vy=fract(Y*.62)-.5; float vine=abs(e-1.2-.24*sin(Y*3.896)); t=max(t,smoothstep(.025,0.,vine-.018));
        vec2 fl=vec2(e-1.2,vy/.62); float an=atan(fl.y,fl.x), rr=length(fl); t=max(t,smoothstep(.02,0.,rr-.17*(.55+.45*abs(cos(an*4.)))));
        t=max(t,smoothstep(.02,0.,abs(Y-1.55)-.035)); t=max(t,smoothstep(.02,0.,abs(Y-1.36)-.012));
        c=mix(c,gd,t);
        float fr=step(Y,.52); c=mix(c,gd*(.45+.7*smoothstep(.2,.8,fract(X*9.))),fr); c=mix(c,gd*1.15,smoothstep(.02,0.,abs(Y-.56)-.05));
        vec2 g=vec2(X,Y)*1.5, id=floor(g), f=fract(g)-.5; float h=h21(id); vec2 of=(vec2(h,h21(id+7.))-.5)*.6; vec2 d=abs(f-of);
        float star=smoothstep(.10,0.,d.x*d.y*90.+max(d.x,d.y)*.8)*step(.62,h); c+=vec3(1.2,1.05,.75)*star*(.55+.45*sin(uT*1.6+h*50.))*(1.-t)*(.3+spot);
        c+=lvCol(.6)*exp(-e*1.1)*smoothstep(0.,.25,o)*(1.-smoothstep(.6,1.,o))*1.3;       // 奥からもれる光
        gl_FragColor=vec4(max(c,0.),1.); }` }));
    m.frustumCulled = false; curtain.add(m);
  }
  const emblem = new T.Group(); emblem.position.set(0, 4.4, 0.95); curtain.add(emblem);
  const emRings = [];
  {
    for (const [r, w] of [[1.55, 0.07], [1.36, 0.028], [1.05, 0.045]]) { const m = new T.Mesh(new T.TorusGeometry(r, w, 12, 90), gold); emblem.add(m); emRings.push(m); }
    const st = (r1, r2, n, d) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, r = i % 2 ? r2 : r1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2 }); };
    const big = new T.Mesh(st(2.25, 0.95, 4, 0.05), gold); big.position.z = -0.18; emblem.add(big);
    const mid = new T.Mesh(st(1.8, 1.0, 4, 0.05), goldDim); mid.rotation.z = Math.PI / 4; mid.position.z = -0.26; emblem.add(mid);
    const disc = new T.Mesh(new T.CircleGeometry(1.06, 48), new T.MeshStandardMaterial({ color: '#10154a', metalness: 0.55, roughness: 0.3 })); emblem.add(disc);
  }

  /* ───────── カード ───────── */
  const CW = 1.2, CH = 1.6;
  function rrShape(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
  function faceGeo(w, h, r) { const g = new T.ShapeGeometry(rrShape(w, h, r), 8), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; }
  function rimGeo(w, h, r, t, d) { const s = rrShape(w + t, h + t, r + t / 2); s.holes.push(rrShape(w - t * 0.4, h - t * 0.4, r)); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: t * 0.18, bevelThickness: t * 0.18, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g; }
  const gFace = faceGeo(CW, CH, 0.1), gRim = rimGeo(CW, CH, 0.1, 0.05, 0.05);
  const gBig = faceGeo(3.38, 6, 0.16), gBigRim = rimGeo(3.38, 6, 0.16, 0.13, 0.12);
  let backs = [], bigBack;
  const FACE_FS = /* glsl */`uniform sampler2D a,b; uniform float mixK,glow,dim,seed,holo; varying vec2 vUv; varying vec3 n,v,wp;
   void main(){ vec3 c=mix(texture2D(a,vUv).rgb,texture2D(b,vUv).rgb,smoothstep(0.,.25,mixK*1.25-(vUv.x+1.-vUv.y)*.5));
    float sw=fract(uT*.22+seed)*4.-1.; float s=exp(-pow((vUv.x+vUv.y*.6-sw)*7.,2.)); c+=vec3(.55,.6,.8)*s*.5*(1.-holo*.55);
    float t=dot(normalize(v),normalize(n)); if(holo>0.){ float w=vUv.x*1.3+vUv.y*2.+t*6.; c+=hue(w)*pow(1.-clamp(t,0.,1.),1.5)*holo*.55; }
    vec2 e=abs(vUv-.5)*2.; float ed=pow(max(e.x,e.y),7.); c+=lvCol(vUv.y+uT*.3)*glow*(ed*1.1+.09);
    vec3 hd=wp-uHead; c=c*mix(1.,.07,uDark)+(c*vec3(.8,1.,1.6)+vec3(.05,.08,.2)*ed)*uRiv*1.5/(1.+dot(hd,hd)*.30);   // 暗転：天の川が通ると、照らされて見える
    gl_FragColor=vec4(c*dim,1.); }`;
  const FACE_VS = 'varying vec2 vUv; varying vec3 n,v,wp; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.), m=viewMatrix*w; wp=w.xyz; v=-m.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*m; }';
  const faceMat = (t, seed = 0) => mat({ uniforms: { a: { value: t }, b: { value: t }, mixK: { value: 0 }, glow: { value: 0 }, dim: { value: 1 }, seed: { value: seed }, holo: { value: 0 } }, vertexShader: FACE_VS, fragmentShader: FACE_FS });
  const haloMat = () => mat({ ...ADD, uniforms: { k: { value: 0 }, s: { value: Math.random() } }, vertexShader: V_UV, fragmentShader: 'uniform float k,s; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*vec2(2.2,2.8); vec2 e=max(abs(p)-vec2(.55,.75),0.); float d=length(e); gl_FragColor=vec4(lvCol(vUv.y+s+uT*.2)*exp(-d*6.5)*k*(1.-uDark)*(.8+.2*sin(uT*5.+s*9.))*smoothstep(1.,.86,max(abs(vUv.x-.5),abs(vUv.y-.5))*2.),1.); }' });
  const deck = new T.Group(); scene.add(deck);
  let cards = [];
  function slots(n) {
    if (n === 1) return [{ p: V(0, portrait ? 3.7 : 3.1, 0), s: 1.9 }];
    const rows = portrait ? [2, 3, 3, 2] : [5, 5], gx = 1.42, gy = 1.86, top = portrait ? 7.0 : 4.15, out = [];
    rows.forEach((m, r) => { for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * gx; out.push({ p: V(x, top - r * gy, x * x * 0.05), s: 1, ry: -x * 0.055 }); } });
    return out;
  }
  function dropCards() { cards.forEach((c) => { deck.remove(c.g); c.face.dispose(); [c.front, c.back, c.halo].forEach((m) => m.material.dispose()); c.halo.geometry.dispose(); }); cards = []; }
  async function makeCards(rs, my) {
    dropCards(); rs.forEach((r) => loadImg(r.art));
    const tx = [];
    for (const r of rs) { const t = await frontTex(r); R3.initTexture(t); tx.push(t); await breathe(); }   // めくるときに引っかからないように、先にGPUへ送っておく。1枚ごとに手をはなす（そのあいだ、紋章の動きを止めない）
    if (my !== run) { tx.forEach((t) => t.dispose()); return; }
    const sl = slots(rs.length);
    cards = rs.map((r, i) => {
      const g = new T.Group(), inner = new T.Group(); g.add(inner);
      const back = new T.Mesh(gFace, faceMat(backs[0], i * 0.07)); back.position.z = 0.012;
      const front = new T.Mesh(gFace, faceMat(backs[0], i * 0.07)); front.rotation.y = Math.PI; front.position.z = -0.012;   // めくるまでは、こちらも裏の柄（showFace）
      inner.add(back, front, new T.Mesh(gRim, gold));
      const halo = new T.Mesh(new T.PlaneGeometry(CW * 2.4, CH * 2.4), haloMat()); halo.position.z = -0.5; g.add(halo);   // となりのカードの前に出ないように、後ろへ離す
      g.visible = false; deck.add(g);
      return { r, g, inner, back, front, halo, face: tx[i], slot: sl[i], open: false };
    });
  }
  /** 表の絵を出す（on）／裏の柄でかくす。飛び出して回るときに、中身が先に見えないように、めくるまでは両面とも裏の柄にしておく（2026-12-22 ご指摘） */
  function showFace(c, on) { const u = c.front.material.uniforms; u.a.value = u.b.value = on ? c.face : c.back.material.uniforms.b.value; }
  function seat(c) { showFace(c, c.open); const { p, s, ry } = c.slot; c.g.position.copy(p); c.g.rotation.set(0, ry || 0, 0); c.g.scale.setScalar(s); c.g.visible = true; c.inner.rotation.set(0, c.open ? Math.PI : 0, 0); }

  /* くだけるカード・はじける粒・光の輪・光の筋 */
  const shard = (() => {
    const nx = 8, ny = 11, pt = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const e = i && j && i < nx && j < ny ? 1 : 0; pt.push([((i + e * rnd(-0.35, 0.35)) / nx - 0.5) * CW, ((j + e * rnd(-0.35, 0.35)) / ny - 0.5) * CH]); }
    const P = [], C = [], K = [], UVs = [];
    const tri = (a, b, c) => { const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, k = [rnd(-1, 1), rnd(-1, 1), rnd(0.2, 1)]; for (const p of [a, b, c]) { P.push(p[0], p[1], 0); C.push(cx, cy, 0); K.push(...k); UVs.push(p[0] / CW + 0.5, p[1] / CH + 0.5); } };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = pt[j * (nx + 1) + i], b = pt[j * (nx + 1) + i + 1], c = pt[(j + 1) * (nx + 1) + i], d = pt[(j + 1) * (nx + 1) + i + 1]; if ((i + j) % 2) { tri(a, b, d); tri(a, d, c); } else { tri(a, b, c); tri(b, d, c); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('c', new T.Float32BufferAttribute(C, 3)); g.setAttribute('r', new T.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UVs, 2));
    const m = new T.Mesh(g, mat({ side: T.DoubleSide, uniforms: { a: { value: null }, k: { value: 0 } },
      vertexShader: 'attribute vec3 c,r; uniform float k; varying vec2 vUv; varying float f; mat3 rot(vec3 a,float t){ a=normalize(a); float s=sin(t),o=cos(t),q=1.-o; return mat3(q*a.x*a.x+o,q*a.x*a.y-a.z*s,q*a.z*a.x+a.y*s,q*a.x*a.y+a.z*s,q*a.y*a.y+o,q*a.y*a.z-a.x*s,q*a.z*a.x-a.y*s,q*a.y*a.z+a.x*s,q*a.z*a.z+o); } void main(){ vUv=uv; float e=1.-exp(-4.*k); vec3 p=rot(r,k*(6.+8.*r.z))*(position-c)*(1.-k*k); f=abs((rot(r,k*(6.+8.*r.z))*vec3(0.,0.,1.)).z); vec3 q=c+vec3(c.xy*2.6+r.xy*.9,r.z*2.4)*e+vec3(0.,-2.2*k*k,0.); gl_Position=projectionMatrix*modelViewMatrix*vec4(q+p,1.); }',
      fragmentShader: 'uniform sampler2D a; uniform float k; varying vec2 vUv; varying float f; void main(){ gl_FragColor=vec4(texture2D(a,vUv).rgb*(.6+f)+lvCol(vUv.x+vUv.y)*(.35*(1.-k)+pow(f,12.)*1.5*smoothstep(.02,.2,k)),1.); }' }));
    m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  })();
  const spark = (() => {
    const N = 520, P = [], A = [];
    for (let i = 0; i < N; i++) { const v = V(rnd(-1, 1), rnd(-1, 1), rnd(-0.7, 1)).normalize().multiplyScalar(rnd(0.25, 1) ** 0.7); P.push(v.x, v.y, v.z); A.push(Math.random(), Math.random()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 2));
    const m = new T.Points(g, mat({ ...ADD, uniforms: { k: { value: 1 }, pw: { value: 7 } }, vertexShader: 'attribute vec2 a; uniform float k,pw; varying vec3 c; void main(){ float e=1.-exp(-3.6*k); vec3 p=position*pw*e; p.y-=2.6*k*k*(.4+a.y); p.x+=.2*sin(k*9.+a.x*30.)*k; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(uPx*(.07+.16*a.x*a.x)/-m.z,70.); float l=1.-smoothstep(.35+.5*a.y,.55+.45*a.y,k); c=mix(vec3(1.8,1.5,1.1),lvCol(a.x)*1.7,.65)*l*(.6+.4*sin(k*60.+a.y*40.)); }',
      fragmentShader: 'varying vec3 c; void main(){ vec2 p=abs(gl_PointCoord-.5)*2.; float d=length(p); float s=exp(-d*d*9.)+exp(-(p.x*p.y*60.+d*3.))*.8; gl_FragColor=vec4(c*s*smoothstep(1.,.6,d),1.); }' }));
    m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  })();
  // 広がる光の輪。うしろに、五線の波紋（5本の細い輪）がつづく
  const shock = glowPlane(1, 'uniform float k; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*2.; float d=length(p), r=.95*k, w=.03+.10*k, s=exp(-pow((d-r)/w,2.))*.9, t=.0024+.0016*k; for(int i=0;i<5;i++){ float q=(d-r*(1.-float(i)*.062))/t; s+=exp(-q*q)*.95; } gl_FragColor=vec4(lvCol(atan(p.y,p.x)/6.283)*s*(1.-k)*(1.-k)*1.1*smoothstep(1.,.95,d),1.); }', { uniforms: { k: { value: 1 } }, depthTest: false });
  shock.scale.setScalar(16); shock.visible = false; scene.add(shock);
  const rays = glowPlane(19, 'uniform float k; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*2.; float d=length(p),a=atan(p.y,p.x); float r=pow(.5+.5*sin(a*11.+uT*.35),3.)+pow(.5+.5*sin(a*17.-uT*.5+1.),4.)*.8; float ring=exp(-pow((d-.40)*70.,2.))+exp(-pow((d-.43)*160.,2.))+exp(-pow((d-.62)*120.,2.))*.6; float tk=step(.82,fract(a/6.28318*60.+uT*.02))*exp(-pow((d-.415)*60.,2.)); gl_FragColor=vec4((lvCol(a/6.283+uT*.05)*(r*exp(-d*2.4)*.62+exp(-d*d*7.)*.30)+mix(vec3(1.3,.95,.5),lvCol(d),.4)*(ring*.55+tk*.5))*k*smoothstep(1.,.65,d),1.); }', { uniforms: { k: { value: 0 } } });
  rays.visible = false; scene.add(rays);
  // 同じ光を続けて使うとき、前の回の「おわり」が次の回を消さないように、いちばん新しい回だけが動かす
  const turn = { spark: 0, shock: 0, pulse: 0 };
  function ripple(p, d = 0.9) {
    const my = ++turn.shock; shock.position.copy(p); shock.visible = true;
    tween(d, (k) => { if (my !== turn.shock) return; shock.material.uniforms.k.value = k; if (k >= 1) shock.visible = false; }, E.out);
  }
  function pulse(r, d) { const my = ++turn.pulse; tween(d, (k) => { if (my === turn.pulse) U.uPulse.value = k >= 1 ? -5 : k * r; }, E.out); }
  function boom(p, pw = 7) {
    const my = ++turn.spark; spark.position.copy(p); spark.visible = true; spark.material.uniforms.pw.value = pw;
    tween(2.2, (k) => { if (my !== turn.spark) return; spark.material.uniforms.k.value = k; if (k >= 1) spark.visible = false; }, E.lin);
    ripple(p);
  }
  const flash = (v, d, col = '#ffffff') => { mComp.uniforms.fcol.value.set(col); tween(d, (k) => { mComp.uniforms.flash.value = v * (1 - k); }, E.out); };

  /* 登場の絵 */
  const hero = new T.Group(); scene.add(hero); hero.visible = false;
  const heroIn = new T.Group(); hero.add(heroIn);
  const rimMax = mat({ uniforms: {}, vertexShader: 'varying vec3 p,n,v; void main(){ p=position; vec4 m=modelViewMatrix*vec4(position,1.); v=-normalize(m.xyz); n=normalMatrix*normal; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 p,n,v; void main(){ float f=clamp(dot(normalize(n),v),0.,1.); gl_FragColor=vec4(mix(vec3(1.),hue(p.y*.16+p.x*.12+uT*.22),.72)*(.45+.95*pow(f,2.)),1.); }' });
  let heroFace, heroBack, heroRim;
  function buildHero() {
    heroFace = new T.Mesh(gBig, faceMat(backs[0])); heroFace.position.z = 0.03; heroFace.material.uniforms.holo.value = 0.5;
    heroBack = new T.Mesh(gBig, faceMat(bigBack)); heroBack.rotation.y = Math.PI; heroBack.position.z = -0.03;
    heroRim = new T.Mesh(gBigRim, gold);
    heroIn.add(heroFace, heroBack, heroRim);
  }
  const artCache = new Map();
  /** 登場の絵（額に入る・LD なしの絵）。読めなかったら、虹の裏の柄で代わりにする */
  async function artTex(r) {
    if (!artCache.has(r.art)) { const im = await loadImg(r.art); if (!im) return bigBack; if (!artCache.has(r.art)) { const t = tex(im); R3.initTexture(t); artCache.set(r.art, t); } }
    return artCache.get(r.art);
  }

  /* ───────── カメラ ───────── */
  const cam = { p: V(0, 4, 20), l: V(0, 4, 0), shake: 0, sway: 1 };

  function camTo(p, l, d, ease = E.io, delay = 0) { let a, b; return tween(d, (k) => { a ||= cam.p.clone(); b ||= cam.l.clone(); cam.p.lerpVectors(a, p, k); cam.l.lerpVectors(b, l, k); }, ease, delay); }
  const deckView = (n) => {
    if (n === 1) { const y = portrait ? 3.7 : 3.1; return [V(0, y - 0.1, fit(3.6, 4.6)), V(0, y, 0)]; }
    return portrait ? [V(0, 3.9, fit(4.45, 8.4)), V(0, 4.0, 0)] : [V(0, 3.0, fit(8.2, 5.9)), V(0, 2.95, 0)];
  };

  const curtainView = () => [V(0, 3.4, 8 + (portrait ? 11.5 : 12.5)), V(0, portrait ? 4.5 : 4.1, 8)];
  /** 結果の画面：カードの並びが、上と下のあき（まとめ・ボタン）をのぞいた所に入るカメラ。演出のときより近くはしない */
  function resultView(n) {
    const [top, bottom] = hooks.area?.() || [0, 0], sl = slots(n), free = Math.max(120, ch - top - bottom);
    const y1 = Math.max(...sl.map((s) => s.p.y + 0.8 * s.s)), y0 = Math.min(...sl.map((s) => s.p.y - 0.8 * s.s)), x1 = Math.max(...sl.map((s) => s.p.x + 0.6 * s.s));
    const k = Math.min(free / (y1 - y0 + 0.3), (cw * 0.96) / (2.1 * x1 + 0.2)), z = Math.max(ch / (2 * ht * k), deckView(n)[0].z + 0.5);   // k＝世界の1が何 px まで大きくなってよいか
    const y = Math.max(0.8, (y0 + y1) / 2 + ((top + free / 2 - ch / 2) * 2 * ht * z) / ch);
    return [V(0, y, z), V(0, y, 0)];
  }

  /* ───────── 進行 ───────── */
  let phase = 'idle', results = [], run = 0, hooks = {}, lost = false, gone = false;   // run＝何回目の再生か（前の再生の後始末が、次の再生に割りこまないように）
  const stat = { n: 0, sum: 0, worst: 0, low: 0 };                                    // 前回の演出のコマ数・秒・いちばん長い1コマ／いちばん軽い画質でもとても遅かった秒
  /** 暗転・天の川・虹のあとの空を、その段階のふだんの姿にもどす */
  function calm(lv) { U.uDark.value = U.uFlow.value = U.uRiv.value = U.uKick.value = U.uSq.value = 0; U.uAur.value = U.uOrb.value = lv === 3 ? 1 : 0; }
  /** 星の虹と、川の横の広がりを、いまの画面と枚数に合わせる */
  function arcFor(n) {
    const [p, l] = deckView(n), d = p.z, dz = 3.5, cy = portrait ? l.y : 3;
    U.uArcC.value.set(cy, -0.8); U.uArc.value.set((d + 0.8) * hw * 0.94, l.y + (d + 0.8 + dz) * ht * (portrait ? 0.9 : 0.81) - cy, dz);
    U.uWide.value = (d + 0.6) * hw * 0.92;
  }

  function idle() {
    run++; cancelJobs(); phase = 'idle'; skipping = false;
    U.uLv.value = 1; U.uElOn.value = 0; U.uGather.value = 0; U.uRib.value = 1; U.uPulse.value = -5; U.uStage.value = 0.75; calm(1);
    U.uRun.value = -2 * FLOW; rib.v = 0; uStaff.uSp.value = 0.24; uStaff.uL.value = clamp(hw * 17, 4, 13.5); uStaff.uE.value = 0; U.uRing.value = 1; U.uAmb.value = 0;   // uL＝左右の端が、どの画面でも外に出ている長さ
    uOpen.value = 0; curtain.visible = true; emblem.visible = true; emblem.scale.setScalar(1); emblem.rotation.set(0, 0, 0); emRings.forEach((r) => r.rotation.set(0, 0, 0));
    orb.material.uniforms.k.value = 0; rays.visible = shard.visible = spark.visible = shock.visible = hero.visible = false; floor.material.uniforms.uFoot.value = 0; mComp.uniforms.flash.value = 0;
    deck.visible = true; cards.forEach((c) => { c.g.visible = false; });
    const [p, l] = curtainView(); cam.p.copy(p); cam.l.copy(l); cam.shake = 0;
  }

  /* 昇格 */
  const setBacks = (l) => cards.forEach((c) => { const u = c.back.material.uniforms; u.a.value = u.b.value = backs[l - 1]; u.mixK.value = 0; showFace(c, c.open); });
  /** 五線譜の輪でどこまで上げるか。虹の結果なら 金35%・虹15%、金の結果なら 金40%。本当の結果より上には、ぜったいに上げない */
  function ringLevel(lv) {
    const x = Math.random();
    return lv >= 3 ? (x < 0.15 ? 3 : x < 0.5 ? 2 : 1) : lv === 2 && x < 0.4 ? 2 : 1;
  }
  /** 五線譜の輪が、金に変わる。2拍＝1拍目で点火、2拍目でもう一度波紋。輪はふくらませず、速く回りながら、さらにちぢんでいく */
  async function ringGold() {
    const k0 = U.uKick.value, v0 = rib.v, glow = (a) => tween(0.45, (k) => { orb.material.uniforms.k.value = 1.1 + a * (1 - k); }, E.out);
    tween(0.2, (k) => { U.uLv.value = 1 + k; }, E.out);
    tween(1, (k) => { U.uKick.value = lerp(k0, -0.3, k); rib.v = lerp(v0, 28, k); }, E.io);
    SND.hush(0.06); SND.cue('gold'); boom(V(0, 3.3, 0), 4.2); pulse(28, 1.5); flash(0.26, 0.5, '#ffd98c'); glow(0.5); cam.shake = 0.2;
    await wait(0.5);
    ripple(V(0, 3.3, 0), 0.9); pulse(28, 1.4); flash(0.15, 0.4, '#ffd98c'); glow(0.7); cam.shake = 0.14;
    await wait(0.5);
  }
  /** 虹だけの暗転（6拍）：灯りが手前から奥へ消える → 天の川が窓から流れこむ → 中心ではじけて、虹の灯りがともる
      live＝カードが並んだあと。false＝五線譜の輪のところ（このあとカードが飛び出すので、はじけたらすぐ返す） */
  async function blackout(live) {
    const n = cards.length, one = n === 1, p0 = cam.p.clone(), l0 = cam.l.clone();
    const cy = !live ? 3.3 : one ? (portrait ? 2.3 : 1.85) : portrait ? 4.0 : 3.3; U.uC.value.set(0, cy, live && one ? 0.45 : 0);
    let on = true; const pre = (d, fn, ease, delay) => tween(d, (k) => { if (on) fn(k); }, ease, delay);   // はじけるまでの動き（はじけたあとに、さいごの1コマが値をもどさないように）
    SND.hush(0.12); SND.cue('dark');
    // 1 灯りが、手前から奥へ5回に分けて「ガシャン」と落ちる（0.125秒ごと＝音と同じ）。カメラは低く。窓のむこうの空だけが明るい
    let hit = -1; pre(0.6, (k) => { const s = (k * 0.6) / 0.125, i = Math.min(4, Math.floor(s)); if (i !== hit) { hit = i; cam.shake = 0.08 - i * 0.01; } U.uDark.value = lerp(1 - 0.7 ** i, i < 4 ? 1 - 0.7 ** (i + 1) : 1, E.out(clamp((s - i) * 1.7))); }, E.lin);   // 1回ごとに、残りの明るさが7割になる
    const o0 = orb.material.uniforms.k.value; if (o0 > 0) tween(0.4, (k) => { orb.material.uniforms.k.value = o0 * (1 - k); }, E.out);
    const v0 = rib.v; if (!live) tween(0.7, (k) => { rib.v = lerp(v0, 1.5, k); }, E.out);   // 輪は、力がぬけたように止まって消える
    const low = live && one ? V(0, portrait ? 3.2 : 2.7, p0.z + 0.9) : live && portrait ? V(0, 2.8, p0.z + 0.4) : V(0, 2.1, p0.z + (live ? 0.7 : 0.3));
    const see = V(0, live && one ? low.y + 0.15 : live && portrait ? 4.1 : 3.3, 0);
    camTo(low, see, 1.25, E.io, 0.1);
    // 2 カードが輪になって、道をあける（1枚のときは下がって待つ）
    if (live) {
      const rx = portrait ? 1.7 : 4.2, ry = portrait ? 3.05 : 2.3;
      const rank = cards.map((c, i) => [Math.atan2(c.slot.p.x, c.slot.p.y - l0.y), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      cards.forEach((c, i) => {
        const a0 = ((rank.indexOf(i) + 0.5) / n) * TAU - Math.PI, s0 = c.slot.s, r0 = c.slot.ry || 0;
        pre(2.68, (k) => {
          const e = E.io(clamp(k * 2.7)), a = a0 + k * 0.5, r = 1 - 0.16 * clamp((k - 0.82) / 0.18) ** 2;
          c.g.position.lerpVectors(c.slot.p, one ? V(0, cy, 0) : V(Math.sin(a) * rx * r, cy + Math.cos(a) * ry * r, 0.2), e);
          c.g.scale.setScalar(lerp(s0, one ? 1.15 : 0.62, e)); c.g.rotation.y = lerp(r0, one ? 0 : -Math.sin(a) * 0.35, e);
        }, E.lin, 0.28);
      });
    }
    await wait(0.75);
    // 3 天の川のまん中で星がひとつ光り、川になって窓から流れこむ
    U.uFlow.value = 1e-4; pre(0.25, (k) => { U.uRiv.value = k * 0.7; }, E.out);
    await wait(0.25);
    pre(1.5, (k) => { U.uFlow.value = Math.max(1e-4, k); }, (k) => k * (0.62 + 0.38 * k)); pre(0.6, (k) => { U.uRiv.value = 0.7 + k * 0.3; }, E.lin);
    await wait(1.1);   // 先頭が中心に届く。残りがそそぎこんで、虹色の渦になる
    pre(0.36, (k) => { U.uSq.value = k; }, E.in, 0.54); pre(0.36, (k) => { U.uRiv.value = 1 + k * 0.9; }, E.in, 0.54);
    camTo(low.clone().add(V(0, 0.2, -1)), V(0, cy, 0), 0.9, E.in);
    await wait(0.9);
    // 4 はじけて、奥から手前へ虹の灯りがともる
    SND.hush(0.05); SND.cue('hit2');
    on = false; U.uFlow.value = U.uRiv.value = U.uKick.value = U.uSq.value = U.uRing.value = 0; U.uLv.value = 3; setBacks(3);
    tween(0.6, (k) => { U.uDark.value = 1 - k; }, E.out); tween(1.6, (k) => { U.uAur.value = U.uOrb.value = k; }); tween(1.4, (k) => { U.uStage.value = lerp(1.15, 0.8, k); });
    boom(V(0, cy, 0.2), 9); pulse(30, 1.6); flash(0.7, 0.75, '#ece4ff'); cam.shake = 0.42;   // 暗い所からなので、まぶしすぎないように
    rays.position.set(0, cy, -1.6); rays.visible = true; tween(1.3, (k) => { rays.material.uniforms.k.value = 1.0 * (1 - k); if (k >= 1) rays.visible = false; }, E.out);
    if (!live) return;
    cards.forEach((c, i) => {
      const q0 = c.g.position.clone(), s1 = c.g.scale.x, r1 = c.g.rotation.y, u = c.back.material.uniforms;
      tween(0.62, (k) => { c.g.position.lerpVectors(q0, c.slot.p, k); c.g.scale.setScalar(lerp(s1, c.slot.s, k)); c.g.rotation.y = lerp(r1, c.slot.ry || 0, k); }, E.back, 0.05 + i * 0.012);
      if (!c.open) tween(1, (k) => { u.glow.value = 1.3 * (1 - k); c.halo.material.uniforms.k.value = lerp(0.7, 0.14, k); }, E.lin);
    });
    camTo(p0, l0, 0.8, E.out);
    await wait(1); cards.forEach(seat);
  }

  /** めくる途中での昇格。金は2拍＝カードの裏が金に変わり（1拍目）、もう一度波紋が広がって（2拍目）、次の1拍目で光がそろう */
  async function promote(to) {
    if (to <= Math.round(U.uLv.value)) return;
    if (to === 3) return blackout(true);
    const from = U.uLv.value;
    SND.hush(0.1); SND.cue('gold'); cam.shake = 0.2;
    tween(0.55, (k) => { U.uLv.value = lerp(from, to, k); }, E.out);
    pulse(28, 1.5); flash(0.18, 0.5, '#ffdf9a'); ripple(V(0, 3.2, 0.4), 1);
    for (const c of cards) {
      if (c.open || !c.g.visible) continue;
      const u = c.back.material.uniforms; u.a.value = backs[Math.max(1, Math.round(from)) - 1]; u.b.value = backs[to - 1]; u.mixK.value = 0; showFace(c, false);
      const dl = c.slot.p.length() * 0.035;
      tween(0.5, (k) => { u.mixK.value = k; }, E.io, dl); tween(0.7, (k) => { u.glow.value = Math.sin(k * Math.PI) * 1.1; c.halo.material.uniforms.k.value = 0.12 + Math.sin(k * Math.PI) * 0.4; }, E.lin, dl);
      tween(0.6, (k) => { c.g.position.z = c.slot.p.z + Math.sin(k * Math.PI) * 0.45; }, E.lin, dl);
    }
    await wait(0.5);
    ripple(V(0, 3.2, 0.4), 0.9); pulse(28, 1.4); flash(0.1, 0.4, '#ffdf9a'); cam.shake = 0.12;
    await wait(0.5);
    SND.hush(0.06); SND.cue('hit1'); boom(V(0, 3.2, 0.4), 5); pulse(30, 1.4); flash(0.2, 0.5, '#ffdf9a'); cam.shake = 0.16;
    for (const c of cards) if (!c.open && c.g.visible) tween(0.5, (k) => { c.back.material.uniforms.glow.value = 0.8 * (1 - k); c.halo.material.uniforms.k.value = lerp(0.5, 0.12, k); }, E.out);
  }
  function flip(c, d = 0.42) {
    c.open = true; showFace(c, true);
    tween(d, (k) => { c.inner.rotation.y = k * Math.PI; c.g.position.z = c.slot.p.z + Math.sin(k * Math.PI) * 0.8; c.halo.material.uniforms.k.value = 0.1 + Math.sin(k * Math.PI) * 0.45; }, E.io);
  }

  /** 演出をはじめから流す。結果の画面になったら戻る（スキップしたときも）。h＝{ plate(カードか null)：名札を出す・消す／result()：結果の画面になった／area()：結果のカードを置いてよい所 [上のあき, 下のあき]（px） } */
  async function play(rs, h = {}) {
    if (!box || lost) return; idle(); const my = run; hooks = h; results = rs; phase = 'play'; Object.assign(stat, { n: 0, sum: 0, worst: 0, low: 0 });
    const up = test.ring || ringLevel(levelOf(rs)); SND.prepare(soundsOf(rs, up));   // 輪でどこまで上がるかは、先に決めておく
    try {
      await makeCards(rs, my); if (my !== run) return;
      for (const r of rs) if (r.type === 'char') { await artTex(r); await breathe(); }
      if (my !== run) return; if (skipping) throw SKIP;
      const n = rs.length, lv = levelOf(rs), one = n === 1; arcFor(n);
      // 場面の長さは、♩＝120（1拍＝0.5秒・1小節＝2秒）の拍に合わせてある
      // 1 紋章が回って、はじける（2拍）
      SND.cue('spin');
      tween(1, (k) => { emRings.forEach((r, i) => { r.rotation.x = k * TAU * (i % 2 ? 1 : -1); r.rotation.y = k * Math.PI * (i + 1); }); emblem.rotation.z = -k * Math.PI * 0.75; const s = k < 0.7 ? 1 + k * 0.25 : 1.175 * (1 - (k - 0.7) / 0.3); emblem.scale.setScalar(Math.max(0.001, s)); }, E.in);
      camTo(cam.p.clone().add(V(0, 0, 0.7)), cam.l.clone(), 1, E.io);
      await wait(1); SND.cue('open'); emblem.visible = false; boom(V(0, 4.4, 9.2), 5); flash(0.35, 0.6, '#ffe9c0'); cam.shake = 0.12;
      // 2 幕が開いて、舞台へ（1小節）。カメラは、輪ができるところまで1つの動きで進む。まん中あたりで低くなって、劇場を見上げる
      const [dp, dl] = deckView(n), a = cam.p.clone(), al = cam.l.clone(), b = V(0, 3.1, Math.max(dp.z * 0.86, 8.6)), bl = V(0, 3.35, 0);
      tween(4, (k) => { const h = Math.sin(k * Math.PI); cam.p.lerpVectors(a, b, k); cam.p.y -= h * 0.75; cam.l.lerpVectors(al, bl, k); cam.l.y += h * 0.75; }, E.sin);
      tween(1.95, (k) => { uOpen.value = k; }, E.sin); tween(2.2, (k) => { U.uStage.value = lerp(0.75, 1.15, k); });
      U.uRun.value = -2 * FLOW; rib.v = FLOW;   // 楽譜は、はじめから横に流れている（音符は、その音が鳴るときに、ちょうどまん中を通る）
      await wait(2); U.uRun.value = 0; SND.cue('gather');
      // 3 横に流れていた楽譜の左右の端が、画面の外からするすると寄ってきて、2拍で丸い輪になる。輪は速く回りながら、光を集める（1小節）
      const L0 = uStaff.uL.value; tween(1, (k) => { uStaff.uL.value = L0 * (1 - k) ** 2; }, E.lin); tween(0.35, (k) => { uStaff.uE.value = k; }, E.sin, 1);
      tween(2, (k) => { const x = k * 2; rib.v = x < 1 ? FLOW + 10.2 * x * x : x < 1.5 ? 12.3 : lerp(12.3, 18, x * 2 - 3); }, E.lin);   // だんだん速く流れて、輪がとじるときに、ちょうど半周（5.5）進む
      tween(1, (k) => { uStaff.uSp.value = lerp(0.24, 0.085, k); }, E.io);
      tween(1.6, (k) => { U.uGather.value = k; }, E.io, 0.1); tween(1.6, (k) => { orb.material.uniforms.k.value = k * k * 1.1; }, E.lin, 0.4);
      await wait(1.5); curtain.visible = false;
      tween(0.5, (k) => { U.uKick.value = -0.24 * k; }, E.in);   // 輪がぐっとちぢむ（どの結果でも同じ。色が変わるかは、まだ分からない）
      await wait(0.5);
      // 輪での昇格
      if (up === 2) await ringGold(); if (up === 3) await blackout(false);
      // 4 カードが飛び出す（虹の暗転のあとは、そのはじける光の中から）
      if (up < 3) { SND.hush(0.06); SND.cue(up === 2 ? 'hit1' : 'hit0'); } SND.cue(`deal:key=${keyOf(up)}:n=${n}`);
      if (up < 3) { boom(V(0, 3.3, 0), 6.5); flash(0.5, 0.55, up === 2 ? '#ffe6b4' : '#dfe8ff'); cam.shake = 0.22; pulse(24, 1.1); tween(1.4, (k) => { U.uStage.value = lerp(1.15, 0.6, k); }); }
      setBacks(up); if (up < 3) { const k0 = U.uKick.value; tween(0.55, (k) => { U.uKick.value = lerp(k0, 1.5, k); U.uRing.value = (1 - k) ** 1.5; if (k >= 1) rib.v = 0; }, E.out); }   // 輪は、はじけて外へ広がりながら消える
      tween(1.4, (k) => { U.uAmb.value = k; }, E.io, 0.7); tween(1.3, (k) => { orb.material.uniforms.k.value = (up === 3 ? 0.5 : 1.1) * (1 - k) ** 2; });
      camTo(dp, dl, 1.35, E.io);
      cards.forEach((c, i) => {
        const a0 = (i / n) * TAU, sp = one ? 2 : 1;
        tween(1.05, (k) => {
          c.g.visible = true; const e = E.out(k), r = Math.sin(k * Math.PI) * 2.3, a = a0 + k * 3.4;
          c.g.position.set(lerp(0, c.slot.p.x, e) + Math.sin(a) * r, lerp(3.3, c.slot.p.y, e) + Math.cos(a) * r * 0.55, lerp(0, c.slot.p.z, e) + Math.sin(k * Math.PI) * 1.4);
          c.g.scale.setScalar(Math.max(0.01, c.slot.s * E.out(Math.min(1, k * 1.5)))); c.g.rotation.y = (c.slot.ry || 0); c.inner.rotation.set((1 - e) * 2.2, (1 - e) * TAU * sp, (1 - e) * (i % 2 ? 2 : -2));
          c.halo.material.uniforms.k.value = lerp(0.5, 0.12, k);
        }, E.lin, i * 0.075);
      });
      await wait(one ? 1.5 : 2); cards.forEach(seat);
      // 5 めくる（10連は3枚で金。虹は、アイテムを全部めくってから）
      let bed = 0, m = 0;   // m＝つづけてめくった枚数
      for (const s of stepsOf(rs, up)) {
        if (s.to) {
          if (s.to === 3 && m) await wait(m % 3 ? 0.5 + (3 - (m % 3)) / 6 : 1);   // 虹の前：さいごの1枚の中身が見えてから、拍のあたまで灯りを落とす
          await promote(s.to); m = s.to === 3 && !one ? -1 : 0; continue;
        }
        m = Math.max(m, 0) + 1;
        const key = keyOf(s.lv); if (bed !== s.lv) SND.cue(`bed:lv=${bed = s.lv}:key=${key}`);
        SND.cue(`flip:i=${one ? 4 : s.k}:key=${key}`); flip(cards[s.i]); await wait(one ? 0.5 : 1 / 6);   // 1拍に3枚
      }
      const odd3 = one || m < 0 ? 0 : m % 3;   // さいごが拍の途中でおわったら、次の拍まで待つ
      SND.hush(0.8, 'bed'); await wait(m < 0 ? 1 : 0.5 + (odd3 && (3 - odd3) / 6));   // 虹に上がったすぐあとは、残ったカードを見せて、小節のおわりまで
      // 6 キャラのカード
      for (const c of cards) if (c.r.type === 'char') await reveal(c, dp, dl);
    } catch (e) { if (e !== SKIP) { console.error(e); } }
    if (my === run && !lost) finish();
  }

  async function reveal(c, dp, dl) {
    const r = c.r, [c1, c2] = EL[r.el] || EL.void, t = await artTex(r), key = 'key=' + keyOf(U.uLv.value);
    SND.hush(0.35); SND.cue('roll:' + key);   // ここから1小節で、くだける
    const u = c.back.material.uniforms, rest = cards.filter((x) => x !== c);
    rest.forEach((x) => tween(0.4, (k) => { x.front.material.uniforms.dim.value = x.back.material.uniforms.dim.value = 1 - k * 0.68; x.halo.material.uniforms.k.value *= 1 - k * 0.5; }));
    // ふるえて光る
    tween(0.75, (k) => { u.glow.value = k * 1.2; c.halo.material.uniforms.k.value = 0.12 + k * 1.1; c.g.position.x = c.slot.p.x + Math.sin(k * 62) * 0.045 * k; c.g.rotation.z = Math.sin(k * 55) * 0.05 * k; c.g.position.z = c.slot.p.z + k * 0.5; }, E.lin);
    await wait(0.75);
    // 前へ飛び出して回る（表はまだ裏の柄＝中身は見えない）
    const from = c.g.position.clone(), to = V(0, dl.y, dp.z * 0.52), s0 = c.slot.s;
    camTo(V(0, dl.y - 0.5, dp.z), V(0, dl.y, 0), 1);
    tween(1, (k) => { c.g.position.lerpVectors(from, to, k); c.g.position.y += Math.sin(k * Math.PI) * 0.7; c.g.rotation.set(0, (c.slot.ry || 0) * (1 - k), 0); c.inner.rotation.y = k * TAU * 2; c.g.scale.setScalar(lerp(s0, 1.25, k)); c.halo.material.uniforms.k.value = lerp(1.2, 0.6, k); }, E.io);
    await wait(1);
    tween(0.25, (k) => { u.glow.value = 1.2 + k * 2.2; c.halo.material.uniforms.k.value = 0.6 + k * 0.6; c.g.scale.setScalar(1.25 - k * 0.12); }, E.in);
    await wait(0.25);
    // くだける
    SND.hush(0.05); SND.cue('smash'); SND.cue(heroCue(r, U.uLv.value));
    shard.material.uniforms.a.value = backs[Math.round(U.uLv.value) - 1]; shard.position.copy(to); shard.scale.setScalar(1.15); shard.visible = true; c.g.visible = false;
    tween(1.15, (k) => { shard.material.uniforms.k.value = k; if (k >= 1) shard.visible = false; }, E.lin);
    boom(to, 6); cam.shake = 0.4; flash(0.95, 0.75, c2);
    deck.visible = false;
    // 登場
    U.uEl.value.set(c1); tween(0.3, (k) => { U.uElOn.value = r.max ? 0 : k; }); if (r.max) U.uElOn.value = 0;
    const cy = 3.35; heroFace.material.uniforms.a.value = heroFace.material.uniforms.b.value = t; heroRim.material = r.max ? rimMax : gold;
    hero.visible = true; hero.position.set(0, cy, 1); rays.visible = true; rays.position.set(0, cy + 0.35, -2.4); U.uRib.value = 0.5;
    const D = (portrait ? fit(3.98, 7.7) : fit(7.6, 6.75)) + 1, side = Math.random() < 0.5 ? -1 : 1;
    cam.p.set(side * 3.6, 1.1, D * 0.72); cam.l.set(0, cy - 0.6, 1);
    const ly = portrait ? cy - 0.5 : cy;
    camTo(V(portrait ? 0 : -0.75, cy - 0.35, D), V(portrait ? 0 : -0.75, ly, 1), 1.5, E.expo);
    tween(1.25, (k) => { heroIn.rotation.y = (1 - k) * -side * Math.PI * 1.15; heroIn.scale.setScalar(lerp(0.72, 1, k)); heroIn.position.y = (1 - k) * -0.8; rays.material.uniforms.k.value = k; floor.material.uniforms.uFoot.value = k * 0.7; }, E.expo);
    pulse(24, 1.3);
    // 曲の2小節目のあたまと、しめの和音で、もう一度光る（先に進んだら、やめる）
    let on = true;
    for (const [at, a] of [[2, 0.3], [4, 0.9]]) {
      tween(0.9, (k) => { if (on) rays.material.uniforms.k.value = 1 + a * (1 - k); }, E.out, at);
      after(at, () => { if (on) pulse(26, 1.4); });
    }
    await wait(0.5); hooks.plate?.(r);
    await tapOr(4.5); on = false;
    SND.hush(0.35); SND.cue('leave:' + key); hooks.plate?.(null); flash(0.7, 0.55, c2);
    // 舞台へもどる
    leaveHero(); c.open = true; u.glow.value = 0; seat(c); c.halo.material.uniforms.k.value = 0.6; deck.visible = true;
    cards.forEach((x) => { x.front.material.uniforms.dim.value = x.back.material.uniforms.dim.value = 1; });
    cam.p.copy(dp).add(V(0, 0, -1.2)); cam.l.copy(dl); camTo(dp, dl, 0.6, E.out);
    await wait(0.5);
  }
  function leaveHero() { hero.visible = rays.visible = false; U.uElOn.value = 0; floor.material.uniforms.uFoot.value = 0; U.uRib.value = 1; }

  function finish() {
    const lv = levelOf(results), first = phase === 'play'; if (first) { SND.hush(0.2); SND.cue('end:lv=' + lv); }   // 画面の大きさが変わったときの置きなおしでは、鳴らさない
    cancelJobs(); phase = 'result'; leaveHero(); calm(lv);
    if (first) after(1, () => {   // しめの和音で、もう一度光る
      pulse(26, 1.5); flash(0.08 * lv, 0.6, ['#dfe8ff', '#ffe6b4', '#ece4ff'][lv - 1]);
      cards.forEach((c) => { const b = c.r.type === 'char' ? 0.75 : 0.12; tween(1.1, (k) => { c.halo.material.uniforms.k.value = b + 0.5 * (1 - k); }, E.out); });
    }); setBacks(lv); arcFor(results.length);
    curtain.visible = false; uOpen.value = 1; U.uLv.value = lv; U.uRing.value = 0; U.uAmb.value = 1; rib.v = 0; U.uStage.value = lv === 3 ? 0.8 : 0.6; U.uPulse.value = -5;
    orb.material.uniforms.k.value = 0; shard.visible = spark.visible = shock.visible = false; mComp.uniforms.flash.value = 0; deck.visible = true;
    cards.forEach((c) => { c.open = true; seat(c); c.front.material.uniforms.dim.value = c.back.material.uniforms.dim.value = 1; c.back.material.uniforms.glow.value = 0; c.halo.material.uniforms.k.value = c.r.type === 'char' ? 0.75 : 0.12; });
    hooks.plate?.(null); if (first) hooks.result?.();
    const [p, l] = deckView(results.length), [rp, rl] = resultView(results.length); if (first) { cam.p.copy(p); cam.l.copy(l); camTo(rp, rl, 0.5, E.out); } else { cam.p.copy(rp); cam.l.copy(rl); }
  }

  /* ───────── 毎コマ ───────── */
  const M_BIAS = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const heartC = new T.Color(), STAR = new T.Color('#9fc2ff');
  function update(dt) {
    U.uT.value += dt; const t = U.uT.value;
    runJobs(dt);
    U.uRun.value += rib.v * dt; staffs.forEach((o) => { o.visible = U.uRing.value > 0.001; }); ambient.forEach((o) => { o.visible = U.uAmb.value > 0.001; });

    cam.shake *= Math.exp(-dt * 5.5);
    // カメラは、ひとりでにほんの少しゆれるだけ（マウスや指の位置は追わない＝2026-12-22 ご指定）
    camera.position.copy(cam.p); camera.position.x += Math.sin(t * 0.37) * 0.14 + Math.sin(t * 57) * cam.shake * 0.35; camera.position.y = Math.max(0.35, camera.position.y + Math.sin(t * 0.29) * 0.09 + Math.sin(t * 71) * cam.shake * 0.35);
    camera.up.set(0, 1, 0); camera.lookAt(cam.l); camera.updateMatrixWorld();
    rings.forEach((r, i) => { r.rotation.y = t * (0.10 + i * 0.05) * (i % 2 ? -1 : 1) + i; r.rotation.x = Math.sin(t * 0.13 + i * 1.7) * 0.7 + i * 0.35; });
    beams.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.5 + i * 1.6) * 0.16 + (b.position.x > 0 ? -0.2 : 0.2); b.rotation.x = -0.12 + Math.cos(t * 0.4 + i) * 0.08; });
    if (hero.visible) { hero.rotation.y = Math.sin(t * 0.7) * 0.13; hero.position.y = 3.35 + Math.sin(t * 1.1) * 0.06; }
    if (phase === 'idle') { emblem.rotation.y = Math.sin(t * 0.6) * 0.22; emRings[1].rotation.z = t * 0.2; }
    if (phase === 'result') cards.forEach((c, i) => { c.g.position.y = c.slot.p.y + Math.sin(t * 1.2 + i * 0.8) * 0.035; });
    // 暗転と天の川：灯りを落とし、流れの先頭が舞台を照らす
    const dk = U.uDark.value, rv = U.uRiv.value, hd = U.uHead.value;
    hemi.intensity = 0.75 * (1 - 0.93 * dk); sun.intensity = 1.1 * (1 - dk); goldSky.emissiveIntensity = 0.16 * dk;
    for (const [m, b, d] of ENV) m.envMapIntensity = b * (1 - d * dk);
    for (const [c, b] of balls) c.copy(b).multiplyScalar(1 - 0.6 * dk);
    if (U.uFlow.value > 0) hd.copy(rivPath(clamp(U.uFlow.value * 1.55), U.uC.value, U.uWide.value));
    flow.visible = U.uFlow.value > 0; U.uVt.value = flow.visible ? U.uVt.value + dt : 0; vortex.visible = U.uFlow.value > 0.6; arch.visible = U.uOrb.value > 0.001; river.visible = flow.visible || arch.visible;
    comet.visible = rv > 0.01; comet.position.copy(hd); comet.material.uniforms.k.value = rv * (0.88 + 0.12 * Math.sin(t * 38));
    heart.intensity = 60 * (1 - dk) + 55 * rv; heart.position.set(0, 4, -1).lerp(hd, clamp(rv * 4));
    const lv = U.uLv.value; heartC.setRGB(lerp(0.4, 1, clamp(lv - 1)), 0.62, lerp(1, 0.4, clamp(lv - 1))); if (lv > 2) heartC.setHSL((t * 0.12) % 1, 0.75, 0.65); if (U.uElOn.value > 0.5) heartC.copy(U.uEl.value); heart.color.copy(heartC.lerp(STAR, dk));
    [orb, shock, comet].forEach((o) => o.quaternion.copy(camera.quaternion));
  }
  function draw() {
    if (Q[q].mir) {   // 鏡：床の下から見た絵を先に描く
      mirCam.fov = camera.fov; mirCam.aspect = camera.aspect; mirCam.updateProjectionMatrix();
      mirCam.position.set(camera.position.x, -camera.position.y, camera.position.z); mirCam.up.set(0, -1, 0); mirCam.lookAt(cam.l.x, -cam.l.y, cam.l.z); mirCam.updateMatrixWorld();
      floor.material.uniforms.uTM.value.copy(M_BIAS).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
      floor.visible = false; U.uMirP.value = 1; R3.setRenderTarget(rtMir); R3.render(scene, mirCam); floor.visible = true; U.uMirP.value = 0;
    }
    R3.setRenderTarget(rtMain); R3.render(scene, camera);
    if (Q[q].bloom) {
      let src = rtMain;
      for (let i = 0; i < 3; i++) {
        const a = rtB[i * 2], b = rtB[i * 2 + 1];
        if (!i) { mBright.uniforms.tx.value = src.texture; mBright.uniforms.px.value.set(1 / a.width / 4, 1 / a.height / 4); pass(mBright, a); } else { mBlur.uniforms.tx.value = src.texture; mBlur.uniforms.dir.value.set(0, 0); pass(mBlur, a); }
        for (let k = 0; k < 2; k++) { mBlur.uniforms.tx.value = a.texture; mBlur.uniforms.dir.value.set((k + 1) / a.width, 0); pass(mBlur, b); mBlur.uniforms.tx.value = b.texture; mBlur.uniforms.dir.value.set(0, (k + 1) / a.height); pass(mBlur, a); }
        src = a;
      }
    }
    const c = mComp.uniforms; c.tx.value = rtMain.texture; c.b1.value = rtB[0].texture; c.b2.value = rtB[2].texture; c.b3.value = rtB[4].texture; c.bloom.value = Q[q].bloom; pass(mComp, null);
  }

  /* ───────── 重さを見て、画質を自動で下げる ───────── */
  let win = 0, winN = 0, bad = 0;
  function measure(dt) {
    if (phase !== 'play') { win = winN = bad = 0; return; }
    stat.n++; stat.sum += dt; stat.worst = Math.max(stat.worst, dt);
    if (dt > 0.12) return;   // 1回だけの引っかかりは、画質のせいにしない
    win += dt; winN++;
    if (win < 1) return;
    const f = winN / win / base; win = winN = 0;
    bad = f < (q > 0 ? 0.7 : 0.45) ? bad + (f < 0.45 ? 2 : 1) : 0;   // 2秒つづけて遅い（とても遅いときは1秒）。いちばん軽い画質では、とても遅いときだけ数える
    if (bad >= 2) { bad = 0; if (q > 0) { q--; resize(); } else stat.low++; }
  }

  /* ───────── 毎コマのくり返し ───────── */
  let raf = 0, last = 0, still = 0, hand = false;   // still＝結果の画面で、さわっていない秒・hand＝試験用：時間を止めて、手で1コマずつ進める
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    if (hand || raw < (phase === 'play' ? 1 / 60 : 1 / 30) - 0.0035) return;   // 120Hz などの画面でも 60コマ/秒まで。結果の画面は半分（電池のため）
    last = now; if (raw > 0.5) return;
    if (phase === 'result' && (still += raw) > 60) { cancelAnimationFrame(raf); raf = 0; return; }   // 結果の画面のまま1分さわらなければ、描くのを止める（絵は出たまま）
    try { measure(raw); update(Math.min(raw, 0.05)); draw(); } catch (e) { console.error(e); lose(); }
  }
  function wake() { still = 0; if (box && !raf && !lost) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  /** 3Dが止まった（メモリが足りないときなどに、端末が描く道具を取り上げる）。演出はやめて、使う側に知らせる */
  function lose() { if (lost || gone) return; lost = true; cancelAnimationFrame(raf); raf = 0; cancelJobs(); onLost(); }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lose(); });

  /** 箱の大きさが変わった・端末を回した */
  function relayout() {
    const was = portrait; resize(); still = 0; if (box && !raf) wake();
    const s = slots(cards.length || 1); cards.forEach((c, i) => { c.slot = s[i]; });
    if (phase === 'play' && was !== portrait && cards.length) { skipping = true; cancelJobs(); }   // 演出の途中で端末を回したら、結果まで進める
    else if (phase === 'idle') { const [p, l] = curtainView(); cam.p.copy(p); cam.l.copy(l); }
    else if (phase === 'result') finish();
  }
  const ro = new ResizeObserver(() => { const r = box && box.getBoundingClientRect(); if (r && r.width && (Math.abs(r.width - cw) > 0.5 || Math.abs(r.height - ch) > 0.5)) relayout(); });

  function unmount() {
    run++; cancelJobs(); ro.disconnect(); cancelAnimationFrame(raf); raf = 0; cv.remove(); box = null; phase = 'idle'; hooks = {};
    dropCards(); artCache.forEach((t) => t.dispose()); artCache.clear(); for (const k in imgs) if (k.includes('/chara/')) delete imgs[k];   // 大きな絵と、描くための場所を手ばなす
    if (!lost) { freeTargets(); R3.setSize(2, 2, false); }
  }

  /* ───────── はじめに、全部の材料を用意しておく（演出の途中で止まらないように） ───────── */
  const mark = await loadImg('assets/brand/mark-256.webp');
  backs = [1, 2, 3].map((l) => { const t = tex(backCanvas(l, mark)); R3.initTexture(t); return t; });
  bigBack = tex(backCanvas(3, mark, 432, 768)); R3.initTexture(bigBack);
  if (mark) { const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: tex(mark), transparent: true })); m.position.z = 0.03; emblem.add(m); }
  buildHero(); resize(); idle(); update(0);
  await breathe();
  cards = [{ r: { type: 'item' }, g: new T.Group() }]; cards[0].halo = new T.Mesh(gFace, haloMat()); cards[0].g.add(cards[0].halo); deck.add(cards[0].g);   // カードの後ろの光も、先に用意する
  const hid = []; scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } });
  R3.setRenderTarget(rtMain); await R3.compileAsync(scene, camera);   // 描く先を決めてから用意する（先が変わると、作りなおしになる）
  for (const [m, t] of [[mBright, rtB[0]], [mBlur, rtB[0]], [mComp, null]]) { fsMesh.material = m; R3.setRenderTarget(t); await R3.compileAsync(fsScene, fsCam); }
  draw(); hid.forEach((o) => { o.visible = false; }); deck.remove(cards[0].g); cards[0].halo.material.dispose(); cards = [];
  await breathe();

  /** ためし描き：1コマを描く時間（ミリ秒）をはかる。画面が一色なら -1（描けていない）。
   *  描きおわるのを待つ時間には、ほかの画面の分もまじるので、「1コマ」と「5コマ」の差から出す */
  function bench() {
    const [p, l] = deckView(10); curtain.visible = false; U.uAmb.value = U.uOrb.value = U.uAur.value = 1; cam.p.copy(p); cam.l.copy(l); arcFor(10); update(0);
    const px = new Uint8Array(W * 4);
    const time = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) draw(); gl.readPixels(0, H >> 1, W, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    time(1); let lo = 255, hi = 0; for (let i = 0; i < px.length; i += 4) { const v = Math.max(px[i], px[i + 1], px[i + 2]); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const one = Math.min(time(1), time(1)), ms = one > 150 ? one : Math.max(0, Math.min(time(5), time(5)) - one) / 4;
    idle(); update(0);
    return hi - lo < 12 ? -1 : ms;
  }
  /** 試験用：hold(true) で時間を止めて、step(秒)・draw() で進める。ring＝五線譜の輪で上がる段階（1〜3・0 はくじ） */
  const test = { T, U, cam, scene, info: R3.info, ring: 0, hold(v) { hand = v; }, step: (dt) => update(dt), draw, setQ(n) { q = n; resize(); }, get cards() { return cards; } };

  let ms = bench();
  while (ms > 840 / base && q > 0) { q--; resize(); await breathe(); ms = bench(); }   // 重い端末は、はじめから画質を下げておく
  if (gl.isContextLost()) lost = true;
  if (lost || ms < 0) { gone = true; R3.dispose(); gl.getExtension('WEBGL_lose_context')?.loseContext(); throw new Error(lost ? '3Dの用意の途中で止まりました' : '3Dの絵が出ません'); }
  freeTargets(); R3.setSize(2, 2, false);

  return {
    canvas: cv, stat, ms,
    get phase() { return phase; }, get q() { return q; }, get size() { return [W, H]; }, get lost() { return lost; },
    /** 箱の中に置いて、幕の前の場面を描きはじめる */
    mount(el) { if (lost) return; box = el; el.prepend(cv); resize(); idle(); update(0); draw(); ro.observe(el); wake(); },
    unmount, play,
    tap() { wake(); onTap(); },
    skip() { if (phase === 'play') { skipping = true; cancelJobs(); } },
    /** 演出の時計（秒）。音の場所合わせに使う */
    now: () => clock,
    dispose() { gone = true; unmount(); R3.dispose(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    test,
  };
}
