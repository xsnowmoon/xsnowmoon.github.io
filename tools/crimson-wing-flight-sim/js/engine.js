/* 紅翼の飛行艇 Ver.20270102.1.21 エンジン本体
   CSSは style.css、機体データは js/aircraft/*.js（機体別・遅延読込）、
   three.js は js/three.min.js に分割しています。 */
'use strict';
const T=THREE,$=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
const QUAL={ultra:{n:'超高画質',pr:2,shadow:4096,seg:300,trees:3500,clouds:70,smoke:900,oct:5},
high:{n:'高画質',pr:1.4,shadow:2048,seg:200,trees:1500,clouds:40,smoke:500,oct:3},
light:{n:'軽量',pr:.85,shadow:0,seg:100,trees:350,clouds:14,smoke:200,oct:1}};
const LOC={adria:{n:'青い海の群島',top:0x1d5fb0,hor:0xbfe0f2,sun:[.4,.75,.3],sc:0xfff3d8,si:1.25,amb:.55,water:0x0d5f86,grass:0x5f8a3a,rock:0xb8a482,sand:0xe8d6a4,tree:0x2f5a2a,fog:9000,h:170,kind:'isle'},
sunset:{n:'夕焼けの港町',top:0x2a2e6e,hor:0xff9a55,sun:[-.75,.14,-.5],sc:0xffa45a,si:1.25,amb:.45,water:0x2b3560,grass:0x6b6a35,rock:0x9a6f55,sand:0xd8a878,tree:0x34431f,fog:7500,h:150,kind:'isle'},
alps:{n:'アルプスの湖',top:0x2f6fc4,hor:0xd6e8f6,sun:[.55,.55,-.4],sc:0xffffff,si:1.2,amb:.55,water:0x176a72,grass:0x4f7d3c,rock:0x8b8880,sand:0xbfb89c,tree:0x23452a,fog:9500,h:520,kind:'alps'},
moon:{n:'月夜の銀世界',top:0x030718,hor:0x233a66,sun:[-.3,.5,-.7],sc:0xbdd2ff,si:.85,amb:.5,water:0x0a1a36,grass:0xc9d6ea,rock:0x8e9ab4,sand:0xdfe8f6,tree:0x1b2f3c,fog:7000,h:330,kind:'alps',night:1},
desert:{n:'砂漠（上級）',top:0x3d7fc4,hor:0xf2d9ae,sun:[.55,.8,.25],sc:0xfff0d0,si:1.35,amb:.6,water:0x2e8f86,grass:0xd99a5b,rock:0xa96a3f,sand:0xecc088,tree:0x3f7a3a,fog:6500,h:260,kind:'desert'},
forest:{n:'森（上級）',top:0x2c5f8f,hor:0xc4d8c8,sun:[.45,.65,-.35],sc:0xfff6da,si:1.15,amb:.5,water:0x1c5f66,grass:0x2e5c2e,rock:0x6e6258,sand:0xcbb98e,tree:0x1e4620,fog:5200,h:300,kind:'forest'},
cliff:{n:'崖の隙間（上級）',top:0x2f6fb8,hor:0xd8e4ea,sun:[.5,.7,-.3],sc:0xfff2dc,si:1.25,amb:.5,water:0x1c6f7a,grass:0x4f6e35,rock:0x7a563e,sand:0xbfae8a,tree:0x2c5426,fog:8000,h:430,kind:'cliff'}};
const COLORS=[['深紅',0xb3121a],['朱赤',0xe0401c],['ワイン',0x6e0f24],['紺青',0x173a7a],['空色',0x3f93c9],['深緑',0x1f4d33],['黄',0xe3ad12],['生成り',0xe9dfc4],['銀',0xaeb6bd],['黒',0x1b1b1e]];
let cfg={q:'high',l:'adria',c:0,a:0,mode:'free',s:'water',h:'normal',enemies:1};
try{const _raw=localStorage.getItem('m33');if(_raw)Object.assign(cfg,JSON.parse(_raw));else if(matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<600)cfg.q='light'}catch(e){}
if(!QUAL[cfg.q])cfg.q='high';if(!LOC[cfg.l])cfg.l='adria';if(!COLORS[cfg.c])cfg.c=0;
if(!['free','race','combat'].includes(cfg.mode))cfg.mode='free';
cfg.a=clamp(cfg.a|0,0,8);cfg.enemies=clamp(cfg.enemies|0||1,1,5);
const save=()=>{try{localStorage.setItem('m33',JSON.stringify(cfg))}catch(e){}};

/* ===== renderer ===== */
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('gl'),antialias:true,logarithmicDepthBuffer:true})}
catch(e){$('box').innerHTML='このブラウザではWebGLが使えないため起動できません。';throw e}
renderer.outputEncoding=T.sRGBEncoding;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.08,40000);
const C=h=>new T.Color(h).convertSRGBToLinear();

/* ===== aircraft ===== */
const plane=new T.Group();
const M=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:C(c),roughness:.55,metalness:.15,side:T.DoubleSide},o));
const paint=M(0xb3121a,{roughness:.3,metalness:.25}),wood=M(0x7a4a22,{roughness:.45}),metal=M(0xb9bec3,{metalness:.8,roughness:.3}),dark=M(0x222224,{metalness:.5,roughness:.5}),brass=M(0xb08a3e,{metalness:.85,roughness:.3}),leather=M(0x4a2c18,{roughness:.8}),skin=M(0xd9a27c),cream=M(0xece2c8),glass=M(0xbfe6ff,{transparent:true,opacity:.28,roughness:.05});
const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
function strut(a,b,r=.035,m=dark,p=plane){const A=V(...a),B=V(...b),d=B.clone().sub(A);const o=add(p,new T.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(A).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.scale.z=2.2;return o}
function mesh(pos,idx,m,p=plane){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const ng=g.toNonIndexed();ng.computeVertexNormals();g.computeVertexNormals();return add(p,g,m)}
function loft(rings,m,p=plane,caps=true){const n=rings[0].length,pos=[],idx=[];rings.forEach(r=>r.forEach(v=>pos.push(...v)));
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;idx.push(a,c,b,b,c,d)}
 if(caps)for(const i of[0,rings.length-1]){const c=pos.length/3,s=[0,0,0];rings[i].forEach(v=>v.forEach((q,k)=>s[k]+=q/n));pos.push(...s);for(let j=0;j<n;j++)idx.push(c,i*n+j,i*n+(j+1)%n)}
 return mesh(pos,idx,m,p)}
function tube(pts,r,m,p=plane){return add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),48,r,6),m)}
const AF=[[0,0],[.03,.55],[.1,.85],[.25,1],[.45,.9],[.7,.55],[1,.02],[.7,-.18],[.45,-.3],[.25,-.36],[.1,-.34],[.03,-.24]];
const foil=(st,m,p,vert)=>loft(st.map(([s,y,z,c,t])=>AF.map(([u,v])=>vert?[v*t,s,z+u*c]:[s,y+v*t,z+u*c])),m,p);

/* ===== selectable aircraft =====
   寸法は実機の全長・翼幅（m）に合わせ、特徴的な形状を再現する。
   零戦52型 9.06×11.00 / 震電 9.76×11.11 / 紫電改 9.35×12.00 /
   雷電 9.70×10.80 / Edge 540 6.30×7.43 / MXS-R 6.60×7.30 */
const MAT=(c,o={})=>M(c,Object.assign({roughness:.42,metalness:.22},o));
function bodyLoft(p,st,m){loft(st.map(([z,rx,ry,cy=0])=>Array.from({length:30},(_,i)=>{const a=i/30*Math.PI*2;return[Math.cos(a)*rx,cy+Math.sin(a)*ry,z]})),m,p)}
function wingPlan(p,o){ /* o:{span,rc,tc,zr,zt,y,t,dih,m,tipM} */
 const fr=[0,.28,.55,.8,.93,1],st=[];
 for(const f of fr){const x=o.span/2*f;st.push([x,o.y+(o.dih||0)*x,lerp(o.zr,o.zt,f),lerp(o.rc,o.tc,Math.pow(f,.8)),o.t*(1-f*.55)])}
 const whole=[...st.slice(1).reverse().map(([x,...r])=>[-x,...r]),...st];
 foil(whole,o.m,p);
 if(o.tipM)for(const s of[-1,1]){const a=st[4],b=st[5];foil([[s*a[0],a[1]+.004,a[2],a[3],a[4]*1.02],[s*b[0],b[1]+.004,b[2],b[3],b[4]*1.02]],o.tipM,p)}
 /* spar / panel lines */
 for(const s of[-1,1])for(const u of[.28,.62]){const pts=st.map(([x,y,z,c])=>[s*x,y+o.t*.52,z+c*u]);tube(pts,.008,MAT(0x1c1e20,{roughness:.7}),p)}
 return st}
function controlSurf(p,x0,x1,y,z,ch,m){const g=new T.Group();g.position.set(0,y,z);p.add(g);
 for(const s of[-1,1])foil([[s*x0,0,0,ch,.035],[s*((x0+x1)/2),0,.02,ch*.92,.03],[s*x1,0,.05,ch*.72,.02]],m,g);return g}
function tailUnit(p,o){ /* o:{z,y,span,rc,tc,m,finH,finZ,rudM} */
 foil([[0,o.y,o.z,o.rc,.07],[o.span/2,o.y+.04,o.z+(o.rc-o.tc)*.55,o.tc,.035],[-o.span/2,o.y+.04,o.z+(o.rc-o.tc)*.55,o.tc,.035]].sort((a,b)=>a[0]-b[0]),o.m,p);
 const elev=controlSurf(p,.12,o.span/2,o.y,o.z+o.rc*.82,o.rc*.34,o.m);
 const fin=new T.Group();fin.position.set(0,o.y,o.finZ);p.add(fin);
 foil([[0,0,0,o.rc*.95,.05],[o.finH*.55,0,o.rc*.28,o.rc*.72,.045],[o.finH,0,o.rc*.52,o.rc*.42,.03]],o.m,fin,true);
 const rud=new T.Group();rud.position.set(0,o.y,o.finZ+o.rc*.8);p.add(rud);
 foil([[0,0,0,o.rc*.42,.035],[o.finH*.55,0,-o.rc*.1,o.rc*.4,.03],[o.finH*.96,0,-o.rc*.28,o.rc*.26,.02]],o.rudM||o.m,rud,true);
 return{elev:[elev],rudder:rud}}
function canopy(p,o){ /* o:{y,z,len,wid,h,frame} framed bubble canopy */
 const g=new T.Group();g.position.set(0,o.y,o.z);p.add(g);
 const gl=add(g,new T.SphereGeometry(1,28,18),glass);gl.scale.set(o.wid,o.h,o.len);gl.castShadow=false;
 const fm=MAT(o.frame||0x2c3436,{roughness:.35,metalness:.4});
 for(const f of[-.92,-.55,-.15,.3,.68,.95]){const r=add(g,new T.TorusGeometry(1,.02,6,28),fm,0,0,f*o.len);
   r.scale.set(o.wid*Math.sqrt(Math.max(.08,1-f*f))+.01,o.h*Math.sqrt(Math.max(.08,1-f*f))+.01,1)}
 for(const s of[-1,1]){const pts=[];for(let i=0;i<=10;i++){const f=-1+i/5;pts.push([s*o.wid*.72*Math.sqrt(Math.max(.05,1-f*f)),o.h*Math.sqrt(Math.max(.05,1-f*f))*(s? .72:1),f*o.len])}tube(pts,.022,fm,g)}
 /* headrest / seat / gunsight */
 add(g,new T.BoxGeometry(o.wid*1.1,o.h*.9,.09),leather,0,-o.h*.25,o.len*.62);
 add(g,new T.BoxGeometry(.05,.16,.05),dark,0,o.h*.35,-o.len*.82);
 const sight=add(g,new T.CircleGeometry(.07,20),glass,0,o.h*.55,-o.len*.86);sight.castShadow=false;
 return g}
function pilotIn(p,y,z,suit=0x4a3a28,helmet=0x5a4630){const g=new T.Group();p.add(g);
 add(g,new T.CylinderGeometry(.16,.22,.4,14),MAT(suit,{roughness:.85}),0,y,z);
 add(g,new T.SphereGeometry(.145,20,16),skin,0,y+.34,z-.02);
 add(g,new T.SphereGeometry(.16,20,12,0,Math.PI*2,0,Math.PI*.58),MAT(helmet,{roughness:.8}),0,y+.36,z-.01).rotation.x=.18;
 for(const s of[-1,1])add(g,new T.TorusGeometry(.04,.013,8,16),dark,s*.055,y+.36,z-.145);
 add(g,new T.TorusGeometry(.11,.035,8,20),cream,0,y+.2,z).rotation.x=Math.PI/2;
 for(const s of[-1,1]){const a=add(g,new T.CylinderGeometry(.05,.045,.42,10),MAT(suit,{roughness:.85}),s*.24,y-.02,z-.14);a.rotation.x=1.05;a.rotation.z=s*.35}
 return g}
function propUnit(p,o){ /* o:{y,z,r,blades,spinner,bladeM,tipM,pusher} */
 const g=new T.Group();g.position.set(0,o.y,o.z);p.add(g);
 const dir=o.pusher?1:-1;
 const sp=add(g,new T.SphereGeometry(o.r*.17,24,16),MAT(o.spinner,{roughness:.28,metalness:.35}),0,0,dir*o.r*.13);
 sp.scale.set(1,1,1.9);
 const bl=new T.Group();g.add(bl);
 for(let i=0;i<o.blades;i++){const sh=new T.Shape();
  sh.moveTo(-.045,o.r*.14);sh.quadraticCurveTo(-o.r*.13,o.r*.55,-o.r*.075,o.r*.94);
  sh.quadraticCurveTo(0,o.r*1.02,o.r*.075,o.r*.94);sh.quadraticCurveTo(o.r*.12,o.r*.5,.045,o.r*.14);sh.closePath();
  const b=add(bl,new T.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:false}),MAT(o.bladeM||0x24211e,{roughness:.4}));
  b.rotation.z=i/o.blades*Math.PI*2;b.rotation.y=.32;
  if(o.tipM){const t=add(bl,new T.BoxGeometry(o.r*.13,o.r*.14,.045),MAT(o.tipM,{roughness:.4}),0,o.r*.9,0);
   const holder=new T.Group();holder.rotation.z=i/o.blades*Math.PI*2;bl.add(holder);holder.add(t);t.position.set(0,o.r*.9,.01);t.rotation.y=.32}}
 const disc=add(g,new T.CircleGeometry(o.r,48),new T.MeshBasicMaterial({color:0xd8c8a8,transparent:true,opacity:.08,side:T.DoubleSide,depthWrite:false}));
 disc.castShadow=false;
 return{group:g,blades:bl,disc}}
function radialCowl(p,o){ /* o:{y,z,r,len,m,front} */
 const g=new T.Group();g.position.set(0,o.y,o.z);p.add(g);
 const cowl=add(g,new T.CylinderGeometry(o.r,o.r*.94,o.len,36,1,true),o.m);cowl.rotation.x=Math.PI/2;
 const lip=add(g,new T.TorusGeometry(o.r*.86,o.r*.15,12,36),o.m,0,0,-o.len/2);
 const face=add(g,new T.CircleGeometry(o.r*.86,36),MAT(0x17181a,{roughness:.8}),0,0,-o.len/2+.06);
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2,x=Math.cos(a)*o.r*.62,y=Math.sin(a)*o.r*.62;
  const cyl=add(g,new T.CylinderGeometry(o.r*.13,o.r*.15,o.len*.55,10),MAT(0x2e3236,{metalness:.6,roughness:.45}),x,y,-o.len*.28);
  cyl.rotation.x=Math.PI/2;
  for(let j=0;j<3;j++){const fin=add(g,new T.TorusGeometry(o.r*.145,.012,6,14),dark,x,y,-o.len*.42+j*o.len*.14)}}
 add(g,new T.CylinderGeometry(o.r*.3,o.r*.34,o.len*.5,20),MAT(0x3a3f44,{metalness:.65,roughness:.4}),0,0,-o.len*.3).rotation.x=Math.PI/2;
 /* cowl flaps */
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;if(Math.sin(a)<-.75)continue;
  const f=add(g,new T.BoxGeometry(o.r*.34,o.r*.2,.02),o.m,Math.cos(a)*o.r*.99,Math.sin(a)*o.r*.99,o.len/2+.05);
  f.rotation.z=a+Math.PI/2;f.rotation.y=.35}
 return g}
function exhausts(p,y,z,r,n=5,side=1){for(const s of(side?[side]:[-1,1]))for(let i=0;i<n;i++){
 const e=add(p,new T.CylinderGeometry(.035,.045,.3,10),MAT(0x4a3526,{metalness:.55,roughness:.55}),s*r,y-.08-i*.015,z+i*.13);
 e.rotation.z=s*1.25;e.rotation.x=.5}}
function afTop(u){const A=AF.slice(0,7);u=clamp(u,0,1);
 for(let i=0;i<A.length-1;i++){if(u<=A[i+1][0]){const k=(u-A[i][0])/Math.max(1e-6,A[i+1][0]-A[i][0]);return lerp(A[i][1],A[i+1][1],k)}}return .02}
function wingTopY(o,x,z){const f=clamp(Math.abs(x)/(o.span/2),0,1),zLE=lerp(o.zr,o.zt,f),
 chord=lerp(o.rc,o.tc,Math.pow(f,.8)),t=o.t*(1-f*.55);
 return o.y+(o.dih||0)*Math.abs(x)+afTop((z-zLE)/chord)*t}
