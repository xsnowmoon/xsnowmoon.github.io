'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function rng(seed){return()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}

/* ---------- コース ---------- */
const COURSES={
  haruna:{name:'榛名山（群馬）',seed:11,grade:.062,plan:['w3','sw5r14','w3','s90','sw2r16','w4','sw5r13','w3'],tree:0x1d3b20,ground:0x34432a},
  iroha:{name:'いろは坂（栃木）',seed:22,grade:.08,plan:['w1','sw12r13','w2','sw10r14','w1','sw8r13','w1'],tree:0x6b3a1c,ground:0x4a3b26},
  shiobara:{name:'塩那スカイライン（栃木）',seed:33,grade:.04,plan:['w6','s140','w5','sw2r30','w6','s180','w5'],tree:0x244a34,ground:0x46553a},
  momiji:{name:'日塩もみじライン（栃木）',seed:44,grade:.055,plan:['w4','sw3r18','w3','s100','w4','sw4r17','w3'],tree:0xa8361a,ground:0x4f3a22}
};

/* 区間指定から中心線を作る。w=ワインディング s=直線 sw=つづら折り */
function buildTrack(key,dir){
  const C=COURSES[key],R=rng(C.seed),DS=2;
  const pts=[];let x=0,z=0,h=0;
  const step=k=>{h+=k*DS;x+=Math.sin(h)*DS;z+=Math.cos(h)*DS;pts.push({x,z,h,k})};
  const line=len=>{for(let i=0;i<len/DS;i++)step(0)};
  const arc=(ang,r)=>{const n=Math.max(2,Math.round(Math.abs(ang)*r/DS));for(let i=0;i<n;i++)step(ang/(n*DS))};
  line(60);
  for(const p of C.plan){
    if(p[0]==='w'&&p[1]!=='r'&&!p.startsWith('sw')){
      for(let i=0;i<+p.slice(1);i++){
        const a=(.35+R()*.75)*(R()<.5?-1:1),r=28+R()*45;
        arc(a,r);line(12+R()*30);arc(-a,28+R()*45);line(10+R()*30);
      }
    }else if(p.startsWith('sw')){
      const m=p.match(/sw(\d+)r(\d+)/),n=+m[1],r=+m[2];
      line(20);let sgn=R()<.5?1:-1;
      arc(sgn*Math.PI/2,r+4);
      for(let i=0;i<n;i++){line(45+(i%3)*14);arc(-sgn*Math.PI,r);sgn=-sgn}
      line(45);arc(-sgn*Math.PI/2,r+4);line(30);
    }else{line(+p.slice(1))}
  }
  line(120);
  /* 標高 */
  let y=0;const ph=R()*6;
  pts.forEach((p,i)=>{const g=C.grade*(1+.45*Math.sin(i*.021+ph))*(Math.abs(p.k)>.04?.6:1);y+=g*DS;p.y=y});
  if(dir==='down'){
    pts.reverse();
    pts.forEach(p=>{p.h=wrapA(p.h+Math.PI);p.k=-p.k});
  }
  pts.forEach((p,i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    p.h=Math.atan2(b.x-a.x,b.z-a.z);
    p.slope=(b.y-a.y)/(Math.hypot(b.x-a.x,b.z-a.z)||1);
  });
  return{key,dir,pts,DS,len:(pts.length-1)*DS,C};
}
const ROAD_HW=4.2;
const WEATHER={clear:{name:'晴れ',mu:1},rain:{name:'雨',mu:.78},snow:{name:'雪',mu:.55}};

/* ---------- エンジン ---------- */
/* tq: [rpm, Nm] */
const ENGINES={
  normal:{name:'ノーマル 4A-GEU（約130ps）',limit:11500,mass:950,tq:[[900,100],[3000,135],[5200,150],[6600,142],[8000,110],[9500,78],[11500,55]],snd:{base:1,bright:1}},
  tuned:{name:'4A-GEU改（約180ps）',limit:11600,mass:930,tq:[[900,95],[3000,135],[5500,170],[7500,172],[8800,150],[10500,108],[11600,80]],snd:{base:1,bright:1.35}},
  race5v:{name:'AE101 5バルブ ドライサンプ（約240ps）',limit:12000,mass:900,tq:[[900,70],[3500,110],[6000,160],[8500,188],[10500,168],[12000,135]],snd:{base:1.02,bright:1.9}},
  sc:{name:'スーパーチャージャー（約220ps）',limit:11300,mass:975,tq:[[900,165],[2500,215],[4500,228],[6500,205],[8500,165],[11300,100]],snd:{base:.97,bright:1.1,sc:true}},
  turbo:{name:'ターボ（約290ps）',limit:11300,mass:985,tq:[[900,90],[3000,135],[6000,175],[8500,160],[11300,100]],boost:.75,snd:{base:.93,bright:.9,turbo:true}}
};
const torqueAt=(E,r)=>{const t=E.tq;if(r<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(r<=t[i][0])return lerp(t[i-1][1],t[i][1],(r-t[i-1][0])/(t[i][0]-t[i-1][0]));return t[t.length-1][1]};
const GEARS=[3.2,2.1,1.55,1.22,1.0],FINAL=4.9,WR=.29;

/* ---------- 相手車両 ---------- */
/* pw:加速係数 vmax:km/h g:コーナリングG L W H:寸法 st:形 */
const RIVALS={
  fc:{name:'RX-7（FC3S）',pw:7.0,vmax:235,g:1.08,col:0xf0f0f0,L:4.3,W:1.69,H:1.27,st:'coupe',wing:1},
  fd:{name:'RX-7（FD3S）',pw:8.2,vmax:255,g:1.18,col:0xd8d8d8,L:4.3,W:1.76,H:1.23,st:'coupe',wing:1},
  evo:{name:'ランサー エボリューション III',pw:8.0,vmax:230,g:1.17,col:0xc85a30,L:4.31,W:1.7,H:1.42,st:'sedan',wing:2},
  civic:{name:'シビック（EG6）',pw:6.3,vmax:215,g:1.12,col:0x1557c0,L:4.07,W:1.69,H:1.35,st:'hatch',wing:0},
  r32:{name:'スカイライン GT-R（R32）',pw:8.4,vmax:250,g:1.12,col:0x1a1a1c,L:4.55,W:1.76,H:1.34,st:'coupe',wing:2},
  imp:{name:'インプレッサ WRX',pw:7.9,vmax:232,g:1.16,col:0x10307a,L:4.34,W:1.69,H:1.4,st:'sedan',wing:2},
  s13:{name:'シルビア（S13）',pw:6.4,vmax:220,g:1.06,col:0x2f7f6b,L:4.47,W:1.69,H:1.29,st:'coupe',wing:1},
  rps13:{name:'180SX',pw:6.6,vmax:222,g:1.06,col:0x7a2a8c,L:4.52,W:1.69,H:1.29,st:'hatch',wing:1},
  mr2:{name:'MR2（SW20）',pw:7.3,vmax:240,g:1.1,col:0xe56717,L:4.17,W:1.69,H:1.24,st:'coupe',wing:1},
  s2000:{name:'S2000',pw:7.5,vmax:240,g:1.17,col:0xc9ced6,L:4.13,W:1.75,H:1.28,st:'open',wing:0}
};

/* ---------- 音（すべてWebAudioで合成） ---------- */
const Snd={
  ctx:null,bgmOn:true,song:null,
  init(){
    if(this.ctx){this.ctx.resume();return}
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    const c=this.ctx=new A();
    const comp=c.createDynamicsCompressor();comp.connect(c.destination);
    this.master=c.createGain();this.master.gain.value=.8;this.master.connect(comp);
    this.sfx=c.createGain();this.sfx.connect(this.master);
    this.bgm=c.createGain();this.bgm.gain.value=.22;this.bgm.connect(this.master);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=n;
    /* エンジン: 低音+爆発音、歪みで太いマフラー音 */
    const sh=c.createWaveShaper(),cv=new Float32Array(1024);
    for(let i=0;i<1024;i++){const x=i/512-1;cv[i]=Math.tanh(3.2*x)}sh.curve=cv;
    this.eLP=c.createBiquadFilter();this.eLP.type='lowpass';this.eLP.Q.value=3;
    this.eG=c.createGain();this.eG.gain.value=0;
    sh.connect(this.eLP);this.eLP.connect(this.eG);this.eG.connect(this.sfx);
    this.osc=[['sawtooth',1,.5],['square',.5,.45],['sawtooth',2.01,.2],['triangle',.25,.5]].map(([t,m,g])=>{
      const o=c.createOscillator(),gn=c.createGain();o.type=t;gn.gain.value=g;o.connect(gn);gn.connect(sh);o.start();return{o,m}});
    const loop=(type,f,q)=>{const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=n;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(this.sfx);s.start();return{f:fl,g}};
    this.squeal=loop('bandpass',1500,9);this.wind=loop('lowpass',500,.5);this.crowd=loop('bandpass',900,.7);this.tw=loop('bandpass',3000,5);this.rain=loop('highpass',2200,.5);
    const so=c.createOscillator(),sg=c.createGain();so.type='sawtooth';sg.gain.value=0;so.connect(sg);sg.connect(this.sfx);so.start();this.sq2={o:so,g:sg};
    const wo=c.createOscillator(),wg=c.createGain();wo.type='sine';wg.gain.value=0;wo.connect(wg);wg.connect(this.sfx);wo.start();this.whine={o:wo,g:wg};
    this.next=c.currentTime+.1;this.stepN=0;
    setInterval(()=>this.schedule(),40);
  },
  set(p,v,t=.04){p.setTargetAtTime(v,this.ctx.currentTime,t)},
  car(st){
    if(!this.ctx)return;const E=st.E,rpm=st.rpm,f=rpm/30*E.snd.base,on=st.active?1:0,th=st.throttle;
    this.osc.forEach(o=>this.set(o.o.frequency,f*o.m,.02));
    this.set(this.eLP.frequency,350+rpm*.33*E.snd.bright*(.55+.45*th));
    this.set(this.eG.gain,on*(.16+.2*th));
    const sk=on*st.skid;
    this.set(this.squeal.g.gain,sk*.55);this.set(this.squeal.f.frequency,1300+Math.random()*350,.03);
    this.set(this.sq2.o.frequency,880+Math.random()*90+st.speed*2,.03);this.set(this.sq2.g.gain,sk*.035);
    this.set(this.wind.g.gain,on*Math.min(.25,st.speed*st.speed*.00005));
    this.set(this.whine.o.frequency,rpm*.42);this.set(this.whine.g.gain,on*(E.snd.sc?.02+.05*th:0));
    this.set(this.tw.f.frequency,1800+st.boost*2600);this.set(this.tw.g.gain,on*(E.snd.turbo?st.boost*.16:0));
    this.set(this.crowd.g.gain,on*st.cheer*.18,.2);
    this.set(this.rain.g.gain,on*(st.rain?.07+Math.min(.08,st.speed*.002):0),.2);
  },
  tone(freq,t,dur,vol,type='sine',dest){
    const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(dest||this.sfx);o.start(t);o.stop(t+dur+.02);return o;
  },
  hit(t,dur,vol,type,f,dest){
    const c=this.ctx,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;fl.type=type;fl.frequency.value=f;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(dest||this.sfx);s.start(t,Math.random());s.stop(t+dur+.02);
  },
  chime(){if(!this.ctx)return;const t=this.ctx.currentTime;
    [[1568,0],[1245,.32]].forEach(([f,d])=>{this.tone(f,t+d,.7,.22);this.tone(f*2.76,t+d,.25,.06)})},
  blowoff(){if(this.ctx){const t=this.ctx.currentTime;this.hit(t,.35,.35,'bandpass',2600);this.hit(t+.09,.22,.2,'bandpass',1800)}},
  crash(v){if(this.ctx){const t=this.ctx.currentTime;this.hit(t,.3,clamp(v*.06,.1,.8),'lowpass',700)}},
  pop(){if(this.ctx){const t=this.ctx.currentTime;this.hit(t,.09,.7,'lowpass',1400);this.hit(t,.04,.35,'highpass',2500);this.tone(85,t,.08,.4,'square')}},
  beep(hi){if(this.ctx)this.tone(hi?1320:660,this.ctx.currentTime,hi?.6:.25,.25,'square')},
  /* ---------- オリジナル・ユーロビート ---------- */
  setSong(course,rival){
    const ci={haruna:0,iroha:1,shiobara:2,momiji:3}[course]||0;
    const ri=rival?Object.keys(RIVALS).indexOf(rival)+1:0;
    const R=rng(1000+ci*97+ri*13);
    const root=[45,40,43,38][ci]+[0,2,3,5,-2,1,4,-1,6,-3,7][ri];
    const bpm=[154,160,150,157][ci]+(ri%5);
    const progs=[[0,8,10,0],[0,10,8,10],[0,5,10,3],[0,8,3,10],[0,3,10,5],[8,10,0,0]];
    const prog=progs[(ci+ri)%progs.length];
    const scale=[0,2,3,5,7,8,10,12,14,15,17,19];
    const motif=()=>{const a=[];let d=Math.floor(R()*5)+2;for(let i=0;i<16;i++){d=clamp(d+Math.floor(R()*5)-2,0,11);a.push(R()<(i%4===0?.95:.6)?scale[d]:null)}return a};
    this.song={root,bpm,prog,A:motif(),B:motif(),C:motif(),wave:ri%2?'square':'sawtooth'};
    this.stepN=0;
  },
  schedule(){
    const c=this.ctx,s=this.song;if(!s||!this.bgmOn||c.state!=='running'){this.next=c.currentTime+.1;return}
    if(this.next<c.currentTime)this.next=c.currentTime+.05;
    const sp=60/s.bpm/4,hz=m=>440*Math.pow(2,(m-69)/12);
    while(this.next<c.currentTime+.18){
      const t=this.next,n=this.stepN,i=n%16,bar=(n>>4),ch=s.prog[bar%4],sec=(bar>>3)%2,r=s.root+ch;
      if(i%4===0){const o=this.tone(150,t,.22,.9,'sine',this.bgm);o.frequency.exponentialRampToValueAtTime(45,t+.11)}
      if(i%8===4){this.hit(t,.16,.5,'bandpass',1900,this.bgm)}
      if(i%4===2)this.hit(t,.11,.3,'highpass',8000,this.bgm);
      /* 裏打ちオクターブベース */
      if(i%4!==0)this.tone(hz(r+(i%4===2?12:0)),t,sp*.95,.28,'sawtooth',this.bgm);
      if(i%4===2){const minor=ch===0||ch===5;[0,minor?3:4,7].forEach(k=>this.tone(hz(r+24+k),t,sp*1.6,.06,'sawtooth',this.bgm))}
      const m=(sec?s.C:(bar%4<2?s.A:s.B))[i];
      if(m!==null&&(bar>=2)){const f=hz(s.root+36+m+(bar%4===3&&i>11?12:0));
        this.tone(f,t,sp*1.8,.1,s.wave,this.bgm);this.tone(f*1.008,t,sp*1.8,.07,'sawtooth',this.bgm)}
      this.stepN++;this.next+=sp;
    }
  }
};

/* ---------- 3Dの世界 ---------- */
const V3=THREE.Vector3;
const mat=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
const basic=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c},o||{}));
function box(p,w,h,d,m,x,y,z,rx,ry,rz){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);p.add(o);return o}
function cyl(p,r1,r2,h,m,x,y,z,seg,open){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg||12,1,!!open),m);o.position.set(x,y,z);p.add(o);return o}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}

/* 中心線の横オフセット位置（正=進行方向の左） */
function trackPos(T,s,e){
  const f=clamp(s/T.DS,0,T.pts.length-1.001),i=Math.floor(f),t=f-i,a=T.pts[i],b=T.pts[i+1];
  const h=a.h+wrapA(b.h-a.h)*t;
  return{x:lerp(a.x,b.x,t)+Math.cos(h)*e,y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)-Math.sin(h)*e,h,k:lerp(a.k,b.k,t),slope:a.slope,i};
}

