(() => {
'use strict';
const canvas=document.querySelector('#scene'), bg=canvas.getContext('2d',{alpha:false}),fx=document.querySelector('#effects').getContext('2d');
let ctx=bg;
let W=630,H=750,F=620;const TAU=Math.PI*2, FINAL_TIME=26;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
let seed=68239;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const rgb=(v)=>'rgb('+v.map(Math.round).join(',')+')';
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const hsl=(h,s,l)=>'hsl('+h+' '+s+'% '+l+'%)';
function off(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const palettes=[
 {h:349,s:83,l:43,night:[349,88,60]}, {h:335,s:74,l:66,night:[327,91,68]},
 {h:18,s:94,l:53,night:[345,95,64]}, {h:44,s:95,l:58,night:[31,94,68]},
 {h:288,s:74,l:61,night:[266,92,73]}, {h:219,s:75,l:66,night:[206,100,76]},
 {h:50,s:56,l:90,night:[199,79,91]}, {h:3,s:86,l:58,night:[353,96,64]},
 {h:322,s:58,l:82,night:[311,90,83]}, {h:0,s:76,l:32,night:[349,95,57]}
];
function petal(g,x,y,ang,length,width,h,s,l,type,night){
 g.save();g.translate(x,y);g.rotate(ang);
 const grad=g.createLinearGradient(0,3,0,-length);
 grad.addColorStop(0,hsl(h+6,s,Math.max(8,l-25)));grad.addColorStop(.42,hsl(h,s,l-5));
 grad.addColorStop(.82,hsl(h-7,s-5,Math.min(88,l+12)));grad.addColorStop(1,hsl(h-4,s-9,Math.min(95,l+18)));
 g.fillStyle=grad;g.beginPath();g.moveTo(0,4);
 if(type==='daisy'){
 g.bezierCurveTo(-width*.95,-length*.31,-width*.67,-length*.98,-width*.18,-length);
 g.bezierCurveTo(width*.42,-length*1.04,width*.98,-length*.38,0,4);
 }else{
 g.bezierCurveTo(-width*.7,-length*.15,-width*1.1,-length*.77,-width*.45,-length*.94);
 g.bezierCurveTo(-width*.12,-length*1.13,width*.25,-length*.96,width*.53,-length*.99);
 g.bezierCurveTo(width*1.12,-length*.64,width*.75,-length*.15,0,4);
 }
 g.closePath();g.fill();g.strokeStyle=night?'rgba(255,230,250,.27)':'rgba(255,238,218,.13)';g.lineWidth=.85;g.stroke();
 if(length>21){g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(width*.18,-length*.43,-width*.07,-length*.87);g.strokeStyle='rgba(255,241,230,.11)';g.lineWidth=.9;g.stroke();}
 g.restore();
}
function blossom(p,type,variation,night){
 const c=off(192,192),g=c.getContext('2d');
 const [h,s,l]=night?p.night:[p.h,p.s,p.l]; const center=96;
 g.translate(center,center);g.scale(1,.84+variation*.06);
 // A darker petal collar under the overlapping, curled petals.
 g.fillStyle=hsl(h+3,s,Math.max(9,l-29));g.beginPath();g.ellipse(0,0,75,66,0,0,TAU);g.fill();
 if(type==='daisy'){
  for(let ring=0;ring<2;ring++){const n=ring?11:13;for(let i=0;i<n;i++){const a=i*TAU/n+variation*.29+ring*.23;petal(g,0,0,a,(ring?61:79)*(1+.06*Math.sin(i*7+variation)),ring?18:22,h,s,l+(ring?4:0),'daisy',night)}}
  const d=g.createRadialGradient(-7,-8,1,0,0,24);d.addColorStop(0,'#fff6a6');d.addColorStop(.5,'#e9b64c');d.addColorStop(1,'#a26125');g.fillStyle=d;g.beginPath();g.arc(0,0,22,0,TAU);g.fill();
  for(let i=0;i<55;i++){let a=i*2.399,r=Math.sqrt(i/55)*20;g.fillStyle=i%3?'#f8d568':'#9b6328';g.beginPath();g.arc(Math.cos(a)*r,Math.sin(a)*r,1.6,0,TAU);g.fill()}
 } else {
  const rings=type==='peony'?6:5;
  for(let ring=0;ring<rings;ring++){
   const rr=ring/(rings-1),n=Math.round(mix(type==='peony'?13:9,5,rr)),r=mix(51,3,rr),len=mix(37,15,rr),wide=mix(33,10,rr);
   for(let i=0;i<n;i++){const a=TAU*i/n+ring*.6+variation*.54;const jitter=1+.11*Math.sin(i*4.23+variation+ring);let px=Math.sin(a)*r,py=-Math.cos(a)*r;petal(g,px,py,a+.1*Math.sin(i*4),len*jitter,wide*jitter,h+Math.sin(i+ring)*5,s,clamp(l+ring*1.2+Math.sin(i*2.1)*6,20,90),'rose',night)}
  }
  for(let i=0;i<6;i++){const a=i*1.9+variation;petal(g,Math.sin(a)*4,Math.cos(a)*4,a,11,8,h,s,l+7,'rose',night)}
 }
 return c;
}
const assets=palettes.map((p,i)=>Array.from({length:3},(_,j)=>{
 const type=(i===5||i===6||i===3&&j===1)?'daisy':j===2?'peony':'rose';
 const d=blossom(p,type,j,false),n=blossom(p,type,j,true);function mip(c){return [12,24,48,96,192].map(k=>{let a=off(k,k);a.getContext('2d').drawImage(c,0,0,k,k);return a})}return {day:mip(d),night:mip(n)}
}));
const plants=[];
function plant(x,z,near){
 const patch=Math.sin(x*.44+z*.07)*Math.cos(z*.16-x*.05);
 const idx=rand()<.39?Math.floor(rand()*palettes.length):patch>.44?2:patch<-.45?0:patch>.08?1:patch<-.08?8:Math.floor(rand()*palettes.length);
 const height=.42+Math.pow(rand(),.85)*1.08, size=(.32+rand()*.46)*(near?1:1.05);
 plants.push({x,z,h:height,w:size,p:idx,v:Math.floor(rand()*3),phase:rand()*TAU,lean:rand()-.5,leaf:rand(),color:idx,dot:hsl(palettes[idx].h,62,palettes[idx].l)});
}
// Dense flower beds along the moving camera; the farther rows make a horizon of color.
for(let z=0;z<94;z+=.55){
 const span=Math.min(45,14+z*.40);
 for(let x=-span;x<span;x+=.64){if(rand()<.11)continue;plant(x+(rand()-.5)*.60,z+(rand()-.5)*.53,true)}
}
for(let i=0;i<8500;i++){const z=92+rand()*180;plant((rand()-.5)*(150+z*.48),z,false)}
for(let i=0;i<3200;i++){const z=272+rand()*620;plant((rand()-.5)*z*1.23,z,false)}
plants.sort((a,b)=>b.z-a.z);
let garden3d=null;try{garden3d=new Garden3D(document.querySelector('#scene3d'),plants,palettes)}catch(e){console.info('WebGL2 unavailable, using software depth renderer');try{garden3d=new SoftwareGarden(document.querySelector('#scene3d'),plants,palettes)}catch(err){console.warn('Software rendering unavailable',err.message);document.querySelector('#scene3d').style.display='none'}}
const stars=Array.from({length:520},()=>({x:rand(),y:rand()*.54,r:.35+rand()*1.5,p:rand()*TAU,b:.32+rand()*.68}));
const motes=Array.from({length:330},()=>({x:rand(),y:rand(),r:.4+rand()*2.2,p:rand()*TAU,s:rand()*23+7}));
const hearts=[{x:.18,y:.14,s:31},{x:.62,y:.17,s:26},{x:.74,y:.10,s:20},{x:.88,y:.31,s:36},{x:.13,y:.42,s:25},{x:.74,y:.48,s:28},{x:.53,y:.51,s:22}];
const glow=off(96,96);{const g=glow.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,'rgba(255,222,220,.75)');r.addColorStop(.2,'rgba(255,163,208,.36)');r.addColorStop(1,'rgba(255,105,180,0)');g.fillStyle=r;g.fillRect(0,0,96,96)}
const blueGlow=off(96,96);{const g=blueGlow.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,'rgba(191,241,255,.85)');r.addColorStop(.2,'rgba(150,199,255,.4)');r.addColorStop(1,'rgba(115,162,255,0)');g.fillStyle=r;g.fillRect(0,0,96,96)}

// A seamless ground texture supplies soil, thatch and tiny grassy details between
// the individually modeled blades. Sampled in world-space perspective.
const groundTile=off(256,256);
{
 const g=groundTile.getContext('2d');let state=47561;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const textures=['rgba(18,32,10,.23)','rgba(94,124,41,.27)','rgba(148,154,70,.18)','rgba(49,61,21,.35)','rgba(17,31,11,.40)','rgba(92,66,28,.18)'];
 for(let i=0;i<11000;i++){
  const x=random()*256,y=random()*256,l=1+random()*4,a=random()*Math.PI*2;
  g.strokeStyle=textures[Math.floor(random()*textures.length)];g.lineWidth=.55+random()*1.05;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
 }
 for(let i=0;i<190;i++){
  const x=random()*256,y=random()*256,r=1+random()*3;g.fillStyle='rgba(29,31,9,.17)';g.beginPath();g.ellipse(x,y,r,r*.62,random()*Math.PI,0,Math.PI*2);g.fill();
 }
}
const groundPattern=bg.createPattern(groundTile,'repeat');
function textureGround(camX,camY,camZ,pitch,night,horizon){
 if(!groundPattern||typeof DOMMatrix==='undefined')return;
 const c=Math.cos(pitch),s=Math.sin(pitch),center=H*.46;
 bg.save();bg.fillStyle=groundPattern;
 for(let y=Math.max(0,Math.ceil(horizon+6));y<H;y+=4){
  const v=(center-y-2)/F,den=v*c-s;if(Math.abs(den)<.00001)continue;
  const z=(-camY*c-v*camY*s)/den,depth=z*c+camY*s;
  if(z<0||z>75||depth<.1)continue;
  const tileUnit=2.4/256,scaleX=tileUnit*F/depth,scaleY=Math.max(.028,tileUnit*F*camY/(depth*depth));
  const xOffset=W*.5-camX*F/depth;
  const textureY=((z+camZ)%2.4+2.4)%2.4/tileUnit;
  groundPattern.setTransform(new DOMMatrix([scaleX,0,0,scaleY,xOffset,y+2-textureY*scaleY]));
  bg.globalAlpha=(.67-.31*night)*Math.min(1,(75-z)/16);
  bg.fillRect(0,y,W,4);
 }
 bg.restore();
}
function gradientCircle(x,y,r,colors){const g=ctx.createRadialGradient(x,y,0,x,y,r);colors.forEach(([p,c])=>g.addColorStop(p,c));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function render(t){
 ctx=bg;ctx.globalAlpha=1;
 const evening=ease(3,10.5,t),night=ease(10.7,14,t),dawn=1-evening, close=ease(0,6.5,t);
 const camZ=mix(-2,16,close)+7*ease(6,12,t)+2*ease(12,20,t);
 const camY=mix(15,1.82,close)+.06*Math.sin(t*.7)*close;
 const camX=(Math.sin(Math.min(t,FINAL_TIME)*.42)*.7+.045*Math.sin(Math.max(0,t-FINAL_TIME)*.38))*close;
 const pitch=mix(.28,.035,close);
 const co=Math.cos(pitch),si=Math.sin(pitch),cx=W*.5,cy=H*.46;
 const horizon=cy-F*Math.tan(pitch);
 const sky=ctx.createLinearGradient(0,0,0,H*.62);
 const top=blend(blend([241,143,90],[139,71,94],evening),[16,20,47],night);
 const mid=blend(blend([250,180,111],[221,97,99],evening),[25,32,60],night);
 const bottom=blend(blend([252,220,162],[251,164,115],evening),[57,54,93],night);
 sky.addColorStop(0,rgb(top));sky.addColorStop(.5,rgb(mid));sky.addColorStop(1,rgb(bottom));ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // Wide sunset haze and soft bands of high clouds.
 const sunX=W*(.38+.55*ease(0,10,t)),sunY=mix(horizon-86,horizon+21,ease(0,12,t));
 if(night<.99){
 ctx.globalAlpha=1-night;
 gradientCircle(sunX,sunY,210,[[0,'rgba(255,246,191,.95)'],[.15,'rgba(255,218,138,.55)'],[.5,'rgba(255,185,117,.18)'],[1,'rgba(255,170,100,0)']]);
 ctx.fillStyle='#fff2c9';ctx.beginPath();ctx.arc(sunX,sunY,mix(27,24,evening),0,TAU);ctx.fill();ctx.globalAlpha=1;
 }
 for(let k=0;k<5;k++){const y=H*(.08+k*.052)+8*Math.sin(k*2+t*.05);const gr=ctx.createLinearGradient(0,y-9,0,y+16);gr.addColorStop(0,'rgba(255,237,211,0)');gr.addColorStop(.5,'rgba(255,232,211,'+(.045*(1-night))+')');gr.addColorStop(1,'rgba(255,234,211,0)');ctx.fillStyle=gr;ctx.fillRect(0,y-9,W,30)}
 if(night>.01){
  ctx.globalAlpha=night;for(const st of stars){let alpha=st.b*(.63+.37*Math.sin(st.p+t*1.2));ctx.fillStyle='rgba(239,241,255,'+Math.max(.08,alpha)+')';ctx.beginPath();ctx.arc(st.x*W,st.y*H,st.r,0,TAU);ctx.fill()}
  const mx=W*.82,my=H*.15;gradientCircle(mx,my,83,[[0,'rgba(255,248,219,.86)'],[.26,'rgba(255,244,216,.2)'],[1,'rgba(255,240,210,0)']]);
  ctx.fillStyle='#fffdf3';ctx.beginPath();ctx.arc(mx,my,24,0,TAU);ctx.fill();ctx.fillStyle='rgba(190,194,195,.18)';ctx.beginPath();ctx.ellipse(mx-8,my-6,7,5,-.7,0,TAU);ctx.ellipse(mx+6,my+5,5,8,.5,0,TAU);ctx.fill();ctx.globalAlpha=1;
 }
 // A distant textured horizon, and a perspective-shaded meadow.
 const ground=ctx.createLinearGradient(0,horizon,0,H);ground.addColorStop(0,rgb(blend(blend([161,143,93],[127,99,81],evening),[59,54,75],night)));ground.addColorStop(.18,rgb(blend([83,107,48],[23,43,49],night)));ground.addColorStop(1,rgb(blend([36,65,25],[6,19,25],night)));
 ctx.fillStyle=ground;ctx.fillRect(0,horizon,W,H-horizon);
 textureGround(camX,camY,camZ,pitch,night,horizon);
 ctx.fillStyle='rgba(30,41,31,.1)';for(let i=0;i<12;i++){let x=(i*59+t*2)%W;ctx.beginPath();ctx.ellipse(x,horizon+4,47,5,0,0,TAU);ctx.fill()}
 const rendered3d=garden3d&&garden3d.render(t,camX,camY,camZ,pitch,night,evening,W,H,F);
 if(!rendered3d)for(const p of plants){
  const dz=p.z-camZ;if(dz<1.65)continue;
  const dx=p.x-camX;
  const ry=-camY;const baseDepth=dz*co-ry*si, baseV=ry*co+dz*si;
  const topY=p.h-camY,depth=dz*co-topY*si;if(depth<.2)continue;
  const scale=F/depth;const sway=Math.sin(t*1.1+p.phase)*(p.h*.035);
  const x=cx+(dx+sway+p.lean*.17)*scale;
  const y=cy-(topY*co+dz*si)*scale;
  const size=p.w*scale*1.18;
  if(x<-size||x>W+size||y<-size||y>H+size*2)continue;
  const fog=clamp((dz-35)/185)*.53;
  if(size<5.7){ctx.globalAlpha=1-fog;ctx.fillStyle=p.dot;ctx.fillRect(x,y,Math.max(1,size),Math.max(1,size*.64));continue}
  const bx=cx+dx*F/baseDepth,by=cy-baseV*F/baseDepth;
  if(size>8){
   ctx.globalAlpha=(1-fog)*.92;
   ctx.strokeStyle=night>.5?'#203c32':'#41632a';ctx.lineWidth=clamp(scale*.022,.7,7);
   ctx.beginPath();ctx.moveTo(bx,by);ctx.quadraticCurveTo(bx+(x-bx)*.42,by+(y-by)*.72,x,y);ctx.stroke();
   if(size>17){
    let leafS=size*.42,ly=mix(by,y,.42),lx=mix(bx,x,.44),direction=p.leaf>.5?1:-1;
    ctx.fillStyle=night>.5?'#294f43':'#557c37';ctx.beginPath();ctx.moveTo(lx,ly);ctx.quadraticCurveTo(lx+direction*leafS*.66,ly-leafS*.8,lx+direction*leafS*1.12,ly-leafS*.72);ctx.quadraticCurveTo(lx+direction*leafS*.72,ly+leafS*.26,lx,ly);ctx.fill();
    ctx.fillStyle=night>.5?'#1b3e33':'#3b622b';ctx.beginPath();ctx.moveTo(lx,ly);ctx.quadraticCurveTo(lx-direction*leafS*.66,ly-leafS*.6,lx-direction*leafS*.9,ly-leafS*.55);ctx.quadraticCurveTo(lx-direction*leafS*.56,ly+leafS*.3,lx,ly);ctx.fill();
   }
  }
  const a=assets[p.p][p.v],mip=size<13?0:size<27?1:size<55?2:size<112?3:4;const bloomH=size*mix(.78,1,close);
  ctx.globalAlpha=1-fog;
  if(night>.02&&size>7){
   ctx.globalAlpha=night*(1-fog)*.62;
   ctx.drawImage(p.p===5||p.p===6?blueGlow:glow,x-size*.90,y-bloomH*.90,size*1.8,bloomH*1.8);
  }
  ctx.globalAlpha=(1-fog)*(1-night);if(night<.999)ctx.drawImage(a.day[mip],x-size/2,y-bloomH/2,size,bloomH);
  if(night>.001){ctx.globalAlpha=(1-fog)*night;ctx.drawImage(a.night[mip],x-size/2,y-bloomH/2,size,bloomH)}
 }
 ctx.globalAlpha=1;ctx=fx;ctx.clearRect(0,0,W,H);ctx.globalAlpha=1;
 // Atmospheric veil at the meeting of the meadow and sky.
 const veil=ctx.createLinearGradient(0,horizon-9,0,horizon+H*.23);const haze=blend([255,214,166],[152,146,188],night);
 veil.addColorStop(0,'rgba('+haze.map(Math.round).join(',')+',.05)');veil.addColorStop(.18,'rgba('+haze.map(Math.round).join(',')+','+mix(.22,.07,night)+')');veil.addColorStop(1,'rgba(255,220,175,0)');ctx.fillStyle=veil;ctx.fillRect(0,horizon-9,W,H*.25);
 // Pollen at sunset, fireflies after dark.
 const sparkleAlpha=mix(.15,.95,night);
 for(const m of motes){const x=((m.x*W+Math.sin(m.p+t*.48)*27)%W+W)%W,y=((m.y*H-t*m.s*.34)%H+H)%H;if(y<horizon*.63)continue;let a=(.5+.5*Math.sin(m.p+t*1.6))*sparkleAlpha;ctx.fillStyle='rgba(255,246,221,'+a+')';ctx.beginPath();ctx.arc(x,y,m.r*(.5+night*.45),0,TAU);ctx.fill();if(night>.3&&m.r>1.8){ctx.strokeStyle='rgba(255,247,238,'+a*.66+')';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(x-m.r*2.3,y);ctx.lineTo(x+m.r*2.3,y);ctx.moveTo(x,y-m.r*2.3);ctx.lineTo(x,y+m.r*2.3);ctx.stroke()}}
 // Constellations in the shape of hearts, traced out of light.
 const heartA=ease(14.8,17.4,t);
 if(heartA>.001){for(let i=0;i<hearts.length;i++){let h=hearts[i],progress=ease(15.2+i*.14,17.5+i*.1,t);if(progress<=0)continue;const xx=h.x*W,yy=h.y*H+Math.sin(t*.8+i)*5;ctx.save();ctx.translate(xx,yy);ctx.globalAlpha=heartA*(.68+.26*Math.sin(t+i));ctx.shadowBlur=13;ctx.shadowColor='#ffc8ef';ctx.strokeStyle='#ffc8ee';ctx.lineWidth=1.35;ctx.beginPath();for(let j=0;j<=Math.floor(progress*96);j++){let a=j/96*TAU;let x=16*Math.sin(a)**3*h.s/17,y=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*h.s/17;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();ctx.restore();}}
 // Cinematic gold dust gathers around the final dedication.
 const final=ease(16.15,18.5,t);
 if(final>.01){ctx.save();ctx.globalCompositeOperation='screen';for(let i=0;i<150;i++){let a=i*2.399,rad=(i%45)/45,px=W*.5+Math.cos(a)*W*.38*rad+Math.sin(t+i)*10,py=H*.34+Math.sin(a)*H*.12*rad;ctx.fillStyle='rgba(255,227,174,'+final*(.26+.5*Math.abs(Math.sin(t*2+i)))+')';ctx.beginPath();ctx.arc(px,py,.5+(i%4)*.34,0,TAU);ctx.fill()}ctx.restore()}
 ctx.globalAlpha=1;
 document.querySelector('#caption').style.opacity=(ease(.65,2.2,t)*(1-ease(5.2,7.5,t))).toFixed(3);
 const end=document.querySelector('#ending');end.style.opacity=final.toFixed(3);end.style.transform='translateY('+((1-final)*12)+'px) scale('+(.95+final*.05)+')';
 const dedication=ease(20.1,21.8,t);const message=document.querySelector('#dedication');message.style.opacity=dedication.toFixed(3);message.style.transform='translateY('+((1-dedication)*7)+'px)';
}
// Match the scene to the browser viewport, keeping the 3D perspective intact.
const garden=document.querySelector('#garden');
const flowerCanvas=document.querySelector('#scene3d');
let t=0,prev=performance.now(),lastDraw=0;
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function resizeScene(){
 const width=Math.max(1,garden.clientWidth),height=Math.max(1,garden.clientHeight);
 const scale=Math.min(1,Math.sqrt(800000/(width*height)),1280/width,1000/height);
 const nextW=Math.max(2,Math.round(width*scale)),nextH=Math.max(2,Math.round(height*scale));
 if(nextW===W&&nextH===H&&canvas.width===nextW&&canvas.height===nextH&&resizeScene.ready)return;
 W=nextW;H=nextH;F=H*(620/750);
 canvas.width=W;canvas.height=H;
 document.querySelector('#effects').width=W;document.querySelector('#effects').height=H;
 if(garden3d&&typeof garden3d.resize==='function')garden3d.resize(W,H);
 else {flowerCanvas.width=W;flowerCanvas.height=H;}
 resizeScene.ready=true;
}
function draw(){resizeScene();render(t)}
function frame(now){
 const dt=Math.max(0,Math.min(.25,(now-prev)/1000));prev=now;
 if(!document.hidden){
  if(!reduceMotion)t+=dt;
  else t=FINAL_TIME;
  const interval=reduceMotion?500:(t>=FINAL_TIME?42:26);
  if(now-lastDraw>=interval){draw();lastDraw=now;}
 }
 requestAnimationFrame(frame);
}
if(reduceMotion)t=FINAL_TIME;
draw();prev=performance.now();
window.addEventListener('resize',()=>{resizeScene();render(t)});
document.addEventListener('visibilitychange',()=>{prev=performance.now()});
requestAnimationFrame(frame);
})();