function decalMat(c){return MAT(c,{roughness:.5,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})}
/* 曲面に沿う同心円グリッド。中心から外周まで表面の高さを拾うので浮かない・埋まらない */
function polarGeo(posFn,N=44){const fr=[.22,.45,.68,.86,1],pos=[...posFn(0,0)],idx=[];
 fr.forEach(f=>{for(let i=0;i<N;i++)pos.push(...posFn(f,i/N*Math.PI*2))});
 for(let i=0;i<N;i++)idx.push(0,1+i,1+(i+1)%N);
 for(let r=0;r<fr.length-1;r++){const a0=1+r*N,b0=1+(r+1)*N;
  for(let i=0;i<N;i++){const j=(i+1)%N;idx.push(a0+i,b0+i,b0+j,a0+i,b0+j,a0+j)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(idx);g.computeVertexNormals();return g}
/* 翼上面：翼型の曲面に沿わせて浮かせない */
function hinomaruWing(p,o,x,z,r){
 for(const[rr,c,off]of[[r*1.18,0xf2ead8,.006],[r,0xb51f24,.012]]){
  const m=add(p,polarGeo((f,a)=>{const xx=x+Math.cos(a)*rr*f,zz=z+Math.sin(a)*rr*f;
   return[xx,wingTopY(o,xx,zz)+off,zz]}),decalMat(c));m.castShadow=false}}
/* 胴体側面：楕円断面と胴体の細りに沿わせて浮かせない。b=[rx,ry,cy,taper] */
function sideSurf(s,y,z,r,b,off){return(yy,zz)=>s*((b[0]+(b[3]||0)*(zz-z))*
 Math.sqrt(Math.max(.04,1-Math.pow((yy-b[2])/b[1],2)-Math.pow((zz-z)/(r*3.6),2)))+off)}
function hinomaruSide(p,s,y,z,r,b){
 for(const[rr,c,off]of[[r*1.18,0xf2ead8,.006],[r,0xb51f24,.012]]){
  const surf=sideSurf(s,y,z,rr,b,off);
  const m=add(p,polarGeo((f,a)=>{const yy=y+Math.cos(a)*rr*f,zz=z+Math.sin(a)*rr*f;
   return[surf(yy,zz),yy,zz]}),decalMat(c));m.castShadow=false}}
/* 垂直尾翼など平面の側面：表面に密着 */
function hinomaruFlat(p,x,y,z,r){for(const[rr,c,off]of[[r*1.18,0xf2ead8,.004],[r,0xb51f24,.009]]){
 const m=add(p,new T.CircleGeometry(rr,36),decalMat(c),x+off*Math.sign(x||1),y,z);
 m.rotation.y=x>=0?Math.PI/2:-Math.PI/2;m.castShadow=false}}
function starWing(p,o,x,z,r){
 const m=add(p,polarGeo((f,a)=>{const seg=Math.floor(a/(Math.PI/5))%2,rr=(seg?r*.45:r)*f;
  const xx=x+Math.cos(a-Math.PI/2)*rr,zz=z+Math.sin(a-Math.PI/2)*rr;
  return[xx,wingTopY(o,xx,zz)+.009,zz]},50),decalMat(0xf2ead8));m.castShadow=false}
function starSide(p,s,y,z,r,b){const surf=sideSurf(s,y,z,r,b,.009);
 const m=add(p,polarGeo((f,a)=>{const seg=Math.floor(a/(Math.PI/5))%2,rr=(seg?r*.45:r)*f;
  const yy=y+Math.cos(a-Math.PI/2)*rr,zz=z+Math.sin(a-Math.PI/2)*rr;
  return[surf(yy,zz),yy,zz]},50),decalMat(0xf2ead8));m.castShadow=false}
function gunBarrels(p,list){const muz=[],fl=[];
 for(const[x,y,z,len]of list){const b=add(p,new T.CylinderGeometry(.028,.034,len,10),dark,x,y,z-len/2);b.rotation.x=Math.PI/2;
  muz.push(V(x,y,z-len));
  const f=add(p,new T.SphereGeometry(.09,8,8),new T.MeshBasicMaterial({color:0xffd060}),x,y,z-len-.05);
  f.scale.z=3;f.visible=false;f.castShadow=false;fl.push(f)}
 return{muz,fl}}
function antenna(p,y0,z0,y1,z1){strut([0,y0,z0],[0,y0+.42,z0+.06],.018,dark,p);
 tube([[0,y0+.42,z0+.06],[0,(y0+y1)/2+.12,(z0+z1)/2],[0,y1,z1]],.006,dark,p)}
function gearDoors(p,y,z,w){for(const s of[-1,1])add(p,new T.BoxGeometry(w,.025,1.15),MAT(0x22262a,{roughness:.6}),s*(w/2+.08),y,z)}
/* 引き込み脚：pivotを回して格納する。legs=[{o:Group,ax:'z'|'x',dir}] */
function makeGear(p,legs,doors){const g=new T.Group();p.add(g);const parts=[];
 for(const L of legs){const piv=new T.Group();piv.position.set(...L.at);g.add(piv);
  strut([0,0,0],[L.to[0]-L.at[0],L.to[1]-L.at[1],L.to[2]-L.at[2]],L.r||.05,metal,piv);
  if(L.brace)strut([0,0,0],[L.brace[0]-L.at[0],L.brace[1]-L.at[1],L.brace[2]-L.at[2]],.028,metal,piv);
  const w=add(piv,new T.CylinderGeometry(L.wr,L.wr,L.ww||.15,20),dark,L.to[0]-L.at[0],L.to[1]-L.at[1],L.to[2]-L.at[2]);
  w.rotation.z=Math.PI/2;
  const hub=add(piv,new T.CylinderGeometry(L.wr*.5,L.wr*.5,(L.ww||.15)+.02,16),metal,L.to[0]-L.at[0],L.to[1]-L.at[1],L.to[2]-L.at[2]);
  hub.rotation.z=Math.PI/2;
  if(L.door){const d=add(piv,new T.BoxGeometry(.03,Math.abs(L.to[1]-L.at[1])*.92,.62),L.door,
    (L.to[0]-L.at[0])*.55+(L.at[0]>0?.1:-.1),(L.to[1]-L.at[1])*.5,(L.to[2]-L.at[2])*.55)}
  parts.push({o:piv,ax:L.ax||'z',dir:L.dir||1,amt:L.amt||1.35})}
 if(doors)gearDoors(p,...doors);
 return{group:g,parts,fixed:false}}
function applyGearTo(ac,v){if(!ac||!ac.gear)return;const g=ac.gear;
 if(g.fixed){g.group.visible=true;return}
 g.group.visible=v>.02;
 for(const pt of g.parts)pt.o.rotation[pt.ax]=pt.dir*(1-v)*pt.amt}
function regAC(o){return o} /* 機体ファイル側の登録用（実登録はエンジン側） */

/* ===== aircraft registry / lazy loading =====
   機体データは js/aircraft/*.js に機体別に分割し、選択された機体だけを
   その場で読み込んで構築する（未選択の機体は起動時に読み込まない）。 */
const AC_META=[
 {name:'Macchi M.33',file:'js/aircraft/macchi-m33.js'},
 {name:'零戦52型',file:'js/aircraft/zero.js'},
 {name:'震電 J7W1',file:'js/aircraft/shinden.js'},
 {name:'紫電改',file:'js/aircraft/shiden-kai.js'},
 {name:'雷電',file:'js/aircraft/raiden.js'},
 {name:'Zivko Edge 540',file:'js/aircraft/edge540.js'},
 {name:'MXS-R',file:'js/aircraft/mxs-r.js'},
 {name:'メーヴェ',file:'js/aircraft/glider.js'},
 {name:'ガンシップ',file:'js/aircraft/gunship.js'}];
const AC=new Array(AC_META.length).fill(null),AC_BUILDERS={},AC_FILE_LOADING={},AC_LOADING={};
let curAC=null,ail=[],elev=[],rudder=null,blades=null,disc=null,pilot=null;
const MUZ=[],flashes=[];
scene.add(plane);
let enemyBuilderFn=null;
function registerAircraftBuilder(i,fn){AC_BUILDERS[i]=fn}
function registerEnemyBuilder(fn){enemyBuilderFn=fn}
function loadScriptFile(src){return new Promise((resolve,reject)=>{
 const s=document.createElement('script');s.src=src+'?v=20270102-121';s.onload=()=>resolve();
 s.onerror=()=>reject(new Error(src));document.head.appendChild(s)})}
function loadAircraftFile(i){
 if(AC_BUILDERS[i])return Promise.resolve();
 if(!AC_FILE_LOADING[i])AC_FILE_LOADING[i]=loadScriptFile(AC_META[i].file)
  .catch(e=>{delete AC_FILE_LOADING[i];throw e});
 return AC_FILE_LOADING[i]}
function ensureAircraft(i){
 if(AC[i])return Promise.resolve(AC[i]);
 if(!AC_LOADING[i])AC_LOADING[i]=loadAircraftFile(i).then(()=>{
   const o=AC_BUILDERS[i]();o.group.visible=false;plane.add(o.group);AC[i]=o;return o})
  .catch(e=>{delete AC_LOADING[i];throw e});
 return AC_LOADING[i]}
function setColor(i){paint.color.copy(C(COLORS[i][1]));
 if(curAC&&curAC.recolor&&cfg.a>0)curAC.recolor.forEach(m=>m.color.copy(C(COLORS[i][1])))}
function applyAircraft(i){cfg.a=i;curAC=AC[i];
 AC.forEach((a,j)=>{if(a)a.group.visible=j===i});
 ail=curAC.ail;elev=curAC.elev;rudder=curAC.rudder;pilot=curAC.pilot;
 if(bugGroup)bugGroup.visible=cfg.a>=7; /* 砂漠の巨大な王蟲はメーヴェ／ガンシップだけ */
 blades=curAC.blades;disc=curAC.disc;
 MUZ.length=0;MUZ.push(...curAC.muz);flashes.length=0;flashes.push(...curAC.fl);
 try{if(typeof S!=='undefined')applyGearTo(curAC,S.gear)}catch(e){}
 const inf=$('acInfo');if(inf)inf.textContent=curAC.spec.info+(cfg.a?' ※開始位置で滑走路／空中を選べます。':'');
 setColor(cfg.c)}
function selectAircraft(i){i=clamp(i|0,0,AC_META.length-1);cfg.a=i;
 if(!AC[i]){const inf=$('acInfo');if(inf)inf.textContent=AC_META[i].name+' の機体データを読み込み中…'}
 return ensureAircraft(i).then(()=>{if(cfg.a!==i)return false;applyAircraft(i);return true})
  .catch(()=>{if(cfg.a===i){const inf=$('acInfo');
    if(inf)inf.textContent='機体データを読み込めませんでした。HTMLだけでなく、jsフォルダを含む一式で開いてください。'}
   return false})}
const aircraftReady=()=>!!curAC&&AC[cfg.a]===curAC;

/* ===== air race ===== */
const raceGroup=new T.Group();scene.add(raceGroup);raceGroup.visible=false;
const GATES=[];const race={gate:0,lap:1,time:0,best:+(localStorage.getItem('m33race')||0),pen:0,hitCd:0,done:false};
(function buildRace(){const N=8;
 for(let i=0;i<N;i++){const a=i/N*Math.PI*2,cx=Math.cos(a)*1050,cz=Math.sin(a)*780-200,cy=78+Math.sin(i*2.1)*26;
  const tx=-Math.sin(a),tz=Math.cos(a)*.74,tl=Math.hypot(tx,tz),px=-tz/tl,pz=tx/tl;
  const gate={c:V(cx,cy,cz),pylons:[],meshes:[]};
  for(const s of[-1,1]){const x=cx+px*s*34,z=cz+pz*s*34;gate.pylons.push(V(x,cy,z));
   for(let j=0;j<5;j++){const seg=add(raceGroup,new T.CylinderGeometry(1.5-j*.16,1.7-j*.16,11,14),
     MAT(j%2?0xf4f2ec:0xe86a10,{roughness:.6}),x,cy-22+j*11,z);seg.castShadow=false;gate.meshes.push({m:seg,dy:seg.position.y-cy})}
   const cap=add(raceGroup,new T.SphereGeometry(1.15,14,10),MAT(0xe86a10,{roughness:.6}),x,cy+34,z);cap.castShadow=false;gate.meshes.push({m:cap,dy:cap.position.y-cy})}
  GATES.push(gate)}
 /* start banner poles */
 const g0=GATES[0];for(const p of g0.pylons)add(raceGroup,new T.SphereGeometry(2,14,10),MAT(0x183a8c),p.x,p.y+38,p.z).castShadow=false;
})();
function raceStartPos(){const g=GATES[0],n=GATES[1],d=n.c.clone().sub(g.c).setY(0).normalize();
 S.p.copy(g.c).addScaledVector(d,-260);S.p.y=g.c.y;
 S.q.setFromUnitVectors(V(0,0,-1),d);S.spd=78;S.thr=.9;S.eng=2;S.rpm=2200;S.water=false;S.ground=false;S.gear=S.gearTarget=curAC.spec.fixedGear?1:0;applyGearTo(curAC,S.gear);
 race.gate=0;race.lap=1;race.time=0;race.pen=0;race.done=false}
function updRace(dt){if(cfg.mode!=='race'||!running||paused||S.crash>0||(demo.on&&demo.canyon))return;
 race.hitCd-=dt;
 if(!race.done)race.time+=dt;
 const g=GATES[race.gate];
 if(S.p.distanceTo(g.c)<72){race.gate++;
  if(race.gate>=GATES.length){race.gate=0;race.lap++;
   if(race.lap>3){race.done=true;const t=race.time+race.pen;
    if(!race.best||t<race.best){race.best=t;try{localStorage.setItem('m33race',String(t))}catch(e){}}
    say(`エアレース完走！ ${t.toFixed(2)}秒（ペナルティ${race.pen}秒）ベスト ${race.best.toFixed(2)}秒`,8);S.score+=1000}
   else say(`ラップ ${race.lap}／3`,3)}
  else say(`ゲート ${race.gate}／${GATES.length} 通過`,1.6)}
 if(race.hitCd<=0)for(const gt of GATES)for(const p of gt.pylons){
  if(Math.hypot(S.p.x-p.x,S.p.z-p.z)<5&&Math.abs(S.p.y-p.y)<36){race.pen+=3;race.hitCd=2;
   say('パイロンに接触！ +3秒ペナルティ',2.5);boom(.4);
   for(let k=0;k<24;k++)emit(S.p,V(rnd(-12,12),rnd(-6,12),rnd(-12,12)),rnd(.5,1.1),1.5,5,0xe86a10,.9);break}}
}
/* ===== combat =====
   敵機は1〜5機（cfg.enemies）。雷電の機体ファイルを遅延読込して構築する。 */
const enemies=[];
const combat={hp:100,wave:1,t:0,php:100};
let enemyState={p:V(500,220,-500),q:new T.Quaternion(),spd:82};
function enemyHpForWave(){return Math.round((100+(combat.wave-1)*25)/Math.sqrt(Math.max(1,cfg.enemies)))}
function updateEnemyAlias(){const e=enemies.find(e=>e.active&&e.alive)||enemies[0];
 if(e)enemyState=e.state;
 combat.hp=enemies.filter(e=>e.active&&e.alive).reduce((s,e)=>s+Math.max(0,e.hp),0)}
function ensureEnemies(){
 return loadAircraftFile(4).then(()=>{
  while(enemies.length<cfg.enemies){
   const ac=enemyBuilderFn();ac.group.visible=false;scene.add(ac.group);
   enemies.push({ac,group:ac.group,active:false,alive:false,hp:100,fireCd:2.5,phase:enemies.length*2.13,
    state:{p:V(500,220,-500),q:new T.Quaternion(),spd:82}})}
  return enemies})}
function spawnEnemy(e,i){
 const ang=(i/Math.max(1,cfg.enemies))*Math.PI*2+.6,dist=640+i*90;
 const baseY=(L&&L.kind==='cliff')?Math.max(S.p.y+40,480):Math.max(S.p.y+60,190);
 e.state.p.set(S.p.x+Math.sin(ang)*dist,baseY+i*22,S.p.z-Math.cos(ang)*dist);
 const toP=S.p.clone().sub(e.state.p);toP.y=0;
 if(toP.lengthSq()>1)e.state.q.setFromUnitVectors(V(0,0,-1),toP.normalize());
 e.state.spd=Math.min(112,82+combat.wave*4+i*2);
 e.hp=enemyHpForWave();e.alive=true;e.active=true;e.fireCd=2.4+i*.8;
 e.group.visible=cfg.mode==='combat';
 e.group.position.copy(e.state.p);e.group.quaternion.copy(e.state.q)}
function combatReset(){combat.wave=1;combat.php=100;combat.t=0;
 if(enemies.length<cfg.enemies){ensureEnemies().then(()=>{if(cfg.mode==='combat')combatReset()})
   .catch(()=>say('敵機データを読み込めませんでした',3))}
 enemies.forEach((e,i)=>{if(i<cfg.enemies)spawnEnemy(e,i);
  else{e.active=false;e.alive=false;e.group.visible=false}});
 updateEnemyAlias();
 S.ground=false;S.gear=S.gearTarget=curAC.spec.fixedGear?1:0;applyGearTo(curAC,S.gear)}
function updCombat(dt){if(cfg.mode!=='combat'||!running||paused||(demo.on&&demo.canyon))return;
 combat.t+=dt;
 const cliff=L&&L.kind==='cliff';
 for(const e of enemies){if(!e.active||!e.alive)continue;const s=e.state;
  const center=V(Math.sin(combat.t*.05+e.phase)*500,
   (cliff?490:215)+Math.sin(combat.t*.23+e.phase)*45,-300+Math.cos(combat.t*.04+e.phase)*500);
  const toC=center.clone().sub(s.p);const want=Math.atan2(toC.x,-toC.z);
  const f=V(0,0,-1).applyQuaternion(s.q);let hd=Math.atan2(f.x,-f.z);
  let diff=Math.atan2(Math.sin(want-hd),Math.cos(want-hd));
  const evade=Math.sin(combat.t*1.7+e.phase)*.55;
  s.q.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),clamp(diff,-1,1)*.55*dt));
  s.q.multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.sin(combat.t*.9+e.phase)*.35*dt,0,(clamp(diff,-1,1)*1.1+evade)*dt)));
  s.q.normalize();
  s.p.addScaledVector(V(0,0,-1).applyQuaternion(s.q),s.spd*dt);
  s.p.y=clamp(s.p.y,cliff?445:45,cliff?600:520);
  e.group.position.copy(s.p);e.group.quaternion.copy(s.q);
  e.ac.blades.rotation.z+=dt*55;e.ac.disc.material.opacity=.14;
  e.fireCd-=dt;
  const dist=s.p.distanceTo(S.p);
  if(e.fireCd<=0&&dist<950&&S.crash<=0){e.fireCd=rnd(1.6,2.8)*(.75+.25*cfg.enemies);
   const lead=S.p.clone().addScaledVector(fwd(),S.spd*dist/430);
   for(let i=0;i<5;i++){const b=new T.Mesh(bGeo,new T.MeshBasicMaterial({color:0xff5040}));
    b.position.copy(s.p);b.quaternion.copy(s.q);scene.add(b);
    const v=lead.clone().sub(s.p).normalize().multiplyScalar(430)
     .add(V(rnd(-14,14),rnd(-14,14),rnd(-14,14)));
    bullets.push({b,v,t:2.4,enemy:true})}
   shotSnd()}}
 /* 敵機同士が重ならないよう離す */
 for(let i=0;i<enemies.length;i++)for(let j=i+1;j<enemies.length;j++){
  const a=enemies[i],b=enemies[j];if(!a.alive||!b.alive)continue;
  const d=b.state.p.clone().sub(a.state.p),l=d.length();
  if(l>0&&l<75){d.multiplyScalar((75-l)/l*.5);a.state.p.sub(d);b.state.p.add(d);
   a.group.position.copy(a.state.p);b.group.position.copy(b.state.p)}}
 updateEnemyAlias()}

function gearHud(){if(cfg.a===0)return '';
 const st=curAC.spec.fixedGear?'固定脚':S.gear>.92?'脚：出':S.gear<.08?'脚：格納':'脚：作動中';
 let guide='';
 if(S.ground)guide=S.eng!==2?'Iキーでエンジン始動':S.spd<rotateSpd()?
  `滑走中 ${Math.round(S.spd*3.6)}／回転速度 ${Math.round(rotateSpd()*3.6)}km/h`:'↓で機首を上げて離陸！';
 else if(cfg.mode==='free'&&Math.hypot(S.p.x-RW.x,S.p.z-RW.z)<1100&&S.p.y<RW.y+130){
  const gearOk=curAC.spec.fixedGear||S.gear>.92;
  guide=`着陸：${gearOk?'脚OK':'⚠ Gキーで脚を出す'} 目標 ${Math.round(landSpd()*3.6)}km/h 現在 ${Math.round(S.spd*3.6)}km/h 降下 ${Math.max(0,-S.vs).toFixed(1)}m/s`}
 return st+(guide?'<br>'+guide:'')+'<br>'}
function modeHud(){if(cfg.mode==='race'){const g=GATES[race.gate];
  return `エアレース ラップ${Math.min(race.lap,3)}/3 ゲート${race.gate+1}/${GATES.length}<br>タイム ${(race.time+race.pen).toFixed(2)}秒 次ゲートまで ${S.p.distanceTo(g.c).toFixed(0)}m${race.best?`<br>ベスト ${race.best.toFixed(2)}秒`:''}<br>`}
 if(cfg.mode==='combat'){const alive=enemies.filter(e=>e.active&&e.alive);
  const near=alive.length?Math.min(...alive.map(e=>e.state.p.distanceTo(S.p))):0;
  return `戦闘モード ウェーブ${combat.wave}<br>敵機 残り${alive.length}／${cfg.enemies}機 HP合計 ${Math.max(0,combat.hp)} 自機HP ${Math.max(0,combat.php)}<br>最寄りの敵機まで ${near.toFixed(0)}m<br>`}
 return ''}
function setupMode(){raceGroup.visible=cfg.mode==='race';
 enemies.forEach(e=>e.group.visible=cfg.mode==='combat'&&e.active&&e.alive);
 if(cfg.mode==='race')for(const g of GATES){g.c.y=Math.max(95,hFn(g.c.x,g.c.z)+78);
  g.pylons.forEach(p=>p.y=g.c.y);g.meshes.forEach(o=>o.m.position.y=g.c.y+o.dy)}
 if(cfg.mode==='race')raceStartPos();
 if(cfg.mode==='combat')combatReset()}


/* ===== runway =====
   滑走路は南北方向（北=-z）。車輪のある機体はここから離着陸する。 */
const RW={x:240,z:-100,len:1000,wid:46,y:2.2};
const onRunway=(x,z,pad=0)=>Math.abs(x-RW.x)<=RW.wid/2+pad&&Math.abs(z-RW.z)<=RW.len/2+pad;
/* 滑走路・誘導路・エプロン・進入路の範囲。木・岩・家などを置かない */
const onAirport=(x,z,pad=0)=>x>=RW.x-112-pad&&x<=RW.x+82+pad&&Math.abs(z-RW.z)<=RW.len/2+225+pad;
const gearH=()=>curAC&&curAC.spec.gearH||1.6;
const rotateSpd=()=>curAC.spec.stall*1.14;
const landSpd=()=>curAC.spec.stall*1.28;
function headingOf(){const f=fwd();return Math.atan2(f.x,-f.z)}
function setHeadingPitch(h,pitch){S.q.setFromEuler(new T.Euler(pitch,-h,0,'YXZ'))}
function gearKey(){if(cfg.a===0){say('飛行艇に車輪はありません',1.5);return}
 if(curAC.spec.fixedGear){say(curAC.name+'は固定脚です',1.5);return}
 if(S.ground){say('地上では脚を上げられません',1.5);return}
 S.gearTarget=S.gearTarget>.5?0:1;boom(.22);
 say(S.gearTarget?'脚を出しています…':'脚を上げています…',1.6)}
function buildRunway(){
 const g=new T.Group();world.add(g);
 const asph=new T.MeshLambertMaterial({color:C(0x3c4147)}),white=new T.MeshBasicMaterial({color:C(0xf4f2ec)}),
  yellow=new T.MeshBasicMaterial({color:C(0xf0c832)}),grassM=new T.MeshLambertMaterial({color:C(L&&L.kind==='desert'?0xdca468:L&&L.kind==='forest'?0x2e5c2e:0x5f8a3a)});
 const base=new T.Mesh(new T.BoxGeometry(RW.wid+90,4.4,RW.len+170),grassM);
 base.position.set(RW.x,RW.y-2.2,RW.z);g.add(base);
 const strip=new T.Mesh(new T.BoxGeometry(RW.wid,.24,RW.len),asph);
 strip.position.set(RW.x,RW.y-.1,RW.z);strip.receiveShadow=true;g.add(strip);
 const flat=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);g.add(o);return o};
 /* centerline + edge lines */
 for(let z=RW.z-RW.len/2+28;z<RW.z+RW.len/2-20;z+=42)flat(new T.PlaneGeometry(1.1,24),white,RW.x,RW.y+.04,z);
 for(const sd of[-1,1])flat(new T.PlaneGeometry(.7,RW.len-8),white,RW.x+sd*(RW.wid/2-1.6),RW.y+.04,RW.z);
 /* thresholds + touchdown marks */
 for(const e of[-1,1]){const z0=RW.z+e*(RW.len/2-16);
  for(let i=-3;i<=3;i++)flat(new T.PlaneGeometry(2.2,26),white,RW.x+i*5.4,RW.y+.045,z0-e*13);
  for(const sd of[-1,1])flat(new T.PlaneGeometry(3,44),white,RW.x+sd*9,RW.y+.045,z0-e*86)}
 /* edge + approach lights */
 const lm=new T.MeshBasicMaterial({color:C(0xffe9a8)}),gm=new T.MeshBasicMaterial({color:C(0x39d353)}),rm=new T.MeshBasicMaterial({color:C(0xe23b2e)});
 for(let z=RW.z-RW.len/2;z<=RW.z+RW.len/2;z+=62)for(const sd of[-1,1]){
  const o=new T.Mesh(new T.SphereGeometry(.42,10,8),lm);o.position.set(RW.x+sd*(RW.wid/2+2.4),RW.y+.7,z);g.add(o);
  const post=new T.Mesh(new T.CylinderGeometry(.09,.09,.7,6),asph);post.position.set(RW.x+sd*(RW.wid/2+2.4),RW.y+.35,z);g.add(post)}
 for(let i=1;i<=6;i++)for(const e of[-1,1]){
  const o=new T.Mesh(new T.SphereGeometry(.5,10,8),e<0?gm:rm);
  o.position.set(RW.x,RW.y+.8,RW.z+e*(RW.len/2+i*34));g.add(o)}
 /* PAPI */
 for(let i=0;i<4;i++){const o=new T.Mesh(new T.BoxGeometry(1.6,.8,.8),i<2?rm:white);
  o.position.set(RW.x-RW.wid/2-7,RW.y+.6,RW.z+RW.len/2-150+i*7);g.add(o)}
 /* windsock, tower, hangar */
 const pole=new T.Mesh(new T.CylinderGeometry(.14,.14,11,8),white);pole.position.set(RW.x+RW.wid/2+16,RW.y+5.5,RW.z+330);g.add(pole);
 const sock=new T.Mesh(new T.ConeGeometry(1.1,5.4,12),new T.MeshLambertMaterial({color:C(0xe86a10)}));
 sock.rotation.z=Math.PI/2.25;sock.position.set(RW.x+RW.wid/2+18.6,RW.y+10.4,RW.z+330);g.add(sock);
 const tower=new T.Mesh(new T.BoxGeometry(9,26,9),new T.MeshLambertMaterial({color:C(0xe8e0cc)}));
 tower.position.set(RW.x+RW.wid/2+42,RW.y+13,RW.z+180);g.add(tower);
 const cab=new T.Mesh(new T.BoxGeometry(12,5,12),new T.MeshLambertMaterial({color:C(0x2c4a66)}));
 cab.position.set(RW.x+RW.wid/2+42,RW.y+28.5,RW.z+180);g.add(cab);
 const hangar=new T.Mesh(new T.CylinderGeometry(17,17,44,18,1,false,0,Math.PI),
  new T.MeshLambertMaterial({color:C(0x7d8a94),side:T.DoubleSide}));
 hangar.rotation.z=Math.PI/2;hangar.rotation.y=Math.PI/2;
 hangar.position.set(RW.x-RW.wid/2-46,RW.y,RW.z+240);g.add(hangar);
 const apron=new T.Mesh(new T.BoxGeometry(70,.2,150),asph);
 apron.position.set(RW.x-RW.wid/2-38,RW.y-.08,RW.z+240);g.add(apron);
}


/* ===== 砂漠の巨大な王蟲 =====
   メーヴェ／ガンシップで砂漠を飛ぶ時だけ、ビルくらいの大きさの
   王蟲が数匹、砂漠をゆっくり這っている。節のある甲殻、頭の青い目／
   赤い目、背中の棘、口の触手、多数の脚を持つ。 */
let desertBugs=[],bugGroup=null;
let bugGeo=null,bugModelLoading=null,bugSeq=0;
function bugGeometry(){
 if(bugGeo)return bugGeo;
 const bin=atob(window.BUG_MODEL.data.replace(/\s/g,'')),buf=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
 const nv=window.BUG_MODEL.verts,nt=window.BUG_MODEL.tris;
 const pq=new Int16Array(buf.buffer,0,nv*3),pos=new Float32Array(nv*3);
 for(let i=0;i<nv*3;i++)pos[i]=pq[i]/100;
 const uq=new Uint16Array(buf.slice(nv*6).buffer,0,nv*2),uv=new Float32Array(nv*2);
 for(let i=0;i<nv*2;i++)uv[i]=uq[i]/60000;
 const idx=new Uint16Array(buf.slice(nv*10).buffer,0,nt*3);
 bugGeo=new T.BufferGeometry();
 bugGeo.setAttribute('position',new T.BufferAttribute(pos,3));
 bugGeo.setAttribute('uv',new T.BufferAttribute(uv,2));
 bugGeo.setIndex(new T.BufferAttribute(idx,1));
 bugGeo.computeVertexNormals();
 return bugGeo}