function ribbon(T,e1,e2,y1,y2,material,uvScale){
  const n=T.pts.length,pos=new Float32Array(n*6),uv=new Float32Array(n*4),idx=[];
  T.pts.forEach((p,i)=>{
    const lx=Math.cos(p.h),lz=-Math.sin(p.h);
    pos.set([p.x+lx*e1,p.y+y1,p.z+lz*e1,p.x+lx*e2,p.y+y2,p.z+lz*e2],i*6);
    uv.set([0,i*T.DS/uvScale,1,i*T.DS/uvScale],i*4);
    if(i<n-1){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  material.side=THREE.DoubleSide;
  return new THREE.Mesh(g,material);
}

function buildWorld(T,night){
  const G=new THREE.Group(),R=rng(T.C.seed*7),P=T.pts;
  const road=canvasTex(256,256,(c,w,h)=>{
    c.fillStyle='#55555a';c.fillRect(0,0,w,h);
    for(let i=0;i<5000;i++){const v=60+Math.random()*55|0;c.fillStyle=`rgb(${v},${v},${v+4})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
    c.fillStyle='rgba(20,20,20,.25)';[50,100,156,206].forEach(x=>c.fillRect(x-9,0,18,h));
    c.fillStyle='#e8e8e8';c.fillRect(8,0,6,h);c.fillRect(w-14,0,6,h);
    c.fillStyle='#e8b800';c.fillRect(w/2-3,0,6,h*.55);
  });
  road.wrapS=road.wrapT=THREE.RepeatWrapping;
  const wx=opt.weather,snow=wx==='snow',white=new THREE.Color(0xe8eef8);
  if(snow){const c=road.image.getContext('2d');c.fillStyle='rgba(232,238,248,.82)';c.fillRect(0,0,256,256);c.fillStyle='rgba(80,88,100,.38)';[50,100,156,206].forEach(x=>c.fillRect(x-10,0,20,256));
    for(let i=0;i<2500;i++){c.fillStyle=Math.random()<.5?'#fff':'#cbd4e2';c.fillRect(Math.random()*256,Math.random()*256,2,2)}}
  G.add(ribbon(T,ROAD_HW-.55,-(ROAD_HW-.55),0,0,wx==='rain'?new THREE.MeshPhongMaterial({map:road,color:0x80868f,specular:0x8899bb,shininess:45}):mat(0xffffff,{map:road}),8));
  /* 側溝と路肩 */
  for(const s of[1,-1]){
    G.add(ribbon(T,s*(ROAD_HW-.55),s*(ROAD_HW-.3),0,-.09,mat(0x222226),4));
    G.add(ribbon(T,s*(ROAD_HW-.3),s*(ROAD_HW),-.09,-.02,mat(0x8a8a88),4));
    G.add(ribbon(T,s*ROAD_HW,s*(ROAD_HW+3.2),-.02,-.06,mat(snow?0xdfe6f0:0x6b6354),4));
    G.add(ribbon(T,s*(ROAD_HW+3.2),s*(ROAD_HW+4.6),-.06,-2.2,mat(snow?0xd5deea:T.C.ground),4));
    G.add(ribbon(T,s*(ROAD_HW+.55),s*(ROAD_HW+.55),.45,.75,mat(0xcfd2d6),4));
  }
  /* ガードレール支柱と反射板 */
  const nP=Math.ceil(P.length/3)*2,postI=new THREE.InstancedMesh(new THREE.BoxGeometry(.09,.75,.09),mat(0xb8bcc0),nP),refI=new THREE.InstancedMesh(new THREE.BoxGeometry(.08,.08,.08),basic(night?0xffa520:0xc87810),nP);
  const M=new THREE.Matrix4();let c=0;
  for(let i=0;i<P.length;i+=3)for(const s of[1,-1]){const q=trackPos(T,i*T.DS,s*(ROAD_HW+.62));M.makeTranslation(q.x,q.y+.37,q.z);postI.setMatrixAt(c,M);const r=trackPos(T,i*T.DS,s*(ROAD_HW+.48));M.makeTranslation(r.x,r.y+.82,r.z);refI.setMatrixAt(c,M);c++}
  postI.count=refI.count=c;postI.frustumCulled=refI.frustumCulled=false;G.add(postI,refI);
  /* 地形と木 */
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;P.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)});
  x0-=120;x1+=120;z0-=120;z1+=120;
  const CELL=40,hash=new Map();
  P.forEach((p,i)=>{if(i%3)return;const k=Math.floor(p.x/CELL)+','+Math.floor(p.z/CELL);(hash.get(k)||hash.set(k,[]).get(k)).push(p)});
  const near=(x,z)=>{const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);let best=1e9,low=1e9,sw=0,sy=0;
    for(let r=1;r<=12;r+=r<3?2:3){
      sw=0;sy=0;
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const l=hash.get((cx+a)+','+(cz+b));if(!l)continue;for(const p of l){const d=Math.hypot(p.x-x,p.z-z);best=Math.min(best,d);if(d<19)low=Math.min(low,p.y);const w=1/(d*d*d+30);sw+=w;sy+=p.y*w}}
      if(sw)break;
    }
    return{d:best,y:low<1e9?low-2.6:(sw?sy/sw-4:0)}};
  const nx=Math.min(220,Math.ceil((x1-x0)/9)),nz=Math.min(220,Math.ceil((z1-z0)/9));
  const tg=new THREE.PlaneGeometry(x1-x0,z1-z0,nx,nz);tg.rotateX(-Math.PI/2);tg.translate((x0+x1)/2,0,(z0+z1)/2);
  const tp=tg.attributes.position,col=new Float32Array(tp.count*3),base=new THREE.Color(snow?0xc4cedc:T.C.ground);
  for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i),q=near(x,z);
    const bump=q.d>24?Math.min(18,(q.d-24)*.22)*(.5+.5*Math.sin(x*.043)*Math.cos(z*.037)):0;
    tp.setY(i,q.y+bump);const v=snow?.93+R()*.14:.75+R()*.5;col.set([base.r*v,base.g*v,base.b*v],i*3)}
  tg.setAttribute('color',new THREE.BufferAttribute(col,3));tg.computeVertexNormals();
  G.add(new THREE.Mesh(tg,new THREE.MeshLambertMaterial({vertexColors:true})));
  const NT=2600,trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.3,3,5),mat(0x3a2a1c),NT),leaf=new THREE.InstancedMesh(new THREE.ConeGeometry(2.1,5.5,7),mat(0xffffff),NT);
  const col2=new THREE.Color(),pal=T.key==='momiji'||T.key==='iroha'?[T.C.tree,0xc9761b,0x8c2015,0x2b4a22,0xd09a20]:[T.C.tree,0x17301a,0x2c4d27];
  let nt=0;
  for(let tries=0;tries<12000&&nt<NT;tries++){
    let x,z;if(tries%3){const p=P[R()*P.length|0],d=(R()<.5?1:-1)*(10+R()*25);x=p.x+Math.cos(p.h)*d;z=p.z-Math.sin(p.h)*d}else{x=lerp(x0,x1,R());z=lerp(z0,z1,R())}
    const q=near(x,z);if(q.d<10.5)continue;
    const s=.7+R()*.9,bump=q.d>24?Math.min(18,(q.d-24)*.22)*(.5+.5*Math.sin(x*.043)*Math.cos(z*.037)):0,y=q.y+bump;
    M.makeScale(s,s,s).setPosition(x,y+1.4*s,z);trunk.setMatrixAt(nt,M);M.setPosition(x,y+5*s,z);leaf.setMatrixAt(nt,M);
    col2.set(pal[R()*pal.length|0]);if(snow)col2.lerp(white,.45+R()*.35);leaf.setColorAt(nt,col2);nt++;
  }
  trunk.count=leaf.count=nt;trunk.frustumCulled=leaf.frustumCulled=false;G.add(trunk,leaf);
  /* スタート・ゴール */
  const flag=(s,txt,color)=>{const q=trackPos(T,s,0),g=new THREE.Group();g.position.set(q.x,q.y,q.z);g.rotation.y=q.h;
    for(const e of[1,-1])cyl(g,.12,.12,5,mat(0xdddddd),e*(ROAD_HW+.9),2.5,0);
    const t=canvasTex(512,64,(c,w,h)=>{c.fillStyle=color;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='bold 44px sans-serif';c.textAlign='center';c.fillText(txt,w/2,48)});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(10.4,1.1),basic(0xffffff,{map:t,side:THREE.DoubleSide}));m.position.y=4.6;m.rotation.y=Math.PI;g.add(m);G.add(g)};
  flag(36,'S T A R T','#b01818');flag(T.len-60,'G O A L','#184ab0');
  /* 路肩の観客 */
  const spots=[];
  for(let i=8;i<P.length-8;i++){
    const hair=Math.abs(P[i].k)>.045,s=i*T.DS;
    const many=(hair&&i%2===0)||Math.abs(s-36)<20||Math.abs(s-(T.len-60))<24;
    if(many&&R()<.55||R()<.008){
      const side=P[i].k>0?-1:1,cnt=1+(R()*3|0);
      for(let j=0;j<cnt;j++){const e=side*(ROAD_HW+1.15+R()*1.7),q=trackPos(T,s+R()*2,e);spots.push({x:q.x,y:q.y-.04,z:q.z,h:q.h-side*Math.PI/2,s,p:R()*6,sz:.9+R()*.18})}
    }
  }
  const NS=Math.min(spots.length,1400),part=(geo,m)=>{const im=new THREE.InstancedMesh(geo,m,NS);im.frustumCulled=false;G.add(im);return im};
  const legs=part(new THREE.BoxGeometry(.3,.8,.2).translate(0,.4,0),mat(0xffffff)),torso=part(new THREE.BoxGeometry(.46,.62,.27).translate(0,1.11,0),mat(0xffffff)),head=part(new THREE.SphereGeometry(.15,8,6).translate(0,1.6,0),mat(0xffffff)),hair=part(new THREE.SphereGeometry(.16,8,4,0,Math.PI*2,0,1.45).translate(0,1.62,-.02),mat(0xffffff)),
    armL=part(new THREE.BoxGeometry(.11,.6,.11).translate(0,-.26,0),mat(0xffffff)),armR=part(armL.geometry,mat(0xffffff)),lamp=part(new THREE.SphereGeometry(.06,6,4),basic(0xffffff));
  const shirt=[0xd93838,0x2d6fd1,0xf0f0f0,0x222222,0xe8b020,0x3aa05a,0xe86aa0,0x7a52c0],skin=[0xf0c8a0,0xd9a878,0xf4d6b8],hc=[0x14100c,0x3a2416,0x8a5a20];
  for(let i=0;i<NS;i++){const sh=shirt[R()*shirt.length|0];torso.setColorAt(i,col2.set(sh));armL.setColorAt(i,col2);armR.setColorAt(i,col2);
    legs.setColorAt(i,col2.set(R()<.6?0x26344f:0x2b2b2b));head.setColorAt(i,col2.set(skin[R()*3|0]));hair.setColorAt(i,col2.set(hc[R()*3|0]));lamp.setColorAt(i,col2.set(R()<.5?0x66ffcc:0xff77cc))}
  const base2=new THREE.Matrix4(),loc=new THREE.Matrix4(),q4=new THREE.Quaternion(),up=new V3(0,1,0),one=new V3(),pv=new V3(),rot=new THREE.Matrix4(),zero=new THREE.Matrix4().makeScale(0,0,0);
  function place(i,t,excite){
    const s=spots[i],hop=excite?Math.abs(Math.sin(t*7+s.p))*.22:0;
    q4.setFromAxisAngle(up,s.h);base2.compose(pv.set(s.x,s.y+hop,s.z),q4,one.setScalar(s.sz));
    legs.setMatrixAt(i,base2);torso.setMatrixAt(i,base2);head.setMatrixAt(i,base2);hair.setMatrixAt(i,base2);
    const a=excite?2.6+Math.sin(t*11+s.p)*.45:.12,arm=(im,x,z)=>{loc.makeTranslation(x,1.4,0).multiply(rot.makeRotationZ(z));im.setMatrixAt(i,loc.premultiply(base2))};
    arm(armL,.29,a);arm(armR,-.29,-(i%3?a:.12));
    if(night&&i%4===0){loc.makeTranslation(.42,excite?1.95:.95,.05);lamp.setMatrixAt(i,loc.premultiply(base2))}else lamp.setMatrixAt(i,zero);
  }
  for(let i=0;i<NS;i++)place(i,0,false);
  const all=[legs,torso,head,hair,armL,armR,lamp],hot=new Set();
  G.userData.crowd=(t,s)=>{
    let n=0;
    for(let i=0;i<NS;i++){const d=spots[i].s-s,ex=d>-30&&d<55;if(ex){n++;hot.add(i);place(i,t,true)}else if(hot.has(i)){hot.delete(i);place(i,t,false)}}
    all.forEach(m=>m.instanceMatrix.needsUpdate=true);return Math.min(1,n/18);
  };
  G.userData.nSpectators=NS;
  return G;
}

/* ---------- 車 ---------- */
/* 車内座標: +Z前, +X左（右ハンドル席は-X） */
function smoothKeys(keys,z){
  let i=0;while(i<keys.length-2&&z>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1],p=keys[Math.max(0,i-1)],n=keys[Math.min(keys.length-1,i+2)],h=b[0]-a[0],t=clamp((z-a[0])/h,0,1),t2=t*t,t3=t2*t;
  return a.map((v,c)=>{if(!c)return z;const m0=(b[c]-p[c])/(b[0]-p[0])*h,m1=(n[c]-a[c])/(n[0]-a[0])*h;
    return(2*t3-3*t2+1)*v+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[c]+(t3-t2)*m1});
}
/* 断面を前後につないで滑らかな面を作る。色は面ごと */
function loft(z0,z1,keys,ringFn,colorFn,material){
  const nz=Math.max(6,Math.ceil((z1-z0)/.055)),pos=[],idx=[];let R=0;
  for(let i=0;i<=nz;i++){
    const z=lerp(z0,z1,i/nz),half=ringFn(smoothKeys(keys,z),z),ring=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
    R=ring.length;ring.forEach(([x,y])=>pos.push(x,y,z));
  }
  for(let i=0;i<nz;i++)for(let j=0;j<R;j++){const a=i*R+j,b=i*R+(j+1)%R,c=a+R,d=b+R;idx.push(a,b,c,b,d,c)}
  for(const [row,flip] of[[0,true],[nz,false]]){
    let y=0;for(let j=0;j<R;j++)y+=pos[(row*R+j)*3+1];
    const c=pos.length/3;pos.push(0,y/R,pos[row*R*3+2]);
    for(let j=0;j<R;j++){const a=row*R+j,b=row*R+(j+1)%R;flip?idx.push(c,b,a):idx.push(c,a,b)}
  }
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  g=g.toNonIndexed();
  const p=g.attributes.position,col=new Float32Array(p.count*3),C=new THREE.Color();
  for(let i=0;i<p.count;i+=3){
    const m=f=>(p[f](i)+p[f](i+1)+p[f](i+2))/3;C.set(colorFn(m('getX'),m('getY'),m('getZ')));
    for(let k=0;k<3;k++)col.set([C.r,C.g,C.b],(i+k)*3);
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  return new THREE.Mesh(g,material);
}
const paintMat=()=>new THREE.MeshPhongMaterial({vertexColors:true,shininess:85,specular:0x777777,side:THREE.DoubleSide});
/* ボディ断面: k=[z,半幅,下端,ベルト高] */
const bodyRing=(split,arches)=>(k,z)=>{
  const [,w,yb,yt]=k,S=Math.min(split,yt-.12);
  return[[0,yb],[w*.84,yb],[w*.95,yb+.025],[w*.985,yb+.09],[w,.45],[w*1.004,S-.035],[w*1.004,S],[w,S+.04],[w*.985,yt-.1],[w*.955,yt-.045],[w*.9,yt-.015],[w*.78,yt],[w*.5,yt+.012],[w*.25,yt+.017],[0,yt+.018]].map(([x,y])=>{
    if(x>w*.8)for(const za of arches){const d=Math.abs(z-za);if(d<.385)y=Math.max(y,.3+Math.sqrt(.385*.385-d*d))}
    return[x,y]});
};
/* キャビン断面: k=[z,下の半幅,上の半幅,屋根高] */
const cabinRing=yb=>k=>{const [,wb,wr,yr]=k;
  return[[0,yb],[wb*.8,yb],[wb,yb],[wb*.99,yb+.04],[lerp(wb,wr,.55),lerp(yb,yr,.6)],[wr*1.04,yr-.085],[wr,yr-.04],[wr*.92,yr-.012],[wr*.78,yr+.004],[wr*.5,yr+.022],[wr*.25,yr+.03],[0,yr+.032]]};

function wheel8(rotor){
  const w=new THREE.Group(),spin=new THREE.Group();w.add(spin);
  const tire=mat(0x111113),blk=new THREE.MeshPhongMaterial({color:0x0b0b0d,shininess:90,specular:0x888888});
  const prof=[[.205,-.095],[.27,-.11],[.295,-.09],[.3,-.06],[.3,.06],[.295,.09],[.27,.11],[.205,.095]].map(a=>new THREE.Vector2(a[0],a[1]));
  const t=new THREE.Mesh(new THREE.LatheGeometry(prof,32),new THREE.MeshLambertMaterial({color:0x111113,side:THREE.DoubleSide}));t.rotation.z=Math.PI/2;spin.add(t);
  const inner=cyl(spin,.205,.205,.15,tire,0,0,0,24,true);inner.rotation.z=Math.PI/2;
  for(const s of[1,-1]){
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.2,.018,8,32),blk);rim.rotation.y=Math.PI/2;rim.position.x=s*.103;spin.add(rim);
    const back=new THREE.Mesh(new THREE.CircleGeometry(.2,28),mat(0x1c1d20));back.rotation.y=s*Math.PI/2;back.position.x=s*.078;spin.add(back);
    const disc=new THREE.Mesh(new THREE.RingGeometry(.055,.178,32),rotor);disc.rotation.y=s*Math.PI/2;disc.position.x=s*.09;spin.add(disc);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;box(spin,.022,.15,.036,blk,s*.112,Math.cos(a)*.12,Math.sin(a)*.12,a)}
    const hub=cyl(spin,.058,.058,.035,blk,s*.118,0,0,16);hub.rotation.z=Math.PI/2;
  }
  w.userData.spin=spin;return w;
}
const rotorMat=()=>new THREE.MeshBasicMaterial({color:0x55585c,side:THREE.DoubleSide});
/* ブレーキランプ用: レンズの形・区画を描いた面（真四角の発光板にしない） */
function tailLampMat(){
  const tex=canvasTex(256,64,(c,w,h)=>{
    c.clearRect(0,0,w,h);
    const r=14;c.beginPath();
    c.moveTo(10+r,6);c.lineTo(w-18-r,10);c.quadraticCurveTo(w-8,12,w-10,26);
    c.lineTo(w-16,h-12);c.quadraticCurveTo(w-18,h-5,w-34,h-6);
    c.lineTo(16,h-6);c.quadraticCurveTo(6,h-6,7,h-20);c.lineTo(8,20);c.quadraticCurveTo(8,8,10+r,6);c.closePath();c.clip();
    const seg=(x0,x1,col)=>{c.fillStyle=col;c.fillRect(x0,0,x1-x0,h)};
    seg(0,150,'#c01616');seg(150,196,'#7d0d12');seg(196,232,'#d07a10');seg(232,256,'#cfd4d8');
    c.fillStyle='rgba(255,255,255,.20)';
    for(let x=8;x<w;x+=12)c.fillRect(x,8,4,h-16);
    c.fillStyle='rgba(0,0,0,.55)';
    for(const x of[148,194,230])c.fillRect(x,0,4,h);
    c.fillRect(0,0,w,5);c.fillRect(0,h-6,w,6);
    const gr=c.createLinearGradient(0,0,0,h);
    gr.addColorStop(0,'rgba(255,255,255,.28)');gr.addColorStop(.45,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.30)');
    c.fillStyle=gr;c.fillRect(0,0,w,h);
  });
  return new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,color:0x554444});
}
/* ブレーキランプ周りのふわっとした発光 */
function tailGlowSprite(x,y,z){
  const tex=canvasTex(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,2,64,64,63);
    g.addColorStop(0,'rgba(255,90,70,.95)');g.addColorStop(.35,'rgba(255,32,20,.45)');g.addColorStop(1,'rgba(255,0,0,0)');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,
    depthWrite:false,blending:THREE.AdditiveBlending}));
  sp.position.set(x,y,z);sp.scale.set(.85,.42,1);return sp;
}

/* ヘッドライト周りのふわっとした発光 */
function headGlowSprite(x,y,z){
  const tex=canvasTex(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,2,64,64,63);
    g.addColorStop(0,'rgba(255,250,220,.95)');g.addColorStop(.35,'rgba(255,220,150,.45)');g.addColorStop(1,'rgba(255,200,100,0)');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,
    depthWrite:false,blending:THREE.AdditiveBlending}));
  sp.position.set(x,y,z);sp.scale.set(.9,.45,1);return sp;
}
/* 相手車両のヘッドライト一式（固定式／リトラクタブル式）。
   夕暮れ・夜（と雨・雪）は点灯し、RX-7はリトラクタブルが開いて点灯、
   消灯時は閉じる。cfg: {x,y,z,retra,cover,fdCap,lensW,lensOff} */
function buildHeadlights(body,cfg){
  const head={pops:[],lenses:[],glows:[],spots:[],ang:0};
  for(const sd of[1,-1]){
    const lensMat=new THREE.MeshBasicMaterial({color:0x9aa4ac,transparent:true,opacity:cfg.lensOff||0});
    lensMat.userData.off=cfg.lensOff||0;head.lenses.push(lensMat);
    let glowZ=cfg.z+.08,glowY=cfg.y;
    if(cfg.retra&&cfg.fdCap){
      /* FD: モデル側が開いた状態のため、消灯時は車体色のカバーで覆って閉じ、
         点灯時はカバーが後ろへ倒れてランプが起き上がる */
      const capPivot=new THREE.Group();capPivot.position.set(sd*cfg.x,cfg.y,cfg.z);body.add(capPivot);
      /* カバーは板組み（天板＋側板＋前板）。開くと後ろへ倒れる */
      box(capPivot,.32,.02,.38,mat(cfg.cover),0,.155,.15,.35);
      for(const dx of[-.15,.15])box(capPivot,.02,.15,.34,mat(cfg.cover),dx,.07,.16,.35);
      box(capPivot,.32,.18,.02,mat(cfg.cover),0,.04,.325,.35);
      const h=new THREE.Group();h.position.set(sd*cfg.x,cfg.y,cfg.z+.02);body.add(h);
      box(h,.30,.16,.20,mat(0x141416),0,.08,.16);
      box(h,.24,.11,.02,lensMat,0,.085,.265);
      for(const dx of[-.055,.055]){const b=cyl(h,.037,.037,.012,lensMat,dx,.085,.278,20);b.rotation.x=Math.PI/2}
      h.rotation.x=.92;
      head.pops.push({h,capPivot});
      glowY=cfg.y+.085;glowZ=cfg.z+.36;
    }else if(cfg.retra){
      const h=new THREE.Group();h.position.set(sd*cfg.x,cfg.y,cfg.z);body.add(h);
      box(h,.30,.15,.18,mat(0x141416),0,0,.10);
      const cover=box(h,.31,.018,.22,mat(cfg.cover),0,.085,.083,-.81);
      box(h,.24,.11,.02,lensMat,0,.005,.195);
      for(const dx of[-.055,.055]){const b=cyl(h,.037,.037,.012,lensMat,dx,.005,.207,20);b.rotation.x=Math.PI/2}
      h.rotation.x=.92;
      head.pops.push({h,cover});
      glowY=cfg.y+.01;glowZ=cfg.z+.28;
    }else{
      box(body,cfg.lensW||.36,.11,.03,lensMat,sd*cfg.x,cfg.y,cfg.z);
    }
    const glow=headGlowSprite(sd*cfg.x,glowY,glowZ);body.add(glow);head.glows.push(glow);
    const spot=new THREE.SpotLight(0xfff0cc,0,90,.48,.65,1);
    spot.position.set(sd*cfg.x,glowY,cfg.z+.15);
    spot.target.position.set(sd*cfg.x*1.9,-.5,cfg.z+26);
    body.add(spot,spot.target);head.spots.push(spot);
  }
  return head;
}
/* 相手車両のライト点灯状態を反映（夕暮れから全車両点灯） */
function applyRivalLights(u,dt){
  if(!u||!u.head)return;
  const on=opt.time!=='day'||opt.weather!=='clear';
  const night=opt.time==='night',dusk=opt.time==='dusk';
  u.head.ang+=clamp((on?1:0)-u.head.ang,-dt*2.2,dt*2.2);
  const a=u.head.ang;
  for(const o of u.head.pops){
    o.h.rotation.x=(1-a)*.92;
    if(o.cover)o.cover.rotation.x=-.81+a*.96;
    if(o.capPivot)o.capPivot.rotation.x=-a*.85;
  }
  for(const m of u.head.lenses){m.opacity=lerp(m.userData.off,1,a);m.color.set(a>.55?0xfffbe0:0x9aa4ac)}
  for(const sp of u.head.glows){sp.material.opacity=a*(night?.9:dusk?.65:.4);
    const sc=.55+a*.2;sp.scale.set(sc,sc*.5,1)}
  for(const l of u.head.spots)l.intensity=a>.55?(night?3.6:dusk?1.4:.6)*a:0;
  const br=u.braking;
  u.tail.color.set(br?0xffffff:on?0xc08080:0x554444);
  const glowT=br?1:on?.55:.1;
  u.brakeGlow=lerp(u.brakeGlow||0,glowT,1-Math.exp(-dt*(glowT>(u.brakeGlow||0)?14:5)));
  for(const sp of u.tailGlows){sp.material.opacity=u.brakeGlow*(night?.7:dusk?.5:.3);
    const sc=.7+u.brakeGlow*.4;sp.scale.set(sc,sc*.48,1)}
}

/* AE86 ボディ: 三面図を0.1mメッシュに重ねてなぞった座標（単位m, z=前後 h=高さ） */
const AE_TRACE={"winF":[[0.644,0.872],[0.428,1.051],[0.204,1.217],[0.086,1.259],[-0.402,1.267],[-0.447,1.22],[-0.499,0.883]],"winR":[[-0.547,1.254],[-0.789,1.249],[-0.995,1.191],[-1.258,1.093],[-1.569,0.954],[-1.516,0.904],[-0.639,0.885]],"door":[[0.705,0.914],[0.736,0.709],[0.731,0.472],[0.692,0.287],[-0.547,0.287],[-0.586,0.419],[-0.605,0.656],[-0.573,0.788],[-0.499,0.88]]};
/* 下半身 [z,半幅,下端,上端] */
const AE_BODY=[[-2.08,.66,.42,.69],[-2.05,.72,.38,.76],[-2.0,.75,.35,.83],[-1.92,.765,.32,.92],[-1.78,.785,.29,.955],[-1.52,.8,.26,.915],[-1.14,.8125,.23,.895],[-.5,.805,.22,.885],[.3,.805,.22,.89],[.69,.81,.23,.938],[.98,.812,.24,.906],[1.26,.8125,.25,.868],[1.51,.805,.26,.828],[1.72,.79,.26,.792],[1.91,.765,.27,.74],[1.98,.745,.28,.705],[2.04,.72,.30,.668],[2.08,.66,.36,.645]];
/* 屋根まわり [z,下の半幅,上の半幅,屋根高]（上へ行くほど内側に傾く） */
const AE_CAB=[[-1.78,.71,.62,.965],[-1.52,.725,.59,1.062],[-1.23,.74,.575,1.183],[-.94,.745,.565,1.273],[-.81,.745,.565,1.298],[-.6,.745,.57,1.316],[-.34,.745,.57,1.325],[-.07,.74,.565,1.318],[.15,.735,.56,1.29],[.32,.73,.575,1.21],[.48,.72,.61,1.092],[.69,.7,.66,.942]];
const AE_YB=.86;
function aeCab(z){let i=0;while(i<AE_CAB.length-2&&z>AE_CAB[i+1][0])i++;const a=AE_CAB[i],b=AE_CAB[i+1],t=clamp((z-a[0])/(b[0]-a[0]),0,1);return[lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)]}
function aeHalf(z){const [wb,wr,yr]=aeCab(z),e=Math.max(AE_YB+.015,yr-.04);return[[wb,AE_YB],[wr,e],[wr*.93,Math.max(e+.006,yr-.012)],[wr*.75,yr+.002],[wr*.4,yr+.008],[0,yr+.01]]}
function aeSideX(z,h){const p=aeHalf(z);return lerp(p[0][0],p[1][0],clamp((h-p[0][1])/(p[1][1]-p[0][1]),0,1))}
function aeTopY(x,z){const p=aeHalf(z),a=Math.abs(x);for(let i=p.length-1;i>0;i--)if(a<=p[i-1][0])return lerp(p[i][1],p[i-1][1],clamp((a-p[i][0])/(p[i-1][0]-p[i][0]),0,1));return p[0][1]}
function aeMesh(pos,idx,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return new THREE.Mesh(g,m)}
function aeRoof(m){
  const pos=[],idx=[],n=60,z0=AE_CAB[0][0],z1=AE_CAB[AE_CAB.length-1][0],R=11;
  for(let i=0;i<=n;i++){const z=lerp(z0,z1,i/n),h=aeHalf(z),ring=h.concat(h.slice(0,-1).reverse().map(([x,y])=>[-x,y]));ring.forEach(([x,y])=>pos.push(x,y,z))}
  for(let i=0;i<n;i++)for(let j=0;j<R-1;j++){const a=i*R+j,c=a+R;idx.push(a,a+1,c,a+1,c+1,c)}
  return aeMesh(pos,idx,m);
}
/* なぞった窓の輪郭を側面に貼る */
function aePanel(pts,s,off,m){
  const v=pts.map(([z,h])=>new THREE.Vector2(z,h)),pos=[],idx=[],N=8;
  for(const t of THREE.ShapeUtils.triangulateShape(v,[])){
    const [a,b,c]=t.map(i=>v[i]),base=pos.length/3,id=(i,j)=>base+i*(N+1)-i*(i-1)/2+j;
    for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++){const z=a.x+(b.x-a.x)*i/N+(c.x-a.x)*j/N,h=a.y+(b.y-a.y)*i/N+(c.y-a.y)*j/N;pos.push(s*(aeSideX(z,h)+off),h,z)}
    for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){idx.push(id(i,j),id(i+1,j),id(i,j+1));if(j<N-i-1)idx.push(id(i+1,j),id(i+1,j+1),id(i,j+1))}
  }
  return aeMesh(pos,idx,m);
}
/* 前後ガラス [z,半幅] の台形を屋根面に貼る */
function aeGlass(z0,w0,z1,w1,m){
  const pos=[],idx=[],n=20,k=16;
  for(let i=0;i<=n;i++){const z=lerp(z0,z1,i/n),w=lerp(w0,w1,i/n);for(let j=0;j<=k;j++){const x=(j/k*2-1)*w;pos.push(x,aeTopY(x,z)+.007,z)}}
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,c=a+k+1;idx.push(a,a+1,c,a+1,c+1,c)}
  return aeMesh(pos,idx,m);
}
const aeRing=(k,z)=>{
  const [,w,yb,yt]=k,c=(y,g)=>Math.max(yb+.02,Math.min(y,yt-g));
  return[[0,yb],[w*.84,yb],[w*.95,yb+.02],[w*.985,c(yb+.07,.2)],[w*.996,c(.4,.17)],[w,c(.475,.15)],[w,c(.512,.13)],[w,c(.56,.11)],[w*.996,c(.66,.09)],[w*.985,yt-.07],[w*.965,yt-.035],[w*.92,yt-.012],[w*.8,yt],[w*.5,yt+.008],[w*.25,yt+.012],[0,yt+.014]].map(([x,y],i)=>{
    if(i>1&&x>w*.8)for(const za of[1.26,-1.14]){const d=Math.abs(z-za);if(d<.345)y=Math.max(y,Math.min(yt-.03,.295+Math.sqrt(.345*.345-d*d)))}
    return[x,y]});
};
function aeText(text,w,h,col,bg){return basic(0xffffff,{map:canvasTex(256,Math.round(256*h/w),(c,cw,ch)=>{c.fillStyle=bg;c.fillRect(0,0,cw,ch);c.fillStyle=col;c.font=`bold ${ch*.75|0}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,cw/2,ch/2,cw*.94)})})}
/* AE86車両モデル: 「1985 Toyota Sprinter Trueno AE86 Project D」by Ddiaz Design（Sketchfab）
   変換データを軽量化（64,584三角形）して埋め込み。車内・ホイール含む。 */
const AE86_MODEL=window.AE86_MODEL;
function ae86B64(s,Type){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Type(u.buffer)}
function makeHachiroku(){
  const car=new THREE.Group(),body=new THREE.Group(),cabin=new THREE.Group(),front=new THREE.Group(),cockpit=new THREE.Group(),interior=new THREE.Group();
  car.add(body);body.add(cabin,front,interior,cockpit);
  const atlas=new THREE.Texture();{const img=new Image();img.onload=()=>{atlas.image=img;atlas.needsUpdate=true};img.src='data:image/jpeg;base64,'+AE86_MODEL.tex}
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
  const carbonTex=new THREE.Texture();{const img=new Image();img.onload=()=>{carbonTex.image=img;carbonTex.needsUpdate=true};img.src='data:image/png;base64,'+AE86_MODEL.carbon}
  carbonTex.wrapS=carbonTex.wrapT=THREE.RepeatWrapping;carbonTex.colorSpace=THREE.SRGBColorSpace;
  const mats=AE86_MODEL.mats.map(([ti,cf])=>{
    const m=new THREE.MeshPhongMaterial({color:new THREE.Color(cf[0],cf[1],cf[2]),shininess:70,specular:0x555555,side:THREE.DoubleSide});
    if(ti===0)m.map=carbonTex;else if(ti>0)m.map=atlas;
    if(cf[3]<.999){m.transparent=true;m.opacity=cf[3];m.depthWrite=false}
    return m});
  const centers={2:[.685,.305,1.278],3:[-.685,.305,1.278],4:[.696,.305,-1.134],5:[-.696,.305,-1.134]};
  const wheelGroups=[2,3,4,5].map(g=>{
    const w=new THREE.Group(),spin=new THREE.Group();w.add(spin);
    w.position.set(...centers[g]);w.userData.spin=spin;car.add(w);return{w,spin,g}});
  for(const p of AE86_MODEL.parts){
    const pos=ae86B64(p.v,Int16Array),nor=ae86B64(p.n,Int8Array),uv=ae86B64(p.u,Uint16Array),idx=ae86B64(p.i,p.w?Uint32Array:Uint16Array);
    const fp=new Float32Array(pos.length),fn=new Float32Array(nor.length),fu=new Float32Array(uv.length);
    for(let i=0;i<pos.length;i++)fp[i]=pos[i]/1000;
    for(let i=0;i<nor.length;i++)fn[i]=nor[i]/127;
    for(let i=0;i<uv.length;i++)fu[i]=uv[i]/65535;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(fp,3));
    g.setAttribute('normal',new THREE.BufferAttribute(fn,3));
    g.setAttribute('uv',new THREE.BufferAttribute(fu,2));
    let index=idx;
    if(p.g===1){
      /* ハンドル二重の解消: モデル車内側の固定ハンドルを取り除き、
         動くコクピット側ハンドルだけを残す（中心(-.34,.80,.34)半径.205の円盤内） */
      const keep=[];
      for(let t=0;t<idx.length;t+=3){
        let cx=0,cy=0,cz=0;
        for(let k=0;k<3;k++){const vi=idx[t+k]*3;cx+=fp[vi]/3;cy+=fp[vi+1]/3;cz+=fp[vi+2]/3}
        const dx=cx+.34,dy=cy-.80,dz=cz-.34;
        const axial=-dy*.295+dz*.955,radial=Math.hypot(dx,dy*.955+dz*.295);
        if(!(Math.abs(axial)<.07&&radial<.205))keep.push(idx[t],idx[t+1],idx[t+2]);
      }
      index=new (p.w?Uint32Array:Uint16Array)(keep);
    }
    g.setIndex(new THREE.BufferAttribute(index,1));
    const mesh=new THREE.Mesh(g,mats[p.m]);
    if(p.g===0)cabin.add(mesh);
    else if(p.g===1)interior.add(mesh);
    else if(p.g>=6)wheelGroups[p.g-6].w.add(mesh);
    else wheelGroups[p.g-2].spin.add(mesh);
  }
  /* ブレーキランプ: レンズの形・区画に合わせた面＋周りのふわっとした発光 */
  const tail=tailLampMat(),tailGlows=[];
  for(const s of[1,-1]){
    const lamp=new THREE.Mesh(new THREE.PlaneGeometry(.40,.095),tail);
    lamp.position.set(s*.475,.705,-2.030);lamp.rotation.set(-.06,Math.PI,0);lamp.scale.x=-s;
    cabin.add(lamp);
    const glow=tailGlowSprite(s*.475,.705,-2.10);cabin.add(glow);tailGlows.push(glow);
  }
  /* リトラクタブルライト: 後端を軸に回転して起き上がる（閉時はカバーがボンネットと面一） */
  const pops=[1,-1].map(s=>{
    const h=new THREE.Group();h.position.set(s*.51,.735,1.74);body.add(h);
    box(h,.26,.15,.17,mat(0x141416),0,0,.095);                       /* ハウジング */
    const cover=box(h,.27,.02,.22,mat(0x111114),0,.085,.083,-.81);               /* カバー */
    const lens=box(h,.22,.105,.02,new THREE.MeshBasicMaterial({color:0x555a60}),0,.005,.185);
    for(const dx of[-.055,.055]){
      const bulb=cyl(h,.037,.037,.012,new THREE.MeshBasicMaterial({color:0xd8dde2}),dx,.005,.197,20);
      bulb.rotation.x=Math.PI/2;
    }
    h.rotation.x=.95;
    const glow=headGlowSprite(s*.51,.745,2.02);body.add(glow);
    return{h,lens,cover,glow,base:.735};
  });
  const rotor=rotorMat();
  /* ブレーキディスクの赤熱表示（モデル入れ替えで消えていた分を復活）。
     スポークの内側に置き、ブレーキで赤く光る。 */
  for(const o of wheelGroups){
    const side=Math.sign(o.w.position.x)||1;
    const disc=new THREE.Mesh(new THREE.RingGeometry(.07,.148,36),rotor);
    disc.rotation.y=side*Math.PI/2;disc.position.x=side*.048;o.spin.add(disc);
  }
  const wheels=wheelGroups.map((o,i)=>({w:o.w,f:i<2?1:0}));
  buildCockpit(cockpit);
  const ud=cockpit.userData;
  body.add(ud.column); /* ハンドルは車外からも車内からも同じ1つだけ見せる */
  car.userData={cabin,front,cockpit,interior,pops,wheels,tail,tailGlows,rotor,sw:ud.sw,arms:ud.arms,lever:ud.lever,wg:ud.wg,gc:ud.gc,gt:ud.gt,setArms:ud.setArms};
  return car;
}

