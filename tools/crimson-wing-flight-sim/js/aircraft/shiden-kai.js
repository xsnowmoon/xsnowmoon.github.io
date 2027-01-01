'use strict';
/* 機体別データ（選択時に遅延読込）: shiden-kai.js */
(() => {
function buildShiden(){const g=new T.Group();
 const green=MAT(0x2c4634);
 bodyLoft(g,[[-4.5,.34,.38,.02],[-4.15,.52,.56,.02],[-3.4,.58,.64,.03],[-2.3,.57,.66,.04],[-1.1,.54,.66,.06],[.1,.5,.62,.08],[1.3,.43,.55,.11],[2.5,.34,.46,.15],[3.5,.24,.37,.19],[4.35,.12,.27,.24],[4.7,.03,.12,.28]],green);
 radialCowl(g,{y:.02,z:-4.02,r:.64,len:1.0,m:green});
 exhausts(g,-.38,-3.7,.56,5);
 const pr=propUnit(g,{y:.02,z:-4.78,r:1.72,blades:4,spinner:0x2c4634,tipM:0xe8c832});
 const WN={span:12,rc:2.45,tc:1.02,zr:-2.5,zt:-1.78,y:-.3,t:.19,dih:.05,m:green};wingPlan(g,WN);
 const ailG=controlSurf(g,2.7,5.75,-.02,-.72,.52,green);
 const tail=tailUnit(g,{z:3.3,y:.3,span:4.1,rc:1.2,tc:.58,m:green,finH:1.35,finZ:3.45,rudM:green});
 canopy(g,{y:.68,z:-.2,len:1.0,wid:.32,h:.37,frame:0x2c4634});
 const pilot=pilotIn(g,.48,.1);
 antenna(g,.84,.9,1.62,4.3);
 for(const s of[-1,1]){hinomaruWing(g,WN,s*4.25,-1.66,.55);hinomaruSide(g,s,.16,2.0,.36,[.38,.5,.14,-.075])}
 const guns=gunBarrels(g,[[-1.55,-.2,-2.25,1.1],[1.55,-.2,-2.25,1.1],[-2.35,-.16,-2.12,1.05],[2.35,-.16,-2.12,1.05]]);
 const gear=makeGear(g,[-1,1].map(s=>({at:[s*1.45,-.36,-1.85],to:[s*1.62,-1.34,-1.76],brace:[s*1.12,-.32,-1.4],wr:.34,ax:'z',dir:s,door:green}))
 .concat([{at:[0,.2,4.1],to:[0,-.4,4.28],wr:.15,ww:.09,ax:'x',dir:-1,amt:1.5}]),[-.44,-1.8,.6]);
 strut([-3.0,-.34,-2.0],[-3.0,-.66,-2.0],.018,metal,g);
 return regAC({name:'紫電改',sub:'川西 N1K2-J 紫電改（局地戦闘機）',group:g,blades:pr.blades,disc:pr.disc,
  ail:[ailG],elev:tail.elev,rudder:tail.rudder,pilot,muz:guns.muz,fl:guns.fl,tip:[6,.08,-1.45],eye:[0,.98,-.4],
  exhaust:[.56,-.38,-3.7],tail:[0,.2,4.75],gear,spec:{gearH:1.68,taildragger:true,vmax:165,stall:33,thrust:30,roll:2.7,pitch:1.35,rpm:3000,spdMax:720,spdRed:650,
  temp:'油温',tempMax:120,boost:'吸気圧',info:'全長9.35m／翼幅12.00m／誉21型 1,990hp／最高速度594km/h。中翼配置・層流翼・4枚プロペラが特徴。滑走路から離着陸でき、脚は引き込み式。'}})}
registerAircraftBuilder(3,buildShiden);
})();
