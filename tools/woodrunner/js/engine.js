'use strict';
const $=id=>document.getElementById(id),cv=$('c');
const gl=cv.getContext('webgl2',{antialias:false,powerPreference:'high-performance'});
if(!gl){$('info').textContent='このブラウザはWebGL2に対応していません';$('start').remove();$('demoBtn').remove();$('q').remove();throw new Error('no webgl2')}
let hiQ=true,stage=0,easy=false;
for(const id of['stage','level'])$(id).onchange=()=>{stage=+$('stage').value;easy=$('level').value==='1';state='title';$('start').textContent='スタート';reset()};

/* ===== 手続き生成テクスチャ（画像ファイル不要） ===== */
let seed=7;const rnd=(a=0,b=1)=>a+(b-a)*((seed=(seed*16807)%2147483647)/2147483647);
function canvas(n){const c=document.createElement('canvas');c.width=c.height=n;return[c,c.getContext('2d',{willReadFrequently:true})]}
/* 端が繋がるように9方向に描く */
function wrap(g,n,x,y,f){for(const ox of[-n,0,n])for(const oy of[-n,0,n]){g.save();g.translate(x+ox,y+oy);f();g.restore()}}
function texture(c,repeat=true){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const w=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
  return t;
}
function normalMap(c,k){
  const n=c.width,s=c.getContext('2d').getImageData(0,0,n,n).data,[o,g]=canvas(n),im=g.createImageData(n,n);
  const h=(x,y)=>{const i=(((y+n)%n)*n+(x+n)%n)*4;return(s[i]+s[i+1]+s[i+2])/765};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=(h(x-1,y)-h(x+1,y))*k,dy=(h(x,y-1)-h(x,y+1))*k,l=Math.hypot(dx,dy,1),i=(y*n+x)*4;
    im.data.set([128+127*dx/l,128+127*dy/l,128+127/l,255],i);
  }
  g.putImageData(im,0,0);return o;
}
function barkCanvas(){
  const n=512,[c,g]=canvas(n);g.fillStyle='#33261a';g.fillRect(0,0,n,n);
  for(let i=0;i<900;i++){ /* 縦に割れた樹皮の板（約3割は苔で緑がかった板） */
    const x=rnd(0,n),y=rnd(0,n),w=rnd(7,18),h=rnd(60,200),mossy=rnd()<.22;
    const l=mossy?rnd(17,28):rnd(20,31),hue=mossy?rnd(68,98):rnd(18,32),sat=mossy?rnd(28,45):30+i%15;
    wrap(g,n,x,y,()=>{g.fillStyle='#241a10';g.beginPath();g.ellipse(2,3,w/2+2,h/2+2,0,0,7);g.fill();
      g.fillStyle=`hsl(${hue},${sat}%,${l}%)`;g.beginPath();
      for(let k=0;k<10;k++){const a=k/10*6.283;g.lineTo(Math.cos(a)*w/2*(.7+((k*7+i)%5)/9),Math.sin(a)*h/2)}g.fill()});
  }
  for(let i=0;i<5000;i++){const x=rnd(0,n),y=rnd(0,n),h=rnd(3,18);g.fillStyle=rnd()<.6?'rgba(10,5,2,.45)':'rgba(200,160,120,.25)';g.fillRect(x,y,rnd(1,2.5),h)}
  /* 苔のパッチ：片側（x<0.6n）を中心に厚く、反対側にも薄く広がる */
  for(let i=0;i<55;i++){const x=rnd()<.72?rnd(0,n*.6):rnd(0,n),y=rnd(0,n),r=rnd(16,48);
    for(let k=0;k<55;k++){const a=rnd(0,7),d=Math.sqrt(rnd())*r;
      wrap(g,n,x+Math.cos(a)*d,y+Math.sin(a)*d*1.5,()=>{g.fillStyle=`hsla(${rnd(74,112)},${rnd(38,56)}%,${rnd(15,31)}%,${rnd(.3,.6)})`;g.beginPath();g.arc(0,0,rnd(1.5,4),0,7);g.fill()})}}
  /* 樹皮の割れ目に沿う苔の縦筋と明るい苔の粒 */
  for(let i=0;i<800;i++){const x=rnd()<.7?rnd(0,n*.6):rnd(0,n),y=rnd(0,n);
    wrap(g,n,x,y,()=>{g.fillStyle=`hsla(${rnd(76,110)},${rnd(36,52)}%,${rnd(17,32)}%,${rnd(.26,.5)})`;g.beginPath();g.ellipse(0,0,rnd(1.2,3.2),rnd(5,20),0,0,7);g.fill()})}
  for(let i=0;i<1200;i++){g.fillStyle=`rgba(${rnd(70,115)|0},${rnd(120,155)|0},${rnd(40,70)|0},${rnd(.2,.45)})`;const x=rnd()<.7?rnd(0,n*.6):rnd(0,n),y=rnd(0,n);g.beginPath();g.arc(x,y,rnd(.8,3),0,7);g.fill()}
  return c;
}
function groundCanvas(){
  const n=1024,[c,g]=canvas(n);g.fillStyle='#3b2c1a';g.fillRect(0,0,n,n);
  for(let i=0;i<14000;i++){g.fillStyle=`hsl(${rnd(20,40)},${rnd(25,50)}%,${rnd(8,30)}%)`;g.fillRect(rnd(0,n),rnd(0,n),rnd(2,6),rnd(2,6))}
  for(let i=0;i<90;i++){const x=rnd(0,n),y=rnd(0,n),r=rnd(25,80); /* 苔 */
    for(let k=0;k<160;k++){const a=rnd(0,7),d=rnd()*r;wrap(g,n,x+Math.cos(a)*d,y+Math.sin(a)*d,()=>{g.fillStyle=`hsl(${rnd(75,105)},55%,${rnd(14,32)}%)`;g.beginPath();g.arc(0,0,rnd(2,5),0,7);g.fill()})}}
  for(let i=0;i<2600;i++){const x=rnd(0,n),y=rnd(0,n),a=rnd(0,7),s=rnd(7,17),col=`hsl(${rnd(18,55)},${rnd(35,70)}%,${rnd(18,44)}%)`; /* 落ち葉 */
    wrap(g,n,x,y,()=>{g.rotate(a);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(3,4,s,s*.5,0,0,7);g.fill();
      g.fillStyle=col;g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.8,s,0);g.quadraticCurveTo(0,s*.8,-s,0);g.fill();
      g.strokeStyle='rgba(40,20,5,.7)';g.lineWidth=1;g.beginPath();g.moveTo(-s,0);g.lineTo(s,0);g.stroke()})}
  for(let i=0;i<260;i++){const x=rnd(0,n),y=rnd(0,n),a=rnd(0,7),l=rnd(20,70); /* 小枝 */
    wrap(g,n,x,y,()=>{g.rotate(a);g.strokeStyle='#1c1008';g.lineWidth=rnd(2,5);g.beginPath();g.moveTo(0,0);g.lineTo(l*.5,rnd(-6,6));g.lineTo(l,0);g.stroke()})}
  return c;
}
function leafCanvas(){
  const n=512,[c,g]=canvas(n);
  for(let i=0;i<650;i++){const a=rnd(0,7),d=Math.sqrt(rnd())*225,x=256+Math.cos(a)*d,y=256+Math.sin(a)*d*.85,s=rnd(12,26);
    g.save();g.translate(x,y);g.rotate(rnd(0,7));g.fillStyle=`hsl(${rnd(72,115)},${rnd(45,70)}%,${rnd(14,40)}%)`;
    g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.7,s,0);g.quadraticCurveTo(0,s*.7,-s,0);g.fill();
    g.strokeStyle='rgba(200,230,120,.35)';g.beginPath();g.moveTo(-s,0);g.lineTo(s,0);g.stroke();g.restore()}
  return c;
}
function fernCanvas(){
  const n=256,[c,g]=canvas(n);g.strokeStyle='#4a6a22';g.lineWidth=5;g.beginPath();g.moveTo(128,256);g.lineTo(128,8);g.stroke();
  for(let i=0;i<22;i++){const y=240-i*10.5,l=105*(1-i/24);
    for(const s of[-1,1]){g.fillStyle=`hsl(${rnd(80,110)},60%,${rnd(22,38)}%)`;g.beginPath();g.moveTo(128,y);g.quadraticCurveTo(128+s*l*.6,y-18,128+s*l,y-14);g.quadraticCurveTo(128+s*l*.5,y+2,128,y+4);g.fill()}}
  return c;
}
const bark=barkCanvas(),ground=groundCanvas();
function stoneCanvas(){const n=256,[c,g]=canvas(n);g.fillStyle='#8a8278';g.fillRect(0,0,n,n);
  for(let i=0;i<2500;i++){const x=rnd(0,n),y=rnd(0,n),a=rnd(2,i<150?22:6);wrap(g,n,x,y,()=>{g.fillStyle=`rgba(${rnd()<.5?'30,25,20':'215,205,190'},${rnd(.08,.3)})`;g.beginPath();g.ellipse(0,0,a,a*.5,rnd(0,3),0,7);g.fill()})}return c}