/* ---------- ライバル車両モデル（data/rival-*.js を必要な時だけ読み込む） ---------- */
const RIVAL_MODEL_KEYS={fc:1,fd:1,r32:1,evo:1};
const rivalLoads={};
function ensureRivalModel(key){
  if(!RIVAL_MODEL_KEYS[key])return Promise.resolve(false);
  if(window.RIVAL_MODELS&&RIVAL_MODELS[key])return Promise.resolve(true);
  if(rivalLoads[key])return rivalLoads[key];
  rivalLoads[key]=new Promise(res=>{
    const sc=document.createElement('script');
    sc.src='data/rival-'+key+'.js';
    sc.onload=()=>res(!!(window.RIVAL_MODELS&&RIVAL_MODELS[key]));
    sc.onerror=()=>{delete rivalLoads[key];res(false)};
    document.head.appendChild(sc);
  });
  return rivalLoads[key];
}
function makeRivalModel(key){
  const M=window.RIVAL_MODELS&&RIVAL_MODELS[key];if(!M)return null;
  const car=new THREE.Group(),body=new THREE.Group();car.add(body);
  const atlas=new THREE.Texture();
  {const img=new Image();img.onload=()=>{atlas.image=img;atlas.needsUpdate=true};
   img.src='data:image/jpeg;base64,'+M.tex}
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
  const mats=M.mats.map(([ti,cf])=>{
    const m=new THREE.MeshPhongMaterial({color:new THREE.Color(cf[0],cf[1],cf[2]),
      shininess:70,specular:0x555555,side:THREE.DoubleSide});
    if(ti>=0)m.map=atlas;
    if(cf[3]<.999){m.transparent=true;m.opacity=Math.max(cf[3],.18);m.depthWrite=false}
    return m});
  const wheelGroups=M.centers.map((c,i)=>{
    const w=new THREE.Group(),spin=new THREE.Group();w.add(spin);
    w.position.set(c[0],c[1],c[2]);w.userData.spin=spin;car.add(w);
    return{w,spin,f:i<2?1:0}});
  for(const p of M.parts){
    const pos=ae86B64(p.v,Int16Array),nor=ae86B64(p.n,Int8Array),
          uv=ae86B64(p.u,Uint16Array),idx=ae86B64(p.i,p.w?Uint32Array:Uint16Array);
    const fp=new Float32Array(pos.length),fn=new Float32Array(nor.length),fu=new Float32Array(uv.length);
    for(let i=0;i<pos.length;i++)fp[i]=pos[i]/1000;
    for(let i=0;i<nor.length;i++)fn[i]=nor[i]/127;
    for(let i=0;i<uv.length;i++)fu[i]=uv[i]/65535;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(fp,3));
    g.setAttribute('normal',new THREE.BufferAttribute(fn,3));
    g.setAttribute('uv',new THREE.BufferAttribute(fu,2));
    g.setIndex(new THREE.BufferAttribute(idx,1));
    const mesh=new THREE.Mesh(g,mats[p.m]);
    if(p.g===0)body.add(mesh);else wheelGroups[p.g-1].spin.add(mesh);
  }
  /* 車内を除いた車両は、ガラス越しに空洞が見えないよう暗い内装ブロックを入れる */
  if(key==='r32'||key==='evo'){
    const blk=new THREE.Mesh(new THREE.BoxGeometry(M.dims[1]*.66,M.dims[2]*.40,M.dims[0]*.40),
      new THREE.MeshPhongMaterial({color:0x14151a,shininess:10}));
    blk.position.set(0,M.dims[2]*.60,-M.dims[0]*.03);body.add(blk);
  }
  const tail=tailLampMat(),tailGlows=[],T=M.tail;
  for(const sd of[1,-1]){
    const lamp=new THREE.Mesh(new THREE.PlaneGeometry(T.w,T.h),tail);
    lamp.position.set(sd*T.x,T.y,T.z);lamp.rotation.y=Math.PI;lamp.scale.x=-sd;body.add(lamp);
    const glow=tailGlowSprite(sd*T.x,T.y,T.z-.08);body.add(glow);tailGlows.push(glow);
  }
  const rotor=rotorMat();
  for(const o of wheelGroups){
    const side=Math.sign(o.w.position.x)||1;
    const disc=new THREE.Mesh(new THREE.RingGeometry(.07,.155,36),rotor);
    disc.rotation.y=side*Math.PI/2;disc.position.x=side*.055;o.spin.add(disc);
  }
  const headCfg={
    fc:{retra:1,x:.52,y:.69,z:1.69,cover:0xf4f4f4},
    fd:{retra:1,fdCap:1,x:.52,y:.64,z:1.66,cover:0xf4f4f4},
    r32:{x:.48,y:.63,z:2.08,lensW:.26},
    evo:{x:.48,y:.69,z:1.98,lensW:.26},
  }[key];
  const head=buildHeadlights(body,headCfg);
  car.userData={wheels:wheelGroups,tail,tailGlows,rotor,body,heat:0,brakeGlow:0,head,isModel:true};
  return car;
}
function makeRival(key){
  const model=makeRivalModel(key);if(model)return model;
  const r=RIVALS[key],car=new THREE.Group(),body=new THREE.Group();car.add(body);
  const L=r.L/2,H=r.H,w=r.W/2-.035,zw=L-.75,paint=paintMat(),dark=mat(0x121214);
  const low=r.st==='coupe'||r.st==='open',nose=low?.7:.78;
  const keys=[[-L,w*.82,.42,.8],[-L+.1,w*.93,.32,.9],[-L+.5,w,.28,.91],[-.5,w*.97,.28,.85],[.5,w*.975,.28,.84],[zw,w,.28,.81],[L-.35,w*.95,.29,nose],[L-.1,w*.88,.31,nose-.09],[L,w*.74,.38,nose-.15]];
  const hex='#'+r.col.toString(16).padStart(6,'0');
  body.add(loft(-L,L,keys,bodyRing(.44,[zw,-zw]),(x,y)=>y<.38?0x151517:hex,paint));
  const wb=w*.91;
  if(r.st==='open'){
    body.add(loft(.2,.8,[[.2,wb*.85,wb*.75,1.19],[.35,wb*.9,wb*.78,1.17],[.8,wb*.92,wb*.88,.86]],cabinRing(.83),()=>0x1a2a38,paint));
    for(const s of[1,-1]){const hoop=new THREE.Mesh(new THREE.TorusGeometry(.13,.028,8,20,Math.PI),dark);hoop.position.set(s*.33,.92,-.55);body.add(hoop)}
  }else{
    const rear=r.st==='hatch'?-L+.22:r.st==='sedan'?-1.3:-1.6,top=r.st==='sedan'?-.85:-.6;
    const ck=[[rear,wb*.96,wb*.9,.91],[(rear+top)/2,wb,wb*.82,lerp(.91,H,.68)],[top,wb,wb*.8,H-.035],[-.2,wb,wb*.81,H],[.15,wb,wb*.8,H-.05],[.5,wb,wb*.86,lerp(.85,H,.5)],[.82,wb*.97,wb*.93,.855]];
    body.add(loft(rear,.82,ck,cabinRing(.83),(x,y,z)=>{const k=smoothKeys(ck,z)[3];
      if(y<.875)return 0x101012;
      if(y>k-.012)return z>top&&z<.13?hex:0x1a2a38;
      if(y>k-.075)return hex;
      if(z>-.48&&z<-.37)return 0x101012;
      if(z<top-.15)return hex;
      return 0x1a2a38},paint));
  }
  for(const s of[1,-1]){const m=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),paint.clone());m.material.vertexColors=false;m.material.color.set(r.col);m.scale.set(1.2,.6,.75);m.position.set(s*(w+.08),.92,.6);body.add(m)}
  const rpaint=new THREE.MeshPhongMaterial({color:r.col,shininess:90});
  if(r.wing){const y=r.wing===2?1.14:1.03,bar=cyl(body,.035,.035,r.W-.28,rpaint,0,y,-L+.2,12);bar.rotation.z=Math.PI/2;bar.scale.set(.8,1,3.2);
    for(const s of[1,-1])box(body,.05,y-.86,.1,rpaint,s*(w-.22),(y+.86)/2,-L+.2)}
  const tail=tailLampMat(),tailGlows=[];
  for(const s of[1,-1]){
    const tl=new THREE.Mesh(new THREE.PlaneGeometry(.34,.09),tail);
    tl.position.set(s*(w*.56),.7,-L-.012);tl.rotation.y=Math.PI;tl.scale.x=-s;body.add(tl);
    const glow=tailGlowSprite(s*(w*.56),.7,-L-.09);body.add(glow);tailGlows.push(glow)}
  box(body,.6,.11,.03,dark,0,.45,L+.004);
  const rotor=rotorMat(),wheels=[];for(const [x,z,f] of[[1,1,1],[-1,1,1],[1,-1,0],[-1,-1,0]]){const wh=wheel8(rotor);wh.position.set(x*(r.W/2-.12),.3,z*zw);car.add(wh);wheels.push({w:wh,f})}
  const head=(key==='fc'||key==='fd')
    ?buildHeadlights(body,{retra:1,x:w*.56,y:.66,z:L-.53,cover:r.col})
    :buildHeadlights(body,{x:w*.54,y:nose-.16,z:L-.02,lensW:.30,lensOff:.85});
  car.userData={wheels,tail,tailGlows,rotor,body,heat:0,brakeGlow:0,head};return car;
}
/* ブレーキディスクの赤熱 */
const COLD=new THREE.Color(0x55585c),HOT=new THREE.Color(0xff2a00),GLOW=new THREE.Color(0xff9a20);
function setRotor(m,h){m.color.copy(COLD).lerp(HOT,Math.min(1,h*1.25));if(h>.75)m.color.lerp(GLOW,(h-.75)*4*.35)}
function buildCockpit(cockpit){
  /* ---- コックピット ---- */
  const dash=mat(0x1b1b1f),trim=mat(0x2a2a30),cloth=mat(0x22222a),red=mat(0x9a1515),metal=mat(0x9aa0a8);
  /* メーター */
  const gc=document.createElement('canvas');gc.width=512;gc.height=200;
  const gt=new THREE.CanvasTexture(gc);
  const meter=new THREE.Mesh(new THREE.PlaneGeometry(.325,.127),basic(0xffffff,{map:gt}));
  meter.position.set(-.365,.90,.525);meter.rotation.set(.32,Math.PI,0,'YXZ');cockpit.add(meter);
  box(cockpit,.46,.018,.13,dash,-.36,.992,.56);
  /* ステアリング */
  const column=new THREE.Group();column.position.set(-.36,.76,.36);column.rotation.x=.3;cockpit.add(column);
  const sw=new THREE.Group();column.add(sw);
  sw.add(new THREE.Mesh(new THREE.TorusGeometry(.165,.02,10,36),mat(0x101010)));
  box(sw,.3,.032,.02,metal,0,0,0);box(sw,.032,.15,.02,metal,0,-.075,0);
  const hb=cyl(sw,.045,.045,.04,mat(0x141414),0,0,0,16);hb.rotation.x=Math.PI/2;
  box(sw,.02,.035,.045,red,0,.165,0);
  const skin=mat(0xd9a878),jacket=mat(0x2c3a58),glove=mat(0x262626),arms=[];
  const ball=(r,m,p)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),m);(p||cockpit).add(o);return o};
  for(const s of[1,-1]){
    const hand=new THREE.Group();cockpit.add(hand);
    ball(.03,glove,hand).scale.set(1,.85,1.1);
    for(let f=0;f<4;f++){const fg=new THREE.Mesh(new THREE.CapsuleGeometry(.0085,.032,3,6),skin);fg.position.set((f-1.5)*.016,.012,.028);fg.rotation.x=1.15;hand.add(fg)}
    const th=new THREE.Mesh(new THREE.CapsuleGeometry(.01,.028,3,6),skin);th.position.set(-s*.034,-.008,.012);th.rotation.set(.9,0,s*.6);hand.add(th);
    arms.push({s,hand,upper:cyl(cockpit,.036,.052,1,jacket,0,0,0,12),fore:cyl(cockpit,.024,.038,1,jacket,0,0,0,12),cuff:cyl(cockpit,.027,.027,.035,skin,0,0,0,12),sh:ball(.058,jacket),el:ball(.042,jacket),grab:0});
  }
  /* センターコンソール・シフト */
  const lever=new THREE.Group();lever.position.set(-.03,.58,.14);cockpit.add(lever);
  cyl(lever,.011,.011,.2,metal,0,.1,0);const knob=new THREE.Mesh(new THREE.SphereGeometry(.033,12,10),mat(0x0c0c0c));knob.position.y=.21;lever.add(knob);
  /* カップホルダーと水入り紙コップ */
  const cup=new THREE.Group();cup.position.set(-.02,.685,.33);cockpit.add(cup);
  const holder=new THREE.Mesh(new THREE.TorusGeometry(.048,.008,8,24),dash);holder.rotation.x=Math.PI/2;holder.position.y=-.02;cup.add(holder);
  const paper=new THREE.MeshPhongMaterial({color:0xfbf8f0,side:THREE.DoubleSide,emissive:0x33312c});
  cyl(cup,.047,.033,.12,paper,0,0,0,24,true);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.047,.004,8,28),paper);lip.rotation.x=Math.PI/2;lip.position.y=.06;cup.add(lip);
  const water=new THREE.Mesh(new THREE.CircleGeometry(.042,28),new THREE.MeshPhongMaterial({color:0x5cb8ee,emissive:0x0d3a55,shininess:200,specular:0xffffff,side:THREE.DoubleSide}));
  const wg=new THREE.Group();wg.position.y=.033;water.rotation.x=-Math.PI/2;wg.add(water);cup.add(wg);
  /* シート・ダッシュ等は車両モデルの車内を使用 */
  const A=new V3(),B=new V3(),up=new V3(0,1,0);
  const E=new V3(),S=new V3(),D=new V3(),Q=new V3(),KNOB=new V3();
  const bone=(m,a,b)=>{D.subVectors(b,a);const len=D.length();m.position.copy(a).addScaledVector(D,.5);m.scale.y=len;m.quaternion.setFromUnitVectors(up,D.normalize())};
  /* 2関節の逆運動学: 肩と手の位置から肘を決める */
  const L1=.35,L2=.33;
  const setArms=(steer,shifting,dt)=>{
    sw.rotation.z=-steer;column.updateMatrix();lever.updateMatrix();KNOB.set(0,.235,0).applyMatrix4(lever.matrix);
    for(const a of arms){
      const ang=(a.s>0?.3:Math.PI-.3)-clamp(steer,-1.25,1.25);
      A.set(Math.cos(ang)*.165,Math.sin(ang)*.165,-.022).applyMatrix4(column.matrix);
      /* 左手は変速・サイドのときレバーへ */
      a.grab+=clamp((a.s>0&&shifting?1:0)-a.grab,-(dt||0)*6,(dt||0)*7);
      if(a.grab>0)A.lerp(KNOB,a.grab);
      S.set(-.36+a.s*.21,.9-Math.abs(steer)*.006,-.27+a.grab*.05);
      D.subVectors(A,S);const d=Math.min(D.length(),L1+L2-.004);D.normalize();
      A.copy(S).addScaledVector(D,d);
      const x=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-x*x));
      Q.set(a.s*.75,-.75,0).addScaledVector(D,-Q.dot(D)).normalize();
      E.copy(S).addScaledVector(D,x).addScaledVector(Q,h);
      a.sh.position.copy(S);a.el.position.copy(E);a.hand.position.copy(A);
      bone(a.upper,S,E);
      Q.copy(A).lerp(E,.13);bone(a.fore,E,Q);bone(a.cuff,Q.clone(),A);
    }
  };
  cockpit.userData={sw,column,arms,lever,wg,gc,gt,setArms};
}

