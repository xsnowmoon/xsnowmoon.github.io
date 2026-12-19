(function(){
'use strict';
var D=window.MAPDATA, M=D.meta;
var canvas=document.getElementById('gl');
var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
var scene=new THREE.Scene();
scene.background=new THREE.Color(0xcfe4f3);
scene.fog=new THREE.Fog(0xcfe4f3,25000,90000);
var camera=new THREE.PerspectiveCamera(50,1,2,200000);
scene.add(new THREE.HemisphereLight(0xffffff,0x6b7f5e,0.95));
var sun=new THREE.DirectionalLight(0xffffff,0.75);
sun.position.set(-8000,14000,6000); scene.add(sun);

// ---- terrain data ----
var TW=D.terrain.w, TH=D.terrain.h;
var raw=atob(D.terrain.b64), elev=new Int16Array(raw.length/2);
for(var i=0;i<elev.length;i++){var v=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8); if(v>32767)v-=65536; elev[i]=v*D.terrain.scale;}
var bbox=M.bbox;
function lonLatToXZ(lon,lat){return [(lon-M.center[0])*M.kx,-(lat-M.center[1])*M.kz];}
var cornerNW=lonLatToXZ(bbox[0],bbox[3]), cornerSE=lonLatToXZ(bbox[2],bbox[1]);
var worldW=cornerSE[0]-cornerNW[0], worldH=cornerSE[1]-cornerNW[1];
var exaggeration=1.6, buildingScale=1.0;
function elevAt(x,z){
  var fx=(x-cornerNW[0])/worldW*(TW-1), fz=(z-cornerNW[1])/worldH*(TH-1);
  fx=Math.max(0,Math.min(TW-1.001,fx)); fz=Math.max(0,Math.min(TH-1.001,fz));
  var ix=Math.floor(fx),iz=Math.floor(fz),tx=fx-ix,tz=fz-iz;
  var a=elev[iz*TW+ix],b=elev[iz*TW+ix+1],c=elev[(iz+1)*TW+ix],d=elev[(iz+1)*TW+ix+1];
  return (a*(1-tx)+b*tx)*(1-tz)+(c*(1-tx)+d*tx)*tz;
}
var flatMode=false;
function groundY(x,z){return flatMode?0:elevAt(x,z)*exaggeration;}

var terrainMesh=null;
function elevColor(e,slope){
  var stops=[[90,[0.55,0.72,0.45]],[180,[0.45,0.68,0.38]],[300,[0.62,0.72,0.42]],[450,[0.78,0.72,0.45]],[650,[0.72,0.58,0.40]],[850,[0.62,0.50,0.42]],[1050,[0.78,0.76,0.74]]];
  var c=stops[stops.length-1][1];
  for(var i=1;i<stops.length;i++){if(e<=stops[i][0]){var t=(e-stops[i-1][0])/(stops[i][0]-stops[i-1][0]);c=[0,1,2].map(function(k){return stops[i-1][1][k]+(stops[i][1][k]-stops[i-1][1][k])*t;});break;}}
  var sh=1-Math.min(0.35,slope*0.5);
  return [c[0]*sh,c[1]*sh,c[2]*sh];
}
function flatColor(e){
  // 2D look modelled on the disaster-simulation sample: pale beige lowland
  // (#f2ecdd), pale green (#e9efe3) mid ground, soft forest green (#cfe0bd) hills
  var stops=[[90,[0.949,0.925,0.867]],[170,[0.937,0.925,0.843]],[260,[0.914,0.937,0.890]],[400,[0.859,0.902,0.812]],[600,[0.812,0.878,0.741]],[850,[0.761,0.839,0.702]],[1050,[0.812,0.839,0.741]]];
  var c=stops[stops.length-1][1];
  for(var i=1;i<stops.length;i++){if(e<=stops[i][0]){var t=(e-stops[i-1][0])/(stops[i][0]-stops[i-1][0]);c=[0,1,2].map(function(k){return stops[i-1][1][k]+(stops[i][1][k]-stops[i-1][1][k])*t;});break;}}
  return c;
}
function buildTerrain(){
  if(terrainMesh){scene.remove(terrainMesh);terrainMesh.geometry.dispose();}
  var SX=512,SZ=320;
  var geo=new THREE.PlaneGeometry(worldW,worldH,SX,SZ);
  geo.rotateX(-Math.PI/2);
  var pos=geo.attributes.position, colors=new Float32Array(pos.count*3);
  for(var i=0;i<pos.count;i++){
    var x=pos.getX(i)+(cornerNW[0]+cornerSE[0])/2, z=pos.getZ(i)+(cornerNW[1]+cornerSE[1])/2;
    pos.setX(i,x); pos.setZ(i,z);
    var e=elevAt(x,z); pos.setY(i,flatMode?0:e*exaggeration);
    var slope=Math.abs(elevAt(x+60,z)-e)/60+Math.abs(elevAt(x,z+60)-e)/60;
    var c=flatMode?flatColor(e):elevColor(e,slope); colors[i*3]=c[0];colors[i*3+1]=c[1];colors[i*3+2]=c[2];
  }
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geo.computeVertexNormals();
  terrainMesh=new THREE.Mesh(geo,flatMode?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshLambertMaterial({vertexColors:true}));
  var lyT=document.getElementById('lyTerrain');
  terrainMesh.visible=!lyT||lyT.checked;
  scene.add(terrainMesh);
}

// ---- generic ribbon (roads / rivers) ----
function ribbonGeometry(items,yOff,widthScale){
  var positions=[],indices=[],colors=[];
  items.forEach(function(it){
    var flat=it[0],w=(it[1]*widthScale)/2,col=it._c||[1,1,1];
    var base=positions.length/3;
    for(var i=0;i<flat.length;i+=2){
      var x=flat[i],z=flat[i+1];
      var px=flat[Math.max(0,i-2)],pz=flat[Math.max(0,i-1)];
      var nx=flat[Math.min(flat.length-2,i+2)],nz=flat[Math.min(flat.length-1,i+3)];
      var dx=nx-px,dz=nz-pz,len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;
      var ox=-dz*w,oz=dx*w,y=groundY(x,z)+yOff;
      positions.push(x+ox,y,z+oz,x-ox,y,z-oz);
      colors.push(col[0],col[1],col[2],col[0],col[1],col[2]);
    }
    var n=flat.length/2;
    for(var j=0;j<n-1;j++){var a=base+j*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}
var roadGroup=new THREE.Group(),riverGroup=new THREE.Group(),buildingGroup=new THREE.Group(),boundaryGroup=new THREE.Group();
scene.add(roadGroup,riverGroup,buildingGroup,boundaryGroup);
var roadColors={motorway:[0.80,0.16,0.10],trunk:[0.92,0.38,0.08],primary:[0.98,0.62,0.05],secondary:[1.0,0.85,0.25],tertiary:[1.0,0.95,0.70]};
var flatRoadBucket=null;
function flatWidthScale(){
  // Keep roads/rivers thin like the sample at city scale, near real width
  // when zoomed deep into houses, still visible from far away.
  return {
    road:Math.max(0.9,Math.min(4,dist/4500)),
    river:Math.max(0.8,Math.min(2.5,dist/6000))
  };
}
var flatRoadColors={motorway:[1,0.98,0.90],trunk:[1,0.98,0.90],primary:[1,0.99,0.94],secondary:[1,1,1],tertiary:[1,1,1]};
function buildRoads(){
  roadGroup.clear(); riverGroup.clear();
  if(flatMode){
    flatRoadBucket=Math.round(Math.log2(Math.max(12,dist)));
    var sc=flatWidthScale();
    // casing pass: grey edge under white road fill (sample style)
    var casing=D.roads.map(function(r){var o=[r[0],r[1]];o._c=[0.62,0.62,0.60];return o;});
    var casingMesh=new THREE.Mesh(ribbonGeometry(casing,1.6,sc.road*1.5),
      new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:0.55}));
    casingMesh.renderOrder=2; roadGroup.add(casingMesh);
    var items=D.roads.map(function(r){var o=[r[0],r[1]];o._c=flatRoadColors[r[3]]||[0.985,0.98,0.965];return o;});
    var mesh=new THREE.Mesh(ribbonGeometry(items,2.0,sc.road),
      new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    mesh.renderOrder=3; roadGroup.add(mesh);
    // rivers: sample blue #5b9bd5, water polygons #a9cdec
    var ritems=D.rivers.map(function(r){var o=[r[0],r[1]];o._c=[0.357,0.608,0.835];return o;});
    var riverMesh=new THREE.Mesh(ribbonGeometry(ritems,1.2,sc.river),
      new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    riverMesh.renderOrder=2; riverGroup.add(riverMesh);
  }else{
    var items3=D.roads.map(function(r){var o=[r[0],r[1]];o._c=roadColors[r[3]]||[0.93,0.93,0.90];return o;});
    var mesh3=new THREE.Mesh(ribbonGeometry(items3,4,1.9),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));mesh3.renderOrder=1;
    roadGroup.add(mesh3);
    var ritems3=D.rivers.map(function(r){var o=[r[0],r[1]];o._c=[0.02,0.35,0.95];return o;});
    var riverMesh3=new THREE.Mesh(ribbonGeometry(ritems3,3.2,2.4),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));riverMesh3.renderOrder=1;riverGroup.add(riverMesh3);
  }
  // water polygons
  var pos=[],idx=[];
  D.waters.forEach(function(w){
    var flat=w[0],base=pos.length/3;
    for(var i=0;i<flat.length;i+=2)pos.push(flat[i],groundY(flat[i],flat[i+1])+(flatMode?1.1:3),flat[i+1]);
    for(var j=1;j<flat.length/2-1;j++)idx.push(base,base+j,base+j+1);
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  var waterMesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:flatMode?0xa9cdec:0x0b5fd7,side:THREE.DoubleSide}));waterMesh.renderOrder=flatMode?2:1;riverGroup.add(waterMesh);
}
function buildBoundary(){
  boundaryGroup.clear();
  var pts=[];
  for(var i=0;i<D.boundary.length;i+=2)pts.push(new THREE.Vector3(D.boundary[i],groundY(D.boundary[i],D.boundary[i+1])+(flatMode?2.4:18),D.boundary[i+1]));
  var g=new THREE.BufferGeometry().setFromPoints(pts);
  var bl=new THREE.Line(g,new THREE.LineBasicMaterial({color:flatMode?0x5a6e82:0xb91c1c,transparent:flatMode,opacity:flatMode?0.8:1}));bl.renderOrder=flatMode?4:1;boundaryGroup.add(bl);
}

// ---- buildings ----
var buildingMesh=null, faceBuilding=[], buildingCenters=[];
function buildBuildings(){
  buildingGroup.clear(); faceBuilding=[]; buildingCenters=[];
  var pos=[],col=[],idx=[];
  var roof=flatMode?[0.867,0.824,0.761]:[0.62,0.36,0.28],wall=flatMode?[0.835,0.788,0.714]:[0.88,0.84,0.76],wall2=flatMode?[0.812,0.761,0.690]:[0.78,0.76,0.72];
  D.buildings.forEach(function(b,bi){
    var flat=b[0],h=flatMode?1.5:b[1]*buildingScale,n=flat.length/2;
    var cx=0,cz=0;for(var i=0;i<n;i++){cx+=flat[i*2];cz+=flat[i*2+1];}cx/=n;cz/=n;
    var baseY=groundY(cx,cz)-1;
    buildingCenters.push([cx,baseY+h,cz]);
    var base=pos.length/3;
    for(var j=0;j<n;j++){
      var x=flat[j*2],z=flat[j*2+1],gy=groundY(x,z)-1;
      pos.push(x,gy,z,x,gy+h,z);
      var wc=(j%2)?wall:wall2; col.push(wc[0],wc[1],wc[2],wc[0],wc[1],wc[2]);
    }
    for(var k=0;k<n;k++){
      var a=base+k*2,b2=base+((k+1)%n)*2;
      idx.push(a,b2,a+1,b2,b2+1,a+1); faceBuilding.push(bi,bi);
    }
    var roofBase=pos.length/3;
    for(var m=0;m<n;m++){var rx=flat[m*2],rz=flat[m*2+1];pos.push(rx,groundY(rx,rz)-1+h,rz);col.push(roof[0],roof[1],roof[2]);}
    for(var q=1;q<n-1;q++){idx.push(roofBase,roofBase+q+1,roofBase+q);faceBuilding.push(bi);}
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();
  buildingMesh=new THREE.Mesh(g,flatMode?new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  buildingGroup.add(buildingMesh);
  if(flatMode){
    // building outlines (#b3a48f) so house shapes stay clear at deep zoom
    var opos=[];
    D.buildings.forEach(function(b){
      var flat=b[0],n=flat.length/2;
      for(var j=0;j<n;j++){
        var k=(j+1)%n;
        opos.push(flat[j*2],0.62,flat[j*2+1],flat[k*2],0.62,flat[k*2+1]);
      }
    });
    var og=new THREE.BufferGeometry();
    og.setAttribute('position',new THREE.Float32BufferAttribute(opos,3));
    var outline=new THREE.LineSegments(og,new THREE.LineBasicMaterial({color:0xb3a48f,transparent:true,opacity:0.85}));
    outline.renderOrder=4;
    buildingGroup.add(outline);
  }
}

// ---- camera control ----
var target=new THREE.Vector3(0,300,0), dist=26000, azimuth=0.5, polar=0.92;
function applyCamera(){
  azimuth=Math.atan2(Math.sin(azimuth),Math.cos(azimuth)); // 方位は制限なし（360度以上回転可）
  polar=Math.max(0.02,Math.min(1.45,polar)); dist=Math.max(12,Math.min(window.__farTarget?900000:90000,dist));
  if(!window.__farTarget){
    target.x=Math.max(cornerNW[0]-6000,Math.min(cornerSE[0]+6000,target.x));
    target.z=Math.max(cornerNW[1]-6000,Math.min(cornerSE[1]+6000,target.z));
  }
  camera.near=Math.max(0.5,dist/1200); camera.far=Math.max(220000,dist*9); camera.updateProjectionMatrix();
  var sp=Math.sin(polar);
  camera.position.set(target.x+dist*sp*Math.sin(azimuth),target.y+dist*Math.cos(polar),target.z+dist*sp*Math.cos(azimuth));
  camera.lookAt(target);
  buildingGroup.visible=document.getElementById('lyBuildings').checked&&dist<(flatMode?22000:17000);
  if(flatMode&&flatRoadBucket!==null&&Math.round(Math.log2(Math.max(12,dist)))!==flatRoadBucket)buildRoads();
  document.getElementById('needle').style.transform='rotate('+(-azimuth*180/Math.PI)+'deg)';
  updateScale(); updateStatus(); window.__labelsDirty=true;
  window.__mapState={flatMode:flatMode,dist:dist,polar:polar,azimuth:azimuth};
}
function flyTo(x,z,d,pol){
  window.__farTarget=(x<cornerNW[0]-6000||x>cornerSE[0]+6000||z<cornerNW[1]-6000||z>cornerSE[1]+6000);
  target.x=x;target.z=z;target.y=window.__farTarget?0:groundY(x,z);
  if(d)dist=d;
  if(flatMode)polar=0.02; else if(pol!==undefined)polar=pol;
  applyCamera();
}
var views={
  city:function(){var p=lonLatToXZ(140.015,36.871);flyTo(p[0],p[1],4200,0.85);},
  all:function(){flyTo(0,0,34000,0.72);},
  kurobane:function(){var p=lonLatToXZ(140.125,36.862);flyTo(p[0],p[1],5200,0.85);},
  yuzukami:function(){var p=lonLatToXZ(140.108,36.826);flyTo(p[0],p[1],5200,0.85);},
  east:function(){var p=lonLatToXZ(140.19,36.855);flyTo(p[0],p[1],15000,0.95);}
};
function screenRayGround(clientX,clientY){
  var r=canvas.getBoundingClientRect();
  var nd=new THREE.Vector2(((clientX-r.left)/r.width)*2-1,-((clientY-r.top)/r.height)*2+1);
  var rc=new THREE.Raycaster();rc.setFromCamera(nd,camera);
  var plane=new THREE.Plane(new THREE.Vector3(0,1,0),-target.y);
  var pt=new THREE.Vector3();
  return rc.ray.intersectPlane(plane,pt)?pt:null;
}
var pointers=new Map(),lastPinch=0,lastTwist=null,moved=0;
canvas.addEventListener('pointerdown',function(e){canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,btn:e.button,shift:e.shiftKey,alt:e.altKey,ctrl:e.ctrlKey||e.metaKey});if(pointers.size<2)lastTwist=null;moved=0;});
canvas.addEventListener('pointermove',function(e){
  if(!pointers.has(e.pointerId))return;
  var p=pointers.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;
  moved+=Math.abs(dx)+Math.abs(dy);
  // 追従中に地図をドラッグしたら、カメラの操作をユーザーに返す（追従OFF）
  if(moved>6)toyaFreeCamera();
  if(pointers.size===2){
    p.x=e.clientX;p.y=e.clientY;
    var arr=[...pointers.values()];
    var d1=Math.hypot(arr[0].x-arr[1].x,arr[0].y-arr[1].y);
    if(lastPinch>0&&d1>0)dist*=lastPinch/d1;
    var tw=Math.atan2(arr[1].y-arr[0].y,arr[1].x-arr[0].x);
    if(lastTwist!==null&&!flatMode){var dtw=tw-lastTwist;dtw=Math.atan2(Math.sin(dtw),Math.cos(dtw));azimuth-=dtw;}
    lastTwist=tw;
    var scale2=dist/canvas.clientHeight*0.95,sin2=Math.sin(azimuth),cos2=Math.cos(azimuth);
    if(flatMode){
      target.x+=(-dx/2*cos2-dy/2*sin2)*scale2;
      target.z+=(dx/2*sin2-dy/2*cos2)*scale2;
    }else{
      polar-=dy*0.0028;
      target.x+=(-dx/2*cos2)*scale2;
      target.z+=(dx/2*sin2)*scale2;
    }
    target.y=groundY(target.x,target.z);
    lastPinch=d1;applyCamera();return;
  }
  p.x=e.clientX;p.y=e.clientY;
  var rotateDrag=!flatMode&&(p.btn===2||p.btn===1||(e.buttons&2)||(e.buttons&4)||p.ctrl||p.shift||p.alt||e.shiftKey||e.altKey||e.ctrlKey||e.metaKey);
  if(!rotateDrag){
    // left-drag / touch: grab the map and move it
    var scale=dist/canvas.clientHeight*0.95;
    var sin=Math.sin(azimuth),cos=Math.cos(azimuth);
    target.x+=(-dx*cos-dy*sin)*scale;
    target.z+=(dx*sin-dy*cos)*scale;
    target.y=groundY(target.x,target.z);
  }else{
    // right/middle-drag, Shift/Alt/Ctrl+left-drag: rotate (360°) & tilt
    azimuth-=dx*0.005; polar-=dy*0.005;
  }
  applyCamera();
});
function endPointer(e){
  var wasClick=moved<6&&pointers.size===1;
  pointers.delete(e.pointerId);lastPinch=0;if(pointers.size<2)lastTwist=null;
  if(wasClick&&e.type==='pointerup')pick(e.clientX,e.clientY);
}
canvas.addEventListener('pointerup',endPointer);
canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('contextmenu',function(e){e.preventDefault();});
function zoomAt(clientX,clientY,factor){
  var pt=screenRayGround(clientX,clientY);
  dist=Math.max(12,Math.min(90000,dist*factor));
  // Zooming never changes 2D/3D mode. In 3D, keep an oblique angle at close
  // range so houses/terrain still look three-dimensional (not top-down flat).
  if(!flatMode&&factor<1&&dist<5000&&polar<0.85)polar+=(0.85-polar)*0.3;
  applyCamera();
  if(pt){
    var pt2=screenRayGround(clientX,clientY);
    if(pt2){target.x+=pt.x-pt2.x;target.z+=pt.z-pt2.z;target.y=groundY(target.x,target.z);applyCamera();}
  }
}
canvas.addEventListener('wheel',function(e){
  e.preventDefault();
  toyaFreeCamera(); // ズームしたら追従をやめてカメラをユーザーに返す
  var unit=e.deltaMode===1?33:(e.deltaMode===2?canvas.clientHeight:1);
  var factor=Math.exp(Math.max(-240,Math.min(240,e.deltaY*unit))*0.0022);
  zoomAt(e.clientX,e.clientY,factor);
},{passive:false});
canvas.addEventListener('dblclick',function(e){
  toyaFreeCamera();
  zoomAt(e.clientX,e.clientY,e.shiftKey?2.2:0.45);
});
function zoomCenter(factor){
  var r=canvas.getBoundingClientRect();
  zoomAt(r.left+r.width/2,r.top+r.height/2,factor);
}
document.getElementById('zoomIn').addEventListener('click',function(){toyaFreeCamera();zoomCenter(0.55);});
document.getElementById('zoomOut').addEventListener('click',function(){toyaFreeCamera();zoomCenter(1.8);});
document.getElementById('rotL').addEventListener('click',function(){toyaFreeCamera();if(flatMode)setMode(false);azimuth+=Math.PI/12;applyCamera();});
document.getElementById('rotR').addEventListener('click',function(){toyaFreeCamera();if(flatMode)setMode(false);azimuth-=Math.PI/12;applyCamera();});
document.getElementById('tiltUp').addEventListener('click',function(){toyaFreeCamera();if(flatMode)setMode(false);polar-=0.12;applyCamera();});
document.getElementById('tiltDown').addEventListener('click',function(){toyaFreeCamera();if(flatMode)setMode(false);polar+=0.12;applyCamera();});
document.addEventListener('keydown',function(e){
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA'))return;
  if(e.key==='+'||e.key==='='||e.key==='-'||e.key==='_'||e.key.indexOf('Arrow')===0)toyaFreeCamera();
  if(e.key==='+'||e.key==='=')zoomCenter(0.6);
  else if(e.key==='-'||e.key==='_')zoomCenter(1.65);
  else if(!flatMode&&e.key==='ArrowLeft'){azimuth+=Math.PI/12;applyCamera();}
  else if(!flatMode&&e.key==='ArrowRight'){azimuth-=Math.PI/12;applyCamera();}
  else if(!flatMode&&e.key==='ArrowUp'){polar-=0.08;applyCamera();}
  else if(!flatMode&&e.key==='ArrowDown'){polar+=0.08;applyCamera();}
});

// ---- picking / info ----
var marker=null;
function pick(cx,cy){
  if(window.__portedPick&&window.__portedPick(cx,cy))return;
  if(window.__measureMode&&typeof addMeasurePoint==='function'){addMeasurePoint(cx,cy);return;}
  if(window.__wildAddMode&&typeof addWildPin==='function'){addWildPin(cx,cy);return;}
  var r=canvas.getBoundingClientRect();
  // shelter markers first (screen distance)
  if(DD&&document.getElementById('lyShelters').checked){
    var best=-1,bd=24;
    DD.shelters.forEach(function(sh,i){
      var p=shelterXZ[i];if(!p)return;
      var pr=project(p[0],groundY(p[0],p[1])+2,p[1]);if(!pr)return;
      var d=Math.hypot(pr[0]-(cx-r.left),pr[1]-(cy-r.top));
      if(d<bd){bd=d;best=i;}
    });
    if(best>=0){showShelter(best,false);return;}
  }
  if(document.getElementById('lyBasho').checked&&typeof BASHO!=='undefined'){
    var bb=-1,bdd=22;
    BASHO.forEach(function(b,i){
      var p=bashoXZ[i];if(!p)return;
      var pr=project(p[0],groundY(p[0],p[1])+2,p[1]);if(!pr)return;
      var d=Math.hypot(pr[0]-(cx-r.left),pr[1]-(cy-r.top));
      if(d<bdd){bdd=d;bb=i;}
    });
    if(bb>=0){showBasho(bb,false);return;}
  }
  if(document.getElementById('lyFacilities').checked&&typeof POI!=='undefined'&&dist<(flatMode?15000:9000)){
    var pb=-1,pdd=16;
    POI.forEach(function(p,i){
      var pr=project(p.x,groundY(p.x,p.z)+2,p.z);if(!pr)return;
      var d=Math.hypot(pr[0]-(cx-r.left),pr[1]-(cy-r.top));
      if(d<pdd){pdd=d;pb=i;}
    });
    if(pb>=0){showPoi(pb,false);return;}
  }
  if(buildingMesh&&document.getElementById('lyBuildings').checked&&buildingGroup.visible){
    var nd=new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);
    var rc=new THREE.Raycaster();rc.setFromCamera(nd,camera);
    var hit=rc.intersectObject(buildingMesh);
    if(hit.length){showBuilding(faceBuilding[hit[0].faceIndex]);return;}
  }
  var pt=screenRayGround(cx,cy);
  if(pt)showPoint(pt.x,pt.z);
}
function showBuilding(bi){
  var b=D.buildings[bi],c=buildingCenters[bi];
  var lon=M.center[0]+c[0]/M.kx,lat=M.center[1]-c[2]/M.kz;
  document.getElementById('info').innerHTML=
    (b[3]?'<div><strong>'+escapeHtml(b[3])+'</strong></div>':'')+
    '<div class="addr">'+escapeHtml(b[2])+'</div>'+
    '<div>建物の高さ（推定）：約'+b[1]+'m</div>'+
    '<div>標高：約'+Math.round(elevAt(c[0],c[2]))+'m</div>'+
    '<div>緯度経度：'+lat.toFixed(6)+', '+lon.toFixed(6)+'</div>'+
    '<div class="small">住所は最寄りの街区代表点から付けた目安です。</div>'+
    hazardHtml(lon,lat)+nearestHtml(c[0],c[2]);
  bindShelterButtons();drawRoute(c[0],c[2]);
  if(marker)scene.remove(marker);
  marker=new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.5,Math.min(40,dist*0.01)),16,12),new THREE.MeshBasicMaterial({color:0xd97706}));
  marker.position.set(c[0],c[1]+8,c[2]);scene.add(marker);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

// ---- labels ----
var labelDiv=document.getElementById('labels');
function project(x,y,z){
  var v=new THREE.Vector3(x,y,z).project(camera);
  if(v.z>1||v.z<-1)return null;
  return [(v.x*0.5+0.5)*canvas.clientWidth,(-v.y*0.5+0.5)*canvas.clientHeight];
}
function renderLabels(){
  var html='',placed=[];
  var lh=Math.min(28,Math.max(4,dist*0.04)); // ラベルの浮かせ高さ（近づいたら低く）
  function tryAdd(x,y,z,text,cls,maxDist,sameTextDist){
    var d=Math.hypot(x-target.x,z-target.z);
    if(d>maxDist)return;
    var p=project(x,y,z);if(!p)return;
    if(p[0]<-80||p[0]>canvas.clientWidth+80||p[1]<-30||p[1]>canvas.clientHeight+30)return;
    var spx=flatMode?78:54,spy=flatMode?19:17;
    for(var i=0;i<placed.length;i++){
      if(Math.abs(placed[i][0]-p[0])<spx&&Math.abs(placed[i][1]-p[1])<spy)return;
      // 同じ文字のラベル（町名だけの住所・同名チェーン店など）は近くに並べない
      if(sameTextDist&&placed[i][2]===text&&
         Math.hypot(placed[i][0]-p[0],placed[i][1]-p[1])<sameTextDist)return;
    }
    placed.push([p[0],p[1],text]);
    html+='<div class="label '+cls+'" style="left:'+p[0].toFixed(0)+'px;top:'+p[1].toFixed(0)+'px">'+escapeHtml(text)+'</div>';
  }
  if(document.getElementById('lyDistricts').checked){
    var maxD=dist<2500?2600:(dist<9000?12000:60000);
    D.districts.forEach(function(d){
      var major=(d[3]==='town'||d[3]==='city');
      if(dist>16000&&!major&&d[3]!=='quarter')return;
      tryAdd(d[0],groundY(d[0],d[1])+lh*0.6,d[1],d[2],'district'+(major?' major':''),maxD,320);
    });
  }
  if(document.getElementById('lyRoadNames').checked&&dist<(flatMode?15000:9000)){
    D.roadLabels.forEach(function(d){tryAdd(d[0],groundY(d[0],d[1])+lh*0.35,d[1],d[2],'road',dist*1.15,300);});
  }
  if(document.getElementById('lyRiverNames').checked&&dist<16000){
    D.riverLabels.forEach(function(d){tryAdd(d[0],groundY(d[0],d[1])+lh*0.35,d[1],d[2],'river',dist*1.2,300);});
  }
  if(DD&&document.getElementById('lyShelters').checked&&dist<9000){
    DD.shelters.forEach(function(sh,i){
      var p=shelterXZ[i];if(!p)return;
      tryAdd(p[0],groundY(p[0],p[1])+lh,p[1],sh.name,'shelter',dist*1.2,260);
    });
  }
  // 施設名ラベルは施設の地点に1つだけ。住所ラベルとは分ける
  if(document.getElementById('lyFacilities').checked&&typeof POI!=='undefined'&&dist<(flatMode?15000:9000)){
    POI.forEach(function(p){
      tryAdd(p.x,groundY(p.x,p.z)+lh,p.z,p.name,'facility',dist*1.15,260);
    });
  }
  if(document.getElementById('lyBasho').checked&&typeof BASHO!=='undefined'){
    BASHO.forEach(function(b,i){
      var p=bashoXZ[i];if(!p)return;
      tryAdd(p[0],groundY(p[0],p[1])+lh*1.15,p[1],b.name,'basho',dist*1.3,260);
    });
  }
  // 住所ラベルは住所だけ（施設名は付けない）。同じ住所文字は近くに並べない
  if(document.getElementById('lyAddress').checked&&document.getElementById('lyBuildings').checked&&dist<(flatMode?2400:1400)){
    var cand=[];
    for(var i=0;i<D.buildings.length;i++){
      var c=buildingCenters[i];if(!c)continue;
      var dd=Math.hypot(c[0]-target.x,c[2]-target.z);
      if(dd<dist*0.85)cand.push([dd,i]);
    }
    cand.sort(function(a,b){return a[0]-b[0];});
    cand.slice(0,90).forEach(function(pair){
      var b=D.buildings[pair[1]],c=buildingCenters[pair[1]];
      tryAdd(c[0],c[1]+5,c[2],b[2].replace('大田原市',''),'address',dist,Infinity);
    });
  }
  // 番地ラベル：拡大時に建物上へ番地の数字だけを表示（Yahoo!マップ風）
  if(document.getElementById('lyBanchi').checked&&document.getElementById('lyBuildings').checked&&dist<(flatMode?1600:1100)){
    var bcand=[];
    for(var bi2=0;bi2<D.buildings.length;bi2++){
      var bc=buildingCenters[bi2];if(!bc)continue;
      var bd2=Math.hypot(bc[0]-target.x,bc[2]-target.z);
      if(bd2<dist*0.9)bcand.push([bd2,bi2]);
    }
    bcand.sort(function(a,b){return a[0]-b[0];});
    bcand.slice(0,220).forEach(function(pair){
      var bb=D.buildings[pair[1]],bc2=buildingCenters[pair[1]];
      var m=bb[2].match(/(\d+)(?:番地)?$/);if(!m)return;
      tryAdd(bc2[0],bc2[1]+4,bc2[2],m[1],'banchi',dist);
    });
  }
  if(typeof AIR!=='undefined'&&AIR&&document.getElementById('lyAir').checked){
    AIR.points.forEach(function(p){
      var xz=lonLatToXZ(p.lon,p.lat);
      var today=p.daily&&p.daily[0];
      tryAdd(xz[0],groundY(xz[0],xz[1])+84,xz[1],
        'PM2.5 '+p.name+(today?' 日平均'+today.avg:''),'air',dist*1.4);
    });
  }
  // 🚂 東野鉄道の駅名ラベル（モードONのときだけ）
  if(typeof toyaOn!=='undefined'&&toyaOn&&typeof TOYA_STATIONS!=='undefined'){
    TOYA_STATIONS.forEach(function(st){
      tryAdd(st.x,groundY(st.x,st.z)+lh*1.2,st.z,'🚂 '+st.name,'toya',dist*1.4,260);
    });
  }
  labelDiv.innerHTML=html;
}