const stone=stoneCanvas();
const TEX={stone:texture(stone),stoneN:texture(normalMap(stone,4)),bark:texture(bark),barkN:texture(normalMap(bark,2.5)),ground:texture(ground),groundN:texture(normalMap(ground,4)),leaf:texture(leafCanvas(),false),fern:texture(fernCanvas(),false)};

/* ===== シェーダ ===== */
function program(vs,fs){
  const p=gl.createProgram();
  for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;\n'+s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}
  return{p,u};
}
const SUN=(()=>{const v=[-.16,.27,-.95],l=Math.hypot(...v);return v.map(a=>a/l)})();
/* 地形の高さ。JSとGLSLで同じ式 */
const HF='sin(x*.31+z*.17)*.38+sin(z*.43-x*.11)*.28+sin(x*.9)*sin(z*.7)*.2+sin(x*2.1+z*1.3)*.06+sin(z*2.7-x*1.7)*.04';
const height=(x,z)=>{const s=Math.sin;if(stage===2)return s(x*.23+z*.31)*.18+s(z*.57-x*.19)*.1;if(stage===3)return s(x*.07+z*.045+s(z*.06)*1.5)*1.5+s(z*.13-x*.09)*.5;return s(x*.31+z*.17)*.38+s(z*.43-x*.11)*.28+s(x*.9)*s(z*.7)*.2+s(x*2.1+z*1.3)*.06+s(z*2.7-x*1.7)*.04};
const COMMON=`
const vec3 SUN=vec3(${SUN.map(v=>v.toFixed(5))});
const vec3 SUNC=vec3(1.9,1.45,.85);
uniform int stage;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
vec3 fogColor(vec3 d){float s=max(dot(d,SUN),0.);vec3 b=stage==0?vec3(.16,.25,.2):stage==1?vec3(.5,.66,.78):stage==2?vec3(.42,.6,.76):vec3(.78,.62,.42);return b+(vec3(.5,.42,.2)*pow(s,6.)+vec3(.8,.65,.35)*pow(s,40.))*(stage==0?1.:.35);}
`;
const main=program(`
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=3)in vec4 c;layout(location=4)in mat4 M;
uniform mat4 VP;uniform int mode,stage;uniform float dist,zo,time;
out vec3 W,N;out vec2 T;out vec4 C;
float H(float x,float z){
  if(stage==2)return sin(x*.23+z*.31+time*1.4)*.18+sin(z*.57-x*.19+time*2.1)*.1;
  if(stage==3)return sin(x*.07+z*.045+sin(z*.06)*1.5)*1.5+sin(z*.13-x*.09)*.5;
  return ${HF};}
void main(){
  vec4 w=M*vec4(p,1.);N=normalize(mat3(M)*n);T=t;C=c;
  if(mode==2){w.z+=zo;float x=w.x,z=w.z-dist;w.y=H(x,z);
    N=normalize(vec3(H(x-.1,z)-H(x+.1,z),.2,H(x,z-.1)-H(x,z+.1)));T=vec2(x,z)/7.;}
  if(mode==3)w.x+=sin(time*1.3+w.z*.7+w.y)*.06*(1.-t.y);
  W=w.xyz;gl_Position=VP*w;
}`,COMMON+`
in vec3 W,N;in vec2 T;in vec4 C;uniform int mode;uniform float dist,glow;uniform vec3 eye;
uniform sampler2D tex,nmap;uniform float time;out vec4 o;
void main(){
  vec3 V=eye-W;float D=length(V);V/=D;vec3 n=normalize(N),base=C.rgb;float gloss=C.a,al=1.;
  if(mode==1||mode==2){
    base=texture(tex,T).rgb*C.rgb;if(mode==1)base*=vec3(.68,.64,.62);
    vec3 dp1=dFdx(W),dp2=dFdy(W);vec2 du1=dFdx(T),du2=dFdy(T);
    vec3 a=cross(dp2,n),b=cross(n,dp1),tx=a*du1.x+b*du2.x,ty=a*du1.y+b*du2.y;
    float k=inversesqrt(max(max(dot(tx,tx),dot(ty,ty)),1e-12));
    vec3 m=texture(nmap,T).xyz*2.-1.;n=normalize(mat3(tx*k,ty*k,n)*m);gloss=0.;
  }
  if(mode==2&&stage==2){ /* 海面 */
    vec2 q=vec2(W.x,W.z-dist);
    vec3 wn=normalize(N+vec3(ns(q*.9+time*.8)-.5+(ns(q*2.7-time*1.3)-.5)*.6,0.,ns(q*.9+17.-time*.7)-.5+(ns(q*2.7+9.+time)-.5)*.6)*.55/(1.+D*.02));
    vec3 rf=reflect(-V,wn);rf.y=abs(rf.y);
    float fr=.04+.96*pow(1.-max(dot(wn,V),0.),5.);
    vec3 w=mix(vec3(.008,.11,.17),mix(fogColor(rf),vec3(.12,.34,.72),smoothstep(0.,.5,rf.y)),fr)+SUNC*pow(max(dot(rf,SUN),0.),180.)*2.5;
    w=mix(w,vec3(.8,.88,.9),smoothstep(.72,.9,ns(q*vec2(.5,.9)+time*.3)*.6+ns(q*3.)*.4)*.6);
    o=vec4(mix(w,fogColor(-V),smoothstep(60.,220.,D)),0.);return;}
  if(mode==2&&stage==3){ /* 砂漠：風紋 */
    vec2 q=vec2(W.x,W.z-dist);float ph=q.y*5.+q.x*1.3+ns(q*.35)*9.;
    n=normalize(n+vec3(.25,0.,1.)*cos(ph)*.32/(1.+D*.05));gloss=0.;
    base=vec3(.66,.43,.2)*(.86+.2*ns(q*.12)+.1*ns(q*14.)+.05*sin(ph));}
  if(mode==2&&stage==1)base*=vec3(.8,1.35,.6);
  if(mode==3){vec4 s=texture(tex,T);if(s.a<.45)discard;base=s.rgb*C.rgb*.7;if(dot(n,V)<0.)n=-n;}
  if(mode==4){o=vec4(C.rgb*1.6,0.);return;}
  /* 木漏れ日：太陽方向に投影した葉の隙間模様 */
  float lit=1.;
  if(mode!=0&&stage==0){vec2 q=vec2(W.x-SUN.x/SUN.y*W.y,W.z-dist-SUN.z/SUN.y*W.y);
    lit=smoothstep(.42,.68,ns(q*.27)*.65+ns(q*.9)*.35);}
  float dif=max(dot(n,SUN),0.);
  vec3 amb=mix(vec3(.16,.13,.09),vec3(.33,.44,.48),n.y*.5+.5);
  vec3 col=base*(amb+SUNC*dif*(.12+.95*lit));
  if(mode==1)col+=base*SUNC*pow(1.-max(dot(n,V),0.),3.)*max(dot(-V,SUN),0.)*1.5;
  if(mode==3)col+=base*SUNC*(pow(max(dot(-V,SUN),0.),3.)*1.4+.25*lit);
  if(mode==0){vec3 h=normalize(SUN+V),r=reflect(-V,n);
    col=base*(amb*1.2+SUNC*dif*.75)+SUNC*pow(max(dot(n,h),0.),mix(8.,90.,gloss))*gloss*1.3
       +mix(vec3(.08,.07,.04),vec3(.3,.45,.45),smoothstep(-.2,.6,r.y))*gloss*.45;
    col*=.93+.14*ns(W.xz*38.+W.y*29.);}
  if(mode!=0)col=mix(col,fogColor(-V),(1.-exp(-D*.0085))*smoothstep(18.,90.,D));
  o=vec4(col+glow,0.);
}`);
const quad=`out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`;
const sky=program(quad,COMMON+`
in vec2 uv;uniform vec2 scale;uniform float dist;uniform mat3 rot;out vec4 o;
void main(){
  vec3 d=rot*normalize(vec3((uv*2.-1.)*scale,-1.));
  if(d.y<-.08){o=vec4(fogColor(d),0.);return;}float s=max(dot(d,SUN),0.);
  vec3 c=mix(fogColor(d),vec3(.55,.72,.85),smoothstep(.1,.7,d.y))+SUNC*(pow(s,600.)*2.+pow(s,25.)*.2);
  if(stage!=0){
    vec3 top=stage==3?vec3(.28,.5,.82):vec3(.12,.34,.72);
    vec3 k=mix(fogColor(d),top,smoothstep(0.,.55,d.y))+SUNC*(pow(s,900.)*2.5+pow(s,40.)*.15);
    vec2 cq=d.xz/(abs(d.y)+.12)+vec2(0.,-dist*.0015);
    float cl=smoothstep(.55,.85,ns(cq*1.3)*.6+ns(cq*3.7)*.28+ns(cq*9.)*.12)*smoothstep(.02,.18,d.y)*(stage==3?.35:.85);
    o=vec4(mix(k,vec3(.95,.94,.92),cl),smoothstep(0.,.05,d.y)*(1.-cl));return;}
  vec2 q=d.xy/(abs(d.z)*.6+.5)+vec2(0.,dist*.004);
  float leaf=ns(q*7.)*.55+ns(q*19.)*.3+ns(q*55.)*.15;
  float cover=smoothstep(.5,.6,leaf+d.y*.12-pow(s,30.)*.22);
  c=mix(c,vec3(.035,.085,.04)+vec3(.25,.3,.08)*pow(s,8.),cover);
  float far=smoothstep(.55,.62,ns(vec2(d.x*38.,d.y*3.)))*(1.-smoothstep(.02,.3,d.y));
  c=mix(c,fogColor(d)*.45,far);
  o=vec4(c,(1.-cover)*(1.-far)*smoothstep(-.02,.08,d.y));
}`);
const beam=program(`
layout(location=0)in vec3 p;layout(location=2)in vec2 t;layout(location=4)in mat4 M;
uniform mat4 VP;out vec2 T;out vec3 W;
void main(){vec4 w=M*vec4(p,1.);W=w.xyz;T=t;gl_Position=VP*w;}`,`
in vec2 T;in vec3 W;uniform float time;out vec4 o;
void main(){float e=sin(T.x*3.14159);float a=e*e*sin(T.y*3.14159)*smoothstep(3.,16.,-W.z)*(1.-smoothstep(90.,150.,-W.z));
  a*=.75+.25*sin(T.x*17.+W.z*.3+time*.4);o=vec4(vec3(1.,.82,.45)*a*.24,0.);}`);