/* ---------- 本体 ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
$('view').prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(70,1,.05,1600);
const hemi=new THREE.HemisphereLight(0xffffff,0x444433,1),sun=new THREE.DirectionalLight(0xffffff,.7);sun.position.set(.4,1,.2);scene.add(hemi,sun);
const car=makeHachiroku();scene.add(car);const U=car.userData;
const spots=[1,-1].map(s=>{const l=new THREE.SpotLight(0xfff0cc,0,110,.5,.6,1);l.position.set(s*.52,.8,2.05);l.target.position.set(s*1.4,-.4,28);car.add(l,l.target);return l});
const cabinLight=new THREE.PointLight(0xffc890,0,1.8);cabinLight.position.set(0,1.22,-.05);car.add(cabinLight);
let tailGlowRival=null;

/* 煙 */
const smokeTex=canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});
const smoke=[];for(let i=0;i<110;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);smoke.push({s,life:0,v:new V3()})}
let smokeI=0;
function puff(x,y,z,night,view){const p=smoke[smokeI++%smoke.length];p.life=1;p.s.visible=true;p.s.position.set(x+(Math.random()-.5)*.3,y+.2,z+(Math.random()-.5)*.3);p.v.set((Math.random()-.5),.5+Math.random()*.7,(Math.random()-.5));p.s.material.color.set(night?0x8a8f98:0xeeeeee);p.max=view?.3:.55}
/* 夜のブレーキライト残像: 光の跡が少し残って消える */
const brakeTrail=[];for(let i=0;i<48;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,color:0xff2a18,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sp.visible=false;scene.add(sp);brakeTrail.push({s:sp,life:0})}
let trailI=0;
function spawnBrakeTrail(x,y,z){const p=brakeTrail[trailI++%brakeTrail.length];p.life=1;p.s.visible=true;p.s.position.set(x,y,z);p.s.scale.set(.62,.30,1)}
function updateBrakeTrail(dt){for(const p of brakeTrail){if(p.life<=0)continue;p.life-=dt*1.6;if(p.life<=0){p.s.visible=false;continue}const sc=.62+(1-p.life)*.55;p.s.scale.set(sc,sc*.48,1);p.s.material.opacity=p.life*p.life*.5}}
function updateSmoke(dt){for(const p of smoke){if(p.life<=0)continue;p.life-=dt*.8;if(p.life<=0){p.s.visible=false;continue}p.s.position.addScaledVector(p.v,dt);p.s.scale.setScalar(.5+(1-p.life)*3);p.s.material.opacity=p.life*p.max}}

const opt={weather:'clear',course:'haruna',dir:'down',time:'night',engine:'normal',rival:'fd',trans:'at',assist:'on',demoMode:'fast'};
let T=null,world=null,rival=null,state='menu',demo=true,demoMode='fast',demoJumpCount=0,startupT=0,startupElapsed=0,view=0,time=0,raceT=0,countdown=0,lightsOn=true,popAng=0,msgT=0,chimeT=0,worldKey='';
const P={};

function message(t,d=1.6){$('msg').textContent=t;msgT=d}
function setEnv(){
  const n=opt.time==='night',ev=opt.time==='dusk',w=opt.weather;
  const sky=w==='rain'?(n?0x06080e:ev?0x6a5a62:0x77828e):w==='snow'?(n?0x151a28:ev?0xb89a9c:0xc3ccd8):n?0x070b18:ev?0xe8905a:0x9cc4ea;
  scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,w==='clear'?(n?40:120):w==='rain'?28:20,w==='clear'?(n?240:620):w==='rain'?220:180);
  hemi.intensity=n?.38:ev?.6:.85;hemi.color.set(n?0x7c8cc0:ev?0xffc8a0:0xdfeeff);sun.intensity=n?.1:w==='clear'?(ev?.65:.75):.3;sun.color.set(n?0x93a8e0:ev?0xff9048:0xfff2dc);
  lightsOn=n||ev||w!=='clear';popAng=lightsOn?1:0;
}
function load(isDemo){
  demo=isDemo;demoMode=isDemo?(opt.demoMode||'fast'):demoMode;demoJumpCount=0;
  const key=[opt.course,opt.dir,opt.time,opt.weather].join();
  if(key!==worldKey){
    if(world){scene.remove(world);world.traverse(o=>{o.geometry&&o.geometry.dispose()})}
    T=buildTrack(opt.course,opt.dir);world=buildWorld(T,opt.time==='night');scene.add(world);worldKey=key;
  }
  setEnv();
  marks.material.color.set(opt.weather==='snow'?0x5d6878:0x020202);marks.material.opacity=opt.weather==='snow'?.6:.78;
  if(rival){scene.remove(rival.m);rival=null}
  const rk=isDemo?(demoMode==='show'?(opt.rival&&opt.rival!=='none'?opt.rival:'fd'):'none'):opt.rival;
  if(rk&&rk!=='none'){const battle=isDemo&&demoMode==='show';rival={key:rk,d:RIVALS[rk],m:makeRival(rk),s:battle?54:40,e:-1.8,v:battle?9:0,yaw:0,done:0};scene.add(rival.m);poseRival(0);ensureRivalModel(rk).then(ok=>{if(ok&&rival&&rival.key===rk&&!(rival.m.userData&&rival.m.userData.isModel)){const old=rival.m,nm=makeRival(rk);nm.visible=old.visible;scene.remove(old);scene.add(nm);rival.m=nm;poseRival(0)}})}
  if(isDemo){buildPlan();buildShowSegments()}
  const q=trackPos(T,40,isDemo?PLAN.e[20]:1.8);
  Object.assign(P,{x:q.x,z:q.z,y:q.y,h:q.h,vl:0,vt:0,r:0,steer:0,rpm:1500,gear:0,boost:0,idx:q.i,s:40,e:isDemo?PLAN.e[20]:1.8,eOff:0,throttle:0,brake:0,skid:0,drift:0,gutter:false,gLat:0,gLon:0,feint:0,lastDir:0,lastDirT:0,shiftT:0,score:0,topSpeed:0,slip:0,done:0,demoYaw:0,demoVelAng:0,demoGY:0,demoE:1.5,demoDriftAng:0,demoTech:'',roll:0,pitch:0,pitchV:0,rev:false,heat:0});
  rec=[];$('result').style.display='none';
  smoke.forEach(p=>{p.life=0;p.s.visible=false});
  clearMarks();setupJumps();P.jump=null;P.als=0;camN=0;camT=4.2;camFix=null;manual=false;
  raceT=0;countdown=isDemo?0:4;state='run';
  if(isDemo)starter.visible=false;else placeStarter();
  if(isDemo){P.v=0}
  Snd.setSong(opt.course,rk==='none'?null:rk);
  prepareMap();camInit=true;
  $('demoTag').style.display=isDemo?'block':'none';
}

/* ---------- 入力 ---------- */
const keys={},touch={};
addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(!e.repeat)action(e.code);keys[e.code]=true});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
function action(code){
  if(state==='startup'){endStartupDemo();return}
  if(state==='menu')return;
  if(code==='Escape')return toMenu();
  if(code==='KeyJ'){const z=jumpZone();if(z&&!demo&&countdown<=0&&state==='run'&&Math.hypot(P.vl,P.vt)>8)startJump(z);return}
  if(code==='KeyV')cycleView();
  if(code==='KeyL'){lightsOn=!lightsOn;message(lightsOn?'ライト点灯':'ライト消灯',1)}
  if(code==='KeyB'){Snd.bgmOn=!Snd.bgmOn;message('BGM '+(Snd.bgmOn?'ON':'OFF'),1)}
  if(code==='KeyR'){if(state==='result'||state==='replay')begin(false);else if(demo)load(true);else respawn()}
  if(code==='KeyZ'&&!demo&&state==='run'){if(Math.hypot(P.vl,P.vt)<3){P.rev=!P.rev;P.gear=0;message(P.rev?'バックギア':'前進ギア',1)}else message('停車してから切り替え',1)}
  if(code==='KeyQ')shift(-1);if(code==='KeyE')shift(1);
}
function shift(d){if(opt.trans!=='mt'||demo||P.rev)return;const g=clamp(P.gear+d,0,4);if(g!==P.gear){P.gear=g;P.shiftT=.18}}
let padPrev=[];
function input(){
  const k=c=>keys[c]||touch[c];
  let st=(k('ArrowLeft')||k('KeyA')?1:0)-(k('ArrowRight')||k('KeyD')?1:0),th=k('ArrowUp')||k('KeyW')?1:0,br=k('ArrowDown')||k('KeyS')?1:0,hb=k('Space')?1:0;
  const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(g=>g);
  if(gp){
    const b=i=>gp.buttons[i]?gp.buttons[i].value:0,ax=gp.axes[0]||0;
    if(Math.abs(ax)>.12)st=-ax;
    if(b(14)>.5&&!padPrev[14])action('KeyZ');padPrev[14]=b(14)>.5;th=Math.max(th,b(7),b(0));br=Math.max(br,b(6),b(1));hb=Math.max(hb,b(2));
    [[4,'KeyQ'],[5,'KeyE'],[3,'KeyV'],[12,'KeyL'],[13,'KeyB'],[8,'KeyJ'],[9,'Escape']].forEach(([i,c])=>{if(b(i)>.5&&!padPrev[i])action(c);padPrev[i]=b(i)>.5});
  }
  if(stick.id!==null)st=-stick.v;
  return{st,th,br,hb};
}

