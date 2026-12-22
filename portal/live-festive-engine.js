// XEVARION II — 愛菜（クリスマス）・結月（クリスマス）の LIVE β のエンジン ★ tools/build_live.py が作る。手で直さない（元は art/live/festive/）
// ・engine(T, lines) が1人ぶんのエンジンを返す（T＝1人目かどうか・lines＝仕草5つのセリフ）・橋は portal/live-five.js
export function engine(T,lines){
// Local face space follows the line between the eyes. +x is the viewer's right.
const W=941,H=1672,PI=Math.PI,TAU=PI*2;
const faceX=T?454:574,faceY=T?165:249,faceAngle=(T?15:-16)*PI/180,faceRect=[-86,-32,172,116];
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
// ぼかし（★ XEVARION II：ctx.filter のかわり。まぶたの板を作るときの1回だけ）
function blurred(src,r){
  const w=src.width,h=src.height,c=sheet(w,h,true);c.drawImage(src,0,0);
  const im=c.getImageData(0,0,w,h),d=im.data,R=Math.ceil(r*3),ker=[];
  let sum=0;for(let i=-R;i<=R;i++){const q=exp(-(i*i)/(2*r*r));ker.push(q);sum+=q}
  let a=new Float32Array(w*h*4),b=new Float32Array(w*h*4);
  for(let i=0;i<w*h*4;i+=4){const q=d[i+3]/255;a[i]=d[i]*q;a[i+1]=d[i+1]*q;a[i+2]=d[i+2]*q;a[i+3]=d[i+3]}
  for(const [sx,sy] of [[1,0],[0,1]]){
    b.fill(0);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const o=(y*w+x)*4;
      for(let k=-R;k<=R;k++){
        const u=x+k*sx,v=y+k*sy;if(u<0||v<0||u>=w||v>=h)continue;
        const p=(v*w+u)*4,q=ker[k+R]/sum;b[o]+=a[p]*q;b[o+1]+=a[p+1]*q;b[o+2]+=a[p+2]*q;b[o+3]+=a[p+3]*q
      }
    }
    [a,b]=[b,a]
  }
  for(let i=0;i<w*h*4;i+=4){const q=a[i+3]/255||1;d[i]=a[i]/q;d[i+1]=a[i+1]/q;d[i+2]=a[i+2]/q;d[i+3]=a[i+3]}
  c.putImageData(im,0,0);return c.canvas
}
// Only the covered part of a blinking eye is painted. Eye coordinates are
// measured from the bridge of the nose along each portrait's own eye line.
const eyes=T?[
  [20,35.2,1,-6.8,23,-7,31,-11,19,12.5,34,16,
   'M18 5 L22 -12 L29 -18 L36 -19 L42 -12 L45 -8 L37 -1 L33 11 L26 13 L18 12Z'],
  [6,51,-4.3,4.2,15,-13.2,35,-10.2,13,16,41,16,
   'M2 -4 Q1 -20 17 -21 Q30 -22 42 -15 L54 -7 L60 6 L50 12 L31 16 L17 15 L5 10Z']
]:[
  [14,62,1,-4.7,27,-8.1,47,-11,26,11,55,14,
   'M10 2 Q12 -17 24 -17 Q48 -21 65 -15 L70 -6 L64 1 L53 10 L42 13 L19 10Z'],
  [25,57,5,-5.5,26,-4,46,-12,25,13,51,16,
   'M22 7 L27 -7 Q40 -23 55 -18 L66 -13 L68 -6 L56 1 L50 12 L35 14 L23 11Z']
];
const lidCache=[];
// The two faces have different lighting on the nose and temple sides.
// Each palette follows the original fringe, upper lid, cheek and hairline.
// Coordinates are in local portrait pixels. Each column is one x location.
const lidColors=T?[
  {
    x:[14,19,23,27,30,33,36,40,45],
    rows:[
      [-19,'df9879 e19b7c cf8165 cb8467 df9e85 df987d e8b4a3 d39477 c88165'],
      [-12,'e6a488 e09a7c da9272 ebad91 f6c1aa f7c6b1 eba98e c8775a cc8465'],
      [ -4,'e6a58b df9e7f f7c7ae fbd1be fbd2c1 fdd4bf e9a285 e5a182 e29e80'],
      [  6,'facab9 fbd3c4 fdd9c8 fdd6c3 fdd6c2 e6a284 e69b80 d88d6d d99272'],
      [ 14,'fbd2c4 fbd3c4 fdeee5 fbd8c8 fcdac9 e39a7e e9a589 d58e70 da9572']
    ]
  },
  {
    x:[0,7,16,25,35,43,50,55,61],
    rows:[
      [-22,'fcd6cd fbd9d2 ffcdbe fdd5cc e5a388 d88f75 d18a70 b8725c d18d76'],
      [-15,'f9c5b5 fbcaba fbccbd fac7b7 f8bfa8 efaf95 dc977b d69071 d78d70'],
      [ -4,'fbd1c4 fbd1c4 fbd2c2 fcd0be fbcdb7 fac7b2 f8c1a8 eca489 d68a6d'],
      [  6,'fbd3c6 fbd2c5 fcd1c0 fccbb8 fbc7b4 fcc7b4 fcc8b2 f4b59a d58c70'],
      [ 17,'fbd1c4 fcd1c4 fccbb7 fac4b5 fbc0b0 f9c2ad fbc3ad ebaa90 c4775b']
    ]
  }
]:[
  {
    x:[9,16,25,35,44,52,59,64,70],
    rows:[
      [-21,'e9bfd2 e3b9c5 fcdde4 fad6df fcd9e0 fed8dd d6aab9 e5b3c8 cea1c0'],
      [-13,'ecb4c4 eebdc2 fad3dc fad2da fad2da f8cbd3 f6c1cc eeb3bd d2a6c8'],
      [ -4,'f4bec5 f3c6cf fbd4d9 fbd4db fcd2d5 fbcbd0 f9c4ca f3bac7 e0b7d4'],
      [  6,'f6cdd2 fcd1d4 facecf fbc4c7 fbc2c6 fbc4c8 f6c0c8 e3b1ce ecc8e3'],
      [ 13,'fcd5d8 fbcbcd fac1c5 fcb7b9 fab6b7 fbbcc0 f1c3d2 e5b4cc eccbde']
    ]
  },
  {
    x:[18,25,32,39,45,50,55,60,66],
    rows:[
      [-21,'e8c8e5 e3c1dd ddbad8 e2b4c5 fddde7 fdd6e2 fccdd5 d9adbf b59bb7'],
      [-13,'ecc7d8 e8bcd2 ecbdc8 f9cdd4 faced5 facbd1 f8c5ca e9acb3 b187a2'],
      [ -4,'f1d3dc f4c6cb fbd2d5 fbd1d5 fccfd2 fac9ce fac2c5 cf8f9e ad819d'],
      [  6,'f7ccd2 fbd1d3 fcc9cc fbc5c9 fbc4c7 fcc5ca f9c9cd b37b94 d3adc5'],
      [ 14,'fcd7da faccce fbc7ca fbbabe f9b4b6 fac1c4 a67489 b186a0 edc7df']
    ]
  }
];