const rays=program(quad,`
in vec2 uv;uniform sampler2D tex;uniform vec2 sp;out vec4 o;
void main(){vec2 d=(sp-uv)/40.;vec2 q=uv;float w=1.;vec3 c=vec3(0);
  for(int i=0;i<40;i++){q+=d;vec4 s=texture(tex,q);c+=min(s.rgb,vec3(1.6))*s.a*w;w*=.955;}
  o=vec4(c/17.,1.);}`);
const post=program(quad,`
in vec2 uv;uniform sampler2D tex,ray;uniform float speed,rk;out vec4 o;
void main(){
  vec2 v=uv-.5;float r=dot(v,v);vec3 c=texture(tex,uv).rgb;
  for(int i=1;i<=5;i++)c+=texture(tex,uv-v*float(i)*speed*r).rgb;c/=6.;
  c+=texture(ray,uv).rgb*rk*vec3(1.1,.9,.55);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c*=1.-r*.55;o=vec4(pow(c,vec3(.95)),1.);
}`);

/* ===== 行列 ===== */
function persp(f,a,n,z){const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]}
function trs(x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);
  return[(c*e+d*b*f)*sx,a*f*sx,(-d*e+c*b*f)*sx,0,
         (-c*f+d*b*e)*sy,a*e*sy,(d*f+c*b*e)*sy,0,
         d*a*sz,-b*sz,c*a*sz,0, x,y,z,1];
}
function mul(a,b){const r=new Array(16);for(let c=0;c<4;c++)for(let l=0;l<4;l++)r[c*4+l]=a[l]*b[c*4]+a[4+l]*b[c*4+1]+a[8+l]*b[c*4+2]+a[12+l]*b[c*4+3];return r}
const tp=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];

/* ===== 形状 ===== */
const builder=()=>({v:[],i:[]});
function vert(b,p,n,t,c){b.v.push(p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],c[0],c[1],c[2],c[3]??0);return b.v.length/12-1}
/* パラメトリック曲面。法線は周囲の点から計算 */
function surf(b,nu,nv,f,col,uvs=[1,1],M){
  const F=(u,v)=>M?tp(M,f(u,v)):f(u,v),s=b.v.length/12;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=i/nu,v=j/nv,e=.002,v0=Math.max(v-e,.001),v1=Math.min(v+e,.999),vv=Math.min(Math.max(v,.001),.999);
    const a=F(u+e,vv),c=F(u-e,vv),d=F(u,v1),g=F(u,v0),x=[a[0]-c[0],a[1]-c[1],a[2]-c[2]],y=[d[0]-g[0],d[1]-g[1],d[2]-g[2]];
    let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];const l=Math.hypot(...n)||1;
    vert(b,F(u,v),n.map(k=>k/l),[u*uvs[0],v*uvs[1]],col);
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s+j*(nu+1)+i,c=a+nu+1;b.i.push(a,a+1,c,a+1,c+1,c)}
}
/* 回転体（断面は超楕円）：prof=[[z,半径x,半径y,中心y],…] */
function loft(b,prof,col,M,sq=1,seg=20){
  const N=prof.length-1,pw=a=>Math.sign(a)*Math.abs(a)**sq;
  surf(b,seg,N*3,(u,v)=>{const k=Math.min(v*N,N-1e-6),i=k|0,t=k-i,A=prof[i],B=prof[i+1],l=j=>(A[j]||0)+((B[j]||0)-(A[j]||0))*t,a=-u*6.28319;
    return[pw(Math.cos(a))*l(1),pw(Math.sin(a))*l(2)+l(3),l(0)]},col,[1,1],M);
}
/* 曲がったパイプ */
function tube(b,pts,r,col,seg=8){
  const bz=t=>{let q=pts.map(p=>p.slice());for(let k=q.length-1;k>0;k--)for(let i=0;i<k;i++)q[i]=q[i].map((a,j)=>a+(q[i+1][j]-a)*t);return q[0]};
  surf(b,seg,16,(u,v)=>{const p=bz(v),q=bz(v+.01),p0=bz(v-.01),d=q.map((a,i)=>a-p0[i]),l=Math.hypot(...d)||1,t=d.map(a=>a/l);
    let s=[t[2],0,-t[0]];if(Math.hypot(...s)<.01)s=[1,0,0];const sl=Math.hypot(...s);s=s.map(a=>a/sl);
    const w=[t[1]*s[2]-t[2]*s[1],t[2]*s[0]-t[0]*s[2],t[0]*s[1]-t[1]*s[0]],a=u*6.28319,R=typeof r==='function'?r(v):r;
    return p.map((x,i)=>x+(s[i]*Math.cos(a)+w[i]*Math.sin(a))*R)},col);
}
function upload(b,max=1){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b.v),gl.STATIC_DRAW);
  [3,3,2,4].reduce((off,s,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,48,off);return off+s*4},0);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(b.i),gl.STATIC_DRAW);
  const inst=gl.createBuffer(),data=new Float32Array(max*16);gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(4+i,1)}
  gl.bindVertexArray(null);return{vao,inst,data,n:b.i.length,count:0,max};
}
function add(m,M){if(m.count<m.max)m.data.set(M,16*m.count++)}
function flush(m){if(!m.count)return;gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.inst);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.data,0,m.count*16);
  gl.drawElementsInstanced(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0,m.count);m.count=0}

