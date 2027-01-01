/* 造形職人 2D 高機能ベクター変換 Ver.20270101.1.45（造形職人 VecRas Ver.20261231-15 から移植＋中心線モード追加） */
(function(){"use strict";
var svgNS="http://www.w3.org/2000/svg";
function toast(m){if(window.__cad2d&&window.__cad2d.showToast)window.__cad2d.showToast(m);else alert(m)}
function download(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
var tpState={srcCanvas:null,srcName:"",result:null,timer:null};
function tpEl(id){return document.getElementById(id)}
function tpVal(id){return parseFloat(tpEl(id).value)}
function tpSyncLabels(){[["tpColors","tpColorsV"],["tpOmit","tpOmitV"],["tpBlur","tpBlurV"],["tpSmooth","tpSmoothV"],["tpSimplify","tpSimplifyV"],["tpThresh","tpThreshV"],["tpMinArea","tpMinAreaV"],["tpMaxDim","tpMaxDimV"],["tpStrokeW","tpStrokeWV"]].forEach(function(p){tpEl(p[1]).textContent=tpEl(p[0]).value})}
function tpPreset(name){const P={photo:{colors:32,omit:8,blur:1,smooth:5,simplify:1,mode:'color'},illust:{colors:16,omit:16,blur:1,smooth:7,simplify:2,mode:'color'},logo:{colors:6,omit:24,blur:0,smooth:8,simplify:3,mode:'color'},mono:{colors:2,omit:16,blur:0,smooth:7,simplify:2,mode:'mono'},poster:{colors:8,omit:32,blur:2,smooth:6,simplify:3,mode:'color'},detail:{colors:64,omit:0,blur:0,smooth:2,simplify:0,mode:'color'},center:{colors:2,omit:4,blur:0,smooth:3,simplify:1,mode:'center',thresh:170,maxDim:1400,curve:false,right:true}};let p=P[name];if(!p)return;tpEl('tpColors').value=p.colors;tpEl('tpOmit').value=p.omit;tpEl('tpBlur').value=p.blur;tpEl('tpSmooth').value=p.smooth;tpEl('tpSimplify').value=p.simplify;tpEl('tpMode').value=p.mode;if(p.thresh!=null)tpEl('tpThresh').value=p.thresh;if(p.maxDim!=null)tpEl('tpMaxDim').value=p.maxDim;if(p.curve!=null)tpEl('tpCurve').checked=p.curve;if(p.right!=null)tpEl('tpRightAngle').checked=p.right;tpSyncLabels();tpUpdate()}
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
function tpRun(){let prep=tpPrepareImageData();if(!prep)return null;if(tpEl('tpMode').value==='center')return tpRunCenter(prep);let smooth=tpVal('tpSmooth');let tol=Math.max(.05,2.2-smooth*.22);let opts={ltres:tol,qtres:tol,pathomit:tpVal('tpOmit'),rightangleenhance:tpEl('tpRightAngle').checked,colorsampling:2,numberofcolors:tpEl('tpMode').value==='mono'?2:tpVal('tpColors'),mincolorratio:0,colorquantcycles:3,blurradius:0,blurdelta:64,strokewidth:0,linefilter:tpEl('tpCurve').checked,roundcoords:2,scale:1};
 let td;try{td=window.ImageTracer.imagedataToTracedata(prep.im,opts)}catch(e){tpEl('tpStats').textContent='変換できませんでした: '+e.message;return null}
 let simplify=tpVal('tpSimplify'),minArea=tpVal('tpMinArea'),paths=[],pointsBefore=0,pointsAfter=0;
 td.layers.forEach((layer,li)=>{let col0=td.palette[li];if(!col0||col0.a<16)return;let col={r:col0.r,g:col0.g,b:col0.b,a:col0.a};
  if(tpEl('tpMode').value==='mono'){col={r:0,g:0,b:0,a:255}}
  else if(tpEl('tpRemoveBg').checked&&col.a<250){let f=col.a/255,un=v=>Math.max(0,Math.min(255,Math.round((v-(1-f)*255)/f)));col={r:un(col.r),g:un(col.g),b:un(col.b),a:255}}
  if(tpEl('tpRemoveBg').checked&&col.r>242&&col.g>242&&col.b>242)return;let holeParent={},pathObj={};layer.forEach((q,qi)=>{(q.holechildren||[]).forEach(hc=>holeParent[hc]=qi)});layer.forEach((p,pi)=>{if(!p.segments||!p.segments.length)return;if(tpEl('tpRemoveBg').checked&&p.boundingbox&&(p.boundingbox[2]-p.boundingbox[0])>=prep.tw*.98&&(p.boundingbox[3]-p.boundingbox[1])>=prep.th*.98)return;pointsBefore+=p.segments.length;let area=Math.abs((p.boundingbox[2]-p.boundingbox[0])*(p.boundingbox[3]-p.boundingbox[1]));if(area<minArea)return;let segs=tpSimplifySegments(p.segments,simplify);pointsAfter+=segs.length;if(p.isholepath&&pathObj[holeParent[pi]]){pathObj[holeParent[pi]].segs.push(...segs)}else if(!p.isholepath){let obj={color:col,segs,layer:li};pathObj[pi]=obj;paths.push(obj)}})});
 return{paths,pointsBefore,pointsAfter,tw:prep.tw,th:prep.th,scaleX:prep.scaleX,scaleY:prep.scaleY}}

/* ===== Ver.20261231.1.42 中心線モード（細線化して線の中心を1本で拾う） =====
   輪郭を拾う方式では図面の線が二重線になるため、二値化→Zhang–Suen細線化→
   骨格をたどって中心線の折れ線にする。交点では一番まっすぐな方向へ進む。 */
function tpRunCenter(prep){
 let W=prep.tw,H=prep.th,d=prep.im.data,thresh=tpVal('tpThresh');
 let ink=new Uint8Array(W*H);
 for(let i=0,pix=0;pix<W*H;pix++,i+=4){if(d[i+3]<16)continue;let lum=.299*d[i]+.587*d[i+1]+.114*d[i+2];if(lum<=thresh)ink[pix]=1}
 /* 小さい連結成分（ノイズ・ゴミ）を省略値で落とす */
 let omit=Math.max(1,Math.round(tpVal('tpOmit')));
 if(omit>1){let label=new Int32Array(W*H).fill(-1),out=new Uint8Array(W*H),comp=0,stack=[];
  for(let st=0;st<W*H;st++){if(!ink[st]||label[st]>=0)continue;let pixels=[];stack.length=0;stack.push(st);label[st]=comp;
   while(stack.length){let cur=stack.pop();pixels.push(cur);let cx=cur%W,cy=(cur/W)|0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;let nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;let ni=ny*W+nx;if(ink[ni]&&label[ni]<0){label[ni]=comp;stack.push(ni)}}}
   if(pixels.length>=omit)pixels.forEach(q=>{out[q]=1});comp++}
  ink=out}
 /* Zhang–Suen 細線化（インク画素だけを候補にして高速化） */
 let a=Uint8Array.from(ink),cand=[];
 for(let i=0;i<W*H;i++)if(a[i])cand.push(i);
 let at=(x,y)=>(x<0||y<0||x>=W||y>=H)?0:a[y*W+x];
 let changed=true,guard=0;
 while(changed&&guard++<200){changed=false;
  for(let pass=0;pass<2;pass++){let del=[];
   for(let ci=0;ci<cand.length;ci++){let k=cand[ci];if(!a[k])continue;let x=k%W,y=(k/W)|0;
    let p2=at(x,y-1),p3=at(x+1,y-1),p4=at(x+1,y),p5=at(x+1,y+1),p6=at(x,y+1),p7=at(x-1,y+1),p8=at(x-1,y),p9=at(x-1,y-1);
    let B=p2+p3+p4+p5+p6+p7+p8+p9;if(B<2||B>6)continue;
    let seq=[p2,p3,p4,p5,p6,p7,p8,p9],A=0;
    for(let i=0;i<8;i++)if(seq[i]===0&&seq[(i+1)%8]===1)A++;
    if(A!==1)continue;
    if(pass===0){if(p2*p4*p6!==0)continue;if(p4*p6*p8!==0)continue}
    else{if(p2*p4*p8!==0)continue;if(p2*p6*p8!==0)continue}
    del.push(k)}
   if(del.length){changed=true;del.forEach(k=>{a[k]=0})}}}
 /* 骨格の隣接（斜めは直交の橋があるとき数えない＝余分な分岐を防ぐ） */
 function nbrs(k){let x=k%W,y=(k/W)|0,res=[];
  const orth=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]];
  orth.forEach(o=>{let nx=x+o[0],ny=y+o[1];if(nx>=0&&ny>=0&&nx<W&&ny<H&&a[ny*W+nx])res.push(ny*W+nx)});
  diag.forEach(o=>{let nx=x+o[0],ny=y+o[1];if(nx<0||ny<0||nx>=W||ny>=H||!a[ny*W+nx])return;
   if(at(x+o[0],y)||at(x,y+o[1]))return;res.push(ny*W+nx)});
  return res}
 let skel=[];for(let i=0;i<W*H;i++)if(a[i])skel.push(i);
 let deg=new Map();skel.forEach(k=>deg.set(k,nbrs(k).length));
 let used=new Set(),ekey=(u,v)=>u<v?u+'|'+v:v+'|'+u;
 let rawPaths=[];
 function walk(start,first){
  let path=[start,first];used.add(ekey(start,first));let prev=start,cur=first;
  for(let g=0;g<W*H+8;g++){
   if(cur!==start&&deg.get(cur)===1)break;
   let cands=nbrs(cur).filter(q=>q!==prev&&!used.has(ekey(cur,q)));
   if(!cands.length)break;
   let nxt=cands[0];
   if(cands.length>1){let back=path[Math.max(0,path.length-4)];
    let ix=(cur%W)-(back%W),iy=((cur/W)|0)-((back/W)|0),il=Math.hypot(ix,iy)||1;ix/=il;iy/=il;
    let best=-9;cands.forEach(q=>{let ox=(q%W)-(cur%W),oy=((q/W)|0)-((cur/W)|0),ol=Math.hypot(ox,oy)||1;let dot=(ix*ox+iy*oy)/ol;if(dot>best){best=dot;nxt=q}})}
   used.add(ekey(cur,nxt));path.push(nxt);prev=cur;cur=nxt;
   if(cur===start)break}
  return path}
 /* 端点から先に歩き、次に分岐点、最後に閉じた輪 */
 [1,3,2].forEach(want=>{skel.forEach(k=>{let dg=deg.get(k);
   if(want===1&&dg!==1)return;if(want===3&&dg<3)return;if(want===2&&dg!==2)return;
   nbrs(k).forEach(n=>{if(!used.has(ekey(k,n)))rawPaths.push(walk(k,n))})})});
 /* 孤立した点（1画素）も点として残す */
 skel.forEach(k=>{if(deg.get(k)===0)rawPaths.push([k,k])});
 let simplify=tpVal('tpSimplify'),tol=0.8+simplify*0.6,minArea=tpVal('tpMinArea');
 let smoothPass=tpVal('tpSmooth')>=7?2:(tpVal('tpSmooth')>=4?1:0);
 let paths=[],pointsBefore=0,pointsAfter=0;
 rawPaths.forEach(rp=>{
  let pts=rp.map(k=>[k%W,(k/W)|0]);
  /* 連続する重複点を除く（閉じた輪の最後の始点は残す） */
  pts=pts.filter((q,i)=>i===0||q[0]!==pts[i-1][0]||q[1]!==pts[i-1][1]);
  if(pts.length<2)return;
  let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  if(len<2&&pts.length<4)return; /* ごく短いヒゲを落とす */
  let xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);
  let area=(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys));
  if(area<minArea)return;
  pointsBefore+=pts.length;
  let closed=pts.length>3&&Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<1.01;
  /* 滑らかさ：角を残しながら軽くなめらかにする */
  for(let sp=0;sp<smoothPass;sp++){let src=pts.map(q=>q.slice());
   for(let i=1;i<pts.length-1;i++){let v1x=src[i][0]-src[i-1][0],v1y=src[i][1]-src[i-1][1],v2x=src[i+1][0]-src[i][0],v2y=src[i+1][1]-src[i][1];
    let l1=Math.hypot(v1x,v1y)||1,l2=Math.hypot(v2x,v2y)||1;
    if((v1x*v2x+v1y*v2y)/(l1*l2)<0.5)continue;
    pts[i]=[src[i][0]*0.5+(src[i-1][0]+src[i+1][0])*0.25,src[i][1]*0.5+(src[i-1][1]+src[i+1][1])*0.25]}}
  let segsIn=[];for(let i=0;i<pts.length-1;i++)segsIn.push({type:'L',x1:pts[i][0],y1:pts[i][1],x2:pts[i+1][0],y2:pts[i+1][1]});
  let segs=tpSimplifySegments(segsIn,tol);
  if(!segs.length)return;
  /* 直角を強調：ほぼ水平・垂直な線をまっすぐにそろえる */
  if(tpEl('tpRightAngle').checked){segs.forEach(sg=>{let dx=sg.x2-sg.x1,dy=sg.y2-sg.y1;
    if(Math.abs(dy)<=Math.abs(dx)*0.06&&Math.abs(dx)>4){let my=(sg.y1+sg.y2)/2;sg.y1=my;sg.y2=my}
    else if(Math.abs(dx)<=Math.abs(dy)*0.06&&Math.abs(dy)>4){let mx=(sg.x1+sg.x2)/2;sg.x1=mx;sg.x2=mx}})}
  /* 曲線化：角を少し丸める（図面ではオフ推奨） */
  if(tpEl('tpCurve').checked&&segs.length>2&&!closed){
   let q=[[segs[0].x1,segs[0].y1]];segs.forEach(sg=>q.push([sg.x2,sg.y2]));
   let out=[q[0]];
   for(let i=1;i<q.length-1;i++){out.push([q[i][0]*0.75+q[i-1][0]*0.25,q[i][1]*0.75+q[i-1][1]*0.25]);
    out.push([q[i][0]*0.75+q[i+1][0]*0.25,q[i][1]*0.75+q[i+1][1]*0.25])}
   out.push(q[q.length-1]);segs=[];
   for(let i=0;i<out.length-1;i++)segs.push({type:'L',x1:out[i][0],y1:out[i][1],x2:out[i+1][0],y2:out[i+1][1]})}
  pointsAfter+=segs.length+1;
  paths.push({color:{r:0,g:0,b:0,a:255},segs,center:true,closed:closed,open:!closed})});
 return{paths,pointsBefore,pointsAfter,tw:W,th:H,scaleX:prep.scaleX,scaleY:prep.scaleY,center:true}}

