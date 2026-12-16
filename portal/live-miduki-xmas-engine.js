// XEVARION II — 美月（クリスマス）の LIVE β のエンジン ★ tools/build_live.py が作る。手で直さない（元は art/live/miduki-xmas/）
// ・顔（目・まぶた・口・頬）は毎コマ描く／髪・袖・体は層ごとに格子でゆがめる（WebGL2）
// ・仕草：おかえり・ほほえみ・ウインク・冬の風・照れる（セリフはクリスマスのもの）
// ・舞台・止めた絵・守りは portal/live.js（ここは描くだけ）・橋は portal/live-miduki-xmas.js
// Local face space follows the line between the eyes. +x is the viewer's right.
const W=941,H=1672,PI=Math.PI,TAU=PI*2;
const faceX=505,faceY=208,faceAngle=20*PI/180,faceRect=[-90,-30,180,120];
const {sin,cos,exp,min,max,abs,sqrt}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function sheet(w,h,readback=false){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  return c.getContext('2d',{willReadFrequently:readback});
}
function paint(g,path,col){
  g.fillStyle=col;g.fill(new Path2D(path));
}
function line(g,path,col,width){
  g.lineWidth=width;g.strokeStyle=col;g.lineCap='round';g.stroke(new Path2D(path));
}
function dot(g,x,y,r,fill,ry=r){
  g.beginPath();g.ellipse(x,y,r,ry,0,0,TAU);g.fillStyle=fill;g.fill()
}
function ramp(grad,stops){
  for(const [n,c] of stops)grad.addColorStop(n,c);
  return grad
}
function shade(g,x0,y0,x1,y1,stops){return ramp(g.createLinearGradient(x0,y0,x1,y1),stops)}
function glow(g,x,y,w,h,rgb,k){
  g.save();g.translate(x,y);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'rgba('+rgb+','+k+')');grad.addColorStop(1,'rgba('+rgb+',0)');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
}
// Coordinates below are relative to the eye line, mirrored outwards.
// The near and far eyes of this painting have different widths and pitches.
function iris(g,s,m){
  const near=s<0;
  g.save();
  g.translate((near?44.45:42.2)+s*m.eyeX,-2.07+m.eyeY);
  g.transform(near?1.023:.89,0,near?-.025:-.32,1,0,0);
  dot(g,0,0,14.65,shade(g,0,-8,0,12,[[0,'#0d072c'],[.55,'#3c378c'],[1,'#7f71aa']]),14.9);
  dot(g,0,0,13.9,shade(g,0,-8,0,12,[[0,'#100927'],[.28,'#272368'],[.48,'#2d46c6'],[.66,'#4d98fb'],[.87,'#91deff'],[1,'#cdfaff']]),14);
  glow(g,-4*s,7.5,10,9,'137,255,255',.83);
  glow(g,6*s,6,8,8,'139,221,255',.76);
  for(let i=0;i<31;i++){
    const a=i*TAU/31,R=7.3+1.42*sin(3.8*i);
    g.beginPath();g.moveTo(R*cos(a),R*sin(a));g.lineTo((12.7+sin(i*1.83))*cos(a),12.85*sin(a));
    g.strokeStyle=i%3?'rgba(182,225,255,.19)':'rgba(35,46,140,.15)';
    g.lineWidth=.32+.27*(1+cos(i));g.stroke()
  }
  g.translate(near?.35:-3.05,0);
  const pupil=shade(g,0,-8,0,5.7,[[0,'#0a0920'],[.54,'#121239'],[.89,'#263387'],[1,'#453b8b']]);
  paint(g,'M0 5.73 C-4 3 -6 -3 -3 -8 Q0 -12 3 -8 C6 -3 4 3 0 5.73Z',pupil);
  glow(g,0,1.85,4.25,4.6,'45,129,239',.55);
  dot(g,.1,2.07,1.21,'#a3dbff',1.31);
  glow(g,-.94*s,-3.8,5.2,5.2,'172,189,255',.62);
  dot(g,-.94*s,-3.8,1.8+.4*m.glint,'#fffffd',1.92);
  dot(g,9.1*s,-2.55,1.17,'#e5eeffad',1.63);
  dot(g,8.26*s,.55,.52,'#edfaff');
  dot(g,-7.62*s,3.22,.61,'#dffbff');
  glow(g,-1,9,10,5,'154,245,255',.75);
  g.restore()
}
// Cache only the still skin and fine bangs. The original brow remains on the
// head and the lash, lower lid and reflections move on each blink.
const lidBases=new Map();
function eyelidBase(s){
  if(lidBases.has(s))return lidBases.get(s);
  const near=s<0,layer=sheet(270,150);
  layer.setTransform(3,0,0,3,0,81);
  const edge=near
    ?'M14 -2 L15 -10 L21 -18 Q37 -23 49 -20 L57 -15 L61 -14 L67 -12 L69 -4 L66 2 L62 8 L58 14 Q49 20 19 12Z'
    :'M25 2 Q31 -3 37 -17 Q51 -25 64 -20 L70 -11 L73 -4 L70 2 L63 10 Q59 17 28 13Z';
  paint(layer,edge,shade(layer,0,-22,0,15,[[0,'#fde2de'],[.4,'#fee8e4'],[.67,'#fce0dd'],[1,'#fcc5bf']]));
  layer.save();layer.clip(new Path2D(edge));
  glow(layer,63,-3,31,21,'238,116,114',.54);
  glow(layer,33,-14,26,14,'255,239,234',.83);
  glow(layer,27,8,19,22,'255,220,216',.83);
  glow(layer,61,9,22,17,'251,126,124',.31);
  glow(layer,44,11,18,14,'255,171,162',.49);
  layer.restore();
  const hair=shade(layer,0,-23,0,0,[[0,'#55384400'],[.3,'#543541'],[.73,'#8b545b'],[1,'#aa6e69']]);
  if(near){
    paint(layer,'M15 -23 Q17 -13 25 -4 Q19 -8 16 -14 L14 -22Z',hair);
    paint(layer,'M17 -22 Q17 -16 21 -12 Q19 -15 19 -23Z',hair);
    paint(layer,'M46 -21 Q52 -15 60 -12 L57 -16 L60 -14 Q67 -14 70 -8 L68 -14 L60 -16 L55 -19Z',hair);
    line(layer,'M58 -16 Q54 -13 51 -13 M69 -3 Q66 -10 58 -12 M72 1 Q69 -9 61 -10','#4d3039',.84);
    line(layer,'M65 -11 Q61 -14 59 -15','#ffdab4',.83)
  }else{
    paint(layer,'M43 -23 Q43 -14 40 -8 Q45 -13 46 -23Z',hair);
    paint(layer,'M64 -24 Q70 -15 71 -8 Q72 -4 69 2 L75 -5 L72 -9 L68 -21Z',hair);
    line(layer,'M67 -24 Q73 -13 70 3 M63 -25 Q66 -22 69 -10','#462633',.8);
    line(layer,'M39 -23 Q37 -6 24 1 M38 -20 Q35 -6 27 -.5','#8d5b53',.86)
  }
  const soft=sheet(270,150);soft.filter='blur(1.95px)';
  soft.drawImage(layer.canvas,0,0);soft.drawImage(layer.canvas,0,0);
  lidBases.set(s,soft.canvas);return soft.canvas
}
function drawEye(g,s,m){
  const near=s<0,shut=near?m.closeL:m.closeR, smile=m.smile;
  g.save();g.scale(s,1);g.drawImage(eyelidBase(s),0,-27,90,50);
  glow(g,45,-5,25,13,'222,100,108',.12+.11*shut);
  glow(g,46,10,21,8,'255,177,175',.17+.08*smile);
  glow(g,45,16,18,12,'255,195,185',.2);
  glow(g,48,13,18,9,'255,202,194',.42);
  // Both boundaries share their control points at full closure.
  const inner=near?15.7:27.6,outer=near?63.5:68.5;
  const x1=near?29:37.5,x2=near?52:57.2;
  const left=lerp(near?-2.35:-.55,6.7-smile,shut);
  const right=lerp(near?-.9:-4.5,5.36-smile,shut);
  const closed=8.45-10.8*smile;
  const a=lerp((near?-10.4:-11.6)+smile*1.55,closed,shut);
  const b=lerp((near?-14.1:-16)+smile,closed-.8,shut);
  const lowerX1=lerp(near?24:28.5,x1,shut),lowerX2=lerp(near?57:64.3,x2,shut);
  const c=lerp((near?11.75:11.4)-4.7*smile,closed,shut);
  const d=lerp((near?13.13:15.6)-4.8*smile,closed-.8,shut);
  const curve='M'+inner+' '+left+' C'+x1+' '+a+' '+x2+' '+b+' '+outer+' '+right;
  const lower=' C'+lowerX2+' '+d+' '+lowerX1+' '+c+' '+inner+' '+left;
  if(shut<.994){
    g.save();g.clip(new Path2D(curve+lower+'Z'));
    g.fillStyle=shade(g,0,-9,0,10,[[0,'#cfb5c6'],[.5,'#f2e6ef'],[.8,'#fff8f7'],[1,'#fcd3d3']]);
    g.fillRect(10,-20,65,38);
    iris(g,s,m);
    line(g,curve,'#2d15563d',4.5);
    g.restore();
    g.globalAlpha=1-shut;
    line(g,'M'+outer+' '+right+lower,shade(g,inner,0,outer,0,[[0,'#e1958900'],[.53,'#de7d7d'],[.96,'#c86567aa']]),.81);
    for(let i=0;i<5;i++){
      const t=.31+i*.095,q=1-t;
      const x=inner*q**3+3*lowerX1*t*q*q+3*lowerX2*t*t*q+outer*t**3;
      const y=left*q**3+3*c*t*q*q+3*d*t*t*q+right*t**3;
      line(g,'M'+x+' '+y+' l.93 1.24','#b95357b3',.66)
    }
    g.globalAlpha=1;
  }
  const ink=shade(g,inner,0,outer+8,0,[[0,'#a2605c'],[.17,'#42202b'],[.45,'#12112c'],[.78,'#0d0b1c'],[1,'#53212a']]);
  const w=lerp(5.82,2.84,shut),f=outer+lerp(9.5,6,shut);
  const wing=' Q'+(outer+1)+' '+(right-2)+' '+f+' '+(right-3.2)+' Q'+(outer+2.15)+' '+(right-2.9)+' '+(outer-2.45)+' '+(right-w-1.73+shut*1.2);
  const top=' C'+(x2-1)+' '+(b-w-1.47+shut*.55)+' '+x1+' '+(a-w+2.11-shut*.9)+' '+inner+' '+left+' Z';
  line(g,curve,'#ac444750',2.15);
  paint(g,curve+wing+top,ink);
  line(g,curve,'#401829',.6);
  for(const [t,h,l] of [[.35,2.72,1.4],[.53,3.5,1.35],[.67,3.92,2.3],[.79,4.1,3.8],[.91,4,4.4],[.97,3.12,5.2]]){
    const k=1-t,x=inner*k**3+3*x1*t*k*k+3*x2*t*t*k+outer*t**3;
    const y=left*k**3+3*a*t*k*k+3*b*t*t*k+right*t**3-w*.71;
    paint(g,'M'+(x-1.2)+' '+y+' q'+l+' -.8 '+(l+1)+' '+(-h-.65)+' q-.52 3.3 '+(-l+.7)+' '+(h+2.6)+'Z',ink)
  }
  g.globalAlpha=.62*(1-smooth(.05,.69,shut));
  if(g.globalAlpha>.001){
    line(g,near?'M19 -9 Q34 -23 53 -17':'M37 -15 Q52 -24 64 -16','#bc6862',.96);
    glow(g,near?42:51,near?-11.84:-13.5,11,2.4,'89,126,236',.77)
  }
  g.globalAlpha=.26;
  for(let j=0;j<5;j++)line(g,'M'+(33+j*3.5)+' '+(16+sin(j))+' l-2.6 5.2','#ffe3db7a',.74);
  g.restore()
}
function lips(g,m){
  const o=m.open,grin=m.smile,round=m.round;
  g.save();g.translate(4.15,54);
  glow(g,0,5,32,16,'252,223,219',1);
  paint(g,'M-22 -3 Q0 -5 22 -4 Q23 12 1 13 Q-21 12 -22 -3Z','#fcdfdb');
  glow(g,0,4,22,13,'255,184,171',.24);
  g.scale(1-.41*round+.082*grin,1);
  const w=18.7-1.75*o,l=-.19-1.52*grin+1.25*round,r=-1.22-1.79*grin+2.05*round;
  const high=.64-3.77*o-1.86*round,low=9.38+1.45*grin+7.79*o;
  const upper='M'+(-w)+' '+l+' C-12 .12 -7 '+high+' 0 '+high+' C9 '+high+' 14 .12 '+w+' '+r;
  const shape=upper+' Q'+(w*.56)+' '+low+' 0 '+low+' Q'+(-w*.64)+' '+low+' '+(-w)+' '+l+'Z';
  glow(g,0,low,17,5.4,'242,147,148',.63);
  g.save();g.clip(new Path2D(shape));
  g.fillStyle=shade(g,0,high,0,low,[[0,'#70263a'],[.62,'#b04758'],[1,'#fc929a']]);
  g.fillRect(-22,-9,44,32);
  dot(g,.64,low+1,15,'#f89999',5.28*o+2.5);
  dot(g,-3,low+.42,9.5,'#ffc0b6',4*o+.55);
  const teeth=lerp(low+1,high+3.6,smooth(.08,.39,o));
  paint(g,'M-20 -8 H20 L17 0 Q0 '+(teeth*2)+' -17 0Z',shade(g,-16,0,16,0,[[0,'#b4696c'],[.14,'#fff4f4'],[.39,'#f7edf1'],[.8,'#fcf3f7'],[1,'#ae636c']]));
  g.restore();
  const edge=shade(g,-19,0,19,0,[[0,'#4b1317'],[.24,'#cf7570'],[.56,'#f9ded9'],[.78,'#d7807b'],[1,'#4a1016']]);
  line(g,shape,edge,.89);
  for(const s of [-1,1]){
    const y=s<0?l:r;
    g.save();g.scale(s,1);
    paint(g,'M'+(w-4.63)+' '+(y+.96)+' L'+w+' '+(y-.4)+' Q'+(w+2)+' '+(y+.1)+' '+(w-3.7)+' '+(y+4.86)+' Q'+(w-.59)+' '+(y+1.44)+' '+(w-4.63)+' '+(y+.96)+'Z','#501820');
    g.restore()
  }
  line(g,'M-1 '+(low+1.6)+' l2.34 -.21','#fffdf9',.74);g.restore()
}
function drawFace(g,m){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.setTransform(3,0,0,3,-3*faceRect[0],-3*faceRect[1]);
  for(const s of [-1,1]){
    drawEye(g,s,m);
    // The portrait already includes warm cheeks. Add only a soft accent.
    glow(g,43*s,20,23,13,'247,114,125',.18*smooth(.05,1,m.blush))
  }
  lips(g,m)
}
// The source is the original 941 × 1672 Christmas portrait. Paths follow
// its silhouette. Cutouts and the small hidden surfaces live in memory.
function layerParts(image){
  const base=sheet(W,H,true);base.drawImage(image,0,0);
  const parts=[];
  function rear(kind,rect,boundary,under){
    const [x,y,w,h]=rect;
    const hair=sheet(w,h);
    const path=new Path2D(boundary);
    hair.save();hair.translate(-x,-y);hair.clip(path);hair.drawImage(image,0,0);hair.restore();
    base.save();base.clip(path);base.clearRect(x,y,w,h);base.restore();
    // Grow a few millimetres of dark underpainting behind the sleeves.
    hair.save();hair.translate(-x,-y);hair.globalCompositeOperation='destination-over';
    paint(hair,under,shade(hair,x,y,x+5,y+h,[[0,'#272637'],[.46,'#2d3044'],[.8,'#3b405e'],[1,'#444762']]));
    hair.restore();
    parts.push({kind,rect,img:hair.canvas,step:7})
  }
  rear('left',[110,254,275,510],
    'M110 254H347 Q328 290 313 331 L319 338 Q301 372 312 451 Q290 453 277 470 Q255 502 279 534 Q290 548 313 557 L323 594 Q322 605 307 621 Q306 659 265 673 L232 687 Q202 689 192 730 L177 738 L110 751Z',
    'M324 316 Q289 373 299 433 Q282 448 274 473 L265 515 L280 540 L302 562 Q292 611 266 657 L217 693 L200 715 L232 721 L277 692 L335 658 L366 493 L335 373Z');
  rear('right',[601,502,235,307],
    'M824 503H744 L733 518 L719 544 L723 565 C718 600 707 625 692 644 Q680 659 642 640 L659 672 L670 687 Q686 688 686 711 L690 739 L723 778 L740 799 H827Z',
    'M710 516 L726 522 L718 549 C715 595 704 618 686 635 L632 614 Q655 660 680 705 L705 691 Q689 662 697 645 L710 624 L714 573Z');

  // Front lock over the shoulder. Separate the blue-black strand from
  // the skin and white fur, retaining the original violet highlights.
  const rect=[360,308,143,244],[x,y,w,h]=rect;
  const curl=sheet(w,h,true);
  curl.drawImage(image,-x,-y);
  const pixels=curl.getImageData(0,0,w,h),d=pixels.data;
  const roi=new Path2D('M374 308 L439 310 L496 361 L481 426 L446 447 L443 460 L481 459 L479 486 L451 489 L461 505 L441 517 L457 521 L448 536 L399 535 L383 495 L391 464 L393 438 L390 411 L418 373 L403 349 L372 327Z');
  const skin=sheet(w,h);skin.translate(-x,-y);
  paint(skin,'M360 308 H504 V553 H360Z',shade(skin,394,400,469,393,[
    [0,'#f4bab6'],[.24,'#f9c9c2'],[.55,'#ffdad3'],[1,'#fff1ed']]));
  glow(skin,451,345,40,42,'247,183,177',.7);
  glow(skin,390,454,8,48,'164,71,65',.83);
  line(skin,'M388 410 Q394 448 391 481','#8f4a45',1.6);
  paint(skin,'M391 488 Q402 446 476 438 L510 437 V555 H391Z',shade(skin,465,443,438,535,[
    [0,'#fffafa'],[.32,'#eee8f3'],[.66,'#dad8e9'],[1,'#b1a9c8']]));
  line(skin,'M391 488 Q402 446 476 438','#b38385',1);
  paint(skin,'M361 486 Q405 493 421 552 L361 552Z',shade(skin,380,481,404,548,[[0,'#e5e2f2'],[1,'#c5bfd8']]));
  line(skin,'M390 497 Q407 505 422 544','#877694',1.2);
  const under=skin.getImageData(0,0,w,h).data;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=4*(j*w+i),u=x+i,v=y+j;
    if(!base.isPointInPath(roi,u,v)){d[p+3]=0;continue}
    const value=d[p]*.55+d[p+1]*.32+d[p+2]*.13;
    const a=(1-smooth(114,187,value))*smooth(310,348,v)*smooth(539,530,v);
    d[p+3]=Math.round(a*255)
  }
  curl.putImageData(pixels,0,0);
  const soft=sheet(w,h,true);soft.filter='blur(1.25px)';soft.drawImage(curl.canvas,0,0);
  const halo=soft.getImageData(0,0,w,h).data;
  const behind=base.getImageData(x,y,w,h);
  for(let p=0;p<d.length;p+=4){
    const v=y+Math.floor(p/(w*4));
    const a=smooth(.004,.16,halo[p+3]/255)*smooth(320,349,v)*smooth(538,530,v);
    for(let k=0;k<3;k++)behind.data[p+k]=lerp(behind.data[p+k],under[p+k],a)
  }
  base.putImageData(behind,x,y);
  parts.push({kind:'body',rect:[0,0,W,H],img:base.canvas,step:7});
  parts.push({kind:'curl',rect,img:curl.canvas,step:4});
  return parts
}
// Christmas Miduki. Mouth keys are [time, opening, lip rounding] in seconds.
const cues=[
  {id:'welcome',title:'おかえり',line:'おかえり。メリークリスマス。',duration:3.96,
   speech:[[.21,.36,.85],[.42,.68,.03],[.59,.52,0],[.79,.24,.08],[1.41,.5,.1],[1.63,.27,.13],[2.04,.2,.62],[2.19,.3,.16],[2.38,.29,.67],[2.58,.71,0],[2.82,.2,.68]]},
  {id:'laugh',title:'ほほえみ',line:'ふふ、くすぐったいよ。サンタさんに言いつけちゃおうかな。',duration:5.32,
   speech:[[.27,.36,.42],[.49,.41,.36],[.91,.31,.84],[1.06,.35,.64],[1.25,.26,.64],[1.56,.72,0],[1.74,.21,.05],[1.9,.49,.89],[2.54,.65,.09],[2.83,.67,0],[3,.56,0],[3.24,.26,0],[3.45,.3,0],[3.69,.32,.72],[3.85,.55,0],[4.05,.7,.04],[4.24,.46,.88],[4.52,.63,0],[4.73,.59,.04]]},
  {id:'wink',title:'ウインク',line:'きみへのプレゼントは……まだ、ひみつ。',duration:4.57,
   speech:[[.19,.31,.04],[.36,.23,.04],[.55,.57,.1],[.71,.36,.85],[.91,.31,.75],[1.13,.48,.06],[1.31,.49,.09],[1.6,.4,.76],[1.84,.57,.02],[2.46,.71,.02],[2.67,.62,.04],[3.16,.29,.12],[3.39,.23,.16],[3.59,.27,.81]]},
  {id:'breeze',title:'冬の風',line:'あ、雪。……もう少しだけ、いっしょに見ていこうか。',duration:5.68,
   speech:[[.38,.68,0],[.95,.41,.68],[1.16,.24,.03],[2.15,.49,.89],[2.47,.26,.71],[2.69,.46,.76],[2.86,.32,.06],[3.08,.68,0],[3.25,.41,.05],[3.71,.27,.05],[4.01,.45,.76],[4.19,.28,.07],[4.36,.23,.13],[4.52,.44,.08],[4.69,.27,.08],[4.88,.41,.87],[5.16,.67,.05]]},
  {id:'shy',title:'照れる',line:'……そんなに見つめて。この服、似合ってるかな？',duration:5.08,
   speech:[[.49,.43,.77],[.74,.69,0],[.93,.21,0],[1.12,.27,.11],[1.31,.32,.67],[1.49,.46,.08],[1.71,.5,.06],[2.43,.45,.84],[2.62,.43,.82],[2.81,.28,.66],[2.99,.31,.73],[3.42,.28,.06],[3.62,.73,0],[3.94,.45,.04],[4.11,.28,.75],[4.26,.65,.03],[4.46,.65,.03]]}
];
function envelope(t,a,b,c,d){
  return smooth(a,b,t)*(1-smooth(c,d,t))
}
function blinkAt(t,c,hold=.015){
  return envelope(t,c-.112,c-.018,c+hold,c+hold+.148)
}
function pulse(t,start,length,rate=1){
  const u=clamp((t-start)/length);
  return sin(PI*u)**2*cos(rate*TAU*u)
}
function samplePose(t,which,age,aimX=0,aimY=0){
  const cue=cues[which];
  let a=age, tilt=0,nod=0,lean=0,rise=0,shrug=0,weight=0,handsX=0,handsY=0;
  let smile=.025,blush=.05,gust=0,lookX=0,lookY=0,open=0,round=0,bend=0;
  const cycle=(t+1.65)%17.83;
  let shut=max(blinkAt(cycle,3.2),blinkAt(cycle,7.46),blinkAt(cycle,7.81),blinkAt(cycle,11.48),blinkAt(cycle,15.67));
  let wink=0;
  if(cue&&a>=0&&a<cue.duration){
    const e=(t0,t1,t2,t3)=>envelope(a,t0,t1,t2,t3);
    if(which===0){
      const bow=e(.03,.73,.91,1.63),hello=e(.82,1.79,2.84,3.94);
      nod=bow*17-hello*4;tilt=2.5*bow-6.8*hello;
      bend=bow*.045+hello*.019;
      lean=9*bow-11*hello;weight=-6*bow+4*hello;rise=10.2*bow-4.3*hello;
      shrug=2.8*hello;handsY=5*bow-11*hello;handsX=-8*bow+5*hello;
      shut=max(shut,blinkAt(a,.68,.255));smile+=.68*hello+.18*bow;
      blush+=.34*hello;lookY=1.87*bow
    }else if(which===1){
      const laugh=e(0,.31,.84,1.51),tease=e(2.16,3.11,4.35,5.3);
      const bounce=pulse(a,.025,.9,2.58);
      tilt=3.7*laugh-11.3*tease;nod=6*laugh-2.7*tease+2.1*bounce;
      lean=13*laugh-16*tease;weight=-8*laugh+7*tease;rise=-3*laugh+5.2*bounce;
      shrug=11*laugh-2.8*bounce+3.4*tease;
      handsX=-10*laugh+8*tease;handsY=-18*laugh-9*tease+3*bounce;
      smile+=.91*e(.02,.3,1.4,2.22)+.57*tease;blush+=.82*e(.07,.72,2.16,5.21);
      bend=.018*laugh+.032*tease;
      shut=max(blinkAt(a,.29,.65),blinkAt(a,2.29),shut*(1-e(.16,.6,1.98,2.5)));
      lookX=-1.66*e(1.1,1.46,2.11,2.65)
    }else if(which===2){
      const turn=e(.04,.55,1.13,1.92),up=e(1.69,2.45,3.57,4.55),accent=e(2.95,3.18,3.55,4.11);
      tilt=-8.3*turn+3.65*up+3.26*accent;
      lean=-14*turn+13*up;rise=-4.6*turn+1.8*up-5*accent;
      nod=-3*turn+3.2*up-4*accent;bend=.008*turn+.053*up+.017*accent;
      weight=5*turn-6*up;handsX=7*turn-10*up;handsY=-8*turn-10*up-3*accent;
      wink=e(2.99,3.13,3.62,3.81);shut=max(blinkAt(a,1.962),shut*(1-e(2.49,2.8,3.93,4.26)));
      smile+=.47*turn+.76*up;blush+=.69*up;shrug=4.65*up+3.1*accent;
    }else if(which===3){
      const air=e(.1,1.23,1.68,3.44),rest=e(2.03,3.28,4.72,5.68);
      gust=air+rest*.23;
      tilt=-12.7*air+3*rest;nod=-10*air+1.9*rest;lean=-15*air+7*rest;rise=-6.4*air;
      weight=9*air;handsY=5.4*air-7*rest;handsX=8*air-7*rest;
      shrug=-3.7*air;lookX=2.86*air;lookY=-1.62*air;smile+=.57*rest+.15*air;
      shut=max(shut,blinkAt(a,1.71,.35));blush+=.39*rest;
    }else if(which===4){
      const shy=e(.06,.95,2.09,3.3),peek=e(2.62,3.59,4.36,5.07);
      blush+=.95*e(.12,.69,3.99,5.05);smile+=.37*shy+.72*peek;
      tilt=-9.3*shy+5.15*peek;nod=13*shy-5*peek;
      lean=-13*shy+12*peek;weight=7*shy-5*peek;bend=.039*peek;
      lookX=-3.04*e(.03,.27,2.18,2.79);lookY=1.76*shy;
      shrug=9*shy;handsX=11*shy-9*peek;handsY=-15*shy-4*peek;
      shut=max(blinkAt(a,.28),blinkAt(a,1.92,.38),.22*shy,shut*(1-e(.9,1.33,2.77,3.23)))
    }
    for(const [peak,height,vowel] of cue.speech){
      const mix=exp(-(((a-peak)/.094)**2));
      open+=height*mix;round=max(round,vowel*mix)
    }
  }
  const phase=t*TAU/4.46,breath=sin(phase)+.146*sin(phase*2-.73);
  const drift=sin(t*1.07)+.36*sin(.67*t-.33);
  const glance=envelope((t+1.65)%10.1,4,4.21,4.96,5.22);
  const m={t,breath,glint:.5+.5*cos(t*3.77),blush,smile:clamp(smile),open:clamp(open),round:clamp(round),
    closeL:max(wink,shut),closeR:shut,
    eyeX:clamp(lookX+2.27*aimX+1.32*glance+.17*sin(.9*t),-3.1,3.1),
    eyeY:clamp(lookY+1.35*aimY+.34*glance+.13*sin(t*1.43),-1.7,2),
    // Keep the gaze expressive while the chin rests against the fingertips.
    // Limit gestures, breathing and pointer following independently.
    tilt:(.45*tilt+.55*sin(.94*t-.45)+aimX*.95)*PI/180,
    nod:.54*nod+aimY*1.1-.73*sin(phase-.61),bend:.56*bend,
    lean:.43*lean+1.75*drift+aimX*1.45,rise:.45*rise-1.46*breath,
    shrug:.4*shrug+.48*breath,hip:.55*weight-1.68*sin(.72*t+.75),
    handsX:handsX+3*sin(phase-.41),handsY:handsY-breath*1.4,
    gust,aimX,aimY
  };
  m.ct=cos(m.tilt);m.st=sin(m.tilt);
  m.cr=cos(m.lean/396);m.sr=sin(m.lean/396);
  return m
}
// Soft secondary dynamics. Each spring integrates at 120 Hz, even at 30 fps.
function springs(){
  const items=[{k:9},{k:6.1},{k:5.3},{k:6.6},{k:8.5},{k:10}];
  function update(m,dt){
    const targets=[m.lean+115*m.tilt,m.lean+144*m.tilt,m.lean-53*m.tilt,m.lean+19*m.tilt,
      6*m.tilt+m.lean*.16,m.nod+m.rise];
    const n=max(1,Math.ceil(dt*120)),h=min(.00834,dt/n);
    return items.map(({k},i)=>{
      const b=items[i],target=targets[i];
      if(b.x===undefined||dt>.18){b.x=target;b.v=0}
      for(let j=0;j<n;j++){
        b.v+=h*(k*k*(target-b.x)-1.28*k*b.v);b.x+=h*b.v
      }
      return b.x-target
    })
  }
  return update
}
function motionFrame(m,delta){
  const t=m.t;
  m.wind=(4.15*sin(1.83*t)+3.24*sin(1.16*t-.7)+4.1)*.75+32*m.gust;
  m.leftSwing=clamp(delta[1]*.56,-18,19);
  m.rightSwing=clamp(delta[2]*.59,-18,19);
  m.lockSwing=clamp(delta[3]*.57,-17,17);
  m.lagY=clamp(delta[5]*.3,-4,4);m.charm=delta[4];
  m.halo=clamp(delta[0]*.24,-6,6);
  m.lift=sin(t*1.96);
  return m
}

