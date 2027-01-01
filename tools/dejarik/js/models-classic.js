/*
 * DejarikModelsClassic - 『デジャリック ホロチェス』 前のモンスター（Ver.20261214.1.04までの造形）
 *
 * プログラム生成の独自造形（映画の造形のコピーではない）。
 * 高精細化: 曲面チューブ（テーパー付き）・ノイズ変位楕円体・牙/爪/歯/指/
 * 耳/角/棘/甲板などの細部を種ごとに作り込み、カスタムシェーダーで
 * フレネル発光・走査線・内部発光・微フリッカーのホログラム表現を行う。
 * 部位内のジオメトリは材質ごとにマージし、描画コール数を抑える。
 *
 * クラシックスクリプト。グローバル THREE (r128) 前提。
 * API:
 *   DejarikModels.createCreature(id, colorHex) -> THREE.Group
 *   DejarikModels.animateCreature(group, time, {moving, prone, pose})
 *   DejarikModels.setCreatureOpacity(group, opacity)
 *   DejarikModels.setCreatureColor(group, colorHex)
 *   DejarikModels.setQuality('low'|'medium'|'high'|'ultra')
 *   DejarikModels.CREATURE_IDS
 */
(function (global) {
  'use strict';

  var CREATURE_IDS = ['savrip', 'monnok', 'ghhhk', 'houjix',
                      'kintan', 'ngok', 'klor', 'grimtaash'];

  /* ------------------------------------------------ quality */
  var QUALITY = {
    low:    { scan: 0.25, flicker: 0.0,  rim: 0.85, band: 0.0 },
    medium: { scan: 0.55, flicker: 0.35, rim: 1.0,  band: 0.5 },
    high:   { scan: 0.85, flicker: 0.7,  rim: 1.2,  band: 1.0 },
    ultra:  { scan: 1.0,  flicker: 1.0,  rim: 1.45, band: 1.25 }
  };
  var qualityLevel = 'high';
  var liveMaterials = [];

  function applyQualityToMaterial(m) {
    var q = QUALITY[qualityLevel] || QUALITY.high;
    if (!m.uniforms) return;
    m.uniforms.uScan.value = q.scan;
    m.uniforms.uFlicker.value = q.flicker;
    m.uniforms.uRim.value = q.rim;
    m.uniforms.uBand.value = q.band;
  }
  function setQuality(level) {
    if (QUALITY[level]) qualityLevel = level;
    liveMaterials.forEach(applyQualityToMaterial);
  }

  /* ------------------------------------------------ hologram shader */
  var VERT = [
    'varying vec3 vNormal;',
    'varying vec3 vWorldPos;',
    'varying vec3 vLocalPos;',
    'void main() {',
    '  vLocalPos = position;',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  vNormal = normalize(mat3(modelMatrix) * normal);',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var FRAG = [
    'precision highp float;',
    'uniform vec3 uColor;',
    'uniform vec3 uDeep;',
    'uniform vec3 uAccent;',
    'uniform float uOpacity;',
    'uniform float uTime;',
    'uniform float uScan;',
    'uniform float uFlicker;',
    'uniform float uRim;',
    'uniform float uBand;',
    'uniform float uBoost;',
    'varying vec3 vNormal;',
    'varying vec3 vWorldPos;',
    'varying vec3 vLocalPos;',
    'float hash(float n) { return fract(sin(n) * 43758.5453123); }',
    'void main() {',
    '  vec3 N = normalize(vNormal);',
    '  vec3 V = normalize(cameraPosition - vWorldPos);',
    '  float ndv = abs(dot(N, V));',
    '  float fresnel = pow(1.0 - ndv, 2.4);',
    '  vec3 L1 = normalize(vec3(0.45, 0.85, 0.55));',
    '  vec3 L2 = normalize(vec3(-0.6, 0.25, -0.5));',
    '  float diff = max(dot(N, L1), 0.0);',
    '  float back = max(dot(N, L2), 0.0);',
    '  float spec = pow(max(dot(reflect(-L1, N), V), 0.0), 42.0);',
    '  vec3 col = mix(uDeep, uColor, 0.30 + 0.62 * diff);',
    '  col += uAccent * back * 0.22;',
    '  col += vec3(1.0) * spec * 0.35;',
    '  col += uAccent * fresnel * 1.55 * uRim;',
    '  float scan = 0.5 + 0.5 * sin(vWorldPos.y * 130.0 - uTime * 7.0);',
    '  float scanLine = smoothstep(0.72, 1.0, scan);',
    '  col += uAccent * scanLine * 0.19 * uScan;',
    '  float bandPos = fract(uTime * 0.16);',
    '  float band = smoothstep(0.10, 0.0, abs(fract(vWorldPos.y * 0.42) - bandPos));',
    '  col += uAccent * band * 0.28 * uBand;',
    '  float streak = hash(floor(atan(vLocalPos.x, vLocalPos.z) * 14.0));',
    '  col += uColor * streak * 0.06 * uScan;',
    '  float fl = 1.0 - uFlicker * 0.055 * step(0.86, hash(floor(uTime * 24.0)));',
    '  col *= fl * uBoost;',
    '  float alpha = uOpacity * (0.94 + 0.06 * fresnel);',
    '  alpha *= 1.0 - uScan * 0.07 * (1.0 - scan);',
    '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));',
    '}'
  ].join('\n');

  var ROLE_PARAMS = {
    main:   { mix: 0.0,  deep: 0.16, alpha: 0.96, boost: 1.0 },
    dark:   { mix: -0.55, deep: 0.07, alpha: 0.94, boost: 0.72 },
    accent: { mix: 0.62, deep: 0.35, alpha: 0.96, boost: 1.35 },
    bone:   { mix: 0.82, deep: 0.45, alpha: 0.97, boost: 1.15 },
    eye:    { mix: 0.9,  deep: 0.55, alpha: 1.0,  boost: 2.1 },
    pupil:  { mix: -0.9, deep: 0.02, alpha: 0.98, boost: 0.5 }
  };

  function roleColors(base) {
    var white = new THREE.Color(0xffffff);
    var out = {};
    Object.keys(ROLE_PARAMS).forEach(function (role) {
      var p = ROLE_PARAMS[role];
      var c = p.mix >= 0
        ? base.clone().lerp(white, p.mix)
        : base.clone().multiplyScalar(1 + p.mix);
      out[role] = {
        color: c,
        deep: base.clone().multiplyScalar(p.deep),
        accent: base.clone().lerp(white, 0.55)
      };
    });
    return out;
  }

  function makeMaterials(colorHex) {
    var base = new THREE.Color(colorHex);
    var cols = roleColors(base);
    var mats = {};
    Object.keys(ROLE_PARAMS).forEach(function (role) {
      var p = ROLE_PARAMS[role];
      var m = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: true,
        side: THREE.FrontSide,
        uniforms: {
          uColor:   { value: cols[role].color },
          uDeep:    { value: cols[role].deep },
          uAccent:  { value: cols[role].accent },
          uOpacity: { value: p.alpha },
          uTime:    { value: 0 },
          uScan:    { value: 0.85 },
          uFlicker: { value: 0.7 },
          uRim:     { value: 1.2 },
          uBand:    { value: 1.0 },
          uBoost:   { value: p.boost }
        }
      });
      m.userData.role = role;
      m.userData.alphaFactor = p.alpha;
      applyQualityToMaterial(m);
      liveMaterials.push(m);
      mats[role] = m;
    });
    return mats;
  }

  /* ------------------------------------------------ geometry helpers */
  var geoCache = {};
  function cached(key, make) {
    if (!geoCache[key]) geoCache[key] = make();
    return geoCache[key];
  }
  function lumpNoise(x, y, z, seed) {
    return Math.sin(x * 5.1 + seed) * Math.sin(y * 4.3 + seed * 1.7) * 0.55
         + Math.sin(z * 6.2 + seed * 2.3) * Math.sin(x * 3.7 - seed) * 0.45;
  }
  function ellGeo(r, segW, segH, noise, seed) {
    var key = 'e' + r + '_' + segW + '_' + segH + '_' + noise + '_' + seed;
    return cached(key, function () {
      var g = new THREE.SphereGeometry(r, segW, segH);
      if (noise > 0) {
        var pos = g.getAttribute('position');
        var v = new THREE.Vector3();
        for (var i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          var d = v.clone().normalize();
          var k = 1 + lumpNoise(d.x, d.y, d.z, seed || 0) * noise;
          pos.setXYZ(i, v.x * k, v.y * k, v.z * k);
        }
        g.computeVertexNormals();
      }
      return g;
    });
  }
  function coneGeo(r, h, seg) {
    seg = seg || 14;
    return cached('c' + r + '_' + h + '_' + seg, function () {
      return new THREE.ConeGeometry(r, h, seg);
    });
  }
  function cylGeo(rt, rb, h, seg) {
    seg = seg || 16;
    return cached('y' + rt + '_' + rb + '_' + h + '_' + seg, function () {
      return new THREE.CylinderGeometry(rt, rb, h, seg);
    });
  }
  function torusGeo(r, tube, arc) {
    return cached('t' + r + '_' + tube + '_' + arc, function () {
      return new THREE.TorusGeometry(r, tube, 10, 28, arc);
    });
  }
  // tapered tube along a polyline of [x,y,z,r] points
  function tubeGeo(points, radialSeg, tension) {
    radialSeg = Math.max(10, Math.round((radialSeg || 14) * 0.82));
    var pts = points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    var curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom',
                                          tension == null ? 0.5 : tension);
    var segs = Math.max(10, points.length * 6);
    var frames = curve.computeFrenetFrames(segs, false);
    var positions = [], normals = [], uvs = [], indices = [];
    var P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
    var vtx = new THREE.Vector3(), nrm = new THREE.Vector3();
    function radiusAt(u) {
      var f = u * (points.length - 1);
      var i = Math.min(points.length - 2, Math.floor(f));
      var k = f - i;
      k = k * k * (3 - 2 * k);
      return points[i][3] * (1 - k) + points[i + 1][3] * k;
    }
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      curve.getPointAt(u, P);
      N.copy(frames.normals[i]); B.copy(frames.binormals[i]);
      var r = Math.max(0.0015, radiusAt(u));
      for (var j = 0; j <= radialSeg; j++) {
        var a = (j / radialSeg) * Math.PI * 2;
        var sin = Math.sin(a), cos = Math.cos(a);
        nrm.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z);
        vtx.copy(P).addScaledVector(nrm, r);
        positions.push(vtx.x, vtx.y, vtx.z);
        normals.push(nrm.x, nrm.y, nrm.z);
        uvs.push(u, j / radialSeg);
      }
    }
    for (var s2 = 0; s2 < segs; s2++) {
      for (var j2 = 0; j2 < radialSeg; j2++) {
        var a0 = s2 * (radialSeg + 1) + j2;
        var b0 = a0 + radialSeg + 1;
        indices.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    }
    function cap(u, flip) {
      curve.getPointAt(u, P);
      var tan = curve.getTangentAt(u);
      if (flip) tan.multiplyScalar(-1);
      var ci = positions.length / 3;
      positions.push(P.x, P.y, P.z);
      normals.push(tan.x, tan.y, tan.z);
      uvs.push(u, 0.5);
      var ringStart = (u === 0 ? 0 : segs * (radialSeg + 1));
      for (var j3 = 0; j3 < radialSeg; j3++) {
        if (flip) indices.push(ci, ringStart + j3 + 1, ringStart + j3);
        else indices.push(ci, ringStart + j3, ringStart + j3 + 1);
      }
    }
    cap(0, true); cap(1, false);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    return g;
  }
  // curved claw / fang / horn, pointing +Y, bending toward +Z
  function clawGeo(len, rBase, bend) {
    return tubeGeo([
      [0, 0, 0, rBase],
      [0, len * 0.38, bend * len * 0.12, rBase * 0.78],
      [0, len * 0.72, bend * len * 0.34, rBase * 0.45],
      [0, len, bend * len * 0.62, 0.0015]
    ], 12);
  }

  /* ------------------------------------------------ node / merge system */
  function node(parent, x, y, z, rx, ry, rz) {
    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    g.rotation.set(rx || 0, ry || 0, rz || 0);
    g.userData.bucket = {};
    parent.add(g);
    return g;
  }
  var _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(),
      _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  function add(nd, geo, role, x, y, z, rx, ry, rz, sx, sy, sz) {
    var g = geo.index ? geo.toNonIndexed() : geo.clone();
    _e.set(rx || 0, ry || 0, rz || 0);
    _q.setFromEuler(_e);
    _v.set(x || 0, y || 0, z || 0);
    _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    _m4.compose(_v, _q, _s);
    g.applyMatrix4(_m4);
    if (!nd.userData.bucket[role]) nd.userData.bucket[role] = [];
    nd.userData.bucket[role].push(g);
    return g;
  }
  function mergeGeos(list) {
    var total = 0;
    list.forEach(function (g) { total += g.getAttribute('position').count; });
    var pos = new Float32Array(total * 3);
    var nrm = new Float32Array(total * 3);
    var uv = new Float32Array(total * 2);
    var off = 0;
    list.forEach(function (g) {
      var p = g.getAttribute('position'), n = g.getAttribute('normal'),
          t = g.getAttribute('uv');
      pos.set(p.array, off * 3);
      nrm.set(n.array, off * 3);
      if (t) uv.set(t.array, off * 2);
      off += p.count;
    });
    var g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g2.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g2.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g2;
  }
  function finalize(root, mats) {
    var triCount = 0;
    root.traverse(function (nd) {
      if (!nd.userData.bucket) return;
      Object.keys(nd.userData.bucket).forEach(function (role) {
        var list = nd.userData.bucket[role];
        if (!list.length) return;
        var merged = mergeGeos(list);
        triCount += merged.getAttribute('position').count / 3;
        var mesh = new THREE.Mesh(merged, mats[role]);
        mesh.frustumCulled = false;
        nd.add(mesh);
      });
      nd.userData.bucket = null;
    });
    return triCount;
  }

  /* ------------------------------------------------ sculpting helpers */
  // ctx: { parts:{}, joints:[] }
  function joint(ctx, parent, type, x, y, z, rx, ry, rz, phase) {
    var nd = node(parent, x, y, z, rx, ry, rz);
    ctx.joints.push({ node: nd, type: type, phase: phase || 0 });
    return nd;
  }
  // organic ellipsoid mass
  function mass(nd, role, r, x, y, z, sx, sy, sz, noise, seed, rx, ry, rz) {
    var seg = r > 0.16 ? [20, 15] : (r > 0.08 ? [16, 12] : [12, 9]);
    add(nd, ellGeo(r, seg[0], seg[1], noise == null ? 0.035 : noise, seed || 1),
        role, x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz);
  }
  // tapered curved limb/neck/tail through points (in node space)
  function limb(nd, role, points, radial) {
    add(nd, tubeGeo(points, radial || 16), role, 0, 0, 0);
  }
  // claw/fang/horn placed with rotation; points +Y before rotation
  function claw(nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    add(nd, clawGeo(len, r, bend), role, x, y, z, rx || 0, ry || 0, rz || 0);
  }
  // eye with glowing iris + dark pupil + brow
  function eye(nd, x, y, z, r, browRole) {
    add(nd, ellGeo(r, 16, 12, 0, 3), 'eye', x, y, z);
    add(nd, ellGeo(r * 0.48, 12, 9, 0, 4), 'pupil', x, y, z + r * 0.78);
    if (browRole) {
      mass(nd, browRole, r * 1.5, x, y + r * 1.05, z - r * 0.25,
           1.35, 0.5, 0.9, 0.06, 7, 0.25, 0, x > 0 ? -0.18 : 0.18);
    }
  }
  // row of teeth along an arc (upper: pointing down, lower: pointing up)
  function teeth(nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var x = cx + f * width;
      var z = cz - Math.abs(f) * (curve || 0.02);
      var l = len * (1 - Math.abs(f) * 0.35);
      claw(nd, 'bone', l, 0.0095, 0.25, x, cy, z,
           down ? Math.PI + 0.12 : -0.12, 0, f * 0.14);
    }
  }
  // toes/fingers: curved digits with claws, fanning from (x,y,z) toward +Z
  function digits(nd, x, y, z, count, len, r, spread, droop, clawLen) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var a = f * spread;
      var dx = Math.sin(a), dz = Math.cos(a);
      var l = len * (1 - Math.abs(f) * 0.22);
      limb(nd, 'main', [
        [x + f * r * 2.1, y, z, r],
        [x + f * r * 2.1 + dx * l * 0.5, y - droop * 0.4, z + dz * l * 0.5, r * 0.82],
        [x + f * r * 2.1 + dx * l, y - droop, z + dz * l, r * 0.62]
      ], 11);
      if (clawLen) {
        claw(nd, 'bone', clawLen, r * 0.55, 0.55,
             x + f * r * 2.1 + dx * l, y - droop + 0.004, z + dz * l,
             Math.PI / 2 + 0.5, -a, 0);
      }
    }
  }
  // row of back spikes/plates along a spine curve
  function spineRow(nd, points, heights, role, flat) {
    points.forEach(function (p, i) {
      var h = heights[i];
      claw(nd, role, h, h * 0.30, -0.55, p[0], p[1], p[2],
           -0.42, 0, 0);
      if (flat) { /* flattened look comes from the claw bend; keep simple */ }
    });
  }
  // ear / fin: flattened pointed shape on a joint (secondary motion)
  function earFin(ctx, parent, s, x, y, z, size, tiltZ, role, innerRole) {
    var nd = joint(ctx, parent, 'ear', x, y, z, 0, 0, s * tiltZ, s);
    mass(nd, role, size, s * size * 0.55, size * 0.55, 0,
         0.85, 1.25, 0.30, 0.05, 11 + s, 0, s * 0.35, s * -0.25);
    if (innerRole) {
      mass(nd, innerRole, size * 0.68, s * size * 0.58, size * 0.52, size * 0.16,
           0.8, 1.15, 0.22, 0.03, 13 + s, 0, s * 0.35, s * -0.25);
    }
    claw(nd, role, size * 0.85, size * 0.20, -0.3,
         s * size * 0.95, size * 1.28, 0, -0.25, 0, s * -0.55);
    return nd;
  }
  // segmented tail: chain of joints so it can wave with phase lag.
  // points are relative offsets from the previous joint.
  function segmentedTail(ctx, parent, x, y, z, offsets, radii, role, tipRole) {
    var root = node(parent, x, y, z);
    var cur = root;
    offsets.forEach(function (off, i) {
      var seg = joint(ctx, cur, 'tailseg', off[0], off[1], off[2], 0, 0, 0, i);
      var next = offsets[i + 1] || [0, 0, -radii[i] * 2.2];
      limb(seg, role, [
        [0, 0, radii[i] * 0.6, radii[i]],
        [next[0] * 0.55, next[1] * 0.55, next[2] * 0.55, radii[i] * 0.88],
        [next[0], next[1], next[2], radii[i + 1] || radii[i] * 0.7]
      ], 14);
      // dorsal ridge bump on each segment
      mass(seg, 'dark', radii[i] * 0.55, 0, radii[i] * 0.72, next[2] * 0.4,
           0.7, 0.75, 1.1, 0.08, 20 + i);
      cur = seg;
    });
    if (tipRole) {
      claw(cur, tipRole, radii[radii.length - 1] * 3.4, radii[radii.length - 1] * 0.8,
           -0.4, 0, 0, -radii[radii.length - 1] * 1.6, -Math.PI / 2 - 0.35, 0, 0);
    }
    return root;
  }