function tpPathD(path,sx,sy){let d='';path.segs.forEach((s,i)=>{let prev=path.segs[i-1];let pe=prev?(prev.type==='Q'?[prev.x3,prev.y3]:[prev.x2,prev.y2]):null;if(i===0||Math.hypot(s.x1-pe[0],s.y1-pe[1])>.01)d+='M'+(s.x1*sx).toFixed(1)+' '+(s.y1*sy).toFixed(1);if(s.type==='Q')d+=' Q'+(s.x2*sx).toFixed(1)+' '+(s.y2*sy).toFixed(1)+' '+(s.x3*sx).toFixed(1)+' '+(s.y3*sy).toFixed(1);else d+=' L'+(s.x2*sx).toFixed(1)+' '+(s.y2*sy).toFixed(1)});return d+(path.open?'':' Z')}
function tpSvgPart(p,r,sw){let d=tpPathD(p,r.scaleX,r.scaleY);
 if(p.center)return '<path d="'+d+'" fill="none" stroke="rgb('+p.color.r+','+p.color.g+','+p.color.b+')" stroke-width="'+Math.max(1,sw)+'" stroke-linecap="round" stroke-linejoin="round"/>';
 return '<path d="'+d+'" fill-rule="evenodd" fill="rgba('+p.color.r+','+p.color.g+','+p.color.b+','+(p.color.a/255)+')" stroke="'+(sw>0?'rgba(0,0,0,.55)':'none')+'" stroke-width="'+sw+'"/>'}
