(function(){
'use strict';
var VERSION='Ver.20270101.1.07';
var LS_SETTINGS='dejarik.settings.v1';
var LS_RECORDS='dejarik.records.v1';
var LS_SAVE='dejarik.save.v1';
var CATEGORIES=['Power','Offense','Defense','Mobile'];
var PLAYER_COLORS=[0x35c8ff,0xff5470];
var PLAYER_CSS=['#35c8ff','#ff5470'];
var DICE_FACES=['','⚀','⚁','⚂','⚃','⚄','⚅'];

function $(id){return document.getElementById(id);}
function clone(o){return JSON.parse(JSON.stringify(o));}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function loadJSON(key,fallback){try{var v=localStorage.getItem(key);return v?JSON.parse(v):clone(fallback);}catch(e){return clone(fallback);}}
function saveJSON(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch(e){}}

var savedSettings=loadJSON(LS_SETTINGS,{});
function defaultQuality(){
  var touch=(navigator.maxTouchPoints||0)>0;
  var small=Math.min(screen.width||9999,screen.height||9999)<900;
  var cores=navigator.hardwareConcurrency||4;
  if(touch&&small)return 'medium';          // phone / small tablet
  if(touch)return cores>=6?'high':'medium'; // larger tablet
  return cores>=8?'ultra':'high';           // desktop
}
var settings=Object.assign({volume:0.7,quality:defaultQuality(),animSpeed:1,difficulty:'normal',mode:'cpu',monsterStyle:'new'},savedSettings);
if(['new','classic'].indexOf(settings.monsterStyle)<0)settings.monsterStyle='new';
if(['low','medium','high','ultra'].indexOf(settings.quality)<0)settings.quality=defaultQuality();
var records=Object.assign({games:0,playerWins:0,cpuWins:0,p0Wins:0,p1Wins:0,history:[]},loadJSON(LS_RECORDS,{}));
var selections={0:['savrip','ghhhk','kintan','klor'],1:['monnok','houjix','ngok','grimtaash']};
var mode=settings.mode||'cpu';
var difficulty=settings.difficulty||'normal';
var state=null;
var selectedPieceId=null;
var busy=false;
var gameId=null;
var recorded=false;
var audio=null;
var demoRunning=false;
var demoTimer=null;
var lastActivity=Date.now();
var idleActive=false;
var idleReturning=false;
var idlePlans={};
var idleSoundAt=0;
var IDLE_MS=30000;
try{var idleParam=parseFloat(new URLSearchParams(location.search).get('idle'));if(idleParam>0)IDLE_MS=idleParam*1000;}catch(e){}
var previewCtx=null;
try{audio=window.DejarikAudio&&DejarikAudio.createAudioManager();}catch(e){audio=null;}
function play(name){if(audio){try{audio.setVolume(settings.volume);audio.play(name);}catch(e){}}}
function monsterModels(){return (settings.monsterStyle==='classic'&&window.DejarikModelsClassic)?window.DejarikModelsClassic:window.DejarikModels;}
function toast(msg){var t=$('toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(toast._timer);toast._timer=setTimeout(function(){t.classList.add('hidden');},2400);}

/* ---------- Three.js scene ---------- */
var renderer,scene,camera,raycaster,boardGroup,pieceGroup,highlightGroup,particles,scanRings=[];
var pieceMeshes={};
var boardMeshes=[];
var tweens=[];
var shockwaves=[];
var bursts=[];
var camTheta=0,camPhi=0.92,camRadius=10.9;
var camTarget=null,camTargetGoal=null;
var camZoomFx=0,camZoomGoal=0,camPhiFx=0,camPhiGoal=0,camShake=0;
var combatFx={active:false,skip:false};
var clockStart=performance.now();

function cellPosition(cell){
  if(cell==='C')return new THREE.Vector3(0,0,0);
  var parts=String(cell).split('-'),orbit=parseInt(parts[0],10),ray=parseInt(parts[1],10);
  var radius=orbit===1?1.78:3.23;
  var theta=ray*Math.PI/6;
  return new THREE.Vector3(Math.sin(theta)*radius,0,Math.cos(theta)*radius);
}
function sectorMesh(inner,outer,ray,color,opacity){
  var center=ray*Math.PI/6,half=Math.PI/12-0.012;
  var shape=new THREE.Shape();
  var steps=20,i,a,x,y;
  for(i=0;i<=steps;i++){a=center-half+(2*half*i/steps);x=Math.sin(a)*outer;y=-Math.cos(a)*outer;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
  for(i=steps;i>=0;i--){a=center-half+(2*half*i/steps);x=Math.sin(a)*inner;y=-Math.cos(a)*inner;shape.lineTo(x,y);}
  shape.closePath();
  var geo=new THREE.ShapeGeometry(shape);
  var mat=new THREE.MeshStandardMaterial({color:color,transparent:true,opacity:opacity,emissive:color,emissiveIntensity:0.07,side:THREE.DoubleSide,depthWrite:false});
  var mesh=new THREE.Mesh(geo,mat);
  mesh.rotation.x=-Math.PI/2;mesh.position.y=0.035;
  return mesh;
}
function makeLabel(text,color){
  var canvas=document.createElement('canvas');canvas.width=256;canvas.height=56;
  var ctx=canvas.getContext('2d');ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.shadowColor=color;ctx.shadowBlur=10;ctx.fillStyle='#ffffff';ctx.fillText(text,128,28);
  var tex=new THREE.CanvasTexture(canvas);
  var spr=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  spr.scale.set(1.45,0.32,1);spr.position.y=1.78;
  return spr;
}
function initThree(){
  var wrap=$('canvasWrap');
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x02050d,0);
  if(THREE.sRGBEncoding)renderer.outputEncoding=THREE.sRGBEncoding;
  if(THREE.ACESFilmicToneMapping){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;}
  wrap.appendChild(renderer.domElement);
  scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0x061426,0.018);
  camera=new THREE.PerspectiveCamera(46,1,0.1,100);
  camTarget=new THREE.Vector3(0,0.35,0);camTargetGoal=camTarget.clone();
  raycaster=new THREE.Raycaster();
  scene.add(new THREE.HemisphereLight(0xbfeaff,0x0a1830,0.55));
  scene.add(new THREE.AmbientLight(0x9fd8ff,0.35));
  var key=new THREE.DirectionalLight(0xd8f4ff,0.65);key.position.set(4,9,5);scene.add(key);
  var key2=new THREE.PointLight(0x66d9ff,1.6,32);key2.position.set(0,7,3);scene.add(key2);
  var red=new THREE.PointLight(0xff5470,0.7,24);red.position.set(0,4,-7);scene.add(red);
  var blue=new THREE.PointLight(0x35c8ff,0.7,24);blue.position.set(0,4,7);scene.add(blue);
  var under=new THREE.PointLight(0x2fbfff,0.9,14);under.position.set(0,0.6,0);scene.add(under);

  boardGroup=new THREE.Group();scene.add(boardGroup);
  var importedBoard=null;
  try{importedBoard=window.DejarikModels&&DejarikModels.createBoard&&DejarikModels.createBoard();}catch(e){importedBoard=null;}
  if(importedBoard){boardGroup.add(importedBoard);}
  else{
    var profile=[[0.0,-0.46],[3.9,-0.46],[4.55,-0.40],[4.82,-0.26],[4.86,-0.10],[4.68,-0.015],[4.55,0.0],[0.0,0.0]].map(function(pt){return new THREE.Vector2(pt[0],pt[1]);});
    var base=new THREE.Mesh(new THREE.LatheGeometry(profile,128),new THREE.MeshStandardMaterial({color:0x122a4a,metalness:0.72,roughness:0.26,emissive:0x07304d,emissiveIntensity:0.32}));
    boardGroup.add(base);
  }
  [4.70,4.30].forEach(function(rr,idx){
    var trim=new THREE.Mesh(new THREE.TorusGeometry(rr,idx?0.016:0.026,10,160),new THREE.MeshBasicMaterial({color:idx?0x2fbfff:0x8feaff,transparent:true,opacity:idx?0.55:0.95,depthWrite:false,blending:THREE.AdditiveBlending}));
    trim.rotation.x=Math.PI/2;trim.position.y=idx?-0.30:-0.045;boardGroup.add(trim);
  });
  // orbit boundary guide rings + ray spokes (hologram grid)
  [1.10,2.49,3.98].forEach(function(rr){
    var guide=new THREE.Mesh(new THREE.TorusGeometry(rr,0.022,8,160),new THREE.MeshBasicMaterial({color:0xbdf3ff,transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending}));
    guide.rotation.x=Math.PI/2;guide.position.y=0.062;boardGroup.add(guide);
  });
  for(var sp=0;sp<12;sp++){
    var sa=sp*Math.PI/6+Math.PI/12;
    var spokeGeo=new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(Math.sin(sa)*1.10,0.062,Math.cos(sa)*1.10),
      new THREE.Vector3(Math.sin(sa)*3.98,0.062,Math.cos(sa)*3.98)]);
    boardGroup.add(new THREE.Line(spokeGeo,new THREE.LineBasicMaterial({color:0x9feaff,transparent:true,opacity:0.85})));
  }
  var rim=new THREE.Mesh(new THREE.TorusGeometry(4.55,0.055,12,96),new THREE.MeshBasicMaterial({color:0x54dcff,transparent:true,opacity:0.9}));
  rim.rotation.x=Math.PI/2;rim.position.y=0.0;boardGroup.add(rim);
  var innerRim=new THREE.Mesh(new THREE.TorusGeometry(1.08,0.035,10,72),new THREE.MeshBasicMaterial({color:0xbdf3ff,transparent:true,opacity:0.85}));
  innerRim.rotation.x=Math.PI/2;innerRim.position.y=0.055;boardGroup.add(innerRim);

  // 取り込み盤面の上面はまだらでマスが読めないため、遊技面は
  // 落ち着いた濃紺の面で覆い、マスの市松をはっきり描く。
  // 盤面モデルの縁・側面・赤いランプはそのまま見える。
  var playSurface=new THREE.Mesh(new THREE.CircleGeometry(4.04,96),new THREE.MeshStandardMaterial({color:0x081c33,transparent:true,opacity:0.94,emissive:0x0a2c4d,emissiveIntensity:0.35,side:THREE.DoubleSide,depthWrite:false}));
  playSurface.rotation.x=-Math.PI/2;playSurface.position.y=0.026;boardGroup.add(playSurface);
  var center=new THREE.Mesh(new THREE.CircleGeometry(1.05,56),new THREE.MeshStandardMaterial({color:0x14557f,transparent:true,opacity:0.96,emissive:0x1d7fb8,emissiveIntensity:0.45,side:THREE.DoubleSide,depthWrite:false}));
  center.rotation.x=-Math.PI/2;center.position.y=0.04;center.userData.cell='C';boardGroup.add(center);boardMeshes.push(center);
  [0.72,0.44].forEach(function(rr,idx){
    var emblem=new THREE.Mesh(new THREE.TorusGeometry(rr,0.018,8,96),new THREE.MeshBasicMaterial({color:0xe8fbff,transparent:true,opacity:0.8-idx*0.25,depthWrite:false,blending:THREE.AdditiveBlending}));
    emblem.rotation.x=Math.PI/2;emblem.position.y=0.065;boardGroup.add(emblem);
  });
  for(var orbit=1;orbit<=2;orbit++){
    for(var ray=0;ray<12;ray++){
      var dark=((orbit+ray)%2===0);
      var mesh=sectorMesh(orbit===1?1.13:2.53,orbit===1?2.45:3.95,ray,dark?0x0c3054:0x256aa0,dark?0.96:0.92);
      mesh.userData.cell=orbit+'-'+ray;boardGroup.add(mesh);boardMeshes.push(mesh);
    }
  }
  // projector cone and scan rings
  var coneMat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(0x2fbfff)},uStrength:{value:1.0}},
    vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vW;void main(){vUv=uv;vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader:'precision highp float;uniform float uTime;uniform vec3 uColor;uniform float uStrength;varying vec2 vUv;varying vec3 vN;varying vec3 vW;void main(){vec3 V=normalize(cameraPosition-vW);float fr=pow(1.0-abs(dot(normalize(vN),V)),2.0);float vert=smoothstep(0.0,0.25,vUv.y)*smoothstep(1.0,0.55,vUv.y);float scan=0.75+0.25*sin(vUv.y*90.0-uTime*4.0);float a=(0.014+fr*0.055)*vert*scan*uStrength;gl_FragColor=vec4(uColor,a);}'
  });
  var cone=new THREE.Mesh(new THREE.ConeGeometry(4.25,3.4,96,1,true),coneMat);
  cone.position.y=1.72;boardGroup.add(cone);boardGroup.userData.coneMat=coneMat;
  for(var i=0;i<5;i++){
    var ring=new THREE.Mesh(new THREE.TorusGeometry(4.18,0.012,8,96),new THREE.MeshBasicMaterial({color:0x7feaff,transparent:true,opacity:0.28,depthWrite:false,blending:THREE.AdditiveBlending}));
    ring.rotation.x=Math.PI/2;ring.userData.phase=i/5;scene.add(ring);scanRings.push(ring);
  }
  // particles
  var spriteCanvas=document.createElement('canvas');spriteCanvas.width=spriteCanvas.height=64;
  var sctx=spriteCanvas.getContext('2d');
  var grad=sctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(0.35,'rgba(180,240,255,0.75)');grad.addColorStop(1,'rgba(120,220,255,0)');
  sctx.fillStyle=grad;sctx.fillRect(0,0,64,64);
  var spriteTex=new THREE.CanvasTexture(spriteCanvas);
  var count=1800,pos=new Float32Array(count*3);
  for(var p=0;p<count;p++){var a=Math.random()*Math.PI*2,r=0.4+Math.pow(Math.random(),0.7)*4.6;pos[p*3]=Math.cos(a)*r;pos[p*3+1]=Math.pow(Math.random(),1.4)*3.6;pos[p*3+2]=Math.sin(a)*r;}
  var pgeo=new THREE.BufferGeometry();pgeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  particles=new THREE.Points(pgeo,new THREE.PointsMaterial({color:0x8feaff,size:0.062,map:spriteTex,transparent:true,opacity:0.55,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));
  scene.add(particles);
  highlightGroup=new THREE.Group();scene.add(highlightGroup);
  pieceGroup=new THREE.Group();scene.add(pieceGroup);
  resize();applyQuality();bindPointer();requestAnimationFrame(renderLoop);
}
function resize(){
  if(!renderer)return;var wrap=$('canvasWrap');var w=wrap.clientWidth||800,h=wrap.clientHeight||520;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
window.addEventListener('resize',function(){resize();resizePreview();});
function applyQuality(){
  if(window.DejarikModels&&DejarikModels.setQuality){try{DejarikModels.setQuality(settings.quality);}catch(e){}}
  if(window.DejarikModelsClassic&&DejarikModelsClassic.setQuality){try{DejarikModelsClassic.setQuality(settings.quality);}catch(e){}}
  if(!renderer)return;
  var dpr=window.devicePixelRatio||1;
  var ratio={low:1,medium:1.5,high:2,ultra:2.5}[settings.quality]||2;
  renderer.setPixelRatio(Math.min(ratio,dpr));
  if(particles){
    particles.visible=settings.quality!=='low';
    particles.geometry.setDrawRange(0,{medium:600,high:1200,ultra:1800}[settings.quality]||1200);
  }
  scanRings.forEach(function(r){r.visible=settings.quality!=='low';});
  if(boardGroup&&boardGroup.userData.coneMat){
    boardGroup.userData.coneMat.uniforms.uStrength.value=
      {low:0.35,medium:0.7,high:1.0,ultra:1.25}[settings.quality]||1.0;
  }
  resize();
}
function updateCamera(){
  camPhi=clamp(camPhi,0.28,1.32);camRadius=clamp(camRadius,7,17);
  var radius=clamp(camRadius+camZoomFx,6.0,17);
  var phi=clamp(camPhi+camPhiFx,0.24,1.36);
  camera.position.set(Math.sin(camTheta)*Math.sin(phi)*radius,Math.cos(phi)*radius,Math.cos(camTheta)*Math.sin(phi)*radius);
  var look=camTarget?camTarget.clone():new THREE.Vector3(0,0.35,0);
  if(camShake>0.002){
    look.x+=(Math.random()-0.5)*camShake;
    look.y+=(Math.random()-0.5)*camShake*0.7;
    look.z+=(Math.random()-0.5)*camShake;
  }
  camera.lookAt(look);
}
function addTween(duration,update){
  return new Promise(function(resolve){
    var d=Math.max(30,duration/Math.max(0.2,settings.animSpeed));
    if(combatFx.active&&combatFx.skip)d=Math.max(25,d*0.07);
    tweens.push({start:performance.now(),duration:d,update:update,resolve:resolve,skippable:combatFx.active});
  });
}
function skipCombatFx(){
  if(!combatFx.active||combatFx.skip)return;
  combatFx.skip=true;
  var now=performance.now();
  tweens.forEach(function(tw){
    if(tw.skippable){
      var remain=Math.min(60,tw.duration*0.1+20);
      tw.start=now-(tw.duration-remain);
    }
  });
  var b=$('btnSkipFx');if(b)b.textContent='▶▶ 早送り中…';
}
function ease(k){return k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;}
function wait(ms){return addTween(ms,function(){});}
function shockwave(position,color){
  var mesh=new THREE.Mesh(new THREE.TorusGeometry(0.25,0.035,10,48),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending}));
  mesh.rotation.x=Math.PI/2;mesh.position.copy(position);mesh.position.y=0.55;scene.add(mesh);
  shockwaves.push({mesh:mesh,start:performance.now(),duration:650/Math.max(0.2,settings.animSpeed)});
}
function renderLoop(now){
  requestAnimationFrame(renderLoop);
  var t=(now-clockStart)/1000;
  if(camTarget&&camTargetGoal)camTarget.lerp(camTargetGoal,0.07);
  camZoomFx+=(camZoomGoal-camZoomFx)*0.07;
  camPhiFx+=(camPhiGoal-camPhiFx)*0.07;
  camShake*=0.86;if(camShake<0.002)camShake=0;
  updateCamera();
  // tweens
  for(var i=tweens.length-1;i>=0;i--){var tw=tweens[i],k=clamp((now-tw.start)/tw.duration,0,1);tw.update(ease(k));if(k>=1){tweens.splice(i,1);tw.resolve();}}
  for(var s=shockwaves.length-1;s>=0;s--){var sw=shockwaves[s],sk=clamp((now-sw.start)/sw.duration,0,1);var sc=1+sk*5;sw.mesh.scale.set(sc,sc,sc);sw.mesh.material.opacity=0.95*(1-sk);if(sk>=1){scene.remove(sw.mesh);shockwaves.splice(s,1);}}
  for(var b=bursts.length-1;b>=0;b--){
    var bu=bursts[b],bk=clamp((now-bu.start)/bu.duration,0,1),bt=(now-bu.start)/1000;
    var attr=bu.points.geometry.getAttribute('position');
    for(var pi=0;pi<bu.vel.length;pi++){
      var v=bu.vel[pi];
      attr.setXYZ(pi,v.x*bt,v.y*bt-1.5*bt*bt,v.z*bt);
    }
    attr.needsUpdate=true;
    bu.points.material.opacity=0.95*(1-bk);
    if(bk>=1){scene.remove(bu.points);bu.points.geometry.dispose();bu.points.material.dispose();bursts.splice(b,1);}
  }
  if(particles){particles.rotation.y=t*0.045;particles.position.y=Math.sin(t*0.5)*0.05;}
  if(boardGroup&&boardGroup.userData.coneMat)boardGroup.userData.coneMat.uniforms.uTime.value=t;
  scanRings.forEach(function(r){var ph=(t*0.16+r.userData.phase)%1;r.position.y=0.08+ph*2.5;r.material.opacity=0.30*(1-ph);var sc=1-ph*0.12;r.scale.set(sc,sc,sc);});
  highlightGroup.children.forEach(function(h,idx){var sc=1+Math.sin(t*5+idx)*0.06;h.scale.set(sc,sc,sc);});
  Object.keys(pieceMeshes).forEach(function(uid){
    var rec=pieceMeshes[uid];if(!rec.wrapper.visible)return;
    {var mm=monsterModels();if(mm&&mm.animateCreature){try{mm.animateCreature(rec.model,t+rec.phase,{moving:!!rec.moving,prone:!!rec.prone,pose:rec.poseFn||null});}catch(e){}}}
    if(rec.selectionRing.visible){var sc=1+Math.sin(t*6)*0.08;rec.selectionRing.scale.set(sc,sc,sc);}
  });
  checkIdle(now);updateIdle(t);
  renderer.render(scene,camera);
  renderPreview(t);
}