function buildGiantBug(eyeColor){
 const g=new T.Group(),parts=[];
 /* モデル本体：「Ohmu」by HarukaS／CC BY-NC 4.0。テクスチャ付きで、
    目14個と口の触手もモデルに含まれている。胴体の伸縮と体の曲がりは
    頂点シェーダーで連続的に変形させる（節の継ぎ目が開かない）。
    目の色はテクスチャの青い部分をシェーダーで青⇔赤に置き換える */
 const uniforms={uCyc:{value:0},uBend:{value:0},uEye:{value:new T.Color(eyeColor)}};
 const tex=new T.TextureLoader().load(window.BUG_MODEL.tex);
 tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
 const shellM=new T.MeshStandardMaterial({map:tex,roughness:.92,metalness:.02,side:T.DoubleSide});
 const bugId=++bugSeq;
 shellM.customProgramCacheKey=()=>'giantBug'+bugId;
 shellM.onBeforeCompile=sh=>{
  sh.uniforms.uCyc=uniforms.uCyc;sh.uniforms.uBend=uniforms.uBend;sh.uniforms.uEye=uniforms.uEye;
  sh.vertexShader='uniform float uCyc;uniform float uBend;\n'+sh.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
   float bugSeg=clamp((transformed.z+14.0)/4.7,0.0,8.0);
   float bugExt=sin(uCyc);
   transformed.z=-14.0+(transformed.z+14.0)*(1.0+0.10*bugExt)+sin(uCyc-bugSeg*0.65)*0.35;
   transformed.y*=1.0-0.11*bugExt;
   float bugF=bugSeg/8.0;
   transformed.x+=uBend*bugF*bugF*7.5;`);
  sh.fragmentShader='uniform vec3 uEye;\n'+sh.fragmentShader.replace(
   '#include <map_fragment>',`#include <map_fragment>
   float eyeMask=smoothstep(1.6,2.6,diffuseColor.b/max(diffuseColor.r,0.01))
    *smoothstep(0.04,0.14,diffuseColor.b);
   diffuseColor.rgb=mix(diffuseColor.rgb,
    uEye*(0.35+diffuseColor.b*1.7),eyeMask);`)};
 const body=add(g,bugGeometry(),shellM);
 body.castShadow=true;body.receiveShadow=true;
 return{group:g,legs:[],parts,segs:[],uniforms}}
/* 王蟲の接地：中心1点の高さだけでは、砂丘の斜面で体が砂に埋まる。
   体の footprint（前後×左右）全体で地面の高さを調べ、一番高い
   地面に合わせて置き、斜面に沿って体も傾ける（pitch／roll）。 */
function bugGround(b){
 const g=b.group,sc=b.sc||1;
 const fx=Math.sin(b.hd),fz=-Math.cos(b.hd),rx=-fz,rz=fx;
 let front=0,back=0,left=0,right=0,nf=0,nb=0,nl=0,nr=0;
 const pts=[];
 for(const dz of[-23,-17,-10,-3,3,10,17,23])for(const dx of[-8,0,8]){
  const x=g.position.x+(fx*dz+rx*dx)*sc,z=g.position.z+(fz*dz+rz*dx)*sc;
  const h=hFn(x,z);pts.push([dz,dx,h]);
  if(dz>=14){front+=h;nf++}if(dz<=-14){back+=h;nb++}
  if(dx>0){right+=h;nr++}if(dx<0){left+=h;nl++}}
 const pitch=clamp(Math.atan2(front/nf-back/nb,34*sc),-.34,.34);
 const roll=clamp(Math.atan2(right/nr-left/nl,16*sc),-.30,.30);
 /* 一番高い地面に合わせると、砂丘の頂点1点で体全体が持ち上がって
    宙に浮いて見える。斜面に合わせた姿勢のまま、体の下の大部分が
    接地する高さ（必要高さの72%点）を選び、脚先が砂に少し沈む
    くらいまで下げる（浮かず、埋まりもしない） */
 const req=pts.map(([dz,dx,h])=>h-(dz*Math.sin(pitch)+dx*Math.sin(roll))*sc)
  .sort((a,b2)=>a-b2);
 return{y:req[Math.floor(req.length*.72)]-0.55*sc,pitch,roll}}
function placeBugOnGround(b,snap,dt){
 const gr=bugGround(b),g=b.group;
 if(snap||b.gy===undefined){b.gy=gr.y;b.gPitch=gr.pitch;b.gRoll=gr.roll}
 else{const k=dt?1-Math.exp(-dt*7):.45;b.gy+=(gr.y-b.gy)*k;
  b.gPitch+=(gr.pitch-b.gPitch)*k;b.gRoll+=(gr.roll-b.gRoll)*k}
 /* 上下の揺れで地面より上へ浮かないよう、下向きだけに揺らす */
 g.position.y=b.gy+(Math.sin(wt*1.6+b.phase)-1)*.09*b.sc;
 /* 回転順はヨー→ピッチ→ロール。既定のXYZだと斜面の傾きが
    世界軸まわりになり、向きによって片側だけ持ち上がって浮く */
 g.rotation.order='YXZ';
 g.rotation.set(b.gPitch,-b.hd,b.gRoll+Math.sin(wt*1.6+b.phase)*.008)}
function buildDesertBugs(){
 desertBugs=[];bugGroup=null;
 if(!L||L.kind!=='desert')return;
 if(!window.BUG_MODEL){ /* 王蟲モデルは砂漠の時だけ読み込む */
  if(!bugModelLoading)bugModelLoading=loadScriptFile('js/bug-model.js')
   .then(()=>{if(L&&L.kind==='desert'&&!desertBugs.length)buildDesertBugs()})
   .catch(()=>{bugModelLoading=null});
  return}
 bugGroup=new T.Group();world.add(bugGroup);
 /* 大きさは参考写真の比率（クジラや恐竜と並ぶ大きさ）：
    メーヴェ（翼幅8.5m）が目の前を小さく飛ぶくらい、
    全長75〜95m・高さ30〜40mのビル級 */
 const specs=[[-650,-650,.7,0x1d7fd4,1.7],[850,-1050,2.4,0xd41d1d,1.95],
  [-950,350,1.8,0x1d7fd4,1.5],[1050,650,-.6,0xd41d1d,1.8],
  [-250,-1650,2.9,0x1d7fd4,2.1]];
 specs.forEach(([x,z,hd,eye,sc],i)=>{
  const b=buildGiantBug(eye);
  b.group.scale.setScalar(sc);
  b.group.position.set(x,0,z);
  const bug={...b,hd,sc,phase:i*2.3,cyc:i*1.9,bend:0,speed:1.1+i*.22,eye};
  bugGroup.add(b.group);
  desertBugs.push(bug);placeBugOnGround(bug,true)});
 /* メーヴェ／ガンシップの時だけ登場する */
 bugGroup.visible=cfg.a>=7}
function updDesertBugs(dt){
 if(!bugGroup||!bugGroup.visible)return;
 for(const b of desertBugs){
  /* 目の色：青から赤へ、赤から青へ、約1分周期でゆっくり変化する。
     王蟲ごとに位相をずらし、青い目と赤い目が混ざって見える。
     目が青い時はゆっくり、赤い時はメーヴェを追いかけられるくらい
     高速で移動する（赤い目の時は平均で秒速15〜20mほど） */
  const et=b.eyeForce!==null&&b.eyeForce!==undefined?clamp(b.eyeForce,0,1):
   (Math.sin(wt*.105+b.phase*1.7)+1)/2;
  b.eyeNow=et;
  if(b.uniforms)b.uniforms.uEye.value.setRGB(lerp(.0,.55,et),lerp(.18,.02,et),lerp(.55,.04,et));
  /* 進み方：胴体が伸びたり縮んだりして前進する（尺取り式）。
     節ごとに位相をずらした波が頭から尾へ伝わり、伸びる時に進む */
  const cycRate=lerp(.9,3.4,et*et)*clamp(.55+(b.speedMul||1)*.32,.85,1.7);
  b.cyc+=dt*cycRate;
  const ext=Math.sin(b.cyc);
  for(const p of b.parts){p.o.position.z=-14+(p.z0+14)*(1+.17*ext)+Math.sin(b.cyc-p.i*.65)*.8;
   p.o.position.y=p.y0*(1-.11*ext)}
  for(const sg of b.segs)sg.o.scale.z=3.6*(1+.16*Math.cos(b.cyc-sg.i*.65));
  /* 後退しない：伸縮で頭が後ろへ戻る速さより、中心の前進を
     常に速くする（縮む局面で体がバックして見えるのを防ぐ） */
  const spd=Math.max(b.speed*lerp(.5,12,et*et)*(.7+.95*Math.max(0,Math.cos(b.cyc)))*(b.speedMul||1),
   b.sc*cycRate*1.15+.2);
  b.spdNow=spd;
  const hd0=b.hd;
  const hdTgt=b.headingTarget!==null&&b.headingTarget!==undefined?b.headingTarget:
   (b.holdHeading!==null&&b.holdHeading!==undefined?b.holdHeading:null);
  if(hdTgt!==null){
   let dh=hdTgt-b.hd;dh=Math.atan2(Math.sin(dh),Math.cos(dh));
   const turnRate=clamp(.45+spd*.015,.45,.9);b.hd+=clamp(dh,-dt*turnRate,dt*turnRate)}
  else b.hd+=Math.sin(wt*.05+b.phase)*.06*dt;
  const g=b.group;
  g.scale.set(b.sc,b.sc*(1+.025*Math.cos(b.cyc)),b.sc);
  g.position.x+=Math.sin(b.hd)*spd*dt;
  g.position.z+=-Math.cos(b.hd)*spd*dt;
  /* 滑走路とオアシスには入らないよう、近づいたら向きを変える */
  const avoid=dt*(.25+spd*.05);
  if(Math.abs(g.position.x-RW.x)<190&&Math.abs(g.position.z-RW.z)<640)b.hd+=avoid;
  if(Math.hypot(g.position.x,g.position.z-750)<430)b.hd+=avoid;
  if(Math.hypot(g.position.x,g.position.z)>3300)b.hd+=avoid*1.2;
  placeBugOnGround(b,false,dt);
  /* 体を曲げて進行方向を変える：向きが変わる量に応じて
     頭から尾へ弧を描くように胴体が曲がる */
  const turn=dt>0?(b.hd-hd0)/dt:0;
  b.bend=lerp(b.bend,clamp(turn*13,-1,1),Math.min(1,dt*1.6));
  for(const p of b.parts){const f=p.i/8;
   p.o.position.x=p.x0+b.bend*f*f*7.5}
  for(const sg of b.segs)sg.o.rotation.y=b.bend*(sg.i/8)*.38;
  for(const leg of b.legs)leg.o.rotation.x=
   Math.sin(wt*lerp(1.2,3.2,et)+leg.phase)*.16;
  if(b.uniforms){b.uniforms.uCyc.value=b.cyc;b.uniforms.uBend.value=b.bend}}}
/* 王蟲の当たり判定：モデル形状（全長約47.5・幅約23.4・高さ約22.2）を
   前後位置ごとの半幅と背中の高さで近似し、断面はドーム形として判定する。
   頂点シェーダーの伸縮・曲がりも逆算して、見た目の体に合わせる。 */
const BUG_PROFILE=[[-24,2.2,4.2],[-20,4.8,9.5],[-16,6.6,17.8],[-12,8.8,19.9],
 [-8,10.4,21.6],[-4,11.5,21.8],[0,11.7,22.2],[4,11,21.2],[8,9.7,20.2],
 [12,8,18.6],[16,6.5,16.8],[20,5,14.2],[24,1.8,10.5]];
function bugProfileAt(z){
 if(z<=BUG_PROFILE[0][0])return BUG_PROFILE[0];
 for(let i=1;i<BUG_PROFILE.length;i++){
  if(z<=BUG_PROFILE[i][0]){const a=BUG_PROFILE[i-1],b=BUG_PROFILE[i],
   t=(z-a[0])/(b[0]-a[0]);return[z,lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}}
 return BUG_PROFILE[BUG_PROFILE.length-1]}
function bugHitPoint(b,wp){
 const g=b.group,sc=b.sc||1;
 const cx=g.position.x,cy=g.position.y+11*sc,cz=g.position.z;
 const rr=31*sc+8;
 if((wp.x-cx)*(wp.x-cx)+(wp.y-cy)*(wp.y-cy)+(wp.z-cz)*(wp.z-cz)>rr*rr)
  return false;
 g.updateMatrixWorld();
 const lp=g.worldToLocal(wp.clone());
 const ext=Math.sin(b.cyc||0);
 lp.y/=Math.max(.5,1-.11*ext);
 const seg0=clamp((lp.z+14)/4.7,0,8);
 lp.z=-14+(lp.z-Math.sin((b.cyc||0)-seg0*.65)*.35+14)/(1+.10*ext);
 const seg=clamp((lp.z+14)/4.7,0,8),bf=seg/8;
 lp.x-=(b.bend||0)*bf*bf*7.5;
 if(lp.z<-24.6||lp.z>24.6||lp.y<-.6)return false;
 const pr=bugProfileAt(lp.z),hw=pr[1]+.55,top=pr[2]+.55;
 const cy2=top*.42,ry=top*.60+.7;
 return (lp.x/hw)*(lp.x/hw)+((lp.y-cy2)/ry)*((lp.y-cy2)/ry)<=1}
function bugCollisionAt(wp){
 if(!bugGroup||!bugGroup.visible)return null;
 for(const b of desertBugs)if(bugHitPoint(b,wp))return b;
 return null}
function aircraftBugHit(prev){
 if(!bugGroup||!bugGroup.visible||!curAC)return null;
 const tipX=Math.abs(curAC.tip[0])*.96;
 const locals=[[0,0,0],[0,0,-4.2],[0,0,3.8],
  [tipX,curAC.tip[1],curAC.tip[2]],[-tipX,curAC.tip[1],curAC.tip[2]],
  [tipX*.55,curAC.tip[1],curAC.tip[2]],[-tipX*.55,curAC.tip[1],curAC.tip[2]]];
 for(const lp of locals){
  const wp=V(...lp).applyQuaternion(S.q).add(S.p);
  const off=wp.clone().sub(S.p);
  /* 前フレーム位置との間も調べ、高速でも体をすり抜けないようにする */
  for(const t of[0,.5,1]){
   const p=prev.clone().lerp(S.p,t).add(off);
   const hit=bugCollisionAt(p);if(hit)return hit}}
 return null}

/* ===== world ===== */
let world=null,sun,hemi,waterU,hFn=()=>-20,targets=[],L;
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,h=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)}
const fbm=(x,z,n=5)=>{let a=.5,s=0;for(let i=0;i<n;i++){s+=a*noise(x,z);x*=2.03;z*=2.03;a*=.5}return s};
const ISL=[[-900,-1300,520,1],[1100,-600,380,.7],[-1500,500,450,.8],[700,1500,600,.95],[1900,-2100,500,.9],[-300,-3100,650,1.1],[2500,900,420,.6],[-2600,-1900,600,1]];
function flatRunway(h,x,z){const dx=Math.max(Math.abs(x-RW.x)-RW.wid/2,0),dz=Math.max(Math.abs(z-RW.z)-RW.len/2,0),d=Math.hypot(dx,dz);
 return lerp(1.2,h,clamp((d-90)/330,0,1))}
const canyonCenterX=z=>300*Math.sin((z-700)/950)+70*Math.sin((z-700)/380);
function height(x,z){
 if(L.kind==='cliff'){const cx=canyonCenterX(z),d=Math.abs(x-cx),w=58+14*Math.sin(z/520+1.3),
   t=clamp((d-w)/95,0,1);
  let h=-7+437*Math.pow(t,.42)+(fbm(x/650,z/650,4)-.5)*90*t
   +(fbm(x/150,z/150,3)-.5)*170*t*(1-t)+clamp((d-650)/2200,0,1)*170
   +(fbm(x/240,z/240,3)-.5)*6*(1-t);
  const rdx=Math.max(Math.abs(x-RW.x)-RW.wid/2,0),rdz=Math.max(Math.abs(z-RW.z)-RW.len/2,0);
  return lerp(1.2,h,clamp((Math.hypot(rdx,rdz)-70)/200,0,1))}
 if(L.kind==='desert'){const warp=fbm(x/900+3,z/900,3)*900;
  const ridge=Math.pow(1-Math.abs(Math.sin((x*.72+z*.42+warp)/620*Math.PI)),1.7);
  const ridge2=Math.pow(1-Math.abs(Math.sin((x*-.35+z*.9+warp*.6)/380*Math.PI)),3);
  const dist=Math.hypot(x,z-200),amp=.34+.66*clamp((dist-650)/1700,0,1);
  let h=2+amp*(14+145*ridge+30*ridge2+42*Math.pow(fbm(x/650,z/650,4),1.7));
  const od=Math.hypot(x,z-750);if(od<620)h=lerp(-7,h,clamp((od-260)/360,0,1));
  return flatRunway(h,x,z)}
 if(L.kind==='forest'){const dist=Math.hypot(x,z-200),amp=.25+.75*clamp((dist-600)/1500,0,1);
  const hills=Math.pow(fbm(x/750+11,z/750,5),1.5)*L.h;
  const wall=Math.pow(clamp((Math.abs(x+150*Math.sin(z/900))-700)/1600,0,1),1.5)*200;
  let h=2+amp*(25+hills+wall);
  const od=Math.hypot(x,z-750);if(od<620)h=lerp(-7,h,clamp((od-260)/360,0,1));
  return flatRunway(h,x,z)}
 if(L.kind==='isle'){let h=-25;for(const[cx,cz,r,k]of ISL){const d=Math.hypot(x-cx,z-cz)/(r*(.7+.6*fbm(x/260,z/260,3)));if(d<1.25)h=Math.max(h,(1-d*d)*L.h*k*(.35+1.1*fbm(x/190+cx,z/190,4)))}return h}
 const d=Math.hypot(x*.8,z*.55)+(fbm(x/700,z/700,3)-.5)*900;const m=clamp((d-1100)/1700,0,1);
 let h=-25+m*(40+L.h*1.9*Math.pow(fbm(x/800+7,z/800,5),1.6));
 const di=Math.hypot(x+420,z+700);if(di<230)h=Math.max(h,(1-(di/230)**2)*75);return h}
function clearWorld(){if(!world)return;world.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&[].concat(o.material).forEach(m=>{m.map&&m.map.dispose();m.dispose()})});scene.remove(world);if(sun&&sun.shadow.map){sun.shadow.map.dispose()}}
function softTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.5,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
const SOFT=softTex();
const LOGV=`#include <common>
#include <logdepthbuf_pars_vertex>`,LOGF=`#include <common>
#include <logdepthbuf_pars_fragment>`;
let sky;
function buildWorld(){
 clearWorld();L=LOC[cfg.l];const Q=QUAL[cfg.q];world=new T.Group();scene.add(world);
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q.pr));renderer.shadowMap.enabled=!!Q.shadow;renderer.shadowMap.type=T.PCFSoftShadowMap;resize();
 const sd=V(...L.sun).normalize(),hor=new T.Color(L.hor),top=new T.Color(L.top);
 scene.fog=new T.Fog(C(L.hor),L.fog*.3,L.fog);scene.background=C(L.hor);
 sky=new T.Mesh(new T.SphereGeometry(20000,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:top},h:{value:hor},s:{value:sd},c:{value:new T.Color(L.sc)},night:{value:L.night||0}},
  vertexShader:LOGV+`\nvarying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:LOGF+`\nuniform vec3 t,h,s,c;uniform float night;varying vec3 d;
void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(d);vec3 col=mix(h,t,pow(clamp(n.y,0.,1.),.55));float a=max(dot(n,s),0.);
col+=c*(smoothstep(.9993,.9996,a)+pow(a,60.)*(night>.5?.15:.35)+pow(a,6.)*.12*(1.-night));
if(night>.5){vec3 g=floor(n*380.);float r=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);col+=step(.997,r)*smoothstep(.02,.2,n.y);}
gl_FragColor=vec4(col,1.);}`}));world.add(sky);
 hemi=new T.HemisphereLight(C(L.hor),C(L.water),L.amb+.25);world.add(hemi);
 sun=new T.DirectionalLight(C(L.sc),L.si);sun.userData.d=sd;world.add(sun,sun.target);
 if(Q.shadow){sun.castShadow=true;sun.shadow.mapSize.set(Q.shadow,Q.shadow);const s=sun.shadow.camera;s.left=s.bottom=-12;s.right=s.top=12;s.near=1;s.far=80;sun.shadow.bias=-.0004;sun.shadow.normalBias=.02}
 /* water */
 waterU={time:{value:0},w:{value:new T.Color(L.water)},h:{value:hor},t:{value:top},s:{value:sd},c:{value:new T.Color(L.sc)},fogN:{value:L.fog*.3},fogF:{value:L.fog},eye:{value:V()}};
 const wm=new T.Mesh((L.kind==='desert'||L.kind==='forest'?new T.CircleGeometry(510,44):new T.PlaneGeometry(40000,40000)).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:waterU,defines:{OCT:Q.oct},
  vertexShader:LOGV+`\nvarying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`,fragmentShader:LOGF+`\nuniform float time,fogN,fogF;uniform vec3 w,h,t,s,c,eye;varying vec3 p;