function tpUpdate(){tpSyncLabels();let r=tpRun();tpState.result=r;let prev=tpEl('tpPreview');if(!r||!r.paths.length){prev.innerHTML='<div class="hint">変換できる領域がありません。設定を変えてください。</div>';tpEl('tpStats').textContent='パス 0 / 点 0';return}
 let sw=tpVal('tpStrokeW');let svg='<svg xmlns="'+svgNS+'" viewBox="0 0 '+tpState.srcCanvas.width+' '+tpState.srcCanvas.height+'" style="width:100%;height:100%;background:'+(r.center?'#ffffff':'repeating-conic-gradient(#8883 0 25%,transparent 0 50%) 0 0/16px 16px')+'">';
 r.paths.forEach(p=>{svg+=tpSvgPart(p,r,sw)});
 svg+='</svg>';prev.innerHTML=svg;
 let orig=tpEl('tpOriginal');if(tpState.srcCanvas){orig.width=tpState.srcCanvas.width;orig.height=tpState.srcCanvas.height;orig.getContext('2d').drawImage(tpState.srcCanvas,0,0)}
 tpEl('tpStats').textContent=tpState.srcName+(r.center?' ／ 中心線モード（線の中心を1本で拾っています）':'')+' ／ パス '+r.paths.length+' 本 ／ 点 '+r.pointsBefore+' → '+r.pointsAfter+'（'+(r.pointsBefore?Math.round(100*(1-r.pointsAfter/r.pointsBefore)):0)+'%削減）'}