/* ---------- pieces ---------- */
function creature(id){return DejarikEngine.creatureById(id);}
function shortName(id){return creature(id).name.split(' ')[0];}
function setOpacity(rec,opacity){
  {var mm=monsterModels();if(mm&&mm.setCreatureOpacity){try{mm.setCreatureOpacity(rec.model,opacity);return;}catch(e){}}}
  rec.model.traverse(function(o){if(o.material){o.material.transparent=true;o.material.opacity=opacity;}});
}
function createPieceMesh(piece){
  var wrapper=new THREE.Group();
  var model=monsterModels().createCreature(piece.creatureId,PLAYER_COLORS[piece.owner]);
  model.scale.setScalar(0.95);
  wrapper.add(model);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(0.48,0.035,10,48),new THREE.MeshBasicMaterial({color:PLAYER_COLORS[piece.owner],transparent:true,opacity:0.95,depthWrite:false}));
  ring.rotation.x=Math.PI/2;ring.position.y=0.07;wrapper.add(ring);
  var glow=new THREE.Mesh(new THREE.CircleGeometry(0.62,40),new THREE.MeshBasicMaterial({color:PLAYER_COLORS[piece.owner],transparent:true,opacity:0.13,depthWrite:false,blending:THREE.AdditiveBlending}));
  glow.rotation.x=-Math.PI/2;glow.position.y=0.055;wrapper.add(glow);
  var sel=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.045,10,56),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.98,depthWrite:false}));
  sel.rotation.x=Math.PI/2;sel.position.y=0.09;sel.visible=false;wrapper.add(sel);
  var label=makeLabel(shortName(piece.creatureId),PLAYER_CSS[piece.owner]);label.position.y=((model.userData&&model.userData.height)||1.2)*0.95+0.38;wrapper.add(label);
  var hit=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.58,1.55,12),new THREE.MeshBasicMaterial({visible:false}));
  hit.position.y=0.78;hit.userData.pieceId=piece.uid;wrapper.add(hit);
  wrapper.traverse(function(o){o.userData.pieceId=piece.uid;});
  pieceGroup.add(wrapper);
  var rec={wrapper:wrapper,model:model,ring:ring,selectionRing:sel,label:label,hit:hit,phase:Math.random()*10,prone:false,moving:false,poseFn:null};
  pieceMeshes[piece.uid]=rec;
  return rec;
}
function clearPieces(){
  Object.keys(pieceMeshes).forEach(function(uid){pieceGroup.remove(pieceMeshes[uid].wrapper);});
  pieceMeshes={};
}
function pieceVisualPosition(piece){
  var pos=cellPosition(piece.cell);
  if(state&&state.suddenDeath&&piece.cell==='C'){pos.x=piece.owner===0?-0.48:0.48;}
  return pos;
}
function faceCenter(rec,piece){
  if(state&&state.suddenDeath&&piece.cell==='C'){rec.wrapper.rotation.y=piece.owner===0?Math.PI/2:-Math.PI/2;return;}
  var p=pieceVisualPosition(piece);
  if(Math.abs(p.x)+Math.abs(p.z)>0.01)rec.wrapper.rotation.y=Math.atan2(-p.x,-p.z);
}
function syncPieceMesh(piece,immediate){
  var rec=pieceMeshes[piece.uid]||createPieceMesh(piece);
  var pos=pieceVisualPosition(piece);
  if(immediate)rec.wrapper.position.copy(pos);
  rec.wrapper.visible=piece.alive;
  rec.prone=piece.prone;
  rec.wrapper.scale.setScalar(1);
  rec.wrapper.rotation.x=0;rec.wrapper.rotation.z=0;
  rec.model.rotation.x=0;rec.model.rotation.y=0;
  rec.model.rotation.z=piece.prone?1.22:0;
  rec.model.position.y=piece.prone?0.34:0;
  faceCenter(rec,piece);
  rec.selectionRing.visible=(selectedPieceId===piece.uid&&piece.alive);
  return rec;
}
function syncAllPieces(immediate){
  if(!state)return;
  state.pieces.forEach(function(p){syncPieceMesh(p,immediate);});
}
async function spawnAnimation(){
  play('spawn');
  var jobs=state.pieces.map(function(piece,idx){
    var rec=syncPieceMesh(piece,true);
    rec.wrapper.visible=true;setOpacity(rec,0);rec.wrapper.position.y=-0.7;rec.wrapper.scale.setScalar(0.65);
    return wait(idx*90).then(function(){
      return addTween(620,function(k){setOpacity(rec,0.15+0.65*k);rec.wrapper.position.y=-0.7+0.7*k;rec.wrapper.scale.setScalar(0.65+0.35*k);});
    }).then(function(){setOpacity(rec,0.8);rec.wrapper.position.y=0;rec.wrapper.scale.setScalar(1);});
  });
  await Promise.all(jobs);
}

