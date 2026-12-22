// XEVARION II — たきな・千尋の LIVE β のエンジン ★ tools/build_live.py が作る。手で直さない（元は art/live/sport/）
// ・engine(T, lines) が1人ぶんのエンジンを返す（T＝1人目かどうか・lines＝仕草5つのセリフ）・橋は portal/live-five.js
export function engine(T,lines){
// Local face space follows the line between the eyes. +x is the viewer's right.
const W=941,H=1672,PI=Math.PI,TAU=PI*2;
const faceX=T?418:481,faceY=T?200:177,faceAngle=(T?-23:17)*PI/180,faceRect=[-85,-31,170,115];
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
// In local eye space x runs from the nose towards the temple on each side.
// Coordinates are the aperture of the painted eye, not a replacement for it.
// At rest the face overlay is transparent here, including the lash line.
const eyes=T?[
  [24.8,50.5,6,-3.2,30,-11.8,44,-14.6,26,15.5,47,17.8,
    'M20 6 C24 -8 27 -11 32 -12.8 L42 -16.1 Q48 -17.8 55 -17 L56 -4 L52 8 L43 16 L24 16Z'],
  [12.4,54.6,-3.3,-4.1,19,-13,44,-12.8,21,15.3,53,19.7,
    'M6 -2 Q7 -13 14 -19 Q19 -23 24 -20 L29 -17.3 L38 -18.4 L46 -16.4 L51 -14.7 L57 -11 L63 -7 L63 -2 L55 9 L47 16 L29 16 L13 9Z']
]:[
  [13.8,50.2,-1.3,-3.4,18,-12.2,36,-12.8,20,12.7,47,15.9,
    'M6 1 Q3 -15 15 -21 Q27 -24 44 -18 L57 -12 L58 -4 L55 3 L47 12 L29 14 L14 9Z'],
  [24,49.4,4,-3,27,-6.2,45,-14,22,13,46,12.7,
    'M16 6 C16 -13 29 -20 43 -19.8 Q50 -19 55 -14 L55 -2 L49 11 L25 14Z']
];
// Follow the fringe above each lash. The opaque center hides the open-eye
// line, while the soft perimeter blends the skin into the original face.
const lidCache=[];
// Skin samples follow the nose, lid, cheek and hairline of each original
// portrait. Each row is a horizontal ramp in local eye coordinates.
const lidColors=T?[
  {
    x:[17,23,28,34,40,46,50,53,56],
    rows:[
      [-17,'be9183 b58b7c c09484 c08f7d c99685 b88577 b5897e b88979 77534f'],
      [-10,'edc4b6 efc5b9 ecbfb2 ebbeaf e7b6aa e0aa9c d6a092 cb988c a5756d'],
      [ -2,'f3c9bd f3cbc0 f5cdbf f4cebf f4cabc f0bfb0 e8b5a6 dba598 b18379'],
      [  6,'f3cabe f4cabe f6cabf f5cbbe f4c7ba f4c4b7 f2bfb0 e2aea3 b99187'],
      [ 16,'f5cbbd f1c3b7 f3c0b3 f5c0b3 f6c2b7 f5c0b6 f7c3b8 f4beb2 d0a194']
    ]
  },
  {
    x:[5,12,18,24,32,39,46,52,58,64],
    rows:[
      [-21,'f6c7b9 e9b6a9 e4b2a3 e0ab99 d09f8d be9083 b7897b b68270 91645b 67433a'],
      [-13,'f0c4b7 f1c4b6 eebcae edbbad e9b7a9 e6b3a4 dfa999 d69d8f ca9381 a87668'],
      [ -3,'f4cbbf f4cbbc f4c9bc f6ccbd f6cebe f6cabc f5c9bb f0bcac e5b09e d59988'],
      [  6,'f4cbc0 f4cdc0 f5cdbf f6cbbb f6c9b9 f7c7b7 f7c6b5 f6c0af efbba9 e8af9f'],
      [ 16,'f4cdc0 f5cabb f6c5b9 f6c2b5 f7bdad f7c1b4 f6bfaf f7c1b3 f0c0b3 e2aa9b']
    ]
  }
]:[
  {
    x:[6,13,20,27,34,41,47,52,58],
    rows:[
      [-22,'eac0b9 e0aba0 e4b3aa e3bbb3 ebc3bb e5b6ae dba99d d1988d c98e83'],
      [-15,'eabeb5 edbfb6 eabcb1 e7b7ac e2b3a9 dfafa4 d9a69b d79d91 ca8b82'],
      [ -5,'f2cec4 efc6bc f1c7bd f3c9be f1c5ba f1c1b6 eeb9ad e6ada3 d5a096'],
      [  4,'f3ccc4 f3cbc3 f3cbc0 f4c9be f3c7bb f3c4b9 f3bfb4 f1baae dda69d'],
      [ 14,'f5ccc1 f5c6bc f4c2b8 f4bfb5 f2bcb3 f2b8ac f4baaf f1b5ac e9b2aa']
    ]
  },
  {
    x:[15,20,25,30,35,40,45,50,55],
    rows:[
      [-21,'f2cac1 f1c9c0 f1c9c0 e9bfb7 e9bfb7 eecac2 edc1b7 d7ada2 c4938b'],
      [-14,'f2cdc4 f1cbc2 ecc0b7 ebbbb2 ecbbb1 ebb9b0 eab6ad dca399 c39286'],
      [ -4,'f1cac1 f2c9c0 f1c7bd f3c9be f3c9be f2c4b9 eebbb0 e4ada1 cd9288'],
      [  5,'f3c9c0 f3ccc3 f5cdc2 f5c9be f4c4b8 f2beb2 f0b9ae ebb2a6 e2a89c'],
      [ 14,'f4c7bf f4cac1 f7cec4 f5c3b8 f2beb1 f0b7ac eeafa2 e9b5aa e1a69b']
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
  // Restore only the narrow strip of hair behind the original lash tips.
  // Leave the underlying bangs untouched along the top of the lid.
  color.setTransform(3,0,0,3,0,78);
  const edge=T?(index?'M65 -11 Q63 1 57 16':'M58 -16 Q54.5 0 49.5 15')
    :(index?'M56 -12 Q54 2 48 14':'M58 -13 Q55 1 50 15');
  const hair=T?(index?'#433236':'#372e39'):(index?'#513336':'#684e54');
  const fx=sheet(w,h);fx.setTransform(3,0,0,3,0,78);
  paint(fx,edge+' H74 V-17Z',hair);
  color.save();color.resetTransform();color.drawImage(blurred(fx.canvas,2.2),0,0);color.restore();
  color.resetTransform();
  color.globalCompositeOperation='destination-in';
  color.drawImage(mask.canvas,0,0);
  color.globalCompositeOperation='source-over';
  color.setTransform(3,0,0,3,0,78);
  if(T&&index===1)glow(color,65,-4,3.8,3.1,'44,33,42',.94);
  if(T&&index===0)glow(color,58,-5,3.3,5.8,'33,26,39',.87);
  if(!T&&index===0)glow(color,59,-4,3.8,3.6,'104,78,84',.89);
  return lidCache[index]=color.canvas
}
function drawEye(g,s,m){
  const i=s>0?1:0,shut=i?m.closeR:m.closeL;
  if(shut<=.001)return;
  const [inner,outer,sy,ey,ax,ay,bx,by,cx,cy,dx,dy]=eyes[i];
  const span=outer-inner,near=span>30;
  const closed=10.8-12.4*m.smile;
  const x1=lerp(ax,inner+span*.23,shut),x2=lerp(bx,outer-span*.32,shut);
  const y0=lerp(sy,6,shut),y3=lerp(ey,3.3,shut);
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
  const w=lerp(near?4.85:4.21,2.22,shut),wing=outer+lerp(7,4.6,shut);
  const ink=shade(g,inner,0,wing,0,[[0,'#a26b62'],[.25,'#49292f'],[.58,T?'#211525':'#302636'],[1,'#49242b']]);
  const contour=curve+' Q'+(outer+1.2)+' '+(y3-2)+' '+wing+' '+(y3-4.3)+' Q'+(outer+.65)+' '+(y3-3.1)+' '+(outer-2)+' '+(y3-w-1.4)+' C'+x2+' '+(b-w-1.21)+' '+x1+' '+(a-w+1.64)+' '+inner+' '+y0+'Z';
  line(g,curve,'#9d535838',1.25);paint(g,contour,ink);
  for(const t of [.39,.56,.71,.83,.93,.99]){
    const q=1-t,x=inner*q**3+3*x1*t*q*q+3*x2*t*t*q+outer*t**3;
    const y=y0*q**3+3*a*t*q*q+3*b*t*t*q+y3*t**3-w*.65;
    const h=2.7+2.1*t,reach=.15+4*t*t;
    paint(g,'M'+(x-.94)+' '+y+'q'+reach+' -1 '+(reach+.61)+' '+(-h)+' q-.16 2.56 '+(-reach+.6)+' '+(h+1.8)+'Z',ink)
  }
  g.restore()
}
function lips(g,m){
  const {open:o,smile:s,round:r}=m;
  g.save();g.translate(T?-7.3:5.25,T?55.1:48.55);
  const wash=shade(g,-19,0,19,0,T?[[0,'#f4cbbb00'],[.14,'#f4caba'],[.86,'#f4cbbb'],[1,'#f6cdbc00']]:
    [[0,'#f6cfc300'],[.13,'#f4c9be'],[.83,'#f5cdc1'],[1,'#f3cabd00']]);
  g.fillStyle=wash;g.fillRect(-19,-3.5,38,8.5);
  glow(g,0,1,25,11,T?'245,203,188':'246,204,192',.9);
  g.scale(1-.36*r,1);
  const w=13.45+2.15*s-1.45*o,l=-.35-1.5*s,rh=-.91-1.9*s;
  const top=1.9-4.95*o-.75*s,bottom=top+12.2*o+2.65*s;
  const smile='M'+(-w)+' '+l+' Q0 '+(top*2-l*.5-rh*.5)+' '+w+' '+rh;
  const shape=smile+' Q0 '+(2*bottom-l*.5-rh*.5)+' '+(-w)+' '+l+'Z';
  glow(g,0,bottom,15,4.45,'227,108,112',.41);
  if(bottom-top>.25){
    g.save();g.clip(new Path2D(shape));
    g.fillStyle=shade(g,0,top,0,bottom,[[0,'#642532'],[.48,'#b34e5b'],[1,'#f99491']]);g.fillRect(-18,-8,36,26);
    dot(g,0,bottom+.6,12,'#ffa8a4',4.65*o);
    const teeth=top+min(2.34,s*2.32+o);
    paint(g,'M-14 -6H14V-1 Q0 '+(teeth*2+1)+' -14 -1Z','#fff8f5');
    g.restore()
  }
  line(g,smile,shade(g,-w,0,w,0,[[0,'#9b4645'],[.5,'#b76f6799'],[1,'#974344']]),.91);
  line(g,'M-1 '+(bottom+1.7)+'l2.6 -.23','#fff9ef',.72);g.restore()
}
function drawFace(g,m){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.setTransform(3,0,0,3,-faceRect[0]*3,-faceRect[1]*3);
  for(const s of [-1,1]){
    drawEye(g,s,m);
    glow(g,37*s,17,20,12,'248,98,115',.158*smooth(.05,1,m.blush))
  }
  lips(g,m)
}
// The cues share gesture timing but follow each character's own dialogue.
// Divide each phrase into speech beats with rounded vowels and softer endings.
const cues=['welcome','laugh','wink','breeze','shy'].map((id,i)=>{
  const duration=[3.96,5.32,4.57,5.68,5.08][i],line=lines[i];
  const phrases=T?[
    ['おかえり','はしるじゅんび','できた'],['ふふっ','いいぺーすだね'],['さいごのさか','しょうぶしよっか'],
    ['あ','うみかぜ','すこしだけ','やすんでいこう'],['そんなに','ほめられると','てれるよ']
  ]:[
    ['おかえり','いっしょに','あるこう'],['ふふっ','きょうはよく','わらうね'],['ふたりだけの','ひみつだよ'],
    ['かぜが','きもちいいね','うみまで','いこうか'],['わたしも','あえて','うれしいよ']
  ];
  const intervals=[[[.2,.84],[1.31,2.17],[2.51,3.04]],[[.25,.55],[1.29,2.52],[3.35,4.37]],
    [[.23,1.47],[2.42,3.62]],[[.36,.81],[1.09,1.84],[2.39,3.48],[3.89,5.02]],[[.61,1.29],[2.45,3.41],[3.7,4.52]]][i];
  const speech=[];
  phrases[i].forEach((phrase,j)=>{
    let [start,end]=intervals[j];
    if(i===1&&T&&j===1){start=2.1;end=3.68}
    const sounds=[...phrase.replace(/[ゅょゃ]/g,'')];
    sounds.forEach((s,k)=>{
      const rounded=/[おこごそぞとどのほもよろうくぐすずつづぬふむゆる]/.test(s);
      const h=/[んっー]/.test(s)?.06:/[あかがさざただなはまやらわ]/.test(s)?.68:rounded?.38:.31;
      speech.push([lerp(start,end,k/max(1,sounds.length-1)),h,rounded?.74:.09])
    })
  });
  return {id,title:['おかえり','ほほえみ','ウインク','海風','照れる'][i],line,duration,speech}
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
  let wink=0,reach=0;
  if(cue&&a>=0&&a<cue.duration){
    const e=(t0,t1,t2,t3)=>envelope(a,t0,t1,t2,t3);
    reach=[.13*e(.8,1.85,2.85,3.95),.045*e(.02,.41,.97,1.8),.28*e(1.7,2.97,3.65,4.53),.46*e(.12,1.35,1.83,3.58),-.16*e(.09,1,2.1,3.48)][which];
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
    tilt:((T?-1:1)*.46*tilt+.55*sin(.94*t-.45)+aimX*.95)*PI/180,
    nod:.54*nod+aimY*1.1-.73*sin(phase-.61),bend:.56*bend,
    lean:.43*lean+1.75*drift+aimX*1.45,rise:.45*rise-1.46*breath,
    shrug:.4*shrug+.48*breath,hip:.55*weight-1.68*sin(.72*t+.75),
    reach, handsX:handsX+3*sin(phase-.41),handsY:handsY-breath*1.4,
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
// Each outer forearm has a separate joint and texture. Near the elbow
// the two meshes share the upper arm transform. This leaves the hand free
// to swing across the hip without moving the shorts or the pleats.
function layerParts(image){
  const base=sheet(W,H,true);base.drawImage(image,0,0);
  const arm=sheet(W,H);
  const outline=T?
    'M170 561H312L315 580L315 590L312 610L311 630L309 640L276 740L277 758L266 783L260 810L259 851L269 879L276 965H170Z':
    'M581 578L578 590L581 609L586 625L591 645L605 679L620 721L631 755L637 779L654 835L647 853L627 873L620 907H701V578H630L622 594L625 609L612 578Z';
  const cut=new Path2D(outline);
  arm.save();arm.clip(T?new Path2D('M170 561H312L315 580L315 590L312 610L311 630L308 640L275 740L273 757L263 783L258 810L259 851L269 879L276 965H170Z'):cut);arm.drawImage(image,0,0);arm.restore();
  base.save();base.clip(cut);base.clearRect(0,0,W,H);
  // Extrapolate the small occluded sliver of the garment at the elbow.
  if(T){
    const seam='M315 597 Q305 656 274 751 L281 756 Q274 771 268 793';
    paint(base,seam+'L332 778 L337 601Z',shade(base,275,716,312,728,[[0,'#f4f6ff'],[.32,'#c9d6f1'],[1,'#a3b0ce']]));
    line(base,seam,'#655260',1.5)
  }else{
    const seam='M578 598 L585 615 L592 650 Q631 737 655 839 L631 853';
    paint(base,seam+'L556 864V591Z',shade(base,581,635,620,624,[[0,'#25222e'],[.37,'#403945'],[1,'#16161f']]));
    line(base,seam,'#1e1721',1.6)
  }
  base.restore();
  if(T){
    base.save();
    base.clip(new Path2D('M225 752H279L265 798H225Z'));
    base.clearRect(222,753,60,45);
    base.restore()
  }
  // Share pixels at the hinge to avoid a subpixel seam.
  base.save();base.beginPath();base.rect(0,T?554:573,W,16);base.clip();base.drawImage(image,0,0);base.restore();
  const rect=T?[165,553,160,426]:[561,572,150,355];
  const crop=sheet(rect[2],rect[3]);crop.drawImage(arm.canvas,-rect[0],-rect[1]);
  return [{kind:'body',rect:[0,0,W,H],img:base.canvas,step:8},{kind:'forearm',rect,img:crop.canvas,step:5}]
}
function surfacePoint(x,y,kind,m,out,i){
  const nx=T?464:446,ny=T?292:266,dx=x-nx,dy=y-ny;
  const neck=lerp(smooth(ny+62,ny-10,y),smooth(ny+29,ny-67,y),smooth(65,146,abs(dx)));
  let u=x,v=y;
  if(neck>0){
    const z=m.bend*neck;
    u+=neck*((dx*m.ct-dy*m.st)*(1+z)-dx+.62*m.aimX);
    v+=neck*((dx*m.st+dy*m.ct)*(1+z*.6)-dy+m.nod+m.bend*21);
    const fringe=smooth(120,163,abs(dx))*smooth(65,162,y)*smooth(317,218,y);
    u+=fringe*(m.halo+1.1*sin(m.t*1.93+y*.023)+.09*m.wind)
  }
  const upper=smooth(698,330,y),hips=smooth(1390,810,y);
  const shoulder=smooth(58,145,abs(dx))*smooth(264,332,y)*smooth(545,412,y);
  let px=u+m.hip*hips+upper*(m.lean+(m.cr-1)*dx-m.sr*(y-330));
  let py=v+upper*((.68+.24*neck)*m.rise+(.46+.54*neck)*(m.sr*dx+(m.cr-1)*(y-330)))-.5*m.shrug*shoulder;
  // Carry a share of the reach through the upper arm for a soft bend.
  const hinge=smooth(519,635,y)*smooth(810,648,y);
  const elbowMask=kind==='forearm'?1:T?smooth(311,291,x)*smooth(600,565,y):smooth(581,609,x)*smooth(605,576,y);
  px+=(T?-1:1)*hinge*elbowMask*m.reach*15;
  if(kind==='forearm'){
    const ex=T?294:601,ey=T?608:610;
    const a=smooth(ey-51,ey+88,y)*(T?1:-1)*(m.reach+.009*sin(m.t*1.71)+.0014*m.lockSwing);
    const co=cos(a),si=sin(a);
    px+=(co-1)*(x-ex)-si*(y-ey);
    py+=si*(x-ex)+(co-1)*(y-ey);
    const fingers=smooth(T?810:773,T?904:876,y);
    px+=fingers*(T?-1:1)*(m.handsX*.31+9*m.reach);
    py+=fingers*(.21*m.handsY+.31*m.lagY)
  }else if(y<1000&&y>110){
    // Each loose hair region is weighted towards its tips. Anchor strands
    // where they disappear behind the shoulder or pass underneath an arm.
    const phase=1.85*m.t-.012*y,wind=m.wind;
    if(T){
      const tail=smooth(547,674,x)*smooth(171,427,y)*smooth(781,724,y);
      const gap=smooth(581,618,x)*smooth(682,647,x)*smooth(464,543,y)*smooth(638,568,y);
      const above=smooth(1.23*(x-577)+412,1.23*(x-577)+310,y);
      const below=smooth(677-(x-570)*.87,750-(x-570)*.87,y);
      const free=tail*max(above,below)+gap*.24;
      px+=free*(.99*wind+.77*m.rightSwing+6.2*sin(phase));
      py+=free*(.7*m.lagY+4.2*cos(phase)-13*m.gust);
      const strand=smooth(320,482,y)*smooth(538,482,y)*smooth(408,438,x)*smooth(490,455,x);
      px+=strand*(.22*wind+2.1*sin(phase+.3)+m.lockSwing*.3);
      const elbow=smooth(604,702,x)*smooth(366,524,y)*smooth(694,574,y);
      px+=elbow*(m.handsX*.54+1.25*m.breath);
      py+=elbow*(m.handsY*.45+.9*m.lagY)
    }else{
      const curtain=smooth(325,202,x)*smooth(203,579,y)*smooth(744,687,y);
      const free=curtain*smooth(312-.21*max(y-490,0),257-.21*max(y-490,0),x);
      px+=free*(-1.31*wind+.9*m.leftSwing+6.55*sin(phase)+3.4*cos(phase*1.33));
      py+=free*(m.lagY+4.75*cos(phase)-17*m.gust);
      const hem=smooth(651,826,y)*smooth(933,848,y)*smooth(330,405,x)*smooth(640,589,x);
      px+=hem*(-.17*wind+.21*m.lockSwing+1.7*sin(phase+x*.016));
      py+=hem*(-5.1*m.gust+2.1*sin(2.7*m.t-x*.026)+.76*m.lagY);
      const wrist=smooth(365,282,x)*smooth(536,805,y)*smooth(945,875,y);
      px+=wrist*(m.handsX*.58-14*m.reach);
      py+=wrist*(m.handsY*.33+1.15*m.lagY)
    }
    const front=T?smooth(288,352,x)*smooth(546,496,x):smooth(362,426,x)*smooth(645,567,x);
    // Pin the straps and waist, allowing the broad fabric panel to
    // respond to respiration and an offset impulse without lifting the arm.
    const lateral=T?smooth(283,336,x)*smooth(546,494,x):smooth(371,428,x)*smooth(647,580,x);
    const band=T?smooth(339,431,y)*smooth(618,468,y):smooth(313,406,y)*smooth(556,455,y);
    const side=clamp((x-clothX)/clothRadius,-1,1),panel=band*lateral;
    px+=panel*(1.48*m.breath+39*m.bend)*side;
    py-=panel*(breathLift*m.breath+16*m.bend);
    if(m.fabric||m.trim){
      const swing=m.fabric+.87*side*m.fabricLean;
      py+=panel*swing;
      px+=panel*(.65*m.fabricLean-.115*swing*side);
      const trim=T?smooth(461,555,y)*smooth(671,558,y):smooth(450,512,y)*smooth(592,531,y);
      py+=trim*lateral*.55*m.trim
    }
    const edge=smooth(T?616:466,T?755:545,y)*smooth(T?835:637,T?787:561,y);
    py+=front*edge*(1.16*sin(phase+x*.022)+m.flutter-3.2*m.gust)
  }
  out[i]=px;out[i+1]=py
}
// The spring response is shared with Miduki's knit. Use garment-specific
// boundaries in posed coordinates so the pick follows a lean or a repeat.
const clothX=T?390:508,clothY=T?453:435,clothRadius=T?96:107;
const breathLift=T?1.568:1.526;
function tapResponse(){
  let age=10;
  const front=T?
    [[307,449],[326,424],[367,387],[391,410],[447,403],[486,368],[503,393],[512,474],[523,534],[322,553]]:
    [[378,434],[410,385],[421,337],[455,359],[522,366],[539,348],[594,376],[614,405],[614,450],[588,488],[584,526],[417,526],[399,491]];
  const lock=[[412,428],[439,391],[483,345],[471,380],[453,413],[454,449],[474,470],[452,469],[464,494],[450,486],[437,518],[418,522],[434,496],[414,481]];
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
    if(inside(front,'body',m,x,y)&&!(T&&inside(lock,'body',m,x,y))){
      surfacePoint(clothX,clothY,'body',m,p,0);
      push(clamp((x-p[0])/clothRadius,-1,1));return true
    }
    surfacePoint(T?392:496,T?734:542,'body',m,p,0);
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
    if(any(notEqual(gaze,vec2(0.))) && uv.y<.16 && uv.y>.075){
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
  gl.uniform4fv(gl.getUniformLocation(prog,'leftIris'),T?[-35,2,11.4,10.5]:[-36,0,14.2,9.8]);
  gl.uniform4fv(gl.getUniformLocation(prog,'rightIris'),T?[38,1,15,10.7]:[33,1,11.6,9]);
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
          gl.uniform2f(gaze,follow(m.eyeX,.22,.49),follow(m.eyeY,.15,.43))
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