function tpSchedule(){clearTimeout(tpState.timer);tpState.timer=setTimeout(tpUpdate,180)}
/* ===== Ver.20261231-15 自動調整（画像解析＋候補変換の採点で最適化） ===== */
function tpApplySettings(o){tpEl('tpMode').value=o.mode;tpEl('tpColors').value=o.colors;tpEl('tpOmit').value=o.omit;tpEl('tpBlur').value=o.blur;tpEl('tpSmooth').value=o.smooth;tpEl('tpSimplify').value=o.simplify;tpEl('tpThresh').value=o.thresh;tpEl('tpMinArea').value=o.minArea||0;tpEl('tpMaxDim').value=o.maxDim;tpEl('tpStrokeW').value=0;tpEl('tpCurve').checked=!!o.curve;tpEl('tpRightAngle').checked=!!o.right;tpEl('tpRemoveBg').checked=true;tpSyncLabels()}
function tpAnalyze(){let src=tpState.srcCanvas;if(!src)return null;let sc=Math.min(1,640/Math.max(src.width,src.height));let w=Math.max(1,Math.round(src.width*sc)),h=Math.max(1,Math.round(src.height*sc));let c=document.createElement('canvas');c.width=w;c.height=h;let x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(src,0,0,w,h);let d=x.getImageData(0,0,w,h).data;let hist=new Array(256).fill(0),sat=0,white=0,dark=0,n=w*h,cols=new Set();
 for(let i=0;i<d.length;i+=4){let r=d[i],g=d[i+1],b=d[i+2],lum=Math.round(.299*r+.587*g+.114*b);hist[lum]++;sat+=(Math.max(r,g,b)-Math.min(r,g,b))/255;if(lum>242)white++;if(lum<128)dark++;cols.add(((r>>4)<<8)|((g>>4)<<4)|(b>>4))}
 let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sumB=0,wB=0,maxV=0,otsu=128;for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;let wF=n-wB;if(!wF)break;sumB+=i*hist[i];let mB=sumB/wB,mF=(sum-sumB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>maxV){maxV=v;otsu=i}}
 return{w,h,canvas:c,otsu,sat:sat/n,white:white/n,dark:dark/n,unique:cols.size}}