void main(){
#include <logdepthbuf_fragment>
vec2 g=vec2(0.);float a=.09,f=.09;vec2 dir=vec2(.8,.6);float dist=length(eye-p);
for(int i=0;i<OCT;i++){float ph=dot(dir,p.xz)*f+time*(1.+float(i)*.45)+2.2*sin(dot(vec2(-dir.y,dir.x),p.xz)*f*.43+float(i))+1.3*sin(dot(dir.yx,p.xz)*f*.27);g+=dir*cos(ph)*a*exp(-dist*f*.011);f*=1.9;a*=.75;dir=mat2(-.4,.92,-.92,-.4)*dir;}
vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(eye-p),r=reflect(-v,n);
float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 sk=mix(h,t,pow(clamp(r.y,0.,1.),.55));
vec3 col=mix(w,sk,fr)+c*pow(max(dot(r,s),0.),220.)*1.6;
col=mix(col,h,smoothstep(fogN,fogF,dist));gl_FragColor=vec4(col,1.);}`}));if(L.kind==='desert'||L.kind==='forest')wm.position.set(0,0,750);world.add(wm);
 if(L.kind==='desert'||L.kind==='forest'){const far=new T.Mesh(new T.PlaneGeometry(40000,40000).rotateX(-Math.PI/2),
  new T.MeshLambertMaterial({color:C(L.kind==='desert'?0xdca468:0x2a522c)}));far.position.y=-3;world.add(far)}
 /* terrain */
 const S=9000,n=L.kind==='cliff'?Math.max(Q.seg,cfg.q==='light'?240:360):Q.seg,g=new T.PlaneGeometry(S,S,n,n).rotateX(-Math.PI/2),P=g.attributes.position,col=[];
 for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);P.setY(i,height(x,z))}
 g.computeVertexNormals();const N=g.attributes.normal,cg=C(L.grass),cr=C(L.rock),cs=C(L.sand),cw=C(L.night?0xe8f0ff:0xf4f7fb),tmp=new T.Color();
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),ny=N.getY(i);tmp.copy(cg);
  if(ny<.8)tmp.lerp(cr,clamp((.8-ny)*5,0,1));if(y<5)tmp.copy(cs);if(L.kind==='alps'&&y>(L.night?150:380)+fbm(x/90,z/90,3)*120)tmp.copy(ny<.62?cr:cw);
  if(L.kind==='desert'){tmp.lerp(cs,clamp(y/220,0,.65));tmp.multiplyScalar(.94+.1*Math.sin((x*.72+z*.42)/26+fbm(x/300,z/300,2)*7))}
  if(L.kind==='forest'&&y>360)tmp.lerp(cr,clamp((y-360)/160,0,.8));
  if(L.kind==='cliff'){if(y>=4&&ny<.9){tmp.copy(cr);
    tmp.multiplyScalar(.7+.38*((Math.sin(y*.055+fbm(x/90,z/90,2)*2.2)+1)/2))}
   else if(y>330)tmp.lerp(cr,clamp((y-330)/140,0,.55))}
  tmp.multiplyScalar(.82+.36*fbm(x/45,z/45,3));col.push(tmp.r,tmp.g,tmp.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 world.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})));
 /* height lookup matches rendered mesh */
 const hs=new Float32Array(P.count);for(let i=0;i<P.count;i++)hs[i]=P.getY(i);
 hFn=(x,z)=>{const u=(x/S+.5)*n,v=(z/S+.5)*n;if(u<0||v<0||u>=n||v>=n)return-25;const i=u|0,j=v|0,a=u-i,b=v-j,at=(i,j)=>hs[j*(n+1)+i];
  return a+b<1?at(i,j)+(at(i+1,j)-at(i,j))*a+(at(i,j+1)-at(i,j))*b:at(i+1,j+1)+(at(i,j+1)-at(i+1,j+1))*(1-a)+(at(i+1,j)-at(i+1,j+1))*(1-b)};
 const baseH=hFn;hFn=(x,z)=>onRunway(x,z,26)?RW.y:baseH(x,z);
 buildRunway();
 /* trees & houses */
 const d=new T.Object3D();
 function scatter(geo,color,count,lo,hi,sc,extra,accept){const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:C(color)}),count);let k=0;
  for(let t=0;t<count*40&&k<count;t++){const x=rnd(-3800,3800),z=rnd(-3800,3800);if(onAirport(x,z,14))continue;const y=hFn(x,z);if(y<lo||y>hi)continue;if(accept&&!accept(x,z,y))continue;d.position.set(x,y,z);d.rotation.y=rnd(0,6.3);d.scale.setScalar(sc*rnd(.7,1.4));d.updateMatrix();m.setMatrixAt(k,d.matrix);extra&&extra(k,d);k++}m.count=k;world.add(m);return m}
 if(L.kind==='desert'){
  scatter(new T.DodecahedronGeometry(3.2).translate(0,1.6,0),0x9a6a44,Math.round(Q.trees*.25),4,240,1.6);
  scatter(new T.SphereGeometry(1.8,8,6).scale(1,.55,1).translate(0,.8,0),0x7a7a3e,Math.round(Q.trees*.2),3,120,1.1);
  /* oasis palms */
  const trunkG=new T.CylinderGeometry(.22,.34,11,7).translate(0,5.5,0),crownG=new T.SphereGeometry(3.7,10,7).scale(1,.34,1).translate(0,11.3,0);
  const np=cfg.q==='light'?26:64,trunks=new T.InstancedMesh(trunkG,new T.MeshLambertMaterial({color:C(0x8a6a42)}),np),
   crowns=new T.InstancedMesh(crownG,new T.MeshLambertMaterial({color:C(0x2f7a34)}),np);let pk=0;
  for(let t=0;t<np*30&&pk<np;t++){const a=rnd(0,6.3),r=rnd(300,520),x=Math.cos(a)*r,z=750+Math.sin(a)*r,y=hFn(x,z);
   if(onAirport(x,z,14)||y<-1||y>26)continue;d.position.set(x,Math.max(y,0),z);d.rotation.set(rnd(-.14,.14),rnd(0,6.3),rnd(-.14,.14));
   d.scale.setScalar(rnd(.8,1.35));d.updateMatrix();trunks.setMatrixAt(pk,d.matrix);crowns.setMatrixAt(pk,d.matrix);pk++}
  trunks.count=crowns.count=pk;world.add(trunks,crowns);
 }else if(L.kind==='forest'){
  scatter(new T.ConeGeometry(3.0,13,7).translate(0,6.5,0),L.tree,Math.round(Q.trees*2.1),5,340,1.9);
  scatter(new T.SphereGeometry(4.2,9,7).scale(1,1.15,1).translate(0,8,0),0x3c7038,Math.round(Q.trees*.9),5,260,1.7);
 }else scatter(new T.ConeGeometry(2.6,9,7).translate(0,4.5,0),L.tree,Q.trees,6,
   L.kind==='alps'?260:L.kind==='cliff'?560:150,1.2,null,
   L.kind==='cliff'?(x,z)=>Math.abs(hFn(x+18,z)-hFn(x-18,z))+Math.abs(hFn(x,z+18)-hFn(x,z-18))<26:null);
 const nh=cfg.q==='light'?60:180,spots=[];
 scatter(new T.BoxGeometry(7,6,9).translate(0,3,0),L.kind==='desert'?0xe3c298:L.kind==='forest'?0x8a6a4a:0xeee3cc,
  L.kind==='forest'?Math.round(nh/3):L.kind==='desert'?Math.round(nh/2):nh,4,28,1,(k,o)=>spots.push([o.position.clone(),o.rotation.y,o.scale.x]),
  L.kind==='desert'?(x,z)=>Math.hypot(x,z-750)<1500&&Math.hypot(x,z-750)>560:
  L.kind==='cliff'?(x,z)=>Math.hypot(x-RW.x,z-RW.z)<700:null);
 const roof=new T.InstancedMesh(new T.ConeGeometry(6.6,3.6,4).rotateY(Math.PI/4).scale(.85,1,1.08).translate(0,7.8,0),new T.MeshLambertMaterial({color:C(L.kind==='desert'?0xc47a4a:L.kind==='forest'?0x5a4632:0xb5523a)}),spots.length);
 spots.forEach(([p,r,s],i)=>{d.position.copy(p);d.rotation.y=r;d.scale.setScalar(s);d.updateMatrix();roof.setMatrixAt(i,d.matrix)});world.add(roof);
 if(L.night){const q=new Float32Array(spots.length*3);spots.forEach(([p],i)=>q.set([p.x+rnd(-4,4),p.y+3,p.z+rnd(-4,4)],i*3));const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(q,3));world.add(new T.Points(lg,new T.PointsMaterial({color:0xffc060,size:6,map:SOFT,transparent:true,depthWrite:false})))}
 /* lighthouse */
 const lx=L.kind==='desert'?620:L.kind==='forest'||cfg.l==='alps'||cfg.l==='moon'?-420:-900,
  lz=L.kind==='desert'?1250:L.kind==='forest'||cfg.l==='alps'||cfg.l==='moon'?-700:-1300,ly=hFn(lx,lz);
 const lh=new T.Mesh(new T.CylinderGeometry(4,6,42,16),new T.MeshLambertMaterial({color:C(L.kind==='desert'?0xd8b083:L.kind==='forest'?0x7a5c3e:0xf4efe4)}));lh.position.set(lx,ly+19,lz);world.add(lh);
 const lt=new T.Mesh(new T.ConeGeometry(6,9,16),new T.MeshLambertMaterial({color:C(L.kind==='forest'?0x4a3826:0xa8322a),emissive:C(L.night?0x664400:0)}));lt.position.set(lx,ly+44,lz);world.add(lt);
 /* clouds */
 const cm=new T.SpriteMaterial({map:SOFT,color:C(cfg.l==='sunset'?0xffc0a0:L.night?0x506088:0xffffff),transparent:true,opacity:L.kind==='desert'?.3:.55,depthWrite:false});
 for(let i=0;i<Q.clouds;i++){const x=rnd(-4500,4500),z=rnd(-4500,4500),y=rnd(L.kind==='cliff'?580:420,980);for(let j=0;j<7;j++){const s=new T.Sprite(cm);s.position.set(x+rnd(-110,110),y+rnd(-20,35),z+rnd(-110,110));const k=rnd(90,210);s.scale.set(k,k*.55,1);world.add(s)}}
 /* balloons */
 targets=[];const bg=new T.SphereGeometry(5,20,16),bm=new T.MeshStandardMaterial({color:C(0xff3522),roughness:.35,emissive:C(0x440800)});
 for(let i=0;i<22;i++){let x,z,y;do{x=rnd(-1500,1500);z=rnd(-1900,900);y=rnd(30,L.kind==='desert'||L.kind==='forest'?360:L.kind==='cliff'?430:230)}while(y<hFn(x,z)+25);const b=new T.Mesh(bg,bm);b.position.set(x,y,z);b.scale.y=1.2;world.add(b);targets.push(b)}
 buildDesertBugs();
 initParticles(Q.smoke);
}
/* ===== particles ===== */
let parts=[],pi=0;
function initParticles(n){parts=[];pi=0;for(let i=0;i<n;i++){const s=new T.Sprite(new T.SpriteMaterial({map:SOFT,transparent:true,depthWrite:false}));s.visible=false;world.add(s);parts.push({s,life:0,v:V()})}}
function emit(p,v,life,s0,s1,color,a){const o=parts[pi=(pi+1)%parts.length];o.s.position.copy(p);o.v.copy(v);o.life=o.max=life;o.s0=s0;o.s1=s1;o.a=a;o.s.material.color.copy(C(color));o.s.visible=true;o.s.scale.setScalar(s0);o.s.material.opacity=a}
function updParts(dt){for(const o of parts){if(o.life<=0)continue;o.life-=dt;if(o.life<=0){o.s.visible=false;continue}const k=1-o.life/o.max;o.s.position.addScaledVector(o.v,dt);o.v.multiplyScalar(1-dt*1.2);o.v.y+=dt*.6;o.s.scale.setScalar(lerp(o.s0,o.s1,k));o.s.material.opacity=o.a*(1-k)}}
const bullets=[];const bGeo=new T.BoxGeometry(.07,.07,3.2),bMat=new T.MeshBasicMaterial({color:0xffe070});

/* ===== flight model ===== */
function engineKey(){if(S.crash>0)return;
 if(S.eng===0){const jet=cfg.a>=7;S.eng=1;S.crank=jet?2.8:S.water?2.6:1.6;crankSnd(S.crank);
  say(jet?'ジェット始動… キュイーン':S.water?'セル始動… キュルルル':'セル始動… キュルルル',S.crank)}
 else if(S.eng===2){if((S.water||S.ground)&&S.spd<8){S.eng=0;S.thr=0;say('エンジン停止')}else say('停止は水上・地上で低速のときだけです',1.5)}}
const S={p:V(),q:new T.Quaternion(),spd:60,thr:.75,rpm:1600,g:1,vs:0,temp:60,p_:0,r:0,y:0,score:0,shots:0,crash:0,water:false,ground:false,gear:1,gearTarget:1,ammo:1000};
if(!['water','runway','air'].includes(cfg.s))cfg.s='water';
let assist=true;
/* eng: 0=停止 1=セル回転中 2=運転 */
function reset(){if(!aircraftReady())return;const free=cfg.mode==='free';
 const w=free&&cfg.a===0&&cfg.s!=='air';
 const rw=free&&cfg.a>0&&cfg.s!=='air';
 S.q.identity();S.crank=0;S.g=1;S.vs=0;S.p_=S.r=S.y=0;S.crash=0;S.ammo=1000;
 S.water=w;S.ground=rw;
 if(w){S.p.set(0,.75,700);S.spd=0;S.thr=0;S.eng=0;S.rpm=0;S.gear=S.gearTarget=0}
 else if(rw){S.p.set(RW.x,RW.y+gearH(),RW.z+RW.len/2-70);S.spd=0;S.thr=0;S.eng=0;S.rpm=0;
  S.gear=S.gearTarget=1;if(curAC.spec.taildragger)setHeadingPitch(0,.1)}
 else{S.p.set(0,110,700);S.spd=Math.max(62,curAC?curAC.spec.stall*2:62);S.thr=.75;S.eng=2;
  S.rpm=curAC?curAC.spec.rpm*.72:1900;S.gear=S.gearTarget=curAC&&curAC.spec.fixedGear?1:0}
 applyGearTo(curAC,S.gear);
 demo.step=null;demo.i=0;typeof trails!=='undefined'&&clearVapor();
 if(typeof setupMode==='function')setupMode()}
const fwd=()=>V(0,0,-1).applyQuaternion(S.q),up=()=>V(0,1,0).applyQuaternion(S.q),right=()=>V(1,0,0).applyQuaternion(S.q);
let msgT=0;const say=(s,t=2.5)=>{$('msg').textContent=s;msgT=t};
function crash(water){S.crash=2.8;say(water?'着水失敗！':'墜落！',2.8);boom(.9);for(let i=0;i<70;i++)emit(S.p,V(rnd(-14,14),rnd(0,18),rnd(-14,14)),rnd(1,2.6),2,rnd(6,14),water?0xffffff:i%3?0x333333:0xff8020,.9)}
let lv={x:0,y:0,z:0},fireCd=0;
function updGear(dt){
 if(cfg.a===0)return;
 if(curAC.spec.fixedGear){S.gear=S.gearTarget=1;applyGearTo(curAC,1);return}
 if(assist&&cfg.mode==='free'&&!S.ground){
  if(S.gearTarget>.5&&S.vs>1&&S.p.y>RW.y+30&&S.spd>rotateSpd()*1.05){
   S.gearTarget=0;say('離陸しました。脚を上げます（アシスト）',2.5)}
  else if(S.gearTarget<.5&&Math.hypot(S.p.x-RW.x,S.p.z-RW.z)<950&&S.p.y<RW.y+100&&S.vs<1.5){
   S.gearTarget=1;say('着陸に備えて脚を出します（アシスト）',2.5)}}
 const d=S.gearTarget-S.gear;
 if(d){S.gear+=clamp(d,-dt/2.8,dt/2.8);
  if(Math.abs(S.gearTarget-S.gear)<.02){S.gear=S.gearTarget;
   if(!S.ground)say(S.gear?'脚が出ました':'脚を格納しました',1.8)}}
 applyGearTo(curAC,S.gear)}
function groundPhysics(dt,inp){
 const SP=curAC.spec;let h=headingOf();
 const si=clamp(inp.y+inp.r*.65,-1,1);
 h+=si*.42*clamp(S.spd/14,0,1)*dt*(S.spd>rotateSpd()?.35:1);
 let acc=(S.eng===2?S.thr*Math.min(SP.thrust,11):0)-.004*S.spd*S.spd-.55;
 if(inp.brake)acc-=6.5;
 const rw=onRunway(S.p.x,S.p.z,0),gh=hFn(S.p.x,S.p.z);
 if(!rw){acc-=2.2;if(S.spd>4&&msgT<=0)say('滑走路を外れています。ゆっくり戻ってください',1.2)}
 if(gh<-.5){acc-=14;if(S.spd<2&&msgT<=0)say('水に入りました。「R 復帰」で滑走路へ戻れます',2)}
 S.spd=clamp(S.spd+acc*dt,0,SP.vmax);
 if(S.spd<.05&&S.thr<.08)S.spd=0;
 const att=SP.taildragger?.1*(1-clamp(S.spd/rotateSpd(),0,1)):0;
 if(inp.p>.25){
  if(S.spd>=rotateSpd()){
   S.ground=false;setHeadingPitch(h,.17);S.vs=S.spd*.14;S.p.y+=.4;
   say('離陸！ '+(curAC.spec.fixedGear?'固定脚のまま飛行します':assist?'このあと脚を上げます':'Gキーで脚を上げてください'),3);mehveDustBurst(46,1.25);
   return}
  if(S.spd>rotateSpd()*.5&&msgT<=0)
   say(`まだ速度不足です。あと約${Math.max(0,Math.round((rotateSpd()-S.spd)*3.6))}km/h`,.6)}
 if(rw&&Math.abs(S.p.z-RW.z)>RW.len/2-90&&S.spd>rotateSpd()*.8&&msgT<=0)
  say('滑走路の終わりが近づいています。↓で機首を上げてください',.8);
 setHeadingPitch(h,att);
 const prevGround=S.p.clone();
 S.p.x+=Math.sin(h)*S.spd*dt;S.p.z+=-Math.cos(h)*S.spd*dt;
 S.p.y=(onRunway(S.p.x,S.p.z,26)?RW.y:Math.max(hFn(S.p.x,S.p.z),-.4))+gearH();
 if(aircraftBugHit(prevGround)){
  if(S.spd>9){crash(false);say('王蟲に衝突しました！',3)}
  else{S.p.copy(prevGround);S.spd=0;say('王蟲にぶつかりました。向きを変えてください',2.5)}
  return}
 S.vs=0;S.g=1;
 S.rpm=lerp(S.rpm,S.eng===2?SP.rpm*.3+S.thr*SP.rpm*.62:0,Math.min(1,dt*2));
 S.temp=lerp(S.temp,55+S.thr*40,dt*.08);
 if(S.spd>3&&Math.random()<.5)
  emit(S.p.clone().setY(S.p.y-gearH()+.3),V(rnd(-2,2),rnd(.5,2),rnd(-2,2)),.7,.5,2.4,0xcbb98a,.35)}
function physics(dt,inp){
 if(S.crash>0){S.crash-=dt;if(S.crash<=0){if(demo.on&&demo.script)setupMehveDesertDemo();else if(demo.on&&demo.canyon)demoSpawn(-demo.dir);else reset()}return}
 if(S.eng===1){S.crank-=dt;if(S.crank<=0){S.eng=2;S.thr=S.water?0:.7;if(cfg.a>=7)burst(1800,.7,.35);else boom(.55);say(S.water?'エンジン始動！「出力＋」で滑走、約140km/hで操縦桿を引く':S.ground?`エンジン始動！「出力＋」で滑走、約${Math.round(rotateSpd()*3.6)}km/hで↓（機首上げ）`:'エンジン始動！',5);
   const v=fwd().multiplyScalar(-4);for(let i=0;i<50;i++){const k=i%2?1:-1;
     if(curAC.exhaust[0]===0)emit(V(...curAC.exhaust).applyQuaternion(S.q).add(S.p),v.clone().add(V(rnd(-.5,.5),rnd(0,1.2),rnd(0,1))),rnd(1,2.5),.25,rnd(1.2,2.8),0x55504c,.55);
     else emit(V(k*.45,1.65,rnd(-1.7,-.6)).applyQuaternion(S.q).add(S.p),v.clone().add(V(k*rnd(.5,3),rnd(0,2.5),rnd(-1,1))),rnd(1,2.5),.2,rnd(1.2,2.8),0x55504c,.55)}}}
 if(inp.thu)S.thr=Math.min(1,S.thr+dt*.55);if(inp.thd)S.thr=Math.max(0,S.thr-dt*.55);
 if(inp.thr!==undefined)S.thr=inp.thr;
 if(S.eng!==2)S.thr=0;
 /* ジェット機は空中でアイドル以下に落ちない（途中で止まって見える防止） */
 if(cfg.a>=7&&S.eng===2&&!S.ground&&!S.water)S.thr=Math.max(S.thr,.10);
 updGear(dt);
 if(S.ground){S.p_=lerp(S.p_,inp.p,Math.min(1,dt*6));S.r=lerp(S.r,inp.r,Math.min(1,dt*7));S.y=lerp(S.y,inp.y,Math.min(1,dt*5));groundPhysics(dt,inp);return}
 S.p_=lerp(S.p_,inp.p,Math.min(1,dt*6));S.r=lerp(S.r,inp.r,Math.min(1,dt*7));S.y=lerp(S.y,inp.y,Math.min(1,dt*5));
 const auth=clamp((S.spd-8)/40,0,1);
 const SP=curAC.spec;const q=new T.Quaternion().setFromEuler(new T.Euler(S.p_*SP.pitch*auth*dt,-S.y*.6*auth*dt,-S.r*SP.roll*auth*dt,'XYZ'));S.q.multiply(q);
 let f=fwd(),u=up();
 /* coordinated turn from bank + slight stability */
 const bank=Math.atan2(right().y,u.y);if(!S.water&&u.y>0)S.q.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),clamp(Math.sin(bank),-.95,.95)*9.8/Math.max(S.spd,30)*.9*dt));
 /* 水平アシスト：手を離すと翼と機首が水平に戻る */
 if(assist&&!demo.on&&!S.water&&Math.abs(inp.p)<.08&&Math.abs(inp.r)<.08&&S.spd>SP.stall){const e=new T.Euler().setFromQuaternion(S.q,'YXZ');const nearRw=cfg.a>0&&Math.hypot(S.p.x-RW.x,S.p.z-RW.z)<1100&&S.p.y<RW.y+130;e.z-=e.z*Math.min(1,dt*1.8);e.x-=e.x*Math.min(1,dt*(nearRw?.22:.8));S.q.setFromEuler(e)}
 /* 水上の舵：低速でも向きを変えられる */
 if(S.water){const si=clamp(S.y+S.r,-1,1);S.q.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),-si*.75*clamp(S.spd/6,0,1)*dt))}
 /* 着水補助：水面の近くでは降下角を自動で浅くする */
 if(assist&&!demo.on&&cfg.a===0&&!S.water&&S.p.y<14&&inp.p>-.3&&up().y>.85&&hFn(S.p.x,S.p.z)<0){const e=new T.Euler().setFromQuaternion(S.q,'YXZ'),lim=-.025-.006*S.p.y;if(e.x<lim){e.x=lerp(e.x,lim,Math.min(1,dt*4));e.z*=1-Math.min(1,dt*3);S.q.setFromEuler(e)}}
 /* stall: nose drops */
 if(S.spd<SP.stall&&!S.water){const k=(SP.stall-S.spd)/SP.stall;f=fwd();const ax=V().crossVectors(f,V(0,-1,0));if(ax.lengthSq()>1e-4)S.q.premultiply(new T.Quaternion().setFromAxisAngle(ax.normalize(),k*1.4*dt));if(!demo.on&&msgT<=0)say('失速！出力を上げて機首を下げる',.3)}
 S.q.normalize();f=fwd();
 S.spd+=(S.thr*SP.thrust-S.spd*S.spd*(SP.thrust/(SP.vmax*SP.vmax))-9.8*f.y*.9-Math.abs(S.p_)*auth*1.5)*dt;
 if(S.water)S.spd-=(1.5+S.spd*.04)*dt;
 if(inp.brake&&!S.water)S.spd=Math.max(SP.stall*.92,S.spd-7*dt);
 S.spd=clamp(S.spd,0,SP.vmax*1.18);
 const vel=f.clone().multiplyScalar(S.spd);if(!S.water)vel.y-=clamp(((cfg.a===7?SP.stall+9:SP.stall+3)-S.spd)*.65,0,20);
 const oy=S.p.y,prevAir=S.p.clone();S.p.addScaledVector(vel,dt);S.vs=(S.p.y-oy)/Math.max(dt,1e-4);
 S.g=lerp(S.g,up().y+(-S.p_)*0+S.p_*auth*1.25*S.spd/9.8*.8,Math.min(1,dt*4));
 S.rpm=lerp(S.rpm,S.eng===2?SP.rpm*.3+S.thr*SP.rpm*.62+S.spd*2:S.eng===1?150+Math.sin(S.crank*22)*60:0,Math.min(1,dt*(S.eng===2?2:6)));S.temp=lerp(S.temp,55+S.thr*40-S.spd*.1,dt*.08);
 /* boundaries */
 if(Math.hypot(S.p.x,S.p.z)>4600){const a=V(-S.p.x,0,-S.p.z).normalize(),ff=fwd();const sgn=Math.sign(ff.z*a.x-ff.x*a.z)||1;S.q.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),sgn*.5*dt));say('飛行区域の端です。引き返します',.3)}
 if(S.p.y>1800){S.p.y=1800}
 const gh=hFn(S.p.x,S.p.z),rw=onRunway(S.p.x,S.p.z,0),surfY=rw?RW.y:gh;
 /* 王蟲への衝突：機体中心・機首・尾・翼端が体に入ったら墜落。
    王蟲の上をかすめる飛行や、横を並走する飛行では当たらない。 */
 if(!S.water&&S.crash<=0&&aircraftBugHit(prevAir)){
  crash(false);say('王蟲に衝突しました！',3);return}
 /* 崖・急斜面への衝突：機体中心・翼端・機首が地形に入ったら墜落。
    平らな地面への着陸（下の着陸判定）とは、斜面の傾きで区別する。 */
 if(!S.water&&S.crash<=0&&S.spd>curAC.spec.stall*.55){
  const tipX=Math.abs(curAC.tip[0])*.92;
  for(const lp of[[0,0,0],[tipX,curAC.tip[1],curAC.tip[2]],[-tipX,curAC.tip[1],curAC.tip[2]],[0,0,-4.2]]){
   const wp=V(...lp).applyQuaternion(S.q).add(S.p),th=hFn(wp.x,wp.z);
   if(wp.y<th+.35){
    const gx=(hFn(wp.x+7,wp.z)-hFn(wp.x-7,wp.z))/14,
          gz=(hFn(wp.x,wp.z+7)-hFn(wp.x,wp.z-7))/14;
    if(Math.hypot(gx,gz)>.55||wp.y<th-3.5){
     say(L&&L.kind==='cliff'?'崖に衝突しました！':'山肌に衝突しました！',3);
     return crash(false)}}}}
 if(cfg.a>0&&surfY>-.5&&S.p.y<=surfY+gearH()&&S.vs<2){
  const h=headingOf(),align=Math.min(Math.abs(Math.atan2(Math.sin(h),Math.cos(h))),
   Math.abs(Math.atan2(Math.sin(h-Math.PI),Math.cos(h-Math.PI))));
  const gearDown=curAC.spec.fixedGear||S.gear>.92;
  if(S.vs<-7.5&&S.spd>curAC.spec.stall*1.05){
   S.p.y=surfY+gearH()+1.4;setHeadingPitch(h,.09);S.spd*=.93;
   say('強く接地して跳ねました。速度を落として、もう一度ゆっくり降下してください',3);boom(.5)}
  else{
   S.ground=true;S.water=false;
   S.p.y=surfY+(gearDown?gearH():gearH()*.45);
   setHeadingPitch(h,curAC.spec.taildragger?.08:0);
   S.thr=Math.min(S.thr,.22);
   if(!gearDown){say('胴体着陸しました。次は着陸前にGキーで脚を出してください。「R 復帰」でやり直せます',5);S.score=Math.max(0,S.score-100)}
   else if(!rw)say('滑走路の外に着陸しました。ゆっくり滑走路へ戻るか「R 復帰」してください',4)
   else if(align>.35)say('滑走路に対して斜めに着陸しました。Q・Eと←→で向きを直してください',4)
   else if(S.spd>landSpd()*1.3)say('着陸成功（速め）。Bキーでブレーキをかけてください',4)
   else if(S.vs<-5)say('着陸成功（少し強めの接地でした）',3.5)
   else{say('着陸成功！見事な接地です',3.5);S.score+=300}
   for(let i=0;i<36;i++)emit(S.p.clone().setY(surfY+.3),V(rnd(-7,7),rnd(.5,5),rnd(-7,7)),rnd(.5,1.1),.6,3,gearDown?0xd8c8a8:0xffa040,.75);
   boom(.35);mehveDustBurst(64,1.35)}
  return}
 if(cfg.a===0&&gh>-.5&&S.p.y<gh+1)return crash(false);
 if(S.p.y<=.75){
  if(cfg.a>0&&!S.water){S.water=true;S.thr=Math.min(S.thr,.2);
   say('水上に降りました。車輪のある機体は滑走路へ着陸してください。「R 復帰」で滑走路へ戻れます',5);
   for(let i=0;i<44;i++)emit(S.p.clone().setY(.3),V(rnd(-9,9),rnd(1,9),rnd(-9,9)),rnd(.6,1.3),.8,4,0xffffff,.8)}
  else if(!S.water){if(S.vs<-9||up().y<.93||fwd().y<-.16)return crash(true);S.water=true;say(S.vs>-3?'着水成功！見事な接水です':'着水成功（少し強め）',3);for(let i=0;i<40;i++)emit(S.p.clone().setY(.3),V(rnd(-9,9),rnd(1,9),rnd(-9,9)),rnd(.6,1.3),.8,4,0xffffff,.8)}
  S.p.y=.75;f=fwd();if(!(S.spd>36&&f.y>.03)){const e=new T.Euler().setFromQuaternion(S.q,'YXZ');e.z*=1-Math.min(1,dt*5);e.x=clamp(e.x,0,.25)*(1-Math.min(1,dt*.5));S.q.setFromEuler(e)}
  if(S.spd>3)for(let i=0;i<2;i++)emit(V(rnd(-.7,.7),0,rnd(1,3)).applyQuaternion(S.q).add(S.p).setY(.2),V(rnd(-3,3),rnd(1,S.spd*.15),rnd(-3,3)),.8,.6,3,0xffffff,.7)
 }else if(S.water&&S.p.y>1){S.water=false;say('離水！')}
 /* guns */
 fireCd-=dt;flashes.forEach(o=>o.visible=false);
 if(inp.fire&&fireCd<=0&&S.ammo>0){fireCd=.085;S.ammo-=2;shotSnd();const d=fwd();plane.position.copy(S.p);plane.quaternion.copy(S.q);
  MUZ.forEach((m,i)=>{flashes[i].visible=true;flashes[i].scale.set(rnd(.7,1.5),rnd(.7,1.5),rnd(2,4));const b=new T.Mesh(bGeo,bMat);b.position.copy(m).applyQuaternion(S.q).add(S.p);b.quaternion.copy(S.q);scene.add(b);bullets.push({b,v:d.clone().multiplyScalar(420+S.spd).add(V(rnd(-2,2),rnd(-2,2),rnd(-2,2))),t:1.8});
   emit(b.position,d.clone().multiplyScalar(S.spd*.6),.4,.15,1,0xbbbbbb,.45)})}
}
function updBullets(dt){for(let i=bullets.length-1;i>=0;i--){const o=bullets[i],a=o.b.position.clone();o.v.y-=9.8*dt;o.b.position.addScaledVector(o.v,dt);o.t-=dt;
  const seg=new T.Line3(a,o.b.position),c=V();let dead=o.t<=0;
  if(o.enemy){if(S.crash<=0){seg.closestPointToPoint(S.p,true,c);if(c.distanceTo(S.p)<5){combat.php-=7;dead=true;boom(.35);
     say('被弾！ 自機HP '+Math.max(0,combat.php),1.2);
     for(let k=0;k<16;k++)emit(S.p,V(rnd(-10,10),rnd(-6,10),rnd(-10,10)),rnd(.4,1),1,4,0xff8020,.9);
     if(combat.php<=0){combat.php=100;crash(false);say('撃墜されました… 復帰します',3)}}}}
  else if(cfg.mode==='combat'){for(const e of enemies){if(!e.active||!e.alive)continue;
   seg.closestPointToPoint(e.state.p,true,c);
   if(c.distanceTo(e.state.p)<7){e.hp-=13;dead=true;boom(.45);S.score+=50;
    for(let k=0;k<26;k++)emit(e.state.p,V(rnd(-16,16),rnd(-12,16),rnd(-16,16)),rnd(.5,1.2),2,7,k%2?0xff4020:0xffd040,.9);
    if(e.hp<=0){e.alive=false;e.group.visible=false;S.score+=500;
     for(let k=0;k<80;k++)emit(e.state.p,V(rnd(-24,24),rnd(-18,24),rnd(-24,24)),rnd(.8,2),2,12,k%3?0x333333:0xff8020,.95);
     const left=enemies.filter(x=>x.active&&x.alive).length;
     if(left<=0){S.score+=1000;say(`全機撃墜！ ウェーブ${combat.wave}クリア`,4);
      combat.wave++;enemies.forEach((x,i)=>{if(i<cfg.enemies)spawnEnemy(x,i)})}
     else say(`敵機撃墜！ 残り${left}機`,3)}
    updateEnemyAlias();break}}}
  for(const t of targets){if(!t.visible)continue;seg.closestPointToPoint(t.position,true,c);if(c.distanceTo(t.position)<6.5){t.visible=false;S.score+=100;dead=true;boom(.4);for(let k=0;k<30;k++)emit(t.position,V(rnd(-20,20),rnd(-20,20),rnd(-20,20)),rnd(.5,1.2),2,6,k%2?0xff4020:0xffd040,.9);
     setTimeout(()=>t.visible=true,20000);break}}
  const p=o.b.position;
  if(!dead&&(bugCollisionAt(p)||bugCollisionAt(a.clone().lerp(p,.5)))){
   dead=true;for(let k=0;k<10;k++)emit(p,V(rnd(-7,7),rnd(-3,8),rnd(-7,7)),rnd(.4,.9),.7,3.5,k%2?0x5a6e3a:0x8a9a5a,.8)}
  else if(!dead&&p.y<0){dead=true;emit(p.clone().setY(.3),V(0,9,0),.7,.5,3,0xffffff,.8)}else if(!dead&&p.y<hFn(p.x,p.z)){dead=true;emit(p,V(0,4,0),.6,.5,3,0xa08860,.7)}
  if(dead){scene.remove(o.b);bullets.splice(i,1)}}}
let smokeOn=false,smT=0,wt=0;
let dustT=0;
function mehveDustBurst(n,power=1){
 if(cfg.a!==7)return;
 const gy=Math.max(hFn(S.p.x,S.p.z),onRunway(S.p.x,S.p.z,26)?RW.y:-99);
 for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r=rnd(.8,4.6);
  const p=V(S.p.x+Math.cos(a)*r,gy+rnd(.15,1.1),S.p.z+Math.sin(a)*r);
  const v=V(Math.cos(a)*rnd(2,7)*power,rnd(.6,3.2)*power,
   Math.sin(a)*rnd(2,7)*power).addScaledVector(fwd(),-S.spd*.22);
  emit(p,v,rnd(1.1,2.5),rnd(1,2),rnd(4,7.5),
   cfg.l==='desert'?0xe9dcc0:0xeaf4f6,.42)}}
function mehveDust(dt){
 if(cfg.a!==7||S.eng!==2||S.crash>0)return;
 const alt=S.p.y-Math.max(hFn(S.p.x,S.p.z),0);
 const active=(S.ground&&S.spd>3)||(!S.ground&&alt<8&&S.spd>12);
 if(!active)return;
 dustT+=dt*(S.ground?26:16);
 while(dustT>1){dustT-=1;mehveDustBurst(1,S.ground?1:.75)}}
/* ===== ガンシップのソニックブーム =====
   全開（出力ほぼ最大）で高速飛行すると、機体の後ろに白い
   ヴェイパーコーンと衝撃波の輪が現れる。出力を落とすと消える。 */
const sonicGroup=new T.Group();plane.add(sonicGroup);
const sonicConeMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,
 opacity:0,side:T.DoubleSide,depthWrite:false});
const sonicCone=new T.Mesh(new T.CylinderGeometry(3.3,.8,6.2,36,1,true),
 sonicConeMat);
sonicCone.rotation.x=Math.PI/2;sonicCone.position.set(0,.15,5.3);
sonicCone.castShadow=sonicCone.receiveShadow=false;sonicGroup.add(sonicCone);
const sonicRings=[];
for(let i=0;i<3;i++){
 const m=new T.MeshBasicMaterial({color:0xf4fbff,transparent:true,opacity:0,
  side:T.DoubleSide,depthWrite:false});
 const ring=new T.Mesh(new T.TorusGeometry(1,.055,10,44),m);
 ring.castShadow=ring.receiveShadow=false;sonicGroup.add(ring);
 sonicRings.push({ring,m,ph:i/3})}
sonicGroup.visible=false;
const sonic={on:false,k:0,t:0,emitT:0};
function updSonic(dt){
 const want=cfg.a===8&&S.eng===2&&!S.ground&&!S.water&&S.crash<=0&&
  S.thr>=.97&&S.spd>=86;
 if(want&&!sonic.on){boom(.85);say('ソニックブーム！',2.2)}
 sonic.on=want;
 sonic.k=lerp(sonic.k,want?1:0,Math.min(1,dt*(want?2.6:3.2)));
 if(sonic.k<.01&&!want){sonicGroup.visible=false;return}
 sonic.t+=dt;
 sonicGroup.visible=true;
 const pulse=.86+.14*Math.sin(sonic.t*17);
 sonicConeMat.opacity=.23*sonic.k*pulse;
 sonicCone.scale.set(1+.1*Math.sin(sonic.t*11),1+.1*Math.cos(sonic.t*13),1);
 for(const o of sonicRings){
  const u=(sonic.t*.85+o.ph)%1;
  o.ring.position.set(0,.15,3.4+u*8.5);
  const r=1.3+u*3.1;o.ring.scale.set(r,r,1);
  o.m.opacity=.42*sonic.k*(1-u)}
 if(want&&dt>0){sonic.emitT+=dt*(cfg.q==='light'?22:38);
  while(sonic.emitT>1){sonic.emitT-=1;
   const a=Math.random()*Math.PI*2,r=rnd(1.4,3.4);
   const p=V(Math.cos(a)*r,.15+Math.sin(a)*r,rnd(3.5,7)).applyQuaternion(S.q).add(S.p);
   emit(p,fwd().multiplyScalar(-S.spd*.12).add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1))),
    rnd(.5,1),rnd(1,1.8),rnd(3.5,6),0xffffff,.34)}}}
function smoke(dt){if(S.crash>0||S.eng!==2)return;smT+=dt;const vel=fwd().multiplyScalar(S.spd*.15);
 const every=cfg.q==='light'?.09:.035;
 while(smT>every){smT-=every;const ex=curAC.exhaust;
   /* exhaust[0]===0 の機体（メーヴェ）は後ろ中央の1か所からだけ排気する。
      左右2か所は銃の収納場所で、マフラーではないため。 */
   for(const s of(ex[0]===0?[0]:[-1,1])){const p=V(s*Math.abs(ex[0]),ex[1],ex[2]+rnd(-.15,.15)).applyQuaternion(S.q).add(S.p);
     emit(p,vel.clone().add(V(rnd(-.6,.6),rnd(-.3,.8),rnd(-.6,.6))),.25+S.thr*.55,.14*(ex[0]===0?1.35:1),.6+S.thr*1.5,0x55504c,.2+S.thr*.3)}
   if(smokeOn){emit(V(...curAC.tail).applyQuaternion(S.q).add(S.p),V(rnd(-1,1),rnd(-1,1),rnd(-1,1)),7,1.2,12,0xfaf6ee,.75)}}}

/* ===== wingtip vapor =====
   翼端渦の中心は気圧と温度が下がり、湿った空気中の水蒸気が凝結する。
   強さは荷重(G＝揚力)と湿度で決まる。ラダーだけの操作では出ない。 */
const HUMID={adria:1,sunset:1.05,alps:.85,moon:.7,desert:.72,forest:1.15,cliff:.9};
const AIR={dry:['乾燥',.76],normal:['ふつう',1],wet:['多湿（雨上がり）',1.4]};
if(!AIR[cfg.h])cfg.h='normal';
const VN=110,VLIFE=.9,trails=[-1,1].map(s=>{const g=new T.BufferGeometry(),pos=new Float32Array(VN*6),al=new Float32Array(VN*2),idx=[];for(let i=0;i<VN-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('al',new T.BufferAttribute(al,1).setUsage(T.DynamicDrawUsage));g.setIndex(idx);
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:new T.Color(1,1,1)}},
  vertexShader:LOGV+`\nattribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:LOGF+`\nuniform vec3 c;varying float a;void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(c,a);}`}));m.frustumCulled=false;scene.add(m);return{s,m,g,pos,al,pts:[]}});