/* ================================================================ */
/*  savrip: 前屈みで頭が肩より低く前に突き出る巨躯。ベスト＋鋲ベルト、 */
/*  地面近くまで届く異常に長い太腕、短い太脚、下牙が飛び出す小さい頭。 */
/*  皮膚は節・瘤だらけ。左右非対称（左腕が長く太い／右肩に瘤の群れ）。 */
/* ================================================================ */
function buildSavrip(ctx, root) {
  function warts(nd, list, role) {
    list.forEach(function (w, i) {
      mass(nd, role || 'main', w[3], w[0], w[1], w[2],
           1.0, 0.82, 1.0, 0.14, 300 + i * 7, w[4] || 0, 0, w[5] || 0);
    });
  }
  // 質量メッシュは分割数を一段落とし、細部の量を優先する
  function mass(nd, role, r, x, y, z, sx, sy, sz, noise, seed, rx, ry, rz) {
    var seg = r > 0.16 ? [17, 13] : (r > 0.08 ? [14, 11] : [11, 8]);
    add(nd, ellGeo(r, seg[0], seg[1], noise == null ? 0.035 : noise, seed || 1),
        role, x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz);
  }
  // 低ポリの棘・歯（円錐）: 細部を増やしてもポリゴン数を抑える
  function spike(nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var dx = -Math.sin(rz || 0), dy = Math.cos(rz || 0) * Math.cos(rx || 0),
        dz = Math.cos(rz || 0) * Math.sin(rx || 0);
    add(nd, coneGeo(r, len, 9), role, x + dx * len * 0.42, y + dy * len * 0.42,
        z + dz * len * 0.42, rx || 0, ry || 0, rz || 0);
  }
  function fangRow(nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var l = len * (1 - Math.abs(f) * 0.28) * (1 + ((i * 37) % 5 - 2) * 0.10);
      add(nd, coneGeo(Math.max(0.008, len * 0.20), l, 8), 'bone',
          cx + f * width, cy + (down ? -l * 0.42 : l * 0.42),
          cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.10 : -0.10, 0, f * 0.15);
    }
  }
  function spikeRow(nd, points, heights, role) {
    points.forEach(function (p, i) {
      spike(nd, role, heights[i], heights[i] * 0.30, -0.55, p[0], p[1], p[2], -0.42, 0, 0);
    });
  }
  /* ---- 短く太い脚（股関節支点） ---- */
  [-1, 1].forEach(function (s) {
    var leg = node(root, s * 0.20, 0.50, -0.03, 0, 0, s * 0.05);
    limb(leg, 'main', [
      [0, 0.04, 0, 0.135], [s * 0.025, -0.15, 0.045, 0.125],
      [s * 0.02, -0.30, 0.015, 0.088], [0, -0.42, 0.035, 0.070]
    ], 11);
    mass(leg, 'main', 0.125, s * 0.045, -0.11, -0.05, 1.0, 1.4, 1.12, 0.09, 31 + s); // 大腿
    mass(leg, 'main', 0.095, s * 0.02, -0.30, -0.055, 0.95, 1.25, 1.0, 0.10, 33 + s); // ふくらはぎ
    // 膝の瘤と節の輪
    mass(leg, 'dark', 0.062, s * 0.02, -0.235, 0.075, 1.05, 0.8, 0.7, 0.12, 35 + s);
    for (var i = 0; i < 3; i++) {
      add(leg, cylGeo(0.098 - i * 0.014, 0.098 - i * 0.014, (0.016) * 2,16), 'dark',
          s * 0.022, -0.17 - i * 0.085, 0.03 - i * 0.008, ((Math.PI / 2 + 0.08) - Math.PI / 2), 0, s * 0.05,
          1, 1, 0.93);
    }
    warts(leg, [
      [s * 0.11, -0.08, 0.05, 0.040], [s * 0.13, -0.20, -0.02, 0.034],
      [s * 0.07, -0.34, 0.06, 0.030],
      [s * 0.10, -0.40, -0.03, 0.026]
    ]);
    if (s > 0) { // 右脚だけ脛に骨棘
      spike(leg, 'bone', 0.085, 0.020, 0.5, 0.055, -0.33, 0.055, Math.PI / 2 + 0.35, 0, -0.25);
    }
    mass(leg, 'dark', 0.082, 0, -0.445, 0.075, 1.22, 0.55, 1.75, 0.08, 37 + s); // 足
    digits(leg, 0, -0.455, 0.165, 3, 0.095, 0.029, 0.52, 0.014, 0.065);
    claw(leg, 'bone', 0.075, 0.018, 0.6, -s * 0.085, -0.44, 0.02,
         Math.PI / 2 + 0.6, s * 0.8, 0); // 踵の爪
    ctx.parts[s < 0 ? 'legL' : 'legR'] = leg;
  });

  /* ---- 前屈みの胴（腰支点・前に傾く）＋ベスト ---- */
  var body = node(root, 0, 0.46, -0.05, 0.30, 0, 0);
  mass(body, 'main', 0.30, 0, 0.10, -0.02, 1.10, 1.12, 0.98, 0.085, 5);          // 腹〜腰
  mass(body, 'main', 0.27, 0, 0.40, 0.02, 1.24, 0.95, 0.95, 0.08, 6);            // 胸・肩帯
  mass(body, 'main', 0.24, 0, 0.58, -0.14, 1.12, 0.92, 0.92, 0.10, 7);           // 丸く盛り上がる背
  mass(body, 'accent', 0.20, 0, 0.16, 0.17, 0.92, 1.05, 0.62, 0.06, 8);         // 露出した腹
  [-1, 1].forEach(function (s) {
    mass(body, 'main', 0.135, s * 0.16, 0.44, 0.16, 1.08, 0.88, 0.68, 0.07, 44 + s); // 胸筋
    mass(body, 'main', 0.12, s * 0.20, 0.62, -0.04, 1.12, 0.72, 1.05, 0.09, 46 + s); // 僧帽筋
  });
  // ベスト：背面板・脇面板・前身頃（中央は開く）・肩紐・襟
  mass(body, 'dark', 0.27, 0, 0.42, -0.20, 1.22, 1.18, 0.52, 0.05, 48, -0.10, 0, 0);
  [-1, 1].forEach(function (s) {
    mass(body, 'dark', 0.20, s * 0.27, 0.30, -0.02, 0.45, 1.30, 1.05, 0.05, 49 + s, 0, 0, s * 0.10);
    mass(body, 'dark', 0.175, s * 0.19, 0.34, 0.17, 0.78, 1.28, 0.42, 0.05, 51 + s, 0.06, s * -0.28, s * 0.06);
    mass(body, 'accent', 0.13, s * 0.20, 0.63, 0.05, 0.95, 0.42, 1.25, 0.05, 53 + s, 0.35, 0, s * 0.12); // 肩紐
    // 前身頃の縁の鋲
    for (var i = 0; i < 4; i++) {
      add(body, ellGeo(0.018, 7, 5, 0, 2), 'bone',
          s * (0.115 + i * 0.012), 0.52 - i * 0.13, 0.245 - i * 0.008);
    }
  });
  [-1, 1].forEach(function (s) { // ベストの襟（脇だけ）
    mass(body, 'dark', 0.070, s * 0.17, 0.66, 0.06, 0.8, 0.55, 1.2, 0.05, 57 + s, 0.4, 0, s * 0.2);
  });
  // ベルト＋鋲＋バックル＋前垂れ
  add(body, cylGeo(0.295, 0.295, (0.042) * 2,16), 'dark', 0, 0.045, 0.01, ((Math.PI / 2) - Math.PI / 2), 0, 0, 1.08, 1, 0.93);
  for (var b = 0; b < 14; b++) {
    var ba = (b / 14) * Math.PI * 2;
    if (Math.abs(Math.sin(ba)) < 0.22 && Math.cos(ba) > 0) continue; // 前はバックル
    add(body, ellGeo(0.021, 7, 5, 0, 2), b % 2 ? 'bone' : 'accent',
        Math.sin(ba) * 0.322, 0.045, 0.01 + Math.cos(ba) * 0.278);
  }
  mass(body, 'accent', 0.075, 0, 0.045, 0.285, 1.15, 0.78, 0.35, 0.02, 55);
  add(body, ellGeo(0.030, 12, 9, 0, 3), 'bone', 0, 0.045, 0.315);
  mass(body, 'dark', 0.13, 0, -0.10, 0.20, 0.85, 1.25, 0.30, 0.05, 56, 0.22, 0, 0); // 前垂れ
  spike(body, 'accent', 0.09, 0.024, 0.3, 0, -0.20, 0.235, Math.PI + 0.2, 0, 0);
  // 首の付け根の肉襞と背の瘤・小棘（ベストの上から盛り上がる）
  for (var f = 0; f < 3; f++) {
    add(body, cylGeo(0.145 - f * 0.015, 0.145 - f * 0.015, (0.016) * 2,16), 'dark',
        0, 0.68 + f * 0.045, 0.06 + f * 0.03, ((Math.PI / 2 - 0.55) - Math.PI / 2), 0, 0, 1.15, 1, 0.93);
  }
  warts(body, [
    [0.24, 0.68, -0.16, 0.052], [0.31, 0.58, -0.08, 0.042], [-0.27, 0.63, -0.14, 0.038],
    [0.13, 0.76, -0.10, 0.040], [-0.10, 0.72, -0.20, 0.046]
  ]);
  spikeRow(body, [[0.02, 0.78, -0.16], [-0.02, 0.72, -0.28], [0.015, 0.60, -0.36]],
           [0.11, 0.09, 0.07], 'dark');
  ctx.parts.body = body;

  /* ---- 異常に長く太い腕（肩支点・肘joint）手は地面近く ---- */
  [-1, 1].forEach(function (s) {
    var big = s < 0 ? 1.10 : 0.96; // 左腕が長く太い
    var arm = node(root, s * 0.37, 0.94, 0.07, 0.06, 0, s * 0.13);
    mass(arm, 'main', 0.135 * big, s * 0.03, 0.01, 0, 1.02, 1.18, 1.02, 0.10, 61 + s); // 三角筋
    limb(arm, 'main', [
      [0, 0.02, 0, 0.105 * big], [s * 0.045, -0.18, 0.02, 0.100 * big],
      [s * 0.04, -0.36, 0.035, 0.072 * big]
    ], 11);
    mass(arm, 'main', 0.105 * big, s * 0.05, -0.17, 0.055, 0.95, 1.35, 0.95, 0.10, 63 + s); // 上腕二頭
    for (var i = 0; i < 4; i++) { // 節の輪（皺）
      add(arm, cylGeo((0.108 - i * 0.010) * big, (0.108 - i * 0.010) * big, (0.017) * 2,16), 'dark',
          s * (0.035 + i * 0.003), -0.10 - i * 0.085, 0.018 + i * 0.005, ((Math.PI / 2 + 0.06) - Math.PI / 2), 0, s * 0.06, 1, 1, 0.93);
    }
    warts(arm, [
      [s * 0.12, 0.04, 0.05, 0.046], [s * 0.13, -0.12, -0.03, 0.038],
      [s * 0.10, -0.26, 0.07, 0.032], [-s * 0.07, -0.18, 0.08, 0.028]
    ]);
    if (s > 0) warts(arm, [[0.15, 0.10, -0.02, 0.040], [0.10, 0.13, 0.06, 0.032],
                           [0.16, -0.02, 0.07, 0.030]]); // 右肩の瘤群
    var fore = joint(ctx, arm, 'limb', s * 0.04, -0.36, 0.035, -0.14, 0, -s * 0.04, s);
    limb(fore, 'main', [
      [0, 0.02, 0, 0.080 * big], [s * 0.015, -0.18, 0.03, 0.082 * big],
      [0, -0.36 * big, 0.05, 0.058 * big]
    ], 11);
    mass(fore, 'main', 0.088 * big, s * 0.01, -0.14, -0.02, 0.95, 1.4, 0.95, 0.10, 65 + s);
    for (var j = 0; j < 4; j++) {
      add(fore, cylGeo((0.084 - j * 0.007) * big, (0.084 - j * 0.007) * big, (0.015) * 2,16), 'dark',
          s * 0.008, -0.09 - j * 0.082, 0.022 + j * 0.008, ((Math.PI / 2 + 0.05) - Math.PI / 2), 0, s * 0.04, 1, 1, 0.93);
    }
    warts(fore, [
      [s * 0.09, -0.06, 0.04, 0.036], [s * 0.085, -0.22, -0.03, 0.032],
      [-s * 0.06, -0.28, 0.06, 0.027], [s * 0.06, -0.33, 0.07, 0.025]
    ]);
    spike(fore, 'dark', 0.10, 0.024, -0.6, s * 0.02, -0.02, -0.06, -0.7, 0, s * 0.3); // 肘棘
    // 巨大な拳と太い指・爪
    mass(fore, 'main', 0.095 * big, 0, -0.405 * big, 0.07, 1.12, 0.82, 1.25, 0.09, 67 + s);
    [-1, 0, 1].forEach(function (k) {
      mass(fore, 'dark', 0.034, k * 0.055, -0.435 * big, 0.145, 1, 0.8, 1, 0.12, 69 + k); // 指関節瘤
    });
    digits(fore, 0, -0.44 * big, 0.14, 3, 0.105, 0.026, 0.55, 0.055, 0.085);
    claw(fore, 'bone', 0.105, 0.024, 0.55, -s * 0.09, -0.40 * big, 0.08,
         Math.PI / 2 + 0.45, s * 0.75, 0); // 親指爪
    ctx.parts[s < 0 ? 'armL' : 'armR'] = arm;
  });

  /* ---- 太い首（付け根支点）頭は肩より低く前へ ---- */
  var neck = node(root, 0, 0.90, 0.14, 0.55, 0, 0);
  limb(neck, 'main', [
    [0, -0.05, -0.03, 0.145], [0, 0.05, 0.03, 0.125], [0, 0.13, 0.09, 0.105]
  ], 11);
  for (var n = 0; n < 3; n++) {
    add(neck, cylGeo(0.132 - n * 0.013, 0.132 - n * 0.013, (0.022) * 2,16), 'dark',
        0, 0.0 + n * 0.06, 0.005 + n * 0.035, ((Math.PI / 2 - 0.45) - Math.PI / 2), 0, 0, 1.08, 1, 0.93);
  }
  ctx.parts.neck = neck;

  var head = node(root, 0, 0.82, 0.34, 0.38, 0, 0.03); // わずかに傾く
  mass(head, 'main', 0.155, 0, 0.03, -0.02, 1.06, 0.92, 1.08, 0.11, 71);
  mass(head, 'dark', 0.115, 0, 0.12, 0.07, 1.30, 0.52, 0.88, 0.12, 72, 0.22, 0, 0); // 眉の棚
  mass(head, 'main', 0.10, 0, -0.01, 0.12, 1.12, 0.74, 0.95, 0.10, 73);               // 鼻面
  mass(head, 'dark', 0.048, 0, 0.03, 0.185, 1.2, 0.68, 0.58, 0.06, 74);           // 上向きの鼻
  [-1, 1].forEach(function (s) {
    mass(head, 'main', 0.075, s * 0.105, -0.045, 0.06, 0.9, 1.05, 1.1, 0.11, 75 + s); // 頬・顎筋
    eye(head, s * 0.064, 0.045, 0.135, s < 0 ? 0.023 : 0.020, 'dark');                // 小さく窪む目
    add(head, ellGeo(0.013, 8, 6, 0, 2), 'pupil', s * 0.028, 0.04, 0.205);          // 鼻孔
    claw(head, 'bone', 0.085, 0.016, 0.4, s * 0.078, -0.045, 0.155,
         Math.PI + 0.12, 0, s * 0.10);                                                // 上牙
    claw(head, 'dark', 0.13, 0.032, -0.75, s * 0.125, 0.09, -0.06,
         -0.9, 0, -s * 0.6);                                                          // 後頭の角
    mass(head, 'dark', 0.048, s * 0.145, 0.09, -0.04, 0.7, 1.25, 0.32, 0.08, 80 + s, 0, s * 0.35, s * -0.5);
    spike(head, 'dark', 0.07, 0.016, -0.4, s * 0.16, 0.13, -0.04, -0.3, 0, -s * 0.6);
  });
  warts(head, [
    [0.09, 0.13, 0.02, 0.034], [-0.11, 0.10, -0.03, 0.040], [0.13, -0.02, 0.09, 0.030],
    [-0.05, 0.16, -0.06, 0.028]
  ]);
  mass(head, 'pupil', 0.075, 0, -0.062, 0.145, 1.45, 0.52, 0.72, 0.02, 77); // 口腔
  fangRow(head, 0, -0.048, 0.175, 0.045, 7, 0.042, true, 0.035);
  var jaw = joint(ctx, head, 'jaw', 0, -0.055, -0.01, 0.10, 0, 0, 0);
  mass(jaw, 'main', 0.098, 0, -0.035, 0.085, 1.12, 0.58, 1.30, 0.10, 78);   // 張った顎
  mass(jaw, 'accent', 0.052, 0, -0.012, 0.13, 0.95, 0.38, 1.25, 0.03, 79);  // 舌
  fangRow(jaw, 0, 0.002, 0.16, 0.040, 7, 0.036, false, 0.032);
  [-1, 1].forEach(function (s) {
    // 下牙が上唇の外へ飛び出す（左が長い）
    claw(jaw, 'bone', s < 0 ? 0.175 : 0.145, 0.023, -0.38, s * 0.082, -0.01, 0.145,
         -0.16, 0, s * 0.14);
    spike(jaw, 'bone', 0.07, 0.014, -0.3, s * 0.045, -0.005, 0.185, -0.10, 0, s * 0.06);
  });
  warts(jaw, [[0.07, -0.07, 0.10, 0.028], [-0.08, -0.06, 0.06, 0.032], [0, -0.085, 0.14, 0.026]]);
  ctx.parts.head = head;

  /* ---- 短い尾（節・棘付き） ---- */
  var tail = segmentedTail(ctx, root, 0, 0.52, -0.34,
    [[0, 0, 0], [0.015, -0.06, -0.11], [-0.01, -0.07, -0.09]],
    [0.075, 0.056, 0.038], 'dark', 'bone');
  var cur = tail;
  for (var t = 0; t < 3; t++) {
    cur = cur.children[0];
    spike(cur, 'bone', 0.075 - t * 0.010, 0.018, -0.55, (t % 2 ? 0.02 : -0.02),
         0.045 - t * 0.008, -0.05, -0.55, 0, (t % 2 ? -0.2 : 0.2));
  }
  ctx.parts.tail = tail;
}