/* ---------- UI ---------- */
function playerName(owner){
  if(mode==='demo')return owner===0?'CPU青':'CPU赤';
  if(mode==='cpu')return owner===0?'あなた':'CPU（'+difficulty.toUpperCase()+'）';
  return owner===0?'プレイヤー1（青）':'プレイヤー2（赤）';
}
function isHumanTurn(){return !!state&&state.winner==null&&mode!=='demo'&&(mode==='2p'||state.current===0);}
function legalActions(){return state?DejarikEngine.legalActions(state,state.current):[];}
function updateHUD(){
  $('nameP0').textContent=playerName(0);$('nameP1').textContent=playerName(1);
  if(!state){$('turnBanner').textContent='タイトル画面から開始してください';return;}
  var alive=[0,1].map(function(o){return state.pieces.filter(function(p){return p.owner===o&&p.alive;}).length;});
  $('statusP0').textContent='残り '+alive[0]+' 体'+(state.current===0&&state.winner==null?' ・ 手番':'');
  $('statusP1').textContent='残り '+alive[1]+' 体'+(state.current===1&&state.winner==null?' ・ 手番':'');
  if(state.winner!=null)$('turnBanner').textContent=playerName(state.winner)+' の勝利！';
  else $('turnBanner').textContent=(state.suddenDeath?'⚡ SUDDEN DEATH ・ ':'')+playerName(state.current)+' のターン ・ 残り '+state.actionsLeft+' アクション';
  [0,1].forEach(function(owner){
    var list=$('list'+(owner===0?'P0':'P1'));list.innerHTML='';
    state.pieces.filter(function(p){return p.owner===owner;}).forEach(function(piece){
      var c=creature(piece.creatureId);
      var btn=document.createElement('button');btn.type='button';
      btn.className='piece-card'+(selectedPieceId===piece.uid?' selected':'')+(!piece.alive?' dead':'')+(piece.prone&&piece.alive?' prone':'');
      btn.innerHTML='<span class="pname">'+esc(c.name)+'</span><span class="pstats">'+esc(c.category)+' ・ 攻撃'+c.attack+' 防御'+c.defense+' 移動'+c.move+'</span><span class="pstate">'+(!piece.alive?'撃破':piece.prone?'転倒中':'出撃中')+'</span>';
      btn.disabled=!(isHumanTurn()&&state.current===owner&&piece.alive&&!busy);
      btn.addEventListener('click',function(){selectPiece(piece.uid);});
      list.appendChild(btn);
    });
  });
  var info='駒を選択してください';
  if(selectedPieceId&&state){
    var sp=state.pieces.filter(function(p){return p.uid===selectedPieceId;})[0];
    if(sp){var sc=creature(sp.creatureId);info=sc.name+' を選択中（攻撃'+sc.attack+' 防御'+sc.defense+' 移動'+sc.move+(sp.prone?'・転倒中':'')+'）';}
  }else if(state.winner!=null)info='対局終了';
  else if(mode==='demo')info='🎬 デモ対戦中：CPU同士が戦っています';
  else if(!isHumanTurn())info='CPUが考えています…';
  $('selectedInfo').textContent=info;
  var acts=legalActions();
  $('btnStand').disabled=!(isHumanTurn()&&!busy&&selectedPieceId&&acts.some(function(a){return a.type==='stand'&&a.pieceId===selectedPieceId;}));
  $('btnEndTurn').disabled=!(isHumanTurn()&&!busy);
  $('btnSave').disabled=!state||mode==='demo';$('btnExport').disabled=!state||mode==='demo';$('btnRestart').disabled=!state;
  var db=$('demoBanner');if(db)db.classList.toggle('hidden',mode!=='demo');
  var sb=$('btnStopDemo');if(sb)sb.classList.toggle('hidden',mode!=='demo');
  var log=$('logBox');log.innerHTML=(state.log||[]).slice(-30).map(function(x){return '<div>'+esc(x)+'</div>';}).join('');
  log.scrollTop=log.scrollHeight;
  updateDicePanel();
  syncAllPieces(false);
}
function updateDicePanel(){
  var panel=$('dicePanel');
  if(!state||!state.lastCombat){panel.classList.add('hidden');return;}
  var lc=state.lastCombat;
  function dice(arr){return (arr||[]).map(function(d){return DICE_FACES[d]||d;}).join(' ');}
  function nameOf(uid){var p=state.pieces.filter(function(x){return x.uid===uid;})[0];return p?creature(p.creatureId).name:uid;}
  var atkName=lc.attackerName||nameOf(lc.attackerId),defName=lc.defenderName||nameOf(lc.targetId||lc.defenderId);
  var mods=lc.modifiers||lc;
  var outcomeText={'defender-death':'防御側が倒れました','defender-push':'防御側が押し出されます','attacker-push':'攻撃側が押し出されます','attacker-death':'攻撃側が倒れました'}[lc.outcome]||lc.description||lc.outcome||'';
  panel.classList.remove('hidden');
  panel.innerHTML='<b>戦闘</b> '+esc(atkName)+' <span class="dice">'+dice(lc.attackRolls||lc.attackDice)+'</span> 合計 <b>'+lc.attackTotal+'</b>'+
    '　対　'+esc(defName)+' <span class="dice">'+dice(lc.defenseRolls||lc.defenseDice)+'</span> 合計 <b>'+lc.defenseTotal+'</b>'+
    '<br>'+esc(outcomeText)+
    ((mods.flanking||mods.reinforced||mods.pronePenalty)?'<br><small>'+(mods.flanking?'Flanking 攻撃+1　':'')+(mods.reinforced?'Reinforced 防御+1　':'')+(mods.pronePenalty?'転倒 防御-1':'')+'</small>':'');
}
function clearHighlights(){while(highlightGroup.children.length)highlightGroup.remove(highlightGroup.children[0]);}
function showHighlights(){
  clearHighlights();
  if(!selectedPieceId||!isHumanTurn())return;
  legalActions().filter(function(a){return a.pieceId===selectedPieceId;}).forEach(function(action){
    var cell=null,color=0x51ff9e;
    if(action.type==='move')cell=action.to;
    if(action.type==='attack'){var target=state.pieces.filter(function(p){return p.uid===action.targetId;})[0];if(target){cell=target.cell;color=0xff5470;}}
    if(!cell)return;
    var pos=cellPosition(cell);
    if(state.suddenDeath&&cell==='C'){var tp=state.pieces.filter(function(p){return p.uid===action.targetId;})[0];if(tp)pos.x=tp.owner===0?-0.48:0.48;}
    var ring=new THREE.Mesh(new THREE.TorusGeometry(action.type==='attack'?0.66:0.5,0.045,10,48),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.95,depthWrite:false}));
    ring.rotation.x=Math.PI/2;ring.position.set(pos.x,0.1,pos.z);highlightGroup.add(ring);
    if(action.type==='move'){
      var disc=new THREE.Mesh(new THREE.CircleGeometry(0.34,32),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.28,depthWrite:false,side:THREE.DoubleSide}));
      disc.rotation.x=-Math.PI/2;disc.position.set(pos.x,0.075,pos.z);highlightGroup.add(disc);
    }
  });
}
function selectPiece(uid){
  if(busy||!isHumanTurn())return;
  var piece=state.pieces.filter(function(p){return p.uid===uid;})[0];
  if(!piece||piece.owner!==state.current||!piece.alive)return;
  selectedPieceId=uid;play('select');updateHUD();showHighlights();
}
function saveGame(silent){
  if(!state||mode==='demo')return;
  saveJSON(LS_SAVE,{app:'dejarik',version:VERSION,state:state,selections:selections,mode:mode,difficulty:difficulty,gameId:gameId,recorded:recorded,savedAt:new Date().toISOString()});
  $('btnContinue').disabled=false;
  if(!silent)toast('対局を保存しました');
}
function hasSave(){try{return !!localStorage.getItem(LS_SAVE);}catch(e){return false;}}
function recordResult(){
  if(!state||state.winner==null||recorded||mode==='demo')return;
  recorded=true;records.games++;
  if(state.winner===0)records.p0Wins++;else records.p1Wins++;
  if(mode==='cpu'){if(state.winner===0)records.playerWins++;else records.cpuWins++;}
  records.history.unshift({date:new Date().toLocaleString('ja-JP'),mode:mode,difficulty:difficulty,winner:playerName(state.winner),turns:state.turn});
  records.history=records.history.slice(0,30);
  saveJSON(LS_RECORDS,records);saveGame(true);
}

