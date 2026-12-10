/* 地図職人 〜大田原3D〜 Ver.20261210-12
   オンライン版 Ver.20261209-05 と災害シミュレーション栃木県版 Ver.20261207.1.00 から、
   大田原版と重複しない機能を移植したモジュール。
   基本はオフライン動作。写真地図・海の情報・全国検索などはオンライン時のみで、
   取得できない場合はその旨を表示し、地図自体はオフラインのまま使える。 */
(function(){
'use strict';
var H=window.__portedHooks, PD=window.PORTEDDATA;
if(!H||!PD)return;
var $=function(id){return document.getElementById(id);};
var esc=H.escapeHtml;
var group=new THREE.Group(); group.name='ported'; H.scene.add(group);
var timers=[];
function later(fn,ms){var t=setInterval(fn,ms);timers.push(t);return t;}
function clearGroup(){while(group.children.length){var o=group.children.pop();group.remove(o);if(o.geometry)o.geometry.dispose();}}
function fmt(n){return Math.round(n).toLocaleString('ja-JP');}
function distKm(lat1,lng1,lat2,lng2){var R=6371,dLa=(lat2-lat1)*Math.PI/180,dLo=(lng2-lng1)*Math.PI/180;
 var a=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLo/2)*Math.sin(dLo/2);
 return 2*R*Math.asin(Math.sqrt(a));}
function xz(lng,lat){return H.lonLatToXZ(lng,lat);}
function yAt(x,z){var inMap=x>=H.cornerNW[0]&&x<=H.cornerSE[0]&&z>=H.cornerNW[1]&&z<=H.cornerSE[1];
 return (inMap?H.groundY(x,z):0)+30;}
function circleMesh(lng,lat,rKm,color,op){
 var c=xz(lng,lat),pts=[],n=72;
 for(var i=0;i<=n;i++){var a=i/n*Math.PI*2;
  var lo=lng+rKm*Math.sin(a)/(111.32*Math.cos(lat*Math.PI/180)),la=lat+rKm*Math.cos(a)/111.32;
  var p=xz(lo,la);pts.push(new THREE.Vector3(p[0],yAt(p[0],p[1]),p[1]));}
 var geo=new THREE.BufferGeometry().setFromPoints(pts);
 var line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:color,transparent:true,opacity:0.95}));
 line.renderOrder=6;group.add(line);
 // 半透明の面（中心からの扇形）
 var verts=[c[0],yAt(c[0],c[1]),c[1]];
 pts.forEach(function(p){verts.push(p.x,p.y,p.z);});
 var idx=[];for(var j=1;j<pts.length;j++)idx.push(0,j,j+1>pts.length-1?1:j+1);
 var g2=new THREE.BufferGeometry();
 g2.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g2.setIndex(idx);
 var mesh=new THREE.Mesh(g2,new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide}));
 mesh.renderOrder=5;group.add(mesh);
 return line;
}
function polyMesh(lonlats,color,op){
 var shape=lonlats.map(function(p){var q=xz(p[0],p[1]);return new THREE.Vector2(q[0],-q[1]);});
 var geo=new THREE.ShapeGeometry(new THREE.Shape(shape));geo.rotateX(-Math.PI/2);
 var pos=geo.attributes.position;
 for(var i=0;i<pos.count;i++){pos.setY(i,yAt(pos.getX(i),pos.getZ(i)));}
 var mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide}));
 mesh.renderOrder=5;group.add(mesh);return mesh;
}
function lineLonLat(lonlats,color){
 var pts=lonlats.map(function(p){var q=xz(p[0],p[1]);return new THREE.Vector3(q[0],yAt(q[0],q[1])+20,q[1]);});
 var l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
  new THREE.LineBasicMaterial({color:color,transparent:true,opacity:0.95}));
 l.renderOrder=6;group.add(l);return l;
}
function pointsMesh(lonlats,color,size){
 var verts=[];lonlats.forEach(function(p){var q=xz(p[0],p[1]);verts.push(q[0],yAt(q[0],q[1])+40,q[1]);});
 var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 var m=new THREE.PointsMaterial({color:color,size:size||900,sizeAttenuation:true,transparent:true,opacity:0.9,depthWrite:false});
 var pts=new THREE.Points(g,m);pts.renderOrder=6;group.add(pts);return pts;
}
function flyLonLat(lng,lat,distKmV){
 var p=xz(lng,lat);H.flyTo(p[0],p[1],Math.max(3000,distKmV*1600),H.isFlat()?0.08:0.85);
}
/* ---- 地図クリック指定モード ---- */
var pickMode=null,pickPoint=null;
window.__portedPick=function(cx,cy){
 if(!pickMode)return false;
 var pt=H.screenRayGround(cx,cy);if(!pt)return true;
 var lng=H.meta.center[0]+pt.x/H.meta.kx,lat=H.meta.center[1]-pt.z/H.meta.kz;
 pickPoint=[lng,lat];
 var mode=pickMode;pickMode=null;
 if(mode==='meteor'){$('ptMetInfo').innerHTML='落下地点を指定しました（緯度 '+lat.toFixed(3)+'／経度 '+lng.toFixed(3)+'）。「計算して表示」を押してください。';}
 else if(mode==='typhoon'){$('ptTyHypoInfo').innerHTML='中心を指定しました（緯度 '+lat.toFixed(3)+'／経度 '+lng.toFixed(3)+'）。「風の範囲を表示」を押してください。';}
 else if(mode==='flood'){$('ptFlInfo').innerHTML='水の出どころを指定しました。「この範囲で計算」を押してください。';}
 else if(mode==='query'){runPointQuery(lng,lat,pt.x,pt.z);}
 return true;
};
function armPick(mode,infoId,msg){pickMode=mode;if(infoId)$(infoId).innerHTML=msg;}
window.__portedReset=function(){
 timers.forEach(clearInterval);timers=[];clearGroup();pickMode=null;
 ['ptPhoto','ptPale'].forEach(function(id){var e=$(id);if(e)e.checked=false;});
 removeTileOverlay();
 var q=$('ptQueryBtn');if(q){q.textContent='📍 地点クエリ：OFF';}
 document.querySelectorAll('#panel details').forEach(function(d){d.open=false;});
};