// ---- UI ----
function bindLayer(id,group){document.getElementById(id).addEventListener('change',function(e){if(group)group.visible=e.target.checked;renderLabels();});}
document.getElementById('lyTerrain').addEventListener('change',function(e){
  if(terrainMesh)terrainMesh.visible=e.target.checked;});
bindLayer('lyBuildings',buildingGroup);bindLayer('lyRoads',roadGroup);bindLayer('lyRivers',riverGroup);bindLayer('lyBoundary',boundaryGroup);
['lyAddress','lyBanchi','lyRoadNames','lyRiverNames','lyDistricts'].forEach(function(id){document.getElementById(id).addEventListener('change',renderLabels);});
(function(){
  var panel=document.getElementById('panel'),handle=document.getElementById('panelResize'),
      toggle=document.getElementById('panelToggle');
  function syncHandle(){handle.style.left=(10+panel.offsetWidth)+'px';
    handle.style.display=panel.classList.contains('hidden')?'none':'block';
    toggle.textContent=panel.classList.contains('hidden')?'メニュー表示':'メニュー非表示';}
  function setWidth(w){w=Math.max(240,Math.min(Math.min(720,window.innerWidth*0.92),w));
    panel.style.width=w+'px';try{localStorage.setItem('chizuPanelWidth',String(Math.round(w)));}catch(e){}syncHandle();}
  try{var saved=parseFloat(localStorage.getItem('chizuPanelWidth'));if(saved>0)panel.style.width=Math.max(240,Math.min(720,saved))+'px';}catch(e){}
  toggle.addEventListener('click',function(){panel.classList.toggle('hidden');syncHandle();});
  document.getElementById('panelHide').addEventListener('click',function(){panel.classList.add('hidden');syncHandle();});
  var dragging=false;
  handle.addEventListener('pointerdown',function(e){dragging=true;handle.classList.add('dragging');
    handle.setPointerCapture(e.pointerId);e.preventDefault();});
  handle.addEventListener('pointermove',function(e){if(dragging)setWidth(e.clientX-10);});
  function endDrag(){dragging=false;handle.classList.remove('dragging');}
  handle.addEventListener('pointerup',endDrag);handle.addEventListener('pointercancel',endDrag);
  handle.addEventListener('dblclick',function(){setWidth(360);});
  window.addEventListener('resize',syncHandle);
  syncHandle();
})();
document.querySelectorAll('[data-view]').forEach(function(b){b.addEventListener('click',function(){views[b.dataset.view]();});});
document.getElementById('northBtn').addEventListener('click',function(){azimuth=0;applyCamera();});
document.getElementById('compass').addEventListener('click',function(){azimuth=0;applyCamera();});
document.getElementById('homeBtn').addEventListener('click',function(){
  if(typeof resetAllLayers==='function')resetAllLayers();
  azimuth=0.5;
  views.all();
});
document.getElementById('topBtn').addEventListener('click',function(){polar=0.1;applyCamera();});
var rebuildTimer=null;
document.getElementById('exaggeration').addEventListener('input',function(e){
  exaggeration=parseFloat(e.target.value);
  document.getElementById('exVal').textContent=exaggeration.toFixed(1)+'倍';
  clearTimeout(rebuildTimer);rebuildTimer=setTimeout(function(){buildAll();target.y=groundY(target.x,target.z);applyCamera();},180);
});
document.getElementById('buildingHeight').addEventListener('input',function(e){
  buildingScale=parseFloat(e.target.value);
  document.getElementById('bhVal').textContent=buildingScale.toFixed(1)+'倍';
  clearTimeout(rebuildTimer);rebuildTimer=setTimeout(function(){buildBuildings();applyCamera();},180);
});
// search
var searchIndex=[];
D.districts.forEach(function(d){searchIndex.push({name:d[2],sub:'地区',x:d[0],z:d[1],d:2600});});
D.buildings.forEach(function(b,i){var c=null;searchIndex.push({name:(b[3]?b[3]+' ':'')+b[2],sub:'建物・住所',bi:i,d:420});});
document.getElementById('search').addEventListener('input',function(e){
  var q=e.target.value.trim(),box=document.getElementById('searchResults');box.innerHTML='';
  if(q.length<1)return;
  var hits=searchIndex.filter(function(s){return s.name.indexOf(q)>=0;}).slice(0,30);
  hits.forEach(function(h){
    var btn=document.createElement('button');btn.type='button';btn.textContent=h.name+'（'+h.sub+'）';
    btn.addEventListener('click',function(){
      if(h.basho!==undefined){showBasho(h.basho,true);}
      else if(h.pi!==undefined){showPoi(h.pi,true);}
      else if(h.si!==undefined){showShelter(h.si,true);}
      else if(h.bi!==undefined){var c=buildingCenters[h.bi];flyTo(c[0],c[2],420,flatMode?0.08:0.85);showBuilding(h.bi);}
      else flyTo(h.x,h.z,h.d,flatMode?0.08:0.85);
    });
    box.appendChild(btn);
  });
  if(!hits.length)box.innerHTML='<div class="small">見つかりませんでした。</div>';
});
function updateScale(){
  var metersPerPx=2*dist*Math.tan(camera.fov*Math.PI/360)/Math.max(1,canvas.clientHeight);
  var target100=100*metersPerPx,steps=[10,20,50,100,200,500,1000,2000,5000,10000],best=steps[0];
  steps.forEach(function(s){if(Math.abs(s-target100)<Math.abs(best-target100))best=s;});
  document.getElementById('scaleLine').style.width=(best/metersPerPx)+'px';
  document.getElementById('scaleText').textContent=best>=1000?(best/1000)+'km':best+'m';
}
function updateStatus(){
  var lon=M.center[0]+target.x/M.kx,lat=M.center[1]-target.z/M.kz;
  document.getElementById('status').textContent='中心 '+lat.toFixed(5)+', '+lon.toFixed(5)+'／標高 約'+Math.round(elevAt(target.x,target.z))+'m／距離 約'+(dist>=1000?(dist/1000).toFixed(1)+'km':Math.round(dist)+'m');
}
function resize(){
  renderer.setSize(window.innerWidth,window.innerHeight,false);
  camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();
}
window.addEventListener('resize',function(){resize();applyCamera();});
function buildAll(){buildTerrain();buildRoads();buildBuildings();buildBoundary();if(typeof buildDisaster==='function')buildDisaster();}
resize();buildAll();views.all();
document.getElementById('loading').style.display='none';
var frame=0;
(function loop(){
  requestAnimationFrame(loop);
  if(typeof animateWeatherFx==='function')animateWeatherFx(Date.now());
  if(typeof animateToya==='function')animateToya(Date.now());
  renderer.render(scene,camera);
  if(window.__updatePinLabel)window.__updatePinLabel();
  if(window.__labelsDirty&&(frame++%2)===0){window.__labelsDirty=false;renderLabels();}
})();

// ---- disaster layers (Ver.20261209-02) ----
var DD=window.DISASTERDATA||null;
var disasterGroup=new THREE.Group(); scene.add(disasterGroup);
var overlayMeshes={}, shelterPoints=null, facilityPoints=null, volcanoGroup=null, routeLine=null;
var floodGrids={}, doshaGrid=null;
function decodeGrid(b64){
  var bin=atob(b64),arr=new Uint8Array(DD.meta.w*DD.meta.h),pos=0;
  for(var k=0;k<bin.length;k+=2){var cnt=bin.charCodeAt(k),val=bin.charCodeAt(k+1);arr.fill(val,pos,pos+cnt);pos+=cnt;}
  return arr;
}
if(DD){floodGrids.max=decodeGrid(DD.floodMax);floodGrids.plan=decodeGrid(DD.floodPlan);doshaGrid=decodeGrid(DD.dosha);}
function gridAt(grid,lon,lat){
  if(!grid)return 0;
  var bb=DD.meta.bbox;
  var i=Math.floor((lon-bb[0])/(bb[2]-bb[0])*DD.meta.w),j=Math.floor((bb[3]-lat)/(bb[3]-bb[1])*DD.meta.h);
  if(i<0||j<0||i>=DD.meta.w||j>=DD.meta.h)return 0;
  return grid[j*DD.meta.w+i];
}
var FLOOD_COLS=[[247,245,169],[255,216,192],[255,183,183],[255,145,145],[242,133,201],[220,122,220]];
function overlayTexture(kind,level){
  var w=DD.meta.w,h=DD.meta.h,cv=document.createElement('canvas');cv.width=w;cv.height=h;
  var ctx=cv.getContext('2d'),img=ctx.createImageData(w,h);
  var grid=kind==='dosha'?doshaGrid:floodGrids[kind];
  for(var idx=0;idx<grid.length;idx++){
    var v=grid[idx];if(!v)continue;
    var col=null,alpha=205;
    if(kind==='dosha'){
      if(v&2)col=[250,40,0];else if(v&8)col=[165,0,33];else if(v&32)col=[255,120,0];
      else if(v&1)col=[250,230,0];else if(v&4)col=[230,200,50];else if(v&16)col=[255,153,0];
      alpha=190;
    }else{
      if(level!==undefined&&v>level)continue;
      col=FLOOD_COLS[v-1];
    }
    if(!col)continue;
    var o=idx*4;img.data[o]=col[0];img.data[o+1]=col[1];img.data[o+2]=col[2];img.data[o+3]=alpha;
  }
  ctx.putImageData(img,0,0);
  // グリッドの行0＝北（キャンバス先頭行＝北）。平面の北端（v=1）がキャンバス先頭行を
  // サンプルするには flipY=true（Three.js既定）が必要。false だと南北が反転する。
  var tex=new THREE.CanvasTexture(cv);tex.flipY=true;return tex;
}
function buildOverlay(kind,level,yOff){
  var key=kind+(level!==undefined?'_sim':'');
  if(overlayMeshes[key]){disasterGroup.remove(overlayMeshes[key]);overlayMeshes[key].geometry.dispose();delete overlayMeshes[key];}
  if(!DD)return null;
  var SX=256,SZ=160;
  var geo=new THREE.PlaneGeometry(worldW,worldH,SX,SZ);geo.rotateX(-Math.PI/2);
  var pos=geo.attributes.position;
  for(var i=0;i<pos.count;i++){
    var x=pos.getX(i)+(cornerNW[0]+cornerSE[0])/2,z=pos.getZ(i)+(cornerNW[1]+cornerSE[1])/2;
    pos.setX(i,x);pos.setZ(i,z);pos.setY(i,groundY(x,z)+(yOff||4));
  }
  geo.computeVertexNormals();
  var mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:overlayTexture(kind,level),transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  mesh.renderOrder=2;
  overlayMeshes[key]=mesh;disasterGroup.add(mesh);
  return mesh;
}
function pinTexture(color,letter){
  var cv=document.createElement('canvas');cv.width=cv.height=64;
  var c=cv.getContext('2d');
  c.fillStyle=color;c.strokeStyle='#fff';c.lineWidth=4;
  // ピンの先端がスプライト中心に来る形。中心＝施設の正確な位置
  c.beginPath();c.arc(32,15,13,0,Math.PI*2);c.fill();c.stroke();
  c.beginPath();c.moveTo(23,24);c.lineTo(32,32);c.lineTo(41,24);c.closePath();c.fill();
  c.fillStyle='#fff';c.font='bold 16px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(letter,32,16);
  return new THREE.CanvasTexture(cv);
}
var shelterXZ=[];
function buildShelters(){
  if(shelterPoints){disasterGroup.remove(shelterPoints);}
  shelterXZ=[];
  if(!DD)return;
  var pos=[];
  DD.shelters.forEach(function(s){
    var p=lonLatToXZ(s.lon,s.lat);shelterXZ.push(p);
    pos.push(p[0],groundY(p[0],p[1])+2,p[1]);
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  shelterPoints=new THREE.Points(g,new THREE.PointsMaterial({size:flatMode?22:30,map:pinTexture('#15803d','避'),transparent:true,depthTest:false,sizeAttenuation:false}));
  shelterPoints.renderOrder=5;
  shelterPoints.visible=document.getElementById('lyShelters').checked;
  disasterGroup.add(shelterPoints);
}
var facilityList=[];
function buildFacilities(){
  if(facilityPoints){disasterGroup.remove(facilityPoints);}
  facilityList=[];
  var keys=['消防','警察','交番','駐在所','病院','医院','診療所','学校','公民館','市役所','支所'];
  D.buildings.forEach(function(b,i){
    if(!b[3])return;
    for(var k=0;k<keys.length;k++){
      if(b[3].indexOf(keys[k])>=0){facilityList.push({name:b[3],bi:i,kind:keys[k]});break;}
    }
  });
  var pos=[];
  facilityList.forEach(function(f){
    var c=buildingCenters[f.bi];if(c)pos.push(c[0],groundY(c[0],c[2])+2,c[2]);
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  facilityPoints=new THREE.Points(g,new THREE.PointsMaterial({size:flatMode?18:24,map:pinTexture('#1565c0','施'),transparent:true,depthTest:false,sizeAttenuation:false}));
  facilityPoints.renderOrder=5;
  facilityPoints.visible=document.getElementById('lyFacilities').checked;
  disasterGroup.add(facilityPoints);
}
function buildVolcano(){
  if(volcanoGroup)disasterGroup.remove(volcanoGroup);
  volcanoGroup=new THREE.Group();
  if(!DD||!DD.events.nasu)return;
  var nasu=DD.events.nasu,sp=lonLatToXZ(nasu.summit[0],nasu.summit[1]);
  nasu.rings.forEach(function(r,ri){
    var pts=[],radius=r[0]*1000;
    for(var a=0;a<=72;a++){
      var t=a/72*Math.PI*2,x=sp[0]+Math.cos(t)*radius,z=sp[1]+Math.sin(t)*radius;
      pts.push(new THREE.Vector3(x,groundY(x,z)+40,z));
    }
    var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({color:[0xb91c1c,0xea580c,0xf59e0b][ri]||0xf59e0b}));
    volcanoGroup.add(line);
  });
  volcanoGroup.visible=document.getElementById('lyVolcano').checked;
  disasterGroup.add(volcanoGroup);
}
function refreshOverlays(){
  var fm=document.getElementById('lyFloodMax').checked;
  var fp=document.getElementById('lyFloodPlan').checked;
  var ds=document.getElementById('lyDosha').checked;
  if(fm)buildOverlay('max',undefined,flatMode?0.25:4);else if(overlayMeshes.max)overlayMeshes.max.visible=false;
  if(fp)buildOverlay('plan',undefined,flatMode?0.30:5);else if(overlayMeshes.plan)overlayMeshes.plan.visible=false;
  if(ds)buildOverlay('dosha',undefined,flatMode?0.35:6);else if(overlayMeshes.dosha)overlayMeshes.dosha.visible=false;
  if(overlayMeshes.max)overlayMeshes.max.visible=fm;
  if(overlayMeshes.plan)overlayMeshes.plan.visible=fp;
  if(overlayMeshes.dosha)overlayMeshes.dosha.visible=ds;
  updateSimOverlay();
}
function buildDisaster(){
  if(!DD)return;
  refreshOverlays();buildShelters();buildFacilities();buildVolcano();if(typeof buildPoi==='function')buildPoi();if(typeof buildBasho==='function')buildBasho();
  if(routeLine){disasterGroup.remove(routeLine);routeLine=null;}
}
// ---- hazard info at point ----
var DOSHA_NAMES=[[2,'急傾斜地の崩壊 特別警戒区域'],[8,'土石流 特別警戒区域'],[32,'地すべり 特別警戒区域'],
                 [1,'急傾斜地の崩壊 警戒区域'],[4,'土石流 警戒区域'],[16,'地すべり 警戒区域']];
function hazardAt(lon,lat){
  if(!DD)return null;
  var fmax=gridAt(floodGrids.max,lon,lat),fplan=gridAt(floodGrids.plan,lon,lat),ds=gridAt(doshaGrid,lon,lat);
  var dosha=[];DOSHA_NAMES.forEach(function(d){if(ds&d[0])dosha.push(d[1]);});
  return {fmax:fmax,fplan:fplan,dosha:dosha};
}
function hazardHtml(lon,lat){
  var hz=hazardAt(lon,lat);if(!hz)return '';
  var cls=DD.meta.floodClasses;
  var html='<div><strong>災害リスク（目安）</strong></div>';
  html+='<div>洪水浸水想定（想定最大規模）：'+(hz.fmax?('浸水深 '+cls[hz.fmax-1]):'区域外')+'</div>';
  html+='<div>洪水浸水想定（計画規模）：'+(hz.fplan?('浸水深 '+cls[hz.fplan-1]):'区域外')+'</div>';
  html+='<div>土砂災害：'+(hz.dosha.length?hz.dosha.join('、'):'警戒区域外')+'</div>';
  var score=hz.fmax*2+(hz.dosha.length?3:0);
  var level=score===0?'想定区域外（ただし災害が起きない保証はありません）':(score<=3?'注意':(score<=7?'警戒':'高い警戒'));
  html+='<div>総合の目安：<strong>'+level+'</strong></div>';
  return html;
}
function nearestShelters(x,z,n){
  if(!DD)return [];
  var arr=DD.shelters.map(function(s,i){
    var p=shelterXZ[i]||lonLatToXZ(s.lon,s.lat);
    return {s:s,i:i,x:p[0],z:p[1],d:Math.hypot(p[0]-x,p[1]-z)};
  });
  arr.sort(function(a,b){return a.d-b.d;});
  return arr.slice(0,n||3);
}
var SHELTER_TYPES=[[1,'洪水'],[2,'崖崩れ・土石流・地滑り'],[4,'地震'],[8,'大規模な火事'],[16,'内水氾濫'],[32,'火山現象'],[64,'高潮'],[128,'津波']];
function shelterTypesText(s){
  var t=[];SHELTER_TYPES.forEach(function(d){if(s.types&d[0])t.push(d[1]);});
  return t.length?t.join('、'):'（緊急避難場所の指定なし）';
}
function fmtDist(d){return d>=1000?(d/1000).toFixed(2)+'km':Math.round(d)+'m';}
function nearestHtml(x,z){
  var speed=parseFloat(document.getElementById('moveSpeed').value)||80;
  if(typeof evacState!=='undefined'&&evacState&&evacState.results&&evacState.results.length&&
     Math.hypot(evacState.start.x-x,evacState.start.z-z)<1){
    var mode=COURSE_MODES[evacState.mode]||COURSE_MODES.walk;
    var html2='<div><strong>近い避難場所・避難所</strong>（道路距離・'+mode.icon+mode.label+'約'+mode.speedKmh+'km/h）</div>';
    evacState.results.forEach(function(n){
      html2+='<div><button type="button" class="shelterBtn" data-shelter="'+n.i+'">'+escapeHtml(n.s.name)+'</button> '+
        '道路 '+fmtDist(n.roadDist)+'／約'+Math.max(1,Math.round(n.roadDist/(mode.speedKmh*1000/60)))+'分'+
        (n.i===evacState.destIndex?'（ルート表示中）':'')+'</div>';
    });
    html2+='<div class="small">避難場所名を押すと、その場所への道路ルートに切り替えます。実際の経路・所要時間は道路状況で変わります。浸水・土砂災害の区域を避けて移動してください。</div>';
    return html2;
  }
  var near=nearestShelters(x,z,3);
  if(!near.length)return '';
  var html='<div><strong>近い避難場所・避難所</strong>（直線距離）</div>';
  near.forEach(function(n){
    html+='<div><button type="button" class="shelterBtn" data-shelter="'+n.i+'">'+escapeHtml(n.s.name)+'</button> '+
      fmtDist(n.d)+'／約'+Math.max(1,Math.round(n.d/speed))+'分</div>';
  });
  html+='<div class="small">実際の経路・所要時間は道路状況で変わります。浸水・土砂災害の区域を避けて移動してください。</div>';
  return html;
}
function drawRoute(x,z){
  if(typeof planEvacRoute==='function')planEvacRoute(x,z);
}
function bindShelterButtons(){
  document.querySelectorAll('[data-shelter]').forEach(function(b){
    b.addEventListener('click',function(){
      var i=parseInt(b.dataset.shelter,10);
      if(typeof evacState!=='undefined'&&evacState&&evacState.start&&typeof planEvacRoute==='function'){
        planEvacRoute(evacState.start.x,evacState.start.z,i);
        showShelter(i,false);
      }else showShelter(i,true);
    });
  });
}
function showShelter(i,fly){
  if(!DD||!DD.shelters[i])return;
  var s=DD.shelters[i],p=shelterXZ[i]||lonLatToXZ(s.lon,s.lat);
  if(fly)flyTo(p[0],p[1],Math.min(dist,1600),flatMode?0.08:0.85);
  document.getElementById('info').innerHTML=
    '<div><strong>'+escapeHtml(s.name)+'</strong></div>'+
    '<div class="addr">'+escapeHtml(s.addr)+'</div>'+
    '<div>区分：'+(s.emergency?'指定緊急避難場所':'')+(s.emergency&&s.shelter?'・':'')+(s.shelter?'指定避難所':'')+'</div>'+
    '<div>対応災害：'+escapeHtml(shelterTypesText(s))+'</div>'+
    '<div>標高：約'+Math.round(elevAt(p[0],p[1]))+'m</div>'+
    (s.note?'<div>備考：'+escapeHtml(s.note)+'</div>':'')+
    hazardHtml(s.lon,s.lat)+
    '<div class="small">開設状況・収容人数・設備は自治体の発表を確認してください。</div>';
  if(marker)scene.remove(marker);
  marker=new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.5,Math.min(40,dist*0.01)),16,12),new THREE.MeshBasicMaterial({color:0x15803d}));
  marker.position.set(p[0],groundY(p[0],p[1])+36,p[1]);scene.add(marker);
}
function showPoint(x,z){
  var lon=M.center[0]+x/M.kx,lat=M.center[1]-z/M.kz;
  drawRoute(x,z);
  document.getElementById('info').innerHTML=
    '<div><strong>選択した地点</strong></div>'+
    '<div>緯度経度：'+lat.toFixed(6)+', '+lon.toFixed(6)+'</div>'+
    '<div>標高：約'+Math.round(elevAt(x,z))+'m</div>'+
    hazardHtml(lon,lat)+nearestHtml(x,z);
  bindShelterButtons();
  if(marker)scene.remove(marker);
  marker=new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.5,Math.min(40,dist*0.01)),16,12),new THREE.MeshBasicMaterial({color:0xd97706}));
  marker.position.set(x,groundY(x,z)+20,z);scene.add(marker);
}
// ---- 2D / 3D toggle ----
function setMode(flat){
  flatMode=flat;
  if(document.getElementById('rainBar')&&!document.getElementById('rainBar').hidden){
    if(typeof rainVoxels!=='undefined'&&rainVoxels)rainVoxels.visible=!flat;
    if(typeof rainStreaks!=='undefined'&&rainStreaks)rainStreaks.visible=!flat;
    if(typeof rainGroup!=='undefined'&&rainGroup){rainGroup.visible=flat;rainGroup.position.y=flat?90:70;}
  }
  document.getElementById('mode3d').classList.toggle('active',!flat);
  document.getElementById('mode2d').classList.toggle('active',flat);
  document.body.classList.toggle('flat2d',flat);
  if(flat){azimuth=0;polar=0.02;scene.background=new THREE.Color(0xe9efe3);scene.fog=null;}
  else{if(polar<0.3)polar=0.85;scene.background=new THREE.Color(0xcfe4f3);scene.fog=new THREE.Fog(0xcfe4f3,25000,90000);}
  buildAll();target.y=groundY(target.x,target.z);applyCamera();
}
document.getElementById('mode3d').addEventListener('click',function(){setMode(false);});
document.getElementById('mode2d').addEventListener('click',function(){setMode(true);});
// ---- layer toggles ----
['lyFloodMax','lyFloodPlan','lyDosha'].forEach(function(id){
  document.getElementById(id).addEventListener('change',refreshOverlays);
});
document.getElementById('lyShelters').addEventListener('change',function(e){
  if(shelterPoints)shelterPoints.visible=e.target.checked;renderLabels();
});
document.getElementById('lyFacilities').addEventListener('change',function(e){
  if(facilityPoints)facilityPoints.visible=e.target.checked;renderLabels();
});
document.getElementById('lyVolcano').addEventListener('change',function(e){
  if(volcanoGroup)volcanoGroup.visible=e.target.checked;
});
// ---- simulation ----
var simTimer=null;
function updateSimOverlay(){
  if(!DD)return;
  var type=document.getElementById('simType').value;
  var level=parseInt(document.getElementById('simLevel').value,10);
  var scale=document.getElementById('simFloodScale').value;
  document.getElementById('simLevelVal').textContent=
    level===0?'表示なし':('浸水深 '+DD.meta.floodClasses[level-1]+' まで');
  var key=scale+'_sim';
  ['max_sim','plan_sim'].forEach(function(k){
    if(overlayMeshes[k]&&k!==key)overlayMeshes[k].visible=false;
  });
  if(type==='flood'&&level>0){
    var mesh=buildOverlay(scale,level,flatMode?0.40:9);
    if(mesh)mesh.visible=true;
  }else if(overlayMeshes[key]){
    overlayMeshes[key].visible=false;
  }
}
function scenarioHtml(){
  if(!DD)return;
  var sel=document.getElementById('simScenario');
  var sc=DD.scenarios[parseInt(sel.value,10)||0];
  if(!sc)return;
  function pair(a){return '全壊 '+a[0]+'棟／半壊 '+a[1]+'棟';}
  document.getElementById('scenarioInfo').innerHTML=
    '<strong>'+escapeHtml(sc.name)+'</strong>（'+escapeHtml(sc.type)+'）<br>'+
    '大田原市の建物被害想定（栃木県地震被害想定調査）<br>'+
    '合計：'+pair(sc.total)+'<br>揺れ：'+pair(sc.shake)+'<br>'+
    '液状化：'+pair(sc.liq)+'<br>急傾斜地崩壊：'+pair(sc.slope)+
    '<br>市全体の集計値です。地点ごとの被害を示すものではありません。';
}
function pastHtml(){
  if(!DD)return;
  var e=DD.events;
  document.getElementById('pastInfo').innerHTML=
    '<strong>'+escapeHtml(e.eq2011.title)+'</strong><br>'+e.eq2011.date+'／'+e.eq2011.mag+
    '<br>大田原市の最大震度：'+e.eq2011.intensity+'<br>'+escapeHtml(e.eq2011.note)+'<hr>'+
    '<strong>'+escapeHtml(e.ty2019.title)+'</strong><br>'+e.ty2019.date+
    '<br>'+escapeHtml(e.ty2019.note)+'<hr>'+
    '<strong>'+escapeHtml(e.nasu.title)+'</strong><br>'+escapeHtml(e.nasu.note);
}
function initSim(){
  if(!DD)return;
  var sel=document.getElementById('simScenario');
  DD.scenarios.forEach(function(sc,i){
    var o=document.createElement('option');o.value=i;o.textContent=sc.name;sel.appendChild(o);
  });
  sel.value='1';scenarioHtml();pastHtml();
  document.getElementById('dataDates').textContent=
    '避難場所・避難所データ：国土地理院データベース更新日 '+(DD.meta.shelterUpdated||'不明')+
    '（大田原市の一覧は令和8年4月時点）。洪水・土砂災害データ：ハザードマップポータル配信データを2026年12月9日に取得・加工。'+
    '大田原市の防災ハザードマップは令和6年3月作成で、その後追加指定された河川の浸水想定が順次公表されています。';
}
document.getElementById('simType').addEventListener('change',function(e){
  document.getElementById('simFlood').hidden=e.target.value!=='flood';
  document.getElementById('simQuake').hidden=e.target.value!=='quake';
  document.getElementById('simPast').hidden=e.target.value!=='past';
  updateSimOverlay();
});
document.getElementById('simFloodScale').addEventListener('change',updateSimOverlay);
document.getElementById('simLevel').addEventListener('input',updateSimOverlay);
document.getElementById('simScenario').addEventListener('change',scenarioHtml);
var simPlaying=false;
function simStep(){
  var slider=document.getElementById('simLevel');
  var level=parseInt(slider.value,10)||0;
  if(level>=6){clearInterval(simTimer);simPlaying=false;return;}
  level++;slider.value=level;updateSimOverlay();
  document.getElementById('simTime').textContent=
    '経過の目安：'+level+'段階目／6段階（浸水深 '+DD.meta.floodClasses[level-1]+' までの区域が浸水）';
  if(level>=6){clearInterval(simTimer);simPlaying=false;}
}
document.getElementById('simPlay').addEventListener('click',function(){
  var slider=document.getElementById('simLevel');
  if((parseInt(slider.value,10)||0)>=6)slider.value=0;
  clearInterval(simTimer);simPlaying=true;
  var speed=parseInt(document.getElementById('simSpeed').value,10)||900;
  simTimer=setInterval(simStep,speed);
});
document.getElementById('simPause').addEventListener('click',function(){
  clearInterval(simTimer);simPlaying=false;
  document.getElementById('simTime').textContent+='（一時停止中）';
});
document.getElementById('simSpeed').addEventListener('change',function(){
  if(simPlaying)document.getElementById('simPlay').click();
});
document.getElementById('simStop').addEventListener('click',function(){
  clearInterval(simTimer);simPlaying=false;
  document.getElementById('simTime').textContent='';
  document.getElementById('simLevel').value=0;updateSimOverlay();
});
// ---- online fetch (optional, internet required; only on button press) ----
function onlineMsg(html){document.getElementById('onlineInfo').innerHTML=html;}
function fetchJson(url){
  return fetch(url,{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status);
    return r.json();
  });
}
function fetchText(url){
  return fetch(url,{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status);
    return r.text();
  });
}
var INTENSITY={'1':'1','2':'2','3':'3','4':'4','5-':'5弱','5+':'5強','6-':'6弱','6+':'6強','7':'7'};
function fmtTime(s){return escapeHtml(String(s||'').replace('T',' ').slice(0,16));}
function sectionHtml(title,body){
  return '<div style="border-top:1px solid #ccc;padding:6px 0"><strong>'+title+'</strong><br>'+body+'</div>';
}
function failHtml(title,e){
  return sectionHtml(title,'取得できませんでした（オフライン、または配信側の障害）。現在の情報は表示していません。'+escapeHtml(String((e&&e.message)||e)));
}
// 地震速報（緊急地震速報の発表状況）＋地震情報（栃木県・大田原市の震度）
function getQuakeHtml(){
  var eew=fetchJson('https://api.wolfx.jp/jma_eew.json').then(function(d){
    var active=d&&!d.isFinal&&!d.isCancel;
    var h='<strong>緊急地震速報の発表状況</strong>（気象庁電文の非公式中継 Wolfx）<br>';
    if(active){
      h+='⚠ 発表中：第'+escapeHtml(String(d.Serial||''))+'報 '+escapeHtml(d.Title||'')+'<br>'+
        '発生 '+escapeHtml(d.OriginTime||'')+' '+escapeHtml(d.Hypocenter||'')+
        ' M'+escapeHtml(String(d.Magnitude||'-'))+' 最大予測震度'+escapeHtml(d.MaxIntensity||'-');
    }else{
      h+='現在発表中の緊急地震速報はありません。';
      if(d&&d.OriginTime)h+='<br>直近の最終報：'+escapeHtml(d.OriginTime)+' '+escapeHtml(d.Hypocenter||'')+
        ' M'+escapeHtml(String(d.Magnitude||'-'))+' 最大予測震度'+escapeHtml(d.MaxIntensity||'-');
    }
    h+='<br>※中継サービスのため遅延・欠損があり得ます。判断は公式発表で。';
    return h;
  }).catch(function(e){return '緊急地震速報の状況を取得できませんでした。'+escapeHtml(String(e.message||e));});
  var list=fetchJson('https://www.jma.go.jp/bosai/quake/data/list.json').then(function(list){
    var seen={},rows=[];
    list.forEach(function(q){
      if(seen[q.eid])return;seen[q.eid]=1;
      var tochigi='',otawara='';
      (q.int||[]).forEach(function(p){
        if(p.code==='09'){
          tochigi=' 栃木県最大震度'+(INTENSITY[p.maxi]||p.maxi);
          (p.city||[]).forEach(function(c){
            if(c.code==='0921000')otawara=' 大田原市震度'+(INTENSITY[c.maxi]||c.maxi);
          });
        }
      });
      rows.push(fmtTime(q.at)+' '+escapeHtml(q.anm||q.ttl||'震度速報')+(q.mag?' M'+escapeHtml(String(q.mag)):'')+
        ' 最大震度'+(INTENSITY[q.maxi]||q.maxi||'-')+tochigi+otawara);
    });
    return '<strong>最近の地震（気象庁）</strong><br>'+rows.slice(0,8).join('<br>');
  });
  return Promise.all([eew,list]).then(function(r){
    return sectionHtml('地震速報・地震情報',r[0]+'<hr>'+r[1]);
  });
}
// 台風情報
function typhoonPartText(p){
  if(!p||typeof p!=='object')return '';
  var bits=[];
  var vt=p.validtime&&(p.validtime.JST||p.validtime.UTC);
  if(vt)bits.push(fmtTime(vt));
  if(p.position){
    if(p.position.location)bits.push(escapeHtml(p.position.location));
    if(p.position.deg)bits.push('北緯'+escapeHtml(String(p.position.deg[0]))+'度 東経'+escapeHtml(String(p.position.deg[1]))+'度');
  }
  if(p.pressure)bits.push('中心気圧'+escapeHtml(String(p.pressure))+'hPa');
  var mw=p.maximumWind&&p.maximumWind.sustained&&p.maximumWind.sustained['m/s'];
  if(mw)bits.push('最大風速'+escapeHtml(String(mw))+'m/s');
  var gust=p.maximumWind&&p.maximumWind.gust&&p.maximumWind.gust['m/s'];
  if(gust)bits.push('最大瞬間風速'+escapeHtml(String(gust))+'m/s');
  if(p.course)bits.push(escapeHtml(typeof p.course==='string'?p.course:(p.course.jp||''))+'へ');
  var sp=p.speed&&p.speed['km/h']&&(p.speed['km/h'].jp||p.speed['km/h']);
  if(sp)bits.push('時速'+escapeHtml(String(sp))+'km');
  if(p.intensity&&p.intensity!=='-')bits.push(escapeHtml(p.intensity));
  if(p.scale&&p.scale!=='-')bits.push(escapeHtml(p.scale));
  return bits.filter(Boolean).join(' ');
}
function getTyphoonHtml(){
  return fetchJson('https://www.jma.go.jp/bosai/typhoon/data/targetTc.json').then(function(list){
    if(!list||!list.length){
      return sectionHtml('台風情報（気象庁）','現在、情報を発表中の台風・熱帯低気圧はありません。');
    }
    var jobs=list.map(function(tc){
      var code=tc.tropicalCyclone||tc.tcCode||tc.code;
      return fetchJson('https://www.jma.go.jp/bosai/typhoon/data/'+encodeURIComponent(code)+'/specifications.json')
        .then(function(spec){
          var title='',rows=[];
          (spec||[]).forEach(function(p){
            if(p.part==='title'){
              var nm=p.name&&(p.name.jp||p.name.en);
              title=(p.typhoonNumber?'台風'+escapeHtml(String(parseInt(p.typhoonNumber,10)||p.typhoonNumber))+'号 ':'')+
                escapeHtml(nm||code);
            }else{
              var t=typhoonPartText(p);
              if(t)rows.push(escapeHtml(p.part||'')+'：'+t);
            }
          });
          return '<strong>'+(title||escapeHtml(code))+'</strong><br>'+rows.join('<br>');
        }).catch(function(e){
          return escapeHtml(code)+' の詳細を取得できませんでした。'+escapeHtml(String(e.message||e));
        });
    });
    return Promise.all(jobs).then(function(r){
      return sectionHtml('台風情報（気象庁）',r.join('<hr>')+
        '<br>進路予報の図は気象庁「台風情報」で確認してください。栃木県への影響は警報・注意報と天気予報もあわせて確認してください。');
    });
  });
}
// 大雨・洪水の警報注意報（大田原市＋栃木県）＋土砂災害警戒情報
var WARNING_NAMES={'02':'暴風雪警報','03':'大雨警報','04':'洪水警報','05':'暴風警報','06':'大雪警報','07':'波浪警報','08':'高潮警報',
  '10':'大雨注意報','12':'大雪注意報','13':'風雪注意報','14':'雷注意報','15':'強風注意報','16':'波浪注意報','17':'融雪注意報',
  '18':'洪水注意報','19':'高潮注意報','20':'濃霧注意報','21':'乾燥注意報','22':'なだれ注意報','23':'低温注意報','24':'霜注意報',
  '25':'着氷注意報','26':'着雪注意報','32':'暴風雪特別警報','33':'大雨特別警報','35':'暴風特別警報','36':'大雪特別警報','37':'波浪特別警報','38':'高潮特別警報'};