let vap=0,vClock=0;
function clearVapor(){vap=0;for(const t of trails){t.pts.length=0;t.g.setDrawRange(0,0)}}
function updVapor(dt){vClock+=dt;
 const humid=(HUMID[cfg.l]??1)*AIR[cfg.h][1]*clamp(1.15-S.p.y/2500,.5,1.1);
 /* 凝結が始まるG: ふつうの湿度で約3G、多湿で約2G、乾燥で約5G */
 const need=3.1/(humid*humid);
 const target=(S.crash>0||S.water)?0:clamp((Math.abs(S.g)-need)/1.8,0,1)*clamp((S.spd-curAC.spec.stall)/22,0,1);
 vap=lerp(vap,target,Math.min(1,dt*(target>vap?9:5)));if(!Number.isFinite(vap))vap=0;
 for(const t of trails){const tip=V(t.s*Math.abs(curAC.tip[0]),curAC.tip[1],curAC.tip[2]).applyQuaternion(S.q).add(S.p);
  t.pts.unshift({p:tip,t:vClock,a:S.crash>0?0:vap});
  while(t.pts.length>VN||(t.pts.length&&vClock-t.pts[t.pts.length-1].t>VLIFE))t.pts.pop();
  const n=t.pts.length;
  for(let i=0;i<n;i++){const o=t.pts[i],nx=t.pts[Math.min(i+1,n-1)],pv=t.pts[Math.max(i-1,0)],age=(vClock-o.t)/VLIFE;
   const side=V().subVectors(pv.p,nx.p).cross(V().subVectors(cam.position,o.p));
   if(side.lengthSq()<1e-6)side.set(0,1,0);else side.normalize();
   side.multiplyScalar(.04+age*.24);
   t.pos.set([o.p.x+side.x,o.p.y+side.y,o.p.z+side.z,o.p.x-side.x,o.p.y-side.y,o.p.z-side.z],i*6);
   const aa=Number.isFinite(o.a)?clamp(o.a,0,1):0;
   t.al[i*2]=t.al[i*2+1]=aa*.8*Math.pow(Math.max(0,1-age),1.4)*(.85+.15*Math.sin(o.t*47))}
  t.g.attributes.position.needsUpdate=t.g.attributes.al.needsUpdate=true;t.g.setDrawRange(0,Math.max(0,n-1)*6);
  const l=LOC[cfg.l].night?.55:1;t.m.material.uniforms.c.value.setRGB(l,l*(cfg.l==='sunset'?.86:1),l*(cfg.l==='sunset'?.76:1))}}

/* ===== auto demo ===== */
const demo={on:false,canyon:false,i:0,step:null,a:0,t:0,dir:-1,alt:150,lap:0,cine:0,script:null};
const SEQ=[['宙返り（ループ）','loop'],['エルロン・ロール','roll'],['インメルマン・ターン','imm'],['射撃パス','gun'],['スプリットS','splits'],['バレル・ロール','barrel'],['ナイフエッジ旋回','knife'],['超低空飛行','low']];
/* steer toward a direction with bank-to-turn */
function steer(dir,alt){const f=fwd(),u=up(),r=right();const hd=Math.atan2(f.x,-f.z),want=Math.atan2(dir.x,-dir.z);let e=want-hd;e=Math.atan2(Math.sin(e),Math.cos(e));
 const bank=Math.atan2(-r.y,u.y),wb=clamp(e*1.4,-1,1),pitch=Math.asin(clamp(f.y,-1,1)),wp=clamp((alt-S.p.y)*.006,-.3,.35);
 let be=wb-bank;be=Math.atan2(Math.sin(be),Math.cos(be));
 return{p:clamp((wp-pitch)*2.2*Math.max(u.y,0)+Math.abs(Math.sin(bank))*.3*(u.y>0),-1,1),r:clamp(be*1.6,-1,1),y:0,thr:.85}}
function ahead(){const f=fwd();let m=0;for(let t=1;t<=4;t++){const p=S.p.clone().addScaledVector(f,t*S.spd*1.1);m=Math.max(m,hFn(p.x,p.z))}return m}
/* ===== 崖の隙間デモ =====
   飛行場所で「崖の隙間」を選んだ時だけ、高い崖の隙間（峡谷）を
   駆け抜けるシーンを連続で流す。峡谷の端まで来たら反対向きの
   シーンに切り替わり、途切れず続く。それ以外の場所では、選んだ
   場所・モードのまま通常の自動デモ（曲技飛行など）になる。 */
const DEMO_ALTS=[150,188,126,208];
function demoTargetSpd(){return clamp(curAC.spec.stall*2.1,58,78)}
function canyonHeading(z,dir){const d=(canyonCenterX(z+12)-canyonCenterX(z-12))/24;
 return Math.atan2(dir*d,-dir)}
function demoSpawn(dir,alt){
 demo.dir=dir<0?-1:1;demo.lap++;
 demo.alt=alt||DEMO_ALTS[(demo.lap-1)%DEMO_ALTS.length];
 const z=demo.dir<0?2550:-2550;
 S.p.set(canyonCenterX(z),demo.alt,z);
 setHeadingPitch(canyonHeading(z,demo.dir),0);
 S.spd=demoTargetSpd();S.thr=clamp((S.spd/curAC.spec.vmax)**2,.08,.95);
 S.eng=2;S.crank=0;S.rpm=curAC.spec.rpm*.72;S.g=1;S.vs=0;
 S.p_=S.r=S.y=0;S.crash=0;S.ammo=1000;S.water=false;S.ground=false;
 S.gear=S.gearTarget=curAC.spec.fixedGear?1:0;applyGearTo(curAC,S.gear);
 demo.step=null;demo.t=0;clearVapor();
 camI=6;cineT=5;cineI=0;demo.cine=0;
 say('自動デモ：高い崖の隙間を駆け抜けます'+(demo.lap>1?'（'+demo.lap+'シーン目）':''),3.5)}

/* ===== メーヴェ・砂漠デモ（映画風シーン） =====
   離陸前に全体をカメラが回り、離陸→宙返り→赤い王蟲と並走→
   王蟲の前を横切って逃げ、地表すれすれで追いかけられ→片手を
   上げながら王蟲の近くを旋回→王蟲の目が青くなり→滑走路へ着地。
   カメラワークも場面ごとに切り替える。 */
function clearDemoScript(){
 for(const b of desertBugs){
  b.eyeForce=null;b.speedMul=1;b.headingTarget=null;b.holdHeading=null}
 demo.script=null}
function setupMehveDesertDemo(){
 clearDemoScript();
 raceGroup.visible=false;
 enemies.forEach(e=>{e.group.visible=false});
 reset();
 raceGroup.visible=false;
 enemies.forEach(e=>{e.group.visible=false});
 /* 開始位置の選択にかかわらず、滑走路から物語を始める */
 S.q.identity();S.p.set(RW.x,RW.y+gearH(),RW.z+RW.len/2-70);
 S.spd=0;S.thr=0;S.eng=0;S.crank=0;S.rpm=0;S.g=1;S.vs=0;
 S.p_=S.r=S.y=0;S.crash=0;S.water=false;S.ground=true;
 S.gear=S.gearTarget=1;applyGearTo(curAC,1);clearVapor();
 for(const b of desertBugs){b.eyeForce=null;b.speedMul=1;b.headingTarget=null;b.holdHeading=null}
 const bug=desertBugs[1]||desertBugs[0];
 if(bug){bug.group.position.set(-430,0,330);placeBugOnGround(bug,true);
  bug.hd=-1.35;bug.eyeForce=1;bug.holdHeading=-1.35;
  /* 赤い目は高速なので、並走が始まるまではゆっくり進ませて
     開始位置から離れすぎないようにする */
  bug.speedMul=.35;bug.headingTarget=null}
 /* 主役以外の王蟲はデモの進路から遠ざけ、青い目でゆっくりさせる。
    進路上にいると当たり判定で衝突してデモが止まってしまうため */
 {const far=[[1400,-1600],[-1900,-1200],[1800,1100],[-1900,1700]];let fi=0;
  for(const b of desertBugs){if(b===bug)continue;
   const[x,z]=far[fi++%far.length];
   b.group.position.set(x,0,z);
   b.hd=Math.atan2(x,-z);
   b.eyeForce=0;b.speedMul=.5;b.headingTarget=null;b.holdHeading=b.hd;
   placeBugOnGround(b,true)}}
 demo.canyon=false;demo.step=null;demo.t=0;demo.i=0;
 demo.script={phase:'orbit',t:0,total:0,bug,cam:'orbit',pose:null,a:0,
  eye:1,started:false,escapeTarget:null,chaseTarget:null,circleDir:1};
 camI=6;cineT=999;demo.cine=0;
 say('自動デモ：メーヴェと砂漠の王蟲',4)}
function ensureScriptBug(sc){
 /* 王蟲モデルは遅れて読み込まれる。デモ開始時にまだ無くても、
    読み込まれた時点で主役の王蟲を割り当てる（でないと
    カメラと進路が固定の仮座標を向いてしまう） */
 if(!sc.bug&&typeof desertBugs!=='undefined'&&desertBugs.length){
  sc.bug=desertBugs[1]||desertBugs[0];
  sc.bug.eyeForce=1;
  if(['orbit','takeoff','climb','loop','transit'].includes(sc.phase)){
   sc.bug.group.position.set(-430,0,330);sc.bug.hd=-1.35;
   sc.bug.speedMul=.35;placeBugOnGround(sc.bug,true)}
  sc.bug.holdHeading=sc.bug.hd}}