/* ================================================================ */
/*  monnok: 痩せて骨ばった二足獣。冠状の頭頂突起、大きく開く口、     */
/*  細い首・肋の浮いた胴、骨の杖を両手で握る、逆関節気味の脚。       */
/* ================================================================ */
function buildMonnok(ctx, root) {
  function warts(nd, list, role) {
    list.forEach(function (w, i) {
      mass(nd, role || 'main', w[3], w[0], w[1], w[2],
           1.0, 0.85, 1.0, 0.13, 400 + i * 7, w[4] || 0, 0, w[5] || 0);
    });
  }
  // 質量メッシュは分割数を一段落とし、細部の量を優先する
  function mass(nd, role, r, x, y, z, sx, sy, sz, noise, seed, rx, ry, rz) {
    var seg = r > 0.16 ? [17, 13] : (r > 0.08 ? [14, 11] : [11, 8]);
    add(nd, ellGeo(r, seg[0], seg[1], noise == null ? 0.035 : noise, seed || 1),
        role, x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz);
  }
  // 低ポリの棘・歯（円錐）: 細部を増やしてもポリゴン数を抑える
  function spike(nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var dx = -Math.sin(rz || 0), dy = Math.cos(rz || 0) * Math.cos(rx || 0),
        dz = Math.cos(rz || 0) * Math.sin(rx || 0);
    add(nd, coneGeo(r, len, 9), role, x + dx * len * 0.42, y + dy * len * 0.42,
        z + dz * len * 0.42, rx || 0, ry || 0, rz || 0);
  }
  function fangRow(nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var l = len * (1 - Math.abs(f) * 0.28) * (1 + ((i * 37) % 5 - 2) * 0.10);
      add(nd, coneGeo(Math.max(0.008, len * 0.20), l, 8), 'bone',
          cx + f * width, cy + (down ? -l * 0.42 : l * 0.42),
          cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.10 : -0.10, 0, f * 0.15);
    }
  }
  function spikeRow(nd, points, heights, role) {
    points.forEach(function (p, i) {
      spike(nd, role, heights[i], heights[i] * 0.30, -0.55, p[0], p[1], p[2], -0.42, 0, 0);
    });
  }
  /* ---- 逆関節気味の細い脚（股関節支点）足指は長い ---- */
  [-1, 1].forEach(function (s) {
    var leg = node(root, s * 0.125, 0.58, -0.01, 0, 0, s * 0.04);
    limb(leg, 'main', [
      [0, 0.03, 0, 0.052], [s * 0.012, -0.13, 0.055, 0.044],
      [s * 0.008, -0.25, 0.095, 0.034],              // 前へ出る膝
      [0, -0.40, 0.015, 0.027], [0, -0.53, -0.015, 0.023] // 後へ戻る脛
    ], 12);
    mass(leg, 'main', 0.058, s * 0.01, -0.10, 0.02, 0.88, 1.55, 1.0, 0.09, 81 + s); // 細い大腿
    add(leg, ellGeo(0.037, 12, 9, 0.06, 5), 'bone', s * 0.008, -0.255, 0.10);       // 膝の骨瘤
    spike(leg, 'bone', 0.075, 0.015, 0.55, 0, -0.42, -0.025, Math.PI / 2 + 0.65, 0, 0); // 踵の距
    for (var i = 0; i < 3; i++) {
      add(leg, cylGeo(0.036 - i * 0.004, 0.036 - i * 0.004, (0.009) * 2,16), 'dark',
          0, -0.33 - i * 0.075, 0.045 - i * 0.028, ((Math.PI / 2 + 0.35) - Math.PI / 2), 0, 0, 1, 1, 0.93);
    }
    warts(leg, [[s * 0.045, -0.06, 0.04, 0.024], [s * 0.04, -0.20, 0.08, 0.020],
                [-s * 0.03, -0.36, 0.03, 0.018]]);
    mass(leg, 'dark', 0.045, 0, -0.545, 0.035, 1.05, 0.52, 1.6, 0.07, 83 + s);
    digits(leg, 0, -0.555, 0.085, 3, 0.13, 0.017, 0.55, 0.012, 0.060); // 長い足指
    ctx.parts[s < 0 ? 'legL' : 'legR'] = leg;
  });

  /* ---- 肋骨の浮いた細い胴（腰支点） ---- */
  var body = node(root, 0, 0.54, -0.02, 0.14, 0, 0);
  mass(body, 'main', 0.135, 0, 0.02, 0, 1.05, 0.95, 0.92, 0.09, 85);            // 骨盤
  mass(body, 'dark', 0.105, 0, 0.17, 0.015, 0.92, 1.15, 0.78, 0.09, 86);         // 窪んだ腹
  mass(body, 'main', 0.165, 0, 0.36, 0.01, 1.02, 1.22, 0.82, 0.08, 87);          // 細い胸郭
  mass(body, 'accent', 0.085, 0, 0.10, 0.085, 0.85, 1.1, 0.55, 0.05, 88);        // 垂れた腹皮
  for (var r = 0; r < 5; r++) { // 浮き出た肋骨の輪
    add(body, cylGeo(0.155 - Math.abs(r - 2) * 0.016, 0.155 - Math.abs(r - 2) * 0.016, (0.0135) * 2,16),
        r % 2 ? 'accent' : 'bone', 0, 0.24 + r * 0.075, 0.012, ((Math.PI / 2 + 0.10) - Math.PI / 2), 0, 0, 1.02, 1, 0.93);
  }
  limb(body, 'bone', [[0, 0.20, 0.125, 0.020], [0, 0.36, 0.135, 0.018],
                      [0, 0.50, 0.11, 0.015]], 11);                              // 胸骨
  [-1, 1].forEach(function (s) {
    limb(body, 'bone', [[0, 0.52, 0.10, 0.016], [s * 0.11, 0.545, 0.085, 0.014],
                        [s * 0.19, 0.52, 0.05, 0.017]], 11);                     // 鎖骨
    mass(body, 'dark', 0.085, s * 0.115, 0.42, -0.095, 0.85, 1.35, 0.38, 0.08, 89 + s,
         -0.15, s * 0.25, s * 0.18);                                             // 肩甲骨
    mass(body, 'main', 0.062, s * 0.185, 0.50, 0.02, 0.95, 1.1, 0.95, 0.09, 91 + s); // 肩
  });
  for (var v = 0; v < 6; v++) { // 背骨の突起列
    spike(body, 'bone', 0.075 - Math.abs(v - 2) * 0.008, 0.017, -0.6,
         (v % 2 ? 0.012 : -0.012), 0.52 - v * 0.085, -0.115 - (v > 3 ? 0.02 : 0),
         -0.55, 0, (v % 2 ? -0.14 : 0.14));
  }
  warts(body, [[0.14, 0.30, 0.08, 0.026], [-0.15, 0.40, 0.05, 0.030],
               [0.10, 0.06, -0.09, 0.028], [-0.12, 0.14, 0.09, 0.022]]);
  ctx.parts.body = body;

  /* ---- 細い首（付け根支点） ---- */
  var neck = node(root, 0, 1.06, 0.04, 0.18, 0, 0);
  limb(neck, 'main', [
    [0, -0.04, -0.01, 0.052], [0, 0.06, 0.015, 0.044], [0, 0.15, 0.045, 0.040]
  ], 12);
  for (var n = 0; n < 4; n++) {
    add(neck, cylGeo(0.048 - n * 0.003, 0.048 - n * 0.003, (0.009) * 2,16), 'dark',
        0, 0.0 + n * 0.045, 0.002 + n * 0.014, ((Math.PI / 2 - 0.25) - Math.PI / 2), 0, 0, 1, 1, 0.93);
  }
  mass(neck, 'accent', 0.038, 0, 0.05, 0.045, 0.8, 1.3, 0.6, 0.05, 93); // 喉の垂れ皮
  ctx.parts.neck = neck;

  /* ---- 右腕＋骨の杖（杖はarmR配下＝腕と一緒に動く） ---- */
  var armR = node(root, 0.20, 1.00, 0.05, 0, 0, 0.05);
  limb(armR, 'main', [
    [0, 0.02, 0, 0.040], [0.10, -0.12, 0.05, 0.034], [0.15, -0.24, 0.09, 0.029]
  ], 11);
  add(armR, ellGeo(0.034, 12, 9, 0.06, 5), 'bone', 0.155, -0.25, 0.095); // 肘の骨瘤
  var foreR = joint(ctx, armR, 'limb', 0.15, -0.24, 0.09, -0.10, 0, 0.05, 1);
  limb(foreR, 'main', [ // 前腕は上へ戻り杖を握る
    [0, 0, 0, 0.030], [-0.01, 0.14, 0.05, 0.026], [-0.035, 0.26, 0.085, 0.023]
  ], 11);
  mass(foreR, 'main', 0.042, -0.04, 0.285, 0.095, 1.05, 0.85, 1.1, 0.08, 95); // 握る手
  digits(foreR, -0.04, 0.27, 0.13, 3, 0.065, 0.014, 0.6, 0.035, 0.045);
  warts(armR, [[0.07, -0.05, 0.06, 0.024], [0.14, -0.18, 0.02, 0.020]]);
  // 骨状の長い杖：節・結節・先端の膨らみと二又
  limb(armR, 'bone', [
    [0.13, -0.96, 0.22, 0.020], [0.12, -0.62, 0.20, 0.023],
    [0.115, -0.28, 0.185, 0.021], [0.11, 0.02, 0.175, 0.024],
    [0.105, 0.30, 0.165, 0.020], [0.10, 0.44, 0.16, 0.026]
  ], 11);
  for (var k = 0; k < 6; k++) {
    var ky = -0.82 + k * 0.24;
    add(armR, cylGeo(0.026, 0.026, (0.010) * 2,16), 'dark',
        0.125 - k * 0.004, ky, 0.21 - k * 0.008, ((Math.PI / 2 + 0.04) - Math.PI / 2), 0, 0);
    mass(armR, 'bone', 0.028, 0.125 - k * 0.004 + (k % 2 ? 0.022 : -0.022),
         ky + 0.07, 0.205 - k * 0.008, 1, 0.85, 1, 0.10, 97 + k);
  }
  mass(armR, 'bone', 0.052, 0.10, 0.48, 0.16, 0.95, 1.25, 0.95, 0.10, 103); // 先端の膨らみ
  claw(armR, 'bone', 0.14, 0.020, -0.55, 0.085, 0.52, 0.155, -0.25, 0, 0.38);
  claw(armR, 'bone', 0.11, 0.017, -0.5, 0.12, 0.52, 0.165, -0.15, 0, -0.42);
  spike(armR, 'dark', 0.09, 0.016, 0.5, 0.13, -0.94, 0.22, Math.PI + 0.15, 0, 0.1); // 石突き
  // 杖に吊るした牙の飾り
  [-1, 1].forEach(function (s) {
    limb(armR, 'dark', [[0.105, 0.34, 0.165, 0.006],
                        [0.105 + s * 0.045, 0.24, 0.19, 0.005]], 8);
    spike(armR, 'bone', 0.065, 0.013, 0.35, 0.105 + s * 0.048, 0.245, 0.19,
         Math.PI + 0.1, 0, s * 0.15);
  });
  ctx.parts.armR = armR;

  /* ---- 左腕：長く伸びて杖の下部を握る ---- */
  var armL = node(root, -0.20, 1.00, 0.05, 0, 0, -0.05);
  limb(armL, 'main', [
    [0, 0.02, 0, 0.040], [-0.11, -0.14, 0.04, 0.033], [-0.16, -0.28, 0.08, 0.028]
  ], 11);
  add(armL, ellGeo(0.033, 12, 9, 0.06, 5), 'bone', -0.165, -0.29, 0.085);
  var foreL = joint(ctx, armL, 'limb', -0.16, -0.28, 0.08, -0.08, 0, -0.04, -1);
  limb(foreL, 'main', [ // 不釣り合いに長い前腕が体の前を横切る
    [0, 0, 0, 0.029], [0.22, -0.06, 0.07, 0.025], [0.50, -0.10, 0.14, 0.022],
    [0.64, -0.11, 0.16, 0.020]
  ], 11);
  mass(foreL, 'main', 0.040, 0.665, -0.11, 0.17, 1.05, 0.85, 1.1, 0.08, 105);
  digits(foreL, 0.665, -0.125, 0.205, 3, 0.065, 0.014, 0.6, 0.035, 0.045);
  warts(armL, [[-0.08, -0.08, 0.05, 0.022], [-0.15, -0.22, 0.01, 0.019]]);
  ctx.parts.armL = armL;

  /* ---- 冠状の頭・大きく開く口（頭支点＝首の上端） ---- */
  var head = node(root, 0, 1.23, 0.10, 0.16, 0, -0.04);
  mass(head, 'main', 0.145, 0, 0.02, -0.02, 0.92, 1.08, 1.05, 0.10, 107);
  mass(head, 'main', 0.105, 0, 0.10, 0.05, 1.02, 0.82, 0.92, 0.09, 108);   // 膨らんだ額
  mass(head, 'dark', 0.10, 0, 0.075, 0.095, 1.28, 0.48, 0.72, 0.11, 109, 0.25, 0, 0); // 眉
  mass(head, 'main', 0.088, 0, -0.035, 0.11, 1.08, 0.72, 1.0, 0.09, 110);  // 短い鼻面
  [-1, 1].forEach(function (s) {
    mass(head, 'bone', 0.052, s * 0.095, -0.02, 0.07, 0.75, 1.0, 1.05, 0.08, 111 + s); // 頬骨
    eye(head, s * 0.058, 0.045, 0.122, s < 0 ? 0.023 : 0.019, 'dark'); // 左右で大きさ違い
    add(head, ellGeo(0.011, 8, 6, 0, 2), 'pupil', s * 0.024, 0.005, 0.185);
    claw(head, 'bone', 0.10, 0.017, 0.45, s * 0.068, -0.065, 0.145,
         Math.PI + 0.10, 0, s * 0.10);                                     // 上の犬歯
    earFin(ctx, head, s, s * 0.12, 0.05, -0.05, 0.062, 0.95, 'dark', 'accent');
  });
  // 冠状・櫛状の突起列（前から後へ弧を描く・非対称）
  var crown = [[0, 0.17, 0.10, 0.13], [0.015, 0.20, 0.03, 0.17], [-0.01, 0.205, -0.045, 0.185],
               [0.02, 0.19, -0.115, 0.16], [-0.015, 0.16, -0.17, 0.13]];
  crown.forEach(function (c, i) {
    claw(head, i % 2 ? 'dark' : 'bone', c[3], 0.024, -0.55, c[0], c[1], c[2],
         -0.30 - i * 0.10, 0, (i % 2 ? -0.12 : 0.10));
    mass(head, 'dark', 0.055, c[0], c[1] + 0.015, c[2] - 0.02,
         0.22, 1.15, 0.95, 0.07, 113 + i, -0.35, 0, 0); // 櫛の板
  });
  [-1, 1].forEach(function (s) { // 冠の脇角
    claw(head, 'bone', s < 0 ? 0.17 : 0.14, 0.022, -0.7, s * 0.10, 0.14, -0.02,
         -0.35, 0, -s * 0.65);
    spike(head, 'dark', 0.09, 0.016, -0.5, s * 0.125, 0.08, -0.09, -0.6, 0, -s * 0.5);
  });
  warts(head, [[0.08, 0.13, 0.06, 0.026], [-0.09, 0.11, -0.02, 0.030], [0.11, -0.05, 0.02, 0.024]]);
  mass(head, 'pupil', 0.082, 0, -0.09, 0.115, 1.28, 0.74, 0.85, 0.02, 119); // 大きな口腔
  fangRow(head, 0, -0.068, 0.16, 0.048, 8, 0.050, true, 0.038);
  var jaw = joint(ctx, head, 'jaw', 0, -0.075, -0.015, 0.46, 0, 0, 0); // 常に開き気味
  mass(jaw, 'main', 0.088, 0, -0.03, 0.09, 1.05, 0.52, 1.35, 0.09, 120);
  mass(jaw, 'accent', 0.048, 0, -0.008, 0.14, 0.9, 0.34, 1.45, 0.03, 121, 0.15, 0, 0); // 舌
  fangRow(jaw, 0, 0.0, 0.165, 0.044, 8, 0.044, false, 0.034);
  [-1, 1].forEach(function (s) {
    claw(jaw, 'bone', s < 0 ? 0.115 : 0.095, 0.017, -0.35, s * 0.062, -0.005, 0.15,
         -0.14, 0, s * 0.10);
    spike(jaw, 'dark', 0.07, 0.015, -0.6, s * 0.085, -0.03, 0.0, -0.5, 0, s * 0.55); // 顎脇棘
  });
  ctx.parts.head = head;

  /* ---- 細い鼠尾（節・骨の先端） ---- */
  var tail = segmentedTail(ctx, root, 0, 0.58, -0.16,
    [[0, 0, 0], [0.03, -0.14, -0.13], [0.10, -0.22, -0.10], [0.17, -0.18, -0.02]],
    [0.036, 0.028, 0.020, 0.014], 'dark', 'bone');
  ctx.parts.tail = tail;
}