function warningsOf(area){
  var out=[];
  ((area&&area.warnings)||[]).forEach(function(w){
    if(w.status&&w.status!=='解除'&&WARNING_NAMES[w.code])out.push(WARNING_NAMES[w.code]+'（'+w.status+'）');
  });
  return out;
}
function getWarningHtml(){
  var warn=fetchJson('https://www.jma.go.jp/bosai/warning/data/warning/090000.json').then(function(d){
    var otawara=[],pref=[];
    (d.areaTypes||[]).forEach(function(at){
      (at.areas||[]).forEach(function(area){
        var ws=warningsOf(area);
        if(area.code==='0921000')otawara=ws;
        ws.forEach(function(w){if(pref.indexOf(w)<0)pref.push(w);});
      });
    });
    var h='発表：'+fmtTime(d.reportDatetime)+' '+escapeHtml(d.publishingOffice||'')+'<br>';
    if(d.headlineText)h+=escapeHtml(d.headlineText)+'<br>';
    h+='<strong>大田原市</strong>：'+(otawara.length?otawara.map(escapeHtml).join('、'):'発表中の警報・注意報はありません')+'<br>';
    h+='<strong>栃木県内全体</strong>：'+(pref.length?pref.map(escapeHtml).join('、'):'発表中の警報・注意報はありません');
    return h;
  });
  var land=fetchJson('https://www.jma.go.jp/bosai/warning/data/landslide/090000.json').then(function(d){
    var s=JSON.stringify(d||{});
    if(!d||s==='{}'||s==='[]')return '土砂災害警戒情報：現在、栃木県への発表はありません。';
    return '土砂災害警戒情報：発表があります。気象庁防災情報・大田原市の発表を直ちに確認してください。';
  }).catch(function(){return '土砂災害警戒情報：取得できませんでした。';});
  return Promise.all([warn,land]).then(function(r){
    return sectionHtml('大雨・洪水の警報注意報（気象庁）',r[0]+'<br>'+r[1]);
  });
}
// 天気予報
function getForecastHtml(){
  return fetchJson('https://www.jma.go.jp/bosai/forecast/data/forecast/090000.json').then(function(d){
    var html='発表：'+fmtTime(d[0].reportDatetime)+' '+escapeHtml(d[0].publishingOffice||'')+'<br>';
    var ts=d[0].timeSeries[0];
    ts.areas.forEach(function(a){
      html+=escapeHtml(a.area.name)+'：'+escapeHtml((a.weathers||[]).join(' → '))+'<br>';
    });
    try{
      var pops=d[0].timeSeries[1];
      if(pops&&pops.areas&&pops.areas[0]&&pops.areas[0].pops){
        html+='降水確率（'+escapeHtml(pops.areas[0].area.name)+'）：'+
          pops.areas[0].pops.map(function(p){return escapeHtml(String(p))+'%';}).join(' / ')+'<br>';
      }
    }catch(e){}
    return sectionHtml('天気予報（気象庁・栃木県）',html);
  });
}
// アメダス観測値（大田原周辺）
var AMEDAS_STATIONS=[['41141','大田原'],['41091','黒磯'],['41011','那須高原'],['41181','塩谷'],['41247','那須烏山']];
function getAmedasHtml(){
  return fetchText('https://www.jma.go.jp/bosai/amedas/data/latest_time.txt').then(function(t){
    t=t.trim();
    var ts=t.slice(0,4)+t.slice(5,7)+t.slice(8,10)+t.slice(11,13)+t.slice(14,16)+t.slice(17,19);
    return fetchJson('https://www.jma.go.jp/bosai/amedas/data/map/'+ts+'.json').then(function(d){
      var dirs=['静穏','北北東','北東','東北東','東','東南東','南東','南南東','南','南南西','南西','西南西','西','西北西','北西','北北西','北'];
      var rows=AMEDAS_STATIONS.map(function(st){
        var v=d[st[0]];
        if(!v)return st[1]+'：データなし';
        function val(k,unit){return v[k]?escapeHtml(String(v[k][0]))+unit:'';}
        var bits=[val('temp','℃'),v.precipitation1h?'1時間降水量'+val('precipitation1h','mm'):'',
          v.precipitation24h?'24時間降水量'+val('precipitation24h','mm'):'',
          v.wind?'風'+(dirs[v.windDirection?v.windDirection[0]:0]||'')+val('wind','m/s'):'',
          val('humidity','%')?'湿度'+val('humidity','%'):''];
        return '<strong>'+st[1]+'</strong>：'+bits.filter(Boolean).join(' ');
      });
      return sectionHtml('アメダス観測値（気象庁）','観測時刻：'+fmtTime(t)+'<br>'+rows.join('<br>'));
    });
  });
}
// 雨雲レーダー（気象庁ナウキャスト、大田原中心のタイル画像）
// 雨雲が無い時刻はタイル画像が全面透明になるため、地理院タイル（淡色地図）を
// 下地に敷き、画像を解析して「雨雲はありません」を枠内に出す（空の枠に見せない）。
function nowcastFrameHtml(inner){
  return '<div style="border:1px solid #999;background:#eef4fb;padding:10px;max-width:256px;box-sizing:border-box">'+inner+'</div>';
}
function loadNowcast(){
  var box=document.getElementById('nowcastBox');
  if(!box)return Promise.resolve();
  box.innerHTML=nowcastFrameHtml('雨雲レーダーを取得しています…（気象庁ナウキャスト）');
  return fetchJson('https://www.jma.go.jp/bosai/jmatile/data/nowc/targetTimes_N1.json').then(function(list){
    if(!list||!list.length)throw new Error('時刻情報なし');
    var t=list[0],z=9,lat=36.87,lon=140.02;
    var fx=(lon+180)/360*Math.pow(2,z);
    var latRad=lat*Math.PI/180;
    var fy=(1-Math.log(Math.tan(latRad)+1/Math.cos(latRad))/Math.PI)/2*Math.pow(2,z);
    var x=Math.floor(fx),y=Math.floor(fy);
    var mx=((fx-x)*100).toFixed(1),my=((fy-y)*100).toFixed(1);
    var url='https://www.jma.go.jp/bosai/jmatile/data/nowc/'+t.basetime+'/none/'+t.validtime+'/surf/hrpns/'+z+'/'+x+'/'+y+'.png';
    var baseUrl='https://cyberjapandata.gsi.go.jp/xyz/pale/'+z+'/'+x+'/'+y+'.png';
    var bt=t.basetime; // basetime is UTC; convert to JST for display
    var bd=new Date(Date.UTC(+bt.slice(0,4),+bt.slice(4,6)-1,+bt.slice(6,8),+bt.slice(8,10),+bt.slice(10,12))+9*3600*1000);
    var label=bd.getUTCFullYear()+'-'+('0'+(bd.getUTCMonth()+1)).slice(-2)+'-'+('0'+bd.getUTCDate()).slice(-2)+' '+
      ('0'+bd.getUTCHours()).slice(-2)+':'+('0'+bd.getUTCMinutes()).slice(-2);
    box.innerHTML=
      '解析時刻：'+label+'（大田原市中心、約55km四方）<br>'+
      '<div style="position:relative;width:256px;max-width:100%;height:256px;background:#eef4fb;border:1px solid #999;overflow:hidden">'+
      '<img src="'+baseUrl+'" alt="大田原周辺の地図（地理院タイル・淡色地図）" style="position:absolute;inset:0;width:100%;height:100%">'+
      '<img id="nowcastImg" src="'+url+'" alt="雨雲レーダー" crossorigin="anonymous" style="position:absolute;inset:0;width:100%;height:100%">'+
      '<div style="position:absolute;left:'+mx+'%;top:'+my+'%;transform:translate(-50%,-50%);pointer-events:none;text-align:center">'+
      '<div style="width:9px;height:9px;margin:0 auto;border-radius:50%;background:#d00;border:2px solid #fff;box-shadow:0 0 3px #0008"></div>'+
      '<div style="font-size:11px;font-weight:bold;color:#900;text-shadow:0 0 3px #fff,0 0 3px #fff">大田原</div></div>'+
      '<div id="nowcastStatus" style="position:absolute;left:0;right:0;bottom:0;background:#ffffffd9;padding:4px 6px;font-size:12px">雨雲画像を読み込んでいます…</div>'+
      '</div>'+
      '<div style="max-width:256px">雨の強さ（mm/h）：'+
      '<span style="background:#7dd3fc;padding:0 4px">1 雨</span> '+
      '<span style="background:#2563eb;color:#fff;padding:0 4px">5</span> '+
      '<span style="background:#facc15;padding:0 4px">10 強雨</span> '+
      '<span style="background:#f97316;padding:0 4px">30</span> '+
      '<span style="background:#dc2626;color:#fff;padding:0 4px">50 豪雨</span> '+
      '<span style="background:#a21caf;color:#fff;padding:0 4px">80 猛雨</span></div>'+
      '出典：気象庁ナウキャスト／下地：地理院タイル（淡色地図）。動きと予報は気象庁「雨雲の動き」、立体表示は下の「雨雲・台風を3D表示」で確認してください。';
    var img=document.getElementById('nowcastImg');
    var status=document.getElementById('nowcastStatus');
    function analyze(){
      try{
        var cv=document.createElement('canvas');cv.width=img.naturalWidth||256;cv.height=img.naturalHeight||256;
        var ctx=cv.getContext('2d');ctx.drawImage(img,0,0);
        var d=ctx.getImageData(0,0,cv.width,cv.height).data;
        var maxLv=-1,count=0;
        for(var i=0;i<d.length;i+=16){
          var lv=rainLevelOf(d[i],d[i+1],d[i+2],d[i+3]);
          if(lv>=0){count++;if(lv>maxLv)maxLv=lv;}
        }
        var names=['弱い雨','雨','強雨','非常に激しい雨','豪雨','猛烈な雨'];
        status.textContent=count===0
          ? '現在、この範囲に雨雲はありません（解析時刻 '+label+'）。'
          : '雨雲を表示しています（この範囲で最も強い所：'+names[maxLv]+'、解析時刻 '+label+'）。';
      }catch(e){
        status.textContent='雨雲画像を表示しています（解析時刻 '+label+'）。色が付いた所が雨雲です。';
      }
    }
    if(img.complete&&img.naturalWidth)analyze();
    else{
      img.addEventListener('load',analyze);
      img.addEventListener('error',function(){
        status.textContent='雨雲画像を取得できませんでした。通信環境を確認して、もう一度「雨雲レーダー」を押してください。';
      });
    }
  }).catch(function(e){
    box.innerHTML=nowcastFrameHtml('雨雲レーダーを取得できませんでした（オフライン、または配信側の障害）。現在の雨雲は表示していません。インターネットに接続して、もう一度「雨雲レーダー」または「🔄 最新情報に更新」を押してください。'+escapeHtml(String((e&&e.message)||e)));
  });
}
// ---- 雨雲・台風 3D表示（気象庁ナウキャスト＋降水短時間予報＋台風予報） ----
var rainGroup=null,rainFrames=[],rainIdx=0,rainTimer=null,rainTexCache={};
var typhoonGroup=null,typhoonPts=[],typhoonIdx=0,typhoonTimer=null;
function jmaTime(s){ // "20261209015000" (UTC) -> Date
  return new Date(Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8),+s.slice(8,10),+s.slice(10,12)));
}
function jstLabel(d){
  var j=new Date(d.getTime()+9*3600*1000);
  return (j.getUTCMonth()+1)+'/'+j.getUTCDate()+' '+('0'+j.getUTCHours()).slice(-2)+':'+('0'+j.getUTCMinutes()).slice(-2);
}
function tileBoundsLonLat(z,x,y){
  var n=Math.pow(2,z);
  function latOf(yy){var t=Math.PI*(1-2*yy/n);return 180/Math.PI*Math.atan(0.5*(Math.exp(t)-Math.exp(-t)));}
  return [x/n*360-180,latOf(y+1),(x+1)/n*360-180,latOf(y)]; // w,s,e,n
}
function rainTiles(){
  var z=8,n=Math.pow(2,z),lon=M.center[0],lat=M.center[1];
  var cx=Math.floor((lon+180)/360*n);
  var cy=Math.floor((1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2*n);
  var tiles=[];
  for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++)tiles.push([z,cx+dx,cy+dy]);
  return tiles;
}
function buildRainGroup(){
  if(rainGroup)scene.remove(rainGroup);
  rainGroup=new THREE.Group();
  rainTiles().forEach(function(t){
    var b=tileBoundsLonLat(t[0],t[1],t[2]);
    var nw=lonLatToXZ(b[0],b[3]),se=lonLatToXZ(b[2],b[1]);
    var geo=new THREE.PlaneGeometry(se[0]-nw[0],se[1]-nw[1]);
    geo.rotateX(-Math.PI/2);
    var mat=new THREE.MeshBasicMaterial({transparent:true,opacity:0.75,depthWrite:false,side:THREE.DoubleSide});
    var mesh=new THREE.Mesh(geo,mat);
    mesh.position.set((nw[0]+se[0])/2,0,(nw[1]+se[1])/2);
    mesh.userData.tile=t;mesh.renderOrder=5;
    rainGroup.add(mesh);
  });
  rainGroup.position.y=flatMode?90:70;
  rainGroup.visible=false;
  scene.add(rainGroup);
}
function loadRainTexture(url){
  if(rainTexCache[url])return rainTexCache[url];
  var p=new Promise(function(resolve){
    var img=new Image();img.crossOrigin='anonymous';
    img.onload=function(){var tx=new THREE.Texture(img);tx.needsUpdate=true;resolve(tx);};
    img.onerror=function(){resolve(null);};
    img.src=url;
  });
  rainTexCache[url]=p;return p;
}
function showRainFrame(i){
  if(!rainFrames.length)return;
  rainIdx=Math.max(0,Math.min(rainFrames.length-1,i));
  var f=rainFrames[rainIdx];
  document.getElementById('rainSlider').value=rainIdx;
  document.getElementById('rainInfo').innerHTML=
    '<strong>'+escapeHtml(f.label)+'</strong>（'+escapeHtml(f.kind)+'）<br>出典：気象庁 '+
    escapeHtml(f.source)+'／取得 '+new Date().toLocaleString('ja-JP')+
    '<br>色の濃い所ほど強い雨です。3Dでは雲底約5.2km・雲頂約6.0〜10.8kmの立体雲（高さは誇張表示。横から見ると空に浮いて見えます。回転・傾斜・ズーム可）、平面（2D）では地図上に重なります。';
  if(!rainGroup)buildRainGroup();
  rainGroup.position.y=flatMode?90:70;
  rainGroup.visible=flatMode; // 3Dでは立体雲のみ（平面を重ねると横から見て平らに見えるため）
  buildRainVoxels(f);
  document.getElementById('rainBar').hidden=false;
  document.getElementById('rainLegend').hidden=false;
  var rb=document.getElementById('rainSliderBottom');rb.max=rainFrames.length-1;rb.value=rainIdx;
  document.getElementById('rainTimeLabel').textContent=f.label+' '+f.kind;
  rainGroup.children.forEach(function(mesh){
    var t=mesh.userData.tile;
    var url=f.url.replace('{z}',t[0]).replace('{x}',t[1]).replace('{y}',t[2]);
    loadRainTexture(url).then(function(tx){
      if(rainFrames[rainIdx]!==f)return;
      mesh.material.map=tx;mesh.material.visible=!!tx;mesh.material.needsUpdate=true;
    });
  });
}
// 雨雲ボクセル（立体雲）＋雨の筋
var rainVoxels=null,rainStreaks=null,rainImgCache={},rainDrops=[];
var lightningGroup=null,lightningSpots=[],lightningBolts=[],nextFlashAt=0;
// 霧のような雲マテリアル：輪郭（シルエット）ほど透明にし、細かな粒を多数重ねて柔らかく見せる。
// インスタンス描画のまま1パスなので性能への影響は小さい。
function makeCloudMaterial(opacity){
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{uOpacity:{value:opacity}},
    vertexShader:[
      'varying vec3 vNormal;varying vec3 vView;varying vec3 vColor;varying float vY;varying vec3 vPos;',
      'void main(){',
      '  vPos=position;',
      '  vColor=vec3(1.0);',
      '  #ifdef USE_INSTANCING_COLOR',
      '    vColor=instanceColor;',
      '  #endif',
      '  vec4 wp=modelMatrix*',
      '  #ifdef USE_INSTANCING',
      '    instanceMatrix*',
      '  #endif',
      '  vec4(position,1.0);',
      '  vec3 n=normal;',
      '  #ifdef USE_INSTANCING',
      '    n=mat3(instanceMatrix)*n;',
      '  #endif',
      '  vNormal=normalize(mat3(modelMatrix)*n);',
      '  vY=position.y*2.0;',
      '  vec4 mv=viewMatrix*wp;',
      '  vView=normalize(-mv.xyz);',
      '  gl_Position=projectionMatrix*mv;',
      '}'
    ].join('\n'),
    fragmentShader:[
      'uniform float uOpacity;',
      'varying vec3 vNormal;varying vec3 vView;varying vec3 vColor;varying float vY;varying vec3 vPos;',
      'void main(){',
      '  float ndv=abs(dot(normalize(vNormal),normalize(vView)));',
      '  float soft=pow(ndv,2.6);',              // 縁を強くぼかす＝霧のように輪郭を消す
      '  float shade=0.88+0.20*clamp(vY*0.5+0.5,0.0,1.0);', // 上ほど明るく（弱め）
      '  vec3 col=mix(vColor,vec3(1.0),0.35)*shade;',       // 白を多めに混ぜて柔らかく
      '  float grain=0.92+0.08*sin(vPos.x*46.0+vPos.y*31.0)*sin(vPos.z*39.0-vPos.y*23.0);', // 細かな濃淡
      '  float a=uOpacity*(0.03+0.97*soft)*grain;',
      '  if(a<0.01)discard;',
      '  gl_FragColor=vec4(col,a);',
      '}'
    ].join('\n')
  });
}

var RAIN_LEVELS=[ // h=雲頂の目安（m）。雲底は約5200m（従来の約2倍）で、地面から離して空に浮かせる（高さは誇張表示）
  {c:0x7dd3fc,h:6000},{c:0x2563eb,h:6800},{c:0xfacc15,h:7600},
  {c:0xf97316,h:8600},{c:0xdc2626,h:9700},{c:0xa21caf,h:10800}];