// The satin panel, waist bow and the lock crossing them have independent
// motion. Test in deformed picture coordinates, including during a gust.
const clothX=524,clothY=500,clothRadius=106;
function tapResponse(){
  const satin=[[422,462],[460,443],[495,438],[566,453],[593,446],[625,407],
    [646,419],[652,433],[623,482],[577,532],[542,561],[492,583],[436,585],[418,537]];
  const bow=[[418,601],[435,588],[473,582],[502,585],[530,605],[502,642],[482,627],[462,673],[425,675],[442,627]];
  const lock=[[383,375],[456,375],[447,428],[431,446],[442,472],[462,477],[473,467],
    [475,476],[463,484],[434,483],[441,496],[457,498],[449,509],[428,505],[419,499],[424,519],[452,527],[442,536],[409,537],[381,488]];
  const p=[0,0];
  function inside(points,kind,m,x,y){
    let odd=false;
    surfacePoint(...points[points.length-1],kind,m,p,0);
    for(const [u,v] of points){
      const ax=p[0],ay=p[1];
      surfacePoint(u,v,kind,m,p,0);
      if((ay>y)!==(p[1]>y)&&x<ax+(p[0]-ax)*(y-ay)/(p[1]-ay))odd=!odd
    }
    return odd
  }
  // A short, bounded pull starts at rest. Solve both sides of its release
  // exactly, including frames that straddle it. Re-taps preserve velocity.
  function spring(frequency,loss){
    let x=0,v=0,target=0,remaining=0;
    function integrate(dt,goal){
      const e=exp(-loss*dt),co=cos(frequency*dt),si=sin(frequency*dt);
      const d=x-goal;
      x=goal+e*(d*co+(v+loss*d)*si/frequency);
      v=e*(v*co-(loss*v+(frequency*frequency+loss*loss)*d)*si/frequency)
    }
    return {
      reset(){x=v=target=remaining=0},
      push(goal){target=goal;remaining=.20},
      step(dt){
        if(!remaining&&!x&&!v)return 0;
        const held=min(remaining,dt);
        if(held>0){integrate(held,target);remaining-=held}
        if(dt>held)integrate(dt-held,0);
        if(!remaining&&abs(x)<.025&&abs(v)<.2)x=v=0;
        return x
      }
    }
  }
  const fabric=spring(7.2,2.12),tilt=spring(7.65,2.38);
  const trim=spring(6.2,2.35),ribbon=spring(5.65,2.28);
  function push(side=0){
    fabric.push(16.7);tilt.push(2.45*side);
    trim.push(8.2);ribbon.push(4*side+1)
  }
  function hit(m,x,y){
    if(!m||!Number.isFinite(x+y))return false;
    if((!inside(satin,'body',m,x,y)&&!inside(bow,'body',m,x,y))||inside(lock,'curl',m,x,y))return false;
    surfacePoint(clothX,clothY,'body',m,p,0);
    push(clamp((x-p[0])/clothRadius,-1,1));return true
  }
  function apply(m,dt){
    m.fabric=clamp(fabric.step(dt),-19,22);
    m.fabricLean=clamp(tilt.step(dt),-4,4);
    m.trim=clamp(trim.step(dt),-7,9);
    m.ribbon=clamp(ribbon.step(dt),-5,5);
    return m
  }
  function reset(){for(const s of [fabric,tilt,trim,ribbon])s.reset()}
  return {push,hit,apply,reset}
}