/* ---------- battle special moves (Ver.20261212.1.01) ---------- */
var SPECIAL_MOVES={
  savrip:{name:'持ち上げ投げ',kind:'lift'},
  monnok:{name:'骨杖乱打',kind:'claws'},
  ghhhk:{name:'前脚蹴り連打',kind:'kick'},
  houjix:{name:'大顎突進',kind:'charge'},
  kintan:{name:'棍棒乱打',kind:'claws'},
  ngok:{name:'腕口ビンタ',kind:'slap'},
  klor:{name:'首振り跳ね上げ',kind:'horn'},
  grimtaash:{name:'噛みつき＆振り回し',kind:'bite'}
};
function burst(position,color,count){
  if(!scene)return;
  var n=Math.max(6,Math.round((count||26)*(settings.quality==='low'?0.4:1)));
  var pos=new Float32Array(n*3),vel=[];
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2,sp=0.7+Math.random()*1.9;
    vel.push(new THREE.Vector3(Math.cos(a)*sp,0.8+Math.random()*2.0,Math.sin(a)*sp));
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var points=new THREE.Points(geo,new THREE.PointsMaterial({color:color,size:0.075,transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending}));
  points.position.copy(position);points.position.y=Math.max(0.35,position.y+0.45);
  scene.add(points);
  bursts.push({points:points,vel:vel,start:performance.now(),duration:720/Math.max(0.2,settings.animSpeed)});
}
function slashArc(position,color,flip){
  if(!scene)return;
  var mesh=new THREE.Mesh(new THREE.TorusGeometry(0.52,0.045,8,28,2.3),
    new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  mesh.position.copy(position);mesh.position.y+=0.72;
  mesh.rotation.set(0.3,Math.random()*0.8-0.4,flip?2.4:0.6);
  scene.add(mesh);
  addTween(320,function(k){
    var sc=0.65+k*0.95;mesh.scale.set(sc,sc,sc);
    mesh.material.opacity=0.95*(1-k);
    mesh.rotation.z+=(flip?-0.045:0.045);
  }).then(function(){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();});
}
function showSkillBanner(text,colorCss){
  var el=$('skillBanner');if(!el)return;
  el.textContent=text;
  el.style.borderColor=colorCss;
  el.style.textShadow='0 0 14px '+colorCss+',0 0 36px '+colorCss;
  el.classList.remove('hidden');
}
function hideSkillBanner(){var el=$('skillBanner');if(el)el.classList.add('hidden');}
function setCombatFxUI(on){
  var h=$('fxHint'),b=$('btnSkipFx');
  if(h)h.classList.toggle('hidden',!on);
  if(b){b.classList.toggle('hidden',!on);b.textContent='▶▶ 早送り';}
}
function fxFace(rec,dir,dur){
  var from=rec.wrapper.rotation.y;
  var to=Math.atan2(dir.x,dir.z);
  var d=((to-from+Math.PI*3)%(Math.PI*2))-Math.PI;
  return addTween(dur||300,function(k){rec.wrapper.rotation.y=from+d*k;});
}
function fxMove(rec,to,dur,arc,spinY){
  var from=rec.wrapper.position.clone();
  var rotY=rec.wrapper.rotation.y;
  return addTween(dur,function(k){
    rec.wrapper.position.lerpVectors(from,to,k);
    rec.wrapper.position.y=from.y+(to.y-from.y)*k+Math.sin(k*Math.PI)*(arc||0);
    if(spinY)rec.wrapper.rotation.y=rotY+spinY*k;
  });
}
function fxImpact(pos,color,power,sound){
  play(sound||'hit');
  shockwave(pos.clone(),color);
  burst(pos,color,Math.round(26*(power||1)));
  camShake=Math.max(camShake,0.10*(power||1));
}
async function fxFlinch(rec,dir,power){
  var from=rec.wrapper.position.clone();
  var to=from.clone().add(dir.clone().multiplyScalar(0.15*(power||1)));
  to.y=from.y+0.07*(power||1);
  await fxMove(rec,to,110,0.03);
  await fxMove(rec,from,180,0);
}
async function fxProneTilt(rec){
  var fromZ=rec.model.rotation.z,fromY=rec.model.position.y;
  await addTween(320,function(k){
    rec.model.rotation.z=fromZ+(1.22-fromZ)*k;
    rec.model.position.y=fromY+(0.34-fromY)*k;
  });
}
async function fxDissolve(ctx){
  var rec=ctx.lRec;
  play('death');
  shockwave(rec.wrapper.position.clone(),ctx.lColor);
  burst(rec.wrapper.position,ctx.lColor,44);
  var startY=rec.wrapper.position.y;
  await addTween(800,function(k){
    setOpacity(rec,0.8*(1-k));
    rec.wrapper.position.y=startY+k*0.85;
    rec.wrapper.scale.setScalar(1-k*0.55);
    rec.model.rotation.y=k*2.6;
  });
  rec.wrapper.visible=false;
  rec.wrapper.scale.setScalar(1);
  rec.model.rotation.y=0;
  setOpacity(rec,0.8);
}
/* Loser fate resolution: death = finisher launch + dissolve,
   push = blown to destination cell, prone = slammed down in place. */
async function fxLaunchLoser(ctx){
  var rec=ctx.lRec;
  if(ctx.fate==='death'){
    var dest=rec.wrapper.position.clone().add(ctx.dir.clone().multiplyScalar(0.95));
    dest.y=1.2;
    play('throw');
    await fxMove(rec,dest,540,0.55,Math.PI*2);
    await fxDissolve(ctx);
  }else if(ctx.fate==='push'){
    var pdest=ctx.lDest.clone();pdest.y=0;
    play('throw');
    await fxMove(rec,pdest,660,0.9,Math.PI*1.5);
    rec.wrapper.position.copy(pdest);
    fxImpact(pdest,ctx.lColor,0.85,'slam');
    await addTween(230,function(k){rec.wrapper.position.y=Math.sin(k*Math.PI)*0.07*(1-k);});
    rec.wrapper.position.y=0;
    if(ctx.loserNext.prone)await fxProneTilt(rec);
  }else{
    var sdest=ctx.lDest.clone();sdest.y=0;
    var up=sdest.clone();up.y=0.95;
    play('throw');
    await fxMove(rec,up,320,0.3,Math.PI);
    await fxMove(rec,sdest,200,0,Math.PI);
    rec.wrapper.position.copy(sdest);
    fxImpact(sdest,ctx.lColor,1.35,'slam');
    await fxProneTilt(rec);
  }
}
function fxApproach(ctx,dist,dur){
  var to=ctx.lHome.clone().add(ctx.dir.clone().multiplyScalar(-dist));
  to.y=0.34;
  ctx.wRec.moving=true;
  return fxMove(ctx.wRec,to,dur||380,0.14).then(function(){ctx.wRec.moving=false;});
}

/* --- individual special moves: winner performs, loser fate resolved --- */
async function strikeLift(ctx){
  await fxApproach(ctx,0.66,400);
  var P={k:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.armL)parts.armL.rotation.x+=-1.55*P.k;
    if(parts.armR)parts.armR.rotation.x+=-1.55*P.k;
    if(parts.body)parts.body.rotation.x+=0.22*Math.min(1,P.k);
    if(parts.head)parts.head.rotation.x+=-0.25*P.k;
  };
  await addTween(260,function(k){P.k=k;});
  play('grab');
  fxImpact(ctx.lRec.wrapper.position,ctx.wColor,0.55,'grab');
  // lift the opponent overhead while it struggles
  ctx.lRec.poseFn=function(parts){
    var t=performance.now()*0.028;
    if(parts.armL)parts.armL.rotation.x+=Math.sin(t)*0.9;
    if(parts.armR)parts.armR.rotation.x+=Math.sin(t+Math.PI)*0.9;
    if(parts.legL)parts.legL.rotation.x+=Math.sin(t+1)*0.7;
    if(parts.legR)parts.legR.rotation.x+=Math.sin(t+1+Math.PI)*0.7;
    if(parts.tail)parts.tail.rotation.y+=Math.sin(t*1.4)*0.7;
    if(parts.head)parts.head.rotation.z+=Math.sin(t*0.9)*0.3;
  };
  play('lift');
  var held=ctx.wRec.wrapper.position.clone().add(ctx.dir.clone().multiplyScalar(0.44));
  held.y=1.58;
  var tiltFrom=ctx.lRec.model.rotation.z;
  await Promise.all([
    addTween(560,function(k){P.k=1+k*0.9;}),
    fxMove(ctx.lRec,held,560,0.25),
    addTween(560,function(k){ctx.lRec.model.rotation.z=tiltFrom+(0.55-tiltFrom)*k;})
  ]);
  play('roar');
  shockwave(ctx.wRec.wrapper.position.clone(),ctx.wColor);
  await wait(520);
  // throw / slam down
  ctx.lRec.poseFn=null;
  var throwArm=addTween(220,function(k){P.k=1.9-k*1.5;});
  await Promise.all([throwArm,fxLaunchLoser(ctx)]);
  ctx.wRec.poseFn=null;
}
async function strikeHeadbutt(ctx){
  await fxApproach(ctx,0.62,360);
  var P={head:0,arm:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.head)parts.head.rotation.x+=P.head;
    if(parts.armL)parts.armL.rotation.z+=0.7*P.arm;
    if(parts.armR)parts.armR.rotation.z+=-0.7*P.arm;
    if(parts.body)parts.body.rotation.x+=0.18*P.arm;
  };
  var hits=ctx.fate==='death'?4:3;
  for(var i=0;i<hits;i++){
    var last=i===hits-1;
    await addTween(200,function(k){P.head=-0.5*k;P.arm=k;});
    var from=ctx.wRec.wrapper.position.clone();
    var fwd=from.clone().add(ctx.dir.clone().multiplyScalar(last?0.34:0.24));
    play('attack');
    await Promise.all([
      addTween(130,function(k){P.head=-0.5+1.15*k;P.arm=1-k*0.6;}),
      fxMove(ctx.wRec,fwd,130,0.05)
    ]);
    fxImpact(ctx.lRec.wrapper.position,ctx.wColor,last?1.25:0.85,'hit');
    if(last){
      await fxLaunchLoser(ctx);
    }else{
      await fxFlinch(ctx.lRec,ctx.dir,0.9);
      await Promise.all([
        addTween(190,function(k){P.head=0.65*(1-k);P.arm=0.4*(1-k);}),
        fxMove(ctx.wRec,from,190,0.02)
      ]);
    }
  }
  ctx.wRec.poseFn=null;
}
async function strikeClaws(ctx){
  await fxApproach(ctx,0.64,340);
  var P={a:0,b:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.armL)parts.armL.rotation.x+=-2.3*P.a;
    if(parts.armR)parts.armR.rotation.x+=-2.3*P.b;
    if(parts.body)parts.body.rotation.y+=0.35*(P.a-P.b);
    if(parts.head)parts.head.rotation.x+=0.2*Math.max(P.a,P.b);
  };
  var hits=ctx.fate==='death'?5:4;
  for(var i=0;i<hits;i++){
    var last=i===hits-1,left=i%2===0;
    await addTween(150,function(k){if(left)P.a=k;else P.b=k;});
    play('slash');
    slashArc(ctx.lRec.wrapper.position,ctx.wColor,left);
    await addTween(110,function(k){if(left)P.a=1-k;else P.b=1-k;});
    fxImpact(ctx.lRec.wrapper.position,ctx.wColor,last?1.2:0.7,'slash');
    if(last)await fxLaunchLoser(ctx);
    else await fxFlinch(ctx.lRec,ctx.dir,0.65);
  }
  ctx.wRec.poseFn=null;
}
async function strikeSlap(ctx){
  await fxApproach(ctx,0.66,380);
  var P={a:0,b:0,lean:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.armL)parts.armL.rotation.x+=-1.9*P.a;
    if(parts.armR)parts.armR.rotation.x+=-1.9*P.b;
    if(parts.body)parts.body.rotation.x+=0.30*P.lean;
    if(parts.head)parts.head.rotation.z+=0.35*(P.a-P.b);
  };
  var hits=ctx.fate==='death'?5:4;
  for(var i=0;i<hits;i++){
    var last=i===hits-1,left=i%2===0;
    await addTween(170,function(k){if(left)P.a=k;else P.b=k;P.lean=k*0.6;});
    play('slap');
    await addTween(100,function(k){if(left)P.a=1-k;else P.b=1-k;P.lean=0.6+0.4*k;});
    fxImpact(ctx.lRec.wrapper.position,ctx.wColor,last?1.15:0.7,'slap');
    if(last)await fxLaunchLoser(ctx);
    else{
      await fxFlinch(ctx.lRec,ctx.perp.clone().multiplyScalar(left?1:-1),0.8);
      await addTween(140,function(k){P.lean=1-k;});
    }
  }
  ctx.wRec.poseFn=null;
}
async function strikeCharge(ctx){
  // back up, paw the ground, then charge head-down
  var back=ctx.wHome.clone().add(ctx.dir.clone().multiplyScalar(-0.6));
  back.y=0.34;
  await fxMove(ctx.wRec,back,360,0.1);
  var P={head:0,paw:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.head)parts.head.rotation.x+=0.6*P.head;
    if(parts.body)parts.body.rotation.x+=0.16*P.head;
    if(parts.legL)parts.legL.rotation.x+=Math.sin(performance.now()*0.03)*0.55*P.paw;
    if(parts.tail)parts.tail.rotation.x+=-0.4*P.head;
  };
  play('charge');
  await addTween(560,function(k){P.head=k;P.paw=k;});
  var contact=ctx.lHome.clone().add(ctx.dir.clone().multiplyScalar(-0.58));
  contact.y=0.34;
  ctx.wRec.moving=true;
  var dash=fxMove(ctx.wRec,contact,320,0.06);
  burst(ctx.wRec.wrapper.position,ctx.wColor,18);
  await dash;
  ctx.wRec.moving=false;
  fxImpact(ctx.lRec.wrapper.position,ctx.wColor,1.45,'slam');
  slashArc(ctx.lRec.wrapper.position,ctx.wColor,false);
  await fxLaunchLoser(ctx);
  ctx.wRec.poseFn=null;
}
async function strikeHorn(ctx){
  await fxApproach(ctx,0.68,380);
  var P={head:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.head)parts.head.rotation.x+=P.head;
    if(parts.body)parts.body.rotation.x+=0.14*Math.max(0,P.head);
  };
  await addTween(440,function(k){P.head=0.78*k;});
  play('horn');
  var airborne=ctx.lHome.clone().add(ctx.dir.clone().multiplyScalar(0.35));
  airborne.y=1.55;
  await Promise.all([
    addTween(280,function(k){P.head=0.78-1.7*k;}),
    fxMove(ctx.lRec,airborne,420,0.35,Math.PI)
  ]);
  fxImpact(airborne,ctx.wColor,1.1,'horn');
  burst(airborne,ctx.lColor,30);
  await wait(240);
  await fxLaunchLoser(ctx);
  ctx.wRec.poseFn=null;
}
async function strikeKick(ctx){
  await fxApproach(ctx,0.7,380);
  var P={l:0,r:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.legL)parts.legL.rotation.x+=-1.4*P.l;
    if(parts.legR)parts.legR.rotation.x+=-1.4*P.r;
    if(parts.neck)parts.neck.rotation.x+=-0.3*Math.max(P.l,P.r);
    if(parts.head)parts.head.rotation.x+=-0.25*Math.max(P.l,P.r);
    if(parts.body)parts.body.rotation.x+=-0.12*Math.max(P.l,P.r);
  };
  var hits=ctx.fate==='death'?4:3;
  for(var i=0;i<hits;i++){
    var last=i===hits-1,left=i%2===0;
    await addTween(190,function(k){if(left)P.l=k;else P.r=k;});
    fxImpact(ctx.lRec.wrapper.position,ctx.wColor,last?1.3:0.9,'kick');
    if(last){
      // double front-leg finisher kick
      await addTween(160,function(k){P.l=Math.min(1,P.l+k);P.r=Math.min(1,P.r+k);});
      await fxLaunchLoser(ctx);
    }else{
      await fxFlinch(ctx.lRec,ctx.dir,0.85);
      await addTween(180,function(k){if(left)P.l=1-k;else P.r=1-k;});
    }
  }
  ctx.wRec.poseFn=null;
}
async function strikeBite(ctx){
  await fxApproach(ctx,0.6,320);
  var P={head:0,shake:0};
  ctx.wRec.poseFn=function(parts){
    if(parts.head){
      parts.head.rotation.x+=0.45*P.head;
      parts.head.rotation.z+=Math.sin(performance.now()*0.045)*0.4*P.shake;
    }
    if(parts.tail)parts.tail.rotation.y+=Math.sin(performance.now()*0.02)*0.5*P.shake;
  };
  await addTween(220,function(k){P.head=k;});
  play('bite');
  fxImpact(ctx.lRec.wrapper.position,ctx.wColor,0.9,'bite');
  // bite and shake the opponent
  var lFrom=ctx.lRec.wrapper.position.clone();
  await Promise.all([
    addTween(620,function(k){P.shake=Math.sin(k*Math.PI);}),
    addTween(620,function(k){
      var s=Math.sin(performance.now()*0.05)*0.09*Math.sin(k*Math.PI);
      ctx.lRec.wrapper.position.set(lFrom.x+ctx.perp.x*s,lFrom.y+Math.abs(s)*0.4,lFrom.z+ctx.perp.z*s);
    })
  ]);
  ctx.lRec.wrapper.position.copy(lFrom);
  play('bite');
  await addTween(200,function(k){P.head=1-k;});
  // tail sweep: full spin, tail connects at the end
  play('throw');
  var rotFrom=ctx.wRec.wrapper.rotation.y;
  await addTween(540,function(k){
    ctx.wRec.wrapper.rotation.y=rotFrom+Math.PI*2*k;
    ctx.wRec.wrapper.position.y=0.34+Math.sin(k*Math.PI)*0.22;
  });
  fxImpact(ctx.lRec.wrapper.position,ctx.wColor,1.3,'slam');
  slashArc(ctx.lRec.wrapper.position,ctx.wColor,true);
  await fxLaunchLoser(ctx);
  ctx.wRec.poseFn=null;
}
var STRIKES={lift:strikeLift,headbutt:strikeHeadbutt,claws:strikeClaws,
  charge:strikeCharge,horn:strikeHorn,kick:strikeKick,slap:strikeSlap,bite:strikeBite};