/* ================= 写真地図・淡色地図・ハザードタイル（オンライン時のみ） ================= */
var tileMesh=null;
function tileXY(lng,lat,z){var n=Math.pow(2,z);
 return [Math.floor((lng+180)/360*n),Math.floor((1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2*n)];}
function tileBounds(z,x,y){var n=Math.pow(2,z);
 function latOf(yy){return Math.atan(Math.sinh(Math.PI*(1-2*yy/n)))*180/Math.PI;}
 return [x/n*360-180,latOf(y+1),(x+1)/n*360-180,latOf(y)];} // w,s,e,n
function removeTileOverlay(){if(tileMesh){group.remove(tileMesh);tileMesh=null;}}
function showTileOverlay(urlTpl,z,opacity,infoId,label){
 removeTileOverlay();
 var b=H.meta.bbox,cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
 var t=tileXY(cx,cy,z),tiles=[],jobs=[];
 for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++)tiles.push([t[0]+dx,t[1]+dy]);
 var cv=document.createElement('canvas');cv.width=cv.height=768;
 var ctx=cv.getContext('2d');var loaded=0,failed=0;
 tiles.forEach(function(tt,i){
  jobs.push(new Promise(function(res){
   var img=new Image();img.crossOrigin='anonymous';
   img.onload=function(){ctx.drawImage(img,(i%3)*256,Math.floor(i/3)*256);loaded++;res();};
   img.onerror=function(){failed++;res();};
   img.src=urlTpl.replace('{z}',z).replace('{x}',tt[0]).replace('{y}',tt[1]);
  }));
 });
 $(infoId).textContent=label+'を取得中…（オンライン時のみ）';
 Promise.all(jobs).then(function(){
  if(!loaded){$(infoId).innerHTML=label+'を取得できませんでした（オフライン、または通信障害の可能性があります）。地図自体はオフラインのまま使えます。';return;}
  var nw=tileBounds(z,t[0]-1,t[1]-1),se=tileBounds(z,t[0]+1,t[1]+1);
  var pNW=xz(nw[0],nw[3]),pSE=xz(se[2],se[1]);
  var tex=new THREE.CanvasTexture(cv);tex.flipY=false;
  var geo=new THREE.PlaneGeometry(pSE[0]-pNW[0],pSE[1]-pNW[1],64,64);geo.rotateX(-Math.PI/2);
  var pos=geo.attributes.position,mx=(pNW[0]+pSE[0])/2,mz=(pNW[1]+pSE[1])/2;
  for(var i=0;i<pos.count;i++){var x=pos.getX(i)+mx,z2=pos.getZ(i)+mz;
   pos.setX(i,x);pos.setZ(i,z2);pos.setY(i,H.groundY(x,z2)+6);}
  tileMesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:opacity,depthWrite:false,side:THREE.DoubleSide}));
  tileMesh.renderOrder=3;group.add(tileMesh);
  $(infoId).innerHTML=label+'を表示しています（取得 '+loaded+'/9タイル'+(failed?'、失敗 '+failed+'タイル':'')+'）。出典：国土地理院（地理院タイル）。オフラインでは表示できません。';
 });
}
var HAZARD_TILES={
 floodL2:['洪水浸水想定（想定最大規模）','https://disaportaldata.gsi.go.jp/raster/01_flood_l2_shinsuishin_data/{z}/{x}/{y}.png'],
 floodL1:['洪水浸水想定（計画規模）','https://disaportaldata.gsi.go.jp/raster/01_flood_l1_shinsuishin_newlegend_data/{z}/{x}/{y}.png'],
 hightide:['高潮浸水想定','https://disaportaldata.gsi.go.jp/raster/03_hightide_l2_shinsuishin_data/{z}/{x}/{y}.png'],
 tsunami:['津波浸水想定','https://disaportaldata.gsi.go.jp/raster/04_tsunami_newlegend_data/{z}/{x}/{y}.png'],
 dosekiryu:['土砂災害警戒区域（土石流）','https://disaportaldata.gsi.go.jp/raster/05_dosekiryukeikaikuiki/{z}/{x}/{y}.png'],
 kyukeisha:['土砂災害警戒区域（急傾斜地）','https://disaportaldata.gsi.go.jp/raster/05_kyukeishakeikaikuiki/{z}/{x}/{y}.png'],
 jisuberi:['土砂災害警戒区域（地すべり）','https://disaportaldata.gsi.go.jp/raster/05_jisuberikeikaikuiki/{z}/{x}/{y}.png']
};

/* ================= 海の情報（オンライン時のみ） ================= */
function loadSea(){
 var coast=$('ptSeaPoint').value.split(',');var lat=parseFloat(coast[0]),lng=parseFloat(coast[1]);
 $('ptSeaInfo').textContent='海の情報を取得中…（オンライン時のみ）';
 var out=[];
 H.fetchJson('https://www.jma.go.jp/bosai/tsunami/data/list.json').then(function(list){
  if(!list||!list.length)out.push('津波警報・注意報：発表情報はありません。');
  else{var q=list[0];var recent=(Date.now()-new Date(q.rdt).getTime())<24*3600*1000;
   out.push(recent?'津波情報（最新発表）：'+esc(q.ttl||'')+' '+H.fmtTime(q.rdt)+' 震源 '+esc(q.anm||'')+' M'+esc(q.mag||'')+'。気象庁公式ページで対象地域を必ず確認してください。'
    :'津波警報・注意報：直近24時間以内の発表はありません。（最新発表：'+H.fmtTime(q.rdt)+' '+esc(q.ttl||'')+'）');}
 }).catch(function(){out.push('津波警報・注意報：取得できませんでした（オフライン／通信障害の可能性があります）。');})
 .then(function(){
  return H.fetchJson('https://marine-api.open-meteo.com/v1/marine?latitude='+lat+'&longitude='+lng+
   '&current=wave_height,wave_direction,wave_period,sea_surface_temperature&timezone=Asia%2FTokyo')
  .then(function(j){var c=j.current||{};
   if(c.wave_height==null)out.push('波浪・海面水温：この地点の海上データはありません。');
   else out.push('波浪・海面水温（'+$('ptSeaPoint').selectedOptions[0].textContent+'付近・予報値）：波高 '+c.wave_height+'m／波周期 '+c.wave_period+'秒／波向 '+c.wave_direction+'°／海面水温 '+(c.sea_surface_temperature==null?'—':c.sea_surface_temperature+'℃')+'（'+H.fmtTime(c.time)+'）');
  }).catch(function(){out.push('波浪・海面水温：取得できませんでした（オフライン／通信障害の可能性があります）。');});
 }).then(function(){
  out.push('出典：気象庁（津波情報）、Open-Meteo Marine（予報値）。潮位は無料で安定した公開APIが無いため気象庁 潮位表へのリンクのみです。大田原市は内陸のため、津波・高潮の浸水想定は市内にはありません（沿岸部へ行く際の参考用）。');
  $('ptSeaInfo').innerHTML=out.join('<br>');
 });
}