/* ---------- 走行 ---------- */
function locate(){
  const pts=T.pts;let bi=P.idx,bd=1e18;
  for(let i=Math.max(0,P.idx-12);i<=Math.min(pts.length-1,P.idx+12);i++){const d=(pts[i].x-P.x)**2+(pts[i].z-P.z)**2;if(d<bd){bd=d;bi=i}}
  P.idx=bi;const p=pts[bi],dx=P.x-p.x,dz=P.z-p.z;
  const along=dx*Math.sin(p.h)+dz*Math.cos(p.h);
  P.s=clamp(bi*T.DS+along,0,T.len);P.e=dx*Math.cos(p.h)-dz*Math.sin(p.h);
  return p;
}
function respawn(){if(P.jump)return;const q=trackPos(T,Math.max(40,P.s-6),0);Object.assign(P,{x:q.x,z:q.z,h:q.h,vl:0,vt:0,r:0,idx:q.i});camInit=true}
function engineUpdate(dt,th){
  if(P.rev)P.gear=0;
  const E=ENGINES[opt.engine],ratio=GEARS[P.gear]*FINAL;
  let rpm=Math.abs(P.vl)/WR*ratio*60/(2*Math.PI);
  if(P.gear===0&&rpm<4500*th+1200)rpm=1200+th*3300+rpm*.25;
  rpm=clamp(rpm+P.drift*th*1600,1000,E.limit);
  P.rpm=lerp(P.rpm,rpm,1-Math.exp(-dt*18));
  if((opt.trans==='at'||demo)&&!P.rev){
    if(P.shiftT<=0){
      const up=th>.5?10400:7600;
      if(P.rpm>up&&P.gear<4&&P.drift<.3){P.gear++;P.shiftT=.3}
      else if(P.gear>0&&Math.abs(P.vl)/WR*GEARS[P.gear-1]*FINAL*9.55<(th>.5?8800:5500)){P.gear--;P.shiftT=.3}
    }
  }
  if(E.boost){
    const target=th>.5&&P.rpm>3800?1:0;
    if(th<.2&&P.boost>.5&&P.rpm>3500&&!(P.als>0)){P.als=1.3;P.popT=0;P.boost*=.8;Snd.blowoff()}
    if(th>.5)P.als=0;
    P.boost=lerp(P.boost,target,1-Math.exp(-dt*(target?1.5:P.als>0?.6:5)));
  }else P.boost=0;
  let tq=torqueAt(E,P.rpm)*(1+(E.boost||0)*P.boost);
  if(P.rpm>E.limit-80)tq*=.15;
  return tq*th*ratio*.9/WR*(P.shiftT>.14?.2:1);
}
function physics(dt,inp){
  const E=ENGINES[opt.engine],m=E.mass+60,a=1.18,b=1.22,Iz=m*1.25;
  const p=locate();
  const speed=Math.hypot(P.vl,P.vt);
  const reverse=!!P.rev;
  let th=inp.th,br=inp.br;
  P.throttle=th;P.brake=br;
  const maxSt=.62/(1+speed/30);
  P.steer+=clamp(inp.st*maxSt-P.steer,-dt*2.6,dt*2.6);
  /* 慣性ドリフト: 素早い切り返し */
  const d=Math.sign(inp.st);
  if(d&&d!==P.lastDir){if(P.lastDir&&time-P.lastDirT<.6&&speed>13){P.feint=.9;message('フェイント！',.7)}P.lastDir=d}
  if(d)P.lastDirT=time;
  P.feint=Math.max(0,P.feint-dt);
  const beta=Math.atan2(P.vt,Math.max(Math.abs(P.vl),1));
  let delta=P.steer;
  if(opt.assist==='on'&&speed>6)delta+=clamp(beta*.75,-.55,.55);
  delta=clamp(delta,-.75,.75);
  let Fx=engineUpdate(dt,th);
  Fx=Math.min(Fx,m*9.81*WEATHER[opt.weather].mu*.72);
  if(reverse)Fx=th&&P.vl>-8?-3200:0;
  const resist=(.42*P.vl*Math.abs(P.vl)+140*Math.sign(P.vl));
  const brakeF=br*m*9.5*WEATHER[opt.weather].mu*Math.sign(P.vl)*(Math.abs(P.vl)>.3?1:0);
  const along=Math.cos(wrapA(P.h-p.h));
  const slopeA=-9.81*p.slope*along;
  /* 荷重移動 */
  const shiftW=clamp(-P.gLon*.022,-.2,.22);
  const Nf=m*9.81*(.52+shiftW),Nr=m*9.81*(.48-shiftW);
  /* 溝走り: コーナー内側のタイヤを側溝に引っ掛ける */
  const k=T.pts[Math.min(T.pts.length-1,P.idx+2)].k,inner=Math.sign(k);
  const gut=Math.abs(k)>.008&&P.e*inner>ROAD_HW-1.45&&speed>10&&Math.abs(wrapA(P.h-p.h))<.9;
  P.gutter=gut;
  const wmu=WEATHER[opt.weather].mu;let muF=1.25*wmu,muR=1.22*wmu;
  if(gut){muF*=1.55;muR*=1.55}
  if(inp.hb){muR*=.42}
  if(P.feint>0)muR*=.66;
  if(!th&&Math.abs(P.steer)>maxSt*.6&&speed>14)muR*=.86;
  const driveUse=clamp(Math.abs(Fx)/(muR*Nr),0,1);
  const vlA=Math.max(Math.abs(P.vl),3);
  const aF=Math.atan2(P.vt+a*P.r,vlA)-delta*Math.sign(P.vl||1),aR=Math.atan2(P.vt-b*P.r,vlA);
  const Ff=-muF*Nf*Math.tanh(aF/.085),Fr=-muR*Nr*Math.tanh(aR/.09)*Math.sqrt(1-.62*driveUse*driveUse)-(inp.hb?0:0);
  const ax=(Fx-resist-brakeF-(inp.hb?m*2.5*Math.sign(P.vl):0))/m+slopeA;
  const ay=(Ff*Math.cos(delta)+Fr)/m;
  const oldVl=P.vl;
  P.vl+=(ax+P.vt*P.r-Ff*Math.sin(delta)/m*.35)*dt;
  P.vt+=(ay-P.vl*P.r)*dt;
  P.r+=(a*Ff*Math.cos(delta)-b*Fr)/Iz*dt;
  P.r*=Math.exp(-dt*(opt.assist==='on'?1.6:.5));
  if((br||!th)&&oldVl*P.vl<0&&br)P.vl=0;
  if(br&&Math.abs(P.vl)<.6){P.vl=0;P.vt*=.8}
  /* 低速は素直に曲がる */
  const low=clamp(1-(speed-2)/5,0,1);
  if(low>0){P.r=lerp(P.r,P.vl*Math.tan(P.steer)/(a+b),low);P.vt*=1-low*.3}
  /* スピン防止の補助 */
  if(opt.assist==='on'&&Math.abs(P.vt)>Math.abs(P.vl)*.85&&speed>5){P.vt*=Math.exp(-dt*3);P.r*=Math.exp(-dt*3)}
  if(gut){
    const pull=Math.exp(-dt*3);P.vt*=pull;
    const hold=inner*(ROAD_HW-1.0),err=P.e-hold;
    if(Math.abs(err)<.6){P.x-=Math.cos(p.h)*err*dt*3;P.z+=Math.sin(p.h)*err*dt*3}
  }
  P.gLon=lerp(P.gLon,ax,.12);P.gLat=lerp(P.gLat,ay,.12);
  P.h=wrapA(P.h+P.r*dt);
  const sh=Math.sin(P.h),ch=Math.cos(P.h);
  P.x+=(sh*P.vl+ch*P.vt)*dt;P.z+=(ch*P.vl-sh*P.vt)*dt;
  /* ガードレール */
  const q=locate(),limit=ROAD_HW-.25;
  if(Math.abs(P.e)>limit){
    const s=Math.sign(P.e),lx=Math.cos(q.h),lz=-Math.sin(q.h),over=Math.abs(P.e)-limit;
    P.x-=lx*s*over;P.z-=lz*s*over;
    let wx=sh*P.vl+ch*P.vt,wz=ch*P.vl-sh*P.vt;const vn=(wx*lx+wz*lz)*s;
    if(vn>0){wx-=lx*s*vn*1.25;wz-=lz*s*vn*1.25;const loss=clamp(1-vn*.025,.6,1);wx*=loss;wz*=loss;
      P.vl=wx*sh+wz*ch;P.vt=wx*ch-wz*sh;P.r*=.5;if(vn>2){Snd.crash(vn);message('接触！',.6)}
      const err=wrapA(q.h-P.h);if(Math.abs(err)<1.4)P.h+=err*clamp(vn*.03,0,.25);
    }
  }
  if(P.s<8&&P.vl<0){P.vl=0}
  const ang=Math.abs(Math.atan2(P.vt,Math.max(Math.abs(P.vl),1)));
  P.slip=ang;
  P.drift=(speed>9&&ang>.14&&!gut)?clamp((ang-.14)*5,0,1):0;
  const wheelspin=th&&P.gear===0&&speed<9&&Fx>muR*Nr*.55;
  P.skid=Math.max(P.drift,wheelspin?.7:0,inp.hb&&speed>6?.8:0,br&&speed>22?.3:0,speed>12&&Math.abs(aF)>.2?.35:0);
  if(P.drift>.2)P.score+=P.drift*speed*dt*10;
  if(gut)P.score+=speed*dt*6;
  P.y=trackPos(T,P.s,0).y-(gut?.07:0);
}

/* ---------- デモ自動走行 ---------- */
function cornerAt(s){const i=clamp(Math.round(s/T.DS),0,T.pts.length-1);return T.pts[i].k}
function aiSpeed(s,g,vmax){
  const wm=WEATHER[opt.weather].mu;g*=wm;let v=vmax;
  for(let d=0;d<90;d+=6){const k=Math.abs(cornerAt(s+d));if(k>.004){const vc=Math.sqrt(9.81*g/k);v=Math.min(v,Math.sqrt(vc*vc+2*8*wm*d))}}
  return v;
}
/* 理想ライン: 曲がりが最も緩くなる走行位置と、その限界速度を事前に計算する */
let PLAN=null;
function buildPlan(){
  const N=T.pts.length,LIM=ROAD_HW-1.15,e=new Float64Array(N),nx=T.pts.map(p=>Math.cos(p.h)),nz=T.pts.map(p=>-Math.sin(p.h));
  const X=i=>T.pts[i].x+nx[i]*e[i],Z=i=>T.pts[i].z+nz[i]*e[i];
  for(const [st,it] of[[8,500],[4,400],[2,300],[1,300]]){
    for(let n=0;n<it;n++)for(let i=2*st;i<N-2*st;i+=st){
      const a=i-2*st,b=i-st,c=i+st,d=i+2*st;
      const tx=(4*(X(b)+X(c))-X(a)-X(d))/6,tz=(4*(Z(b)+Z(c))-Z(a)-Z(d))/6;
      e[i]=clamp(e[i]+((tx-X(i))*nx[i]+(tz-Z(i))*nz[i])*1.3,-LIM,LIM);
    }
    if(st>1)for(let i=0;i<N;i++){const a=i-i%st,b=Math.min(N-1,a+st);if(i!==a&&i!==b)e[i]=lerp(e[a],e[b],(i-a)/st)}
  }
  const L=[],K=[],V=[],wm=WEATHER[opt.weather].mu;
  for(let i=0;i<N;i++){
    const j=Math.min(N-1,i+1);L[i]=i<N-1?Math.hypot(X(j)-X(i),Z(j)-Z(i)):T.DS;
    const a=Math.max(0,i-2),c=Math.min(N-1,i+2);
    const ax=X(i)-X(a),az=Z(i)-Z(a),bx=X(c)-X(i),bz=Z(c)-Z(i),la=Math.hypot(ax,az),lb=Math.hypot(bx,bz);
    K[i]=la&&lb?wrapA(Math.atan2(bx,bz)-Math.atan2(ax,az))/((la+lb)/2):0;
    V[i]=Math.min(90,Math.sqrt(9.81*1.18*wm/Math.max(1e-4,Math.abs(K[i]))));
  }
  for(let i=N-2;i>=0;i--)V[i]=Math.min(V[i],Math.sqrt(V[i+1]**2+2*Math.max(2,8.8*wm+9.81*T.pts[i].slope)*L[i]));
  PLAN={e,L,K,V};
}
function planAt(a,s){const f=clamp(s/T.DS,0,a.length-1.001),i=Math.floor(f);return lerp(a[i],a[i+1],f-i)}
/* 魅せるデモ用: コーナーごとにドリフト／溝落とし／バトルを割り当てる */
let SHOW_SEGMENTS=[];
function buildShowSegments(){
  SHOW_SEGMENTS=[];let start=-1,maxK=0,sign=0;
  const flush=end=>{
    if(start<0)return;
    const a=start*T.DS,b=end*T.DS;
    if(b-a>=24&&maxK>=.014){
      const n=SHOW_SEGMENTS.length;
      const tech=maxK>=.04?(n%2?'gutter':'drift'):maxK>=.02?'drift':'battle';
      SHOW_SEGMENTS.push({a,b,sign,maxK,tech});
    }
    start=-1;maxK=0;sign=0;
  };
  for(let i=0;i<T.pts.length;i++){
    const k=T.pts[i].k;
    if(Math.abs(k)>=.012){
      if(start<0){start=i;sign=Math.sign(k);maxK=Math.abs(k)}
      else if(Math.sign(k)!==sign&&Math.abs(k)>.02){flush(i-1);start=i;sign=Math.sign(k);maxK=Math.abs(k)}
      else maxK=Math.max(maxK,Math.abs(k));
    }else if(start>=0){
      let j=i;while(j<T.pts.length&&Math.abs(T.pts[j].k)<.012)j++;
      if((j-i)*T.DS>34||j>=T.pts.length)flush(i-1);
    }
  }
  flush(T.pts.length-1);
  /* 両方の見せ場が必ず出るよう、偏ったら後半を振り替える */
  if(SHOW_SEGMENTS.length>2&&!SHOW_SEGMENTS.some(x=>x.tech==='gutter'))SHOW_SEGMENTS[SHOW_SEGMENTS.length-1].tech='gutter';
  if(SHOW_SEGMENTS.length>2&&!SHOW_SEGMENTS.some(x=>x.tech==='drift'))SHOW_SEGMENTS[0].tech='drift';
  /* ドリフト区間の半分は慣性ドリフト（逆へ切ってから切り返す）にする。
     最初のドリフト区間から慣性を見せ、通常ドリフトと交互に出す。 */
  const drifts=SHOW_SEGMENTS.filter(x=>x.tech==='drift');
  if(drifts.length>1)drifts.forEach((x,i)=>{if(i%2===0)x.tech='inertia'});
  else if(drifts.length===1){
    const b=SHOW_SEGMENTS.filter(x=>x.tech==='battle').sort((p,q)=>q.maxK-p.maxK)[0];
    if(b)b.tech='inertia';
  }
}
const smooth01=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
/* そのエンジンで出せる最大加速度（一番有利なギヤを選ぶ） */
function maxAccel(v,slope){
  const E=ENGINES[opt.engine],m=E.mass+60;let F=0;
  GEARS.forEach((g,n)=>{const ratio=g*FINAL;let rpm=v/WR*ratio*9.55;if(n===0)rpm=Math.max(rpm,5700);if(rpm<E.limit-80)F=Math.max(F,torqueAt(E,rpm)*(1+(E.boost||0))*ratio*.9/WR)});
  F=Math.min(F,m*9.81*WEATHER[opt.weather].mu*.72);
  return(F-.42*v*v-140)/m-9.81*slope;
}
/* 車体の横方向の張り出し（中心から端まで）。ヨーが付くほど大きくなる */
const carExtent=(yaw,hw,hl)=>hw*Math.abs(Math.cos(yaw))+hl*Math.abs(Math.sin(yaw));
/* AE86がガードレール（横位置±4.75、反射板は±4.64）に当たらない中心位置の上限 */
const aeSafeE=yaw=>4.45-Math.max(carExtent(yaw,.8125,2.08),carExtent(yaw,.935,.53));
/* 相手と当たらないために必要な中心同士の横間隔 */
const needSep=(yawP,yawR)=>Math.max(carExtent(yawP,.8125,2.08),carExtent(yawP,.935,.53))
  +carExtent(yawR,rival?rival.d.W/2:.88,rival?rival.d.L/2:2.15)+.45;