async function battleChoreography(prev,action,next){
  function byId(list,uid){return list.filter(function(p){return p.uid===uid;})[0];}
  var atkPrev=byId(prev.pieces,action.pieceId),defPrev=byId(prev.pieces,action.targetId);
  var atkNext=byId(next.pieces,action.pieceId),defNext=byId(next.pieces,action.targetId);
  var atkRec=pieceMeshes[atkPrev.uid],defRec=pieceMeshes[defPrev.uid];
  var combat=next.lastCombat||{};
  var outcome=combat.outcome;
  var attackerWins=(outcome==='defender-death'||outcome==='defender-push');
  var winnerPiece=attackerWins?atkPrev:defPrev;
  var loserPiece=attackerWins?defPrev:atkPrev;
  var winnerNext=attackerWins?atkNext:defNext;
  var loserNext=attackerWins?defNext:atkNext;
  var wRec=attackerWins?atkRec:defRec;
  var lRec=attackerWins?defRec:atkRec;
  var fate=!loserNext.alive?'death':(loserNext.cell!==loserPiece.cell?'push':'prone');
  var move=SPECIAL_MOVES[winnerPiece.creatureId]||{name:'体当たり',kind:'charge'};
  var atkHome=atkRec.wrapper.position.clone(),defHome=defRec.wrapper.position.clone();
  var wHome=attackerWins?atkHome:defHome;
  var lHome=attackerWins?defHome:atkHome;
  var wDest=winnerNext.alive?pieceVisualPosition(winnerNext):wHome.clone();
  var lDest=loserNext.alive?pieceVisualPosition(loserNext):lHome.clone();
  var dir=lHome.clone().sub(wHome);dir.y=0;
  if(dir.lengthSq()<0.001)dir.set(1,0,0);
  dir.normalize();
  var ctx={
    wRec:wRec,lRec:lRec,wHome:wHome,lHome:lHome,wDest:wDest,lDest:lDest,
    dir:dir,perp:new THREE.Vector3(-dir.z,0,dir.x),
    fate:fate,loserNext:loserNext,winnerNext:winnerNext,
    wColor:PLAYER_COLORS[winnerPiece.owner],lColor:PLAYER_COLORS[loserPiece.owner]
  };
  combatFx.active=true;combatFx.skip=false;setCombatFxUI(true);
  // camera pushes in on the pair; user drag still composes on top
  var mid=wHome.clone().add(lHome).multiplyScalar(0.5);mid.y=0.55;
  camTargetGoal.copy(mid);camZoomGoal=-2.7;camPhiGoal=-0.10;
  var prefix=attackerWins?'':'反撃！ ';
  var suffix=fate==='death'?'（とどめ）':'';
  showSkillBanner(prefix+shortName(winnerPiece.creatureId)+' の '+move.name+'！'+suffix,
                  PLAYER_CSS[winnerPiece.owner]);
  play(attackerWins?'roar':'counter');
  try{
    // face each other and float up like holograms
    var atkFloat=atkHome.clone();atkFloat.y=0.34;
    var defFloat=defHome.clone();defFloat.y=0.34;
    await Promise.all([
      fxFace(atkRec,defHome.clone().sub(atkHome).setY(0),340),
      fxFace(defRec,atkHome.clone().sub(defHome).setY(0),340),
      fxMove(atkRec,atkFloat,340,0.08),
      fxMove(defRec,defFloat,340,0.08)
    ]);
    wHome.y=0.34;lHome.y=0.34;
    // dice reveal moment
    play('dice');updateDicePanel();
    shockwave(mid,ctx.wColor);
    await wait(560);
    // winner performs its special move; loser fate is resolved inside
    var strike=STRIKES[move.kind]||strikeCharge;
    await strike(ctx);
    play({savrip:'armSlam',monnok:'weaponSlam',ghhhk:'stomp',houjix:'stomp',kintan:'weaponSlam',ngok:'armSlam',klor:'tailSlam',grimtaash:'tailSlam'}[winnerPiece.creatureId]||'slam');
    // winner returns to its (possibly sudden-death) destination
    wRec.poseFn=null;lRec.poseFn=null;
    if(winnerNext.alive){
      var wFinal=wDest.clone();wFinal.y=0;
      if(wRec.wrapper.position.distanceTo(wFinal)>0.03){
        wRec.moving=true;
        await fxMove(wRec,wFinal,520,0.4);
        wRec.moving=false;
      }else{
        await fxMove(wRec,wFinal,300,0.05);
      }
      wRec.wrapper.position.copy(wFinal);
    }
    if(loserNext.alive){
      var lFinal=lDest.clone();lFinal.y=0;
      lRec.wrapper.position.copy(lFinal);
      if(loserNext.prone)await fxProneTilt(lRec);
    }
    if(fate==='death'){play('victoryRoar');setTimeout(function(){play('frustrated');},650);}
    await wait(320);
  }finally{
    atkRec.poseFn=null;defRec.poseFn=null;
    atkRec.moving=false;defRec.moving=false;
    camTargetGoal.set(0,0.35,0);camZoomGoal=0;camPhiGoal=0;
    hideSkillBanner();
    combatFx.active=false;combatFx.skip=false;setCombatFxUI(false);
  }
}