/* ================================================================ */
/*  ghhhk: 四足の昆虫型。象の鼻のような長い鼻面が地面近くまで垂れ、 */
/*  甲殻状に盛り上がる節のある背、多関節で逆向きに曲がる細長い脚。   */
/* ================================================================ */
function buildGhhhk(ctx, root) {
  function warts(nd, list, role) {
    list.forEach(function (w, i) {
      mass(nd, role || 'dark', w[3], w[0], w[1], w[2],
           1.0, 0.82, 1.0, 0.13, 500 + i * 7, w[4] || 0, 0, w[5] || 0);
    });
  }
  // 質量メッシュは分割数を一段落とし、細部の量を優先する
  function mass(nd, role, r, x, y, z, sx, sy, sz, noise, seed, rx, ry, rz) {
    var seg = r > 0.16 ? [17, 13] : (r > 0.08 ? [14, 11] : [11, 8]);
    add(nd, ellGeo(r, seg[0], seg[1], noise == null ? 0.035 : noise, seed || 1),
        role, x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz);
  }
  // 低ポリの棘・歯（円錐）: 細部を増やしてもポリゴン数を抑える
  function spike(nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var dx = -Math.sin(rz || 0), dy = Math.cos(rz || 0) * Math.cos(rx || 0),
        dz = Math.cos(rz || 0) * Math.sin(rx || 0);
    add(nd, coneGeo(r, len, 9), role, x + dx * len * 0.42, y + dy * len * 0.42,
        z + dz * len * 0.42, rx || 0, ry || 0, rz || 0);
  }
  function fangRow(nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var l = len * (1 - Math.abs(f) * 0.28) * (1 + ((i * 37) % 5 - 2) * 0.10);
      add(nd, coneGeo(Math.max(0.008, len * 0.20), l, 8), 'bone',
          cx + f * width, cy + (down ? -l * 0.42 : l * 0.42),
          cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.10 : -0.10, 0, f * 0.15);
    }
  }
  function spikeRow(nd, points, heights, role) {
    points.forEach(function (p, i) {
      spike(nd, role, heights[i], heights[i] * 0.30, -0.55, p[0], p[1], p[2], -0.42, 0, 0);
    });
  }
  /* ---- 4本の多関節脚（肩／股関節支点・関節は逆向き） ---- */
  [[-1, 0.27, 'legL', true], [1, 0.27, 'legR', true],
   [-1, -0.29, 'legBL', false], [1, -0.29, 'legBR', false]].forEach(function (cfg) {
    var s = cfg[0], front = cfg[3];
    var leg = node(root, s * 0.23, 0.74, cfg[1], 0, 0, s * 0.05);
    var bend = front ? 1 : -1;
    limb(leg, 'main', [
      [0, 0.03, 0, front ? 0.052 : 0.062],
      [s * 0.15, -0.13, bend * 0.05, 0.044],          // 外へ張り出す第一関節
      [s * 0.12, -0.36, bend * -0.03, 0.034],         // 逆向きに折れる
      [s * 0.17, -0.56, bend * 0.05, 0.026],
      [s * 0.15, -0.68, bend * 0.09, 0.020]
    ], 12);
    if (!front) { // 後脚は太い腿節
      mass(leg, 'main', 0.085, s * 0.09, -0.08, -0.03, 1.25, 1.05, 1.1, 0.10, 131 + s, 0, 0, s * 0.5);
    } else {
      mass(leg, 'main', 0.062, s * 0.08, -0.06, 0.03, 1.2, 1.0, 1.05, 0.10, 133 + s, 0, 0, s * 0.45);
    }
    // 関節の骨瘤・節輪・棘
    [[s * 0.15, -0.13, bend * 0.05, 0.046], [s * 0.12, -0.36, bend * -0.03, 0.037],
     [s * 0.17, -0.56, bend * 0.05, 0.029]].forEach(function (p, i) {
      add(leg, ellGeo(p[3], 13, 10, 0.08, 5 + i), 'dark', p[0], p[1], p[2]);
      spike(leg, 'bone', 0.085 - i * 0.014, 0.016, -0.55, p[0] + s * 0.02, p[1] + 0.015,
           p[2] - bend * 0.02, -0.6 * bend, 0, -s * 0.7);
    });
    for (var i = 0; i < 4; i++) {
      add(leg, cylGeo(0.040 - i * 0.005, 0.040 - i * 0.005, (0.009) * 2,16), 'dark',
          s * (0.145 - (i % 2) * 0.025), -0.22 - i * 0.12, bend * (0.015 - (i % 2) * 0.03), ((Math.PI / 2 + bend * 0.18) - Math.PI / 2), 0, s * 0.15, 1, 1, 0.93);
    }
    warts(leg, [[s * 0.17, -0.20, 0.03, 0.026], [s * 0.14, -0.46, -0.02, 0.022]]);
    // 鉤状の足先
    digits(leg, s * 0.15, -0.695, bend * 0.09, 3, 0.085, 0.017, 0.55, 0.010, 0.075);
    claw(leg, 'bone', 0.10, 0.017, 0.75, s * 0.15, -0.685, bend * 0.05,
         Math.PI / 2 + 0.55, 0, s * 0.2);
    ctx.parts[cfg[2]] = leg;
  });

  /* ---- 甲殻の背と膨らんだ腹（胴支点） ---- */
  var body = node(root, 0, 0.74, -0.02, -0.05, 0, 0);
  mass(body, 'main', 0.255, 0, 0.06, 0.17, 0.98, 1.02, 1.18, 0.10, 135);   // 胸部
  mass(body, 'main', 0.30, 0, -0.01, -0.24, 1.02, 0.96, 1.38, 0.10, 136);   // 膨らむ腹部
  mass(body, 'accent', 0.22, 0, -0.20, -0.10, 0.92, 0.78, 1.55, 0.07, 137); // 垂れた腹
  // 重なる甲殻板（背中が盛り上がる）
  for (var p = 0; p < 5; p++) {
    var pz = 0.34 - p * 0.19;
    var py = 0.27 - Math.abs(p - 1.6) * 0.035;
    mass(body, p % 2 ? 'accent' : 'dark', 0.24 - Math.abs(p - 2) * 0.018,
         (p % 2 ? 0.012 : -0.012), py, pz, 1.08, 0.46, 0.78, 0.07, 138 + p,
         -0.14 + p * 0.07, 0, (p % 2 ? 0.03 : -0.03));
    spike(body, 'bone', 0.13 - Math.abs(p - 1.5) * 0.018, 0.026, -0.6,
         (p % 2 ? 0.02 : -0.02), py + 0.085, pz - 0.05, -0.55, 0, (p % 2 ? -0.16 : 0.16));
    [-1, 1].forEach(function (s) { // 甲殻の脇棘
      spike(body, 'dark', 0.10, 0.021, -0.5, s * 0.24, py - 0.02, pz - 0.02,
           -0.35, 0, -s * 0.85);
    });
  }
  // 腹部の節輪
  for (var r = 0; r < 4; r++) {
    add(body, cylGeo(0.285 - r * 0.014, 0.285 - r * 0.014, (0.020) * 2,16), 'dark',
        0, -0.01 - r * 0.008, -0.10 - r * 0.15, ((0.06) - Math.PI / 2), 0, 0, 1.0, 1, 0.93);
  }
  [-1, 1].forEach(function (s) { // 気門の穴と脇の瘤
    for (var q = 0; q < 3; q++) {
      add(body, ellGeo(0.024, 10, 8, 0, 2), 'pupil',
          s * 0.285, -0.06 - q * 0.02, 0.05 - q * 0.17);
    }
    mass(body, 'dark', 0.10, s * 0.23, 0.10, 0.30, 0.55, 0.95, 1.1, 0.09, 143 + s, 0, 0, s * 0.2);
  });
  warts(body, [[0.18, 0.30, 0.22, 0.040], [-0.20, 0.26, -0.05, 0.046],
               [0.15, 0.22, -0.38, 0.038], [-0.13, 0.32, -0.28, 0.034]]);
  ctx.parts.body = body;

  /* ---- 下向きの首（付け根支点） ---- */
  var neck = node(root, 0, 0.84, 0.38, 0.62, 0, 0);
  limb(neck, 'main', [
    [0, -0.04, -0.02, 0.115], [0, 0.05, 0.03, 0.098], [0, 0.13, 0.07, 0.085]
  ], 12);
  for (var n = 0; n < 3; n++) {
    add(neck, cylGeo(0.104 - n * 0.010, 0.104 - n * 0.010, (0.016) * 2,16), 'dark',
        0, 0.0 + n * 0.055, 0.0 + n * 0.03, ((Math.PI / 2 - 0.4) - Math.PI / 2), 0, 0, 1, 1, 0.93);
  }
  ctx.parts.neck = neck;

  /* ---- 頭：瘤状の複眼・触角・地面近くまで垂れる長い鼻面 ---- */
  var head = node(root, 0, 0.80, 0.50, 0.34, 0, 0.02);
  mass(head, 'main', 0.145, 0, 0.03, -0.02, 0.98, 0.95, 1.18, 0.11, 145);
  mass(head, 'dark', 0.115, 0, 0.115, 0.01, 1.12, 0.55, 1.05, 0.10, 146, 0.15, 0, 0); // 頭頂甲
  [-1, 1].forEach(function (s) {
    // 瘤状の複眼（主眼＋小眼の群れ）
    eye(head, s * 0.095, 0.075, 0.085, 0.034, 'dark');
    [[s * 0.125, 0.115, 0.045, 0.020], [s * 0.13, 0.045, 0.06, 0.017],
     [s * 0.105, 0.13, 0.09, 0.015], [s * 0.07, 0.125, 0.115, 0.013]].forEach(function (e) {
      add(head, ellGeo(e[3], 12, 9, 0, 3), 'eye', e[0], e[1], e[2]);
      add(head, ellGeo(e[3] * 0.45, 9, 7, 0, 4), 'pupil', e[0], e[1], e[2] + e[3] * 0.8);
    });
    // 触角（jointで揺れる・節と先端の瘤）
    var ant = joint(ctx, head, 'antenna', s * 0.055, 0.14, 0.02, -0.85, 0, -s * 0.38, s);
    limb(ant, 'dark', [
      [0, 0, 0, 0.016], [s * 0.05, 0.13, -0.03, 0.012],
      [s * 0.11, 0.22, -0.10, 0.009], [s * 0.17, 0.26, -0.19, 0.006]
    ], 11);
    [[s * 0.05, 0.13, -0.03], [s * 0.11, 0.22, -0.10]].forEach(function (p2, i) {
      add(ant, ellGeo(0.018 - i * 0.003, 10, 8, 0.05, 5), 'accent', p2[0], p2[1], p2[2]);
      spike(ant, 'bone', 0.05, 0.009, -0.5, p2[0], p2[1], p2[2], -0.4, 0, -s * 0.8);
    });
    add(ant, ellGeo(0.026, 13, 10, 0.04, 3), 'accent', s * 0.175, 0.265, -0.195);
    // 短い第二触角
    var ant2 = joint(ctx, head, 'antenna', s * 0.035, 0.10, 0.10, -0.2, 0, -s * 0.7, s * 2);
    limb(ant2, 'accent', [
      [0, 0, 0, 0.011], [s * 0.06, 0.06, 0.03, 0.008], [s * 0.11, 0.08, 0.07, 0.004]
    ], 10);
    // 大顎（骨の鉤）
    claw(head, 'bone', 0.20, 0.026, 0.85, s * 0.085, -0.06, 0.10,
         Math.PI + 0.35, 0, s * 0.30);
    spike(head, 'bone', 0.11, 0.017, 0.7, s * 0.06, -0.09, 0.13,
         Math.PI + 0.25, 0, s * 0.15);
    earFin(ctx, head, s, s * 0.12, 0.06, -0.08, 0.055, 1.0, 'dark', 'accent');
  });
  warts(head, [[0.06, 0.16, -0.04, 0.032], [-0.08, 0.14, 0.03, 0.036], [0, 0.17, 0.06, 0.028]]);
  // 長い鼻面（象の鼻）：垂れ下がり先端が地面近く
  limb(head, 'main', [
    [0, -0.02, 0.10, 0.082], [0.01, -0.20, 0.17, 0.066],
    [-0.015, -0.40, 0.19, 0.052], [0.01, -0.56, 0.16, 0.040],
    [0, -0.67, 0.10, 0.030]
  ], 13);
  for (var t = 0; t < 6; t++) { // 鼻面の節輪
    var ty = -0.12 - t * 0.095;
    add(head, cylGeo(0.072 - t * 0.0075, 0.072 - t * 0.0075, (0.011) * 2,16), 'dark',
        (t % 2 ? 0.008 : -0.008), ty, 0.145 + Math.sin(t * 0.9) * 0.035, ((Math.PI / 2 + 0.22) - Math.PI / 2), 0, 0, 1, 1, 0.93);
  }
  warts(head, [[0.055, -0.22, 0.16, 0.026], [-0.05, -0.38, 0.17, 0.023],
               [0.04, -0.52, 0.14, 0.020]], 'main');
  // 鼻先の口：暗い口腔・牙の輪・小歯
  add(head, ellGeo(0.034, 13, 10, 0, 2), 'pupil', 0, -0.685, 0.095, 0, 0, 0, 1, 0.8, 1);
  add(head, cylGeo(0.033, 0.033, (0.011) * 2,16), 'accent', 0, -0.675, 0.10, ((Math.PI / 2 + 0.35) - Math.PI / 2), 0, 0);
  for (var m = 0; m < 7; m++) {
    var ma = (m / 7) * Math.PI * 2;
    spike(head, 'bone', m % 2 ? 0.055 : 0.075, 0.011, 0.45,
         Math.cos(ma) * 0.030, -0.68, 0.10 + Math.sin(ma) * 0.028,
         Math.PI + 0.30, 0, Math.cos(ma) * 0.35);
  }
  var jaw = joint(ctx, head, 'jaw', 0, -0.075, 0.0, 0.12, 0, 0, 0);
  mass(jaw, 'dark', 0.075, 0, -0.03, 0.06, 1.05, 0.55, 1.25, 0.10, 147);
  fangRow(jaw, 0, 0.0, 0.12, 0.038, 6, 0.038, false, 0.03);
  ctx.parts.head = head;

  /* ---- 腹部先端の節尾＋毒針状の棘 ---- */
  var tail = segmentedTail(ctx, root, 0, 0.68, -0.58,
    [[0, 0, 0], [0.01, -0.09, -0.12], [-0.015, -0.10, -0.09], [0.01, -0.04, -0.07]],
    [0.085, 0.062, 0.042, 0.026], 'dark', 'bone');
  var cur = tail;
  for (var s2 = 0; s2 < 4; s2++) {
    cur = cur.children[0];
    spike(cur, 'bone', 0.085 - s2 * 0.012, 0.019, -0.55, (s2 % 2 ? 0.025 : -0.025),
         0.05 - s2 * 0.01, -0.05, -0.55, 0, (s2 % 2 ? -0.25 : 0.25));
  }
  ctx.parts.tail = tail;
}

/* ================================================================ */
/*  houjix: 四足獣。頭が異常に大きく巨大な顎が大きく開き、上下に     */
/*  不揃いな牙・歯がびっしり。目は小さく頭の上部、尾は長く棘の列。   */
/* ================================================================ */
function buildHoujix(ctx, root) {
  function warts(nd, list, role) {
    list.forEach(function (w, i) {
      mass(nd, role || 'main', w[3], w[0], w[1], w[2],
           1.0, 0.82, 1.0, 0.14, 600 + i * 7, w[4] || 0, 0, w[5] || 0);
    });
  }
  // 質量メッシュは分割数を一段落とし、細部の量を優先する
  function mass(nd, role, r, x, y, z, sx, sy, sz, noise, seed, rx, ry, rz) {
    var seg = r > 0.16 ? [17, 13] : (r > 0.08 ? [14, 11] : [11, 8]);
    add(nd, ellGeo(r, seg[0], seg[1], noise == null ? 0.035 : noise, seed || 1),
        role, x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz);
  }
  // 低ポリの棘・歯（円錐）: 細部を増やしてもポリゴン数を抑える
  function spike(nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var dx = -Math.sin(rz || 0), dy = Math.cos(rz || 0) * Math.cos(rx || 0),
        dz = Math.cos(rz || 0) * Math.sin(rx || 0);
    add(nd, coneGeo(r, len, 9), role, x + dx * len * 0.42, y + dy * len * 0.42,
        z + dz * len * 0.42, rx || 0, ry || 0, rz || 0);
  }
  function fangRow(nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var l = len * (1 - Math.abs(f) * 0.28) * (1 + ((i * 37) % 5 - 2) * 0.10);
      add(nd, coneGeo(Math.max(0.008, len * 0.20), l, 8), 'bone',
          cx + f * width, cy + (down ? -l * 0.42 : l * 0.42),
          cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.10 : -0.10, 0, f * 0.15);
    }
  }
  function spikeRow(nd, points, heights, role) {
    points.forEach(function (p, i) {
      spike(nd, role, heights[i], heights[i] * 0.30, -0.55, p[0], p[1], p[2], -0.42, 0, 0);
    });
  }
  /* ---- 短く太い脚（肩／股関節支点）指と爪 ---- */
  [[-1, 0.22, 'legL', true], [1, 0.22, 'legR', true],
   [-1, -0.27, 'legBL', false], [1, -0.27, 'legBR', false]].forEach(function (cfg) {
    var s = cfg[0], front = cfg[3];
    var leg = node(root, s * 0.24, 0.46, cfg[1], 0, 0, s * 0.04);
    limb(leg, 'main', [
      [0, 0.04, 0, front ? 0.095 : 0.105],
      [s * 0.02, -0.17, front ? 0.02 : -0.035, 0.082],
      [0, -0.35, 0.02, 0.064]
    ], 13);
    mass(leg, 'main', front ? 0.095 : 0.115, s * 0.03, -0.09, front ? -0.03 : -0.06,
         0.98, 1.42, 1.12, 0.10, 151 + s + (front ? 0 : 4));
    for (var i = 0; i < 3; i++) {
      add(leg, cylGeo(0.088 - i * 0.011, 0.088 - i * 0.011, (0.015) * 2,16), 'dark',
          s * 0.014, -0.15 - i * 0.09, 0.005 - i * 0.004, ((Math.PI / 2 + 0.05) - Math.PI / 2), 0, s * 0.05, 1, 1, 0.93);
    }
    warts(leg, [[s * 0.095, -0.07, 0.05, 0.038], [s * 0.09, -0.22, -0.03, 0.032],
                [-s * 0.06, -0.30, 0.06, 0.027]]);
    if (!front && s < 0) { // 左後脚だけ脛棘
      spike(leg, 'bone', 0.09, 0.020, -0.55, -0.05, -0.28, -0.05, -0.6, 0, 0.45);
    }
    mass(leg, 'dark', 0.075, 0, -0.395, 0.055, 1.18, 0.55, 1.6, 0.08, 155 + s);
    digits(leg, 0, -0.41, 0.125, 3, 0.085, 0.026, 0.55, 0.012, 0.070);
    ctx.parts[cfg[2]] = leg;
  });

  /* ---- 低い背の胴（胴支点）瘤と節 ---- */
  var body = node(root, 0, 0.46, -0.06);
  mass(body, 'main', 0.30, 0, 0.10, 0, 0.98, 0.94, 1.48, 0.10, 157);
  mass(body, 'main', 0.24, 0, 0.17, 0.27, 1.05, 1.0, 0.95, 0.09, 158);    // 肩の盛り上がり
  mass(body, 'main', 0.23, 0, 0.13, -0.30, 1.02, 0.95, 0.95, 0.10, 159);   // 腰
  mass(body, 'accent', 0.20, 0, -0.10, 0.02, 0.90, 0.78, 1.55, 0.07, 160); // 垂れた腹
  for (var r = 0; r < 4; r++) { // 体節の輪
    add(body, cylGeo(0.285 - Math.abs(r - 1.5) * 0.018, 0.285 - Math.abs(r - 1.5) * 0.018, (0.018) * 2,16), 'dark',
        0, 0.10, 0.24 - r * 0.19, ((0.03) - Math.PI / 2), 0, 0, 0.98, 1, 0.93);
  }
  // 低い背の棘列（非対称にずれる）＋脇の小棘列
  spikeRow(body, [[0.02, 0.38, 0.32], [-0.02, 0.40, 0.13], [0.025, 0.39, -0.06],
                  [-0.015, 0.37, -0.25], [0.01, 0.34, -0.42]],
           [0.12, 0.14, 0.12, 0.10, 0.08], 'dark');
  [-1, 1].forEach(function (s) {
    for (var q = 0; q < 4; q++) {
      spike(body, q % 2 ? 'dark' : 'bone', 0.085 - q * 0.008, 0.020, -0.55,
           s * 0.26, 0.24 - q * 0.015, 0.26 - q * 0.20, -0.4, 0, -s * 0.75);
    }
    mass(body, 'dark', 0.12, s * 0.24, 0.16, 0.28, 0.45, 1.0, 1.1, 0.09, 161 + s, 0, 0, s * 0.18);
    mass(body, 'dark', 0.11, s * 0.235, 0.14, -0.32, 0.45, 0.95, 1.05, 0.09, 163 + s, 0, 0, s * 0.18);
  });
  warts(body, [[0.20, 0.32, 0.18, 0.048], [-0.22, 0.28, -0.02, 0.054],
               [0.17, 0.30, -0.30, 0.042], [-0.15, 0.35, 0.34, 0.038],
               [0.26, 0.10, -0.14, 0.040], [-0.25, 0.06, 0.22, 0.036]]);
  ctx.parts.body = body;

  /* ---- 太く短い首（付け根支点） ---- */
  var neck = node(root, 0, 0.60, 0.30, 0.35, 0, 0);
  limb(neck, 'main', [
    [0, -0.05, -0.03, 0.17], [0, 0.04, 0.04, 0.155], [0, 0.11, 0.10, 0.14]
  ], 13);
  for (var n = 0; n < 3; n++) {
    add(neck, cylGeo(0.162 - n * 0.011, 0.162 - n * 0.011, (0.024) * 2,16), 'dark',
        0, -0.01 + n * 0.055, 0.0 + n * 0.04, ((Math.PI / 2 - 0.45) - Math.PI / 2), 0, 0, 1.05, 1, 0.93);
  }
  ctx.parts.neck = neck;

  /* ---- 異常に大きな頭・巨大な顎（頭支点＝首の前端） ---- */
  var head = node(root, 0, 0.62, 0.46, 0.20, 0, -0.02);
  mass(head, 'main', 0.24, 0, 0.03, -0.03, 1.10, 0.96, 1.16, 0.11, 165);
  mass(head, 'dark', 0.17, 0, 0.19, 0.05, 1.30, 0.52, 0.95, 0.12, 166, 0.20, 0, 0); // 眉の甲
  mass(head, 'main', 0.185, 0, -0.045, 0.19, 1.28, 0.78, 1.02, 0.10, 167);           // 広い鼻面
  mass(head, 'dark', 0.070, 0, 0.04, 0.30, 1.3, 0.58, 0.58, 0.06, 168);          // 鼻の膨らみ
  [-1, 1].forEach(function (s) {
    mass(head, 'main', 0.115, s * 0.19, -0.06, 0.05, 0.85, 1.1, 1.15, 0.11, 169 + s); // 頬・顎筋
    eye(head, s * 0.12, 0.115, 0.185, s < 0 ? 0.027 : 0.023, 'dark'); // 小さい目が頭の上部
    add(head, ellGeo(0.017, 9, 7, 0, 2), 'pupil', s * 0.048, 0.04, 0.35);          // 広がった鼻孔
    add(head, cylGeo(0.024, 0.024, (0.010) * 2,16), 'accent', s * 0.05, 0.045, 0.34, ((0.35) - Math.PI / 2), s * 0.25, 0);
    claw(head, 'dark', 0.17, 0.038, -0.75, s * 0.20, 0.15, -0.10, -0.85, 0, -s * 0.55); // 後頭角
    spike(head, 'bone', 0.10, 0.022, -0.6, s * 0.235, -0.02, -0.06, -0.55, 0, -s * 0.7); // 頬棘
    earFin(ctx, head, s, s * 0.22, 0.10, -0.12, 0.062, 1.05, 'dark', 'accent');
  });
  // 額中央の痕跡眼（異様さ）
  add(head, ellGeo(0.016, 12, 9, 0, 3), 'eye', 0.012, 0.185, 0.185);
  add(head, ellGeo(0.0075, 9, 7, 0, 4), 'pupil', 0.012, 0.188, 0.198);
  warts(head, [[0.14, 0.20, 0.02, 0.044], [-0.16, 0.16, -0.06, 0.050],
               [0.20, 0.02, 0.16, 0.038], [-0.09, 0.23, 0.10, 0.034],
               [0.06, 0.12, 0.30, 0.030]]);
  spikeRow(head, [[0.015, 0.24, -0.10], [-0.02, 0.22, -0.20]], [0.11, 0.09], 'dark');
  // 巨大な口腔と不揃いな歯列（二重列＋大牙）
  mass(head, 'pupil', 0.14, 0, -0.13, 0.24, 1.38, 0.58, 0.95, 0.02, 171);
  fangRow(head, 0, -0.105, 0.335, 0.135, 9, 0.085, true, 0.07);
  fangRow(head, 0, -0.095, 0.26, 0.115, 8, 0.060, true, 0.06);
  [-1, 1].forEach(function (s) {
    claw(head, 'bone', s < 0 ? 0.20 : 0.17, 0.028, 0.42, s * 0.165, -0.10, 0.29,
         Math.PI + 0.10, 0, s * 0.10);   // 上の大牙（非対称）
    claw(head, 'bone', 0.12, 0.020, 0.4, s * 0.10, -0.105, 0.35,
         Math.PI + 0.08, 0, s * 0.06);
  });
  var jaw = joint(ctx, head, 'jaw', 0, -0.14, -0.02, 0.30, 0, 0, 0); // 大きく開く
  mass(jaw, 'main', 0.19, 0, -0.045, 0.15, 1.18, 0.55, 1.30, 0.10, 172);   // 巨大な下顎
  mass(jaw, 'accent', 0.095, 0, -0.005, 0.20, 1.05, 0.36, 1.55, 0.03, 173, 0.10, 0, 0); // 舌
  mass(jaw, 'dark', 0.11, 0, -0.10, 0.10, 1.15, 0.55, 1.15, 0.10, 174);    // 喉袋
  fangRow(jaw, 0, 0.005, 0.32, 0.125, 9, 0.078, false, 0.065);
  fangRow(jaw, 0, 0.0, 0.25, 0.105, 8, 0.055, false, 0.055);
  [-1, 1].forEach(function (s) {
    claw(jaw, 'bone', s < 0 ? 0.19 : 0.225, 0.027, -0.40, s * 0.155, -0.01, 0.27,
         -0.15, 0, s * 0.12);            // 下の大牙が外へ飛び出す
    claw(jaw, 'bone', 0.11, 0.019, -0.35, s * 0.09, -0.005, 0.345, -0.10, 0, s * 0.06);
    spike(jaw, 'dark', 0.10, 0.022, -0.6, s * 0.20, -0.06, 0.02, -0.5, 0, s * 0.6);
  });
  warts(jaw, [[0.12, -0.11, 0.16, 0.036], [-0.13, -0.10, 0.08, 0.040], [0.02, -0.13, 0.26, 0.032]]);
  ctx.parts.head = head;

  /* ---- 長い尾・先端へ棘の列（節jointで波打つ） ---- */
  var tail = segmentedTail(ctx, root, 0, 0.56, -0.52,
    [[0, 0, 0], [0.015, -0.06, -0.17], [-0.01, -0.05, -0.16],
     [0.02, 0.01, -0.15], [-0.01, 0.06, -0.12]],
    [0.075, 0.060, 0.047, 0.035, 0.024], 'main', 'bone');
  var cur = tail;
  for (var t = 0; t < 5; t++) {
    cur = cur.children[0];
    spike(cur, 'bone', 0.11 - t * 0.012, 0.024 - t * 0.002, -0.55,
         (t % 2 ? 0.022 : -0.022), 0.055 - t * 0.008, -0.07,
         -0.55, 0, (t % 2 ? -0.22 : 0.22));
    if (t > 1) { // 先端寄りは脇棘も
      [-1, 1].forEach(function (s) {
        spike(cur, 'dark', 0.07, 0.016, -0.5, s * 0.035, 0.01, -0.06,
             -0.45, 0, -s * 0.8);
      });
    }
  }
  ctx.parts.tail = tail;
}