/* ================= 全国住所検索（オンライン時のみ） ================= */
function doNationSearch(){
 var q=$('ptSearchInput').value.trim();if(!q)return;
 $('ptSearchResults').innerHTML='検索中…（オンライン時のみ）';
 H.fetchJson('https://msearch.gsi.go.jp/address-search/AddressSearch?q='+encodeURIComponent(q))
 .then(function(list){
  if(!list.length){$('ptSearchResults').textContent='見つかりませんでした。';return;}
  $('ptSearchResults').innerHTML='';
  list.slice(0,8).forEach(function(f){
   var b=document.createElement('button');b.type='button';b.textContent=f.properties.title;
   b.onclick=function(){var c=f.geometry.coordinates;
    var b2=H.meta.bbox;
    if(c[0]>=b2[0]&&c[0]<=b2[2]&&c[1]>=b2[1]&&c[1]<=b2[3])flyLonLat(c[0],c[1],3);
    else $('ptSearchResults').innerHTML=esc(f.properties.title)+'（緯度 '+c[1].toFixed(4)+'／経度 '+c[0].toFixed(4)+'）は大田原市の地図データ範囲外です。オフライン版は大田原市のみ収録のため、地図表示はできません。';
   };
   $('ptSearchResults').appendChild(b);
  });
 }).catch(function(){$('ptSearchResults').textContent='検索できませんでした（オフライン／通信障害の可能性があります）。市内の検索は「場所を検索」からオフラインで使えます。';});
}

/* ================= 隕石衝突シミュレーション（オフライン計算） ================= */
var popCells=null;
function popAt(lng,lat,radii){
 if(!popCells){popCells=[];var P=PD.pop;
  P.cells.forEach(function(c){popCells.push([P.lng0+(c[0]%P.nx+0.5)*P.d,P.lat1-(Math.floor(c[0]/P.nx)+0.5)*P.d,c[1]]);});}
 var sums=radii.map(function(){return 0;});
 popCells.forEach(function(c){var d=distKm(lat,lng,c[1],c[0]);
  radii.forEach(function(r,j){if(d<=r)sums[j]+=c[2];});});
 return sums;
}
var MET_PRESETS={tokyo:{d:200,v:17,a:45,rho:2700,pt:[139.77,35.55]},
 chelyabinsk:{d:19,v:19,a:18,rho:2700,pt:[61.4,55.15]},
 tunguska:{d:60,v:15,a:35,rho:2700,pt:[101.9,60.9]},
 chicxulub:{d:10000,v:20,a:45,rho:2700,pt:[-89.5,21.4]}};
function runMeteor(){
 var pt=pickPoint||[H.meta.center[0],H.meta.center[1]];
 var L=parseFloat($('ptMetD').value)||200,v=(parseFloat($('ptMetV').value)||17)*1000;
 var ang=(parseFloat($('ptMetA').value)||45)*Math.PI/180,rhoI=parseFloat($('ptMetRho').value)||2700;
 var rhoT=2650,g=9.81,E=Math.PI/12*rhoI*Math.pow(L,3)*v*v,mt=E/4.184e15;
 var Dtc=1.161*Math.pow(rhoI/rhoT,1/3)*Math.pow(L,0.78)*Math.pow(v,0.44)*Math.pow(g,-0.22)*Math.pow(Math.sin(ang),1/3);
 var Dfin=Dtc<3200?1.25*Dtc:1.17*Math.pow(Dtc,1.13)/Math.pow(3200,0.13);
 var Rf=0.002*Math.pow(E,1/3);
 var horizon=Math.sqrt(2*6371000*Math.max(Rf,100))/1000;
 var Rth=Math.min(0.055*Math.pow(E,1/3)/1000,horizon);
 var cw=Math.pow(E/4.184e6,1/3),R20=10.5*cw/1000,R5=22*cw/1000,R1=55*cw/1000;
 var M=0.67*Math.log10(E)-5.87,R6=Math.pow(10,0.48*M-1.75),R5w=R6*2.2;
 clearGroup();
 var zones=[{r:Math.max(Dfin/2000,Rf/1000),label:'クレーター・火球',color:0x7f1d1d,op:0.55},
  {r:Rth,label:'熱放射',color:0xdc2626,op:0.32},{r:R20,label:'爆風20kPa',color:0xf97316,op:0.30},
  {r:R5,label:'爆風5kPa',color:0xfacc15,op:0.26},{r:R1,label:'爆風1kPa',color:0xfde68a,op:0.20},
  {r:R6,label:'地震動 震度6弱程度',color:0x7c3aed,op:0.18},{r:R5w,label:'地震動 震度5弱程度',color:0xa78bfa,op:0.14}]
  .filter(function(z){return z.r>0.05;}).sort(function(a,b){return b.r-a.r;});
 zones.forEach(function(z){circleMesh(pt[0],pt[1],Math.min(z.r,3000),z.color,z.op);});
 var radii=[Math.max(Dfin/2000,Rf/1000),Rth,R20,R5,R1],pops=popAt(pt[0],pt[1],radii);
 function band(i){return i===0?pops[0]:pops[i]-pops[i-1];}
 var casLo=band(0)+band(1)*0.10+band(2)*0.05+band(3)*0.001;
 var casHi=band(0)+band(1)*0.30+band(2)*0.20+band(3)*0.01;
 $('ptMetInfo').innerHTML='<b>計算結果</b>（緯度 '+pt[1].toFixed(3)+'／経度 '+pt[0].toFixed(3)+'）<br>'+
  'エネルギー：約 '+(mt>=1000?fmt(mt/1000)+' ギガトン':mt>=1?mt.toFixed(1)+' メガトン':(mt*1000).toFixed(1)+' キロトン')+'（TNT換算）<br>'+
  'クレーター直径：約 '+(Dfin>=1000?(Dfin/1000).toFixed(1)+' km':fmt(Dfin)+' m')+'／火球半径：約 '+(Rf>=1000?(Rf/1000).toFixed(1)+' km':fmt(Rf)+' m')+'<br>'+
  '熱放射 〜'+fmt(Rth)+'km／爆風20kPa 〜'+fmt(R20)+'km／5kPa 〜'+fmt(R5)+'km／1kPa 〜'+fmt(R1)+'km<br>'+
  '地震の規模：M'+M.toFixed(1)+' 相当（震度6弱程度 〜'+fmt(R6)+'km、5弱程度 〜'+fmt(R5w)+'km）<br>'+
  '<b>範囲内の人口（曝露人口・WorldPop 2020）</b>：火球内 約'+fmt(pops[0])+'人／熱放射内 約'+fmt(pops[1])+'人／20kPa内 約'+fmt(pops[2])+'人／5kPa内 約'+fmt(pops[3])+'人／1kPa内 約'+fmt(pops[4])+'人<br>'+
  '<b>人的被害の粗い推計</b>：死者 約'+fmt(casLo)+'〜'+fmt(casHi)+'人（仮定に基づく概算。不確実性が非常に大きい）<br>'+
  '<span class="small">Collins et al. (2005) Earth Impact Effects Program 等の公開スケーリング式による教育用の概算です。公式の予測・警報ではありません。円は半径3,000kmで描画を打ち切ります。落下地点が大田原市外の場合、背景地図は表示されません（範囲の円のみ）。</span>';
 flyLonLat(pt[0],pt[1],Math.min(Math.max(R1,R5w),800));
}