function tpScore(r,an,lineart){if(!r||!r.paths.length)return-1;let W2=384,H2=Math.max(1,Math.round(384*an.h/an.w));let c=document.createElement('canvas');c.width=W2;c.height=H2;let x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,W2,H2);
 r.paths.forEach(p=>{try{let path=new Path2D(tpPathD(p,W2/r.tw,H2/r.th));if(p.center){x.strokeStyle='rgb('+p.color.r+','+p.color.g+','+p.color.b+')';x.lineWidth=1.15;x.lineCap='round';x.lineJoin='round';x.stroke(path)}else{x.fillStyle='rgba('+p.color.r+','+p.color.g+','+p.color.b+','+(p.color.a/255)+')';x.fill(path,'evenodd')}}catch(e){}});
 let got=x.getImageData(0,0,W2,H2).data;let rc=document.createElement('canvas');rc.width=W2;rc.height=H2;let rx=rc.getContext('2d',{willReadFrequently:true});rx.drawImage(an.canvas,0,0,W2,H2);let ref=rx.getImageData(0,0,W2,H2).data;let inter=0,uni=0,mad=0,gotInk=0,refInk=0;
 for(let i=0;i<got.length;i+=4){let gl=.299*got[i]+.587*got[i+1]+.114*got[i+2],rl=.299*ref[i]+.587*ref[i+1]+.114*ref[i+2];let gi=gl<210,ri=rl<220;if(gi)gotInk++;if(ri)refInk++;if(gi&&ri)inter++;if(gi||ri)uni++;mad+=Math.abs(got[i]-ref[i])+Math.abs(got[i+1]-ref[i+1])+Math.abs(got[i+2]-ref[i+2])}
 let iou=(gotInk&&refInk)?2*inter/(gotInk+refInk):0,sim=1-(mad/(got.length/4))/765;let base=lineart?iou:sim;return base-Math.min(.04,.012*Math.log10(1+r.pointsAfter/500))}