// Crossfade only the keyed tracks. Secondary motions keep their velocity.
function blendGesture(m,previous,elapsed,duration){
  if(!previous)return;
  if(elapsed<duration){
    const weight=smooth(0,duration,elapsed);
    for(const key of Object.keys(m)){
      if(key==='t'||typeof m[key]!=='number')continue;
      m[key]=lerp(previous[key],m[key],weight)
    }
    m.ct=cos(m.tilt);m.st=sin(m.tilt);
    m.cr=cos(m.lean/396);m.sr=sin(m.lean/396)
  }
}
// One set of joints drives the five meshes, the hair ornament and picking.
// Head pivots below the jaw. Raised fingertips follow the cheek, the other
// hand and the skirt share a grip point, and both heels stay planted.
function surfacePoint(x,y,kind,m,out,i){
  const dx=x-491,dy=y-291;
  const neck=lerp(smooth(371,293,y),smooth(311,219,y),smooth(58,171,abs(dx)));
  const fingers=smooth(504,539,x)*smooth(425,295,y)*smooth(688,591,x);
  const head=max(neck,fingers);
  let u=x,v=y;
  if(head>0){
    const z=m.bend*head;
    u+=head*((dx*m.ct-dy*m.st)*(1+z)-dx+.64*m.aimX);
    v+=head*((dx*m.st+dy*m.ct)*(1+.64*z)-dy+m.nod+m.bend*24);
    if(y<302){
      const side=smooth(105,161,abs(x-504))*smooth(55,210,y)*smooth(302,238,y);
      const bangs=smooth(82,151,y)*smooth(195,167,y)*smooth(55,29,abs(x-519));
      u+=side*(m.halo+1.32*sin(m.t*2.04+y*.026)+.12*m.wind)+bangs*(.54*sin(2*m.t)+.022*m.wind);
      v-=side*m.gust*1.8
    }
  }
  const upper=smooth(694,324,y),hips=smooth(1430,773,y);
  const rr=u-507,qq=v-329;
  const shoulder=smooth(60,159,abs(rr))*smooth(263,339,y)*smooth(636,422,y);
  let px=u+m.hip*hips+upper*(m.lean+(m.cr-1)*rr-m.sr*qq);
  let py=v+upper*((.68+.24*head)*m.rise+(.46+.54*head)*(m.sr*rr+(m.cr-1)*qq))-.57*m.shrug*shoulder;
  if(kind==='left'||kind==='right'){
    const left=kind==='left',dir=left?-1:1;
    const rim=left?smooth(320,157,x):smooth(692,777,x);
    const free=left?smooth(300,645,y):smooth(517,719,y);
    const q=dir*1.17+m.t*(left?1.88:1.68)-.0125*y;
    const w=free*(.015+.985*rim);
    const spread=left?1:.81;
    px+=w*((left?m.leftSwing:m.rightSwing)+m.wind*spread+5.91*sin(q+dir)+5.8*dir*cos(q*.49));
    py+=w*(m.lagY+4.26*sin(q)+1.83*cos(q*1.34)-m.gust*(9+13*rim));
  }else if(y>287&&y<1060){
    // Map the normal outfit's knit to the wider satin panel. Keep its lift
    // independent of the smaller shoulder movement and clear of the sleeves.
    const offset=y-clothY,side=clamp((x-clothX)/clothRadius,-1,1);
    const lateral=smooth(381,455,x)*smooth(693,589,x);
    const chest=smooth(-137,-46,offset)*smooth(154,-8,offset)*lateral;
    px+=chest*(m.breath*1.48+m.bend*39)*clamp(rr/130,-1,1);
    // Return the lost torso lift locally to keep the normal 4.9 px breath.
    py-=chest*(m.breath*1.85+m.bend*16);
    if(m.fabric||m.fabricLean){
      const cloth=smooth(-129,-38,offset)*smooth(151,13,offset)*lateral*(kind==='curl'?.13:1);
      const shift=m.fabric+.87*side*m.fabricLean;
      py+=cloth*shift;
      px+=cloth*(.65*m.fabricLean-shift*.115*side)
    }
    if(kind==='curl'){
      const free=smooth(337,524,y)*(.04+.96*smooth(392,445,x));
      px+=free*(m.lockSwing*.68+.31*m.wind+2.94*sin(2.25*m.t-.021*y));
      py+=free*(m.lagY+2.63*cos(2.4*m.t-.018*y)-m.gust*5.8)
    }else{
      // The loose ends of the bow trail the satin.
      const bow=smooth(548,595,y)*smooth(718,649,y)*smooth(367,433,x)*smooth(560,506,x);
      const loose=smooth(590,670,y);
      py+=bow*((m.trim||0)*.74+.84*m.breath+loose*(.78*m.lagY-3*m.gust));
      px+=bow*((m.ribbon||0)+loose*(m.lockSwing*.2+.11*m.wind+1.7*sin(m.t*2.21)));
      // Grip is coupled to the left cuff. A small delayed billow moves
      // the opposite skirt edge while the legs keep the same length.
      const grip=smooth(465,734,y)*smooth(1002,826,y)*smooth(438,276,x);
      px+=grip*(m.handsX+.087*m.wind);py+=grip*(m.handsY+1.54*m.lagY);
      const hem=smooth(686,812,y)*smooth(931,858,y)*smooth(614,748,x);
      px+=hem*(.18*m.wind+.15*m.rightSwing);
      py+=hem*(1.37*sin(2.3*m.t-x*.023)-6.13*m.gust+m.lagY*.77);
      const neckBow=smooth(59,19,Math.hypot(x-552,y-329))*smooth(312,360,y);
      px+=neckBow*clamp(.67*m.charm+.072*m.wind,-3,4);
      py+=neckBow*(.69*m.breath-1.42*m.gust)
    }
  }
  out[i]=px;out[i+1]=py
}
function initSkin(image,extensions={}){
  const c=document.createElement('canvas');
  const gl=c.getContext('webgl2',{alpha:true,depth:false,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false});
  if(!gl)throw Error('WebGL2');
  function shader(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s
  }
  const prog=gl.createProgram();
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,`#version 300 es
  layout(location=0) in vec2 pose;
  layout(location=1) in vec2 coord;
  out vec2 uv;
  uniform vec4 camera;
  void main(){uv=coord;gl_Position=vec4(pose*camera.xy+camera.zw,0.,1.);}`));
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  in vec2 uv;
  uniform sampler2D picture;
  uniform float shadow;
  out vec4 color;
  void main(){
    vec4 c=texture(picture,uv);
    color=mix(c,vec4(0.084,0.025,0.066,0.155)*c.a,shadow);
  }`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('shader');
  gl.useProgram(prog);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const camera=gl.getUniformLocation(prog,'camera'),shadow=gl.getUniformLocation(prog,'shadow');
  const face=sheet(3*faceRect[2],3*faceRect[3]);
  const layers=(extensions.cache||(extensions.cache=layerParts(image))).slice();
  layers.push({kind:'face',img:face.canvas,rect:faceRect,step:5});
  function prepare({kind,img,rect,step}){
    const [x,y,w,h]=rect,nx=Math.ceil(w/step),ny=Math.ceil(h/step),n=(nx+1)*(ny+1);
    const rest=new Float32Array(n*2),pos=new Float32Array(n*2),uv=new Float32Array(n*2),tri=[];
    const cosA=cos(faceAngle),sinA=sin(faceAngle);
    for(let j=0;j<=ny;j++){
      for(let i=0;i<=nx;i++){
        const k=j*(nx+1)+i,a=i/nx,b=j/ny,u=x+a*w,v=y+b*h;
        uv[k*2]=a;uv[k*2+1]=b;
        rest[k*2]=kind==='face'?faceX+u*cosA-v*sinA:u;
        rest[k*2+1]=kind==='face'?faceY+u*sinA+v*cosA:v;
        if(i&&j)tri.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
      }
    }
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const attr=(idx,arr,usage)=>{
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,arr,usage);gl.enableVertexAttribArray(idx);
      gl.vertexAttribPointer(idx,2,gl.FLOAT,false,0,0);return b
    };
    const pb=attr(0,pos,gl.DYNAMIC_DRAW);attr(1,uv,gl.STATIC_DRAW);
    const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),gl.STATIC_DRAW);
    const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(gl.TEXTURE_2D);
    return {kind,vao,pb,tx,rest,pos,count:tri.length}
  }
  const rig=layers.map(prepare);
  let lost=false;c.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  return {canvas:c,gl,
    render(width,height,k,ox,oy,m){
      if(lost)return null;
      if(c.width!==width||c.height!==height){c.width=width;c.height=height;gl.viewport(0,0,width,height)}
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      const sx=2*k/width,sy=-2*k/height,tx=2*ox/width-1,ty=1-2*oy/height;
      gl.uniform4f(camera,sx,sy,tx,ty);
      for(const {kind,vao,pb,tx:texture,rest,pos,count} of rig){
        gl.bindVertexArray(vao);gl.bindTexture(gl.TEXTURE_2D,texture);
        if(kind==='face'){
          drawFace(face,m);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,face.canvas);gl.generateMipmap(gl.TEXTURE_2D)
        }
        for(let i=0;i<pos.length;i+=2)surfacePoint(rest[i],rest[i+1],kind,m,pos,i);
        gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,pos);
        if(kind==='curl'){
          gl.uniform4f(camera,sx,sy,tx-1.3*sx,ty+sy*2.3);
          gl.uniform1f(shadow,1);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
          gl.uniform1f(shadow,0);gl.uniform4f(camera,sx,sy,tx,ty)
        }
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
      }
      if(gl.getError()!==gl.NO_ERROR)return null;
      return c
    }
  }
}
// ★ XEVARION II：仕草は samplePose がそのまま持つ（5つとも）
const perform=(t,index,a,px,py)=>samplePose(t,index,a,px,py);
export { W, H, cues, perform, springs, motionFrame, tapResponse, blendGesture, initSkin };
