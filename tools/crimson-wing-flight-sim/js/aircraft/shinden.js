'use strict';
/* 機体別データ（選択時に遅延読込）: shinden.js */
(() => {
/* --- 震電 J7W1 --- */
function buildShinden(){const g=new T.Group();
 const green=MAT(0x33503c),under=MAT(0xa8b098);
 bodyLoft(g,[[-4.8,.04,.08,.05],[-4.45,.24,.3,.04],[-3.8,.4,.46,.03],[-2.8,.5,.56,.03],[-1.6,.54,.6,.04],[-.4,.55,.62,.05],[.8,.53,.6,.06],[2.0,.5,.56,.08],[3.2,.46,.52,.1],[4.2,.4,.46,.12],[4.75,.3,.36,.14]],green);
 /* canard */
 wingPlan(g,{span:3.4,rc:.85,tc:.5,zr:-3.95,zt:-3.72,y:.18,t:.09,dih:.02,m:green});
 const canard=controlSurf(g,.25,1.62,.22,-3.28,.3,green);
 /* main swept wing */
 const WS={span:11.11,rc:2.5,tc:1.0,zr:.55,zt:2.35,y:-.22,t:.19,dih:.03,m:green};wingPlan(g,WS);
 const ailG=controlSurf(g,2.6,5.3,.02,2.95,.55,green);
 /* twin fins at wing tips with rudders */
 const rudders=[];
 for(const s of[-1,1]){const fin=new T.Group();fin.position.set(s*4.55,.05,2.15);g.add(fin);
  foil([[0,0,0,1.35,.06],[.85,0,.42,.95,.05],[1.35,0,.72,.6,.035]],green,fin,true);
  const r=new T.Group();r.position.set(s*4.55,.05,3.25);g.add(r);
  foil([[0,0,0,.5,.035],[.85,0,-.18,.45,.03],[1.3,0,-.32,.3,.02]],green,r,true);rudders.push(r);
  hinomaruFlat(g,s>0?4.625:-4.585,.66,3.02,.24)}
 canopy(g,{y:.66,z:-1.15,len:.95,wid:.32,h:.38,frame:0x33503c});
 const pilot=pilotIn(g,.46,-.85);
 /* rear pusher prop, 6 blades */
 const pr=propUnit(g,{y:.14,z:4.95,r:1.72,blades:6,spinner:0x33503c,tipM:0xe8c832,pusher:true});
 exhausts(g,-.3,3.6,.44,3);
 for(const s of[-1,1])hinomaruWing(g,WS,s*3.8,2.05,.5);
 const guns=gunBarrels(g,[[-.2,.22,-4.55,.7],[.2,.22,-4.55,.7],[-.2,-.12,-4.5,.65],[.2,-.12,-4.5,.65]]);
 /* long nose gear + main gear: 飛行中は格納する */
 const gear=makeGear(g,[{at:[0,-.35,-3.55],to:[0,-1.72,-3.72],brace:[0,-.3,-3.15],wr:.3,ww:.14,ax:'x',dir:1,amt:1.45,door:green}]
  .concat([-1,1].map(s=>({at:[s*2.2,-.3,1.7],to:[s*2.38,-1.68,1.88],brace:[s*1.9,-.28,1.25],wr:.34,ww:.16,ax:'z',dir:s,door:green}))),[-.34,1.8,.6]);
 antenna(g,.82,-.15,1.35,3.4);
 return regAC({name:'震電 J7W1',sub:'九州 J7W1 震電（前翼・後部推進式）',group:g,blades:pr.blades,disc:pr.disc,
  ail:[ailG],elev:[canard],rudder:rudders[0],rudders,pilot,muz:guns.muz,fl:guns.fl,tip:[5.55,.1,2.6],eye:[0,.98,-1.55],
  exhaust:[.44,-.3,3.6],tail:[0,.15,5.0],gear,spec:{gearH:2.02,vmax:185,stall:38,thrust:34,roll:2.6,pitch:1.3,rpm:2900,spdMax:800,spdRed:720,
  temp:'油温',tempMax:120,boost:'吸気圧',info:'全長9.76m／翼幅11.11m／ハ43 2,130hp／計画最高速度750km/h。前翼・6枚後部プロペラ・双垂直尾翼・前輪式が特徴。滑走路から離着陸し、飛行中は車輪を格納。'}})}
/* --- 紫電改 --- */
registerAircraftBuilder(2,buildShinden);
})();