var CLOUD_BASE=5200;
window.__cloudBase=CLOUD_BASE;window.__rainLevels=RAIN_LEVELS;
function cloudRand(seed){var x=Math.sin(seed*127.1+311.7)*43758.5453;return x-Math.floor(x);} // 決定的な疑似乱数（細かな雲粒の配置用）
function rainLevelOf(r,g,b,a){
  if(a<40)return -1;
  var mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  if(mx-mn<25)return -1; // 白・灰色は雨ではない
  var h;
  if(mx===r)h=((g-b)/(mx-mn))%6;else if(mx===g)h=(b-r)/(mx-mn)+2;else h=(r-g)/(mx-mn)+4;
  h*=60;if(h<0)h+=360;
  if(h>=255&&h<345)return 5;          // 紫・マゼンタ 猛雨
  if(h<15||h>=345)return 4;           // 赤 豪雨
  if(h<45)return 3;                   // 橙
  if(h<75)return 2;                   // 黄 強雨
  if(h<170)return 2;                  // 緑（降水短時間予報の強雨帯）
  return (mx>200&&mn>120)?0:1;       // 水色=弱い雨 / 青=雨
}
function loadRainImage(url){
  if(rainImgCache[url])return rainImgCache[url];
  var p=new Promise(function(resolve){
    var img=new Image();img.crossOrigin='anonymous';
    img.onload=function(){resolve(img);};
    img.onerror=function(){resolve(null);};
    img.src=url;
  });
  rainImgCache[url]=p;return p;
}
function buildRainVoxels(frame){
  var tiles=rainTiles();
  var jobs=tiles.map(function(t){
    var url=frame.url.replace('{z}',t[0]).replace('{x}',t[1]).replace('{y}',t[2]);
    return loadRainImage(url).then(function(img){return {t:t,img:img};});
  });
  Promise.all(jobs).then(function(results){
    if(rainFrames[rainIdx]!==frame)return;
    if(rainVoxels){scene.remove(rainVoxels);rainVoxels.dispose&&rainVoxels.dispose();}
    if(rainStreaks){scene.remove(rainStreaks);rainStreaks.geometry.dispose();}
    var cells=[];rainDrops=[];
    var cv=document.createElement('canvas');cv.width=256;cv.height=256;
    var ctx=cv.getContext('2d',{willReadFrequently:true});
    results.forEach(function(res){
      if(!res.img)return;
      ctx.clearRect(0,0,256,256);ctx.drawImage(res.img,0,0);
      var data;
      try{data=ctx.getImageData(0,0,256,256).data;}catch(e){return;}
      var b=tileBoundsLonLat(res.t[0],res.t[1],res.t[2]);
      var nw=lonLatToXZ(b[0],b[3]),se=lonLatToXZ(b[2],b[1]);
      var step=3,cellW=(se[0]-nw[0])/(256/step),cellH=(se[1]-nw[1])/(256/step);
      for(var py=0;py<256;py+=step)for(var px=0;px<256;px+=step){
        var o=(py*256+px)*4;
        var lv=rainLevelOf(data[o],data[o+1],data[o+2],data[o+3]);
        if(lv<0)continue;
        var x=nw[0]+(px+step/2)/256*(se[0]-nw[0]);
        var z=nw[1]+(py+step/2)/256*(se[1]-nw[1]);
        cells.push({x:x,z:z,lv:lv,w:cellW*0.94,d:cellH*0.94});
        // 雨の筋：強い雨ほど密に。候補を集めて後で均等に間引く（上限6000本）
        var nd=[0,1,2,3,4,5][lv];
        if(lv===0&&((px*7+py*13)%3!==0))nd=0;
        for(var di=0;di<nd;di++){
          var dseed=(px*131+py*17+di*997+res.t[1]*31+res.t[2]*7);
          rainDrops.push({x:x+(cloudRand(dseed+1)-0.5)*cellW*0.9,
            z:z+(cloudRand(dseed+2)-0.5)*cellH*0.9,lv:lv,
            gy:Math.max(60,groundY(x,z)),
            phase:cloudRand(dseed+3),speed:0.75+lv*0.22+cloudRand(dseed+4)*0.35,
            len:420+lv*190+cloudRand(dseed+5)*260});
        }
      }
    });
    if(cells.length){
      // 立体雲：強さに応じた雲頂高さまで、球状の雲塊を積み重ねる。
      // 横から見たときに高さと厚みが分かるよう、下層は広く上層は狭くする。
      var puffs=[];
      cells.forEach(function(c,ci){
        var top=RAIN_LEVELS[c.lv].h;           // 雲頂の目安（6000〜10800m）
        var base=CLOUD_BASE;                   // 雲底（約5200m、地面から離す）
        var layers=2+c.lv;                     // 強い雨ほど層が多い
        for(var li=0;li<layers;li++){
          var t=layers===1?0:li/(layers-1);
          var y=base+(top-base)*t;
          var shrink=1-0.42*t;                 // 上ほど細く（積乱雲の形）
          var jitter=((ci*37+li*17)%13-6)*c.w*0.05;
          puffs.push({x:c.x+jitter,z:c.z+jitter*0.7,y:y,lv:c.lv,
            w:c.w*1.55*shrink,d:c.d*1.55*shrink,h:Math.max(620,(top-base)/Math.max(1,layers-1)*0.95)});
        }
      });
      // 霧のように細かく：大きな丸い雲塊を、小さな粒を多数重ねた形に分割する。
      // 粒の総数に上限を設け、雨域が広いときは分割数を下げて性能を守る。
      if(puffs.length>40000){ // 広範囲の雨でも総粒数を約4万に抑える
        var sampledP=[],strideP=puffs.length/40000;
        for(var spi=0;spi<40000;spi++)sampledP.push(puffs[Math.floor(spi*strideP)]);
        puffs=sampledP;
      }
      var sub=puffs.length<8000?4:(puffs.length<16000?2:1);
      if(sub>1){
        var fine=[];
        puffs.forEach(function(c,pi){
          for(var si=0;si<sub;si++){
            var seed=pi*17+si*131+c.lv*7;
            var sc=0.52+cloudRand(seed+1)*0.34;      // 粒の大きさにばらつき
            var yy=c.y+(cloudRand(seed+4)-0.5)*c.h*0.55;
            yy=Math.max(CLOUD_BASE,Math.min(RAIN_LEVELS[c.lv].h,yy)); // 雲底・雲頂の範囲内に収める
            fine.push({x:c.x+(cloudRand(seed+2)-0.5)*c.w*0.78,
              z:c.z+(cloudRand(seed+3)-0.5)*c.d*0.78,y:yy,lv:c.lv,
              w:c.w*sc,d:c.d*sc,h:c.h*(0.55+cloudRand(seed+5)*0.35)});
          }
        });
        puffs=fine;
      }
      window.__rainPuffCount=puffs.length;
      var geo=new THREE.SphereGeometry(0.5,8,6);
      var mat=makeCloudMaterial(sub>1?0.55:0.7);
      rainVoxels=new THREE.InstancedMesh(geo,mat,puffs.length);
      var m4=new THREE.Matrix4(),col=new THREE.Color();
      puffs.forEach(function(c,i){
        m4.makeScale(c.w,c.h,c.d);m4.setPosition(c.x,c.y,c.z);
        rainVoxels.setMatrixAt(i,m4);
        rainVoxels.setColorAt(i,col.setHex(RAIN_LEVELS[c.lv].c));
      });
      rainVoxels.instanceMatrix.needsUpdate=true;
      if(rainVoxels.instanceColor)rainVoxels.instanceColor.needsUpdate=true;
      rainVoxels.visible=!flatMode;
      scene.add(rainVoxels);
    }else rainVoxels=null;
    if(rainDrops.length>6000){ // 全域から均等に間引いて6000本まで
      var sampled=[],stride=rainDrops.length/6000;
      for(var si3=0;si3<6000;si3++)sampled.push(rainDrops[Math.floor(si3*stride)]);
      rainDrops=sampled;
    }
    window.__rainDropCount=rainDrops.length;
    if(rainDrops.length){
      var sgeo=new THREE.BufferGeometry();
      sgeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(rainDrops.length*6),3));
      var scol=new Float32Array(rainDrops.length*6),scc=new THREE.Color();
      rainDrops.forEach(function(d,i){ // グレーを基調に、強さの色をほんのり混ぜる（明るい地図上でも見えるよう）
        scc.setHex(RAIN_LEVELS[d.lv].c).lerp(new THREE.Color(0x808080),0.78);
        scol.set([scc.r,scc.g,scc.b,scc.r,scc.g,scc.b],i*6);
      });
      sgeo.setAttribute('color',new THREE.BufferAttribute(scol,3));
      rainStreaks=new THREE.LineSegments(sgeo,
        new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.72}));
      rainStreaks.frustumCulled=false;
      rainStreaks.visible=!flatMode;
      scene.add(rainStreaks);
    }else rainStreaks=null;
    var note=cells.length?('立体雲表示中（雲底約5.2km・雲頂は雨の強さで約6.0〜10.8kmの目安＝高さ誇張、雨が落ちるアニメーション付き。回転・傾斜・ズームで横からも見られます）。'):'この時刻、大田原周辺に雨雲はありません。';
    var info=document.getElementById('rainInfo');
    if(info&&info.innerHTML.indexOf('立体雲')<0&&info.innerHTML.indexOf('雨雲はありません')<0)
      info.innerHTML+='<br>'+note;
  });
}
function stopRainPlay(){
  if(rainTimer){clearInterval(rainTimer);rainTimer=null;}
  document.getElementById('rainPlay').textContent='▶ 再生';document.getElementById('rainPlayBottom').textContent='▶';
}
function loadRain3d(){
  var info=document.getElementById('rainInfo');
  info.textContent='雨雲データを取得しています…（気象庁）';
  var base='https://www.jma.go.jp/bosai/jmatile/data/';
  return Promise.all([
    fetchJson(base+'nowc/targetTimes_N1.json'),
    fetchJson(base+'nowc/targetTimes_N2.json'),
    fetchJson(base+'rasrf/targetTimes.json').catch(function(){return [];}),
    loadTyphoon3d().catch(function(e){return '台風データ取得失敗：'+(e.message||e);})
  ]).then(function(r){
    var frames=[],now=Date.now();
    var n1=r[0].slice().sort(function(a,b){return a.validtime<b.validtime?-1:1;}).slice(-13);
    n1.forEach(function(e){
      frames.push({t:jmaTime(e.validtime),kind:'実況（解析）',source:'ナウキャスト',
        url:base+'nowc/'+e.basetime+'/none/'+e.validtime+'/surf/hrpns/{z}/{x}/{y}.png'});
    });
    var n2=r[1].slice().sort(function(a,b){return a.validtime<b.validtime?-1:1;});
    n2.forEach(function(e){
      frames.push({t:jmaTime(e.validtime),kind:'予報',source:'ナウキャスト',
        url:base+'nowc/'+e.basetime+'/none/'+e.validtime+'/surf/hrpns/{z}/{x}/{y}.png'});
    });
    var ras=(r[2]||[]).filter(function(e){return e.elements&&e.elements.indexOf('rasrf')>=0;});
    if(ras.length){
      var latestBase=ras.map(function(e){return e.basetime;}).sort().pop();
      ras.filter(function(e){return e.basetime===latestBase;})
        .sort(function(a,b){return a.validtime<b.validtime?-1:1;})
        .forEach(function(e){
          var t=jmaTime(e.validtime);
          if(t.getTime()>now+70*60*1000){
            frames.push({t:t,kind:'予報（1時間ごと）',source:'降水短時間予報',
              url:base+'rasrf/'+e.basetime+'/none/'+e.validtime+'/surf/rasrf/{z}/{x}/{y}.png'});
          }
        });
    }
    frames.sort(function(a,b){return a.t-b.t;});
    frames.forEach(function(f){
      var diff=Math.round((f.t.getTime()-now)/60000);
      var rel=diff===0?'現在':(diff>0?'+'+diff+'分':diff+'分');
      f.label=jstLabel(f.t)+'（'+rel+'）';
    });
    rainFrames=frames;
    var slider=document.getElementById('rainSlider');
    slider.max=frames.length-1;slider.disabled=false;
    document.getElementById('rainPlay').disabled=false;
    document.getElementById('rainHide').disabled=false;
    var start=0,best=1e18;
    frames.forEach(function(f,i){var d=Math.abs(f.t.getTime()-now);if(d<best){best=d;start=i;}});
    showRainFrame(start);
    if(r[3])document.getElementById('typhoonInfo').textContent=r[3];
    return frames.length;
  }).catch(function(e){
    info.innerHTML='雨雲データを取得できませんでした（'+escapeHtml(String(e.message||e))+
      '）。インターネット接続を確認するか、気象庁「雨雲の動き」公式ページで確認してください。';
    throw e;
  });
}
document.getElementById('fetchRain3d').addEventListener('click',function(){loadRain3d().catch(function(){});loadQuakeMap().catch(function(){});loadWild();loadWindHail().catch(function(){});if(!thunderOn)loadThunder().catch(function(){});});
document.getElementById('rainSlider').addEventListener('input',function(){stopRainPlay();showRainFrame(+this.value);});
document.getElementById('rainPlay').addEventListener('click',function(){
  if(rainTimer){stopRainPlay();return;}
  this.textContent='⏸ 一時停止';document.getElementById('rainPlayBottom').textContent='⏸';
  rainTimer=setInterval(function(){
    showRainFrame(rainIdx>=rainFrames.length-1?0:rainIdx+1);
  },700);
});
function hideRainAll(){
  stopRainPlay();if(rainGroup)rainGroup.visible=false;
  if(rainVoxels)rainVoxels.visible=false;
  if(rainStreaks)rainStreaks.visible=false;
  document.getElementById('rainBar').hidden=true;
  document.getElementById('rainLegend').hidden=true;
}
document.getElementById('rainHide').addEventListener('click',function(){
  hideRainAll();
  document.getElementById('rainInfo').textContent='雨雲表示を消しました。再表示はスライダーか取得ボタンで。';
});
document.getElementById('rainSliderBottom').addEventListener('input',function(){stopRainPlay();showRainFrame(+this.value);});
document.getElementById('rainPlayBottom').addEventListener('click',function(){document.getElementById('rainPlay').click();});
document.getElementById('rainCloseBottom').addEventListener('click',function(){hideRainAll();});
// 台風3D表示：現在位置・予報円・進路
function typhoonRadiusKm(p){
  var c=p.probabilityCircle||p.forecastCircle||{};
  var r=(c.radius&&(c.radius.km||c.radius))||p.probabilityCircleRadius||p.radius;
  return (typeof r==='number'&&r>0)?r:null;
}
function circleLine(cx,cz,rMeters,color,opacity){
  var pts=[];
  for(var i=0;i<=64;i++){var a=i/64*Math.PI*2;pts.push(new THREE.Vector3(cx+Math.cos(a)*rMeters,0,cz+Math.sin(a)*rMeters));}
  var geo=new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.Line(geo,new THREE.LineBasicMaterial({color:color,transparent:true,opacity:opacity}));
}
function drawTyphoon(){
  if(typhoonGroup)scene.remove(typhoonGroup);
  typhoonGroup=new THREE.Group();
  if(!typhoonPts.length){scene.add(typhoonGroup);return;}
  var y=flatMode?120:5200;
  var pathPts=typhoonPts.map(function(p){return new THREE.Vector3(p.x,y,p.z);});
  var path=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pathPts),
    new THREE.LineBasicMaterial({color:0xd32f2f,transparent:true,opacity:0.9}));
  typhoonGroup.add(path);
  typhoonPts.forEach(function(p,i){
    if(p.radiusKm){
      var c=circleLine(p.x,p.z,p.radiusKm*1000,0xd32f2f,i===typhoonIdx?0.95:0.35);
      c.position.y=y;typhoonGroup.add(c);
    }
    var dot=new THREE.Mesh(new THREE.SphereGeometry(i===typhoonIdx?9000:4500,16,12),
      new THREE.MeshBasicMaterial({color:i===typhoonIdx?0xd32f2f:0xff8a65,transparent:true,opacity:0.9}));
    dot.position.set(p.x,y,p.z);typhoonGroup.add(dot);
  });
  // 台風の立体表現：選択中の中心に、渦巻き状の雲の柱（眼の周りを螺旋状に上昇）
  if(!flatMode){
    var cp=typhoonPts[typhoonIdx];
    var R=Math.max(18000,Math.min(120000,(cp.radiusKm||80)*1000*0.55));
    var spiral=new THREE.Group();
    var puffGeo=new THREE.SphereGeometry(0.5,10,7);
    var puffMat=makeCloudMaterial(0.5);
    var arms=3,per=56,subT=6; // 細かな粒を多数重ねて霧のように
    var inst=new THREE.InstancedMesh(puffGeo,puffMat,arms*per*subT);
    var m4=new THREE.Matrix4(),col=new THREE.Color();
    var cols=[0x7dd3fc,0x2563eb,0xfacc15,0xf97316,0xdc2626];
    var idx=0;
    for(var a=0;a<arms;a++)for(var i2=0;i2<per;i2++){
      var t2=i2/(per-1);
      var ang=a*(Math.PI*2/arms)+t2*Math.PI*3.2;
      var rr=R*(0.16+0.84*t2);
      var yy=5600+5200*(1-t2*0.55);      // 雲底約5.6km（従来の約2倍）、中心付近ほど雲が高い
      var sc=R*0.20*(0.7+0.6*t2);
      for(var si2=0;si2<subT;si2++){
        var seed2=(a*per+i2)*19+si2*149;
        var sc2=sc*(0.42+cloudRand(seed2+1)*0.30);
        m4.makeScale(sc2,sc2*0.55,sc2);
        m4.setPosition(cp.x+Math.cos(ang)*rr+(cloudRand(seed2+2)-0.5)*sc*0.85,
          Math.max(5600,yy+(cloudRand(seed2+4)-0.5)*sc*0.35),
          cp.z+Math.sin(ang)*rr+(cloudRand(seed2+3)-0.5)*sc*0.85);
        inst.setMatrixAt(idx,m4);
        inst.setColorAt(idx,col.setHex(cols[Math.min(4,Math.floor((1-t2)*5))]));
        idx++;
      }
    }
    inst.instanceMatrix.needsUpdate=true;
    if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
    spiral.add(inst);
    // 台風の眼（中心の柱）
    var eye=new THREE.Mesh(new THREE.CylinderGeometry(R*0.13,R*0.17,7600,24,1,true),
      new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.28,side:THREE.DoubleSide,depthWrite:false}));
    eye.position.set(cp.x,7600,cp.z);spiral.add(eye);
    // 予報円を立体的に（円柱の壁）
    if(cp.radiusKm){
      var wall=new THREE.Mesh(new THREE.CylinderGeometry(cp.radiusKm*1000,cp.radiusKm*1000,4400,64,1,true),
        new THREE.MeshBasicMaterial({color:0xd32f2f,transparent:true,opacity:0.10,side:THREE.DoubleSide,depthWrite:false}));
      wall.position.set(cp.x,5000,cp.z);spiral.add(wall);
    }
    typhoonGroup.add(spiral);
  }
  scene.add(typhoonGroup);
}
function showTyphoonPoint(i){
  if(!typhoonPts.length)return;
  typhoonIdx=Math.max(0,Math.min(typhoonPts.length-1,i));
  drawTyphoon();
  var p=typhoonPts[typhoonIdx];
  document.getElementById('typhoonInfo').innerHTML=
    '<strong>'+escapeHtml(p.title)+'</strong> '+escapeHtml(p.label)+
    '<br>出典：気象庁 台風情報／取得 '+new Date().toLocaleString('ja-JP')+
    '<br>赤い丸が中心、円が予報円（中心が入る確率70%の範囲）、線が進路です。「台風の位置へ移動」でその場所へ飛べます。';
}
function loadTyphoon3d(){
  return fetchJson('https://www.jma.go.jp/bosai/typhoon/data/targetTc.json').then(function(list){
    typhoonPts=[];
    document.getElementById('typhoonPlay').disabled=true;
    document.getElementById('typhoonFly').disabled=true;
    if(!list||!list.length){
      drawTyphoon();
      return '台風：現在、情報を発表中の台風・熱帯低気圧はありません（気象庁、取得 '+new Date().toLocaleString('ja-JP')+'）。';
    }
    var jobs=list.map(function(tc){
      var code=tc.tropicalCyclone||tc.tcCode||tc.code;
      return fetchJson('https://www.jma.go.jp/bosai/typhoon/data/'+encodeURIComponent(code)+'/specifications.json')
        .then(function(spec){
          var title=String(code);
          (spec||[]).forEach(function(p){
            if(p.part==='title'){
              var nm=p.name&&(p.name.jp||p.name.en);
              title=(p.typhoonNumber?'台風'+(parseInt(p.typhoonNumber,10)||p.typhoonNumber)+'号 ':'')+(nm||code);
            }
          });
          (spec||[]).forEach(function(p){
            if(p.part==='title'||!p.position||!p.position.deg)return;
            var xz=lonLatToXZ(p.position.deg[1],p.position.deg[0]);
            typhoonPts.push({title:title,x:xz[0],z:xz[1],lat:p.position.deg[0],lon:p.position.deg[1],
              radiusKm:typhoonRadiusKm(p),label:typhoonPartText(p)||p.part});
          });
        });
    });
    return Promise.all(jobs).then(function(){
      if(!typhoonPts.length)return '台風：位置データを取得できませんでした。気象庁「台風情報」公式ページで確認してください。';
      document.getElementById('typhoonPlay').disabled=false;
      document.getElementById('typhoonFly').disabled=false;
      showTyphoonPoint(0);
      return '';
    });
  });
}
document.getElementById('typhoonPlay').addEventListener('click',function(){
  if(typhoonTimer){clearInterval(typhoonTimer);typhoonTimer=null;this.textContent='🌀 台風の動きを再生';return;}
  this.textContent='⏸ 一時停止';
  var btn=this;
  typhoonTimer=setInterval(function(){
    if(typhoonIdx>=typhoonPts.length-1){clearInterval(typhoonTimer);typhoonTimer=null;btn.textContent='🌀 台風の動きを再生';return;}
    showTyphoonPoint(typhoonIdx+1);
  },1200);
});
document.getElementById('typhoonFly').addEventListener('click',function(){
  if(!typhoonPts.length)return;
  var p=typhoonPts[typhoonIdx];
  flyTo(p.x,p.z,Math.max(60000,(p.radiusKm||100)*2600),flatMode?0.08:0.7);
});
// ---- 地震 震度色分け表示（気象庁） ----
var QUAKE_COLORS={'1':'#93c5fd','2':'#3b82f6','3':'#22c55e','4':'#eab308','5-':'#f97316','5+':'#ea580c','6-':'#dc2626','6+':'#991b1b','7':'#a21caf'};
var quakeGroup=null,quakeList=[],quakeCurrent=null;
function quakeLegendHtml(){
  return Object.keys(QUAKE_COLORS).map(function(k){
    return '<span style="display:inline-block;width:12px;height:12px;background:'+QUAKE_COLORS[k]+';border:1px solid #90a4ae;margin:0 3px 0 8px"></span>震度'+(INTENSITY[k]||k);
  }).join('');
}
document.getElementById('quakeLegend').innerHTML=quakeLegendHtml();
function drawQuake(q,stations){
  if(quakeGroup)scene.remove(quakeGroup);
  quakeGroup=new THREE.Group();
  var y=flatMode?150:900;
  (stations||[]).forEach(function(st){
    var xz=lonLatToXZ(st.lon,st.lat);
    var r=2500+(['1','2','3','4','5-','5+','6-','6+','7'].indexOf(st.int))*1400;
    var dot=new THREE.Mesh(new THREE.CircleGeometry(r,24),
      new THREE.MeshBasicMaterial({color:new THREE.Color(QUAKE_COLORS[st.int]||'#888'),transparent:true,opacity:0.75,side:THREE.DoubleSide,depthWrite:false}));
    dot.rotation.x=-Math.PI/2;dot.position.set(xz[0],y,xz[1]);dot.renderOrder=6;
    quakeGroup.add(dot);
  });
  if(q&&q.lat!=null){
    var xz=lonLatToXZ(q.lon,q.lat);
    var col=QUAKE_COLORS[q.maxi]||'#d32f2f';
    [30000,70000,130000].forEach(function(r,i){
      var c=circleLine(xz[0],xz[1],r,new THREE.Color(col).getHex(),0.8-i*0.2);
      c.position.y=y;quakeGroup.add(c);
    });
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:pinTexture(col,'×'),depthTest:false}));
    sp.scale.set(60000,60000,1);sp.position.set(xz[0],y+4000,xz[1]);sp.renderOrder=9;
    quakeGroup.add(sp);
  }
  scene.add(quakeGroup);
}
function loadQuakeMap(){
  var info=document.getElementById('quakeMapInfo');
  info.textContent='地震情報を取得しています…（気象庁）';
  return fetchJson('https://www.jma.go.jp/bosai/quake/data/list.json').then(function(list){
    quakeList=(list||[]).filter(function(q){return q.cod;}).slice(0,15).map(function(q){
      var m=String(q.cod).match(/([+-][\d.]+)([+-][\d.]+)([+-][\d.]+)/);
      return {at:q.at,anm:q.anm,mag:q.mag,maxi:q.maxi,json:q.json,
        lat:m?parseFloat(m[1]):null,lon:m?parseFloat(m[2]):null,
        depth:m?Math.abs(parseFloat(m[3]))/1000:null};
    });
    var sel=document.getElementById('quakeSelect');sel.innerHTML='';
    quakeList.forEach(function(q,i){
      var o=document.createElement('option');o.value=i;
      o.textContent=fmtTime(q.at)+' '+q.anm+' M'+q.mag+' 最大震度'+(INTENSITY[q.maxi]||q.maxi);
      sel.appendChild(o);
    });
    document.getElementById('quakeFly').disabled=!quakeList.length;
    if(quakeList.length)return showQuake(0);
    info.textContent='地震情報がありませんでした。';
  }).catch(function(e){
    info.innerHTML='地震情報を取得できませんでした（'+escapeHtml(String(e.message||e))+'）。気象庁「地震情報」公式ページで確認してください。';
    throw e;
  });
}
function showQuake(i){
  var q=quakeList[i];if(!q)return Promise.resolve();
  quakeCurrent=q;
  document.getElementById('quakeSelect').value=i;
  drawQuake(q,[]);
  var info=document.getElementById('quakeMapInfo');
  info.innerHTML='<strong>'+fmtTime(q.at)+' '+escapeHtml(q.anm)+'</strong> M'+escapeHtml(String(q.mag))+
    ' 最大震度'+(INTENSITY[q.maxi]||q.maxi)+(q.depth!=null?' 深さ約'+q.depth+'km':'')+
    '<br>出典：気象庁 地震情報／取得 '+new Date().toLocaleString('ja-JP')+'<br>観測地点を読み込み中…';
  if(!q.json)return Promise.resolve();
  return fetchJson('https://www.jma.go.jp/bosai/quake/data/'+encodeURIComponent(q.json)).then(function(d){
    var stations=[];
    try{
      var prefs=d.Body.Intensity.Observation.Pref||[];
      prefs.forEach(function(pf){(pf.Area||[]).forEach(function(ar){(ar.City||[]).forEach(function(ct){
        (ct.IntensityStation||[]).forEach(function(st){
          if(st.latlon)stations.push({name:st.Name,int:st.Int,lat:st.latlon.lat,lon:st.latlon.lon});
        });
      });});});
    }catch(e){}
    drawQuake(q,stations);
    var tochigi=stations.filter(function(st){return st.lat>36.2&&st.lat<37.2&&st.lon>139.3&&st.lon<140.4;});
    info.innerHTML='<strong>'+fmtTime(q.at)+' '+escapeHtml(q.anm)+'</strong> M'+escapeHtml(String(q.mag))+
      ' 最大震度'+(INTENSITY[q.maxi]||q.maxi)+(q.depth!=null?' 深さ約'+q.depth+'km':'')+
      '<br>観測地点 '+stations.length+'か所を震度の色で表示（栃木県周辺 '+tochigi.length+'か所）。×印が震源、円は震源からの距離の目安です。'+
      '<br>出典：気象庁 地震情報／取得 '+new Date().toLocaleString('ja-JP');
  }).catch(function(){});
}
document.getElementById('fetchQuakeMap').addEventListener('click',function(){loadQuakeMap().catch(function(){});});
document.getElementById('quakeSelect').addEventListener('change',function(){showQuake(+this.value);});
document.getElementById('quakeFly').addEventListener('click',function(){
  if(!quakeCurrent||quakeCurrent.lat==null)return;
  var xz=lonLatToXZ(quakeCurrent.lon,quakeCurrent.lat);
  flyTo(xz[0],xz[1],260000,flatMode?0.08:0.75);
});
// ---- 熊・イノシシ・不審者・冠水（公式リンク＋手動登録＋過去目撃参考） ----
var WILD_PAST=[
  {type:'イノシシ',district:'実取',date:'2026年12月6日 午前5時30分頃',memo:'栃木ニコン西側で目撃',source:'大田原市公式X発表（ABEMA TIMES報道）'},
  {type:'イノシシ',district:'薄葉',date:'2026年11月12日 午後7時40分頃',memo:'路上、体長約1m',source:'大田原警察署（下野新聞 地域安全情報）'},
  {type:'熊',district:'須佐木',date:'2026年10月11日 午後5時20分頃',memo:'路上、体長約50cmの熊2頭',source:'大田原警察署（下野新聞 地域安全情報）'},
  {type:'イノシシ',district:'亀久',date:'2026年10月8日 午後9時4分頃',memo:'路上、体長約1m',source:'大田原警察署（下野新聞 地域安全情報）'}
];
var WILD_COLORS={'熊':'#795548','イノシシ':'#8d6e63','不審者':'#d32f2f','冠水':'#1565c0','その他':'#616161'};
var wildGroup=null,wildAddMode=false;
function wildPins(){
  try{return JSON.parse(localStorage.getItem('chizu_wild_pins')||'[]');}catch(e){return [];}
}
function saveWildPins(p){try{localStorage.setItem('chizu_wild_pins',JSON.stringify(p));}catch(e){}}
function districtXZ(name){
  for(var i=0;i<D.districts.length;i++)if(D.districts[i][2]===name)return [D.districts[i][0],D.districts[i][1]];
  return null;
}
function drawWild(){
  if(wildGroup)scene.remove(wildGroup);
  wildGroup=new THREE.Group();
  var items=[];
  var lyW=document.getElementById('lyWild');
  if(lyW&&!lyW.checked)items=null;
  if(items&&document.getElementById('wildPast').checked){
    WILD_PAST.forEach(function(w){
      var xz=districtXZ(w.district);if(!xz)return;
      items.push({type:w.type,x:xz[0],z:xz[1],label:w.type+' '+w.district+' '+w.date+'（過去・参考）'});
    });
  }
  if(items)wildPins().forEach(function(w){items.push({type:w.type,x:w.x,z:w.z,label:w.type+' '+(w.memo||'')+' '+w.date+'（手動登録）'});});
  (items||[]).forEach(function(it){
    var letter=it.type==='熊'?'熊':it.type==='イノシシ'?'猪':it.type==='不審者'?'!':it.type==='冠水'?'水':'・';
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:pinTexture(WILD_COLORS[it.type]||'#616161',letter),depthTest:false}));
    var s=Math.max(700,dist*0.045);
    sp.scale.set(s,s,1);
    sp.position.set(it.x,groundY(it.x,it.z)+s*0.28,it.z);
    sp.renderOrder=8;
    wildGroup.add(sp);
  });
  scene.add(wildGroup);
  var list=document.getElementById('wildList');
  var pins=wildPins();
  list.innerHTML=(document.getElementById('wildPast').checked?
    '<strong>過去の目撃（参考、地区の代表位置）</strong><br>'+WILD_PAST.map(function(w){
      return escapeHtml(w.date)+' '+escapeHtml(w.type)+' 大田原市'+escapeHtml(w.district)+' '+escapeHtml(w.memo)+'（出典：'+escapeHtml(w.source)+'）';
    }).join('<br>')+'<br>':'')+
    '<strong>手動登録ピン '+pins.length+'件</strong>'+(pins.length?'<br>'+pins.map(function(w,i){
      return escapeHtml(w.date)+' '+escapeHtml(w.type)+' '+escapeHtml(w.memo||'');
    }).join('<br>'):'');
}
document.getElementById('wildPast').addEventListener('change',drawWild);
document.getElementById('lyWild').addEventListener('change',drawWild);
document.getElementById('wildAddMode').addEventListener('click',function(){
  wildAddMode=!wildAddMode;window.__wildAddMode=wildAddMode;
  this.textContent=wildAddMode?'📍 地図をクリックして登録（もう一度押すと終了）':'📍 登録モード（地図をクリック）';
  this.classList.toggle('active',wildAddMode);
});
document.getElementById('wildClear').addEventListener('click',function(){saveWildPins([]);drawWild();});
function addWildPin(cx,cy){
  var pt=screenRayGround(cx,cy);if(!pt)return;
  var pins=wildPins();
  pins.push({type:document.getElementById('wildType').value,
    memo:document.getElementById('wildMemo').value,
    date:new Date().toLocaleString('ja-JP'),x:pt.x,z:pt.z});
  saveWildPins(pins);
  var lyW2=document.getElementById('lyWild');if(lyW2)lyW2.checked=true;
  drawWild();
  document.getElementById('wildInfo').textContent='ピンを登録しました（この端末に保存）。';
}
function loadWild(){
  var info=document.getElementById('wildInfo');
  info.textContent='熊・イノシシ・不審者情報を取得しています…';
  // 公式APIが無いため大田原市サイトへの接続可否を確認し、正直に案内する
  return fetch('https://www.city.ohtawara.tochigi.jp/',{cache:'no-store',mode:'cors'})
    .then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      info.innerHTML='大田原市公式サイトに接続できましたが、熊・イノシシ・不審者の地点データ形式（API）は公開されていないため自動取り込みはできません（取得試行 '+new Date().toLocaleString('ja-JP')+'）。下の公式リンク（ルリちゃん安全メール／とちぎポリス／市公式／下野新聞）で最新を確認し、必要なら手動登録してください。過去の目撃（参考）は地図に表示しています。';
    }).catch(function(e){
      info.innerHTML='自動取得できませんでした（公式の公開データ形式が無く、ブラウザからの直接取得も制限されています。取得試行 '+new Date().toLocaleString('ja-JP')+'）。下の公式リンクで最新を確認し、必要なら手動登録してください。過去の目撃（参考）は地図に表示しています。';
    }).then(function(){drawWild();});
}
document.getElementById('fetchWild').addEventListener('click',function(){loadWild();});
// ---- 雷ナウキャスト・強風・ひょう注意 ----
var thunderGroup=null,thunderOn=false;
function loadThunder(){
  var info=document.getElementById('thunderInfo');
  if(thunderOn){
    thunderOn=false;if(thunderGroup)thunderGroup.visible=false;
    info.textContent='雷ナウキャスト表示を消しました。';return Promise.resolve();
  }
  info.textContent='雷ナウキャストを取得しています…（気象庁）';
  var base='https://www.jma.go.jp/bosai/jmatile/data/';
  return fetchJson(base+'nowc/targetTimes_N3.json').then(function(list){
    var now=Date.now(),best=null,bd=1e18;
    (list||[]).forEach(function(e){
      var d=Math.abs(jmaTime(e.validtime).getTime()-now);
      if(d<bd){bd=d;best=e;}
    });
    if(!best)throw new Error('データなし');
    if(thunderGroup)scene.remove(thunderGroup);
    thunderGroup=new THREE.Group();
    rainTiles().forEach(function(t){
      var b=tileBoundsLonLat(t[0],t[1],t[2]);
      var nw=lonLatToXZ(b[0],b[3]),se=lonLatToXZ(b[2],b[1]);
      var geo=new THREE.PlaneGeometry(se[0]-nw[0],se[1]-nw[1]);geo.rotateX(-Math.PI/2);
      var mat=new THREE.MeshBasicMaterial({transparent:true,opacity:0.8,depthWrite:false,side:THREE.DoubleSide});
      var mesh=new THREE.Mesh(geo,mat);
      mesh.position.set((nw[0]+se[0])/2,flatMode?110:2900,(nw[1]+se[1])/2);
      mesh.renderOrder=7;thunderGroup.add(mesh);
      var url=base+'nowc/'+best.basetime+'/none/'+best.validtime+'/surf/thns/'+t[0]+'/'+t[1]+'/'+t[2]+'.png';
      loadRainTexture(url).then(function(tx){mat.map=tx;mat.visible=!!tx;mat.needsUpdate=true;});
      loadRainImage(url).then(function(img){if(img)collectLightningSpots(img,t);});
    });
    lightningSpots=[];scene.add(thunderGroup);thunderOn=true;
    info.innerHTML='<strong>雷ナウキャスト（雷活動度）</strong> 対象 '+jstLabel(jmaTime(best.validtime))+
      '（現在に最も近い時刻）<br>出典：気象庁 雷ナウキャスト／取得 '+new Date().toLocaleString('ja-JP')+
      '<br>色が付いた所で雷の活動が予想・解析されています。活動度が高い所では稲妻（落雷の表現）が光ります。落雷・ひょう・突風に注意してください。';
  }).catch(function(e){
    info.innerHTML='雷ナウキャストを取得できませんでした（'+escapeHtml(String(e.message||e))+'）。気象庁公式ページで確認してください。';
    throw e;
  });
}
document.getElementById('fetchThunder').addEventListener('click',function(){loadThunder().catch(function(){});});
function loadWindHail(){
  var info=document.getElementById('thunderInfo');
  info.textContent='雷・強風などの警報・注意報を取得しています…（気象庁）';
  return fetchJson('https://www.jma.go.jp/bosai/warning/data/warning/090000.json').then(function(d){
    var codes={'14':'雷注意報','15':'強風注意報','02':'暴風雪警報','05':'暴風警報','32':'暴風雪特別警報','33':'大雨特別警報','03':'大雨警報','04':'洪水警報','10':'大雨注意報','18':'洪水注意報'};
    var otawara=[],pref=[];
    (d.areaTypes||[]).forEach(function(at){(at.areas||[]).forEach(function(area){
      (area.warnings||[]).forEach(function(w){
        if(w.status&&w.status!=='解除'&&codes[w.code]){
          if(area.code==='0921000'&&otawara.indexOf(codes[w.code])<0)otawara.push(codes[w.code]);
          if(pref.indexOf(codes[w.code])<0)pref.push(codes[w.code]);
        }
      });
    });});
    info.innerHTML='<strong>雷・強風・大雨・洪水の警報・注意報</strong><br>大田原市：'+
      (otawara.length?escapeHtml(otawara.join('、')):'発表なし')+'<br>栃木県内：'+
      (pref.length?escapeHtml(pref.join('、')):'発表なし')+
      '<br>出典：気象庁 警報・注意報／取得 '+new Date().toLocaleString('ja-JP')+
      '<br>ひょう（降雹）の直接の公開データはありません。雷注意報・雷ナウキャストが出ているときは、ひょう・落雷・突風・竜巻にも注意し、気象庁公式情報で確認してください。道路の冠水は地点ごとの公開APIが無いため、川の防災情報・道路交通情報の公式リンクと手動登録（種類「冠水」）で対応してください。';
  }).catch(function(e){
    info.innerHTML='警報・注意報を取得できませんでした（'+escapeHtml(String(e.message||e))+'）。気象庁公式ページで確認してください。';
    throw e;
  });
}
document.getElementById('fetchWindHail').addEventListener('click',function(){loadWindHail().catch(function(){});});
drawWild();
function runOnline(jobs){
  var now=new Date().toLocaleString('ja-JP');
  onlineMsg('取得しています…（'+now+'）');
  var wrapped=jobs.map(function(j){
    return j.fn().catch(function(e){return failHtml(j.title,e);});
  });
  Promise.all(wrapped).then(function(parts){
    onlineMsg('<strong>最新情報</strong> 取得 '+new Date().toLocaleString('ja-JP')+
      '（出典：気象庁、緊急地震速報のみ非公式中継Wolfx）'+parts.join(''));
  });
}
document.getElementById('fetchAll').addEventListener('click',function(){
  loadRain3d().catch(function(){});loadQuakeMap().catch(function(){});loadWild();loadWindHail().catch(function(){});loadNowcast();if(!thunderOn)loadThunder().catch(function(){});
  runOnline([
    {title:'地震速報・地震情報',fn:getQuakeHtml},
    {title:'台風情報（気象庁）',fn:getTyphoonHtml},
    {title:'大雨・洪水の警報注意報（気象庁）',fn:getWarningHtml},
    {title:'天気予報（気象庁・栃木県）',fn:getForecastHtml},
    {title:'アメダス観測値（気象庁）',fn:getAmedasHtml}
  ]);
});
document.getElementById('fetchQuake').addEventListener('click',function(){
  runOnline([{title:'地震速報・地震情報',fn:getQuakeHtml}]);
});
document.getElementById('fetchTyphoon').addEventListener('click',function(){
  runOnline([{title:'台風情報（気象庁）',fn:getTyphoonHtml}]);
});
document.getElementById('fetchWarning').addEventListener('click',function(){
  runOnline([{title:'大雨・洪水の警報注意報（気象庁）',fn:getWarningHtml}]);
});
document.getElementById('fetchForecast').addEventListener('click',function(){
  runOnline([{title:'天気予報（気象庁・栃木県）',fn:getForecastHtml}]);
});
document.getElementById('fetchAmedas').addEventListener('click',function(){
  runOnline([{title:'アメダス観測値（気象庁）',fn:getAmedasHtml}]);
});
document.getElementById('fetchNowcast').addEventListener('click',function(){
  loadNowcast();
});
// ---- evacuation support / preparedness ----
document.getElementById('locateBtn').addEventListener('click',function(){
  var box=document.getElementById('evacInfo');
  if(!navigator.geolocation){box.textContent='この端末では現在地を取得できません。';return;}
  box.textContent='現在地を取得しています…';
  navigator.geolocation.getCurrentPosition(function(pos){
    var lon=pos.coords.longitude,lat=pos.coords.latitude;
    var p=lonLatToXZ(lon,lat);
    flyTo(p[0],p[1],1600,flatMode?0.08:0.85);showPoint(p[0],p[1]);
    box.innerHTML='現在地を表示しました。'+nearestHtml(p[0],p[1]);
    bindShelterButtons();
  },function(){
    box.textContent='現在地を取得できませんでした（許可・通信環境を確認してください）。地図をクリックして地点を指定できます。';
  },{timeout:10000});
});
document.getElementById('nearestBtn').addEventListener('click',function(){
  drawRoute(target.x,target.z);
  document.getElementById('evacInfo').innerHTML='地図中心から近い避難場所：'+nearestHtml(target.x,target.z);
  bindShelterButtons();
});
document.getElementById('moveSpeed').addEventListener('change',function(){
  document.getElementById('evacInfo').innerHTML='地図中心から近い避難場所：'+nearestHtml(target.x,target.z);
  bindShelterButtons();
});
document.getElementById('stockCalc').addEventListener('click',function(){
  var people=Math.max(1,parseInt(document.getElementById('stockPeople').value,10)||1);
  var days=parseInt(document.getElementById('stockDays').value,10)||7;
  document.getElementById('stockInfo').innerHTML=
    people+'人×'+days+'日分の目安：<br>'+
    '飲料水 約'+(people*days*3)+'L（1人1日3L）<br>'+
    '食料 約'+(people*days*3)+'食（1人1日3食）<br>'+
    '携帯トイレ 約'+(people*days*5)+'回分（1人1日5回）<br>'+
    'カセットボンベ・電池・常備薬・衛生用品も人数分を用意し、消費期限を定期的に確認してください。';
});
var CHECK_ITEMS=['飲料水','食料（レトルト・缶詰等）','携帯トイレ','懐中電灯・ランタン','モバイルバッテリー・電池',
  '常備薬・救急用品','現金（小銭含む）','身分証・保険証のコピー','携帯ラジオ','カセットコンロ・ボンベ',
  '防寒具・毛布','雨具・長靴','衛生用品（歯ブラシ・タオル等）','非常持ち出し袋','家族の連絡先メモ'];