const WHITE=[1,1,1,0];
const trunkB=builder(); /* 根張りと凸凹のある幹（半径1・高さ1） */
surf(trunkB,28,30,(u,v)=>{const a=-u*6.28319,y=v*v*.55+v*.45,root=Math.exp(-y*38)*(.6+.55*Math.max(0,Math.sin(a*5)));
  const r=(1-y*.3)*(1+Math.sin(a*7+Math.sin(y*30))*.045+Math.sin(a*13+Math.sin(y*55))*.025)+root;return[Math.cos(a)*r,y-.012,Math.sin(a)*r]},WHITE,[4,9]);
function card(b,w,h,y0,ry,bend=0,tilt=0){ /* 葉の板ポリゴン */
  const M=trs(0,0,0,1,1,1,0,ry);
  surf(b,2,5,(u,v)=>[(u-.5)*w,y0+h*v*(1-bend*v*.55),-v*v*bend*h-v*tilt],WHITE,[1,1],M);
  for(let k=b.v.length/12-18;k<b.v.length/12;k++)b.v[k*12+7]=1-b.v[k*12+7];
}
const leafB=builder();for(let i=0;i<3;i++)card(leafB,2,2,-1,i*1.047,0,(i-1)*.6);
surf(leafB,2,2,(u,v)=>[(u-.5)*2,0,(.5-v)*2],WHITE);
const fernB=builder();for(let i=0;i<7;i++)card(fernB,.7,1.5,0,i*.9,.95,0);
const rockB=builder();surf(rockB,14,10,(u,v)=>{const a=-u*6.28319,p=(v-.5)*3.14159,k=1+Math.sin(a*3+p*4)*.18+Math.sin(a*7)*Math.sin(p*5)*.1;
  return[Math.cos(p)*Math.cos(a)*k,Math.sin(p)*k*.6,Math.cos(p)*Math.sin(a)*k]},[.55,.6,.45,0],[2,1]);
const groundB=builder(),DZ=.7;
{const nx=150,nz=630;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const t=i/nx*2-1;vert(groundB,[Math.sign(t)*(Math.abs(t)**1.4)*75,0,220-j*DZ],[0,1,0],[0,0],[1.15,1.1,1,0])}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,c=a+nx+1;groundB.i.push(a,a+1,c,a+1,c+1,c)}}
const beamB=builder();surf(beamB,6,8,(u,v)=>[u-.5,v,0],WHITE);

/* ===== 自機：Aratech 74-Z スピーダーバイク＋ライダー（取込みモデル） =====
   バイク：「Star Wars Aratech 74z Speeder Bike」by tegnemaskin／CC BY
   https://sketchfab.com/3d-models/star-wars-aratech-74z-speeder-bike-efbdcedb6f0a483b9046daa716d1ff6a
   ライダー：「Scout Clone Trooper」by MultiGame models／CC BY
   https://sketchfab.com/3d-models/scout-clone-trooper-a5a70b6e648a4be499d07e4c9e83820e
   軽量化・頂点カラー化・乗車姿勢ポーズ付けをして使用 */
function decodeModel(M){
  const bin=atob(M.d.replace(/\s/g,'')),buf=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
  const dv=new DataView(buf.buffer),v=new Float32Array(M.n*12),idx=new Uint32Array(M.m*3);
  let o=0;
  for(let i=0;i<M.n;i++)for(let k=0;k<3;k++){v[i*12+k]=M.lo[k]+dv.getUint16(o,true)*M.sc[k];o+=2}
  for(let i=0;i<M.n;i++)for(let k=0;k<3;k++){v[i*12+3+k]=dv.getInt8(o++)/127}
  for(let i=0;i<M.n;i++){v[i*12+6]=0;v[i*12+7]=0;for(let k=0;k<4;k++)v[i*12+8+k]=buf[o++]/255}
  for(let i=0;i<M.m*3;i++){idx[i]=dv.getUint16(o,true);o+=2}
  return{v:[...v],i:[...idx]};
}
const bikeB=decodeModel(window.MODEL_BIKE),riderB=decodeModel(window.MODEL_RIDER),armsB=decodeModel(window.MODEL_ARMS);
const laser=[[0,-0.89,-1.26]];
const M_trunk=upload(trunkB,540),M_leaf=upload(leafB,2200),M_fern=upload(fernB,320),M_rock=upload(rockB,60),M_ground=upload(groundB),M_beam=upload(beamB,48),M_bike=upload(bikeB),M_rider=upload(riderB),M_arms=upload(armsB),M_crag=upload(rockB,60);
/* ドローン・レーザー・破片 */
const droneB=builder();loft(droneB,[[-.5,.01,.01],[-.4,.3,.25],[0,.55,.42],[.35,.45,.34],[.5,.01,.01]],[.22,.24,.27,.85]);
for(const s of[-1,1]){tube(droneB,[[s*.4,0,0],[s*.9,.15,0],[s*1.35,-.05,0]],.06,[.4,.42,.45,.8]);loft(droneB,[[-.35,.01,.01],[-.2,.14,.14],[.25,.1,.1],[.3,.01,.01]],[.12,.13,.15,.6],trs(s*1.4,-.05,0,1,1,1))}
const eyeB=builder();loft(eyeB,[[-.08,.005,.005],[-.04,.14,.14],[.02,.14,.14],[.05,.005,.005]],[1,.08,.03,0]);
const ballB=c=>{const b=builder();loft(b,[[-1,.001,.001],[-.6,.8,.8],[0,1,1],[.6,.8,.8],[1,.001,.001]],c,null,1,8);return b};
/* 敵機体（深紅の戦闘スピーダー＋パイロット） */
const enemyB=builder();
{const b=enemyB,CR=[.42,.045,.055,.75],DK=[.03,.035,.045,.4],ME=[.3,.32,.34,.9],GL=[.05,.08,.12,.95],RD=[1,.12,.04,0];
 const T=(x,y,z)=>trs(x,y,z,1,1,1);
 loft(b,[[-2.7,.02,.02,-.1],[-2.3,.28,.22,-.1],[-1.4,.42,.34,-.05],[-.4,.46,.38,0],[.5,.38,.34,.05],[.95,.18,.2,.08],[1.05,.02,.02,.08]],CR,null,.7,28);
 loft(b,[[-1.25,.04,.04,.22],[-1.05,.3,.28,.26],[-.45,.34,.34,.28],[-.15,.2,.22,.26]],GL,null,.8,24); /* キャノピー */
 for(const s of[-1,1]){
  const x=s*.88;
  loft(b,[[-2.25,.02,.02],[-2.1,.2,.2],[-1.2,.25,.25],[.2,.24,.24],[.62,.18,.18],[.7,.02,.02]],DK,T(x,-.08,0),1,24);
  for(const z of[-1.9,-.6,.35])loft(b,[[z-.05,.2,.2],[z,.28,.28],[z+.05,.2,.2]],ME,T(x,-.08,0),1,24);
  loft(b,[[.66,.14,.14],[.76,.16,.16],[.8,.02,.02]],RD,T(x,-.08,0),1,20); /* 後部エンジン光 */
  tube(b,[[s*.26,-.12,-2.35],[s*.34,-.1,-3.3]],.045,DK,10);
  loft(b,[[-3.42,.01,.01],[-3.34,.06,.06],[-3.26,.01,.01]],RD,T(s*.35,-.1,0),1,12);
  tube(b,[[s*.3,-.05,-1.7],[x-s*.15,-.06,-1.55]],.07,ME,10);
  tube(b,[[s*.32,0,.45],[x-s*.15,-.02,.5]],.07,ME,10);
  surf(b,5,2,(u,v)=>[s*(.3+u*1.2),.02+u*.22,.05+v*.8-u*.3],CR); /* 主翼 */
  surf(b,4,2,(u,v)=>[s*(.75+u*.35),.12+u*.55,.55+v*.45-u*.15],DK); /* 尾翼 */
  tube(b,[[s*.3,.34,.32],[s*.46,.14,-.05],[s*.46,.1,-.3]],v=>.075-v*.02,DK,12); /* パイロットの腕 */
 }
 surf(b,4,2,(u,v)=>[0,.25+u*.75,.35+v*.65-u*.2],CR); /* 垂直尾翼 */
 loft(b,[[-.05,.3,.3,.3],[.25,.36,.36,.32],[.6,.32,.34,.3],[.8,.12,.16,.26]],DK,null,.82,24); /* パイロット胴体 */
 loft(b,[[.08,.02,.02],[.18,.22,.24],[.38,.24,.26],[.56,.16,.18],[.62,.02,.02]],CR,T(0,.66,0),.9,24); /* ヘルメット */
 loft(b,[[-.02,.05,.05],[.05,.17,.12],[.16,.18,.13],[.24,.06,.06]],GL,T(0,.64,0),.8,20); /* バイザー */
}
const M_drone=upload(droneB,8),M_enemy=upload(enemyB,6),M_eye=upload(eyeB,8),M_bolt=upload(ballB([.25,1,1,0]),40),M_ebolt=upload(ballB([1,.18,.05,0]),40),M_muzzle=upload(ballB([.6,1,1,0]),2),
  M_fire=upload(ballB([1,.45,.06,0]),160),M_chip=upload(ballB([.75,.45,.18,0]),160);

