/* Garden rendering: individual curved petal meshes, GPU instancing, and a real depth buffer. */
(() => {
'use strict';
const TAU=2*Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const norm=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
function hue(h,s,l){
 s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{let k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return [f(0),f(8),f(4)];
}
class Geometry{
 constructor(){this.v=[];this.i=[]}
 grid(rows,cols,fn,mat){
  const b=this.v.length/8,points=[];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){const v=fn(r/rows,c/cols);points.push(v)}
  const pos=(r,c)=>points[clamp(r,0,rows)*(cols+1)+clamp(c,0,cols)];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
   const p=pos(r,c),a=pos(r+1,c),b0=pos(r-1,c),d=pos(r,c+1),e=pos(r,c-1);
   const ux=a[0]-b0[0],uy=a[1]-b0[1],uz=a[2]-b0[2],vx=d[0]-e[0],vy=d[1]-e[1],vz=d[2]-e[2];
   let n=norm(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);this.v.push(p[0],p[1],p[2],...n,mat,p[3]??1);
  }
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){let a=b+r*(cols+1)+c,z=a+cols+1;this.i.push(a,z,a+1,a+1,z,z+1)}
 }
}
function stem(g,lod){
 const sides=lod===2?7:lod===1?5:3;
 g.grid(5,sides,(t,u)=>{let a=u*TAU,r=.025*(1-.45*t),cx=.052*Math.sin(t*1.8);return [cx+Math.cos(a)*r,t*.99,Math.sin(a)*r,.72+.19*t]},0);
 if(lod===0)return;
 const leafCount=lod===2?4:2;
 for(let i=0;i<leafCount;i++){
  const a=i*2.4+.28,y=.24+i*(.50/leafCount),len=.33+(i%2)*.11,w=.10;
  g.grid(lod===2?8:4,lod===2?6:2,(t,u)=>{
   const v=u*2-1, width=w*Math.pow(Math.sin(Math.PI*t),.85)*(1+.09*Math.sin(t*31));const radial=t*len;
   const r=radial+.03,side=v*width; const ry=y+t*.20+Math.sin(t*Math.PI)*.07+.05*Math.abs(v)*Math.sin(t*Math.PI);
   const shade=.58+.32*(1-Math.abs(v))+.10*Math.sin(t*17+v*4);
   return [Math.cos(a)*r-Math.sin(a)*side,ry,Math.sin(a)*r+Math.cos(a)*side,shade];
  },0)
 }
 // Fine grass shoots around the stem, rooted below the flower.
 if(lod===2)for(let i=0;i<5;i++){
  let a=i*2.399,rad=.11+.04*i,height=.14+.035*(i%3);
  g.grid(3,1,(t,u)=>{const side=(u-.5)*.031*(1-t),r=rad+t*t*.12;return [Math.cos(a)*r-Math.sin(a)*side,height*t,Math.sin(a)*r+Math.cos(a)*side,.45+.4*t]},0)
 }
}
function rose(lod,peony){
 const g=new Geometry();stem(g,lod);
 // A closed, softly shaded bud supports the petals and fills any hidden gaps.
 g.grid(lod===2?11:lod===1?6:3,lod===2?22:lod===1?12:7,(t,u)=>{
  const a=u*TAU,b=t*Math.PI,r=.345*Math.sin(b);
  return [.052+r*Math.cos(a),1.035+.145*Math.cos(b),r*Math.sin(a),.47+.24*Math.sin(b)+.08*Math.cos(a*3)];
 },1);
 let rings=peony?
 [{n:11,r:.50,y:1.08,w:.23},{n:10,r:.40,y:1.12,w:.21},{n:9,r:.30,y:1.17,w:.18},{n:7,r:.21,y:1.20,w:.13},{n:6,r:.12,y:1.23,w:.10}]:
 [{n:9,r:.48,y:1.10,w:.23},{n:8,r:.39,y:1.15,w:.20},{n:7,r:.29,y:1.19,w:.17},{n:6,r:.20,y:1.23,w:.12},{n:5,r:.116,y:1.26,w:.08}];
 if(lod===1)rings=rings.filter((_,i)=>i!==3).map(o=>({...o,n:Math.max(4,o.n-2)}));
 if(lod===0)rings=[{n:7,r:.47,y:1.10,w:.23},{n:5,r:.25,y:1.22,w:.16}];
 let ringIndex=0;
 for(const ring of rings){
  for(let p=0;p<ring.n;p++){
   let a=p*TAU/ring.n+ringIndex*1.63,variation=1+.08*Math.sin(p*3.78+ringIndex*4);
   let inner=ring.r*.19,baseY=.94+ringIndex*.027,outerY=ring.y+.015*Math.sin(p*3.2),width=ring.w*variation,radius=ring.r*variation;
   g.grid(lod===2?13:lod===1?6:2,lod===2?12:lod===1?5:2,(t,u)=>{
    const v=u*2-1,v2=v*v;
    const envelope=Math.pow(Math.sin(Math.PI*(.085+.64*t)),.74)*(.22+.78*Math.pow(t,.64));
    const edge=Math.pow(t,3),wave=Math.sin(v*8.8+p*1.7+ringIndex)*.009*edge;
    let radial=inner+(radius-inner)*Math.pow(t,.87)-.028*edge-.089*v2*t;
    let side=v*width*envelope;
    // Curves open outwards from the bud, then fold and curl back into a soft cup.
    let y=baseY+(outerY-baseY)*Math.pow(t,.96)+.045*Math.sin(t*Math.PI)+.045*v2*Math.sin(t*Math.PI*.94);
    y+= .012*edge*Math.cos(v*5.7+p*.7)+wave*.50-.022*Math.pow(t,10)*(1-v2);
    const shade=.45+.53*Math.pow(t,.6)+.055*Math.sin(p*2+ringIndex)-.10*v2+.035*Math.cos(v*7+t*22);
    return [.052+Math.cos(a)*radial-Math.sin(a)*side,y,Math.sin(a)*radial+Math.cos(a)*side,shade];
   },1)
  }
  ringIndex++;
 }
 return g;
}
function daisy(lod){
 const g=new Geometry();stem(g,lod);
 const n=lod===0?7:lod===1?10:14;
 for(let i=0;i<n;i++){
  let a=i*TAU/n,len=.38+.035*Math.sin(i*7),w=.10+.01*Math.cos(i*2);
  g.grid(lod===2?8:lod===1?4:2,lod===2?6:lod===1?3:2,(t,u)=>{
   const v=u*2-1, radial=.055+t*len,side=v*w*Math.pow(Math.sin(Math.PI*(.04+t*.96)),.72),y=1.018+Math.sin(t*Math.PI)*.06-.13*t*t+.039*v*v*Math.sin(t*Math.PI);
   return [.052+Math.cos(a)*radial-Math.sin(a)*side,y,Math.sin(a)*radial+Math.cos(a)*side,.49+.47*t+.05*Math.cos(v*5)];
  },1)
 }
 g.grid(lod===2?6:3,lod===2?14:8,(t,u)=>{const a=u*TAU,r=.115*Math.sin(t*Math.PI/2);return [.052+r*Math.cos(a),1.015+.078*Math.cos(t*Math.PI/2),r*Math.sin(a),.72+.22*Math.sin(a*19)*Math.sin(t*26)]},2);
 return g;
}