// Interpolate only once per lid. The color field and the edge opacity are
// separate so softening the mask cannot wash out the underlying cheek.
function lidPlate(index){
  if(lidCache[index])return lidCache[index];
  const {x,rows}=lidColors[index],w=225,h=150;
  const bands=rows.map(([y,colors])=>{
    const ramp=sheet(w,1);
    ramp.fillStyle=shade(ramp,0,0,w,0,colors.split(' ').map((hex,k)=>[x[k]/75,'#'+hex]));
    ramp.fillRect(0,0,w,1);
    return {y,rgb:ramp.getImageData(0,0,w,1).data}
  });
  const color=sheet(w,h),image=color.createImageData(w,h);
  for(let j=0,k=1;j<h;j++){
    const y=(j+.5)/3-26;
    while(k<bands.length-1&&y>bands[k].y)k++;
    const a=bands[k-1],b=bands[k],mix=smooth(a.y,b.y,y);
    for(let i=0;i<4*w;i++)image.data[j*4*w+i]=lerp(a.rgb[i],b.rgb[i],mix);
  }
  color.putImageData(image,0,0);
  const cover=sheet(w,h);
  cover.setTransform(3,0,0,3,0,78);
  paint(cover,eyes[index][12],'white');
  const mask=sheet(w,h);
  mask.drawImage(blurred(cover.canvas,5),0,0);
  const near=blurred(cover.canvas,2.6);mask.drawImage(near,0,0);mask.drawImage(near,0,0);
  // Keep rim light on the edge of Mana's profile and the shadow of
  // Yuduki's side lock narrow. Both follow the silhouette under the blink.
  color.setTransform(3,0,0,3,0,78);
  if(T&&index===0){
    const edge='M36 -12 C35 -5 31 6 30.6 11 Q29 14 23 15';
    line(color,edge,shade(color,0,-12,0,15,[
      [0,'#fff6e800'],[.25,'#fff1df75'],[.8,'#fff8e6aa'],[1,'#fff3e100']]),1.42);
    glow(color,22,9,5,8,'255,249,242',.74)
  }else if(T){
    glow(color,29,-3,19,10,'255,228,210',.27);
    glow(color,53,2,9,10,'248,186,160',.28)
  }else if(index===1){
    paint(color,'M62 -17 Q60 -8 53.5 10 L72 10 L72 -17Z',
      shade(color,56,-4,65,-1,[[0,'#a9697d8c'],[.45,'#af7891d9'],[1,'#d5adccf0']]));
    glow(color,42,-3,13,10,'255,222,222',.26)
  }else{
    glow(color,37,-4,19,10,'255,222,224',.27)
  }
  color.resetTransform();
  color.globalCompositeOperation='destination-in';
  color.drawImage(mask.canvas,0,0);
  return lidCache[index]=color.canvas
}
function drawEye(g,s,m){
  const i=s>0?1:0,shut=i?m.closeR:m.closeL;
  if(shut<=.001)return;
  const [inner,outer,sy,ey,ax,ay,bx,by,cx,cy,dx,dy]=eyes[i];
  const span=outer-inner,near=span>36,far=T&&!i;
  const closed=(far?6.5:9.8)-(far?6.55:11.4)*m.smile;
  const x1=lerp(ax,inner+span*.23,shut),x2=lerp(bx,outer-span*.32,shut);
  const y0=lerp(sy,far?5:6,shut),y3=lerp(ey,far?-.5:T?6.8:2.1,shut);
  const a=lerp(ay,closed,shut),b=lerp(by,closed-1.6,shut);
  const curve='M'+inner+' '+y0+' C'+x1+' '+a+' '+x2+' '+b+' '+outer+' '+y3;
  // Leave the original iris and sclera visible in the uncovered opening.
  const lower=' C'+lerp(dx,x2,shut)+' '+lerp(dy,b,shut)+' '+lerp(cx,x1,shut)+' '+lerp(cy,a,shut)+' '+inner+' '+y0;
  g.save();g.scale(s,1);
  g.globalAlpha=smooth(.001,.105,shut);
  g.save();
  const mask=new Path2D(curve+lower+'Z');mask.rect(0,-26,75,50);
  g.clip(mask,'evenodd');
  g.drawImage(lidPlate(i),0,-26,75,50);
  g.restore();
  const w=lerp(near?4.95:far?3.1:4.34,far?1.6:2.24,shut),wing=outer+lerp(far?3:6.5,far?2.2:4.3,shut);
  const ink=shade(g,inner,0,wing,0,[[0,'#a26b62'],[.25,T?'#89342c':'#7b213c'],[.58,T?'#531b19':'#52152e'],[1,T?'#842520':'#852039']]);
  const contour=curve+' Q'+(outer+1.2)+' '+(y3-2)+' '+wing+' '+(y3-4.3)+' Q'+(outer+.65)+' '+(y3-3.1)+' '+(outer-2)+' '+(y3-w-1.4)+' C'+x2+' '+(b-w-1.21)+' '+x1+' '+(a-w+1.64)+' '+inner+' '+y0+'Z';
  line(g,curve,'#9d535838',1.25);paint(g,contour,ink);
  for(const t of (far?[.51,.72,.91]:[.39,.56,.71,.83,.93,.99])){
    const q=1-t,x=inner*q**3+3*x1*t*q*q+3*x2*t*t*q+outer*t**3;
    const y=y0*q**3+3*a*t*q*q+3*b*t*t*q+y3*t**3-w*.65;
    const h=(far?.66:1)*(2.7+2.1*t),reach=.15+(far?1.5:4)*t*t;
    paint(g,'M'+(x-.94)+' '+y+'q'+reach+' -1 '+(reach+.61)+' '+(-h)+' q-.16 2.56 '+(-reach+.6)+' '+(h+(far?.92:1.43))+'Z',ink)
  }
  g.restore()
}
function lips(g,m){
  const smile=m.smile,o=m.open,r=m.round;
  const opacity=smooth(.025,.29,smile+o*4);
  if(!opacity)return;
  g.save();g.globalAlpha=opacity;
  g.translate(T?-12.6:5.9,T?50.3:50.4);
  const base=T?'255,222,214':'255,222,225';
  for(const x of [-7,0,7]){
    glow(g,x,1,T?14:10,7,base,1);glow(g,x,1,T?11:9,6,base,.96)
  }
  g.scale(1-.31*r,1);
  const w=T?11.9+1.4*smile-o:6.1+5.6*smile+.85*o;
  const l=T?-.57-smile:1.2-1.83*smile,right=T?-.1-smile:1.1-1.74*smile;
  const high=(T?1.62:.05+smile*1.56)-3.55*o;
  const low=high+(T?9.7:8.6)*o+1.87*smile;
  const top='M'+(-w)+' '+l+' Q0 '+(high*2-.5*(l+right))+' '+w+' '+right;
  const shape=top+' Q0 '+(low*2-.5*(l+right))+' '+(-w)+' '+l+'Z';
  glow(g,0,low,13,3.7,'245,117,131',.3);
  g.save();g.clip(new Path2D(shape));
  g.fillStyle=shade(g,0,high,0,low,[[0,'#74283d'],[.56,'#b4475a'],[1,'#f58491']]);g.fillRect(-16,-8,32,24);
  dot(g,0,low+.2,9,'#ffacac',3.44*o);
  const teeth=high+min(2,1.84*smile+.67*o);
  paint(g,'M-13 -6H13V0 Q0 '+2*teeth+' -13 0Z','#fff7f2');g.restore();
  line(g,top,shade(g,-w,0,w,0,[[0,'#973a3b'],[.5,'#b8575b96'],[1,'#8f3343']]),.8);
  line(g,'M-1 '+(low+1.42)+'l2.4 -.16','#fff9f5',.7);g.restore()
}
function drawFace(g,m){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.setTransform(3,0,0,3,-faceRect[0]*3,-faceRect[1]*3);
  for(const s of [-1,1]){
    drawEye(g,s,m);
    const far=T?s<0:s>0;
    glow(g,(T?28:41)*s,18,far?10:20,10,'251,104,122',(far?.072:.138)*smooth(.05,1,m.blush))
  }
  lips(g,m)
}
// The cues share gesture timing but follow each character's own dialogue.
// Divide each phrase into speech beats with rounded vowels and softer endings.
const cues=['welcome','laugh','wink','breeze','shy'].map((id,i)=>{
  const duration=[3.96,5.32,4.57,5.68,5.08][i],line=lines[i];
  const phrases=T?[
    ['おかえり','めりー','くりすます'],['ふふっ','けーき','やいたんだ'],['ぷれぜんとは','まだひみつ'],
    ['あ','ゆき','ほらてのひらに','のったよ'],['そんなに','みたら','てれるでしょ']
  ]:[
    ['おかえり','おそかった','ね'],['ふふ','あんたかみに','ゆきがついてる'],['きょうだけ','とくべつだからね'],
    ['かぜ','つめたいね','もうすこし','そばにきて'],['にあう','そっか','ありがと']
  ];
  const intervals=[[[.2,.84],[1.31,2.17],[2.51,3.04]],[[.25,.55],[1.29,2.52],[3.35,4.37]],
    [[.23,1.47],[2.42,3.62]],[[.36,.81],[1.09,1.84],[2.39,3.48],[3.89,5.02]],[[.61,1.29],[2.45,3.41],[3.7,4.52]]][i];
  const speech=[];
  phrases[i].forEach((phrase,j)=>{
    let [start,end]=intervals[j];

    const sounds=[...phrase.replace(/[ゅょゃ]/g,'')];
    sounds.forEach((s,k)=>{
      const rounded=/[おこごそぞとどのほもよろうくぐすずつづぬふむゆる]/.test(s);
      const h=/[んっー]/.test(s)?.06:/[あかがさざただなはまやらわ]/.test(s)?.68:rounded?.38:.31;
      speech.push([lerp(start,end,k/max(1,sounds.length-1)),h,rounded?.74:.09])
    })
  });
  return {id,title:['おかえり','ほほえみ','ウインク','冬の風','照れる'][i],line,duration,speech}
});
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
      shut=max(blinkAt(a,.28),blinkAt(a,1.92,.38),shut*(1-e(.9,1.33,2.77,3.23)))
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
    closeL:T?shut:max(wink,shut),closeR:T?max(wink,shut):shut,
    eyeX:clamp((T?-1:1)*lookX+2.27*aimX+.65*glance*(1-shut)+.17*sin(.9*t),-3.1,3.1),
    eyeY:clamp(lookY+1.35*aimY+.34*glance+.13*sin(t*1.43),-1.7,2),

    // Limit gestures, breathing and pointer following independently.
    tilt:((T?1:-1)*.43*tilt+.55*sin(.94*t-.45)+aimX*.95)*PI/180,
    nod:.49*nod+aimY*1.1-.73*sin(phase-.61),bend:.56*bend,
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
// Dress, pinned fingertips, curls, ribbon and hat use the same local
// coordinates as the original transparent portrait.
function layerParts(image){
  return [{kind:'body',rect:[0,0,W,H],img:image,step:8}]
}
function surfacePoint(x,y,kind,m,out,i){
  const neckX=T?478:546,neckY=T?253:316;
  const dx=x-neckX,dy=y-neckY,d=T?1:-1;
  const fingers=T?smooth(309,386,x)*smooth(440,407,x)*smooth(353,267,y)
    :smooth(574,615,x)*smooth(691,648,x)*smooth(425,328,y);
  const head=max(fingers,lerp(smooth(neckY+60,neckY-6,y),
    smooth(neckY+14,neckY-55,y),smooth(61,150,abs(dx))));
  const z=m.bend*head;
  let u=x+head*((dx*m.ct-dy*m.st)*(1+z)-dx+.6*m.aimX);
  let v=y+head*((dx*m.st+dy*m.ct)*(1+.62*z)-dy+m.nod+m.bend*19);
  const hips=smooth(1360,809,y),upper=smooth(710,331,y);
  const shoulder=smooth(41,113,abs(dx))*smooth(266,348,y)*smooth(539,407,y);
  let px=u+m.hip*hips+upper*(m.lean+(m.cr-1)*dx-m.sr*(y-330));
  let py=v+upper*((.68+.24*head)*m.rise+(.46+.54*head)*(m.sr*dx+(m.cr-1)*(y-330)))-.48*m.shrug*shoulder;
  if(y<1110){
    const phase=m.t*1.84-y*.0121;
    // Free curls have a longer response at the tips. Pin the hair where
    // it meets the cape and the hand lifting the skirt.
    const rim=T?smooth(551,751,x):smooth(413,150,x);
    const hair=T?
      smooth(127,440,y)*smooth(593,488,y)*smooth(582,685,x):
      smooth(284,734,y)*smooth(863,705,y)*smooth(434-.24*(y-310),305-.38*(y-310),x);
    const trail=T?m.rightSwing:m.leftSwing;
    px+=hair*(d*(.98*m.wind+6.2*sin(phase)+4.19*cos(.57*phase))+.77*trail);
    py+=hair*(m.lagY+4*cos(phase)-m.gust*(8+9*rim));
    if(!T){
      const back=smooth(637,819,x)*smooth(342,685,y)*smooth(1027,804,y);
      px+=back*(.71*m.rightSwing-.47*m.wind+5.33*cos(phase+.75));
      py+=back*(m.lagY+3.7*sin(phase)-10*m.gust);
      const curl=smooth(347,487,y)*smooth(640,588,y)*smooth(466,501,x)*smooth(549,521,x);
      px+=curl*(.39*m.lockSwing-.19*m.wind+2.22*sin(phase));
      py+=curl*(.45*m.lagY+2.38*cos(phase)-4.11*m.gust)
    }
    // The bell on the ear and the fur pompon lag behind the head.
    if(y<380){
      const pom=T?smooth(556,611,x)*smooth(26,161,y)*smooth(235,195,y)
        :smooth(423,340,x)*smooth(61,259,y)*smooth(350,302,y);
      px+=pom*(.28*trail+.15*d*m.wind+2.13*sin(m.t*2.31));
      py+=pom*(m.lagY+.92*cos(phase)+m.gust*-3);
      const ear=smooth(33,7,Math.hypot(x-(T?521:498),y-(T?249:310)));
      px+=ear*clamp(.34*m.charm+1.1*sin(phase+1.57)+.049*d*m.wind,-3,3);
      py+=ear*(m.lagY*.18+.7*cos(phase))
    }
    const grip=T?smooth(509,653,x)*smooth(486,703,y)*smooth(977,766,y)
      :smooth(436,249,x)*smooth(528,677,y)*smooth(972,754,y);
    px+=grip*(-d*m.handsX*1.33+d*.12*m.wind);
    py+=grip*(m.handsY*1.55+.88*m.lagY);
    const hem=T?smooth(414,239,x)*smooth(578,833,y)*smooth(995,861,y)
      :smooth(489,719,x)*smooth(646,865,y)*smooth(1062,924,y);
    px+=hem*(d*.39*m.wind+.31*trail+3.75*sin(phase));
    py+=hem*(3.1*sin(phase+x*.016)-12*m.gust+m.lagY+m.flutter);
    const bow=smooth(91,28,Math.hypot(x-(T?307:637),y-(T?679:698)));
    px+=bow*(.15*d*m.wind+1.84*cos(phase)+.24*m.lockSwing);
    py+=bow*(.52*m.lagY-2.4*m.gust+.38*m.flutter);
    // Keep the belt, fur cuffs and raised arm independent of the cloth.
    // Yuduki's cape flares over the near arm. The front of the bodice
    // sits under the bell, with the raised forearm crossing its far side.
    const armEdge=620+.40*(y-410);
    const clearance=T?1:smooth(armEdge,armEdge-42,x);
    const panel=T?smooth(294,342,x)*smooth(478,412,x)*smooth(314,409,y)*smooth(549,461,y)
      :smooth(492,584,x)*clearance*smooth(389,462,y)*smooth(548,478,y);
    const side=clamp((x-clothX)/clothRadius,-1,1);
    px+=panel*(m.breath*1.48+m.bend*39)*side;
    py-=panel*(breathLift*m.breath+16*m.bend);
    if(m.fabric||m.trim){
      const travel=m.fabric+.87*side*m.fabricLean;
      py+=panel*travel;px+=panel*(m.fabricLean*.65-.115*side*travel);
      const pendant=T?smooth(57,7,Math.hypot(x-349,y-473)):
        smooth(40,8,Math.hypot(x-605,y-428))*clearance;
      px+=pendant*m.fabricLean*.61;py+=pendant*.31*m.trim
    }
  }
  out[i]=px;out[i+1]=py
}
const clothX=T?407:593,clothY=T?433:470,clothRadius=T?94:67;
const breathLift=T?1.42:1.656;
function tapResponse(){
  let age=10;
  const front=T?[[302,417],[339,368],[403,351],[459,381],[467,416],[431,453],[406,511],[344,508]]:
    [[518,461],[538,431],[577,412],[605,420],[626,451],[643,490],[630,511],[589,525],[549,510],[528,490]];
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
  const trim=spring(6.2,2.35);
  function push(side=0){
    fabric.push(16.7);tilt.push(2.45*side);trim.push(8.2)
  }
  function hit(m,x,y){
    if(!m||!Number.isFinite(x+y))return false;
    if(inside(front,'body',m,x,y)){
      surfacePoint(clothX,clothY,'body',m,p,0);
      push(clamp((x-p[0])/clothRadius,-1,1));return true
    }
    surfacePoint(T?310:640,T?677:692,'body',m,p,0);
    if(abs(x-p[0])>78||abs(y-p[1])>35)return false;
    age=0;return true
  }
  function apply(m,dt){
    m.fabric=clamp(fabric.step(dt),-19,22);
    m.fabricLean=clamp(tilt.step(dt),-4,4);
    m.trim=clamp(trim.step(dt),-7,9);
    age+=dt;m.flutter=6*sin(10*age)*exp(-3.7*age);
    return m
  }
  return {push,hit,apply}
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

  // Displace only the interior of the painted eyes. The falloff pins the
  // corners, lower lashes, upper lash contour and bangs to the head.
  uniform vec2 gaze;
  uniform vec4 eyeBasis;
  uniform vec4 leftIris, rightIris;
  float insideIris(vec2 p,vec4 ellipse){
    vec2 d=(p-ellipse.xy)/ellipse.zw;
    return 1.-smoothstep(.46,1.,length(d));
  }
  out vec4 color;
  void main(){
    vec2 uvArt=uv;
    if(any(notEqual(gaze,vec2(0.))) && uv.y<.17 && uv.y>.075){
      vec2 offset=uv*vec2(941.,1672.)-eyeBasis.xy;
      mat2 basis=mat2(eyeBasis.z,eyeBasis.w,-eyeBasis.w,eyeBasis.z);
      vec2 p=offset*basis;
      float weight=max(insideIris(p,leftIris),insideIris(p,rightIris));
      uvArt-=basis*gaze*weight/vec2(941.,1672.);
    }
    color=texture(picture,uvArt);
  }`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('shader');
  gl.useProgram(prog);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const camera=gl.getUniformLocation(prog,'camera');
  const gaze=gl.getUniformLocation(prog,'gaze');
  gl.uniform4f(gl.getUniformLocation(prog,'eyeBasis'),faceX,faceY,cos(faceAngle),sin(faceAngle));
  gl.uniform4fv(gl.getUniformLocation(prog,'leftIris'),T?[-25,1,6.1,8.2]:[-41,-.4,14,8.6]);
  gl.uniform4fv(gl.getUniformLocation(prog,'rightIris'),T?[28,1,12.2,10.1]:[36,1,10.2,9.5]);
  const face=sheet(3*faceRect[2],3*faceRect[3]);
  const layers=(extensions.cache||(extensions.cache=layerParts(image))).slice();
  layers.push({kind:'face',img:face.canvas,rect:faceRect,step:5});
  function prepare({kind,img,rect,step}){
    const [x,y,w,h]=rect,nx=Math.ceil(w/step),ny=Math.ceil(h/step),cosA=cos(faceAngle),sinA=sin(faceAngle);
    let px=null;
    if(kind!=='face'){const q=sheet(w,h,true);q.drawImage(img,0,0);px=q.getImageData(0,0,w,h).data}
    const solid=(i,j)=>{   // この目に絵があるか（まわり2px まで）
      if(!px)return true;
      const x0=max(0,Math.floor(i*w/nx)-2),x1=min(w-1,Math.ceil((i+1)*w/nx)+2),y0=max(0,Math.floor(j*h/ny)-2),y1=min(h-1,Math.ceil((j+1)*h/ny)+2);
      for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++)if(px[(v*w+u)*4+3]>2)return true;
      return false
    };
    const id=new Int32Array((nx+1)*(ny+1)).fill(-1),R=[],V=[],tri=[];
    const at=(i,j)=>{
      const k=j*(nx+1)+i;
      if(id[k]<0){
        const a=i/nx,b=j/ny,u=x+a*w,v=y+b*h;
        id[k]=V.length/2;V.push(a,b);
        if(kind==='face')R.push(faceX+u*cosA-v*sinA,faceY+u*sinA+v*cosA);else R.push(u,v)
      }
      return id[k]
    };
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      if(!solid(i,j))continue;
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
      tri.push(a,b,c,a,c,d)
    }
    const rest=new Float32Array(R),pos=new Float32Array(R.length),uv=new Float32Array(V);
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
  lidPlate(0);lidPlate(1);   // まぶたの板は先に作る（はじめのまばたきで止まらないように）
  let lost=false,frames=0;c.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  return {canvas:c,gl,
    render(width,height,k,ox,oy,m){
      if(lost)return null;
      if(c.width!==width||c.height!==height){c.width=width;c.height=height;gl.viewport(0,0,width,height)}
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      const sx=2*k/width,sy=-2*k/height,tx=2*ox/width-1,ty=1-2*oy/height;
      gl.uniform4f(camera,sx,sy,tx,ty);
      for(const {kind,vao,pb,tx:texture,rest,pos,count} of rig){
        gl.bindVertexArray(vao);gl.bindTexture(gl.TEXTURE_2D,texture);
        if(kind==='body'){
          const follow=(v,start,scale)=>Math.sign(v)*max(0,abs(v)-start)*scale;
          gl.uniform2f(gaze,follow(m.eyeX,.22,T?.33:.46),follow(m.eyeY,.15,.43))
        }else gl.uniform2f(gaze,0,0);
        if(kind==='face'){
          drawFace(face,m);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,face.canvas);gl.generateMipmap(gl.TEXTURE_2D)
        }
        for(let i=0;i<pos.length;i+=2)surfacePoint(rest[i],rest[i+1],kind,m,pos,i);
        gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,pos);

        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
      }
      if(frames<5&&(frames++,gl.getError()!==gl.NO_ERROR))return null;
      return c
    }
  }
}
return {W,H,cues,perform:(t,index,a,px,py)=>samplePose(t,index,a,px,py),springs,motionFrame,tapResponse,blendGesture,initSkin};
}