function scriptedAutopilot(dt){
 const sc=demo.script;ensureScriptBug(sc);const bug=sc.bug;
 sc.t+=dt;sc.total+=dt;demo.t=sc.t;
 const bp=bug?bug.group.position:V(-430,12,330);
 const bugF=V(Math.sin(bug?bug.hd:0),0,-Math.cos(bug?bug.hd:0));
 const bugR=V(-bugF.z,0,bugF.x);
 const setPhase=(phase,msg)=>{sc.phase=phase;sc.t=0;sc.a=0;if(msg)say(msg,3.5)};
 const steerHeading=(want,alt,tspd)=>{
  let e=want-headingOf();e=Math.atan2(Math.sin(e),Math.cos(e));
  const u=up(),bank=Math.atan2(-right().y,u.y);
  const wb=clamp(e*1.65,-.85,.85);
  const pitch=Math.asin(clamp(fwd().y,-1,1));
  const wp=clamp((alt-S.p.y)*.035-S.vs*.008,-.50,.38);
  return{p:clamp((wp-pitch)*2.7+Math.abs(Math.sin(bank))*.35,-1,1),
   r:clamp((wb-bank)*3.3,-1,1),y:clamp(e*1.15,-.85,.85),
   thr:clamp(.30+(tspd-S.spd)*.03,.03,1)}};
 const steerTo=(pt,alt,tspd)=>{
  const dir=pt.clone().sub(S.p);dir.y=0;
  if(dir.lengthSq()<1)dir.copy(fwd());
  return steerHeading(Math.atan2(dir.x,-dir.z),alt,tspd)};
 const circleInput=()=>{
  const rel=S.p.clone().sub(bp);rel.y=0;
  const ang=Math.atan2(rel.z,rel.x)+sc.circleDir*.62;
  const pt=V(bp.x+Math.cos(ang)*126,0,bp.z+Math.sin(ang)*126);
  return steerTo(pt,safeAlt(bp.y+40),37)};
 const safeAlt=base=>{const f=fwd();
  return Math.max(base,hFn(S.p.x,S.p.z)+27,
   hFn(S.p.x+f.x*130,S.p.z+f.z*130)+27,
   hFn(S.p.x+f.x*260,S.p.z+f.z*260)+25)};
 sc.pose=null;
 if(sc.phase==='orbit'){
  sc.cam='orbit';
  if(sc.t>3&&S.eng===0)engineKey();
  if(sc.t>=7.6&&S.eng===2)setPhase('takeoff','離陸します');
  else if(sc.t>14)setPhase('takeoff','離陸します');
  return{p:0,r:0,y:0,thr:0}}
 if(sc.phase==='takeoff'){
  sc.cam=sc.t<3.2?'riderSide':sc.t<5.5?'runwaySide':'chaseLow';
  if(!S.ground){setPhase('climb');return{p:.45,r:0,y:0,thr:1}}
  const dx=RW.x-S.p.x;
  return{p:S.spd>rotateSpd()*.98?.72:0,r:clamp(dx*.02,-.5,.5),
   y:clamp(dx*.03,-.6,.6),thr:clamp(.38+sc.t*.16,0,1)}}
 if(sc.phase==='climb'){
  sc.cam=sc.t<4?'riderRear':sc.t<7.5?'riderFront':'frontSide';
  if((S.p.y>155&&sc.t>5)||sc.t>16)setPhase('loop','宙返り');
  return steerTo(V(40,0,S.p.z-620),192,68)}
 if(sc.phase==='loop'){
  sc.cam=sc.t<4.2?'riderSide':sc.t<7?'riderFront':'side';
  sc.a+=Math.max(0,S.p_)*curAC.spec.pitch*clamp((S.spd-8)/40,0,1)*dt;
  if(sc.a>6.2||sc.t>13)setPhase('transit','赤い王蟲のもとへ');
  return{p:1,r:0,y:0,thr:1}}
 if(sc.phase==='transit'){
  sc.cam=sc.t<5?'wing':sc.t<10?'riderFront':sc.t<15?'riderSide':'chase';
  const pt=bp.clone().addScaledVector(bugR,54).addScaledVector(bugF,-118);
  if(S.p.distanceTo(V(pt.x,bp.y+40,pt.z))<135||S.p.distanceTo(bp)<215||sc.t>42)
   setPhase('parallel','王蟲と並走');
  return steerTo(pt,Math.max(bp.y+26,hFn(S.p.x,S.p.z)+17,hFn(S.p.x+fwd().x*160,S.p.z+fwd().z*160)+16),58)}
 if(sc.phase==='parallel'){
  sc.cam=sc.t<4.5?'parallelClose':sc.t<8?'riderSide':'bugSide';
  sc.pose='balance';
  if(bug){bug.eyeForce=1;bug.speedMul=1;bug.headingTarget=null}
  const pt=bp.clone().addScaledVector(bugR,58).addScaledVector(bugF,105);
  if(S.p.distanceTo(bp)<180)sc.a+=dt;
  if(sc.a>6.5||sc.t>20)setPhase('escape','王蟲の前を横切って逃げる');
  return steerTo(pt,Math.max(bp.y+14,hFn(S.p.x,S.p.z)+12,hFn(S.p.x+fwd().x*120,S.p.z+fwd().z*120)+13),34)}
 if(sc.phase==='escape'){
  /* 参考カット再現：王蟲の顔（赤い目と口）の正面を、メーヴェが
     低空で横切る。高度は口の高さあたり（背中の上ではない）。
     カメラは低い正面に置き、巨大な赤い目を背景いっぱいにする */
  sc.cam='escapeFront';sc.pose='balance';
  if(bug){bug.eyeForce=1;bug.speedMul=.55;bug.headingTarget=null;
   if(bug.holdHeading===null||bug.holdHeading===undefined)bug.holdHeading=bug.hd}
  const rel=S.p.clone().sub(bp);
  const lat=rel.dot(bugR),fwdD=rel.dot(bugF);
  /* 顔の正面（顔面から約35m手前）を右から左へ横切る進路 */
  const pt=bp.clone().addScaledVector(bugF,84).addScaledVector(bugR,-195);
  const f1=fwd();
  const alt=Math.max(bp.y+10,hFn(S.p.x,S.p.z)+9.5,
   hFn(S.p.x+f1.x*80,S.p.z+f1.z*80)+9);
  if(sc.t>12||(sc.t>3&&lat<-98&&fwdD>38)){
   /* 横切り終えたら、王蟲の進む向きへ低空で逃げ、追いかけさせる */
   const away=bugF.clone();
   sc.chaseTarget=S.p.clone().addScaledVector(away,900)
    .addScaledVector(bugR,-160);
   setPhase('chase','赤い王蟲に追いかけられる')}
  const c=steerTo(pt,alt,40);
  c.p=clamp((alt-S.p.y)*.055-S.vs*.015,-.9,.55);return c}
 if(sc.phase==='chase'){
  /* 追いかけられる場面：メーヴェは王蟲の前を低空で逃げ続け、
     赤い王蟲が真後ろ近くまで迫って追いかける。カメラは機体の
     前方横・低めから後ろを向き、逃げるメーヴェと、その後ろに
     迫る赤い目と顔を同じ画面に大きく入れる */
  sc.cam=sc.t<8.6?'rearBug':'riderSide';sc.pose='balance';
  if(bug){bug.eyeForce=1;
   /* 間合いを保つ：遠ければ速く、近づいたら緩める（ぶつからない） */
   const chaseDist=Math.hypot(S.p.x-bp.x,S.p.z-bp.z);
   bug.speedMul=chaseDist>122?3.0:chaseDist>96?2.3:
    chaseDist>80?1.8:1.3;
   bug.headingTarget=Math.atan2(S.p.x-bp.x,-(S.p.z-bp.z))}
  const f2=fwd();
  const alt=Math.max(bp.y+17,hFn(S.p.x,S.p.z)+16,
   hFn(S.p.x+f2.x*80,S.p.z+f2.z*80)+15,
   hFn(S.p.x+f2.x*170,S.p.z+f2.z*170)+14,
   hFn(S.p.x+f2.x*260,S.p.z+f2.z*260)+13);
  if(sc.t>10.5){
   if(bug){bug.speedMul=1;bug.headingTarget=null}
   const rel=S.p.clone().sub(bp);
   sc.circleDir=(rel.x*fwd().z-rel.z*fwd().x)>=0?1:-1;
   setPhase('circle','片手を上げて王蟲の近くを旋回')}
  return steerTo(sc.chaseTarget,alt,33)}
 if(sc.phase==='circle'){
  sc.cam=sc.t<5?'riderWave':sc.t<7.6?'bugOrbit':sc.t<11.5?'riderWave':'riderFront';
  sc.pose='wave';
  if(bug){bug.eyeForce=1;
   if(S.p.distanceTo(bp)>205){bug.speedMul=1.5;
    bug.headingTarget=Math.atan2(S.p.x-bp.x,-(S.p.z-bp.z))}
   else{bug.speedMul=1;bug.headingTarget=null}}
  if(S.p.distanceTo(bp)<215)sc.a+=dt;
  if(sc.a>13||sc.t>32)setPhase('calm','王蟲の目が青くなっていく');
  return S.p.distanceTo(bp)>215?
   steerTo(bp.clone().addScaledVector(bugR,110),safeAlt(bp.y+42),48):
   circleInput()}
 if(sc.phase==='calm'){
  sc.cam=sc.t<4.5?'riderWave':sc.t<6.8?'riderFront':'bugSide';sc.pose='wave';
  sc.eye=clamp(1-sc.t/7,0,1);
  if(bug){bug.eyeForce=sc.eye;bug.speedMul=1;bug.headingTarget=null}
  if(sc.t>8.5)setPhase('return','滑走路へ戻ります');
  return S.p.distanceTo(bp)>240?
   steerTo(bp.clone().addScaledVector(bugR,110),safeAlt(bp.y+42),46):
   circleInput()}
 if(sc.phase==='return'){
  sc.cam=sc.t<5?'riderSide':sc.t<9?'wing':sc.a?'riderFront':'chase';
  if(!sc.a){
   const pt=V(RW.x,0,RW.z+1350);
   if(Math.hypot(S.p.x-pt.x,S.p.z-pt.z)<330||sc.t>46){sc.a=1;sc.t=0}
   return steerTo(pt,158,60)}
  const pt=V(RW.x,0,RW.z+820);
  if((S.p.z<RW.z+980&&Math.abs(S.p.x-RW.x)<210)||sc.t>30)
   setPhase('final','滑走路へ着地');
  return steerTo(pt,104,39)}
 if(sc.phase==='final'){
  sc.cam=sc.t<3.5?'riderSide':sc.t<6?'landingSide':'chaseLow';
  if(S.ground){setPhase('rollout','着地');return{p:0,r:0,y:0,thr:0,brake:true}}
  const dz=S.p.z-(RW.z+260);
  if(dz<-260){setPhase('return','もう一度進入します');
   return steerTo(V(RW.x,0,RW.z+1350),145,50)}
  let alt=RW.y+gearH()+clamp(Math.max(0,dz)*.17,0,150);
  if(S.p.z<RW.z+520&&Math.abs(S.p.x-RW.x)<75&&S.p.y<20)alt=0;
  const tspd=clamp(23+Math.max(0,dz)*.010,23,34);
  const want=clamp((RW.x-S.p.x)*.0035,-.55,.55);
  if(sc.t>42){setPhase('return','もう一度進入します')}
  const c=steerHeading(want,alt,tspd);c.brake=S.spd>tspd+5;return c}
 if(sc.phase==='rollout'){
  sc.cam=sc.t<4?'riderSide':'orbitSlow';
  const dx=RW.x-S.p.x;
  if((S.spd<.8&&sc.t>3.5)||sc.t>16){
   setupMehveDesertDemo();return{p:0,r:0,y:0,thr:0}}
  return{p:0,r:clamp(dx*.025,-.5,.5),y:clamp(dx*.04,-.6,.6),
   thr:0,brake:true}}
 return{p:0,r:0,y:0,thr:.7}}
/* デモの並走機：ガンシップのデモの時だけ、メーヴェが並走する。
   それ以外の機体のデモでは並走機は出ない。 */
const demoMates={};
/* 編隊アレンジ：固定並走ではなく、左右の入替・上下・前後を変えていく。
   各アレンジの先頭がメーヴェの相対位置（ガンシップ基準）。 */
const FORMATIONS=[
 [[-10.5,2.6,-2],[10.5,-2.6,2]],     /* 左右に並走 */
 [[10.5,3,-4],[-10.5,-3,4]],        /* 左右入替（メーヴェ上・ガンシップ下をくぐる） */
 [[-11,3.5,-7],[-12,-3,8]],         /* 左側に縦列エシュロン */
 [[11,-4,-8],[9,6,9]],              /* 右下前方と右上後方 */
 [[-5,8,11],[10.5,-5,-7]],          /* メーヴェ高く後方、ガンシップ低く前方 */
 [[-9.5,1.2,-1],[9.5,-1.2,1]],      /* 近くに並走 */
 [[12,4,6],[-12,-4.5,-6]],          /* 左右入替（今度は前後も逆） */
 [[-10,-5,-9],[5,8,11]],            /* メーヴェ低く前方、ガンシップ高く後方 */
];
let formIdx=0,formNext=0;
function mateTarget(i){return V(...FORMATIONS[formIdx][i===7?0:1])}
function ensureDemoMates(){
 const need=cfg.a===8?[7]:[]; /* 並走はガンシップのデモだけ（メーヴェ） */
 for(const i of need){
  if(demoMates[i])continue;
  loadAircraftFile(i).then(()=>{
   if(demoMates[i])return;
   const o=AC_BUILDERS[i]();o.group.visible=false;scene.add(o.group);
   const off=mateTarget(i);
   demoMates[i]={ac:o,phase:i*2.1,off:off.clone(),from:off.clone(),to:off.clone(),
    t:1,dur:5,arcY:0,arcZ:0,prev:off.clone(),vel:V()};
  }).catch(()=>{})}}
function nextFormation(){
 formIdx=(formIdx+1)%FORMATIONS.length;
 for(const k in demoMates){const m=demoMates[k];
  m.from.copy(m.off);m.to.copy(mateTarget(+k));m.t=0;
  m.dur=5+Math.abs(m.to.x-m.from.x)*.12;
  /* 左右を入れ替わるときは、相手・選択機にぶつからないよう
     メーヴェは上を越し、ガンシップは下をくぐって後ろへ回る */
  const cross=Math.sign(m.from.x)!==Math.sign(m.to.x)||Math.abs(m.to.x-m.from.x)>14;
  m.arcY=cross?(+k===7?6.5:-6.5):0;
  m.arcZ=cross?6:0}}
function updDemoMates(dt){
 const show=demo.on&&running&&S.crash<=0;
 if(show&&cfg.a===8&&wt>=formNext){nextFormation();formNext=wt+rnd(11,15)}
 const entries=[];
 for(const k in demoMates){const m=demoMates[k],g=m.ac.group;
  const want=show&&cfg.a===8&&+k===7;
  g.visible=want;if(!want)continue;
  if(m.t<1){m.t=Math.min(1,m.t+dt/m.dur);
   const e=m.t*m.t*(3-2*m.t),arc=Math.sin(Math.PI*m.t);
   m.off.lerpVectors(m.from,m.to,e);
   m.off.y+=arc*m.arcY;m.off.z+=arc*m.arcZ}
  const off=m.off.clone();
  off.x+=Math.sin(wt*.7+m.phase)*.6;
  off.y+=Math.sin(wt*1.3+m.phase)*.45;
  entries.push({m,g,off})}
 /* 選択機・並走機同士にぶつからないよう最小間隔を保つ */
 for(const e of entries)if(e.off.length()<9.5)e.off.setLength(9.5);
 if(entries.length===2){const d=entries[1].off.clone().sub(entries[0].off),l=d.length();
  if(l>1e-3&&l<11){d.multiplyScalar((11-l)/l*.5);
   entries[0].off.sub(d);entries[1].off.add(d)}}
 for(const{m,g,off}of entries){
  /* 相対移動の速さから、並走機自身のバンク・ピッチを付ける */
  const vel=off.clone().sub(m.prev).divideScalar(Math.max(dt,1e-3));
  m.vel.lerp(vel,Math.min(1,dt*3));m.prev.copy(off);
  g.position.copy(off.applyQuaternion(S.q)).add(S.p);
  g.quaternion.copy(S.q).multiply(new T.Quaternion().setFromEuler(new T.Euler(
   clamp(m.vel.y*.035,-.3,.3)+Math.sin(wt*.9+m.phase)*.02,0,
   clamp(-m.vel.x*.05,-.55,.55)+Math.sin(wt*1.1+m.phase)*.04)));
  if(m.ac.update)m.ac.update(dt,{eng:2,thr:.85,spd:65,ground:false,water:false,vs:0},
   {running:true,alt:120});
  if(m.ac.blades)m.ac.blades.rotation.z+=dt*40;
  if(m.ac.disc)m.ac.disc.material.opacity=.12}}
function setupDemo(adopt){
 /* デモシーンの選択は以前と同じで全部選択可能：
    機体・モード・飛行場所・開始位置の選択を書き換えない。
    崖の隙間を選んだ時だけ峡谷駆け抜けデモ、それ以外は
    選んだ場所・モードのまま通常デモ。 */
 demo.canyon=cfg.l==='cliff';
 formNext=wt+9;
 if(cfg.a===7&&cfg.l==='desert'){setupMehveDesertDemo();ensureDemoMates();return}
 clearDemoScript();
 if(demo.canyon){
  if(!L||L.kind!=='cliff')buildWorld();
  raceGroup.visible=false;
  enemies.forEach(e=>{e.group.visible=false});
  const f=fwd(),lat=Math.abs(S.p.x-canyonCenterX(S.p.z));
  if(adopt&&!S.ground&&!S.water&&S.crash<=0&&lat<80&&S.p.y>40&&S.p.y<300
     &&Math.abs(f.z)>.55&&Math.abs(S.p.z)<2450){
   demo.dir=f.z<0?-1:1;demo.alt=clamp(S.p.y,120,210);demo.lap=Math.max(1,demo.lap);
   demo.step=null;demo.t=0;camI=6;cineT=5;cineI=0;demo.cine=0;
   say('自動デモ：高い崖の隙間を駆け抜けます',3.5)}
  else demoSpawn(-1,150)}
 else{
  raceGroup.visible=cfg.mode==='race';
  enemies.forEach(e=>{e.group.visible=cfg.mode==='combat'&&e.active&&e.alive});
  if(!adopt)reset(); /* 選んだ開始位置・モードから通常デモ */
  demo.step=null;demo.t=0;camI=6;cineT=5;cineI=0;demo.cine=0;
  say('自動デモ：'+LOC[cfg.l].n+(cfg.a===8?'（メーヴェが並走します）':''),3.5)}
 ensureDemoMates()}
function autopilot(dt){
 if(demo.script)return scriptedAutopilot(dt);
 if(S.eng!==2){if(S.eng===0)engineKey();return{p:0,r:0,y:0}}
 if(S.ground){demo.step=null;demo.t=0;
  const dx=RW.x-S.p.x,h=headingOf();
  return{p:S.spd>rotateSpd()*.98?.7:0,r:clamp(dx*.02,-.5,.5),y:clamp(dx*.03,-.6,.6),thr:1}}
 if(S.water){demo.step=null;demo.t=0;return{p:S.spd>39?.45:0,r:0,y:0,thr:1}}
 const u=up(),f=fwd();demo.t+=dt;
 if(demo.canyon){
  /* 峡谷の端で反対向きのシーンへ切り替え、連続で駆け抜ける */
  if((demo.dir<0&&S.p.z<-2520)||(demo.dir>0&&S.p.z>2520)){
   demoSpawn(-demo.dir);return{p:0,r:0,y:0,thr:S.thr}}
  const dir=demo.dir,look=clamp(S.spd*3.4,240,400),tz=S.p.z+dir*look;
  const hd=Math.atan2(f.x,-f.z),want=Math.atan2(canyonCenterX(tz)-S.p.x,-dir*look);
  let e=want-hd;e=Math.atan2(Math.sin(e),Math.cos(e));
  /* 峡谷のうねりに合わせた先読み（フィードフォワード）＋進路誤差の修正 */
  let dh=canyonHeading(S.p.z+14,dir)-canyonHeading(S.p.z-14,dir);
  dh=Math.atan2(Math.sin(dh),Math.cos(dh));
  const yawRate=dh/28*dir*S.spd+clamp(e*.6,-.15,.15);
  const bank=Math.atan2(-right().y,u.y);
  const wb=Math.asin(clamp(yawRate*S.spd/8.82,-.82,.82));
  const alt=demo.alt+Math.sin(demo.t*.11)*16;
  const wp=clamp((alt-S.p.y)*.0045-S.vs*.004,-.18,.22);
  const tspd=demoTargetSpd();
  return{p:clamp((wp-Math.asin(clamp(f.y,-1,1)))*2.8+Math.abs(Math.sin(bank))*.22,-.85,.85),
   r:clamp((wb-bank)*2.4,-1,1),y:0,
   thr:clamp((tspd/curAC.spec.vmax)**2+(tspd-S.spd)*.012,.08,.95)}}
 const danger=ahead()>S.p.y-30||S.p.y<12;
 if(!demo.step){
  const home=V(-S.p.x,0,-S.p.z-200);const far=Math.hypot(S.p.x,S.p.z)>1500;
  const c=steer(far?home:V(f.x,0,f.z),Math.max(200,ahead()+100));
  if(danger)c.p=u.y>0?1:c.p,c.thr=1;
  if(demo.t>4.5&&S.p.y>150&&!far&&u.y>.9&&!danger){demo.step=SEQ[demo.i++%SEQ.length];demo.a=0;demo.t=0;demo.ph=0;say('自動デモ：'+demo.step[0],3)}
  return c}
 const k=demo.step[1],c={p:0,r:0,y:0,thr:1};
 const done=()=>{demo.step=null;demo.t=0};
 const rate=1.25*clamp((S.spd-8)/40,0,1),rr=rate*2.08;
 if(k==='loop'){c.p=1;demo.a+=S.p_*rate*dt;if(demo.a>6.2)done()}
 else if(k==='roll'){c.r=1;demo.a+=S.r*rr*dt;c.p=u.y<0?-.15:.1;if(demo.a>6.15)done()}
 else if(k==='imm'){if(!demo.ph){c.p=1;demo.a+=S.p_*rate*dt;if(demo.a>3.05){demo.ph=1;demo.a=0}}else{c.r=1;demo.a+=S.r*rr*dt;if(demo.a>2.95)done()}}
 else if(k==='splits'){if(!demo.ph&&S.p.y<320){return steer(V(f.x,0,f.z),360)}
   if(!demo.ph){demo.ph=1;demo.a=0}if(demo.ph===1){c.r=1;c.thr=.3;demo.a+=S.r*rr*dt;if(demo.a>3){demo.ph=2;demo.a=0}}else{c.p=1;c.thr=.3;demo.a+=S.p_*rate*dt;if(demo.a>2.95)done()}}
 else if(k==='barrel'){c.r=.75;c.p=.45;demo.a+=S.r*rr*dt;if(demo.a>6.1)done()}
 else if(k==='knife'){const r=right(),bank=Math.atan2(-r.y,u.y);c.r=clamp((1.35-bank)*2,-1,1);c.p=.55;c.y=clamp(-f.y*4,-1,1)*.5;if(demo.t>6)done()}
 else if(k==='gun'){let best=null,bd=1e9;for(const t of targets){if(!t.visible)continue;const d=t.position.clone().sub(S.p),l=d.length();if(l>60&&l<1400&&d.dot(f)/l>.3&&l<bd){bd=l;best=t}}
   if(!best||demo.t>18){done();return c}
   const d=best.position.clone().sub(S.p).normalize(),loc=d.clone().applyQuaternion(S.q.clone().invert());
   const c2=steer(d,best.position.y);if(loc.z<-.96){c2.p=clamp(loc.y*6,-1,1);c2.y=clamp(loc.x*7,-1,1);c2.r*=.3}if(loc.z<-.985){const w=d.clone(),want=new T.Quaternion().setFromUnitVectors(f,w).multiply(S.q);S.q.slerp(want,Math.min(1,dt*3));c2.p=c2.y=0;c2.r*=.3}c2.fire=loc.z<-.9995&&bd<700;if(bd<90)done();return c2}
 else if(k==='low'){const c2=steer(V(-S.p.x*.3+f.x*500,0,-S.p.z*.3+f.z*500),Math.max(8,ahead()+45));if(demo.t>11)done();return c2}
 if((danger&&f.y<0&&k!=='loop'&&k!=='splits')||demo.t>(k==='gun'?20:14))done();
 return c}

/* ===== camera ===== */
const CAMS=['追尾','操縦席','翼の上','正面','真横','地上','映画風','照準'];
let camI=0,look={x:0,y:0},drag=null,fixedCam=V(),fixT=0,cineI=0,cineT=0;
const smoothQ=new T.Quaternion();

/* デモ中の自由カメラ：好きなところでズーム（指二本のピンチ／
   ホイール）でき、ドラッグや指二本のひねりで360度回転できる。
   ダブルタップ／ダブルクリックで元のカメラワークに戻る。 */
const demoView={zoom:1,yaw:0,pitch:0};
function resetDemoView(){demoView.zoom=1;demoView.yaw=0;demoView.pitch=0}
function applyDemoView(pos,look){
 if(demoView.zoom===1&&!demoView.yaw&&!demoView.pitch)return pos;
 const off=pos.clone().sub(look).multiplyScalar(1/demoView.zoom);
 if(off.length()<2.6)off.setLength(2.6);
 off.applyAxisAngle(V(0,1,0),demoView.yaw);
 const ax=V().crossVectors(V(0,1,0),off);
 if(ax.lengthSq()>1e-6)off.applyAxisAngle(ax.normalize(),demoView.pitch);
 return look.clone().add(off)}
