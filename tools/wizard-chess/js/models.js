(function (global) {
  'use strict';

  var geoCache = {};
  function cached(key, make) {
    if (!geoCache[key]) geoCache[key] = make();
    return geoCache[key];
  }
  function boxGeo(w, h, d) {
    return cached('b' + w + '_' + h + '_' + d, function () {
      return new THREE.BoxGeometry(w, h, d);
    });
  }
  function cylGeo(rt, rb, h, seg, open, thetaStart, thetaLength) {
    seg = seg || 18;
    return cached('c' + [rt, rb, h, seg, open ? 1 : 0, thetaStart || 0, thetaLength || 0].join('_'),
      function () {
        return new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!open, thetaStart, thetaLength);
      });
  }
  function coneGeo(r, h, seg) {
    seg = seg || 18;
    return cached('k' + r + '_' + h + '_' + seg, function () {
      return new THREE.ConeGeometry(r, h, seg);
    });
  }
  function sphGeo(r, w, h) {
    w = w || 18; h = h || 14;
    return cached('s' + r + '_' + w + '_' + h, function () {
      return new THREE.SphereGeometry(r, w, h);
    });
  }
  function torusGeo(r, tube, arc) {
    arc = arc || Math.PI * 2;
    return cached('t' + r + '_' + tube + '_' + arc.toFixed(3), function () {
      return new THREE.TorusGeometry(r, tube, 8, 36, arc);
    });
  }
  function rockGeo(r) {
    return cached('r' + r, function () {
      return new THREE.DodecahedronGeometry(r, 0);
    });
  }
  function latheGeo(points, seg) {
    seg = seg || 28;
    var key = 'l' + seg + '_' + points.map(function (p) { return p[0] + ',' + p[1]; }).join(';');
    return cached(key, function () {
      var pts = points.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
      return new THREE.LatheGeometry(pts, seg);
    });
  }
  function tubeGeo(points, radius, seg) {
    var key = 'u' + radius + '_' + points.map(function (p) { return p.join(','); }).join(';');
    return cached(key, function () {
      var pts = points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
      var curve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(curve, seg || 24, radius, 8, false);
    });
  }

  function add(parent, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) {
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    mesh.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function node(parent, x, y, z, rx, ry, rz) {
    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    g.rotation.set(rx || 0, ry || 0, rz || 0);
    parent.add(g);
    return g;
  }
  function limb(parent, mat, x, y, z, len, r, rx, ry, rz) {
    var g = node(parent, x, y, z, rx, ry, rz);
    add(g, cylGeo(r * 0.78, r, len, 12), mat, 0, -len / 2, 0);
    add(g, sphGeo(r * 1.02, 12, 10), mat, 0, 0, 0, 0, 0, 0, 1, 0.9, 1);
    add(g, sphGeo(r * 0.82, 10, 8), mat, 0, -len, 0);
    return g;
  }

  function pieceMaterials(side) {
    var lightSide = side !== 'b';
    function std(color, roughness, metalness) {
      return new THREE.MeshStandardMaterial({
        color: color,
        roughness: roughness == null ? 0.92 : roughness,
        metalness: metalness || 0.02,
        side: THREE.DoubleSide
      });
    }
    var mats = lightSide ? {
      main: std(0xb9bdc1), light: std(0xd2d5d8), mid: std(0xa2a7ac),
      dark: std(0x7b8187), deep: std(0x4e545b), shadow: std(0x33383e, 0.98),
      accent: std(0xc9a44e, 0.38, 0.82)
    } : {
      main: std(0x7e848b), light: std(0x9aa0a6), mid: std(0x6a7077),
      dark: std(0x4c5259), deep: std(0x31363d), shadow: std(0x1f2329, 0.98),
      accent: std(0xd6dbe0, 0.32, 0.86)
    };
    mats.cloth = mats.mid;
    mats.clothLight = mats.light;
    mats.stone = mats.mid;
    mats.stoneDark = mats.dark;
    mats.gem = mats.deep;
    return mats;
  }

  function octBase(parent, mats, radius, pillars) {
    var profile = [
      [0.001, 0], [radius, 0], [radius, 0.035], [radius * 0.9, 0.055],
      [radius * 0.9, 0.085], [radius * 0.78, 0.105], [radius * 0.78, 0.135],
      [radius * 0.66, 0.15], [0.001, 0.15]
    ];
    add(parent, latheGeo(profile, 8), mats.main, 0, 0, 0, 0, Math.PI / 8, 0);
    add(parent, cylGeo(radius * 0.915, radius * 0.915, 0.012, 8), mats.accent,
      0, 0.07, 0, 0, Math.PI / 8, 0);
    add(parent, cylGeo(radius * 0.795, radius * 0.795, 0.01, 8), mats.dark,
      0, 0.12, 0, 0, Math.PI / 8, 0);
    if (pillars) {
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2 + Math.PI / 8;
        var x = Math.sin(a) * radius * 0.84, z = Math.cos(a) * radius * 0.84;
        add(parent, cylGeo(0.018, 0.022, 0.075, 8), mats.light, x, 0.075, z);
        add(parent, boxGeo(0.045, 0.014, 0.045), mats.dark, x, 0.115, z, 0, a, 0);
        add(parent, boxGeo(0.045, 0.014, 0.045), mats.dark, x, 0.037, z, 0, a, 0);
      }
    }
    return 0.15;
  }

  function curvedShield(parent, mats, x, y, z, w, h, rx, ry, rz) {
    var g = node(parent, x, y, z, rx, ry, rz);
    var r = w * 0.95;
    var arc = w / r;
    add(g, cylGeo(r, r * 0.96, h, 20, true, Math.PI / 2 - arc / 2, arc),
      mats.main, 0, 0, -r + 0.035);
    add(g, cylGeo(r * 0.99, r * 0.95, h * 0.92, 20, true, Math.PI / 2 - arc / 2, arc),
      mats.mid, 0, 0, -r + 0.028, 0, 0, 0, 0.92, 1, 1);
    add(g, boxGeo(w * 0.96, 0.022, 0.025), mats.dark, 0, h * 0.5, 0.02);
    add(g, boxGeo(0.022, h * 0.94, 0.025), mats.dark, -w * 0.48, 0, -0.018, 0, 0.42, 0);
    add(g, boxGeo(0.022, h * 0.94, 0.025), mats.dark, w * 0.48, 0, -0.018, 0, -0.42, 0);
    add(g, coneGeo(w * 0.42, h * 0.2, 4), mats.main, 0, -h * 0.57, -0.01,
      Math.PI, Math.PI / 4, 0, 1, 1, 0.16);
    add(g, boxGeo(0.035, h * 0.68, 0.018), mats.dark, 0, h * 0.02, 0.045);
    add(g, boxGeo(w * 0.58, 0.035, 0.018), mats.dark, 0, h * 0.18, 0.04);
    add(g, sphGeo(0.032, 12, 10), mats.light, 0, h * 0.18, 0.055, 0, 0, 0, 1, 1, 0.55);
    return g;
  }

  function sword(parent, mats, len, bladeW) {
    var g = new THREE.Group();
    parent.add(g);
    add(g, tubeGeo([[0, -0.075, 0], [0.004, -0.02, 0], [0, 0.035, 0]], 0.016, 8), mats.deep);
    add(g, sphGeo(0.026, 12, 10), mats.dark, 0, -0.085, 0, 0, 0, 0, 1, 0.82, 1);
    add(g, boxGeo(0.15, 0.02, 0.035), mats.dark, 0, 0.045, 0);
    add(g, sphGeo(0.018, 10, 8), mats.light, -0.078, 0.045, 0);
    add(g, sphGeo(0.018, 10, 8), mats.light, 0.078, 0.045, 0);
    var bw = bladeW || 0.038;
    add(g, cylGeo(bw * 0.18, bw * 0.55, len, 4), mats.light,
      0, 0.055 + len / 2, 0, 0, Math.PI / 4, 0, 1, 1, 0.3);
    add(g, coneGeo(bw * 0.2, 0.075, 4), mats.light,
      0, 0.09 + len, 0, 0, Math.PI / 4, 0, 1, 1, 0.3);
    add(g, boxGeo(0.007, len * 0.9, 0.005), mats.dark, 0, 0.055 + len / 2, 0.012);
    return g;
  }

  function headMesh(parent, mats, y, bow) {
    var head = node(parent, 0, y, 0, bow || 0, 0, 0);
    add(head, cylGeo(0.032, 0.04, 0.07, 12), mats.mid, 0, -0.045, 0);
    add(head, sphGeo(0.062, 18, 14), mats.light, 0, 0.025, 0, 0, 0, 0, 0.86, 1.18, 0.92);
    add(head, sphGeo(0.045, 14, 10), mats.main, 0, -0.035, 0.018, 0, 0, 0, 0.82, 0.95, 0.8);
    add(head, boxGeo(0.07, 0.012, 0.01), mats.shadow, 0, 0.038, 0.055);
    add(head, boxGeo(0.012, 0.045, 0.014), mats.mid, 0, 0.005, 0.06);
    add(head, boxGeo(0.032, 0.008, 0.008), mats.dark, 0, -0.045, 0.052);
    return head;
  }

  function kettleHelm(parent, mats, y) {
    var g = node(parent, 0, y, 0);
    add(g, latheGeo([[0.001, 0.105], [0.045, 0.095], [0.072, 0.055], [0.08, 0.015],
      [0.082, -0.005]], 24), mats.main, 0, 0, 0, 0, 0, 0, 0.94, 1, 1.02);
    add(g, cylGeo(0.115, 0.125, 0.016, 24), mats.dark, 0, -0.012, 0, 0.05, 0, 0, 1, 1, 1.04);
    add(g, torusGeo(0.082, 0.009), mats.dark, 0, 0.012, 0, Math.PI / 2, 0, 0, 0.94, 1.02, 1);
    add(g, boxGeo(0.014, 0.085, 0.01), mats.dark, 0, 0.045, 0.078, -0.12, 0, 0);
    add(g, sphGeo(0.014, 10, 8), mats.light, 0, 0.112, 0);
    return g;
  }

  function greatHelm(parent, mats, y, crowned) {
    var g = node(parent, 0, y, 0);
    add(g, latheGeo([[0.001, 0.115], [0.052, 0.108], [0.074, 0.07], [0.078, 0.0],
      [0.082, -0.075], [0.088, -0.1]], 24), mats.main, 0, 0, 0, 0, 0, 0, 0.92, 1, 0.98);
    add(g, boxGeo(0.105, 0.016, 0.014), mats.shadow, 0, 0.035, 0.072);
    add(g, boxGeo(0.016, 0.11, 0.014), mats.dark, 0, -0.01, 0.078);
    [-0.032, 0.032].forEach(function (x) {
      add(g, sphGeo(0.007, 8, 6), mats.shadow, x, -0.055, 0.076);
      add(g, sphGeo(0.007, 8, 6), mats.shadow, x, -0.08, 0.078);
    });
    add(g, torusGeo(0.082, 0.009), mats.dark, 0, -0.095, 0, Math.PI / 2, 0, 0, 0.92, 0.98, 1);
    if (crowned) {
      add(g, cylGeo(0.088, 0.092, 0.035, 24), mats.dark, 0, 0.105, 0, 0, 0, 0, 0.94, 1, 1);
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2;
        add(g, coneGeo(0.016, 0.065, 6), mats.light,
          Math.sin(a) * 0.078, 0.15, Math.cos(a) * 0.078);
      }
    }
    return g;
  }

  function arm(parent, mats, side, x, y, z, upperLen, foreLen, sleeved) {
    var shoulder = node(parent, x, y, z);
    add(shoulder, sphGeo(0.052, 14, 10), mats.light, 0, 0.005, 0, 0, 0, side * 0.25, 1.15, 0.72, 1);
    add(shoulder, sphGeo(0.045, 12, 10), mats.dark, side * 0.012, -0.028, 0, 0, 0, side * 0.3, 1.1, 0.62, 1);
    limb(shoulder, sleeved ? mats.mid : mats.main, 0, -0.015, 0, upperLen, sleeved ? 0.04 : 0.03);
    if (sleeved) {
      add(shoulder, coneGeo(0.055, upperLen * 0.95, 14), mats.mid,
        0, -upperLen * 0.48, -0.008, Math.PI, 0, 0, 1, 1, 0.78);
    }
    var elbow = node(shoulder, 0, -upperLen - 0.015, 0);
    limb(elbow, mats.main, 0, 0, 0, foreLen, 0.026);
    add(elbow, cylGeo(0.034, 0.04, 0.045, 12), mats.dark, 0, -foreLen + 0.025, 0);
    add(elbow, sphGeo(0.032, 12, 10), mats.light, 0, -foreLen - 0.018, 0.004, 0, 0, 0, 0.82, 1.25, 0.9);
    shoulder.userData.elbow = elbow;
    shoulder.userData.side = side;
    return shoulder;
  }

  function robeBody(parent, mats, baseY, height, hemR) {
    var g = node(parent, 0, baseY, 0);
    var profile = [
      [0.001, 0], [hemR, 0], [hemR * 0.96, height * 0.08],
      [hemR * 0.72, height * 0.38], [hemR * 0.58, height * 0.62],
      [hemR * 0.62, height * 0.82], [hemR * 0.5, height * 0.96],
      [0.055, height], [0.001, height]
    ];
    add(g, latheGeo(profile, 30), mats.main, 0, 0, 0, 0, 0, 0, 1, 1, 0.84);
    add(g, torusGeo(hemR * 0.97, 0.012), mats.dark, 0, 0.018, 0, Math.PI / 2, 0, 0, 1, 0.84, 1);
    for (var i = 0; i < 11; i++) {
      var a = (i / 10 - 0.5) * Math.PI * 1.55;
      var topR = hemR * 0.57, botR = hemR * 0.94;
      add(g, tubeGeo([
        [Math.sin(a) * topR, height * 0.78, Math.cos(a) * topR * 0.84],
        [Math.sin(a) * hemR * 0.72, height * 0.42, Math.cos(a) * hemR * 0.72 * 0.84],
        [Math.sin(a) * botR, height * 0.05, Math.cos(a) * botR * 0.84]
      ], 0.009, 10), i % 2 ? mats.dark : mats.light);
    }
    add(g, torusGeo(hemR * 0.6, 0.014), mats.dark, 0, height * 0.64, 0, Math.PI / 2, 0, 0, 1, 0.84, 1);
    add(g, boxGeo(0.045, 0.04, 0.016), mats.light, 0, height * 0.64, hemR * 0.52);
    return g;
  }

  function armorTorso(parent, mats, y, h, w) {
    var g = node(parent, 0, y, 0);
    var profile = [
      [0.001, 0], [w * 0.72, 0], [w * 0.78, h * 0.18], [w * 0.68, h * 0.45],
      [w * 0.82, h * 0.78], [w * 0.72, h * 0.96], [0.05, h], [0.001, h]
    ];
    add(g, latheGeo(profile, 26), mats.main, 0, 0, 0, 0, 0, 0, 1, 1, 0.74);
    add(g, tubeGeo([[0, h * 0.12, w * 0.58], [0, h * 0.52, w * 0.64], [0, h * 0.88, w * 0.56]],
      0.01, 10), mats.light);
    [-1, 1].forEach(function (s) {
      add(g, tubeGeo([
        [s * w * 0.18, h * 0.86, w * 0.55], [s * w * 0.52, h * 0.62, w * 0.5],
        [s * w * 0.42, h * 0.3, w * 0.54]
      ], 0.008, 10), mats.dark);
    });
    add(g, torusGeo(w * 0.74, 0.016), mats.dark, 0, h * 0.16, 0, Math.PI / 2, 0, 0, 1, 0.74, 1);
    add(g, boxGeo(0.055, 0.045, 0.018), mats.light, 0, h * 0.16, w * 0.57);
    add(g, torusGeo(w * 0.55, 0.012), mats.dark, 0, h * 0.94, 0.01, Math.PI / 2.2, 0, 0, 1, 0.8, 1);
    return g;
  }

  function skirtTassets(parent, mats, y, r) {
    for (var i = 0; i < 7; i++) {
      var a = (i / 6 - 0.5) * Math.PI * 1.25;
      add(parent, boxGeo(0.075, 0.13, 0.016), i % 2 ? mats.mid : mats.main,
        Math.sin(a) * r, y, Math.cos(a) * r * 0.82, 0.18, a, 0);
    }
    add(parent, cylGeo(r * 1.02, r * 1.12, 0.035, 20), mats.dark, 0, y + 0.075, 0, 0, 0, 0, 1, 1, 0.82);
  }

  function leg(parent, mats, x, y, z, thighLen, shinLen, rx, rz, shinRx) {
    var hip = node(parent, x, y, z, rx || 0, 0, rz || 0);
    limb(hip, mats.mid, 0, 0, 0, thighLen, 0.042);
    add(hip, sphGeo(0.045, 12, 10), mats.light, 0, -thighLen, 0.018, 0, 0, 0, 1, 1.05, 0.8);
    var knee = node(hip, 0, -thighLen, 0, shinRx || 0, 0, 0);
    limb(knee, mats.main, 0, 0, 0, shinLen, 0.034);
    add(knee, boxGeo(0.065, 0.04, 0.15), mats.dark, 0, -shinLen - 0.012, 0.035);
    add(knee, coneGeo(0.032, 0.09, 10), mats.dark, 0, -shinLen - 0.015, 0.125,
      Math.PI / 2.25, 0, 0, 1, 1, 0.72);
    hip.userData.knee = knee;
    return hip;
  }

  function mantle(parent, mats, y, h, w) {
    var g = node(parent, 0, y, -0.055);
    add(g, latheGeo([[0.001, h], [w * 0.42, h * 0.96], [w * 0.58, h * 0.62],
      [w * 0.86, h * 0.2], [w, 0], [0.001, 0]], 24),
      mats.mid, 0, 0, -0.045, 0.06, 0, 0, 1, 1, 0.42);
    for (var i = -2; i <= 2; i++) {
      add(g, tubeGeo([
        [i * w * 0.16, h * 0.9, -w * 0.28], [i * w * 0.28, h * 0.45, -w * 0.4],
        [i * w * 0.38, h * 0.04, -w * 0.42]
      ], 0.008, 10), mats.dark);
    }
    return g;
  }

  function buildPawn(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.3, true);
    var body = node(root, 0, 0.15, -0.03);
    leg(body, mats, -0.075, 0.17, 0.02, 0.17, 0.16, -1.15, 0.12, 1.5);
    leg(body, mats, 0.08, 0.18, -0.05, 0.18, 0.17, 0.55, -0.14, -1.25);
    skirtTassets(body, mats, 0.16, 0.13);
    var torsoG = node(body, 0, 0.2, 0.01, 0.42, 0, 0);
    armorTorso(torsoG, mats, 0, 0.3, 0.155);
    var armL = arm(torsoG, mats, -1, -0.14, 0.26, 0.01, 0.17, 0.16, false);
    var armR = arm(torsoG, mats, 1, 0.14, 0.26, 0.01, 0.17, 0.16, false);
    armL.rotation.set(-0.5, 0, 0.38);
    armL.userData.elbow.rotation.set(-0.42, 0, -0.42);
    armR.rotation.set(-0.5, 0, -0.38);
    armR.userData.elbow.rotation.set(-0.42, 0, 0.42);
    var head = headMesh(torsoG, mats, 0.38, 0.38);
    kettleHelm(head, mats, 0.055);
    curvedShield(torsoG, mats, 0, 0.2, -0.17, 0.34, 0.42, -0.1, Math.PI, 0);
    var dagger = sword(body, mats, 0.17, 0.032);
    dagger.position.set(0, 0.2, 0.24);
    dagger.rotation.x = Math.PI;
    add(body, sphGeo(0.03, 10, 8), mats.light, -0.028, 0.24, 0.235, 0, 0, 0, 0.85, 1.2, 0.9);
    add(body, sphGeo(0.03, 10, 8), mats.light, 0.028, 0.27, 0.235, 0, 0, 0, 0.85, 1.2, 0.9);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    return root;
  }

  function buildRook(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.32, false);
    var tower = node(root, 0, 0.13, 0);
    add(tower, latheGeo([[0.001, 0], [0.27, 0], [0.265, 0.06], [0.235, 0.3],
      [0.225, 0.46], [0.27, 0.5], [0.29, 0.54], [0.29, 0.58], [0.001, 0.58]], 26),
      mats.main);
    for (var course = 0; course < 6; course++) {
      var y = 0.055 + course * 0.075;
      var r = 0.268 - course * 0.007;
      add(tower, torusGeo(r, 0.008), mats.dark, 0, y, 0, Math.PI / 2, 0, 0);
      for (var i = 0; i < 8; i++) {
        var a = (i + (course % 2) * 0.5) / 8 * Math.PI * 2;
        add(tower, boxGeo(0.012, 0.058, 0.012), mats.dark,
          Math.sin(a) * r, y + 0.037, Math.cos(a) * r, 0, a, 0);
      }
    }
    add(tower, boxGeo(0.085, 0.15, 0.02), mats.shadow, 0, 0.15, 0.252);
    add(tower, torusGeo(0.045, 0.012, Math.PI), mats.dark, 0, 0.225, 0.255);
    add(tower, boxGeo(0.045, 0.09, 0.018), mats.shadow, 0, 0.38, 0.232);
    for (var b = 0; b < 9; b++) {
      var ba = b / 9 * Math.PI * 2;
      add(tower, boxGeo(0.105, 0.1, 0.065), mats.main,
        Math.sin(ba) * 0.265, 0.62, Math.cos(ba) * 0.265, 0, ba, 0);
      add(tower, boxGeo(0.11, 0.018, 0.07), mats.dark,
        Math.sin(ba) * 0.265, 0.675, Math.cos(ba) * 0.265, 0, ba, 0);
    }
    var body = node(root, 0, 0.62, -0.03);
    armorTorso(body, mats, 0, 0.3, 0.15);
    skirtTassets(body, mats, 0.015, 0.125);
    var armL = arm(body, mats, -1, -0.135, 0.26, 0.01, 0.16, 0.15, false);
    var armR = arm(body, mats, 1, 0.135, 0.26, 0.01, 0.16, 0.15, false);
    armL.rotation.set(-0.42, 0, 0.55);
    armL.userData.elbow.rotation.set(-0.3, 0, -0.25);
    armR.rotation.set(-0.08, 0, -1.28);
    armR.userData.elbow.rotation.set(-0.12, 0, 0.18);
    curvedShield(armL.userData.elbow, mats, -0.05, -0.17, 0.1, 0.29, 0.38, 0.06, -0.18, 0.05);
    var sw = sword(armR.userData.elbow, mats, 0.3, 0.036);
    sw.position.set(0, -0.17, 0.02);
    sw.rotation.z = 1.35;
    var head = headMesh(body, mats, 0.38, 0.05);
    greatHelm(head, mats, 0.045, false);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    return root;
  }

  function horseLeg(parent, mats, x, z, upperRx, lowerRx, raised) {
    var legG = node(parent, x, -0.03, z, upperRx, 0, x > 0 ? -0.05 : 0.05);
    limb(legG, mats.main, 0, 0, 0, 0.24, 0.045);
    add(legG, sphGeo(0.075, 14, 10), mats.main, 0, -0.05, -0.01, 0, 0, 0, 0.72, 1.25, 1);
    var knee = node(legG, 0, -0.25, 0, lowerRx, 0, 0);
    limb(knee, mats.mid, 0, 0, 0, 0.23, 0.032);
    add(knee, boxGeo(0.07, 0.045, 0.1), mats.deep, 0, -0.25, 0.018);
    if (raised) legG.position.y += 0.07;
    return legG;
  }

  function buildKnight(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.34, true);
    var body = node(root, 0, 0.15, 0);
    var horse = node(body, 0, 0.34, -0.03, -0.22, 0, 0);
    add(horse, sphGeo(0.21, 24, 18), mats.main, 0, 0.05, -0.04, 0, 0, 0, 0.72, 0.82, 1.5);
    add(horse, sphGeo(0.155, 20, 14), mats.light, 0, 0.1, 0.19, 0, 0, 0, 0.78, 0.92, 1);
    add(horse, sphGeo(0.16, 20, 14), mats.mid, 0, 0.08, -0.27, 0, 0, 0, 0.8, 0.95, 1);
    add(horse, tubeGeo([[0, 0.12, 0.2], [0, 0.3, 0.3], [0, 0.46, 0.32], [0, 0.56, 0.27]],
      0.082, 20), mats.main);
    add(horse, sphGeo(0.105, 16, 12), mats.main, 0, 0.34, 0.29, 0, 0, 0, 0.78, 1.15, 1);
    var hHead = node(horse, 0, 0.58, 0.29, 0.5, 0, 0);
    add(hHead, latheGeo([[0.001, 0.16], [0.055, 0.13], [0.068, 0.05], [0.052, -0.08],
      [0.04, -0.18], [0.045, -0.23], [0.001, -0.25]], 18),
      mats.light, 0, 0, 0.02, 0.35, 0, 0, 0.82, 1, 1);
    add(hHead, sphGeo(0.052, 14, 10), mats.mid, 0, -0.19, 0.1, 0, 0, 0, 0.85, 0.8, 1.15);
    add(hHead, boxGeo(0.075, 0.03, 0.09), mats.dark, 0, -0.13, 0.13, 0.3, 0, 0);
    [-1, 1].forEach(function (s) {
      add(hHead, coneGeo(0.02, 0.1, 8), mats.dark, s * 0.042, 0.19, -0.015, -0.3, 0, s * -0.2);
      add(hHead, sphGeo(0.014, 10, 8), mats.shadow, s * 0.052, 0.055, 0.055);
      add(hHead, sphGeo(0.012, 8, 6), mats.shadow, s * 0.028, -0.2, 0.155);
      add(hHead, torusGeo(0.026, 0.006), mats.dark, s * 0.055, -0.12, 0.1, 0, Math.PI / 2, 0);
      add(hHead, tubeGeo([[s * 0.045, 0.08, 0.02], [s * 0.06, -0.05, 0.09],
        [s * 0.045, -0.16, 0.12]], 0.007, 10), mats.deep);
    });
    for (var m = 0; m < 8; m++) {
      var mt = m / 7;
      add(horse, coneGeo(0.04, 0.17 - mt * 0.03, 8), mats.dark,
        0, 0.22 + mt * 0.36, 0.16 + Math.sin(mt * 2.2) * 0.075,
        -0.85 + mt * 0.35, 0, 0, 0.42, 1, 1);
    }
    horseLeg(horse, mats, -0.1, 0.19, -1.12, 1.65, true);
    horseLeg(horse, mats, 0.1, 0.19, -0.78, 1.25, true);
    horseLeg(horse, mats, -0.11, -0.27, 0.52, -0.38, false);
    horseLeg(horse, mats, 0.11, -0.27, 0.34, -0.22, false);
    add(horse, tubeGeo([[0, 0.18, -0.4], [0.015, 0.02, -0.52], [-0.01, -0.18, -0.5],
      [0.02, -0.34, -0.42]], 0.038, 20), mats.dark);
    for (var t = 0; t < 4; t++) {
      add(horse, coneGeo(0.045 - t * 0.006, 0.18, 9), mats.dark,
        (t % 2 ? 0.025 : -0.025), -0.12 - t * 0.09, -0.48 + t * 0.025,
        0.35 + t * 0.12, 0, (t % 2 ? -0.18 : 0.18), 0.65, 1, 1);
    }
    add(horse, boxGeo(0.27, 0.045, 0.32), mats.dark, 0, 0.24, -0.05, -0.06, 0, 0);
    add(horse, boxGeo(0.31, 0.17, 0.3), mats.mid, 0, 0.13, -0.05, 0, 0, 0);
    add(horse, torusGeo(0.19, 0.014), mats.deep, 0, 0.05, 0.03, 0, 0, 0, 0.8, 1.02, 1);
    add(horse, sphGeo(0.045, 12, 10), mats.dark, 0, 0.29, 0.08, 0, 0, 0, 1, 0.7, 1);
    var rider = node(body, 0, 0.58, -0.08, -0.14, 0, 0);
    leg(rider, mats, -0.13, 0.03, 0.03, 0.2, 0.19, -0.85, 0.42, 1.05);
    leg(rider, mats, 0.13, 0.03, 0.03, 0.2, 0.19, -0.85, -0.42, 1.05);
    skirtTassets(rider, mats, 0.03, 0.125);
    armorTorso(rider, mats, 0.04, 0.3, 0.15);
    mantle(rider, mats, -0.12, 0.48, 0.2);
    var armL = arm(rider, mats, -1, -0.135, 0.3, 0.01, 0.16, 0.15, false);
    var armR = arm(rider, mats, 1, 0.135, 0.3, 0.01, 0.16, 0.15, false);
    armL.rotation.set(-0.85, 0, 0.42);
    armL.userData.elbow.rotation.set(-0.4, 0, -0.2);
    armR.rotation.set(-0.72, 0, -0.48);
    armR.userData.elbow.rotation.set(-0.28, 0, 0.15);
    curvedShield(armL.userData.elbow, mats, -0.04, -0.16, 0.09, 0.26, 0.34, 0.08, -0.2, 0.05);
    var lance = node(armR.userData.elbow, 0, -0.16, 0.03, Math.PI / 2.5, 0, -0.1);
    add(lance, tubeGeo([[0, -0.24, 0], [0.004, 0.18, 0], [0, 0.56, 0]], 0.014, 12), mats.deep);
    add(lance, coneGeo(0.032, 0.15, 12), mats.light, 0, 0.64, 0);
    add(lance, coneGeo(0.055, 0.13, 14), mats.dark, 0, 0.42, 0, Math.PI, 0, 0);
    var head = headMesh(rider, mats, 0.42, -0.06);
    greatHelm(head, mats, 0.045, false);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    root.userData.horse = horse;
    return root;
  }

  function buildBishop(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.31, false);
    var body = node(root, 0, 0.15, 0);
    robeBody(body, mats, 0, 0.72, 0.23);
    mantle(body, mats, 0.08, 0.66, 0.24);
    [-1, 1].forEach(function (s) {
      add(body, boxGeo(0.055, 0.52, 0.014), mats.dark, s * 0.075, 0.38, 0.145, 0.06, s * 0.08, s * 0.03);
      add(body, boxGeo(0.04, 0.46, 0.008), mats.light, s * 0.075, 0.39, 0.156, 0.06, s * 0.08, s * 0.03);
      for (var f = 0; f < 4; f++) {
        add(body, boxGeo(0.008, 0.055, 0.008), mats.dark,
          s * 0.075 + (f - 1.5) * 0.013, 0.1, 0.15);
      }
      add(body, sphGeo(0.02, 10, 8), mats.deep, s * 0.075, 0.62, 0.15);
    });
    var armL = arm(body, mats, -1, -0.135, 0.66, 0.01, 0.18, 0.17, true);
    var armR = arm(body, mats, 1, 0.135, 0.66, 0.01, 0.18, 0.17, true);
    armL.rotation.set(-0.55, -0.25, 0.3);
    armL.userData.elbow.rotation.set(-1.15, 0, -0.45);
    armR.rotation.set(-0.42, 0.1, -0.5);
    armR.userData.elbow.rotation.set(-0.5, 0, 0.2);
    var head = headMesh(body, mats, 0.8, 0.08);
    add(head, latheGeo([[0.001, 0.3], [0.035, 0.27], [0.075, 0.18], [0.095, 0.07],
      [0.1, 0.0], [0.105, -0.035]], 24), mats.main, 0, 0.035, -0.005, -0.05, 0, 0, 0.9, 1, 0.64);
    add(head, cylGeo(0.102, 0.108, 0.04, 24), mats.dark, 0, 0.025, 0, 0, 0, 0, 0.92, 1, 0.68);
    add(head, boxGeo(0.028, 0.19, 0.012), mats.dark, 0, 0.17, 0.058, -0.06, 0, 0);
    add(head, boxGeo(0.095, 0.026, 0.012), mats.dark, 0, 0.19, 0.062, -0.06, 0, 0);
    add(head, sphGeo(0.02, 10, 8), mats.light, 0, 0.19, 0.072);
    [-1, 1].forEach(function (s) {
      add(head, boxGeo(0.04, 0.22, 0.012), mats.mid, s * 0.065, -0.13, -0.055, 0.12, s * 0.15, s * 0.06);
      add(head, boxGeo(0.012, 0.16, 0.008), mats.dark, s * 0.065, -0.13, -0.046, 0.12, s * 0.15, s * 0.06);
    });
    add(head, coneGeo(0.055, 0.17, 14), mats.dark, 0, -0.13, 0.04, Math.PI, 0, 0, 0.82, 1, 0.68);
    var staff = node(body, 0.24, 0.02, 0.13);
    add(staff, tubeGeo([[0, 0, 0], [0.006, 0.34, 0], [0, 0.68, 0], [0, 0.8, 0]], 0.015, 16), mats.deep);
    var spiral = [];
    for (var i = 0; i <= 28; i++) {
      var t = i / 28;
      var a = t * Math.PI * 3.4 - 0.6;
      var rr = 0.085 * (1 - t * 0.72);
      spiral.push([Math.cos(a) * rr, 0.88 + Math.sin(a) * rr, 0]);
    }
    add(staff, tubeGeo(spiral, 0.014, 42), mats.light);
    add(staff, sphGeo(0.024, 12, 10), mats.dark, 0.01, 0.88, 0);
    add(staff, coneGeo(0.028, 0.09, 12), mats.dark, 0, 0.015, 0, Math.PI, 0, 0);
    add(staff, torusGeo(0.026, 0.008), mats.dark, 0, 0.62, 0, Math.PI / 2, 0, 0);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    root.userData.staff = staff;
    return root;
  }

  function buildQueen(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.32, false);
    var body = node(root, 0, 0.15, 0);
    robeBody(body, mats, 0, 0.76, 0.245);
    mantle(body, mats, 0.04, 0.74, 0.27);
    var armL = arm(body, mats, -1, -0.14, 0.69, 0.01, 0.18, 0.17, true);
    var armR = arm(body, mats, 1, 0.14, 0.69, 0.01, 0.18, 0.17, true);
    armL.rotation.set(-0.68, -0.38, 0.2);
    armL.userData.elbow.rotation.set(-1.25, 0, -0.42);
    armR.rotation.set(-0.68, 0.38, -0.2);
    armR.userData.elbow.rotation.set(-1.25, 0, 0.42);
    add(body, sphGeo(0.036, 12, 10), mats.light, -0.018, 0.72, 0.17, 0.25, 0, 0.18, 0.72, 1.65, 0.8);
    add(body, sphGeo(0.036, 12, 10), mats.light, 0.018, 0.72, 0.17, 0.25, 0, -0.18, 0.72, 1.65, 0.8);
    var head = headMesh(body, mats, 0.84, 0.16);
    add(head, latheGeo([[0.001, 0.17], [0.055, 0.145], [0.085, 0.07], [0.092, -0.02],
      [0.1, -0.13], [0.12, -0.24]], 24), mats.mid, 0, 0.01, -0.028, 0.1, 0, 0, 0.95, 1, 0.82);
    add(head, torusGeo(0.082, 0.013, Math.PI * 1.25), mats.dark,
      0, 0.035, 0.018, 0.25, 0, Math.PI * 0.88, 0.92, 1.12, 1);
    add(head, cylGeo(0.078, 0.084, 0.028, 24), mats.dark, 0, 0.115, -0.005, 0.08, 0, 0, 0.92, 1, 0.9);
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * Math.PI * 2;
      add(head, coneGeo(0.013, 0.055, 6), mats.light,
        Math.sin(a) * 0.07, 0.15, Math.cos(a) * 0.066 - 0.005);
      add(head, sphGeo(0.011, 8, 6), mats.dark,
        Math.sin(a) * 0.07, 0.183, Math.cos(a) * 0.066 - 0.005);
    }
    add(head, tubeGeo([[0, -0.02, 0.07], [0, -0.1, 0.085], [0, -0.17, 0.075]], 0.009, 10), mats.dark);
    add(head, sphGeo(0.02, 10, 8), mats.deep, 0, -0.19, 0.075, 0, 0, 0, 0.8, 1.3, 0.6);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    return root;
  }

  function buildKing(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.33, false);
    var body = node(root, 0, 0.15, 0);
    leg(body, mats, -0.08, 0.38, 0, 0.2, 0.19, 0.04, 0.07, -0.03);
    leg(body, mats, 0.08, 0.38, 0, 0.2, 0.19, -0.04, -0.07, 0.03);
    mantle(body, mats, 0.06, 0.78, 0.27);
    skirtTassets(body, mats, 0.34, 0.145);
    armorTorso(body, mats, 0.4, 0.34, 0.17);
    var armL = arm(body, mats, -1, -0.155, 0.69, 0.01, 0.18, 0.17, false);
    var armR = arm(body, mats, 1, 0.155, 0.69, 0.01, 0.18, 0.17, false);
    armL.rotation.set(-0.52, -0.3, 0.24);
    armL.userData.elbow.rotation.set(-0.62, 0, -0.38);
    armR.rotation.set(-0.52, 0.3, -0.24);
    armR.userData.elbow.rotation.set(-0.62, 0, 0.38);
    var sw = sword(body, mats, 0.5, 0.046);
    sw.position.set(0, 0.62, 0.2);
    sw.rotation.x = Math.PI;
    add(body, sphGeo(0.034, 12, 10), mats.light, -0.02, 0.55, 0.2, 0, 0, 0.2, 0.85, 1.25, 0.9);
    add(body, sphGeo(0.034, 12, 10), mats.light, 0.02, 0.63, 0.2, 0, 0, -0.2, 0.85, 1.25, 0.9);
    var head = headMesh(body, mats, 0.84, 0.04);
    greatHelm(head, mats, 0.05, true);
    add(head, coneGeo(0.06, 0.2, 14), mats.dark, 0, -0.15, 0.035, Math.PI, 0, 0, 0.85, 1, 0.7);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    root.userData.sword = sw;
    return root;
  }

  function createPiece(type, side) {
    var mats = pieceMaterials(side);
    var piece;
    if (type === 'p') piece = buildPawn(mats);
    else if (type === 'n') piece = buildKnight(mats);
    else if (type === 'b') piece = buildBishop(mats);
    else if (type === 'r') piece = buildRook(mats);
    else if (type === 'q') piece = buildQueen(mats);
    else piece = buildKing(mats);
    ['weaponArm', 'otherArm', 'head', 'body'].forEach(function (key) {
      var obj = piece.userData[key];
      if (obj) {
        obj.userData.restRotation = obj.rotation.clone();
        obj.userData.restPosition = obj.position.clone();
      }
    });
    var targetHeights = { p: 0.66, n: 0.95, b: 1.08, r: 1.02, q: 1.18, k: 1.26 };
    var bounds = new THREE.Box3().setFromObject(piece);
    var height = Math.max(0.01, bounds.max.y - bounds.min.y);
    var scale = (targetHeights[type] || 1) / height;
    piece.scale.setScalar(scale);
    piece.position.y = -bounds.min.y * scale;
    var root = new THREE.Group();
    root.add(piece);
    root.userData.type = type;
    root.userData.side = side;
    root.userData.phase = Math.random() * Math.PI * 2;
    root.userData.inner = piece;
    ['weaponArm', 'otherArm', 'head', 'body', 'horse', 'staff', 'sword'].forEach(function (key) {
      if (piece.userData[key]) root.userData[key] = piece.userData[key];
    });
    return root;
  }

  function animatePiece(group, t, opts) {
    if (!group || !group.userData) return;
    opts = opts || {};
    var phase = group.userData.phase || 0;
    var body = group.userData.body;
    var weapon = group.userData.weaponArm;
    var other = group.userData.otherArm;
    var head = group.userData.head;
    var attackPhase = null;
    if (typeof opts.attack === 'number') attackPhase = Math.max(0, Math.min(1, opts.attack));
    else if (opts.attack) attackPhase = (t * 1.8 + phase) % 1;

    if (body && body.userData.restPosition) {
      var rest = body.userData.restPosition;
      var restRot = body.userData.restRotation;
      var bob = Math.sin(t * 1.7 + phase) * 0.006;
      if (opts.moving) bob = Math.abs(Math.sin(t * 7 + phase)) * 0.04;
      if (opts.selected) bob = Math.abs(Math.sin(t * 4.2 + phase)) * 0.05;
      body.position.y = rest.y + bob;
      body.rotation.y = restRot.y + Math.sin(t * 0.7 + phase) * (opts.selected ? 0.15 : 0.04);
      body.rotation.x = restRot.x + (opts.moving ? 0.07 + Math.sin(t * 7 + phase) * 0.03 : 0);
      if (attackPhase != null) {
        body.rotation.y = restRot.y + Math.sin(attackPhase * Math.PI) * 0.4;
        body.rotation.x = restRot.x + Math.sin(attackPhase * Math.PI) * 0.15;
        body.position.z = rest.z + Math.sin(attackPhase * Math.PI) * 0.09;
      } else {
        body.position.z = rest.z;
      }
    }
    if (weapon && weapon.userData.restRotation) {
      var wr = weapon.userData.restRotation;
      weapon.rotation.x = wr.x + Math.sin(t * 1.9 + phase) * 0.04;
      weapon.rotation.z = wr.z + Math.cos(t * 1.5 + phase) * 0.028;
      if (opts.selected) weapon.rotation.x = wr.x - 0.36 + Math.sin(t * 4.2 + phase) * 0.07;
      if (attackPhase != null) {
        var wind = attackPhase < 0.35
          ? -attackPhase / 0.35
          : -1 + (attackPhase - 0.35) / 0.65 * 2.15;
        weapon.rotation.x = wr.x + wind * 1.2;
        weapon.rotation.z = wr.z - Math.sin(attackPhase * Math.PI) * 0.33;
      }
    }
    if (other && other.userData.restRotation) {
      var or = other.userData.restRotation;
      other.rotation.x = or.x + Math.cos(t * 1.6 + phase) * 0.035;
      if (attackPhase != null) other.rotation.x = or.x + Math.sin(attackPhase * Math.PI) * 0.42;
    }
    if (head && head.userData.restRotation) {
      var hr = head.userData.restRotation;
      head.rotation.y = hr.y + Math.sin(t * 0.85 + phase) * 0.08;
      head.rotation.x = hr.x + Math.sin(t * 1.3 + phase) * 0.022;
      if (opts.selected) head.rotation.x = hr.x - 0.07;
    }
    if (group.userData.horse) {
      group.userData.horse.rotation.z = Math.sin(t * (opts.moving ? 7 : 1.8) + phase) * (opts.moving ? 0.04 : 0.011);
    }
    if (group.userData.staff) {
      group.userData.staff.rotation.z = Math.sin(t * 1.4 + phase) * 0.022;
    }
  }

  function setPieceOpacity(group, opacity) {
    if (!group) return;
    group.traverse(function (obj) {
      if (!obj.material) return;
      var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(function (mat) {
        mat.transparent = opacity < 1;
        mat.opacity = opacity;
        mat.depthWrite = opacity >= 1;
        mat.needsUpdate = true;
      });
    });
  }
  function stoneMaterials() {
    function std(color, roughness, metalness) {
      return new THREE.MeshStandardMaterial({
        color: color, roughness: roughness, metalness: metalness || 0
      });
    }
    return {
      stone: std(0x8b9096, 0.94),
      stoneLight: std(0xb4b8bc, 0.9),
      stoneDark: std(0x565d64, 0.97),
      rock: std(0x55565a, 1),
      rockLight: std(0x77787c, 1),
      dark: std(0x20262c, 0.95),
      gold: std(0x9a8a68, 0.42, 0.75),
      glass: new THREE.MeshStandardMaterial({
        color: 0x9fd4e8, metalness: 0.1, roughness: 0.12,
        transparent: true, opacity: 0.3, depthWrite: false
      })
    };
  }

  function seededRandom(seed) {
    var value = seed >>> 0;
    return function () {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function cornerPillar(parent, mats, x, z, tall) {
    var g = node(parent, x, -0.55, z);
    add(g, boxGeo(0.78, 0.28, 0.78), mats.stoneDark, 0, -0.62, 0);
    add(g, cylGeo(0.34, 0.42, 0.22, 16), mats.stone, 0, -0.38, 0);
    add(g, cylGeo(0.24, 0.29, tall, 20), mats.stoneLight, 0, -0.27 + tall / 2, 0);
    for (var i = 0; i < 10; i++) {
      var a = i / 10 * Math.PI * 2;
      add(g, cylGeo(0.028, 0.028, tall * 0.94, 8), mats.stoneDark,
        Math.sin(a) * 0.255, -0.27 + tall / 2, Math.cos(a) * 0.255);
    }
    var topY = -0.27 + tall;
    add(g, cylGeo(0.38, 0.27, 0.18, 16), mats.stone, 0, topY + 0.08, 0);
    add(g, boxGeo(0.72, 0.14, 0.72), mats.stoneDark, 0, topY + 0.23, 0);
    add(g, cylGeo(0.3, 0.16, 0.18, 18), mats.dark, 0, topY + 0.39, 0);
    add(g, torusGeo(0.29, 0.035), mats.gold, 0, topY + 0.48, 0, Math.PI / 2, 0, 0);
    add(g, sphGeo(0.09, 12, 10), mats.gold, 0, topY + 0.5, 0, 0, 0, 0, 1, 0.55, 1);
    return g;
  }

  function archWall(parent, mats, x, z, ry) {
    var g = node(parent, x, -0.72, z, 0, ry, 0);
    add(g, boxGeo(5.9, 0.72, 0.34), mats.stone, 0, 0, 0);
    add(g, boxGeo(6.15, 0.16, 0.44), mats.stoneDark, 0, 0.43, 0);
    add(g, boxGeo(6.15, 0.14, 0.44), mats.stoneDark, 0, -0.42, 0);
    for (var i = 0; i < 6; i++) {
      var ax = -2.45 + i * 0.98;
      add(g, boxGeo(0.58, 0.5, 0.045), mats.dark, ax, -0.05, 0.19);
      add(g, torusGeo(0.29, 0.045, Math.PI), mats.stoneLight, ax, 0.2, 0.2);
      add(g, boxGeo(0.09, 0.62, 0.06), mats.stoneLight, ax - 0.42, -0.02, 0.2);
      add(g, boxGeo(0.09, 0.62, 0.06), mats.stoneLight, ax + 0.42, -0.02, 0.2);
    }
    return g;
  }

  function createPedestal() {
    var mats = stoneMaterials();
    var root = new THREE.Group();
    var rand = seededRandom(20261214);

    add(root, boxGeo(11.4, 0.42, 11.4), mats.rock, 0, -1.62, 0);
    add(root, boxGeo(10.7, 0.38, 10.7), mats.stoneDark, 0, -1.28, 0);
    add(root, boxGeo(10.05, 0.34, 10.05), mats.stone, 0, -0.96, 0);
    add(root, boxGeo(9.35, 0.3, 9.35), mats.stoneLight, 0, -0.68, 0);
    add(root, boxGeo(8.78, 0.2, 8.78), mats.stoneDark, 0, -0.45, 0);

    [4.62, 5.05].forEach(function (r, idx) {
      add(root, torusGeo(r, idx ? 0.035 : 0.05), idx ? mats.gold : mats.stoneDark,
        0, -0.78, 0, Math.PI / 2, 0, 0, 1, 1, 0.35);
    });
    for (var ray = 0; ray < 24; ray++) {
      var a = ray / 24 * Math.PI * 2;
      add(root, boxGeo(0.035, 0.018, 0.72), mats.dark,
        Math.sin(a) * 4.84, -0.775, Math.cos(a) * 4.84, 0, a, 0);
    }
    for (var crack = 0; crack < 34; crack++) {
      var ca = rand() * Math.PI * 2;
      var cr = 4.45 + rand() * 0.85;
      add(root, boxGeo(0.025, 0.016, 0.28 + rand() * 0.55), mats.dark,
        Math.sin(ca) * cr, -0.525, Math.cos(ca) * cr, 0, rand() * Math.PI, 0);
    }

    archWall(root, mats, 0, 4.92, 0);
    archWall(root, mats, 0, -4.92, Math.PI);
    archWall(root, mats, 4.92, 0, Math.PI / 2);
    archWall(root, mats, -4.92, 0, -Math.PI / 2);

    cornerPillar(root, mats, -5.05, -5.05, 0.58);
    cornerPillar(root, mats, 5.05, -5.05, 0.68);
    cornerPillar(root, mats, -5.05, 5.05, 0.68);
    cornerPillar(root, mats, 5.05, 5.05, 0.58);

    [-1, 1].forEach(function (s) {
      add(root, boxGeo(2.5, 0.18, 0.55), mats.stone, 0, -1.32, s * 5.72);
      add(root, boxGeo(2.9, 0.18, 0.55), mats.stoneDark, 0, -1.55, s * 5.95);
      add(root, boxGeo(0.55, 0.18, 2.5), mats.stone, s * 5.72, -1.32, 0);
      add(root, boxGeo(0.55, 0.18, 2.9), mats.stoneDark, s * 5.95, -1.55, 0);
    });

    for (var i = 0; i < 150; i++) {
      var side = i % 4;
      var along = -5.55 + rand() * 11.1;
      var out = 5.35 + rand() * 0.55;
      var x = side === 0 ? along : side === 1 ? along : side === 2 ? -out : out;
      var z = side === 0 ? -out : side === 1 ? out : along;
      var r = 0.12 + rand() * 0.22;
      add(root, rockGeo(r), rand() > 0.45 ? mats.rock : mats.rockLight,
        x, -1.52 + rand() * 0.3, z,
        rand() * Math.PI, rand() * Math.PI, rand() * Math.PI,
        0.8 + rand() * 0.7, 0.45 + rand() * 0.45, 0.8 + rand() * 0.7);
    }
    for (var j = 0; j < 56; j++) {
      var ja = rand() * Math.PI * 2;
      var jr = 5.15 + rand() * 0.65;
      add(root, rockGeo(0.1 + rand() * 0.22), mats.stoneDark,
        Math.sin(ja) * jr, -0.92 + rand() * 0.35, Math.cos(ja) * jr,
        rand() * 3, rand() * 3, rand() * 3, 1, 0.65, 1);
    }

    var glass = add(root, boxGeo(8.72, 0.11, 8.72), mats.glass, 0, -0.055, 0);
    glass.castShadow = false;
    add(root, boxGeo(8.86, 0.045, 0.12), mats.gold, 0, -0.035, 4.4);
    add(root, boxGeo(8.86, 0.045, 0.12), mats.gold, 0, -0.035, -4.4);
    add(root, boxGeo(0.12, 0.045, 8.86), mats.gold, 4.4, -0.035, 0);
    add(root, boxGeo(0.12, 0.045, 8.86), mats.gold, -4.4, -0.035, 0);
    root.userData.glass = glass;
    return root;
  }

  global.WizardChessModels = {
    createPiece: createPiece,
    createPedestal: createPedestal,
    animatePiece: animatePiece,
    setPieceOpacity: setPieceOpacity
  };
})(typeof window !== 'undefined' ? window : this);
