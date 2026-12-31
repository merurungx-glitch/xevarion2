// MagiDerby — レース名の演出の、うしろの世界2：星座の馬（★★ 2026-12-30 ご依頼「豪華な始めに表示する演出を GⅠ とは別に…今回新たに豪華に作るもの」）
// 流れ：満天の星をうつす、鏡のような水面 → 流れ星が落ちて、波紋がひろがる → 水から星がのぼって、線でつながり、立ち上がる馬の星座になる
//       → 体に銀河が満ちて、水の上を走りだす → 光の翼をひろげて、大きな月の前で跳ぶ → 星の粉にほどけて、レース名になる（ここから先は g1-stage.js と同じ）
// ・g1-stage.js の createG1({ scene:'star' }) から呼ばれる。動きはぜんぶ「はじまってからの秒」だけで決まる（draw(t) でいつでも同じ絵）
// ・水面の映りこみ：世界（world）を上下さかさまにして、同じカメラで小さく描く → 水の板が、その絵を自分の画面の場所で読む（波のぶんだけずらす）
// ・絵・形はすべて、ここで計算して作るオリジナル。馬の形と動きは g1-horse.js と同じ（騎手と馬具は出さない）
import { Rig, SKIN, STRIDE, PH } from './g1-horse.js';

/** できごとの時刻（秒）。drop＝流れ星が水に着く・form＝星座がつながりはじめる・fill＝体が満ちる・land＝前脚が水に着く・run＝走りだす・slow＝ゆっくりになる・again＝2回目からの始まり */
export const AT = { drop: 0.92, form: 0.98, fill: 1.95, land: 2.95, run: 3.0, slow: 4.2, burst: 4.95, hit: 5.65, again: 1.75 };

/* 星座の星：[骨, x, y, z]（形はもとの立ち姿の場所）。脚は左右 */
const LEG = (s) => { const f = s > 0 ? 5 : 9, h = s > 0 ? 13 : 17; return [[f, 0.43, 0.97, 0.13 * s], [f + 1, 0.476, 0.545, 0.13 * s], [f + 2, 0.466, 0.225, 0.12 * s], [f + 3, 0.57, 0.03, 0.12 * s], [h, -0.43, 0.985, 0.16 * s], [h + 1, -0.735, 0.585, 0.15 * s], [h + 2, -0.683, 0.225, 0.15 * s], [h + 3, -0.6, 0.03, 0.15 * s]]; };
const STAR = [[4, 1.83, 1.53, 0], [4, 1.47, 1.60, 0], [4, 1.46, 1.89, 0], [4, 1.36, 2.09, 0.05], [3, 1.24, 1.90, 0], [3, 0.98, 1.77, 0], [2, 0.72, 1.665, 0], [0, 0.42, 1.60, 0], [0, -0.04, 1.53, 0], [1, -0.44, 1.56, 0], [1, -0.72, 1.54, 0], [1, -0.94, 1.44, 0],   // 0〜11 鼻 あご ひたい 耳 うなじ たてがみ2 き甲 背 腰 しり 尾の付け根
  [27, -1.22, 1.44, 0], [27, -1.52, 1.30, 0], [27, -1.80, 1.08, 0], [2, 0.98, 1.44, 0], [0, 0.76, 1.17, 0], [0, 0.34, 0.93, 0], [1, -0.34, 1.05, 0],   // 12〜18 尾3 のど 胸 わき ひばら
  ...LEG(1), ...LEG(-1)];   // 19〜26 左の脚 27〜34 右の脚
const LINK = [[0, 2], [0, 1], [2, 3], [3, 4], [2, 4], [1, 15], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [15, 16], [6, 16], [16, 17], [17, 18], [18, 9], [7, 17], [16, 19], [19, 20], [20, 21], [21, 22], [17, 27], [27, 28], [28, 29], [29, 30], [10, 23], [18, 23], [23, 24], [24, 25], [25, 26], [18, 31], [31, 32], [32, 33], [33, 34]];