/* ===== 描画先 ===== */
let fb=null;
function target(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{f,t}}
function resize(w,h){
  if(fb){gl.deleteFramebuffer(fb.ms);gl.deleteRenderbuffer(fb.c);gl.deleteRenderbuffer(fb.d);for(const x of[fb.scene,fb.ray]){gl.deleteFramebuffer(x.f);gl.deleteTexture(x.t)}}
  const sm=hiQ?Math.min(4,gl.getParameter(gl.MAX_SAMPLES)):0,ms=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,gl.RGBA8,w,h);
  gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,gl.DEPTH_COMPONENT24,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
  fb={w,h,ms,c,d,scene:target(w,h),ray:target(w>>2||1,h>>2||1)};
}
$('q').onclick=()=>{hiQ=!hiQ;$('q').textContent='画質：'+(hiQ?'高':'軽');fb&&(fb.w=0)};
/* ---------- 音（外部ファイル不要） ---------- */
let ac,engine,eg;
function initSound(){
  if(ac){ac.resume();return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  ac=new A();engine=ac.createOscillator();eg=ac.createGain();const f=ac.createBiquadFilter();
  engine.type='sawtooth';f.frequency.value=320;eg.gain.value=0;
  engine.connect(f);f.connect(eg);eg.connect(ac.destination);engine.start();
}
function beep(type,f0,f1,t,v){
  if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+t);
  g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);
  o.connect(g);g.connect(ac.destination);o.start(n);o.stop(n+t);
}

/* ---------- ゲーム ---------- */
const R=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const FAR=200,HALF=26;
var trees,ferns,drones,enemies,shots,ebolts,bits,S,state='title';
const VIEWNAMES=['操縦席','カメラ目線','真横','斜め前','真上'];let camMode=0,demoT=0,demoStart=0;
function newTree(z){return stage>1?{x:R(-HALF-8,HALF+8),z,r:R(.8,2.2),h:R(3,11),g:R(.25,.5)}:{x:R(-HALF-14,HALF+14),z,r:R(.4,1.15),h:R(20,34),g:R(.25,.5)}}
function reset(){
  S={x:0,y:3,vx:0,vy:0,spd:35,dist:0,score:0,hp:100,cool:0,inv:0,shake:0,boost:100,loop:0};loopReq=false;
  trees=[];const cnt=stage===0?(easy?45:180):stage===1?0:(easy?12:28); /* 森の木は1.03で減（通常260→180・イージー110→45でスカスカ） */
  for(let i=0;i<cnt;i++){const t=newTree(-R(stage?60:25,FAR+8));if(Math.abs(t.x)<4&&t.z>-90)t.x+=t.x<0?-5:5;trees.push(t)}
  ferns=[];for(let i=0;i<160;i++)ferns.push({x:R(-35,35),z:-R(0,FAR),s:R(.4,1.2)});
  drones=[];for(let i=0;i<5;i++)drones.push(newDrone(-60-i*30));
  enemies=[newEnemy(-38,-6),newEnemy(-78,5),newEnemy(-125,-2)];
  shots=[];ebolts=[];bits=[];
}
function newDrone(z){return{x:R(-12,12),y:R(2,18),z,p:R(0,6)}}
function newEnemy(z,off){return{x:off,y:5,z,off,p:R(0,6.28),hp:3,fire:R(1.2,2.6),roll:0,yaw:0}}
function boom(x,y,z,col,n){for(let i=0;i<n;i++)bits.push({x,y,z,vx:R(-12,12),vy:R(-6,14),vz:R(-12,12),t:R(.4,.9),col})}
function damage(d){
  if(S.inv>0)return;S.hp-=easy?Math.ceil(d*.3):d;S.inv=1.2;S.shake=.5;S.spd*=.6;$('flash').style.opacity=.6;beep('square',130,30,.4,.3);
  if(S.hp<=0){S.hp=0;state='over';eg&&(eg.gain.value=0);
    $('info').innerHTML=`機体大破！<br>スコア ${Math.floor(S.score)}　走行 ${Math.floor(S.dist)} m`;
    $('start').textContent='もう一度';$('msg').style.display='flex';for(const id of['hud','aim','boost','loopBtn','fire','fsBtn','viewBtn'])$(id).style.display='none'}
}

/* ---------- 入力 ---------- */
const key={};let drag=null,tx=0,ty=0,fireBtn=false,boostBtn=false,loopReq=false,padStart=false;
addEventListener('keydown',e=>{key[e.code]=1;
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
  if(e.code==='KeyP')pause();
  if(e.code==='KeyC'&&(state==='play'||state==='title'))setView(camMode+1);});
