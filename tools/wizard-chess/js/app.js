(function(){
'use strict';
var Engine=window.WizardChessEngine, AI=window.WizardChessAI, Models=window.WizardChessModels;
var audio=window.WizardChessAudio.createAudioManager();
var PIECE_INFO={
  p:{name:'歩兵',icon:'♟',value:'1',move:'前に1マス（最初だけ2マス）。取る時は斜め前。',desc:'膝をついて盾を構える歩兵。最前線で敵の進軍を受け止める。'},
  n:{name:'騎馬騎士',icon:'♞',value:'3',move:'桂馬跳び。駒を飛び越えられる唯一の駒。',desc:'跳ねる軍馬にまたがり槍を構える騎士。意外な方向から襲いかかる。'},
  b:{name:'司教',icon:'♝',value:'3',move:'斜めに何マスでも。',desc:'渦巻きの司教杖を持つ聖職者。斜めの道を静かに支配する。'},
  r:{name:'塔の騎士',icon:'♜',value:'5',move:'縦横に何マスでも。',desc:'石塔の上から盤面を見渡す騎士。直線の砲台として恐れられる。'},
  q:{name:'女王',icon:'♛',value:'9',move:'縦横斜めに何マスでも。最強の駒。',desc:'ローブをまとう女王。盤面のどこへでも一瞬で現れる。'},
  k:{name:'王',icon:'♚',value:'∞',move:'全方向に1マス。王が詰めば負け。',desc:'大剣を両手に構える王。守るべき存在であり、最後の砦。'}
};
var $=function(id){return document.getElementById(id)};
var wrap=$('canvasWrap');
var renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
wrap.appendChild(renderer.domElement);
var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x141a2c,18,34);
var camera=new THREE.PerspectiveCamera(46,1,0.1,100);
var camTheta=0,camPhi=0.92,camDist=11.5,camTarget=new THREE.Vector3(0,-0.2,0);
function updateCamera(){
  camera.position.set(
    camTarget.x+camDist*Math.sin(camPhi)*Math.sin(camTheta),
    camTarget.y+camDist*Math.cos(camPhi),
    camTarget.z+camDist*Math.sin(camPhi)*Math.cos(camTheta));
  camera.lookAt(camTarget);
}
scene.add(new THREE.HemisphereLight(0xdfe8ff,0x3a2f22,0.55));
var sun=new THREE.DirectionalLight(0xfff2d8,1.05);
sun.position.set(6,11,4);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;
scene.add(sun);
var torchL=new THREE.PointLight(0xff9a3c,1.1,14);torchL.position.set(-5.4,1.6,-5.4);scene.add(torchL);
var torchR=new THREE.PointLight(0xff9a3c,1.1,14);torchR.position.set(5.4,1.6,5.4);scene.add(torchR);
(function stars(){
  var geo=new THREE.BufferGeometry(),pos=[];
  for(var i=0;i<500;i++){var a=Math.random()*Math.PI*2,r=16+Math.random()*14,y=2+Math.random()*12;pos.push(Math.cos(a)*r,y,Math.sin(a)*r)}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xcdd8ff,size:0.07,transparent:true,opacity:0.8})));
})();

var boardGroup=new THREE.Group();scene.add(boardGroup);
boardGroup.add(Models.createPedestal());
var squareMeshes=[];
(function buildSquares(){
  function stoneTexture(base,speckle){
    var c=document.createElement('canvas');c.width=c.height=128;
    var g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);
    for(var i=0;i<2600;i++){
      g.fillStyle=speckle[Math.floor(Math.random()*speckle.length)];
      g.globalAlpha=0.12+Math.random()*0.3;
      g.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*2.4,1+Math.random()*2.4);
    }
    g.globalAlpha=0.16;g.strokeStyle=speckle[0];
    for(var j=0;j<7;j++){g.beginPath();var x=Math.random()*128,y=Math.random()*128;g.moveTo(x,y);
      for(var k=0;k<4;k++){x+=(Math.random()-0.5)*36;y+=(Math.random()-0.5)*36;g.lineTo(x,y)}g.stroke()}
    var tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;
  }
  var light=new THREE.MeshStandardMaterial({map:stoneTexture('#9fa4ac',['#8f939c','#d6d9de','#767b85']),roughness:0.42,metalness:0.35});
  var dark=new THREE.MeshStandardMaterial({map:stoneTexture('#0d4a7d',['#0b3a66','#2a7ab8','#0e6ea8']),roughness:0.3,metalness:0.3});
  var geo=new THREE.BoxGeometry(0.98,0.07,0.98);
  for(var i=0;i<64;i++){
    var f=i%8,r=Math.floor(i/8);
    var m=new THREE.Mesh(geo,(f+r)%2===0?light:dark);
    m.position.set(f-3.5,0.035,r-3.5);
    m.receiveShadow=true;
    m.userData.square=i;
    boardGroup.add(m);squareMeshes.push(m);
  }
  var frame=new THREE.Mesh(new THREE.BoxGeometry(8.35,0.1,8.35),
    new THREE.MeshStandardMaterial({color:0x8a6d2f,roughness:0.35,metalness:0.8}));
  frame.position.y=-0.03;boardGroup.add(frame);
})();
function sqPos(i){return new THREE.Vector3(i%8-3.5,0.07,Math.floor(i/8)-3.5)}