export async function build(K) {
  const { T, V, TAU, clamp, ss, mix, bg, bc, U, mat, ADD, V_UV, Q, rnd, hd, sow, cloud, NP, breathe, R3, pass, fsMat, half, view } = K, q0 = K.q, PT = Q[q0].pt;
  const world = new T.Group(); bg.add(world);   // 水に映るもの
  const HX = -0.6, NRP = 12, SPD = 17;          // HX＝流れ星が落ちる所（立ち上がる馬の後ろ足）・NRP＝波紋の数
  const rig = new Rig(0);
  const S = {
    uNb: { value: null }, uC1: { value: new T.Color() }, uC2: { value: new T.Color() }, uC3: { value: new T.Color() }, uMc: { value: new T.Color() }, uMoon: { value: V(-0.5, 0.29, -0.81) }, uSk: { value: 1 },
    uFill: { value: 0 }, uDis: { value: 0 }, uStar: { value: 0 }, uRate: { value: 0 }, uFlow: { value: V(-1, 0, 0) }, uRp: { value: new Float32Array(NRP * 4) }, uBn: { value: rig.u },
  };   // uC1〜3＝空と星雲の色・uMc＝月の色・uSk＝空の明るさ・uFill＝体が満ちるぐあい・uDis＝ほどけるぐあい・uStar＝星の光になるぐあい・uRate＝走る速さのわりあい・uFlow＝毛のなびく向き・uRp＝波紋（x・z・たってからの秒・強さ）
  const HEAD = `uniform sampler2D uNb; uniform vec3 uC1,uC2,uC3,uMc,uMoon,uFlow; uniform float uSk,uFill,uDis,uStar,uRate; uniform vec4 uRp[${NRP}];
  float fb2(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+19.)*.16; }
  float sq(float x){ return x*x; }
  vec2 cx(vec2 a,vec2 b){ return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
  `;
  const GLOW = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };   // 光る膜：重なっても、色 c より明るくならない
  const M = (o) => mat({ ...o, uniforms: { ...S, ...(o.uniforms || {}) }, vertexShader: HEAD + o.vertexShader, fragmentShader: HEAD + o.fragmentShader });

  /* ───────── 空 ───────── */
  // 星雲と天の川の濃さを、はじめに1枚の絵にしておく（毎回計算すると重いので）。R・G＝星雲2つ・B＝天の川・A＝暗いすじ
  const mw = V(-0.5, 0.3, -0.81).normalize(), pole = mw.clone().cross(V(0.62, 0.74, -0.25)).normalize();
  const rtN = new T.WebGLRenderTarget(q0 ? 1024 : 640, q0 ? 512 : 320, { depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.MirroredRepeatWrapping });
  const mN = fsMat({ pole: { value: pole } }, `uniform vec3 pole;
   float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
   float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
   float fb(vec3 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+vec3(17.1,9.2,5.7); a*=.5; } return s; }
   void main(){ float u=(vUv.x-.5)*6.2831853, w=(vUv.y-.5)*3.1415927; vec3 d=vec3(sin(u)*cos(w),sin(w),-cos(u)*cos(w)); vec3 q=vec3(fb(d*2.1+3.),fb(d*2.1+11.),fb(d*2.1+23.))-.5;
    float a=fb(d*2.4+q*2.6+5.), b=fb(d*3.1+q.zxy*3.+40.), pd=dot(d,pole)+q.x*.16, band=exp(-pd*pd*26.), c=fb(d*6.+q*2.+9.), l=fb(d*8.+q*3.+60.);
    gl_FragColor=vec4(smoothstep(.40,.72,a),smoothstep(.42,.74,b),band*smoothstep(.22,.70,c),smoothstep(.44,.60,l)*exp(-(pd-.015)*(pd-.015)*81.)); }`);
  pass(mN, rtN); R3.setRenderTarget(null); mN.dispose(); S.uNb.value = rtN.texture;
  await breathe();
  const EQ = 'vec4 neb(vec3 d){ return texture2D(uNb,vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5)); }';
  const skyG = new T.Group(); world.add(skyG);
  const sky = new T.Mesh(new T.SphereGeometry(200, 32, 20), M({ side: T.DoubleSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vD; ${EQ} void main(){ vec3 d=normalize(vD); d.y=abs(d.y); float y=d.y; vec4 n=neb(d);
    vec3 c=mix(uC1*1.25,uC1*.30,smoothstep(0.,.5,y));
    c+=(uC2*(n.r*n.r*.44+n.r*n.g*.36)+uC3*n.g*n.g*.36)*(.35+.65*smoothstep(.0,.30,y));                                                                    // 星雲
    c+=(vec3(.16,.19,.32)+uC2*.45+met(vec3(.16,.11,.045)))*n.b*n.b*(1.-.88*n.a)*.72*smoothstep(.02,.34,y); c*=1.-.55*n.a;                               // 天の川と暗いすじ
    float la=asin(min(y,.9999)), th=atan(d.x,-d.z); for(int i=0;i<2;i++){ float N=205.+185.*float(i), ro=floor(la*N); vec2 g=vec2(th*cos((ro+.5)/N)*N+h11(ro+float(i)*50.)*30.,la*N); vec2 ce=vec2(floor(g.x),ro+float(i)*700.); float s=h21(ce), z=fract(s*61.); vec2 o=fract(g)-.5-(vec2(fract(s*17.),fract(s*29.))-.5)*.62; c+=mix(vec3(.62,.74,1.),vec3(1.,.9,.74),fract(s*7.))*step(.74-.30*n.b,s)*smoothstep(.17+.10*z,.0,length(o))*(.05+.62*z*z*z*z)*smoothstep(.0,.12,y); }   // こまかい星
    c*=.50+.50*smoothstep(.0,.30,y); c+=(uB*.12+uC2*.42)*exp(-y*30.)*.34; float m=max(dot(d,uMoon),0.); c+=met(uMc)*(.085*pow(m,60.)+.022*pow(m,10.));                // 水平線と、月のまわり
    gl_FragColor=vec4(c*uSk*uDim,1.); }` }));
  sky.renderOrder = -5; skyG.add(sky);
  // 星（大きいものほど少ない。天の川のあたりに多い）
  const NS = Math.round(2600 * (0.4 + 0.6 * PT)), starG = cloud(NS, (p) => {
    for (let i = 0; i < NS; i++) { let d, n = 0; do { const a = rnd() * TAU, y = rnd(); d = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); } while (rnd() > 0.34 + 0.66 * Math.exp(-((d.dot(pole) * 5) ** 2)) && n++ < 6); d.multiplyScalar(186).toArray(p, i * 3); }
  });
  const uMs = { value: 1 }, stars = new T.Points(starG, M({ ...ADD, uniforms: { uMs }, vertexShader: `attribute vec4 aS; varying vec3 vC; varying float vK; uniform float uMs; void main(){ vec3 d=normalize(position); float g=pow(aS.x,9.), tw=.70+.30*sin(uT*(1.5+5.*aS.y)+aS.z*60.), md=acos(clamp(dot(d,uMoon),-1.,1.))/uMs;
    vC=mix(mix(vec3(.62,.76,1.25),vec3(1.15,1.12,1.05),aS.w),met(vec3(1.35,.95,.55)),step(.84,aS.w))*(.30+2.8*g)*tw*smoothstep(.145,.20,md)*smoothstep(.004,.07,d.y)*uSk*uDim; vK=g; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=clamp((.0021+.017*g)*uPx,1.4,44.); }`,
    fragmentShader: 'varying vec3 vC; varying float vK; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float r=length(p); float a=exp(-r*r*(6.+14.*vK))+vK*.8*(exp(-abs(p.x)*20.)*exp(-abs(p.y)*2.8)+exp(-abs(p.y)*20.)*exp(-abs(p.x)*2.8)); gl_FragColor=vec4(vC*a*smoothstep(1.,.6,r),1.); }' }));
  stars.frustumCulled = false; stars.renderOrder = -4; skyG.add(stars);
  // 月（半径1の円と、まわりの光）
  const uMk = { value: 1 }, MR = 25.5 * 8 / 2, moon = new T.Mesh(new T.PlaneGeometry(1, 1), M({ ...ADD, vertexShader: V_UV, uniforms: { uMk }, fragmentShader: `varying vec2 vUv; uniform float uMk; void main(){ vec2 p=(vUv-.5)*8.; float r=length(p), z=sqrt(max(0.,1.-r*r)); vec2 s=p*(1.+.35*(1.-z));
    vec2 w=vec2(fb2(s*2.3+11.),fb2(s*2.3+31.))-.5; float sa=fb2(s*1.3+w*1.7+vec2(6.3,2.2)), sb=fb2(s*3.4+w*2.2+vec2(21.,5.)), sea=smoothstep(.40,.64,sa*.74+sb*.26)*(.72+.42*sb)*smoothstep(1.02,.72,r+.18*(sb-.5)), cr=0.; for(int i=0;i<3;i++){ float k=3.+4.*float(i); vec2 g=s*k+float(i)*9.7, c=floor(g); float h=h21(c); vec2 o=fract(g)-.5-(vec2(h,fract(h*13.))-.5)*.5; float R=.12+.20*fract(h*29.), d=length(o); cr+=(exp(-sq((d-R)*13.))*.42-smoothstep(R,R*.3,d)*.38)*step(.62,fract(h*7.))*fract(h*3.)/(1.+float(i)*.6); }
    vec3 disc=met(uMc)*(.86-.46*sea+.16*(sb-.5)+cr*.20)*(.40+.60*pow(max(z,.0001),.45))*(.93+.14*vn(s*30.));
    float halo=(.30*exp(-(r-1.)*5.)+.085*exp(-(r-1.)*1.25))*smoothstep(4.,2.4,r); gl_FragColor=vec4(mix(met(uMc)*halo,disc,smoothstep(1.006,.985,r))*uSk*uMk*mix(.3,1.,uDim),1.); }` }));
  moon.scale.setScalar(MR); moon.renderOrder = -3; skyG.add(moon);   // 見かけの半径は 8 度あまり
  // オーロラ
  const uAu = { value: 0 }, uA1 = { value: new T.Color() }, uA2 = { value: new T.Color() };
  const aur = new T.InstancedMesh(new T.PlaneGeometry(1, 1, 90, 1), M({ ...ADD, side: T.DoubleSide, uniforms: { uAu, uA1, uA2 }, vertexShader: `varying vec2 vS; varying float vI; void main(){ float i=float(gl_InstanceID), s=uv.x*2.-1.; vS=vec2(s,uv.y); vI=i;
    float x=s*118.-34.-10.*i, z=-104.-9.*i+sin(s*3.1+i*2.+uT*.22)*17.+sin(s*8.-uT*.31+i)*5., y=15.+7.*i+sin(s*2.3+i*1.7+uT*.2)*6.+uv.y*(30.+9.*sin(i*2.+s*2.)); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(x,y,z,1.); }`,
    fragmentShader: `uniform float uAu; uniform vec3 uA1,uA2; varying vec2 vS; varying float vI; void main(){ float s=vS.x*20.+vI*7., v=clamp(vS.y,0.,1.); float r=vn(vec2(s*1.3+uT*.30,vI))*.5+vn(vec2(s*5.-uT*.55,vI+4.))*.5; float lo=.02+.22*vn(vec2(s*.8-uT*.2,vI+9.)); float a=smoothstep(lo,lo+.16,v)*exp(-(v-lo)*3.6)*(1.-v)*(.02+2.1*pow(r,3.2))*smoothstep(1.,.45,abs(vS.x));
    gl_FragColor=vec4(mix(uA1,uA2,smoothstep(lo+.05,.60,v))*a*uAu*uDim*.95,1.); }` }), 3);
  aur.frustumCulled = false; aur.renderOrder = -2; skyG.add(aur);
  // うしろを流れる、ほかの流れ星
  const uMe = { value: 0 }, met3 = new T.InstancedMesh(new T.PlaneGeometry(1, 1), M({ ...ADD, uniforms: { uMe }, vertexShader: `varying vec2 vUv; varying float vA; uniform float uMe; void main(){ vUv=uv; float i=float(gl_InstanceID), T0=uT*.62+i*.83, n=floor(T0/2.6), k=(T0-n*2.6)/.62, h=h11(n*7.+i*3.+2.), g=h11(n*3.+i*11.+5.);
    vec3 a=normalize(vec3(-.95+.9*h,.34+.42*g,-.85)), d=normalize(vec3(.62,-.42,.10)); vec4 A=projectionMatrix*modelViewMatrix*vec4((a+d*k*.42)*170.,1.), B=projectionMatrix*modelViewMatrix*vec4((a+d*(k*.42-.13))*170.,1.); vec2 as=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.), t=normalize((A.xy/A.w-B.xy/B.w)*as); vec4 p=mix(B,A,uv.x); p.xy+=vec2(-t.y,t.x)*(uv.y-.5)*.010/as*p.w; vA=step(k,1.)*sin(clamp(k,0.,1.)*3.1416)*(i<2.5?step(.35,h11(n+i*17.)):uMe); gl_Position=p; }`,
    fragmentShader: 'varying vec2 vUv; varying float vA; void main(){ float y=(vUv.y-.5)*2.; gl_FragColor=vec4(vec3(1.1,1.2,1.5)*exp(-y*y*14.)*pow(clamp(vUv.x,0.,1.),2.5)*vA*1.5*uSk*mix(.7,1.,uDim),1.); }' }), 9);
  met3.frustumCulled = false; met3.renderOrder = -1; skyG.add(met3);
  await breathe();

  /* ───────── 水面 ───────── */
  let rtR = null; const uRf = { value: null }, uRs = { value: new T.Vector2(1, 1) };
  const water = new T.Mesh(new T.PlaneGeometry(520, 520), M({ uniforms: { uRf, uRs }, vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vP; uniform sampler2D uRf; uniform vec2 uRs; void main(){ vec3 d=vP-cameraPosition; float L=length(d); vec3 v=-d/L; vec2 p=vec2(vP.x+uRun,vP.z), n=vec2(0.); float nr=exp(-L*.045);
    n+=(vec2(vn(p*.9+uT*.35),vn(p*.9+31.-uT*.30))-.5)*.075; n+=(vec2(vn(p*3.4-uT*.7),vn(p*3.4+13.+uT*.6))-.5)*.060*nr; n+=(vec2(vn(p*11.+uT),vn(p*11.+5.-uT*1.2))-.5)*.030*nr*nr;
    float gl=0., cr=0.; for(int i=0;i<${NRP};i++){ vec4 r=uRp[i]; if(r.w<=0.) continue; vec2 o=vP.xz-r.xy; float D=length(o)+1e-4, a=r.z, R=.10+a*(2.1+.7*r.w)-a*a*.30, w=.055+a*.105, f=exp(-a*(2.3-.42*r.w))*r.w;
      for(int j=0;j<4;j++){ if(j>1&&r.w<1.) break; float x=(D-R*(1.-(r.w<1.?.34:.19)*float(j)))/w, e=exp(-x*x)*f*(1.-(r.w<1.?.55:.24)*float(j)); n+=o/D*(-x)*e*.30; gl+=exp(-x*x*5.)*e; } cr+=exp(-D*D/(.03+a*1.2))*f*exp(-a*7.); }
    vec3 N=normalize(vec3(n.x,1.,n.y)), q=(viewMatrix*vec4(n.x,0.,n.y,0.)).xyz; vec2 uv=gl_FragCoord.xy/uRs; vec2 of=vec2(q.x,q.y*.9-q.z*.35)*(.10+.32/(1.+L*.22)); of.y=min(of.y,uv.y);
    vec3 c=texture2D(uRf,clamp(uv+of,.002,.998)).rgb; float F=.36+.64*pow(1.-max(v.y,0.),3.);
    c=c*F*vec3(.92,.96,1.04)+uC1*.30*(1.-F);
    vec3 r=reflect(-v,N); r.y=abs(r.y); float sp=max(dot(r,uMoon),0.); c+=met(uMc)*(pow(sp,900.)*3.2+pow(sp,90.)*.05)*uSk*uDim;                      // 月の道
    vec2 sg=p*vec2(5.,9.); float sh=h21(floor(sg)); c+=met(uMc)*step(.985,sh)*smoothstep(.35,.0,length(fract(sg)-.5))*pow(.5+.5*sin(uT*3.+sh*300.),8.)*nr*.9*uDim*uSk;   // きらめき
    c+=(mix(met(vec3(1.5,1.,.46)),uB*1.35,.45)*gl*.72+met(vec3(2.2,1.7,1.))*cr*.9)*mix(.35,1.,uDim);                                          // 光る波紋
    gl_FragColor=vec4(c,1.); }` }));
  water.rotation.x = -Math.PI / 2; bg.add(water);
  // しずく・光の柱（できごとごと）
  const ND = Math.round(64 * PT + 16), dropG = cloud(NRP * ND, (p) => { for (let i = 0; i < NRP * ND; i++) p[i * 3] = (i / ND) | 0; });
  const drops = new T.Points(dropG, M({ ...ADD, vertexShader: `attribute vec4 aS; varying float vA; void main(){ vec4 r=uRp[int(position.x+.5)]; float a=r.z, w=r.w, th=aS.x*6.2831853, k=.15+1.25*aS.y*aS.y; vec3 v=vec3(cos(th)*(.25+1.1*aS.z)*k,.55+3.2*aS.w*(.35+.65*aS.y),sin(th)*(.25+1.1*aS.z)*k)*(.52+.42*w); v.x-=uRate*(1.+5.*aS.y*aS.z);
    vec3 p=vec3(r.x,0.,r.y)+v*a-vec3(0.,3.6*a*a,0.); vA=step(.001,w)*step(0.,p.y)*exp(-a*2.6)*(.3+.7*aS.z*aS.z)*min(w,1.4)*step(a,2.); vec4 m=viewMatrix*modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp((.014+.050*aS.z*aS.z*aS.z)*(.7+.3*w)*uPx/-m.z,1.,30.); }`,
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(mix(met(vec3(1.6,1.05,.45)),vec3(1.5,1.7,2.),.45)*a*a*vA*2.2,1.); }' }));
  drops.frustumCulled = false; world.add(drops);
  const uPi = { value: 0 }, pillar = new T.Mesh(new T.PlaneGeometry(7, 16), M({ ...ADD, uniforms: { uPi }, vertexShader: V_UV, fragmentShader: 'varying vec2 vUv; uniform float uPi; void main(){ float x=abs(vUv.x-.5)*7., y=clamp(vUv.y,0.,1.); float a=(exp(-x*(15.-6.*uPi))*1.3+exp(-x*2.4)*.10)*pow(1.-y,2.2); gl_FragColor=vec4(mix(met(vec3(1.7,1.2,.6)),vec3(1.4,1.6,2.),.4)*a*uPi*1.3,1.); }' }));
  pillar.position.set(HX, 8, 0); world.add(pillar);
  await breathe();

  /* ───────── 光の線（星座・流れ星） ───────── iA → iB へ、iK＝太さ・明るさ・のび・たね */
  const lineGeo = (n) => {
    const g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv;
    for (const [k, s] of [['iA', 3], ['iB', 3], ['iK', 4]]) { const a = new T.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = n; return g;
  };
  const lineMat = (col, back) => M({ ...ADD, depthTest: !!back, vertexShader: `attribute vec3 iA,iB; attribute vec4 iK; varying vec2 vUv; varying vec4 vK; void main(){ vUv=uv; vK=iK; vec4 a=projectionMatrix*modelViewMatrix*vec4(iA,1.), b=projectionMatrix*modelViewMatrix*vec4(mix(iA,iB,iK.z),1.); vec2 as=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.), d=(b.xy/b.w-a.xy/a.w)*as; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); vec4 p=mix(a,b,uv.x); p.xy+=(vec2(-d.y,d.x)*(uv.y-.5)*2.+d*(uv.x-.5)*.6)*iK.x/as*p.w; gl_Position=p; }`,
    fragmentShader: `varying vec2 vUv; varying vec4 vK; void main(){ float y=(vUv.y-.5)*2., e=smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x); float g=exp(-y*y*11.)*.34+exp(-y*y*130.)*1.25; float run=exp(-sq((fract(vUv.x*.5-uT*.55+vK.w)-.5)*9.)); gl_FragColor=vec4(${col}*g*e*vK.y*(.75+1.1*run)*step(.001,vK.z),1.); }` });
  const nodeGeo = (n) => { const g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['aK', 3]]) { const a = new T.BufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } return g; };
  const nodeMat = (back) => M({ ...ADD, depthTest: !!back, vertexShader: 'attribute vec3 aK; varying vec2 vK; void main(){ vK=aK.yz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(aK.x*uPx/-m.z,2.,90.); }',
    fragmentShader: 'varying vec2 vK; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float r=length(p); float a=exp(-r*r*34.)*2.4+exp(-r*r*7.)*.34+(exp(-abs(p.x)*24.)*exp(-abs(p.y)*3.2)+exp(-abs(p.y)*24.)*exp(-abs(p.x)*3.2))*.85; gl_FragColor=vec4(mix(met(vec3(1.5,1.1,.62)),vec3(1.05,1.25,1.65),vK.y)*a*smoothstep(1.,.6,r)*vK.x,1.); }' });
  const LCOL = 'mix(met(vec3(1.25,.90,.46)),mix(vec3(.62,.86,1.45),uB*1.15,.35),.50)';
  /** 星座（34の星と線）。world では馬の動きといっしょに動き、題名の画面では、うしろに大きく残る */
  function chart(back) {
    const g = new T.Group(), L = new T.Mesh(lineGeo(LINK.length), lineMat(LCOL, back)), N = new T.Points(nodeGeo(STAR.length), nodeMat(back)); L.frustumCulled = N.frustumCulled = false; g.add(L, N);
    const sd = STAR.map(() => rnd()), P = STAR.map(() => V());
    return { g, P,
      /** r＝馬の骨・at(i)＝星 i のできぐあい（0〜1）・ln(k)＝線 k ののび・a＝明るさ・sz＝星の大きさ・w＝線の太さ */
      put(r, at, ln, a, sz, w, from) {
        const p = N.geometry.attributes.position, k = N.geometry.attributes.aK, A = L.geometry.attributes.iA, B = L.geometry.attributes.iB, I = L.geometry.attributes.iK;
        STAR.forEach(([b, x, y, z], i) => { const c = r.at(b, [x, y]), e = at(i); P[i].set(c[0], c[1], z); if (from && e < 1) { const m = 1 - (1 - e) ** 3; P[i].lerpVectors(from(i, sd[i]), P[i], m); } p.setXYZ(i, P[i].x, P[i].y, P[i].z); k.setXYZ(i, sz * (0.75 + 0.6 * sd[i]) * (1 + 1.4 * Math.sin(Math.PI * clamp(e))), a * clamp(e * 3), sd[i]); });
        LINK.forEach(([i, j], n) => { const e = ln(n), o = e < 0; A.setXYZ(n, ...P[o ? j : i].toArray()); B.setXYZ(n, ...P[o ? i : j].toArray()); I.setXYZW(n, w, a, Math.abs(e), sd[n % sd.length]); });
        p.needsUpdate = k.needsUpdate = A.needsUpdate = B.needsUpdate = I.needsUpdate = true;
      } };
  }
  // できる順番：後ろ足（水の上）から、つながっている順に
  const order = STAR.map(() => 9), from = LINK.map(() => 1), len = (i, j) => Math.hypot(STAR[i][1] - STAR[j][1], STAR[i][2] - STAR[j][2]);
  { const open = [26, 34]; open.forEach((i) => { order[i] = 0; }); while (open.length) { const i = open.sort((a, b) => order[a] - order[b]).shift(); LINK.forEach(([a, b], n) => { const j = a === i ? b : b === i ? a : -1; if (j < 0) return; const d = order[i] + len(i, j); if (d < order[j] - 1e-6) { order[j] = d; open.push(j); } }); } LINK.forEach(([a, b], n) => { from[n] = order[a] <= order[b] ? 1 : -1; }); }
  const far = Math.max(...order), OT = (i) => AT.form + 0.10 + (order[i] / far) * 0.86;   // 星 i がともる時刻
  const con = chart(); world.add(con.g); con.g.renderOrder = 4;
  // 落ちてくる流れ星
  const fallL = new T.Mesh(lineGeo(2), lineMat('mix(met(vec3(1.7,1.25,.66)),vec3(1.3,1.5,1.9),.35)*pow(clamp(vUv.x,0.,1.),2.2)*2.2')), fallN = new T.Points(nodeGeo(1), nodeMat()); fallL.frustumCulled = fallN.frustumCulled = false; world.add(fallL, fallN);
  await breathe();

  /* ───────── 銀河の馬 ───────── */
  const horseG = new T.BufferGeometry(), keep = new Set([0, 1, 2, 11]), ix = []; for (let i = 0; i < hd.idx.length; i += 3) if (keep.has(hd.bone[hd.idx[i] * 4 + 3])) ix.push(hd.idx[i], hd.idx[i + 1], hd.idx[i + 2]);   // 体・毛・ひづめ・目だけ
  horseG.setAttribute('position', new T.BufferAttribute(hd.pos, 3)); horseG.setAttribute('normal', new T.BufferAttribute(hd.nrm, 4, true)); horseG.setAttribute('aB', new T.BufferAttribute(hd.bone, 4)); horseG.setAttribute('aW', new T.BufferAttribute(hd.wt, 4, true)); horseG.setAttribute('aT', new T.BufferAttribute(hd.uv, 2, true)); horseG.setIndex(ix);
  const DISS = 'float dn=1.; if(uDis>.001){ dn=(vn(b.xy*15.+b.z*11.)*.6+vn(b.xy*41.-b.z*23.)*.4)*.36+.64*clamp((b.x+1.7)/3.6,0.,1.)-uDis*1.04; if(dn<0.) discard; }';
  const body = new T.Mesh(horseG, M({ vertexShader: SKIN + `attribute vec2 aT; varying vec3 vN,vW,vB; varying vec2 vT; varying float vAo; flat varying float vM; void main(){ vec3 p=position,n=normal; float m=aB.w;
      if(m>.5&&m<1.5){ float s=aT.x, w=uT*9.+aT.y*41., k=s*s*(p.x<-.7?1.6:1.); p.y+=(sin(w-s*5.5)+.5*sin(w*1.9-s*9.))*.030*k; p.z+=(sin(w*.8-s*4.2+aT.y*9.)+.4)*.036*k*(p.z<0.?-1.:1.); }
      vB=position; vT=aT; vAo=aW.z; vM=m; skin(p,n); vec4 w4=modelMatrix*vec4(p,1.); vW=w4.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w4; }`,
    fragmentShader: `varying vec3 vN,vW,vB; varying vec2 vT; varying float vAo; flat varying float vM; void main(){ int m=int(vM+.5); vec3 n=normalize(vN),v=normalize(cameraPosition-vW),b=vB; float nv=max(dot(n,v),0.),f=1.-nv,ao=vAo;
      float dd=length((b.xy-vec2(-.6,.0))*vec2(.62,1.))+vn(b.xy*8.+b.z*5.)*.26+vn(b.xy*23.-b.z*9.)*.10, fe=uFill*3.3-dd; if(fe<0.) discard; ${DISS}   // 水面から上へ、体が満ちる
      vec3 r=reflect(-v,n); vec2 s=b.xy*.34+b.z*.16+r.xy*.060+vec2(uT*.010,0.); s+=(vec2(fb2(b.xy*3.1+b.z*2.),fb2(b.yx*3.3+9.))-.5)*.16; vec4 nb=texture2D(uNb,s*vec2(1.0,1.5)+vec2(.18,.55)), nc=texture2D(uNb,s*vec2(2.6,3.4)-vec2(uT*.006,.3));
      vec3 c=uC1*.45+uC2*(.05+1.15*nb.r*nb.r*(.35+1.1*nc.r)+.45*nc.g*nc.g*nb.g)+uC3*(.10+1.5*nb.g*nb.g*(.35+nc.g))+(vec3(.20,.26,.50)+met(vec3(.26,.16,.05)))*(nb.b*nb.b*.9+.40*nc.r*nc.r*nc.g);
      for(int i=0;i<2;i++){ vec2 g=(b.xy+b.z*.35+r.xy*(.05+.07*float(i)))*(24.+21.*float(i)); float h=h21(floor(g)+float(i)*31.); vec2 o=fract(g)-.5-(vec2(h,fract(h*17.))-.5)*.62; c+=mix(vec3(1.1,1.25,1.6),met(vec3(1.7,1.2,.6)),step(.6,fract(h*53.)))*step(.70,fract(h*7.))*smoothstep(.20,.0,length(o))*(.35+.65*pow(.5+.5*sin(uT*(2.+4.*fract(h*3.))+h*90.),2.))*1.7; }   // 体の中の星
      vec3 l2=normalize(vec3(.45,.72,.55)); float d2=max(dot(n,l2)*.65+.35,0.); c*=(.34+.95*d2*d2)*mix(.45,1.,ao);
      vec3 h2=normalize(l2+v), hm=normalize(uMoon+v); c+=vec3(1.05,1.15,1.35)*pow(max(dot(n,h2),0.),54.)*.62*ao; vec3 g1=met(vec3(1.55,1.02,.46));
      c+=mix(g1,uB*1.35,.30)*pow(f,2.7)*(.45+1.25*smoothstep(-.45,.7,dot(n,normalize(uMoon+vec3(0.,.55,0.)))))*1.15+vec3(.95,1.15,1.5)*pow(f,6.)*.85+met(uMc)*pow(max(dot(n,hm),0.),22.)*.35;   // 光のふち
      if(m==1){ c=mix(g1*1.05,mix(uB*1.2,uC3*2.,.5),vT.x)*(.22+.95*vn(vec2(vT.y*97.,vT.x*2.5)))*(.45+.8*f); } else if(m==2) c=met(goldOf(n,v))*1.1; else if(m==11) c=vec3(2.6,2.5,2.2);
      c+=met(vec3(4.4,2.7,1.1))*exp(-fe*8.)*step(uFill,.999)+mix(g1,vec3(1.2,1.3,1.6),.4)*uStar*(.35+1.2*pow(f,1.6)); if(uDis>.001) c+=met(vec3(5.,2.8,1.))*exp(-dn*34.);
      gl_FragColor=vec4(c,1.); }` }));
  body.frustumCulled = false;
  const root = new T.Group(); root.add(body); world.add(root);
  // 体からこぼれる星の粉（ほどけるときは、この場所から文字へ飛ぶ）
  const seeds = sow(Math.round(NP * PT)), dust = new T.Points(seeds, M({ ...ADD, vertexShader: SKIN + `attribute vec4 aS; varying float vA,vC; void main(){ vec3 q=position,n=vec3(0.,1.,0.); skin(q,n); vec4 w=modelMatrix*vec4(q,1.); float up=sign(modelMatrix[1].y), age=fract(uT*(.55+.5*aS.w)+aS.x), tr=step(.45,aS.y);
      w.x-=tr*age*(.15+uRate*(1.4+3.2*aS.z)); w.y+=up*tr*(age*(.55*aS.w-.05)+.07*sin(uT*7.+aS.x*40.)*age); w.z+=tr*age*(aS.z-.5)*.9;
      float dd=length((position.xy-vec2(-.6,.0))*vec2(.62,1.)), on=smoothstep(0.,.18,uFill*3.3-dd); vA=mix(.16+.75*step(.95,aS.w)*pow(.5+.5*sin(uT*9.+aS.x*80.),3.),pow(1.-age,1.7)*.62,tr)*on*(1.-uDis); vC=aS.z; vec4 m=viewMatrix*w; gl_Position=projectionMatrix*m; gl_PointSize=clamp(.034*(.40+aS.w*.95)*uPx/-m.z,1.,44.); }`,
    fragmentShader: 'varying float vA,vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(mix(met(vec3(1.6,1.0,.42)),mix(vec3(1.1,1.3,1.8),uB*1.6,.35),vC)*a*a*vA,1.); }' }));
  dust.frustumCulled = false; root.add(dust);

  /* なびく光のたてがみと尾：1本＝リボン。根元は骨について動き、先は uFlow の向きへ流れる */
  const HS = 15, NM = Math.round(46 * (0.5 + 0.5 * PT)), NTL = Math.round(38 * (0.5 + 0.5 * PT)), NH = NM + NTL;
  const hairG = new T.BufferGeometry(); {
    const P = [], B = [], W = [], H = [], I = [];   // H＝先までの場所・左右・長さ・たね
    const CR = [[1.33, 1.93, 4, 3], [1.18, 1.875, 3, 4], [0.98, 1.785, 3, 2], [0.76, 1.68, 2, 0], [0.52, 1.61, 0, 2]];
    for (let i = 0; i < NH; i++) {
      const tail = i >= NM, u = tail ? rnd() : (i + rnd()) / NM, k = u * (CR.length - 1), j = Math.min(CR.length - 2, k | 0), f = k - j, a = CR[j], b = CR[j + 1], s = rnd();
      const x = tail ? -0.95 - 0.03 * u : mix(a[0], b[0], f), y = tail ? 1.475 - 0.075 * u : mix(a[1], b[1], f) - 0.01, z = (rnd() - 0.5) * (tail ? 0.075 : 0.045), L = tail ? 1.15 + 0.75 * rnd() : (0.42 + 0.30 * rnd()) * (0.75 + 0.5 * Math.sin(Math.PI * u)), at = P.length / 3;
      const bn = tail ? [1, 27, 1] : f < 0.5 ? [a[2], b[2], a[2]] : [b[2], a[2], b[2]], w0 = tail ? 0.35 : f < 0.5 ? 1 - f : f;
      for (let n = 0; n <= HS; n++) for (const e of [-1, 1]) { P.push(x, y, z); B.push(bn[0], bn[1], bn[2], tail ? 1 : 0); W.push(Math.round(w0 * 255), 255 - Math.round(w0 * 255), 0, 0); H.push(n / HS, e, L, s); }
      for (let n = 0; n < HS; n++) { const o = at + n * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    hairG.setAttribute('position', new T.Float32BufferAttribute(P, 3)); hairG.setAttribute('aB', new T.Uint8BufferAttribute(B, 4)); hairG.setAttribute('aW', new T.Uint8BufferAttribute(W, 4, true)); hairG.setAttribute('aH', new T.Float32BufferAttribute(H, 4)); hairG.setIndex(I);
  }
  const hair = new T.Mesh(hairG, M({ ...GLOW, side: T.DoubleSide, vertexShader: SKIN + `attribute vec4 aH; varying vec3 vH; vec3 at(vec3 o,float s,float t){ float L=aH.z,e=aH.w,k=s*s*(1.5-.5*s), g=uT*(5.5+2.*e); vec3 up=mix(vec3(-.35,.80,(e-.5)*.7),vec3(-.95,.35,(e-.5)*.4),t); vec3 p=o+(up*(s-k)*.42+uFlow*k)*L;
      float am=L*k*(.13+.10*uRate); p.y+=(sin(g-s*6.5+e*17.)+.5*sin(g*1.7-s*11.+e*5.))*am*.8+(e-.5)*L*k*.42; p.z+=(sin(g*.8-s*5.+e*31.)*.8+(fract(e*7.)-.5)*1.7)*am+(fract(e*13.)-.5)*L*k*.35; p.x+=cos(g*.9-s*7.+e*11.)*am*.4; return p; }
    void main(){ vec3 q=position,n=vec3(0.,1.,0.); vec4 ab=aB; skin(q,n); float s=aH.x,t=aB.w; vec3 a=(modelMatrix*vec4(at(q,s,t),1.)).xyz, b=(modelMatrix*vec4(at(q,s+.04,t),1.)).xyz; vec3 sd=normalize(cross(b-a,cameraPosition-a)); float w=mix(.020,.030,t)*(.45+.9*fract(aH.w*29.))*pow(1.-s,.55)*(.55+1.4*s); a+=sd*aH.y*w; vH=vec3(s,aH.y,aH.w); gl_Position=projectionMatrix*viewMatrix*vec4(a,1.); }`,
    fragmentShader: `varying vec3 vH; void main(){ float s=clamp(vH.x,0.,1.),u=vH.y,e=vH.z; vec3 c=mix(met(vec3(1.5,.98,.42)),mix(uB*1.25,uC3*2.2+uC2,.55),smoothstep(.05,.85,s+.25*(e-.5))); float a=(exp(-u*u*3.)*.42+exp(-u*u*26.)*.55)*pow(1.-s,.8)*smoothstep(0.,.05,s); a*=.55+.9*exp(-sq((fract(s*.8-uT*(.7+.5*e)+e*9.)-.5)*5.));
      a=clamp(a*smoothstep(.55,.9,uFill)*smoothstep(1.,.35,uDis+s*.4),0.,1.); gl_FragColor=vec4(c*a,a*.75); }` }));
  hair.frustumCulled = false; root.add(hair);
  await breathe();

  /* 光の翼：羽根1枚＝細長い板。腕の曲線（肩 → 先）にそって3段にならべる */
  const uOp = { value: 0 }, uFp = { value: 0 }, FN = [26, 22, 20], wingG = new T.InstancedBufferGeometry(); {
    const b = new T.PlaneGeometry(1, 1, 2, 12), F = []; wingG.index = b.index; wingG.attributes.position = b.attributes.position; wingG.attributes.uv = b.attributes.uv;
    for (const sd of [-1, 1]) FN.forEach((n, r) => { for (let i = 0; i < n; i++) F.push(sd, (i + 0.5) / n, r, rnd()); });
    wingG.setAttribute('aF', new T.InstancedBufferAttribute(new Float32Array(F), 4)); wingG.instanceCount = F.length / 4;
  }
  const wing = new T.Mesh(wingG, M({ ...GLOW, side: T.DoubleSide, uniforms: { uOp, uFp }, vertexShader: `attribute vec4 aF; uniform vec4 uBn[28]; uniform float uOp,uFp; varying vec2 vF; varying vec3 vI;
      vec3 bz(float t,vec3 a,vec3 b,vec3 c,vec3 d){ float k=1.-t; return a*k*k*k+b*3.*k*k*t+c*3.*k*t*t+d*t*t*t; }
      vec3 arm(float t){ vec3 o=vec3(0.); return bz(t,o,mix(vec3(-.10,.22,.06),vec3(-.66,1.10,.50),uOp),mix(vec3(-.35,.25,.12),vec3(.92,1.86,1.26),uOp),mix(vec3(-.75,.05,.12),vec3(-.34,2.86,1.86),uOp)); }
      void main(){ float t=aF.y,r=aF.z,s=uv.y,e=aF.w; vec3 A=arm(t), tg=normalize(arm(min(t+.02,1.))-arm(max(t-.02,0.))); vec3 d=normalize(mix(mix(vec3(-1.,-.16,-.04),vec3(-.97,-.02,.26),smoothstep(0.,.55,t)),vec3(-.62,.72,.40),smoothstep(.45,1.,t))); d=normalize(mix(vec3(-1.,-.12,.03),d,uOp));
      vec3 sd=normalize(tg-d*dot(tg,d)), nn=normalize(cross(d,sd)); float L=mix(.86,1.98,smoothstep(0.,.72,t))*mix(1.,.80,smoothstep(.86,1.,t))*(r<.5?1.:r<1.5?.60:.34)*(.30+.70*uOp)*(.96+.08*e), w=(r<.5?.115:r<1.5?.105:.090)*(.55+.45*uOp);
      vec3 p=A+d*L*s+sd*(uv.x-.5)*2.*w+nn*(.02*r+.012*sin(uT*8.+t*9.+r*2.)*s)-vec3(0.,1.,0.)*.17*L*s*s*(1.-.6*t); p-=d*.05;
      float a=uFp,c=cos(a),n=sin(a); p.yz=vec2(p.y*c+p.z*n,p.z*c-p.y*n); p+=vec3(.22,1.50,.13); p.z*=aF.x; vec4 b=uBn[0]; p.xy=cx(cx(b.xy,b.xy),p.xy)+2.*cx(b.zw,b.xy); vF=vec2((uv.x-.5)*2.,s); vI=vec3(t,r,e); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uOp; varying vec2 vF; varying vec3 vI; void main(){ float s=clamp(vF.y,0.,1.),u=vF.x,w=smoothstep(-.02,.13,s)*pow(max(1.-pow(s,5.),0.),.5); float a=abs(u)/max(w,.001); if(a>1.) discard; float ed=smoothstep(.62,1.,a), sh=exp(-abs(u)*20.)*(1.-s*.6), bb=.72+.28*sin(s*150.*(1.-.45*step(.5,vI.y))+abs(u)*22.);
      vec3 c=mix(met(vec3(1.55,1.05,.50)),mix(uB*1.25,uC3*1.9+uC2*.8,.5),smoothstep(.1,1.,s*.75+.25*vI.x)); float k=(.17+.12*(1.-a)+.30*ed+.42*sh)*bb*(1.-.40*s)*(vI.y<.5?1.:vI.y<1.5?.95:1.15)*mix(.55,1.10,smoothstep(.0,.45,vI.x)); k+=.55*exp(-sq((s-uOp*1.35+.12)*7.))*(1.-uOp)*1.4;   // ひらくとき、光が先へ走る
      k=clamp(k*smoothstep(.02,.30,uOp)*(1.-smoothstep(0.,.75,uDis+s*.25*step(.001,uDis))),0.,1.); gl_FragColor=vec4(c*k,k*.92); }` }));
  wing.frustumCulled = false; root.add(wing);
  await breathe();

  /* ───────── 時刻 → 動き ───────── */
  // 馬の時間：止まっている → 走る → ゆっくり。表にしておく（走った長さは、いつも 17m × 馬の時間。だから足がすべらない）
  const STEP = 240, LEN = 14, gT = new Float32Array(STEP * LEN + 1), rate = (t) => (t < AT.burst ? ss(2.72, 3.04, t) * mix(1, 0.30, ss(AT.slow, AT.slow + 0.4, t)) : mix(0.30, 0.045, ss(0, 0.7, t - AT.burst)));
  for (let i = 1; i < gT.length; i++) gT[i] = gT[i - 1] + rate((i - 0.5) / STEP) / STEP;
  const gRaw = (t) => { const x = clamp(t, 0, LEN) * STEP, i = Math.min(gT.length - 2, x | 0); return mix(gT[i], gT[i + 1], x - i) + Math.max(0, t - LEN) * 0.045; };
  const G0 = 0.40 * STRIDE - gRaw(AT.land), gOf = (t) => gRaw(t) + G0;   // 前脚が水に着く時刻に、走り方の「前脚が着く」所が来るように
  const fall = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (1.6 - 0.6 * k * k); };
  const rearOf = (t) => 1 - Math.min(1, fall(2.50, AT.land, t)), leapOf = (t) => ss(4.28, 4.9, t) + 0.12 * ss(4.9, 5.4, t), yOf = (t) => 1.35 * ss(4.25, 5.45, t);
  // できごと（波紋・しずく）：[秒, x, z, 強さ]
  const EV = [[AT.drop, HX, 0, 2.6], [AT.land - 0.01, 0.82, 0.12, 1.7], [AT.land + 0.05, 0.62, -0.12, 1.5]];
  for (let t = AT.land + 0.1; t < 4.4; t += 1 / STEP) for (let k = 0; k < 4; k++) { const a = gOf(t) / STRIDE - PH[k], b = gOf(t + 1 / STEP) / STRIDE - PH[k]; if (Math.floor(a) !== Math.floor(b)) { rig.pose(gOf(t), 0, 0); const p = rig.at((k < 2 ? 5 : 13) + (k % 2) * 4 + 3, k < 2 ? [0.55, 0] : [-0.6, 0]); EV.push([t, p[0], (k % 2 ? -1 : 1) * 0.13, 0.72]); } }
  function events(t) {
    const A = S.uRp.value, L = EV.filter((e) => t >= e[0] && t < e[0] + 2.4).slice(-NRP), run = gRaw(t); A.fill(0);
    L.forEach((e, i) => { A[i * 4] = e[1] - SPD * (run - gRaw(e[0])); A[i * 4 + 1] = e[2]; A[i * 4 + 2] = t - e[0]; A[i * 4 + 3] = e[3]; });
  }
  /* カメラ [秒, 場所 xyz, 見る所 xyz] */
  const KEY = [[0, 3.4, 1.5, 14.5, -9, 12.5, -30], [0.5, 3.1, 1.3, 13.4, -6, 7.5, -20], [0.95, 2.8, 1.05, 11.9, -0.8, 1.75, 0], [1.6, 3.0, 0.74, 8.0, -0.25, 1.75, 0], [2.35, 3.6, 0.42, 5.7, -0.05, 1.85, 0], [2.9, 4.7, 0.42, 4.2, 0.3, 1.4, 0], [3.4, 3.4, 0.85, 4.4, 0.2, 1.3, 0], [4.05, 2.3, 0.75, 5.5, 0.0, 1.45, 0], [4.95, 4.5, 0.34, 8.0, -0.35, 3.25, 0]];
  const KEYP = [[0, 2.8, 1.5, 11.5, -7, 14, -30], [0.5, 2.6, 1.3, 10.8, -4.5, 9, -20], [0.95, 2.5, 1.0, 10.0, -0.6, 2.2, 0], [1.6, 2.9, 0.7, 8.4, -0.2, 2.1, 0], [2.35, 3.7, 0.45, 7.0, -0.05, 2.0, 0], [2.9, 5.2, 0.5, 3.8, 0.2, 1.5, 0], [3.4, 5.3, 0.75, 4.0, 0.15, 1.45, 0], [4.05, 5.4, 0.6, 5.0, 0.05, 1.7, 0], [4.95, 5.2, 0.38, 6.6, -0.2, 3.2, 0]];
  const pA = V(), lA = V(), vT = V(), vU = V(), cA = new Float32Array(7);
  function camAt(t) {
    const Y = view().portrait ? KEYP : KEY, n = Y.length; let i = 0; while (i < n - 2 && t >= Y[i + 1][0]) i++;
    const a = Y[Math.max(0, i - 1)], b = Y[i], c = Y[i + 1], d = Y[Math.min(n - 1, i + 2)], h = c[0] - b[0], k = clamp((t - b[0]) / h), k2 = k * k, k3 = k2 * k;
    for (let j = 1; j < 7; j++) { const m0 = i ? ((c[j] - a[j]) / (c[0] - a[0])) * h : 0, m1 = i + 2 >= n ? 0 : ((d[j] - b[j]) / (d[0] - b[0])) * h; cA[j] = (2 * k3 - 3 * k2 + 1) * b[j] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * c[j] + (k3 - k2) * m1; }
    pA.set(cA[1], cA[2], cA[3]); lA.set(cA[4], cA[5], cA[6]);
  }
  const FA0 = V(-24, 27, -52), FA1 = V(HX, 0.02, 0), pt = V(), pu = V(), tint = new T.Color();

  /* 題名の画面に残るもの：大きな馬の星座と、紋章のまわりの天球の輪 */
  let tc2 = null, orb = null, dial = null; const rings = [], still = new Rig(0), uDl = { value: 0 };
  function title(ti) {
    tc2 = chart(true); ti.add(tc2.g);
    orb = new T.Group(); ti.add(orb);
    const gm = M({ vertexShader: 'varying vec3 vN,vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 vN,vV; void main(){ gl_FragColor=vec4(met(goldOf(normalize(vN),normalize(vV)))*1.1,1.); }' });
    [[1.66, 0.014, 1.15, 0.2, 0.55], [1.80, 0.011, -1.05, 0.5, -0.42], [1.94, 0.017, 0.35, 1.25, 0.30]].forEach(([r, w, x, y, v], i) => {
      const a = new T.Group(), g = new T.Group(), m = new T.Mesh(new T.TorusGeometry(r, w, 8, 120), gm); g.add(m); a.rotation.set(x, y, 0); a.add(g); orb.add(a);
      for (let j = 0; j <= i; j++) { const b = new T.Mesh(new T.SphereGeometry(0.055 + 0.02 * ((i + j) % 3), 16, 12), gm), t = j * 2.2 + i; b.position.set(Math.cos(t) * r, Math.sin(t) * r, 0); g.add(b); }
      rings.push({ a, g, v });
    });
    dial = new T.Mesh(new T.PlaneGeometry(5.2, 5.2), M({ ...ADD, depthTest: false, uniforms: { uDl }, vertexShader: V_UV, fragmentShader: `varying vec2 vUv; uniform float uDl; void main(){ vec2 p=(vUv-.5)*5.2; float r=length(p), a=atan(p.y,p.x)+uT*.06; float t=a/6.2831853; float c=smoothstep(.012,.004,abs(r-2.06))+smoothstep(.010,.003,abs(r-2.34))*.8+smoothstep(.008,.002,abs(r-1.50))*.5;
      float k=abs(fract(t*72.)-.5)/72.*6.2831853*r, K=abs(fract(t*12.)-.5)/12.*6.2831853*r; c+=smoothstep(.010,.003,k)*step(2.06,r)*step(r,2.13)+smoothstep(.014,.004,K)*step(2.06,r)*step(r,2.34); float q=fract(t*12.+.5)-.5; vec2 o=vec2(q/12.*6.2831853*r,r-2.20); c+=exp(-dot(o,o)*900.)*2.+exp(-abs(o.x)*60.)*exp(-abs(o.y)*16.)+exp(-abs(o.y)*60.)*exp(-abs(o.x)*16.);
      gl_FragColor=vec4(met(vec3(1.1,.78,.36))*c*uDl*smoothstep(-1.,1.,sin(a*1.+uT*.5)*1.6)*.55,1.); }` })); dial.position.z = -0.9; orb.add(dial);
  }
  function layout({ word, medal, aspect }) {
    if (!tc2) return; const up = aspect < 0.9, s = up ? 4.6 * aspect : Math.min(4.6, 2.7 * aspect); still.pose(up ? 0.1 : STRIDE * 0.62, up ? 0 : 0.75, up ? 1 : 0); tc2.g.scale.setScalar(s); tc2.s = s; tc2.x = word.position.x + (up ? 0.1 : 0.05) * s; tc2.y = word.position.y + (up ? -1.75 : -1.28) * s;
    orb.position.set(medal.x || 0, (medal.y || 0) + 0.1 * (medal.s || 1), -0.35); orb.ms = medal.s || 1;
  }

  return {
    AT, hero: { mesh: body, rig }, seeds,
    set() {   // レースの色 → 空と星雲の色。どのレースも夜空の青を下地にして、レースの色の星雲がかかる
      const h = {}; U.uA.value.getHSL(h); const b = {}; U.uB.value.getHSL(b);
      S.uC1.value.setRGB(0.008, 0.016, 0.060).lerp(tint.setHSL(h.h, Math.min(0.8, h.s), 0.055), 0.20);
      S.uC2.value.setHSL(h.h, Math.min(0.92, h.s * 0.9 + 0.12), 0.22); S.uC3.value.setHSL((h.h + (h.h > 0.45 && h.h < 0.78 ? 0.16 : 0.62)) % 1, 0.75, 0.22).lerp(tint.setRGB(0.03, 0.10, 0.52), 0.40);
      S.uMc.value.setRGB(1.18, 0.98, 0.66).lerp(U.uB.value, 0.16); uA1.value.setRGB(0.04, 0.80, 0.52).lerp(U.uB.value, 0.34); uA2.value.setRGB(0.30, 0.08, 0.90).lerp(S.uC2.value, 0.35);
    },
    title, layout, off() { if (tc2) tc2.g.visible = orb.visible = false; }, soft: 0, fire: 0,   // soft：題名のうしろのぼかし・fire：花火（ここでは、かわりに流れ星）
    place() { camAt(AT.burst); bc.position.copy(pA); bc.lookAt(lA); bc.updateMatrixWorld(); world.scale.y = 1; root.position.set(0, yOf(AT.burst), 0); world.updateMatrixWorld(true); },
    pose(at) { rig.pose(gOf(at), leapOf(at), rearOf(at)); root.position.y = yOf(at); root.updateMatrixWorld(true); },
    resize(W, H) { rtR?.dispose(); const k = q0 ? 2 : 2.5; rtR = new T.WebGLRenderTarget(Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k)), { ...half, depthBuffer: true }); uRs.value.set(W, H); },
    free() { rtR?.dispose(); rtR = null; },
    dispose() { rtN.dispose(); },
    update(t, after, h) {
      const p = view().portrait, on = after < 0.46;
      U.uRun.value = SPD * gRaw(t); U.uG.value = gOf(t); S.uRate.value = rate(t); U.uDim.value = after < 0 ? 1 : mix(1, 0.36, ss(0, 0.6, after)); S.uSk.value = ss(0, 0.5, t); uAu.value = 0.25 + 0.75 * ss(1.9, 3.2, t); uMe.value = ss(0.2, 0.9, h);
      events(t);
      // カメラ：ほどけたあとは、空を見上げる
      camAt(Math.min(t, AT.burst)); if (after >= 0) { const k = ss(0.15, 1.2, after); pA.lerp(vT.set(3.2, 1.7, 13 - after * 0.05), k); lA.lerp(vU.set(-10, p ? 17 : 11.5, -30), k); }
      const hitS = (a, k) => (t > a ? k * Math.exp(-(t - a) * 9) : 0), shake = after < 0 ? hitS(AT.drop, 0.05) + hitS(AT.land, 0.09) + 0.010 * S.uRate.value : h > 0 ? 0.08 * Math.exp(-h * 7) : 0;
      bc.position.copy(pA); bc.position.x += Math.sin(t * 61) * shake; bc.position.y = Math.max(0.16, pA.y + Math.sin(t * 47 + 2) * shake); bc.lookAt(lA);
      // 空は、カメラについて動く。月は、さいごの跳ぶ場面で馬のうしろに来る向き
      const Y = p ? KEYP : KEY, e = Y[Y.length - 1]; S.uMoon.value.set(e[4] - 0.1 - e[1], (p ? 3.6 : 3.30) - e[2], e[6] - e[3]).normalize(); skyG.position.set(bc.position.x, 0, bc.position.z); moon.position.copy(S.uMoon.value).multiplyScalar(178); moon.position.y += bc.position.y; moon.quaternion.copy(bc.quaternion); { const k = ss(3.8, 4.85, t) * (1 - ss(0.2, 1.4, after)); moon.scale.setScalar(MR * (1 + 0.42 * k)); uMs.value = 1 + 0.42 * k; uMk.value = 1 - 0.30 * k; }
      // 落ちてくる流れ星
      const kf = clamp((t - 0.10) / (AT.drop - 0.10)), fk = kf ** 1.7, A = fallL.geometry.attributes, tl = clamp((AT.drop + 0.22 - t) / 0.22); fallL.visible = t < AT.drop + 0.22; fallN.visible = t < AT.drop; pt.lerpVectors(FA0, FA1, fk); pu.lerpVectors(FA0, FA1, Math.max(0, fk - 0.10 - 0.34 * kf));
      A.iA.setXYZ(0, pu.x, pu.y, pu.z); A.iB.setXYZ(0, pt.x, pt.y, pt.z); A.iK.setXYZW(0, 0.016, 1.3 * tl * ss(0, 0.1, kf), 1, 0.2); A.iA.setXYZ(1, pu.x, pu.y, pu.z); A.iB.setXYZ(1, pt.x, pt.y, pt.z); A.iK.setXYZW(1, 0.052, 0.42 * tl * ss(0, 0.1, kf), 1, 0.7); A.iA.needsUpdate = A.iB.needsUpdate = A.iK.needsUpdate = true;
      const fn = fallN.geometry.attributes; fn.position.setXYZ(0, pt.x, pt.y, pt.z); fn.aK.setXYZ(0, 1.0 + 1.1 * fk, 1.6, 0.35); fn.position.needsUpdate = fn.aK.needsUpdate = true;
      uPi.value = t > AT.drop ? 1.25 * Math.exp(-(t - AT.drop) * 3.4) : 0; pillar.visible = uPi.value > 0.01; pillar.rotation.y = Math.atan2(bc.position.x - HX, bc.position.z);
      // 馬
      const rear = rearOf(t); rig.pose(gOf(t) + 0.012 * Math.sin(t * 2.2) * rear, leapOf(t), rear * (0.965 + 0.035 * Math.sin(t * 3.1))); root.position.set(0, yOf(t), 0); root.visible = on && t > AT.fill;
      S.uFill.value = clamp((t - AT.fill) / 0.62); S.uDis.value = clamp((after + 0.03) / 0.42); S.uStar.value = ss(-0.26, 0, after); const lp = leapOf(t);
      S.uFlow.value.set(mix(mix(-0.62, -1, S.uRate.value), -0.86, lp), mix(mix(-0.62, 0.12, S.uRate.value), 0.36, lp), 0);
      const ok = clamp((t - 4.02) / 0.72), oe = 1 - (1 - ok) ** 3; uOp.value = oe * (1 + 0.10 * Math.sin(Math.PI * ok)); uFp.value = mix(-0.25, 0.20, ss(4.0, 4.6, t)) - 0.42 * ss(4.62, 5.15, t); wing.visible = t > 4.02;
      // 星座
      const ca = t < AT.form ? 0 : (1 - 0.72 * ss(2.1, 2.7, t)) * (1 - ss(2.9, 3.4, t)) + 0.5 * ss(4.35, 4.8, t); con.g.visible = ca > 0.01 && on; con.g.position.copy(root.position);
      if (con.g.visible) con.put(rig, (i) => clamp((t - OT(i) + 0.36) / 0.36), (n) => { const [i, j] = LINK[n], a = Math.min(OT(i), OT(j)), b = Math.max(OT(i), OT(j), a + 0.10); return from[n] * clamp((t - a) / (b - a)); }, ca * (1 - S.uDis.value) * (1 + 0.8 * Math.exp(-Math.max(0, t - 1.95) * 6) * ss(1.85, 1.95, t)), 0.15, 0.0085, (i, s) => vT.set(HX + (s - 0.5) * 1.8, 0.02, (((s * 37) % 1) - 0.5) * 1.4));
      // 題名の画面
      if (tc2) {
        const a = ss(0.35, 1.1, after); tc2.g.visible = orb.visible = after > 0.3;
        if (tc2.g.visible) {
          const br = 0.30 + 0.05 * Math.sin(t * 1.1); tc2.g.position.set(tc2.x, tc2.y, -6); tc2.put(still, () => a, (n) => from[n] * clamp(a * 2.2 - n / LINK.length), br * (1 + 1.2 * Math.exp(-Math.max(0, h) * 3)), 0.22 * tc2.s, 0.0052);
          const k = clamp((h + 0.05) / 0.7), z = 1 - (1 - k) ** 3; orb.scale.setScalar(Math.max(0.001, orb.ms * z)); rings.forEach((o) => { o.g.rotation.z = t * o.v; o.a.rotation.z = Math.sin(t * 0.3 + o.v * 5) * 0.25; o.a.rotation.y += 0; }); orb.rotation.y = 0.25 * Math.sin(t * 0.4); uDl.value = ss(0.05, 0.8, h);
        }
      }
      return { ca: 0.004 * S.uRate.value, flash: Math.max(hitS(AT.drop, 0.30), hitS(AT.land, 0.10), 0.12 * Math.exp(-(((t - 2.5) / 0.09) ** 2))) };
    },
    pre() {
      if (!rtR) return; const px = U.uPx.value; water.visible = false; world.scale.y = -1; U.uPx.value = px * (rtR.height / uRs.value.y);
      R3.setRenderTarget(rtR); R3.clear(); R3.render(bg, bc); world.scale.y = 1; U.uPx.value = px; water.visible = true; uRf.value = rtR.texture;
    },
  };
}