/* ---------- game flow ---------- */
async function animateAction(prev,action,next){
  var prevById={},nextById={};
  prev.pieces.forEach(function(p){prevById[p.uid]=p;});next.pieces.forEach(function(p){nextById[p.uid]=p;});
  var handled={};
  if(action.type==='attack'){
    await battleChoreography(prev,action,next);
    handled[action.pieceId]=true;
    handled[action.targetId]=true;
  }
  // deaths, pushes/moves, prone/stand from diff
  var jobs=[];
  next.pieces.forEach(function(piece){
    if(handled[piece.uid])return;
    var before=prevById[piece.uid],rec=pieceMeshes[piece.uid];if(!rec)return;
    var dest=pieceVisualPosition(piece);
    if(before.alive&&!piece.alive){
      play('death');shockwave(rec.wrapper.position.clone(),PLAYER_COLORS[piece.owner]);
      jobs.push(addTween(760,function(k){setOpacity(rec,0.8*(1-k));rec.wrapper.position.y=k*0.8;rec.wrapper.scale.setScalar(1-k*0.55);rec.model.rotation.y=k*2.4;}).then(function(){rec.wrapper.visible=false;rec.wrapper.scale.setScalar(1);rec.model.rotation.y=0;setOpacity(rec,0.8);}));
    }else if(piece.alive&&(before.cell!==piece.cell)){
      var from=rec.wrapper.position.clone();rec.moving=true;
      if(action.type==='move'){play('run');play('move');}else play('push');
      jobs.push(addTween(action.type==='move'?620:520,function(k){
        rec.wrapper.position.lerpVectors(from,dest,k);
        rec.wrapper.position.y=Math.sin(k*Math.PI)*(action.type==='move'?0.55:0.22);
      }).then(function(){rec.wrapper.position.copy(dest);rec.moving=false;}));
    }
    if(piece.alive&&before.prone!==piece.prone){
      play(piece.prone?'prone':'stand');
      var fromRot=before.prone?1.22:0,toRot=piece.prone?1.22:0;
      jobs.push(addTween(480,function(k){rec.model.rotation.z=fromRot+(toRot-fromRot)*k;rec.model.position.y=(piece.prone?0.34:0)*k+(before.prone?0.34*(1-k):0);}));
    }
  });
  if(jobs.length)await Promise.all(jobs);
  if(!prev.suddenDeath&&next.suddenDeath){
    toast('⚡ SUDDEN DEATH！ 中央で決着戦です');play('spawn');shockwave(new THREE.Vector3(0,0,0),0xffd166);await wait(650);
  }
  syncAllPieces(true);
}
async function executeAction(action){
  if(busy||!state||state.winner!=null)return false;
  noteActivity();
  busy=true;clearHighlights();
  var prev=clone(state);
  var result;
  try{result=DejarikEngine.applyAction(state,action);}
  catch(e){busy=false;toast(e.message||'その手はできません');updateHUD();return false;}
  state=result.state;
  if(action.type==='end')play('turn');
  try{await animateAction(prev,action,state);}
  catch(e){if(window.console)console.error('animation error',e);syncAllPieces(true);}
  selectedPieceId=null;busy=false;
  updateHUD();saveGame(true);
  if(state.winner!=null){
    recordResult();play(mode==='cpu'&&state.winner!==0?'lose':'win');play('victoryRoar');setTimeout(function(){play('frustrated');},900);
    await wait(450);showResult();return true;
  }
  maybeCpuTurn();
  return true;
}
async function maybeCpuTurn(){
  if(mode==='demo'){runDemoLoop();return;}
  if(mode!=='cpu'||!state||state.winner!=null||state.current!==1||busy)return;
  busy=true;updateHUD();
  await wait(520);
  busy=false;
  while(mode==='cpu'&&state&&state.winner==null&&state.current===1){
    var action;
    try{action=DejarikAI.chooseAction(state,1,difficulty);}catch(e){action={type:'end'};}
    if(!action)action={type:'end'};
    var ok=await executeAction(action);
    if(!ok)break;
    if(state&&state.current===1&&state.winner==null)await wait(420);
  }
}
async function runDemoLoop(){
  if(demoRunning)return;
  demoRunning=true;
  try{
    while(mode==='demo'&&state&&state.winner==null){
      if(busy){await wait(300);continue;}
      var action;
      try{action=DejarikAI.chooseAction(state,state.current,difficulty);}catch(e){action={type:'end'};}
      if(!action)action={type:'end'};
      var ok=await executeAction(action);
      if(!ok)break;
      await wait(650);
    }
  }finally{demoRunning=false;}
}
function randomSelections(){
  var sel={};
  [0,1].forEach(function(owner){sel[owner]=CATEGORIES.map(function(cat){var opts=DejarikEngine.CREATURES.filter(function(c){return c.category===cat;});return opts[Math.floor(Math.random()*opts.length)].id;});});
  return sel;
}
function startDemo(){
  settings.mode='demo';mode='demo';difficulty=settings.difficulty;
  persistSettings();
  startGame(randomSelections());
  toast('🎬 デモ対戦を開始します');
}
function stopDemo(toTitle){
  if(demoTimer){clearTimeout(demoTimer);demoTimer=null;}
  settings.mode='cpu';mode='cpu';persistSettings();
  if(toTitle){hideAllOverlays();showOverlay('titleScreen');syncSettingsUI();}
}
function startGame(useSelections){
  if(useSelections)selections=clone(useSelections);
  mode=settings.mode;difficulty=settings.difficulty;
  state=DejarikEngine.createGame({mode:mode,difficulty:difficulty,selections:selections});
  gameId='game-'+Date.now();recorded=false;selectedPieceId=null;busy=true;
  clearPieces();clearHighlights();
  hideAllOverlays();updateHUD();saveGame(true);
  spawnAnimation().then(function(){busy=false;updateHUD();maybeCpuTurn();});
}
function loadSaved(data){
  if(!data||!data.state)throw new Error('保存データが正しくありません');
  var loaded=data.state;
  if(DejarikEngine.deserializeState){try{loaded=DejarikEngine.deserializeState(clone(data.state));}catch(e){loaded=data.state;}}
  state=loaded;selections=data.selections||selections;mode=data.mode||'cpu';difficulty=data.difficulty||'normal';
  settings.mode=mode;settings.difficulty=difficulty;saveJSON(LS_SETTINGS,settings);syncSettingsUI();
  gameId=data.gameId||('game-'+Date.now());recorded=!!data.recorded;selectedPieceId=null;busy=false;
  clearPieces();clearHighlights();hideAllOverlays();syncAllPieces(true);updateHUD();toast('対局を読み込みました');
  if(state.winner!=null)showResult();else maybeCpuTurn();
}
function showResult(){
  $('resultTitle').textContent=playerName(state.winner)+' の勝利！';
  $('resultBody').textContent='ターン数 '+state.turn+' ／ '+(mode==='demo'?'デモ対戦（まもなく次のデモが始まります）':mode==='cpu'?'CPU難易度 '+difficulty.toUpperCase():'2人対戦');
  $('resultModal').classList.remove('hidden');
  if(mode==='demo'){
    if(demoTimer)clearTimeout(demoTimer);
    demoTimer=setTimeout(function(){demoTimer=null;if(mode==='demo')startDemo();},5000);
  }
}

/* ---------- pointer controls ---------- */
function bindPointer(){
  var el=renderer.domElement,pointers={},downInfo=null,pinchDist=0;
  el.addEventListener('pointerdown',function(e){
    el.setPointerCapture(e.pointerId);pointers[e.pointerId]={x:e.clientX,y:e.clientY};
    if(Object.keys(pointers).length===1)downInfo={x:e.clientX,y:e.clientY,time:Date.now(),dragged:false};
    if(Object.keys(pointers).length===2){var pts=Object.values(pointers);pinchDist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);if(downInfo)downInfo.dragged=true;}
    if(audio&&audio.resume)audio.resume();
  });
  el.addEventListener('pointermove',function(e){
    if(!pointers[e.pointerId])return;
    var prev=pointers[e.pointerId];pointers[e.pointerId]={x:e.clientX,y:e.clientY};
    var keys=Object.keys(pointers);
    if(keys.length===2){
      var pts=Object.values(pointers),d=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
      if(pinchDist>0)camRadius=clamp(camRadius*pinchDist/Math.max(20,d),7,17);
      pinchDist=d;return;
    }
    if(downInfo&&Math.hypot(e.clientX-downInfo.x,e.clientY-downInfo.y)>7)downInfo.dragged=true;
    if(downInfo&&downInfo.dragged){
      camTheta-=(e.clientX-prev.x)*0.008;
      camPhi-=(e.clientY-prev.y)*0.006;
    }
  });
  function up(e){
    delete pointers[e.pointerId];
    if(downInfo&&!downInfo.dragged&&Date.now()-downInfo.time<2000){
      if(combatFx.active)skipCombatFx();
      else handleCanvasClick(e);
    }
    if(Object.keys(pointers).length===0)downInfo=null;
  }
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',function(e){e.preventDefault();camRadius=clamp(camRadius+(e.deltaY>0?0.8:-0.8),7,17);},{passive:false});
}
function handleCanvasClick(e){
  if(idleActive||idleReturning)return;
  if(busy||!state||!isHumanTurn())return;
  var rect=renderer.domElement.getBoundingClientRect();
  var mouse=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
  raycaster.setFromCamera(mouse,camera);
  var hitObjects=[];
  Object.keys(pieceMeshes).forEach(function(uid){if(pieceMeshes[uid].wrapper.visible)hitObjects.push(pieceMeshes[uid].hit);});
  var hits=raycaster.intersectObjects(hitObjects.concat(boardMeshes),false);
  if(!hits.length){selectedPieceId=null;clearHighlights();updateHUD();return;}
  var obj=hits[0].object;
  if(obj.userData.pieceId){
    var piece=state.pieces.filter(function(p){return p.uid===obj.userData.pieceId;})[0];
    if(!piece||!piece.alive)return;
    if(piece.owner===state.current){selectPiece(piece.uid);return;}
    if(selectedPieceId){
      var atk=legalActions().filter(function(a){return a.type==='attack'&&a.pieceId===selectedPieceId&&a.targetId===piece.uid;})[0];
      if(atk){executeAction(atk);return;}
    }
    toast('攻撃できる敵ではありません');return;
  }
  if(obj.userData.cell&&selectedPieceId){
    var mv=legalActions().filter(function(a){return a.type==='move'&&a.pieceId===selectedPieceId&&a.to===obj.userData.cell;})[0];
    if(mv){executeAction(mv);return;}
    toast('そこへは移動できません');
  }
}

/* ---------- screens ---------- */
function hideAllOverlays(){document.querySelectorAll('.overlay').forEach(function(o){o.classList.add('hidden');});}
function showOverlay(id){$(id).classList.remove('hidden');}
function buildSelection(){
  var grid=$('selectionGrid');grid.innerHTML='';
  [0,1].forEach(function(owner){
    var col=document.createElement('div');col.className='select-column '+(owner===0?'blue':'red');
    col.innerHTML='<h3>'+esc(playerName(owner))+'</h3>';
    CATEGORIES.forEach(function(cat,catIdx){
      var row=document.createElement('div');row.className='category-row';
      row.innerHTML='<div class="cat-name">'+cat.toUpperCase()+'</div>';
      var opts=document.createElement('div');opts.className='category-options';
      DejarikEngine.CREATURES.filter(function(c){return c.category===cat;}).forEach(function(c){
        var btn=document.createElement('button');btn.type='button';
        btn.className='creature-option'+(selections[owner][catIdx]===c.id?' selected':'');
        btn.innerHTML='<strong>'+esc(c.name)+'</strong><small>攻撃'+c.attack+' 防御'+c.defense+' 移動'+c.move+(c.description?'<br>'+esc(c.description):'')+'</small>';
        btn.addEventListener('click',function(){openPreview(owner,catIdx,c);});
        opts.appendChild(btn);
      });
      row.appendChild(opts);col.appendChild(row);
    });
    grid.appendChild(col);
  });
}
function buildRulesCreatures(){
  var html='<table><tr><th>名前</th><th>分類</th><th>攻撃</th><th>防御</th><th>移動</th></tr>';
  DejarikEngine.CREATURES.forEach(function(c){html+='<tr><td>'+esc(c.name)+'</td><td>'+esc(c.category)+'</td><td>'+c.attack+'</td><td>'+c.defense+'</td><td>'+c.move+'</td></tr>';});
  $('rulesCreatures').innerHTML=html+'</table>';
}
function renderRecords(){
  var rate=records.games?Math.round(records.playerWins/Math.max(1,records.playerWins+records.cpuWins)*100):0;
  var html='<table><tr><th>項目</th><th>記録</th></tr>'+
    '<tr><td>総対局数</td><td>'+records.games+'</td></tr>'+
    '<tr><td>CPU対戦：あなたの勝利</td><td>'+records.playerWins+'</td></tr>'+
    '<tr><td>CPU対戦：CPUの勝利</td><td>'+records.cpuWins+'</td></tr>'+
    '<tr><td>CPU対戦勝率</td><td>'+rate+'%</td></tr>'+
    '<tr><td>プレイヤー1（青）勝利</td><td>'+records.p0Wins+'</td></tr>'+
    '<tr><td>プレイヤー2（赤）勝利</td><td>'+records.p1Wins+'</td></tr></table>';
  if(records.history.length){
    html+='<h3>最近の対局</h3><table><tr><th>日時</th><th>モード</th><th>勝者</th><th>ターン</th></tr>';
    records.history.forEach(function(h){html+='<tr><td>'+esc(h.date)+'</td><td>'+esc(h.mode==='cpu'?'CPU '+String(h.difficulty||'').toUpperCase():'2人対戦')+'</td><td>'+esc(h.winner)+'</td><td>'+esc(h.turns)+'</td></tr>';});
    html+='</table>';
  }else html+='<p>まだ対局記録がありません。</p>';
  $('recordsBody').innerHTML=html;
}
function syncSettingsUI(){
  $('settingVolume').value=Math.round(settings.volume*100);$('volumeValue').textContent=Math.round(settings.volume*100)+'%';
  $('settingQuality').value=settings.quality;$('settingAnimSpeed').value=String(settings.animSpeed);
  var sms=$('settingMonsterStyle');if(sms)sms.value=settings.monsterStyle;
  var selMs=$('selectMonsterStyle');if(selMs)selMs.value=settings.monsterStyle;
  $('settingDifficulty').value=settings.difficulty;$('difficultySelect').value=settings.difficulty;
  $('modeCpu').classList.toggle('selected',settings.mode==='cpu');
  $('mode2p').classList.toggle('selected',settings.mode==='2p');
  var md=$('modeDemo');if(md)md.classList.toggle('selected',settings.mode==='demo');
  var bs=$('btnToSelect');if(bs)bs.textContent=settings.mode==='demo'?'🎬 デモ開始':'駒を選んで開始';
  $('btnContinue').disabled=!hasSave();
}
function rebuildMonsterMeshes(){
  if(pieceGroup){clearPieces();if(state){syncAllPieces(true);
    var title=$('titleScreen');
    if(title&&!title.classList.contains('hidden'))state.pieces.forEach(function(p){var rec=pieceMeshes[p.uid];if(rec)setOpacity(rec,0.55);});
  }}
  if(previewCtx&&previewCtx.open&&previewCtx.creatureId){
    if(previewCtx.model)previewCtx.scene.remove(previewCtx.model);
    var model=monsterModels().createCreature(previewCtx.creatureId,PLAYER_COLORS[previewCtx.owner||0]);
    model.scale.setScalar(1.15);previewCtx.scene.add(model);previewCtx.model=model;
  }
}
function setMonsterStyle(style){
  if(['new','classic'].indexOf(style)<0)style='new';
  if(settings.monsterStyle===style){syncSettingsUI();return;}
  settings.monsterStyle=style;persistSettings();rebuildMonsterMeshes();
  toast(style==='classic'?'前のモンスターに切り替えました':'新しいモンスターに切り替えました');
}
function persistSettings(){saveJSON(LS_SETTINGS,settings);syncSettingsUI();applyQuality();if(audio)audio.setVolume(settings.volume);}