function initChecklist(){
  var box=document.getElementById('checklist'),saved={};
  try{saved=JSON.parse(localStorage.getItem('otawaraChecklist')||'{}');}catch(e){}
  box.innerHTML=CHECK_ITEMS.map(function(item,i){
    return '<label><input type="checkbox" data-check="'+i+'"'+(saved[i]?' checked':'')+'> '+item+'</label>';
  }).join('');
  box.querySelectorAll('[data-check]').forEach(function(cb){
    cb.addEventListener('change',function(){
      saved[cb.dataset.check]=cb.checked;
      try{localStorage.setItem('otawaraChecklist',JSON.stringify(saved));}catch(e){}
    });
  });
}
function initMemo(){
  var saved={};
  try{saved=JSON.parse(localStorage.getItem('otawaraMemo')||'{}');}catch(e){}
  ['memoPlace','memoShelter','memoContact','memoNote'].forEach(function(id){
    if(saved[id])document.getElementById(id).value=saved[id];
  });
  document.getElementById('memoSave').addEventListener('click',function(){
    var obj={};
    ['memoPlace','memoShelter','memoContact','memoNote'].forEach(function(id){
      obj[id]=document.getElementById(id).value;
    });
    try{localStorage.setItem('otawaraMemo',JSON.stringify(obj));}catch(e){}
    document.getElementById('evacInfo').textContent='家族の避難メモをこの端末に保存しました。';
  });
}
// ---- guide / glossary ----
function initGuide(){
  document.getElementById('guideBox').innerHTML=
    '<strong>地震</strong>：揺れが収まったら火の始末、出口確保。余震に注意し、倒壊・土砂災害の危険がある場所から離れる。<br>'+
    '<strong>洪水・大雨</strong>：警戒レベル3で高齢者等は避難、4で全員避難。浸水区域では早めに高い場所・避難場所へ。車での移動は冠水に注意。<br>'+
    '<strong>土砂災害</strong>：警戒区域では大雨の前に避難。山鳴り・川の濁り・斜面のひび割れは前兆の可能性。<br>'+
    '<strong>台風</strong>：接近前に飛散物対策、ハザードマップと避難場所の確認。暴風中は外出しない。<br>'+
    '<strong>火山（那須岳）</strong>：噴火警戒レベルと立入規制に従う。<br>'+
    '<strong>大雪・熱中症</strong>：気象庁・環境省の発表を確認し、無理な外出・作業を避ける。<br><hr>'+
    '<strong>用語</strong><br>'+
    '指定緊急避難場所：命を守るため緊急的に避難する場所（災害種別ごとに指定）。<br>'+
    '指定避難所：危険がなくなるまで一時的に滞在する施設。<br>'+
    '想定最大規模：想定し得る最大規模の降雨による浸水想定。計画規模：河川整備の目標とする降雨規模。<br>'+
    '警戒区域／特別警戒区域：土砂災害のおそれがある区域／建物に損壊が生じ住民に著しい危害のおそれがある区域。<br>'+
    'キキクル：気象庁の危険度分布。大雨による土砂・浸水・洪水の危険度を地図表示する。';
}
// ---- display settings / export ----
document.getElementById('darkMode').addEventListener('change',function(e){
  document.body.classList.toggle('dark',e.target.checked);
});
document.getElementById('bigText').addEventListener('change',function(e){
  document.body.classList.toggle('bigtext',e.target.checked);
});
document.getElementById('contrastMode').addEventListener('change',function(e){
  document.body.classList.toggle('contrast',e.target.checked);
});
document.getElementById('fullBtn').addEventListener('click',function(){
  if(document.fullscreenElement)document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen();
});
function downloadText(name,text,type){
  var a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain;charset=utf-8'}));
  a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
}
document.getElementById('exportCsv').addEventListener('click',function(){
  if(!DD)return;
  var rows=[['施設・場所名','住所','区分','対応災害','緯度','経度','備考']];
  DD.shelters.forEach(function(s){
    rows.push([s.name,s.addr,(s.emergency?'指定緊急避難場所':'')+(s.shelter?' 指定避難所':''),shelterTypesText(s),s.lat,s.lon,s.note]);
  });
  downloadText('otawara-shelters.csv','\ufeff'+rows.map(function(r){
    return r.map(function(c){return '"'+String(c).replace(/"/g,'""')+'"';}).join(',');
  }).join('\n'),'text/csv;charset=utf-8');
});
document.getElementById('exportJson').addEventListener('click',function(){
  if(!DD)return;
  downloadText('otawara-disaster.json',JSON.stringify({
    meta:DD.meta,shelters:DD.shelters,scenarios:DD.scenarios,events:DD.events
  },null,2),'application/json');
});
document.getElementById('printBtn').addEventListener('click',function(){window.print();});
initSim();initChecklist();initMemo();initGuide();buildDisaster();


// ---- POI names & Basho monuments ----
var POI=window.POIDATA?window.POIDATA.pois:[];
var poiPoints=null;
function buildPoi(){
  if(!POI)POI=window.POIDATA?window.POIDATA.pois:[];
  if(poiPoints)disasterGroup.remove(poiPoints);
  var pos=[];
  POI.forEach(function(p){pos.push(p.x,groundY(p.x,p.z)+2,p.z);});
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  poiPoints=new THREE.Points(g,new THREE.PointsMaterial({size:flatMode?14:22,map:pinTexture('#7c3aed','店'),transparent:true,depthTest:false,sizeAttenuation:false}));
  poiPoints.renderOrder=5;
  poiPoints.visible=document.getElementById('lyFacilities').checked;
  disasterGroup.add(poiPoints);
}
function showPoi(i,fly){
  var p=POI[i];if(!p)return;
  if(fly)flyTo(p.x,p.z,Math.min(dist,900),flatMode?0.08:0.85);
  document.getElementById('info').innerHTML=
    '<div><strong>'+escapeHtml(p.name)+'</strong></div>'+
    '<div>種別：'+escapeHtml(p.kind)+'</div>'+
    '<div>標高：約'+Math.round(elevAt(p.x,p.z))+'m</div>'+
    '<div>緯度経度：'+p.lat.toFixed(6)+', '+p.lon.toFixed(6)+'</div>'+
    hazardHtml(p.lon,p.lat)+nearestHtml(p.x,p.z)+
    '<div class="small">名称・位置はOpenStreetMapの登録情報です。移転・閉店等で現況と異なる場合があります。</div>';
  bindShelterButtons();drawRoute(p.x,p.z);
}
// Basho monuments: 10 sites in Kurobane (city official list). Coordinates are
// from OSM / published addresses; some are approximate (approx flag).
var BASHO=[
 {name:'常念寺句碑',place:'常念寺（黒羽向町100）',lat:36.8685,lon:140.1145,approx:1,
  ku:'野を横に 馬牽むけよ ほととぎす',author:'松尾芭蕉',
  desc:'広々とした那須野の情景を詠み、ほととぎすの鋭い声のイメージが夏の野の風情を巧みに表現しています。'},
 {name:'修験光明寺跡句碑',place:'修験光明寺跡（余瀬65）',lat:36.868073,lon:140.102185,approx:0,
  ku:'夏山に 足駄を拝む 首途哉',author:'松尾芭蕉',
  desc:'光明寺の役の行者像の健脚にあやかって、これからの道中の無事を祈った句です。'},
 {name:'西教寺曽良句碑',place:'西教寺（余瀬435）',lat:36.8640,lon:140.1000,approx:1,
  ku:'かさねとは 八重撫子の 名成るべし',author:'河合曽良',
  desc:'黒羽入りする日、後を慕ってついてきた「かさね」という少女の純情な心を詠んでいます。'},
 {name:'玉藻稲荷神社句碑',place:'玉藻稲荷神社（蜂巣709）',lat:36.887058,lon:140.09668,approx:1,
  ku:'秣負う 人を枝折の 夏野哉',author:'松尾芭蕉',
  desc:'「秣を背負う農夫を道しるべとしてやって来ましたよ」というあいさつの句で、草深い那須の情景を詠んだ句です。'},
 {name:'明王寺句碑',place:'明王寺（黒羽向町）',lat:36.866458,lon:140.117283,approx:0,
  ku:'今日も又 朝日を拝む 石の上',author:'松尾芭蕉',
  desc:'余瀬で催された歌仙の中の句で、「石の上に立って今日も朝日を拝む行者の姿」を詠んだものです。'},
 {name:'芭蕉の道入口句碑',place:'芭蕉の道入口（前田）',lat:36.8662,lon:140.1228,approx:1,
  ku:'行く春や 鳥啼き魚の 目は泪',author:'松尾芭蕉',
  desc:'奥の細道の旅立ちに当たっての感慨で胸いっぱいの芭蕉は、離別の涙、惜別の情を込めて、この句を詠んだのです。'},
 {name:'浄法寺桃雪邸跡句碑',place:'浄法寺桃雪邸跡（前田）',lat:36.8675,lon:140.1227,approx:1,
  ku:'山も庭も 動き入るるや 夏座敷',author:'松尾芭蕉',
  desc:'ダイナミックなタッチで、黒羽の山河と浄法寺家の庭園の美しさを絵画的に表した句です。'},
 {name:'芭蕉の道の途中の句碑',place:'芭蕉の道・黒門跡（前田）',lat:36.8680,lon:140.1227,approx:1,
  ku:'田や麦や 中にも夏の ほととぎす',author:'松尾芭蕉',
  desc:'浄法寺家に滞在した四月七日に詠んだ句です。'},
 {name:'芭蕉の広場の句碑',place:'芭蕉の広場（前田）',lat:36.8685,lon:140.1226,approx:1,
  ku:'鶴鳴くや 其声に芭蕉 やれぬべし',author:'松尾芭蕉',
  desc:'浄法寺邸において鶴の絵をほめる「賛」として詠んだ句です。'},
 {name:'雲巌寺句碑',place:'雲巌寺（雲岩寺27）',lat:36.87693,lon:140.230606,approx:1,
  ku:'木啄も 庵は破らず 夏木立',author:'松尾芭蕉',
  desc:'芭蕉が尊敬する仏頂和尚の山居跡を訪ねたときの句です。'}
];
var bashoPoints=null,bashoXZ=[];
function buildBasho(){
  if(typeof BASHO==='undefined')return;
  if(bashoPoints)disasterGroup.remove(bashoPoints);
  bashoXZ=[];var pos=[];
  BASHO.forEach(function(b){
    var p=lonLatToXZ(b.lon,b.lat);bashoXZ.push(p);
    pos.push(p[0],groundY(p[0],p[1])+2,p[1]);
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  bashoPoints=new THREE.Points(g,new THREE.PointsMaterial({size:flatMode?24:32,map:pinTexture('#b45309','碑'),transparent:true,depthTest:false,sizeAttenuation:false}));
  bashoPoints.renderOrder=6;
  bashoPoints.visible=document.getElementById('lyBasho').checked;
  disasterGroup.add(bashoPoints);
}
function showBasho(i,fly){
  var b=BASHO[i];if(!b)return;
  var p=bashoXZ[i]||lonLatToXZ(b.lon,b.lat);
  if(fly)flyTo(p[0],p[1],Math.min(dist,1200),flatMode?0.08:0.85);
  document.getElementById('info').innerHTML=
    '<div><strong>'+escapeHtml(b.name)+'</strong></div>'+
    '<div class="ku">「'+escapeHtml(b.ku)+'」</div>'+
    '<div>作者：'+escapeHtml(b.author)+'</div>'+
    '<div>場所：'+escapeHtml(b.place)+(b.approx?'（位置は目安）':'')+'</div>'+
    '<div>'+escapeHtml(b.desc)+'</div>'+
    '<div class="small">出典：大田原市「松尾芭蕉の句碑」（黒羽地区10か所）。元禄2年（1689年）、芭蕉は黒羽に14日間滞在しました。</div>';
  if(marker)scene.remove(marker);
  marker=new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.5,Math.min(40,dist*0.01)),16,12),new THREE.MeshBasicMaterial({color:0xb45309}));
  marker.position.set(p[0],groundY(p[0],p[1])+42,p[1]);scene.add(marker);
}
document.getElementById('lyBasho').addEventListener('change',function(e){
  if(bashoPoints)bashoPoints.visible=e.target.checked;renderLabels();
});
document.getElementById('lyFacilities').addEventListener('change',function(e){
  if(poiPoints)poiPoints.visible=e.target.checked;
});
// search: shelters + POI + Basho
if(DD)DD.shelters.forEach(function(sh,i){searchIndex.push({name:sh.name+' '+sh.addr,sub:'避難場所・避難所',si:i,d:900});});
POI.forEach(function(p,i){searchIndex.push({name:p.name,sub:p.kind,pi:i,d:700});});
BASHO.forEach(function(b,i){searchIndex.push({name:b.name+' '+b.ku,sub:'芭蕉の句碑',basho:i,d:900});});
buildPoi();buildBasho();



// ---- tourism / Basho jump menus & distance measure (Ver.20261209-06) ----
function pointInCity(x,z){
  var b=D.boundary,c=false;
  for(var i=0,j=b.length-2;i<b.length;j=i,i+=2){
    var xi=b[i],zi=b[i+1],xj=b[j],zj=b[j+1];
    if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c;
  }
  return c;
}
(function initJumpMenus(){
  var kinds=['観光施設','博物館・資料館','テーマパーク','展望地','レジャー施設','キャンプ場','公園','神社・寺院'];
  var seen={},list=[];
  POI.forEach(function(p,i){
    if(kinds.indexOf(p.kind)<0)return;
    if(!pointInCity(p.x,p.z))return;
    var key=p.name+'|'+Math.round(p.x/80)+'|'+Math.round(p.z/80);
    if(seen[key])return; seen[key]=1;
    list.push({i:i,name:p.name,kind:p.kind});
  });
  list.sort(function(a,b){
    var ka=kinds.indexOf(a.kind),kb=kinds.indexOf(b.kind);
    return ka!==kb?ka-kb:a.name.localeCompare(b.name,'ja');
  });
  var sel=document.getElementById('tourSelect'),curKind='';
  list.forEach(function(t){
    if(t.kind!==curKind){
      curKind=t.kind;
      var g=document.createElement('optgroup');g.label=curKind;sel.appendChild(g);
    }
    var o=document.createElement('option');o.value=t.i;o.textContent=t.name;
    sel.lastChild.appendChild(o);
  });
  sel.addEventListener('change',function(){
    if(sel.value==='')return;
    var i=parseInt(sel.value,10),p=POI[i];
    flyTo(p.x,p.z,900,flatMode?0.08:0.85);showPoi(i,false);
  });
  var bsel=document.getElementById('bashoSelect');
  BASHO.forEach(function(b,i){
    var o=document.createElement('option');o.value=i;
    o.textContent=b.name+'（'+b.place+'）';bsel.appendChild(o);
  });
  bsel.addEventListener('change',function(){
    if(bsel.value==='')return;
    var i=parseInt(bsel.value,10),p=bashoXZ[i]||lonLatToXZ(BASHO[i].lon,BASHO[i].lat);
    flyTo(p[0],p[1],700,flatMode?0.08:0.85);showBasho(i,false);
  });
})();
var measurePts=[],measureGroup=null;
function fmtDist(m){return m>=1000?(m/1000).toFixed(2)+'km':m.toFixed(1)+'m';}
function drawMeasure(){
  if(measureGroup){scene.remove(measureGroup);measureGroup=null;}
  var info=document.getElementById('measureInfo');
  if(!measurePts.length){
    info.innerHTML=window.__measureMode?
      '計測中：地図をクリックして点を打ってください。2点で直線距離、3点以上で折れ線の合計距離を測れます。':
      '「距離計測を開始」を押してから地図をクリックすると点が打てます。点を増やすと折れ線になり、道路に沿って曲げて測れます。2点だけなら直線距離です。';
    return;
  }
  measureGroup=new THREE.Group();
  var pts=measurePts.map(function(p){return new THREE.Vector3(p[0],groundY(p[0],p[1])+6,p[1]);});
  var close=document.getElementById('measureClose').checked&&pts.length>2;
  if(pts.length>1){
    var linePts=close?pts.concat([pts[0]]):pts;
    var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts),
      new THREE.LineBasicMaterial({color:0xdc2626,depthTest:false}));
    line.renderOrder=9;measureGroup.add(line);
  }
  var r=Math.max(1.2,Math.min(30,dist*0.008));
  pts.forEach(function(v,i){
    var m=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),
      new THREE.MeshBasicMaterial({color:i===0?0x16a34a:0xdc2626,depthTest:false}));
    m.position.copy(v);m.renderOrder=9;measureGroup.add(m);
  });
  scene.add(measureGroup);
  var html='',total=0,n=measurePts.length,segs=close?n:n-1;
  for(var i=0;i<segs;i++){
    var a=measurePts[i],b=measurePts[(i+1)%n];
    var d=Math.hypot(b[0]-a[0],b[1]-a[1]);total+=d;
    html+='<div>'+(i+1)+'点目→'+(((i+1)%n)+1)+'点目：'+fmtDist(d)+'</div>';
  }
  html+='<div><strong>合計距離：'+fmtDist(total)+'</strong>（'+n+'点'+(close?'・周回':'')+'）</div>';
  if(n===1)html+='<div>もう1点クリックすると距離が出ます。</div>';
  html+='<div class="small">地図上の水平距離です。高低差は含みません。道路に沿わせる場合は曲がり角ごとに点を打ってください。</div>';
  info.innerHTML=html;
}
function addMeasurePoint(cx,cy){
  var pt=screenRayGround(cx,cy);if(!pt)return;
  measurePts.push([pt.x,pt.z]);drawMeasure();
}
document.getElementById('measureBtn').addEventListener('click',function(){
  window.__measureMode=!window.__measureMode;
  this.textContent=window.__measureMode?'距離計測を終了':'距離計測を開始';
  this.classList.toggle('active',!!window.__measureMode);
  drawMeasure();
});
document.getElementById('measureUndo').addEventListener('click',function(){measurePts.pop();drawMeasure();});
document.getElementById('measureClear').addEventListener('click',function(){measurePts=[];drawMeasure();});
document.getElementById('measureClose').addEventListener('change',drawMeasure);

