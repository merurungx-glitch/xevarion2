// XEVARION II — 結月の LIVE β のエンジン ★ tools/build_live.py が作る。手で直さない（元は art/live/yuduki/）
// ・engine(T, lines) が1人ぶんのエンジンを返す（T＝1人目かどうか・lines＝仕草5つのセリフ）・橋は portal/live-five.js
export function engine(T,lines){
// Local face space follows the line between the eyes. +x is the viewer's right.
const W=941,H=1672,PI=Math.PI,TAU=PI*2;
const faceX=489,faceY=192,faceAngle=8.5*PI/180,faceRect=[-85,-31,170,115];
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
// Local coordinates run outward from the bridge of the nose. Both eyes
// stay part of the original portrait until the lids start to close.
const eyes=[
  [10.8,54,.6,-4,18,-9.5,43,-8.6,17,12,48,16.2,
   'M7 3 Q8 -6 13 -9 L20 -12 L31 -13.4 L39 -15.4 L45 -16 L51 -14 L58 -12 L70 -7 L69 -2 L60 0 L57 4 L49 10 Q34 14 22 11Z'],
  [24.6,58,3,-6,31,-8,52,-11,26,12,44,16,
   'M21 5 Q24 -4 31 -9 L39 -13 L49 -16 L56 -18 L63 -14 L69 -10 L69 -6 L60 1 L54 7 L47 12 L30 12Z']
];
const lidCache=[];
const lidColors=[
 {x:[6,12,17,23,31,39,46,51,55,59,65],rows:[
  [-16,'e2c0c9 e8b5b8 f8ceca fee0de fedbda fde4e3 fde2e3 ebcdd4 b98c93 d8ccdd e4e0ed'],
  [-10,'e6b6ba fad5d2 feddd8 fee2de fededb feddd9 ffdcda f6cfd0 d6a6ac cfc2d8 d6d0e8'],
  [ -3,'f2cccc f8d5d2 fddedb ffdedb ffdbd7 fed8d6 fed4d0 fcd0ce e9b7bb cdc0d8 dfd7ea'],
  [  5,'f5cdd0 f9d5d3 fddad6 ffd4d1 ffd2cd ffd0cd ffd4d0 fdd2ce d3b0bb dcd2e6 e4dcef'],
  [ 13,'fed8d6 fdd5d3 fdceca fccdca fcc6c1 fdc3bf fdc9c7 f3cbd2 e2dbee cec4df c3bddb']
 ]},
 {x:[18,23,28,32,38,44,49,54,58,62,66,70],rows:[
  [-18,'e3d9e6 e0d3e1 ccbed2 d8beca eab0ae f2beba f2d3d4 f3bdbc ca8b8e c98da4 b78fae c5b1d3'],
  [-11,'e1d2df e4dce8 e5c9d2 e8b7b6 f9cccc ffd9d5 ffdad6 f8c5c2 e69e9e b78192 b08ba9 cbb8db'],
  [ -3,'e3c0cb edc9c8 facbc9 fed4d1 ffd8d5 ffd8d4 fed6d3 ffc9c6 f1b1ac b87c85 ad89a9 cdbddd'],
  [  5,'f3d4d9 fbd9d8 ffd5d1 ffd4d0 ffd2cd ffceca ffcac6 ffc9c4 c2838a ab83a5 b398bd d2c2e0'],
  [ 13,'fde4e1 fcdcd9 fdc8c4 fdc6c1 ffc6c1 fdbebc fcb6b3 b3717e a77d99 c8a7c8 bba3c5 d0c2e7']
 ]}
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
  // The fringe obscures the outer ends of the lash line. Match the
  // direction of each lock even where the old lash extended into it.
  color.setTransform(3,0,0,3,0,78);
  const fx=sheet(w,h);fx.setTransform(3,0,0,3,0,78);
  if(index===0){
    paint(fx,'M58.2 -14 Q57 0 51.5 13 H74 V-16Z',shade(fx,53,0,63,3,[[0,'#b995aa'],[.48,'#d5cde3'],[1,'#d5cfe7']]));
  }else{
    paint(fx,'M66 -17 Q65 -6 54 13 H74 V-18Z',shade(fx,55,6,66,9,[[0,'#a56d82'],[.56,'#b390af'],[1,'#c9b6db']]));
  }
  color.save();color.resetTransform();color.drawImage(blurred(fx.canvas,1.4),0,0);color.restore();color.resetTransform();
  color.globalCompositeOperation='destination-in';
  color.drawImage(mask.canvas,0,0);
  return lidCache[index]=color.canvas
}
function drawEye(g,s,m){
  const i=s>0?1:0,shut=i?m.closeR:m.closeL;
  if(shut<=.001)return;
  const [inner,outer,sy,ey,ax,ay,bx,by,cx,cy,dx,dy]=eyes[i];
  const span=outer-inner,near=span>38;
  const closed=9.55-11.45*m.smile;
  const x1=lerp(ax,inner+span*.23,shut),x2=lerp(bx,outer-span*.32,shut);
  const y0=lerp(sy,6,shut),y3=lerp(ey,1.7,shut);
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
  const ink=shade(g,inner,0,wing,0,[[0,'#ac6567'],[.26,'#702d3f'],[.63,'#441834'],[1,'#733349']]);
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
// Measure the mouth independently from the eye line. Its right corner
// is slightly higher in the original portrait, even with the head tilted.
const mouthDX=489.85-faceX,mouthDY=241.35-faceY;
const mouthX=mouthDX*cos(faceAngle)+mouthDY*sin(faceAngle);
const mouthY=mouthDY*cos(faceAngle)-mouthDX*sin(faceAngle);
function mouthShape(m){
  const s=smooth(.025,.935,m.smile);
  // Keep the original pout at rest. A softened opening at the start of
  // each syllable lets the lips part without flashing a dark line.
  const o=m.open*smooth(.025,.21,m.open);
  const round=smooth(.06,.74,m.round)*smooth(.02,.34,o)*(1-.58*s);
  const width=(4.85+2.16*s-.34*o)*(1-.37*round);
  const height=o*(6.4+.62*s+3.1*round);
  const mid=.11*o-.12*s;
  const top=mid-height*.5,bottom=mid+height*.5;
  const lift=.46-2.52*s;
  const corner=lerp(lift,(.035-.345*s)*(1-.62*round)*height,smooth(0,3.5,height));
  return {width,top,bottom,corner,s,height,round}
}
function lips(g,m){
  const opacity=smooth(.055,.39,m.smile+1.26*m.open);
  if(!opacity)return;
  const {width:w,top,bottom,corner,s,height,round}=mouthShape(m);
  g.save();
  g.translate(mouthX,mouthY);
  g.rotate(-5.4*PI/180-faceAngle);
  // Blend the ends of the original lip line into the painted cheek.
  g.globalAlpha=opacity;
  for(const x of [-4.8,0,4.8]){
    glow(g,x,0,7.6,5.6,'252,227,225',1);
    glow(g,x,0,6.8,4.6,'252,227,225',.98)
  }
  const part=smooth(.12,3.3,height);
  const tilt=(.35-.53*s)*(1-part)+.22*s*part;
  const left=corner+tilt,right=corner-tilt;
  const dip=1.17*(1-part)*(.6+.4*s);
  const rim=.85+.11*part+.035*round;
  // Keep the two small curves in the lip line as she smiles. Soften
  // their center on rounded vowels and form a single oval.
  const path=new Path2D();
  path.moveTo(-w,left);
  const roundness=.79+.16*round;
  path.bezierCurveTo(-.94*w,lerp(left,top,roundness)+dip,-.27*w,top+dip,0,top);
  path.bezierCurveTo(.26*w,top+dip,.91*w,lerp(right,top,roundness)+dip,w,right);
  const opening=new Path2D(path);
  opening.bezierCurveTo(rim*w,lerp(right,bottom,.87)+dip,.27*w,bottom+dip,0,bottom);
  opening.bezierCurveTo(-.27*w,bottom+dip,-rim*w,lerp(left,bottom,.87)+dip,-w,left);
  opening.closePath();
  glow(g,0,bottom+.5,w+2.5,2.75,'244,133,136',.18);
  if(height>.035){
    g.save();g.clip(opening);
    g.fillStyle=shade(g,0,top,0,bottom,[[0,'#aa525f'],[.52,'#da727f'],[1,'#f89e9f']]);
    g.fillRect(-10,-7,20,16);
    dot(g,-.12*w,bottom+.06,.86*w,'#ffb1ac',.54*height);
    g.restore()
  }
  const ink=shade(g,-w,0,w,0,[[0,'#a04851d9'],[.24,'#ba59649e'],[.53,'#bd56637a'],[.8,'#b757609b'],[1,'#a04753da']]);
  g.lineWidth=.78;g.strokeStyle=ink;g.lineCap='round';g.stroke(path);
  for(const [x,y] of [[-w,left],[w,right]]){
    glow(g,x,y,1.63,1.48,'200,89,99',.39-.16*part);
    dot(g,x,y,.6,'#af484f59',.56)
  }
  line(g,'M-1.34 '+(bottom+1.51)+'q.92 .25 1.84 -.07','#fffdf4ce',.66);
  g.restore()
}
function drawFace(g,m){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.setTransform(3,0,0,3,-faceRect[0]*3,-faceRect[1]*3);
  for(const s of [-1,1]){
    drawEye(g,s,m);
    const far=s>0;
    glow(g,38*s,18,far?10:20,10,'251,104,122',(far?.073:.108)*smooth(.05,1,m.blush))
  }
  lips(g,m)
}
// The cues share gesture timing but follow each character's own dialogue.
// Divide each phrase into speech beats with rounded vowels and softer endings.
const cues=['welcome','laugh','wink','breeze','shy'].map((id,i)=>{
  const duration=[3.96,5.32,4.57,5.68,5.08][i],line=lines[i];
  const phrases=[
    ['おかえり','まって','たよ'],['ふふっ','いまのかお','もういっかいみせて'],['いまのは','ふたりだけのひみつね'],
    ['あ','うみかぜ','かみが','ほどけちゃう'],['そんなに','みつめない','でよ']
  ];
  const intervals=[[[.2,.84],[1.31,2.17],[2.51,3.04]],[[.25,.55],[1.13,2.05],[2.74,4.42]],
    [[.23,1.47],[1.86,3.8]],[[.36,.81],[1.09,1.84],[2.39,3.48],[3.89,5.02]],[[.61,1.29],[2.45,3.41],[3.7,4.52]]][i];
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
    closeL:max(wink,shut),closeR:shut,
    eyeX:clamp(lookX+2.27*aimX+.65*glance*(1-shut)+.17*sin(.9*t),-3.1,3.1),
    eyeY:clamp(lookY+1.35*aimY+.34*glance+.13*sin(t*1.43),-1.7,2),

    // Limit gestures, breathing and pointer following independently.
    tilt:(.415*tilt+.55*sin(.94*t-.45)+aimX*.95)*PI/180,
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
// Yuduki, daylight portrait. All measurements are in the 941 x 1672
// source space. The feather is rigid at the pin and loose at the tip.
function layerParts(image){
  return [{kind:'body',rect:[0,0,W,H],img:image,step:8}]
}
const clothX=530,clothY=432,clothRadius=61,breathLift=1.485;
function surfacePoint(x,y,kind,m,out,i){
  const dx=x-475,dy=y-270;
  const head=lerp(smooth(322,264,y),smooth(284,207,y),smooth(43,150,abs(dx)));
  const z=m.bend*head;
  let px=x+head*((dx*m.ct-dy*m.st)*(1+z)-dx+.64*m.aimX);
  let py=y+head*((dx*m.st+dy*m.ct)*(1+.62*z)-dy+m.nod+18*m.bend);
  const upper=smooth(776,320,y),hips=smooth(1340,816,y);
  const shoulder=smooth(48,106,abs(dx))*smooth(239,308,y)*smooth(442,334,y);
  px+=m.hip*hips+upper*(m.lean+(m.cr-1)*dx-m.sr*(y-321));
  py+=upper*((.68+.24*head)*m.rise+(.46+.54*head)*(m.sr*dx+(m.cr-1)*(y-321)))-.48*m.shrug*shoulder;
  if(y<880){
    const phase=m.t*1.91-y*.0124;
    // Hair behind the sweater moves freely outside each sleeve. Keep the
    // forward curls rooted at the neck and give the ends a small delay.
    const left=smooth(205,630,y)*smooth(864,739,y)*smooth(361,255,x);
    const right=smooth(228,623,y)*smooth(831,687,y)*smooth(635+.09*(y-400),713+.10*(y-400),x);
    px+=left*(m.leftSwing*.82-m.wind+6.1*sin(phase)+4.8*cos(phase*.61));
    py+=left*(m.lagY+4*cos(phase)-m.gust*16);
    px+=right*(m.rightSwing*.83-.65*m.wind+5.2*cos(phase-.83));
    py+=right*(m.lagY+4.3*sin(phase)-m.gust*10);
    const curl=smooth(245,362,y)*smooth(439,385,y)*max(
      smooth(390,424,x)*smooth(484,450,x),smooth(536,569,x)*smooth(608,586,x));
    px+=curl*(.5*m.lockSwing-.158*m.wind+1.8*cos(phase));
    py+=curl*(.42*m.lagY+1.85*sin(phase-.22)-3*m.gust);
    const pin=smooth(411,350,x)*smooth(153,72,y);
    px+=pin*(.18*m.leftSwing-.08*m.wind+1.5*sin(2.1*m.t));
    py+=pin*(.27*m.lagY+1.1*sin(phase));
    // Hold both cuffs together. Taper the movement across the elbows so
    // the clasped hands follow the same arc without pulling the legs.
    const hands=smooth(512,778,y)*smooth(875,822,y)*smooth(479,602,x)*smooth(714,670,x);
    px+=hands*(.86*m.handsX+.25*m.lagY);
    py+=hands*(.68*m.handsY+.49*m.lagY);
    const hem=smooth(307,355,x)*smooth(502,416,x)*smooth(586,676,y)*smooth(766,698,y);
    py+=hem*(.8*m.lagY-2.25*m.gust+1.22*sin(phase)+m.flutter);
    px+=hem*(.11*m.leftSwing-.08*m.wind+.15*m.flutter);
    // Follow the diagonal sleeve seams. Neither cuff nor the ribbed neck
    // should move with the front panel of the sweater.
    const near=446+.575*(y-408),far=598-.34*max(0,y-426);
    const panel=smooth(near,near+47,x)*smooth(far,far-36,x)*
      smooth(384-.19*(x-485),427,y)*smooth(526,447,y);
    const side=clamp((x-clothX)/clothRadius,-1,1);
    px+=panel*(1.42*m.breath+34*m.bend)*side;
    py-=panel*(breathLift*m.breath+16*m.bend);
    if(m.fabric){
      const travel=m.fabric+.87*side*m.fabricLean;
      py+=panel*travel;
      px+=panel*(m.fabricLean*.65-.115*side*travel)
    }
  }
  out[i]=px;out[i+1]=py
}
function tapResponse(){
  let age=10;
  const front=[[459,412],[482,399],[531,380],[547,391],[578,401],[588,425],
    [574,463],[557,492],[516,502],[491,467]];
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

  function push(side=0){
    fabric.push(16.7);tilt.push(2.45*side);
  }
  function hit(m,x,y){
    if(!m||!Number.isFinite(x+y))return false;
    if(inside(front,'body',m,x,y)){
      surfacePoint(clothX,clothY,'body',m,p,0);
      push(clamp((x-p[0])/clothRadius,-1,1));return true
    }
    surfacePoint(395,688,'body',m,p,0);
    if(abs(x-p[0])>58||abs(y-p[1])>35)return false;
    age=0;return true
  }
  function apply(m,dt){
    m.fabric=clamp(fabric.step(dt),-19,22);
    m.fabricLean=clamp(tilt.step(dt),-4,4);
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
  gl.uniform4fv(gl.getUniformLocation(prog,'leftIris'),[-35.4,.5,13.2,9.4]);
  gl.uniform4fv(gl.getUniformLocation(prog,'rightIris'),[36,.6,11.3,9.4]);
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
          gl.uniform2f(gaze,follow(m.eyeX,.22,.43),follow(m.eyeY,.15,.43))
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