function demoDrive(dt){
  const i=clamp(Math.round(P.s/T.DS),0,T.pts.length-1),slope=T.pts[i].slope;
  const show=demoMode==='show';
  const seg=show?SHOW_SEGMENTS.find(x=>P.s>=x.a-(x.tech==='inertia'?62:42)&&P.s<=x.b+30):null;
  let speedFactor=1;
  if(seg&&seg.tech==='drift')speedFactor=.93;
  if(seg&&seg.tech==='inertia')speedFactor=.96; /* 速度を乗せたまま入る */
  if(seg&&seg.tech==='gutter')speedFactor=.99;
  let desired=Math.max(3,planAt(PLAN.V,P.s)*speedFactor);
  const old=P.v;
  /* バトルはもたもたしない: 相手が前にいたら減速して付いていかず、
     横の間隔を早めに取って一気に追い越す（間隔は下のライン調整で確保） */
  if(show&&rival){
    const rel=rival.s-P.s;
    if(rel>-8&&rel<42)desired*=1.05;
  }
  const v=show?clamp(desired,old-13*dt,old+Math.max(1,maxAccel(old,slope))*dt)
              :Math.max(3,Math.min(desired,old+maxAccel(old,slope)*dt));
  const dv=v-old;P.v=v;
  P.throttle=dv>-dt?1:0;P.brake=dv<-dt*3?1:0;
  const ds=v*dt*T.DS/Math.max(.5,planAt(PLAN.L,P.s));
  P.s+=ds;
  P.eOff*=Math.exp(-dt*2.5);
  let targetE=clamp(planAt(PLAN.e,P.s)+P.eOff,-ROAD_HW+1.1,ROAD_HW-1.1);
  let driftAng=0,gutter=false,tech='';
  if(show&&seg){
    const sign=seg.sign,u=clamp((P.s-seg.a)/Math.max(1,seg.b-seg.a),0,1);
    if(seg.tech==='drift'){
      /* 外側から切り込み、内側をなめて外へ。車体は進行方向より内側を向く */
      const entry=smooth01((P.s-(seg.a-34))/34),apex=smooth01((u-.18)/.34),exit=smooth01((P.s-(seg.b-8))/34);
      let line=lerp(targetE,-sign*2.45,entry);
      line=lerp(line,sign*1.85,apex);
      line=lerp(line,-sign*1.55,exit);
      targetE=line;
      const env=smooth01((P.s-(seg.a-10))/24)*(1-smooth01((P.s-(seg.b-4))/30));
      /* 実車のスリップ角の範囲（約18〜25度）に抑える */
      driftAng=sign*clamp(.27+seg.maxK*2.1,.31,.44)*env;
      tech=env>.25?'ドリフト！':entry>.35?'フェイント！':'バトル！';
    }else if(seg.tech==='inertia'){
      /* 慣性ドリフト: 速度を乗せて一度逆へ切り（フェイント）、
         すぐコーナー側へ切り返してリアを振り出す。
         1) 逆切り: 車体はコーナーと逆を向き、ラインは内側へ寄せる
         2) 切り返し: 外側へ振ってから内側をなめ、大きなスリップ角で回る */
      const feint=smooth01((P.s-(seg.a-58))/30);          /* 逆切りへ入る */
      const flick=smooth01((P.s-(seg.a-26))/22);          /* 切り返し */
      const apex=smooth01((u-.14)/.34),exit=smooth01((P.s-(seg.b-8))/34);
      let line=lerp(targetE,sign*1.55,feint*(1-flick));  /* まず内側へ寄せる */
      line=lerp(line,-sign*2.45,flick*(1-apex));          /* 振って外側へ */
      line=lerp(line,sign*1.85,apex);                     /* 内側をなめる */
      line=lerp(line,-sign*1.55,exit);
      targetE=line;
      const env=smooth01((P.s-(seg.a-14))/22)*(1-smooth01((P.s-(seg.b-4))/30));
      const swing=feint*(1-flick);                        /* 逆向きの振り */
      driftAng=sign*(clamp(.30+seg.maxK*2.2,.34,.46)*env-.24*swing);
      tech=flick>.35?'慣性ドリフト！':feint>.3?'フェイント！':'バトル！';
    }else if(seg.tech==='gutter'){
      /* 内側の溝へタイヤを落として、そのままコーナーを回る。車体はほぼ接線方向 */
      const inn=smooth01((P.s-(seg.a-30))/30),out=smooth01((P.s-(seg.b+2))/26);
      targetE=lerp(lerp(targetE,sign*(ROAD_HW-1.0),inn),targetE,out);
      gutter=P.s>=seg.a-4&&P.s<=seg.b+8&&Math.abs(targetE)>ROAD_HW-1.45;
      driftAng=sign*.05*smooth01((P.s-seg.a)/18)*(1-out);
      tech=gutter?'溝落とし！':'バトル！';
    }else{
      tech='バトル！';
    }
  }
  if(show&&rival){
    const rel=rival.s-P.s,need=needSep(driftAng,rival.yaw);
    if(rel>-8&&rel<55&&tech!=='溝落とし！'){
      /* 追い越し側の間隔を早めに取って一気に抜く。抜いた後はラインを邪魔しない
         （相手は後ろから追い上げる側が間隔を取る） */
      let side=targetE>=rival.e?1:-1,want=rival.e+side*need;
      if(Math.abs(want)>aeSafeE(driftAng)){side=-side;want=rival.e+side*need}
      targetE=lerp(targetE,want,Math.abs(rel)<16?.9:seg&&(seg.tech==='drift'||seg.tech==='inertia')?.45:.65);
      if(Math.abs(rel)<20&&(targetE-rival.e)*side<need)targetE=want;
    }
    if(!tech||tech==='バトル！')tech=rel>8?'追走バトル！':rel>-6?'追い越し！':'相手は後ろから追走！';
    /* 相手が溝を塞いでいる間は溝に入らず、空いてから入る */
    if(gutter&&Math.abs(targetE)<=ROAD_HW-1.45){gutter=false;tech='バトル！'}
  }
  /* ガードレールに当たらない範囲へ目標ライン自体を収める */
  const safeT=show?Math.min(3.2,aeSafeE(driftAng)):ROAD_HW-.95;
  targetE=clamp(targetE,-safeT,safeT);
  let e=show?P.e+clamp(targetE-P.e,-dt*3.4,dt*3.4):targetE;
  /* 車体の向き = 実際に進んでいる方向 + ドリフトのスリップ角。
     理想ラインの傾きで向きを決めると、進む方向と食い違って変な方向を向く */
  const velAng=clamp(Math.atan2(e-P.e,Math.max(.4,ds)),-.35,.35);
  P.demoVelAng=lerp(P.demoVelAng||0,velAng,1-Math.exp(-dt*7));
  const yawT=clamp(P.demoVelAng+driftAng,-.5,.5);
  const yawRate=seg&&seg.tech==='inertia'?3.6:2.4;
  const yaw=show?P.demoYaw+clamp(yawT-P.demoYaw,-dt*yawRate,dt*yawRate):yawT;
  if(show){const safe=aeSafeE(yaw);e=clamp(e,-safe,safe)}
  P.demoE=P.e=e;P.demoTargetE=targetE;P.demoYaw=yaw;P.demoDriftAng=driftAng;P.demoTech=tech;
  P.idx=clamp(Math.round(P.s/T.DS),0,T.pts.length-1);
  const q=trackPos(T,P.s,e),oh=P.h,k=planAt(PLAN.K,P.s);
  /* 溝への落ち込みは滑らかに（車体の上下動を抑える） */
  P.demoGY=lerp(P.demoGY||0,gutter?-.05:0,1-Math.exp(-dt*5));
  P.x=q.x;P.y=q.y+P.demoGY;P.z=q.z;P.h=wrapA(q.h+yaw);P.r=wrapA(P.h-oh)/dt;
  P.vl=v*Math.cos(driftAng);P.vt=-v*Math.sin(driftAng);
  P.gutter=gutter;
  P.drift=show?clamp(Math.abs(driftAng)*2.1,0,1):0;
  P.skid=Math.max(P.drift>.25?.82:0,P.brake&&v>22?.3:0);
  if(P.drift>.2)P.score+=P.drift*v*dt*10;
  if(gutter)P.score+=v*dt*6;
  P.gLat=clamp(v*v*k,-12,12);P.gLon=dv/dt;
  P.steer=clamp(Math.atan(2.4*k)-Math.sign(driftAng)*Math.abs(driftAng)*.55,-.55,.55);
  engineUpdate(dt,P.throttle);
  $('caption').textContent=show?(tech||'バトル！'):(P.brake?'ブレーキング':'理想ライン');
  if(!P.done){raceT+=dt;if(P.s>=T.len-60){P.done=1;message('デモのラップ '+fmt(raceT),4)}}
  if(P.s>T.len-50)load(true);
}
/* 魅せるデモの最終安全策: 車体同士が近づき過ぎたら、横へ少しずつ離す */
function obbDist(ax,az,ah,ahw,ahl,bx,bz,bh,bhw,bhl){
  const corner=(cx,cz,h,hw,hl)=>[[hw,hl],[-hw,hl],[-hw,-hl],[hw,-hl]]
    .map(([lx,lz])=>[cx+Math.cos(h)*lx+Math.sin(h)*lz,cz-Math.sin(h)*lx+Math.cos(h)*lz]);
  const A=corner(ax,az,ah,ahw,ahl),B=corner(bx,bz,bh,bhw,bhl),axes=[];
  for(const Q of[A,B])for(let j=0;j<2;j++){const ex=Q[(j+1)%4][0]-Q[j][0],ez=Q[(j+1)%4][1]-Q[j][1],l=Math.hypot(ex,ez)||1;axes.push([-ez/l,ex/l])}
  let pen=1e9;
  for(const[ux,uz]of axes){
    const pa=A.map(q=>q[0]*ux+q[1]*uz),pb=B.map(q=>q[0]*ux+q[1]*uz);
    const ov=Math.min(Math.max(...pa),Math.max(...pb))-Math.max(Math.min(...pa),Math.min(...pb));
    if(ov<0){
      const ptSeg=(q,a,b)=>{const vx=b[0]-a[0],vz=b[1]-a[1],wx=q[0]-a[0],wz=q[1]-a[1];
        const t=clamp((wx*vx+wz*vz)/((vx*vx+vz*vz)||1),0,1);return Math.hypot(wx-vx*t,wz-vz*t)};
      let d=1e9;
      for(let m=0;m<4;m++)for(let n=0;n<4;n++)
        d=Math.min(d,ptSeg(A[m],B[n],B[(n+1)%4]),ptSeg(B[n],A[m],A[(m+1)%4]));
      return d;
    }
    pen=Math.min(pen,ov);
  }
  return -pen;
}
function resolveShowContact(dt){
  if(!rival||P.jump)return;
  const R=rival,q=trackPos(T,R.s,R.e);
  const d=obbDist(P.x,P.z,P.h,.8125,2.08,q.x,q.z,q.h+R.yaw,R.d.W/2,R.d.L/2);
  if(d>=.38)return;
  const side=P.e>=R.e?1:-1,move=Math.min(.38-d,dt*4);
  const safeP=aeSafeE(P.demoYaw),safeR=Math.min(2.8,4.45-carExtent(R.yaw,R.d.W/2,R.d.L/2));
  const pe=clamp(P.e+side*move*.5,-safeP,safeP),re=clamp(R.e-side*move*.5,-safeR,safeR);
  const rest=move-Math.abs(pe-P.e)-Math.abs(re-R.e);
  P.e=rest>0?clamp(pe+side*rest,-safeP,safeP):pe;
  R.e=rest>0&&Math.abs(P.e-pe)<rest?clamp(re-side*(rest-Math.abs(P.e-pe)),-safeR,safeR):re;
  P.demoE=P.e;
  const pq=trackPos(T,P.s,P.e);P.x=pq.x;P.z=pq.z;
  poseRival(0);
}
/* ---------- 相手車両 ---------- */
function poseRival(dt){
  const R=rival,q=trackPos(T,R.s,R.e),k=q.k;
  const yawT=R.v>14&&Math.abs(k)>.03&&(R.d.st==='coupe'||R.d.st==='hatch'||R.d.st==='open')?Math.sign(k)*.28:0;
  R.yaw+=clamp(yawT-R.yaw,-dt*1.3,dt*1.3);
  R.m.position.set(q.x,q.y,q.z);R.m.rotation.set(-Math.atan(q.slope),q.h+R.yaw,0,'YXZ');
}
function updateRival(dt){
  const R=rival,d=R.d,k=cornerAt(R.s+8),ahead=cornerAt(R.s+28);
  let target=aiSpeed(R.s,d.g*1.12,d.vmax/3.6);
  if(!demo){const gap=R.s-P.s;target*=gap>60?.9:gap<-60?1.08:1}
  else if(demoMode==='show'){
    /* もたもたしないバトル: 先行する相手は一気に追い越し、
       抜いた後は相手が後ろから追い上げてくる（再び前に出て塞がない） */
    const gap=R.s-P.s;
    if(gap>-5){
      /* 抜かれる側は速度を合わせて塞がず、はっきり遅らせて抜かせる */
      target=clamp((P.v||0)-6.5-Math.max(0,gap-20)*.25,4,72);
    }else{
      /* 後ろから追走: 間隔は詰めたり離れたりするが、抜き返さない */
      const desired=-9+Math.sin(Math.max(0,P.s-40)/170)*2.6;
      target=clamp((P.v||0)-(gap-desired)*.75,4,74);
      if(gap>-7)target=Math.min(target,Math.max(3,(P.v||0)-2.5));
    }
  }else{const gap=R.s-P.s;target=clamp((P.v||0)-(gap-11)*.6,0,70)}
  if(demo&&demoMode==='show'&&!P.jump){
    const gap=R.s-P.s;
    /* 後ろから追走中、真後ろに付き過ぎた時だけ追突を避ける（並びには行かない） */
    if(gap>-8&&gap<0&&Math.abs(R.e-P.e)<needSep(P.demoYaw,R.yaw))
      target=Math.min(target,Math.max(3,(P.v||0)-clamp(6+gap,0,6)*.8));
  }
  if(R.done)target=12;
  const old=R.v;
  R.v+=clamp(target-R.v,-12*dt,Math.max(1.2,d.pw*(1-R.v/(d.vmax/3.6)*.75))*(demo?1.6:1)*dt);
  let eT=Math.abs(k)>.008?Math.sign(k)*2.2:Math.abs(ahead)>.008?-Math.sign(ahead)*2:R.e>0?1.4:-1.4;
  const rel=R.s-P.s;
  if(demo&&demoMode==='show'){
    /* 魅せるデモでは自車と当たらない間隔まで反対側へ逃げる（溝落とし中も） */
    if(Math.abs(rel)<30){
      /* 今いる側で間隔を保つ。自車が端に張り付いて保てない時だけ反対側へ回る */
      const need=needSep(P.demoYaw,R.yaw),side=R.e>=P.e?1:-1;
      let want=P.e+side*need;
      /* 端に張り付く場合は横切らず端で待つ（十分離れている時だけ反対側へ回る） */
      if(Math.abs(want)>2.8)want=Math.abs(rel)>10?P.e-side*need:clamp(want,-2.8,2.8);
      eT=lerp(eT,want,Math.abs(rel)<15?.9:.55);
      if(Math.abs(rel)<17&&Math.abs(eT-P.e)<need)eT=want;
    }
    const safeR=Math.min(2.8,4.45-carExtent(R.yaw,d.W/2,d.L/2));
    R.e+=clamp(clamp(eT,-safeR,safeR)-R.e,-dt*3.6,dt*3.6);
    R.e=clamp(R.e,-safeR,safeR);
  }else{
    if(Math.abs(rel)<9&&Math.abs(eT-P.e)<2.35)eT=clamp(P.e>0?P.e-2.7:P.e+2.7,-3,3);
    R.e+=clamp(clamp(eT,-3,3)-R.e,-dt*3,dt*3);
  }
  R.s=Math.min(T.len-20,R.s+R.v*dt);
  poseRival(dt);
  {const u=R.m.userData,acc=(R.v-old)/dt,br=acc<-4;u.braking=br;u.heat=clamp(u.heat+dt*(br&&R.v>8?1.5:-.3),0,1);setRotor(u.rotor,u.heat);u.body.rotation.x=lerp(u.body.rotation.x,clamp(-acc*.003,-.018,.025),1-Math.exp(-dt*5))}
  R.m.userData.wheels.forEach(w=>w.w.userData.spin.rotation.x+=R.v*dt/.3);
  /* 接触 */
  if(P.jump)return;
  const dx=P.x-R.m.position.x,dz=P.z-R.m.position.z,dist=Math.hypot(dx,dz);
  if(!demo&&dist<2.1&&dist>.01){const push=2.1-dist;P.x+=dx/dist*push;P.z+=dz/dist*push;P.vl*=.985;R.v*=.99;if(time-(R.hit||0)>.7){R.hit=time;Snd.crash(5)}}
}

/* ---------- 表示 ---------- */
let camInit=true,manual=false,inCockpit=false;const camPos=new V3(),camLook=new V3(),tmp=new V3();
function updateCar(dt){
  dt=Math.min(dt,.033);
  car.position.set(P.x,P.y,P.z);
  const p=T.pts[clamp(P.idx,0,T.pts.length-1)],rel=wrapA(P.h-p.h);
  if(P.jump){const u=P.jump.t/P.jump.dur;car.rotation.set((u-.45)*.45,P.h,0,'YXZ')}else car.rotation.set(-Math.atan(p.slope)*Math.cos(rel),P.h,Math.atan(p.slope)*Math.sin(rel),'YXZ');
  const body=U.cabin.parent;
  P.roll=lerp(P.roll,clamp(P.gLat*.0018,-.025,.025)+(P.gutter?Math.sign(cornerAt(P.s))*.012:0),1-Math.exp(-dt*6));
  {const tgt=clamp(-P.gLon*.0035,-.025,.03);P.pitch=P.pitch||0;P.pitchV=P.pitchV||0;const h=Math.min(dt,.033);P.pitchV+=((tgt-P.pitch)*36-P.pitchV*11)*h;P.pitch=clamp(P.pitch+P.pitchV*h,-.035,.04)}
  const braking=P.brake&&Math.abs(P.vl)>8&&state!=='menu';P.heat=clamp((P.heat||0)+dt*(braking?2.1:-.22),0,1);setRotor(U.rotor,P.heat);
  body.rotation.set(P.pitch,0,P.roll);
  const spd=Math.hypot(P.vl,P.vt);
  U.wheels.forEach(w=>{w.w.userData.spin.rotation.x+=P.vl*dt/.3;if(w.f)w.w.rotation.y=clamp(P.steer+(P.drift?Math.atan2(P.vt,Math.max(5,P.vl))*.6:0),-.6,.6)});
  const night=opt.time==='night';
  popAng+=clamp((lightsOn?1:0)-popAng,-dt*2.2,dt*2.2);
  U.pops.forEach(o=>{o.h.rotation.x=(1-popAng)*.95;o.cover.rotation.x=-.81+popAng*.96;o.lens.material.color.set(popAng>.9?0xfffbe0:0x8a8f96);o.glow.material.opacity=popAng*(night?.9:opt.time==='dusk'?.65:.4)});
  spots.forEach(l=>l.intensity=popAng>.55?(night?4.2:opt.time==='dusk'?1.2:.5)*popAng:0);
  cabinLight.intensity=inCockpit&&night?.45:0;
  U.tail.color.set(P.brake?0xffffff:lightsOn?0xa87a7a:0x554444);
  {const glowT=P.brake&&state!=='menu'?1:lightsOn?.35:0;
   P.brakeGlow=lerp(P.brakeGlow||0,glowT,1-Math.exp(-dt*(glowT>(P.brakeGlow||0)?14:5)));
   const nightF=opt.time==='night'?1:opt.time==='dusk'?.6:.35;
   U.tailGlows.forEach(sp=>{sp.material.opacity=P.brakeGlow*.75*nightF;const sc=.75+P.brakeGlow*.45;sp.scale.set(sc,sc*.48,1)})}
  U.cabin.visible=!inCockpit;U.cockpit.visible=inCockpit;
  U.setArms(clamp(P.steer*5.2,-2.4,2.4),P.shiftT>0||(state!=='replay'&&!demo&&(keys.Space||touch.Space)),dt);
  U.lever.rotation.set([.18,-.18,.18,-.18,.18][P.gear],0,[-.16,-.16,0,0,.16][P.gear]);
  /* 紙コップの水面 */
  const tz=clamp(-P.gLat*.035,-.42,.42),tx=clamp(-P.gLon*.035,-.42,.42);
  P.wz=P.wz||0;P.wx=P.wx||0;P.wvz=P.wvz||0;P.wvx=P.wvx||0;
  P.wvz+=((tz-P.wz)*70-P.wvz*3.5)*dt;P.wz+=P.wvz*dt;P.wvx+=((tx-P.wx)*70-P.wvx*3.5)*dt;P.wx+=P.wvx*dt;
  const ripple=spd*.0004;
  U.wg.rotation.set(P.wx+Math.sin(time*23)*ripple,0,P.wz+Math.cos(time*19)*ripple);
}