/* ================================================================ */
/*  kintan: 首が無く頭が胴に埋もれた筋肉質の二足獣。                */
/*  異常に発達した肩腕、armRは節のある岩棍棒を掲げ、armLは長く垂れる。*/
/*  膨れた腹・大きく開く牙の口・窪んだ小さい目・瘤と節だらけの皮膚。 */
/* ================================================================ */
function buildKintan(ctx, root) {
  /* 細部の棘・歯・爪は円錐で作る（曲爪と同位置・同向き、ポリゴン節約） */
  var spk = function (nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var d = new THREE.Vector3(0, len / 2, 0)
      .applyEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
    add(nd, coneGeo(r, len, 10), role, x + d.x, y + d.y, z + d.z, rx || 0, ry || 0, rz || 0);
  };
  var toothRow = function (nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      spk(nd, 'bone', len * (1 - Math.abs(f) * 0.35), 0.0095, 0,
          cx + f * width, cy, cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.12 : -0.12, 0, f * 0.14);
    }
  };
  var dig = function (nd, x, y, z, count, len, r, spread, droop, clawLen) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var a = f * spread, dx = Math.sin(a), dz = Math.cos(a);
      var l = len * (1 - Math.abs(f) * 0.22), bx = x + f * r * 2.1;
      limb(nd, 'main', [[bx, y, z, r],
                        [bx + dx * l * 0.5, y - droop * 0.4, z + dz * l * 0.5, r * 0.82],
                        [bx + dx * l, y - droop, z + dz * l, r * 0.62]], 11);
      if (clawLen) spk(nd, 'bone', clawLen, r * 0.55, 0,
                       bx + dx * l, y - droop + 0.004, z + dz * l,
                       Math.PI / 2 + 0.5, -a, 0);
    }
  };
  /* ---- 短く太い脚（左右で曲がり方が違う） ---- */
  [-1, 1].forEach(function (s) {
    var leg = node(root, s * 0.165, 0.345, 0.01, 0, 0, s * 0.05);
    limb(leg, 'main', [
      [0, 0.03, 0, 0.105],
      [s * (s < 0 ? 0.045 : 0.02), -0.13, 0.045, 0.095],
      [s * 0.03, -0.24, 0.015, 0.068],
      [s * 0.02, -0.305, 0.035, 0.058]
    ], 15);
    mass(leg, 'main', 0.10, s * 0.045, -0.09, -0.03, 1.0, 1.35, 1.1, 0.06, 301 + s); // 大腿
    mass(leg, 'dark', 0.062, s * 0.03, -0.235, 0.045, 1.05, 0.8, 0.95, 0.07, 303 + s); // 膝の瘤
    // 脛の節・瘤（非対称）
    mass(leg, 'dark', 0.038, s * 0.075, -0.17, 0.03, 0.8, 1.1, 0.9, 0.09, 305 + s);
    if (s > 0) mass(leg, 'accent', 0.03, -0.055, -0.20, 0.05, 0.9, 1.0, 0.8, 0.09, 307);
    spk(leg, 'bone', 0.07, 0.017, 0.5, s * 0.055, -0.27, -0.035, Math.PI / 2 + 0.75, 0, s * 0.2); // 踵棘
    mass(leg, 'dark', 0.072, s * 0.02, -0.318, 0.075, 1.2, 0.5, 1.65, 0.05, 309 + s); // 足
    dig(leg, s * 0.02, -0.33, 0.155, 3, 0.075, 0.027, 0.52, 0.008, 0.055);
    ctx.parts[s < 0 ? 'legL' : 'legR'] = leg;
  });

  /* ---- 胴：膨れた腹と異常な肩幅 ---- */
  var body = node(root, 0, 0.32, 0);
  mass(body, 'main', 0.295, 0, 0.20, 0.015, 1.06, 1.16, 0.98, 0.055, 311);          // 腹
  mass(body, 'main', 0.27, 0, 0.50, -0.01, 1.34, 0.88, 0.94, 0.05, 312);             // 胸・肩
  mass(body, 'dark', 0.21, 0, 0.60, -0.16, 1.12, 0.82, 0.8, 0.07, 313);              // 背の瘤（僧帽筋）
  mass(body, 'accent', 0.20, 0, 0.13, 0.16, 0.92, 1.02, 0.58, 0.035, 314);           // 腹の前面
  [-1, 1].forEach(function (s) {
    mass(body, 'main', 0.135, s * 0.165, 0.52, 0.14, 1.1, 0.82, 0.68, 0.05, 315 + s); // 大胸筋
    mass(body, 'main', 0.115, s * 0.27, 0.34, 0.06, 0.72, 1.15, 0.95, 0.06, 317 + s); // 脇腹
    mass(body, 'dark', 0.10, s * 0.20, 0.66, -0.07, 1.15, 0.62, 0.95, 0.07, 319 + s); // 肩甲の装甲瘤
    spk(body, 'bone', s > 0 ? 0.13 : 0.09, 0.028, -0.55, s * 0.26, 0.68, -0.10, -0.55, 0, s * 0.5); // 肩棘
  });
  // 腹の脂肪の段（横の節）
  for (var i = 0; i < 4; i++) {
    mass(body, i % 2 ? 'dark' : 'accent', 0.215 - i * 0.014,
         (i % 2 ? 0.012 : -0.01), 0.015 + i * 0.105, 0.175 - i * 0.016,
         0.98, 0.34, 0.5, 0.04, 321 + i, 0.22 - i * 0.06, 0, (i % 2 ? 0.03 : -0.03));
  }
  add(body, ellGeo(0.022, 10, 8, 0, 2), 'pupil', 0.015, 0.16, 0.285, 0, 0, 0, 1, 1.25, 0.45); // 臍の窪み
  // 背骨の棘列（不揃い）
  spineRow(body, [[0.01, 0.72, -0.20], [-0.015, 0.64, -0.29], [0.01, 0.53, -0.335], [-0.01, 0.40, -0.33]],
           [0.13, 0.16, 0.11, 0.085], 'bone');
  // 皮膚の瘤・疣（左右非対称に散らす）
  [[-0.24, 0.46, 0.13, 0.045], [0.29, 0.40, 0.10, 0.036], [-0.13, 0.30, 0.24, 0.03],
   [0.18, 0.62, 0.12, 0.04], [-0.30, 0.58, -0.02, 0.05], [0.10, 0.08, 0.25, 0.034],
   [-0.20, 0.12, 0.20, 0.028], [0.31, 0.55, -0.08, 0.042]].forEach(function (w, k) {
    mass(body, k % 3 ? 'dark' : 'accent', w[3], w[0], w[1], w[2],
         1.0, 0.85, 0.9, 0.1, 330 + k);
  });
  ctx.parts.body = body;

  /* ---- armR：掲げた腕＋岩の棍棒 ---- */
  var armR = node(root, 0.345, 0.885, 0.02, 0, 0, -0.10);
  mass(armR, 'main', 0.14, 0.015, 0.01, 0, 1.05, 1.2, 1.02, 0.06, 341);              // 三角筋
  limb(armR, 'main', [
    [0, 0, 0, 0.10], [0.075, 0.13, 0.015, 0.092], [0.115, 0.25, 0.03, 0.072]
  ], 15);
  mass(armR, 'main', 0.095, 0.055, 0.12, 0.055, 0.95, 1.3, 0.9, 0.06, 342, 0, 0, -0.35); // 上腕二頭筋
  mass(armR, 'dark', 0.05, 0.13, 0.20, -0.03, 0.9, 1.1, 0.9, 0.09, 343);              // 肘の瘤
  spk(armR, 'bone', 0.085, 0.02, 0.5, 0.135, 0.255, -0.02, -0.4, 0, -0.7);           // 肘棘
  var foreR = joint(ctx, armR, 'limb', 0.115, 0.25, 0.03, 0, 0, 0.12, 1);
  limb(foreR, 'main', [
    [0, -0.01, 0, 0.076], [-0.015, 0.12, 0.012, 0.082], [-0.035, 0.225, 0.02, 0.062]
  ], 15);
  mass(foreR, 'main', 0.082, -0.01, 0.10, -0.035, 0.95, 1.35, 0.9, 0.06, 344);        // 前腕の筋
  // 浮き出た血管（細い管）
  limb(foreR, 'accent', [[0.045, 0.0, 0.05, 0.011], [0.03, 0.11, 0.065, 0.009], [0.005, 0.21, 0.06, 0.007]], 10);
  mass(foreR, 'dark', 0.04, 0.055, 0.16, 0.02, 0.85, 1.05, 0.9, 0.1, 345);           // 疣
  // 拳と、柄を巻く指
  var fistR = node(foreR, -0.04, 0.25, 0.025, 0.15, 0, 0.28);
  mass(fistR, 'dark', 0.078, 0, 0, 0, 1.05, 0.92, 1.1, 0.05, 346);
  for (var f = 0; f < 4; f++) {
    var fy = 0.045 - f * 0.032;
    limb(fistR, 'main', [
      [-0.055, fy, 0.045, 0.021], [0.0, fy - 0.006, 0.075, 0.019], [0.055, fy, 0.04, 0.016]
    ], 11);
    spk(fistR, 'bone', 0.045, 0.011, 0.6, 0.062, fy, 0.035, Math.PI / 2 + 0.6, -0.9, 0);
  }
  limb(fistR, 'main', [[-0.06, -0.05, 0.01, 0.023], [-0.045, 0.01, 0.06, 0.02], [-0.01, 0.055, 0.055, 0.016]], 11); // 親指
  // 棍棒：節のある太い柄＋膨らんだ岩の頭
  var club = node(fistR, 0, -0.02, 0.01, -0.10, 0, 0.16);
  limb(club, 'dark', [
    [0, -0.13, 0, 0.030], [0.004, -0.02, 0, 0.036], [-0.004, 0.10, 0, 0.042], [0, 0.20, 0, 0.052]
  ], 14);
  for (var r = 0; r < 4; r++) {  // 柄の節輪
    add(club, torusGeo(0.036 + r * 0.005, 0.010, Math.PI * 2), r % 2 ? 'accent' : 'main',
        0, -0.08 + r * 0.085, 0, Math.PI / 2, 0, 0);
  }
  mass(club, 'dark', 0.105, 0.01, 0.30, 0, 1.0, 1.18, 0.95, 0.11, 347);              // 岩の頭
  mass(club, 'dark', 0.072, -0.065, 0.24, 0.035, 1.0, 1.05, 0.9, 0.12, 348);
  mass(club, 'main', 0.06, 0.075, 0.36, -0.03, 0.95, 1.0, 0.9, 0.12, 349);
  mass(club, 'accent', 0.045, 0.02, 0.40, 0.05, 1.0, 0.9, 0.85, 0.12, 350);
  [[0.09, 0.28, 0.04, -0.9], [-0.08, 0.33, -0.02, 0.9], [0.0, 0.42, -0.03, 0.1], [-0.04, 0.22, 0.07, 0.5]].forEach(function (sp, k) {
    spk(club, 'bone', 0.075 - k * 0.008, 0.02, 0.35, sp[0], sp[1], sp[2], -0.25, 0, sp[3]);
  });
  ctx.parts.armR = armR;

  /* ---- armL：長く垂れる腕 ---- */
  var armL = node(root, -0.345, 0.885, 0.02, 0, 0, 0.13);
  mass(armL, 'main', 0.145, -0.02, 0.0, 0, 1.05, 1.22, 1.02, 0.06, 351);
  limb(armL, 'main', [
    [0, 0, 0, 0.102], [-0.045, -0.19, 0.02, 0.09], [-0.055, -0.36, 0.04, 0.068]
  ], 15);
  mass(armL, 'main', 0.098, -0.035, -0.17, 0.06, 0.95, 1.35, 0.9, 0.06, 352, 0, 0, 0.12);
  mass(armL, 'dark', 0.052, -0.075, -0.33, -0.015, 0.9, 1.05, 0.9, 0.09, 353);
  spk(armL, 'bone', 0.095, 0.021, 0.5, -0.07, -0.37, -0.03, Math.PI + 0.4, 0, 0.45); // 肘棘
  var foreL = joint(ctx, armL, 'limb', -0.055, -0.36, 0.04, -0.14, 0, 0.06, -1);
  limb(foreL, 'main', [
    [0, 0.01, 0, 0.074], [-0.012, -0.17, 0.03, 0.078], [0.0, -0.32, 0.05, 0.056]
  ], 15);
  mass(foreL, 'main', 0.08, -0.01, -0.14, -0.03, 0.95, 1.4, 0.9, 0.06, 354);
  limb(foreL, 'accent', [[-0.05, -0.02, 0.045, 0.011], [-0.055, -0.16, 0.06, 0.009], [-0.035, -0.29, 0.07, 0.007]], 10);
  mass(foreL, 'dark', 0.042, 0.05, -0.22, 0.01, 0.85, 1.1, 0.9, 0.1, 355);
  mass(foreL, 'dark', 0.088, 0.0, -0.375, 0.07, 1.1, 0.85, 1.25, 0.05, 356);          // 大きな手
  dig(foreL, 0, -0.405, 0.13, 4, 0.095, 0.023, 0.58, 0.045, 0.085);
  spk(foreL, 'bone', 0.10, 0.022, 0.55, 0.085, -0.35, 0.08, Math.PI / 2 + 0.45, -0.75, 0); // 親指爪
  ctx.parts.armL = armL;

  /* ---- 頭：肩に埋もれ、首はほぼ無い ---- */
  var head = node(root, 0, 0.995, 0.165, 0.10, 0, 0.025);
  mass(head, 'main', 0.162, 0, 0.03, -0.02, 1.14, 0.88, 1.02, 0.06, 361);             // 頭蓋
  mass(head, 'dark', 0.125, 0, 0.105, 0.075, 1.38, 0.46, 0.82, 0.07, 362, 0.28, 0, 0); // 眉の棚
  mass(head, 'main', 0.105, 0, -0.045, 0.105, 1.22, 0.72, 0.92, 0.05, 363);           // 鼻面・頬
  [-1, 1].forEach(function (s) {
    mass(head, 'main', 0.075, s * 0.125, -0.075, 0.045, 0.85, 1.05, 0.95, 0.06, 364 + s); // 垂れた頬肉
    // 窪んだ眼窩＋小さい目（高さが左右でずれる）
    add(head, ellGeo(0.034, 12, 9, 0.04, 5), 'pupil', s * 0.062, 0.045 + (s > 0 ? 0.012 : 0), 0.135, 0, 0, 0, 1.15, 0.85, 0.55);
    eye(head, s * 0.062, 0.042 + (s > 0 ? 0.012 : 0), 0.152, 0.0165, null);
    add(head, ellGeo(0.02, 10, 8, 0, 2), 'pupil', s * 0.034, -0.012, 0.185, 0, 0, 0, 1, 1.2, 0.5); // 鼻孔
    spk(head, 'bone', s > 0 ? 0.15 : 0.115, 0.024, 0.38, s * 0.085, -0.085, 0.145,
         Math.PI + 0.10, 0, s * 0.10);                                                // 上顎の大牙
    earFin(ctx, head, s, s * 0.165, 0.045, -0.045, 0.05, 1.05, 'dark', 'accent');    // 小さい耳鰭
  });
  // 額の第三の目（異形）
  add(head, ellGeo(0.026, 12, 9, 0.04, 6), 'pupil', -0.018, 0.125, 0.125, 0, 0, 0, 1, 1.25, 0.5);
  eye(head, -0.018, 0.125, 0.142, 0.0125, null);
  spk(head, 'bone', 0.11, 0.03, -0.6, 0.10, 0.145, -0.04, -0.35, 0, -0.45);          // 片側だけの角の瘤
  mass(head, 'dark', 0.045, -0.11, 0.13, -0.02, 1.0, 0.85, 0.9, 0.1, 367);
  mass(head, 'accent', 0.032, 0.145, -0.01, 0.07, 0.9, 1.0, 0.85, 0.1, 368);
  // 大きく開いた口の暗い内腔
  mass(head, 'pupil', 0.085, 0, -0.105, 0.125, 1.28, 0.62, 0.72, 0.02, 369);
  toothRow(head, 0, -0.088, 0.175, 0.052, 7, 0.052, true, 0.045);
  var jaw = joint(ctx, head, 'jaw', 0, -0.10, 0.0, 0.30, 0, 0, 0);                   // 開いた顎
  mass(jaw, 'main', 0.10, 0, -0.045, 0.085, 1.18, 0.58, 1.2, 0.05, 370);
  mass(jaw, 'accent', 0.055, 0, -0.012, 0.115, 1.05, 0.42, 1.25, 0.03, 371);          // 舌
  toothRow(jaw, 0, -0.005, 0.165, 0.048, 7, 0.044, false, 0.04);
  [-1, 1].forEach(function (s) {
    spk(jaw, 'bone', 0.105, 0.02, -0.32, s * 0.075, -0.01, 0.14, -0.14, 0, s * 0.08); // 下顎の大牙
    mass(jaw, 'dark', 0.04, s * 0.095, -0.06, 0.02, 0.9, 1.0, 0.9, 0.09, 372 + s);     // 顎の瘤
  });
  ctx.parts.head = head;
}