/* ================= 台風シミュレーション（過去再現・想定） ================= */
function tyFrame(f){
 var T=PD.typhoons[$('ptTySel').value];if(!T)return;
 var P=T.points,i=Math.min(P.length-1,Math.floor(f)),fr=Math.min(1,Math.max(0,f-i));
 var a=P[i],b=P[Math.min(P.length-1,i+1)];
 var lat=a[1]+(b[1]-a[1])*fr,lng=a[2]+(b[2]-a[2])*fr;
 clearGroup();
 lineLonLat(P.map(function(p){return [p[2],p[1]];}),0x1565c0);
 // 暴風域・強風域（長半径km、記録がある場合）
 if(a[5])circleMesh(lng,lat,a[5],0xfacc15,0.18);
 if(a[6])circleMesh(lng,lat,a[6],0xdc2626,0.25);
 pointsMesh([[lng,lat]],0xdc2626,2500);
 $('ptTyStep').max=P.length-1;$('ptTyStep').value=i;
 $('ptTyInfo').innerHTML='<b>'+esc(T.name)+'</b><br>'+esc(String(a[0]).replace('T',' ').replace('Z',' UTC'))+
  '／中心 緯度'+lat.toFixed(1)+' 経度'+lng.toFixed(1)+'／中心気圧 '+(a[3]||'—')+'hPa'+
  (a[4]?'／最大風速 '+a[4]+'m/s':'')+(a[6]?'／暴風域 半径約'+a[6]+'km':'')+(a[5]?'／強風域 半径約'+a[5]+'km':'')+
  '<br><span class="small">出典：気象庁（RSMC東京）台風ベストトラック。暴風域・強風域は公表値の長半径を円で近似。1959年は中心気圧のみ公表。</span>';
}
function runTyHypo(){
 var pt=pickPoint||[H.meta.center[0],H.meta.center[1]];
 var pres=parseFloat($('ptTyPres').value)||950,rmax=parseFloat($('ptTyRmax').value)||60;
 var vmax=Math.max(10,Math.sqrt(Math.max(0,1013-pres))*3.2); // 簡易推定
 function radiusFor(vt){ // 風速分布の簡易モデル v(r)=vmax*(rmax/r)^0.6 (r>rmax)
  if(vmax<=vt)return 0;return rmax*Math.pow(vmax/vt,1/0.6);}
 var r25=radiusFor(25),r15=radiusFor(15);
 clearGroup();
 if(r15)circleMesh(pt[0],pt[1],r15,0xfacc15,0.18);
 if(r25)circleMesh(pt[0],pt[1],r25,0xdc2626,0.25);
 pointsMesh([pt],0xdc2626,2500);
 $('ptTyHypoInfo').innerHTML='中心気圧 '+pres+'hPa から最大風速 約'+vmax.toFixed(0)+'m/s と推定。<br>'+
  '暴風域（25m/s以上）の目安：半径 約'+fmt(r25)+'km／強風域（15m/s以上）：半径 約'+fmt(r15)+'km<br>'+
  '<span class="small">簡易モデルによる模式表示です。実際の風は地形・非対称性で大きく変わります。公式情報は気象庁の台風情報を確認してください。</span>';
 flyLonLat(pt[0],pt[1],Math.max(r15,80));
}

