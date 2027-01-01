'use strict';
/* 機体別データ（選択時に遅延読込）: zero.js */
(() => {
/* --- 零戦52型 --- */
function buildZero(){const g=new T.Group();
 const green=MAT(0x2e4a38),under=MAT(0x9aa48e),black=MAT(0x1e2422);
 bodyLoft(g,[[-4.45,.30,.34,.02],[-4.1,.46,.5,.03],[-3.4,.52,.56,.05],[-2.4,.5,.58,.06],[-1.2,.47,.58,.08],[0,.43,.55,.1],[1.2,.37,.48,.12],[2.4,.29,.4,.16],[3.4,.2,.32,.2],[4.2,.1,.24,.26],[4.55,.02,.1,.3]],green);
 radialCowl(g,{y:.03,z:-4.05,r:.56,len:.95,m:green});
 exhausts(g,-.32,-3.75,.5,4);
 const pr=propUnit(g,{y:.03,z:-4.72,r:1.52,blades:3,spinner:0x2e4a38,tipM:0xe8c832});
 const WZ={span:11,rc:2.35,tc:.95,zr:-2.55,zt:-1.72,y:-.28,t:.17,dih:.055,m:green};wingPlan(g,WZ);
 const ailG=controlSurf(g,2.5,5.25,-.02,-.62,.5,green);
 const tail=tailUnit(g,{z:3.15,y:.32,span:3.9,rc:1.15,tc:.55,m:green,finH:1.25,finZ:3.3,rudM:green});
 canopy(g,{y:.62,z:-.15,len:1.05,wid:.31,h:.36,frame:0x2e4a38});
 const pilot=pilotIn(g,.42,.15);
 antenna(g,.78,.95,1.55,4.15);
 for(const s of[-1,1]){hinomaruWing(g,WZ,s*3.9,-1.6,.52);hinomaruSide(g,s,.18,1.9,.34,[.34,.46,.15,-.07]);
  add(g,new T.BoxGeometry(.5,.03,.9),black,s*1.15,-.06,-1.15)} /* wing walk */
 const guns=gunBarrels(g,[[-.16,.34,-4.35,.55],[.16,.34,-4.35,.55],[-2.15,-.18,-2.2,1.0],[2.15,-.18,-2.2,1.0]]);
 /* drop tank */
 bodyLoft(g,[[-2.5,.02,.02,-.78],[-2.15,.2,.22,-.8],[-1.4,.26,.28,-.82],[-.6,.22,.24,-.8],[.05,.03,.03,-.76]],MAT(0x8a9478));
 strut([0,-.55,-1.9],[0,-.72,-1.9],.03,dark,g);strut([0,-.55,-.9],[0,-.72,-.9],.03,dark,g);
 const gear=makeGear(g,[-1,1].map(s=>({at:[s*1.35,-.34,-1.8],to:[s*1.5,-1.24,-1.72],brace:[s*1.05,-.3,-1.35],wr:.32,ax:'z',dir:s,door:green}))
 .concat([{at:[0,.18,3.95],to:[0,-.42,4.12],wr:.15,ww:.09,ax:'x',dir:-1,amt:1.5}]),[-.4,-1.75,.55]);
 strut([-2.6,-.32,-2.0],[-2.6,-.62,-2.0],.018,metal,g); /* pitot */
 add(g,new T.BoxGeometry(.06,.1,.5),black,0,.68,-1.15); /* gunsight housing */
 return regAC({name:'零戦52型',sub:'三菱 A6M5 零式艦上戦闘機五二型',group:g,blades:pr.blades,disc:pr.disc,
  ail:[ailG],elev:tail.elev,rudder:tail.rudder,pilot,muz:guns.muz,fl:guns.fl,tip:[5.5,.05,-1.4],eye:[0,.92,-.35],
  exhaust:[.5,-.3,-3.7],tail:[0,.2,4.6],gear,spec:{gearH:1.56,taildragger:true,vmax:157,stall:30,thrust:27,roll:2.9,pitch:1.35,rpm:2700,spdMax:700,spdRed:620,
  temp:'油温',tempMax:120,boost:'吸気圧',info:'全長9.06m／翼幅11.00m／栄21型 1,130hp／最高速度565km/h。丸い翼端・集合排気管・増槽が52型の特徴。滑走路から離着陸でき、脚は引き込み式。'}})}
registerAircraftBuilder(1,buildZero);
})();