addEventListener('keyup',e=>key[e.code]=0);
cv.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id){tx=clamp((e.clientX-drag.x)/60,-1,1);ty=clamp(-(e.clientY-drag.y)/60,-1,1)}});
const endDrag=e=>{if(drag&&e.pointerId===drag.id){drag=null;tx=ty=0}};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
function hold(el,f){el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);f(true)};el.onpointerup=el.onpointercancel=()=>f(false)}
hold($('fire'),v=>fireBtn=v);hold($('boost'),v=>boostBtn=v);
$('loopBtn').onpointerdown=e=>{e.preventDefault();if(state==='play')loopReq=true};
addEventListener('blur',()=>{for(const k in key)key[k]=0;fireBtn=boostBtn=false});
function setView(v){camMode=((v%5)+5)%5;$('view').value=camMode;$('viewBtn').textContent='視点：'+VIEWNAMES[camMode]}
$('view').onchange=()=>setView(+$('view').value);
$('viewBtn').onclick=()=>setView(camMode+1);
function toggleFS(){
  const d=document,el=d.documentElement;
  if(d.fullscreenElement||d.webkitFullscreenElement){const r=(d.exitFullscreen||d.webkitExitFullscreen).call(d);if(r&&r.then)r.then(fsLabel);setTimeout(fsLabel,300);return}
  const req=el.requestFullscreen||el.webkitRequestFullscreen;
  if(req){const r=req.call(el);if(r&&r.then)r.then(fsLabel).catch(()=>alert('このブラウザでは全画面にできませんでした'));setTimeout(fsLabel,300)}
  else alert('このブラウザは全画面に対応していません');
}
$('fsBtn').onclick=toggleFS;$('fsBtn2').onclick=toggleFS;
const fsLabel=()=>{const on=document.fullscreenElement||document.webkitFullscreenElement;
  $('fsBtn').textContent=on?'⛶ 全画面解除':'⛶ 全画面';$('fsBtn2').textContent=on?'⛶ 全画面解除':'⛶ 全画面'};
document.addEventListener('fullscreenchange',fsLabel);document.addEventListener('webkitfullscreenchange',fsLabel);
const defaultInfo=$('info').innerHTML;
function startDemo(){
  reset();state='demo';demoT=0;demoStart=performance.now();S.spd=38;
  $('msg').style.display='none';$('demo').style.display='flex';
  for(const id of['hud','aim','boost','loopBtn','fire','viewBtn','fsBtn'])$(id).style.display='none';
  $('demoBtn').blur();
}
function endDemo(){
  if(state!=='demo')return;
  state='title';reset();
  $('info').innerHTML=defaultInfo;$('start').textContent='スタート';
  $('demo').style.display='none';$('msg').style.display='flex';
  for(const id of['hud','aim','boost','loopBtn','fire','fsBtn','viewBtn'])$(id).style.display='none';
}
$('demoBtn').onclick=startDemo; /* タイトル画面からいつでもデモを観られる */
addEventListener('pointerdown',e=>{if(state==='demo'&&demoT>.25){e.preventDefault();e.stopPropagation();endDemo()}},true);
addEventListener('keydown',e=>{if(state==='demo'&&demoT>.25){e.preventDefault();e.stopPropagation();endDemo()}},true);
function pause(){
  if(state==='play'){state='pause';$('info').textContent='一時停止中';$('start').textContent='再開';$('msg').style.display='flex';for(const id of['boost','loopBtn','fire','fsBtn','viewBtn'])$(id).style.display='none';eg&&(eg.gain.value=0)}
  else if(state==='pause')go();
}
function go(){initSound();if(state!=='pause')reset();state='play';$('msg').style.display='none';for(const id of['hud','aim','boost','loopBtn','fire','fsBtn','viewBtn'])$(id).style.display='';$('viewBtn').style.display='block';$('start').blur()}
$('start').onclick=go;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()});