// ---- PM2.5 / pollen ----
var AIR=window.AIRDATA||null;
var airPoints=null;
function pmLevel(v){
  if(v==null)return ['不明','#888'];
  if(v<12)return ['少ない','#16a34a'];
  if(v<35)return ['やや多い','#eab308'];
  if(v<55)return ['多い','#f97316'];
  return ['非常に多い','#dc2626'];
}
function airHtml(data){
  if(!data||!data.points||!data.points.length)return 'PM2.5データがありません。update_air.py で取得してください。';
  var html='<strong>PM2.5予測</strong>（'+escapeHtml(data.meta.source)+'）<br>'+
    '取得時点：'+escapeHtml(data.meta.fetchedAt)+'<br>';
  data.points.forEach(function(p){
    html+='<div><strong>'+escapeHtml(p.name)+'</strong>：';
    html+=p.daily.map(function(d){
      var lv=pmLevel(d.avg);
      return d.date.slice(5)+' 日平均'+d.avg+'／最大'+d.max+'μg/m³（<span style="color:'+lv[1]+';font-weight:700">'+lv[0]+'</span>）';
    }).join('、');
    html+='</div>';
  });
  html+='<div>'+escapeHtml(data.meta.note)+'</div>'+
    '<div>市内5地点はモデル格子が粗いため同じ値になる場合があります。実測は環境省そらまめくんを確認してください。</div>';
  if(!data.meta.pollenAvailable){
    html+='<div><strong>花粉</strong>：このデータ源では日本向けの値が提供されていないため、数値は表示できません。季節の目安と公式リンクを参照してください。</div>';
  }
  return html;
}
function buildAir(){
  if(airPoints)disasterGroup.remove(airPoints);
  if(!AIR)return;
  var pos=[];
  AIR.points.forEach(function(p){
    var xz=lonLatToXZ(p.lon,p.lat);
    pos.push(xz[0],groundY(xz[0],xz[1])+60,xz[1]);
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  airPoints=new THREE.Points(g,new THREE.PointsMaterial({size:flatMode?22:30,map:pinTexture('#0891b2','空'),transparent:true,depthTest:false,sizeAttenuation:false}));
  airPoints.renderOrder=6;
  airPoints.visible=document.getElementById('lyAir').checked;
  disasterGroup.add(airPoints);
}
document.getElementById('airInfo').innerHTML=airHtml(AIR);
document.getElementById('lyAir').addEventListener('change',function(e){
  if(airPoints)airPoints.visible=e.target.checked;
});
document.getElementById('fetchAir').addEventListener('click',function(){
  var box=document.getElementById('airInfo');
  box.textContent='Open-Meteoから取得しています…';
  var pts=AIR?AIR.points:[{name:'大田原市街地',lat:36.871,lon:140.015}];
  Promise.all(pts.map(function(p){
    var url='https://air-quality-api.open-meteo.com/v1/air-quality?latitude='+p.lat+
      '&longitude='+p.lon+'&hourly=pm2_5&forecast_days=3&timezone=Asia%2FTokyo';
    return fetchJson(url).then(function(d){
      var days={};
      d.hourly.time.forEach(function(t,i){
        var v=d.hourly.pm2_5[i];if(v==null)return;
        (days[t.slice(0,10)]=days[t.slice(0,10)]||[]).push(v);
      });
      return {name:p.name,lat:p.lat,lon:p.lon,daily:Object.keys(days).sort().map(function(day){
        var vs=days[day];
        return {date:day,max:Math.max.apply(null,vs),avg:Math.round(vs.reduce(function(a,b){return a+b;},0)/vs.length*10)/10};
      })};
    });
  })).then(function(points){
    AIR={meta:{fetchedAt:new Date().toLocaleString('ja-JP'),
      source:'Open-Meteo Air Quality API（CAMS大気質モデル予測）',
      pollenAvailable:false,
      note:'PM2.5はモデル予測値で、実測値ではありません。環境基準は日平均35μg/m³以下です。'},
      points:points};
    box.innerHTML=airHtml(AIR);buildAir();
  }).catch(function(e){
    box.innerHTML='取得できませんでした（オフライン等）。同梱データの取得時点の値を表示します。<br>'+airHtml(window.AIRDATA);
  });
});
buildAir();


// URL hash presets: #view=city|all|kurobane|yuzukami|east &mode=2d &flood=max|plan &dosha=1 &sim=6
(function(){
  if(!location.hash)return;
  var q={};
  location.hash.slice(1).split('&').forEach(function(kv){
    var p=kv.split('=');if(p[0])q[p[0]]=decodeURIComponent(p[1]||'1');
  });
  if(q.mode==='2d')setMode(true);
  if(q.view&&views[q.view])views[q.view]();
  if(q.flood==='max'){document.getElementById('lyFloodMax').checked=true;refreshOverlays();}
  if(q.flood==='plan'){document.getElementById('lyFloodPlan').checked=true;refreshOverlays();}
  if(q.dosha){document.getElementById('lyDosha').checked=true;refreshOverlays();}
  if(q.sim){document.getElementById('simLevel').value=q.sim;updateSimOverlay();}
  if(q.basho!==undefined&&q.basho!=='1')showBasho(parseInt(q.basho,10),true);
})();

// ---- 🏡 全部リセット（Ver.20261209-07） ----
// 視点リセットに加え、更新取得レイヤー（雨雲・台風・地震・雷）と
// シミュレーション・選択マーカー・距離計測を消して初期状態に戻す。
// 起動時・🏡時の既定表示：3D地図と地区の名前だけ。各表示はON/OFFで切り替え可能
var DEFAULT_DISPLAY_ON=['lyTerrain','lyBuildings','lyDistricts','lyRoads','lyRivers','lyBoundary'];
var DEFAULT_DISPLAY_OFF=['lyFloodMax','lyFloodPlan','lyDosha','lyShelters','lyFacilities',
  'lyBasho','lyVolcano','lyAddress','lyBanchi','lyRoadNames','lyRiverNames','lyAir',
  'wildPast','lyWild','ptPhoto','ptPale'];
function applyDefaultDisplay(){
  DEFAULT_DISPLAY_ON.forEach(function(id){var e=document.getElementById(id);if(e)e.checked=true;});
  DEFAULT_DISPLAY_OFF.forEach(function(id){var e=document.getElementById(id);if(e)e.checked=false;});
  if(terrainMesh)terrainMesh.visible=true;
  roadGroup.visible=true;riverGroup.visible=true;boundaryGroup.visible=true;
  if(typeof refreshOverlays==='function')refreshOverlays();
  if(typeof shelterPoints!=='undefined'&&shelterPoints)shelterPoints.visible=false;
  if(typeof facilityPoints!=='undefined'&&facilityPoints)facilityPoints.visible=false;
  if(typeof poiPoints!=='undefined'&&poiPoints)poiPoints.visible=false;
  if(typeof bashoPoints!=='undefined'&&bashoPoints)bashoPoints.visible=false;
  if(typeof volcanoGroup!=='undefined'&&volcanoGroup)volcanoGroup.visible=false;
  if(typeof drawWild==='function')drawWild();
  renderLabels();
}
function collapseAllMenu(){
  document.querySelectorAll('#panel details').forEach(function(d){d.open=false;});
}
function resetAllLayers(){
  if(typeof hideRainAll==='function')hideRainAll();
  if(typeof rainGroup!=='undefined'&&rainGroup)rainGroup.visible=false;
  if(typeof rainVoxels!=='undefined'&&rainVoxels)rainVoxels.visible=false;
  if(typeof rainStreaks!=='undefined'&&rainStreaks)rainStreaks.visible=false;
  if(typeof typhoonTimer!=='undefined'&&typhoonTimer){clearInterval(typhoonTimer);typhoonTimer=null;
    var tb=document.getElementById('typhoonPlay');if(tb)tb.textContent='🌀 台風の動きを再生';}
  if(typeof typhoonGroup!=='undefined'&&typhoonGroup)typhoonGroup.visible=false;
  if(typeof quakeGroup!=='undefined'&&quakeGroup)quakeGroup.visible=false;
  if(typeof thunderGroup!=='undefined'&&thunderGroup)thunderGroup.visible=false;
  if(typeof thunderOn!=='undefined')thunderOn=false;
  if(typeof lightningGroup!=='undefined'&&lightningGroup)lightningGroup.visible=false;
  if(typeof lightningSpots!=='undefined')lightningSpots=[];
  if(typeof simTimer!=='undefined'&&simTimer){clearInterval(simTimer);simTimer=null;}
  if(typeof simPlaying!=='undefined')simPlaying=false;
  var sl=document.getElementById('simLevel');if(sl){sl.value=0;}
  var st=document.getElementById('simTime');if(st)st.textContent='';
  if(typeof updateSimOverlay==='function')updateSimOverlay();
  if(typeof marker!=='undefined'&&marker){scene.remove(marker);marker=null;}
  if(typeof routeLine!=='undefined'&&routeLine){disasterGroup.remove(routeLine);routeLine=null;}
  if(typeof measurePts!=='undefined'){measurePts=[];if(typeof drawMeasure==='function')drawMeasure();}
  if(typeof clearCourse==='function')clearCourse();
  if(typeof clearEvacRoute==='function')clearEvacRoute();
  window.__measureMode=false;window.__wildAddMode=false;
  if(typeof wildAddMode!=='undefined')wildAddMode=false;
  var mb=document.getElementById('measureBtn');if(mb){mb.textContent='距離計測を開始';mb.classList.remove('active');}
  var wb=document.getElementById('wildAddMode');if(wb){wb.textContent='📍 登録モード（地図をクリック）';wb.classList.remove('active');}
  var info=document.getElementById('info');
  if(info)info.innerHTML='<div><strong>リセットしました</strong></div><div>雨雲・台風・地震・雷・シミュレーション表示を消し、初期位置に戻しました。</div>';
  if(window.__portedReset)window.__portedReset();
  if(typeof setToyaMode==='function')setToyaMode(false);
  if(flatMode&&typeof setMode==='function')setMode(false);
  applyDefaultDisplay();
  collapseAllMenu();
  renderLabels();
}

// ---- 雨が落ちるアニメーション＋落雷（稲光）表現 ----
// 雨粒：細い筋を雲底から地面へ繰り返し落とす（最大6000本、強い雨ほど密・速く・長く。毎フレーム位置更新のみで軽量）。
// 落雷：雷ナウキャストの活動度が高い所ほど頻繁に、ジグザグの稲妻＋発光を短時間表示（同時最大3本）。
function collectLightningSpots(img,t){
  var cv=document.createElement('canvas');cv.width=cv.height=256;
  var ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0);
  var data;try{data=ctx.getImageData(0,0,256,256).data;}catch(e){return;}
  var b=tileBoundsLonLat(t[0],t[1],t[2]);
  var nw=lonLatToXZ(b[0],b[3]),se=lonLatToXZ(b[2],b[1]);
  for(var py=0;py<256;py+=4)for(var px=0;px<256;px+=4){
    var o=(py*256+px)*4,r=data[o],g=data[o+1],bl=data[o+2],a=data[o+3];
    if(a<40)continue;
    var mx=Math.max(r,g,bl),mn=Math.min(r,g,bl);
    if(mx-mn<40)continue;
    var h;if(mx===r)h=((g-bl)/(mx-mn))%6;else if(mx===g)h=(bl-r)/(mx-mn)+2;else h=(r-g)/(mx-mn)+4;
    h*=60;if(h<0)h+=360;
    var lv=-1;
    if(h>=255&&h<345)lv=4;else if(h<15||h>=345)lv=3;else if(h<40)lv=2;else if(h<75)lv=1;
    if(lv<0)continue;
    if(lightningSpots.length<600&&((px*11+py*7)%5===0)){
      lightningSpots.push({x:nw[0]+(px+2)/256*(se[0]-nw[0]),
        z:nw[1]+(py+2)/256*(se[1]-nw[1]),lv:lv});
    }
  }
}
function spawnLightning(now){
  if(!lightningSpots.length||lightningBolts.length>=3)return;
  // 活動度が高い地点を選びやすくする
  var spot=null;
  for(var k=0;k<6;k++){
    var cand=lightningSpots[Math.floor(Math.random()*lightningSpots.length)];
    if(!spot||cand.lv>spot.lv)spot=cand;
    if(cand.lv>=4)break;
  }
  if(!lightningGroup){lightningGroup=new THREE.Group();scene.add(lightningGroup);}
  lightningGroup.visible=true;
  var gy=Math.max(60,groundY(spot.x,spot.z)),top=7800+spot.lv*350; // 雲底の引き上げに連動
  var pts=[],x=spot.x,z=spot.z,seg=9;
  for(var i=0;i<=seg;i++){
    var t=i/seg;
    pts.push(new THREE.Vector3(x,top-(top-gy)*t,z));
    x+=(Math.random()-0.5)*420;z+=(Math.random()-0.5)*420;
  }
  var bolt=new THREE.Group();
  var geo=new THREE.BufferGeometry().setFromPoints(pts);
  [0,90,-90].forEach(function(off){
    var line=new THREE.Line(geo,new THREE.LineBasicMaterial(
      {color:0xfff7ae,transparent:true,opacity:0.95}));
    line.position.x=off;bolt.add(line);
  });
  var glow=new THREE.Mesh(new THREE.CylinderGeometry(260,520,top-gy,12,1,true),
    new THREE.MeshBasicMaterial({color:0xfde047,transparent:true,opacity:0.16,
      side:THREE.DoubleSide,depthWrite:false}));
  glow.position.set(spot.x,(top+gy)/2,spot.z);bolt.add(glow);
  var disc=new THREE.Mesh(new THREE.CircleGeometry(900,24),
    new THREE.MeshBasicMaterial({color:0xfef08a,transparent:true,opacity:0.35,depthWrite:false}));
  disc.rotation.x=-Math.PI/2;disc.position.set(x,gy+30,z);bolt.add(disc);
  lightningGroup.add(bolt);
  lightningBolts.push({obj:bolt,until:now+140+Math.random()*160,lv:spot.lv});
}
function animateWeatherFx(now){
  if(typeof rainDrops==='undefined'||typeof lightningSpots==='undefined'||typeof lightningBolts==='undefined')return;
  if(rainStreaks&&rainStreaks.visible&&rainDrops.length){
    var pos=rainStreaks.geometry.attributes.position.array;
    for(var i=0;i<rainDrops.length;i++){
      var d=rainDrops[i],top=CLOUD_BASE-80,range=Math.max(200,top-d.gy);
      var fall=((now/1000)*d.speed+d.phase)%1;
      var y=top-range*fall,o=i*6;
      pos[o]=d.x+fall*230;pos[o+1]=y;pos[o+2]=d.z;
      pos[o+3]=d.x+fall*230+55;pos[o+4]=Math.max(d.gy,y-d.len);pos[o+5]=d.z;
    }
    rainStreaks.geometry.attributes.position.needsUpdate=true;
  }
  if(lightningSpots.length&&thunderOn&&!flatMode){
    if(now>=nextFlashAt){
      spawnLightning(now);
      var maxLv=0;for(var j=0;j<lightningSpots.length;j++)if(lightningSpots[j].lv>maxLv)maxLv=lightningSpots[j].lv;
      var base=[9000,6000,3800,2200,1100][maxLv]||4000;
      nextFlashAt=now+base*(0.4+Math.random());
    }
  }
  for(var b=lightningBolts.length-1;b>=0;b--){
    var bolt=lightningBolts[b];
    if(now>bolt.until){
      if(lightningGroup)lightningGroup.remove(bolt.obj);
      lightningBolts.splice(b,1);
    }else{
      // 二重に光る稲光のちらつき
      var flick=(Math.sin(now/28)>0)?1:0.25;
      bolt.obj.children.forEach(function(c){if(c.material)c.material.opacity=(c.geometry&&c.geometry.type==='CircleGeometry'?0.35:0.9)*flick;});
    }
  }
}
// ---- コース表示（サイクリング・ドライブ・観光・散歩）＋コース再生（Ver.20261210-12） ----
var courseGroup=null;
var COURSE_TYPES={bike:{label:'サイクリング',color:0x15803d,speed:15},
  drive:{label:'ドライブ',color:0x1565c0,speed:40},
  tour:{label:'観光巡り',color:0xb45309,speed:30},
  walk:{label:'散歩',color:0x7c3aed,speed:4}};
// 移動手段（速度は目安・一定速度で計算。自動車は市街地〜郊外の目安）
var COURSE_MODES={walk:{label:'徒歩',icon:'🚶',speedKmh:4,color:0x7c3aed},
  bike:{label:'自転車',icon:'🚲',speedKmh:15,color:0x15803d},
  car:{label:'自動車',icon:'🚗',speedKmh:35,color:0x1565c0}};
var COURSE_DEFAULT_MODE={bike:'bike',drive:'car',tour:'car',walk:'walk'};
var coursePlay={course:null,kind:null,titleHtml:'',labelHtml:'',path:[],total:0,stats:null,dist:0,playing:false,
  raf:null,lastTs:0,pin:null,pinParts:null,spotCums:[],lastProfileFrac:-1};
// 再生UIはコース用と避難ルート用の2組。kindで切り替える
function playEls(kind){
  var p=(kind||coursePlay.kind)==='evac'?'evac':'course';
  return {mode:document.getElementById(p+'Mode'),play:document.getElementById(p+'Play'),
    stop:document.getElementById(p+'Stop'),speed:document.getElementById(p+'PlaySpeed'),
    follow:document.getElementById(p+'Follow'),seek:document.getElementById(p+'Seek'),
    info:document.getElementById(p+'PlayInfo')};
}
function courseMode(){var el=playEls().mode;
  return COURSE_MODES[el&&el.value]?el.value:'walk';}
function fmtCourseDist(m){return m>=1000?(m/1000).toFixed(2)+'km':Math.round(m)+'m';}
function fmtCourseTime(sec){
  sec=Math.max(0,Math.round(sec));
  var h=Math.floor(sec/3600),mi=Math.floor(sec%3600/60),ss=sec%60;
  if(h>0)return h+'時間'+mi+'分';
  if(mi>0)return mi+'分'+(ss?ss+'秒':'');
  return ss+'秒';
}
function stopCoursePlayback(resetDist){
  coursePlay.playing=false;coursePlay.lastTs=0;
  if(coursePlay.raf){cancelAnimationFrame(coursePlay.raf);coursePlay.raf=null;}
  if(resetDist)coursePlay.dist=0;
  updateCoursePlayUI();
}
function clearPlayback(){
  stopCoursePlayback(true);
  coursePlay.course=null;coursePlay.kind=null;coursePlay.titleHtml='';
  coursePlay.path=[];coursePlay.total=0;
  coursePlay.stats=null;coursePlay.pin=null;coursePlay.pinParts=null;
  coursePlay.spotCums=[];coursePlay.lastProfileFrac=-1;
  var lab=document.getElementById('pinLabel');if(lab)lab.hidden=true;
  window.__coursePlayState=null;
}
function clearCourse(keepSel){
  if(coursePlay.kind==='course')clearPlayback();
  if(courseGroup){scene.remove(courseGroup);courseGroup=null;}
  if(!keepSel){var sel=document.getElementById('courseSelect');if(sel)sel.value='';}
  var prof=document.getElementById('courseProfile');if(prof)prof.style.display='none';
  var info=document.getElementById('coursePlayInfo');
  if(info&&coursePlay.kind!=='course')info.textContent='コースを選ぶと、再生ボタンで目印のピンがルート上を移動します。移動距離と経過時間（残り距離・残り時間も）を表示します。';
  updateCoursePlayUI();
}
function courseStats(course){
  var total=0,gain=0,loss=0,mn=1e9,mx=-1e9,profile=[];
  course.lines.forEach(function(line){
    var prev=null,prevE=null;
    line.forEach(function(pt){
      var xz=lonLatToXZ(pt[0],pt[1]),e=elevAt(xz[0],xz[1]);
      if(prev){var d=Math.hypot(xz[0]-prev[0],xz[1]-prev[1]);total+=d;
        if(e>prevE)gain+=e-prevE;else loss+=prevE-e;}
      mn=Math.min(mn,e);mx=Math.max(mx,e);
      profile.push([total,e]);prev=xz;prevE=e;
    });
  });
  return {dist:total,gain:gain,loss:loss,mn:mn,mx:mx,profile:profile};
}
function drawCourseProfile(stats,frac){
  var cv=document.getElementById('courseProfile');if(!cv)return;
  cv.style.display='block';
  var ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
  ctx.clearRect(0,0,W,H);
  var pad=26,iw=W-pad-8,ih=H-34;
  var mn=stats.mn,mx=Math.max(stats.mx,mn+10);
  ctx.strokeStyle='#90a4ae';ctx.strokeRect(pad,6,iw,ih);
  ctx.beginPath();
  stats.profile.forEach(function(p,i){
    var x=pad+iw*(stats.dist?p[0]/stats.dist:0);
    var y=6+ih*(1-(p[1]-mn)/(mx-mn));
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  });
  ctx.strokeStyle='#1565c0';ctx.lineWidth=2;ctx.stroke();
  ctx.lineTo(pad+iw,6+ih);ctx.lineTo(pad,6+ih);ctx.closePath();
  ctx.fillStyle='rgba(21,101,192,.18)';ctx.fill();
  if(typeof frac==='number'&&frac>=0){
    var px=pad+iw*Math.max(0,Math.min(1,frac));
    ctx.beginPath();ctx.moveTo(px,6);ctx.lineTo(px,6+ih);
    ctx.strokeStyle='#dc2626';ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.arc(px,6+8,4,0,Math.PI*2);
    ctx.fillStyle='#dc2626';ctx.fill();
  }
  ctx.fillStyle='#334155';ctx.font='10px sans-serif';
  ctx.fillText(Math.round(mx)+'m',2,14);
  ctx.fillText(Math.round(mn)+'m',2,6+ih);
  ctx.fillText('0km',pad,H-8);
  var t=(stats.dist/1000).toFixed(1)+'km';
  ctx.fillText(t,W-8-ctx.measureText(t).width,H-8);
  ctx.fillText('標高プロファイル',pad+4,16);
}
// ルートを累積距離付きの点列にする（複数ラインは順につなぐ）
function buildCoursePath(course){
  var path=[],cum=0,prev=null;
  course.lines.forEach(function(line){
    line.forEach(function(pt){
      var xz=lonLatToXZ(pt[0],pt[1]);
      if(prev)cum+=Math.hypot(xz[0]-prev[0],xz[1]-prev[1]);
      path.push({x:xz[0],z:xz[1],cum:cum});
      prev=xz;
    });
  });
  return {path:path,total:cum};
}
function coursePosAt(d){
  var path=coursePlay.path;
  if(!path.length)return null;
  d=Math.max(0,Math.min(coursePlay.total,d));
  var lo=0,hi=path.length-1;
  while(lo<hi){var mid=(lo+hi)>>1;if(path[mid].cum<d)lo=mid+1;else hi=mid;}
  var b=path[lo],a=path[Math.max(0,lo-1)];
  var seg=b.cum-a.cum,t=seg>0?(d-a.cum)/seg:0;
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
}
function makeCoursePin(modeKey){
  var mode=COURSE_MODES[modeKey];
  var g=new THREE.Group();
  var ring=new THREE.Mesh(new THREE.RingGeometry(70,110,28),
    new THREE.MeshBasicMaterial({color:mode.color,transparent:true,opacity:0.85,
      side:THREE.DoubleSide,depthTest:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=22;ring.renderOrder=12;g.add(ring);
  var cone=new THREE.Mesh(new THREE.ConeGeometry(95,300,20),
    new THREE.MeshBasicMaterial({color:mode.color,depthTest:false}));
  cone.rotation.x=Math.PI;cone.position.y=230;cone.renderOrder=12;g.add(cone);
  var head=new THREE.Mesh(new THREE.SphereGeometry(105,18,14),
    new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));
  head.position.y=430;head.renderOrder=13;g.add(head);
  var core=new THREE.Mesh(new THREE.SphereGeometry(58,14,10),
    new THREE.MeshBasicMaterial({color:mode.color,depthTest:false}));
  core.position.y=430;core.renderOrder=14;g.add(core);
  coursePlay.pinParts={ring:ring,cone:cone,core:core};
  return g;
}
function setCoursePinMode(){
  if(!coursePlay.pinParts)return;
  var c=COURSE_MODES[courseMode()].color;
  coursePlay.pinParts.ring.material.color.setHex(c);
  coursePlay.pinParts.cone.material.color.setHex(c);
  coursePlay.pinParts.core.material.color.setHex(c);
}
function updateCoursePin(follow){
  if(!coursePlay.pin||!coursePlay.path.length)return;
  var pos=coursePosAt(coursePlay.dist);if(!pos)return;
  var gy=groundY(pos.x,pos.z);
  coursePlay.pin.position.set(pos.x,gy,pos.z);
  var followEl=playEls().follow;
  if(follow&&followEl&&followEl.checked){
    window.__farTarget=(pos.x<cornerNW[0]-6000||pos.x>cornerSE[0]+6000||
      pos.z<cornerNW[1]-6000||pos.z>cornerSE[1]+6000);
    target.x=pos.x;target.z=pos.z;target.y=window.__farTarget?0:gy;
    applyCamera();
  }
}
function updateCoursePlayUI(){
  var has=!!coursePlay.course;
  ['course','evac'].forEach(function(kind){
    var els=playEls(kind),active=has&&coursePlay.kind===kind;
    if(els.play){els.play.disabled=!active;
      els.play.textContent=active&&coursePlay.playing?'⏸ 一時停止':
        (active&&coursePlay.dist>=coursePlay.total&&coursePlay.total>0?'▶ もう一度再生':'▶ 再生');}
    if(els.stop)els.stop.disabled=!active;
    if(els.seek){els.seek.disabled=!active;
      if(document.activeElement!==els.seek)
        els.seek.value=active&&coursePlay.total?Math.round(coursePlay.dist/coursePlay.total*1000):0;}
  });
  if(!has){var lab0=document.getElementById('pinLabel');if(lab0)lab0.hidden=true;return;}
  var mode=COURSE_MODES[courseMode()];
  var speedMs=mode.speedKmh*1000/3600;
  var elapsed=coursePlay.dist/speedMs;
  var remain=Math.max(0,coursePlay.total-coursePlay.dist);
  var frac=coursePlay.total?coursePlay.dist/coursePlay.total:0;
  var nextSpot=null;
  for(var i=0;i<coursePlay.spotCums.length;i++){
    if(coursePlay.spotCums[i].cum>coursePlay.dist+5){nextSpot=coursePlay.spotCums[i];break;}
  }
  var info=playEls().info;
  if(info){
    info.innerHTML=(coursePlay.titleHtml||'')+
      '<strong>'+mode.icon+' '+mode.label+'</strong>（約'+mode.speedKmh+'km/h）'+
      (coursePlay.playing?' 再生中':'')+'<br>'+
      '移動距離：<strong>'+fmtCourseDist(coursePlay.dist)+'</strong> ／ 全長 '+fmtCourseDist(coursePlay.total)+
      '（'+Math.round(frac*100)+'%）<br>'+
      '経過時間：<strong>約'+fmtCourseTime(elapsed)+'</strong> ／ 残り '+fmtCourseDist(remain)+
      '・約'+fmtCourseTime(remain/speedMs)+
      '（全体 約'+fmtCourseTime(coursePlay.total/speedMs)+'）'+
      (nextSpot?'<br>次の経由地：'+escapeHtml(nextSpot.name)+' まで '+fmtCourseDist(nextSpot.cum-coursePlay.dist):'')+
      (coursePlay.dist>=coursePlay.total&&coursePlay.total>0?'<br><strong>ゴールしました。</strong>':'');
  }
  coursePlay.labelHtml=mode.icon+' 移動 '+fmtCourseDist(coursePlay.dist)+'・約'+fmtCourseTime(elapsed)+
    '<br>残り '+fmtCourseDist(remain)+'・約'+fmtCourseTime(remain/speedMs);
  if(coursePlay.stats&&Math.abs(frac-coursePlay.lastProfileFrac)>0.002){
    coursePlay.lastProfileFrac=frac;
    drawCourseProfile(coursePlay.stats,frac);
  }
  var pos=coursePosAt(coursePlay.dist);
  window.__coursePlayState={id:coursePlay.course.id,kind:coursePlay.kind,mode:courseMode(),
    playing:coursePlay.playing,distM:coursePlay.dist,totalM:coursePlay.total,
    elapsedSec:elapsed,remainM:remain,remainSec:remain/speedMs,
    pinX:pos?pos.x:null,pinZ:pos?pos.z:null};
}
function coursePlayTick(ts){
  if(!coursePlay.playing)return;
  if(!coursePlay.lastTs)coursePlay.lastTs=ts;
  var dt=Math.min(0.5,(ts-coursePlay.lastTs)/1000);
  coursePlay.lastTs=ts;
  var mode=COURSE_MODES[courseMode()];
  var multEl=playEls().speed;
  var mult=multEl?parseFloat(multEl.value)||120:120;
  coursePlay.dist+=mode.speedKmh*1000/3600*mult*dt;
  if(coursePlay.dist>=coursePlay.total){
    coursePlay.dist=coursePlay.total;
    coursePlay.playing=false;coursePlay.lastTs=0;coursePlay.raf=null;
    updateCoursePin(true);updateCoursePlayUI();
    return;
  }
  updateCoursePin(true);
  updateCoursePlayUI();
  coursePlay.raf=requestAnimationFrame(coursePlayTick);
}
function toggleCoursePlay(){
  if(!coursePlay.course)return;
  if(coursePlay.playing){stopCoursePlayback(false);return;}
  if(coursePlay.dist>=coursePlay.total)coursePlay.dist=0;
  coursePlay.playing=true;coursePlay.lastTs=0;
  var followEl=playEls().follow;
  if(followEl&&followEl.checked&&dist>8000)dist=6000;
  updateCoursePin(true);updateCoursePlayUI();
  coursePlay.raf=requestAnimationFrame(coursePlayTick);
}
function showCourse(course){
  if(typeof clearEvacRoute==='function')clearEvacRoute();
  clearCourse(true);
  if(!course)return;
  var sel=document.getElementById('courseSelect');if(sel)sel.value=course.id;
  var meta=COURSE_TYPES[course.type]||COURSE_TYPES.tour;
  courseGroup=new THREE.Group();
  var minX=1e18,maxX=-1e18,minZ=1e18,maxZ=-1e18;
  course.lines.forEach(function(line){
    var pts=line.map(function(pt){var xz=lonLatToXZ(pt[0],pt[1]);
      minX=Math.min(minX,xz[0]);maxX=Math.max(maxX,xz[0]);
      minZ=Math.min(minZ,xz[1]);maxZ=Math.max(maxZ,xz[1]);return xz;});
    // ルート帯（幅約50m）＋中心線
    var pos=[],idx=[],half=25;
    pts.forEach(function(p,i){
      var q=pts[Math.min(pts.length-1,i+1)],r=pts[Math.max(0,i-1)];
      var dx=q[0]-r[0],dz=q[1]-r[1],len=Math.hypot(dx,dz)||1;
      var nx=-dz/len*half,nz=dx/len*half,y=groundY(p[0],p[1])+14;
      pos.push(p[0]+nx,y,p[1]+nz,p[0]-nx,y,p[1]-nz);
      if(i>0){var a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    });
    var g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx);
    var ribbon=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:meta.color,transparent:true,opacity:0.72,side:THREE.DoubleSide,depthTest:false}));
    ribbon.renderOrder=8;courseGroup.add(ribbon);
    var lp=[];pts.forEach(function(p){lp.push(p[0],groundY(p[0],p[1])+18,p[1]);});
    var lg=new THREE.BufferGeometry();
    lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
    var ln=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.9,depthTest:false}));
    ln.renderOrder=9;courseGroup.add(ln);
  });
  (course.spots||[]).forEach(function(sp,i){
    var xz=lonLatToXZ(sp.lon,sp.lat);
    var isEnd=(i===0||i===course.spots.length-1);
    var m=new THREE.Mesh(new THREE.SphereGeometry(isEnd?90:55,12,10),
      new THREE.MeshBasicMaterial({color:i===0?0x16a34a:(i===course.spots.length-1?0xdc2626:0xf59e0b),depthTest:false}));
    m.position.set(xz[0],groundY(xz[0],xz[1])+60,xz[1]);m.renderOrder=10;
    courseGroup.add(m);
  });
  // 再生用の経路・ピン・既定の移動手段
  var built=buildCoursePath(course);
  coursePlay.course=course;coursePlay.kind='course';coursePlay.titleHtml='';
  coursePlay.path=built.path;coursePlay.total=built.total;
  coursePlay.dist=0;coursePlay.playing=false;
  var modeEl=document.getElementById('courseMode');
  if(modeEl)modeEl.value=COURSE_DEFAULT_MODE[course.type]||'car';
  coursePlay.pin=makeCoursePin(courseMode());
  courseGroup.add(coursePlay.pin);
  // 経由地の累積距離（ルート上の最寄り点で近似）
  coursePlay.spotCums=(course.spots||[]).map(function(sp){
    var xz=lonLatToXZ(sp.lon,sp.lat),best=null,bd=1e18;
    built.path.forEach(function(p){
      var d=(p.x-xz[0])*(p.x-xz[0])+(p.z-xz[1])*(p.z-xz[1]);
      if(d<bd){bd=d;best=p;}
    });
    return {name:sp.name,cum:best?best.cum:0};
  }).sort(function(a,b){return a.cum-b.cum;});
  scene.add(courseGroup);
  var stats=courseStats(course);
  coursePlay.stats=stats;coursePlay.lastProfileFrac=-1;
  var hours=stats.dist/1000/meta.speed;
  var htxt=hours>=1?(Math.floor(hours)+'時間'+(Math.round(hours%1*60)?Math.round(hours%1*60)+'分':'')):(Math.max(1,Math.round(hours*60))+'分');
  var info=document.getElementById('courseInfo');
  info.innerHTML='<strong>'+escapeHtml(course.name)+'</strong>（'+meta.label+'）<br>'+
    '距離：約'+(stats.dist/1000).toFixed(1)+'km ／ 所要時間の目安：約'+htxt+
    '（'+meta.speed+'km/h換算・休憩除く）<br>'+
    '標高：'+Math.round(stats.mn)+'〜'+Math.round(stats.mx)+'m ／ 上り約'+Math.round(stats.gain)+
    'm・下り約'+Math.round(stats.loss)+'m<br>'+
    '公式・公開情報：'+escapeHtml(course.official||'')+'<br>'+
    (course.exact?'ルート：公式掲載マップの実ルート':'ルート：公開情報の経由地を道路沿いに結んだ近似再現')+'<br>'+
    '出典：'+escapeHtml(course.source||'')+
    (course.url?' <a href="'+escapeHtml(course.url)+'" target="_blank" rel="noopener">出典ページ</a>':'')+
    ((course.spots&&course.spots.length)?'<br>経由地：'+course.spots.slice(0,20).map(function(sp){return escapeHtml(sp.name);}).join(' → ')+(course.spots.length>20?' …他'+(course.spots.length-20)+'か所':''):'');
  drawCourseProfile(stats,0);
  coursePlay.lastProfileFrac=0;
  var cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
  var diag=Math.hypot(maxX-minX,maxZ-minZ);
  flyTo(cx,cz,Math.max(2500,Math.min(70000,diag*1.25)),flatMode?0.08:0.85);
  updateCoursePin(false);
  updateCoursePlayUI();
  window.__courseState={id:course.id,distKm:stats.dist/1000,gain:stats.gain};
}
(function initCourses(){
  var sel=document.getElementById('courseSelect');
  if(!sel||!window.COURSEDATA)return;
  var groups={};
  window.COURSEDATA.courses.forEach(function(c){
    if(!groups[c.type]){var og=document.createElement('optgroup');
      og.label=(COURSE_TYPES[c.type]||{}).label||c.type;sel.appendChild(og);groups[c.type]=og;}
    var op=document.createElement('option');op.value=c.id;op.textContent=c.name;
    groups[c.type].appendChild(op);
  });
  sel.addEventListener('change',function(){
    var c=window.COURSEDATA.courses.find(function(x){return x.id===sel.value;});
    if(c)showCourse(c);else clearCourse();
  });
  document.getElementById('courseClear').addEventListener('click',function(){
    clearCourse();
    document.getElementById('courseInfo').textContent='コース表示を消しました。';
  });
  document.getElementById('coursePlay').addEventListener('click',toggleCoursePlay);
  document.getElementById('courseStop').addEventListener('click',function(){
    stopCoursePlayback(true);updateCoursePin(false);updateCoursePlayUI();
  });
  document.getElementById('courseMode').addEventListener('change',function(){
    setCoursePinMode();updateCoursePlayUI();
  });
  document.getElementById('courseSeek').addEventListener('input',function(e){
    if(!coursePlay.course)return;
    coursePlay.dist=coursePlay.total*(parseFloat(e.target.value)||0)/1000;
    updateCoursePin(true);updateCoursePlayUI();
  });
  updateCoursePlayUI();
})();