function scriptedCamera(){
 const sc=demo.script;if(!sc)return false;ensureScriptBug(sc);
 const bug=sc.bug,bp=bug?bug.group.position:V(720,20,-760);
 const f=fwd();f.y=0;if(f.lengthSq()<.01)f.set(0,0,-1);f.normalize();
 const r=V(-f.z,0,f.x),upW=V(0,1,0);
 const bugF=V(Math.sin(bug?bug.hd:0),0,-Math.cos(bug?bug.hd:0));
 const bugR=V(-bugF.z,0,bugF.x);
 /* 乗り手の中心（機体座標）。近接カットはここを画面いっぱいに狙う */
 const rider=V(0,.98,-.52).applyQuaternion(S.q).add(S.p);
 const head=V(0,1.28,-.60).applyQuaternion(S.q).add(S.p);
 const fA=V(0,0,-1).applyQuaternion(S.q),rA=V(1,0,0).applyQuaternion(S.q),
  uA=V(0,1,0).applyQuaternion(S.q);
 let pos,look;
 const mid=(a,b,k=.5)=>a.clone().lerp(b,k);
 switch(sc.cam){
  case 'orbit':{const a=.65+sc.t/7.6*Math.PI*2;
   /* まず全体を見せ、回りながら乗り手へ寄っていく */
   const k=clamp((sc.t-2.2)/4.6,0,1),rad=lerp(11.5,6.0,k*k*(3-2*k));
   pos=S.p.clone().add(V(Math.sin(a)*rad,lerp(3.6,2.1,k),Math.cos(a)*rad));
   look=mid(S.p.clone().add(V(0,.7,0)),rider,k);break}
  case 'orbitSlow':{const a=.65+sc.t*.45;
   pos=S.p.clone().add(V(Math.sin(a)*7.2,2.4,Math.cos(a)*7.2));
   look=rider;break}
  case 'riderSide':
   pos=rider.clone().addScaledVector(rA,7.4).addScaledVector(fA,2.0)
    .addScaledVector(uA,1.1);look=rider;break;
  case 'riderFront':
   pos=rider.clone().addScaledVector(fA,7.0).addScaledVector(rA,4.2)
    .addScaledVector(uA,.9);look=rider;break;
  case 'riderRear':
   pos=rider.clone().addScaledVector(fA,-7.6).addScaledVector(rA,-3.8)
    .addScaledVector(uA,1.5);look=rider;break;
  case 'riderWave':
   pos=head.clone().addScaledVector(rA,-4.6).addScaledVector(fA,2.3)
    .addScaledVector(uA,.55);look=head.clone().addScaledVector(rA,-.35).addScaledVector(uA,.25);break;
  case 'runwaySide':
   pos=V(RW.x+19,RW.y+3.2,S.p.z+7);look=rider;break;
  case 'chaseLow':
   pos=S.p.clone().addScaledVector(f,-13).addScaledVector(r,5.5).add(V(0,2.6,0));
   look=rider.clone().addScaledVector(f,7);break;
  case 'frontSide':
   pos=S.p.clone().addScaledVector(f,11).addScaledVector(r,9).add(V(0,3,0));
   look=rider;break;
  case 'side':
   pos=S.p.clone().addScaledVector(r,16).add(V(0,2.6,0));
   look=rider.clone().addScaledVector(f,3);break;
  case 'sideClose':
   pos=rider.clone().addScaledVector(r,8.6).add(V(0,1.5,0));
   look=rider;break;
  case 'lowSide':
   pos=S.p.clone().addScaledVector(r,17).add(V(0,-Math.max(0,S.p.y-hFn(S.p.x,S.p.z)-7),0));
   look=rider.clone().addScaledVector(f,5);break;
  case 'wing':
   /* 翼の上から乗り手を大きく見る */
   pos=V(5.2,2.3,2.9).applyQuaternion(S.q).add(S.p);
   look=rider;break;
  case 'parallelClose':{
   /* 王蟲の目のすぐ横を並走：乗り手を大きく、赤い目を背景に入れる。
      カメラは王蟲と反対側の近くに置く。 */
   const side=S.p.clone().sub(bp);side.y=0;
   if(side.lengthSq()<100)side.copy(r);side.normalize();
   const bHead=bp.clone().addScaledVector(bugF,40).add(V(0,21,0));
   pos=rider.clone().addScaledVector(side,13.5).addScaledVector(f,4.5).add(V(0,1.8,0));
   look=mid(rider,bHead,.22);break}
  case 'bugSide':{
   const axis=S.p.clone().sub(bp);axis.y=0;
   const dist=Math.max(60,axis.length());axis.normalize();
   const perp=V(-axis.z,0,axis.x);
   const centre=mid(S.p,bp.clone().add(V(0,18,0)),.42);
   pos=centre.clone().addScaledVector(perp,clamp(dist*.74,104,290))
    .add(V(0,clamp(dist*.22,26,82),0));
   look=centre;break}
  case 'bugOrbit':{
   const axis=S.p.clone().sub(bp);axis.y=0;
   const dist=Math.max(60,axis.length());axis.normalize();
   const perp=V(-axis.z,0,axis.x);
   const centre=mid(S.p,bp.clone().add(V(0,18,0)),.42);
   pos=centre.clone().addScaledVector(perp,clamp(dist*.72,100,300))
    .add(V(0,clamp(dist*.23,26,86),0));
   look=centre;break}
  case 'escapeFront':{
   /* 参考カット：低い正面から。巨大な赤い目と口が背景いっぱいに
      なり、その顔の前を低空で横切るメーヴェが見える構図。
      カメラは王蟲の正面やや横・地表近くに置いて顔を狙い、
      メーヴェが画面を横切る */
   const bHead=bp.clone().addScaledVector(bugF,44).add(V(0,15,0));
   pos=bp.clone().addScaledVector(bugF,122).addScaledVector(bugR,14);
   pos.y=Math.max(hFn(pos.x,pos.z)+8,bp.y+11);
   look=mid(bHead,S.p,.45);break}
  case 'rearBug':{
   /* 機体の前方横・低めから後ろを向き、逃げる機体を大きく、
      追ってくる赤い王蟲の顔と赤い目をその後ろに大きく入れる */
   const bHead=bp.clone().addScaledVector(bugF,42).add(V(0,16,0));
   pos=S.p.clone().addScaledVector(f,38).addScaledVector(r,14)
    .add(V(0,11,0));
   pos.y=Math.max(pos.y,hFn(pos.x,pos.z)+7);
   look=mid(S.p,bHead,.38);break}
  case 'landingSide':
   pos=S.p.clone().addScaledVector(r,17).addScaledVector(f,5).add(V(0,2.2,0));
   look=rider;break;
  case 'chase':default:
   pos=S.p.clone().addScaledVector(f,-17).addScaledVector(r,3.5).add(V(0,5.5,0));
   look=rider.clone().addScaledVector(f,9);break}
 const CLOSE=['riderSide','riderFront','riderRear','riderWave','sideClose','wing','parallelClose'];
 if(cam.aspect<1&&CLOSE.includes(sc.cam))
  pos=rider.clone().add(pos.clone().sub(rider).multiplyScalar(1.16));
 else if(cam.aspect<1&&['chase','chaseLow','frontSide','side'].includes(sc.cam))
  pos=S.p.clone().add(pos.clone().sub(S.p).multiplyScalar(1.22));
 else if(cam.aspect<1&&['escapeFront','rearBug'].includes(sc.cam))
  pos=look.clone().add(pos.clone().sub(look).multiplyScalar(1.45));
 pos=applyDemoView(pos,look);
 pos.y=Math.max(pos.y,hFn(pos.x,pos.z)+1.6,1.0);
 cam.position.copy(pos);cam.up.set(0,1,0);cam.lookAt(look);
 /* 近接カットは望遠気味にして人形を画面いっぱいに、遠景は広く */
 cam.fov=CLOSE.includes(sc.cam)?(cam.aspect<1?47:42):
  sc.cam==='escapeFront'?(cam.aspect<1?80:46):sc.cam==='rearBug'?(cam.aspect<1?84:50):cam.aspect<1?64:55;
 pilot.visible=true;cam.updateProjectionMatrix();return true}
function camera(dt){
 if(demo.on&&demo.script&&scriptedCamera())return;
 let m=camI;
 if(m===6){cineT-=dt;if(cineT<=0){cineT=rnd(4.5,6.5);demo.cine=(demo.cine+1)%6;cineI=[0,0,3,0,2,0][demo.cine];fixT=0}m=cineI}
 smoothQ.slerp(S.q,1-Math.exp(-dt*6));
 const rot=new T.Quaternion().setFromEuler(new T.Euler(look.y,look.x,0,'YXZ'));
 pilot.visible=m!==1&&m!==7;cam.fov=m===1?78:m===5?32:(demo.on&&cam.aspect<1?72:62);
 const narrow=cam.aspect<1?1.5:1;
 const put=(off,tgt,q)=>{cam.position.copy(off).applyQuaternion(q).add(S.p);cam.up.set(0,1,0).applyQuaternion(q);cam.lookAt(tgt.clone().applyQuaternion(q).add(S.p))};
 if(m===0){const q=smoothQ;
  if(demo.on)put(V(0,5,27*narrow).applyQuaternion(rot),V(0,.2,-8),q);
  else put(V(0,3,13*narrow).applyQuaternion(rot),V(0,.8,-2),q)}
 else if(m===1){cam.position.set(...curAC.eye).applyQuaternion(S.q).add(S.p);cam.quaternion.copy(S.q).multiply(rot)}
 else if(m===7){cam.position.set(0,curAC.eye[1]-.25,curAC.muz[0].z+1.2).applyQuaternion(S.q).add(S.p);cam.quaternion.copy(S.q).multiply(rot)}
 else if(m===2){put(V(Math.abs(curAC.tip[0])*.92,1.7,1.6),V(-.5,.7,-1),S.q)}
 else if(m===3){put(V(2*narrow,1.4,-10*narrow).applyQuaternion(rot),V(0,.7,0),smoothQ)}
 else if(m===4){put(V(13*narrow,.8,0).applyQuaternion(rot),V(0,.6,0),smoothQ)}
 else{fixT-=dt;if(fixT<=0||fixedCam.distanceTo(S.p)>420){fixT=8;fixedCam.copy(S.p).addScaledVector(fwd(),140).add(V(rnd(-60,60),rnd(-10,20),rnd(-60,60)));fixedCam.y=Math.max(fixedCam.y,hFn(fixedCam.x,fixedCam.z)+6,4)}
   cam.position.copy(fixedCam);cam.up.set(0,1,0);cam.lookAt(S.p)}
 if(m!==1&&m!==7){
  /* カメラが崖の中に入らないよう、機体側へ寄せる */
  if(cam.position.y<hFn(cam.position.x,cam.position.z)+2.5){
   let placed=false;
   for(const k of[.72,.52,.36,.24,.15]){
    const c=S.p.clone().addScaledVector(cam.position.clone().sub(S.p),k);
    if(c.y>hFn(c.x,c.z)+2.5&&c.y>1.2){cam.position.copy(c);placed=true;break}}
   if(!placed)cam.position.copy(S.p).add(V(0,2.2,0)).addScaledVector(fwd(),-4)}
  const h=hFn(cam.position.x,cam.position.z);cam.position.y=Math.max(cam.position.y,h+1.2,1)}
 if(demo.on&&m!==1&&m!==7&&(demoView.zoom!==1||demoView.yaw||demoView.pitch)){
  cam.position.copy(applyDemoView(cam.position.clone(),S.p.clone()));
  const h2=hFn(cam.position.x,cam.position.z);
  cam.position.y=Math.max(cam.position.y,h2+1.2,1);
  cam.up.set(0,1,0);cam.lookAt(S.p)}
 cam.updateProjectionMatrix();
}

/* ===== instrument panel ===== */
const pc=$('panel'),px=pc.getContext('2d');let showPanel=true,pw=0,ph=0;
function gauge(x,y,r,label,val,min,max,unit,red){
 px.save();px.translate(x,y);
 const gr=px.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,'#f6dc99');gr.addColorStop(1,'#6e5322');px.fillStyle=gr;px.beginPath();px.arc(0,0,r,0,7);px.fill();
 px.fillStyle='#14110d';px.beginPath();px.arc(0,0,r*.89,0,7);px.fill();
 const A=v=>Math.PI*.75+clamp((v-min)/(max-min),0,1)*Math.PI*1.5;
 if(red!==undefined){px.strokeStyle='#d33';px.lineWidth=r*.09;px.beginPath();px.arc(0,0,r*.8,A(red),A(max));px.stroke()}
 px.strokeStyle='#efe6cc';px.fillStyle='#efe6cc';px.textAlign='center';px.textBaseline='middle';px.font=`${r*.18}px serif`;
 for(let i=0;i<=20;i++){const a=A(min+(max-min)*i/20),c=Math.cos(a),s=Math.sin(a),big=i%4===0;px.lineWidth=big?1.6:.7;px.beginPath();px.moveTo(c*r*(big?.7:.77),s*r*(big?.7:.77));px.lineTo(c*r*.85,s*r*.85);px.stroke();if(big)px.fillText(Math.round(min+(max-min)*i/20),c*r*.54,s*r*.54)}
 px.fillText(label,0,r*.4);px.font=`${r*.15}px serif`;px.fillText(unit,0,r*.62);
 /* bezel screws + glass highlight */
 px.fillStyle='#e8cf8f';for(let i=0;i<4;i++){const a=i*Math.PI/2+.78;px.beginPath();px.arc(Math.cos(a)*r*.945,Math.sin(a)*r*.945,r*.032,0,7);px.fill()}
 px.save();px.beginPath();px.arc(0,0,r*.89,0,7);px.clip();
 const hg=px.createLinearGradient(-r,-r,r*.4,r*.4);hg.addColorStop(0,'rgba(255,255,255,.20)');hg.addColorStop(.45,'rgba(255,255,255,.03)');hg.addColorStop(1,'rgba(255,255,255,0)');
 px.fillStyle=hg;px.fillRect(-r,-r,r*2,r*2);px.restore();
 needle(A(val),r*.76,'#ffb347');px.restore();
}
function needle(a,l,c){px.save();px.rotate(a);px.fillStyle=c;px.beginPath();px.moveTo(l,0);px.lineTo(0,3);px.lineTo(-l*.18,0);px.lineTo(0,-3);px.fill();px.restore();px.fillStyle='#c9a86a';px.beginPath();px.arc(0,0,4,0,7);px.fill()}
function horizon(x,y,r){const f=fwd(),u=up(),ri=right(),bank=Math.atan2(ri.y,u.y),pitch=Math.asin(clamp(f.y,-1,1));
 px.save();px.translate(x,y);px.fillStyle='#b8924c';px.beginPath();px.arc(0,0,r,0,7);px.fill();px.beginPath();px.arc(0,0,r*.89,0,7);px.clip();
 px.rotate(bank);const o=pitch*r*1.3;px.fillStyle='#4a86b8';px.fillRect(-r*3,-r*4+o,r*6,r*4);px.fillStyle='#6b4a28';px.fillRect(-r*3,o,r*6,r*4);
 px.strokeStyle='#fff';px.lineWidth=1.5;for(let d=-60;d<=60;d+=15){const yy=o-d*Math.PI/180*r*1.3,w=d?r*.2:r*.9;px.beginPath();px.moveTo(-w,yy);px.lineTo(w,yy);px.stroke()}
 px.rotate(-bank);px.strokeStyle='#ffd23c';px.lineWidth=3;px.beginPath();px.moveTo(-r*.55,0);px.lineTo(-r*.2,0);px.lineTo(0,r*.14);px.lineTo(r*.2,0);px.lineTo(r*.55,0);px.stroke();px.restore()}
function compass(x,y,r){const f=fwd(),hd=Math.atan2(f.x,-f.z);px.save();px.translate(x,y);px.fillStyle='#b8924c';px.beginPath();px.arc(0,0,r,0,7);px.fill();px.fillStyle='#14110d';px.beginPath();px.arc(0,0,r*.89,0,7);px.fill();
 px.rotate(-hd);px.fillStyle='#efe6cc';px.textAlign='center';px.textBaseline='middle';px.font=`${r*.28}px serif`;['北','東','南','西'].forEach((s,i)=>{px.fillText(s,0,-r*.62);for(let j=1;j<6;j++){px.rotate(Math.PI/12);px.fillRect(-1,-r*.82,2,r*.12)}px.rotate(Math.PI/12)});px.restore();
 px.save();px.translate(x,y);px.fillStyle='#ffb347';px.beginPath();px.moveTo(0,-r*.4);px.lineTo(6,r*.2);px.lineTo(-6,r*.2);px.fill();px.restore()}
function drawPanel(){
 const cock=camI===1||camI===7||(camI===6&&cineI===1);
 px.clearRect(0,0,pw,ph);
 if(!showPanel||!running)return;
 const tall=innerWidth<innerHeight;
 const g=px.createLinearGradient(0,0,0,ph);g.addColorStop(0,'#7b4a25');g.addColorStop(1,'#35190a');
 px.globalAlpha=cock?1:.86;px.fillStyle=g;px.beginPath();px.moveTo(0,ph);px.lineTo(0,ph*.3);px.quadraticCurveTo(pw/2,-ph*.16,pw,ph*.3);px.lineTo(pw,ph);px.fill();px.strokeStyle='#c9a86a';px.lineWidth=3;px.stroke();px.globalAlpha=1;
 const SP=curAC.spec;
 const G=[r=>x=>y=>gauge(x,y,r,'速度',S.spd*3.6,0,SP.spdMax,'km/h',SP.spdRed),r=>x=>y=>horizon(x,y,r),r=>x=>y=>gauge(x,y,r,'高度',S.p.y,0,1500,'m'),
  r=>x=>y=>gauge(x,y,r,'回転数',S.rpm/100,0,Math.ceil(SP.rpm/100),'×100rpm',SP.rpm/100*.94),r=>x=>y=>compass(x,y,r),r=>x=>y=>gauge(x,y,r,'昇降',S.vs,-40,40,'m/s'),
  r=>x=>y=>gauge(x,y,r,SP.temp,S.temp,0,SP.tempMax,'℃',SP.tempMax*.86),r=>x=>y=>gauge(x,y,r,'荷重',S.g,-3,7,'G',5),
  r=>x=>y=>gauge(x,y,r,SP.boost,SP.boost==='出力'?S.thr*100:20+S.thr*105,0,SP.boost==='出力'?100:140,SP.boost==='出力'?'%':'mmHg',SP.boost==='出力'?undefined:125),
  r=>x=>y=>gauge(x,y,r,'油圧',S.rpm/(SP.rpm/6)*(.95+.05*Math.min(1,S.g+1)),0,8,'kg/cm²')];
 /* name plate */
 px.fillStyle='rgba(20,14,8,.85)';px.fillRect(pw/2-86,ph*.085,172,20);
 px.strokeStyle='#c9a86a';px.lineWidth=1;px.strokeRect(pw/2-86,ph*.085,172,20);
 px.fillStyle='#f0dcb0';px.textAlign='center';px.textBaseline='middle';px.font='12px serif';
 px.fillText(curAC.name+'　'+(cfg.mode==='race'?'エアレース':cfg.mode==='combat'?'戦闘モード':'自由飛行'),pw/2,ph*.085+10);
 if(cfg.a>0){const gy=ph*.085+10,gx=pw/2+122;
  px.fillStyle='#f0dcb0';px.font='11px serif';px.textAlign='left';px.fillText('脚',gx-16,gy);
  for(let i=0;i<3;i++){px.beginPath();px.arc(gx+i*17,gy,6,0,7);
   px.fillStyle=curAC.spec.fixedGear||S.gear>.92?'#39d353':S.gear<.08?'#5a2018':'#f0b400';px.fill();
   px.strokeStyle='#c9a86a';px.lineWidth=1;px.stroke()}}
 const cols=5,cw=pw/cols,rh=ph*.76/2,r=Math.min(cw*.47,rh*.49);
 G.forEach((f,i)=>f(r)(cw*(i%cols+.5))(ph*.23+rh*(Math.floor(i/cols)+.5)));
}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 const touch=isTouch&&running,tall=w<h;
 pw=Math.min(w,tall?w:touch?Math.max(260,w-360):620);ph=Math.min(pw*(tall?.34:.4),h*(tall?.24:.3));const d=Math.min(devicePixelRatio||1,2);pc.width=pw*d;pc.height=ph*d;pc.style.width=pw+'px';pc.style.height=ph+'px';px.setTransform(d,0,0,d,0,0);
 const b='calc('+((tall&&showPanel?ph+8:10))+'px + env(safe-area-inset-bottom))';$('lpad').style.bottom=b;$('rpad').style.bottom=b}

/* ===== sound ===== */
let ac,eng,eng2,eg,wind,wg,master,nbuf,sndOn=true,jetOsc,jetOsc2,jetGain,jetNoise,jetBp,jetNg,whistleOsc,whistleOsc2,whistleGain,whistleLfoGain;
function initAudio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();master=ac.createGain();master.gain.value=.5;master.connect(ac.destination);
 nbuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;eg=ac.createGain();eg.gain.value=0;lp.connect(eg);eg.connect(master);
 eng=ac.createOscillator();eng.type='sawtooth';eng2=ac.createOscillator();eng2.type='square';eng.connect(lp);eng2.connect(lp);eng.start();eng2.start();
 wind=ac.createBufferSource();wind.buffer=nbuf;wind.loop=true;const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;wg=ac.createGain();wg.gain.value=0;wind.connect(bp);bp.connect(wg);wg.connect(master);wind.start();
 /* jet turbine: whine + exhaust noise (white glider) */
 jetGain=ac.createGain();jetGain.gain.value=0;jetGain.connect(master);
 jetOsc=ac.createOscillator();jetOsc.type='sine';jetOsc.frequency.value=600;jetOsc.connect(jetGain);jetOsc.start();
 jetOsc2=ac.createOscillator();jetOsc2.type='triangle';jetOsc2.frequency.value=900;jetOsc2.connect(jetGain);jetOsc2.start();
 jetNoise=ac.createBufferSource();jetNoise.buffer=nbuf;jetNoise.loop=true;
 jetBp=ac.createBiquadFilter();jetBp.type='bandpass';jetBp.frequency.value=900;jetBp.Q.value=.7;
 jetNg=ac.createGain();jetNg.gain.value=0;jetNoise.connect(jetBp);jetBp.connect(jetNg);jetNg.connect(master);jetNoise.start();
 /* 小さな筒（笛）の音：風の渦による「フォンフォン」「ヒュー」という
    優しいうなり音。片手を上げている間だけ鳴る。
    基本の音程は一定に保ち、音量がゆっくり膨らんでは引く
    （フォンフォン）＋息のような風の音（ヒュー）を重ねる。 */
 whistleGain=ac.createGain();whistleGain.gain.value=0;whistleGain.connect(master);
 whistleOsc=ac.createOscillator();whistleOsc.type='sine';whistleOsc.frequency.value=1174.66;
 const whistleLp=ac.createBiquadFilter();whistleLp.type='lowpass';whistleLp.frequency.value=3200;
 whistleOsc.connect(whistleLp);whistleLp.connect(whistleGain);whistleOsc.start();
 whistleOsc2=ac.createOscillator();whistleOsc2.type='sine';whistleOsc2.frequency.value=2349.32;
 const whistleHarm=ac.createGain();whistleHarm.gain.value=.18;
 whistleOsc2.connect(whistleHarm);whistleHarm.connect(whistleGain);whistleOsc2.start();
 /* フォンフォン：約2.2秒周期で音量がゆっくりうねる */
 const whistleLfo=ac.createOscillator();whistleLfo.type='sine';whistleLfo.frequency.value=.45;
 whistleLfoGain=ac.createGain();whistleLfoGain.gain.value=0;
 whistleLfo.connect(whistleLfoGain);whistleLfoGain.connect(whistleGain.gain);whistleLfo.start();
 /* ヒュー：音程がわずかに上下し、風の息の音が重なる */
 const whistleDrift=ac.createOscillator();whistleDrift.type='sine';whistleDrift.frequency.value=.13;
 const whistleDriftGain=ac.createGain();whistleDriftGain.gain.value=16;
 whistleDrift.connect(whistleDriftGain);whistleDriftGain.connect(whistleOsc.frequency);
 const whistleDriftGain2=ac.createGain();whistleDriftGain2.gain.value=32;
 whistleDrift.connect(whistleDriftGain2);whistleDriftGain2.connect(whistleOsc2.frequency);
 whistleDrift.start();
 const whistleNoise=ac.createBufferSource();whistleNoise.buffer=nbuf;whistleNoise.loop=true;
 const whistleBp=ac.createBiquadFilter();whistleBp.type='bandpass';
 whistleBp.frequency.value=1750;whistleBp.Q.value=7;
 const whistleNoiseGain=ac.createGain();whistleNoiseGain.gain.value=.45;
 whistleNoise.connect(whistleBp);whistleBp.connect(whistleNoiseGain);
 whistleNoiseGain.connect(whistleGain);whistleNoise.start()}
