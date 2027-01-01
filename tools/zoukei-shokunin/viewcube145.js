/* ビューキューブ（3D・B-Rep共通）
   面クリックでその方向の視点、辺・角クリックで斜め視点、
   ドラッグで回転、周りのリング（東西南北）で水平回転、ホームで初期視点。
   現在の視点に合わせてキューブの向きも連動します。 */
(function () {
  "use strict";
  var SIZE = 156, C = SIZE / 2, S = 30, RING_R = 64;
  var isBrep = !!document.getElementById("view-cube-wrap") || /brep/.test(location.pathname);
  /* 面の定義（法線は各モードのワールド座標） */
  var FACES = isBrep ? [
    { key: "top",    label: "上", n: [0, 0, 1],  color: "#7fb0ff" },
    { key: "bottom", label: "下", n: [0, 0, -1], color: "#4a5f8a" },
    { key: "front",  label: "前", n: [0, -1, 0], color: "#5fc98a" },
    { key: "back",   label: "後", n: [0, 1, 0],  color: "#3d7a55" },
    { key: "right",  label: "右", n: [1, 0, 0],  color: "#e08a4c" },
    { key: "left",   label: "左", n: [-1, 0, 0], color: "#9a5c30" }
  ] : [
    { key: "top",    label: "上", n: [0, 1, 0],  color: "#7fb0ff" },
    { key: "bottom", label: "下", n: [0, -1, 0], color: "#4a5f8a" },
    { key: "front",  label: "前", n: [0, 0, 1],  color: "#5fc98a" },
    { key: "back",   label: "後", n: [0, 0, -1], color: "#3d7a55" },
    { key: "right",  label: "右", n: [1, 0, 0],  color: "#e08a4c" },
    { key: "left",   label: "左", n: [-1, 0, 0], color: "#9a5c30" }
  ];
  var UP = isBrep ? [0, 0, 1] : [0, 1, 0];
  /* 方位（リング）: 北=後ろ方向、東=右、南=前、西=左 */
  var COMPASS = isBrep ? [
    { label: "北", v: [0, 1, 0] }, { label: "東", v: [1, 0, 0] },
    { label: "南", v: [0, -1, 0] }, { label: "西", v: [-1, 0, 0] }
  ] : [
    { label: "北", v: [0, 0, -1] }, { label: "東", v: [1, 0, 0] },
    { label: "南", v: [0, 0, 1] }, { label: "西", v: [-1, 0, 0] }
  ];
  function sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
  function dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
  function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }

  /* ---------- カメラ取得・設定（モード別） ---------- */
  function getCam() {
    if (isBrep) {
      try { var q = window.__brepTest.qrc(); return { pos: q.camPos, tgt: q.target }; }
      catch (e) { return null; }
    }
    try {
      if (typeof activeCamera !== "undefined" && typeof orbit !== "undefined")
        return { pos: activeCamera.position.toArray(), tgt: orbit.target.toArray() };
    } catch (e) {}
    return null;
  }
  function setDir(dir) {
    var d = norm(dir.slice());
    if (Math.abs(dot(d, UP)) > 0.999) d = norm([d[0] + 0.001, d[1] + 0.001, d[2]]);
    if (isBrep) {
      if (window.__brepTest && window.__brepTest.setCamDir) window.__brepTest.setCamDir(d);
    } else {
      try {
        var dist = activeCamera.position.distanceTo(orbit.target) || 135;
        activeCamera.up.set(UP[0], UP[1], UP[2]);
        activeCamera.position.copy(orbit.target)
          .add(new Vector3(d[0], d[1], d[2]).multiplyScalar(dist));
        orbit.update();
      } catch (e) {}
    }
    draw();
  }
  var homeSaved = null, showRing = true;
  try { homeSaved = JSON.parse(localStorage.getItem("vc135-home") || "null"); } catch (e) {}
  function goHome() {
    if (homeSaved && homeSaved.dir) {
      setDir(homeSaved.dir);
      if (homeSaved.fit) fitView();
    } else if (isBrep) { if (window.__brepTest && window.__brepTest.homeView) window.__brepTest.homeView(); }
    else if (typeof window.setStandardView === "function") window.setStandardView("iso");
    if (cv) cv.dataset.lastView = "home";
    draw();
  }
  function fitView() {
    if (isBrep) { if (window.__brepTest && window.__brepTest.fitView) window.__brepTest.fitView(); }
    else { var b = document.getElementById("btn-fit"); if (b) b.click(); }
  }
  function setHomeHere(fit) {
    var c = getCam(); if (!c) return;
    homeSaved = { dir: norm(sub(c.pos, c.tgt)), fit: !!fit };
    try { localStorage.setItem("vc135-home", JSON.stringify(homeSaved)); } catch (e) {}
  }
  /* 視線軸まわりに90度回転（面表示時の回転ボタン） */
  function roll90(sign) {
    var b = basis(); if (!b) return;
    var up = b.up, right = b.right;
    var newUp = sign > 0 ? right.slice() : right.map(function (v) { return -v; });
    if (isBrep) { if (window.__brepTest && window.__brepTest.setCamUp) window.__brepTest.setCamUp(newUp); }
    else {
      try { activeCamera.up.set(newUp[0], newUp[1], newUp[2]); orbit.update(); } catch (e) {}
    }
    draw();
  }
  function currentFace() {
    var c = getCam(); if (!c) return null;
    var d = norm(sub(c.pos, c.tgt));
    for (var i = 0; i < FACES.length; i++)
      if (dot(d, FACES[i].n) > 0.999) return FACES[i];
    return null;
  }
  /* 現在の視点方向を方位角・仰角で回す（ドラッグ／リング用） */
  function rotateBy(dAz, dPol) {
    var c = getCam(); if (!c) return;
    var d = norm(sub(c.pos, c.tgt));
    var horiz = isBrep ? [d[0], d[1]] : [d[0], d[2]];
    var az = Math.atan2(horiz[1], horiz[0]) + dAz;
    var pol = Math.acos(Math.max(-1, Math.min(1, dot(d, UP))));
    pol = Math.max(0.05, Math.min(Math.PI - 0.05, pol + dPol));
    var sp = Math.sin(pol), cp = Math.cos(pol);
    var nd = isBrep
      ? [sp * Math.cos(az), sp * Math.sin(az), cp]
      : [sp * Math.cos(az), cp, sp * Math.sin(az)];
    setDir(nd);
  }

  /* ---------- 投影 ---------- */
  function basis() {
    var c = getCam(); if (!c) return null;
    var viewDir = norm(sub(c.pos, c.tgt));          /* 注視点→カメラ */
    var upHint = Math.abs(dot(viewDir, UP)) > 0.98
      ? (isBrep ? [0, 1, 0] : [0, 0, -1]) : UP;
    var right = norm(cross(upHint, viewDir));
    var up = cross(viewDir, right);
    return { viewDir: viewDir, right: right, up: up };
  }
  function proj(b, p) {
    return { x: C + dot(p, b.right) * S, y: C - dot(p, b.up) * S, z: dot(p, b.viewDir) };
  }
  var CORNERS = [];
  [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b2) { [-1, 1].forEach(function (c2) {
    CORNERS.push(isBrep ? [a, b2, c2] : [a, c2, b2]);
  }); }); });
  function faceCorners(f) {
    return CORNERS.filter(function (p) { return dot(p, f.n) > 0.5; });
  }
  function orderPoly(pts, center) {
    return pts.slice().sort(function (a, b2) {
      return Math.atan2(a.y - center.y, a.x - center.x) -
             Math.atan2(b2.y - center.y, b2.x - center.x);
    });
  }
  function layout() {
    var b = basis(); if (!b) return null;
    var faces = FACES.map(function (f) {
      var cen = proj(b, f.n);
      var poly = orderPoly(faceCorners(f).map(function (p) { return proj(b, p); }), cen);
      return { f: f, cx: cen.x, cy: cen.y, z: cen.z, poly: poly,
               visible: dot(f.n, b.viewDir) > 0.02 };
    }).filter(function (x) { return x.visible; })
      .sort(function (a, b2) { return a.z - b2.z; });
    var corners = CORNERS.map(function (p) {
      var q = proj(b, p); return { p: p, x: q.x, y: q.y, z: q.z };
    }).filter(function (q) { return q.z > 0.1; });
    var edges = [];
    for (var i = 0; i < CORNERS.length; i++) for (var j = i + 1; j < CORNERS.length; j++) {
      var a = CORNERS[i], b2 = CORNERS[j];
      var diff = [0, 1, 2].filter(function (k) { return a[k] !== b2[k]; });
      if (diff.length !== 1) continue;
      var mid = [(a[0]+b2[0])/2, (a[1]+b2[1])/2, (a[2]+b2[2])/2];
      if (dot(norm(mid), b.viewDir) <= 0.05) continue;
      var pa = proj(b, a), pb = proj(b, b2);
      edges.push({ mid: mid, x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y });
    }
    var compass = COMPASS.map(function (cp) {
      var x = dot(cp.v, b.right), y = dot(cp.v, b.up);
      var l = Math.hypot(x, y) || 1;
      return { label: cp.label, v: cp.v,
               x: C + x / l * RING_R, y: C - y / l * RING_R };
    });
    return { faces: faces, corners: corners, edges: edges, compass: compass };
  }

  /* ---------- 描画 ---------- */
  var cv = null, ctx = null, hover = null;
  function draw() {
    if (!ctx) return;
    var L = layout(); if (!L) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    /* リング */
    if (showRing) {
    ctx.beginPath(); ctx.arc(C, C, RING_R, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(140,155,180,0.55)"; ctx.lineWidth = 10; ctx.stroke();
    ctx.beginPath(); ctx.arc(C, C, RING_R, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(90,105,135,0.8)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    L.compass.forEach(function (cp) {
      ctx.fillStyle = hover === "ring:" + cp.label ? "#ffd166" : "#cfdcff";
      ctx.fillText(cp.label, cp.x, cp.y);
    });
    }
    /* 面（色付き） */
    L.faces.forEach(function (x) {
      ctx.beginPath();
      x.poly.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
      ctx.closePath();
      ctx.fillStyle = hover === x.f.key ? "#ffd166" : x.f.color;
      ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(10,16,32,0.85)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#0c1226"; ctx.font = "bold 15px sans-serif";
      ctx.fillText(x.f.label, x.cx, x.cy);
    });
    /* 角の小さな四角（斜め視点の目印） */
    L.corners.forEach(function (q) {
      ctx.fillStyle = hover === "corner" ? "#ffd166" : "rgba(220,232,255,0.9)";
      ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
      ctx.strokeStyle = "rgba(10,16,32,0.8)"; ctx.lineWidth = 1;
      ctx.strokeRect(q.x - 3, q.y - 3, 6, 6);
    });
  }

  /* ---------- 当たり判定 ---------- */
  function pointInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi))
        inside = !inside;
    }
    return inside;
  }
  function distSeg(x, y, e) {
    var dx = e.x2 - e.x1, dy = e.y2 - e.y1, l2 = dx*dx + dy*dy || 1;
    var t = Math.max(0, Math.min(1, ((x - e.x1) * dx + (y - e.y1) * dy) / l2));
    return Math.hypot(x - (e.x1 + t * dx), y - (e.y1 + t * dy));
  }
  function pick(x, y) {
    var L = layout(); if (!L) return null;
    var r = Math.hypot(x - C, y - C);
    if (showRing && r > RING_R - 9 && r < RING_R + 11) {
      var best = null, bd = 1e9;
      L.compass.forEach(function (cp) {
        var d = Math.hypot(x - cp.x, y - cp.y);
        if (d < bd) { bd = d; best = cp; }
      });
      return { type: "ring", label: best.label, v: best.v };
    }
    var i, q;
    for (i = 0; i < L.corners.length; i++) {
      q = L.corners[i];
      if (Math.hypot(x - q.x, y - q.y) <= 9)
        return { type: "corner", dir: norm(q.p.slice()) };
    }
    var faces = L.faces.slice().sort(function (a, b) { return b.z - a.z; });
    var face = null;
    for (i = 0; i < faces.length; i++)
      if (pointInPoly(x, y, faces[i].poly)) { face = faces[i]; break; }
    var edge = null, ed = 1e9;
    L.edges.forEach(function (e) {
      var d = distSeg(x, y, e); if (d < ed) { ed = d; edge = e; }
    });
    if (edge && ed <= 6 && (!face || Math.hypot(x - face.cx, y - face.cy) > 16))
      return { type: "edge", dir: norm(edge.mid.slice()) };
    if (face) return { type: "face", key: face.f.key, dir: face.f.n.slice() };
    return null;
  }

  /* ---------- 配置・操作 ---------- */
  function init() {
    var oldWrap = document.getElementById(isBrep ? "view-cube-wrap" : "nx-viewcube-wrap");
    var host = isBrep ? document.getElementById("viewport")
                      : (oldWrap && oldWrap.parentElement);
    if (!host || document.getElementById("vc135-wrap")) return;
    var wrap = document.createElement("div");
    wrap.id = "vc135-wrap";
    wrap.style.cssText = "position:absolute;right:10px;top:10px;z-index:100070;" +
      "width:" + SIZE + "px;height:" + SIZE + "px;user-select:none;-webkit-user-select:none;" +
      "touch-action:none";
    cv = document.createElement("canvas");
    cv.id = "vc135"; cv.width = SIZE; cv.height = SIZE;
    cv.title = "ビューキューブ：面クリックでその方向から見る／辺・角で斜め視点／" +
               "ドラッグで回転／周りのリングで水平回転";
    cv.style.cssText = "display:block;cursor:pointer";
    var home = document.createElement("button");
    home.id = "vc135-home"; home.type = "button"; home.textContent = "⌂";
    home.title = "ホーム（初期視点）に戻る";
    home.style.cssText = "position:absolute;left:0;top:0;width:26px;height:26px;z-index:2;" +
      "cursor:pointer;font-size:16px;line-height:1;border-radius:7px;" +
      "background:rgba(16,22,40,.92);color:#cfdcff;border:1px solid #35508c";
    home.addEventListener("click", goHome);
    wrap.appendChild(cv); wrap.appendChild(home);
    /* 旧い丸い軸ギズモは消す（ビューキューブの後ろに黒丸が残るため） */
    var gizmo = document.getElementById("gizmo-canvas");
    if (gizmo) {
      gizmo.style.display = "none";
      if (gizmo.parentElement) gizmo.parentElement.style.display = "none";
    }
    /* 旧キューブは隠す（B-Repの軸表示は残す） */
    if (oldWrap) {
      var axis = document.getElementById("axis-indicator");
      oldWrap.style.display = "none";
      if (axis) { axis.style.cssText = "display:block;margin:2px auto 0";
                  wrap.appendChild(axis); wrap.style.height = "auto"; }
    }
    host.appendChild(wrap);
    ctx = cv.getContext("2d");

    var drag = null;
    function pos(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * SIZE / r.width,
               y: (e.clientY - r.top) * SIZE / r.height };
    }
    cv.addEventListener("pointerdown", function (e) { e.stopPropagation();
      var p = pos(e);
      drag = { x: e.clientX, y: e.clientY, moved: 0,
               ring: Math.hypot(p.x - C, p.y - C) > RING_R - 12,
               ang: Math.atan2(p.y - C, p.x - C) };
      cv.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    cv.addEventListener("pointermove", function (e) { e.stopPropagation();
      var p = pos(e);
      if (!drag) {
        var hit = pick(p.x, p.y);
        var key = hit ? (hit.type === "face" ? hit.key
                        : hit.type === "ring" ? "ring:" + hit.label : hit.type) : null;
        if (key !== hover) { hover = key; draw(); }
        cv.style.cursor = hit ? "pointer" : "default";
        return;
      }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved <= 4) return;
      if (drag.ring) {
        var ang = Math.atan2(p.y - C, p.x - C);
        var da = ang - drag.ang;
        if (da > Math.PI) da -= Math.PI * 2;
        if (da < -Math.PI) da += Math.PI * 2;
        drag.ang = ang;
        rotateBy(-da, 0);            /* リングは水平回転のみ */
      } else {
        rotateBy(-dx * 0.01, dy * 0.01);
      }
      drag.x = e.clientX; drag.y = e.clientY;
    });
    cv.addEventListener("pointerup", function (e) { e.stopPropagation();
      var wasDrag = drag && drag.moved > 4;
      drag = null;
      if (wasDrag) { cv.dataset.lastView = "drag"; return; }
      var p = pos(e), hit = pick(p.x, p.y);
      if (!hit) return;
      if (hit.type === "ring") {
        /* その方位が手前に来るよう水平回転（仰角は維持） */
        var c = getCam(); if (!c) return;
        var d = norm(sub(c.pos, c.tgt));
        var pol = Math.acos(Math.max(-1, Math.min(1, dot(d, UP))));
        var sp = Math.sin(pol), cp2 = Math.cos(pol);
        setDir([hit.v[0] * sp + UP[0] * cp2,
                hit.v[1] * sp + UP[1] * cp2,
                hit.v[2] * sp + UP[2] * cp2]);
        cv.dataset.lastView = "ring:" + hit.label;
      } else {
        setDir(hit.dir);
        cv.dataset.lastView = hit.type === "face" ? hit.key : hit.type;
      }
    });
    cv.addEventListener("pointerleave", function () { hover = null; draw(); });

    /* 面表示のときだけ出る操作ボタン（隣の面へ／90度回転） */
    var ctrl = document.createElement("div");
    ctrl.id = "vc135-ctrl";
    ctrl.style.cssText = "position:absolute;left:0;right:0;bottom:-30px;display:none;" +
      "justify-content:center;gap:4px;z-index:2";
    function mkBtn(label, title, fn) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = label; b.title = title;
      b.style.cssText = "width:26px;height:24px;cursor:pointer;font-size:13px;line-height:1;" +
        "border-radius:6px;background:rgba(16,22,40,.92);color:#cfdcff;border:1px solid #35508c";
      b.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
      ctrl.appendChild(b); return b;
    }
    function adjacent(sign) {
      var f = currentFace(); if (!f) return;
      var b = basis(); if (!b) return;
      var axis = sign === "left" || sign === "right" ? b.up : b.right;
      var ang = (sign === "right" || sign === "up") ? -Math.PI / 2 : Math.PI / 2;
      var d = f.n, cos = Math.cos(ang), sin = Math.sin(ang);
      var nd = [0, 1, 2].map(function (i) {
        return d[i] * cos + cross(axis, d)[i] * sin + axis[i] * dot(axis, d) * (1 - cos);
      });
      setDir(nd);
      if (cv) cv.dataset.lastView = "adjacent";
    }
    mkBtn("◀", "隣の面のビュー（左）", function () { adjacent("left"); });
    mkBtn("▶", "隣の面のビュー（右）", function () { adjacent("right"); });
    mkBtn("▲", "隣の面のビュー（上）", function () { adjacent("up"); });
    mkBtn("▼", "隣の面のビュー（下）", function () { adjacent("down"); });
    mkBtn("⟳", "ビューを時計回りに90度回転", function () { roll90(1); });
    mkBtn("⟲", "ビューを反時計回りに90度回転", function () { roll90(-1); });
    wrap.appendChild(ctrl);

    /* 右クリックメニュー */
    cv.addEventListener("contextmenu", function (e) {
      e.preventDefault(); e.stopPropagation();
      var old = document.getElementById("vc135-menu"); if (old) old.remove();
      var menu = document.createElement("div");
      menu.id = "vc135-menu";
      menu.style.cssText = "position:absolute;right:0;top:" + (SIZE + 34) + "px;z-index:5;" +
        "background:rgba(16,22,40,.97);border:1px solid #35508c;border-radius:8px;" +
        "padding:4px;min-width:230px;box-shadow:0 6px 20px rgba(0,0,0,.5)";
      function item(label, fn) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = label;
        b.style.cssText = "display:block;width:100%;text-align:left;background:none;" +
          "border:none;color:#dfe8ff;padding:7px 9px;cursor:pointer;font-size:12.5px;border-radius:5px";
        b.onmouseenter = function () { b.style.background = "#1d2c56"; };
        b.onmouseleave = function () { b.style.background = "none"; };
        b.addEventListener("click", function (ev) { ev.stopPropagation(); menu.remove(); fn(); });
        menu.appendChild(b);
      }
      item("現在のビューをホームに設定（拡大率を保持）", function () { setHomeHere(false); });
      item("現在のビューをホームに設定（全体表示に合わせる）", function () { setHomeHere(true); });
      item("ホーム設定を初期に戻す", function () {
        homeSaved = null;
        try { localStorage.removeItem("vc135-home"); } catch (err) {}
      });
      item(showRing ? "オプション：方位リングを隠す" : "オプション：方位リングを表示",
           function () { showRing = !showRing; draw(); });
      wrap.appendChild(menu);
      setTimeout(function () {
        document.addEventListener("pointerdown", function h(ev) {
          if (!menu.contains(ev.target)) { menu.remove();
            document.removeEventListener("pointerdown", h); }
        });
      }, 0);
    });

    var lastKey = "";
    (function loop() {
      requestAnimationFrame(loop);
      var c = getCam(); if (!c) return;
      var key = c.pos.map(function (v) { return v.toFixed(2); }).join(",");
      if (key !== lastKey) { lastKey = key; draw();
        ctrl.style.display = currentFace() ? "flex" : "none"; }
    })();
    draw();
    window.__viewCube135 = {
      go: function (key) {
        var f = FACES.filter(function (x) { return x.key === key; })[0];
        if (f) { setDir(f.n); cv.dataset.lastView = key; return true; }
        if (key === "home") { goHome(); return true; }
        return false;
      },
      faceCenters: function () {
        var L = layout(), out = {};
        if (L) L.faces.forEach(function (x) { out[x.f.key] = { x: x.cx, y: x.cy }; });
        return out;
      },
      corners: function () {
        var L = layout();
        return L ? L.corners.map(function (q) { return { x: q.x, y: q.y, dir: q.p }; }) : [];
      },
      compass: function () {
        var L = layout();
        return L ? L.compass.map(function (c) { return { label: c.label, x: c.x, y: c.y }; }) : [];
      },
      camDir: function () {
        var c = getCam();
        return c ? norm(sub(c.pos, c.tgt)) : null;
      }
    };
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 300); });
  else setTimeout(init, 300);
})();