// ---- 避難所までの道路ルート＋ピン再生（Ver.20261210-12） ----
// 同梱の道路ネットワーク（OpenStreetMap由来）で経路探索するオフライン動作。
// 一方通行・通行規制・道路状況はデータに無いため未反映（目安）。
var evacGroup=null, evacState=null, roadGraph=null;
var ROAD_EXCLUDE={
  walk:{proposed:1,construction:1,motorway:1,motorway_link:1},
  bike:{proposed:1,construction:1,steps:1,footway:1,pedestrian:1,motorway:1,motorway_link:1},
  car:{proposed:1,construction:1,steps:1,footway:1,pedestrian:1,path:1,cycleway:1,track:1}
};
function buildRoadGraph(){
  if(roadGraph)return roadGraph;
  var nodeId=new Map(),nx=[],nz=[],adj=[],segs=[],grid=new Map(),CELL=500;
  function nid(x,z){
    var k=x+','+z,id=nodeId.get(k);
    if(id===undefined){id=nx.length;nodeId.set(k,id);nx.push(x);nz.push(z);adj.push([]);}
    return id;
  }
  D.roads.forEach(function(r){
    var flat=r[0],cls=r[3]||'';
    for(var i=0;i+3<flat.length;i+=2){
      var ax=flat[i],az=flat[i+1],bx=flat[i+2],bz=flat[i+3];
      var len=Math.hypot(bx-ax,bz-az);
      if(len<0.5)continue;
      var ai=nid(ax,az),bi=nid(bx,bz);
      adj[ai].push({to:bi,w:len,cls:cls});
      adj[bi].push({to:ai,w:len,cls:cls});
      var si=segs.length;
      segs.push({ax:ax,az:az,bx:bx,bz:bz,ai:ai,bi:bi,cls:cls,len:len});
      var cx0=Math.floor(Math.min(ax,bx)/CELL),cx1=Math.floor(Math.max(ax,bx)/CELL);
      var cz0=Math.floor(Math.min(az,bz)/CELL),cz1=Math.floor(Math.max(az,bz)/CELL);
      for(var cx=cx0;cx<=cx1;cx++)for(var cz=cz0;cz<=cz1;cz++){
        var k=cx+','+cz,arr=grid.get(k);
        if(!arr){arr=[];grid.set(k,arr);}
        arr.push(si);
      }
    }
  });
  roadGraph={nx:nx,nz:nz,adj:adj,segs:segs,grid:grid,CELL:CELL,snapCache:{}};
  return roadGraph;
}
// 点から最も近い道路区間への射影（modeで通行不可の道路種別は除く）
function snapToRoad(x,z,modeKey,relaxed){
  var g=buildRoadGraph(),excl=relaxed?{proposed:1,construction:1}:ROAD_EXCLUDE[modeKey];
  var CELL=g.CELL,ccx=Math.floor(x/CELL),ccz=Math.floor(z/CELL);
  var best=null,bd=1e18;
  for(var ring=0;ring<=12;ring++){
    for(var cx=ccx-ring;cx<=ccx+ring;cx++)for(var cz=ccz-ring;cz<=ccz+ring;cz++){
      if(ring>0&&Math.abs(cx-ccx)!==ring&&Math.abs(cz-ccz)!==ring)continue;
      var arr=g.grid.get(cx+','+cz);if(!arr)continue;
      for(var j=0;j<arr.length;j++){
        var sg=g.segs[arr[j]];
        if(excl[sg.cls])continue;
        var dx=sg.bx-sg.ax,dz=sg.bz-sg.az,L2=dx*dx+dz*dz;
        var t=L2?((x-sg.ax)*dx+(z-sg.az)*dz)/L2:0;
        t=Math.max(0,Math.min(1,t));
        var px=sg.ax+dx*t,pz=sg.az+dz*t;
        var d=Math.hypot(x-px,z-pz);
        if(d<bd){bd=d;best={seg:sg,t:t,px:px,pz:pz,d:d};}
      }
    }
    if(best&&bd<ring*CELL)break;
  }
  return best;
}
function shelterSnap(i,modeKey,relaxed){
  var g=buildRoadGraph(),key=modeKey+(relaxed?'R':'')+':'+i;
  if(g.snapCache[key]!==undefined)return g.snapCache[key];
  var p=shelterXZ[i]||lonLatToXZ(DD.shelters[i].lon,DD.shelters[i].lat);
  var snap=snapToRoad(p[0],p[1],modeKey,relaxed);
  g.snapCache[key]=snap;
  return snap;
}
// ダイクストラ法。出発地点の射影点から各ノードまでの道路距離を求める
function roadDijkstra(startSnap,modeKey,relaxed,targetSnaps){
  var g=buildRoadGraph(),excl=relaxed?{proposed:1,construction:1}:ROAD_EXCLUDE[modeKey];
  var n=g.nx.length,distA=new Float64Array(n).fill(Infinity);
  var prev=new Int32Array(n).fill(-1);
  var heapD=[],heapN=[];
  function push(d,v){heapD.push(d);heapN.push(v);var i=heapD.length-1;
    while(i>0){var p=(i-1)>>1;if(heapD[p]<=heapD[i])break;
      var td=heapD[p];heapD[p]=heapD[i];heapD[i]=td;
      var tn=heapN[p];heapN[p]=heapN[i];heapN[i]=tn;i=p;}}
  function pop(){var topD=heapD[0],topN=heapN[0],ld=heapD.pop(),ln=heapN.pop();
    if(heapD.length){heapD[0]=ld;heapN[0]=ln;var i=0;
      for(;;){var l=i*2+1,r=l+1,m=i;
        if(l<heapD.length&&heapD[l]<heapD[m])m=l;
        if(r<heapD.length&&heapD[r]<heapD[m])m=r;
        if(m===i)break;
        var td=heapD[m];heapD[m]=heapD[i];heapD[i]=td;
        var tn=heapN[m];heapN[m]=heapN[i];heapN[i]=tn;i=m;}}
    return [topD,topN];}
  var sg=startSnap.seg;
  var da=startSnap.d+startSnap.t*sg.len, db=startSnap.d+(1-startSnap.t)*sg.len;
  distA[sg.ai]=da;prev[sg.ai]=-2;push(da,sg.ai);
  if(db<distA[sg.bi]){distA[sg.bi]=db;prev[sg.bi]=-2;push(db,sg.bi);}
  var pops=0;
  while(heapD.length){
    var cur=pop(),d=cur[0],v=cur[1];
    if(d>distA[v])continue;
    // 近い順3件の避難場所が確定したら打ち切る
    if(targetSnaps&&(++pops%1024)===0){
      var est=targetSnaps.map(function(sn){
        if(!sn)return Infinity;
        return Math.min(distA[sn.seg.ai]+sn.t*sn.seg.len,
                        distA[sn.seg.bi]+(1-sn.t)*sn.seg.len)+sn.d;
      }).sort(function(a,b){return a-b;});
      if(d>est[2])break;
    }
    var edges=g.adj[v];
    for(var i=0;i<edges.length;i++){
      var e=edges[i];
      if(excl[e.cls])continue;
      var nd=d+e.w;
      if(nd<distA[e.to]){distA[e.to]=nd;prev[e.to]=v;push(nd,e.to);}
    }
  }
  return {dist:distA,prev:prev};
}
function shelterRoadDist(res,snap){
  if(!snap)return Infinity;
  var sg=snap.seg;
  return Math.min(res.dist[sg.ai]+snap.t*sg.len,
                  res.dist[sg.bi]+(1-snap.t)*sg.len)+snap.d;
}
function reconstructRoute(res,startSnap,endSnap,startPt,endPt){
  var g=buildRoadGraph(),sg=endSnap.seg;
  var viaA=res.dist[sg.ai]+endSnap.t*sg.len;
  var viaB=res.dist[sg.bi]+(1-endSnap.t)*sg.len;
  var node=viaA<=viaB?sg.ai:sg.bi;
  if(!isFinite(res.dist[node]))return null;
  var nodes=[];
  while(node>=0){nodes.push(node);node=res.prev[node];}
  nodes.reverse();
  var pts=[{x:startPt.x,z:startPt.z},{x:startSnap.px,z:startSnap.pz}];
  nodes.forEach(function(id){pts.push({x:g.nx[id],z:g.nz[id]});});
  pts.push({x:endSnap.px,z:endSnap.pz});
  pts.push({x:endPt.x,z:endPt.z});
  // 重複点を除いて累積距離を付ける
  var path=[],cum=0,prev=null;
  pts.forEach(function(p){
    if(prev){var d=Math.hypot(p.x-prev.x,p.z-prev.z);if(d<0.5)return;cum+=d;}
    path.push({x:p.x,z:p.z,cum:cum});prev=p;
  });
  return {path:path,total:cum};
}
function clearEvacRoute(){
  if(coursePlay.kind==='evac')clearPlayback();
  if(evacGroup){scene.remove(evacGroup);evacGroup=null;}
  if(routeLine){disasterGroup.remove(routeLine);routeLine=null;}
  evacState=null;
  var info=document.getElementById('evacPlayInfo');
  if(info&&coursePlay.kind!=='evac')info.textContent='地図をクリックすると、近い避難場所への道路ルートを表示します。';
  updateCoursePlayUI();
}
// 出発地点から避難場所への道路ルートを計画して表示・再生準備する。
// destIndex省略時は道路距離で最も近い避難場所（近い順3件も記録）。
function planEvacRoute(x,z,destIndex){
  if(!DD||!DD.shelters||!DD.shelters.length)return null;
  var modeEl=document.getElementById('evacMode');
  var modeKey=modeEl&&COURSE_MODES[modeEl.value]?modeEl.value:'walk';
  var mode=COURSE_MODES[modeKey];
  var t0=Date.now();
  function attempt(relaxed){
    var startSnap=snapToRoad(x,z,modeKey,relaxed);
    if(!startSnap)return null;
    var snaps=DD.shelters.map(function(s,i){return shelterSnap(i,modeKey,relaxed);});
    var res=roadDijkstra(startSnap,modeKey,relaxed,snaps);
    var results=DD.shelters.map(function(s,i){
      return {s:s,i:i,roadDist:shelterRoadDist(res,snaps[i]),snap:snaps[i]};
    }).filter(function(r){return isFinite(r.roadDist);});
    results.sort(function(a,b){return a.roadDist-b.roadDist;});
    return {startSnap:startSnap,res:res,results:results,snaps:snaps};
  }
  var plan=attempt(false),relaxed=false;
  var want=(destIndex!==undefined&&destIndex!==null)?destIndex:
    (plan&&plan.results.length?plan.results[0].i:null);
  if(!plan||want===null||!plan.results.some(function(r){return r.i===want;})){
    var plan2=attempt(true);
    if(plan2&&plan2.results.length){plan=plan2;relaxed=true;
      if(want===null)want=plan.results[0].i;}
  }
  if(!plan||want===null||!plan.results.length){
    var info0=document.getElementById('evacPlayInfo');
    if(info0)info0.textContent='道路ルートを探索できませんでした。地図範囲内の地点をクリックしてください。';
    return null;
  }
  var dest=plan.results.find(function(r){return r.i===want;})||plan.results[0];
  var destPt=shelterXZ[dest.i]||lonLatToXZ(dest.s.lon,dest.s.lat);
  var route=reconstructRoute(plan.res,plan.startSnap,dest.snap,
    {x:x,z:z},{x:destPt[0],z:destPt[1]});
  if(!route)return null;
  // ハザード区域を通る区間の目安（約50mごとに標本化）
  var hazardLen=0,lastCum=0;
  route.path.forEach(function(p){
    if(p.cum-lastCum<50&&p.cum<route.total)return;
    var lon=M.center[0]+p.x/M.kx,lat=M.center[1]-p.z/M.kz;
    var hz=hazardAt(lon,lat);
    if(hz&&(hz.fmax>0||hz.dosha.length))hazardLen+=p.cum-lastCum;
    lastCum=p.cum;
  });
  // 表示を差し替える（コース表示とは排他）
  clearCourse();
  clearEvacRoute();
  evacState={start:{x:x,z:z},destIndex:dest.i,mode:modeKey,relaxed:relaxed,
    results:plan.results.slice(0,3),roadDist:route.total,hazardLen:hazardLen,
    searchMs:Date.now()-t0};
  evacGroup=new THREE.Group();
  var flat=[];
  route.path.forEach(function(p){flat.push(p.x,p.z);});
  var ribbon=new THREE.Mesh(
    ribbonGeometry([Object.assign([flat,16],{_c:[0.05,0.55,0.25]})],16,1),
    new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.85,
      side:THREE.DoubleSide,depthTest:false}));
  ribbon.renderOrder=8;evacGroup.add(ribbon);
  var lp=[];route.path.forEach(function(p){lp.push(p.x,groundY(p.x,p.z)+22,p.z);});
  var lg=new THREE.BufferGeometry();
  lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
  var ln=new THREE.Line(lg,new THREE.LineBasicMaterial(
    {color:0xffffff,transparent:true,opacity:0.95,depthTest:false}));
  ln.renderOrder=9;evacGroup.add(ln);
  var markerR=Math.max(14,Math.min(90,route.total*0.04));
  var startM=new THREE.Mesh(new THREE.SphereGeometry(markerR,14,10),
    new THREE.MeshBasicMaterial({color:0x2563eb,depthTest:false}));
  startM.position.set(x,groundY(x,z)+60,z);startM.renderOrder=10;evacGroup.add(startM);
  var destM=new THREE.Mesh(new THREE.SphereGeometry(markerR*1.3,16,12),
    new THREE.MeshBasicMaterial({color:0x15803d,depthTest:false}));
  destM.position.set(destPt[0],groundY(destPt[0],destPt[1])+70,destPt[1]);
  destM.renderOrder=10;evacGroup.add(destM);
  scene.add(evacGroup);
  // 再生状態を設定
  coursePlay.course={id:'evac-'+dest.i,name:dest.s.name};
  coursePlay.kind='evac';
  coursePlay.path=route.path;coursePlay.total=route.total;
  coursePlay.dist=0;coursePlay.playing=false;coursePlay.stats=null;
  coursePlay.spotCums=[];
  var speedMs=mode.speedKmh*1000/3600;
  coursePlay.titleHtml='<strong>避難先：'+escapeHtml(dest.s.name)+'</strong> まで<br>'+
    '道路距離：約'+fmtCourseDist(route.total)+' ／ 所要時間の目安：約'+
    fmtCourseTime(route.total/speedMs)+'（'+mode.label+'・休憩除く）<br>'+
    (relaxed?'※通行可能な道路が見つからず、歩道等を含む経路です。<br>':'')+
    (hazardLen>100?'⚠ 洪水・土砂災害の想定区域を通る区間が約'+fmtCourseDist(hazardLen)+
      'あります。区域を避ける経路も検討してください。<br>':'')+
    '一方通行・通行規制・道路状況は未反映の目安です。<br>';
  coursePlay.pin=makeCoursePin(modeKey);
  evacGroup.add(coursePlay.pin);
  var minX=1e18,maxX=-1e18,minZ=1e18,maxZ=-1e18;
  route.path.forEach(function(p){
    minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
    minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);});
  var diag=Math.hypot(maxX-minX,maxZ-minZ);
  flyTo((minX+maxX)/2,(minZ+maxZ)/2,
    Math.max(1200,Math.min(40000,diag*1.35)),flatMode?0.08:0.85);
  updateCoursePin(false);
  updateCoursePlayUI();
  window.__evacRouteState={destIndex:dest.i,destName:dest.s.name,mode:modeKey,
    roadDistM:route.total,relaxed:relaxed,hazardLenM:hazardLen,
    searchMs:evacState.searchMs,
    nearest:evacState.results.map(function(r){
      return {i:r.i,name:r.s.name,roadDistM:r.roadDist};})};
  return evacState;
}
(function initEvacPlay(){
  var play=document.getElementById('evacPlay');
  if(!play)return;
  play.addEventListener('click',toggleCoursePlay);
  document.getElementById('evacStop').addEventListener('click',function(){
    stopCoursePlayback(true);updateCoursePin(false);updateCoursePlayUI();
  });
  document.getElementById('evacMode').addEventListener('change',function(){
    if(evacState&&evacState.start){
      // 手段を変えたら道路種別の条件も変わるため再探索する
      planEvacRoute(evacState.start.x,evacState.start.z,evacState.destIndex);
      var box=document.getElementById('evacInfo');
      if(box&&box.innerHTML.indexOf('近い避難場所')>=0){
        box.innerHTML='近い避難場所：'+nearestHtml(evacState.start.x,evacState.start.z);
        bindShelterButtons();
      }
    }else{setCoursePinMode();updateCoursePlayUI();}
  });
  document.getElementById('evacSeek').addEventListener('input',function(e){
    if(!coursePlay.course||coursePlay.kind!=='evac')return;
    coursePlay.dist=coursePlay.total*(parseFloat(e.target.value)||0)/1000;
    updateCoursePin(true);updateCoursePlayUI();
  });
})();
// ピンのところに距離と時間を表示するラベル（画面上の追従表示）
window.__updatePinLabel=function(){
  var lab=document.getElementById('pinLabel');
  if(!lab)return;
  if(!coursePlay.course||!coursePlay.pin){lab.hidden=true;return;}
  var pinScale=Math.max(0.12,Math.min(2.2,dist/5000));
  coursePlay.pin.scale.set(pinScale,pinScale,pinScale);
  var v=new THREE.Vector3(coursePlay.pin.position.x,
    coursePlay.pin.position.y+620*pinScale,coursePlay.pin.position.z);
  v.project(camera);
  if(v.z>1||v.x<-1.05||v.x>1.05||v.y<-1.05||v.y>1.05){lab.hidden=true;return;}
  lab.hidden=false;
  lab.innerHTML=coursePlay.labelHtml||'';
  lab.style.left=((v.x*0.5+0.5)*window.innerWidth)+'px';
  lab.style.top=((-v.y*0.5+0.5)*window.innerHeight)+'px';
};