function update(dt){
  const pad=[...(navigator.getGamepads?navigator.getGamepads():[])].find(p=>p);
  const btn=i=>pad&&pad.buttons[i]&&pad.buttons[i].pressed;
  const st=btn(9);if(st&&!padStart){if(state==='demo')endDemo();else state==='play'||state==='pause'?pause():go()}padStart=st;
  const demo=state==='demo';
  if(demo){demoT=(performance.now()-demoStart)/1000;$('demoBar').style.width=Math.min(100,demoT/6*100)+'%';if(demoT>=6){endDemo();return}}
  if(state!=='play'&&!demo)return;
  const dz=v=>Math.abs(v)>.15?v:0;
  let ix=((key.ArrowRight||key.KeyD)?1:0)-((key.ArrowLeft||key.KeyA)?1:0)+tx+(pad?dz(pad.axes[0]):0);
  let iy=((key.ArrowUp||key.KeyW)?1:0)-((key.ArrowDown||key.KeyS)?1:0)+ty-(pad?dz(pad.axes[1]):0);
  if(demo){ix=Math.cos(demoT*.85)*.75;iy=Math.sin(demoT*1.25)*.45;S.inv=9;S.hp=100}
  ix=clamp(ix,-1,1);iy=clamp(iy,-1,1);
  const boost=((key.ShiftLeft||key.ShiftRight||boostBtn||btn(5)||btn(7))||(demo&&demoT>2&&demoT<3.4))&&S.boost>1;
  S.boost=clamp(S.boost+(boost?-25:12)*dt,0,100);
  const goal=easy?(boost?50:26):(boost?75:38)+Math.min(S.dist/200,20);
  S.spd+=(goal-S.spd)*dt*2;
  S.vx+=(ix*18-S.vx)*dt*7;S.vy+=(iy*16-S.vy)*dt*7;
  S.x=clamp(S.x+S.vx*dt,-HALF,HALF);S.y=clamp(S.y+S.vy*dt,1.2,28);
  if((loopReq||key.KeyQ||btn(3))&&!S.loop)S.loop=1e-4;loopReq=false;
  if(S.loop){S.loop+=dt/2.6;S.inv=Math.max(S.inv,.3);if(S.loop>=1){S.loop=0;S.score+=200}}
  const step=S.spd*dt*(S.loop?.3:1);S.dist+=step;S.score+=step*.2;
  S.cool-=dt;S.inv-=dt;S.shake=Math.max(0,S.shake-dt);
  $('flash').style.opacity=Math.max(0,S.shake);

  if((key.Space||fireBtn||btn(0)||(demo&&demoT%1.6<.45))&&S.cool<=0&&!S.loop){
    S.cool=.16;
    for(const s of[-1,1]){ /* 左右の砲口から前方60mの照準点へ */
      const x=S.x+s*1.1,y=S.y-.7,z=-2,vx=S.x-x,vy=S.y-y,vz=-60-z,l=Math.hypot(vx,vy,vz),v=220;
      shots.push({x,y,z,dx:vx/l*v,dy:vy/l*v,dz:vz/l*v,t:.8});
    }
    beep('sawtooth',1300,180,.14,.12);
  }
  for(const t of trees){
    const old=t.z;t.z+=step;
    if(old<0&&t.z>=0&&S.y<t.h*.85&&Math.abs(t.x-S.x)<t.r+(easy?.15:.55))damage(25);
    if(t.z>8)Object.assign(t,newTree(t.z-FAR-8));
  }
  for(const f of ferns){f.z+=step;if(f.z>4){f.z-=FAR;f.x=R(-35,35)}}
  for(const s of shots){
    const px=s.x,py=s.y,pz=s.z;
    s.x+=s.dx*dt;s.y+=s.dy*dt;s.z+=s.dz*dt+step;s.t-=dt;
    for(const d of drones){ /* すり抜け防止：線分と球の判定 */
      const ax=s.x-px,ay=s.y-py,az=s.z-pz;
      const k=clamp(((d.x-px)*ax+(d.y-py)*ay+(d.z-pz)*az)/(ax*ax+ay*ay+az*az||1),0,1);
      if(Math.hypot(d.x-px-ax*k,d.y-py-ay*k,d.z-pz-az*k)<(easy?3.2:1.6)){
        boom(d.x,d.y,d.z,[1,.6,.1],22);Object.assign(d,newDrone(-R(150,FAR)));s.t=0;S.score+=100;beep('square',300,40,.35,.25);break}
    }
    if(s.t>0)for(const e of enemies){ /* 敵機体への命中 */
      const ax=s.x-px,ay=s.y-py,az=s.z-pz;
      const k=clamp(((e.x-px)*ax+(e.y-py)*ay+(e.z-pz)*az)/(ax*ax+ay*ay+az*az||1),0,1);
      if(Math.hypot(e.x-px-ax*k,e.y-py-ay*k,e.z-pz-az*k)<(easy?3.4:2.3)){
        s.t=0;e.hp--;S.score+=50;boom(s.x,s.y,e.z,[1,.5,.1],14);
        if(e.hp<=0){boom(e.x,e.y,e.z,[1,.45,.06],46);S.score+=300;beep('square',220,30,.6,.35);Object.assign(e,newEnemy(-R(150,190),R(-9,9)))}
        else beep('square',420,90,.22,.22);
        break}
    }
    if(s.t>0)for(const t of trees){
      if(s.y<t.h*.85&&Math.abs(s.x-t.x)<t.r&&(pz-t.z)*(s.z-t.z)<=0){boom(s.x,s.y,t.z,[.9,.7,.3],6);s.t=0;break}
    }
  }
  shots=shots.filter(s=>s.t>0);
  for(const d of drones){
    d.p+=dt*2;d.x+=Math.sin(d.p)*4*dt;d.y+=Math.cos(d.p*1.3)*1.5*dt;d.z+=step*.45;
    if(d.z>-1){if(Math.hypot(d.x-S.x,d.y-S.y)<2)damage(15);Object.assign(d,newDrone(-R(130,FAR)))}
  }
  /* 敵機体：前方を蛇行しながら飛び、こちらへ撃ってくる空中戦 */
  for(let i=0;i<enemies.length;i++){
    const e=enemies[i];e.p+=dt*1.15;
    if(demo&&i<2){ /* デモでは横に並んで映る位置に置く */
      e.x=S.x+(i?5.5:-4.3)+Math.sin(demoT*1.3+i*2)*.8;
      e.y=clamp(S.y+(i?2.6:.8)+Math.cos(demoT*1.7+i)*.7,2,24);
      e.z=i?-16:-6.5;e.roll=Math.cos(demoT*1.3+i*2)*.45;e.yaw=i?-.12:.12;
    }else{
      const tx2=clamp(S.x+e.off+Math.sin(e.p)*4.5,-HALF,HALF);
      const ty2=clamp(S.y-.4+Math.cos(e.p*1.35)*3,1.8,25);
      e.yaw=clamp((tx2-e.x)*.06,-.4,.4);e.roll=clamp((e.x-tx2)*.09,-.65,.65);
      e.x+=(tx2-e.x)*Math.min(1,dt*1.6);e.y+=(ty2-e.y)*Math.min(1,dt*1.6);
      const old=e.z;e.z+=step*.38; /* 敵も前へ飛ぶので、追いつく速度で近づく */
      if(old<0&&e.z>=0&&Math.hypot(e.x-S.x,e.y-S.y)<2.2){damage(20);boom(e.x,e.y,0,[1,.45,.06],30);Object.assign(e,newEnemy(-R(150,190),R(-9,9)));continue}
      if(e.z>9)Object.assign(e,newEnemy(-R(150,190),R(-9,9)));
    }
    e.fire-=dt;
    if(e.fire<=0&&e.z<-14&&e.z>-105){
      e.fire=easy?R(3.2,4.6):R(2.1,3.4);
      const gx=S.x+R(-2.4,2.4),gy=S.y+R(-1.8,1.8),dx=gx-e.x,dy=gy-e.y,dz=-e.z,l=Math.hypot(dx,dy,dz)||1,v=10;
      ebolts.push({x:e.x,y:e.y,z:e.z+2,dx:dx/l*v,dy:dy/l*v,dz:dz/l*v,t:4});
      beep('sawtooth',520,140,.18,.07);
    }
  }
  for(const s of ebolts){
    const pz=s.z;s.x+=s.dx*dt;s.y+=s.dy*dt;s.z+=s.dz*dt+step;s.t-=dt;
    if(pz<0&&s.z>=0&&Math.hypot(s.x-S.x,s.y-S.y)<1.15){damage(8);s.t=0}
  }
  ebolts=ebolts.filter(s=>s.t>0&&s.z<6);
  for(const b of bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt+step;b.vy-=20*dt;b.t-=dt}
  bits=bits.filter(b=>b.t>0&&b.z<2);
  if(engine){engine.frequency.value=40+S.spd*1.6;eg.gain.value=state==='play'?.07:0}
  if(!demo)$('hud').innerHTML=`スコア ${Math.floor(S.score)}<br>速度 ${Math.floor(S.spd*7)} km/h<br>装甲 ${S.hp}%${easy?'（イージー）':''}<br>ブースト ${Math.floor(S.boost)}%`;
}

