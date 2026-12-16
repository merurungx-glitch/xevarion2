// XEVARION II — 美月の新しい動き（LIVE β）のエンジン ★ tools/build_live.py が作る。手で直さない（元は art/live/miduki/）
// ・顔（目・まぶた・口・頬）は毎コマ描く／髪・袖・体は層ごとに格子でゆがめる（WebGL2）
// ・使う仕草：おかえり・ほほえみ・ウインク・潮風・照れる（手を振る・びっくりは調整中なので入れない）
// ・舞台・止めた絵・守りは portal/live.js（ここは描くだけ）
// Local face space follows the line between the eyes. +x is the viewer's right.
const W=941,H=1672,PI=Math.PI,TAU=PI*2,faceAngle=-22*PI/180;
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
function iris(g,s,m){
  g.save();
  g.translate(40.6+s*(m.eyeX-.22),-1.65+m.eyeY);
  g.scale(1,1.115);
  dot(g,0,0,13.2,shade(g,0,-8,0,11,[[0,'#1a0d31'],[.55,'#272556'],[1,'#53416d']]));
  dot(g,0,0,12.35,shade(g,0,-9,0,11.6,[
    [0,'#180e31'],[.23,'#252156'],[.48,'#2347b4'],[.66,'#5288ee'],[.9,'#77c7ff'],[1,'#b1ebff']]));
  glow(g,-5,6,9,9,'161,246,255',.88);
  glow(g,5,4,7,9,'153,172,255',.72);
  for(let i=0;i<37;i++){
    const a=i*TAU/37,R=8.1+1.54*sin(3.8*i);
    g.beginPath();g.moveTo(R*cos(a),R*sin(a));g.lineTo((10.55+sin(i*1.83))*cos(a),11.8*sin(a));
    g.strokeStyle=i%3?'rgba(182,225,255,.21)':'rgba(35,46,140,.23)';
    g.lineWidth=.24+.34*(1+cos(i));g.stroke()
  }
  dot(g,-.4,-1.95,4.24,shade(g,0,-6,0,4,[[0,'#130d29'],[.55,'#201331'],[1,'#402951']]),6.2);
  glow(g,-.7,3.05,4.7,2.4,'245,157,221',.72);
  dot(g,-2.1*s,-3.55,3.45,'#b8c6ff44',3.88);
  dot(g,-2.1*s,-3.55,2.03+m.glint*.28,'#fffffc',2.42);
  dot(g,-1.7*s,.65,1.26,'#ffded8',1.12);
  dot(g,7.5*s,4.82,.71,'#eeffff');
  dot(g,5.5*s,6.04,.53,'#edffff');
  dot(g,-7.62*s,2.92,.54,'#edfaff');
  g.restore()
}
// Neutral skin under both eyes. Cover the original upper lash and its
// highlights even at half closure. The two hairlines are not symmetric.
const lidBases=new Map();
function eyelidBase(s){
  if(lidBases.has(s))return lidBases.get(s);
  const layer=sheet(240,150);
  layer.setTransform(3,0,0,3,0,78);
  const shape=s<0
    ?'M17 -3 Q22 -7 26 -14 C33 -22 48 -22 57 -19 L69 -10 L72 -1 L66 8 C56 15 30 13 22 8Z'
    :'M16 0 Q20 -8 22 -15 C32 -23 49 -22 57 -18 L70 -9 L72 2 L64 9 C53 15 29 14 18 7Z';
  const tone=shade(layer,0,-23,0,12,[[0,'#ffebeb'],[.39,'#ffe4e5'],[.74,'#ffdedf'],[1,'#ffced1']]);
  paint(layer,shape,tone);
  layer.save();layer.clip(new Path2D(shape));
  glow(layer,66,-6,27,23,'251,151,151',.64);
  glow(layer,45,-17,23,9,'255,239,240',.8);
  glow(layer,56,11,17,13,'255,166,174',.57);
  glow(layer,25,3,18,20,'255,235,237',.84);
  layer.restore();
  // Continue the tips of the fringe across the new skin edge.
  const hair=shade(layer,0,-25,0,-4,[[0,'#503a4700'],[.28,'#5b404a'],[.82,'#774450'],[1,'#98465088']]);
  // Extend the original tapered strands to the newly drawn skin.
  if(s<0){
    paint(layer,'M35 -25 Q35 -17 31 -11 Q37 -14 38 -25Z',hair);
    paint(layer,'M54 -25 Q56 -17 61 -13 L60 -17 Q62 -11 71 -6 Q68 -10 69 -12 L74 -8 L74 -25Z',hair);
    line(layer,'M57 -22 Q58 -17 64 -12 M61 -23 Q65 -12 72 -9','#ebad928c',.92);
    line(layer,'M59 -23 Q61 -17 65 -13 M67 -24 Q68 -16 72 -13','#2f2029',1.1);
  }else{
    paint(layer,'M17 -24 Q19 -16 24 -11 Q22 -15 20 -24Z',hair);
    paint(layer,'M45 -25 Q50 -14 58 -12 L55 -17 Q63 -10 67 -11 L66 -13 Q70 -8 75 -7 L75 -25Z',hair);
    line(layer,'M51 -23 Q56 -15 63 -13 M57 -23 Q65 -13 71 -12','#fed5ad90',1);
    line(layer,'M63 -23 Q68 -14 73 -12 M48 -24 Q51 -17 55 -14','#31202c',1.3)
  }
  const soft=sheet(240,150);soft.filter='blur(2.1px)';
  soft.drawImage(layer.canvas,0,0);soft.drawImage(layer.canvas,0,0);
  lidBases.set(s,soft.canvas);return soft.canvas
}
function drawEye(g,s,m){
  const shut=s<0?m.closeL:m.closeR, smile=m.smile;
  g.save();g.scale(s,1);
  if(s<0)g.translate(.52,.22);
  g.drawImage(eyelidBase(s),0,-26,80,50);
  // The silhouette deliberately follows the bangs, including the inner corners.
  glow(g,43,5,34,16,'255,205,209',.8);
  glow(g,49,9,22,11,'255,187,190',.78);
  glow(g,47,-5,21,12,'255,185,182',.095*shut);
  glow(g,28,6,16,10,'255,229,233',.85);
  glow(g,41,11,17,8,'255,211,215',.95);
  glow(g,51,10,19,7,'255,192,197',.9);
  glow(g,57,-8,14,10,'244,132,131',.31);
  glow(g,60,5,9,11,'253,167,171',.44);
  glow(g,45,-12,16,4,'250,155,159',.37);
  glow(g,49,7,26,13,'255,150,159',.21+.21*smile);
  glow(g,39,-6,23,9,'215,116,116',.2);
  glow(g,33,12,20,9,'255,220,223',.45);
  const inside=-1.83+shut*6.99, outside=3.41+2*shut-smile*1.36;
  const arch=shut*(.34+.66*smile);
  const base=1.2-3.72*arch;
  const a=lerp(-11.46+smile*1.15,base-1.25,shut);
  const b=lerp(-15.01+smile*.54-3.7*(m.startle||0),base-2.08,shut);
  // Fit the inner corners to the portrait's 43 px gap along the eye axis.
  // The outer corners and the hair covering them stay fixed.
  const inner=21.35,control=29;
  const edge='M'+inner+' '+inside+' C'+control+' '+a+' 56.5 '+b+' 65 '+outside;
  const lo=lerp(15.95-smile*4.54,base-2.08,shut);
  const li=lerp(6.27-smile*1.97,base-1.25,shut);
  const lx=lerp(32.8,control,shut),rx=lerp(57,56.5,shut);
  const lower=' C'+rx+' '+lo+' '+lx+' '+li+' '+inner+' '+inside;
  const aperture=edge+lower+' Z';
  const cubic=(t,p,q,r,s)=>{const k=1-t;return k*k*k*p+3*k*k*t*q+3*k*t*t*r+t*t*t*s};
  if(shut<.994){
    g.save();g.clip(new Path2D(aperture));
    g.fillStyle=shade(g,23,0,64,0,[[0,'#ffe3e3'],[.25,'#fffbff'],[.75,'#fff7fa'],[1,'#f4cbd2']]);
    g.fillRect(18,-14,54,29);
    iris(g,s,m);
    line(g,edge,'#4215434d',5.1);g.restore();
    g.globalAlpha=1-shut;
    line(g,'M65 '+outside+lower,shade(g,inner,0,65,0,[[0,'#bb626144'],[.44,'#b35959'],[1,'#893f49']]),.78);
    for(const t of [.37,.49,.61,.73,.83]){
      const x=cubic(t,inner,lx,rx,65),y=cubic(t,inside,li,lo,outside);
      paint(g,'M'+(x-.62)+' '+(y-.2)+' q.65 .94 '+(1.2+t)+' 1.98 q-.82 -1.24 -.64 -2.32Z','#903841cc')
    }
    g.globalAlpha=1
  }
  // Painted upper eyelash and separate tips, following the animated lid.
  const w=lerp(5.2,2.82,shut);
  const ink=shade(g,22,0,73,0,[[0,'#a65452'],[.24,'#351728'],[.58,'#181125'],[.82,'#201122'],[1,'#642938']]);
  const tipY=outside-4.65+shut*1.5;
  const top1=a-w+1.4,top2=b-w-1.31,topEnd=outside-w-3.1+shut*1.42;
  const wing=' Q67 '+(outside-2.4)+' 72 '+tipY+' Q66 '+(tipY+.4)+' 61 '+topEnd+' C55 '+top2+' 31 '+top1+' '+inner+' '+inside+'Z';
  line(g,edge,'#a1505940',2.76);
  paint(g,edge+wing,ink);
  line(g,edge,'#491f2b',.66);
  // Sample the outside of the lid so that each tapered lash stays visible
  // as the eyelid changes thickness. The outer lashes fan towards the temple.
  for(const [t,reach,height,width] of [[.34,.75,2.55,1.63],[.49,1.12,3.35,1.99],[.63,1.98,4.38,2.47],
      [.765,3.21,4.52,2.78],[.88,4.54,3.98,3.1],[.978,5.58,3.01,3.32]]){
    const x=cubic(t,inner,31,55,61),y=cubic(t,inside,top1,top2,topEnd);
    const h=height*(1-.18*shut),d=reach*(1-.12*shut);
    g.beginPath();g.moveTo(x-width*.58,y+.58);
    g.quadraticCurveTo(x+d*.65,y-h*.12,x+d,y-h);
    g.quadraticCurveTo(x+d*.81,y-h*.04,x+width*.55,y+1.41);
    g.closePath();g.fillStyle=ink;g.fill()
  }
  if(shut>.02){
    g.globalAlpha=shut*.8;
    // Closed eyes retain a single animated lash.
    glow(g,46,7,23,13,'255,134,151',.27);
  }
  g.globalAlpha=.47*(1-smooth(.04,.46,shut));
  if(g.globalAlpha>.001)line(g,'M26 -8 Q41 -17.7 54 -14.5','#be7172',.54);
  g.globalAlpha=.85;
  for(let j=0;j<5;j++)line(g,'M'+(40+j*3.51)+' '+(13+1.8*sin(j))+' l-1.22 '+(4+.8*cos(j*2.1)),'#ff888844',.52);
  g.restore()
}
function lips(g,m){
  const o=m.open, grin=m.smile, round=m.round;
  g.save();g.translate(-3.17,50.79);
  // Subtle tint hides the printed smile as the lips switch between vowels.
  glow(g,0,2,38,12,'255,230,231',1);
  glow(g,0,2,35,10,'255,230,231',1);
  paint(g,'M-25 -2 Q0 -6 25 -2 Q28 7 0 7 Q-27 7 -25 -2','#ffe6e8');
  glow(g,0,2,25,10,'247,145,153',.22);
  g.scale(1-.35*round+.038*grin,1);
  const w=21.84-.9*o, top=.94-3.12*o-1.1*round, low=3.52+10.96*o+1.15*grin;
  const left=-.6-grin*1.8,right=-.98-grin*1.76;
  const upper='M'+(-w)+' '+left+' C-15 3 -9 '+(top-.6)+' 0 '+top+' C9 '+(top+.31)+' 14 3 '+w+' '+right;
  const bottom=' Q'+(w*.31)+' '+low+' 0 '+low+' Q'+(-w*.47)+' '+low+' '+(-w)+' '+left;
  const path=upper+bottom+'Z';
  glow(g,0,low,20,6,'234,113,127',.29);
  g.save();g.clip(new Path2D(path));
  g.fillStyle=shade(g,0,top,0,low,[[0,'#7c3043'],[.45,'#a54459'],[1,'#ec8992']]);
  g.fillRect(-26,-10,52,39);
  dot(g,1,low+1.73,16.7,'#f3959e',7.9*o+2);
  dot(g,-2,low+1.38,9.5,'#ffb1af',5.4*o);
  const teeth=top+4.03-.91*round;
  paint(g,'M-23 -8 H23 L21 0 Q0 '+(teeth*1.72)+' -21 0Z',shade(g,-19,0,19,0,[[0,'#b24e58'],[.23,'#fff5f4'],[.58,'#fff'],[.82,'#fff8f8'],[1,'#cb6c71']]));
  g.restore();
  const lipInk=shade(g,-22,0,22,0,[[0,'#641e23'],[.13,'#923e39'],[.33,'#d98482'],[.68,'#df9191'],[.88,'#8f312e'],[1,'#64151a']]);
  line(g,path,lipInk,.66+.23*o);
  line(g,'M-22 '+left+' Q-19 1 -15 1.37 M21.8 '+right+' Q19 .71 15 1.32','#70232a',1.19);
  line(g,'M-2 '+(low+2.1)+' l3.25 -.13','#fffefa',.91);g.restore()
}
function drawFace(g,m){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.setTransform(3,0,0,3,240,90);
  for(const s of [-1,1]){
    glow(g,44*s,19,25,14,'248,101,126',m.blush*.33);
    drawEye(g,s,m)
  }
  lips(g,m)
}
// Measured contours on the 941 by 1672 alpha master, in picture pixels.
// These pieces are made as runtime textures. The master art is never overwritten.
const fringeBounds=[368,268,170,313];
const sleeveMask='M366 466 L475 462 C477 487 485 511 494 535 Q506 574 516 597 L527 628 C544 650 565 643 559 688 L560 700 L568 721 L570 702 Q567 685 580 677 Q587 647 584 624 L601 590 Q614 561 628 531 L646 464 L682 464 Q674 546 671 579 Q675 633 677 707 Q677 749 658 752 Q643 759 635 761 Q626 777 621 797 L615 796 L615 806 L617 825 Q617 846 612 851 L595 868 Q590 871 590 864 L576 869 Q570 870 572 865 L561 874 Q551 876 551 866 L534 865 Q511 868 518 850 Q529 838 529 826 L530 801 L532 788 Q513 795 511 784 L486 735 Q449 735 428 710 Q423 700 424 674 Q424 639 412 611 Q381 543 366 466Z';
function cutout(original,base,rect,path){
  const [x,y,w,h]=rect, layer=sheet(w,h),p=new Path2D(path);
  layer.save();layer.translate(-x,-y);layer.clip(p);layer.drawImage(original,0,0);layer.restore();
  base.save();base.clip(p);base.clearRect(x-1,y-1,w+2,h+2);base.restore();
  return layer.canvas
}
function layerParts(image){
  const base=sheet(W,H,true);base.drawImage(image,0,0);
  const pieces=[];
  const originals=base.getImageData(0,0,W,H).data;
  // Track the blue contour at the back of each sleeve.
  function seam(left){
    let v=left?372:689;
    let p=left?'M130 309 L302 309':'M845 340';
    for(let y=left?309:340;y<=(left?599:730);y++){
      const d=left?1:-1;
      for(let x=left?max(318,v-6):min(712,v+6);left?x<410:x>625;x+=d){
        const i=(y*W+x)*4;
        if(originals[i+3]>140&&originals[i+2]-originals[i]>34&&originals[i+2]>161){v=x;break}
      }
      p+=' L'+(left?v-1:y>=683?676:v+3.35)+' '+y
    }
    return p+(left?' L396 610 Q348 655 325 722 L130 735Z':' L845 749 Z')
  }
  function part(kind,img,rect,step=10){pieces.push({kind,img,rect,step})}
  // Extend the dark underlayer beneath the silhouettes. Its edge stays on the
  // body, while the free tips are attached to the separate back-hair mesh.
  function rear(side,box,p,fill){
    const img=cutout(image,base,box,p),g=img.getContext('2d');
    g.save();g.globalCompositeOperation='destination-over';g.translate(-box[0],-box[1]);
    if(side==='right'){
      const strand=shade(g,638,583,678,577,[[0,'#282438'],[.71,'#3d394d'],[.94,'#453e51'],[1,'#4d485b']]);
      paint(g,'M676 531 Q641 665 698 683 Q658 674 649 632 Q627 593 676 531Z',strand);
      line(g,'M684 680 Q640 654 657 582','#201a31',1.2);
      line(g,'M681 632 Q639 602 678 532','#423d53',3.6)
    }
    paint(g,fill,shade(g,0,316,0,680,[[0,'#292738'],[.58,'#3a3546'],[1,'#252131']]));
    g.restore();
    part(side,img,box,8)
  }
  rear('left',[126,290,290,448],seam(true),
    'M386 298 Q346 333 347 389 L339 493 L322 546 Q314 612 336 673 Q358 665 426 649 L424 368Z');
  rear('right',[620,280,230,480],seam(false),
    'M669 363 L693 371 L694 410 L692 428 L684 480 L682 502 L677 550 L675 582 Q669 644 679 665 L683 679 Q655 665 630 618 L625 509 Z');
  // Isolate the loose front ringlet, including fine dark linework on the knit.
  const [x,y,w,h]=fringeBounds,locks=sheet(w,h);
  locks.drawImage(image,-x,-y);
  const p=locks.getImageData(0,0,w,h),d=p.data;
  const shoulder=new Path2D('M407 271 L490 271 L500 301 L525 332 L498 383 L484 410 L534 424 L529 504 L517 532 L531 572 L476 577 L433 535 L415 502 L397 461 L374 426 L378 362 L410 347 L438 317 L411 313Z');
  const fill=sheet(w,h);fill.translate(-x,-y);
  // Use a smooth continuation for the very narrow reveal below each strand.
  paint(fill,'M365 267 H546 V579 H365Z',shade(fill,387,346,482,340,[
    [0,'#a7cefd'],[.34,'#88b4f1'],[.65,'#acd7ff'],[.79,'#79a9e0'],[1,'#a0c7f6']]));
  paint(fill,'M495 300 Q447 383 479 478 L493 524 Q499 549 509 576 L538 578 L538 304Z',
    shade(fill,450,370,500,525,[[0,'#fff5f7'],[.53,'#ddcdd5'],[1,'#e7d9e2']]));
  line(fill,'M495 308 Q455 375 480 471 L509 574','#4b7cbd',1.6);
  const back=fill.getImageData(0,0,w,h).data,src=base.getImageData(x,y,w,h);
  for(let i=0;i<d.length;i+=4){
    const u=x+i/4%w,v=y+Math.floor(i/4/w);
    if(!base.isPointInPath(shoulder,u,v)){d[i+3]=0;continue}
    const blue=d[i+2]-d[i],light=d[i]+d[i+1]*.6+d[i+2]*.3;
    let a=1-smooth(184,342,light+max(0,blue-33)*2.15);
    if(v<324)a*=smooth(270,312,v);
    d[i+3]=Math.round(255*a);
  }
  locks.putImageData(p,0,0);
  const feather=sheet(w,h);feather.filter='blur(2.1px)';feather.drawImage(locks.canvas,0,0);
  const mask=feather.getImageData(0,0,w,h).data;
  for(let i=0;i<d.length;i+=4){
    const v=y+Math.floor(i/4/w);
    const edge=smooth(.001,.12,mask[i+3]/255)*smooth(311,347,v);
    for(let j=0;j<3;j++)src.data[i+j]=lerp(src.data[i+j],back[i+j],edge)
  }
  base.putImageData(src,x,y);
  // Shoulder and torso surfaces behind the moving arms.
  const cleaned=sheet(W,H);cleaned.drawImage(base.canvas,0,0);
  const sleeveRect=[354,456,340,432],sleeves=cutout(cleaned.canvas,base,sleeveRect,sleeveMask);
  base.save();base.clip(new Path2D(sleeveMask));
  paint(base,'M355 455 H685 L664 601 Q635 651 619 768 L618 890 H367Z',
    shade(base,442,804,619,829,[[0,'#985d4d'],[.28,'#b98271'],[.5,'#cf9982'],[.81,'#ecc6a9'],[1,'#fee5c6']]));
  paint(base,'M383 465 L650 478 L588 622 L506 609 L428 620Z',
    shade(base,459,513,513,503,[[0,'#8fb6eb'],[.4,'#b0d3fc'],[.93,'#ede6ee']]));
  paint(base,'M350 462 H478 Q483 559 507 589 L412 615 L363 592Z',
    shade(base,368,502,421,581,[[0,'#a1c6f7'],[1,'#6e9cd9']]));
  paint(base,'M656 454 L684 460 L665 608 L616 638 Q596 619 591 612 L594 600Z',
    shade(base,627,542,666,568,[[0,'#5785c6'],[1,'#98c0fa']]));
  // Continue the folds that are occluded by the hands and the left cuff.
  paint(base,'M401 604 Q411 675 491 733 L521 774 L473 808 L431 752Z','#bc8870');
  paint(base,'M445 738 Q484 767 510 758 L475 802Z','#dca991');
  paint(base,'M500 885 Q521 835 551 806 Q532 837 500 885Z','#b47761');
  line(base,'M524 659 Q521 738 479 801 Q499 784 518 774','#955943',1.36);
  line(base,'M616 769 Q623 816 615 879','#70413c',2.2);
  // Keep an overlap along the fixed portion of each elbow.
  base.drawImage(cleaned.canvas,342,449,358,109,342,449,358,109);
  base.restore();
  // Blend the fabric occluded by the cuffs back into the trouser leg.
  const pant=base.getImageData(408,614,292,303);
  for(let j=0;j<303;j++){
    const v=614+j;
    const right=617.65-((v-813)**2)*.00055;
    for(let i=0;i<292;i++){
      const u=408+i,idx=4*(j*292+i);
      if(u>right+1.15&&v<862&&u>615){pant.data[idx+3]=0;continue}
      if(u>right+1.15||v<=635)continue;
      const t=smooth(635,675,v)*smooth(905,874,v)*smooth(417,477,u)*lerp(1,smooth(615,601,u),smooth(853,876,v));
      if(t<.001)continue;
      const s=clamp(u-(right-611)-.105*(880-v)-.00016*(880-v)**2,440,610);
      const ref=((886+Math.floor(4*sin(v/50)))*W+Math.floor(s))*4;
      const fold=.91+.071*smooth(740,889,v)-.094*exp(-(((u-481+.21*(v-813))/18)**2));
      for(let q=0;q<3;q++)pant.data[idx+q]=lerp(pant.data[idx+q],fold*lerp(originals[ref+q],originals[ref+4+q],s%1),t);
      pant.data[idx+3]=lerp(pant.data[idx+3],255,t)
    }
  }
  base.putImageData(pant,408,614);
  line(base,'M610 700 Q621 790 615 869','#77433b',1.53);
  base.save();base.globalCompositeOperation='source-atop';
  glow(base,466,725,84,31,'156,97,75',.37);
  base.restore();
  part('body',base.canvas,[0,0,W,H],9);
  part('arms',sleeves,sleeveRect,6);
  part('curl',locks.canvas,fringeBounds,5);
  return pieces
}
// Gestures are a score of independent tracks. All times in seconds from cue.
// Durations include time to return to rest. The body has no baking or frame sprites.
const cues=[
  {id:'welcome',title:'おかえり',line:'おかえり。待ってたよ。',duration:3.62,
    speech:[[.22,.28,.9],[.41,.71,0],[.61,.5,.16],[.78,.23,0],[1.31,.76,0],[1.52,.07,0],[1.7,.54,0],[1.93,.73,0],[2.13,.39,.92]]},
  {id:'laugh',title:'ほほえみ',line:'ふふ、くすぐったいな。……もう一回？',duration:4.32,
    speech:[[.26,.36,.35],[.52,.45,.24],[1.04,.21,.78],[1.18,.43,.63],[1.34,.28,.71],[1.65,.64,0],[1.84,.28,0],[2.03,.61,.1],[2.84,.43,.78],[3.1,.25,.36],[3.37,.67,0],[3.57,.28,0]]},
  {id:'wink',title:'ウインク',line:'いってらっしゃい。きみならできるよ。',duration:4.28,
    speech:[[.18,.21,.12],[.51,.51,0],[.67,.62,0],[.92,.75,.06],[1.12,.25,.09],[1.7,.34,0],[1.86,.22,.12],[2.04,.67,0],[2.21,.61,.1],[2.42,.5,0],[2.55,.22,.07],[2.71,.32,.81],[2.94,.48,.76]]},
  {id:'breeze',title:'潮風',line:'ひと休みしようか。お茶、いれてあげる。',duration:5,
    speech:[[.85,.28,.06],[1,.42,.9],[1.2,.64,0],[1.37,.3,.6],[1.58,.32,.04],[1.85,.39,.66],[2.12,.61,0],[2.72,.53,.76],[2.94,.62,0],[3.38,.24,0],[3.55,.45,.03],[3.78,.59,0],[3.94,.63,0],[4.13,.52,0],[4.29,.25,.8]]}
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
  let smile=.025,blush=.05,gust=0,lookX=0,lookY=0,open=0,round=0,bend=0,reach=0;
  const cycle=(t+1.65)%17.83;
  let shut=max(blinkAt(cycle,3.2),blinkAt(cycle,7.46),blinkAt(cycle,7.81),blinkAt(cycle,11.48),blinkAt(cycle,15.67));
  let wink=0;
  if(cue&&a>=0&&a<cue.duration){
    const e=(t0,t1,t2,t3)=>envelope(a,t0,t1,t2,t3);
    if(which===0){
      const bow=e(.04,.76,.91,1.63),hello=e(.78,1.57,2.41,3.53);
      nod=bow*18-hello*4;tilt=6.7*bow-4.6*hello;
      bend=bow*.057+hello*.021;
      lean=11*bow-15*hello;weight=-7*bow+5*hello;rise=9.2*bow-5*hello;
      shrug=2.8*hello;handsY=8*bow-15*hello;handsX=-11*bow+8*hello;
      shut=max(shut,blinkAt(a,.68,.264));smile+=.65*hello+.18*bow;
      blush+=.39*hello;lookY=2.35*bow
    }else if(which===1){
      const laugh=e(0,.31,.81,1.5),ask=e(2.18,2.96,3.52,4.26);
      const bounce=pulse(a,.02,.84,2.64);
      tilt=-5* laugh+12.9*ask;nod=6* laugh-2.73*ask+2.8*bounce;
      lean=-19*laugh+24*ask;weight=9*laugh-9*ask;rise=-4*laugh+6*bounce;
      shrug=11*laugh-2.8*bounce+2.4*ask;
      handsX=-18*laugh+15*ask;handsY=-27*laugh-12*ask+5*bounce;reach=3*laugh;
      smile+=.92*e(.02,.3,1.4,2.22)+.46*ask;blush+=.86*e(.07,.72,2.16,4.28);
      bend=.018*laugh+.042*ask;shut=max(shut,blinkAt(a,.29,.65),blinkAt(a,2.44));lookX=-1.8*e(1.1,1.46,2.11,2.65);
    }else if(which===2){
      const turn=e(.05,.56,1.13,1.81),up=e(1.34,1.84,2.57,3.94),accent=e(2.45,2.68,3.03,3.65);
      tilt=9.2*turn-4.46*up-4.21*accent;
      lean=19*turn-22*up;rise=-5.26*turn+1.8*up-5*accent;
      nod=-3.3*turn+5.2*up-6*accent;bend=.014*turn+.065*up+.019*accent;
      weight=-9*turn+7*up;handsX=13*turn-19*up;handsY=-11*turn-18*up-6*accent;
      wink=e(2.45,2.58,3.039,3.191);shut=max(blinkAt(a,1.408),shut*(1-e(2.02,2.33,3.32,3.62)));
      smile+=.5*turn+.77*up;blush+=.66*up;shrug=5.65*up+3.21*accent;
    }else{
      const air=e(.09,1.16,1.65,3.21),rest=e(2.03,2.93,4,4.98);
      gust=air*1.05+rest*.32;
      tilt=12.6*air-3.6*rest;nod=-9.7*air+2*rest;lean=24*air-9*rest;rise=-7.64*air;
      weight=-12*air;handsY=6.4*air-9*rest;handsX=13*air-8*rest;
      shrug=-3.7*air;lookX=3.25*air;lookY=-1.21*air;smile+=.43*rest+.19*air;
      shut=max(shut,blinkAt(a,1.73,.35));blush+=.35*rest;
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
    tilt:(tilt+1.43*sin(.94*t-.45)+aimX*2.81)*PI/180,
    nod:nod+aimY*3.2-1.8*sin(phase-.61),bend,
    lean:lean+4.38*drift+aimX*3.8,rise:rise-3.24*breath,
    shrug:shrug+breath*1.16, hip:weight-3.32*sin(.72*t+.75),
    handsX:handsX+3*sin(phase-.41),handsY:handsY-breath*1.4,reach,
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
  m.wind=(4.15*sin(1.83*t)+3.24*sin(1.16*t-.7)+4.1)*.75+33*m.gust;
  m.leftSwing=clamp(delta[1]*.56,-18,19);
  m.rightSwing=clamp(delta[2]*.59,-18,19);
  m.lockSwing=clamp(delta[3]*.57,-17,17);
  m.lagY=clamp(delta[5]*.3,-4,4);m.charm=delta[4];
  m.halo=clamp(delta[0]*.24,-6,6);
  m.lift=sin(t*1.96);
  return m
}

// The knit and the lock crossing it move independently. Test their outlines
// in the displayed pose, after the viewer has undone the camera transform.
const knitCenter=562,knitRadius=88;
function tapResponse(){
  const knit=[[491,363],[536,379],[565,386],[604,366],[629,398],[649,430],
    [649,454],[641,476],[617,507],[596,532],[523,532],[500,514],[483,458],[480,410]];
  const lock=[[426,339],[514,339],[502,368],[481,404],[479,421],[502,429],
    [527,433],[523,440],[509,445],[517,457],[519,478],[511,491],[495,502],[502,521],[500,540],[426,540]];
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
  const trim=spring(6.2,2.35),chain=spring(5.65,2.28);
  function push(side=0){
    fabric.push(16.7);tilt.push(2.45*side);
    trim.push(8.2);chain.push(4*side+1)
  }
  function hit(m,x,y){
    if(!m||!Number.isFinite(x+y))return false;
    if(!inside(knit,'body',m,x,y)||inside(lock,'curl',m,x,y))return false;
    surfacePoint(knitCenter,443,'body',m,p,0);
    push(clamp((x-p[0])/knitRadius,-1,1));return true
  }
  function apply(m,dt){
    m.fabric=clamp(fabric.step(dt),-19,22);
    m.fabricLean=clamp(tilt.step(dt),-4,4);
    m.trim=clamp(trim.step(dt),-7,9);
    m.pendant=clamp(chain.step(dt),-5,5);
    return m
  }
  function reset(){for(const s of [fabric,tilt,trim,chain])s.reset()}
  return {push,hit,apply,reset}
}

// A new expression can start immediately. Give a raised arm enough time to
// fold back to its resting position even if the user interrupts the wave.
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
  if(previous.release>0&&elapsed<.92){
    const down=1-smooth(0,.19+.55*previous.liftArm,elapsed);
    m.liftArm=max(m.liftArm,previous.liftArm*down);
    m.release=max(m.release,previous.release*(1-smooth(.19+.55*previous.liftArm,.36+.55*previous.liftArm,elapsed)));
    m.waveCamera=max(m.waveCamera,previous.waveCamera*(1-smooth(.21,.89,elapsed)))
  }
}
// The skinned paper meshes run in a transparent WebGL canvas. The surrounding
// terrace and the two planes of drifting petals are composited in scene space.
function surfacePoint(x,y,kind,m,out,i){
  const upper=smooth(642,307,y),pelvis=smooth(1490,793,y);
  // The outer shoulder belongs to the clavicle. Only the neck shares the
  // head's rotation below the jaw; otherwise a nod folds the whole sleeve.
  const dx=x-510,dy=y-269,rad=dx*dx+dy*dy;
  const head=lerp(smooth(337,236,y),smooth(280,194,y),smooth(52,148,abs(dx)));
  let u=x,v=y;
  if(head>0){
    const z=m.bend*head;
    const hx=(dx*m.ct-dy*m.st)*(1+z),hy=(dx*m.st+dy*m.ct)*(1+z*.68);
    u+=head*(hx-dx+m.aimX*1.75);
    v+=head*(hy-dy+m.nod+m.bend*29);
    if(kind==='body'&&y<248){
      const lateral=smooth(92,155,abs(x-484))*smooth(51,192,y);
      const fringe=smooth(78,114,y)*smooth(163,118,y)*smooth(78,46,abs(x-466));
      u+=lateral*(m.halo+1.6*sin(m.t*2.13+y*.027)+m.wind*.101)+fringe*(.76*sin(2.4*m.t)+.048*m.wind);
      v-=lateral*m.gust*2.1
    }
  }
  const rr=u-508,qq=v-304;
  const spread=smooth(52,158,abs(rr))*smooth(254,320,y)*smooth(533,374,y);
  let px=u+m.hip*pelvis+upper*(m.lean+(m.cr-1)*rr-m.sr*qq);
  const roll=lerp(1,.47,smooth(212,293,y));
  let py=v+upper*((.54+.26*head)*m.rise+roll*(m.sr*rr+(m.cr-1)*qq))-.43*m.shrug*spread;
  const chest=smooth(306,397,y)*smooth(597,435,y);
  px+=(m.breath*1.48+m.bend*39)*chest*clamp(rr/130,-1,1);
  py-=(m.breath*1.16+m.bend*16)*chest;
  // Broad vertical travel through the knit fades to zero before the neck,
  // armholes and belt. A smaller, slower response follows the necklace.
  if((kind==='body'||kind==='arms'||kind==='curl')&&y>302&&y<604&&(m.fabric||m.trim||m.pendant)){
    const band=smooth(314,405,y)*smooth(594,456,y);
    const lateral=smooth(433,505,x)*smooth(700,616,x);
    const side=clamp((x-knitCenter)/knitRadius,-1,1);
    const panel=band*lateral*(kind==='curl'?.13:kind==='arms'?.44:1);
    const swing=m.fabric+.87*side*m.fabricLean;
    py+=panel*swing;
    px+=panel*(m.fabricLean*.65-swing*side*.115);
    if(kind==='body'){
      const neckline=smooth(315,349,y)*smooth(410,349,y)*smooth(419,510,x)*smooth(648,592,x);
      const stone=smooth(37,6,Math.hypot(x-546,y-347));
      const stoneSide=(546-knitCenter)/knitRadius,stoneSwing=m.fabric+.87*stoneSide*m.fabricLean;
      const pivotY=smooth(314,405,347)*stoneSwing;
      const pivotX=smooth(314,405,347)*(.65*m.fabricLean-.115*stoneSide*stoneSwing);
      py+=lerp(neckline*.49*m.trim,pivotY+.94*m.trim-panel*swing,stone);
      px+=stone*(pivotX+m.pendant-panel*(m.fabricLean*.65-swing*side*.115))
    }
  }
  if(kind==='left'||kind==='right'){
    const left=kind==='left', sign=left?-1:1;
    const free=smooth(310,687,y),outside=smooth(117,306,abs(x-507));
    const hipEdge=left?smooth(577,681,y)*smooth(275,333,x):0;
    const w=free*(.11+.89*outside)*(1-.94*hipEdge);
    const q=m.t*(left?1.86:1.63)-.012*y+sign*1.53;
    px+=w*((left?m.leftSwing:m.rightSwing)+m.wind+5.8*sin(q+sign)+5.25*sign*cos(q*.49));
    py+=w*(m.lagY+4.21*sin(q)+1.64*cos(q*1.43)-m.gust*(20+12*outside));
  }else if(kind==='curl'){
    const free=smooth(314,562,y);
    px+=free*(m.lockSwing*.68+.276*m.wind+3.11*sin(2.25*m.t-.02*y));
    py+=free*(m.lagY+2.88*cos(2.4*m.t-.018*y)-m.gust*6.6)
  }else if(kind==='arms'){
    const arm=smooth(567,769,y);
    const elbow=smooth(563,657,y)*smooth(766,654,y);
    const swing=(x-565)/129;
    px+=arm*m.handsX+elbow*(swing*(m.reach-m.handsY*.12)+m.handsX*.19);
    py+=arm*m.handsY+elbow*(m.handsY*.156-m.shrug*.28);
    // Bent wrists travel as a pair, with fingers lagging a little behind the cuffs.
    px+=smooth(769,867,y)*(m.lockSwing*.08-m.handsX*.096+sin(m.t*1.59))
  }else if(kind==='body'&&rad<20500&&y>310){
    const w=smooth(30,6,Math.hypot(x-546,y-347));
    px+=w*clamp(m.charm*.77,-3,3);py+=w*(m.breath*.48-.64*m.gust)
  }
  out[i]=px;out[i+1]=py
}
function initSkin(image,extensions={}){
  const deform=extensions.point||surfacePoint;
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
  uniform float shadow,opacity;
  out vec4 color;
  void main(){
    vec4 c=texture(picture,uv);
    color=opacity*mix(c,vec4(0.084,0.025,0.066,0.155)*c.a,shadow);
  }`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('shader');
  gl.useProgram(prog);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const camera=gl.getUniformLocation(prog,'camera'),shadow=gl.getUniformLocation(prog,'shadow');
  const opacity=gl.getUniformLocation(prog,'opacity');
  const face=sheet(480,342);
  const layers=(extensions.cache||(extensions.cache=layerParts(image))).slice();
  extensions.layers?.(layers);
  layers.push({kind:'face',img:face.canvas,rect:[-80,-30,160,114],step:6});
  function prepare({kind,img,rect,step}){
    const [x,y,w,h]=rect,nx=Math.ceil(w/step),ny=Math.ceil(h/step),n=(nx+1)*(ny+1);
    const rest=new Float32Array(n*2),pos=new Float32Array(n*2),uv=new Float32Array(n*2),tri=[];
    const cosA=cos(faceAngle),sinA=sin(faceAngle);
    for(let j=0;j<=ny;j++){
      for(let i=0;i<=nx;i++){
        const k=j*(nx+1)+i,a=i/nx,b=j/ny,u=x+a*w,v=y+b*h;
        uv[k*2]=a;uv[k*2+1]=b;
        rest[k*2]=kind==='face'?482+u*cosA-v*sinA:u;
        rest[k*2+1]=kind==='face'?163+u*sinA+v*cosA:v;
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
      extensions.pose?.(m);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      const sx=2*k/width,sy=-2*k/height,tx=2*ox/width-1,ty=1-2*oy/height;
      gl.uniform4f(camera,sx,sy,tx,ty);
      for(const {kind,vao,pb,tx:texture,rest,pos,count} of rig){
        const alpha=extensions.opacity?extensions.opacity(kind,m):1;
        if(alpha<=.001)continue;
        gl.uniform1f(opacity,alpha);
        gl.bindVertexArray(vao);gl.bindTexture(gl.TEXTURE_2D,texture);
        if(kind==='face'){
          drawFace(face,m);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,face.canvas);gl.generateMipmap(gl.TEXTURE_2D)
        }
        for(let i=0;i<pos.length;i+=2)deform(rest[i],rest[i+1],kind,m,pos,i);
        gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,pos);
        if(kind==='arms'||kind==='pair'||kind==='curl'){
          gl.uniform4f(camera,sx,sy,tx-1.3*sx,ty+sy*(kind==='curl'?3:4));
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

// ★ XEVARION II：照れる（gestures.js の shy）だけを足す。手を振る・びっくりは調整中なので入れない
cues.push(
  {id:'shy',title:'照れる',line:'そんなに見つめられたら、照れちゃうな。',duration:4.55,
    speech:[[.31,.58,.67],[.6,.55,0],[.76,.2,.1],[1.04,.22,0],[1.21,.27,.6],[1.42,.49,.11],[1.65,.58,0],[1.85,.59,.1],[2.03,.62,0],[2.72,.45,.1],[2.9,.4,.1],[3.19,.71,0],[3.43,.3,.68],[3.65,.62,0]]}
);
function perform(t,index,a,px,py){
  const m=samplePose(t,index<4?index:-1,a,px,py);
  m.liftArm=0;m.release=0;m.waveCamera=0;m.bob=0;m.waving=0;m.startle=0;
  if(index<4||a<0||a>cues[index].duration)return m;
  const env=(...args)=>envelope(a,...args);
    const shy=env(.09,.94,2.06,3.13),peek=env(2.09,2.86,3.46,4.49);
    m.blush+=.95*env(.12,.54,3.29,4.51);m.smile+=.37*shy+.74*peek;
    m.tilt-=.117*shy-.223*peek;m.nod+=13.6*shy-5*peek;
    m.lean-=17*shy-19*peek;m.hip+=8*shy-7*peek;m.bend+=.055*peek;
    m.eyeX-=3.17*env(.02,.29,1.85,2.38);m.eyeY+=1.82*shy;
    m.shrug+=9*shy;m.handsX+=14*shy-14*peek;m.handsY-=22*shy+5*peek;
    m.closeL=m.closeR=max(blinkAt(a,.29),blinkAt(a,1.86,.37),.22*shy)
  for(const [time,height,vowel] of cues[index].speech){
    const u=exp(-(((a-time)/.104)**2));m.open+=height*u;m.round=max(m.round,vowel*u)
  }
  m.open=clamp(m.open);m.smile=clamp(m.smile);
  m.ct=cos(m.tilt);m.st=sin(m.tilt);m.cr=cos(m.lean/396);m.sr=sin(m.lean/396);
  return m
}
export { W, H, cues, perform, springs, motionFrame, tapResponse, blendGesture, initSkin };
