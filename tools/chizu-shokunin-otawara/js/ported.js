/* 地図職人 〜大田原3D〜 Ver.20261210-16
   オンライン版 Ver.20261209-05 と災害シミュレーション栃木県版 Ver.20261207.1.00 から、
   大田原版と重複しない機能を移植したモジュール。
   基本はオフライン動作。写真地図・全国検索などはオンライン時のみで、
   取得できない場合はその旨を表示し、地図自体はオフラインのまま使える。
   Ver.20261210-13：大田原市に関係のない機能（海の情報・隕石衝突／台風／火山噴火
   シミュレーション・過去の災害再現カタログ・他県の県版データ）は削除し、
   大田原専用に整理した。
   Ver.20261210-14：東野鉄道モードを追加（app.js側）。このファイルの変更なし。
   Ver.20261210-15：東野鉄道の速度・カメラ追従を追加（app.js側）。このファイルの変更なし。
   Ver.20261210-16：東野鉄道の走行音・汽笛・連結間隔を追加（app.js側）。このファイルの変更なし。 */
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
function flyLonLat(lng,lat,distKmV){
 var p=H.lonLatToXZ(lng,lat);H.flyTo(p[0],p[1],Math.max(3000,distKmV*1600),H.isFlat()?0.08:0.85);
}
/* ---- 地図クリック指定モード ---- */
var pickMode=null,pickPoint=null;
window.__portedPick=function(cx,cy){
 if(!pickMode)return false;
 var pt=H.screenRayGround(cx,cy);if(!pt)return true;
 var lng=H.meta.center[0]+pt.x/H.meta.kx,lat=H.meta.center[1]-pt.z/H.meta.kz;
 pickPoint=[lng,lat];
 var mode=pickMode;pickMode=null;
 if(mode==='flood'){$('ptFlInfo').innerHTML='水の出どころを指定しました。「この水位で計算」を押してください。';}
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
 tiles.forEach(function(tt){
  jobs.push(new Promise(function(res){
   var img=new Image();img.crossOrigin='anonymous';
   // キャンバス上は x=経度方向（西→東）、y=緯度方向（北→南）に並べる
   var px=(tt[0]-(t[0]-1))*256, py=(tt[1]-(t[1]-1))*256;
   img.onload=function(){ctx.drawImage(img,px,py);loaded++;res();};
   img.onerror=function(){failed++;res();};
   img.src=urlTpl.replace('{z}',z).replace('{x}',tt[0]).replace('{y}',tt[1]);
  }));
 });
 $(infoId).textContent=label+'を取得中…（オンライン時のみ）';
 Promise.all(jobs).then(function(){
  if(!loaded){$(infoId).innerHTML=label+'を取得できませんでした（オフライン、または通信障害の可能性があります）。地図自体はオフラインのまま使えます。';return;}
  var nw=tileBounds(z,t[0]-1,t[1]-1),se=tileBounds(z,t[0]+1,t[1]+1);
  var pNW=H.lonLatToXZ(nw[0],nw[3]),pSE=H.lonLatToXZ(se[2],se[1]);
  // キャンバス先頭行＝北。平面の北端（v=1）が先頭行をサンプルするよう flipY=true（既定）
  var tex=new THREE.CanvasTexture(cv);tex.flipY=true;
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
 // キャンバス先頭行＝北（標高グリッドの行0＝北）。北端が先頭行をサンプルするよう flipY=true（既定）
 var tex=new THREE.CanvasTexture(cv);tex.flipY=true;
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

/* ================= 地点クエリ総括 ================= */
function runPointQuery(lng,lat,x,z){
 var tochigi=PD.pref.prefs.tochigi;
 var scen=(tochigi.scenarios||[]).map(function(s){
  var r=s.rows&&s.rows['大田原市'];return r?esc(s.name)+'：大田原市 全壊等 '+fmt(r[0])+'棟／半壊等 '+fmt(r[1])+'棟':null;
 }).filter(Boolean).join('<br>');
 $('ptQueryInfo').innerHTML='<b>地点クエリ総括</b>（緯度 '+lat.toFixed(5)+'／経度 '+lng.toFixed(5)+'）<br>'+
  '標高：約 '+fmt(H.elevAt(x,z))+' m'+H.hazardHtml(lng,lat)+H.nearestHtml(x,z)+
  '<div class="small"><b>栃木県地震被害想定（大田原市分）</b><br>'+scen+'</div>'+
  '<div class="small">2011年実績震度（大田原市）：6強（湯津上）／2019年台風19号被害は栃木県版データ表を参照。浸水深は同梱ハザード格子（約32m）による目安です。</div>';
}
function prefTableHtml(title,rows,cols){
 var h='<b>'+esc(title)+'</b><div style="max-height:260px;overflow:auto"><table class="ptTable"><tr><th>市町村</th>'+
  cols.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr>';
 rows.forEach(function(r){h+='<tr><td>'+esc(r[0])+'</td>'+r[1].map(function(v){return '<td>'+(v==null?'—':(typeof v==='number'?fmt(v):esc(v)))+'</td>';}).join('')+'</tr>';});
 return h+'</table></div>';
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
 // 大洪水
 $('ptFlPick').addEventListener('click',function(){armPick('flood','ptFlInfo','地図をクリックして水の出どころを指定してください。');});
 $('ptFlRun').addEventListener('click',function(){runBigFlood(parseFloat($('ptFlLevel').value)||150);});
 $('ptFlPlay').addEventListener('click',function(){
  var target=parseFloat($('ptFlLevel').value)||150,lv=Math.max(90,target-60);
  var t=later(function(){runBigFlood(lv);lv+=4;if(lv>target){clearInterval(t);runBigFlood(target);}},500);
 });
 $('ptFlClear').addEventListener('click',function(){clearGroup();$('ptFlInfo').textContent='大洪水表示を消しました。';});
 // 地点クエリ
 $('ptQueryBtn').addEventListener('click',function(){
  if(pickMode==='query'){pickMode=null;this.textContent='📍 地点クエリ：OFF';}
  else{armPick('query','ptQueryInfo','地図をクリックすると、その地点の総括カードを表示します。');this.textContent='📍 地点クエリ：ON（地図をクリック）';}
 });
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
 // ハザード透明度（同梱ハザードの透明度スライダー）
 $('ptHzOpacity').addEventListener('input',function(e){
  var v=parseFloat(e.target.value);
  Object.keys(H.overlayMeshes).forEach(function(k){var m=H.overlayMeshes[k];
   if(m&&m.material)m.material.opacity=v;});
  $('ptHzOpacityVal').textContent=Math.round(v*100)+'%';
 });
 // 検索・自動更新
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