function burst(f,dur,vol){if(!ac||!sndOn||!running)return;const s=ac.createBufferSource();s.buffer=nbuf;const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=f;const g=ac.createGain();g.gain.setValueAtTime(vol,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);s.connect(l);l.connect(g);g.connect(master);s.start(0,Math.random()*.5,dur)}
function crankSnd(d){if(!ac||!sndOn)return;const t=ac.currentTime;
 if(cfg.a>=7){const o=ac.createOscillator(),g=ac.createGain(),n=ac.createBufferSource(),bp=ac.createBiquadFilter(),ng=ac.createGain();
  o.type='sine';o.frequency.setValueAtTime(280,t);o.frequency.exponentialRampToValueAtTime(2600,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+d*.7);g.gain.linearRampToValueAtTime(0,t+d);
  n.buffer=nbuf;n.loop=true;bp.type='bandpass';bp.Q.value=.8;
  bp.frequency.setValueAtTime(400,t);bp.frequency.exponentialRampToValueAtTime(2800,t+d);
  ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(.12,t+d*.8);ng.gain.linearRampToValueAtTime(0,t+d);
  o.connect(g);g.connect(master);n.connect(bp);bp.connect(ng);ng.connect(master);
  o.start(t);o.stop(t+d+.1);n.start(t);n.stop(t+d+.1);return}
 const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type='sawtooth';l.type='lowpass';l.frequency.value=1500;
 g.gain.setValueAtTime(0,t);for(let x=0;x<d;x+=.19){g.gain.linearRampToValueAtTime(.16,t+x+.04);g.gain.linearRampToValueAtTime(.04,t+x+.18);o.frequency.setValueAtTime(150+x*30,t+x);o.frequency.linearRampToValueAtTime(230+x*40,t+x+.09);o.frequency.linearRampToValueAtTime(140+x*30,t+x+.18);setTimeout(()=>burst(260,.14,.45),x*1000)}
 g.gain.linearRampToValueAtTime(0,t+d);o.connect(l);l.connect(g);g.connect(master);o.start(t);o.stop(t+d+.1)}
const shotSnd=()=>burst(2600,.09,.5),boom=v=>burst(500,.9,v);
let whistleDuck=1; /* 笛が鳴る間はエンジン音を下げる（ダッキング） */
function updAudio(){if(!ac)return;const on=sndOn&&running&&!paused&&S.crash<=0;const t=ac.currentTime;const jet=cfg.a>=7;
 const wave=cfg.a===7&&curAC&&curAC.poseState?curAC.poseState().w[3]:0;
 const whistleK=on?clamp((wave-.3)/.7,0,1):0;
 whistleDuck=1-.78*whistleK; /* 笛が全開の時はエンジン音を約22%まで下げる */
 eng.frequency.setTargetAtTime(S.rpm/60*2.2,t,.05);eng2.frequency.setTargetAtTime(S.rpm/60*3.05,t,.05);
 eg.gain.setTargetAtTime(on&&S.eng===2&&!jet?(.07+S.thr*.13)*whistleDuck:0,t,.1);
 if(jetOsc){const n=clamp(S.rpm/3000,0,1),whine=500+n*3200+S.spd*2;
  jetOsc.frequency.setTargetAtTime(whine,t,.08);jetOsc2.frequency.setTargetAtTime(whine*1.5,t,.08);
  jetGain.gain.setTargetAtTime(on&&jet&&S.eng===2?(.02+S.thr*.05)*whistleDuck:0,t,.12);
  jetBp.frequency.setTargetAtTime(600+S.thr*2600,t,.1);
  jetNg.gain.setTargetAtTime(on&&jet&&S.eng===2?(.03+S.thr*.17)*whistleDuck:0,t,.12)}
 wg.gain.setTargetAtTime(on?Math.pow(S.spd/120,2)*.5:0,t,.1);
 if(whistleGain){const wgain=whistleK*.045;
  whistleGain.gain.setTargetAtTime(wgain,t,.25);
  if(whistleLfoGain)whistleLfoGain.gain.setTargetAtTime(wgain*.3,t,.25)}}

/* ===== input & UI ===== */
const keys={},tk={},stick={x:0,y:0};let isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window||navigator.maxTouchPoints>0,running=false,paused=false,padPrev={};
function setDemo(v){demo.on=v;demo.step=null;demo.t=0;if(v)resetDemoView();$('bDemo').classList.toggle('on',v);
 if(v){setupDemo(true);showPanel=false;$('touch').style.display='none';resize()}
 else{demo.canyon=false;clearDemoScript();raceGroup.visible=cfg.mode==='race';
  enemies.forEach(e=>{e.group.visible=cfg.mode==='combat'&&e.active&&e.alive});
  showPanel=true;if(running&&isTouch)$('touch').style.display='block';resize();say('手動操縦')}}
const nextCam=()=>{camI=(camI+1)%CAMS.length;look.x=look.y=0;cineT=0;fixT=0;say('視点：'+CAMS[camI],1.5)};
const toggleSmoke=()=>{smokeOn=!smokeOn;$('bSmoke').classList.toggle('on',smokeOn)};
const togglePause=()=>{paused=!paused;$('bPause').classList.toggle('on',paused)};
const manualReset=()=>{if(demo.on&&demo.canyon)demoSpawn(demo.dir,demo.alt);else{reset();say('復帰しました',1.5)}};
addEventListener('keydown',e=>{if(!running)return;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();keys[e.code]=1;if(e.repeat)return;
 if(e.code==='KeyC')nextCam();if(e.code==='KeyM')setDemo(!demo.on);if(e.code==='KeyV')toggleSmoke();if(e.code==='KeyP')togglePause();if(e.code==='KeyR')manualReset();if(e.code==='KeyI')engineKey();if(e.code==='KeyG')gearKey();if(e.code==='Escape')openMenu()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const gl=$('gl');const pointers=new Map();let pinch=null;
gl.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 try{gl.setPointerCapture(e.pointerId)}catch(_){}
 if(pointers.size===2){const[a,b]=[...pointers.values()];
  pinch={d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x)};drag=null}
 else drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
gl.addEventListener('pointermove',e=>{
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2&&pinch){
  const[a,b]=[...pointers.values()];
  const d=Math.hypot(a.x-b.x,a.y-b.y),ang=Math.atan2(b.y-a.y,b.x-a.x);
  if(demo.on){if(pinch.d>0)demoView.zoom=clamp(demoView.zoom*d/pinch.d,.35,4);
   let da=ang-pinch.a;da=Math.atan2(Math.sin(da),Math.cos(da));
   demoView.yaw-=da}
  pinch={d,a:ang};return}
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(demo.on){demoView.yaw-=dx*.009;
  demoView.pitch=clamp(demoView.pitch+dy*.007,-1.25,1.25)}
 else{look.x-=dx*.006;look.y=clamp(look.y-dy*.005,-1.4,1.4)}
 drag.x=e.clientX;drag.y=e.clientY});
const pointerEnd=e=>{pointers.delete(e.pointerId);pinch=null;
 if(pointers.size===1){const[id,pt]=[...pointers.entries()][0];
  drag={id,x:pt.x,y:pt.y}}else drag=null};
gl.addEventListener('pointerup',pointerEnd);
gl.addEventListener('pointercancel',pointerEnd);
gl.addEventListener('wheel',e=>{if(!demo.on)return;e.preventDefault();
 demoView.zoom=clamp(demoView.zoom*Math.exp(-e.deltaY*.0012),.35,4)},
 {passive:false});
gl.addEventListener('dblclick',()=>{look.x=look.y=0;resetDemoView()});
const st=$('stick');let sid=null;
function stm(e){const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.38),y=(e.clientY-r.top-r.height/2)/(r.height*.38);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x*(.4+.6*Math.abs(x));stick.y=y*(.4+.6*Math.abs(y));$('knob').style.transform=`translate(${x*r.width*.33}px,${y*r.width*.33}px)`}
st.addEventListener('pointerdown',e=>{sid=e.pointerId;st.setPointerCapture(sid);stm(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===sid)stm(e)});
const stEnd=()=>{sid=null;stick.x=stick.y=0;$('knob').style.transform=''};st.addEventListener('pointerup',stEnd);st.addEventListener('pointercancel',stEnd);
document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);if(k==='reset')manualReset();else if(k==='smoke')toggleSmoke();else if(k==='eng')engineKey();else if(k==='gear')gearKey();else if(k==='assist'){assist=!assist;b.classList.toggle('on',assist);say('水平アシスト：'+(assist?'入':'切'),1.5)}else tk[k]=1});
 ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>tk[k]=0));b.addEventListener('contextmenu',e=>e.preventDefault())});
function input(){const k=c=>keys[c]?1:0;
 const i={p:k('ArrowDown')+k('KeyS')-k('ArrowUp')-k('KeyW')+stick.y,r:k('ArrowRight')+k('KeyD')-k('ArrowLeft')-k('KeyA')+stick.x,y:k('KeyE')-k('KeyQ')+(tk.yr?1:0)-(tk.yl?1:0),
  thu:k('ShiftLeft')||k('ShiftRight')||tk.thu,thd:k('KeyZ')||tk.thd,brake:k('KeyB')||tk.brake,fire:k('Space')||tk.fire};
 const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).find(g=>g);
 if(gp){const dz=v=>Math.abs(v||0)<.12?0:v,b=n=>gp.buttons[n]&&gp.buttons[n].pressed;i.r+=dz(gp.axes[0]);i.p+=dz(gp.axes[1]);i.y+=(b(5)?1:0)-(b(4)?1:0);i.fire=i.fire||b(0);i.thu=i.thu||b(7);i.thd=i.thd||b(6);look.x-=dz(gp.axes[2])*.03;look.y=clamp(look.y-dz(gp.axes[3])*.02,-1.4,1.4);
  const edge=(n,f)=>{if(b(n)&&!padPrev[n])f();padPrev[n]=b(n)};edge(3,nextCam);edge(9,togglePause);edge(2,()=>setDemo(!demo.on));edge(1,toggleSmoke);edge(8,engineKey);edge(12,gearKey)}
 i.p=clamp(i.p,-1,1);i.r=clamp(i.r,-1,1);return i}
function chips(id,list,cur,fn,color){const el=$(id);el.innerHTML='';list.forEach(([k,n,c])=>{const b=document.createElement('button');if(color){b.className='sw';b.style.background='#'+c.toString(16).padStart(6,'0');b.title=n;b.setAttribute('aria-label',n)}else b.textContent=n;if(k===cur)b.classList.add('on');b.onclick=()=>{const r=fn(k);const done=()=>{save();menuUI()};
  if(r&&r.then)r.then(done,done);else done()};el.appendChild(b)})}
function menuUI(){chips('mA',AC_META.map((a,i)=>[i,a.name]),cfg.a,k=>
  selectAircraft(k).then(ok=>{if(ok){if(k>0&&cfg.s==='water')cfg.s='runway';
   if(k===0&&cfg.s==='runway')cfg.s='water';reset();maybeStartFrame()}}));
 chips('mMode',[['free','自由飛行'],['race','エアレース'],['combat','敵機との戦闘']],cfg.mode,k=>{cfg.mode=k;reset()});
 chips('mE',[1,2,3,4,5].map(n=>[n,n+'機']),cfg.enemies,k=>{cfg.enemies=k;
  if(cfg.mode==='combat')return ensureEnemies().then(()=>reset()).catch(()=>{})});
 chips('mQ',Object.entries(QUAL).map(([k,v])=>[k,v.n]),cfg.q,k=>{cfg.q=k;buildWorld();maybeStartFrame()});
 chips('mL',Object.entries(LOC).map(([k,v])=>[k,v.n]),cfg.l,k=>{cfg.l=k;buildWorld();clearVapor();reset();maybeStartFrame()});
 chips('mS',cfg.a?[['runway','滑走路（エンジン始動から）'],['air','空中から']]:[['water','水上（エンジン始動から）'],['air','空中から']],cfg.s,k=>{cfg.s=k;reset()});
 chips('mH',Object.entries(AIR).map(([k,v])=>[k,v[0]]),cfg.h,k=>{cfg.h=k});
 chips('mC',COLORS.map((c,i)=>[i,c[0],c[1]]),cfg.c,k=>{cfg.c=k;setColor(k)},true)}
function openMenu(){running=false;for(const k in keys)keys[k]=0;$('menu').classList.remove('hide');$('top').classList.add('hide');$('touch').style.display='none';$('score').textContent=$('msg').textContent='';$('start').textContent='操縦を再開';resize()}
let pendingStart=null;
function start(d){initAudio();
 if(!aircraftReady()||!world){pendingStart=d;
  const inf=$('acInfo');if(inf&&!aircraftReady())inf.textContent=AC_META[cfg.a].name+' の機体データを読み込み中…';
  return}
 if(S.ground)say(`滑走路から離陸：Iキー／「エンジン始動」→Shiftで全開→約${Math.round(rotateSpd()*3.6)}km/hで↓`,6);
 else if(S.water)say('水上から離陸：Iキー／「エンジン始動」→Shiftで全開→約140km/hで↓',6);if(cfg.mode==='race')say('エアレース：ゲートを順番にくぐって3ラップ！',4);if(cfg.mode==='combat')say(`戦闘モード：敵機${cfg.enemies}機を撃墜せよ！`,4);
 if(cfg.l==='cliff'&&cfg.mode==='free'&&!S.ground&&!S.water&&!d)say('崖の隙間：峡谷に沿って駆け抜けよう！',5);
 running=true;paused=false;$('bPause').classList.remove('on');$('menu').classList.add('hide');$('top').classList.remove('hide');$('touch').style.display=isTouch?'block':'none';
 if(d){demo.lap=0;demo.on=true;resetDemoView();$('bDemo').classList.add('on');setupDemo(false);
  showPanel=false;$('touch').style.display='none'}
 else{if(camI===6)camI=0;demo.on=false;demo.canyon=false;clearDemoScript();$('bDemo').classList.remove('on');showPanel=true;
  raceGroup.visible=cfg.mode==='race';
  enemies.forEach(e=>{e.group.visible=cfg.mode==='combat'&&e.active&&e.alive})}
 resize()}
$('start').onclick=()=>start(false);$('demo').onclick=()=>start(true);
$('bCam').onclick=nextCam;$('bEng').onclick=engineKey;$('bGear').onclick=gearKey;$('bDemo').onclick=()=>setDemo(!demo.on);$('bSmoke').onclick=toggleSmoke;$('bPause').onclick=togglePause;$('bMenu').onclick=openMenu;
$('bPanel').onclick=()=>{showPanel=!showPanel;resize()};$('bSnd').onclick=()=>{sndOn=!sndOn;$('bSnd').textContent=sndOn?'音':'消音'};
document.querySelectorAll('#top button').forEach(b=>b.addEventListener('click',()=>b.blur()));
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!isTouch){isTouch=true;if(running){$('touch').style.display='block';resize()}}},true);
addEventListener('resize',resize);

/* ===== loop ===== */
let last=performance.now(),orbit=0;
function reticle(){const e=$('ret'),m=camI===6?cineI:camI;if(!running||demo.on||S.crash>0||![0,1,7].includes(m)){e.style.display='none';return}cam.updateMatrixWorld();const p=fwd().multiplyScalar(300).add(S.p).add(V(0,.47,0).applyQuaternion(S.q)).project(cam);if(p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1){e.style.display='none';return}e.style.display='block';e.style.left=(p.x+1)/2*innerWidth+'px';e.style.top=(1-p.y)/2*innerHeight+'px'}
function step(dt){
 if(running&&!paused){
  let inp=input();
  if(demo.on){if(Math.abs(inp.p)>.5||Math.abs(inp.r)>.5){setDemo(false)}
   else if(cfg.mode==='combat'&&!demo.canyon&&!demo.script&&S.eng===2&&!S.water){
     const alive=enemies.filter(e=>e.active&&e.alive);
     const tgt=alive.length?alive.reduce((a,e)=>e.state.p.distanceTo(S.p)<a.state.p.distanceTo(S.p)?e:a):null;
     if(tgt){const d=tgt.state.p.clone().sub(S.p),l=d.length();
     inp=steer(d,tgt.state.p.y);inp.thr=.92;const loc=d.clone().normalize().applyQuaternion(S.q.clone().invert());
     if(loc.z<-.96){inp.p=clamp(loc.y*6,-1,1);inp.y=clamp(loc.x*7,-1,1);inp.r*=.3}
     inp.fire=loc.z<-.995&&l<750;demo.t+=dt}else inp=autopilot(dt)}
   else{inp=autopilot(dt)}}
  physics(dt,inp);if(S.crash<=0){smoke(dt);mehveDust(dt);updSonic(dt)}updVapor(dt);updBullets(dt);updParts(dt);updRace(dt);updCombat(dt);wt+=dt;msgT-=dt;if(msgT<=0)$('msg').textContent='';
  blades.rotation.z+=dt*(S.eng===2?8+S.rpm*.04:S.rpm*.03);disc.material.opacity=S.eng===2?.04+S.thr*.12:0;
  ail.forEach((a,i)=>a.rotation.x=(i?-1:1)*S.r*.38);elev.forEach(e=>e.rotation.x=-S.p_*.42);rudder.rotation.y=S.y*.42;if(curAC.rudders)curAC.rudders.forEach(r=>r.rotation.y=S.y*.42);
  for(const t of targets)t.position.y+=Math.sin(wt*1.3+t.position.x)*dt*.7;
 }
 if(curAC&&curAC.update)curAC.update(running&&paused?0:dt,S,
  {running,alt:S.p.y-Math.max(hFn(S.p.x,S.p.z),0),pose:demo.on&&demo.script?demo.script.pose:null});
 plane.position.copy(S.p);plane.quaternion.copy(S.q);plane.visible=!(S.crash>0);
 updDemoMates(dt);updDesertBugs(running&&paused?0:dt);if(S.water&&S.spd<15){plane.position.y+=Math.sin(wt*1.8)*.035;plane.rotateZ(Math.sin(wt*1.3)*.012)}
 if(S.eng===1)plane.rotateZ(Math.sin(S.crank*40)*.006);
 if(running)camera(dt);else{orbit+=dt*.22;pilot.visible=true;const d=cam.aspect<1?19:12;cam.fov=55;cam.up.set(0,1,0);cam.position.set(Math.sin(orbit+2.4)*d,3.2,Math.cos(orbit+2.4)*d).add(S.p);cam.lookAt(S.p.x,S.p.y+.6,S.p.z);cam.updateProjectionMatrix()}
 reticle();sky.position.copy(cam.position);waterU.eye.value.copy(cam.position);waterU.time.value=wt;
 sun.position.copy(S.p).addScaledVector(sun.userData.d,40);sun.target.position.copy(S.p);
 if(running){$('bGear').textContent=cfg.a===0?'脚なし':curAC.spec.fixedGear?'固定脚':S.gearTarget?'脚を上げる':'脚を出す';$('score').innerHTML=`${curAC.name}<br>${modeHud()}得点 ${S.score}<br>弾数 ${S.ammo}<br>${S.g.toFixed(1)} G${vap>.15?'　ヴェイパー':''}<br>${['エンジン停止','セル回転中','エンジン運転'][S.eng]}${S.water?'／水上':S.ground?'／地上':''}<br>${gearHud()}${cfg.a===0&&!S.water&&S.p.y<60&&S.vs<-.5&&hFn(S.p.x,S.p.z)<0?`着水：${S.spd*3.6>190?'速すぎ':S.spd*3.6<120?'遅すぎ':'適速'} ${(S.spd*3.6).toFixed(0)}km/h 降下${(-S.vs).toFixed(1)}m/s<br>`:''}${CAMS[camI]}${demo.on?'／デモ':''}${paused?'／停止中':''}`}
}
function frame(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;step(dt);updAudio();drawPanel();renderer.render(scene,cam);requestAnimationFrame(frame)}
let frameStarted=false;
function maybeStartFrame(){if(frameStarted||!aircraftReady()||!world)return;
 frameStarted=true;last=performance.now();requestAnimationFrame(frame);
 if(pendingStart!==null){const d=pendingStart;pendingStart=null;start(d)}}
/* 起動高速化：まずメニューを表示し、選択中の機体だけを読み込む。
   世界（地形など）はメニュー表示後に構築する。 */
menuUI();resize();
selectAircraft(cfg.a||0).then(ok=>{if(!ok)return;
 const build=()=>{if(!world){buildWorld();reset()}maybeStartFrame()};
 if(window.requestIdleCallback)requestIdleCallback(build,{timeout:600});
 else setTimeout(build,30)});

function syncFullscreenButtons(){const on=!!(document.fullscreenElement||document.webkitFullscreenElement);
 for(const id of['bFull','menuFull']){const b=$(id);if(b)b.textContent=on?'全画面を終了':'全画面'}}
function toggleFullscreen(){const root=document.documentElement;
 if(document.fullscreenElement||document.webkitFullscreenElement){
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  if(exit)exit.call(document);else alert('このブラウザでは全画面を終了できません。');return}
 const req=root.requestFullscreen||root.webkitRequestFullscreen;
 if(req){const p=req.call(root);if(p&&p.catch)p.catch(()=>alert('このブラウザでは全画面にできません。'))}
 else alert('このブラウザは全画面に対応していません。')}
$('bFull').onclick=toggleFullscreen;$('menuFull').onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',syncFullscreenButtons);
document.addEventListener('webkitfullscreenchange',syncFullscreenButtons);
window.addEventListener('resize',()=>{if(typeof resize==='function')resize()});
window.__sim={cam,audio:()=>({jet:!!jetOsc,jetFreq:jetOsc?jetOsc.frequency.value:0,jetGain:jetGain?jetGain.gain.value:0,jetNoiseGain:jetNg?jetNg.gain.value:0,propGain:eg?eg.gain.value:0,whistleGain:whistleGain?whistleGain.gain.value:0,whistleFreq:whistleOsc?whistleOsc.frequency.value:0,whistleDuck:+whistleDuck.toFixed(3)}),get vap(){return vap},S,demo,step,start,cfg,buildWorld,setCam:i=>camI=i,SEQ,hf:(x,z)=>hFn(x,z),AC,AC_META,selectAircraft,ensureEnemies,enemies,race,combat,enemyState,GATES,aircraftReady,worldReady:()=>!!world,builtAircraft:()=>AC.map(a=>!!a),get curAC(){return curAC},reset,openMenu,RW,gearKey,T,rotateSpd,landSpd,onRunway,canyonCenterX,clearVapor,trails,demoMates,ensureDemoMates,demoView,resetDemoView,get parts(){return parts},sonic:()=>({on:sonic.on,k:+sonic.k.toFixed(3),visible:sonicGroup.visible,coneOpacity:+sonicConeMat.opacity.toFixed(3)}),bugHit:(x,y,z)=>!!bugCollisionAt(V(x,y,z)),setBug:(i,cyc,eyeNow)=>{const b=desertBugs[i];if(b){b.cyc=cyc;if(eyeNow!==undefined){b.eyeForce=eyeNow;b.eyeNow=eyeNow;b.eye=eyeNow>.5?0xd41d1d:0x1d4ed4}}},bugs:()=>({visible:!!(bugGroup&&bugGroup.visible),count:desertBugs.length,model:window.BUG_MODEL?window.BUG_MODEL.tris:0,list:desertBugs.map(b=>({x:+b.group.position.x.toFixed(0),z:+b.group.position.z.toFixed(0),y:+b.group.position.y.toFixed(1),sc:b.sc,hd:+b.hd.toFixed(3),cyc:+(b.uniforms?b.uniforms.uCyc.value:0).toFixed(2),eye:b.eye===0xd41d1d?'red':'blue',eyeNow:'#'+b.uniforms.uEye.value.getHexString(),eyeT:+(b.eyeNow||0).toFixed(3),spdNow:+(b.spdNow||0).toFixed(2),gy:+(b.gy||0).toFixed(1),pitch:+(b.gPitch||0).toFixed(3),roll:+(b.gRoll||0).toFixed(3),scaleZ:+b.group.scale.z.toFixed(3)}))})};
