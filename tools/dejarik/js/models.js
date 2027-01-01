/*
 * DejarikModels - 『デジャリック ホロチェス』 Ver.20270101.1.06
 * Moon提供の3Dデータ（盤面＋駒8体）を軽量化・分離して取り込んだモデル。
 * 駒は一体成型メッシュを部位ごとに分けた疑似関節（腕・前脚・後脚・頭・尾）で動く。
 * 持ち上げ・蹴り・乱打などの得意技ポーズがそのまま関節回転になる。
 * API: createCreature / createBoard / animateCreature / setCreatureOpacity /
 *      setCreatureColor / setQuality / CREATURE_IDS
 */
(function (global) {
  'use strict';
  var CREATURE_IDS = ['savrip','monnok','ghhhk','houjix','kintan','ngok','klor','grimtaash'];
  var qualityLevel = 'high';
  var liveMaterials = [];
  var geoCache = {};
  var texCache = {};

  function setQuality(level) {
    if (['low','medium','high','ultra'].indexOf(level) >= 0) qualityLevel = level;
    liveMaterials.forEach(function (m) {
      if (m.uniforms && m.uniforms.uScan)
        m.uniforms.uScan.value = {low:0.25,medium:0.55,high:0.85,ultra:1.0}[qualityLevel];
    });
  }
  function decodeB64(str) {
    var bin = atob(str), len = bin.length, bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function geometryFromData(data) {
    var q = new Uint16Array(decodeB64(data.pos).buffer);
    var quv = new Uint16Array(decodeB64(data.uv).buffer);
    var idx = new Uint32Array(decodeB64(data.idx).buffer);
    var n = q.length / 3, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (var i = 0; i < n; i++) {
      for (var a = 0; a < 3; a++)
        pos[i*3+a] = data.min[a] + (q[i*3+a] / 65535) * data.span[a];
      uv[i*2] = quv[i*2] / 65535;
      uv[i*2+1] = quv[i*2+1] / 65535;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    return geo;
  }
  function textureFromDataUri(uri) {
    if (!uri) return null;
    if (texCache[uri]) return texCache[uri];
    var tex = new THREE.TextureLoader().load(uri);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    texCache[uri] = tex;
    return tex;
  }
  // 疑似関節スキニング: 一体成型メッシュを位置で部位分けし、
  // 肩・股・首・尾の付け根を軸に滑らかな重みで回転させる。
  // 重みの境目が関節の曲がりになるので、腕を上げる・脚で蹴る・
  // 頭を振る・尾を振る、が部位ごとに独立して見える。
  var VERT = [
    'uniform float uTime;uniform float uHeight;uniform float uBendX;uniform float uBendZ;',
    'uniform float uTwist;uniform float uSquash;uniform float uSway;',
    'uniform vec3 uMin;uniform vec3 uSpan;',
    'uniform vec2 uArmL;uniform vec2 uArmR;uniform vec2 uHead;uniform vec2 uTail;',
    'uniform float uLegL;uniform float uLegR;uniform float uLegBL;uniform float uLegBR;uniform float uJointScale;',
    'varying vec2 vUv;varying vec3 vNormal;varying vec3 vWorldPos;varying float vYn;',
    'vec3 rotX(vec3 p,vec3 piv,float a){float c=cos(a);float s=sin(a);vec3 q=p-piv;q.yz=mat2(c,-s,s,c)*q.yz;return piv+q;}',
    'vec3 rotY(vec3 p,vec3 piv,float a){float c=cos(a);float s=sin(a);vec3 q=p-piv;q.xz=mat2(c,s,-s,c)*q.xz;return piv+q;}',
    'vec3 rotZ(vec3 p,vec3 piv,float a){float c=cos(a);float s=sin(a);vec3 q=p-piv;q.xy=mat2(c,-s,s,c)*q.xy;return piv+q;}',
    'vec3 pivOf(float nx,float ny,float nz){return vec3(uMin.x+(nx*0.5+0.5)*uSpan.x,ny*uHeight,uMin.z+(nz*0.5+0.5)*uSpan.z);}',
    'void main(){',
    ' vUv=uv; vec3 p=position;',
    ' float yn=clamp(p.y/max(uHeight,0.001),0.0,1.0);vYn=yn;',
    ' float nx=clamp(((p.x-uMin.x)/max(uSpan.x,0.001))*2.0-1.0,-1.2,1.2);',
    ' float nz=clamp(((p.z-uMin.z)/max(uSpan.z,0.001))*2.0-1.0,-1.2,1.2);',
    ' float sideL=smoothstep(0.28,0.48,-nx);float sideR=smoothstep(0.28,0.48,nx);',
    ' float front=smoothstep(-0.25,0.45,nz);float back=1.0-smoothstep(-0.45,0.25,nz);',
    ' float upper=smoothstep(0.26,0.56,yn);float lower=1.0-smoothstep(0.36,0.66,yn);',
    // 腕: 上半身の側面＋長く垂れた腕（外側の下部）
    ' float wArmL=max(sideL*upper,smoothstep(0.34,0.50,-nx)*0.96);',
    ' float wArmR=max(sideR*upper,smoothstep(0.34,0.50,nx)*0.96);',
    // 脚: 下半身の前後左右
    ' float wLegL=sideL*lower*(0.25+0.75*front);float wLegR=sideR*lower*(0.25+0.75*front);',
    ' float wLegBL=sideL*lower*(0.25+0.75*back);float wLegBR=sideR*lower*(0.25+0.75*back);',
    // 頭: 上部（前面寄りほど強く）／尾: 後方下部
    ' float wHead=smoothstep(0.72,0.93,yn)*(0.35+0.65*front)*(1.0-smoothstep(0.55,0.92,abs(nx))*0.65);',
    ' float wTail=smoothstep(0.45,0.95,-nz)*(1.0-upper*0.45);',
    ' p=rotX(p,pivOf(-0.30,0.60,0.05),uArmL.x*wArmL*uJointScale);p=rotZ(p,pivOf(-0.30,0.60,0.05),uArmL.y*wArmL*uJointScale);',
    ' p=rotX(p,pivOf( 0.30,0.60,0.05),uArmR.x*wArmR*uJointScale);p=rotZ(p,pivOf( 0.30,0.60,0.05),uArmR.y*wArmR*uJointScale);',
    ' p=rotX(p,pivOf(-0.28,0.40,0.26),uLegL*wLegL*uJointScale);',
    ' p=rotX(p,pivOf( 0.28,0.40,0.26),uLegR*wLegR*uJointScale);',
    ' p=rotX(p,pivOf(-0.28,0.40,-0.26),uLegBL*wLegBL*uJointScale);',
    ' p=rotX(p,pivOf( 0.28,0.40,-0.26),uLegBR*wLegBR*uJointScale);',
    ' p=rotX(p,pivOf(0.0,0.70,0.14),uHead.x*wHead*uJointScale);p=rotZ(p,pivOf(0.0,0.70,0.14),uHead.y*wHead*uJointScale);',
    ' p=rotY(p,pivOf(0.0,0.42,-0.40),uTail.x*wTail*uJointScale);p=rotX(p,pivOf(0.0,0.42,-0.40),uTail.y*wTail*uJointScale);',
    ' float bend=yn*yn;',
    ' p.x+=uBendX*bend + sin(uTime*2.1+yn*3.0)*uSway*bend;',
    ' p.z+=uBendZ*bend + cos(uTime*1.7+yn*2.4)*uSway*0.7*bend;',
    ' float tw=uTwist*yn;float c=cos(tw);float s=sin(tw);',
    ' p.xz=mat2(c,-s,s,c)*p.xz;',
    ' p.y*=1.0+uSquash*(0.35+0.65*yn);',
    ' p.xz*=1.0-uSquash*0.45*yn;',
    ' vec4 wp=modelMatrix*vec4(p,1.0);vWorldPos=wp.xyz;',
    ' vNormal=normalize(mat3(modelMatrix)*normal);',
    ' gl_Position=projectionMatrix*viewMatrix*wp;',
    '}'
  ].join('\n');
  var FRAG = [
    'precision highp float;',
    'uniform sampler2D uMap;uniform sampler2D uEmissive;uniform vec3 uColor;',
    'uniform float uOpacity;uniform float uTime;uniform float uScan;uniform float uTint;uniform float uEmi;',
    'uniform float uDarken;uniform float uDesat;',
    'varying vec2 vUv;varying vec3 vNormal;varying vec3 vWorldPos;varying float vYn;',
    'float hash(float n){return fract(sin(n)*43758.5453123);}',
    'void main(){',
    ' vec3 tex=texture2D(uMap,vUv).rgb;',
    ' vec3 emi=texture2D(uEmissive,vUv).rgb;',
    ' vec3 N=normalize(vNormal);vec3 V=normalize(cameraPosition-vWorldPos);',
    ' float ndv=abs(dot(N,V));float fresnel=pow(1.0-ndv,2.2);',
    ' vec3 L=normalize(vec3(0.45,0.85,0.55));',
    ' float diff=max(dot(N,L),0.0);',
    ' tex=pow(tex,vec3(1.35))*1.25;',
    ' tex=mix(tex,vec3(dot(tex,vec3(0.333))),uDesat)*uDarken;',
    ' vec3 col=tex*(0.30+0.95*diff);',
    ' col=mix(col,col*uColor*2.1,uTint);',
    ' col+=max(emi-vec3(0.30),vec3(0.0))*uEmi;',
    ' col+=uColor*fresnel*0.85;',
    ' float scan=0.5+0.5*sin(vWorldPos.y*130.0-uTime*7.0);',
    ' col+=uColor*smoothstep(0.72,1.0,scan)*0.16*uScan;',
    ' float band=smoothstep(0.10,0.0,abs(fract(vWorldPos.y*0.42)-fract(uTime*0.16)));',
    ' col+=uColor*band*0.22*uScan;',
    ' float fl=1.0-0.05*step(0.86,hash(floor(uTime*24.0)));',
    ' col*=fl;',
    ' float alpha=uOpacity*(0.96+0.04*fresnel);',
    ' gl_FragColor=vec4(col,clamp(alpha,0.0,1.0));',
    '}'
  ].join('\n');
  function makeMaterial(colorHex, textures, height, tint, bbox) {
    var m = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: true, side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: textureFromDataUri(textures.albedo) },
        uEmissive: { value: textureFromDataUri(textures.emissive) },
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: 0.96 }, uTime: { value: 0 },
        uScan: { value: {low:0.25,medium:0.55,high:0.85,ultra:1.0}[qualityLevel] },
        uTint: { value: tint }, uEmi: { value: 0.35 }, uHeight: { value: height },
        uBendX: { value: 0 }, uBendZ: { value: 0 }, uTwist: { value: 0 },
        uSquash: { value: 0 }, uSway: { value: 0.012 },
        uDarken: { value: 1.0 }, uDesat: { value: 0.0 },
        uMin: { value: bbox ? bbox.min.clone() : new THREE.Vector3(-0.5,0,-0.5) },
        uSpan: { value: bbox ? bbox.max.clone().sub(bbox.min) : new THREE.Vector3(1,1,1) },
        uArmL: { value: new THREE.Vector2(0,0) }, uArmR: { value: new THREE.Vector2(0,0) },
        uHead: { value: new THREE.Vector2(0,0) }, uTail: { value: new THREE.Vector2(0,0) },
        uLegL: { value: 0 }, uLegR: { value: 0 }, uLegBL: { value: 0 }, uLegBR: { value: 0 },
        uJointScale: { value: bbox ? Math.max(0.45, Math.min(1, (bbox.max.x-bbox.min.x)/Math.max(height,0.001))) : 1 }
      }
    });
    liveMaterials.push(m);
    return m;
  }
  function dummyPart() {
    var o = new THREE.Object3D();
    o.userData.basePos = o.position.clone();
    o.userData.baseRot = o.rotation.clone();
    o.userData.baseScale = o.scale.clone();
    return o;
  }
  function createCreature(id, colorHex) {
    if (CREATURE_IDS.indexOf(id) < 0) id = 'savrip';
    var data = global.DejarikPieceData;
    if (!data || !data.pieces[id]) throw new Error('DejarikModels: piece data missing');
    if (!geoCache[id]) geoCache[id] = geometryFromData(data.pieces[id]);
    var geo = geoCache[id];
    var height = Math.max(0.05, geo.boundingBox.max.y - geo.boundingBox.min.y);
    var mat = makeMaterial(colorHex == null ? 0x33ccff : colorHex, data.textures, height, 0.18, geo.boundingBox);
    var mesh = new THREE.Mesh(geo, mat);
    var rig = new THREE.Group(); rig.add(mesh);
    var root = new THREE.Group(); root.add(rig);
    var parts = {};
    ['body','head','neck','armL','armR','legL','legR','legBL','legBR','tail'].forEach(function (k) {
      parts[k] = dummyPart();
    });
    root.userData = {
      creatureId: id, parts: parts, joints: [], materials: [mat], rig: rig,
      triCount: data.pieces[id].tris, height: height,
      _proneAmt: 0, _moveAmt: 0, _phase: Math.random() * Math.PI * 2
    };
    return root;
  }
  function createBoard() {
    var data = global.DejarikBoardData;
    if (!data || !data.mesh) return null;
    if (!geoCache.__board) geoCache.__board = geometryFromData(data.mesh);
    var geo = geoCache.__board;
    var height = Math.max(0.05, geo.boundingBox.max.y - geo.boundingBox.min.y);
    var mat = makeMaterial(0x2fbfff, data, height, 0.10, geo.boundingBox);
    mat.uniforms.uOpacity.value = 1.0;
    mat.uniforms.uSway.value = 0;
    // 盤面テクスチャはそのままだと白くまだらでマスが読めない。
    // 発光を落とし、暗く・彩度を抜いて下地に徹させる（マスは app 側の
    // すっきりした面で描く）。
    mat.uniforms.uEmi.value = 0.22;
    mat.uniforms.uDarken.value = 0.34;
    mat.uniforms.uDesat.value = 0.72;
    mat.uniforms.uScan.value = 0;
    mat.transparent = false;
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.005;
    return mesh;
  }
  function animateCreature(groupObj, time, opts) {
    if (!groupObj || !groupObj.userData || !groupObj.userData.rig) return;
    opts = opts || {};
    var t = (typeof time === 'number' && isFinite(time)) ? time : 0;
    var ud = groupObj.userData, parts = ud.parts, ph = ud._phase || 0;
    var proneTarget = opts.prone ? 1 : 0, moveTarget = opts.moving ? 1 : 0;
    ud._proneAmt += (proneTarget - ud._proneAmt) * 0.16;
    ud._moveAmt += (moveTarget - ud._moveAmt) * 0.14;
    var prone = ud._proneAmt, moving = ud._moveAmt, alive = 1 - prone * 0.8;
    Object.keys(parts).forEach(function (k) {
      var nd = parts[k];
      nd.position.copy(nd.userData.basePos);
      nd.rotation.copy(nd.userData.baseRot);
      nd.scale.copy(nd.userData.baseScale);
    });
    if (opts.pose) { try { opts.pose(parts, ud); } catch (e) {} }
    var armAvg = (parts.armL.rotation.x + parts.armR.rotation.x) / 2;
    var armDiff = parts.armL.rotation.x - parts.armR.rotation.x;
    var legAvg = (parts.legL.rotation.x + parts.legR.rotation.x +
                  parts.legBL.rotation.x + parts.legBR.rotation.x) / 4;
    var headX = parts.head.rotation.x, headZ = parts.head.rotation.z;
    var tailY = parts.tail.rotation.y;
    var breath = Math.sin(t * 2.0 + ph) * 0.018 * alive;
    var gallop = Math.abs(Math.sin(t * 6.4 + ph)) * moving;
    var bendZ = (Math.sin(t * 1.55 + ph) * 0.035 * alive
      + Math.sin(t * 6.4 + ph) * 0.10 * moving
      - headX * 0.16 - armAvg * 0.10 - legAvg * 0.05) * (0.4 + 0.6 * alive);
    var bendX = (Math.sin(t * 1.1 + ph) * 0.030 * alive
      + Math.sin(t * 6.4 + ph + 1.2) * 0.045 * moving
      + headZ * 0.14 + (parts.armL.rotation.z + parts.armR.rotation.z) * 0.03);
    var twist = Math.sin(t * 0.83 + ph) * 0.10 * alive
      + Math.sin(t * 6.4 + ph) * 0.06 * moving
      + armDiff * 0.16 + tailY * 0.22 + parts.body.rotation.y * 0.6;
    var squash = breath + gallop * 0.045 - Math.max(0, -armAvg) * 0.035 - prone * 0.10;
    // 関節: 得意技ポーズ（parts の回転）をそのまま関節回転へ。
    // 移動中は脚の歩行・腕の振り、待機中は小さな腕振り・頭の向き・尾振りを足す。
    function cl(v,a,b){return Math.max(a,Math.min(b,v));}
    var gait = Math.sin(t * 6.4 + ph) * moving;
    var idleArm = Math.sin(t * 1.6 + ph) * 0.10 * alive * (1 - moving);
    var jArmLx = cl(parts.armL.rotation.x - gait * 0.55 + idleArm, -1.85, 1.0);
    var jArmRx = cl(parts.armR.rotation.x + gait * 0.55 - idleArm, -1.85, 1.0);
    var jLegL = cl(parts.legL.rotation.x + gait * 0.85, -1.3, 1.0);
    var jLegR = cl(parts.legR.rotation.x - gait * 0.85, -1.3, 1.0);
    var jLegBL = cl(parts.legBL.rotation.x - gait * 0.8, -1.3, 1.0);
    var jLegBR = cl(parts.legBR.rotation.x + gait * 0.8, -1.3, 1.0);
    var jHeadX = cl(parts.head.rotation.x + parts.neck.rotation.x * 0.7
       + Math.sin(t * 0.9 + ph) * 0.05 * alive, -0.68, 0.68);
    var jHeadZ = cl(parts.head.rotation.z + Math.sin(t * 0.7 + ph * 1.3) * 0.06 * alive, -0.65, 0.65);
    var jTailY = cl(parts.tail.rotation.y + Math.sin(t * 2.3 + ph) * (0.16 + moving * 0.22) * alive, -1.2, 1.2);
    (ud.materials || []).forEach(function (m) {
      var u = m.uniforms;
      u.uTime.value = t;
      u.uBendX.value = bendX; u.uBendZ.value = bendZ;
      u.uTwist.value = twist; u.uSquash.value = squash;
      u.uSway.value = (0.010 + moving * 0.020) * alive;
      u.uArmL.value.set(jArmLx, cl(parts.armL.rotation.z, -1.4, 1.4));
      u.uArmR.value.set(jArmRx, cl(parts.armR.rotation.z, -1.4, 1.4));
      u.uLegL.value = jLegL; u.uLegR.value = jLegR;
      u.uLegBL.value = jLegBL; u.uLegBR.value = jLegBR;
      u.uHead.value.set(jHeadX, jHeadZ);
      u.uTail.value.set(jTailY, cl(parts.tail.rotation.x, -1.0, 1.0));
    });
    var rig = ud.rig;
    rig.position.y = Math.sin(t * 2.0 + ph) * 0.012 * alive + gallop * 0.075 - prone * 0.05;
    rig.position.z = Math.max(0, -armAvg) * 0.05 + Math.max(0, headX) * 0.04;
    rig.rotation.x = parts.body.rotation.x * 0.7 + Math.sin(t * 6.4 + ph) * 0.055 * moving + prone * 0.08;
    rig.rotation.y = parts.body.rotation.y * 0.5 + Math.sin(t * 0.5 + ph) * 0.045 * alive;
    rig.rotation.z = parts.body.rotation.z * 0.7 + Math.sin(t * 1.3 + ph) * 0.020 * alive
      + Math.sin(t * 6.4 + ph) * 0.035 * moving;
    var sc = 1 + breath * 0.6;
    rig.scale.set(sc, 1 - prone * 0.15, sc);
  }
  function setCreatureOpacity(groupObj, opacity) {
    if (!groupObj || !groupObj.userData) return;
    var o = Math.max(0, Math.min(1, Number(opacity)));
    if (!isFinite(o)) o = 0.9;
    (groupObj.userData.materials || []).forEach(function (m) {
      m.uniforms.uOpacity.value = Math.max(0, Math.min(1, o / 0.9 * 0.96));
    });
    groupObj.visible = o > 0.01;
  }
  function setCreatureColor(groupObj, colorHex) {
    if (!groupObj || !groupObj.userData) return;
    (groupObj.userData.materials || []).forEach(function (m) {
      m.uniforms.uColor.value.setHex(colorHex);
    });
  }
  global.DejarikModels = {
    CREATURE_IDS: CREATURE_IDS.slice(),
    createCreature: createCreature, createBoard: createBoard,
    animateCreature: animateCreature,
    setCreatureOpacity: setCreatureOpacity, setCreatureColor: setCreatureColor,
    setQuality: setQuality
  };
})(typeof window !== 'undefined' ? window : this);