function startupCamera(){
  const t=startupElapsed,body=U.cabin.parent;
  const ss=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
  const mix=(a,b,u)=>a+(b-a)*ss(u);
  const P3=(x,y,z)=>new V3(x,y,z);
  let pos,look,fov=55;
  const R=camera.aspect<1?5.2:4.8;
  if(t<6.5){
    const u=t/6.5,ang=-2.25+Math.PI*2*(u-Math.sin(u*Math.PI*2)/(Math.PI*2));
    pos=P3(Math.sin(ang)*R,mix(2.0,1.35,u),Math.cos(ang)*R);
    look=P3(0,.62,0);fov=camera.aspect<1?84:54;
  }else if(t<8.2){
    const u=(t-6.5)/1.7,ang=-2.25;
    pos=P3(mix(Math.sin(ang)*R,-2.35,u),mix(1.35,1.42,u),mix(Math.cos(ang)*R,-.15,u));
    look=P3(mix(0,-.36,u),mix(.62,.95,u),mix(0,.35,u));fov=mix(52,62,u);
  }else if(t<9.6){
    const u=(t-8.2)/1.4;
    pos=P3(mix(-2.35,-.34,u),mix(1.42,1.18,u),mix(-.15,-.35,u));
    look=P3(-.36,mix(.95,.9,u),mix(.35,.55,u));fov=mix(62,72,u);
  }else{
    const u=(t-9.6)/2.4;
    pos=P3(mix(-.16,-.34,ss((u-.55)/.45)),1.2,mix(-.22,-.35,ss((u-.55)/.45)));
    look=P3(mix(-.37,-.22,ss((u-.55)/.45)),mix(.88,.72,ss((u-.55)/.45)),mix(.55,5,ss((u-.55)/.45)));fov=72;
  }
  inCockpit=t>=9.35;
  U.cabin.parent.visible=true;U.wheels.forEach(w=>w.w.visible=true);
  U.cabin.visible=!inCockpit;U.cockpit.visible=t>=8.8;
  camera.near=.05;car.updateMatrixWorld(true);
  camera.position.copy(pos.applyMatrix4(body.matrixWorld));
  camera.up.set(0,1,0).applyQuaternion(car.quaternion);
  camera.lookAt(look.applyMatrix4(body.matrixWorld));
  camera.fov=camera.aspect<1?fov*1.15:fov;camera.updateProjectionMatrix();
}
function updateCamera(dt){
  if(state==='startup'){startupCamera();return}
  const auto=(demo&&state!=='menu'||state==='replay')&&!manual;
  const cam=auto?demoCamera(dt):['cockpit','chase','close','glass','half','far','wheel'][view];
  inCockpit=cam==='cockpit'||cam==='close';
  const glass=cam==='glass';
  U.cabin.parent.visible=!glass;U.wheels.forEach(w=>w.w.visible=!glass);
  U.cabin.visible=!inCockpit;U.cockpit.visible=inCockpit;
  if(inCockpit||glass){
    camera.near=.05;car.updateMatrixWorld(true);
    const body=U.cabin.parent,look=clamp(P.steer*4,-1.5,1.5);
    if(cam==='close'){camera.position.set(-.36,1.11,-.04).applyMatrix4(body.matrixWorld);tmp.set(-.33,.72,.72).applyMatrix4(body.matrixWorld);camera.fov=camera.aspect<1?78:58}
    else{camera.position.set(-.34,1.19,glass?.45:-.38).applyMatrix4(body.matrixWorld);tmp.set(-.24+look,glass?.78:.33,5).applyMatrix4(body.matrixWorld);camera.fov=camera.aspect<1?88:70}
    camera.up.set(0,1,0).applyQuaternion(car.quaternion);camera.lookAt(tmp);
  }else if(cam==='half'||cam==='far'){
    const half=cam==='half',d=half?3.15:12.5,want=tmp.set(P.x-Math.sin(P.h)*d,P.y+(half?1.55:5.2),P.z-Math.cos(P.h)*d);
    if(camInit){camPos.copy(want);camInit=false}else camPos.lerp(want,1-Math.exp(-dt*(half?18:6)));
    camera.position.copy(camPos);camera.up.set(0,1,0);camera.lookAt(P.x+Math.sin(P.h)*7,P.y+(half?1.4:.3),P.z+Math.cos(P.h)*7);camera.fov=camera.aspect<1?76:58;
  }else if(cam!=='chase'){shot(cam)}else{
    const vh=Math.hypot(P.vl,P.vt)>4&&P.vl>0?P.h+Math.atan2(P.vt,P.vl)*.7:P.h;
    const want=tmp.set(P.x-Math.sin(vh)*6.2,P.y+2.3,P.z-Math.cos(vh)*6.2);
    if(camInit){camPos.copy(want);camInit=false}else camPos.lerp(want,1-Math.exp(-dt*7));
    camera.position.copy(camPos);camera.up.set(0,1,0);
    camLook.set(P.x+Math.sin(vh)*4,P.y+.9,P.z+Math.cos(vh)*4);camera.lookAt(camLook);camera.fov=camera.aspect<1?80:64;
  }
  camera.updateProjectionMatrix();
}
let gaugeT=0;
function drawGauges(kmh,dt){
  gaugeT-=dt;if(gaugeT>0)return;gaugeT=.04;
  const c=U.gc.getContext('2d');c.fillStyle='#060607';c.fillRect(0,0,512,200);
  const dial=(x,y,r,max,val,step,red,label,div)=>{
    const A=v=>Math.PI*.75+v/max*Math.PI*1.5;
    c.strokeStyle='#666';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,7);c.stroke();
    if(red){c.strokeStyle='#e81c1c';c.lineWidth=12;c.beginPath();c.arc(x,y,r-8,A(red),A(max));c.stroke()}
    c.font='bold 15px sans-serif';c.textAlign='center';c.textBaseline='middle';
    for(let v=0;v<=max;v+=step){const a=A(v);c.strokeStyle='#eee';c.lineWidth=2;c.beginPath();c.moveTo(x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3));c.lineTo(x+Math.cos(a)*(r-13),y+Math.sin(a)*(r-13));c.stroke();c.fillStyle=red&&v>=red?'#ff6a5a':'#f4f4f4';c.fillText(v/div,x+Math.cos(a)*(r-25),y+Math.sin(a)*(r-25))}
    c.fillStyle='#aaa';c.font='12px sans-serif';c.fillText(label,x,y+r*.45);
    const a=A(clamp(val,0,max));c.strokeStyle='#ff5a1f';c.lineWidth=5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*(r-10),y+Math.sin(a)*(r-10));c.stroke();
    c.fillStyle='#222';c.beginPath();c.arc(x,y,9,0,7);c.fill();
  };
  dial(130,104,92,13000,P.rpm,1000,11000,'×1000 r/min',1000);
  dial(382,104,92,280,kmh,40,0,'km/h',1);
  c.fillStyle='#ffb020';c.font='bold 34px sans-serif';c.fillText(P.rev?'R':P.gear+1,256,70);
  c.fillStyle=kmh>100?'#ff4030':'#333';c.font='bold 13px sans-serif';c.fillText('キンコン',256,120);
  if(ENGINES[opt.engine].boost){c.fillStyle='#333';c.fillRect(226,145,60,8);c.fillStyle='#3cf';c.fillRect(226,145,60*P.boost,8)}
  U.gt.needsUpdate=true;
}
/* マップ */
const mapC=$('map'),mapX=mapC.getContext('2d'),mapBase=document.createElement('canvas');let mapXY;
function prepareMap(){
  const S=240;mapC.width=mapC.height=mapBase.width=mapBase.height=S;
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;T.pts.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)});
  const sc=(S-30)/Math.max(x1-x0,z1-z0);
  /* 画面の向きは3Dと合わせ、Xは左右反転 */
  mapXY=(x,z)=>[S/2-(x-(x0+x1)/2)*sc,S/2-(z-(z0+z1)/2)*sc];
  const c=mapBase.getContext('2d');c.clearRect(0,0,S,S);c.lineJoin=c.lineCap='round';
  for(const [w,col] of[[7,'#000'],[3,'#fff']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();T.pts.forEach((p,i)=>{const [a,b]=mapXY(p.x,p.z);i?c.lineTo(a,b):c.moveTo(a,b)});c.stroke()}
  for(const [s,t,col] of[[36,'S','#e33'],[T.len-60,'G','#37f']]){const q=trackPos(T,s,0),[a,b]=mapXY(q.x,q.z);c.fillStyle=col;c.beginPath();c.arc(a,b,8,0,7);c.fill();c.fillStyle='#fff';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText(t,a,b+4)}
}
function drawMap(){
  mapX.clearRect(0,0,240,240);mapX.drawImage(mapBase,0,0);
  const dot=(x,z,col,r)=>{const [a,b]=mapXY(x,z);mapX.fillStyle=col;mapX.strokeStyle='#000';mapX.lineWidth=2;mapX.beginPath();mapX.arc(a,b,r,0,7);mapX.fill();mapX.stroke()};
  if(rival)dot(rival.m.position.x,rival.m.position.z,'#4cf',5);
  dot(P.x,P.z,'#ffd400',6);
  $('mapLabel').textContent=`${T.C.name} ${T.dir==='up'?'登り':'下り'}　残り${(Math.max(0,T.len-60-P.s)/1000).toFixed(2)}km`;
}

/* ---------- メインループ ---------- */
const STEP=1/120;let last=performance.now(),acc=0;
function step(dt){
  time+=dt;if(P.shiftT>0)P.shiftT-=dt;
  if(state==='startup'){startupT-=dt;startupElapsed+=dt;P.rpm=1500+Math.sin(time*7)*120;if(startupT<=0){endStartupDemo()}return}
  if(state==='replay'){replayStep(dt);return}
  if(demo){if(P.jump){if(!P.done)raceT+=dt;jumpUpdate(dt)}else{demoDrive(dt);const z=jumpZone();if(z&&P.s>=z.a+10&&demoJumpCount<3)startJump(z)}if(rival)updateRival(dt);if(demoMode==='show')resolveShowContact(dt);return}
  let inp=input();
  if(countdown>0){
    const b=Math.ceil(countdown);countdown-=dt;
    if(Math.ceil(countdown)!==b&&countdown<3){Snd.beep(countdown<=0)}
    message(countdown>0?String(Math.min(3,Math.ceil(countdown))):'GO!',countdown>0?.2:.9);
    P.throttle=inp.th;engineUpdate(dt,inp.th);return;
  }
  if(state==='result')inp={st:0,th:0,br:1,hb:0};else raceT+=dt;
  if(state==='result'&&P.vl<1){P.vl=P.vt=P.r=0;resT-=dt;if(resT<=0)startReplay();return}
  if(P.jump)jumpUpdate(dt);else physics(dt,inp);
  if(rival){updateRival(dt);if(!rival.done&&rival.s>=T.len-60)rival.done=raceT}
  if(state==='run'){if(++recN%4===0)record();if(P.s>=T.len-60){record();finishRace()}}
  else if(state==='result'){resT-=dt;if(resT<=0)startReplay()}
}
let recN=0;
const fmt=t=>Math.floor(t/60)+"'"+(t%60).toFixed(2).padStart(5,'0')+'"';
let smokeAcc=0;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  acc+=dt;while(acc>=STEP){step(STEP);acc-=STEP}
  render(dt);
}
function render(dt){
  updateCar(dt);updateCamera(dt);car.updateMatrixWorld(true);
  if(rival)applyRivalLights(rival.m.userData,dt);
  const sk=!P.jump&&(P.skid>.3||opt.weather==='snow'&&Math.abs(P.vl)>1)&&state!=='menu';skidMark('l',car,.74,sk);skidMark('r',car,-.74,sk);
  if(rival){rival.m.updateMatrixWorld(true);const rs=Math.abs(rival.yaw)>.18;skidMark('rl',rival.m,.74,rs);skidMark('rr',rival.m,-.74,rs)}
  updateFlame(dt);updateStarter(dt);
  const rp=state==='replay';$('demoTag').style.display=(demo||rp)&&state!=='startup'?'block':'none';$('demoLabel').textContent=rp?'リプレイ':demoMode==='show'?'魅せるデモ（バトル）':'デモ走行中（最速）';$('info').style.visibility=rp||state==='result'?'hidden':'visible';
  const kmh=Math.hypot(P.vl,P.vt)*3.6;P.topSpeed=Math.max(P.topSpeed,kmh);
  smokeAcc+=dt;
  if(smokeAcc>.035){smokeAcc=0;
    if(P.skid>.3)for(const x of[.74,-.74]){tmp.set(x,.05,-1.25).applyMatrix4(car.matrixWorld);puff(tmp.x,tmp.y,tmp.z,opt.time==='night',inCockpit)}
    if(rival&&Math.abs(rival.yaw)>.18){tmp.set(0,.05,-1.4).applyMatrix4(rival.m.matrixWorld);puff(tmp.x,tmp.y,tmp.z,opt.time==='night')}
    if(opt.time==='night'&&P.brake&&kmh>25&&state!=='menu')for(const x of[.475,-.475]){tmp.set(x,.705,-2.10).applyMatrix4(car.matrixWorld);spawnBrakeTrail(tmp.x,tmp.y,tmp.z)}
  }
  if(opt.weather!=='clear'&&!P.jump&&Math.abs(P.vl)>11&&smokeAcc===0&&state!=='menu')for(const x of[.74,-.74]){tmp.set(x,.05,-1.7).applyMatrix4(car.matrixWorld);puff(tmp.x,tmp.y-.15,tmp.z,opt.time==='night',true)}
  updateSmoke(dt);updateBrakeTrail(dt);precip.update(dt);updateWipers();
  const cheer=world.userData.crowd(time,P.s);
  chimeT-=dt;
  if(kmh>100&&state!=='menu'){if(chimeT<=0){Snd.chime();chimeT=1.25}}else chimeT=Math.min(chimeT,.2);
  Snd.car({E:ENGINES[opt.engine],rpm:P.rpm,throttle:P.throttle,speed:kmh/3.6,skid:state==='menu'?0:P.skid,boost:P.boost,cheer,rain:opt.weather==='rain',active:state==='run'||state==='result'||state==='replay'});
  drawGauges(kmh,dt);drawMap();
  $('spd').textContent=Math.round(kmh);$('gear').textContent=P.rev?'R':P.gear+1;$('rpm').textContent=Math.round(P.rpm/100)*100;
  $('tachA').style.display=inCockpit?'none':'block';if(!inCockpit)drawTach(P.rpm);
  $('jumpHint').style.display=!demo&&state==='run'&&jumpZone()?'block':'none';
  $('timer').textContent=fmt(raceT);
  $('tech').textContent=state!=='run'?'':demo?(demoMode==='show'?(P.demoTech==='慣性ドリフト！'||P.demoTech==='フェイント！'?P.demoTech:P.gutter?'溝落とし！':P.drift>.3?'ドリフト！':''):''):P.gutter?'溝走り！':P.drift>.3?'ドリフト！':'';
  $('gap').textContent=rival&&(!demo||demoMode==='show')?(rival.s>P.s?`相手が ${(rival.s-P.s).toFixed(0)}m 先行`:`${(P.s-rival.s).toFixed(0)}m リード`):'';
  msgT-=dt;if(msgT<=0)$('msg').textContent='';
  renderer.render(scene,camera);
}


/* ---------- タイヤ痕 ---------- */
const MARK_N=5000,markPos=new Float32Array(MARK_N*12),markGeo=new THREE.BufferGeometry();
{const idx=[];for(let i=0;i<MARK_N;i++){const a=i*4;idx.push(a,a+1,a+2,a+1,a+3,a+2)}markGeo.setIndex(idx)}
markGeo.setAttribute('position',new THREE.BufferAttribute(markPos,3));
const marks=new THREE.Mesh(markGeo,new THREE.MeshBasicMaterial({color:0x020202,transparent:true,opacity:.78,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
marks.frustumCulled=false;scene.add(marks);
let markI=0;const markLast={};
function skidMark(id,obj,x,on){
  if(!on){delete markLast[id];return}
  const p=new V3(x,.025,-1.2).applyMatrix4(obj.matrixWorld),l=markLast[id];
  if(!l){markLast[id]=p;return}
  const dx=p.x-l.x,dz=p.z-l.z,d=Math.hypot(dx,dz);
  if(d<.15)return;
  if(d<5){const nx=-dz/d*.12,nz=dx/d*.12;
    markPos.set([l.x+nx,l.y,l.z+nz,l.x-nx,l.y,l.z-nz,p.x+nx,p.y,p.z+nz,p.x-nx,p.y,p.z-nz],markI*12);
    markI=(markI+1)%MARK_N;markGeo.attributes.position.needsUpdate=true}
  markLast[id]=p;
}
function clearMarks(){markPos.fill(0);markI=0;for(const k in markLast)delete markLast[k];markGeo.attributes.position.needsUpdate=true}

/* ---------- ミスファイヤリングの青い炎 ---------- */
const flameTex=canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(90,190,255,.95)');g.addColorStop(.7,'rgba(30,70,255,.6)');g.addColorStop(1,'rgba(0,0,160,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});
const flames=[0,1,2,3].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flameTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.visible=false;car.add(s);return s});
const flameLight=new THREE.PointLight(0x3377ff,0,6);flameLight.position.set(.45,.35,-2.5);car.add(flameLight);
let flameT=0;
function updateFlame(dt){
  if(P.als>0){P.als-=dt;P.popT-=dt;if(P.popT<=0){P.popT=.07+Math.random()*.16;flameT=.09;Snd.pop()}}
  flameT-=dt;const on=flameT>0;
  flames.forEach((s,i)=>{s.visible=on;if(on){const k=(.95-i*.14)*(.7+Math.random()*.6);s.scale.set(k,k,1);s.position.set(.45+(Math.random()-.5)*.05,.27+(Math.random()-.5)*.05,-2.3-i*.26)}});
  flameLight.intensity=on?5:0;
}

/* ---------- いろは坂下りのジャンプ ---------- */
let jumps=[];const jumpGroup=new THREE.Group();scene.add(jumpGroup);
function setupJumps(){
  jumps=[];jumpGroup.clear();
  if(T.key!=='iroha'||T.dir!=='down')return;
  const P2=T.pts,arrow=canvasTex(128,128,c=>{c.fillStyle='#ff9a00';for(const y of[8,48,88]){c.beginPath();c.moveTo(64,y);c.lineTo(120,y+34);c.lineTo(96,y+34);c.lineTo(64,y+16);c.lineTo(32,y+34);c.lineTo(8,y+34);c.fill()}});
  for(let i=0;i<P2.length;i++){
    if(Math.abs(P2[i].k)<.065)continue;
    let j=i;while(j<P2.length-1&&Math.abs(P2[j].k)>=.065)j++;
    if((j-i)*T.DS>28){
      const z={a:i*T.DS-18,b:i*T.DS+4,land:j*T.DS+16,sign:Math.sign(P2[i].k)};jumps.push(z);
      const q=trackPos(T,i*T.DS-8,z.sign*2.2);
      const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,5),basic(0xffffff,{map:arrow,transparent:true,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));
      m.rotation.set(-Math.PI/2+Math.atan(q.slope),q.h+Math.PI,0,'YXZ');m.position.set(q.x,q.y+.04,q.z);jumpGroup.add(m);
    }
    i=j;
  }
}
const jumpZone=()=>!P.jump&&jumps.find(z=>P.s>=z.a&&P.s<=z.b);
function startJump(z){
  let land=Math.min(z.land,T.len-30);
  const over=rival&&rival.s>P.s-4&&rival.s<land+25;
  if(over&&rival.s>land-10)land=Math.min(rival.s+14,T.len-30);
  const q=trackPos(T,land,0),A={x:P.x,y:P.y,z:P.z},B={x:q.x,y:q.y,z:q.z};
  /* 相手が近ければ、軌道の中間点を相手の真上に通す */
  const C=over?{x:2*rival.m.position.x-(A.x+B.x)/2,z:2*rival.m.position.z-(A.z+B.z)/2}:{x:(A.x+B.x)/2,z:(A.z+B.z)/2};
  let dh=wrapA(q.h-P.h);if(Math.sign(dh)!==z.sign&&Math.abs(dh)>2)dh+=z.sign*Math.PI*2;
  P.jump={t:0,dur:1.6,A,B,C,h0:P.h,dh,s0:P.s,s1:land,i:q.i,over,v:clamp(Math.hypot(P.vl,P.vt),14,30)};
  if(demo)demoJumpCount++;
  message(over?'車を飛び越えろ！':'ショートカットジャンプ！',1.4);
}
function jumpUpdate(dt){
  const J=P.jump;J.t+=dt;const u=Math.min(1,J.t/J.dur),v=1-u;
  P.x=v*v*J.A.x+2*u*v*J.C.x+u*u*J.B.x;P.z=v*v*J.A.z+2*u*v*J.C.z+u*u*J.B.z;
  P.y=lerp(J.A.y,J.B.y,u)+4*5*u*v;P.h=wrapA(J.h0+J.dh*u);P.s=lerp(J.s0,J.s1,u);
  P.vl=J.v;P.vt=0;P.r=0;P.drift=0;P.skid=0;P.gutter=false;P.gLat=0;P.gLon=0;
  if(u>=1){P.jump=null;P.idx=J.i;P.v=J.v;P.eOff=demo?-planAt(PLAN.e,J.s1):0;P.demoE=0;P.demoYaw=0;P.e=0;Snd.crash(7);P.score+=J.over?1000:300;message(J.over?'飛び越えた！':'着地成功！',1.2);
    for(const x of[.74,-.74]){const p=new V3(x,.05,-1.2).applyMatrix4(car.matrixWorld);for(let i=0;i<4;i++)puff(p.x,p.y,p.z,opt.time==='night')}}
}