/* ================= 火山噴火シミュレーション（降灰） ================= */
function volcanoList(){
 var list=[],seen={};
 (PD.pref.volcanoes||[]).forEach(function(v){if(!seen[v.name]){seen[v.name]=1;list.push([v.name,v.summit[0],v.summit[1]]);}});
 PD.majorVolcanoes.forEach(function(v){if(!seen[v[0]]){seen[v[0]]=1;list.push(v);}});
 return list;
}
function volDraw(growth){
 var v=$('ptVoSel').value.split('|'),lng=parseFloat(v[0]),lat=parseFloat(v[1]),name=v[2];
 var colH=parseFloat($('ptVoH').value),wind=parseFloat($('ptVoWind').value),
     dir=parseFloat($('ptVoDir').value),dur=parseFloat($('ptVoDur').value);
 var colF=0.55+colH/30000,L=Math.max(0.5,wind*dur*3.6*colF*growth);
 var az=dir*Math.PI/180,ux=Math.sin(az),uy=Math.cos(az),px=Math.cos(az),py=-Math.sin(az);
 var w0=0.8+colH/6000;
 function poly(scale){
  var pts=[],steps=14,Ls=L*scale;
  for(var i=0;i<=steps;i++){var t=i/steps,cx=ux*Ls*t,cy=uy*Ls*t;
   var hw=(w0*Math.sqrt(scale)+t*Ls*0.21)*(1-t*0.25);
   pts.push([lng+(cx+px*hw)/(111.32*Math.cos(lat*Math.PI/180)),lat+(cy+py*hw)/111.32]);}
  for(var j=steps;j>=0;j--){var t2=j/steps,cx2=ux*Ls*t2,cy2=uy*Ls*t2;
   var hw2=(w0*Math.sqrt(scale)+t2*Ls*0.21)*(1-t2*0.25);
   pts.push([lng+(cx2-px*hw2)/(111.32*Math.cos(lat*Math.PI/180)),lat+(cy2-py*hw2)/111.32]);}
  return pts;
 }
 clearGroup();
 polyMesh(poly(1.0),0xa1887f,0.30);polyMesh(poly(0.62),0x795548,0.38);polyMesh(poly(0.34),0x4e342e,0.45);
 pointsMesh([[lng,lat]],0xdc2626,2000);
 var dirs=['北','北東','東','南東','南','南西','西','北西'];
 $('ptVoInfo').innerHTML='<b>'+esc(name)+'</b>：噴煙柱 '+fmt(colH)+'m／風 '+wind+'m/s（'+dirs[Math.round(dir/45)%8]+'へ）／'+dur+'時間<br>'+
  '灰の到達距離の目安：約 '+fmt(wind*dur*3.6*colF)+' km（風下）。内側から 降灰量 多い／中程度／少ない の模式範囲です。<br>'+
  '<span class="small">ガウスプルーム型の簡易モデルによる教育用の目安。気象庁の降灰予報ではありません。</span>';
 if(growth>=1)flyLonLat(lng+ux*L/2/(111.32*Math.cos(lat*Math.PI/180)),lat+uy*L/2/111.32,Math.max(L,30));
}

/* ================= 大洪水シミュレーション（オフライン地形から計算） ================= */
function runBigFlood(level){
 var T=H.terrain,W=T.w,Hh=T.h,elev=T.elev;
 var flooded=new Uint8Array(W*Hh),q=new Int32Array(W*Hh),qh=0,qt=0;
 function seed(i){if(!flooded[i]&&elev[i]<=level){flooded[i]=1;q[qt++]=i;}}
 if($('ptFlSrc').value==='point'&&pickPoint){
  var fx=(pickPoint[0]-H.meta.bbox[0])/(H.meta.bbox[2]-H.meta.bbox[0]);
  var fy=(H.meta.bbox[3]-pickPoint[1])/(H.meta.bbox[3]-H.meta.bbox[1]);
  if(fx>=0&&fx<=1&&fy>=0&&fy<=1)seed(Math.floor(fy*Hh)*W+Math.floor(fx*W));
 }else{
  // 川・低地の出どころ：標高が水位以下の縁辺と河川沿い低地を種にする代わりに、
  // 市内の最低標高付近（那珂川沿い）から連結する低地を計算
  var minE=1e9;for(var i=0;i<elev.length;i++)if(elev[i]<minE)minE=elev[i];
  for(var j=0;j<elev.length;j++)if(elev[j]<=Math.min(level,minE+2))seed(j);
 }
 while(qh<qt){var c=q[qh++],cx=c%W,cy=(c/W)|0;
  if(cx>0)seed(c-1);if(cx<W-1)seed(c+1);if(cy>0)seed(c-W);if(cy<Hh-1)seed(c+W);}
 var cv=document.createElement('canvas');cv.width=W;cv.height=Hh;
 var ctx=cv.getContext('2d'),img=ctx.createImageData(W,Hh),d=img.data,cnt=0,maxD=0;
 for(var k=0;k<W*Hh;k++){if(!flooded[k])continue;
  var dep=level-elev[k];cnt++;if(dep>maxD)maxD=dep;
  var col=dep<0.5?[165,220,255]:dep<1?[110,190,255]:dep<2?[60,150,250]:dep<4?[30,110,235]:[10,70,200];
  d[k*4]=col[0];d[k*4+1]=col[1];d[k*4+2]=col[2];d[k*4+3]=205;}
 ctx.putImageData(img,0,0);
 clearGroup();
 var tex=new THREE.CanvasTexture(cv);tex.flipY=false;
 var geo=new THREE.PlaneGeometry(H.worldW,H.worldH,128,128);geo.rotateX(-Math.PI/2);
 var pos=geo.attributes.position,mx=(H.cornerNW[0]+H.cornerSE[0])/2,mz=(H.cornerNW[1]+H.cornerSE[1])/2;
 for(var m=0;m<pos.count;m++){var x=pos.getX(m)+mx,z=pos.getZ(m)+mz;
  pos.setX(m,x);pos.setZ(m,z);pos.setY(m,H.groundY(x,z)+8);}
 var mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:0.92,depthWrite:false,side:THREE.DoubleSide}));
 mesh.renderOrder=4;group.add(mesh);
 var cellKmX=(H.meta.bbox[2]-H.meta.bbox[0])*111.32*Math.cos(36.87*Math.PI/180)/W;
 var cellKmY=(H.meta.bbox[3]-H.meta.bbox[1])*111.32/Hh;
 $('ptFlInfo').innerHTML='水位（標高）'+level+' m：浸水面積の目安 約 '+(cnt*cellKmX*cellKmY).toFixed(1)+' km²／最大の深さ 約 '+maxD.toFixed(1)+' m<br>'+
  '<span class="small">同梱の標高データ（オフライン）による静的バスタブモデル（連結性つき）。流れ・堤防・排水・建物の抵抗は計算していません。避難判断は公式ハザードマップと警報に従ってください。</span>';
}