/* ===== 描画 ===== */
const hsh=n=>{const s=Math.sin(n*91.7)*4375.5;return s-Math.floor(s)};
function setMain(mode,tex,nmap){const u=main.u;gl.uniform1i(u.mode,mode);if(tex){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex)}if(nmap){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,nmap)}}
function render(time){
  const dpr=Math.min(devicePixelRatio||1,hiQ?1.75:1),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  if(!fb||fb.w!==w||fb.h!==h)resize(w,h);
  const asp=w/h,fov=asp<1?1.5:1.15,T=Math.tan(fov/2),k=S.shake*.4,dist=S.dist,t=time*.001;
  const base=height(S.x,-dist)*.35+height(S.x,-dist-8)*.35;
  const lp=S.loop,ease=lp*lp*(3-2*lp),th=ease*6.28319,pitch=th+S.vy*.006;
  const effCam=state==='demo'?[1,3,2,4,0][Math.min(4,demoT/1.2|0)]:camMode;
  let eye=[S.x+R(-k,k),S.y+base+R(-k,k)+(lp?9*(1-Math.cos(th)):0),0];
  const P=persp(fov,asp,.1,400),roll=S.vx*.006;
  let Rv=mul(trs(0,0,0,1,1,1,0,0,roll),trs(0,0,0,1,1,1,-pitch)),V=mul(Rv,trs(-eye[0],-eye[1],0,1,1,1));
  if(effCam){
    const tgt=[S.x,S.y+base-1.35,-3.1];
    const off=[[0,0,0],[0,.8,-8.6],[11,1.7,0],[6.4,2.6,-7.6],[.01,13,-1.2]][effCam];
    eye=[tgt[0]+off[0],tgt[1]+off[1],tgt[2]+off[2]];
    const up=effCam===4?[0,0,-1]:[0,1,0];
    const z3=(()=>{const v=[eye[0]-tgt[0],eye[1]-tgt[1],eye[2]-tgt[2]],l=Math.hypot(...v)||1;return v.map(a=>a/l)})();
    const x3=(()=>{const v=[up[1]*z3[2]-up[2]*z3[1],up[2]*z3[0]-up[0]*z3[2],up[0]*z3[1]-up[1]*z3[0]],l=Math.hypot(...v)||1;return v.map(a=>a/l)})();
    const y3=[z3[1]*x3[2]-z3[2]*x3[1],z3[2]*x3[0]-z3[0]*x3[2],z3[0]*x3[1]-z3[1]*x3[0]];
    const dp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    V=[x3[0],y3[0],z3[0],0,x3[1],y3[1],z3[1],0,x3[2],y3[2],z3[2],0,-dp(x3,eye),-dp(y3,eye),-dp(z3,eye),1];
    Rv=V;
  }
  const VP=mul(P,V);
  $('aim').style.transform=`translateY(${Math.tan(S.vy*.006)/T*innerHeight/2}px)`;$('aim').style.opacity=(lp||effCam)?0:1;

  gl.bindFramebuffer(gl.FRAMEBUFFER,fb.ms);gl.viewport(0,0,w,h);
  gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  gl.useProgram(sky.p);gl.uniform2f(sky.u.scale,T*asp,T);gl.uniform1f(sky.u.dist,dist%5000);gl.uniform1i(sky.u.stage,stage);gl.uniformMatrix3fv(sky.u.rot,false,[Rv[0],Rv[4],Rv[8],Rv[1],Rv[5],Rv[9],Rv[2],Rv[6],Rv[10]]);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(main.p);const u=main.u;
  gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform3fv(u.eye,eye);gl.uniform1f(u.dist,dist);gl.uniform1f(u.zo,dist%DZ);gl.uniform1f(u.time,t);gl.uniform1f(u.glow,0);gl.uniform1i(u.stage,stage);
  gl.uniform1i(u.tex,0);gl.uniform1i(u.nmap,1);
  const I=trs(0,0,0,1,1,1);
  setMain(2,TEX.ground,TEX.groundN);add(M_ground,I);flush(M_ground);

  const around=lp?trees.concat(trees.map(t=>({...t,z:t.z+FAR+8}))):trees;
  if(stage>1)for(const tr of around){const gy=height(tr.x,tr.z-dist);
    add(M_crag,trs(tr.x,gy+tr.h*.3,tr.z,tr.r*1.1,tr.h,tr.r*1.1,0,tr.g*19))}
  if(stage===0)for(const tr of around){
    const gy=height(tr.x,tr.z-dist);
    add(M_trunk,trs(tr.x,gy-.15,tr.z,tr.r,tr.h,tr.r,0,tr.g*19));
    const n=hiQ?4:3;
    for(let i=0;i<n;i++){const a=tr.g*40+i*2.4,s=tr.r*2.2+1.3;
      add(M_leaf,trs(tr.x+Math.cos(a)*s*.7,gy+tr.h*(.5+i*.12),tr.z+Math.sin(a)*s*.7,s,s*.75,s,0,a))}
  }
  /* 木の根元と地面の下草・石は世界座標で繰り返し配置 */
  const scatter=(mesh,count,span,width,f)=>{for(let i=0;i<count;i++){let z=(hsh(i+1)*span+dist)%span-span+5;const lap=Math.floor((hsh(i+1)*span+dist)/span);
    const x=(hsh(i*3.3+lap*7.1)*2-1)*width;f(x,height(x,z-dist),z,hsh(i*5.7+lap),hsh(i*1.9+lap*3))}};
  scatter(M_fern,[hiQ?300:150,hiQ?320:160,0,14][stage],100,30,(x,y,z,a,b)=>add(M_fern,trs(x,y-.05,z,.4+a*.7,.35+b*.6,.4+a*.7,0,b*7)));
  setMain(1,TEX.bark,TEX.barkN);flush(M_trunk);
  scatter(M_rock,[50,18,0,30][stage],120,26,(x,y,z,a,b)=>add(M_rock,trs(x,y,z,.2+a*a*.7,.2+a*.4,.2+b*.6,0,b*7)));
  setMain(1,TEX.stone,TEX.stoneN);flush(M_rock);flush(M_crag);
  setMain(3,TEX.leaf);flush(M_leaf);setMain(3,TEX.fern);flush(M_fern);

  setMain(0);
  for(const d of drones){const M=trs(d.x,d.y+base,d.z,1,1,1,Math.sin(d.p)*.2,0,Math.cos(d.p)*.3);add(M_drone,M);add(M_eye,trs(d.x,d.y+base,d.z+.5,1,1,1))}
  flush(M_drone);setMain(4);flush(M_eye);
  setMain(0);
  for(const e of enemies)add(M_enemy,trs(e.x,e.y+base,e.z,1.7,1.7,1.7,Math.sin(e.p*1.35)*.06,e.yaw,e.roll));
  flush(M_enemy);
  setMain(4);
  for(const s of ebolts){const ry=Math.atan2(s.dx,s.dz),rx=-Math.asin(clamp(s.dy/Math.hypot(s.dx,s.dy,s.dz),-1,1));
    add(M_ebolt,trs(s.x,s.y+base,s.z,.13,.13,1.7,rx,ry))}
  flush(M_ebolt);
  for(const s of shots){const ry=Math.atan2(s.dx,s.dz),rx=-Math.asin(s.dy/Math.hypot(s.dx,s.dy,s.dz));
    add(M_bolt,trs(s.x,s.y+base,s.z,.065,.065,1.8,rx,ry))}
  flush(M_bolt);
  for(const b of bits){const m=b.col[1]===.6?M_fire:M_chip,r=.06+b.t*.18;add(m,trs(b.x,b.y+base,b.z,r,r,r,b.t*9,b.t*7))}
  flush(M_fire);flush(M_chip);

  /* 光の筋（加算合成） */
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
  gl.useProgram(beam.p);gl.uniformMatrix4fv(beam.u.VP,false,VP);gl.uniform1f(beam.u.time,t);
  const tilt=Math.atan2(SUN[0],SUN[1]);
  scatter(M_beam,stage||lp?0:hiQ?44:24,160,18,(x,y,z,a,b)=>add(M_beam,trs(x,y-1,z,.7+a*2.8,26,1,-.12,0,-tilt)));
  flush(M_beam);gl.disable(gl.BLEND);gl.depthMask(true);

  /* 自機：操縦席はカメラ固定、外部視点は世界座標に置く */
  gl.useProgram(main.p);setMain(0);
  const sx=Math.min(1,.22+asp*.55),bob=Math.sin(time*.011)*.006+Math.sin(time*.047)*.002;
  let BM;
  if(effCam){
    BM=mul(trs(S.x,S.y+base+.62+bob*8,-.15,2.1,2.1,2.1,0,0,-S.vx*.01),trs(0,0,0,1,1,1,0,-S.vx*.005));
    gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform3fv(u.eye,eye);
  }else{
    gl.clear(gl.DEPTH_BUFFER_BIT);
    BM=mul(trs(0,bob-.06,-.3,sx*.92,.92,.92,0,0,-S.vx*.008),trs(0,0,0,1,1,1,0,-S.vx*.004));
    gl.uniformMatrix4fv(u.VP,false,P);gl.uniform3f(u.eye,0,0,0);
  }
  add(M_bike,BM);flush(M_bike);
  if(effCam){add(M_rider,BM);flush(M_rider)}else{add(M_arms,BM);flush(M_arms)}
  setMain(4);
  if(S.cool>.09)for(const p of laser){const q=tp(BM,p);add(M_muzzle,trs(q[0],q[1],q[2],.075,.075,.11))}
  flush(M_muzzle);

  /* 後処理：光芒とトーン調整 */
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb.scene.f);
  gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
  const c=tp(V,[SUN[0]*1e4+eye[0],SUN[1]*1e4+eye[1],SUN[2]*1e4]);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fb.scene.t);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb.ray.f);gl.viewport(0,0,w>>2||1,h>>2||1);
  gl.useProgram(rays.p);gl.uniform1i(rays.u.tex,0);gl.uniform2f(rays.u.sp,.5-.5*c[0]/(c[2]*T*asp),.5-.5*c[1]/(c[2]*T));gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fb.ray.t);
  gl.useProgram(post.p);gl.uniform1i(post.u.tex,0);gl.uniform1i(post.u.ray,1);gl.uniform1f(post.u.rk,c[2]<0?(stage?.25:1):0);gl.uniform1f(post.u.speed,state==='play'?Math.max(0,S.spd-30)*.00045:0);gl.drawArrays(gl.TRIANGLES,0,3);
}
let last=0;
function loop(t){const dt=Math.min((t-last)/1000||0,.033);last=t;update(dt);render(state==='pause'?0:t);requestAnimationFrame(loop)}
reset();startDemo();requestAnimationFrame(loop);