async function tpAutoAdjust(){let btn=tpEl('tpAuto'),info=tpEl('tpAutoInfo');if(!tpState.srcCanvas){info.textContent='先に画像を選んでください。';return}
 btn.disabled=true;btn.textContent='🪄 自動調整中…';try{
 let an=tpAnalyze();let src=tpState.srcCanvas;let maxDim=Math.max(800,Math.min(1600,Math.round(Math.max(src.width,src.height)/50)*50));
 let lineart=an.white>.5&&an.sat<.09;let kind=lineart?'図面・線画':(an.white>.35&&an.unique<220?'ロゴ・イラスト':(an.sat>.12||an.unique>900?'写真':'イラスト'));
 let before=tpScore(tpState.result,an,lineart);let T=an.otsu;let cands=[];
 if(lineart&&an.dark<.12){let b={mode:'center',colors:2,blur:0,minArea:0,maxDim,curve:false,right:true};
  cands=[{...b,thresh:T,omit:2,smooth:3,simplify:.5},{...b,thresh:Math.min(220,T+30),omit:2,smooth:3,simplify:.5},{...b,thresh:Math.max(40,T-35),omit:4,smooth:3,simplify:.5},{...b,thresh:T,omit:8,smooth:3,simplify:1},{...b,thresh:Math.min(220,T+45),omit:4,smooth:3,simplify:.5},{...b,thresh:T,omit:1,smooth:2,simplify:0,maxDim:Math.min(1600,maxDim+400)}]}
 else if(lineart){let b={mode:'mono',colors:2,blur:0,minArea:0,maxDim,curve:false,right:true};
  cands=[{...b,thresh:T,omit:2,smooth:3,simplify:.5},{...b,thresh:Math.min(220,T+30),omit:2,smooth:3,simplify:.5},{...b,thresh:Math.max(40,T-35),omit:4,smooth:3,simplify:.5},{...b,thresh:T,omit:8,smooth:5,simplify:1,curve:true},{...b,thresh:Math.min(220,T+45),omit:8,smooth:4,simplify:1},{mode:'gray',colors:4,blur:0,minArea:0,maxDim,thresh:T,omit:4,smooth:3,simplify:.5,curve:false,right:true},{...b,thresh:T,omit:0,smooth:2,simplify:0,maxDim:Math.min(1600,maxDim+400)}]}
 else if(kind==='写真'){let b={mode:'color',thresh:128,minArea:0,curve:true,right:false};cands=[{...b,colors:32,omit:8,blur:1,smooth:5,simplify:1,maxDim:1200},{...b,colors:16,omit:16,blur:1,smooth:7,simplify:2,maxDim:800},{...b,colors:48,omit:4,blur:.5,smooth:4,simplify:.5,maxDim:1200},{...b,colors:24,omit:24,blur:1.5,smooth:6,simplify:1.5,maxDim:1000}]}
 else{let b={mode:'color',thresh:128,minArea:0,curve:true,right:kind.indexOf('ロゴ')===0};cands=[{...b,colors:8,omit:8,blur:0,smooth:5,simplify:1,maxDim},{...b,colors:16,omit:16,blur:1,smooth:7,simplify:2,maxDim:800},{...b,colors:6,omit:24,blur:0,smooth:8,simplify:3,maxDim:1000},{...b,colors:24,omit:4,blur:0,smooth:4,simplify:.5,maxDim}]}
 let best=null,bestScore=-9,bestRaw=-9;
 for(let i=0;i<cands.length;i++){info.textContent='🪄 自動調整中… '+kind+'と判定、候補 '+(i+1)+'／'+cands.length+' を変換して比べています';await new Promise(r=>setTimeout(r,10));tpApplySettings(cands[i]);let r=tpRun();let sc2=tpScore(r,an,lineart);let adj=sc2+(lineart&&cands[i].mode==='center'?0.07:0);if(adj>bestScore){bestScore=adj;best=cands[i];bestRaw=sc2}}
 if(best){tpApplySettings(best);tpEl('tpPreset').value='';tpUpdate();
  let pct=v=>Math.max(0,Math.round(v*100));
  info.textContent='✅ 自動調整しました：'+kind+'と判定（白い部分'+pct(an.white)+'％／色の濃さ'+pct(an.sat)+'％／自動しきい値'+an.otsu+'）。候補'+cands.length+'通りを実際に変換して元画像と比べ、一番合う設定を選びました（一致度 約'+pct(before)+'％ → 約'+pct(bestRaw)+'％）。方式＝'+(best.mode==='center'?'中心線（線の中心を1本で拾う）':best.mode==='mono'?'白黒（輪郭）':best.mode==='gray'?'グレースケール':'カラー')+'、しきい値'+best.thresh+'、省略'+best.omit+'、ぼかし'+best.blur+'、解析サイズ'+best.maxDim+'px。細い線や小さい文字を残すため、ぼかし・省略・縮小を抑えています。'+(best.mode==='center'?'線の中心を1本で拾うので、図面の線が二重線になりません。':'')}
 }catch(e){info.textContent='自動調整できませんでした：'+e.message}
 btn.disabled=false;btn.textContent='🪄 自動調整（画像に合わせて最適化）'}