/* ================= 過去の災害再現カタログ ================= */
var INT_LABEL={1:'1',2:'2',3:'3',4:'4',5:'5（当時）',5.1:'5弱',5.5:'5強',6:'6（当時）',6.1:'6弱',6.5:'6強',7:'7'};
var INT_COLOR=function(v){return v>=7?'#a21caf':v>=6.5?'#991b1b':v>=6?'#dc2626':v>=5.5?'#ea580c':v>=5?'#f97316':v>=4?'#eab308':v>=3?'#22c55e':v>=2?'#3b82f6':'#93c5fd';};
function pastShow(idx){
 var key=$('ptPastSel').value;
 if(key==='ty1959'||key==='ty2019'){$('ptTySel').value=key==='ty1959'?'5915':'1919';tyFrame(0);
  $('ptPastInfo').innerHTML='台風シミュレーションで再現します。下の台風の時刻スライダー／再生を使ってください。';return;}
 var cat=PD.quakes.events[key];if(!cat||!cat.length)return;
 idx=Math.max(0,Math.min(cat.length-1,idx));var ev=cat[idx];
 clearGroup();
 var byColor={};
 ev.st.forEach(function(s){var st=PD.quakes.stations[s[0]];if(!st)return;
  var c=INT_COLOR(s[1]);(byColor[c]=byColor[c]||[]).push([st[1],st[0]]);});
 Object.keys(byColor).forEach(function(c){pointsMesh(byColor[c],new THREE.Color(c).getHex(),1400);});
 pointsMesh([[ev.lon,ev.lat]],0x000000,3500);
 if(key==='tohoku2011'&&$('ptPastTsu').checked){
  pointsMesh(PD.tsu2011.points,0x1565c0,900);
 }
 $('ptPastStep').max=cat.length-1;$('ptPastStep').value=idx;
 var stMax=ev.st.reduce(function(a,s){return Math.max(a,s[1]);},0);
 $('ptPastInfo').innerHTML='<b>'+esc(ev.name||'地震')+'</b><br>'+esc(String(ev.t).replace('T',' '))+' 発生／'+
  (ev.magt==='W'?'Mw':'M')+Number(ev.mag).toFixed(1)+'／深さ '+ev.dep+'km／最大震度 '+(INT_LABEL[stMax]||stMax)+
  '／観測地点 '+ev.st.length+' 地点'+(ev.main?'（本震）':'（余震）')+'（'+(idx+1)+' / '+cat.length+' 件目）<br>'+
  '<span class="small">気象庁「震度データ」の観測記録そのものの表示です（独自計算ではありません）。黒い点が震央。'+
  (key==='tohoku2011'?'青い点は福島県沿岸の津波浸水範囲（国土地理院調査メッシュ中心点・間引き）。':'')+
  '大田原市外は背景地図が無いため、観測点の分布のみ表示されます。</span>';
 flyLonLat(ev.lon,ev.lat,key==='tohoku2011'?700:350);
}

/* ================= 地点クエリ総括・県版データ ================= */
function runPointQuery(lng,lat,x,z){
 var tochigi=PD.pref.prefs.tochigi;
 var scen=(tochigi.scenarios||[]).map(function(s){
  var r=s.rows&&s.rows['大田原市'];return r?esc(s.name)+'：大田原市 全壊等 '+fmt(r[0])+'棟／半壊等 '+fmt(r[1])+'棟':null;
 }).filter(Boolean).join('<br>');
 $('ptQueryInfo').innerHTML='<b>地点クエリ総括</b>（緯度 '+lat.toFixed(5)+'／経度 '+lng.toFixed(5)+'）<br>'+
  '標高：約 '+fmt(H.elevAt(x,z))+' m'+H.hazardHtml(lng,lat)+H.nearestHtml(x,z)+
  '<div class="small"><b>栃木県地震被害想定（大田原市分）</b><br>'+scen+'</div>'+
  '<div class="small">2011年実績震度（大田原市）：6強（湯津上）／2019年台風19号被害は県版データ表を参照。浸水深は同梱ハザード格子（約32m）による目安です。</div>';
}
function prefTableHtml(title,rows,cols){
 var h='<b>'+esc(title)+'</b><div style="max-height:260px;overflow:auto"><table class="ptTable"><tr><th>市町村</th>'+
  cols.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr>';
 rows.forEach(function(r){h+='<tr><td>'+esc(r[0])+'</td>'+r[1].map(function(v){return '<td>'+(v==null?'—':(typeof v==='number'?fmt(v):esc(v)))+'</td>';}).join('')+'</tr>';});
 return h+'</table></div>';
}
function showPrefScenario(){
 var p=PD.pref.prefs[$('ptPrefSel').value];if(!p)return;
 var sel=$('ptPrefScen');sel.innerHTML='';
 (p.scenarios||[]).forEach(function(s,i){var o=document.createElement('option');o.value=i;o.textContent=s.name;sel.appendChild(o);});
 drawPrefScenario();
}
function drawPrefScenario(){
 var p=PD.pref.prefs[$('ptPrefSel').value];if(!p)return;
 var s=(p.scenarios||[])[parseInt($('ptPrefScen').value||'0',10)];if(!s)return;
 var rows=Object.keys(s.rows||{}).map(function(k){return [k,s.rows[k]];})
  .sort(function(a,b){return (b[1][0]||0)-(a[1][0]||0);});
 $('ptPrefInfo').innerHTML='<div class="small">出典：'+esc(p.survey||p.pref)+'。想定（シナリオ）であり実績ではありません。</div>'+
  prefTableHtml(p.pref+'「'+s.name+'」市町村別（全壊等／半壊等・棟）',rows,['全壊等','半壊等']);
}
function showPrefRecord(kind){
 var p=PD.pref.prefs[$('ptPrefSel').value];if(!p||!p.events)return;
 if(kind==='2011'){
  var rows=Object.keys(p.events.eq2011||{}).map(function(k){return [k,[p.events.eq2011[k]]];});
  $('ptPrefInfo').innerHTML=prefTableHtml(p.pref+' 2011年 実績震度（市町村別）',rows,['最大震度'])+
   '<div class="small">'+esc(p.events.eq2011note||'気象庁の震度観測点の最大震度を市町村ごとに集計した実績記録です。')+'</div>';
 }else{
  var d=(p.events.ty2019&&p.events.ty2019.damage)||{};
  var rows2=Object.keys(d).map(function(k){return [k,d[k]];});
  var tl=((p.events.ty2019&&p.events.ty2019.timeline)||[]).map(function(x){return esc(x.join(' '));}).join('<br>');
  $('ptPrefInfo').innerHTML=prefTableHtml(p.pref+' 2019年 台風19号 被害（市町村別）',rows2,['人的被害','住家被害等','その他'])+
   (p.events.ty2019&&p.events.ty2019.summary?'<div class="small">'+esc(p.events.ty2019.summary)+'</div>':'')+
   (tl?'<div class="small"><b>経過</b><br>'+tl+'</div>':'')+
   '<div class="small">各県公表の災害記録の転記です。項目の定義は県により異なる場合があります。</div>';
 }
}
function showVolcanoRings(){
 clearGroup();
 var html='<b>火山の想定範囲（気象庁の噴火警戒レベル判定基準・模式円）</b><br>';
 (PD.pref.volcanoes||[]).forEach(function(v){
  (v.rings||[]).forEach(function(r,i){circleMesh(v.summit[0],v.summit[1],r[0],[0xdc2626,0xf97316,0xfacc15][i%3],0.16);});
  html+=esc(v.name)+'：'+(v.rings||[]).map(function(r){return '半径'+r[0]+'km '+esc(r[1]);}).join('／')+'<br>';
 });
 $('ptPrefInfo').innerHTML=html+'<span class="small">模式円です。実際の想定範囲は地形・火口位置で変わります。</span>';
}