/* ---------- creature preview ---------- */
var CREATURE_INFO={
  savrip:{desc:'巨大な腕と顎を持つ力自慢。相手を持ち上げて投げ飛ばす。',trait:'怪力で盤面を制圧するPower型'},
  monnok:{desc:'骨の杖を振り回す一本眼の戦士。攻撃の手数が多い。',trait:'杖の乱打で押し切るPower型'},
  ghhhk:{desc:'長い首と前脚で蹴り続ける攻撃型。近づかれたら危険。',trait:'前脚の連打が得意なOffense型'},
  houjix:{desc:'大きな顎で突進する獰猛なハンター。',trait:'大顎突進で仕留めるOffense型'},
  kintan:{desc:'棍棒を構えた守りの要。打たれ強く粘り強い。',trait:'高い防御で耐えるDefense型'},
  ngok:{desc:'腕の先の口でビンタする異形の守護者。',trait:'防御と反撃に優れるDefense型'},
  klor:{desc:'首を振って相手を跳ね上げる、すばしっこい軟体生物。',trait:'移動3の機動力で翻弄するMobile型'},
  grimtaash:{desc:'牙で噛みつき振り回す俊足の捕食者。',trait:'移動3で一気に距離を詰めるMobile型'}
};
function openPreview(owner,catIdx,c){
  play('select');
  var modal=$('previewModal');
  $('previewName').textContent=c.name;
  var info=CREATURE_INFO[c.id]||{desc:'',trait:''};
  var move=SPECIAL_MOVES[c.id]||{name:'体当たり'};
  $('previewStats').innerHTML=
    '<div class="stat-grid">'+
    '<div class="stat-box"><span>分類</span><b style="font-size:16px">'+esc(c.category)+'</b></div>'+
    '<div class="stat-box"><span>攻撃</span><b>'+c.attack+'</b></div>'+
    '<div class="stat-box"><span>防御</span><b>'+c.defense+'</b></div>'+
    '<div class="stat-box"><span>移動</span><b>'+c.move+'</b></div></div>'+
    '<div>得意技：<span class="skill">'+esc(move.name)+'</span></div>'+
    '<div>'+esc(info.trait)+'</div><div>'+esc(info.desc)+'</div>';
  modal.classList.remove('hidden');
  initPreview(c,owner);
  $('btnPreviewPick').onclick=function(){
    selections[owner][catIdx]=c.id;
    closePreview();buildSelection();play('click');
    toast(c.name+' を選びました');
  };
  $('btnPreviewClose').onclick=function(){closePreview();play('click');};
}
function closePreview(){
  $('previewModal').classList.add('hidden');
  if(previewCtx)previewCtx.open=false;
}
function initPreview(c,owner){
  var stage=$('previewStage');
  if(!previewCtx){
    var renderer2=new THREE.WebGLRenderer({antialias:true,alpha:true});
    renderer2.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    stage.appendChild(renderer2.domElement);
    var scene2=new THREE.Scene();
    var camera2=new THREE.PerspectiveCamera(42,1,0.1,100);
    var ring=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.035,10,64),new THREE.MeshBasicMaterial({color:0x35c8ff,transparent:true,opacity:0.9,depthWrite:false}));
    ring.rotation.x=Math.PI/2;ring.position.y=0.04;scene2.add(ring);
    var glow=new THREE.Mesh(new THREE.CircleGeometry(1.05,48),new THREE.MeshBasicMaterial({color:0x35c8ff,transparent:true,opacity:0.14,depthWrite:false,blending:THREE.AdditiveBlending}));
    glow.rotation.x=-Math.PI/2;glow.position.y=0.03;scene2.add(glow);
    previewCtx={renderer:renderer2,scene:scene2,camera:camera2,model:null,theta:0.4,phi:1.05,radius:4.2,open:false,autoRotate:true,pointers:{},pinch:0,ring:ring,glow:glow};
    var el=renderer2.domElement;
    el.addEventListener('pointerdown',function(e){
      el.setPointerCapture(e.pointerId);
      previewCtx.pointers[e.pointerId]={x:e.clientX,y:e.clientY};
      previewCtx.autoRotate=false;
      var pts=Object.values(previewCtx.pointers);
      if(pts.length===2)previewCtx.pinch=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
    });
    el.addEventListener('pointermove',function(e){
      var prev=previewCtx.pointers[e.pointerId];if(!prev)return;
      previewCtx.pointers[e.pointerId]={x:e.clientX,y:e.clientY};
      var pts=Object.values(previewCtx.pointers);
      if(pts.length===2){
        var d=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
        if(previewCtx.pinch>0)previewCtx.radius=clamp(previewCtx.radius*previewCtx.pinch/Math.max(20,d),2.2,8);
        previewCtx.pinch=d;return;
      }
      previewCtx.theta-=(e.clientX-prev.x)*0.012;
      previewCtx.phi=clamp(previewCtx.phi-(e.clientY-prev.y)*0.008,0.25,1.5);
    });
    function pup(e){delete previewCtx.pointers[e.pointerId];}
    el.addEventListener('pointerup',pup);el.addEventListener('pointercancel',pup);
    el.addEventListener('wheel',function(e){e.preventDefault();previewCtx.radius=clamp(previewCtx.radius+(e.deltaY>0?0.45:-0.45),2.2,8);},{passive:false});
  }
  if(previewCtx.model)previewCtx.scene.remove(previewCtx.model);
  var model=monsterModels().createCreature(c.id,PLAYER_COLORS[owner]);
  previewCtx.creatureId=c.id;previewCtx.owner=owner;
  model.scale.setScalar(1.15);
  previewCtx.scene.add(model);
  previewCtx.model=model;
  previewCtx.ring.material.color.setHex(PLAYER_COLORS[owner]);
  previewCtx.glow.material.color.setHex(PLAYER_COLORS[owner]);
  previewCtx.theta=0.4;previewCtx.phi=1.05;previewCtx.radius=4.2;
  previewCtx.autoRotate=true;previewCtx.open=true;
  resizePreview();
}
function resizePreview(){
  if(!previewCtx)return;
  var stage=$('previewStage');
  var w=stage.clientWidth||400,h=stage.clientHeight||300;
  previewCtx.renderer.setSize(w,h);
  previewCtx.camera.aspect=w/h;
  previewCtx.camera.updateProjectionMatrix();
}
function renderPreview(t){
  if(!previewCtx||!previewCtx.open)return;
  if(previewCtx.autoRotate)previewCtx.theta+=0.012;
  var r=previewCtx.radius,phi=previewCtx.phi,theta=previewCtx.theta;
  previewCtx.camera.position.set(r*Math.sin(phi)*Math.sin(theta),r*Math.cos(phi)+0.55,r*Math.sin(phi)*Math.cos(theta));
  previewCtx.camera.lookAt(0,0.72,0);
  if(previewCtx.model){var mm=monsterModels();if(mm&&mm.animateCreature){
    try{mm.animateCreature(previewCtx.model,t,{moving:false,prone:false,pose:null});}catch(e){}
  }}
  previewCtx.ring.rotation.z=t*0.6;
  previewCtx.renderer.render(previewCtx.scene,previewCtx.camera);
}

