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
  function cylGeo(rt, rb, h, seg) {
    seg = seg || 18;
    return cached('c' + rt + '_' + rb + '_' + h + '_' + seg, function () {
      return new THREE.CylinderGeometry(rt, rb, h, seg);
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
      return new THREE.TorusGeometry(r, tube, 10, 36, arc);
    });
  }
  function rockGeo(r) {
    return cached('r' + r, function () {
      return new THREE.DodecahedronGeometry(r, 0);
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
    add(g, cylGeo(r * 0.82, r, len, 12), mat, 0, -len / 2, 0);
    add(g, sphGeo(r * 1.08, 12, 10), mat, 0, 0, 0);
    return g;
  }

  function pieceMaterials(side) {
    var gold = side !== 'b';
    function std(color, metalness, roughness) {
      return new THREE.MeshStandardMaterial({
        color: color, metalness: metalness, roughness: roughness
      });
    }
    return {
      main: std(gold ? 0xc9a24d : 0xb9c1c9, 0.88, 0.34),
      light: std(gold ? 0xe8c877 : 0xe2e8ee, 0.9, 0.26),
      dark: std(gold ? 0x7d5c22 : 0x5d6873, 0.82, 0.46),
      deep: std(gold ? 0x4d3812 : 0x333c45, 0.7, 0.55),
      cloth: std(gold ? 0x6e1423 : 0x16294d, 0.08, 0.82),
      clothLight: std(gold ? 0x9c2438 : 0x274b7d, 0.08, 0.78),
      gem: std(gold ? 0xb3122e : 0x1c5fd6, 0.25, 0.18),
      stone: std(0x8d9299, 0.05, 0.9),
      stoneDark: std(0x5d646c, 0.05, 0.95)
    };
  }

  function octBase(parent, mats, radius) {
    add(parent, cylGeo(radius, radius * 1.08, 0.055, 8), mats.dark, 0, 0.028, 0, 0, Math.PI / 8, 0);
    add(parent, cylGeo(radius * 0.88, radius * 0.97, 0.05, 8), mats.main, 0, 0.078, 0, 0, Math.PI / 8, 0);
    add(parent, torusGeo(radius * 0.82, 0.012), mats.light, 0, 0.106, 0, Math.PI / 2, 0, 0);
    add(parent, cylGeo(radius * 0.72, radius * 0.84, 0.045, 8), mats.dark, 0, 0.122, 0, 0, Math.PI / 8, 0);
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2 + Math.PI / 8;
      add(parent, sphGeo(0.016, 8, 6), mats.light,
        Math.sin(a) * radius * 0.93, 0.058, Math.cos(a) * radius * 0.93);
    }
  }

  function shield(parent, mats, x, y, z, w, h, rx, ry, rz) {
    var g = node(parent, x, y, z, rx, ry, rz);
    add(g, boxGeo(w, h * 0.78, 0.035), mats.main, 0, h * 0.08, 0);
    add(g, cylGeo(w / 2, w / 2, 0.035, 20), mats.main, 0, h * 0.47, 0, Math.PI / 2, 0, 0, 1, 1, 1);
    add(g, coneGeo(w * 0.5, h * 0.34, 4), mats.main, 0, -h * 0.42, 0, Math.PI, Math.PI / 4, 0, 1, 1, 0.18);
    add(g, boxGeo(w * 0.82, h * 0.68, 0.012), mats.cloth, 0, h * 0.06, 0.026);
    add(g, boxGeo(0.045, h * 0.52, 0.014), mats.light, 0, h * 0.08, 0.04);
    add(g, boxGeo(w * 0.52, 0.045, 0.014), mats.light, 0, h * 0.2, 0.04);
    add(g, sphGeo(0.035, 12, 10), mats.gem, 0, h * 0.2, 0.055, 0, 0, 0, 1, 1, 0.55);
    return g;
  }

  function sword(parent, mats, len, bladeW) {
    var g = new THREE.Group();
    parent.add(g);
    add(g, cylGeo(0.018, 0.02, 0.11, 10), mats.deep, 0, 0.02, 0);
    add(g, sphGeo(0.03, 12, 10), mats.gem, 0, -0.045, 0);
    add(g, boxGeo(0.17, 0.028, 0.045), mats.light, 0, 0.085, 0);
    add(g, boxGeo(bladeW || 0.045, len, 0.014), mats.light, 0, 0.1 + len / 2, 0);
    add(g, coneGeo((bladeW || 0.045) * 0.72, 0.09, 4), mats.light,
      0, 0.145 + len, 0, 0, Math.PI / 4, 0, 1, 1, 0.32);
    add(g, boxGeo(0.01, len * 0.92, 0.006), mats.dark, 0, 0.1 + len / 2, 0.011);
    return g;
  }

  function helmet(parent, mats, y, plume) {
    var g = node(parent, 0, y, 0);
    add(g, sphGeo(0.105, 20, 14), mats.main, 0, 0.035, 0, 0, 0, 0, 0.92, 1.08, 0.98);
    add(g, cylGeo(0.112, 0.12, 0.045, 20), mats.dark, 0, -0.015, 0);
    add(g, boxGeo(0.035, 0.11, 0.018), mats.light, 0, -0.015, 0.104);
    add(g, boxGeo(0.13, 0.022, 0.016), mats.deep, 0, 0.045, 0.098);
    add(g, coneGeo(0.035, 0.09, 10), mats.light, 0, 0.16, 0);
    if (plume) {
      for (var i = 0; i < 5; i++) {
        add(g, coneGeo(0.028, 0.17 - Math.abs(i - 2) * 0.018, 8), mats.clothLight,
          0, 0.17, -0.055 + i * 0.028, -0.75 + i * 0.22, 0, 0, 0.55, 1, 1);
      }
    }
    add(g, sphGeo(0.022, 10, 8), mats.gem, 0, 0.085, 0.1);
    return g;
  }

  function torso(parent, mats, y, scale, robe) {
    var g = node(parent, 0, y, 0);
    add(g, cylGeo(0.145 * scale, (robe ? 0.21 : 0.165) * scale, 0.34 * scale, 18),
      robe ? mats.cloth : mats.main, 0, 0.17 * scale, 0, 0, 0, 0, 1, 1, 0.82);
    add(g, sphGeo(0.16 * scale, 18, 12), robe ? mats.clothLight : mats.light,
      0, 0.31 * scale, 0.015, 0, 0, 0, 1.08, 0.72, 0.78);
    add(g, torusGeo(0.155 * scale, 0.022 * scale), mats.dark, 0, 0.045 * scale, 0, Math.PI / 2, 0, 0, 1, 0.82, 1);
    add(g, boxGeo(0.07 * scale, 0.055 * scale, 0.02), mats.light, 0, 0.045 * scale, 0.145 * scale);
    add(g, sphGeo(0.026 * scale, 10, 8), mats.gem, 0, 0.24 * scale, 0.14 * scale, 0, 0, 0, 1, 1, 0.55);
    add(g, torusGeo(0.105 * scale, 0.016 * scale), mats.light, 0, 0.375 * scale, 0.01, Math.PI / 2.25, 0, 0);
    return g;
  }

  function arm(parent, mats, side, x, y, z, upperLen, foreLen, sleeve) {
    var shoulder = node(parent, x, y, z);
    add(shoulder, sphGeo(0.075, 14, 10), mats.light, 0, 0, 0, 0, 0, 0, 1, 0.82, 1);
    limb(shoulder, sleeve ? mats.cloth : mats.main, 0, -0.02, 0, upperLen, 0.048);
    var elbow = node(shoulder, 0, -upperLen - 0.02, 0);
    limb(elbow, mats.main, 0, 0, 0, foreLen, 0.04);
    add(elbow, sphGeo(0.045, 12, 10), mats.dark, 0, -foreLen - 0.015, 0);
    shoulder.userData.elbow = elbow;
    shoulder.userData.side = side;
    return shoulder;
  }

  function standingFigure(mats, opts) {
    opts = opts || {};
    var body = new THREE.Group();
    var legY = opts.legY == null ? 0.13 : opts.legY;
    if (opts.robe) {
      add(body, cylGeo(0.17, 0.29, 0.42, 20), mats.cloth, 0, legY + 0.19, 0, 0, 0, 0, 1, 1, 0.86);
      add(body, torusGeo(0.285, 0.018), mats.dark, 0, legY + 0.015, 0, Math.PI / 2, 0, 0, 1, 0.86, 1);
      for (var i = -2; i <= 2; i++) {
        add(body, boxGeo(0.018, 0.34, 0.012), mats.clothLight,
          i * 0.075, legY + 0.2, 0.205 - Math.abs(i) * 0.028, 0.1, 0, i * 0.08);
      }
    } else {
      [-1, 1].forEach(function (s) {
        limb(body, mats.dark, s * 0.085, legY + 0.25, 0, 0.24, 0.055, 0, 0, s * 0.08);
        add(body, boxGeo(0.09, 0.055, 0.19), mats.deep, s * 0.095, legY + 0.028, 0.045);
        add(body, coneGeo(0.045, 0.1, 10), mats.deep, s * 0.095, legY + 0.035, 0.16, Math.PI / 2.3, 0, 0, 1, 1, 0.7);
        add(body, sphGeo(0.062, 12, 10), mats.light, s * 0.09, legY + 0.14, 0.035, 0, 0, 0, 1, 1.1, 0.75);
      });
      add(body, cylGeo(0.17, 0.2, 0.13, 16), mats.cloth, 0, legY + 0.29, 0, 0, 0, 0, 1, 1, 0.84);
    }
    var chestY = legY + (opts.robe ? 0.36 : 0.32);
    torso(body, mats, chestY, opts.scale || 1, opts.robe);
    var shoulderY = chestY + 0.31 * (opts.scale || 1);
    var armL = arm(body, mats, -1, -0.185, shoulderY, 0, 0.19, 0.17, opts.robe);
    var armR = arm(body, mats, 1, 0.185, shoulderY, 0, 0.19, 0.17, opts.robe);
    armL.rotation.z = 0.28;
    armR.rotation.z = -0.28;
    var head = node(body, 0, shoulderY + 0.13, 0);
    add(head, sphGeo(0.095, 18, 14), mats.light, 0, 0.02, 0, 0, 0, 0, 0.9, 1.05, 0.95);
    body.userData.armL = armL;
    body.userData.armR = armR;
    body.userData.head = head;
    body.userData.shoulderY = shoulderY;
    return body;
  }

  function buildPawn(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.31);
    var body = node(root, 0, 0.1, -0.02);
    body.rotation.x = 0.18;
    [-1, 1].forEach(function (s) {
      add(body, boxGeo(0.1, 0.07, 0.24), mats.dark, s * 0.1, 0.045, -0.04, 0.25, 0, s * 0.12);
      add(body, sphGeo(0.07, 12, 10), mats.light, s * 0.1, 0.075, 0.09, 0, 0, 0, 1, 0.85, 1);
      add(body, boxGeo(0.085, 0.045, 0.15), mats.deep, s * 0.11, 0.025, -0.17);
    });
    torso(body, mats, 0.08, 0.88, false);
    var armL = arm(body, mats, -1, -0.165, 0.35, 0, 0.16, 0.14, false);
    var armR = arm(body, mats, 1, 0.165, 0.35, 0, 0.16, 0.14, false);
    armL.rotation.set(-0.55, 0, 0.42);
    armL.userData.elbow.rotation.x = -0.7;
    armR.rotation.set(0.25, 0, -0.35);
    armR.userData.elbow.rotation.x = -0.25;
    var head = node(body, 0, 0.47, 0.015);
    add(head, sphGeo(0.085, 16, 12), mats.light, 0, 0, 0, 0, 0, 0, 0.9, 1.02, 0.95);
    helmet(head, mats, 0.035, false);
    shield(body, mats, 0, 0.27, -0.19, 0.34, 0.42, -0.12, Math.PI, 0);
    var sw = sword(armR.userData.elbow, mats, 0.2, 0.04);
    sw.position.set(0, -0.16, 0.02);
    sw.rotation.x = Math.PI * 0.92;
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    return root;
  }

  function buildRook(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.34);
    var tower = node(root, 0, 0.1, 0);
    add(tower, cylGeo(0.27, 0.32, 0.42, 20), mats.stone, 0, 0.21, 0);
    for (var course = 0; course < 5; course++) {
      var y = 0.055 + course * 0.082;
      var r = 0.315 - course * 0.01;
      add(tower, torusGeo(r, 0.011), mats.stoneDark, 0, y, 0, Math.PI / 2, 0, 0);
      for (var i = 0; i < 10; i++) {
        var a = (i + (course % 2) * 0.5) / 10 * Math.PI * 2;
        add(tower, boxGeo(0.014, 0.062, 0.014), mats.stoneDark,
          Math.sin(a) * r, y + 0.04, Math.cos(a) * r, 0, a, 0);
      }
    }
    add(tower, boxGeo(0.11, 0.17, 0.025), mats.deep, 0, 0.16, 0.3);
    add(tower, coneGeo(0.055, 0.07, 4), mats.deep, 0, 0.275, 0.3, 0, Math.PI / 4, 0, 1, 1, 0.35);
    add(tower, cylGeo(0.34, 0.3, 0.07, 20), mats.stoneDark, 0, 0.455, 0);
    for (var b = 0; b < 10; b++) {
      var ba = b / 10 * Math.PI * 2;
      add(tower, boxGeo(0.11, 0.11, 0.07), mats.stone,
        Math.sin(ba) * 0.3, 0.535, Math.cos(ba) * 0.3, 0, ba, 0);
    }
    var body = node(root, 0, 0.42, -0.02);
    torso(body, mats, 0.02, 0.92, false);
    var armL = arm(body, mats, -1, -0.17, 0.3, 0, 0.17, 0.15, false);
    var armR = arm(body, mats, 1, 0.17, 0.3, 0, 0.17, 0.15, false);
    armL.rotation.set(-0.75, 0, 0.5);
    armL.userData.elbow.rotation.x = -0.35;
    armR.rotation.set(-0.35, 0, -0.55);
    armR.userData.elbow.rotation.x = -0.55;
    shield(armL.userData.elbow, mats, -0.04, -0.2, 0.1, 0.3, 0.38, 0.1, -0.15, 0.08);
    var sw = sword(armR.userData.elbow, mats, 0.3, 0.045);
    sw.position.set(0, -0.17, 0.02);
    sw.rotation.z = -0.25;
    var head = node(body, 0, 0.43, 0);
    add(head, sphGeo(0.088, 16, 12), mats.light, 0, 0, 0, 0, 0, 0, 0.9, 1.02, 0.95);
    helmet(head, mats, 0.04, true);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    return root;
  }

  function buildKnight(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.36);
    var body = node(root, 0, 0.1, 0);
    var horse = node(body, 0, 0.28, -0.02);
    horse.rotation.x = -0.16;
    add(horse, sphGeo(0.24, 22, 16), mats.main, 0, 0.08, -0.05, 0, 0, 0, 0.78, 0.82, 1.45);
    add(horse, sphGeo(0.17, 18, 14), mats.light, 0, 0.12, 0.2, 0, 0, 0, 0.82, 0.9, 1);
    var neck = node(horse, 0, 0.2, 0.27, -0.72, 0, 0);
    add(neck, cylGeo(0.085, 0.13, 0.34, 16), mats.main, 0, 0.14, 0, 0, 0, 0, 0.82, 1, 1);
    var hHead = node(neck, 0, 0.34, 0.03, 0.82, 0, 0);
    add(hHead, cylGeo(0.055, 0.095, 0.3, 14), mats.light, 0, -0.02, 0.1, Math.PI / 2.25, 0, 0, 0.82, 1, 1);
    add(hHead, boxGeo(0.11, 0.09, 0.14), mats.dark, 0, -0.1, 0.24);
    [-1, 1].forEach(function (s) {
      add(hHead, coneGeo(0.028, 0.11, 8), mats.dark, s * 0.055, 0.13, -0.02, -0.25, 0, s * -0.22);
      add(hHead, sphGeo(0.02, 10, 8), mats.deep, s * 0.07, 0.035, 0.1);
      add(hHead, torusGeo(0.035, 0.008), mats.light, s * 0.075, -0.07, 0.18, 0, Math.PI / 2, 0);
    });
    add(hHead, boxGeo(0.13, 0.025, 0.035), mats.cloth, 0, -0.045, 0.18, 0.35, 0, 0);
    for (var m = 0; m < 7; m++) {
      add(neck, coneGeo(0.045, 0.18, 8), mats.dark,
        0, 0.02 + m * 0.05, -0.11 - m * 0.008, -0.55, 0, 0, 0.45, 1, 1);
    }
    function horseLeg(x, z, upperRx, lowerRx, raised) {
      var leg = node(horse, x, -0.04, z, upperRx, 0, x > 0 ? -0.06 : 0.06);
      limb(leg, mats.main, 0, 0, 0, 0.24, 0.052);
      var knee = node(leg, 0, -0.26, 0, lowerRx, 0, 0);
      limb(knee, mats.dark, 0, 0, 0, 0.22, 0.04);
      add(knee, boxGeo(0.085, 0.05, 0.12), mats.deep, 0, -0.25, 0.025);
      if (raised) leg.position.y += 0.08;
      return leg;
    }
    horseLeg(-0.12, 0.2, -1.05, 1.55, true);
    horseLeg(0.12, 0.2, -0.72, 1.15, true);
    horseLeg(-0.13, -0.28, 0.48, -0.32, false);
    horseLeg(0.13, -0.28, 0.28, -0.18, false);
    for (var t = 0; t < 5; t++) {
      add(horse, coneGeo(0.055 - t * 0.007, 0.17, 10), mats.dark,
        0, 0.14 - t * 0.075, -0.38 - t * 0.035, 0.65 + t * 0.16, 0, 0, 0.7, 1, 1);
    }
    add(horse, boxGeo(0.3, 0.07, 0.34), mats.cloth, 0, 0.27, -0.04, -0.08, 0, 0);
    add(horse, boxGeo(0.34, 0.2, 0.3), mats.clothLight, 0, 0.16, -0.04, 0, 0, 0);
    add(horse, torusGeo(0.22, 0.018), mats.dark, 0, 0.08, 0.02, 0, 0, 0, 0.88, 1.05, 1);
    var rider = node(body, 0, 0.52, -0.06);
    [-1, 1].forEach(function (s) {
      var leg = node(rider, s * 0.14, 0.02, 0.02, -0.75, 0, s * 0.42);
      limb(leg, mats.dark, 0, 0, 0, 0.22, 0.052);
      var shin = node(leg, 0, -0.24, 0, 0.95, 0, 0);
      limb(shin, mats.main, 0, 0, 0, 0.2, 0.042);
      add(shin, boxGeo(0.08, 0.045, 0.15), mats.deep, 0, -0.22, 0.04);
    });
    torso(rider, mats, 0.02, 0.9, false);
    var armL = arm(rider, mats, -1, -0.17, 0.3, 0, 0.17, 0.15, false);
    var armR = arm(rider, mats, 1, 0.17, 0.3, 0, 0.17, 0.15, false);
    armL.rotation.set(-0.8, 0, 0.48);
    armL.userData.elbow.rotation.x = -0.45;
    armR.rotation.set(-0.95, 0, -0.38);
    armR.userData.elbow.rotation.x = -0.2;
    shield(armL.userData.elbow, mats, -0.05, -0.18, 0.09, 0.27, 0.34, 0.08, -0.2, 0.06);
    var lance = node(armR.userData.elbow, 0, -0.17, 0.03, Math.PI / 2.35, 0, -0.12);
    add(lance, cylGeo(0.016, 0.02, 0.78, 10), mats.dark, 0, 0.22, 0);
    add(lance, coneGeo(0.04, 0.16, 12), mats.light, 0, 0.68, 0);
    add(lance, coneGeo(0.07, 0.16, 14), mats.clothLight, 0, 0.48, 0, Math.PI, 0, 0);
    var head = node(rider, 0, 0.43, 0);
    add(head, sphGeo(0.088, 16, 12), mats.light, 0, 0, 0, 0, 0, 0, 0.9, 1.02, 0.95);
    helmet(head, mats, 0.04, true);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    root.userData.horse = horse;
    return root;
  }

  function buildBishop(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.32);
    var body = standingFigure(mats, { robe: true, legY: 0.1, scale: 0.96 });
    root.add(body);
    var armL = body.userData.armL, armR = body.userData.armR, head = body.userData.head;
    armL.rotation.set(-0.62, 0, 0.34);
    armL.userData.elbow.rotation.x = -0.85;
    armR.rotation.set(-0.5, 0, -0.42);
    armR.userData.elbow.rotation.x = -0.65;
    add(head, coneGeo(0.13, 0.3, 20), mats.main, 0, 0.17, -0.01, -0.08, 0, 0, 0.88, 1, 0.62);
    add(head, cylGeo(0.125, 0.135, 0.055, 20), mats.dark, 0, 0.045, 0, 0, 0, 0, 0.9, 1, 0.72);
    add(head, boxGeo(0.035, 0.2, 0.014), mats.light, 0, 0.18, 0.072, -0.08, 0, 0);
    add(head, boxGeo(0.11, 0.032, 0.014), mats.light, 0, 0.2, 0.078, -0.08, 0, 0);
    add(head, sphGeo(0.028, 10, 8), mats.gem, 0, 0.2, 0.09);
    add(head, coneGeo(0.07, 0.2, 12), mats.dark, 0, -0.13, 0.055, Math.PI, 0, 0, 0.8, 1, 0.65);
    var staff = node(body, 0.27, 0.12, 0.14);
    add(staff, cylGeo(0.018, 0.022, 0.78, 12), mats.dark, 0, 0.39, 0);
    add(staff, torusGeo(0.085, 0.02, Math.PI * 1.65), mats.light, 0, 0.84, 0, 0, 0, -0.5);
    add(staff, sphGeo(0.035, 12, 10), mats.gem, 0.025, 0.84, 0);
    add(staff, coneGeo(0.035, 0.1, 12), mats.light, 0, 0.03, 0, Math.PI, 0, 0);
    add(body, boxGeo(0.16, 0.2, 0.045), mats.clothLight, -0.2, 0.48, 0.16, -0.25, 0.35, 0.12);
    add(body, boxGeo(0.025, 0.13, 0.012), mats.light, -0.215, 0.49, 0.19, -0.25, 0.35, 0.12);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    root.userData.staff = staff;
    return root;
  }

  function crown(parent, mats, y, r, points, tall) {
    var g = node(parent, 0, y, 0);
    add(g, cylGeo(r, r * 1.06, 0.07, 20), mats.light, 0, 0, 0);
    add(g, torusGeo(r * 0.98, 0.014), mats.dark, 0, -0.035, 0, Math.PI / 2, 0, 0);
    for (var i = 0; i < points; i++) {
      var a = i / points * Math.PI * 2;
      var x = Math.sin(a) * r * 0.92, z = Math.cos(a) * r * 0.92;
      add(g, coneGeo(0.026, tall, 8), mats.light, x, 0.035 + tall / 2, z);
      add(g, sphGeo(0.02, 10, 8), i % 2 ? mats.gem : mats.main, x, 0.055 + tall, z);
    }
    add(g, sphGeo(0.032, 12, 10), mats.gem, 0, 0.01, r * 1.02, 0, 0, 0, 1, 1, 0.55);
    return g;
  }

  function buildQueen(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.33);
    var body = standingFigure(mats, { robe: true, legY: 0.1, scale: 1.02 });
    root.add(body);
    add(body, coneGeo(0.24, 0.58, 20), mats.cloth, 0, 0.42, -0.13, 0.16, 0, 0, 1, 1, 0.5);
    var armL = body.userData.armL, armR = body.userData.armR, head = body.userData.head;
    armL.rotation.set(-0.72, -0.35, 0.18);
    armL.userData.elbow.rotation.set(-1.05, 0, -0.35);
    armR.rotation.set(-0.72, 0.35, -0.18);
    armR.userData.elbow.rotation.set(-1.05, 0, 0.35);
    add(body, sphGeo(0.045, 12, 10), mats.light, 0, 0.62, 0.24, 0, 0, 0, 0.8, 1.25, 0.8);
    add(body, coneGeo(0.11, 0.34, 16), mats.dark, 0, 0.78, -0.09, 0.18, 0, 0, 0.9, 1, 0.62);
    crown(head, mats, 0.105, 0.105, 7, 0.11);
    add(head, torusGeo(0.075, 0.012), mats.light, 0, -0.075, 0.045, Math.PI / 2.4, 0, 0);
    add(head, sphGeo(0.03, 12, 10), mats.gem, 0, -0.12, 0.105, 0, 0, 0, 0.8, 1.25, 0.55);
    root.userData.body = body;
    root.userData.weaponArm = armR;
    root.userData.otherArm = armL;
    root.userData.head = head;
    return root;
  }

  function buildKing(mats) {
    var root = new THREE.Group();
    octBase(root, mats, 0.35);
    var body = standingFigure(mats, { robe: false, legY: 0.12, scale: 1.06 });
    root.add(body);
    add(body, coneGeo(0.3, 0.72, 20), mats.cloth, 0, 0.48, -0.16, 0.13, 0, 0, 1.05, 1, 0.48);
    add(body, boxGeo(0.42, 0.07, 0.05), mats.clothLight, 0, 0.78, -0.13, 0.2, 0, 0);
    var armL = body.userData.armL, armR = body.userData.armR, head = body.userData.head;
    armL.rotation.set(-0.58, -0.28, 0.22);
    armL.userData.elbow.rotation.set(-0.72, 0, -0.3);
    armR.rotation.set(-0.58, 0.28, -0.22);
    armR.userData.elbow.rotation.set(-0.72, 0, 0.3);
    var sw = sword(body, mats, 0.52, 0.06);
    sw.position.set(0, 0.28, 0.25);
    sw.rotation.x = 0.04;
    add(body, sphGeo(0.045, 12, 10), mats.dark, 0, 0.43, 0.255);
    add(body, sphGeo(0.045, 12, 10), mats.dark, 0, 0.52, 0.255);
    crown(head, mats, 0.11, 0.115, 8, 0.14);
    add(head, coneGeo(0.085, 0.24, 14), mats.dark, 0, -0.14, 0.045, Math.PI, 0, 0, 0.85, 1, 0.7);
    add(head, boxGeo(0.15, 0.035, 0.03), mats.dark, 0, 0.015, 0.09);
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
    var targetHeights = { p: 0.62, n: 0.85, b: 0.95, r: 0.9, q: 1.1, k: 1.2 };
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
      var bob = Math.sin(t * 1.7 + phase) * 0.008;
      if (opts.moving) bob = Math.abs(Math.sin(t * 7 + phase)) * 0.045;
      if (opts.selected) bob = Math.abs(Math.sin(t * 4.2 + phase)) * 0.055;
      body.position.y = rest.y + bob;
      body.rotation.y = Math.sin(t * 0.7 + phase) * (opts.selected ? 0.16 : 0.045);
      body.rotation.x = opts.moving ? 0.08 + Math.sin(t * 7 + phase) * 0.035 : 0;
      if (attackPhase != null) {
        body.rotation.y = Math.sin(attackPhase * Math.PI) * 0.42;
        body.rotation.x = Math.sin(attackPhase * Math.PI) * 0.16;
        body.position.z = rest.z + Math.sin(attackPhase * Math.PI) * 0.1;
      } else {
        body.position.z = rest.z;
      }
    }
    if (weapon && weapon.userData.restRotation) {
      var wr = weapon.userData.restRotation;
      weapon.rotation.x = wr.x + Math.sin(t * 1.9 + phase) * 0.045;
      weapon.rotation.z = wr.z + Math.cos(t * 1.5 + phase) * 0.03;
      if (opts.selected) weapon.rotation.x = wr.x - 0.38 + Math.sin(t * 4.2 + phase) * 0.08;
      if (attackPhase != null) {
        var wind = attackPhase < 0.35
          ? -attackPhase / 0.35
          : -1 + (attackPhase - 0.35) / 0.65 * 2.15;
        weapon.rotation.x = wr.x + wind * 1.25;
        weapon.rotation.z = wr.z - Math.sin(attackPhase * Math.PI) * 0.35;
      }
    }
    if (other && other.userData.restRotation) {
      var or = other.userData.restRotation;
      other.rotation.x = or.x + Math.cos(t * 1.6 + phase) * 0.04;
      if (attackPhase != null) other.rotation.x = or.x + Math.sin(attackPhase * Math.PI) * 0.45;
    }
    if (head && head.userData.restRotation) {
      var hr = head.userData.restRotation;
      head.rotation.y = hr.y + Math.sin(t * 0.85 + phase) * 0.09;
      head.rotation.x = hr.x + Math.sin(t * 1.3 + phase) * 0.025;
      if (opts.selected) head.rotation.x = hr.x - 0.08;
    }
    if (group.userData.horse) {
      group.userData.horse.rotation.z = Math.sin(t * (opts.moving ? 7 : 1.8) + phase) * (opts.moving ? 0.045 : 0.012);
    }
    if (group.userData.staff) {
      group.userData.staff.rotation.z = Math.sin(t * 1.4 + phase) * 0.025;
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
      rock: std(0x4c423c, 1),
      rockLight: std(0x71645a, 1),
      dark: std(0x20262c, 0.95),
      gold: std(0xa9823d, 0.42, 0.75),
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