/* ================================================================ */
/*  ngok: 三本脚の異形獣。腕の先が手ではなく大きな口。               */
/*  細長い上向きの頭・緑の鰭状の襟・背の棘列・地面に付く太い尾。     */
/* ================================================================ */
function buildNgok(ctx, root) {
  /* 細部の棘・歯・爪は円錐で作る（曲爪と同位置・同向き、ポリゴン節約） */
  var spk = function (nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var d = new THREE.Vector3(0, len / 2, 0)
      .applyEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
    add(nd, coneGeo(r, len, 10), role, x + d.x, y + d.y, z + d.z, rx || 0, ry || 0, rz || 0);
  };
  var toothRow = function (nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      spk(nd, 'bone', len * (1 - Math.abs(f) * 0.35), 0.0095, 0,
          cx + f * width, cy, cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.12 : -0.12, 0, f * 0.14);
    }
  };
  var dig = function (nd, x, y, z, count, len, r, spread, droop, clawLen) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var a = f * spread, dx = Math.sin(a), dz = Math.cos(a);
      var l = len * (1 - Math.abs(f) * 0.22), bx = x + f * r * 2.1;
      limb(nd, 'main', [[bx, y, z, r],
                        [bx + dx * l * 0.5, y - droop * 0.4, z + dz * l * 0.5, r * 0.82],
                        [bx + dx * l, y - droop, z + dz * l, r * 0.62]], 11);
      if (clawLen) spk(nd, 'bone', clawLen, r * 0.55, 0,
                       bx + dx * l, y - droop + 0.004, z + dz * l,
                       Math.PI / 2 + 0.5, -a, 0);
    }
  };
  /* ---- 逆関節の脚×2＋後方の第三脚 ---- */
  [-1, 1].forEach(function (s) {
    var leg = node(root, s * 0.175, 0.545, 0.06, 0, 0, s * 0.07);
    limb(leg, 'main', [  // 大腿は後ろへ、脛は前へ（逆関節）
      [0, 0.03, 0, 0.082], [s * 0.03, -0.15, -0.075, 0.066],
      [s * 0.035, -0.27, -0.10, 0.047], [s * 0.02, -0.42, -0.01, 0.036],
      [s * 0.01, -0.50, 0.035, 0.032]
    ], 14);
    mass(leg, 'main', 0.085, s * 0.03, -0.11, -0.045, 0.95, 1.4, 1.05, 0.06, 401 + s);
    mass(leg, 'dark', 0.05, s * 0.04, -0.275, -0.115, 0.95, 0.9, 0.95, 0.08, 403 + s); // 逆関節の瘤
    spk(leg, 'bone', 0.11, 0.02, 0.55, s * 0.04, -0.28, -0.14, Math.PI / 2 + 0.8, 0, s * 0.15); // 関節の後棘
    // 脛の装甲板
    for (var i = 0; i < 3; i++) {
      mass(leg, 'dark', 0.042 - i * 0.005, s * 0.025, -0.33 - i * 0.065, 0.015 + i * 0.012,
           0.9, 0.72, 0.55, 0.06, 405 + i + s, 0.3, 0, 0);
    }
    mass(leg, 'dark', 0.058, s * 0.01, -0.515, 0.07, 1.1, 0.5, 1.6, 0.05, 409 + s);
    dig(leg, s * 0.01, -0.53, 0.13, 3, 0.095, 0.022, 0.55, 0.01, 0.085);
    ctx.parts[s < 0 ? 'legL' : 'legR'] = leg;
  });
  var legB = node(root, 0, 0.52, -0.27, 0.10, 0, 0);                                  // 第三脚（後方中央）
  limb(legB, 'main', [
    [0, 0.03, 0, 0.095], [0.015, -0.17, -0.06, 0.075],
    [0.01, -0.32, -0.02, 0.052], [0, -0.475, 0.02, 0.042]
  ], 14);
  mass(legB, 'main', 0.095, 0.01, -0.12, -0.04, 1.0, 1.35, 1.05, 0.06, 411);
  mass(legB, 'dark', 0.055, 0.015, -0.32, -0.045, 1.0, 0.9, 0.95, 0.08, 412);
  spk(legB, 'bone', 0.12, 0.022, 0.55, 0.01, -0.33, -0.07, Math.PI / 2 + 0.8, 0, 0);
  mass(legB, 'dark', 0.065, 0, -0.495, 0.055, 1.25, 0.5, 1.6, 0.05, 413);
  dig(legB, 0, -0.51, 0.115, 4, 0.09, 0.023, 0.6, 0.01, 0.08);
  ctx.parts.legBL = legB;

  /* ---- 胴：前傾し、背に棘列 ---- */
  var body = node(root, 0, 0.50, -0.03, 0.16, 0, 0);
  mass(body, 'main', 0.235, 0, 0.02, -0.10, 1.02, 1.02, 1.22, 0.055, 421);           // 腰
  mass(body, 'main', 0.215, 0, 0.20, 0.03, 1.06, 1.12, 1.05, 0.05, 422);             // 胸
  mass(body, 'accent', 0.16, 0, 0.08, 0.14, 0.88, 1.15, 0.62, 0.035, 423);           // 腹
  mass(body, 'dark', 0.175, 0, 0.30, -0.12, 0.95, 0.95, 1.0, 0.07, 424);             // 背の盛り上がり
  for (var i = 0; i < 4; i++) {  // 腹の節板
    mass(body, i % 2 ? 'dark' : 'accent', 0.155 - i * 0.008,
         0, -0.02 + i * 0.105, 0.175 - i * 0.014, 0.92, 0.4, 0.52, 0.04, 425 + i, 0.2 - i * 0.05, 0, 0);
  }
  [-1, 1].forEach(function (s) {  // 肋骨状の側板
    for (var k = 0; k < 3; k++) {
      mass(body, 'dark', 0.085 - k * 0.01, s * (0.19 - k * 0.012), 0.24 - k * 0.11, 0.02 - k * 0.05,
           0.38, 0.95, 1.05, 0.06, 430 + k * 2 + s, 0, 0, s * 0.22);
    }
    spk(body, 'bone', s > 0 ? 0.14 : 0.10, 0.026, -0.55, s * 0.20, 0.36, -0.06, -0.5, 0, s * 0.55); // 肩棘
  });
  spineRow(body, [[0, 0.46, -0.02], [0.012, 0.44, -0.15], [-0.012, 0.38, -0.27], [0.01, 0.29, -0.37], [0, 0.19, -0.44]],
           [0.17, 0.20, 0.17, 0.13, 0.10], 'bone');
  [[-0.16, 0.34, 0.10, 0.04], [0.20, 0.16, 0.12, 0.034], [-0.21, 0.05, -0.06, 0.045], [0.13, 0.40, -0.16, 0.036]].forEach(function (w, k) {
    mass(body, k % 2 ? 'accent' : 'dark', w[3], w[0], w[1], w[2], 1.0, 0.85, 0.9, 0.1, 438 + k);
  });
  ctx.parts.body = body;

  /* ---- 腕：先端が大きな口 ---- */
  [-1, 1].forEach(function (s) {
    var raised = s > 0;  // armRは掲げ、armLは前へ突き出す
    var arm = node(root, s * 0.235, 0.845, 0.09, 0, 0, s * 0.10);
    mass(arm, 'main', 0.095, s * 0.015, 0.01, 0, 1.0, 1.18, 1.0, 0.06, 441 + s);     // 肩
    var elbow = raised ? [s * 0.17, -0.10, 0.05] : [s * 0.15, -0.22, 0.10];
    limb(arm, 'main', [
      [0, 0, 0, 0.062], [elbow[0] * 0.55, elbow[1] * 0.55, elbow[2] * 0.5, 0.054],
      [elbow[0], elbow[1], elbow[2], 0.044]
    ], 14);
    mass(arm, 'main', 0.07, elbow[0] * 0.45, elbow[1] * 0.45 + 0.02, elbow[2] * 0.4,
         0.92, 1.35, 0.95, 0.06, 443 + s, 0, 0, s * (raised ? -0.9 : -0.55));
    spk(arm, 'bone', 0.10, 0.019, 0.55, elbow[0], elbow[1] - 0.01, elbow[2] - 0.035,
         Math.PI + 0.45, 0, s * 0.4);                                                // 肘棘
    var fore = joint(ctx, arm, 'limb', elbow[0], elbow[1], elbow[2], 0, 0, 0, s);
    var wrist = raised ? [s * 0.13, 0.075, 0.10] : [s * 0.045, -0.16, 0.17];
    limb(fore, 'main', [
      [0, 0, 0, 0.048],
      [wrist[0] * 0.55, wrist[1] * 0.55, wrist[2] * 0.55, 0.052],
      [wrist[0], wrist[1], wrist[2], 0.062]
    ], 14);
    // 前腕の節輪
    for (var i = 0; i < 3; i++) {
      var f = 0.3 + i * 0.26;
      add(fore, cylGeo(0.057, 0.057, 0.02, 16), i % 2 ? 'accent' : 'dark',
          wrist[0] * f, wrist[1] * f, wrist[2] * f,
          -0.5, 0, s * (raised ? -0.7 : -0.25));
    }
    eye(fore, wrist[0] * 0.72, wrist[1] * 0.72 + 0.055, wrist[2] * 0.72 + 0.03, 0.017, 'dark'); // 腕の目
    /* 口（手の代わり）：上顎＋開閉する下顎＋歯列 */
    var mouth = node(fore, wrist[0], wrist[1], wrist[2], -0.08, s * 0.38, 0);
    mass(mouth, 'main', 0.082, 0, 0.035, 0.045, 1.02, 0.78, 1.35, 0.055, 445 + s);   // 上顎
    mass(mouth, 'dark', 0.06, 0, 0.085, 0.01, 0.95, 0.6, 1.05, 0.07, 447 + s);       // 上顎の甲
    mass(mouth, 'pupil', 0.058, 0, -0.012, 0.075, 1.05, 0.55, 1.3, 0.02, 449 + s);   // 口の内腔
    toothRow(mouth, 0, -0.005, 0.145, 0.042, 7, 0.055, true, 0.05);
    [-1, 1].forEach(function (t) {  // 側面の歯列
      for (var k = 0; k < 3; k++) {
        spk(mouth, 'bone', 0.05 - k * 0.007, 0.0105, 0.3,
             t * 0.058, -0.005, 0.115 - k * 0.045, Math.PI + 0.15, 0, t * 0.18);
      }
      spk(mouth, 'bone', 0.085, 0.016, 0.4, t * 0.052, 0.0, 0.135, Math.PI + 0.08, 0, t * 0.12); // 前牙
      spk(mouth, 'dark', 0.07, 0.016, -0.5, t * 0.07, 0.075, -0.01, -0.4, 0, t * 0.6);             // 口角の棘
    });
    var jawM = joint(ctx, mouth, 'jaw', 0, -0.035, -0.01, 0.42, 0, 0, s);            // 開いた下顎
    mass(jawM, 'main', 0.068, 0, -0.028, 0.07, 0.98, 0.55, 1.4, 0.05, 451 + s);
    mass(jawM, 'accent', 0.042, 0, 0.002, 0.085, 0.9, 0.4, 1.35, 0.03, 453 + s);     // 舌
    toothRow(jawM, 0, 0.012, 0.145, 0.038, 7, 0.048, false, 0.045);
    [-1, 1].forEach(function (t) {
      for (var k = 0; k < 3; k++) {
        spk(jawM, 'bone', 0.044 - k * 0.006, 0.0095, -0.3,
             t * 0.05, 0.01, 0.11 - k * 0.042, -0.15, 0, t * 0.15);
      }
      spk(jawM, 'bone', 0.075, 0.014, -0.35, t * 0.046, 0.012, 0.13, -0.12, 0, t * 0.1);
    });
    ctx.parts[s < 0 ? 'armL' : 'armR'] = arm;
  });

  /* ---- 首＋鰭状の襟＋細長い頭 ---- */
  var neck = node(root, 0, 0.90, 0.10, -0.18, 0, 0);
  limb(neck, 'main', [
    [0, -0.05, -0.02, 0.085], [0, 0.07, 0.005, 0.068], [0, 0.18, 0.035, 0.056], [0, 0.27, 0.07, 0.047]
  ], 14);
  for (var i = 0; i < 3; i++) {  // 喉の節輪
    add(neck, cylGeo(0.07 - i * 0.008, 0.07 - i * 0.008, 0.018, 16), 'accent',
        0, 0.02 + i * 0.09, 0.008 + i * 0.024, -0.3, 0, 0);
  }
  // 鰭状の襟：首の後ろに扇状に開く膜（fin jointで揺れる）
  for (var k = 0; k < 7; k++) {
    var a = (k / 6 - 0.5) * 2.5;  // -1.25..1.25 rad
    var fin = joint(ctx, neck, 'fin', Math.sin(a) * 0.05, 0.10 + Math.cos(a) * 0.03, -0.07,
                    -0.30, 0, -a, k - 3);
    var fl = 0.245 - Math.abs(k - 3) * 0.026;
    mass(fin, 'dark', fl * 0.52, 0, fl * 0.52, 0, 0.62, 1.25, 0.16, 0.05, 461 + k);
    mass(fin, 'accent', fl * 0.38, 0, fl * 0.50, 0.016, 0.55, 1.15, 0.12, 0.04, 469 + k);
    spk(fin, 'bone', fl * 0.55, 0.014, -0.35, 0, fl * 0.95, -0.005, -0.18, 0, 0);   // 鰭の骨棘
  }
  ctx.parts.neck = neck;
  var head = node(neck, 0, 0.30, 0.085, -0.42, 0, 0.04);                             // 上を向く頭
  limb(head, 'main', [  // 細長く伸びた頭部
    [0, -0.02, -0.02, 0.062], [0, 0.015, 0.07, 0.052], [0, 0.04, 0.155, 0.04], [0, 0.055, 0.225, 0.028]
  ], 14);
  mass(head, 'dark', 0.058, 0, 0.055, 0.0, 0.95, 0.72, 1.15, 0.06, 477, -0.2, 0, 0);  // 頭頂の甲
  [-1, 1].forEach(function (s) {
    eye(head, s * 0.047, 0.045 + (s > 0 ? 0.01 : 0), 0.075, 0.019, 'dark');
    eye(head, s * 0.038, 0.02, 0.14, 0.012, null);                                    // 第二の目
    add(head, ellGeo(0.013, 10, 8, 0, 2), 'pupil', s * 0.018, 0.075, 0.215);          // 鼻孔
    spk(head, 'bone', 0.09, 0.016, -0.6, s * 0.045, 0.085, -0.03, -0.75, 0, s * 0.5); // 後頭の角
    earFin(ctx, head, s, s * 0.055, 0.03, -0.035, 0.05, 1.0, 'dark', 'accent');
  });
  // 頭頂の棘冠（不揃い）
  [[0, 0.10, 0.03, 0.11], [-0.03, 0.09, -0.01, 0.085], [0.032, 0.095, -0.015, 0.13]].forEach(function (sp, k) {
    spk(head, 'bone', sp[3], 0.017, -0.55, sp[0], sp[1], sp[2], -0.45, 0, (k - 1) * 0.25);
  });
  toothRow(head, 0, 0.028, 0.20, 0.02, 5, 0.038, true, 0.03);
  var jaw = joint(ctx, head, 'jaw', 0, 0.005, 0.02, 0.18, 0, 0, 0);
  limb(jaw, 'dark', [[0, 0, 0, 0.038], [0, 0.012, 0.10, 0.028], [0, 0.02, 0.175, 0.018]], 12);
  toothRow(jaw, 0, 0.03, 0.16, 0.017, 5, 0.032, false, 0.026);
  ctx.parts.head = head;

  /* ---- 太い尾：地面に付いて支える ---- */
  ctx.parts.tail = segmentedTail(ctx, root, 0, 0.52, -0.34,
    [[0, 0, 0], [0.01, -0.16, -0.13], [0.03, -0.20, -0.12], [0.05, -0.10, -0.13], [0.04, 0.02, -0.10]],
    [0.115, 0.098, 0.078, 0.056, 0.038], 'main', 'bone');
}