/* ---------- idle free behavior ---------- */
function noteActivity(){
  lastActivity=Date.now();
}
function anyOverlayOpen(){
  return Array.prototype.some.call(document.querySelectorAll('.overlay'),function(o){return !o.classList.contains('hidden');});
}
function checkIdle(now){
  if(idleActive||idleReturning)return;
  if(!state||state.winner!=null||busy||combatFx.active||mode==='demo')return;
  if(anyOverlayOpen())return;
  if(Date.now()-lastActivity<IDLE_MS)return;
  startIdle();
}
function startIdle(){
  idleActive=true;idlePlans={};
  var alive=state.pieces.filter(function(p){return p.alive;});
  var behaviors=['nap','wander','dance','slam','nap','wander','dance','chase'];
  alive.forEach(function(piece,i){
    var rec=pieceMeshes[piece.uid];if(!rec)return;
    idlePlans[piece.uid]={
      type:behaviors[i%behaviors.length],
      home:rec.wrapper.position.clone(),
      homeRotY:rec.wrapper.rotation.y,
      phase:Math.random()*Math.PI*2,
      angle:Math.random()*Math.PI*2,
      partner:null
    };
  });
  if(alive.length>=2){
    var a=alive[Math.floor(Math.random()*alive.length)];
    var others=alive.filter(function(p){return p.uid!==a.uid;});
    var b=others[Math.floor(Math.random()*others.length)];
    if(idlePlans[a.uid]&&idlePlans[b.uid]){
      idlePlans[a.uid].type='fight';idlePlans[a.uid].partner=b.uid;
      idlePlans[b.uid].type='fight';idlePlans[b.uid].partner=a.uid;
    }
  }
  $('idleBanner').classList.remove('hidden');
  play('yawn');
  toast('💤 モンスターたちが自由にしています…');
}
function updateIdle(t){
  if(!idleActive)return;
  Object.keys(idlePlans).forEach(function(uid){
    var plan=idlePlans[uid],rec=pieceMeshes[uid];
    if(!rec||!rec.wrapper.visible)return;
    var ph=t*1.6+plan.phase;
    if(plan.type==='nap'){
      rec.wrapper.position.copy(plan.home);
      rec.model.rotation.z=1.05+Math.sin(ph*0.7)*0.06;
      rec.model.position.y=0.3;
      rec.wrapper.scale.setScalar(1+Math.sin(ph*0.7)*0.02);
    }else if(plan.type==='wander'||plan.type==='chase'){
      var rad=plan.type==='chase'?0.85:0.55;
      var a=plan.angle+t*(plan.type==='chase'?0.9:0.45);
      rec.wrapper.position.set(plan.home.x+Math.cos(a)*rad,Math.abs(Math.sin(ph*2.2))*0.14,plan.home.z+Math.sin(a)*rad);
      rec.wrapper.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a))+(plan.type==='chase'?0:Math.PI/2);
      rec.model.rotation.z=Math.sin(ph*2.2)*0.08;
      rec.model.position.y=0;
    }else if(plan.type==='dance'){
      rec.wrapper.position.copy(plan.home);
      rec.wrapper.position.y=Math.abs(Math.sin(ph*2.4))*0.22;
      rec.wrapper.rotation.y=plan.homeRotY+Math.sin(ph*1.2)*0.9;
      rec.model.rotation.z=Math.sin(ph*2.4)*0.14;
      rec.model.position.y=0;
    }else if(plan.type==='slam'){
      var cycle=(t*0.55+plan.phase)%1;
      rec.wrapper.position.copy(plan.home);
      rec.wrapper.position.y=cycle<0.45?Math.sin(cycle/0.45*Math.PI)*0.5:0;
      rec.model.rotation.x=cycle<0.45?-0.25:0.18;
      if(cycle>0.45&&cycle<0.52&&!plan.slammed){
        plan.slammed=true;
        play(['stomp','armSlam','tailSlam','weaponSlam'][Math.floor(Math.random()*4)]);
        shockwave(rec.wrapper.position.clone(),0x8fe6ff);
      }
      if(cycle<0.2)plan.slammed=false;
    }else if(plan.type==='fight'){
      var partnerPlan=idlePlans[plan.partner];
      if(partnerPlan){
        var mid=plan.home.clone().add(partnerPlan.home).multiplyScalar(0.5);
        var toward=mid.clone().sub(plan.home);toward.y=0;
        var dist=toward.length();toward.normalize();
        var lunge=0.45+Math.sin(ph*3.1)*0.3;
        rec.wrapper.position.copy(plan.home).add(toward.multiplyScalar(Math.min(dist*0.42,lunge)));
        rec.wrapper.position.y=Math.abs(Math.sin(ph*3.1))*0.18;
        rec.wrapper.rotation.y=Math.atan2(toward.x,toward.z);
        rec.model.rotation.z=Math.sin(ph*3.1)*0.16;
      }
    }
  });
  if(Date.now()-idleSoundAt>2600){
    idleSoundAt=Date.now();
    play(['snore','scuffle','yawn','roar','stomp'][Math.floor(Math.random()*5)]);
  }
}
async function endIdle(){
  if(!idleActive||idleReturning)return;
  idleActive=false;idleReturning=true;
  $('idleBanner').classList.add('hidden');
  play('run');play('roar');
  toast('😲 モンスターたちが慌てて戻ります！');
  var uids=Object.keys(idlePlans);
  var tripUid=uids.length?uids[Math.floor(Math.random()*uids.length)]:null;
  var jobs=uids.map(function(uid){
    var plan=idlePlans[uid],rec=pieceMeshes[uid];
    if(!rec)return Promise.resolve();
    var from=rec.wrapper.position.clone();
    var fromRotZ=rec.model.rotation.z,fromRotX=rec.model.rotation.x,fromY=rec.model.position.y;
    var isTrip=uid===tripUid;
    return addTween(isTrip?1150:620,function(k){
      var runK=isTrip?Math.min(1,k*1.45):k;
      rec.wrapper.position.lerpVectors(from,plan.home,runK);
      rec.wrapper.position.y=Math.abs(Math.sin(runK*Math.PI*4))*0.12*(1-runK);
      rec.wrapper.rotation.y=plan.homeRotY;
      rec.wrapper.scale.setScalar(1);
      if(isTrip&&k>0.62&&k<0.88){
        var fall=Math.sin((k-0.62)/0.26*Math.PI);
        rec.model.rotation.z=fall*1.15;
        rec.model.position.y=fall*0.3;
        if(!plan.tripped){plan.tripped=true;play('trip');}
      }else{
        rec.model.rotation.z=fromRotZ*(1-k);
        rec.model.rotation.x=fromRotX*(1-k);
        rec.model.position.y=fromY*(1-k);
      }
    });
  });
  await Promise.all(jobs);
  idlePlans={};idleReturning=false;noteActivity();
  syncAllPieces(true);updateHUD();
}

function bindUI(){
  function open(id){return function(){play('click');if(id==='recordsModal')renderRecords();showOverlay(id);};}
  $('btnRulesTop').addEventListener('click',open('rulesModal'));
  $('btnRulesTitle').addEventListener('click',open('rulesModal'));
  $('btnHelpTop').addEventListener('click',open('helpModal'));
  $('btnHelpTitle').addEventListener('click',open('helpModal'));
  $('btnRecordsTop').addEventListener('click',open('recordsModal'));
  $('btnRecordsTitle').addEventListener('click',open('recordsModal'));
  $('btnSettingsTop').addEventListener('click',open('settingsModal'));
  var fsBtn=$('btnFullscreen');
  if(fsBtn)fsBtn.addEventListener('click',function(){
    play('click');
    var doc=document,el=doc.documentElement;
    var isFs=doc.fullscreenElement||doc.webkitFullscreenElement;
    try{
      if(isFs){(doc.exitFullscreen||doc.webkitExitFullscreen).call(doc);}
      else if(el.requestFullscreen){el.requestFullscreen();}
      else if(el.webkitRequestFullscreen){el.webkitRequestFullscreen();}
      else toast('このブラウザは全画面に対応していません');
    }catch(e){toast('全画面にできませんでした');}
    setTimeout(resize,120);
  });
  document.addEventListener('fullscreenchange',function(){setTimeout(resize,60);});
  document.addEventListener('webkitfullscreenchange',function(){setTimeout(resize,60);});
  $('btnSettingsTitle').addEventListener('click',open('settingsModal'));
  document.querySelectorAll('.close-modal').forEach(function(btn){btn.addEventListener('click',function(){btn.closest('.overlay').classList.add('hidden');play('click');});});
  document.querySelectorAll('.overlay').forEach(function(ov){
    ov.addEventListener('click',function(e){if(e.target===ov&&ov.id!=='titleScreen'&&ov.id!=='selectScreen'&&ov.id!=='resultModal')ov.classList.add('hidden');});
  });
  $('modeCpu').addEventListener('click',function(){settings.mode='cpu';mode='cpu';persistSettings();play('click');});
  $('mode2p').addEventListener('click',function(){settings.mode='2p';mode='2p';persistSettings();play('click');});
  $('modeDemo').addEventListener('click',function(){settings.mode='demo';mode='demo';persistSettings();play('roar');});
  $('difficultySelect').addEventListener('change',function(){settings.difficulty=this.value;difficulty=this.value;persistSettings();});
  $('btnToSelect').addEventListener('click',function(){mode=settings.mode;difficulty=settings.difficulty;if(mode==='demo'){startDemo();return;}buildSelection();hideAllOverlays();showOverlay('selectScreen');play('click');});
  $('btnStopDemo').addEventListener('click',function(){stopDemo(true);play('click');});
  $('btnBackTitle').addEventListener('click',function(){hideAllOverlays();showOverlay('titleScreen');syncSettingsUI();});
  $('btnStartBattle').addEventListener('click',function(){startGame(selections);});
  $('btnDefaultSelect').addEventListener('click',function(){selections={0:['savrip','ghhhk','kintan','klor'],1:['monnok','houjix','ngok','grimtaash']};buildSelection();play('click');});
  $('btnRandomSelect').addEventListener('click',function(){
    [0,1].forEach(function(owner){selections[owner]=CATEGORIES.map(function(cat){var opts=DejarikEngine.CREATURES.filter(function(c){return c.category===cat;});return opts[Math.floor(Math.random()*opts.length)].id;});});
    buildSelection();play('click');
  });
  $('btnContinue').addEventListener('click',function(){
    try{var data=JSON.parse(localStorage.getItem(LS_SAVE));loadSaved(data);}catch(e){toast('保存データを読み込めませんでした');}
  });
  $('btnSkipFx').addEventListener('click',function(){skipCombatFx();});
  $('btnStand').addEventListener('click',function(){
    var act=legalActions().filter(function(a){return a.type==='stand'&&a.pieceId===selectedPieceId;})[0];
    if(act)executeAction(act);
  });
  $('btnEndTurn').addEventListener('click',function(){executeAction({type:'end'});});
  $('btnSave').addEventListener('click',function(){saveGame(false);play('click');});
  $('btnExport').addEventListener('click',function(){
    if(!state)return;saveGame(true);
    var data=JSON.parse(localStorage.getItem(LS_SAVE));
    var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='dejarik-save.json';document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);toast('JSONを書き出しました');
  });
  $('btnImport').addEventListener('click',function(){$('importFile').click();});
  $('importFile').addEventListener('change',function(){
    var file=this.files&&this.files[0];this.value='';if(!file)return;
    var reader=new FileReader();
    reader.onload=function(){try{loadSaved(JSON.parse(String(reader.result)));saveGame(true);}catch(e){toast('読み込みに失敗しました：'+e.message);}};
    reader.readAsText(file);
  });
  $('btnRestart').addEventListener('click',function(){if(state)startGame(selections);});
  $('btnTitle').addEventListener('click',function(){if(mode==='demo'){stopDemo(true);}else{saveGame(true);hideAllOverlays();showOverlay('titleScreen');syncSettingsUI();}});
  $('btnResultRematch').addEventListener('click',function(){if(mode==='demo')startDemo();else startGame(selections);});
  $('btnResultSelect').addEventListener('click',function(){if(mode==='demo')stopDemo(false);hideAllOverlays();buildSelection();showOverlay('selectScreen');});
  $('btnResultTitle').addEventListener('click',function(){if(mode==='demo'){stopDemo(true);}else{hideAllOverlays();showOverlay('titleScreen');syncSettingsUI();}});
  $('btnResetRecords').addEventListener('click',function(){
    records={games:0,playerWins:0,cpuWins:0,p0Wins:0,p1Wins:0,history:[]};saveJSON(LS_RECORDS,records);renderRecords();toast('戦績をリセットしました');
  });
  $('settingVolume').addEventListener('input',function(){settings.volume=parseInt(this.value,10)/100;persistSettings();play('click');});
  $('settingQuality').addEventListener('change',function(){settings.quality=this.value;persistSettings();toast('画質を変更しました');});
  var smsEl=$('settingMonsterStyle');if(smsEl)smsEl.addEventListener('change',function(){setMonsterStyle(this.value);});
  var selMsEl=$('selectMonsterStyle');if(selMsEl)selMsEl.addEventListener('change',function(){setMonsterStyle(this.value);});
  $('settingAnimSpeed').addEventListener('change',function(){settings.animSpeed=parseFloat(this.value);persistSettings();});
  $('settingDifficulty').addEventListener('change',function(){settings.difficulty=this.value;difficulty=this.value;persistSettings();});
  window.addEventListener('beforeunload',function(){if(state&&state.winner==null)saveGame(true);});
}

function init(){
  initThree();bindUI();buildRulesCreatures();syncSettingsUI();updateHUD();
  ['pointerdown','keydown','wheel','touchstart'].forEach(function(ev){
    window.addEventListener(ev,function(){
      if(idleActive){endIdle();}
      noteActivity();
    },{passive:true});
  });
  // attract mode: default pieces behind title
  state=DejarikEngine.createGame({mode:mode,difficulty:difficulty,selections:selections});
  syncAllPieces(true);state.pieces.forEach(function(p){var rec=pieceMeshes[p.uid];setOpacity(rec,0.55);});
  var previewState=state;state=null;updateHUD();state=previewState;
  setTimeout(resize,60);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