/* ---------- アナログタコメーター（車外視点） ---------- */
const tachX=$('tachA').getContext('2d');
function drawTach(rpm){
  const c=tachX,x=110,y=110,A=v=>Math.PI*.75+v/13000*Math.PI*1.5;
  c.clearRect(0,0,220,220);
  c.fillStyle='rgba(8,8,10,.82)';c.beginPath();c.arc(x,y,106,0,7);c.fill();
  c.strokeStyle='#bbb';c.lineWidth=4;c.stroke();
  c.strokeStyle='#e81c1c';c.lineWidth=14;c.beginPath();c.arc(x,y,94,A(11000),A(13000));c.stroke();
  c.textAlign='center';c.textBaseline='middle';
  for(let v=0;v<=13000;v+=500){const a=A(v),big=v%1000===0,cs=Math.cos(a),sn=Math.sin(a);
    c.strokeStyle='#eee';c.lineWidth=big?3:1;c.beginPath();c.moveTo(x+cs*100,y+sn*100);c.lineTo(x+cs*(big?86:92),y+sn*(big?86:92));c.stroke();
    if(big){c.fillStyle=v>=11000?'#ff6a5a':'#fff';c.font='bold 16px sans-serif';c.fillText(v/1000,x+cs*71,y+sn*71)}}
  c.fillStyle='#aaa';c.font='11px sans-serif';c.fillText('×1000 r/min',x,y+44);
  c.fillStyle='#ffb020';c.font='bold 26px sans-serif';c.fillText(P.rev?'R':P.gear+1,x,y+74);
  const a=A(clamp(rpm,0,13000));c.strokeStyle='#ff5a1f';c.lineWidth=5;c.beginPath();c.moveTo(x-Math.cos(a)*18,y-Math.sin(a)*18);c.lineTo(x+Math.cos(a)*90,y+Math.sin(a)*90);c.stroke();
  c.fillStyle='#333';c.beginPath();c.arc(x,y,11,0,7);c.fill();
}

/* ---------- デモのカメラワーク ---------- */
const CAMS=['chase','front','side','half','wheel','drone','close','track','orbit','glass','far','cockpit'];
const SHOW_CAMS=['chase','side','front','track','half','orbit','close','far'];
let camN=0,camT=0,camFix=null;
function demoCamera(dt){
  const list=demoMode==='show'?SHOW_CAMS:CAMS;
  camT-=dt;
  if(camT<=0){camN=(camN+1)%list.length;camT=['cockpit','close','glass'].includes(list[camN])?3:4;camFix=null;camInit=true}
  if(P.jump&&list[camN]!=='side'){camN=list.indexOf('side');camT=2.6;camInit=true}
  return list[camN%list.length];
}
function shot(name){
  const at=(dx,y,dz)=>camera.position.set(P.x+Math.cos(P.h)*dx+Math.sin(P.h)*dz,P.y+y,P.z-Math.sin(P.h)*dx+Math.cos(P.h)*dz);
  let fov=60,ly=.7;
  if(name==='front'){at(1.2,1.1,7);fov=48}
  else if(name==='side'){at(P.jump?11:6.5,P.jump?2:1.4,.5);fov=56}
  else if(name==='wheel'){at(P.e>0?-1.9:1.9,.65,-2.8);fov=68;ly=.45}
  else if(name==='drone'){at(0,17,-9);fov=55}
  else if(name==='orbit'){at(Math.sin(time*.8)*6,2.4,Math.cos(time*.8)*6)}
  else{
    if(!camFix||Math.hypot(camFix.x-P.x,camFix.z-P.z)>75){const q=trackPos(T,P.s+34,(cornerAt(P.s+34)>0?-1:1)*(ROAD_HW+.3));camFix=new V3(q.x,q.y+2.3,q.z)}
    camera.position.copy(camFix);fov=clamp(900/Math.max(1,Math.hypot(camFix.x-P.x,camFix.z-P.z)),18,60);
  }
  camera.up.set(0,1,0);camera.lookAt(P.x,P.y+ly,P.z);camera.fov=camera.aspect<1?fov*1.25:fov;
}

/* ---------- スターターの女性 ---------- */
function makeStarter(){
  const g=new THREE.Group(),skin=mat(0xf0c4a0),red=mat(0xd01830),white=mat(0xf4f4f4),jeans=mat(0x1c2740),hair=mat(0x3a2012),shoe=mat(0xeeeeee);
  const cap=(p,r,len,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,4,12),m);o.position.set(x,y,z);p.add(o);return o};
  const ball=(p,r,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx||1,sy||1,sz||1);p.add(o);return o};
  for(const s of[1,-1]){cap(g,.075,.68,jeans,s*.1,.49,0);box(g,.11,.07,.23,shoe,s*.1,.04,.04)}
  ball(g,.17,jeans,0,.9,0,1.05,.75,.8);
  cyl(g,.125,.14,.2,white,0,1.03,0,16);
  cyl(g,.17,.125,.34,red,0,1.29,0,16).scale.z=.7;ball(g,.17,red,0,1.45,0,1,.45,.7);
  cyl(g,.045,.05,.1,skin,0,1.55,0,10);
  ball(g,.115,skin,0,1.68,.005,.92,1.08,.95);
  ball(g,.128,hair,0,1.705,-.025,1,1,1);cap(g,.085,.28,hair,0,1.5,-.09).scale.set(1.3,1,.6);
  for(const s of[1,-1])ball(g,.012,mat(0x221510),s*.038,1.69,.107);
  box(g,.045,.01,.01,mat(0xc0404a),0,1.63,.107);
  const arm=s=>{const a=new THREE.Group();a.position.set(s*.2,1.45,0);g.add(a);cap(a,.045,.24,red,0,-.14,0);cap(a,.033,.24,skin,0,-.43,0);ball(a,.042,skin,0,-.62,0,1,1.2,.6);return a};
  const right=arm(-1),left=arm(1);left.rotation.z=.12;right.rotation.z=-.12;
  g.userData={right};g.scale.setScalar(1.02);return g;
}
const starter=makeStarter();scene.add(starter);starter.visible=false;
let armA=.12;
function updateStarter(dt){
  if(!starter.visible)return;
  const up=countdown>0&&state==='run';
  armA+=((up?2.95:.12)-armA)*(1-Math.exp(-dt*(up?6:13)));
  starter.userData.right.rotation.z=-armA;
  if(state==='run'&&raceT>8)starter.visible=false;
}
function placeStarter(){const q=trackPos(T,48.5,0);starter.position.set(q.x,q.y,q.z);starter.rotation.set(0,q.h+Math.PI,0);starter.visible=true;armA=.12}

/* ---------- タイムランキング ---------- */
let rankMem={};
function loadRank(){try{rankMem=JSON.parse(localStorage.getItem('ae86rank'))||rankMem}catch(e){}return rankMem}
function addRank(entry){
  const all=loadRank(),k=rankKey(opt.course,opt.dir,opt.weather),list=all[k]||(all[k]=[]);
  list.push(entry);list.sort((a,b)=>a.t-b.t);list.length=Math.min(10,list.length);
  try{localStorage.setItem('ae86rank',JSON.stringify(all))}catch(e){}
  return list.indexOf(entry);
}
const rankKey=(c,d,w)=>c+'_'+d+(w&&w!=='clear'?'_'+w:'');
function rankTable(course,dir,hi,w){
  const list=loadRank()[rankKey(course,dir,w)]||[];
  const head=`<div class="rankHead">タイムランキング：${COURSES[course].name} ${dir==='up'?'登り':'下り'}（${WEATHER[w||'clear'].name}）</div>`;
  if(!list.length)return head+'<div class="rankNone">まだ記録がありません</div>';
  return head+'<table>'+list.map((r,i)=>`<tr class="${i===hi?'me':''}"><td>${i+1}位</td><td><b>${fmt(r.t)}</b></td><td>${ENGINES[r.e]?ENGINES[r.e].name.split('（')[0]:''}</td><td>${r.d}</td></tr>`).join('')+'</table>';
}
const showMenuRank=()=>$('menuRank').innerHTML=rankTable($('course').value,$('dir').value,-1,$('weather').value);

/* ---------- リプレイ ---------- */
const REC_KEYS=['x','y','z','h','vl','vt','r','s','e','idx','steer','rpm','gear','boost','als','throttle','brake','skid','drift','gutter','gLat','gLon'];
let rec=[],repT=0,repWait=0;
function record(){
  const f=REC_KEYS.map(k=>P[k]||0);
  f.push(P.jump?P.jump.t/P.jump.dur:-1,lightsOn?1:0,rival?rival.s:0,rival?rival.e:0,rival?rival.yaw:0,rival?rival.v:0);
  rec.push(f);
}
function startReplay(){
  if(!rec.length)return;
  state='replay';repT=0;manual=false;camN=0;camT=4.2;camFix=null;camInit=true;clearMarks();starter.visible=false;
  Object.assign(P,{jump:null,als:0});
  $('result').classList.add('min');$('resToggle').textContent='結果';
}
function replayStep(dt){
  if(repWait>0)return;
  repT+=dt;let fi=repT*30;
  if(fi>=rec.length-1){repT=0;fi=0;clearMarks();camFix=null;camInit=true}
  const i=Math.floor(fi),u=fi-i,a=rec[i],b=rec[Math.min(rec.length-1,i+1)],N=REC_KEYS.length;
  REC_KEYS.forEach((k,j)=>P[k]=k==='idx'||k==='gear'||k==='gutter'||k==='als'?a[j]:k==='h'?a[j]+wrapA(b[j]-a[j])*u:lerp(a[j],b[j],u));
  P.jump=a[N]>=0?{t:a[N],dur:1}:null;lightsOn=!!a[N+1];
  $('caption').textContent=P.jump?'ジャンプ！':P.gutter?'溝走り':P.drift>.4?'ドリフト':'';
  if(rival){rival.s=lerp(a[N+2],b[N+2],u);rival.e=lerp(a[N+3],b[N+3],u);rival.yaw=lerp(a[N+4],b[N+4],u);rival.v=a[N+5];poseRival(0);
    rival.m.userData.wheels.forEach(w=>w.w.userData.spin.rotation.x+=rival.v*dt/.3)}
}
function finishRace(){
  const win=rival?(rival.done?'LOSE…':'WIN！'):'GOAL';
  const hi=addRank({t:raceT,e:opt.engine,d:new Date().toLocaleDateString('ja-JP')});
  $('resTitle').textContent=win+(hi===0?'　新記録！':'');
  $('resBody').innerHTML=`<div>タイム <b class="big">${fmt(raceT)}</b></div><div>最高速度 ${Math.round(P.topSpeed)} km/h ／ 走り点 ${Math.round(P.score)}${rival?' ／ 相手 '+rival.d.name:''}</div>`+rankTable(opt.course,opt.dir,hi,opt.weather);
  $('result').style.display='block';$('result').classList.remove('min');$('resToggle').textContent='隠す';
  repWait=0;state='result';resT=3;
}
let resT=0;

/* ---------- 画面コントローラー ---------- */
const stick={id:null,v:0};
{
  const base=$('stick'),knob=$('knob');
  const move=e=>{const r=base.getBoundingClientRect(),x=clamp((e.clientX-r.left-r.width/2)/(r.width*.36),-1,1);stick.v=Math.abs(x)<.08?0:x;knob.style.transform=`translateX(${x*r.width*.28}px)`};
  const end=e=>{if(e.pointerId!==stick.id)return;stick.id=null;stick.v=0;knob.style.transform=''};
  base.addEventListener('pointerdown',e=>{e.preventDefault();stick.id=e.pointerId;base.setPointerCapture(e.pointerId);move(e)});
  base.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)move(e)});
  base.addEventListener('pointerup',end);base.addEventListener('pointercancel',end);
  const HOLD=['ArrowUp','ArrowDown','Space'];
  document.querySelectorAll('[data-k]').forEach(b=>{
    const k=b.dataset.k;
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}
      if(HOLD.includes(k))touch[k]=true;else action(k)});
    const off=()=>{b.classList.remove('on');touch[k]=false};
    ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,off));
  });
  addEventListener('contextmenu',e=>e.preventDefault());
}

/* ---------- 天候 ---------- */
const precip={};
{
  const BX=34,BY=16;
  const rg=new THREE.BufferGeometry(),rp=new Float32Array(1600*6);rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
  precip.rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xaac4e8,transparent:true,opacity:.45}));
  const sg=new THREE.BufferGeometry(),sp=new Float32Array(2600*3);sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const dot=canvasTex(32,32,c=>{const g=c.createRadialGradient(16,16,1,16,16,15);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,32)});
  precip.snow=new THREE.Points(sg,new THREE.PointsMaterial({map:dot,size:.13,transparent:true,depthWrite:false}));
  const seed=n=>Array.from({length:n},()=>[Math.random()*BX,Math.random()*BY,Math.random()*BX,Math.random()]);
  const drops=seed(1600),flakes=seed(2600),wrap=(v,c,s)=>c+((((v-c)%s)+s*1.5)%s)-s/2;
  precip.rain.frustumCulled=precip.snow.frustumCulled=false;scene.add(precip.rain,precip.snow);
  precip.update=dt=>{
    const w=opt.weather,c=camera.position;precip.rain.visible=w==='rain';precip.snow.visible=w==='snow';
    if(w==='clear')return;
    const rain=w==='rain',list=rain?drops:flakes,arr=rain?rp:sp;
    for(let i=0;i<list.length;i++){const d=list[i];
      d[1]-=dt*(rain?17+d[3]*5:1.3+d[3]);if(!rain){d[0]+=Math.sin(time*1.3+d[3]*20)*dt*.6;d[2]+=Math.cos(time+d[3]*31)*dt*.5}
      const x=wrap(d[0],c.x,BX),z=wrap(d[2],c.z,BX);let y=wrap(d[1],c.y+2,BY);
      if(Math.hypot(x-P.x,z-P.z)<2.2&&y<P.y+1.8)y=P.y-20; /* 車内には降らない */
      if(rain)arr.set([x,y,z,x+.03,y+.5,z],i*6);else arr.set([x,y,z],i*3);
    }
    (rain?rg:sg).attributes.position.needsUpdate=true;
  };
}
/* ワイパー */
const wipers=[-.56,.1].map(x=>{const g=new THREE.Group();g.position.set(x,.952,.675);g.rotation.x=-.99;const arm=new THREE.Group();g.add(arm);box(arm,.46,.014,.012,basic(0x08080a),.23,0,0);box(arm,.4,.028,.008,basic(0x111114),.27,.012,0);U.cockpit.add(g);return{g,arm}});
function updateWipers(){const on=opt.weather!=='clear';wipers.forEach(w=>{w.g.visible=on;if(on)w.arm.rotation.z=.04+(1-Math.cos(time*(opt.weather==='rain'?5.5:3)))*.75})}

/* ---------- 視点 ---------- */
const VIEW_NAMES=['車内（運転席）','車の後ろ','車内（メーターとハンドル）','フロントガラスのみ','車外（上半分）','車外（遠め）','車外（タイヤ横）'];
const VIEW_ORDER=[0,2,3,1,4,5,6];
const nextView=v=>VIEW_ORDER[(VIEW_ORDER.indexOf(v)+1)%VIEW_ORDER.length];
function cycleView(){
  if(demo||state==='replay'){
    if(!manual){manual=true;view=VIEW_ORDER[0]}else if(view===VIEW_ORDER[VIEW_ORDER.length-1])manual=false;else view=nextView(view);
    message(manual?VIEW_NAMES[view]:'自動カメラ',1);
  }else{view=nextView(view);message(VIEW_NAMES[view],1)}
  camInit=true;
}

/* ---------- メニュー ---------- */
function fill(id,entries,val){const s=$(id);s.innerHTML=entries.map(([v,n])=>`<option value="${v}">${n}</option>`).join('');s.value=val}
fill('course',Object.entries(COURSES).map(([k,v])=>[k,v.name]),opt.course);
fill('dir',[['down','下り'],['up','登り']],opt.dir);
fill('time',[['night','夜'],['day','昼'],['dusk','夕暮れ']],opt.time);
fill('weather',Object.entries(WEATHER).map(([k,v])=>[k,v.name]),opt.weather);
fill('engine',Object.entries(ENGINES).map(([k,v])=>[k,v.name]),opt.engine);
fill('rival',[...Object.entries(RIVALS).map(([k,v])=>[k,v.name]),['none','なし（単独走行）']],opt.rival);
fill('trans',[['at','AT（自動変速）'],['mt','MT（Q/Eで変速）']],opt.trans);
fill('assist',[['on','あり（おすすめ）'],['off','なし']],opt.assist);
const readOpt=()=>Object.keys(opt).forEach(k=>opt[k]=$(k).value);
function begin(isDemo){
  Snd.init();readOpt();$('menu').style.display='none';$('result').style.display='none';$('hud').style.display='block';
  if(document.activeElement)document.activeElement.blur();
  load(isDemo);
}
function toMenu(){state='menu';demo=true;starter.visible=false;showMenuRank();$('menu').style.display='flex';$('result').style.display='none';$('hud').style.display='none';for(const k in keys)keys[k]=false}
/* 起動時: 短い魅せるデモを全面表示してからトップメニューへ（タップ／キーでスキップ） */
function startStartupDemo(){
  opt.demoMode='show';$('demoMode').value='show';
  opt.time='day';$('time').value='day';
  load(true);state='startup';startupT=12;startupElapsed=0;view=1;P.v=0;P.vl=0;P.vt=0;
  if(rival)rival.m.visible=false;
  {const q=trackPos(T,40,0);P.x=q.x;P.z=q.z;P.y=q.y;P.h=q.h;P.e=0;P.idx=q.i}
  document.body.classList.add('startup-demo');
  $('menu').style.display='none';$('result').style.display='none';$('hud').style.display='block';
  $('app').classList.add('nopad');resize();
}
function endStartupDemo(){
  if(state!=='startup')return;
  document.body.classList.remove('startup-demo');
  $('app').classList.toggle('nopad',$('padsel').value==='off');
  /* デモは昼間、トップメニューは夕暮れ選択に戻す */
  opt.time='dusk';$('time').value='dusk';load(true);state='menu';
  toMenu();resize();
}
addEventListener('pointerdown',()=>{if(state==='startup')endStartupDemo()});
$('go').onclick=()=>begin(false);$('demo').onclick=()=>begin(true);
$('again').onclick=()=>begin(false);$('back').onclick=toMenu;
['course','dir','time','weather','engine','rival','demoMode'].forEach(id=>$(id).onchange=()=>{readOpt();load(true);state='menu';showMenuRank()});
function toggleFullscreen(){
  const el=document.documentElement;
  if(document.fullscreenElement||document.webkitFullscreenElement){
    (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  }else if(el.requestFullscreen||el.webkitRequestFullscreen){
    const r=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
    if(r&&r.catch)r.catch(()=>alert('全画面にできませんでした'));
  }else alert('このブラウザは全画面表示に対応していません');
}
$('fullscreen').onclick=toggleFullscreen;
const syncFullscreen=()=>{$('fullscreen').textContent=(document.fullscreenElement||document.webkitFullscreenElement)?'⛶ 全画面を終了':'⛶ 全画面';resize()};
document.addEventListener('fullscreenchange',syncFullscreen);
document.addEventListener('webkitfullscreenchange',syncFullscreen);
$('resToggle').onclick=()=>{$('resToggle').textContent=$('result').classList.toggle('min')?'結果':'隠す'};
function resize(){const v=$('view'),w=v.clientWidth||1,h=v.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
if(window.ResizeObserver)new ResizeObserver(resize).observe($('view'));addEventListener('resize',resize);resize();
$('padsel').onchange=()=>{$('app').classList.toggle('nopad',$('padsel').value==='off');resize()};
showMenuRank();
startStartupDemo();
const origBegin=begin;
begin=d=>{view=d?1:0;origBegin(d)};
requestAnimationFrame(frame);
window.SIM={look(x,y,z){camera.position.set(P.x+Math.cos(P.h)*x+Math.sin(P.h)*z,P.y+y,P.z-Math.sin(P.h)*x+Math.cos(P.h)*z);camera.up.set(0,1,0);camera.lookAt(P.x,P.y+.7,P.z);camera.fov=46;camera.updateProjectionMatrix();U.cabin.visible=true;U.cockpit.visible=false;renderer.render(scene,camera)},top(){camera.position.set(P.x-Math.sin(P.h)*14,P.y+24,P.z-Math.cos(P.h)*14);camera.lookAt(P.x-Math.sin(P.h)*8,P.y,P.z-Math.cos(P.h)*8);renderer.render(scene,camera)},P,opt,keys,step,render,load,begin:d=>begin(d),get T(){return T},get rival(){return rival},get state(){return state},setView:v=>{view=v;camInit=true},get world(){return world},get demoMode(){return demoMode},get demoJumpCount(){return demoJumpCount},get jumps(){return jumps},get showSegments(){return SHOW_SEGMENTS},get startupT(){return startupT},endStartupDemo};