/* ================= 災害シミュレーション栃木県版の取り込み ================= */
function showSaigai(kind){
 var info=$('ptSaigaiInfo');
 if(kind==='scenarios'){
  var sel=$('ptSaigaiScen');var s=PD.saigaiScenarios.scenarios[parseInt(sel.value||'0',10)];
  var rows=Object.keys(s.rows).map(function(k){var r=s.rows[k];
   return [k,[r.liq[0],r.shake[0],r.slope[0],r.total[0],r.total[1]]];})
   .sort(function(a,b){return b[1][3]-a[1][3];});
  info.innerHTML='<div class="small">栃木県「令和7・8年度地震被害想定調査」（災害シミュレーション栃木県版から取り込み）。'+esc(s.case||'')+'</div>'+
   prefTableHtml(s.name+' 市町村別建物被害（全壊等・棟の内訳）',rows,['液状化','揺れ','斜面','合計 全壊等','合計 半壊等']);
 }else if(kind==='eq2011'){
  var e=PD.saigaiEvents.eq2011;
  var rows2=Object.keys(e.intensity).map(function(k){return [k,[e.intensity[k]]];});
  info.innerHTML='<b>'+esc(e.title)+'</b>（'+esc(e.date)+'／'+esc(e.mag)+'）'+
   prefTableHtml('市町別 実績震度（震度コード）',rows2,['震度コード'])+
   '<div class="small">'+esc(e.note||'')+'</div>';
 }else if(kind==='ty2019'){
  var t=PD.saigaiEvents.ty2019;
  var rows3=Object.keys(t.damage).map(function(k){return [k,t.damage[k]];});
  var tl=(t.timeline||[]).map(function(x){return esc(Array.isArray(x)?x.join(' '):String(x));}).join('<br>');
  info.innerHTML='<b>'+esc(t.title)+'</b>（'+esc(t.date)+'）'+
   prefTableHtml('市町別 被害',rows3,['人的被害','住家被害等','その他'])+
   (tl?'<div class="small"><b>経過</b><br>'+tl+'</div>':'')+
   '<div class="small">'+esc(t.note||'栃木県公表資料に基づく記録です。')+'</div>';
 }else if(kind==='hazard'){
  info.innerHTML='<b>栃木県全域ハザードの概要</b>（災害シミュレーション栃木県版）<br>'+
   '・洪水浸水想定区域：那珂川・利根川水系（計画規模／想定最大規模）、旧公示区域（鬼怒川・渡良瀬川ほか、深さ区分なし）<br>'+
   '・土砂災害警戒区域：急傾斜地の崩壊 7,709区域／土石流 3,927区域／地すべり 255区域（特別警戒区域の区別は元データに含まれません）<br>'+
   '・那須岳火山ハザード：公表数値に基づく模式図（本アプリの「那須岳火山ハザード（模式図）」レイヤーと同じ）<br>'+
   '<span class="small">県全域の地図データ（約48MB）は重いため取り込まず、大田原市分は同梱ハザードレイヤーで表示します。出典：国土数値情報 A31、栃木県オープンデータ（BODIK）ほか。</span>';
 }
}

