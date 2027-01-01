'use strict';
/* 機体別データ（選択時に遅延読込）: raiden.js */
(() => {
/* --- 雷電 --- */
function buildRaiden(enem){const g=new T.Group();
 const main=MAT(enem?0x3a4a5c:0x2f4a36),accent=MAT(enem?0xb03030:0x2f4a36);
 bodyLoft(g,[[-4.7,.3,.34,.02],[-4.35,.55,.6,.02],[-3.6,.72,.78,.02],[-2.5,.78,.84,.03],[-1.3,.76,.84,.05],[0,.7,.8,.07],[1.3,.6,.7,.1],[2.5,.46,.57,.14],[3.6,.32,.44,.18],[4.45,.16,.3,.23],[4.85,.03,.13,.27]],main);
 /* annular intake ring (extension shaft) */
 const ring=add(g,new T.TorusGeometry(.42,.17,14,36),main,0,.02,-4.55);
 const face=add(g,new T.CircleGeometry(.44,32),MAT(0x14161a,{roughness:.85}),0,.02,-4.5);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
  add(g,new T.BoxGeometry(.09,.22,.3),MAT(0x2e3236,{metalness:.6,roughness:.45}),Math.cos(a)*.34,.02+Math.sin(a)*.34,-4.42)}
 exhausts(g,-.5,-3.55,.72,4);
 const pr=propUnit(g,{y:.02,z:-4.95,r:1.68,blades:4,spinner:enem?0xb03030:0x2f4a36,tipM:0xe8c832});
 const WR={span:10.8,rc:2.3,tc:.95,zr:-2.35,zt:-1.68,y:-.42,t:.18,dih:.045,m:main};wingPlan(g,WR);
 const ailG=controlSurf(g,2.4,5.15,-.14,-.6,.5,main);
 const tail=tailUnit(g,{z:3.45,y:.32,span:3.9,rc:1.15,tc:.55,m:main,finH:1.3,finZ:3.6,rudM:accent});
 canopy(g,{y:.82,z:-.35,len:.92,wid:.3,h:.34,frame:enem?0x3a4a5c:0x2f4a36});
 const pilot=pilotIn(g,.6,-.05);
 antenna(g,.98,.75,1.68,4.45);
 for(const s of[-1,1]){if(enem){starWing(g,WR,s*3.8,-1.56,.55);starSide(g,s,.2,2.0,.36,[.52,.62,.13,-.11])}
  else{hinomaruWing(g,WR,s*3.8,-1.56,.52);hinomaruSide(g,s,.2,2.0,.36,[.52,.62,.13,-.11])}}
 const guns=gunBarrels(g,[[-1.7,-.32,-2.1,1.1],[1.7,-.32,-2.1,1.1],[-2.5,-.28,-1.98,1.0],[2.5,-.28,-1.98,1.0]]);
 const gear=makeGear(g,[-1,1].map(s=>({at:[s*1.4,-.48,-1.72],to:[s*1.58,-1.42,-1.64],brace:[s*1.08,-.44,-1.3],wr:.34,ax:'z',dir:s,door:main}))
 .concat([{at:[0,.22,4.25],to:[0,-.38,4.42],wr:.15,ww:.09,ax:'x',dir:-1,amt:1.5}]),[-.56,-1.68,.6]);
 if(enem)applyGearTo({gear},0);
 const o={name:enem?'敵機':'雷電',sub:'三菱 J2M 雷電（局地戦闘機）',group:g,blades:pr.blades,disc:pr.disc,
  ail:[ailG],elev:tail.elev,rudder:tail.rudder,pilot,muz:guns.muz,fl:guns.fl,tip:[5.4,-.05,-1.35],eye:[0,1.12,-.55],
  exhaust:[.72,-.5,-3.55],tail:[0,.2,4.9],gear,spec:{gearH:1.76,taildragger:true,vmax:166,stall:34,thrust:31,roll:2.55,pitch:1.3,rpm:3000,spdMax:720,spdRed:650,
  temp:'油温',tempMax:120,boost:'吸気圧',info:'全長9.70m／翼幅10.80m／火星23型 1,820hp／最高速度596km/h。太く短い紡錘形胴体と環状吸気口が特徴。滑走路から離着陸でき、脚は引き込み式。'}};
 return enem?o:regAC(o)}
registerAircraftBuilder(4,()=>buildRaiden(false));
registerEnemyBuilder(()=>buildRaiden(true));
})();