// ---- 🚂 東野鉄道モード（Ver.20261210-14で追加、Ver.20261210-15で速度・追従を追加、Ver.20261210-16で走行音・汽笛・連結間隔を追加） ----
// 1918年開業・1968年廃止の東野鉄道（西那須野〜黒羽）のうち、
// 大田原市内の区間（大田原〜黒羽、8.5km）を3D地図の上に再現する。
// 線路（道床・レール・枕木）・駅舎・ホーム・駅名看板を表示し、
// ミントグリーンの機関車＋オレンジの客車＋青い車輪のトイ風の汽車が、
// 各駅に停まりながら大田原〜黒羽を往復運転する。煙突からは煙も出る。
// 音はすべて Web Audio API の合成（音声ファイルなし）：走行音は
// シュッポシュッポの排気音＋ガタンゴトンのレール継ぎ目音で、
// テンポと音量が速度に連動する。汽笛は出発時と黒羽到着時に鳴り、
// ボタンでもいつでも鳴らせる。音のON／OFFもできる。
// 駅の位置：大田原駅・黒羽駅は文献の座標どおり。中田原・金丸原・
// 白旗城址前の3駅は、文献に正確な位置が残っていないため、
// 大田原→黒羽間の線路距離（8.5km）に対するキロ程の割合で、
// 緩やかに南へふくらむ曲線の上に補間した概略位置（READMEにも明記）。
// 汽車の走行速度（m/秒）。-14は160で速すぎて見失うという指摘があったため、
// -15で既定を「ふつう」80に下げ、「ゆっくり」40・「はやい」160の3段階にした。
// 駅での停車時間は速度に関係なくそのまま。
var TOYA_SPEEDS={slow:40,normal:80,fast:160};
var TOYA_SPEED=80;
var toyaSpeedKey='normal';
var TOYA_STATIONS=[
 {name:'大田原駅',km:4.6,lat:36.870972,lon:140.026722,exact:true,
  note:'現在のクスリのアオキ山の手店付近。1918年開業。'},
 {name:'中田原駅',km:6.3,approx:true,
  note:'位置は概略。文献に正確な位置が残っていません。1933年開業。'},
 {name:'金丸原駅',km:9.8,approx:true,
  note:'陸軍飛行場への物資輸送の拠点でした。1918年開業。'},
 {name:'白旗城址前駅',km:11.7,approx:true,
  note:'白旗城址の最寄り駅でした。1936年開業。'},
 {name:'黒羽駅',km:13.1,lat:36.862333,lon:140.112917,exact:true,
  note:'現在の東野交通ターミナル（コメリ近く）付近。1918年開業。'}
];
var toyaOn=false, toyaGroup=null, toyaTrackGroup=null, toyaTrainGroup=null;
var toyaPath=[], toyaTotal=0;
var toyaDist=0, toyaDir=1, toyaAt=0, toyaTarget=-1, toyaState='dwell';
var toyaDwellUntil=0, toyaPaused=false, toyaBurstUntil=0, toyaArrivedTerminus=false;
var toyaLastTs=0, toyaScale=1, toyaBuiltExag=null, toyaBuiltFlat=null, toyaLastRebuild=0;
var toyaVehicles=[], toyaWheelAngle=0;
var toyaSmokePool=[], toyaSmokeAcc=0, toyaSmokeTex=null;
var toyaLocoPos={x:0,y:0,z:0}, toyaLocoYaw=0;
// カメラ追従（Ver.20261210-15）：再生中はカメラが汽車を追いかける。既定ON。
var toyaFollow=true;
var toyaFollowDist=80; // 追従時のカメラ距離（m）
var toyaFollowPolar=1.0; // 追従時の見下ろし角（約57度＝水平から約33度見下ろす）
var toyaFollowAzOff=0.9; // 汽車の進行方向からカメラをずらす角度（横から少し前寄りの3/4ビュー）
var toyaFollowSnap=false; // trueのとき次のフレームでカメラを汽車へぴたりと合わせる
// ---- 走行音・汽笛（Ver.20261210-16）：Web Audio API の合成。音声ファイルは使わない ----
// AudioContext はブラウザの仕様でユーザーのタップのあとでないと音が出ないため、
// 「東野鉄道モードON」のタップ（ユーザー操作の中）で作る／再開する。
var toyaAudioCtx=null, toyaAudioMaster=null, toyaAudioReverb=null, toyaAudioNoiseBuf=null;
var toyaSoundOn=true; // 音のON／OFF。既定はON
var toyaChuffAcc=0, toyaChuffCount=0; // 排気音（シュッポシュッポ）のタイミング管理
var toyaHissSrc=null, toyaHissGain=null; // 停車中の蒸気の漏れ音（シュー）のループ
var toyaWhistleNodes=null, toyaWhistleCount=0, toyaLastWhistleLong=false; // 汽笛の管理
// 概略位置の3駅を補間する。大田原（4.6km）→黒羽（13.1km）の
// 8.5km区間を、キロ程の割合で結び、途中で緩やかに南へふくらませる。
// （大田原〜黒羽は東へ進んでから南へ向きを変えるルートだった）
(function toyaInitStations(){
  var a=TOYA_STATIONS[0], b=TOYA_STATIONS[TOYA_STATIONS.length-1];
  TOYA_STATIONS.forEach(function(st){
    if(st.lat===undefined){
      var f=(st.km-a.km)/(b.km-a.km);
      st.lat=a.lat+(b.lat-a.lat)*f-Math.sin(Math.PI*f)*0.0025;
      st.lon=a.lon+(b.lon-a.lon)*f;
    }
    var xz=lonLatToXZ(st.lon,st.lat);
    st.x=xz[0]; st.z=xz[1];
  });
})();
// ---- 線路の経路（各駅を通る滑らかな曲線） ----
function toyaBuildPath(){
  var v3=TOYA_STATIONS.map(function(st){return new THREE.Vector3(st.x,0,st.z);});
  // 黒羽の先へ約350m延ばす（旧線はここから南へ湯津上方面へ続いていた）。
  // 車止めを置く余地になり、汽車が黒羽駅で止まってもはみ出さない。
  var last=TOYA_STATIONS[TOYA_STATIONS.length-1], prev=TOYA_STATIONS[TOYA_STATIONS.length-2];
  var dx=last.x-prev.x, dz=last.z-prev.z, len=Math.hypot(dx,dz)||1;
  v3.push(new THREE.Vector3(last.x+dx/len*350,0,last.z+dz/len*350+60));
  var curve=new THREE.CatmullRomCurve3(v3,false,'centripetal');
  var N=400, pts=[], cum=0;
  for(var i=0;i<=N;i++){
    var p=curve.getPoint(i/N);
    if(i>0)cum+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);
    pts.push({x:p.x,z:p.z,cum:cum});
  }
  toyaPath=pts; toyaTotal=cum;
  // 各駅の線路上の距離（いちばん近い標本点の累積距離）
  TOYA_STATIONS.forEach(function(st){
    var best=0,bd=1e18;
    for(var k=0;k<pts.length;k++){
      var d=(pts[k].x-st.x)*(pts[k].x-st.x)+(pts[k].z-st.z)*(pts[k].z-st.z);
      if(d<bd){bd=d;best=k;}
    }
    st.dist=pts[best].cum; st.sample=best;
  });
}
function toyaPosAt(d){
  d=Math.max(0,Math.min(toyaTotal,d));
  var lo=0,hi=toyaPath.length-1;
  while(lo<hi){var mid=(lo+hi)>>1;if(toyaPath[mid].cum<d)lo=mid+1;else hi=mid;}
  var b=toyaPath[lo],a=toyaPath[Math.max(0,lo-1)];
  var seg=b.cum-a.cum,t=seg>0?(d-a.cum)/seg:0;
  var x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  return {x:x,z:z,y:groundY(x,z)+8};
}
function toyaTangentAt(d){
  var a=toyaPosAt(Math.max(0,d-30)),b=toyaPosAt(Math.min(toyaTotal,d+30));
  var dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
  return {x:dx/len,z:dz/len};
}
function toyaOffsetFlat(pts,off){
  // 点列を、接線の垂直方向に off だけずらした平坦配列にする（レール用）
  var flat=[];
  for(var i=0;i<pts.length;i++){
    var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    var dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
    flat.push(pts[i].x+(-dz/len)*off,pts[i].z+(dx/len)*off);
  }
  return flat;
}
// ---- 小さな部品づくりの手伝い ----
function toyaMat(color){return new THREE.MeshLambertMaterial({color:color});}
function toyaBox(w,h,d,color,x,y,z,parent){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),toyaMat(color));
  m.position.set(x,y,z); parent.add(m); return m;
}
function toyaCyl(rt,rb,h,color,x,y,z,parent){
  var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,20),toyaMat(color));
  m.position.set(x,y,z); parent.add(m); return m;
}
// ---- 駅舎・ホーム・駅名看板 ----
function toyaSignTexture(text){
  var cv=document.createElement('canvas');cv.width=256;cv.height=64;
  var c=cv.getContext('2d');
  c.fillStyle='#14532d';c.fillRect(0,0,256,64);
  c.strokeStyle='#ffffff';c.lineWidth=4;c.strokeRect(3,3,250,58);
  c.fillStyle='#ffffff';c.font='bold 34px sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.fillText(text,128,34);
  return new THREE.CanvasTexture(cv);
}
function toyaBuildStation(st){
  var g=new THREE.Group();
  var t=toyaTangentAt(st.dist);
  g.position.set(st.x,groundY(st.x,st.z),st.z);
  g.rotation.y=Math.atan2(t.x,t.z);
  // ホーム（線路の横・右側、灰色）
  toyaBox(46,3,13,0xd8d8d8, 11,1.5,0,g);
  // 駅舎（クリーム色の壁）
  toyaBox(22,9,11,0xf5e6c8, 11,7.5,0,g);
  // 駅舎の屋根（切妻・2枚の斜め板、ミントグリーン）
  var r1=toyaBox(23,1.2,7,0x6fb894, 11,13.8,-2.8,g); r1.rotation.x=-0.55;
  var r2=toyaBox(23,1.2,7,0x6fb894, 11,13.8,2.8,g); r2.rotation.x=0.55;
  // 駅名の看板（両面・線路側とホーム側の両方から読める）
  var sign=new THREE.Mesh(new THREE.PlaneGeometry(20,5),
    new THREE.MeshBasicMaterial({map:toyaSignTexture(st.name),side:THREE.DoubleSide}));
  sign.position.set(6,9,0); sign.rotation.y=-Math.PI/2; g.add(sign);
  toyaBox(0.8,7,0.8,0x5a5a5a, 6,3.5,-8,g);
  toyaBox(0.8,7,0.8,0x5a5a5a, 6,3.5,8,g);
  return g;
}
// ---- 線路（道床・レール・枕木・駅・車止め） ----
function toyaBuildTrack(){
  if(toyaTrackGroup){toyaGroup.remove(toyaTrackGroup);toyaTrackGroup=null;}
  var g=new THREE.Group(); g.name='toyaTrack';
  var pts=[];
  for(var i=0;i<toyaPath.length;i+=2)pts.push(toyaPath[i]);
  var flat=[];
  pts.forEach(function(p){flat.push(p.x,p.z);});
  // 道床（バラスト）：灰茶色の帯。道路より少し上に描く
  var bed=new THREE.Mesh(
    ribbonGeometry([Object.assign([flat,12],{_c:[0.45,0.40,0.35]})],6,1),
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  bed.renderOrder=2; g.add(bed);
  // レール2本：線路の向きに±2.2mずらした鋼色の帯
  [-2.2,2.2].forEach(function(off){
    var rf=toyaOffsetFlat(pts,off);
    var rail=new THREE.Mesh(
      ribbonGeometry([Object.assign([rf,1.1],{_c:[0.62,0.64,0.68]})],9,1),
      new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    rail.renderOrder=3; g.add(rail);
  });
  // 枕木：オレンジがかった小さな箱を約18mおきに並べる
  var slGeo=new THREE.BoxGeometry(5.5,0.5,1.1);
  var slMat=new THREE.MeshLambertMaterial({color:0xe8a06a});
  var count=Math.floor(toyaTotal/18);
  var sleepers=new THREE.InstancedMesh(slGeo,slMat,count);
  var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s1=new THREE.Vector3(1,1,1);
  for(var s=0;s<count;s++){
    var d=s*18+9,p=toyaPosAt(d),t=toyaTangentAt(d);
    e.set(0,Math.atan2(t.x,t.z),0); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(p.x,groundY(p.x,p.z)+7,p.z),q,s1);
    sleepers.setMatrixAt(s,m4);
  }
  sleepers.instanceMatrix.needsUpdate=true;
  g.add(sleepers);
  // 駅舎・ホーム・駅名看板
  TOYA_STATIONS.forEach(function(st){g.add(toyaBuildStation(st));});
  // 黒羽駅の先の車止め（赤い止め具）
  var end=toyaPath[toyaPath.length-1],et=toyaTangentAt(toyaTotal);
  var stop=new THREE.Mesh(new THREE.BoxGeometry(6,3,1.5),toyaMat(0xc0392b));
  stop.position.set(end.x,groundY(end.x,end.z)+9.5,end.z);
  stop.rotation.y=Math.atan2(et.x,et.z);
  g.add(stop);
  toyaTrackGroup=g;
  toyaGroup.add(g);
}
function toyaRebuildTrack(){
  toyaBuildTrack();
  toyaBuiltExag=exaggeration; toyaBuiltFlat=flatMode;
}
// ---- 汽車（機関車＋客車2両・トイ風） ----
function toyaBuildLoco(){
  var g=new THREE.Group();
  var wheels=[];
  // 車輪3対（青）＋車軸のハブ（オレンジの丸）
  // 回転は rotation.x で回し、rotation.z=90度で車軸を横向きにする
  [-11,0,11].forEach(function(z){
    [-6.2,6.2].forEach(function(x){
      var w=toyaCyl(4.2,4.2,1.8,0x7aa8d8, x,4.2,z,g);
      w.rotation.set(0,0,Math.PI/2);
      var hub=new THREE.Mesh(new THREE.SphereGeometry(1.9,12,10),toyaMat(0xf2a35e));
      w.add(hub);
      wheels.push(w);
    });
  });
  // 側面の連結棒（オレンジ）
  toyaBox(0.8,1,23,0xf2a35e, -7.6,4.2,0,g);
  toyaBox(0.8,1,23,0xf2a35e, 7.6,4.2,0,g);
  // 台枠（濃い緑）
  toyaBox(13,2.5,32,0x2e5d46, 0,6,0,g);
  // ボイラー（ミントグリーン・前向きの円筒）
  var boiler=toyaCyl(5.8,5.8,20,0x8fd0b0, 0,11,5,g);
  boiler.rotation.x=Math.PI/2;
  // 煙室（オレンジの前面）
  var sb=toyaCyl(6.0,6.0,2.5,0xf2a35e, 0,11,15.5,g);
  sb.rotation.x=Math.PI/2;
  // 丸い鼻（ミント）
  var nose=new THREE.Mesh(new THREE.SphereGeometry(2.2,16,12),toyaMat(0x8fd0b0));
  nose.position.set(0,11,17); g.add(nose);
  // 運転室（ミント）
  toyaBox(13,13,11,0x8fd0b0, 0,12.5,-10.5,g);
  // 運転室の屋根（濃いめのミント）
  toyaBox(15,1.8,13,0x6fb894, 0,19.8,-10.5,g);
  // 運転室の窓（クリーム色）
  toyaBox(0.6,5,4,0xfff3e0, -6.6,14,-10.5,g);
  toyaBox(0.6,5,4,0xfff3e0, 6.6,14,-10.5,g);
  // 煙突（オレンジ）＋帽子（ミント）
  toyaCyl(2.0,2.6,7,0xf2a35e, 0,19,12,g);
  toyaCyl(3.2,3.2,1.4,0x8fd0b0, 0,22.8,12,g);
  // ドーム（丸いふくらみ）
  var dome=new THREE.Mesh(new THREE.SphereGeometry(2.8,16,12),toyaMat(0x6fb894));
  dome.position.set(0,17,3); g.add(dome);
  // 前照灯（黄色い丸）
  var lamp=new THREE.Mesh(new THREE.SphereGeometry(1.6,12,10),toyaMat(0xffd97a));
  lamp.position.set(0,15.5,15.5); g.add(lamp);
  // 牛よけ（オレンジの斜め板）
  var cow=toyaBox(11,5,1.2,0xf2a35e, 0,3.5,17.5,g);
  cow.rotation.x=-0.6;
  return {group:g,wheels:wheels};
}
function toyaBuildCar(){
  var g=new THREE.Group();
  var wheels=[];
  // 車輪2対（青）＋ハブ（オレンジ）
  [-7,7].forEach(function(z){
    [-6.2,6.2].forEach(function(x){
      var w=toyaCyl(4.2,4.2,1.8,0x7aa8d8, x,4.2,z,g);
      w.rotation.set(0,0,Math.PI/2);
      var hub=new THREE.Mesh(new THREE.SphereGeometry(1.9,12,10),toyaMat(0xf2a35e));
      w.add(hub);
      wheels.push(w);
    });
  });
  // 台枠
  toyaBox(12,2,22,0x2e5d46, 0,6,0,g);
  // 車体（オレンジ）
  toyaBox(12.5,8.5,22,0xf5a65b, 0,11.5,0,g);
  // 屋根（ミントグリーン）
  toyaBox(13.5,1.8,24,0x8fd0b0, 0,16.8,0,g);
  // 窓（クリーム色・両側に3つずつ）
  [-6,0,6].forEach(function(z){
    toyaBox(0.5,3.5,3.5,0xfff3e0, -6.4,12,z,g);
    toyaBox(0.5,3.5,3.5,0xfff3e0, 6.4,12,z,g);
  });
  // 連結器（前と後ろの両方。後ろの連結器がないと車両同士が離れて見える）
  toyaBox(3,2,4,0x2e5d46, 0,5,12,g);
  toyaBox(3,2,4,0x2e5d46, 0,5,-12,g);
  return {group:g,wheels:wheels};
}
// ---- 煙（煙突から出る白い煙・パーティクル） ----
function toyaSmokeTexture(){
  if(toyaSmokeTex)return toyaSmokeTex;
  var cv=document.createElement('canvas');cv.width=cv.height=64;
  var c=cv.getContext('2d');
  var g=c.createRadialGradient(32,32,2,32,32,30);
  g.addColorStop(0,'rgba(255,255,255,0.95)');
  g.addColorStop(0.55,'rgba(255,255,255,0.55)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=g;c.fillRect(0,0,64,64);
  toyaSmokeTex=new THREE.CanvasTexture(cv);
  return toyaSmokeTex;
}
function toyaBuildTrain(){
  var loco=toyaBuildLoco();
  var car1=toyaBuildCar(), car2=toyaBuildCar();
  toyaTrainGroup.add(loco.group,car1.group,car2.group);
  // off = 機関車の後ろに何m離れているか（客車は線路に沿って追従する）。
  // 単位は縮尺前のm。配置するときに toyaScale を掛けること。
  // 掛け忘れると、汽車が小さく表示されるとき（追従時の0.5倍）にだけ
  // 間隔が広がって見え、車両同士が離れて見える（-15までの不具合）。
  // off=30・58 は、車体の端と連結器（前後とも端から2mはみ出す）が
  // ちょうど触れ合う間隔（機関車の後端16m＋連結器2m＝18m、客車の
  // 前端12m＋連結器2m＝14mで、30-14＝16が機関車の後端と一致する）。
  toyaVehicles=[
    {group:loco.group,wheels:loco.wheels,off:0},
    {group:car1.group,wheels:car1.wheels,off:30},
    {group:car2.group,wheels:car2.wheels,off:58}
  ];
  // 煙のプール（スプライト48個を使い回す）
  var tex=toyaSmokeTexture();
  for(var i=0;i<48;i++){
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false}));
    sp.visible=false;
    toyaTrainGroup.add(sp);
    toyaSmokePool.push({sp:sp,age:0,life:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,active:false});
  }
}
function toyaBuildAll(){
  toyaBuildPath();
  toyaGroup=new THREE.Group(); toyaGroup.name='toya';
  scene.add(toyaGroup);
  toyaTrainGroup=new THREE.Group(); toyaTrainGroup.name='toyaTrain';
  toyaGroup.add(toyaTrainGroup);
  toyaBuildTrack();
  toyaBuildTrain();
  toyaBuiltExag=exaggeration; toyaBuiltFlat=flatMode;
}
// ---- 汽車の配置・走行・停車 ----
function toyaPlaceTrain(dt){
  var sc=toyaScale;
  toyaVehicles.forEach(function(v){
    // 客車は機関車の後ろ（進行方向と反対側）に線路沿いに置く。
    // off に toyaScale を掛けること（車体と同じ縮尺で間隔も縮める。
    // 掛けないと汽車が小さく見えるときに間隔だけ広がって離れて見える）
    var d=Math.max(0,Math.min(toyaTotal,toyaDist-toyaDir*v.off*sc));
    var p=toyaPosAt(d),t=toyaTangentAt(d);
    // 折り返し（逆向き）のときは機関車が先頭になるよう180度回す
    var yaw=Math.atan2(t.x,t.z)+(toyaDir<0?Math.PI:0);
    v.group.position.set(p.x,p.y,p.z);
    v.group.rotation.set(0,yaw,0);
    v.group.scale.setScalar(sc);
    if(v.off===0){toyaLocoPos=p;toyaLocoYaw=yaw;}
  });
  // 車輪を回す（見た目の速さに合わせて少しゆっくりに）
  toyaWheelAngle+=(TOYA_SPEED*dt)/(4.2*sc)*0.25*toyaDir;
  toyaVehicles.forEach(function(v){
    v.wheels.forEach(function(w){w.rotation.set(toyaWheelAngle,0,Math.PI/2);});
  });
}
function toyaSpawnSmoke(){
  for(var i=0;i<toyaSmokePool.length;i++){
    var p=toyaSmokePool[i];
    if(p.active)continue;
    var sc=toyaScale;
    // 煙突の先（機関車の位置＋向きから計算。煙突は機関車の前寄り・上）
    p.x=toyaLocoPos.x+Math.sin(toyaLocoYaw)*12*sc;
    p.y=toyaLocoPos.y+23.5*sc;
    p.z=toyaLocoPos.z+Math.cos(toyaLocoYaw)*12*sc;
    // 上昇＋進行方向の逆へ少し流れる＋ばらつき
    var t=toyaTangentAt(toyaDist);
    p.vx=-t.x*toyaDir*9+(Math.random()-0.5)*6;
    p.vy=(16+Math.random()*8)*sc;
    p.vz=-t.z*toyaDir*9+(Math.random()-0.5)*6;
    p.age=0; p.life=2.2+Math.random()*1.0;
    p.active=true; p.sp.visible=true;
    p.sp.material.opacity=0.65;
    return;
  }
}
function toyaUpdateSmoke(now,dt){
  // 排出量：走行中は常時、駅を出た直後は多め、停車中は少なめ
  var rate=toyaPaused?1.5:(toyaState==='dwell'?4:12);
  if(now<toyaBurstUntil)rate=30;
  toyaSmokeAcc+=rate*dt;
  while(toyaSmokeAcc>=1){toyaSmokeAcc-=1;toyaSpawnSmoke();}
  var sc=toyaScale;
  toyaSmokePool.forEach(function(p){
    if(!p.active)return;
    p.age+=dt;
    if(p.age>=p.life){p.active=false;p.sp.visible=false;return;}
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
    p.vy*=(1-0.25*dt); // 上昇がゆるやかになる
    var s=(10+p.age*22)*sc; // 広がりながら大きくなる
    p.sp.position.set(p.x,p.y,p.z);
    p.sp.scale.set(s,s,1);
    p.sp.material.opacity=0.65*(1-p.age/p.life); // だんだん薄くなって消える
  });
}
// ---- 走行音・汽笛の合成（Ver.20261210-16） ----
// 音はすべて Web Audio API で作る（音声ファイルなし）。
// 走行音：シュッポシュッポの排気音（ノイズのバースト＋低いドン）＋
//   ガタンゴトンのレール継ぎ目音（2拍）。テンポと音量は速度に連動。
// 汽笛：デチューンした和音＋ビブラート＋リバーブのポーッという音。
// 停車中はかすかな蒸気の漏れ音（シュー）だけが残る。
function toyaEnsureAudio(){
  if(toyaAudioCtx){
    if(toyaAudioCtx.state==='suspended')toyaAudioCtx.resume();
    return;
  }
  var AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return; // 音声に未対応のブラウザでは音なしで動く
  var ctx=new AC();
  toyaAudioCtx=ctx;
  // マスター音量（音ON／OFFはここを0にする）
  toyaAudioMaster=ctx.createGain();
  toyaAudioMaster.gain.value=toyaSoundOn?0.9:0;
  toyaAudioMaster.connect(ctx.destination);
  // リバーブ（汽笛用。インパルス応答はコード内で作る減衰ノイズ）
  var conv=ctx.createConvolver();
  conv.buffer=toyaMakeReverbIR(ctx,1.8,2.5);
  toyaAudioReverb=conv;
  var wet=ctx.createGain(); wet.gain.value=0.5;
  conv.connect(wet); wet.connect(toyaAudioMaster);
  // ノイズの元（1秒のホワイトノイズ。排気音・継ぎ目音・漏れ音で使い回す）
  var len=ctx.sampleRate, buf=ctx.createBuffer(1,len,ctx.sampleRate), ch=buf.getChannelData(0);
  for(var i=0;i<len;i++)ch[i]=Math.random()*2-1;
  toyaAudioNoiseBuf=buf;
  // 停車中の蒸気の漏れ音（シュー）：ノイズのループを常駐させ、音量だけ変える
  var src=ctx.createBufferSource();
  src.buffer=buf; src.loop=true;
  var bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=5200; bp.Q.value=0.8;
  var g=ctx.createGain(); g.gain.value=0;
  src.connect(bp); bp.connect(g); g.connect(toyaAudioMaster);
  src.start();
  toyaHissSrc=src; toyaHissGain=g;
  if(ctx.state==='suspended')ctx.resume();
}
// リバーブのインパルス応答を作る（ステレオの減衰ノイズ）
function toyaMakeReverbIR(ctx,seconds,decay){
  var rate=ctx.sampleRate, len=Math.floor(rate*seconds);
  var buf=ctx.createBuffer(2,len,rate);
  for(var c=0;c<2;c++){
    var d=buf.getChannelData(c);
    for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);
  }
  return buf;
}
// 排気音1発：シュッというノイズのバースト（バンドパス）＋低いドン（サイン波の落ち）
function toyaPlayChuff(t,vol){
  var ctx=toyaAudioCtx; if(!ctx||!toyaAudioNoiseBuf)return;
  var src=ctx.createBufferSource(); src.buffer=toyaAudioNoiseBuf;
  src.playbackRate.value=0.7+Math.random()*0.3;
  var bp=ctx.createBiquadFilter(); bp.type='bandpass';
  bp.frequency.value=750+Math.random()*350; bp.Q.value=1.0;
  var g=ctx.createGain();
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(vol,t+0.012);
  g.gain.exponentialRampToValueAtTime(0.001,t+0.13);
  src.connect(bp); bp.connect(g); g.connect(toyaAudioMaster);
  src.start(t); src.stop(t+0.15);
  // 低いドン（ボイラーの響き）
  var o=ctx.createOscillator(); o.type='sine';
  o.frequency.setValueAtTime(95,t);
  o.frequency.exponentialRampToValueAtTime(55,t+0.12);
  var og=ctx.createGain();
  og.gain.setValueAtTime(vol*0.55,t);
  og.gain.exponentialRampToValueAtTime(0.001,t+0.14);
  o.connect(og); og.connect(toyaAudioMaster);
  o.start(t); o.stop(t+0.16);
}
// レールの継ぎ目音1発：ガタン／ゴトン（低いサイン波＋短いノイズのカチッ）
function toyaPlayClack(t,vol,freq){
  var ctx=toyaAudioCtx; if(!ctx||!toyaAudioNoiseBuf)return;
  var o=ctx.createOscillator(); o.type='sine';
  o.frequency.setValueAtTime(freq,t);
  o.frequency.exponentialRampToValueAtTime(freq*0.7,t+0.09);
  var g=ctx.createGain();
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.001,t+0.1);
  o.connect(g); g.connect(toyaAudioMaster);
  o.start(t); o.stop(t+0.12);
  var src=ctx.createBufferSource(); src.buffer=toyaAudioNoiseBuf;
  var hp=ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=1800;
  var ng=ctx.createGain();
  ng.gain.setValueAtTime(vol*0.5,t);
  ng.gain.exponentialRampToValueAtTime(0.001,t+0.04);
  src.connect(hp); hp.connect(ng); ng.connect(toyaAudioMaster);
  src.start(t); src.stop(t+0.05);
}
// 汽笛：ポーッという蒸気機関車の汽笛。デチューンした和音＋ビブラート＋リバーブ。
// long=true のときは少し長め（終点の黒羽に近づいたとき用）。
function toyaWhistle(long){
  var ctx=toyaAudioCtx; if(!ctx||!toyaSoundOn)return;
  if(ctx.state==='suspended')ctx.resume();
  toyaStopWhistle(); // 鳴っている汽笛があれば止めて重ならないようにする
  var t=ctx.currentTime+0.02, dur=long?2.8:1.4;
  toyaLastWhistleLong=!!long; toyaWhistleCount++;
  var out=ctx.createGain();
  out.gain.setValueAtTime(0,t);
  out.gain.linearRampToValueAtTime(0.5,t+0.09); // すっと立ち上がる
  out.gain.setValueAtTime(0.5,t+dur-0.35);
  out.gain.linearRampToValueAtTime(0,t+dur);
  out.connect(toyaAudioMaster);
  out.connect(toyaAudioReverb); // リバーブにも送る（響きが残る）
  // 汽笛の和音（622・740・932Hzあたり。少しずらしてうねらせる）
  var freqs=[622,740,932];
  var nodes=[out];
  var lfo=ctx.createOscillator(); lfo.type='sine'; lfo.frequency.value=5.2;
  var lfoG=ctx.createGain(); lfoG.gain.value=4;
  lfo.connect(lfoG); lfo.start(t); lfo.stop(t+dur+0.1);
  nodes.push(lfo);
  freqs.forEach(function(f,i){
    [0,-6,5].forEach(function(det){ // 3本ずつデチューンして厚みを出す
      var o=ctx.createOscillator();
      o.type=(i===1)?'triangle':'sine';
      o.frequency.value=f; o.detune.value=det;
      lfoG.connect(o.frequency); // ビブラート
      var g=ctx.createGain(); g.gain.value=i===0?0.5:0.32;
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t+dur+0.1);
      nodes.push(o);
    });
  });
  // 息のノイズ（シューっとした蒸気の感じ）
  var src=ctx.createBufferSource(); src.buffer=toyaAudioNoiseBuf; src.loop=true;
  var bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=2400; bp.Q.value=0.6;
  var ng=ctx.createGain(); ng.gain.value=0.05;
  src.connect(bp); bp.connect(ng); ng.connect(out);
  src.start(t); src.stop(t+dur+0.1);
  nodes.push(src);
  toyaWhistleNodes=nodes;
}
// 鳴っている汽笛を止める（重ね鳴き防止とモードOFF時の消音用）
function toyaStopWhistle(){
  if(!toyaWhistleNodes)return;
  var ctx=toyaAudioCtx, now=ctx?ctx.currentTime:0;
  toyaWhistleNodes.forEach(function(n){
    try{ if(n.stop)n.stop(now); }catch(e){}
    try{ n.disconnect(); }catch(e){}
  });
  toyaWhistleNodes=null;
}
// 毎フレームの音の更新（animateToya から呼ぶ）。
// 走っているときだけ排気音を刻み、テンポと音量は速度に連動させる。
// 停車中は排気音を止め、かすかな蒸気の漏れ音だけにする。
function toyaUpdateAudio(dt){
  if(!toyaAudioCtx||!toyaHissGain)return;
  var t0=toyaAudioCtx.currentTime;
  if(!toyaOn||!toyaSoundOn){
    // モードOFF・音OFF：漏れ音も消す（排気音は鳴らさない）
    toyaHissGain.gain.setTargetAtTime(0,t0,0.2);
    toyaChuffAcc=0;
    return;
  }
  var running=toyaState==='run'&&!toyaPaused;
  if(running){
    // 漏れ音は消す
    toyaHissGain.gain.setTargetAtTime(0,t0,0.15);
    // 排気音の間隔：速度が速いほど短く（40m/s→0.5秒、80→0.25秒、160→0.125秒）
    var interval=20/TOYA_SPEED;
    // 音量：速いほど少し大きく
    var vol=0.22+(TOYA_SPEED/160)*0.25;
    toyaChuffAcc+=dt;
    while(toyaChuffAcc>=interval){
      toyaChuffAcc-=interval;
      var t=toyaAudioCtx.currentTime+0.02;
      // 強弱をつけてシュッポシュッポらしくする
      toyaPlayChuff(t,vol*(toyaChuffCount%2===0?1:0.75));
      // 4発ごとにレールの継ぎ目音（ガタンゴトンの2拍）
      if(toyaChuffCount%4===0){
        toyaPlayClack(t,vol*0.8,135);
        toyaPlayClack(t+0.13,vol*0.7,110);
      }
      toyaChuffCount++;
    }
  }else{
    // 停車中：かすかな蒸気の漏れ音（シュー）だけ
    toyaHissGain.gain.setTargetAtTime(0.018,t0,0.3);
    toyaChuffAcc=0;
  }
}
// 音ON／OFFボタンの表示を今の状態に合わせる
function toyaSyncSoundBtn(){
  var b=document.getElementById('toyaSound');
  if(b){
    b.textContent=toyaSoundOn?'🔊 音：ON':'🔇 音：OFF';
    b.classList.toggle('active',toyaSoundOn);
  }
}
function toyaToggleSound(){
  toyaSoundOn=!toyaSoundOn;
  toyaEnsureAudio(); // OFF→ONのとき音が出るようAudioContextを作る／再開する
  if(toyaAudioMaster)toyaAudioMaster.gain.setTargetAtTime(toyaSoundOn?0.9:0,toyaAudioCtx.currentTime,0.05);
  if(!toyaSoundOn)toyaStopWhistle();
  toyaSyncSoundBtn();
}
// テスト用：音の状態を外から読めるようにする
window.__toyaAudio={
  get ctxState(){return toyaAudioCtx?toyaAudioCtx.state:'none';},
  get soundOn(){return toyaSoundOn;},
  get chuffCount(){return toyaChuffCount;},
  get whistleCount(){return toyaWhistleCount;},
  get lastWhistleLong(){return toyaLastWhistleLong;},
  get chuffInterval(){return 20/TOYA_SPEED;},
  get running(){return toyaOn&&toyaState==='run'&&!toyaPaused;},
  whistle:function(long){toyaEnsureAudio();toyaWhistle(!!long);},
  setSound:function(on){if(on!==toyaSoundOn)toyaToggleSound();}
};
function toyaUpdateStatus(){
  var el=document.getElementById('toyaStatus'); if(!el)return;
  if(toyaPaused){el.textContent='⏸ 停車中です。「発車」を押すと再開します。';return;}
  if(toyaState==='dwell'){
    el.textContent='🚂 '+TOYA_STATIONS[toyaAt].name+'に停車中です。まもなく出発します。';
  }else{
    var t=toyaTarget>=0?TOYA_STATIONS[toyaTarget]:null;
    var from=TOYA_STATIONS[toyaAt];
    el.textContent=t?('🚂 '+from.name+'を出て、'+t.name+'へ向かっています。'):'🚂 走行中です。';
  }
}
function toyaArrive(idx){
  toyaAt=idx; toyaState='dwell'; toyaTarget=-1;
  toyaArrivedTerminus=(idx===0||idx===TOYA_STATIONS.length-1);
  var st=TOYA_STATIONS[idx];
  // 停車時間：ふつう3秒、始発の大田原は4秒、終点の黒羽は少し長めに6秒
  var dwellMs=idx===TOYA_STATIONS.length-1?6000:(idx===0?4000:3000);
  toyaDwellUntil=Date.now()+dwellMs;
  // 終点の黒羽に着いたときは、少し長めの汽笛を鳴らす
  if(idx===TOYA_STATIONS.length-1)toyaWhistle(true);
  var info=document.getElementById('toyaStationInfo');
  if(info)info.innerHTML='<strong>'+escapeHtml(st.name)+'</strong>（西那須野から'+st.km+'km）'+(st.approx?'（位置は概略）':'')+'<br>'+escapeHtml(st.note);
  toyaUpdateStatus();
}
function toyaDepart(){
  // 目標が未設定のときだけ決める。終点に着いていたら方向を反転して折り返す
  if(toyaTarget<0){
    if(toyaArrivedTerminus)toyaDir=-toyaDir;
    toyaTarget=toyaAt+toyaDir;
  }
  if(toyaTarget<0||toyaTarget>=TOYA_STATIONS.length){
    toyaTarget=-1; toyaState='dwell'; toyaDwellUntil=Date.now()+3000; return;
  }
  toyaState='run';
  toyaBurstUntil=Date.now()+1200; // 出発時は煙を多めに
  toyaWhistle(false); // 出発の汽笛
  toyaUpdateStatus();
}
// 進行方向で次に来る駅（無ければ -1）
function toyaNextAhead(){
  if(toyaDir>0){
    for(var i=0;i<TOYA_STATIONS.length;i++)
      if(TOYA_STATIONS[i].dist>toyaDist+1)return i;
  }else{
    for(var j=TOYA_STATIONS.length-1;j>=0;j--)
      if(TOYA_STATIONS[j].dist<toyaDist-1)return j;
  }
  return -1;
}
function toyaGoNext(){
  if(!toyaOn)return;
  if(toyaPaused){toyaPaused=false;toyaSyncStopBtn();}
  var cur=toyaNextAhead();
  if(cur<0){
    // 終点にいるときは折り返して次の駅へ向かう
    toyaDir=-toyaDir;
    cur=toyaNextAhead();
  }
  if(cur<0){
    var el=document.getElementById('toyaStatus');
    if(el)el.textContent='これ以上先へは行けません。';
    return;
  }
  toyaTarget=cur;
  if(toyaState==='dwell')toyaDepart();
  toyaUpdateStatus();
}
function toyaGoPrev(){
  if(!toyaOn)return;
  if(toyaPaused){toyaPaused=false;toyaSyncStopBtn();}
  // 進行方向を反転し、後ろの駅（来た駅）を目標にする
  toyaDir=-toyaDir;
  var cur=toyaNextAhead();
  if(cur<0){
    toyaDir=-toyaDir;
    var el=document.getElementById('toyaStatus');
    if(el)el.textContent='これ以上戻れません。';
    return;
  }
  toyaTarget=cur;
  if(toyaState==='dwell')toyaDepart();
  toyaUpdateStatus();
}
function toyaSyncStopBtn(){
  var b=document.getElementById('toyaStop');
  if(b)b.textContent=toyaPaused?'▶ 発車':'■ 停車';
}
function toyaToggleStop(){
  if(!toyaOn)return;
  toyaPaused=!toyaPaused;
  toyaSyncStopBtn();
  toyaUpdateStatus();
}
// ---- 速度切替とカメラ追従（Ver.20261210-15） ----
// 速度ボタン（ゆっくり40／ふつう80／はやい160 m/秒）を押して切り替える
function toyaSetSpeed(key){
  if(!TOYA_SPEEDS.hasOwnProperty(key))return;
  toyaSpeedKey=key; TOYA_SPEED=TOYA_SPEEDS[key];
  ['slow','normal','fast'].forEach(function(k){
    var b=document.getElementById('toyaSpeed'+k.charAt(0).toUpperCase()+k.slice(1));
    if(b)b.classList.toggle('active',k===key);
  });
}
// 追従ボタンの表示を今の状態に合わせる
function toyaSyncFollowBtn(){
  var b=document.getElementById('toyaFollow');
  if(b){b.textContent=toyaFollow?'📷 汽車を追う：ON':'📷 汽車を追う：OFF';b.classList.toggle('active',toyaFollow);}
}
// 追従のON／OFF。ONに戻したらすぐ汽車にくっつく
function toyaSetFollow(on){
  toyaFollow=!!on;
  if(toyaFollow)toyaFollowSnap=true;
  toyaSyncFollowBtn();
}
// ユーザーがカメラを直接操作したら追従をやめる（カメラをユーザーに返す）
function toyaFreeCamera(){if(toyaOn&&toyaFollow)toyaSetFollow(false);}
// カメラを汽車に追従させる（毎フレーム呼ぶ）。汽車の中心を画面の真ん中に置き、
// 進行方向から少し横へずらした3/4ビュー（参考画像と同じ見え方）にする。
function toyaUpdateFollowCamera(dt){
  if(!toyaOn||!toyaFollow||flatMode)return;
  var t=toyaTangentAt(toyaDist), sc=toyaScale;
  // 汽車の中心（機関車の少し後ろ。機関車＋客車2両の真ん中あたり）
  var cx=toyaLocoPos.x-t.x*toyaDir*26*sc;
  var cz=toyaLocoPos.z-t.z*toyaDir*26*sc;
  var cy=toyaLocoPos.y+10*sc;
  var az=toyaLocoYaw-toyaFollowAzOff;
  if(toyaFollowSnap){
    target.set(cx,cy,cz); dist=toyaFollowDist; polar=toyaFollowPolar; azimuth=az;
    toyaFollowSnap=false;
  }else{
    // なめらかに追う（方位はゆっくりめにし、曲がるときの急な振れを防ぐ）
    var k=1-Math.exp(-dt*8), ka=1-Math.exp(-dt*2.5);
    target.x+=(cx-target.x)*k; target.y+=(cy-target.y)*k; target.z+=(cz-target.z)*k;
    dist+=(toyaFollowDist-dist)*k;
    polar+=(toyaFollowPolar-polar)*k;
    var dAz=az-azimuth; dAz=Math.atan2(Math.sin(dAz),Math.cos(dAz));
    azimuth+=dAz*ka;
  }
  applyCamera();
}
// ---- モードのON／OFF ----
function setToyaMode(on){
  if(on===toyaOn)return;
  toyaOn=on;
  var btn=document.getElementById('toyaToggle');
  if(btn){
    btn.textContent=on?'🚂 東野鉄道モード OFF（線路と汽車を隠す）':'🚂 東野鉄道モード ON';
    btn.classList.toggle('active',on);
  }
  var ctl=document.getElementById('toyaControls'); if(ctl)ctl.hidden=!on;
  if(on){
    if(flatMode)setMode(false); // 東野鉄道モードは3Dで見る
    if(!toyaGroup)toyaBuildAll();
    toyaGroup.visible=true;
    toyaEnsureAudio(); // 音はユーザーのタップの中で作る／再開する
    // 大田原駅から出発（黒羽方面へ）
    toyaDist=0; toyaDir=1; toyaAt=0; toyaTarget=-1; toyaState='dwell';
    toyaArrivedTerminus=false;
    toyaDwellUntil=Date.now()+2500; toyaPaused=false; toyaSyncStopBtn();
    var st0=TOYA_STATIONS[0];
    var info=document.getElementById('toyaStationInfo');
    if(info)info.innerHTML='<strong>'+escapeHtml(st0.name)+'</strong>（西那須野から'+st0.km+'km）<br>'+escapeHtml(st0.note);
    toyaUpdateStatus();
    window.__labelsDirty=true;
    if(toyaFollow){
      // 追従ON（既定）は、すぐ汽車のそばへカメラを合わせる
      toyaPlaceTrain(0);
      toyaFollowSnap=true;
      toyaUpdateFollowCamera(0.016);
    }else{
      // 追従OFFのときは路線全体が見える視点へ飛ぶ（大田原〜黒羽の中間）
      var ax=TOYA_STATIONS[0].x,bx=TOYA_STATIONS[TOYA_STATIONS.length-1].x;
      var az=TOYA_STATIONS[0].z,bz=TOYA_STATIONS[TOYA_STATIONS.length-1].z;
      flyTo((ax+bx)/2,(az+bz)/2,15000,0.85);
    }
  }else{
    if(toyaGroup)toyaGroup.visible=false;
    toyaStopWhistle(); // モードOFF：汽笛を止める
    if(toyaHissGain&&toyaAudioCtx)toyaHissGain.gain.setTargetAtTime(0,toyaAudioCtx.currentTime,0.1);
    window.__labelsDirty=true;
  }
  renderLabels();
}
document.getElementById('toyaToggle').addEventListener('click',function(){setToyaMode(!toyaOn);});
document.getElementById('toyaNext').addEventListener('click',toyaGoNext);
document.getElementById('toyaPrev').addEventListener('click',toyaGoPrev);
document.getElementById('toyaStop').addEventListener('click',toyaToggleStop);
document.getElementById('toyaSpeedSlow').addEventListener('click',function(){toyaSetSpeed('slow');});
document.getElementById('toyaSpeedNormal').addEventListener('click',function(){toyaSetSpeed('normal');});
document.getElementById('toyaSpeedFast').addEventListener('click',function(){toyaSetSpeed('fast');});
document.getElementById('toyaFollow').addEventListener('click',function(){toyaSetFollow(!toyaFollow);});
document.getElementById('toyaWhistle').addEventListener('click',function(){toyaEnsureAudio();toyaWhistle(false);});
document.getElementById('toyaSound').addEventListener('click',toyaToggleSound);
// ---- 毎フレームの更新（メインループから呼ぶ） ----
function animateToya(now){
  if(!toyaOn||!toyaGroup)return;
  var dt=Math.min(0.1,(now-(toyaLastTs||now))/1000); toyaLastTs=now;
  // カメラ距離に合わせて汽車の大きさを変える（遠くからでも見えるよう）
  toyaScale=Math.max(0.5,Math.min(2.5,dist/5000));
  // 地形の強調・2D/3Dが変わったら線路を作り直す（高さがずれるため）
  if((toyaBuiltExag!==exaggeration||toyaBuiltFlat!==flatMode)&&now-(toyaLastRebuild||0)>300){
    toyaRebuildTrack(); toyaLastRebuild=now;
  }
  if(!toyaPaused){
    if(toyaState==='dwell'){
      if(now>=toyaDwellUntil)toyaDepart();
    }else{
      var nd=toyaDist+toyaDir*TOYA_SPEED*dt;
      if(toyaTarget>=0){
        var sd=TOYA_STATIONS[toyaTarget].dist;
        if((toyaDir>0&&nd>=sd)||(toyaDir<0&&nd<=sd)){
          toyaDist=sd; toyaArrive(toyaTarget);
        }else toyaDist=nd;
      }else{
        toyaDist=Math.max(0,Math.min(toyaTotal,nd));
      }
    }
  }else if(toyaState==='dwell'){
    // 停車ボタンで止めているあいだは、出発時刻も遅らせる
    toyaDwellUntil+=dt*1000;
  }
  toyaPlaceTrain(dt);
  toyaUpdateSmoke(now,dt);
  toyaUpdateAudio(dt); // 走行音・汽笛の更新（速度に連動した排気音など）
  toyaUpdateFollowCamera(dt); // 追従ONのときカメラが汽車を追いかける
}

window.__resetAllLayers=resetAllLayers;
window.__cloudDebug={
  showRain:function(url){rainFrames=[{label:'合成テスト',kind:'テスト',source:'合成',url:url}];showRainFrame(0);},
  showTyphoon:function(){typhoonPts=[{title:'合成台風',x:0,z:0,radiusKm:80,label:'テスト'}];typhoonIdx=0;drawTyphoon();},
  setCamera:function(x,y,z,d,pol,az){target.set(x,y,z);dist=d;polar=pol;azimuth=az;applyCamera();},
  setFlat:function(f){setMode(f);},
  tick:function(now){animateWeatherFx(now);},
  state:function(){
    var out={cloudBase:CLOUD_BASE,levels:RAIN_LEVELS.map(function(l){return l.h;}),flatMode:flatMode};
    if(rainVoxels){var a=rainVoxels.instanceMatrix.array,mn=1e18,mx=-1e18,mw=0;
      for(var i=0;i<rainVoxels.count;i++){mn=Math.min(mn,a[i*16+13]);mx=Math.max(mx,a[i*16+13]);mw=Math.max(mw,Math.abs(a[i*16]));}
      out.rain={count:rainVoxels.count,minCenterY:mn,maxCenterY:mx,maxPuffW:mw,visible:rainVoxels.visible};}
    if(rainStreaks){var sp=rainStreaks.geometry.attributes.position.array,smx=-1e18;
      for(var j=1;j<sp.length;j+=3)smx=Math.max(smx,sp[j]);out.streakMaxY=smx;
      out.streakSampleY=[sp[1],sp[7],sp[13],sp[19],sp[25]];}
    if(typhoonGroup){var ys=[];typhoonGroup.traverse(function(o){if(o.position&&o!==typhoonGroup)ys.push(Math.round(o.position.y));});
      out.typhoonYs=ys.filter(function(v,i){return ys.indexOf(v)===i;}).sort(function(p,q){return p-q;});}
    out.rainGroupY=rainGroup?rainGroup.position.y:null;out.dropCount=rainDrops.length;
    return out;
  }
};
window.__portedHooks={scene:scene,camera:camera,canvas:canvas,meta:M,lonLatToXZ:lonLatToXZ,groundY:groundY,elevAt:elevAt,flyTo:flyTo,screenRayGround:screenRayGround,escapeHtml:escapeHtml,hazardHtml:hazardHtml,nearestHtml:nearestHtml,fetchJson:fetchJson,fmtTime:fmtTime,overlayMeshes:overlayMeshes,cornerNW:cornerNW,cornerSE:cornerSE,worldW:worldW,worldH:worldH,terrain:{w:TW,h:TH,elev:elev},getTarget:function(){return target;},getDist:function(){return dist;},isFlat:function(){return flatMode;},applyCamera:applyCamera};
window.__mapReady=true;
window.__mapStats=M.counts;
})();