/* ================================================================ */
/*  klor: 直立する巨大ナメクジ。下半身は地面に這う太い尾状の体、     */
/*  上半身が持ち上がる。体節の輪・腹側の小さい脚の列・瘤状の頭・     */
/*  赤い目・小さい触角腕・異様な小さい口。                           */
/* ================================================================ */
function buildKlor(ctx, root) {
  /* 細部の棘・歯・爪は円錐で作る（曲爪と同位置・同向き、ポリゴン節約） */
  var spk = function (nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var d = new THREE.Vector3(0, len / 2, 0)
      .applyEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
    add(nd, coneGeo(r, len, 10), role, x + d.x, y + d.y, z + d.z, rx || 0, ry || 0, rz || 0);
  };
  var toothRow = function (nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      spk(nd, 'bone', len * (1 - Math.abs(f) * 0.35), 0.0095, 0,
          cx + f * width, cy, cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.12 : -0.12, 0, f * 0.14);
    }
  };
  var dig = function (nd, x, y, z, count, len, r, spread, droop, clawLen) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var a = f * spread, dx = Math.sin(a), dz = Math.cos(a);
      var l = len * (1 - Math.abs(f) * 0.22), bx = x + f * r * 2.1;
      limb(nd, 'main', [[bx, y, z, r],
                        [bx + dx * l * 0.5, y - droop * 0.4, z + dz * l * 0.5, r * 0.82],
                        [bx + dx * l, y - droop, z + dz * l, r * 0.62]], 11);
      if (clawLen) spk(nd, 'bone', clawLen, r * 0.55, 0,
                       bx + dx * l, y - droop + 0.004, z + dz * l,
                       Math.PI / 2 + 0.5, -a, 0);
    }
  };
  var body = node(root, 0, 0, 0);
  /* 体節：後方低く這い、前方で持ち上がるS字。slugsegで蠕動する */
  var segs = [
    // [x, y, z, r, ringTiltX]  ringTiltX: 0=横這い(輪はXY面) 1.35=直立(輪はXZ面)
    [0.01, 0.105, -0.50, 0.095, 0.05],
    [-0.01, 0.13, -0.365, 0.135, 0.05],
    [0.012, 0.15, -0.22, 0.165, 0.08],
    [-0.01, 0.165, -0.065, 0.185, 0.14],
    [0.01, 0.21, 0.085, 0.185, 0.35],
    [-0.008, 0.32, 0.185, 0.168, 0.75],
    [0.008, 0.475, 0.235, 0.148, 1.12],
    [0, 0.63, 0.255, 0.13, 1.32],
    [0, 0.775, 0.26, 0.114, 1.4]
  ];
  segs.forEach(function (p, i) {
    var seg = joint(ctx, body, 'slugseg', p[0], p[1], p[2], 0, 0, 0, i);
    mass(seg, i % 2 ? 'dark' : 'main', p[3], 0, 0, 0, 0.95, 0.92, 1.16, 0.045, 501 + i);
    // 体節の輪（はっきりした節感）
    add(seg, cylGeo(p[3] * 1.02, p[3] * 1.02, p[3] * 0.17, 20),
        i % 2 ? 'accent' : 'dark',
        0, Math.sin(p[4]) * p[3] * 0.42, Math.cos(p[4]) * p[3] * 0.42,
        p[4] - Math.PI / 2, 0, 0, 0.95, 1, 0.92 + Math.sin(p[4]) * 0.2);
    add(seg, cylGeo(p[3] * 1.0, p[3] * 1.0, p[3] * 0.09, 20),
        i % 2 ? 'dark' : 'accent',
        0, -Math.sin(p[4]) * p[3] * 0.38, -Math.cos(p[4]) * p[3] * 0.38,
        p[4] - Math.PI / 2, 0, 0, 0.95, 1, 0.92 + Math.sin(p[4]) * 0.2);
    // 背の瘤・小棘（非対称）
    if (i > 0 && i < 8) {
      var bx = (i % 2 ? 0.035 : -0.045);
      mass(seg, 'accent', p[3] * 0.34, bx, p[3] * (i > 4 ? 0.55 : 0.85),
           i > 4 ? -p[3] * 0.72 : -p[3] * 0.15, 0.9, 0.95, 0.9, 0.09, 511 + i);
      if (i % 2 === 0) {
        spk(seg, 'bone', 0.075, 0.017, -0.5, -bx, p[3] * (i > 4 ? 0.5 : 0.88),
             i > 4 ? -p[3] * 0.78 : -p[3] * 0.2, i > 4 ? -1.0 : -0.45, 0, bx > 0 ? -0.25 : 0.25);
      }
    }
    // 側面の呼吸孔
    [-1, 1].forEach(function (s) {
      add(seg, ellGeo(0.019, 10, 8, 0, 2), 'pupil',
          s * p[3] * 0.93, -p[3] * 0.28, p[3] * 0.18, 0, 0, 0, 0.5, 1, 1.3);
    });
  });
  /* 腹側の足裏スカート＋フリル */
  add(body, cylGeo(0.185, 0.255, 0.08, 28), 'accent', 0, 0.04, -0.16, 0, 0, 0, 0.94, 1, 2.05);
  for (var i = 0; i < 16; i++) {
    var a = (i / 16) * Math.PI * 2;
    mass(body, i % 3 ? 'accent' : 'dark', 0.036 + (i % 2) * 0.008,
         Math.sin(a) * 0.225, 0.028, -0.16 + Math.cos(a) * 0.475,
         1.05, 0.5, 1.05, 0.05, 521 + i);
  }
  /* 腹側に並ぶ小さい脚の列（前方の1対だけ legL/legR として可動） */
  var legRows = [-0.44, -0.33, -0.22, -0.11, 0.0, 0.10];
  legRows.forEach(function (z, row) {
    [-1, 1].forEach(function (s) {
      var front = row === legRows.length - 1;
      var parent = body, ox = 0, oy = 0, oz = 0;
      if (front) {
        parent = node(root, s * 0.13, 0.16, z);
        ox = -s * 0.13; oy = -0.16; oz = -z;
        ctx.parts[s < 0 ? 'legL' : 'legR'] = parent;
      }
      var hipX = s * 0.145 + ox, hipY = 0.13 + oy, hipZ = z + oz;
      var reach = 0.085 + (row % 2) * 0.018;
      limb(parent, 'main', [
        [hipX, hipY, hipZ, 0.034],
        [hipX + s * reach * 0.6, hipY - 0.075, hipZ + 0.012, 0.027],
        [hipX + s * reach, 0.028 + oy, hipZ + 0.03, 0.021]
      ], 11);
      mass(parent, 'dark', 0.03, hipX + s * reach * 0.55, hipY - 0.07, hipZ + 0.01,
           0.95, 0.9, 0.95, 0.08, 541 + row * 2 + s);                                   // 関節の瘤
      if (front) {
        dig(parent, hipX + s * reach, 0.022 + oy, hipZ + 0.045, 2, 0.045, 0.013, 0.45, 0.004, 0.035);
      } else {
        mass(parent, 'dark', 0.032, hipX + s * reach, 0.02 + oy, hipZ + 0.05,
             1.05, 0.45, 1.6, 0.05, 545 + row * 2 + s);
        spk(parent, 'bone', 0.04, 0.009, 0, hipX + s * reach - 0.018, 0.018 + oy, hipZ + 0.085,
            Math.PI / 2 + 0.5, 0.4, 0);
        spk(parent, 'bone', 0.04, 0.009, 0, hipX + s * reach + 0.018, 0.018 + oy, hipZ + 0.085,
            Math.PI / 2 + 0.5, -0.4, 0);
      }
    });
  });
  ctx.parts.body = body;

  /* ---- 小さい触角腕（armL/armR）＋余分な小腕の対 ---- */
  [-1, 1].forEach(function (s) {
    var arm = node(root, s * 0.125, 0.66, 0.30, -0.35, 0, s * 0.62);
    limb(arm, 'main', [
      [0, 0.01, 0, 0.032], [s * 0.02, -0.11, 0.03, 0.026], [s * 0.03, -0.21, 0.055, 0.02]
    ], 12);
    for (var i = 0; i < 3; i++) {  // 腕の節輪
      add(arm, cylGeo(0.031 - i * 0.004, 0.031 - i * 0.004, 0.016, 14), 'dark',
          s * (0.008 + i * 0.009), -0.045 - i * 0.065, 0.014 + i * 0.016, -0.35, 0, s * 0.15);
    }
    mass(arm, 'dark', 0.04, s * 0.032, -0.235, 0.062, 1.0, 0.85, 1.15, 0.06, 561 + s); // 手
    dig(arm, s * 0.032, -0.25, 0.095, 3, 0.06, 0.014, 0.6, 0.028, 0.05);
    ctx.parts[s < 0 ? 'armL' : 'armR'] = arm;
    // 余分な小さい第二腕（異形）
    var arm2 = joint(ctx, root, 'limb', s * 0.135, 0.50, 0.27, -0.2, 0, s * 1.05, s * 2);
    limb(arm2, 'dark', [
      [0, 0, 0, 0.022], [s * 0.015, -0.09, 0.025, 0.017], [s * 0.02, -0.165, 0.04, 0.012]
    ], 11);
    spk(arm2, 'bone', 0.055, 0.011, 0.6, s * 0.02, -0.17, 0.045, Math.PI + 0.45, 0, s * 0.25);
    spk(arm2, 'bone', 0.04, 0.009, 0.6, s * 0.045, -0.16, 0.04, Math.PI + 0.4, 0, s * -0.35);
  });

  /* ---- 首と瘤状の頭 ---- */
  var neck = node(root, 0, 0.83, 0.26, 0.10, 0, 0);
  limb(neck, 'main', [[0, -0.06, -0.01, 0.105], [0, 0.03, 0.005, 0.092], [0, 0.10, 0.02, 0.082]], 14);
  add(neck, cylGeo(0.102, 0.102, 0.026, 20), 'dark', 0, -0.01, 0, -0.12, 0, 0, 0.95, 1, 1.08);
  add(neck, cylGeo(0.094, 0.094, 0.022, 20), 'accent', 0, 0.065, 0.012, -0.12, 0, 0, 0.95, 1, 1.08);
  ctx.parts.neck = neck;
  var head = node(neck, 0, 0.145, 0.03, 0.14, 0, 0.03);
  mass(head, 'main', 0.118, 0, 0.025, -0.01, 0.98, 1.02, 1.08, 0.06, 571);            // 瘤状の頭
  mass(head, 'dark', 0.082, -0.045, 0.10, -0.035, 1.0, 0.85, 0.95, 0.08, 572);        // 頭頂の瘤
  mass(head, 'accent', 0.075, 0.02, -0.06, 0.05, 0.95, 0.8, 0.9, 0.04, 573);          // 喉の袋
  [-1, 1].forEach(function (s) {
    mass(head, 'main', 0.055, s * 0.085, -0.035, 0.03, 0.85, 1.05, 0.95, 0.06, 574 + s); // 頬の膨らみ
    // 短い眼柄＋赤い目（eyeロールが発光）
    var stalk = joint(ctx, head, 'eyestalk', s * 0.058, 0.105, 0.015, -0.12, 0, -s * 0.32, s);
    limb(stalk, 'main', [[0, 0, 0, 0.021], [s * 0.012, 0.045, 0.01, 0.017], [s * 0.02, 0.085, 0.018, 0.014]], 11);
    add(stalk, ellGeo(s > 0 ? 0.042 : 0.036, 16, 12, 0, 3), 'eye', s * 0.022, 0.11, 0.02);
    add(stalk, ellGeo(0.018, 12, 9, 0, 4), 'pupil', s * 0.022, 0.117, 0.055);
    add(stalk, torusGeo(s > 0 ? 0.042 : 0.036, 0.008, Math.PI * 2), 'dark', s * 0.022, 0.11, 0.02, 0.45, 0, 0);
    // 触角（antenna joint）
    var ant = joint(ctx, head, 'antenna', s * 0.085, 0.055, 0.055, 0.55, 0, s * 0.65, s);
    limb(ant, 'accent', [[0, 0, 0, 0.013], [s * 0.02, 0.09, 0.03, 0.009], [s * 0.045, 0.16, 0.075, 0.005]], 10);
    add(ant, ellGeo(0.018, 12, 9, 0, 3), 'eye', s * 0.048, 0.17, 0.082);
    // 側鰭
    var fin = joint(ctx, head, 'fin', s * 0.105, -0.045, -0.035, 0.3, 0, s * 1.1, s);
    mass(fin, 'dark', 0.062, 0, 0.06, 0, 0.82, 1.3, 0.24, 0.06, 577 + s, 0, s * 0.3, 0);
    mass(fin, 'accent', 0.042, 0, 0.055, 0.013, 0.78, 1.18, 0.18, 0.04, 579 + s, 0, s * 0.3, 0);
  });
  // 額の小さい第三・第四の目（不揃い）
  eye(head, -0.028, 0.085, 0.095, 0.016, null);
  eye(head, 0.045, 0.062, 0.10, 0.011, null);
  /* 小さく異様な口：縦の裂け目＋放射状の歯 */
  mass(head, 'pupil', 0.042, 0.008, -0.045, 0.105, 0.62, 1.25, 0.55, 0.02, 581);
  add(head, torusGeo(0.04, 0.013, Math.PI * 2), 'accent', 0.008, -0.045, 0.108, 0, 0, 0, 0.68, 1.3, 1);
  for (var t = 0; t < 9; t++) {
    var ma = (t / 9) * Math.PI * 2;
    spk(head, 'bone', 0.03, 0.007, 0.25,
         0.008 + Math.cos(ma) * 0.026, -0.045 + Math.sin(ma) * 0.05, 0.115,
         Math.PI / 2 + 0.4, 0, ma + Math.PI / 2);
  }
  var jaw = joint(ctx, head, 'jaw', 0, -0.095, 0.02, 0.10, 0, 0, 0);                  // 下唇の顎
  mass(jaw, 'main', 0.052, 0.008, -0.018, 0.045, 1.0, 0.55, 1.05, 0.05, 582);
  toothRow(jaw, 0.008, 0.008, 0.085, 0.02, 5, 0.026, false, 0.02);
  // 頭の瘤・小棘
  [[0.07, 0.115, -0.02, 0.034], [-0.085, 0.06, 0.045, 0.028], [0.03, 0.14, 0.03, 0.026]].forEach(function (w, k) {
    mass(head, k % 2 ? 'dark' : 'accent', w[3], w[0], w[1], w[2], 1.0, 0.9, 0.9, 0.1, 583 + k);
  });
  spk(head, 'bone', 0.07, 0.015, -0.5, -0.02, 0.15, -0.05, -0.5, 0, 0.2);
  ctx.parts.head = head;

  /* ---- 尾：後端が持ち上がる ---- */
  ctx.parts.tail = segmentedTail(ctx, root, 0.01, 0.10, -0.55,
    [[0, 0, 0], [0.01, -0.015, -0.11], [0.03, 0.045, -0.09], [0.035, 0.11, -0.045]],
    [0.078, 0.058, 0.04, 0.026], 'dark', 'accent');
}