// The meadow is composed of individual, rooted, curved blades. Tufts are scattered
// in stable world coordinates, not painted over the flower image.
const grassColors=[
 [[.23,.45,.10],[.095,.27,.16]],[[.32,.53,.12],[.14,.32,.17]],
 [[.16,.36,.075],[.07,.22,.13]],[[.40,.52,.15],[.16,.30,.15]],
 [[.20,.43,.085],[.11,.26,.13]],[[.22,.45,.15],[.10,.30,.19]]
];
function grassField(){
 let seed=93173;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const rows=[];let count=0;
 for(let z=-3;z<83;z+=.245){
  const tufts=[];
  for(let x=-28;x<28;x+=.245){
   const patch=.87+.12*Math.sin(x*.57+z*.8)+.09*Math.sin(z*1.3-x*.44);
   tufts.push({x:x+(rand()-.5)*.23,z:z+(rand()-.5)*.23,h:(.65+rand()*.65)*patch,s:.82+rand()*.36,rot:rand()*TAU,c:Math.floor(rand()*grassColors.length),v:rand()>.50?1:0});count++;
  }
  rows.push({z,tufts});
 }
 return {rows,count};
}
function makeGrassBlades(variant){
 const b=[];
 for(let i=0;i<8;i++){
  const a=i*2.39996+variant*.67,h=.18+.31*(.5+.5*Math.sin(i*17.17+variant*2.1));
  const r=.012+.037*(i%4)/3,arch=.045+.115*(.5+.5*Math.cos(i*6.27+variant));
  const width=.025+.032*(.5+.5*Math.sin(i*4.49+variant));
  b.push({a,ca:Math.cos(a),sa:Math.sin(a),h,r,arch,w:width,shade:.78+.22*Math.sin(i*7.932+variant)});
 }
 return b;
}
const grassBlades=[makeGrassBlades(0),makeGrassBlades(1)];
function grassMesh(lod,variant){
 const g=new Geometry(),blades=grassBlades[variant],n=lod?8:4;
 for(let i=0;i<n;i++){
  const b=blades[i];g.grid(lod?5:2,lod?2:1,(t,u)=>{
   const v=(u-.5)*2,side=v*b.w*.5*Math.pow(1-t,.7),r=b.r+b.arch*t*t;
   // A little crease down the centre of each tapered leaf.
   return [b.ca*r-b.sa*side,b.h*t-.045*t*t*t+Math.abs(v)*.004*Math.sin(t*Math.PI),b.sa*r+b.ca*side,b.shade*(.56+.47*t)+.10*(1-Math.abs(v))];
  },3)
 }
 return g;
}
function packed(r,g,b){return (0xff000000|Math.round(clamp(b)*255)<<16|Math.round(clamp(g)*255)<<8|Math.round(clamp(r)*255))>>>0}
function grassPalette(night){
 return grassColors.map(([day,dark])=>Array.from({length:8},(_,i)=>{
  const lit=.40+.62*i/7;
  return packed(...day.map((v,k)=>(v*lit*(1-night)+dark[k]*(.50+.62*i/7)*night)));
 }));
}
function drawGrassSegment(pixels,depth,w,h,x0,y0,d0,x1,y1,d1,width0,width1,c,edge){
 const dx=x1-x0,dy=y1-y0,steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
 if((x0<-5&&x1<-5)||(x0>w+5&&x1>w+5)||(y0<-5&&y1<-5)||(y0>h+5&&y1>h+5))return;
 const ix=dx/steps,iy=dy/steps,id=(d1-d0)/steps;let xx=x0,yy=y0,zz=d0;
 // Span over the minor axis, so a tapered blade stays slender instead of looking
 // like a thick vertical painted stroke.
 const horizontal=Math.abs(dx)>Math.abs(dy);
 for(let k=0;k<=steps;k++,xx+=ix,yy+=iy,zz+=id){
  const X=Math.round(xx),Y=Math.round(yy);if(X<0||X>=w||Y<0||Y>=h)continue;
  const a=Y*w+X;if(zz<depth[a]){depth[a]=zz;pixels[a]=c}
  const width=width0+(width1-width0)*(k/steps);
  if(width>1.28){
   const radius=Math.min(5,Math.floor(width*.5+.5));
   for(let j=1;j<=radius;j++){
    if(horizontal){
     if(Y-j>=0&&zz<depth[a-j*w]){depth[a-j*w]=zz;pixels[a-j*w]=edge}
     if(Y+j<h&&zz<depth[a+j*w]){depth[a+j*w]=zz;pixels[a+j*w]=c}
    }else{
     if(X-j>=0&&zz<depth[a-j]){depth[a-j]=zz;pixels[a-j]=edge}
     if(X+j<w&&zz<depth[a+j]){depth[a+j]=zz;pixels[a+j]=c}
    }
   }
  }
 }
}
function renderSoftwareGrass(field,t,camX,camY,camZ,co,si,f,cx,cy,w,h,night,pixels,depth){
 const colors=grassPalette(night);
 // Draw nearest to farthest, with the same depth buffer as the rose petals.
 for(const row of field.rows){
  const rowZ=row.z-camZ;
  if(rowZ<.4||rowZ>55)continue;
  const rd=rowZ*co+camY*si;
  const by=cy-(-camY*co+rowZ*si)*f/rd;
  const highest=by-f*.77/Math.max(rd,.5);
  if(highest>h+3||by<0)continue;
  const limit=rd*w/(2*f)+.42;
  const apparent=f/rd,bladeCount=apparent>75?8:apparent>32?6:apparent>17?4:2;
  // Far strands are smaller than one pixel; the textured ground fills the remaining area.
  if(apparent<7)continue;
  for(const p of row.tufts){
   if(Math.abs(p.x-camX)>limit)continue;
   const dz=p.z-camZ,dx=p.x-camX,r=p.rot,cs=Math.cos(r),sn=Math.sin(r);
   const wind=.022*Math.sin(t*2.1+p.x*.23+p.z*.47)+.013*Math.cos(t*1.2+p.z*.18);
   const blades=grassBlades[p.v],palette=colors[p.c];
   for(let i=0;i<bladeCount;i++){
    const b=blades[i],ux=b.ca*cs-b.sa*sn,uz=b.ca*sn+b.sa*cs;
    const length=b.h*p.h,arch=b.arch*p.s;
    const steps=apparent>28?3:2;let px=0,py=0,pd=0;
    for(let k=0;k<=steps;k++){
     const q=k/steps,spread=(b.r*p.s+arch*q*q);
     const wx=dx+ux*spread+wind*q*q*p.h,wz=dz+uz*spread,y=length*q-.045*p.h*q*q*q;
     const depthNow=wz*co-(y-camY)*si;
     if(depthNow<.18)break;
     const x=cx+wx*f/depthNow,screenY=cy-((y-camY)*co+wz*si)*f/depthNow;
     if(k>0){
      const bladeWidth=b.w*p.s*f/depthNow*(.57+.43*Math.abs(uz)),w0=bladeWidth*Math.pow(1-(k-1)/steps,.63),w1=bladeWidth*Math.pow(1-k/steps,.63);
      let level=Math.min(7,Math.max(0,Math.round(1.0+q*5.8+(b.shade-.75)*2.5)));
      drawGrassSegment(pixels,depth,w,h,px,py,pd,x,screenY,depthNow,w0,w1,palette[level],palette[Math.max(0,level-2)]);
     }
     px=x;py=screenY;pd=depthNow;
    }
   }
  }
 }
}
function compile(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(e)}return s;}
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aMaterial;
layout(location=3) in vec4 aPlacement;
layout(location=4) in vec4 aTint;
layout(location=5) in vec4 aNightTint;
uniform vec3 uCamera;
uniform vec2 uPitch;
uniform vec2 uProjection;
uniform float uTime;
out vec3 vNormal;
out vec3 vColor;
out float vMaterial;
out float vShade;
out float vDepth;
out vec3 vWorld;
uniform float uNight;
void main(){
 float rot=aTint.w,cs=cos(rot),sn=sin(rot);
 float height=aPlacement.w;
 vec3 p=aPos*vec3(aPlacement.z,height,aPlacement.z);
 vec3 n=normalize(aNormal/vec3(aPlacement.z,height,aPlacement.z));
 vec3 q=vec3(cs*p.x-sn*p.z,p.y,sn*p.x+cs*p.z);
 vec3 no=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);
 float phase=rot*1.7+aPlacement.x*.65+aPlacement.y*.12;
 float lean=sin(phase)*.12+sin(uTime*1.25+phase)*.052;
 float lean2=cos(phase*1.7)*.09+cos(uTime*.9+phase)*.038;
 q.x+=lean*q.y*q.y;q.z+=lean2*q.y*q.y;
 if(aMaterial.x>2.5){float breeze=sin(uTime*2.1+aPlacement.x*.23+aPlacement.y*.47);q.x+=breeze*.16*q.y*q.y;}
 no=normalize(no+vec3(-lean*no.y,0.,-lean2*no.y));
 vec3 world=q+vec3(aPlacement.x,0.,aPlacement.y);
 vec3 delta=world-uCamera;
 float depth=delta.z*uPitch.x-delta.y*uPitch.y;
 float vy=delta.y*uPitch.x+delta.z*uPitch.y;
 float near=.07,far=1000.;
 gl_Position=vec4(delta.x*uProjection.x,vy*uProjection.y+.08*depth, ((far+near)/(far-near))*depth-2.*far*near/(far-near),depth);
 vDepth=depth;vNormal=no;vMaterial=aMaterial.x;vShade=aMaterial.y;vWorld=world;
 vColor=mix(aTint.xyz,aNightTint.xyz,uNight);
}`;
const fs=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in float vMaterial;
in float vShade;
in float vDepth;
in vec3 vWorld;
uniform vec3 uCamera;
uniform float uNight;
uniform float uEvening;
uniform vec3 uFog;
out vec4 color;
void main(){
 vec3 n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
 vec3 view=normalize(uCamera-vWorld);
 vec3 sunlight=normalize(vec3(-.48,.79,-.38));
 vec3 moonlight=normalize(vec3(.58,.8,.32));
 vec3 light=normalize(mix(sunlight,moonlight,uNight));
 float ndl=max(dot(n,light),0.);
 float transmit=abs(dot(n,light));
 float facing=max(dot(n,view),0.);
 float spec=pow(max(dot(reflect(-light,n),view),0.),17.);
 float rim=pow(1.-abs(dot(n,view)),3.);
 float shade=clamp(vShade,.14,1.1);
 vec3 c;
 if(vMaterial<.5){
  vec3 stem=mix(vec3(.095,.24,.045),vec3(.035,.12,.10),uNight);
  c=stem*(.61+.62*ndl)*shade+vec3(.05,.09,.025)*spec;
 }else if(vMaterial>2.5){
  c=vColor*shade*(.64+.47*ndl+.13*transmit)+vColor*.13*rim;
 }else if(vMaterial>1.5){
  c=mix(vec3(.88,.47,.075),vec3(.96,.72,.34),uNight)*(.55+.6*ndl)*shade;
 }else{
  vec3 base=vColor;
  float diffuse=.43+.45*ndl+.18*transmit;
  vec3 warm=mix(vec3(1.0,.86,.71),vec3(1.0,.72,.68),uEvening);
  vec3 day=base*shade*diffuse*warm+vec3(.98,.79,.64)*(.11*spec+.08*rim*shade);
  vec3 night=base*(.43+.72*shade)*(.58+.37*transmit)+vec3(.86,.80,1.)*(.18*rim+.13*spec);
  c=mix(day,night,uNight);
  // Delicate, velvet-like color variation instead of a perfectly flat surface.
  c*=.96+.04*sin(vWorld.x*98.+sin(vWorld.y*76.)*1.5+vWorld.z*54.);
 }
 float fog=1.-exp(-max(vDepth-12.,0.)*mix(.011,.016,uNight));
 fog*=mix(.72,.65,uNight);
 c=mix(c,uFog,fog);
 color=vec4(clamp(c,0.,1.),1.);
}`;
class Garden3D{
 constructor(canvas,plants,palettes){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL2 unavailable');
  this.gl=gl;this.canvas=canvas;this.plants=plants;this.groups=[];this.grass=grassField();
  const pr=gl.createProgram();gl.attachShader(pr,compile(gl,gl.VERTEX_SHADER,vs));gl.attachShader(pr,compile(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
  this.program=pr;this.uniforms={};for(let k of ['uCamera','uPitch','uProjection','uTime','uNight','uEvening','uFog'])this.uniforms[k]=gl.getUniformLocation(pr,k);
  this.palettes=palettes.map(p=>({day:hue(p.h,p.s,Math.max(30,p.l-6)),night:hue(...p.night)}));
  for(let group=0;group<13;group++){
   const type=Math.floor(group/3),lod=group%3;
   const grass=group>=9,geom=grass?grassMesh((group-9)%2,Math.floor((group-9)/2)):type===2?daisy(lod):rose(lod,type===1);
   const capacity=grass?this.grass.count:plants.length;
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geom.v),gl.STATIC_DRAW);
   for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,32,i===0?0:i===1?12:24)}
   const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(geom.i),gl.STATIC_DRAW);
   const inst=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferData(gl.ARRAY_BUFFER,capacity*12*4,gl.DYNAMIC_DRAW);
   for(let j=0;j<3;j++){const loc=3+j;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,48,j*16);gl.vertexAttribDivisor(loc,1)}
   this.groups.push({vao,inst,len:geom.i.length,arr:new Float32Array(capacity*12),count:0});
  }
  gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
  // The GPU, not the order of the flowers in a list, determines which petal is in front.
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.failed=true});
 }
 render(t,camX,camY,camZ,pitch,night,evening,W,H,F){
  if(this.failed)return false;
  const gl=this.gl;const co=Math.cos(pitch),si=Math.sin(pitch);
  for(const g of this.groups)g.count=0;
  for(const p of this.plants){
   const dz=p.z-camZ,dx=p.x-camX;
   if(dz<-.8||dz>910)continue;
   const depth=dz*co+(camY-p.h*.5)*si;
   if(depth<.02||Math.abs(dx)>depth*W/(2*F)+1.25)continue;
   const s=F*p.w/depth;
   // Detailed rose geometry close up; simpler geometry in the distance.
   const lod=s>54?2:s>13?1:0;
   const type=(p.p===5||p.p===6||(p.p===3&&p.v===1))?2:p.v===2?1:0;
   const g=this.groups[type*3+lod],o=g.count++*12,c=this.palettes[p.p];
   const scale=p.w*1.36, h=p.h/1.14;
   g.arr[o]=p.x;g.arr[o+1]=p.z;g.arr[o+2]=scale;g.arr[o+3]=h;
   g.arr[o+4]=c.day[0];g.arr[o+5]=c.day[1];g.arr[o+6]=c.day[2];g.arr[o+7]=p.phase;
   g.arr[o+8]=c.night[0];g.arr[o+9]=c.night[1];g.arr[o+10]=c.night[2];g.arr[o+11]=0;
  }

  for(const row of this.grass.rows){
   const dz=row.z-camZ;if(dz<.15||dz>63)continue;
   const d=dz*co+camY*si,apparent=F/d,cy=H*.46;
   const bottom=cy-(-camY*co+dz*si)*F/d;
   if(apparent<7||bottom-F*.78/d>H+5)continue;
   const limit=d*W/(2*F)+.5,near=apparent>36?1:0;
   for(const p of row.tufts){
    if(Math.abs(p.x-camX)>limit)continue;
    const g=this.groups[9+p.v*2+near],o=g.count++*12,c=grassColors[p.c];
    g.arr[o]=p.x;g.arr[o+1]=p.z;g.arr[o+2]=p.s;g.arr[o+3]=p.h;
    g.arr[o+4]=c[0][0];g.arr[o+5]=c[0][1];g.arr[o+6]=c[0][2];g.arr[o+7]=p.rot;
    g.arr[o+8]=c[1][0];g.arr[o+9]=c[1][1];g.arr[o+10]=c[1][2];g.arr[o+11]=0;
   }
  }
  gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
  const u=this.uniforms;gl.uniform3f(u.uCamera,camX,camY,camZ);gl.uniform2f(u.uPitch,co,si);gl.uniform2f(u.uProjection,F*2/W,F*2/H);gl.uniform1f(u.uTime,t);gl.uniform1f(u.uNight,night);gl.uniform1f(u.uEvening,evening);
  const fogDay=[.68,.58,.39],fogNight=[.17,.19,.26];gl.uniform3f(u.uFog,...fogDay.map((x,i)=>x+(fogNight[i]-x)*night));
  for(const g of this.groups){if(g.count===0)continue;gl.bindVertexArray(g.vao);gl.bindBuffer(gl.ARRAY_BUFFER,g.inst);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.arr.subarray(0,g.count*12));gl.drawElementsInstanced(gl.TRIANGLES,g.len,gl.UNSIGNED_SHORT,0,g.count)}
  gl.bindVertexArray(null);return true;
 }
}