var highlightGroup=new THREE.Group();scene.add(highlightGroup);
function clearHighlights(){while(highlightGroup.children.length)highlightGroup.remove(highlightGroup.children[0])}
function addHighlight(i,color,ring){
  var geo=ring?new THREE.RingGeometry(0.36,0.46,32):new THREE.CircleGeometry(0.16,24);
  var m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.85,side:THREE.DoubleSide,depthWrite:false}));
  m.rotation.x=-Math.PI/2;var p=sqPos(i);m.position.set(p.x,0.085,p.z);
  highlightGroup.add(m);return m;
}

var state=null,pieceMeshes={},selected=null,legalCache=[];
var mode='cpu',difficulty='normal',humanSide='w';
var busy=false,gameOver=false,demoRunning=false,undoStack=[];
var lastMove=null,moveSans=[];
function isHumanTurn(){
  if(!state||gameOver)return false;
  if(mode==='2p')return true;
  if(mode==='cpu')return state.turn===humanSide;
  return false;
}
function faceAngle(color){return color==='w'?Math.PI:0}

function syncPieces(animateSpawn){
  Object.keys(pieceMeshes).forEach(function(k){scene.remove(pieceMeshes[k])});
  pieceMeshes={};
  if(!state)return;
  state.board.forEach(function(pc,i){
    if(!pc)return;
    var g=Models.createPiece(pc.type,pc.color);
    g.position.copy(sqPos(i));
    g.rotation.y=faceAngle(pc.color);
    g.userData.square=i;g.userData.piece=pc;
    g.traverse(function(o){if(o.isMesh){o.castShadow=true;o.userData.square=i}});
    scene.add(g);pieceMeshes[i]=g;
    if(animateSpawn){
      var targetY=g.position.y;g.position.y=targetY+1.6;
      Models.setPieceOpacity(g,0);
      tween(700,function(k){g.position.y=targetY+1.6*(1-k);Models.setPieceOpacity(g,k)},i*28);
    }
  });
  updateHud();
}
function updateHud(){
  if(!state)return;
  var goldTurn=state.turn==='w';
  var banner=$('turnBanner');
  if(gameOver)banner.textContent='対局終了';
  else banner.textContent=(goldTurn?'⚪ 白軍':'⚫ 黒軍')+'のターン'+(mode==='demo'?'（CPU）':(isHumanTurn()?'':'（CPU思考中…）'));
  banner.classList.toggle('silver',!goldTurn);
  $('checkBanner').classList.toggle('hidden',!(state.check&&!gameOver));
  var counts={w:{},b:{}};
  state.board.forEach(function(pc){if(pc)counts[pc.color][pc.type]=(counts[pc.color][pc.type]||0)+1});
  var start={p:8,n:2,b:2,r:2,q:1};
  function capturedText(byColor){
    var enemy=byColor==='w'?'b':'w',out='';
    ['q','r','b','n','p'].forEach(function(t){
      var missing=start[t]-(counts[enemy][t]||0);
      if(t==='q'&&missing<0)missing=0;
      for(var i=0;i<missing;i++)out+=PIECE_INFO[t].icon;
    });
    return out||'—';
  }
  $('capturedByGold').textContent=capturedText('w');
  $('capturedBySilver').textContent=capturedText('b');
  $('moveLog').textContent=moveSans.length?('棋譜: '+moveSans.slice(-6).join('  ')):'';
  $('btnUndo').disabled=busy||mode==='demo'||undoStack.length===0;
  $('btnResign').disabled=busy||gameOver||mode==='demo';
}

var tweens=[];
function tween(ms,onUpdate,delay){
  return new Promise(function(resolve){
    tweens.push({start:performance.now()+(delay||0),ms:ms,onUpdate:onUpdate,resolve:resolve});
  });
}
function stepTweens(now){
  for(var i=tweens.length-1;i>=0;i--){
    var tw=tweens[i];
    if(now<tw.start)continue;
    var k=Math.min(1,(now-tw.start)/tw.ms);
    var e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    tw.onUpdate(e,k);
    if(k>=1){tweens.splice(i,1);tw.resolve()}
  }
}
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
function toast(msg){
  var t=$('toast');t.textContent=msg;t.classList.remove('hidden');
  clearTimeout(toast._timer);toast._timer=setTimeout(function(){t.classList.add('hidden')},2400);
}

