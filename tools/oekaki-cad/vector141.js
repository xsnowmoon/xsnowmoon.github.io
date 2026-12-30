/* 造形職人 2D 高機能ベクター変換（画像職人 Ver.20261231-15 から移植） */
(function(){"use strict";
var svgNS="http://www.w3.org/2000/svg";
function toast(m){if(window.__cad2d&&window.__cad2d.showToast)window.__cad2d.showToast(m);else alert(m)}
function download(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
var tpState={srcCanvas:null,srcName:"",result:null,timer:null};
function tpEl(id){return document.getElementById(id)}
function tpVal(id){return parseFloat(tpEl(id).value)}
function tpSyncLabels(){[["tpColors","tpColorsV"],["tpOmit","tpOmitV"],["tpBlur","tpBlurV"],["tpSmooth","tpSmoothV"],["tpSimplify","tpSimplifyV"],["tpThresh","tpThreshV"],["tpMinArea","tpMinAreaV"],["tpMaxDim","tpMaxDimV"],["tpStrokeW","tpStrokeWV"]].forEach(function(p){tpEl(p[1]).textContent=tpEl(p[0]).value})}
function tpPreset(name){const P={photo:{colors:32,omit:8,blur:1,smooth:5,simplify:1,mode:'color'},illust:{colors:16,omit:16,blur:1,smooth:7,simplify:2,mode:'color'},logo:{colors:6,omit:24,blur:0,smooth:8,simplify:3,mode:'color'},mono:{colors:2,omit:16,blur:0,smooth:7,simplify:2,mode:'mono'},poster:{colors:8,omit:32,blur:2,smooth:6,simplify:3,mode:'color'},detail:{colors:64,omit:0,blur:0,smooth:2,simplify:0,mode:'color'}};let p=P[name];if(!p)return;tpEl('tpColors').value=p.colors;tpEl('tpOmit').value=p.omit;tpEl('tpBlur').value=p.blur;tpEl('tpSmooth').value=p.smooth;tpEl('tpSimplify').value=p.simplify;tpEl('tpMode').value=p.mode;tpSyncLabels();tpUpdate()}
function tpPrepareImageData(){let src=tpState.srcCanvas;if(!src)return null;let maxDim=tpVal('tpMaxDim');let scale=Math.min(1,maxDim/Math.max(src.width,src.height));let tw=Math.max(1,Math.round(src.width*scale)),th=Math.max(1,Math.round(src.height*scale));let c=document.createElement('canvas');c.width=tw;c.height=th;let x=c.getContext('2d',{willReadFrequently:true});let blur=tpVal('tpBlur');if(blur>0)x.filter='blur('+blur+'px)';x.drawImage(src,0,0,tw,th);x.filter='none';let im=x.getImageData(0,0,tw,th),d=im.data,mode=tpEl('tpMode').value,thresh=tpVal('tpThresh'),removeBg=tpEl('tpRemoveBg').checked;
 for(let i=0;i<d.length;i+=4){let a=d[i+3];if(a<thresh){d[i]=d[i+1]=d[i+2]=d[i+3]=0;continue}let lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];
  if(removeBg&&d[i]>242&&d[i+1]>242&&d[i+2]>242){d[i]=d[i+1]=d[i+2]=d[i+3]=0;continue}
  if(mode==='gray'){d[i]=d[i+1]=d[i+2]=lum}
  else if(mode==='mono'){let v=lum>thresh?255:0;if(removeBg&&v===255){d[i]=d[i+1]=d[i+2]=d[i+3]=0}else{d[i]=d[i+1]=d[i+2]=v}}
 }
 return{im,tw,th,scaleX:src.width/tw,scaleY:src.height/th}}
function tpSimplifySegments(segs,tol){if(tol<=0||segs.length<3)return segs;let pts=segs.map(s=>[s.x1,s.y1]);pts.push([segs[segs.length-1].x2,segs[segs.length-1].y2]);
 function rdp(list){if(list.length<3)return list;let a=list[0],b=list[list.length-1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,maxD=0,maxI=0;for(let i=1;i<list.length-1;i++){let dist=Math.abs(dy*list[i][0]-dx*list[i][1]+b[0]*a[1]-b[1]*a[0])/len;if(dist>maxD){maxD=dist;maxI=i}}if(maxD>tol)return rdp(list.slice(0,maxI+1)).concat(rdp(list.slice(maxI)).slice(1));return[a,b]}
 let kept;let closed=Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<0.01;
 if(closed&&pts.length>4){let fi=0,fd=-1;pts.forEach((q,i)=>{let d=Math.hypot(q[0]-pts[0][0],q[1]-pts[0][1]);if(d>fd){fd=d;fi=i}});kept=rdp(pts.slice(0,fi+1)).concat(rdp(pts.slice(fi)).slice(1))}
 else kept=rdp(pts);
 let out=[];for(let i=0;i<kept.length-1;i++)out.push({type:'L',x1:kept[i][0],y1:kept[i][1],x2:kept[i+1][0],y2:kept[i+1][1]});return out}
function tpRun(){let prep=tpPrepareImageData();if(!prep)return null;let smooth=tpVal('tpSmooth');let tol=Math.max(.05,2.2-smooth*.22);let opts={ltres:tol,qtres:tol,pathomit:tpVal('tpOmit'),rightangleenhance:tpEl('tpRightAngle').checked,colorsampling:2,numberofcolors:tpEl('tpMode').value==='mono'?2:tpVal('tpColors'),mincolorratio:0,colorquantcycles:3,blurradius:0,blurdelta:64,strokewidth:0,linefilter:tpEl('tpCurve').checked,roundcoords:2,scale:1};
 let td;try{td=window.ImageTracer.imagedataToTracedata(prep.im,opts)}catch(e){tpEl('tpStats').textContent='変換できませんでした: '+e.message;return null}
 let simplify=tpVal('tpSimplify'),minArea=tpVal('tpMinArea'),paths=[],pointsBefore=0,pointsAfter=0;
 td.layers.forEach((layer,li)=>{let col0=td.palette[li];if(!col0||col0.a<16)return;let col={r:col0.r,g:col0.g,b:col0.b,a:col0.a};
  if(tpEl('tpMode').value==='mono'){col={r:0,g:0,b:0,a:255}}
  else if(tpEl('tpRemoveBg').checked&&col.a<250){let f=col.a/255,un=v=>Math.max(0,Math.min(255,Math.round((v-(1-f)*255)/f)));col={r:un(col.r),g:un(col.g),b:un(col.b),a:255}}
  if(tpEl('tpRemoveBg').checked&&col.r>242&&col.g>242&&col.b>242)return;let holeParent={},pathObj={};layer.forEach((q,qi)=>{(q.holechildren||[]).forEach(hc=>holeParent[hc]=qi)});layer.forEach((p,pi)=>{if(!p.segments||!p.segments.length)return;if(tpEl('tpRemoveBg').checked&&p.boundingbox&&(p.boundingbox[2]-p.boundingbox[0])>=prep.tw*.98&&(p.boundingbox[3]-p.boundingbox[1])>=prep.th*.98)return;pointsBefore+=p.segments.length;let area=Math.abs((p.boundingbox[2]-p.boundingbox[0])*(p.boundingbox[3]-p.boundingbox[1]));if(area<minArea)return;let segs=tpSimplifySegments(p.segments,simplify);pointsAfter+=segs.length;if(p.isholepath&&pathObj[holeParent[pi]]){pathObj[holeParent[pi]].segs.push(...segs)}else if(!p.isholepath){let obj={color:col,segs,layer:li};pathObj[pi]=obj;paths.push(obj)}})});
 return{paths,pointsBefore,pointsAfter,tw:prep.tw,th:prep.th,scaleX:prep.scaleX,scaleY:prep.scaleY}}
function tpPathD(path,sx,sy){let d='';path.segs.forEach((s,i)=>{let prev=path.segs[i-1];let pe=prev?(prev.type==='Q'?[prev.x3,prev.y3]:[prev.x2,prev.y2]):null;if(i===0||Math.hypot(s.x1-pe[0],s.y1-pe[1])>.01)d+='M'+(s.x1*sx).toFixed(1)+' '+(s.y1*sy).toFixed(1);if(s.type==='Q')d+=' Q'+(s.x2*sx).toFixed(1)+' '+(s.y2*sy).toFixed(1)+' '+(s.x3*sx).toFixed(1)+' '+(s.y3*sy).toFixed(1);else d+=' L'+(s.x2*sx).toFixed(1)+' '+(s.y2*sy).toFixed(1)});return d+' Z'}
function tpUpdate(){tpSyncLabels();let r=tpRun();tpState.result=r;let prev=tpEl('tpPreview');if(!r||!r.paths.length){prev.innerHTML='<div class="hint">変換できる領域がありません。設定を変えてください。</div>';tpEl('tpStats').textContent='パス 0 / 点 0';return}
 let sw=tpVal('tpStrokeW');let svg='<svg xmlns="'+svgNS+'" viewBox="0 0 '+tpState.srcCanvas.width+' '+tpState.srcCanvas.height+'" style="width:100%;height:100%;background:repeating-conic-gradient(#8883 0 25%,transparent 0 50%) 0 0/16px 16px">';
 r.paths.forEach(p=>{svg+='<path d="'+tpPathD(p,r.scaleX,r.scaleY)+'" fill-rule="evenodd" fill="rgba('+p.color.r+','+p.color.g+','+p.color.b+','+(p.color.a/255)+')" stroke="'+(sw>0?'rgba(0,0,0,.55)':'none')+'" stroke-width="'+sw+'"/>'});
 svg+='</svg>';prev.innerHTML=svg;
 let orig=tpEl('tpOriginal');if(tpState.srcCanvas){orig.width=tpState.srcCanvas.width;orig.height=tpState.srcCanvas.height;orig.getContext('2d').drawImage(tpState.srcCanvas,0,0)}
 tpEl('tpStats').textContent=tpState.srcName+' ／ パス '+r.paths.length+' 本 ／ 点 '+r.pointsBefore+' → '+r.pointsAfter+'（'+(r.pointsBefore?Math.round(100*(1-r.pointsAfter/r.pointsBefore)):0)+'%削減）'}
function tpSchedule(){clearTimeout(tpState.timer);tpState.timer=setTimeout(tpUpdate,180)}
/* ===== Ver.20261231-15 自動調整（画像解析＋候補変換の採点で最適化） ===== */
function tpApplySettings(o){tpEl('tpMode').value=o.mode;tpEl('tpColors').value=o.colors;tpEl('tpOmit').value=o.omit;tpEl('tpBlur').value=o.blur;tpEl('tpSmooth').value=o.smooth;tpEl('tpSimplify').value=o.simplify;tpEl('tpThresh').value=o.thresh;tpEl('tpMinArea').value=o.minArea||0;tpEl('tpMaxDim').value=o.maxDim;tpEl('tpStrokeW').value=0;tpEl('tpCurve').checked=!!o.curve;tpEl('tpRightAngle').checked=!!o.right;tpEl('tpRemoveBg').checked=true;tpSyncLabels()}
function tpAnalyze(){let src=tpState.srcCanvas;if(!src)return null;let sc=Math.min(1,640/Math.max(src.width,src.height));let w=Math.max(1,Math.round(src.width*sc)),h=Math.max(1,Math.round(src.height*sc));let c=document.createElement('canvas');c.width=w;c.height=h;let x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(src,0,0,w,h);let d=x.getImageData(0,0,w,h).data;let hist=new Array(256).fill(0),sat=0,white=0,dark=0,n=w*h,cols=new Set();
 for(let i=0;i<d.length;i+=4){let r=d[i],g=d[i+1],b=d[i+2],lum=Math.round(.299*r+.587*g+.114*b);hist[lum]++;sat+=(Math.max(r,g,b)-Math.min(r,g,b))/255;if(lum>242)white++;if(lum<128)dark++;cols.add(((r>>4)<<8)|((g>>4)<<4)|(b>>4))}
 let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sumB=0,wB=0,maxV=0,otsu=128;for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;let wF=n-wB;if(!wF)break;sumB+=i*hist[i];let mB=sumB/wB,mF=(sum-sumB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>maxV){maxV=v;otsu=i}}
 return{w,h,canvas:c,otsu,sat:sat/n,white:white/n,dark:dark/n,unique:cols.size}}
function tpScore(r,an,lineart){if(!r||!r.paths.length)return-1;let W2=384,H2=Math.max(1,Math.round(384*an.h/an.w));let c=document.createElement('canvas');c.width=W2;c.height=H2;let x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,W2,H2);
 r.paths.forEach(p=>{try{let path=new Path2D(tpPathD(p,W2/r.tw,H2/r.th));x.fillStyle='rgba('+p.color.r+','+p.color.g+','+p.color.b+','+(p.color.a/255)+')';x.fill(path,'evenodd')}catch(e){}});
 let got=x.getImageData(0,0,W2,H2).data;let rc=document.createElement('canvas');rc.width=W2;rc.height=H2;let rx=rc.getContext('2d',{willReadFrequently:true});rx.drawImage(an.canvas,0,0,W2,H2);let ref=rx.getImageData(0,0,W2,H2).data;let inter=0,uni=0,mad=0,gotInk=0,refInk=0;
 for(let i=0;i<got.length;i+=4){let gl=.299*got[i]+.587*got[i+1]+.114*got[i+2],rl=.299*ref[i]+.587*ref[i+1]+.114*ref[i+2];let gi=gl<210,ri=rl<220;if(gi)gotInk++;if(ri)refInk++;if(gi&&ri)inter++;if(gi||ri)uni++;mad+=Math.abs(got[i]-ref[i])+Math.abs(got[i+1]-ref[i+1])+Math.abs(got[i+2]-ref[i+2])}
 let iou=(gotInk&&refInk)?2*inter/(gotInk+refInk):0,sim=1-(mad/(got.length/4))/765;let base=lineart?iou:sim;return base-Math.min(.04,.012*Math.log10(1+r.pointsAfter/500))}
async function tpAutoAdjust(){let btn=tpEl('tpAuto'),info=tpEl('tpAutoInfo');if(!tpState.srcCanvas){info.textContent='先に画像を選んでください。';return}
 btn.disabled=true;btn.textContent='🪄 自動調整中…';try{
 let an=tpAnalyze();let src=tpState.srcCanvas;let maxDim=Math.max(800,Math.min(1600,Math.round(Math.max(src.width,src.height)/50)*50));
 let lineart=an.white>.5&&an.sat<.09;let kind=lineart?'図面・線画':(an.white>.35&&an.unique<220?'ロゴ・イラスト':(an.sat>.12||an.unique>900?'写真':'イラスト'));
 let before=tpScore(tpState.result,an,lineart);let T=an.otsu;let cands=[];
 if(lineart){let b={mode:'mono',colors:2,blur:0,minArea:0,maxDim,curve:false,right:true};
  cands=[{...b,thresh:T,omit:2,smooth:3,simplify:.5},{...b,thresh:Math.min(220,T+30),omit:2,smooth:3,simplify:.5},{...b,thresh:Math.max(40,T-35),omit:4,smooth:3,simplify:.5},{...b,thresh:T,omit:8,smooth:5,simplify:1,curve:true},{...b,thresh:Math.min(220,T+45),omit:8,smooth:4,simplify:1},{mode:'gray',colors:4,blur:0,minArea:0,maxDim,thresh:T,omit:4,smooth:3,simplify:.5,curve:false,right:true},{...b,thresh:T,omit:0,smooth:2,simplify:0,maxDim:Math.min(1600,maxDim+400)}]}
 else if(kind==='写真'){let b={mode:'color',thresh:128,minArea:0,curve:true,right:false};cands=[{...b,colors:32,omit:8,blur:1,smooth:5,simplify:1,maxDim:1200},{...b,colors:16,omit:16,blur:1,smooth:7,simplify:2,maxDim:800},{...b,colors:48,omit:4,blur:.5,smooth:4,simplify:.5,maxDim:1200},{...b,colors:24,omit:24,blur:1.5,smooth:6,simplify:1.5,maxDim:1000}]}
 else{let b={mode:'color',thresh:128,minArea:0,curve:true,right:kind.indexOf('ロゴ')===0};cands=[{...b,colors:8,omit:8,blur:0,smooth:5,simplify:1,maxDim},{...b,colors:16,omit:16,blur:1,smooth:7,simplify:2,maxDim:800},{...b,colors:6,omit:24,blur:0,smooth:8,simplify:3,maxDim:1000},{...b,colors:24,omit:4,blur:0,smooth:4,simplify:.5,maxDim}]}
 let best=null,bestScore=-9;
 for(let i=0;i<cands.length;i++){info.textContent='🪄 自動調整中… '+kind+'と判定、候補 '+(i+1)+'／'+cands.length+' を変換して比べています';await new Promise(r=>setTimeout(r,10));tpApplySettings(cands[i]);let r=tpRun();let sc2=tpScore(r,an,lineart);if(sc2>bestScore){bestScore=sc2;best=cands[i]}}
 if(best){tpApplySettings(best);tpEl('tpPreset').value='';tpUpdate();
  let pct=v=>Math.max(0,Math.round(v*100));
  info.textContent='✅ 自動調整しました：'+kind+'と判定（白い部分'+pct(an.white)+'％／色の濃さ'+pct(an.sat)+'％／自動しきい値'+an.otsu+'）。候補'+cands.length+'通りを実際に変換して元画像と比べ、一番合う設定を選びました（一致度 約'+pct(before)+'％ → 約'+pct(bestScore)+'％）。方式＝'+(best.mode==='mono'?'白黒':best.mode==='gray'?'グレースケール':'カラー')+'、しきい値'+best.thresh+'、省略'+best.omit+'、ぼかし'+best.blur+'、解析サイズ'+best.maxDim+'px。細い線や小さい文字を残すため、ぼかし・省略・縮小を抑えています。'}
 }catch(e){info.textContent='自動調整できませんでした：'+e.message}
 btn.disabled=false;btn.textContent='🪄 自動調整（画像に合わせて最適化）'}

function tpClose(){tpEl("tpDialog").style.display="none"}
function tpOpen(){build();tpEl("tpDialog").style.display="flex";tpSyncLabels();if(tpState.srcCanvas)tpUpdate();else tpEl("tpFile").click()}
function tpImport(){var r=tpState.result;if(!r||!r.paths.length){toast("取り込める変換結果がありません。先に画像を選んでください");return}
 var sw=tpVal("tpStrokeW"),W=tpState.srcCanvas.width,H=tpState.srcCanvas.height;
 var parts=r.paths.map(function(p){return '<path d="'+tpPathD(p,r.scaleX,r.scaleY)+'" fill-rule="evenodd" fill="rgba('+p.color.r+','+p.color.g+','+p.color.b+','+(p.color.a/255)+')" stroke="'+(sw>0?"rgba(0,0,0,.55)":"none")+'" stroke-width="'+sw+'"/>'});
 var svg='<svg xmlns="'+svgNS+'" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+parts.join("")+"</svg>";
 if(window.CADIO&&window.CADIO.importTracedSvg){window.CADIO.importTracedSvg(svg,tpState.srcName||"ベクター変換",function(fn,count,note){toast("ベクター変換："+count+"要素を取り込みました（パス"+r.paths.length+"本）");if(window.__cad2d&&window.__cad2d.redraw)window.__cad2d.redraw()});tpClose()}
 else toast("取り込み機能が見つかりません")}
function tpExportSVG(){var r=tpState.result;if(!r||!r.paths.length){toast("書き出せる変換結果がありません");return}var sw=tpVal("tpStrokeW"),W=tpState.srcCanvas.width,H=tpState.srcCanvas.height;var parts=r.paths.map(function(p){return '<path d="'+tpPathD(p,r.scaleX,r.scaleY)+'" fill-rule="evenodd" fill="rgba('+p.color.r+','+p.color.g+','+p.color.b+','+(p.color.a/255)+')" stroke="'+(sw>0?"rgba(0,0,0,.55)":"none")+'" stroke-width="'+sw+'"/>'});download(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="'+svgNS+'" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+parts.join("")+"</svg>"],{type:"image/svg+xml"}),"vector.svg");toast("SVGを保存しました")}
function tpFlatten(path,sx,sy){var pts=[];path.segs.forEach(function(s,i){if(i===0)pts.push([s.x1*sx,s.y1*sy]);if(s.type==="Q"){var x0=s.x1*sx,y0=s.y1*sy,cx=s.x2*sx,cy=s.y2*sy,x1=s.x3*sx,y1=s.y3*sy;for(var k=1;k<=8;k++){var t=k/8,u=1-t;pts.push([u*u*x0+2*u*t*cx+t*t*x1,u*u*y0+2*u*t*cy+t*t*y1])}}else pts.push([s.x2*sx,s.y2*sy])});return pts}
function tpExportDXF(){var r=tpState.result;if(!r||!r.paths.length){toast("書き出せる変換結果がありません");return}var H=tpState.srcCanvas.height,out=["0","SECTION","2","HEADER","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","ENTITIES"];r.paths.forEach(function(p){var pts=tpFlatten(p,r.scaleX,r.scaleY);if(pts.length<2)return;out.push("0","LWPOLYLINE","8","VECTOR","90",String(pts.length),"70","1");pts.forEach(function(pt){out.push("10",pt[0].toFixed(3),"20",(H-pt[1]).toFixed(3))})});out.push("0","ENDSEC","0","EOF");download(new Blob([out.join("\n")],{type:"application/dxf"}),"vector.dxf");toast("DXFを保存しました（1px=1mm）")}
function row(label,inner){return '<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><label style="flex:1">'+label+'</label>'+inner+"</div>"}
function slider(id,min,max,val,step){return '<input id="'+id+'" type="range" min="'+min+'" max="'+max+'" value="'+val+'" step="'+(step||1)+'" style="flex:1"><span id="'+id+'V" style="min-width:34px;text-align:right">'+val+"</span>"}
function build(){if(tpEl("tpDialog"))return;var d=document.createElement("div");d.id="tpDialog";
 d.style.cssText="position:fixed;inset:0;z-index:9998;background:rgba(3,6,16,.72);display:none;align-items:center;justify-content:center;padding:10px;box-sizing:border-box";
 d.innerHTML='<div style="background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;max-width:980px;width:100%;max-height:94dvh;overflow:auto;padding:16px;box-sizing:border-box">'
 +'<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:19px">🪄 高機能ベクター変換</h2><button id="tpClose">✕ 閉じる</button></div>'
 +'<p style="color:#b9c8ee">画像を選んで「🪄 自動調整」を押すと、図面・線画／ロゴ・イラスト／写真を判定して一番合う設定を選びます。プレビューを見ながら調整し、「この設定で取り込む」で図面の図形になります。</p>'
 +'<div style="display:flex;gap:14px;flex-wrap:wrap"><div style="flex:1 1 380px;min-width:min(300px,100%)">'
 +'<div>元の画像</div><canvas id="tpOriginal" style="width:100%;height:170px;object-fit:contain;background:#8882;border:1px solid #46579f;border-radius:6px"></canvas>'
 +'<div style="margin-top:8px">変換プレビュー</div><div id="tpPreview" style="height:280px;border:1px solid #46579f;border-radius:6px;overflow:hidden"></div>'
 +'<div id="tpStats" style="margin-top:6px;color:#b9c8ee"></div>'
 +'<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button id="tpFileBtn">画像ファイルを選んで変換</button></div>'
 +'<input id="tpFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" style="display:none"></div>'
 +'<div style="flex:1 1 300px;min-width:min(280px,100%)">'
 +'<button id="tpAuto" style="width:100%;padding:12px;font-weight:700;background:#2f6fd0;color:#fff;border:0;border-radius:9px">🪄 自動調整（画像に合わせて最適化）</button>'
 +'<div id="tpAutoInfo" style="color:#b9c8ee;margin:6px 0">図面・線画・ロゴ・写真などを自動判定し、しきい値・省略・ぼかし・解析サイズなどを試して一番合う設定にします。</div>'
 +row("プリセット",'<select id="tpPreset"><option value="">選択…</option><option value="photo">写真</option><option value="illust" selected>イラスト</option><option value="logo">ロゴ・線画</option><option value="mono">白黒シルエット</option><option value="poster">ポスター風</option><option value="detail">詳細</option></select>')
 +row("方式",'<select id="tpMode"><option value="color">カラー</option><option value="gray">グレースケール</option><option value="mono">白黒（しきい値）</option></select>')
 +row("色数",slider("tpColors",2,64,16))+row("省略（小さい点・領域を捨てる）",slider("tpOmit",0,64,16))
 +row("ぼかし",slider("tpBlur",0,5,1,0.5))+row("滑らかさ（曲線の丸み）",slider("tpSmooth",0,10,7))
 +row("線の単純化（点の削減）",slider("tpSimplify",0,10,2,0.5))+row("しきい値（白黒・透明）",slider("tpThresh",0,255,128))
 +row("最小面積",slider("tpMinArea",0,2000,0,10))+row("解析サイズ（最大辺px）",slider("tpMaxDim",200,1600,800,50))
 +row("輪郭線の太さ",slider("tpStrokeW",0,5,0,0.5))
 +'<label><input type="checkbox" id="tpCurve" checked> 曲線化する</label> <label><input type="checkbox" id="tpRightAngle"> 直角を強調</label><br>'
 +'<label><input type="checkbox" id="tpRemoveBg" checked> 白い背景を除く</label>'
 +'<p style="color:#b9c8ee">点が多いときは「省略」と「線の単純化」を上げてください。形が崩れるときは下げてください。</p></div></div>'
 +'<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button id="tpImport" style="padding:11px 18px;font-weight:700;background:#1d9d63;color:#fff;border:0;border-radius:9px">この設定で取り込む</button><button id="tpSvg">SVGで保存</button><button id="tpDxf">DXFで保存</button><button id="tpCancel">キャンセル</button></div></div>';
 document.body.appendChild(d);
 tpEl("tpAuto").onclick=tpAutoAdjust;tpEl("tpClose").onclick=tpClose;tpEl("tpCancel").onclick=tpClose;tpEl("tpImport").onclick=tpImport;
 tpEl("tpPreset").onchange=function(e){tpPreset(e.target.value)};
 ["tpMode","tpColors","tpOmit","tpBlur","tpSmooth","tpSimplify","tpThresh","tpMinArea","tpMaxDim","tpStrokeW","tpCurve","tpRightAngle","tpRemoveBg"].forEach(function(id){tpEl(id).addEventListener("input",tpSchedule);tpEl(id).addEventListener("change",tpSchedule)});
 tpEl("tpFileBtn").onclick=function(){tpEl("tpFile").click()};
 tpEl("tpFile").onchange=function(e){var f=e.target.files[0];if(!f)return;var im=new Image();im.onload=function(){var c=document.createElement("canvas");c.width=im.width;c.height=im.height;c.getContext("2d").drawImage(im,0,0);tpState.srcCanvas=c;tpState.srcName=f.name;URL.revokeObjectURL(im.src);tpUpdate()};im.onerror=function(){toast("画像を読み込めませんでした")};im.src=URL.createObjectURL(f);e.target.value=""};
 tpEl("tpSvg").onclick=tpExportSVG;tpEl("tpDxf").onclick=tpExportDXF;
 d.addEventListener("pointerdown",function(e){if(e.target===d)tpClose()});}
window.__okVector141={open:tpOpen,state:tpState,update:function(){build();tpUpdate()},auto:function(){build();return tpAutoAdjust()}};
})();