/* CPU depth renderer. Its cached petal meshes carry a depth sample for every
   visible pixel, so even devices without WebGL retain proper flower occlusion. */
const SW_TW=220,SW_TH=265,SW_UNIT=151,SW_BASE=236;
function bakeMesh(geom,ang,elev){
 const cw=SW_TW,ch=SW_TH,depth=new Float32Array(cw*ch);depth.fill(Infinity);
 const material=new Uint8Array(cw*ch),shade=new Uint8Array(cw*ch);
 const verts=new Float32Array(geom.v.length/8*5),co=Math.cos(ang),si=Math.sin(ang),ce=Math.cos(elev),se=Math.sin(elev);
 for(let i=0;i<geom.v.length;i+=8){
  let x=geom.v[i]*co-geom.v[i+2]*si,z=geom.v[i]*si+geom.v[i+2]*co,y=geom.v[i+1];
  let nx=geom.v[i+3]*co-geom.v[i+5]*si,nz=geom.v[i+3]*si+geom.v[i+5]*co,ny=geom.v[i+4];
  if(ny*se-nz*ce<0){nx=-nx;ny=-ny;nz=-nz}
  const light=nx*-.46+ny*.81-nz*.36,lambert=Math.max(0,light);
  const rim=Math.pow(1-Math.abs(ny*se-nz*ce),3);
  const illum=clamp(geom.v[i+7]*(.54+.43*lambert+.17*Math.abs(light))+.10*rim,0,1.2);
  let k=i/8*5;verts[k]=cw/2+x*SW_UNIT;verts[k+1]=SW_BASE-(y*ce+z*se)*SW_UNIT;verts[k+2]=z*ce-y*se;verts[k+3]=geom.v[i+6]+1;verts[k+4]=illum/1.2*255;
 }
 let minX=cw,maxX=0,minY=ch,maxY=0;
 const ind=geom.i;
 for(let n=0;n<ind.length;n+=3){
  let a=ind[n]*5,b=ind[n+1]*5,c=ind[n+2]*5;
  let ax=verts[a],ay=verts[a+1],bx=verts[b],by=verts[b+1],cx=verts[c],cy=verts[c+1];
  let den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.0001)continue;
  let x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(cw-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(ch-1,Math.ceil(Math.max(ay,by,cy)));
  if(x1<x0||y1<y0)continue;
  let m=verts[a+3],ad=verts[a+2],bd=verts[b+2],cd=verts[c+2],al=verts[a+4],bl=verts[b+4],cl=verts[c+4];
  for(let y=y0;y<=y1;y++){
   for(let x=x0;x<=x1;x++){
    let u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den;if(u<0||u>1)continue;
    let v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den;if(v<0||u+v>1)continue;
    let w=1-u-v,d=u*ad+v*bd+w*cd,k=y*cw+x;if(d>=depth[k])continue;
    depth[k]=d;material[k]=m;shade[k]=clamp(Math.round(al*u+bl*v+cl*w),0,255);
    if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
   }
  }
 }
 return {depth,material,shade,minX,maxX,minY,maxY};
}
class SoftwareGarden{
 constructor(canvas,plants,palettes){
  this.canvas=canvas;this.plants=plants;this.grass=grassField();
  this.ctx=canvas.getContext('2d',{alpha:true});if(!this.ctx)throw Error('Canvas unavailable');
  this.resize(630,750);
  this.palettes=palettes.map(p=>({day:hue(p.h,p.s,Math.max(29,p.l-5)),night:hue(...p.night)}));
  this.models=[rose(2,false),rose(2,true),daisy(2)];
  this.cache=new Map();this.tables=[];this.lastNight=-1;
 }
 resize(W,H){
  const ratio=Math.min(1,Math.sqrt(330000/(W*H)));
  const w=Math.max(2,Math.round(W*ratio)),h=Math.max(2,Math.round(H*ratio));
  if(this.image&&this.canvas.width===w&&this.canvas.height===h)return;
  this.canvas.width=w;this.canvas.height=h;
  this.image=this.ctx.createImageData(w,h);
  this.pixels=new Uint32Array(this.image.data.buffer);
  this.depth=new Float32Array(w*h);
 }
 sprite(type,angle,elevation){
  const yaw=((Math.round(angle/TAU*5)%5)+5)%5,levels=[.10,.29,.54,.83,1.15,1.43];
  let e=0;for(let i=1;i<levels.length;i++)if(Math.abs(levels[i]-elevation)<Math.abs(levels[e]-elevation))e=i;
  const key=type*30+yaw*6+e;
  let b=this.cache.get(key);
  if(!b){b=bakeMesh(this.models[type],yaw*TAU/5,levels[e]);this.cache.set(key,b)}
  return b;
 }
 updateTables(night){
  if(Math.abs(night-this.lastNight)<.018)return;this.lastNight=night;
  this.tables=this.palettes.map(p=>{
   let table=new Uint32Array(4*256);
   for(let m=1;m<=3;m++)for(let l=0;l<256;l++){
    let lit=l/255*1.2,rgb;
    if(m===1){rgb=[(.075+.12*lit)*(1-night)+(.022+.09*lit)*night,(.18+.32*lit)*(1-night)+(.09+.20*lit)*night,(.025+.056*lit)*(1-night)+(.055+.08*lit)*night]}
    else if(m===3){rgb=[.93*(.38+.62*lit),(.53+.11*night)*(.38+.62*lit),.11+.15*night]}
    else {let soft=Math.pow(clamp((lit-.65)/.55),1.8)*(.10+.08*night);rgb=p.day.map((v,i)=>(v*(.14+.86*lit)*(i===0?1:i===1?.96:.91)+soft)*(1-night)+(p.night[i]*(.38+.73*lit)+soft)*night)}
    const c=rgb.map(x=>Math.round(clamp(x)*255));
    table[m*256+l]=(0xff000000|c[2]<<16|c[1]<<8|c[0])>>>0;
   }
   return table;
  })
 }
 render(t,camX,camY,camZ,pitch,night,evening,W,H,F){
  const w=this.canvas.width,h=this.canvas.height,ratio=w/W,co=Math.cos(pitch),si=Math.sin(pitch),f=F*ratio,cx=w/2,cy=h*.46;
  const pixels=this.pixels,depth=this.depth;pixels.fill(0);depth.fill(Infinity);this.updateTables(night);
  // Z-buffer is shared by EVERY plant, not just a whole sprite's center.
  for(let index=this.plants.length-1;index>=0;index--){
   const p=this.plants[index],dz=p.z-camZ,dx=p.x-camX;
   if(dz<.85||dz>915)continue;
   let groundDepth=dz*co+camY*si;
   if(Math.abs(dx)>groundDepth*w/(f*2)+1.25)continue;
   let baseX=cx+dx*f/groundDepth,baseY=cy-(-camY*co+dz*si)*f/groundDepth;
   const size=f*p.w/groundDepth;
   const tab=this.tables[p.p];
   if(size<3.5){
    let hy=p.h-camY,dd=dz*co-hy*si,xx=Math.round(cx+dx*f/dd),yy=Math.round(cy-(hy*co+dz*si)*f/dd);
    if(xx<0||xx>=w||yy<0||yy>=h)continue;
    const dot=tab[2*256+Math.round(145+50*(1-night))],r=size>1.6?1:0;
    for(let v=0;v<=r&&yy+v<h;v++)for(let u=0;u<=r&&xx+u<w;u++){let k=(yy+v)*w+xx+u;if(dd<depth[k]){depth[k]=dd;pixels[k]=dot}}
    continue;
   }
   const type=(p.p===5||p.p===6||(p.p===3&&p.v===1))?2:p.v===2?1:0;
   const elevation=clamp(Math.atan2(camY-p.h*.55,Math.hypot(dx,dz)),.08,1.43);
   const angle=p.phase+Math.atan2(dx,dz);
   const sprite=this.sprite(type,angle,elevation),sx=p.w*1.36,sy=p.h/1.14;
   // Slightly different camera angles show the tops or sides of the same mesh.
   const xs=sx*f/groundDepth/SW_UNIT,ys=sy*f/groundDepth/SW_UNIT;
   if(xs<.005||ys<.005)continue;
   let left=baseX-SW_TW*.5*xs+Math.sin(t*1.1+p.phase)*p.h*.028*f/groundDepth,top=baseY-SW_BASE*ys;
   let x0=Math.max(0,Math.floor(left+sprite.minX*xs)),x1=Math.min(w-1,Math.ceil(left+(sprite.maxX+1)*xs));
   let y0=Math.max(0,Math.floor(top+sprite.minY*ys)),y1=Math.min(h-1,Math.ceil(top+(sprite.maxY+1)*ys));
   if(x1<x0||y1<y0)continue;
   const mat=sprite.material,sh=sprite.shade,sd=sprite.depth;let depthScale=(sx+sy)*.5;
   const invX=1/xs,invY=1/ys;
   for(let y=y0;y<=y1;y++){
    let v=Math.floor((y-top)*invY);if(v<0||v>=SW_TH)continue;
    let row=v*SW_TW, dest=y*w+x0,sample=(x0-left)*invX;
    for(let x=x0;x<=x1;x++,dest++,sample+=invX){
     let u=Math.floor(sample);if(u<0||u>=SW_TW)continue;let k=row+u,m=mat[k];if(m===0)continue;
     let d=groundDepth+sd[k]*depthScale;if(d>=depth[dest])continue;
     let lum=sh[k];
     if(size>22&&u<SW_TW-1&&v<SW_TH-1){
      const k1=k+1,k2=k+SW_TW,k3=k2+1;if(mat[k1]===m&&mat[k2]===m&&mat[k3]===m){
       let vfrac=(y-top)*invY-v,ufrac=sample-u;
       lum=Math.round((sh[k]*(1-ufrac)+sh[k1]*ufrac)*(1-vfrac)+(sh[k2]*(1-ufrac)+sh[k3]*ufrac)*vfrac);
      }
     }
     depth[dest]=d;pixels[dest]=tab[m*256+lum];
    }
   }
  }
  renderSoftwareGrass(this.grass,t,camX,camY,camZ,co,si,f,cx,cy,w,h,night,pixels,depth);
  this.ctx.putImageData(this.image,0,0);return true;
 }
}
window.Garden3D=Garden3D;window.SoftwareGarden=SoftwareGarden;

})();