/* ================= 初期化・イベント ================= */
function init(){
 // 台風選択肢
 var tySel=$('ptTySel');
 Object.keys(PD.typhoons).reverse().forEach(function(k){
  var o=document.createElement('option');o.value=k;o.textContent=PD.typhoons[k].name;tySel.appendChild(o);});
 tySel.value='1919';
 tySel.addEventListener('change',function(){tyFrame(0);});
 $('ptTyStep').addEventListener('input',function(e){tyFrame(parseFloat(e.target.value));});
 $('ptTyPlay').addEventListener('click',function(){
  var T=PD.typhoons[tySel.value],f=0;
  var t=later(function(){tyFrame(f);f+=0.4;if(f>=T.points.length){clearInterval(t);}},300);
 });
 $('ptTyClear').addEventListener('click',function(){clearGroup();$('ptTyInfo').textContent='台風表示を消しました。';});
 $('ptTyHypoPick').addEventListener('click',function(){armPick('typhoon','ptTyHypoInfo','地図をクリックして台風の中心を指定してください。');});
 $('ptTyHypoRun').addEventListener('click',runTyHypo);
 // 火山
 var voSel=$('ptVoSel');
 volcanoList().forEach(function(v){var o=document.createElement('option');
  o.value=v[1]+'|'+v[2]+'|'+v[0];o.textContent=v[0];voSel.appendChild(o);});
 $('ptVoRun').addEventListener('click',function(){volDraw(1);});
 $('ptVoPlay').addEventListener('click',function(){var g=0.05;
  var t=later(function(){volDraw(g);g+=0.08;if(g>1){clearInterval(t);volDraw(1);}},350);});
 $('ptVoClear').addEventListener('click',function(){clearGroup();$('ptVoInfo').textContent='降灰表示を消しました。';});
 // 隕石
 $('ptMetPreset').addEventListener('change',function(e){
  var p=MET_PRESETS[e.target.value];if(!p)return;
  $('ptMetD').value=p.d;$('ptMetV').value=p.v;$('ptMetA').value=p.a;$('ptMetRho').value=p.rho;pickPoint=p.pt;
  $('ptMetInfo').textContent='プリセットを設定しました。「計算して表示」を押してください。';
 });
 $('ptMetPick').addEventListener('click',function(){armPick('meteor','ptMetInfo','地図をクリックして落下地点を指定してください。');});
 $('ptMetRun').addEventListener('click',runMeteor);
 $('ptMetClear').addEventListener('click',function(){clearGroup();$('ptMetInfo').textContent='隕石表示を消しました。';});
 // 大洪水
 $('ptFlPick').addEventListener('click',function(){armPick('flood','ptFlInfo','地図をクリックして水の出どころを指定してください。');});
 $('ptFlRun').addEventListener('click',function(){runBigFlood(parseFloat($('ptFlLevel').value)||150);});
 $('ptFlPlay').addEventListener('click',function(){
  var target=parseFloat($('ptFlLevel').value)||150,lv=Math.max(90,target-60);
  var t=later(function(){runBigFlood(lv);lv+=4;if(lv>target){clearInterval(t);runBigFlood(target);}},500);
 });
 $('ptFlClear').addEventListener('click',function(){clearGroup();$('ptFlInfo').textContent='大洪水表示を消しました。';});
 // 過去災害
 $('ptPastSel').addEventListener('change',function(){pastShow(0);});
 $('ptPastStep').addEventListener('input',function(e){pastShow(parseInt(e.target.value,10));});
 $('ptPastPlay').addEventListener('click',function(){
  var cat=PD.quakes.events[$('ptPastSel').value];if(!cat)return;var i=0;
  var t=later(function(){pastShow(i);i++;if(i>=cat.length)clearInterval(t);},900);
 });
 $('ptPastClear').addEventListener('click',function(){clearGroup();$('ptPastInfo').textContent='過去災害表示を消しました。';});
 // 地点クエリ・県版
 $('ptQueryBtn').addEventListener('click',function(){
  if(pickMode==='query'){pickMode=null;this.textContent='📍 地点クエリ：OFF';}
  else{armPick('query','ptQueryInfo','地図をクリックすると、その地点の総括カードを表示します。');this.textContent='📍 地点クエリ：ON（地図をクリック）';}
 });
 $('ptPrefSel').addEventListener('change',showPrefScenario);
 $('ptPrefScen').addEventListener('change',drawPrefScenario);
 $('ptPref2011').addEventListener('click',function(){showPrefRecord('2011');});
 $('ptPref2019').addEventListener('click',function(){showPrefRecord('2019');});
 $('ptPrefVol').addEventListener('click',showVolcanoRings);
 $('ptPrefClear').addEventListener('click',function(){clearGroup();});
 showPrefScenario();
 // 災害シミュレーション栃木県版
 var scSel=$('ptSaigaiScen');
 PD.saigaiScenarios.scenarios.forEach(function(s,i){var o=document.createElement('option');
  o.value=i;o.textContent=s.name;scSel.appendChild(o);});
 $('ptSaigaiScenBtn').addEventListener('click',function(){showSaigai('scenarios');});
 $('ptSaigaiEq').addEventListener('click',function(){showSaigai('eq2011');});
 $('ptSaigaiTy').addEventListener('click',function(){showSaigai('ty2019');});
 $('ptSaigaiHz').addEventListener('click',function(){showSaigai('hazard');});
 // 写真・淡色・ハザードタイル
 $('ptPhoto').addEventListener('change',function(e){
  if(e.target.checked){$('ptPale').checked=false;
   showTileOverlay('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',14,0.92,'ptTileInfo','航空写真（地理院 全国最新写真）');}
  else removeTileOverlay();
 });
 $('ptPale').addEventListener('change',function(e){
  if(e.target.checked){$('ptPhoto').checked=false;
   showTileOverlay('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',14,0.92,'ptTileInfo','淡色地図（地理院タイル）');}
  else removeTileOverlay();
 });
 $('ptHazardTileBtn').addEventListener('click',function(){
  var h=HAZARD_TILES[$('ptHazardTile').value];if(!h)return;
  showTileOverlay(h[1],14,0.75,'ptTileInfo',h[0]+'（重ねるハザードマップ）');
 });
 $('ptTileClear').addEventListener('click',function(){removeTileOverlay();
  $('ptPhoto').checked=false;$('ptPale').checked=false;$('ptTileInfo').textContent='タイル表示を消しました。';});
 // ハザード透明度（災害シミュレーション栃木県版の透明度スライダー）
 $('ptHzOpacity').addEventListener('input',function(e){
  var v=parseFloat(e.target.value);
  Object.keys(H.overlayMeshes).forEach(function(k){var m=H.overlayMeshes[k];
   if(m&&m.material)m.material.opacity=v;});
  $('ptHzOpacityVal').textContent=Math.round(v*100)+'%';
 });
 // 海・検索・自動更新
 $('ptSeaBtn').addEventListener('click',loadSea);
 $('ptSearchBtn').addEventListener('click',doNationSearch);
 $('ptSearchInput').addEventListener('keydown',function(e){if(e.key==='Enter')doNationSearch();});
 $('ptAutoUpdate').addEventListener('change',function(e){
  if(e.target.checked){
   var t=later(function(){var b=$('fetchAll');if(b)b.click();},10*60*1000);
   $('ptAutoInfo').textContent='自動更新ON：10分ごとに最新情報を取得します（オンライン時のみ）。';
  }else{
   timers.forEach(clearInterval);timers=[];
   $('ptAutoInfo').textContent='自動更新OFF：更新ボタンを押したときだけ通信します。';
  }
 });
 window.__portedReady=true;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