var fragments=[];
function burst(pos,colorHex,n){
  var mat=new THREE.MeshStandardMaterial({color:colorHex,roughness:0.4,metalness:0.7});
  for(var i=0;i<(n||26);i++){
    var m=new THREE.Mesh(new THREE.TetrahedronGeometry(0.05+Math.random()*0.09),mat);
    m.position.copy(pos);m.position.y+=0.35;
    m.userData.vel=new THREE.Vector3((Math.random()-0.5)*3.2,2+Math.random()*2.6,(Math.random()-0.5)*3.2);
    m.userData.rot=new THREE.Vector3(Math.random()*9,Math.random()*9,Math.random()*9);
    m.userData.life=0;
    scene.add(m);fragments.push(m);
  }
}
function stepFragments(dt){
  for(var i=fragments.length-1;i>=0;i--){
    var m=fragments[i];m.userData.life+=dt;
    m.userData.vel.y-=7.5*dt;
    m.position.addScaledVector(m.userData.vel,dt);
    if(m.position.y<0.1){m.position.y=0.1;m.userData.vel.y*=-0.35;m.userData.vel.x*=0.7;m.userData.vel.z*=0.7}
    m.rotation.x+=m.userData.rot.x*dt;m.rotation.y+=m.userData.rot.y*dt;
    if(m.userData.life>1.6){scene.remove(m);fragments.splice(i,1)}
  }
}
var sparkles=[];
function magicSparkle(pos){
  for(var i=0;i<34;i++){
    var m=new THREE.Mesh(new THREE.SphereGeometry(0.03,8,8),
      new THREE.MeshBasicMaterial({color:0xffe98a,transparent:true,opacity:1}));
    var a=Math.random()*Math.PI*2;
    m.position.set(pos.x+Math.cos(a)*0.35,0.1,pos.z+Math.sin(a)*0.35);
    m.userData.vel=new THREE.Vector3(Math.cos(a)*0.4,1.4+Math.random(),Math.sin(a)*0.4);
    m.userData.life=0;scene.add(m);sparkles.push(m);
  }
}
function stepSparkles(dt){
  for(var i=sparkles.length-1;i>=0;i--){
    var m=sparkles[i];m.userData.life+=dt;
    m.position.addScaledVector(m.userData.vel,dt);
    m.material.opacity=Math.max(0,1-m.userData.life/1.1);
    if(m.userData.life>1.1){scene.remove(m);sparkles.splice(i,1)}
  }
}

async function animateMove(move,result){
  var events=result.events;
  var captureEv=null,castleEv=null,promoEv=null;
  events.forEach(function(e){
    if(e.type==='capture')captureEv=e;
    if(e.type==='castle')castleEv=e;
    if(e.type==='promotion')promoEv=e;
  });
  var attacker=pieceMeshes[move.from];
  var victimSq=captureEv?captureEv.square:null;
  var victim=victimSq!=null?pieceMeshes[victimSq]:null;
  var fromPos=sqPos(move.from),toPos=sqPos(move.to);
  var dir=Math.atan2(toPos.x-fromPos.x,toPos.z-fromPos.z);
  if(attacker){
    var startRot=attacker.rotation.y;
    await tween(260,function(k){attacker.rotation.y=startRot+(dir-startRot)*k});
  }
  if(victim&&attacker){
    var approach=fromPos.clone().lerp(toPos,0.72);
    audio.play('stone');
    await tween(430,function(k){
      attacker.position.lerpVectors(fromPos,approach,k);
      attacker.position.y=0.07+Math.sin(k*Math.PI)*0.22;
      Models.animatePiece(attacker,performance.now()/1000,{moving:true});
    });
    audio.play('capture');
    await tween(340,function(k){
      Models.animatePiece(attacker,performance.now()/1000,{attack:k});
      victim.position.x=sqPos(victimSq).x+Math.sin(k*40)*0.02*k;
    });
    audio.play('clang');audio.play('smash');
    burst(toPos,victim.userData.piece.color==='w'?0xd4af37:0xc8ccd4,30);
    var vStart=victim.position.clone(),vRot=victim.rotation.y;
    await tween(620,function(k){
      victim.rotation.x=-k*Math.PI/2.2;
      victim.rotation.y=vRot+k*0.8;
      victim.position.y=vStart.y-k*0.12;
      Models.setPieceOpacity(victim,1-k);
    });
    scene.remove(victim);delete pieceMeshes[victimSq];
    audio.play('roar');
    var cur=attacker.position.clone();
    await tween(330,function(k){
      attacker.position.lerpVectors(cur,toPos,k);
      attacker.position.y=0.07+Math.sin(k*Math.PI)*0.14;
    });
  }else if(attacker){
    audio.play(castleEv?'castle':'move');
    var dist=fromPos.distanceTo(toPos);
    await tween(Math.min(850,320+dist*110),function(k){
      attacker.position.lerpVectors(fromPos,toPos,k);
      attacker.position.y=0.07+Math.sin(k*Math.PI)*(move.piece==='n'?0.55:0.12);
      Models.animatePiece(attacker,performance.now()/1000,{moving:true});
    });
    audio.play('stone');
  }
  if(castleEv){
    var rank=state.turn==='w'?7:0;
    var rookFrom,rookTo;
    if(castleEv.side==='K'||castleEv.side==='k'){rookFrom=rank*8+7;rookTo=rank*8+5}
    else{rookFrom=rank*8+0;rookTo=rank*8+3}
    var rook=pieceMeshes[rookFrom];
    if(rook){
      var rf=sqPos(rookFrom),rt=sqPos(rookTo);
      await tween(520,function(k){
        rook.position.lerpVectors(rf,rt,k);
        rook.position.y=0.07+Math.sin(k*Math.PI)*0.3;
      });
    }
  }
  if(promoEv&&attacker){
    audio.play('magic');magicSparkle(toPos);
    await tween(650,function(k){
      var s=1+Math.sin(k*Math.PI)*0.35;
      attacker.scale.set(s,s,s);
      attacker.rotation.y+=0.09;
      Models.setPieceOpacity(attacker,1-Math.sin(k*Math.PI)*0.55);
    });
    audio.play('promote');
  }
}

