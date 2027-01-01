'use strict';
/* 機体別データ（選択時に遅延読込）: edge540.js */
(() => {
/* --- エアレース機 共通 --- */
function buildRacer(kind){const g=new T.Group();
 const edge=kind==='edge';
 const main=MAT(edge?0xc22030:0x183a8c,{roughness:.3,metalness:.3}),white=MAT(0xf4f2ec,{roughness:.35}),
  accent=MAT(edge?0x183a8c:0xf0b400,{roughness:.3});
 const L=edge?3.15:3.3;
 bodyLoft(g,[[-L,.16,.2,.02],[-L+.35,.34,.4,.02],[-L+1.0,.4,.48,.03],[-1.2,.42,.52,.05],[0,.4,.55,.07],[1.1,.34,.48,.09],[2.1,.25,.38,.12],[L-.25,.14,.26,.16],[L,.03,.1,.2]],main);
 /* cowling cheeks + intakes */
 for(const s of[-1,1]){const ch=add(g,new T.SphereGeometry(.24,18,12),main,s*.3,-.08,-L+.55);ch.scale.set(.8,.9,1.7);
  add(g,new T.CircleGeometry(.11,18),MAT(0x101214,{roughness:.85}),s*.3,-.08,-L+.16)}
 add(g,new T.BoxGeometry(.34,.16,.5),MAT(0x101214,{roughness:.8}),0,-.42,-L+.75); /* chin intake */
 exhausts(g,-.3,-L+1.15,.38,3);
 const pr=propUnit(g,{y:.02,z:-L-.28,r:edge?1.02:1.05,blades:3,spinner:edge?0xf4f2ec:0xf0b400,bladeM:0x1c1c20,tipM:edge?0xc22030:0x183a8c});
 wingPlan(g,{span:edge?7.43:7.3,rc:1.45,tc:.82,zr:-1.55,zt:-1.28,y:-.18,t:.13,dih:.012,m:white,tipM:main});
 const ailG=controlSurf(g,1.15,3.55,-.1,-.42,.42,accent);
 /* checkered / stripe band on fuselage */
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
  add(g,new T.BoxGeometry(.16,.16,.3),i%2?white:accent,Math.cos(a)*.4,.07+Math.sin(a)*.52,.55)}
 const tail=tailUnit(g,{z:L-1.05,y:.22,span:2.5,rc:.85,tc:.45,m:main,finH:.95,finZ:L-.95,rudM:accent});
 canopy(g,{y:.55,z:-.1,len:.92,wid:.34,h:.42,frame:edge?0xc22030:0x183a8c});
 const pilot=pilotIn(g,.34,.18,edge?0xc22030:0x183a8c,0xf4f2ec);
 /* fixed gear with wheel pants */
 for(const s of[-1,1]){strut([s*.32,-.42,-1.15],[s*.78,-1.02,-1.05],.045,white,g);
  const pant=add(g,new T.SphereGeometry(.3,20,14),main,s*.82,-1.12,-1.02);pant.scale.set(.42,.95,1.9);
  add(g,new T.CylinderGeometry(.2,.2,.1,18),dark,s*.82,-1.34,-1.02).rotation.z=Math.PI/2}
 strut([0,-.02,L-.35],[0,-.34,L-.22],.028,metal,g);
 add(g,new T.CylinderGeometry(.13,.13,.08,16),dark,0,-.42,L-.2).rotation.z=Math.PI/2;
 /* wingtip fences */
 for(const s of[-1,1])add(g,new T.BoxGeometry(.03,.3,.7),accent,s*(edge?3.68:3.62),-.02,-1.05);
 const guns=gunBarrels(g,[[-.14,.1,-L+.1,.3],[.14,.1,-L+.1,.3]]);
 return regAC({name:edge?'Zivko Edge 540':'MXS-R',sub:edge?'Zivko Edge 540（エアレース機）':'MX Aircraft MXS-R（エアレース機）',
  group:g,blades:pr.blades,disc:pr.disc,ail:[ailG],elev:tail.elev,rudder:tail.rudder,pilot,muz:guns.muz,fl:guns.fl,
  tip:[edge?3.72:3.65,-.05,-.95],eye:[0,.9,-.35],exhaust:[.38,-.3,-L+1.15],tail:[0,.15,L+.05],recolor:[main],gear:{group:g,parts:[],fixed:true},
  spec:{gearH:1.54,taildragger:true,fixedGear:true,vmax:118,stall:26,thrust:22,roll:4.6,pitch:1.7,rpm:2700,spdMax:480,spdRed:426,
  temp:'油温',tempMax:120,boost:'吸気圧',info:edge?'全長6.30m／翼幅7.43m／Lycoming AEIO-540 340hp／最高速度426km/h。細い胴体・大きなキャノピー・固定脚＋ホイールパンツが特徴。滑走路から離着陸。'
  :'全長6.60m／翼幅7.30m／Lycoming AEIO-540 350hp／最高速度426km/h。カーボン製・角ばった主翼・大きなキャノピーが特徴。滑走路から離着陸。'}})}
registerAircraftBuilder(5,()=>buildRacer('edge'));
})();