/* ================================================================ */
/*  grimtaash: 暗色の蜘蛛型異形。細長く縦に伸びた頭・窪んだ目・     */
/*  縦に裂ける口・異常に細長い多関節の腕脚・逆向きの肘膝・鉤爪。     */
/*  しゃがんだ低姿勢、背中は骨ばって盛り上がる。                     */
/* ================================================================ */
function buildGrimtaash(ctx, root) {
  /* 細部の棘・歯・爪は円錐で作る（曲爪と同位置・同向き、ポリゴン節約） */
  var spk = function (nd, role, len, r, bend, x, y, z, rx, ry, rz) {
    var d = new THREE.Vector3(0, len / 2, 0)
      .applyEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
    add(nd, coneGeo(r, len, 10), role, x + d.x, y + d.y, z + d.z, rx || 0, ry || 0, rz || 0);
  };
  var toothRow = function (nd, cx, cy, cz, width, count, len, down, curve) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      spk(nd, 'bone', len * (1 - Math.abs(f) * 0.35), 0.0095, 0,
          cx + f * width, cy, cz - Math.abs(f) * (curve || 0.02),
          down ? Math.PI + 0.12 : -0.12, 0, f * 0.14);
    }
  };
  var dig = function (nd, x, y, z, count, len, r, spread, droop, clawLen) {
    for (var i = 0; i < count; i++) {
      var f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var a = f * spread, dx = Math.sin(a), dz = Math.cos(a);
      var l = len * (1 - Math.abs(f) * 0.22), bx = x + f * r * 2.1;
      limb(nd, 'main', [[bx, y, z, r],
                        [bx + dx * l * 0.5, y - droop * 0.4, z + dz * l * 0.5, r * 0.82],
                        [bx + dx * l, y - droop, z + dz * l, r * 0.62]], 11);
      if (clawLen) spk(nd, 'bone', clawLen, r * 0.55, 0,
                       bx + dx * l, y - droop + 0.004, z + dz * l,
                       Math.PI / 2 + 0.5, -a, 0);
    }
  };
  /* ---- 細長い逆関節の脚（膝が高く外へ張る） ---- */
  [-1, 1].forEach(function (s) {
    var leg = node(root, s * 0.145, 0.46, -0.06, 0, 0, s * 0.06);
    limb(leg, 'main', [
      [0, 0.02, 0, 0.052],
      [s * 0.13, -0.075, 0.045, 0.04],     // 膝（高く外側）
      [s * 0.175, -0.20, 0.02, 0.03],
      [s * 0.115, -0.345, 0.055, 0.024],   // 足首（内へ戻る）
      [s * 0.10, -0.425, 0.075, 0.021]
    ], 14);
    mass(leg, 'main', 0.062, s * 0.055, -0.03, -0.01, 1.15, 0.95, 1.05, 0.06, 601 + s, 0, 0, s * -0.5); // 大腿
    mass(leg, 'dark', 0.042, s * 0.135, -0.075, 0.05, 1.0, 0.95, 1.0, 0.08, 603 + s);  // 膝の瘤
    spk(leg, 'bone', s > 0 ? 0.15 : 0.11, 0.019, 0.45, s * 0.15, -0.06, 0.03, -0.25, 0, s * -0.95); // 膝の長棘
    mass(leg, 'dark', 0.034, s * 0.155, -0.21, 0.025, 0.95, 1.05, 0.95, 0.08, 605 + s); // 中関節の瘤
    spk(leg, 'bone', 0.085, 0.014, 0.5, s * 0.17, -0.20, -0.005, Math.PI / 2 + 0.7, 0, s * -0.4);
    mass(leg, 'dark', 0.04, s * 0.10, -0.44, 0.105, 1.05, 0.45, 1.7, 0.05, 607 + s);    // 長い足
    dig(leg, s * 0.10, -0.452, 0.165, 3, 0.10, 0.016, 0.55, 0.006, 0.085);
    ctx.parts[s < 0 ? 'legL' : 'legR'] = leg;
  });

  /* ---- 胴：低く、背骨が盛り上がり肋が浮く ---- */
  var body = node(root, 0, 0.46, -0.03, 0.22, 0, 0);
  mass(body, 'main', 0.175, 0, 0.0, -0.13, 1.0, 0.98, 1.25, 0.06, 611);             // 腰
  mass(body, 'main', 0.165, 0, 0.13, 0.10, 1.06, 1.05, 1.1, 0.055, 612);             // 胸郭
  mass(body, 'accent', 0.115, 0, -0.015, 0.06, 0.82, 0.95, 1.3, 0.04, 613);          // 窪んだ腹
  mass(body, 'dark', 0.14, 0, 0.24, -0.04, 0.78, 0.85, 1.45, 0.07, 614, -0.18, 0, 0); // 背の盛り上がり
  // 浮き出た肋骨（左右4対、骨色の弧）
  [-1, 1].forEach(function (s) {
    for (var i = 0; i < 4; i++) {
      var rz = 0.20 - i * 0.105, ry = 0.24 - i * 0.028;
      limb(body, i % 2 ? 'dark' : 'bone', [
        [s * 0.035, ry, rz, 0.016],
        [s * 0.155, ry - 0.075, rz + 0.015, 0.013],
        [s * 0.145, ry - 0.19, rz + 0.045, 0.009]
      ], 10);
    }
    mass(body, 'dark', 0.085, s * 0.13, 0.26, 0.13, 0.42, 1.05, 1.0, 0.07, 615 + s, 0.15, 0, s * 0.3); // 肩甲板
    spk(body, 'bone', s > 0 ? 0.16 : 0.12, 0.022, -0.55, s * 0.15, 0.30, 0.08, -0.55, 0, s * 0.6);     // 肩棘
    spk(body, 'bone', 0.11, 0.019, -0.55, s * 0.135, 0.14, -0.24, -0.6, 0, s * 0.55);                    // 腰棘
  });
  // 脊椎の瘤列＋背棘（不揃い・非対称）
  for (var i = 0; i < 6; i++) {
    var vz = 0.24 - i * 0.105, vy = 0.335 - Math.abs(i - 1.6) * 0.032;
    mass(body, 'bone', 0.037 - i * 0.002, (i % 2 ? 0.012 : -0.01), vy, vz,
         0.85, 0.95, 1.05, 0.08, 621 + i);
    spk(body, 'bone', 0.17 - Math.abs(i - 1.5) * 0.028, 0.021, -0.6,
         (i % 2 ? 0.014 : -0.012), vy + 0.02, vz - 0.015, -0.52, 0, (i % 2 ? -0.14 : 0.12));
  }
  [[-0.13, 0.10, 0.16, 0.034], [0.15, 0.02, -0.02, 0.04], [-0.10, 0.28, -0.20, 0.03]].forEach(function (w, k) {
    mass(body, k % 2 ? 'accent' : 'dark', w[3], w[0], w[1], w[2], 1.0, 0.9, 0.9, 0.1, 628 + k);
  });
  ctx.parts.body = body;

  /* ---- 異常に細長い腕：肘が逆向き、地面に付く大きな手 ---- */
  [-1, 1].forEach(function (s) {
    var longer = s < 0;  // armLの方が長い（不釣り合い）
    var arm = node(root, s * 0.185, 0.70, 0.13, 0, 0, s * 0.05);
    mass(arm, 'main', 0.068, s * 0.01, 0.01, 0, 1.0, 1.15, 1.0, 0.07, 631 + s);      // 肩
    var elbow = [s * (longer ? 0.21 : 0.185), -0.16, -0.015];
    limb(arm, 'main', [
      [0, 0, 0, 0.04],
      [elbow[0] * 0.55, elbow[1] * 0.5 + 0.03, elbow[2] * 0.5, 0.032],
      [elbow[0], elbow[1], elbow[2], 0.027]
    ], 14);
    mass(arm, 'main', 0.045, elbow[0] * 0.45, elbow[1] * 0.42, 0.01, 1.25, 0.85, 0.95, 0.07, 633 + s, 0, 0, s * 0.65);
    mass(arm, 'dark', 0.04, elbow[0], elbow[1], elbow[2], 1.0, 0.95, 1.0, 0.09, 635 + s); // 肘の瘤
    spk(arm, 'bone', longer ? 0.17 : 0.13, 0.018, 0.4, elbow[0] + s * 0.02, elbow[1] + 0.02, elbow[2] - 0.02,
         -0.3, 0, s * -1.0);                                                          // 肘の長棘
    var fore = joint(ctx, arm, 'limb', elbow[0], elbow[1], elbow[2], 0, 0, 0, s);
    var wrist = [s * -0.055, longer ? -0.40 : -0.355, 0.14];
    limb(fore, 'main', [
      [0, 0, 0, 0.029],
      [wrist[0] * 0.4 + s * 0.03, wrist[1] * 0.48, wrist[2] * 0.42, 0.024],
      [wrist[0] * 0.8, wrist[1] * 0.82, wrist[2] * 0.8, 0.02],
      [wrist[0], wrist[1], wrist[2], 0.018]
    ], 13);
    mass(fore, 'dark', 0.032, wrist[0] * 0.42 + s * 0.03, wrist[1] * 0.48, wrist[2] * 0.42,
         0.95, 1.1, 0.95, 0.09, 637 + s);                                             // 中関節の瘤
    spk(fore, 'bone', 0.09, 0.014, 0.5, wrist[0] * 0.42 + s * 0.055, wrist[1] * 0.48, wrist[2] * 0.42 - 0.02,
         Math.PI / 2 + 0.65, 0, s * -0.5);
    limb(fore, 'accent', [  // 浮き出た腱
      [s * 0.02, -0.03, 0.025, 0.008],
      [wrist[0] * 0.5 + s * 0.045, wrist[1] * 0.5, wrist[2] * 0.5 + 0.02, 0.0065],
      [wrist[0] + s * 0.015, wrist[1] + 0.03, wrist[2] + 0.015, 0.005]
    ], 10);
    // 大きな手＋長い指と鉤爪
    var hand = node(fore, wrist[0], wrist[1], wrist[2], 0.25, s * 0.18, 0);
    mass(hand, 'dark', 0.058, 0, -0.015, 0.035, 1.12, 0.55, 1.45, 0.06, 639 + s);
    dig(hand, 0, -0.035, 0.085, 4, longer ? 0.135 : 0.115, 0.0155, 0.62, 0.018, 0.10);
    spk(hand, 'bone', 0.11, 0.016, 0.6, -s * 0.065, -0.025, 0.05, Math.PI / 2 + 0.5, s * 0.85, 0); // 親指の鉤爪
    ctx.parts[s < 0 ? 'armL' : 'armR'] = arm;
  });

  /* ---- 長い首と縦に伸びた異様な頭 ---- */
  var neck = node(root, 0, 0.74, 0.17, 0.30, 0, 0);
  limb(neck, 'main', [
    [0, -0.05, -0.02, 0.052], [0, 0.06, 0.01, 0.043], [0, 0.16, 0.045, 0.037], [0, 0.24, 0.085, 0.033]
  ], 14);
  for (var i = 0; i < 4; i++) {  // 喉の節輪と頸椎の瘤
    add(neck, torusGeo(0.045 - i * 0.004, 0.0075, Math.PI * 2), 'accent',
        0, 0.0 + i * 0.07, 0.002 + i * 0.026, Math.PI / 2 - 0.42, 0, 0);
    mass(neck, 'bone', 0.026, (i % 2 ? 0.008 : -0.008), 0.02 + i * 0.07, -0.038 - i * 0.004,
         0.85, 0.95, 0.95, 0.08, 641 + i);
  }
  ctx.parts.neck = neck;
  var head = node(neck, 0, 0.28, 0.11, 0.34, 0, 0.055);                               // 頭を傾げる
  mass(head, 'main', 0.125, 0, 0.02, -0.015, 0.76, 1.58, 0.94, 0.055, 651);           // 縦に長い頭蓋
  mass(head, 'dark', 0.095, 0, 0.16, -0.055, 0.82, 1.15, 0.95, 0.07, 652, -0.25, 0, 0); // 後頭の膨らみ
  mass(head, 'main', 0.075, 0, -0.13, 0.045, 0.85, 1.25, 0.95, 0.05, 653);            // 細い顎先
  mass(head, 'dark', 0.07, 0, 0.115, 0.055, 1.22, 0.42, 0.8, 0.07, 654, 0.3, 0, 0);    // 眉の棚
  [-1, 1].forEach(function (s) {
    // 深く窪んだ眼窩＋小さい目（左右で高さがずれる）
    add(head, ellGeo(0.04, 12, 9, 0.05, 5), 'pupil', s * 0.052, 0.055 + (s > 0 ? 0.018 : 0), 0.075,
        0, 0, s * 0.2, 0.95, 1.3, 0.55);
    eye(head, s * 0.052, 0.05 + (s > 0 ? 0.018 : 0), 0.098, 0.017, null);
    mass(head, 'dark', 0.042, s * 0.075, -0.045, 0.03, 0.7, 1.25, 0.95, 0.07, 655 + s); // 頬骨
    spk(head, 'bone', s > 0 ? 0.13 : 0.10, 0.017, -0.55, s * 0.07, 0.17, -0.05, -0.7, 0, s * 0.55); // 側頭の角
    earFin(ctx, head, s, s * 0.085, 0.10, -0.045, 0.052, 1.05, 'dark', 'accent');     // 破れた耳鰭
    for (var k = 0; k < 2; k++) {  // 顎の側棘
      spk(head, 'dark', 0.085 - k * 0.02, 0.015, -0.55,
           s * 0.065, -0.09 - k * 0.07, -0.01, -0.55, 0, s * 0.7);
    }
  });
  eye(head, 0.012, 0.145, 0.085, 0.011, null);                                         // 額の第三の目
  // 鼻の縦の裂け目
  mass(head, 'pupil', 0.026, 0, -0.015, 0.10, 0.45, 1.7, 0.5, 0.02, 657);
  /* 縦に裂ける口：暗い裂け目＋両側から内向きの歯列 */
  mass(head, 'pupil', 0.045, 0, -0.145, 0.085, 0.55, 1.55, 0.6, 0.02, 658);
  [-1, 1].forEach(function (s) {
    for (var k = 0; k < 5; k++) {
      spk(head, 'bone', 0.045 - Math.abs(k - 2) * 0.006, 0.0085, 0.3,
           s * 0.030, -0.085 - k * 0.032, 0.105, Math.PI / 2 + 0.25, 0, s * 1.25);
    }
    spk(head, 'bone', 0.085, 0.014, 0.4, s * 0.034, -0.075, 0.10, Math.PI + 0.15, 0, s * 0.18); // 上部の大牙
  });
  var jaw = joint(ctx, head, 'jaw', 0, -0.17, 0.0, 0.16, 0, 0, 0);                    // 細長い下顎
  limb(jaw, 'dark', [[0, 0.01, 0.01, 0.042], [0, -0.045, 0.055, 0.032], [0, -0.075, 0.085, 0.02]], 12);
  toothRow(jaw, 0, -0.045, 0.085, 0.02, 5, 0.034, false, 0.02);
  [-1, 1].forEach(function (s) {
    spk(jaw, 'bone', 0.07, 0.013, -0.35, s * 0.028, -0.05, 0.075, -0.15, 0, s * 0.12);
  });
  spk(jaw, 'bone', 0.075, 0.014, 0.45, 0, -0.085, 0.075, Math.PI + 0.35, 0, 0);       // 顎先の棘
  // 頭頂の棘（不揃い）
  [[0, 0.235, -0.03, 0.13], [-0.035, 0.215, -0.05, 0.09], [0.04, 0.22, -0.045, 0.16]].forEach(function (sp, k) {
    spk(head, 'bone', sp[3], 0.016, -0.6, sp[0], sp[1], sp[2], -0.5, 0, (k - 1) * 0.3);
  });
  ctx.parts.head = head;

  /* ---- 骨ばった細い尾：地面を這って巻く ---- */
  ctx.parts.tail = segmentedTail(ctx, root, 0, 0.50, -0.34,
    [[0, 0, 0], [0.02, -0.14, -0.12], [0.07, -0.24, -0.09], [0.13, -0.31, -0.03], [0.16, -0.26, 0.03]],
    [0.045, 0.037, 0.03, 0.023, 0.017], 'dark', 'bone');
}

  var BUILDERS = {
    savrip: buildSavrip,
    monnok: buildMonnok,
    ghhhk: buildGhhhk,
    houjix: buildHoujix,
    kintan: buildKintan,
    ngok: buildNgok,
    klor: buildKlor,
    grimtaash: buildGrimtaash
  };

  /* ------------------------------------------------ public: create */
  function createCreature(id, colorHex) {
    if (typeof THREE === 'undefined') {
      throw new Error('DejarikModels: THREE is not loaded');
    }
    var builder = BUILDERS[id];
    if (!builder) {
      if (global.console) console.warn('DejarikModels: unknown id "' + id + '", using savrip');
      builder = buildSavrip;
    }
    var mats = makeMaterials(colorHex == null ? 0x33ccff : colorHex);
    var ctx = { parts: {}, joints: [] };

    var root = new THREE.Group();
    var rig = new THREE.Group();
    root.add(rig);
    builder(ctx, rig);
    var triCount = finalize(rig, mats);

    // normalize: target height per species, feet exactly on y=0
    var TARGET_H = { savrip: 1.32, monnok: 1.18, ghhhk: 1.38, houjix: 1.05,
                     kintan: 1.40, ngok: 1.18, klor: 1.15, grimtaash: 1.25 };
    var bbox = new THREE.Box3().setFromObject(rig);
    var rawH = Math.max(0.001, bbox.max.y - bbox.min.y);
    var rigScale = (TARGET_H[id] || 1.2) / rawH;
    rig.scale.setScalar(rigScale);
    rig.position.y = -bbox.min.y * rigScale;

    function remember(nd) {
      nd.userData.basePos = nd.position.clone();
      nd.userData.baseRot = nd.rotation.clone();
      nd.userData.baseScale = nd.scale.clone();
    }
    Object.keys(ctx.parts).forEach(function (key) { remember(ctx.parts[key]); });
    ctx.joints.forEach(function (j) { remember(j.node); });

    root.userData = {
      creatureId: id,
      parts: ctx.parts,
      joints: ctx.joints,
      materials: Object.keys(mats).map(function (k) { return mats[k]; }),
      rig: rig,
      triCount: triCount,
      _rigBaseY: rig.position.y,
      _rigScale: rigScale,
      _proneAmt: 0,
      _moveAmt: 0,
      _phase: Math.random() * Math.PI * 2
    };
    return root;
  }

  /* ------------------------------------------------ public: animate */
  function resetNode(nd) {
    if (!nd || !nd.userData.basePos) return;
    nd.position.copy(nd.userData.basePos);
    nd.rotation.copy(nd.userData.baseRot);
    nd.scale.copy(nd.userData.baseScale);
  }
  // smooth pulse train (0 most of the time, brief smooth bumps)
  function pulse(t, period, width, phase) {
    var f = ((t / period + phase) % 1 + 1) % 1;
    if (f > width) return 0;
    var k = f / width;
    return Math.sin(k * Math.PI);
  }

  function animateCreature(groupObj, time, opts) {
    if (!groupObj || !groupObj.userData || !groupObj.userData.parts) return;
    opts = opts || {};
    var t = (typeof time === 'number' && isFinite(time)) ? time : 0;
    var ud = groupObj.userData;
    var parts = ud.parts;
    var ph = ud._phase || 0;

    // hologram shader clock
    (ud.materials || []).forEach(function (m) {
      if (m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = t;
    });

    var proneTarget = opts.prone ? 1 : 0;
    var moveTarget = opts.moving ? 1 : 0;
    ud._proneAmt += (proneTarget - ud._proneAmt) * 0.16;
    if (Math.abs(proneTarget - ud._proneAmt) < 0.01) ud._proneAmt = proneTarget;
    ud._moveAmt += (moveTarget - ud._moveAmt) * 0.14;
    if (Math.abs(moveTarget - ud._moveAmt) < 0.01) ud._moveAmt = moveTarget;
    var prone = ud._proneAmt;
    var moving = ud._moveAmt;
    var alive = 1 - prone * 0.78;

    Object.keys(parts).forEach(function (k) { resetNode(parts[k]); });
    (ud.joints || []).forEach(function (j) { resetNode(j.node); });

    // breathing: chest swell + gentle bob (two sine layers for organic feel)
    var breath = (Math.sin(t * 2.0 + ph) * 0.7 +
                  Math.sin(t * 3.7 + ph * 1.3) * 0.3) * 0.024 * alive;
    if (parts.body) {
      parts.body.scale.x *= 1 + breath;
      parts.body.scale.z *= 1 + breath * 0.8;
      parts.body.scale.y *= 1 + breath * 0.55;
      parts.body.position.y += Math.sin(t * 2.0 + ph) * 0.009 * alive
        + Math.abs(Math.sin(t * 6.4 + ph)) * 0.032 * moving;
      parts.body.rotation.z += Math.sin(t * 1.1 + ph) * 0.012 * alive
        + Math.sin(t * 6.4 + ph) * 0.03 * moving;
    }
    // head: slow look-around, occasional alert lift; prone: drops and tilts
    if (parts.head) {
      parts.head.rotation.y += (Math.sin(t * 0.83 + ph) * 0.13 +
                                Math.sin(t * 0.31 + ph * 2.0) * 0.08) * alive;
      parts.head.rotation.x += Math.sin(t * 1.55 + ph) * 0.045 * alive
        - pulse(t, 7.3, 0.16, ph) * 0.10 * alive
        + Math.sin(t * 6.4 + ph + 0.6) * 0.035 * moving
        + prone * 0.55;
      parts.head.rotation.z += Math.sin(t * 0.67 + ph) * 0.03 * alive + prone * 0.35;
      parts.head.position.y -= prone * 0.10;
    }
    if (parts.neck) {
      parts.neck.rotation.x += Math.sin(t * 1.25 + ph + 0.4) * 0.04 * alive
        + Math.sin(t * 6.4 + ph) * 0.025 * moving + prone * 0.45;
      parts.neck.rotation.y += Math.sin(t * 0.74 + ph + 0.3) * 0.055 * alive;
    }
    // tail root wag
    if (parts.tail) {
      var wagSpeed = 2.2 + moving * 3.4;
      parts.tail.rotation.y += Math.sin(t * wagSpeed + ph) * (0.13 + moving * 0.12) * alive;
      parts.tail.rotation.x += Math.sin(t * wagSpeed * 0.5 + ph) * 0.045 * alive
        + prone * 0.3;
    }
    // arms: idle sway / walk swing / prone tuck
    ['armL', 'armR'].forEach(function (key, i) {
      var arm = parts[key];
      if (!arm) return;
      var side = i === 0 ? 1 : -1;
      arm.rotation.x += Math.sin(t * 1.5 + ph + i * Math.PI) * 0.055 * alive
        + Math.sin(t * 6.4 + ph + i * Math.PI) * 0.42 * moving
        - prone * 0.5;
      arm.rotation.z += side * (Math.sin(t * 1.2 + ph + i) * 0.03 * alive + prone * 0.35);
    });
    // legs: trot gait (diagonal pairs), prone fold
    ['legL', 'legR', 'legBL', 'legBR'].forEach(function (key, i) {
      var leg = parts[key];
      if (!leg) return;
      var diag = (i === 0 || i === 3) ? 0 : Math.PI;
      leg.rotation.x += Math.sin(t * 6.4 + ph + diag) * 0.48 * moving
        + Math.sin(t * 1.05 + ph + i * 1.7) * 0.014 * alive
        + prone * (key.indexOf('B') >= 0 ? -0.7 : 0.7);
    });

    /* ---- secondary motion: joints lag behind the body ---- */
    (ud.joints || []).forEach(function (j) {
      var nd = j.node, jp = j.phase || 0;
      switch (j.type) {
        case 'jaw': {
          // idle chomp every few seconds + faster when moving
          var chomp = pulse(t, 5.1, 0.14, ph * 0.13) * 0.16
                    + pulse(t, 0.9, 0.5, ph) * 0.05 * moving;
          nd.rotation.x += (0.02 + chomp) * alive + prone * 0.22;
          break;
        }
        case 'ear': {
          var twitch = pulse(t, 4.3, 0.07, ph * 0.21 + jp * 0.37) * 0.35;
          nd.rotation.z += (Math.sin(t * 1.9 + ph + jp) * 0.05 + twitch) * alive
            + Math.sin(t * 6.4 + ph + jp) * 0.06 * moving;
          nd.rotation.x += Math.sin(t * 1.4 + ph + jp * 2.0) * 0.04 * alive;
          break;
        }
        case 'tailseg': {
          // travelling wave down the tail, phase-lagged per segment
          var w = 2.2 + moving * 3.4;
          nd.rotation.y += Math.sin(t * w + ph - jp * 0.85) * (0.10 + moving * 0.08) * alive;
          nd.rotation.x += Math.sin(t * w * 0.62 + ph - jp * 0.7) * 0.05 * alive;
          break;
        }
        case 'antenna': {
          nd.rotation.x += Math.sin(t * 1.7 + ph + jp) * 0.09 * alive
            + Math.sin(t * 6.4 + ph - 0.8) * 0.05 * moving;
          nd.rotation.z += Math.cos(t * 1.35 + ph + jp) * 0.07 * alive;
          break;
        }
        case 'eyestalk': {
          nd.rotation.x += Math.sin(t * 1.15 + ph + jp * 1.9) * 0.10 * alive
            + Math.sin(t * 6.4 + ph) * 0.04 * moving;
          nd.rotation.z += Math.cos(t * 0.95 + ph + jp) * 0.09 * alive;
          break;
        }
        case 'fin': {
          nd.rotation.y += Math.sin(t * 2.6 + ph + jp) * 0.14 * alive;
          nd.rotation.x += Math.sin(t * 3.4 + ph + jp * 2.0) * 0.06 * alive;
          break;
        }
        case 'slugseg': {
          // peristaltic ripple travelling along the slug body
          var rip = Math.sin(t * (2.0 + moving * 3.2) - jp * 0.9 + ph);
          nd.scale.x *= 1 + rip * 0.045 * alive;
          nd.scale.y *= 1 - rip * 0.035 * alive;
          nd.position.y += Math.max(0, rip) * 0.012 * (0.4 + moving);
          break;
        }
        case 'limb': {
          // forearm lag behind the upper arm swing
          nd.rotation.x += Math.sin(t * 1.5 + ph + jp - 0.7) * 0.05 * alive
            + Math.sin(t * 6.4 + ph + jp - 0.9) * 0.22 * moving;
          break;
        }
      }
    });

    // battle pose hook (app adds special-move rotations on top)
    if (opts.pose) {
      try { opts.pose(parts, ud); } catch (e) { /* pose must never break rendering */ }
    }
    // whole-rig prone crouch
    if (ud.rig) {
      var rs = ud._rigScale || 1;
      ud.rig.position.y = (ud._rigBaseY || 0) - 0.16 * prone;
      ud.rig.scale.set(rs, rs * (1 - 0.18 * prone), rs);
      ud.rig.rotation.x = prone * 0.10;
    }
  }

  /* ------------------------------------------------ public: style */
  function setCreatureOpacity(groupObj, opacity) {
    if (!groupObj || !groupObj.userData) return;
    var o = Math.max(0, Math.min(1, Number(opacity)));
    if (!isFinite(o)) o = 0.9;
    (groupObj.userData.materials || []).forEach(function (m) {
      if (m.uniforms && m.uniforms.uOpacity) {
        m.uniforms.uOpacity.value =
          Math.max(0, Math.min(1, (o / 0.9) * (m.userData.alphaFactor || 0.92)));
      }
    });
    groupObj.visible = o > 0.01;
  }

  function setCreatureColor(groupObj, colorHex) {
    if (!groupObj || !groupObj.userData) return;
    var cols = roleColors(new THREE.Color(colorHex));
    (groupObj.userData.materials || []).forEach(function (m) {
      var c = cols[m.userData.role];
      if (!c || !m.uniforms) return;
      m.uniforms.uColor.value.copy(c.color);
      m.uniforms.uDeep.value.copy(c.deep);
      m.uniforms.uAccent.value.copy(c.accent);
    });
  }

  global.DejarikModelsClassic = {
    CREATURE_IDS: CREATURE_IDS.slice(),
    createCreature: createCreature,
    animateCreature: animateCreature,
    setCreatureOpacity: setCreatureOpacity,
    setCreatureColor: setCreatureColor,
    setQuality: setQuality
  };
})(typeof window !== 'undefined' ? window : this);