function tpClose(){tpEl("tpDialog").style.display="none"}
function tpOpen(){build();tpEl("tpDialog").style.display="flex";tpSyncLabels();if(tpState.srcCanvas)tpUpdate();else tpEl("tpFile").click()}
function tpImport(){var r=tpState.result;if(!r||!r.paths.length){toast("取り込める変換結果がありません。先に画像を選んでください");return}
 var sw=tpVal("tpStrokeW"),W=tpState.srcCanvas.width,H=tpState.srcCanvas.height;
 var parts=r.paths.map(function(p){return tpSvgPart(p,r,sw)});
 var svg='<svg xmlns="'+svgNS+'" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+parts.join("")+"</svg>";
 if(window.CADIO&&window.CADIO.importTracedSvg){window.CADIO.importTracedSvg(svg,tpState.srcName||"ベクター変換",function(fn,count,note){toast("ベクター変換："+count+"要素を取り込みました（パス"+r.paths.length+"本）");if(window.__cad2d&&window.__cad2d.redraw)window.__cad2d.redraw()});tpClose()}
 else toast("取り込み機能が見つかりません")}
function tpExportSVG(){var r=tpState.result;if(!r||!r.paths.length){toast("書き出せる変換結果がありません");return}var sw=tpVal("tpStrokeW"),W=tpState.srcCanvas.width,H=tpState.srcCanvas.height;var parts=r.paths.map(function(p){return tpSvgPart(p,r,sw)});download(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="'+svgNS+'" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+parts.join("")+"</svg>"],{type:"image/svg+xml"}),"vector.svg");toast("SVGを保存しました")}
function tpFlatten(path,sx,sy){var pts=[];path.segs.forEach(function(s,i){if(i===0)pts.push([s.x1*sx,s.y1*sy]);if(s.type==="Q"){var x0=s.x1*sx,y0=s.y1*sy,cx=s.x2*sx,cy=s.y2*sy,x1=s.x3*sx,y1=s.y3*sy;for(var k=1;k<=8;k++){var t=k/8,u=1-t;pts.push([u*u*x0+2*u*t*cx+t*t*x1,u*u*y0+2*u*t*cy+t*t*y1])}}else pts.push([s.x2*sx,s.y2*sy])});return pts}
function tpExportDXF(){var r=tpState.result;if(!r||!r.paths.length){toast("書き出せる変換結果がありません");return}var H=tpState.srcCanvas.height,out=["0","SECTION","2","HEADER","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","ENTITIES"];r.paths.forEach(function(p){var pts=tpFlatten(p,r.scaleX,r.scaleY);if(pts.length<2)return;out.push("0","LWPOLYLINE","8","VECTOR","90",String(pts.length),"70",p.open?"0":"1");pts.forEach(function(pt){out.push("10",pt[0].toFixed(3),"20",(H-pt[1]).toFixed(3))})});out.push("0","ENDSEC","0","EOF");download(new Blob([out.join("\n")],{type:"application/dxf"}),"vector.dxf");toast("DXFを保存しました（1px=1mm）")}
function row(label,inner){return '<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><label style="flex:1">'+label+'</label>'+inner+"</div>"}
function slider(id,min,max,val,step){return '<input id="'+id+'" type="range" min="'+min+'" max="'+max+'" value="'+val+'" step="'+(step||1)+'" style="flex:1"><span id="'+id+'V" style="min-width:34px;text-align:right">'+val+"</span>"}
function build(){if(tpEl("tpDialog"))return;var d=document.createElement("div");d.id="tpDialog";
 d.style.cssText="position:fixed;inset:0;z-index:9998;background:rgba(3,6,16,.72);display:none;align-items:center;justify-content:center;padding:10px;box-sizing:border-box";
 d.innerHTML='<div style="background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;max-width:980px;width:100%;max-height:94dvh;overflow:auto;padding:16px;box-sizing:border-box">'
 +'<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:19px">🪄 高機能ベクター変換</h2><button id="tpClose">✕ 閉じる</button></div>'
 +'<p style="color:#b9c8ee">画像を選んで「🪄 自動調整」を押すと、図面・線画／ロゴ・イラスト／写真を判定して一番合う設定を選びます。プレビューを見ながら調整し、「この設定で取り込む」で図面の図形になります。図面で線が二重になる場合は、方式を「中心線」にすると線の中心を1本で拾います（自動調整でも図面・線画は中心線を優先します）。</p>'
 +'<div style="display:flex;gap:14px;flex-wrap:wrap"><div style="flex:1 1 380px;min-width:min(300px,100%)">'
 +'<div>元の画像</div><canvas id="tpOriginal" style="width:100%;height:170px;object-fit:contain;background:#8882;border:1px solid #46579f;border-radius:6px"></canvas>'
 +'<div style="margin-top:8px">変換プレビュー</div><div id="tpPreview" style="height:280px;border:1px solid #46579f;border-radius:6px;overflow:hidden"></div>'
 +'<div id="tpStats" style="margin-top:6px;color:#b9c8ee"></div>'
 +'<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button id="tpFileBtn">画像ファイルを選んで変換</button></div>'
 +'<input id="tpFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" style="display:none"></div>'
 +'<div style="flex:1 1 300px;min-width:min(280px,100%)">'
 +'<button id="tpAuto" style="width:100%;padding:12px;font-weight:700;background:#2f6fd0;color:#fff;border:0;border-radius:9px">🪄 自動調整（画像に合わせて最適化）</button>'
 +'<div id="tpAutoInfo" style="color:#b9c8ee;margin:6px 0">図面・線画・ロゴ・写真などを自動判定し、しきい値・省略・ぼかし・解析サイズなどを試して一番合う設定にします。</div>'
 +row("プリセット",'<select id="tpPreset"><option value="">選択…</option><option value="photo">写真</option><option value="illust" selected>イラスト</option><option value="logo">ロゴ・線画</option><option value="mono">白黒シルエット</option><option value="poster">ポスター風</option><option value="detail">詳細</option><option value="center">図面・中心線（線を1本で拾う）</option></select>')
 +row("方式",'<select id="tpMode"><option value="color">カラー</option><option value="gray">グレースケール</option><option value="mono">白黒（輪郭を拾う）</option><option value="center">中心線（図面の線を中心で1本）</option></select>')
 +row("色数",slider("tpColors",2,64,16))+row("省略（小さい点・領域を捨てる）",slider("tpOmit",0,64,16))
 +row("ぼかし",slider("tpBlur",0,5,1,0.5))+row("滑らかさ（曲線の丸み）",slider("tpSmooth",0,10,7))
 +row("線の単純化（点の削減）",slider("tpSimplify",0,10,2,0.5))+row("しきい値（白黒・透明）",slider("tpThresh",0,255,128))
 +row("最小面積",slider("tpMinArea",0,2000,0,10))+row("解析サイズ（最大辺px）",slider("tpMaxDim",200,1600,800,50))
 +row("輪郭線の太さ",slider("tpStrokeW",0,5,0,0.5))
 +'<label><input type="checkbox" id="tpCurve" checked> 曲線化する</label> <label><input type="checkbox" id="tpRightAngle"> 直角を強調</label><br>'
 +'<label><input type="checkbox" id="tpRemoveBg" checked> 白い背景を除く</label>'
 +'<p style="color:#b9c8ee">点が多いときは「省略」と「線の単純化」を上げてください。形が崩れるときは下げてください。中心線モードでは、しきい値で線の濃さを、省略で小さいゴミを、線の単純化で点の数を調整します。「直角を強調」で水平・垂直の線がまっすぐになります。</p></div></div>'
 +'<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button id="tpImport" style="padding:11px 18px;font-weight:700;background:#1d9d63;color:#fff;border:0;border-radius:9px">この設定で取り込む</button><button id="tpSvg">SVGで保存</button><button id="tpDxf">DXFで保存</button><button id="tpCancel">キャンセル</button></div></div>';
 document.body.appendChild(d);
 tpEl("tpAuto").onclick=tpAutoAdjust;tpEl("tpClose").onclick=tpClose;tpEl("tpCancel").onclick=tpClose;tpEl("tpImport").onclick=tpImport;
 tpEl("tpPreset").onchange=function(e){tpPreset(e.target.value)};
 ["tpMode","tpColors","tpOmit","tpBlur","tpSmooth","tpSimplify","tpThresh","tpMinArea","tpMaxDim","tpStrokeW","tpCurve","tpRightAngle","tpRemoveBg"].forEach(function(id){tpEl(id).addEventListener("input",tpSchedule);tpEl(id).addEventListener("change",tpSchedule)});
 tpEl("tpFileBtn").onclick=function(){tpEl("tpFile").click()};
 tpEl("tpFile").onchange=function(e){var f=e.target.files[0];if(!f)return;var im=new Image();im.onload=function(){var c=document.createElement("canvas");c.width=im.width;c.height=im.height;c.getContext("2d").drawImage(im,0,0);tpState.srcCanvas=c;tpState.srcName=f.name;URL.revokeObjectURL(im.src);tpUpdate()};im.onerror=function(){toast("画像を読み込めませんでした")};im.src=URL.createObjectURL(f);e.target.value=""};
 tpEl("tpSvg").onclick=tpExportSVG;tpEl("tpDxf").onclick=tpExportDXF;
 d.addEventListener("pointerdown",function(e){if(e.target===d)tpClose()});}
window.__okVector141={open:tpOpen,state:tpState,update:function(){build();tpUpdate()},auto:function(){build();return tpAutoAdjust()},run:function(){build();return tpRun()},setMode:function(m){build();tpEl('tpMode').value=m;tpUpdate()},svgPart:tpSvgPart,pathD:tpPathD};
})();