async function executeMove(move){
  if(busy||gameOver)return;
  busy=true;clearHighlights();selected=null;
  var san=Engine.moveToSan(state,move);
  var prevState=state,prevSans=moveSans.slice(),prevLast=lastMove;
  var result=Engine.applyMove(state,move);
  move.piece=prevState.board[move.from].type;
  await animateMove(move,result);
  undoStack.push({state:prevState,sans:prevSans,last:prevLast});
  state=result.state;lastMove=move;moveSans.push(san);
  syncPieces(false);
  clearHighlights();
  addHighlight(move.from,0xffe98a,false);
  addHighlight(move.to,0xffe98a,true);
  busy=false;noteActivity();updateHud();
  var types=result.events.map(function(e){return e.type});
  if(types.indexOf('checkmate')>=0){endGame(state.winner,'チェックメイト！');return}
  if(types.indexOf('stalemate')>=0){endGame('draw','ステイルメイト');return}
  if(types.indexOf('draw')>=0){endGame('draw','引き分け');return}
  if(types.indexOf('check')>=0)audio.play('check');
  maybeCpuTurn();
}
function endGame(winner,reason){
  gameOver=true;updateHud();
  var title,text;
  if(winner==='draw'){title='🤝 引き分け';text=reason+'で対局が終わりました。'}
  else{
    var goldWin=winner==='w';
    title=goldWin?'⚪ 白軍の勝利！':'⚫ 黒軍の勝利！';
    text=reason+' '+(goldWin?'白軍':'黒軍')+'の王が盤面を制しました。';
    if(mode==='cpu')audio.play(winner===humanSide?'win':'lose');
    else audio.play('win');
    var kingSq=state.board.findIndex(function(pc){return pc&&pc.type==='k'&&pc.color===winner});
    if(kingSq>=0){burst(sqPos(kingSq),0xffe98a,40);magicSparkle(sqPos(kingSq))}
  }
  if(mode==='demo')text+=' まもなく次のデモが始まります。';
  $('resultTitle').textContent=title;
  $('resultText').textContent=text;
  setTimeout(function(){$('resultModal').classList.remove('hidden')},900);
  if(mode==='demo'){
    setTimeout(function(){
      if(mode==='demo'&&gameOver){$('resultModal').classList.add('hidden');startGame()}
    },5200);
  }
}
async function maybeCpuTurn(){
  if(gameOver||busy)return;
  var cpuTurn=(mode==='cpu'&&state.turn!==humanSide)||mode==='demo';
  if(!cpuTurn)return;
  busy=true;updateHud();
  await wait(mode==='demo'?650:520);
  if(gameOver||!((mode==='cpu'&&state.turn!==humanSide)||mode==='demo')){busy=false;updateHud();return}
  var mv=AI.chooseMove(state,mode==='demo'?'normal':difficulty);
  busy=false;
  if(mv)executeMove(mv);
}
function startGame(){
  state=Engine.createGame();
  gameOver=false;busy=false;selected=null;undoStack=[];moveSans=[];lastMove=null;
  idleActive=false;$('idleBanner').classList.add('hidden');
  $('titleScreen').classList.add('hidden');
  $('resultModal').classList.add('hidden');
  $('demoBanner').classList.toggle('hidden',mode!=='demo');
  $('btnStopDemo').classList.toggle('hidden',mode!=='demo');
  camTheta=(mode==='cpu'&&humanSide==='b')?Math.PI:0;
  camPhi=0.92;camDist=11.5;updateCamera();
  syncPieces(true);clearHighlights();noteActivity();
  toast(mode==='demo'?'デモ対戦を開始します':'対局開始！ '+(state.turn==='w'?'白軍':'黒軍')+'の先手です');
  maybeCpuTurn();
}
function toTitle(){
  mode=mode==='demo'?'cpu':mode;
  syncModeUi();
  $('resultModal').classList.add('hidden');
  $('demoBanner').classList.add('hidden');
  $('btnStopDemo').classList.add('hidden');
  $('titleScreen').classList.remove('hidden');
  gameOver=true;busy=false;
}

var raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function pickSquare(ev){
  var rect=renderer.domElement.getBoundingClientRect();
  pointer.x=((ev.clientX-rect.left)/rect.width)*2-1;
  pointer.y=-((ev.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  var targets=squareMeshes.concat(Object.keys(pieceMeshes).map(function(k){return pieceMeshes[k]}));
  var hits=raycaster.intersectObjects(targets,true);
  for(var i=0;i<hits.length;i++){
    var o=hits[i].object;
    while(o&&o.userData.square==null)o=o.parent;
    if(o)return o.userData.square;
  }
  return null;
}
var pendingPromo=null;
function onSquareTap(sq){
  if(busy||gameOver||!isHumanTurn()||sq==null)return;
  var pc=state.board[sq];
  if(selected!=null){
    var moves=legalCache.filter(function(m){return m.from===selected&&m.to===sq});
    if(moves.length){
      if(moves.some(function(m){return m.promotion})){
        pendingPromo=moves;
        $('promoModal').classList.remove('hidden');
        return;
      }
      executeMove(moves[0]);return;
    }
  }
  if(pc&&pc.color===state.turn){
    selected=sq;
    legalCache=Engine.legalMoves(state);
    clearHighlights();
    if(lastMove){addHighlight(lastMove.from,0xffe98a,false);addHighlight(lastMove.to,0xffe98a,true)}
    addHighlight(sq,0x7ee787,true);
    var seen={};
    legalCache.filter(function(m){return m.from===sq}).forEach(function(m){
      if(seen[m.to])return;seen[m.to]=1;
      addHighlight(m.to,state.board[m.to]||m.enPassant?0xff7a6b:0x7ee787,!!(state.board[m.to]||m.enPassant));
    });
    audio.play('select');
    toast(PIECE_INFO[pc.type].icon+' '+PIECE_INFO[pc.type].name+'：'+PIECE_INFO[pc.type].move);
  }else{
    selected=null;clearHighlights();
    if(lastMove){addHighlight(lastMove.from,0xffe98a,false);addHighlight(lastMove.to,0xffe98a,true)}
  }
}
document.querySelectorAll('[data-promo]').forEach(function(btn){
  btn.addEventListener('click',function(){
    $('promoModal').classList.add('hidden');
    if(!pendingPromo)return;
    var mv=pendingPromo.find(function(m){return m.promotion===btn.dataset.promo})||pendingPromo[0];
    pendingPromo=null;executeMove(mv);
  });
});

var dragging=false,dragMoved=0,lastX=0,lastY=0,pinchDist=0;
var pointers={};
renderer.domElement.addEventListener('pointerdown',function(ev){
  pointers[ev.pointerId]={x:ev.clientX,y:ev.clientY};
  dragging=true;dragMoved=0;lastX=ev.clientX;lastY=ev.clientY;
  audio.resume();
});
renderer.domElement.addEventListener('pointermove',function(ev){
  if(!pointers[ev.pointerId])return;
  pointers[ev.pointerId]={x:ev.clientX,y:ev.clientY};
  var ids=Object.keys(pointers);
  if(ids.length===2){
    var a=pointers[ids[0]],b=pointers[ids[1]];
    var d=Math.hypot(a.x-b.x,a.y-b.y);
    if(pinchDist>0)camDist=Math.max(7,Math.min(17,camDist*pinchDist/d));
    pinchDist=d;dragMoved+=10;updateCamera();return;
  }
  if(!dragging)return;
  var dx=ev.clientX-lastX,dy=ev.clientY-lastY;
  dragMoved+=Math.abs(dx)+Math.abs(dy);
  if(dragMoved>7){
    camTheta-=dx*0.006;
    camPhi=Math.max(0.35,Math.min(1.35,camPhi-dy*0.005));
    updateCamera();
  }
  lastX=ev.clientX;lastY=ev.clientY;
});
function endPointer(ev){
  var wasDrag=dragMoved>7;
  delete pointers[ev.pointerId];
  if(Object.keys(pointers).length<2)pinchDist=0;
  if(dragging&&!wasDrag&&ev.type==='pointerup'){
    if(idleActive){endIdle()}
    else onSquareTap(pickSquare(ev));
  }
  dragging=false;
}
renderer.domElement.addEventListener('pointerup',endPointer);
renderer.domElement.addEventListener('pointercancel',endPointer);
renderer.domElement.addEventListener('wheel',function(ev){
  ev.preventDefault();
  camDist=Math.max(7,Math.min(17,camDist+ev.deltaY*0.01));
  updateCamera();
},{passive:false});

var IDLE_MS=(function(){
  var m=/[?&]idle=([0-9.]+)/.exec(location.search);
  return m?parseFloat(m[1])*1000:30000;
})();
var lastActivity=Date.now(),idleActive=false,idleReturning=false,idlePlans=[];
function noteActivity(){lastActivity=Date.now()}
['pointerdown','keydown','wheel','touchstart'].forEach(function(t){
  window.addEventListener(t,function(){if(!idleActive)noteActivity()},{passive:true});
});
function anyOverlayOpen(){
  return ['titleScreen','promoModal','catalogModal','previewModal','helpModal','resultModal']
    .some(function(id){return !$(id).classList.contains('hidden')});
}
function checkIdle(){
  if(idleActive||idleReturning||busy||gameOver||!state||mode==='demo')return;
  if(anyOverlayOpen())return;
  if(Date.now()-lastActivity<IDLE_MS)return;
  startIdle();
}
function startIdle(){
  idleActive=true;idlePlans=[];
  $('idleBanner').classList.remove('hidden');
  audio.play('magic');
  var keys=Object.keys(pieceMeshes);
  var fighters=keys.slice().sort(function(){return Math.random()-0.5}).slice(0,2);
  keys.forEach(function(k,i){
    var g=pieceMeshes[k];
    var kind=['nap','wander','dance','slam','wander'][Math.floor(Math.random()*5)];
    if(fighters.indexOf(k)>=0)kind='fight';
    idlePlans.push({g:g,home:g.position.clone(),homeRot:g.rotation.y,kind:kind,phase:Math.random()*10,sq:+k});
  });
  toast('駒たちが勝手に動き出しました…');
}
var idleSoundAt=0;
function stepIdle(t){
  if(!idleActive)return;
  idlePlans.forEach(function(p){
    var lt=t+p.phase;
    if(p.kind==='nap'){
      p.g.rotation.x=Math.min(1,(t-p.phase))*0+1.15;
      p.g.position.y=0.3+Math.sin(lt*1.6)*0.03;
      var s=1+Math.sin(lt*1.6)*0.03;p.g.scale.set(s,s,s);
    }else if(p.kind==='wander'){
      p.g.rotation.x=0;p.g.scale.set(1,1,1);
      p.g.position.x=p.home.x+Math.sin(lt*0.7)*0.55;
      p.g.position.z=p.home.z+Math.cos(lt*0.55)*0.55;
      p.g.position.y=0.07+Math.abs(Math.sin(lt*5))*0.07;
      p.g.rotation.y=Math.atan2(Math.cos(lt*0.7),-Math.sin(lt*0.55));
      Models.animatePiece(p.g,t,{moving:true});
    }else if(p.kind==='dance'){
      p.g.rotation.x=0;
      p.g.rotation.y=p.homeRot+t*2.4;
      p.g.position.y=0.07+Math.abs(Math.sin(lt*4))*0.22;
      p.g.position.x=p.home.x;p.g.position.z=p.home.z;
    }else if(p.kind==='slam'){
      p.g.rotation.x=0;p.g.position.x=p.home.x;p.g.position.z=p.home.z;
      var cyc=(lt*0.55)%1;
      p.g.position.y=0.07+(cyc<0.5?Math.sin(cyc*Math.PI)*0.4:0);
      Models.animatePiece(p.g,t,{attack:cyc});
      if(cyc>0.48&&cyc<0.55&&Math.random()<0.25){audio.play('clang');burst(p.home,0x9a958a,5)}
    }else if(p.kind==='fight'){
      p.g.rotation.x=0;
      var lunge=Math.max(0,Math.sin(lt*2.6));
      p.g.position.x=p.home.x+Math.sin(p.homeRot)*lunge*0.4;
      p.g.position.z=p.home.z+Math.cos(p.homeRot)*lunge*0.4;
      p.g.position.y=0.07+Math.abs(Math.sin(lt*6))*0.08;
      Models.animatePiece(p.g,t,{attack:(lt*0.8)%1});
    }
  });
  if(t>idleSoundAt){
    idleSoundAt=t+1.6+Math.random()*2.2;
    audio.play(['stone','clang','roar','magic'][Math.floor(Math.random()*4)]);
  }
}
async function endIdle(){
  if(!idleActive||idleReturning)return;
  idleActive=false;idleReturning=true;
  $('idleBanner').classList.add('hidden');
  audio.play('stone');audio.play('roar');
  toast('慌てて元の場所へ戻っています！');
  var tripper=idlePlans[Math.floor(Math.random()*idlePlans.length)];
  await Promise.all(idlePlans.map(function(p){
    var from=p.g.position.clone(),fromRotX=p.g.rotation.x,fromRotY=p.g.rotation.y;
    var isTrip=p===tripper;
    return tween(isTrip?1500:950,function(k){
      p.g.position.lerpVectors(from,p.home,k);
      p.g.position.y=0.07+Math.abs(Math.sin(k*14))*0.09*(1-k);
      p.g.rotation.x=fromRotX*(1-k);
      p.g.rotation.y=fromRotY+(p.homeRot-fromRotY)*k;
      p.g.scale.set(1,1,1);
      Models.animatePiece(p.g,performance.now()/1000,{moving:true});
      if(isTrip&&k>0.45&&k<0.75){
        var tk=(k-0.45)/0.3;
        p.g.rotation.x=Math.sin(tk*Math.PI)*1.25;
        p.g.position.y=0.07+Math.sin(tk*Math.PI)*0.05;
        if(tk>0.45&&tk<0.55&&!p._tripped){p._tripped=true;audio.play('smash');burst(p.g.position,0x9a958a,10);toast('1体転びました！')}
      }
    });
  }));
  idlePlans.forEach(function(p){p.g.rotation.x=0;p.g.position.copy(p.home);p.g.rotation.y=p.homeRot});
  idleReturning=false;noteActivity();syncPieces(false);
}

function syncModeUi(){
  $('modeCpu').classList.toggle('selected',mode==='cpu');
  $('mode2p').classList.toggle('selected',mode==='2p');
  $('modeDemo').classList.toggle('selected',mode==='demo');
  $('cpuOptions').style.opacity=mode==='2p'?0.35:1;
  $('btnStart').textContent=mode==='demo'?'🎬 デモ開始':'対局開始';
}
$('modeCpu').addEventListener('click',function(){mode='cpu';syncModeUi();audio.play('click')});
$('mode2p').addEventListener('click',function(){mode='2p';syncModeUi();audio.play('click')});
$('modeDemo').addEventListener('click',function(){mode='demo';syncModeUi();audio.play('click')});
document.querySelectorAll('.diff-btn').forEach(function(b){
  b.addEventListener('click',function(){
    difficulty=b.dataset.diff;
    document.querySelectorAll('.diff-btn').forEach(function(x){x.classList.toggle('selected',x===b)});
    audio.play('click');
  });
});
document.querySelectorAll('.side-btn').forEach(function(b){
  b.addEventListener('click',function(){
    humanSide=b.dataset.side;
    document.querySelectorAll('.side-btn').forEach(function(x){x.classList.toggle('selected',x===b)});
    audio.play('click');
  });
});
$('btnStart').addEventListener('click',function(){audio.resume();audio.play('magic');startGame()});
$('btnToTitle').addEventListener('click',function(){audio.play('click');toTitle()});
$('btnStopDemo').addEventListener('click',function(){audio.play('click');toTitle()});
$('btnRematch').addEventListener('click',function(){$('resultModal').classList.add('hidden');startGame()});
$('btnResultTitle').addEventListener('click',function(){toTitle()});
$('btnUndo').addEventListener('click',function(){
  if(busy||!undoStack.length)return;
  var steps=(mode==='cpu'&&undoStack.length>=2)?2:1;
  var entry=null;
  for(var i=0;i<steps;i++)entry=undoStack.pop();
  state=entry.state;moveSans=entry.sans;lastMove=entry.last;
  gameOver=false;selected=null;
  $('resultModal').classList.add('hidden');
  syncPieces(false);clearHighlights();noteActivity();updateHud();
  audio.play('stone');toast('待った！ 手を戻しました');
});
$('btnResign').addEventListener('click',function(){
  if(busy||gameOver||mode==='demo')return;
  var loser=mode==='cpu'?humanSide:state.turn;
  endGame(loser==='w'?'b':'w','投了');
});
var volumeSteps=[0.9,0.5,0.2,0],volumeIdx=0;
audio.setVolume(volumeSteps[0]);
$('btnSound').addEventListener('click',function(){
  volumeIdx=(volumeIdx+1)%volumeSteps.length;
  audio.setVolume(volumeSteps[volumeIdx]);
  $('btnSound').textContent=volumeSteps[volumeIdx]===0?'🔇':(volumeSteps[volumeIdx]<0.4?'🔈':'🔊');
  audio.play('click');
});
$('btnHelp').addEventListener('click',function(){$('helpModal').classList.remove('hidden')});
$('btnHelpClose').addEventListener('click',function(){$('helpModal').classList.add('hidden')});

var catalogList=$('catalogList');
['k','q','r','b','n','p'].forEach(function(t){
  var b=document.createElement('button');
  b.className='catalog-item';
  b.innerHTML=PIECE_INFO[t].icon+' '+PIECE_INFO[t].name+'<small>'+PIECE_INFO[t].move+'</small>';
  b.addEventListener('click',function(){openPreview(t)});
  catalogList.appendChild(b);
});
$('btnCatalog').addEventListener('click',function(){$('catalogModal').classList.remove('hidden')});
$('btnCatalogTitle').addEventListener('click',function(){$('catalogModal').classList.remove('hidden')});
$('btnCatalogClose').addEventListener('click',function(){$('catalogModal').classList.add('hidden')});

var previewCtx=null;
function openPreview(type){
  $('catalogModal').classList.add('hidden');
  $('previewModal').classList.remove('hidden');
  $('previewName').textContent=PIECE_INFO[type].icon+' '+PIECE_INFO[type].name;
  $('previewStats').innerHTML=
    '<div>動き：'+PIECE_INFO[type].move+'</div>'+
    '<div>価値：約'+PIECE_INFO[type].value+'</div>'+
    '<div>'+PIECE_INFO[type].desc+'</div>';
  var stage=$('previewStage');
  if(!previewCtx){
    var r=new THREE.WebGLRenderer({antialias:true,alpha:true});
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    stage.appendChild(r.domElement);
    var sc=new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xdfe8ff,0x3a2f22,0.95));
    var dl=new THREE.DirectionalLight(0xfff2d8,1.05);dl.position.set(3,5,4);sc.add(dl);
    var ring=new THREE.Mesh(new THREE.RingGeometry(0.55,0.68,48),
      new THREE.MeshBasicMaterial({color:0xe6c65c,transparent:true,opacity:0.8,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=0.02;sc.add(ring);
    previewCtx={renderer:r,scene:sc,camera:new THREE.PerspectiveCamera(42,1,0.1,50),
      piece:null,theta:0.5,phi:1.05,dist:3.1,open:false,auto:true,ring:ring};
    var drag=null,pinch=0;var pts={};
    stage.addEventListener('pointerdown',function(ev){pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};drag={x:ev.clientX,y:ev.clientY};previewCtx.auto=false});
    stage.addEventListener('pointermove',function(ev){
      if(!pts[ev.pointerId])return;
      pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};
      var ids=Object.keys(pts);
      if(ids.length===2){
        var a=pts[ids[0]],b=pts[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y);
        if(pinch>0)previewCtx.dist=Math.max(1.7,Math.min(5.5,previewCtx.dist*pinch/d));
        pinch=d;return;
      }
      if(!drag)return;
      previewCtx.theta-=(ev.clientX-drag.x)*0.012;
      previewCtx.phi=Math.max(0.35,Math.min(1.45,previewCtx.phi-(ev.clientY-drag.y)*0.01));
      drag={x:ev.clientX,y:ev.clientY};
    });
    function endP(ev){delete pts[ev.pointerId];if(Object.keys(pts).length<2)pinch=0;drag=null}
    stage.addEventListener('pointerup',endP);
    stage.addEventListener('pointercancel',endP);
    stage.addEventListener('wheel',function(ev){
      ev.preventDefault();previewCtx.auto=false;
      previewCtx.dist=Math.max(1.7,Math.min(5.5,previewCtx.dist+ev.deltaY*0.004));
    },{passive:false});
  }
  if(previewCtx.piece)previewCtx.scene.remove(previewCtx.piece);
  var gold=Math.random()<0.5;
  previewCtx.piece=Models.createPiece(type,gold?'w':'b');
  previewCtx.scene.add(previewCtx.piece);
  previewCtx.open=true;previewCtx.auto=true;previewCtx.theta=0.5;previewCtx.dist=(type==='q'||type==='k')?2.7:2.2;
  resizePreview();
  audio.play('select');
}
function resizePreview(){
  if(!previewCtx)return;
  var stage=$('previewStage');
  var w=stage.clientWidth||400,h=stage.clientHeight||330;
  previewCtx.renderer.setSize(w,h);
  previewCtx.camera.aspect=w/h;previewCtx.camera.updateProjectionMatrix();
}
$('btnPreviewClose').addEventListener('click',function(){
  $('previewModal').classList.add('hidden');
  if(previewCtx)previewCtx.open=false;
});
document.querySelectorAll('.overlay').forEach(function(ov){
  ov.addEventListener('click',function(ev){
    if(ev.target===ov&&ov.id!=='titleScreen'&&ov.id!=='promoModal'&&ov.id!=='resultModal'){
      ov.classList.add('hidden');
      if(ov.id==='previewModal'&&previewCtx)previewCtx.open=false;
    }
  });
});

function resize(){
  var w=wrap.clientWidth,h=wrap.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  resizePreview();
}
window.addEventListener('resize',resize);

state=Engine.createGame();
syncPieces(false);syncModeUi();resize();updateCamera();updateHud();
var lastT=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  var dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  var t=now/1000;
  stepTweens(now);stepFragments(dt);stepSparkles(dt);
  torchL.intensity=1.05+Math.sin(t*11)*0.16+Math.sin(t*23)*0.08;
  torchR.intensity=1.05+Math.cos(t*13)*0.16+Math.sin(t*19)*0.08;
  if(idleActive)stepIdle(t);
  else if(!busy){
    Object.keys(pieceMeshes).forEach(function(k){
      var g=pieceMeshes[k];
      Models.animatePiece(g,t,{selected:+k===selected});
    });
  }
  if(state&&state.check&&!gameOver){
    var ks=state.board.findIndex(function(pc){return pc&&pc.type==='k'&&pc.color===state.turn});
    if(ks>=0&&pieceMeshes[ks])pieceMeshes[ks].position.y=0.07+Math.abs(Math.sin(t*6))*0.05;
  }
  checkIdle();
  renderer.render(scene,camera);
  if(previewCtx&&previewCtx.open){
    if(previewCtx.auto)previewCtx.theta+=dt*0.7;
    var pc=previewCtx;
    pc.camera.position.set(
      pc.dist*Math.sin(pc.phi)*Math.sin(pc.theta),
      0.45+pc.dist*Math.cos(pc.phi),
      pc.dist*Math.sin(pc.phi)*Math.cos(pc.theta));
    pc.camera.lookAt(0,0.45,0);
    if(pc.piece)Models.animatePiece(pc.piece,t,{selected:true});
    pc.renderer.render(pc.scene,pc.camera);
  }
}
requestAnimationFrame(loop);
})();
