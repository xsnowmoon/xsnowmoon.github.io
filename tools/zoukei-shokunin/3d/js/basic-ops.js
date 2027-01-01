/* 基本操作（3D側）
   ツール：Space選択 L線 R長方形 C円 A円弧 Pプッシュ/プル M移動 E消しゴム（多角形はリボン）
   視点：左ドラッグ（空き・立体とも）／Alt+左ドラッグ＝回転（描画中も可）、
         Shift+左ドラッグ／右ドラッグ＝パン、ホイール回転／+・-キー＝ズーム、
         Ctrl+左ドラッグ＝範囲選択。
           Q回転 Bペイント Tメジャー O回して見る H画面を動かす
           G部品にする Shift+Gグループ化 S拡大縮小
   測定ボックス（画面右下）：動かした直後に数値を打ってEnterで寸法確定。
   軸推定：X=赤 Y=緑 Z=青。矢印キーで軸固定（→赤 ↑緑 ←青 ↓解除）。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast(m, e) { if (typeof showToast === "function") showToast(m, !!e); }
  var AXIS = {
    x: { v: null, color: 0xef4444, css: "#ef4444", label: "赤軸（X）" },
    y: { v: null, color: 0x22c55e, css: "#22c55e", label: "緑軸（Y）" },
    z: { v: null, color: 0x3b82f6, css: "#3b82f6", label: "青軸（Z）" }
  };
  var tool = "select";
  var phase = 0;               /* 0=待機 1=1点目済み/操作中 */
  var startPt = null, curPt = null, plane = null, chain = [];
  var axisLock = null, axisHit = null;
  var preview = null, guideGroup = null, guides = [];
  var pp = null;               /* プッシュ/プル中の情報 */
  var mv = null;               /* 移動中の情報 */
  var lastOp = null;           /* 直後の数値入力で直せる操作 */
  var paintColor = "#f59e0b";
  var dragStart = null, erasing = false, viewDrag = null;
  var measureEl = null, measureLabel = null, measureInput = null, guideEl = null, paletteEl = null;
  var dimChipEl = null, polyBarEl = null, polySidesEl = null, polySides = 6, lastClient = null;
  /* 選択フィルター（ボディ／面／辺／頂点）と面選択 */
  var selFilter = "body", selSub = null, subHighlight = null, selDown = null;
  var filterEl = null, faceBarEl = null, facePlanePending = null;
  var rr = null;               /* 回転長方形の途中状態 {p1,p2,dir,perp,len} */
  var panelEl = null;          /* 使い方ナビ等の小パネル */

  function V3(x, y, z) { return new Vector3(x, y, z); }
  function axisVec(k) { return k === "x" ? V3(1, 0, 0) : k === "y" ? V3(0, 1, 0) : V3(0, 0, 1); }
  function fmt(v) { return String(Math.round(v * 100) / 100); }
  function bodies() {
    return (typeof getTopLevelBodies === "function" ? getTopLevelBodies() : [])
      .filter(function (n) { return n.visible !== false && n.mesh.visible; });
  }
  function nodeById(id) { return typeof findNodeById === "function" ? findNodeById(id) : null; }
  function history() { if (typeof saveHistorySnapshot === "function") saveHistorySnapshot(); }
  function refreshUI() {
    if (typeof updateOutlinerUI === "function") updateOutlinerUI();
    if (typeof updateInspectorUI === "function") updateInspectorUI();
    if (typeof updateStats === "function") updateStats();
  }

  /* ---------- 画面部品（案内・測定ボックス・ペイント色） ---------- */
  function buildUI() {
    var cont = $("viewport-container");
    if (!cont) return;
    if (getComputedStyle(cont).position === "static") cont.style.position = "relative";
    guideEl = document.createElement("div");
    guideEl.id = "basic-ops-guide";
    guideEl.style.cssText = "position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:60;" +
      "background:rgba(16,24,48,.95);color:#e8eeff;border:1px solid #46579f;border-radius:999px;" +
      "padding:7px 20px;font-size:14px;font-weight:700;box-shadow:0 6px 22px rgba(0,0,0,.45);" +
      "pointer-events:none;display:none;white-space:nowrap;max-width:96%";
    cont.appendChild(guideEl);
    measureEl = document.createElement("div");
    measureEl.id = "basic-measure";
    measureEl.style.cssText = "position:absolute;right:14px;bottom:14px;z-index:60;display:flex;gap:8px;" +
      "align-items:center;background:rgba(11,16,32,.96);color:#e8eeff;border:1px solid #46579f;" +
      "border-radius:10px;padding:7px 10px;font-size:13px;box-shadow:0 8px 28px rgba(0,0,0,.5)";
    measureEl.innerHTML = "<span id='basic-measure-label' style='color:#93c5fd;font-weight:700;white-space:nowrap'>測定</span>" +
      "<input id='basic-measure-input' type='text' autocomplete='off' spellcheck='false' " +
      "style='width:150px;padding:6px 8px;border-radius:7px;border:1px solid #46579f;background:#0b1020;" +
      "color:#fff;font-size:15px;text-align:right' placeholder='数値 + Enter'>" +
      "<span style='color:#94a3b8'>mm</span>";
    cont.appendChild(measureEl);
    measureLabel = measureEl.querySelector("#basic-measure-label");
    measureInput = measureEl.querySelector("#basic-measure-input");
    measureInput.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); applyMeasure(measureInput.value); }
      else if (e.key === "Escape") { e.preventDefault(); measureInput.blur(); cancelPhase(); }
    });
    measureInput.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    paletteEl = document.createElement("div");
    paletteEl.id = "basic-paint-palette";
    paletteEl.style.cssText = "position:absolute;right:14px;bottom:64px;z-index:60;display:none;gap:6px;" +
      "align-items:center;background:rgba(11,16,32,.96);border:1px solid #46579f;border-radius:10px;padding:7px 10px";
    var colors = ["#f59e0b", "#ef4444", "#22c55e", "#3b82f6", "#a855f7", "#ec4899",
      "#f8fafc", "#94a3b8", "#78350f", "#0f172a", "#facc15", "#14b8a6"];
    paletteEl.innerHTML = "<span style='color:#93c5fd;font-size:13px;font-weight:700'>色</span>" +
      colors.map(function (c) {
        return "<button type='button' data-paint='" + c + "' title='" + c + "' style='width:24px;height:24px;" +
          "border-radius:6px;border:2px solid " + (c === paintColor ? "#fff" : "#334155") +
          ";background:" + c + ";cursor:pointer;padding:0'></button>";
      }).join("") +
      "<input type='color' id='basic-paint-color' value='" + paintColor +
      "' style='width:34px;height:26px;padding:0;border:0;background:transparent;cursor:pointer'>";
    cont.appendChild(paletteEl);
    paletteEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    paletteEl.querySelectorAll("[data-paint]").forEach(function (b) {
      b.addEventListener("click", function () { setPaintColor(b.dataset.paint); });
    });
    paletteEl.querySelector("#basic-paint-color").addEventListener("input", function (e) {
      setPaintColor(e.target.value);
    });
    dimChipEl = document.createElement("div");
    dimChipEl.id = "basic-dim-chip";
    dimChipEl.style.cssText = "position:absolute;z-index:61;pointer-events:none;display:none;" +
      "background:#fff;color:#123;border:1px solid #38bdf8;border-radius:6px;padding:2px 9px;" +
      "font-size:13px;font-weight:700;white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.4)";
    cont.appendChild(dimChipEl);
    polyBarEl = document.createElement("div");
    polyBarEl.id = "basic-poly-bar";
    polyBarEl.style.cssText = "position:absolute;right:14px;bottom:64px;z-index:60;display:none;gap:8px;" +
      "align-items:center;background:rgba(11,16,32,.96);color:#e8eeff;border:1px solid #46579f;" +
      "border-radius:10px;padding:7px 10px;font-size:13px;box-shadow:0 8px 28px rgba(0,0,0,.5)";
    polyBarEl.innerHTML = "<span style='color:#93c5fd;font-weight:700'>多角形の辺数</span>" +
      "<input id='basic-poly-sides' type='number' min='3' max='64' step='1' value='6' " +
      "style='width:64px;padding:6px 8px;border-radius:7px;border:1px solid #46579f;background:#0b1020;" +
      "color:#fff;font-size:15px;text-align:right'><span style='color:#94a3b8'>角形</span>";
    cont.appendChild(polyBarEl);
    polySidesEl = polyBarEl.querySelector("#basic-poly-sides");
    polyBarEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    /* 選択フィルター：ボディ／面／辺／頂点（選択ツールで効く） */
    filterEl = document.createElement("div");
    filterEl.id = "basic-sel-filter";
    filterEl.style.cssText = "position:absolute;top:56px;left:10px;z-index:60;display:flex;gap:4px;" +
      "align-items:center;background:rgba(11,16,32,.94);color:#e8eeff;border:1px solid #46579f;" +
      "border-radius:10px;padding:5px 8px;font-size:12px;box-shadow:0 6px 20px rgba(0,0,0,.45)";
    filterEl.innerHTML = "<span style='color:#93c5fd;font-weight:700'>選択</span>" +
      [["body", "ボディ"], ["face", "面"], ["edge", "辺"], ["vertex", "頂点"]].map(function (p) {
        return "<button type='button' data-selfilter='" + p[0] + "' style='padding:4px 10px;" +
          "border-radius:999px;border:1px solid #46579f;cursor:pointer;font-size:12px;" +
          "background:" + (p[0] === selFilter ? "#2563eb" : "transparent") +
          ";color:#fff'>" + p[1] + "</button>";
      }).join("");
    cont.appendChild(filterEl);
    filterEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    filterEl.querySelectorAll("[data-selfilter]").forEach(function (b) {
      b.addEventListener("click", function () { setSelFilter(b.dataset.selfilter); });
    });
    /* 面／辺／頂点を選択したときの上部バー */
    faceBarEl = document.createElement("div");
    faceBarEl.id = "basic-face-bar";
    faceBarEl.style.cssText = "position:absolute;top:54px;left:50%;transform:translateX(-50%);z-index:62;" +
      "display:none;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:96%;" +
      "background:rgba(16,24,48,.97);color:#e8eeff;border:1px solid #ff9f43;border-radius:12px;" +
      "padding:8px 14px;font-size:13px;box-shadow:0 6px 24px rgba(0,0,0,.45)";
    cont.appendChild(faceBarEl);
    faceBarEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    polySidesEl.addEventListener("input", function () {
      var v = parseInt(polySidesEl.value, 10);
      if (!(v >= 3 && v <= 64)) return;
      polySides = v;
      if (tool === "polygon" && phase === 1) drawPreview();
      else if (lastOp && lastOp.kind === "polygon") {
        var node = nodeById(lastOp.nodeId), meta = metaOf(node);
        if (node && meta) {
          history(); meta.sides = v; applyBasicGeometry(node, meta); history(); refreshUI();
          toast(v + "角形に直しました");
        }
      } else if (tool === "polygon") guide("多角形（" + v + "角形）：中心をクリックしてください");
    });
  }
  function setDimChip(text) {
    if (!dimChipEl) return;
    if (!text) { dimChipEl.style.display = "none"; if (typeof clearDimLabels === "function") clearDimLabels(); return; }
    if (!lastClient) { dimChipEl.style.display = "none"; return; }
    var cont = $("viewport-container");
    var rect = cont ? cont.getBoundingClientRect() : { left: 0, top: 0 };
    dimChipEl.textContent = text;
    dimChipEl.style.left = (lastClient.x - rect.left + 16) + "px";
    dimChipEl.style.top = (lastClient.y - rect.top + 16) + "px";
    dimChipEl.style.display = "";
  }
  function setPaintColor(c) {
    paintColor = c;
    if (!paletteEl) return;
    paletteEl.querySelectorAll("[data-paint]").forEach(function (b) {
      b.style.borderColor = b.dataset.paint === c ? "#fff" : "#334155";
    });
    var inp = paletteEl.querySelector("#basic-paint-color");
    if (inp && inp.value !== c) inp.value = c;
  }
  function guide(text, axisKey) {
    if (!guideEl) return;
    if (!text) { guideEl.style.display = "none"; return; }
    guideEl.innerHTML = "";
    if (axisKey && AXIS[axisKey]) {
      var dot = document.createElement("span");
      dot.style.cssText = "display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;background:" + AXIS[axisKey].css;
      guideEl.appendChild(dot);
    }
    guideEl.appendChild(document.createTextNode(text));
    guideEl.style.display = "";
  }
  function setMeasure(label, value) {
    if (!measureEl) return;
    if (label) measureLabel.textContent = label;
    if (value != null && document.activeElement !== measureInput) measureInput.value = value;
  }
  function measureContext() {
    if (phase >= 1) return tool;
    if (lastOp) return lastOp.kind;
    var bf = window.__basicFlow && window.__basicFlow.state();
    if (bf && bf.phase === "pull-ready") return "basicflow";
    return null;
  }

  /* ---------- 視点（左/Alt+左=回転、Shift+左/右=パン、ホイール/+・-=ズーム） ---------- */
  function setupView() {
    try {
      if (typeof orbit !== "undefined" && orbit && orbit.mouseButtons) {
        /* 左ドラッグ回転を復活（描画ツール中は basic-ops が左を先取りするので競合しない。
           選択中の空き左ドラッグは範囲選択が先取りし、立体の上では回転する） */
        mouseSig = ""; applyMouseCfg();
      }
    } catch (_) {}
  }

  /* ---------- マウスボタン割り当て（共通設定 theme.js） ---------- */
  var MOUSE_DEFAULT = { left: "draw", altLeft: "orbit", shiftLeft: "pan",
    ctrlLeft: "select", right: "pan", middle: "orbit" };
  var mouseSig = "";
  function mouseCfg() {
    var c = null;
    try { if (window.__okMouse && window.__okMouse.get) c = window.__okMouse.get(); } catch (_) {}
    if (!c) {
      try { c = JSON.parse(localStorage.getItem("oekaki-mouse-v1") || "null"); } catch (_) {}
    }
    var out = {};
    Object.keys(MOUSE_DEFAULT).forEach(function (k) {
      out[k] = c && typeof c[k] === "string" ? c[k] : MOUSE_DEFAULT[k];
    });
    return out;
  }
  function mouseActionFor(e) {
    var c = mouseCfg();
    if (e.button === 2) return c.right;
    if (e.button === 1) return c.middle;
    if (e.ctrlKey || e.metaKey) return c.ctrlLeft;
    if (e.altKey) return c.altLeft;
    if (e.shiftKey) return c.shiftLeft;
    return c.left;
  }
  function mouseHint() {
    var c = mouseCfg();
    var labels = { left: "左ドラッグ", altLeft: "Alt+左ドラッグ", shiftLeft: "Shift+左ドラッグ",
      ctrlLeft: "Ctrl+左ドラッグ", right: "右ドラッグ", middle: "ホイール押し込み" };
    function group(action) {
      return Object.keys(labels).filter(function (k) { return c[k] === action; })
        .map(function (k) { return labels[k]; }).join("／");
    }
    var parts = [];
    var orbitLabels = group("orbit");
    if (c.left === "draw") orbitLabels = "左ドラッグ" + (orbitLabels ? "／" + orbitLabels : "");
    if (orbitLabels) parts.push("回転: " + orbitLabels + "（描画中もキー併用で可）");
    if (group("pan")) parts.push("パン: " + group("pan"));
    parts.push("ズーム: ホイール回転／+・-キー" + (group("zoom") ? "／" + group("zoom") : ""));
    if (group("select")) parts.push("範囲選択: " + group("select"));
    return parts.join(" | ");
  }
  function applyMouseCfg() {
    var c = mouseCfg();
    var sig = JSON.stringify(c);
    if (sig === mouseSig) return c;
    mouseSig = sig;
    try {
      if (typeof orbit !== "undefined" && orbit && orbit.mouseButtons) {
        var map = { orbit: 0, zoom: 1, pan: 2 };
        orbit.mouseButtons.LEFT = c.left === "draw" ? 0 : (map[c.left] != null ? map[c.left] : null);
        orbit.mouseButtons.MIDDLE = map[c.middle] != null ? map[c.middle] : null;
        orbit.mouseButtons.RIGHT = map[c.right] != null ? map[c.right] : null;
        orbit.enableRotate = true; orbit.enablePan = true; orbit.enableZoom = true;
      }
    } catch (_) {}
    var hint = $("status-hint");
    if (hint) hint.title = mouseHint() + " | Space選択 L線 R長方形 C円 A円弧 Pプッシュ/プル M移動 E消しゴム";
    return c;
  }
  window.addEventListener("ok-mouse-change", function () { mouseSig = ""; applyMouseCfg(); });

  /* ---------- レイ・ピック ---------- */
  function rayFromEvent(e) {
    var rect = renderer.domElement.getBoundingClientRect();
    var nd = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1);
    var rc = new Raycaster();
    rc.setFromCamera(nd, activeCamera);
    return rc;
  }
  function pickFace(e) {
    var rc = rayFromEvent(e);
    var list = bodies();
    var hits = [];
    try { hits = rc.intersectObjects(list.map(function (n) { return n.mesh; }), false); } catch (_) {}
    if (!hits.length) return null;
    /* 面に描いた平らな図形は下の面と重なる。ほぼ同じ距離なら
       平らな図形（高さ0）の方を優先し、そのままプルアップできるようにする */
    var chosen = hits[0];
    for (var hi = 1; hi < hits.length; hi++) {
      if (hits[hi].distance - hits[0].distance > 1) break;
      var hn = list.find(function (n) { return n.mesh === hits[hi].object; });
      var hm = hn && hn.params ? hn.params.basic : null;
      if (hm && Math.abs(hm.height || 0) < 0.01) { chosen = hits[hi]; break; }
    }
    var node = list.find(function (n) { return n.mesh === chosen.object; });
    if (!node) return null;
    var normal = null;
    if (chosen.face) {
      normal = chosen.face.normal.clone().transformDirection(chosen.object.matrixWorld).normalize();
    }
    return { node: node, point: chosen.point.clone(), normal: normal, faceIndex: chosen.faceIndex, ray: rc.ray };
  }
  function groundPoint(e, y) {
    var rc = rayFromEvent(e);
    var hit = new Vector3();
    if (!rc.ray.intersectPlane(new Plane(V3(0, 1, 0), -(y || 0)), hit)) return null;
    return hit;
  }
  function snapStep() {
    var chk = $("chk-grid-snap"), sel = $("sel-snap-step");
    if (chk && !chk.checked) return 0;
    var v = sel ? parseFloat(sel.value) : 1;
    return isFinite(v) && v > 0 ? v : 0;
  }
  function snapVal(v) {
    var s = snapStep();
    var r = s ? Math.round(v / s) * s : Math.round(v * 100) / 100;
    return Math.round(r * 10000) / 10000;
  }
  /* 面上の点の絶対座標をグリッドへ寄せる（面から離れないよう法線方向は保つ） */
  function snapOnPlane(pt, N) {
    if (!snapStep()) return pt.clone();
    var snapped = V3(snapVal(pt.x), snapVal(pt.y), snapVal(pt.z));
    return snapped.addScaledVector(N, pt.clone().sub(snapped).dot(N));
  }
  function basisFromNormal(N) {
    var U;
    if (Math.abs(N.y) > 0.9) U = V3(1, 0, 0);
    else U = new Vector3().crossVectors(V3(0, 1, 0), N).normalize();
    var V = new Vector3().crossVectors(N, U).normalize();
    return { U: U, V: V, N: N.clone() };
  }
  function planeFromPick(e) {
    var hit = pickFace(e);
    if (hit && hit.normal) {
      var b = basisFromNormal(hit.normal);
      return { origin: snapOnPlane(hit.point, b.N), U: b.U, V: b.V, N: b.N, node: hit.node };
    }
    var g = groundPoint(e, 0);
    if (!g) return null;
    g.set(snapVal(g.x), 0, snapVal(g.z));
    var b2 = basisFromNormal(V3(0, 1, 0));
    return { origin: g, U: b2.U, V: b2.V, N: b2.N, node: null };
  }
  function planePoint(e, pl) {
    var rc = rayFromEvent(e);
    var hit = new Vector3();
    var p = new Plane().setFromNormalAndCoplanarPoint(pl.N, pl.origin);
    if (!rc.ray.intersectPlane(p, hit)) return null;
    return hit;
  }
  function uvOf(pl, pt) {
    var d = pt.clone().sub(pl.origin);
    return { u: d.dot(pl.U), v: d.dot(pl.V) };
  }
  function ptOf(pl, u, v) {
    return pl.origin.clone().addScaledVector(pl.U, u).addScaledVector(pl.V, v);
  }
  /* 軸推定：始点からの方向が軸に近ければ軸上に吸着し、色を返す */
  function inferAxis(from, to) {
    var d = to.clone().sub(from);
    var len = d.length();
    axisHit = null;
    if (len < 0.001) return to;
    var dir = d.clone().divideScalar(len);
    var keys = axisLock ? [axisLock] : ["x", "y", "z"];
    for (var i = 0; i < keys.length; i++) {
      var a = axisVec(keys[i]);
      var dot = dir.dot(a);
      if (axisLock || Math.abs(dot) > 0.99) {
        axisHit = keys[i];
        return from.clone().addScaledVector(a, d.dot(a));
      }
    }
    return to;
  }
  function axisGuideText(base) {
    return axisHit ? base + "｜" + AXIS[axisHit].label + "に吸着中" : base;
  }

  /* ---------- プレビュー ---------- */
  function clearPreview() {
    if (preview && typeof scene !== "undefined") {
      scene.remove(preview);
      preview.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    preview = null;
  }
  function setPreview(obj) { clearPreview(); preview = obj; if (obj) scene.add(obj); }
  function tubeBetween(a, b, color, radius) {
    var d = b.clone().sub(a);
    var len = d.length();
    if (len < 0.001) return new Group();
    var geo = new CylinderGeometry(radius || 0.35, radius || 0.35, len, 8);
    var mesh = new Mesh(geo, new MeshBasicMaterial({ color: color, depthTest: false, transparent: true, opacity: 0.95 }));
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
    mesh.renderOrder = 999;
    return mesh;
  }
  function shapePreview(shape, pl, height, color) {
    var geo;
    if (height && Math.abs(height) > 0.01) {
      geo = new ExtrudeGeometry(shape, { depth: Math.abs(height), bevelEnabled: false, curveSegments: 48 });
    } else {
      geo = new ShapeGeometry(shape, 48);
    }
    var m = new Matrix4().makeBasis(pl.U, pl.V, pl.N);
    var origin = pl.origin.clone();
    if (height && height < 0) origin.addScaledVector(pl.N, height);
    m.setPosition(origin);
    geo.applyMatrix4(m);
    var mesh = new Mesh(geo, new MeshStandardMaterial({
      color: color || 0x3b82f6, transparent: true, opacity: 0.5, side: DoubleSide, depthWrite: false
    }));
    mesh.renderOrder = 998;
    return mesh;
  }
  function rectShape(w, d) {
    var s = new Shape();
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, d); s.lineTo(0, d); s.closePath();
    return s;
  }
  function circleShape(r) {
    var s = new Shape();
    s.absarc(0, 0, Math.max(0.01, r), 0, Math.PI * 2, false);
    return s;
  }
  function polygonShape(r, sides) {
    var s = new Shape(), n = Math.max(3, Math.min(64, Math.round(sides) || 6));
    for (var i = 0; i < n; i++) {
      var a = Math.PI / 2 + i * Math.PI * 2 / n;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  }
  function shapeForMeta(meta) {
    if (meta.kind === "circle") return circleShape(meta.r);
    if (meta.kind === "polygon") return polygonShape(meta.r, meta.sides);
    return rectShape(meta.w, meta.d);
  }
  function outlineOf(pts, color) {
    var g = new Group();
    for (var i = 0; i < pts.length; i++) {
      g.add(tubeBetween(pts[i], pts[(i + 1) % pts.length], color || 0xffffff, 0.3));
    }
    return g;
  }

  /* ---------- 基本図形（面／立体）の生成・再構築 ---------- */
  function metaPlane(meta) {
    return {
      origin: V3(meta.origin[0], meta.origin[1], meta.origin[2]),
      U: V3(meta.U[0], meta.U[1], meta.U[2]),
      V: V3(meta.V[0], meta.V[1], meta.V[2]),
      N: V3(meta.N[0], meta.N[1], meta.N[2])
    };
  }
  function basicGeometry(meta) {
    var pl = metaPlane(meta);
    var shape = shapeForMeta(meta);
    var h = meta.height || 0;
    var geo;
    var seg = Math.max(12, Math.min(256, Math.round(meta.segments) || 48));
    if (Math.abs(h) > 0.001) {
      geo = new ExtrudeGeometry(shape, { depth: Math.abs(h), bevelEnabled: false, curveSegments: seg });
    } else {
      geo = new ShapeGeometry(shape, seg);
    }
    var m = new Matrix4().makeBasis(pl.U, pl.V, pl.N);
    var origin = pl.origin.clone();
    if (h < 0) origin.addScaledVector(pl.N, h);
    m.setPosition(origin);
    geo.applyMatrix4(m);
    geo.computeVertexNormals();
    return geo;
  }
  var syncingComp = false;
  function bakeTransformIntoMeta(node, meta) {
    var m = JSON.parse(JSON.stringify(meta));
    var q = node.mesh.quaternion, pos = node.mesh.position;
    function rot(a) { var v = V3(a[0], a[1], a[2]).applyQuaternion(q); return [v.x, v.y, v.z]; }
    var o = V3(m.origin[0], m.origin[1], m.origin[2]).applyQuaternion(q).add(pos);
    m.origin = [o.x, o.y, o.z];
    m.U = rot(m.U); m.V = rot(m.V); m.N = rot(m.N);
    return m;
  }
  function applyBasicGeometry(node, meta) {
    meta = JSON.parse(JSON.stringify(meta));
    if (!node.componentId) {
      // 移動・回転済みでも元の場所へ戻らないよう、変換を形状側へ取り込む
      if (node.mesh.position.lengthSq() > 1e-12 ||
          Math.abs(node.mesh.rotation.x) + Math.abs(node.mesh.rotation.y) + Math.abs(node.mesh.rotation.z) > 1e-9) {
        meta = bakeTransformIntoMeta(node, meta);
      }
      node.mesh.position.set(0, 0, 0);
      node.mesh.rotation.set(0, 0, 0);
      node.mesh.scale.set(1, 1, 1);
    }
    var geo = basicGeometry(meta);
    node.mesh.geometry.dispose();
    node.mesh.geometry = geo;
    if (node.edges) {
      node.edges.geometry.dispose();
      node.edges.geometry = new EdgesGeometry(geo, 24);
    }
    node.params = Object.assign({}, node.params, { basic: JSON.parse(JSON.stringify(meta)) });
    node.rawGeoData = typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null;
    // コンポーネントの仲間にも寸法を同期する（各自の位置・向きはそのまま）
    if (node.componentId && !syncingComp) {
      syncingComp = true;
      try {
        bodies().filter(function (b) {
          return b !== node && b.componentId === node.componentId && metaOf(b);
        }).forEach(function (b) { applyBasicGeometry(b, meta); });
      } finally { syncingComp = false; }
    }
  }
  function createBasic(meta, name, color) {
    history();
    var geo = basicGeometry(meta);
    var node = createCadNode({
      name: name, type: "imported", geometry: geo,
      params: { basic: JSON.parse(JSON.stringify(meta)) },
      rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null,
      position: [0, 0, 0], customColor: color || "#7dd3fc", skipHistory: true
    });
    selectNodes([node.id]);
    history();
    refreshUI();
    return node;
  }
  function metaOf(node) {
    return node && node.params && node.params.basic ? node.params.basic : null;
  }
  function fitIfHuge(node) {
    try {
      var box = new Box3().setFromObject(node.mesh);
      var size = box.getSize(new Vector3());
      if (Math.max(size.x, size.y, size.z) > 400 && typeof fitSelectedToView === "function") {
        fitSelectedToView();
      }
    } catch (_) {}
  }

  /* ---------- ツール切替 ---------- */
  var TOOL_GUIDE = {
    select: "選択：クリックで選択（左上の「選択」でボディ／面／辺／頂点を切替）、左ドラッグで回転",
    line: "線：始点をクリックしてください（軸方向は赤・緑・青に吸着）",
    rect: "長方形：1つ目の角をクリックしてください（数値例 5000,8000）",
    rotRect: "回転長方形：開始点をクリックしてください（次に長さの方向、最後に幅を決めます）",
    circle: "円：中心をクリックしてください",
    polygon: "多角形：中心をクリックしてください（辺数は右下の数字で変更）",
    arc: "円弧：中心をクリックしてください",
    pushpull: "プッシュ／プル：面をクリックして、引っ張る／押し込む方向へ動かしてください",
    move: "移動：動かす立体をクリック（Ctrl併用でコピー、x数字+Enterで連続コピー）",
    eraser: "消しゴム：消す立体をクリック／ドラッグしてください（Escで終了）",
    paint: "ペイント：色を選んで、塗る立体をクリックしてください",
    tape: "メジャー：1点目をクリック（2点目で補助線、数値+Enterで正確な距離）",
    orbit: "回して見る：左ドラッグ／Alt+左ドラッグで回転（Shift+左ドラッグで画面移動）",
    pan: "画面を動かす：左ドラッグ／Shift+左ドラッグ／右ドラッグで画面移動",
    rotate: "回転：円ギズモをドラッグしてください（Q）",
    scale: "拡大縮小：ギズモをドラッグしてください（S）"
  };
  function cancelPhase(restore) {
    if (pp && pp.restore && restore !== false) pp.restore();
    if (mv && restore !== false) cancelMove();
    pp = null; mv = null; rr = null;
    phase = 0; startPt = null; curPt = null; plane = null; chain = [];
    axisLock = null; axisHit = null;
    clearPreview(); setDimChip("");
  }
  function startTool(name) {
    if (window.__extra132 && window.__extra132.mode && window.__extra132.mode() === "walk" && name !== "select") {
      var wb = $("btn132-walk"); if (wb) wb.click();
    }
    cancelPhase(true);
    tool = name;
    /* 描画ツール中は視点操作を止める（慣性でカメラが流れると描く位置がずれる） */
    if (typeof orbit !== "undefined" && orbit) {
      orbit.enableDamping = false;
      orbit.enabled = ["select", "orbit", "pan", "rotate", "scale"].indexOf(name) >= 0;
    }
    lastOp = null;
    var panel = $("flow-start-panel");
    if (panel) panel.remove();
    if (typeof nxPP !== "undefined" && nxPP.stage > 0 && typeof cancelPushPull === "function") cancelPushPull();
    if (typeof isMeasureMode !== "undefined" && isMeasureMode) { var mb = $("btn-measure"); if (mb) mb.click(); }
    var bf = window.__basicFlow && window.__basicFlow.state();
    if (bf) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    if (name === "rotate") setTransformMode("rotate");
    else if (name === "scale") setTransformMode("scale");
    else setTransformMode("select");
    if (paletteEl) paletteEl.style.display = name === "paint" ? "flex" : "none";
    if (polyBarEl) polyBarEl.style.display = name === "polygon" ? "flex" : "none";
    if (name === "polygon" && polySidesEl) polySidesEl.value = polySides;
    var cur = { select: "default", eraser: "pointer", paint: "pointer", orbit: "grab", pan: "grab" }[name] || "crosshair";
    if (typeof renderer !== "undefined") renderer.domElement.style.cursor = cur;
    guide(name === "polygon" ? "多角形（" + polySides + "角形）：中心をクリックしてください（辺数は右下の数字で変更）" : (TOOL_GUIDE[name] || ""));
    setMeasure({ rect: "長方形", rotRect: "回転長方形", circle: "半径", polygon: "半径", arc: "半径", line: "長さ", pushpull: "距離", move: "距離", tape: "距離" }[name] || "測定",
      name === "rect" ? "" : "");
    if (name === "select") setTimeout(function () { if (tool === "select" && !selSub) guide(""); }, 3500);
    refreshFaceBar();
    return name;
  }

  /* ---------- 線・長方形・円 ---------- */
  function drawPreview() {
    if (phase < 1 || !curPt) return;
    if (tool === "line" || tool === "tape") {
      var color = axisHit ? AXIS[axisHit].color : (tool === "tape" ? 0xfacc15 : 0xffffff);
      var g = new Group();
      g.add(tubeBetween(startPt, curPt, color, 0.4));
      if (axisHit) {
        var a = axisVec(axisHit);
        g.add(tubeBetween(startPt.clone().addScaledVector(a, -30),
          startPt.clone().addScaledVector(a, 30), color, 0.15));
      }
      setPreview(g);
      setDimChip(fmt(startPt.distanceTo(curPt)) + " mm");
      (function (lenNow, dirNow) {
        setDimLabels([{ key: "length", label: "長さ", value: lenNow,
          anchor: startPt.clone().lerp(curPt, 0.5),
          apply: function (v) {
            var end = startPt.clone().addScaledVector(dirNow, v);
            if (tool === "line") finishLine(end); else tapeFinish(end);
          } }]);
      })(startPt.distanceTo(curPt),
        curPt.clone().sub(startPt).normalize());
      setMeasure(tool === "tape" ? "距離" : "長さ", fmt(startPt.distanceTo(curPt)));
      guide(axisGuideText((tool === "tape" ? "メジャー" : "線") + "：" + fmt(startPt.distanceTo(curPt)) +
        " mm（クリックで確定、数値+Enterでも確定）"), axisHit);
    } else if (tool === "rect" && plane) {
      var uv = uvOf(plane, curPt);
      var w = snapVal(uv.u), d = snapVal(uv.v);
      var grp = new Group();
      grp.add(shapePreview(rectShape(w, d), plane, 0));
      grp.add(outlineOf([ptOf(plane, 0, 0), ptOf(plane, w, 0), ptOf(plane, w, d), ptOf(plane, 0, d)],
        Math.abs(plane.N.y) > 0.9 ? 0xffffff : 0x7dd3fc));
      setPreview(grp);
      setDimChip(fmt(Math.abs(w)) + " × " + fmt(Math.abs(d)) + " mm");
      (function (wNow, dNow) {
        setDimLabels([
          { key: "width", label: "幅", value: Math.abs(wNow),
            anchor: ptOf(plane, wNow / 2, 0),
            apply: function (v) { finishRect((wNow < 0 ? -1 : 1) * Math.abs(v), dNow); } },
          { key: "depth", label: "縦", value: Math.abs(dNow),
            anchor: ptOf(plane, wNow, dNow / 2),
            apply: function (v) { finishRect(wNow, (dNow < 0 ? -1 : 1) * Math.abs(v)); } }
        ]);
      })(w, d);
      setMeasure("長方形", fmt(Math.abs(w)) + "," + fmt(Math.abs(d)));
      guide("長方形：" + fmt(Math.abs(w)) + " × " + fmt(Math.abs(d)) +
        " mm（クリックで底面確定、数値例 5000,8000 + Enter）");
    } else if ((tool === "circle" || tool === "polygon") && plane) {
      var r = Math.max(0.01, snapVal(startPt.distanceTo(curPt)));
      var grp2 = new Group();
      grp2.add(shapePreview(tool === "circle" ? circleShape(r) : polygonShape(r, polySides), plane, 0));
      grp2.add(tubeBetween(startPt, curPt, axisHit ? AXIS[axisHit].color : 0xffffff, 0.3));
      setPreview(grp2);
      setDimChip((tool === "polygon" ? polySides + "角形 " : "") + "半径 " + fmt(r) + " mm");
      setDimLabels([{ key: "radius", label: "半径", value: r,
        anchor: startPt.clone().lerp(curPt, 0.5),
        apply: function (v) {
          if (tool === "polygon") finishPolygon(Math.abs(v));
          else finishCircle(Math.abs(v));
        } }]);
      setMeasure("半径", fmt(r));
      guide(axisGuideText((tool === "circle" ? "円" : "多角形（" + polySides + "角形）") +
        "：半径 " + fmt(r) + " mm（クリック／ドラッグを離して確定、数値+Enterでも確定）"), axisHit);
    } else if (tool === "rotRect" && plane && rr) {
      if (phase === 1) {
        var d1 = curPt.clone().sub(rr.p1);
        var len1 = snapVal(d1.length());
        var dir1 = d1.length() > 0.001 ? d1.clone().normalize() : plane.U.clone();
        var end1 = rr.p1.clone().addScaledVector(dir1, len1);
        var g1 = new Group();
        g1.add(tubeBetween(rr.p1, end1, 0xffffff, 0.35));
        setPreview(g1);
        var ang1 = Math.atan2(d1.dot(plane.V), d1.dot(plane.U)) * 180 / Math.PI;
        setDimChip("長さ " + fmt(len1) + " mm・角度 " + fmt(ang1) + "°");
        (function (dirNow) {
          setDimLabels([{ key: "length", label: "長さ", value: len1,
            anchor: rr.p1.clone().lerp(end1, 0.5),
            apply: function (v) {
              rr.dir = dirNow.clone();
              rr.len = Math.abs(v);
              rr.p2 = rr.p1.clone().addScaledVector(rr.dir, rr.len);
              rr.perp = new Vector3().crossVectors(plane.N, rr.dir).normalize();
              phase = 2;
              curPt = rr.p2.clone().addScaledVector(rr.perp, 20);
              drawPreview();
              guide("回転長方形：幅を決めてクリック（幅の数字をクリックして入力もできます）");
            } }]);
        })(dir1);
        setMeasure("回転長方形", fmt(len1));
        guide("回転長方形：長さ " + fmt(len1) + " mm・角度 " + fmt(ang1) +
          "°（クリックで長さ確定、数値+Enterでも確定）");
      } else if (phase === 2) {
        var w2 = snapVal(curPt.clone().sub(rr.p1).dot(rr.perp));
        var corners = [rr.p1, rr.p2,
          rr.p2.clone().addScaledVector(rr.perp, w2),
          rr.p1.clone().addScaledVector(rr.perp, w2)];
        var pl2 = { origin: rr.p1, U: rr.dir, V: rr.perp, N: plane.N };
        var g2 = new Group();
        g2.add(shapePreview(rectShape(rr.len, w2), pl2, 0));
        g2.add(outlineOf(corners, 0xffffff));
        setPreview(g2);
        setDimChip(fmt(rr.len) + " × " + fmt(Math.abs(w2)) + " mm");
        (function (wNow) {
          setDimLabels([
            { key: "length", label: "長さ", value: rr.len,
              anchor: rr.p1.clone().lerp(rr.p2, 0.5),
              apply: function (v) { finishRotRect(Math.abs(v), wNow); } },
            { key: "width", label: "幅", value: Math.abs(wNow),
              anchor: rr.p2.clone().addScaledVector(rr.perp, wNow / 2),
              apply: function (v) { finishRotRect(rr.len, (wNow < 0 ? -1 : 1) * Math.abs(v)); } }
          ]);
        })(w2);
        setMeasure("回転長方形", fmt(rr.len) + "," + fmt(Math.abs(w2)));
        guide("回転長方形：" + fmt(rr.len) + " × " + fmt(Math.abs(w2)) +
          " mm（クリックで幅確定、数値例 60,40 + Enterでも確定）");
      }
    } else if (tool === "arc" && plane) {
      var uvA = uvOf(plane, curPt);
      var rA = Math.max(0.01, snapVal(Math.hypot(uvA.u, uvA.v)));
      var a1 = Math.atan2(uvA.v, uvA.u);
      var ptsA = [];
      for (var iA = 0; iA <= 24; iA++) {
        var angA = a1 + (Math.PI / 2) * iA / 24;
        ptsA.push(ptOf(plane, Math.cos(angA) * rA, Math.sin(angA) * rA));
      }
      var grpA = new Group();
      for (var jA = 0; jA + 1 < ptsA.length; jA++) grpA.add(tubeBetween(ptsA[jA], ptsA[jA + 1], 0xffffff, 0.35));
      grpA.add(tubeBetween(startPt, ptsA[0], 0x7dd3fc, 0.2));
      setPreview(grpA);
      setDimChip("円弧 半径 " + fmt(rA) + " mm");
      setDimLabels([{ key: "radius", label: "半径", value: rA,
        anchor: startPt.clone().lerp(ptsA[0], 0.5),
        apply: function (v) { finishArc(Math.abs(v)); } }]);
      setMeasure("半径", fmt(rA));
      guide("円弧：半径 " + fmt(rA) + " mm（クリック／ドラッグを離して確定、数値+Enterでも確定）");
    }
  }
  function finishLine(endPt) {
    var a = startPt.clone(), b = endPt.clone();
    if (a.distanceTo(b) < 0.01) { cancelPhase(); guide(TOOL_GUIDE.line); return; }
    history();
    var node = createCadNode({
      name: "線", type: "curve",
      params: {
        curveKind: "free",
        curvePoints: [a, b].map(function (p) { return fmt(p.x) + "," + fmt(p.y) + "," + fmt(p.z); }).join(";"),
        radius: 14, radiusZ: 10, arcAngle: 270, turns: 3, pitch: 6, wireRadius: 0.35, segments: 8
      },
      position: [0, 0, 0], customColor: "#e2e8f0", skipHistory: true
    });
    selectNodes([node.id]);
    history(); refreshUI();
    chain.push(a);
    lastOp = { kind: "line", nodeId: node.id, a: a, dir: b.clone().sub(a).normalize() };
    setMeasure("長さ", fmt(a.distanceTo(b)));
    /* 続けて次の線（閉じたら面にする） */
    startPt = b; curPt = b; phase = 1;
    if (chain.length >= 2 && b.distanceTo(chain[0]) < 2) {
      var pts = chain.slice();
      var pl = basisFromNormal(V3(0, 1, 0));
      var flat = pts.every(function (p) { return Math.abs(p.y - pts[0].y) < 0.01; });
      if (flat && pts.length >= 3) {
        var shape = new Shape();
        pts.forEach(function (p, i) {
          var u = p.x - pts[0].x, v = -(p.z - pts[0].z);
          if (i === 0) shape.moveTo(u, v); else shape.lineTo(u, v);
        });
        shape.closePath();
        var geo = new ShapeGeometry(shape);
        var m = new Matrix4().makeBasis(pl.U, pl.V, pl.N);
        m.setPosition(pts[0]);
        geo.applyMatrix4(m);
        history();
        var face = createCadNode({
          name: "面", type: "imported", geometry: geo, params: {},
          rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null,
          position: [0, 0, 0], customColor: "#7dd3fc", skipHistory: true
        });
        selectNodes([face.id]); history(); refreshUI();
        toast("閉じた線から面を作りました。Pでプッシュ／プルできます");
      }
      chain = []; phase = 0; startPt = null; clearPreview();
      guide(TOOL_GUIDE.line);
      return;
    }
    guide("線：" + fmt(a.distanceTo(b)) + " mm。続けて次の点をクリック（Escで終了、数値+Enterで長さ修正）");
  }
  function finishRect(w, d) {
    if (Math.abs(w) < 0.01 || Math.abs(d) < 0.01) { toast("長方形の幅または奥行きが0です", true); return; }
    var meta = {
      kind: "rect", w: w, d: d, height: 0,
      origin: plane.origin.toArray(), U: plane.U.toArray(), V: plane.V.toArray(), N: plane.N.toArray()
    };
    var node = createBasic(meta, "長方形の面", "#7dd3fc");
    lastOp = { kind: "rect", nodeId: node.id };
    phase = 0; startPt = null; curPt = null; plane = null; clearPreview(); setDimChip("");
    setMeasure("長方形", fmt(Math.abs(w)) + "," + fmt(Math.abs(d)));
    guide("底面ができました。Pを押して面をクリックすると高さを付けられます（数値+Enterで寸法修正）");
    toast("長方形 " + fmt(Math.abs(w)) + " × " + fmt(Math.abs(d)) + " mm の面を作りました");
    fitIfHuge(node);
  }
  function finishRotRect(len, width) {
    if (!rr || !plane || !(Math.abs(len) > 0.01) || !(Math.abs(width) > 0.01)) {
      toast("回転長方形の長さまたは幅が0です", true); return;
    }
    var meta = {
      kind: "rect", w: len, d: width, height: 0,
      origin: rr.p1.toArray(), U: rr.dir.toArray(),
      V: rr.perp.toArray(), N: plane.N.toArray()
    };
    var node = createBasic(meta, "回転長方形の面", "#7dd3fc");
    lastOp = { kind: "rect", nodeId: node.id };
    phase = 0; startPt = null; curPt = null; plane = null; rr = null;
    clearPreview(); setDimChip("");
    setMeasure("回転長方形", fmt(Math.abs(len)) + "," + fmt(Math.abs(width)));
    guide("回転長方形の面ができました。Pを押して面をクリックすると高さを付けられます（数値+Enterで寸法修正）");
    toast("回転長方形 " + fmt(Math.abs(len)) + " × " + fmt(Math.abs(width)) + " mm の面を作りました");
    fitIfHuge(node);
  }
  function finishCircle(r) {
    if (!(r > 0.01)) { toast("半径が小さすぎます", true); return; }
    var meta = {
      kind: "circle", r: r, height: 0,
      origin: plane.origin.toArray(), U: plane.U.toArray(), V: plane.V.toArray(), N: plane.N.toArray()
    };
    var node = createBasic(meta, "円の面", "#7dd3fc");
    lastOp = { kind: "circle", nodeId: node.id };
    phase = 0; startPt = null; curPt = null; plane = null; clearPreview(); setDimChip("");
    setMeasure("半径", fmt(r));
    guide("円の面ができました。Pを押して面をクリックすると高さを付けられます（数値+Enterで半径修正）");
    toast("半径 " + fmt(r) + " mm の円の面を作りました");
    fitIfHuge(node);
  }

  function finishPolygon(r) {
    if (!(r > 0.01)) { toast("半径が小さすぎます", true); return; }
    var meta = {
      kind: "polygon", r: r, sides: polySides, height: 0,
      origin: plane.origin.toArray(), U: plane.U.toArray(), V: plane.V.toArray(), N: plane.N.toArray()
    };
    var node = createBasic(meta, "多角形の面", "#7dd3fc");
    lastOp = { kind: "polygon", nodeId: node.id };
    phase = 0; startPt = null; curPt = null; plane = null; clearPreview(); setDimChip("");
    setMeasure("半径", fmt(r));
    guide("多角形の面ができました。Pを押して面をクリックすると高さを付けられます（辺数は右下、半径は数値+Enterで修正）");
    toast(polySides + "角形（半径 " + fmt(r) + " mm）の面を作りました");
    fitIfHuge(node);
  }
  function finishArc(r) {
    if (!(r > 0.01) || !plane || !curPt) { toast("半径が小さすぎます", true); return; }
    var uv = uvOf(plane, curPt);
    var a1 = Math.atan2(uv.v, uv.u), pts = [];
    for (var i = 0; i <= 24; i++) {
      var a = a1 + (Math.PI / 2) * i / 24;
      pts.push(ptOf(plane, Math.cos(a) * r, Math.sin(a) * r));
    }
    history();
    var node = createCadNode({
      name: "円弧", type: "curve",
      params: {
        curveKind: "free",
        curvePoints: pts.map(function (pt) { return fmt(pt.x) + "," + fmt(pt.y) + "," + fmt(pt.z); }).join(";"),
        radius: 14, radiusZ: 10, arcAngle: 90, turns: 3, pitch: 6, wireRadius: 0.35, segments: 8
      },
      position: [0, 0, 0], customColor: "#e2e8f0", skipHistory: true
    });
    selectNodes([node.id]);
    history(); refreshUI();
    lastOp = null;
    phase = 0; startPt = null; curPt = null; plane = null; clearPreview(); setDimChip("");
    setMeasure("半径", fmt(r));
    guide("円弧ができました。続けて中心をクリックすると次の円弧を描けます");
    toast("半径 " + fmt(r) + " mm の円弧を作りました");
  }

  /* ---------- プッシュ／プル ---------- */
  function faceOutline(node, faceIndex) {
    /* 平面の輪郭を拾う（汎用面の押し出し用） */
    try {
      if (typeof nxGeoWeld !== "function" || typeof nxFloodFace !== "function") return null;
      var geo = node.mesh.geometry;
      var w = nxGeoWeld(geo);
      var region = nxFloodFace(w, faceIndex);
      var edgeCount = {}, edgePts = {};
      region.forEach(function (t) {
        for (var e = 0; e < 3; e++) {
          var a = w.tris[t * 3 + e], b = w.tris[t * 3 + (e + 1) % 3];
          var key = a < b ? a + "_" + b : b + "_" + a;
          edgeCount[key] = (edgeCount[key] || 0) + 1;
          edgePts[key] = [a, b];
        }
      });
      var adj = {};
      Object.keys(edgeCount).forEach(function (key) {
        if (edgeCount[key] !== 1) return;
        var a = edgePts[key][0], b = edgePts[key][1];
        (adj[a] = adj[a] || []).push(b);
        (adj[b] = adj[b] || []).push(a);
      });
      var starts = Object.keys(adj);
      if (starts.length < 3) return null;
      var loop = [], prev = -1, cur = parseInt(starts[0], 10);
      for (var guard = 0; guard < starts.length + 2; guard++) {
        loop.push(cur);
        var nexts = (adj[cur] || []).filter(function (x) { return x !== prev; });
        if (!nexts.length) break;
        prev = cur; cur = nexts[0];
        if (cur === loop[0]) break;
      }
      if (loop.length < 3) return null;
      node.mesh.updateMatrixWorld(true);
      return loop.map(function (id) {
        return V3(w.verts[id * 3], w.verts[id * 3 + 1], w.verts[id * 3 + 2])
          .applyMatrix4(node.mesh.matrixWorld);
      });
    } catch (_) { return null; }
  }
  /* ---------- 面・辺・頂点の選択 ---------- */
  function hideSketchDock() {
    document.querySelectorAll(".i128-back.sketch-dock").forEach(function (el) {
      el.style.display = "none";
    });
  }
  function setSelFilter(f) {
    selFilter = f;
    if (f !== "body") hideSketchDock();
    if (filterEl) filterEl.querySelectorAll("[data-selfilter]").forEach(function (b) {
      b.style.background = b.dataset.selfilter === f ? "#2563eb" : "transparent";
    });
    if (f === "body") {
      clearSubSelection();
      if (typeof orbit !== "undefined" && orbit) orbit.enabled = true;
    } else {
      startTool("select");
      /* 面／辺／頂点クリックで視点が回らないようにする（Alt+左ドラッグ回転は可） */
      if (typeof orbit !== "undefined" && orbit) orbit.enabled = false;
      guide({ face: "面選択：立体の面をクリックすると、その面だけ選ばれます",
        edge: "辺選択：立体の辺の近くをクリックしてください",
        vertex: "頂点選択：立体の頂点の近くをクリックしてください" }[f] || "");
    }
    return selFilter;
  }
  function clearSubHighlight() {
    if (subHighlight && typeof scene !== "undefined") {
      scene.remove(subHighlight);
      subHighlight.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    subHighlight = null;
  }
  function clearSubSelection() {
    selSub = null;
    facePlanePending = null;
    clearSubHighlight();
    refreshFaceBar();
  }
  function polygonArea(pts) {
    var n = V3(0, 0, 0);
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      n.x += (a.y - b.y) * (a.z + b.z);
      n.y += (a.z - b.z) * (a.x + b.x);
      n.z += (a.x - b.x) * (a.y + b.y);
    }
    return n.length() / 2;
  }
  function faceBarBtn(label, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.style.cssText = "padding:5px 12px;border-radius:999px;border:1px solid #46579f;" +
      "background:#1e2a52;color:#fff;cursor:pointer;font-size:13px";
    b.addEventListener("click", fn);
    return b;
  }
  function refreshFaceBar() {
    if (!faceBarEl) return;
    faceBarEl.innerHTML = "";
    if (!selSub || tool !== "select") { faceBarEl.style.display = "none"; return; }
    faceBarEl.style.display = "flex";
    var t = document.createElement("b");
    if (selSub.kind === "face") {
      t.textContent = "面を選択中（面積 " + selSub.area.toFixed(1) + " mm²）この面に描く：";
      faceBarEl.appendChild(t);
      [["rect", "長方形"], ["rotRect", "回転長方形"], ["circle", "円"],
       ["polygon", "多角形"], ["line", "線"]].forEach(function (p) {
        faceBarEl.appendChild(faceBarBtn(p[1], function () { drawOnSelectedFace(p[0]); }));
      });
      var offLabel = document.createElement("span");
      offLabel.textContent = "面の大きさ：";
      offLabel.style.cssText = "color:#fbbf24;font-weight:700";
      faceBarEl.appendChild(offLabel);
      var offInp = document.createElement("input");
      offInp.id = "basic-face-offset-input";
      offInp.type = "number"; offInp.step = "1"; offInp.value = "5";
      offInp.title = "オフセット量 (mm)。プラスで大きく、マイナスで小さく";
      offInp.style.cssText = "width:70px;padding:5px 8px;border-radius:999px;" +
        "border:1px solid #46579f;background:#0b1020;color:#fff;font-size:13px;text-align:right";
      offInp.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      offInp.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") { e.preventDefault(); faceOffset(parseFloat(offInp.value)); }
      });
      faceBarEl.appendChild(offInp);
      var offUnit = document.createElement("span");
      offUnit.textContent = "mm";
      faceBarEl.appendChild(offUnit);
      faceBarEl.appendChild(faceBarBtn("オフセット", function () {
        faceOffset(parseFloat(offInp.value));
      }));
      var ppLabel = document.createElement("span");
      ppLabel.textContent = "高さ：";
      ppLabel.style.cssText = "color:#fbbf24;font-weight:700";
      faceBarEl.appendChild(ppLabel);
      var ppInp = document.createElement("input");
      ppInp.id = "basic-face-pushpull-input";
      ppInp.type = "number"; ppInp.step = "1"; ppInp.value = "5";
      ppInp.title = "プッシュ／プル量 (mm)。プラスで外へ伸ばし、マイナスで中へ押し込む";
      ppInp.style.cssText = offInp.style.cssText;
      ppInp.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      ppInp.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") { e.preventDefault(); facePushPull(parseFloat(ppInp.value)); }
      });
      faceBarEl.appendChild(ppInp);
      var ppUnit = document.createElement("span");
      ppUnit.textContent = "mm";
      faceBarEl.appendChild(ppUnit);
      faceBarEl.appendChild(faceBarBtn("プッシュ／プル", function () {
        facePushPull(parseFloat(ppInp.value));
      }));
    } else if (selSub.kind === "edge") {
      t.textContent = "辺を選択中（長さ " + selSub.length.toFixed(1) + " mm）";
      faceBarEl.appendChild(t);
    } else {
      var p = selSub.point;
      t.textContent = "頂点を選択中（" + fmt(p.x) + ", " + fmt(p.y) + ", " + fmt(p.z) + " mm）";
      faceBarEl.appendChild(t);
    }
    faceBarEl.appendChild(faceBarBtn("選択を解除", function () {
      clearSubSelection();
      guide("選択を解除しました");
    }));
  }
  function drawOnSelectedFace(toolName) {
    if (!selSub || selSub.kind !== "face") return;
    facePlanePending = {
      origin: selSub.point.clone(), U: selSub.U.clone(),
      V: selSub.V.clone(), N: selSub.normal.clone(), node: nodeById(selSub.nodeId)
    };
    startTool(toolName);
    /* startTool は面バーを隠すが、選択面のオレンジ表示は描画中も残す */
    facePlanePending = facePlanePending || null;
    guide("選択した面に描きます：" + (TOOL_GUIDE[toolName] || ""));
  }
  /* 輪郭（2D点列）を外側へ d mm 広げる（マイナスで内側へ縮める） */
  function offsetPolygon2d(pts, d) {
    var p = pts.slice();
    var area2 = 0;
    for (var i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length];
      area2 += a.x * b.y - b.x * a.y;
    }
    if (area2 < 0) p.reverse();
    var lines = [];
    for (var j = 0; j < p.length; j++) {
      var a2 = p[j], b2 = p[(j + 1) % p.length];
      var dx = b2.x - a2.x, dy = b2.y - a2.y, len = Math.hypot(dx, dy);
      if (len < 1e-9) return null;
      var ox = dy / len, oy = -dx / len;   /* CCW輪郭の外向き法線 */
      lines.push({ ox: ox, oy: oy, c: ox * a2.x + oy * a2.y + d });
    }
    var out = [];
    for (var k = 0; k < p.length; k++) {
      var l1 = lines[(k + p.length - 1) % p.length], l2 = lines[k];
      var det = l1.ox * l2.oy - l2.ox * l1.oy;
      if (Math.abs(det) < 1e-9) {
        out.push({ x: p[k].x + l2.ox * d, y: p[k].y + l2.oy * d });
      } else {
        out.push({
          x: (l1.c * l2.oy - l2.c * l1.oy) / det,
          y: (l2.c * l1.ox - l1.c * l2.ox) / det
        });
      }
    }
    var na2 = 0;
    for (var m = 0; m < out.length; m++) {
      var a3 = out[m], b3 = out[(m + 1) % out.length];
      na2 += a3.x * b3.y - b3.x * a3.y;
      if (Math.hypot(b3.x - a3.x, b3.y - a3.y) < 0.05) return null;
    }
    if (na2 <= 1) return null;
    return out;
  }
  function redrawFaceHighlight() {
    if (!selSub || selSub.kind !== "face" || !selSub.outline) return;
    clearSubHighlight();
    var grp = new Group();
    grp.name = "basic-sub-selection";
    var outline = selSub.outline, b = { U: selSub.U, V: selSub.V };
    var shape = new Shape();
    outline.forEach(function (pt, i) {
      var dd = pt.clone().sub(outline[0]);
      var u = dd.dot(b.U), v = dd.dot(b.V);
      if (i === 0) shape.moveTo(u, v); else shape.lineTo(u, v);
    });
    shape.closePath();
    var pl = { origin: outline[0].clone().addScaledVector(selSub.normal, 0.06),
      U: b.U, V: b.V, N: selSub.normal };
    var fill = shapePreview(shape, pl, 0, 0xff9f43);
    fill.material.opacity = 0.72;
    fill.material.depthWrite = false;
    grp.add(fill);
    grp.add(outlineOf(outline.map(function (pt) {
      return pt.clone().addScaledVector(selSub.normal, 0.08);
    }), 0xff9f43));
    subHighlight = grp;
    scene.add(grp);
  }
  /* CSG後に残る薄い三角形（体積ほぼ0で外形だけ残るもの）を除く。
     keep(重心) が false の三角形を落とす */
  function cleanSlivers(geo, keep) {
    try {
      var g = geo.index ? geo.toNonIndexed() : geo;
      var pos = g.attributes.position, out = [];
      for (var i = 0; i < pos.count; i += 3) {
        var cx = 0, cy = 0, cz = 0, j;
        for (j = 0; j < 3; j++) {
          cx += pos.getX(i + j) / 3; cy += pos.getY(i + j) / 3; cz += pos.getZ(i + j) / 3;
        }
        if (!keep(V3(cx, cy, cz))) continue;
        for (j = 0; j < 3; j++) out.push(pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j));
      }
      if (!out.length) return geo;
      var ng = new BufferGeometry();
      ng.setAttribute("position", new Float32BufferAttribute(out, 3));
      ng.computeVertexNormals();
      return ng;
    } catch (e) { return geo; }
  }
  function pointInPolygon2d(q, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      /* 辺の上（0.02mm以内）は内側とみなす */
      var dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
      if (L2 > 0) {
        var t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L2));
        if (Math.hypot(q.x - (a.x + dx * t), q.y - (a.y + dy * t)) < 0.02) return true;
      }
      if ((a.y > q.y) !== (b.y > q.y) &&
          q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  /* 選択した面をオフセットして大きく／小さくする（＋で大きく、−で小さく） */
  function faceOffset(d) {
    if (!selSub || selSub.kind !== "face") {
      toast("先に面を選んでください（左上の「選択」で「面」を押してから面をクリック）", true);
      return false;
    }
    d = parseFloat(d);
    if (!isFinite(d) || d === 0) {
      toast("オフセット量を数値で入れてください（プラスで大きく、マイナスで小さく）", true);
      return false;
    }
    var node = nodeById(selSub.nodeId);
    if (!node) { toast("立体が見つかりません", true); return false; }
    var meta = metaOf(node);
    /* 直接描いた柱（長方形・円・多角形）の上面／下面は寸法そのものを変える */
    if (meta && Math.abs(selSub.normal.dot(metaPlane(meta).N)) >= 0.9) {
      var m = node.componentId ? JSON.parse(JSON.stringify(meta))
        : bakeTransformIntoMeta(node, meta);
      var pl0 = metaPlane(m);
      if (m.kind === "rect") {
        if (m.w < 0) { var o1 = V3(m.origin[0], m.origin[1], m.origin[2]).addScaledVector(pl0.U, m.w); m.origin = [o1.x, o1.y, o1.z]; m.w = -m.w; }
        if (m.d < 0) { var o2 = V3(m.origin[0], m.origin[1], m.origin[2]).addScaledVector(pl0.V, m.d); m.origin = [o2.x, o2.y, o2.z]; m.d = -m.d; }
        if (m.w + d * 2 < 1 || m.d + d * 2 < 1) {
          toast("小さくしすぎです（幅・奥行きが1mm未満になります）", true); return false;
        }
        var o3 = V3(m.origin[0], m.origin[1], m.origin[2])
          .addScaledVector(pl0.U, -d).addScaledVector(pl0.V, -d);
        m.origin = [o3.x, o3.y, o3.z];
        m.w += d * 2; m.d += d * 2;
      } else if (m.kind === "circle") {
        if (m.r + d < 0.5) { toast("小さくしすぎです（半径が0.5mm未満になります）", true); return false; }
        m.r += d;
      } else if (m.kind === "polygon") {
        var apothem = Math.cos(Math.PI / Math.max(3, m.sides || 6));
        if (m.r + d / apothem < 0.5) { toast("小さくしすぎです", true); return false; }
        m.r += d / apothem;
      } else {
        toast("この面はオフセットできません", true); return false;
      }
      history();
      applyBasicGeometry(node, m);
      history(); refreshUI();
      /* 選択面の輪郭・面積を新しい寸法に合わせ直す */
      var pl = metaPlane(m);
      var faceH = selSub.normal.dot(pl.N) >= 0 ? (m.height || 0) : 0;
      var base = pl.origin.clone().addScaledVector(pl.N, faceH);
      var pts2 = [];
      if (m.kind === "rect") pts2 = [[0, 0], [m.w, 0], [m.w, m.d], [0, m.d]];
      else if (m.kind === "circle") {
        for (var ci = 0; ci < 48; ci++) {
          var ca = ci / 48 * Math.PI * 2;
          pts2.push([Math.cos(ca) * m.r, Math.sin(ca) * m.r]);
        }
      } else {
        var nSides = Math.max(3, m.sides || 6);
        for (var pi = 0; pi < nSides; pi++) {
          var pa = Math.PI / 2 + pi * Math.PI * 2 / nSides;
          pts2.push([Math.cos(pa) * m.r, Math.sin(pa) * m.r]);
        }
      }
      selSub.outline = pts2.map(function (q) {
        return base.clone().addScaledVector(pl.U, q[0]).addScaledVector(pl.V, q[1]);
      });
      selSub.area = polygonArea(selSub.outline);
      selSub.point = base.clone()
        .addScaledVector(pl.U, m.kind === "rect" ? m.w / 2 : 0)
        .addScaledVector(pl.V, m.kind === "rect" ? m.d / 2 : 0);
      redrawFaceHighlight();
      refreshFaceBar();
      toast("面をオフセットしました（" + (d > 0 ? "+" : "") + fmt(d) +
        " mm、面積 " + selSub.area.toFixed(1) + " mm²）");
      return true;
    }
    /* その他の面：輪郭を広げた柱を合体／輪の柱を切り取って面の大きさを変える */
    var outline = selSub.outline;
    if (!outline || outline.length < 3) { toast("この面はオフセットできません", true); return false; }
    var U = selSub.U, V = selSub.V, N = selSub.normal, pt0 = selSub.point;
    var pts = outline.map(function (p) {
      var dd = p.clone().sub(pt0);
      return { x: dd.dot(U), y: dd.dot(V) };
    });
    var off = offsetPolygon2d(pts, d);
    if (!off) {
      toast(d < 0 ? "小さくしすぎです（面が無くなります）" : "この面はオフセットできません", true);
      return false;
    }
    /* 面の裏側（立体の中）への深さ */
    var depth = 1;
    try {
      node.mesh.updateMatrixWorld(true);
      var pos = node.mesh.geometry.attributes.position;
      for (var vi = 0; vi < pos.count; vi++) {
        var wp = V3(pos.getX(vi), pos.getY(vi), pos.getZ(vi)).applyMatrix4(node.mesh.matrixWorld);
        depth = Math.max(depth, -wp.clone().sub(pt0).dot(N));
      }
    } catch (_) {}
    function prismGeo(shape, lift, extra) {
      var geo = new ExtrudeGeometry(shape, { depth: depth + (extra || 0), bevelEnabled: false, curveSegments: 24 });
      var mtx = new Matrix4().makeBasis(U, V.clone().negate(), N.clone().negate());
      mtx.setPosition(pt0.clone().addScaledVector(N, lift || 0));
      geo.applyMatrix4(mtx);
      geo.computeVertexNormals();
      return geo;
    }
    function shapeOf(list, flipY, wantCCW) {
      var pts2 = list.map(function (q) { return { x: q.x, y: flipY ? -q.y : q.y }; });
      var a2 = 0;
      for (var i2 = 0; i2 < pts2.length; i2++) {
        var pa = pts2[i2], pb = pts2[(i2 + 1) % pts2.length];
        a2 += pa.x * pb.y - pb.x * pa.y;
      }
      if ((a2 > 0) !== (wantCCW !== false)) pts2.reverse();
      var s = new Shape();
      pts2.forEach(function (q, i) {
        if (i === 0) s.moveTo(q.x, q.y); else s.lineTo(q.x, q.y);
      });
      s.closePath();
      return s;
    }
    function holeOf(list, flipY) {
      var pts2 = list.map(function (q) { return { x: q.x, y: flipY ? -q.y : q.y }; });
      var a2 = 0;
      for (var i2 = 0; i2 < pts2.length; i2++) {
        var pa = pts2[i2], pb = pts2[(i2 + 1) % pts2.length];
        a2 += pa.x * pb.y - pb.x * pa.y;
      }
      if (a2 > 0) pts2.reverse();   /* 穴は外側と逆向き（時計回り） */
      var h = new Path();
      pts2.forEach(function (q, i) {
        if (i === 0) h.moveTo(q.x, q.y); else h.lineTo(q.x, q.y);
      });
      h.closePath();
      return h;
    }
    var toolGeo;
    if (d > 0) {
      toolGeo = prismGeo(shapeOf(off, true));
    } else {
      /* 切り取り道具は外側へ少しはみ出させ、面の一致による薄い残りを防ぐ */
      var outer = offsetPolygon2d(pts, 0.5) || pts;
      var ring = shapeOf(outer, true);
      ring.holes.push(holeOf(off, true));
      toolGeo = prismGeo(ring, 0.5, 0.5);
    }
    history();
    var done = false;
    if (typeof Brush === "function" && typeof csgEvaluator !== "undefined" &&
        window.__i128 && window.__i128.worldGeo) {
      try {
        var ba = new Brush(window.__i128.worldGeo(node)); ba.updateMatrixWorld();
        var bb = new Brush(toolGeo); bb.updateMatrixWorld();
        var res = csgEvaluator.evaluate(ba, bb, d > 0 ? ADDITION : SUBTRACTION);
        var g = res.geometry;
        if (d < 0) {
          g = cleanSlivers(g, function (c) {
            var dd = c.clone().sub(pt0);
            return pointInPolygon2d({ x: dd.dot(U), y: dd.dot(V) }, off);
          });
        }
        g.computeVertexNormals();
        node.mesh.geometry.dispose();
        node.mesh.geometry = g;
        node.mesh.position.set(0, 0, 0);
        node.mesh.rotation.set(0, 0, 0);
        node.mesh.scale.set(1, 1, 1);
        if (node.edges) {
          node.edges.geometry.dispose();
          node.edges.geometry = new EdgesGeometry(g, 24);
        }
        if (node.params) delete node.params.basic;
        node.rawGeoData = typeof extractRawGeoData === "function" ? extractRawGeoData(g) : null;
        done = true;
      } catch (err) { done = false; }
    }
    if (!done && d > 0) {
      /* 合体できない環境では、広げた柱を重ねて置く */
      createCadNode({
        name: node.name + "（オフセット）", type: "imported", geometry: toolGeo, params: {},
        rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(toolGeo) : null,
        position: [0, 0, 0],
        customColor: "#" + node.mesh.material.color.getHexString(), skipHistory: true
      });
      done = true;
    }
    if (!done) {
      toast("この面はオフセットできませんでした", true);
      return false;
    }
    history(); refreshUI();
    /* 新しい面の輪郭で選択を残す（続けてオフセットできる） */
    selSub.outline = off.map(function (q) {
      return pt0.clone().addScaledVector(U, q.x).addScaledVector(V, q.y);
    });
    selSub.area = polygonArea(selSub.outline);
    redrawFaceHighlight();
    refreshFaceBar();
    toast("面をオフセットしました（" + (d > 0 ? "+" : "") + fmt(d) +
      " mm、面積 " + selSub.area.toFixed(1) + " mm²）");
    return true;
  }
  /* 選択した面をプッシュ／プルして高さを変える（＋で外へ、−で中へ） */
  function facePushPull(d) {
    if (!selSub || selSub.kind !== "face") {
      toast("先に面を選んでください（左上の「選択」で「面」を押してから面をクリック）", true);
      return false;
    }
    d = parseFloat(d);
    if (!isFinite(d) || d === 0) {
      toast("プッシュ／プル量を数値で入れてください（プラスで伸ばし、マイナスで押し込む）", true);
      return false;
    }
    var node = nodeById(selSub.nodeId);
    if (!node) { toast("立体が見つかりません", true); return false; }
    var meta = metaOf(node);
    if (meta && Math.abs(selSub.normal.dot(metaPlane(meta).N)) >= 0.9 &&
        ["rect", "circle", "polygon"].indexOf(meta.kind) >= 0) {
      var m = node.componentId ? JSON.parse(JSON.stringify(meta))
        : bakeTransformIntoMeta(node, meta);
      var pl0 = metaPlane(m);
      var topSide = selSub.normal.dot(pl0.N) >= 0;
      if ((m.height || 0) + d < 0.5) {
        toast("押し込みすぎです（高さが0.5mm未満になります）", true); return false;
      }
      if (!topSide) {
        var o = V3(m.origin[0], m.origin[1], m.origin[2]).addScaledVector(pl0.N, -d);
        m.origin = [o.x, o.y, o.z];
      }
      m.height = (m.height || 0) + d;
      history(); applyBasicGeometry(node, m); history(); refreshUI();
      selSub.point = selSub.point.clone().addScaledVector(selSub.normal, d);
      selSub.outline = selSub.outline.map(function (q) {
        return q.clone().addScaledVector(selSub.normal, d);
      });
      redrawFaceHighlight(); refreshFaceBar();
      toast("プッシュ／プルしました（" + (d > 0 ? "+" : "") + fmt(d) +
        " mm、高さ " + fmt(m.height) + " mm）");
      return true;
    }
    var outline = selSub.outline;
    if (!outline || outline.length < 3) { toast("この面はプッシュ／プルできません", true); return false; }
    var U = selSub.U, V = selSub.V, N = selSub.normal, pt0 = selSub.point;
    var pts = outline.map(function (p) {
      var dd = p.clone().sub(pt0);
      return { x: dd.dot(U), y: dd.dot(V) };
    });
    var depth = 1;
    try {
      node.mesh.updateMatrixWorld(true);
      var pos = node.mesh.geometry.attributes.position;
      for (var vi = 0; vi < pos.count; vi++) {
        var wp = V3(pos.getX(vi), pos.getY(vi), pos.getZ(vi)).applyMatrix4(node.mesh.matrixWorld);
        depth = Math.max(depth, -wp.clone().sub(pt0).dot(N));
      }
    } catch (_) {}
    if (d < 0 && -d > depth - 0.5) {
      toast("押し込みすぎです（立体の厚みを超えます）", true); return false;
    }
    var pts2 = pts.map(function (q) { return { x: q.x, y: d > 0 ? q.y : -q.y }; });
    var a2 = 0;
    for (var i2 = 0; i2 < pts2.length; i2++) {
      var pa = pts2[i2], pb = pts2[(i2 + 1) % pts2.length];
      a2 += pa.x * pb.y - pb.x * pa.y;
    }
    if (a2 < 0) pts2.reverse();
    var shape = new Shape();
    pts2.forEach(function (q, i) {
      if (i === 0) shape.moveTo(q.x, q.y); else shape.lineTo(q.x, q.y);
    });
    shape.closePath();
    var geo = new ExtrudeGeometry(shape, { depth: Math.abs(d) + 0.5, bevelEnabled: false, curveSegments: 24 });
    var mtx = d > 0
      ? new Matrix4().makeBasis(U, V, N)
      : new Matrix4().makeBasis(U, V.clone().negate(), N.clone().negate());
    mtx.setPosition(pt0.clone().addScaledVector(N, d > 0 ? -0.5 : 0.5));
    geo.applyMatrix4(mtx);
    geo.computeVertexNormals();
    history();
    var done = false;
    if (typeof Brush === "function" && typeof csgEvaluator !== "undefined" &&
        window.__i128 && window.__i128.worldGeo) {
      try {
        var ba = new Brush(window.__i128.worldGeo(node)); ba.updateMatrixWorld();
        var bb = new Brush(geo); bb.updateMatrixWorld();
        var res = csgEvaluator.evaluate(ba, bb, d > 0 ? ADDITION : SUBTRACTION);
        var g = res.geometry;
        if (d < 0) {
          g = cleanSlivers(g, function (c) {
            return c.clone().sub(pt0).dot(N) <= d + 0.02;
          });
        }
        g.computeVertexNormals();
        node.mesh.geometry.dispose();
        node.mesh.geometry = g;
        node.mesh.position.set(0, 0, 0);
        node.mesh.rotation.set(0, 0, 0);
        node.mesh.scale.set(1, 1, 1);
        if (node.edges) {
          node.edges.geometry.dispose();
          node.edges.geometry = new EdgesGeometry(g, 24);
        }
        if (node.params) delete node.params.basic;
        node.rawGeoData = typeof extractRawGeoData === "function" ? extractRawGeoData(g) : null;
        done = true;
      } catch (err) { done = false; }
    }
    if (!done) {
      toast("この面はプッシュ／プルできませんでした", true);
      return false;
    }
    history(); refreshUI();
    selSub.point = pt0.clone().addScaledVector(N, d);
    selSub.outline = outline.map(function (q) { return q.clone().addScaledVector(N, d); });
    redrawFaceHighlight(); refreshFaceBar();
    toast("プッシュ／プルしました（" + (d > 0 ? "+" : "") + fmt(d) + " mm）");
    return true;
  }
  function subSelectAt(e) {
    hideSketchDock();
    var hit = pickFace(e);
    if (!hit || !hit.normal || hit.faceIndex == null) {
      clearSubSelection();
      if (typeof selectNodes === "function") selectNodes([]);
      return false;
    }
    var outline = faceOutline(hit.node, hit.faceIndex);
    if (!outline || outline.length < 3) {
      toast("この面は選べませんでした", true);
      return false;
    }
    clearSubHighlight();
    var grp = new Group();
    grp.name = "basic-sub-selection";
    if (selFilter === "face") {
      var b = basisFromNormal(hit.normal);
      var shape = new Shape();
      outline.forEach(function (p, i) {
        var d = p.clone().sub(outline[0]);
        var u = d.dot(b.U), v = d.dot(b.V);
        if (i === 0) shape.moveTo(u, v); else shape.lineTo(u, v);
      });
      shape.closePath();
      var pl = { origin: outline[0].clone().addScaledVector(hit.normal, 0.06),
        U: b.U, V: b.V, N: b.N };
      var fill = shapePreview(shape, pl, 0, 0xff9f43);
      fill.material.opacity = 0.72;
      fill.material.depthWrite = false;
      grp.add(fill);
      grp.add(outlineOf(outline.map(function (p) {
        return p.clone().addScaledVector(hit.normal, 0.08);
      }), 0xff9f43));
      selSub = {
        kind: "face", nodeId: hit.node.id, point: hit.point.clone(),
        normal: hit.normal.clone(), U: b.U, V: b.V, faceIndex: hit.faceIndex,
        outline: outline, area: polygonArea(outline)
      };
      toast("面を選択しました（面積 " + selSub.area.toFixed(1) +
        " mm²）。上のボタンでこの面に描けます");
    } else if (selFilter === "edge") {
      var best = null;
      for (var i = 0; i < outline.length; i++) {
        var a = outline[i], c = outline[(i + 1) % outline.length];
        var ab = c.clone().sub(a);
        var t = ab.lengthSq() > 0
          ? Math.max(0, Math.min(1, hit.point.clone().sub(a).dot(ab) / ab.lengthSq())) : 0;
        var q = a.clone().addScaledVector(ab, t);
        var dist = q.distanceTo(hit.point);
        if (!best || dist < best.dist) best = { a: a, b: c, dist: dist };
      }
      grp.add(tubeBetween(
        best.a.clone().addScaledVector(hit.normal, 0.08),
        best.b.clone().addScaledVector(hit.normal, 0.08), 0xff9f43, 0.55));
      selSub = { kind: "edge", nodeId: hit.node.id, a: best.a, b: best.b,
        length: best.a.distanceTo(best.b) };
      toast("辺を選択しました（長さ " + selSub.length.toFixed(1) + " mm）");
    } else {
      /* 頂点はクリックした面だけでなく、立体全体の頂点から一番近いものを選ぶ */
      var bv = outline[0];
      try {
        hit.node.mesh.updateMatrixWorld(true);
        var posAttr = hit.node.mesh.geometry.attributes.position;
        var seen = {};
        for (var vi = 0; vi < posAttr.count; vi++) {
          var vp = V3(posAttr.getX(vi), posAttr.getY(vi), posAttr.getZ(vi))
            .applyMatrix4(hit.node.mesh.matrixWorld);
          var key = vp.x.toFixed(2) + "," + vp.y.toFixed(2) + "," + vp.z.toFixed(2);
          if (seen[key]) continue;
          seen[key] = 1;
          if (vp.distanceTo(hit.point) < bv.distanceTo(hit.point)) bv = vp;
        }
      } catch (_) {
        outline.forEach(function (p) {
          if (p.distanceTo(hit.point) < bv.distanceTo(hit.point)) bv = p;
        });
      }
      var dot = new Mesh(new SphereGeometry(1.6, 18, 14),
        new MeshBasicMaterial({ color: 0xff9f43, depthTest: false, transparent: true, opacity: 0.95 }));
      dot.position.copy(bv);
      dot.renderOrder = 999;
      grp.add(dot);
      selSub = { kind: "vertex", nodeId: hit.node.id, point: bv.clone() };
      toast("頂点を選択しました（" + fmt(bv.x) + ", " + fmt(bv.y) + ", " + fmt(bv.z) + " mm）");
    }
    subHighlight = grp;
    scene.add(grp);
    /* ボディ全体の選択表示（ギズモ・枠）は消し、面／辺／頂点だけ色を付ける */
    if (typeof selectNodes === "function") selectNodes([]);
    refreshFaceBar();
    return true;
  }
  function ppPreview() {
    if (!pp) return;
    var dist = pp.dist;
    setDimChip(fmt(dist) + " mm");
    setDimLabels([{ key: "height", label: "高さ", value: Math.abs(dist),
      anchor: pp.point.clone().addScaledVector(pp.normal, dist / 2),
      apply: function (v) { ppConfirm((dist < 0 ? -1 : 1) * Math.abs(v)); } }]);
    setMeasure("距離", fmt(dist));
    guide("プッシュ／プル：" + fmt(dist) + " mm（クリックで確定、数値+Enterでも確定、Escで取消）");
    if (pp.kind === "basic") {
      var meta = JSON.parse(JSON.stringify(pp.meta));
      meta.height = (pp.baseHeight || 0) + dist * pp.sign;
      var pl = metaPlane(meta);
      var ppNode = nodeById(pp.nodeId);
      if (ppNode && ppNode.componentId) pl.origin.add(ppNode.mesh.position);
      setPreview(shapePreview(shapeForMeta(meta), pl, meta.height, 0x38bdf8));
    } else if (pp.kind === "outline") {
      var shape2 = new Shape();
      pp.pts2d.forEach(function (p, i) { if (i === 0) shape2.moveTo(p.x, p.y); else shape2.lineTo(p.x, p.y); });
      shape2.closePath();
      setPreview(shapePreview(shape2, pp.plane, dist, 0x38bdf8));
    } else if (pp.apply) {
      pp.apply(dist);
      clearPreview();
    }
  }
  function ppStart(e) {
    var hit = pickFace(e);
    if (!hit || !hit.normal) {
      toast("プッシュ／プルする面をクリックしてください（面に線を描く従来機能は Shift+P）", true);
      return false;
    }
    var node = hit.node, meta = metaOf(node);
    pp = { nodeId: node.id, point: hit.point, normal: hit.normal, dist: 0, rayT0: null, sign: 1 };
    if (typeof nxRayAxisT === "function") pp.rayT0 = nxRayAxisT(hit.ray, hit.point, hit.normal);
    pp.startClientY = e.clientY;
    if (meta && Math.abs(hit.normal.dot(metaPlane(meta).N)) >= 0.9) {
      var pl = metaPlane(meta);
      var dotN = hit.normal.dot(pl.N);
      pp.kind = "basic";
      pp.meta = node.componentId ? JSON.parse(JSON.stringify(meta)) : bakeTransformIntoMeta(node, meta);
      pp.baked = !node.componentId;
      pp.baseHeight = meta.height || 0;
      pp.sign = dotN >= 0 ? 1 : -1;
      if (pp.sign < 0 && Math.abs(pp.baseHeight) < 0.001) pp.sign = 1;
    } else if (node.type === "box" && Math.abs(node.mesh.rotation.x) < 0.001 &&
        Math.abs(node.mesh.rotation.y) < 0.001 && Math.abs(node.mesh.rotation.z) < 0.001) {
      var ax = ["x", "y", "z"].reduce(function (best, k) {
        return Math.abs(hit.normal[k]) > Math.abs(hit.normal[best]) ? k : best;
      }, "x");
      var dimKey = { x: "width", y: "height", z: "depth" }[ax];
      var base = { dim: node.params[dimKey], pos: node.mesh.position.clone() };
      var sgn = hit.normal[ax] >= 0 ? 1 : -1;
      pp.kind = "param";
      pp.apply = function (dist) {
        var nd = Math.max(0.1, base.dim + dist);
        node.params[dimKey] = nd;
        if (dimKey === "width") node.params.topWidth = nd;
        if (dimKey === "depth") node.params.topDepth = nd;
        node.mesh.position.copy(base.pos);
        node.mesh.position[ax] += sgn * (nd - base.dim) / 2;
        if (typeof rebuildNodeGeometry === "function") rebuildNodeGeometry(node);
      };
      pp.restore = function () { pp.apply(0); };
      pp.base = base; pp.dimKey = dimKey;
    } else if (node.type === "cylinder" && Math.abs(Math.abs(hit.normal.y) - 1) < 0.1) {
      var baseH = node.params.height, basePos = node.mesh.position.clone();
      var sgnY = hit.normal.y >= 0 ? 1 : -1;
      pp.kind = "param";
      pp.apply = function (dist) {
        var nd = Math.max(0.1, baseH + dist);
        node.params.height = nd;
        node.mesh.position.copy(basePos);
        node.mesh.position.y += sgnY * (nd - baseH) / 2;
        if (typeof rebuildNodeGeometry === "function") rebuildNodeGeometry(node);
      };
      pp.restore = function () { pp.apply(0); };
      pp.base = { dim: baseH, pos: basePos }; pp.dimKey = "height";
    } else {
      var outline = hit.faceIndex != null ? faceOutline(node, hit.faceIndex) : null;
      if (!outline || outline.length < 3) {
        toast("この面はプッシュ／プルできません。Shift+Pの面スケッチ引っ張りをお使いください", true);
        pp = null; return false;
      }
      var b = basisFromNormal(hit.normal);
      var pl2 = { origin: outline[0].clone(), U: b.U, V: b.V, N: b.N };
      pp.kind = "outline"; pp.plane = pl2;
      pp.pts2d = outline.map(function (p) { var uv = uvOf(pl2, p); return { x: uv.u, y: uv.v }; });
    }
    phase = 1;
    history();
    ppPreview();
    return true;
  }
  function ppUpdate(e) {
    if (!pp) return;
    var rc = rayFromEvent(e);
    var dist = null;
    if (typeof nxRayAxisT === "function" && pp.rayT0 != null) {
      var t = nxRayAxisT(rc.ray, pp.point, pp.normal);
      if (isFinite(t)) dist = t - pp.rayT0;
    }
    if (dist == null || Math.abs(dist) > 100000) {
      dist = (pp.startClientY - e.clientY) * 0.5;
    }
    pp.dist = snapVal(dist);
    ppPreview();
  }
  function ppConfirm(dist) {
    if (!pp) return;
    if (dist != null) pp.dist = dist;
    var node = nodeById(pp.nodeId);
    if (Math.abs(pp.dist) < 0.01) { toast("距離が0です。動かすか数値を入れてください", true); return; }
    if (pp.kind === "basic" && node) {
      var meta = JSON.parse(JSON.stringify(pp.meta));
      meta.height = (pp.baseHeight || 0) + pp.dist * pp.sign;
      if (Math.abs(meta.height) < 0.01) { toast("高さが0になります", true); return; }
      if (pp.baked) {
        node.mesh.position.set(0, 0, 0);
        node.mesh.rotation.set(0, 0, 0);
        node.mesh.scale.set(1, 1, 1);
      }
      applyBasicGeometry(node, meta);
      node.name = meta.kind === "circle" ? "円柱" : meta.kind === "polygon" ? "多角柱" : "箱";
      selectNodes([node.id]);
      lastOp = { kind: "pushpull", nodeId: node.id, baseHeight: pp.baseHeight || 0, sign: pp.sign, meta: pp.meta };
      toast(node.name + "：高さ " + fmt(Math.abs(meta.height)) + " mm");
      fitIfHuge(node);
    } else if (pp.kind === "param" && node) {
      pp.apply(pp.dist);
      selectNodes([node.id]);
      lastOp = { kind: "pushpull-param", nodeId: node.id, apply: pp.apply, base: pp.base };
      toast("プッシュ／プル：" + fmt(pp.dist) + " mm");
    } else if (pp.kind === "outline") {
      var shape = new Shape();
      pp.pts2d.forEach(function (p, i) { if (i === 0) shape.moveTo(p.x, p.y); else shape.lineTo(p.x, p.y); });
      shape.closePath();
      var geo = new ExtrudeGeometry(shape, { depth: Math.abs(pp.dist), bevelEnabled: false, curveSegments: 24 });
      var m = new Matrix4().makeBasis(pp.plane.U, pp.plane.V, pp.plane.N);
      var origin = pp.plane.origin.clone();
      if (pp.dist < 0) origin.addScaledVector(pp.plane.N, pp.dist);
      m.setPosition(origin);
      geo.applyMatrix4(m);
      geo.computeVertexNormals();
      var created = createCadNode({
        name: "プッシュ／プル", type: "imported", geometry: geo, params: {},
        rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null,
        position: [0, 0, 0], customColor: node ? "#" + node.mesh.material.color.getHexString() : "#7dd3fc",
        skipHistory: true
      });
      selectNodes([created.id]);
      lastOp = null;
      toast(pp.dist < 0
        ? "押し込みました（元の立体との重なりは切り取りません）"
        : "引っ張りました：" + fmt(pp.dist) + " mm");
    }
    history(); refreshUI();
    setMeasure("距離", fmt(pp.dist));
    pp = null; phase = 0; clearPreview(); setDimChip("");
    guide("できました。続けて別の面もプッシュ／プルできます（数値+Enterで距離修正、Spaceで選択）");
  }

  /* ---------- 移動（Ctrlでコピー、x数字で連続コピー） ---------- */
  function cloneBodies(srcIds) {
    if (!(window.__i128 && window.__i128.copyBodies && window.__i128.pasteBodies)) return [];
    var keep = selectedIds.slice();
    selectNodes(srcIds);
    window.__i128.copyBodies(false);
    window.__i128.pasteBodies();
    var created = selectedIds.slice();
    created.forEach(function (id, i) {
      var n = nodeById(id), s = nodeById(srcIds[i]);
      if (n && s && s.componentId) n.componentId = s.componentId;
      if (n && s) n.group = s.group || "";
    });
    if (!created.length) selectNodes(keep);
    return created;
  }
  function moveStart(e) {
    var hit = pickFace(e);
    var ids;
    if (hit && selectedIds.indexOf(hit.node.id) >= 0 && selectedIds.length > 1) ids = selectedIds.slice();
    else if (hit) ids = [hit.node.id];
    else if (selectedIds.length) ids = selectedIds.slice();
    else { toast("移動する立体をクリックしてください", true); return false; }
    ids = ids.filter(function (id) { var n = nodeById(id); return n && !n.locked && !n.parentId; });
    if (!ids.length) { toast("ロック中の立体は移動できません", true); return false; }
    var grab = hit ? hit.point.clone() : groundPoint(e, 0);
    if (!grab) return false;
    history();
    mv = {
      srcIds: ids, ids: ids.slice(), grab: grab, delta: V3(0, 0, 0),
      copy: !!(e.ctrlKey || e.metaKey), origPos: {}, startClientY: e.clientY
    };
    ids.forEach(function (id) { mv.origPos[id] = nodeById(id).mesh.position.clone(); });
    if (mv.copy) makeMoveCopies();
    selectNodes(mv.ids);
    phase = 1;
    guide(mv.copy ? "コピー移動中：置く場所をクリック（数値+Enterで距離確定）"
      : "移動中：置く場所をクリック（Ctrlでコピーに切替、数値+Enterで距離確定）");
    setMeasure("距離", "0");
    return true;
  }
  function makeMoveCopies() {
    var created = cloneBodies(mv.srcIds);
    if (!created.length) { mv.copy = false; return; }
    mv.ids = created;
    mv.origPos = {};
    created.forEach(function (id, i) {
      var src = nodeById(mv.srcIds[i]);
      mv.origPos[id] = src ? src.mesh.position.clone() : nodeById(id).mesh.position.clone();
      nodeById(id).mesh.position.copy(mv.origPos[id]).add(mv.delta);
    });
    selectNodes(mv.ids);
  }
  function toggleMoveCopy() {
    if (!mv) return;
    if (!mv.copy) {
      /* 原本を戻してコピーを動かす */
      mv.srcIds.forEach(function (id) {
        var n = nodeById(id);
        if (n && mv.origPos[id]) n.mesh.position.copy(mv.origPos[id]);
      });
      mv.copy = true;
      makeMoveCopies();
      toast("コピー移動に切り替えました");
    } else {
      mv.ids.forEach(function (id) {
        if (mv.srcIds.indexOf(id) < 0 && typeof deleteNodeRecursive === "function") deleteNodeRecursive(id, true);
      });
      mv.copy = false;
      mv.ids = mv.srcIds.slice();
      mv.origPos = {};
      mv.ids.forEach(function (id) { mv.origPos[id] = nodeById(id).mesh.position.clone(); });
      applyMoveDelta();
      selectNodes(mv.ids);
      toast("通常の移動に戻しました");
    }
    refreshUI();
  }
  function applyMoveDelta() {
    if (!mv) return;
    mv.ids.forEach(function (id) {
      var n = nodeById(id);
      if (n && mv.origPos[id]) n.mesh.position.copy(mv.origPos[id]).add(mv.delta);
    });
    var len = mv.delta.length();
    setDimChip(fmt(len) + " mm");
    (function (dirNow) {
      setDimLabels([{ key: "distance", label: "距離", value: len,
        anchor: mv.grab.clone().addScaledVector(mv.delta, 0.5),
        apply: function (v) {
          mv.delta.copy(dirNow).multiplyScalar(Math.abs(v));
          applyMoveDelta();
          moveConfirm();
        } }]);
    })(len > 0.001 ? mv.delta.clone().normalize() : V3(1, 0, 0));
    setMeasure("距離", fmt(len));
    var g = new Group();
    if (len > 0.01) {
      g.add(tubeBetween(mv.grab, mv.grab.clone().add(mv.delta),
        axisHit ? AXIS[axisHit].color : 0xfacc15, 0.35));
    }
    setPreview(g);
    guide(axisGuideText((mv.copy ? "コピー移動" : "移動") + "：" + fmt(len) +
      " mm（クリックで確定、数値+Enterでも確定）"), axisHit);
  }
  function moveUpdate(e) {
    if (!mv) return;
    if (axisLock === "y") {
      var scale = activeCamera.position.distanceTo(orbit.target) / 600;
      mv.delta = V3(0, (mv.startClientY - e.clientY) * scale, 0);
      axisHit = "y";
    } else {
      var p = groundPoint(e, mv.grab.y);
      if (!p) return;
      var target = inferAxis(mv.grab, p);
      mv.delta = target.clone().sub(mv.grab);
      if (axisLock && axisLock !== "y") {
        var a = axisVec(axisLock);
        mv.delta = a.multiplyScalar(mv.delta.dot(axisVec(axisLock)));
        axisHit = axisLock;
      }
    }
    if (snapStep() && mv.ids.length && mv.origPos[mv.ids[0]]) {
      /* 移動量ではなく移動後の絶対座標をグリッドの整数倍に止める */
      var o0 = mv.origPos[mv.ids[0]];
      mv.delta.set(snapVal(o0.x + mv.delta.x) - o0.x,
        snapVal(o0.y + mv.delta.y) - o0.y,
        snapVal(o0.z + mv.delta.z) - o0.z);
    } else {
      mv.delta.set(snapVal(mv.delta.x), snapVal(mv.delta.y), snapVal(mv.delta.z));
    }
    applyMoveDelta();
  }
  function cancelMove() {
    if (!mv) return;
    if (mv.copy) {
      mv.ids.forEach(function (id) {
        if (mv.srcIds.indexOf(id) < 0 && typeof deleteNodeRecursive === "function") deleteNodeRecursive(id, true);
      });
      selectNodes(mv.srcIds);
    } else {
      mv.ids.forEach(function (id) {
        var n = nodeById(id);
        if (n && mv.origPos[id]) n.mesh.position.copy(mv.origPos[id]);
      });
    }
    mv = null;
    refreshUI();
  }
  function moveConfirm(dist) {
    if (!mv) return;
    if (dist != null) {
      var dir = mv.delta.length() > 0.001 ? mv.delta.clone().normalize()
        : (axisLock ? axisVec(axisLock) : V3(1, 0, 0));
      mv.delta = dir.multiplyScalar(dist);
      axisHit = null;
      applyMoveDelta();
    }
    var done = mv;
    mv = null; phase = 0; clearPreview(); setDimChip("");
    history(); refreshUI();
    selectNodes(done.ids);
    lastOp = {
      kind: done.copy ? "array" : "move",
      srcIds: done.srcIds, ids: done.ids.slice(), origPos: done.origPos,
      delta: done.delta.clone(), copy: done.copy, arrayIds: []
    };
    setMeasure("距離", fmt(done.delta.length()));
    guide(done.copy
      ? "コピーを置きました。x数字+Enterで連続コピー（例 x5＝コピー合計5個）、/数字で等分"
      : "移動しました。数値+Enterで距離を直せます。続けて別の立体も移動できます");
    toast((done.copy ? "コピー移動" : "移動") + "：" + fmt(done.delta.length()) + " mm");
  }
  function arrayCopies(text) {
    if (!lastOp || lastOp.kind !== "array") return false;
    var m = String(text).trim().match(/^([xX*\/])\s*(\d+)$/);
    if (!m) return false;
    var n = Math.max(1, Math.min(100, parseInt(m[2], 10)));
    /* 前回の配列分を消して作り直す */
    (lastOp.arrayIds || []).forEach(function (id) {
      if (typeof deleteNodeRecursive === "function") deleteNodeRecursive(id, true);
    });
    lastOp.arrayIds = [];
    history();
    var createdAll = lastOp.ids.slice();
    if (m[1] === "/") {
      /* 既に置いたコピーまでの間をn等分 */
      for (var i = 1; i < n; i++) {
        var ids1 = cloneBodies(lastOp.srcIds);
        ids1.forEach(function (id, j) {
          var src = nodeById(lastOp.srcIds[j]);
          if (src) nodeById(id).mesh.position.copy(src.mesh.position)
            .addScaledVector(lastOp.delta, i / n);
        });
        lastOp.arrayIds = lastOp.arrayIds.concat(ids1);
        createdAll = createdAll.concat(ids1);
      }
      toast("間を" + n + "等分してコピーを置きました（コピー合計" + n + "個）");
    } else {
      for (var k = 2; k <= n; k++) {
        var ids2 = cloneBodies(lastOp.srcIds);
        ids2.forEach(function (id, j) {
          var src = nodeById(lastOp.srcIds[j]);
          if (src) nodeById(id).mesh.position.copy(src.mesh.position)
            .addScaledVector(lastOp.delta, k);
        });
        lastOp.arrayIds = lastOp.arrayIds.concat(ids2);
        createdAll = createdAll.concat(ids2);
      }
      toast("連続コピー：コピー合計" + n + "個を等間隔に並べました");
    }
    selectNodes(createdAll);
    history(); refreshUI();
    guide("並べました。x数字+Enterで個数を変えられます（Spaceで選択）");
    return true;
  }

  /* ---------- メジャー（補助線） ---------- */
  function ensureGuideGroup() {
    if (!guideGroup) { guideGroup = new Group(); guideGroup.name = "basic-guides"; scene.add(guideGroup); }
    return guideGroup;
  }
  function addGuide(a, b) {
    var g = ensureGuideGroup();
    // 破線マテリアルは同梱バンドルに無いため、短い線分で破線を描く
    var pts = [], len = a.distanceTo(b), dir = b.clone().sub(a).normalize();
    for (var d = 0; d < len; d += 7) {
      pts.push(a.clone().addScaledVector(dir, d));
      pts.push(a.clone().addScaledVector(dir, Math.min(len, d + 4)));
    }
    if (!pts.length) pts = [a.clone(), b.clone()];
    var geo = new BufferGeometry().setFromPoints(pts);
    var line = new LineSegments(geo, new LineBasicMaterial({
      color: 0xfacc15, depthTest: false, transparent: true, opacity: 0.95
    }));
    line.raycast = function () {};
    line.renderOrder = 997;
    g.add(line);
    [a, b].forEach(function (p) {
      var dot = new Mesh(new SphereGeometry(0.7, 10, 10),
        new MeshBasicMaterial({ color: 0xfacc15, depthTest: false }));
      dot.position.copy(p);
      dot.raycast = function () {};
      dot.renderOrder = 997;
      g.add(dot);
    });
    guides.push({ a: a.clone(), b: b.clone() });
  }
  function clearGuides() {
    if (guideGroup) {
      guideGroup.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      scene.remove(guideGroup);
      guideGroup = null;
    }
    guides = [];
    toast("補助線を全部消しました");
  }
  function tapeFinish(endPt) {
    addGuide(startPt, endPt);
    var dist = startPt.distanceTo(endPt);
    lastOp = { kind: "tape", a: startPt.clone(), dir: endPt.clone().sub(startPt).normalize() };
    phase = 0; startPt = null; curPt = null; clearPreview();
    setMeasure("距離", fmt(dist));
    guide("補助線：" + fmt(dist) + " mm。続けて測れます（Shift+Tで補助線を全部消す）");
    toast("距離 " + fmt(dist) + " mm の補助線を引きました");
  }

  /* ---------- 消しゴム・ペイント ---------- */
  function eraseAt(e) {
    var hit = pickFace(e);
    if (!hit) return false;
    if (hit.node.locked) { toast("ロック中の立体は消せません", true); return false; }
    if (!erasing) history();
    if (typeof deleteNodeRecursive === "function") deleteNodeRecursive(hit.node.id, true);
    refreshUI();
    toast("「" + hit.node.name + "」を消しました（Ctrl+Zで戻せます）");
    return true;
  }
  function paintAt(e) {
    var hit = pickFace(e);
    if (!hit) { toast("塗る立体をクリックしてください", true); return false; }
    history();
    if (hit.node.mesh.material.color) hit.node.mesh.material.color.set(paintColor);
    hit.node.customColor = paintColor;
    selectNodes([hit.node.id]);
    history(); refreshUI();
    toast("「" + hit.node.name + "」を塗りました");
    return true;
  }

  /* ---------- グループ化・コンポーネント化 ---------- */
  function makeGroup() {
    if (!selectedIds.length) { toast("グループ化する立体を選んでください", true); return; }
    var b = $("btn128-group");
    if (b) b.click();
  }
  function makeComponent() {
    if (selectedIds.length !== 1) {
      toast("部品（コンポーネント）にする立体を1つ選んでください。複数はShift+Gでグループ化できます", true);
      return;
    }
    var src = nodeById(selectedIds[0]);
    if (src && (metaOf(src) || src.type === "imported")) {
      // 形状データを持つ立体は、コピー経由で複製して同じコンポーネントにする
      if (!src.componentId) src.componentId = "comp" + Date.now().toString(36);
      var created = cloneBodies([src.id]);
      if (created.length) {
        var copy = nodeById(created[0]);
        copy.componentId = src.componentId;
        copy.name = src.name;
        copy.mesh.position.copy(src.mesh.position).add(V3(40, 0, 0));
        selectNodes([copy.id]);
        history(); refreshUI();
        toast("部品（コンポーネント）を作りました。寸法を変えると同じ部品全部に反映されます");
        return;
      }
    }
    var b = $("btn132-component");
    if (b) b.click();
  }
  function expandGroupSelection(clickedId) {
    var n = nodeById(clickedId);
    if (!n || !n.group) return;
    var ids = bodies().filter(function (x) { return x.group === n.group; })
      .map(function (x) { return x.id; });
    if (ids.length > 1) {
      selectNodes(ids);
      toast("グループ「" + n.group + "」の" + ids.length + "件をまとめて選びました");
    }
  }

  /* ---------- 測定ボックスの数値確定 ---------- */
  function parseNums(text) {
    return String(text).split(/[,xX×\s]+/).filter(function (s) { return s !== ""; })
      .map(function (s) { return parseFloat(s); });
  }
  function applyMeasure(text) {
    text = String(text || "").trim();
    if (!text) return;
    if (arrayCopies(text)) { measureInput.blur(); return; }
    var bf = window.__basicFlow && window.__basicFlow.state();
    if (tool === "rotRect" && plane && rr && phase === 1) {
      var rnums = parseNums(text);
      if (rnums.length >= 1 && isFinite(rnums[0]) && rnums[0] > 0) {
        var rdir = curPt && curPt.distanceTo(rr.p1) > 0.001
          ? curPt.clone().sub(rr.p1).normalize() : plane.U.clone();
        rr.dir = rdir;
        rr.len = Math.abs(rnums[0]);
        rr.p2 = rr.p1.clone().addScaledVector(rdir, rr.len);
        rr.perp = new Vector3().crossVectors(plane.N, rdir).normalize();
        if (rnums.length >= 2 && isFinite(rnums[1]) && rnums[1] !== 0) {
          var rsign = curPt && curPt.clone().sub(rr.p1).dot(rr.perp) < 0 ? -1 : 1;
          finishRotRect(rr.len, rsign * Math.abs(rnums[1]));
        } else {
          phase = 2; curPt = rr.p2.clone(); drawPreview();
          guide("回転長方形：長さ " + fmt(rr.len) + " mm。幅を決めてクリック（幅の数値+Enterでも確定）");
        }
      } else toast("長さの数値を入れてください（例 60 または 60,40）", true);
    } else if (tool === "rotRect" && plane && rr && phase === 2) {
      var wnums = parseNums(text);
      if (wnums.length >= 2 && wnums.every(isFinite) && wnums[0] > 0 && wnums[1] !== 0) {
        var wsign = curPt && curPt.clone().sub(rr.p1).dot(rr.perp) < 0 ? -1 : 1;
        finishRotRect(Math.abs(wnums[0]), wsign * Math.abs(wnums[1]));
      } else if (wnums.length === 1 && isFinite(wnums[0]) && wnums[0] !== 0) {
        var wsign2 = curPt && curPt.clone().sub(rr.p1).dot(rr.perp) < 0 ? -1 : 1;
        finishRotRect(rr.len, wsign2 * Math.abs(wnums[0]));
      } else toast("例：60,40（長さ,幅）または幅だけ入れてください", true);
    } else if (phase === 1 && tool === "rect" && plane) {
      var nums = parseNums(text);
      if (nums.length >= 2 && nums.every(isFinite)) {
        var su = curPt ? Math.sign(uvOf(plane, curPt).u) || 1 : 1;
        var sv = curPt ? Math.sign(uvOf(plane, curPt).v) || 1 : 1;
        finishRect(su * Math.abs(nums[0]), sv * Math.abs(nums[1]));
      } else if (nums.length === 1 && isFinite(nums[0])) {
        finishRect(Math.abs(nums[0]), Math.abs(nums[0]));
      } else toast("例：5000,8000 のように入れてください", true);
    } else if (phase === 1 && (tool === "circle" || tool === "polygon" || tool === "arc") && plane) {
      var r = /^d/i.test(text) ? parseFloat(text.slice(1)) / 2 : parseFloat(text);
      if (isFinite(r) && r > 0) {
        if (tool === "circle") finishCircle(r);
        else if (tool === "polygon") finishPolygon(r);
        else finishArc(r);
      } else toast("半径の数値を入れてください", true);
    } else if (phase === 1 && tool === "line" && startPt) {
      var len = parseFloat(text);
      if (isFinite(len) && len > 0 && curPt) {
        var dir = curPt.clone().sub(startPt);
        if (dir.length() < 0.001) dir = V3(1, 0, 0);
        finishLine(startPt.clone().addScaledVector(dir.normalize(), len));
      } else toast("長さの数値を入れてください", true);
    } else if (phase === 1 && tool === "pushpull" && pp) {
      var pd = parseFloat(text);
      if (isFinite(pd)) ppConfirm(pd); else toast("距離の数値を入れてください", true);
    } else if (phase === 1 && tool === "move" && mv) {
      var md = parseFloat(text);
      if (isFinite(md)) moveConfirm(md); else toast("距離の数値を入れてください", true);
    } else if (phase === 1 && tool === "tape" && startPt) {
      var td = parseFloat(text);
      if (isFinite(td) && td > 0 && curPt) {
        var tdir = curPt.clone().sub(startPt);
        if (tdir.length() < 0.001) tdir = V3(1, 0, 0);
        tapeFinish(startPt.clone().addScaledVector(tdir.normalize(), td));
      } else toast("距離の数値を入れてください", true);
    } else if (lastOp && lastOp.kind === "rect") {
      var node = nodeById(lastOp.nodeId), meta = metaOf(node);
      var nums2 = parseNums(text);
      if (node && meta && nums2.length >= 1 && nums2.every(isFinite)) {
        history();
        meta.w = Math.sign(meta.w || 1) * Math.abs(nums2[0]);
        if (nums2.length >= 2) meta.d = Math.sign(meta.d || 1) * Math.abs(nums2[1]);
        applyBasicGeometry(node, meta);
        history(); refreshUI(); fitIfHuge(node);
        setMeasure("長方形", fmt(Math.abs(meta.w)) + "," + fmt(Math.abs(meta.d)));
        toast("長方形を " + fmt(Math.abs(meta.w)) + " × " + fmt(Math.abs(meta.d)) + " mm に直しました");
      }
    } else if (lastOp && (lastOp.kind === "circle" || lastOp.kind === "polygon")) {
      var node2 = nodeById(lastOp.nodeId), meta2 = metaOf(node2);
      var r2 = /^d/i.test(text) ? parseFloat(text.slice(1)) / 2 : parseFloat(text);
      if (node2 && meta2 && isFinite(r2) && r2 > 0) {
        history();
        meta2.r = r2;
        applyBasicGeometry(node2, meta2);
        history(); refreshUI(); fitIfHuge(node2);
        setMeasure("半径", fmt(r2));
        toast("半径を " + fmt(r2) + " mm に直しました");
      }
    } else if (lastOp && lastOp.kind === "pushpull") {
      var node3 = nodeById(lastOp.nodeId);
      var pd2 = parseFloat(text);
      if (node3 && isFinite(pd2)) {
        var meta3 = JSON.parse(JSON.stringify(lastOp.meta));
        meta3.height = (lastOp.baseHeight || 0) + pd2 * lastOp.sign;
        if (Math.abs(meta3.height) > 0.01) {
          history();
          applyBasicGeometry(node3, meta3);
          history(); refreshUI(); fitIfHuge(node3);
          setMeasure("距離", fmt(pd2));
          toast("高さを " + fmt(Math.abs(meta3.height)) + " mm に直しました");
        }
      }
    } else if (lastOp && lastOp.kind === "pushpull-param") {
      var pd3 = parseFloat(text);
      if (isFinite(pd3) && lastOp.apply) {
        history();
        lastOp.apply(pd3);
        history(); refreshUI();
        setMeasure("距離", fmt(pd3));
        toast("距離を " + fmt(pd3) + " mm に直しました");
      }
    } else if (lastOp && (lastOp.kind === "move" || lastOp.kind === "array")) {
      var md2 = parseFloat(text);
      if (isFinite(md2) && lastOp.delta.length() > 0.001) {
        var dir2 = lastOp.delta.clone().normalize();
        lastOp.delta = dir2.multiplyScalar(md2);
        history();
        lastOp.ids.forEach(function (id) {
          var n = nodeById(id);
          if (n && lastOp.origPos[id]) n.mesh.position.copy(lastOp.origPos[id]).add(lastOp.delta);
        });
        /* 配列分も間隔に合わせて置き直す */
        if (lastOp.kind === "array" && lastOp.arrayIds && lastOp.arrayIds.length) {
          var per = Math.max(1, lastOp.srcIds.length);
          lastOp.arrayIds.forEach(function (id, i) {
            var k = Math.floor(i / per) + 2;
            var src = nodeById(lastOp.srcIds[i % per]);
            var n2 = nodeById(id);
            if (src && n2) n2.mesh.position.copy(src.mesh.position).addScaledVector(lastOp.delta, k);
          });
        }
        history(); refreshUI();
        setMeasure("距離", fmt(md2));
        toast("距離を " + fmt(md2) + " mm に直しました");
      }
    } else if (lastOp && lastOp.kind === "line") {
      var node4 = nodeById(lastOp.nodeId);
      var len2 = parseFloat(text);
      if (node4 && isFinite(len2) && len2 > 0) {
        var b = lastOp.a.clone().addScaledVector(lastOp.dir, len2);
        history();
        node4.params.curvePoints = [lastOp.a, b].map(function (p) {
          return fmt(p.x) + "," + fmt(p.y) + "," + fmt(p.z);
        }).join(";");
        if (typeof rebuildNodeGeometry === "function") rebuildNodeGeometry(node4);
        history(); refreshUI();
        setMeasure("長さ", fmt(len2));
        toast("線の長さを " + fmt(len2) + " mm に直しました");
      }
    } else if (bf && bf.phase === "pull-ready") {
      var hd = parseFloat(text);
      if (isFinite(hd) && hd !== 0) {
        bf.height = hd;
        window.__basicFlow.confirm();
        setMeasure("距離", fmt(hd));
      }
    } else {
      toast("先にツールを動かしてから数値を入れてください", true);
      return;
    }
    if (measureInput) measureInput.blur();
  }

  /* ---------- ポインタ操作 ---------- */
  function onPointerDown(e) {
    lastClient = { x: e.clientX, y: e.clientY };
    applyMouseCfg();
    if (typeof renderer === "undefined" || e.target !== renderer.domElement) return;
    if (e.button !== 0) {
      /* 右・中ボタンは割り当てどおり（回転／パン／ズームはOrbitControls、
         メニューは右クリックメニュー、描画・選択・なしは視点操作にしない） */
      var actR = mouseActionFor(e);
      if (actR === "menu" && typeof nxShowCtxMenu === "function") {
        e.preventDefault(); e.stopPropagation(); nxShowCtxMenu(e.clientX, e.clientY);
      } else if (actR === "draw" || actR === "select" || actR === "none") {
        e.stopPropagation();
      }
      return;
    }
    if (document.activeElement === measureInput || document.activeElement === polySidesEl) {
      document.activeElement.blur();
    }
    /* キー併用・左ボタンの割り当て（移動ツールのCtrlコピーだけは従来どおり優先） */
    var act = mouseActionFor(e);
    var hasMod = e.ctrlKey || e.metaKey || e.altKey || e.shiftKey;
    if (tool === "move" && (e.ctrlKey || e.metaKey)) act = "draw";
    if (act !== "draw" && (hasMod || act !== "orbit" || tool !== "select")) {
      if (act === "orbit" || act === "pan" || act === "zoom") {
        /* 選択系ツールでOrbitControlsの標準動作と一致する場合は任せる
           （Shift+クリックの追加選択などを壊さない） */
        if (tool === "select" || tool === "rotate" || tool === "scale") {
          var baseAct = { 0: "orbit", 1: "zoom", 2: "pan" }[orbit.mouseButtons.LEFT];
          var nativeAct = baseAct;
          if ((e.shiftKey || e.ctrlKey || e.metaKey) && baseAct === "orbit") nativeAct = "pan";
          else if ((e.shiftKey || e.ctrlKey || e.metaKey) && baseAct === "pan") nativeAct = "orbit";
          if (act === nativeAct) return;
        }
        e.preventDefault(); e.stopPropagation();
        viewDrag = { x: e.clientX, y: e.clientY, pan: act === "pan", zoom: act === "zoom" };
        return;
      }
      if (act === "select") {
        if (tool === "select") return;   /* 範囲選択ハンドラ側で処理 */
        e.preventDefault(); e.stopPropagation();
        if (typeof nxBoxSelStart === "function") nxBoxSelStart(e);
        return;
      }
      if (act === "menu") {
        e.preventDefault(); e.stopPropagation();
        if (typeof nxShowCtxMenu === "function") nxShowCtxMenu(e.clientX, e.clientY);
        return;
      }
      if (act === "none") { e.preventDefault(); e.stopPropagation(); return; }
    }
    if (act === "orbit" && !hasMod && tool !== "select") {
      e.preventDefault(); e.stopPropagation();
      viewDrag = { x: e.clientX, y: e.clientY, pan: false, zoom: false };
      return;
    }
    if (tool === "select" || tool === "rotate" || tool === "scale") {
      if (tool === "select" && selFilter !== "body" &&
          !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        selDown = { x: e.clientX, y: e.clientY };
      }
      if (tool === "select" && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        var hit = pickFace(e);
        if (hit && hit.node.group) {
          var id = hit.node.id;
          setTimeout(function () {
            if (tool === "select" && selectedIds.indexOf(id) >= 0) expandGroupSelection(id);
          }, 0);
        }
      }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    /* 描画中に視点の慣性でカメラが流れるとクリック位置がずれるため止める */
    if (typeof orbit !== "undefined" && orbit) {
      orbit.enableDamping = false;
      orbit.enabled = false;
    }
    dragStart = { x: e.clientX, y: e.clientY };
    // クリック位置そのもので確定できるよう、現在点を先に更新する
    if (phase >= 1 && ["line", "tape", "rect", "rotRect", "circle", "polygon", "arc", "move", "pushpull"].indexOf(tool) >= 0) {
      onPointerMove(e);
    }
    if (tool === "orbit" || tool === "pan") {
      viewDrag = { x: e.clientX, y: e.clientY, pan: tool === "pan" || e.shiftKey };
      return;
    }
    if (tool === "eraser") { erasing = true; eraseAt(e); return; }
    if (tool === "paint") { paintAt(e); return; }
    if (tool === "pushpull") {
      if (phase === 0) ppStart(e);
      else ppConfirm();
      return;
    }
    if (tool === "move") {
      if (phase === 0) moveStart(e);
      else moveConfirm();
      return;
    }
    if (tool === "line" || tool === "tape") {
      if (phase === 0) {
        var hit2 = pickFace(e);
        if (facePlanePending && tool === "line") {
          startPt = planePoint(e, facePlanePending) || facePlanePending.origin.clone();
          startPt = snapOnPlane(startPt, facePlanePending.N);
          plane = facePlanePending; facePlanePending = null;
        } else {
          startPt = hit2 ? hit2.point.clone() : groundPoint(e, 0);
        }
        if (!startPt) return;
        startPt.set(snapVal(startPt.x), snapVal(startPt.y), snapVal(startPt.z));
        curPt = startPt.clone();
        phase = 1; lastOp = null;
        guide(tool === "tape" ? "メジャー：2点目をクリック（数値+Enterで正確な距離）"
          : "線：終点をクリック（軸方向は赤・緑・青、数値+Enterで長さ確定）");
      } else {
        if (tool === "line") finishLine(curPt);
        else tapeFinish(curPt);
      }
      return;
    }
    if (tool === "rect" || tool === "rotRect" || tool === "circle" || tool === "polygon" || tool === "arc") {
      if (phase === 0) {
        if (facePlanePending) {
          /* 選択した面の上で描く（面から外れたクリックも面へ投影する） */
          var fp = facePlanePending; facePlanePending = null;
          var fpt = planePoint(e, fp) || fp.origin.clone();
          plane = { origin: snapOnPlane(fpt, fp.N), U: fp.U, V: fp.V, N: fp.N, node: fp.node };
        } else {
          plane = planeFromPick(e);   /* 始点・中心は面の上でも絶対座標をスナップ済み */
        }
        if (!plane) return;
        startPt = plane.origin.clone();
        curPt = startPt.clone();
        phase = 1; lastOp = null;
        if (tool === "rotRect") rr = { p1: startPt.clone(), p2: null, dir: null, perp: null, len: 0 };
        guide(tool === "rect" ? "長方形：対角をクリック／ドラッグして離す（数値例 60,40 + Enter）"
          : tool === "rotRect" ? "回転長方形：長さの方向と長さを決めてクリック（数値+Enterでも長さ確定）"
          : tool === "circle" ? "円：中心から引っ張って半径を決める（数値+Enterで半径確定）"
          : tool === "polygon" ? "多角形（" + polySides + "角形）：中心から引っ張って半径を決める（辺数は右下）"
          : "円弧：中心から引っ張って半径を決める（数値+Enterで半径確定）");
      } else if (tool === "rotRect" && phase === 1) {
        var rd = curPt.clone().sub(rr.p1);
        var rlen = snapVal(rd.length());
        if (!(rlen > 0.01)) { toast("長さが0です。開始点から離れた場所をクリックしてください", true); return; }
        rr.dir = rd.normalize();
        rr.len = rlen;
        rr.p2 = rr.p1.clone().addScaledVector(rr.dir, rlen);
        rr.perp = new Vector3().crossVectors(plane.N, rr.dir).normalize();
        phase = 2;
        curPt = rr.p2.clone();
        drawPreview();
        guide("回転長方形：幅を決めてクリック（数値例 60,40 + Enterでも確定）");
      } else if (tool === "rotRect" && phase === 2) {
        finishRotRect(rr.len, snapVal(curPt.clone().sub(rr.p1).dot(rr.perp)));
      } else if (tool === "rect") {
        var uv2 = uvOf(plane, curPt);
        finishRect(snapVal(uv2.u), snapVal(uv2.v));
      } else if (tool === "circle") {
        finishCircle(snapVal(startPt.distanceTo(curPt)));
      } else if (tool === "polygon") {
        finishPolygon(snapVal(startPt.distanceTo(curPt)));
      } else {
        finishArc(snapVal(startPt.distanceTo(curPt)));
      }
    }
  }
  function onPointerMove(e) {
    lastClient = { x: e.clientX, y: e.clientY };
    /* ホイール押し込み／右ドラッグの視点操作中は描画点を動かさない */
    if ((e.buttons & 6) && !viewDrag) return;
    if (viewDrag) {
      var dx = e.clientX - viewDrag.x, dy = e.clientY - viewDrag.y;
      viewDrag.x = e.clientX; viewDrag.y = e.clientY;
      if (viewDrag.zoom) {
        var zoff = activeCamera.position.clone().sub(orbit.target);
        zoff.multiplyScalar(Math.exp(dy * 0.005));
        activeCamera.position.copy(orbit.target).add(zoff);
        orbit.update();
        return;
      }
      var offset = activeCamera.position.clone().sub(orbit.target);
      if (viewDrag.pan) {
        var dist = offset.length();
        var scale = dist / Math.max(200, renderer.domElement.clientHeight);
        var right = V3(1, 0, 0).applyQuaternion(activeCamera.quaternion);
        var up = V3(0, 1, 0).applyQuaternion(activeCamera.quaternion);
        var delta = right.multiplyScalar(-dx * scale).add(up.multiplyScalar(dy * scale));
        activeCamera.position.add(delta);
        orbit.target.add(delta);
      } else {
        offset.applyAxisAngle(V3(0, 1, 0), -dx * 0.008);
        var rightAxis = V3(1, 0, 0).applyQuaternion(activeCamera.quaternion);
        offset.applyAxisAngle(rightAxis, -dy * 0.008);
        activeCamera.position.copy(orbit.target).add(offset);
        activeCamera.lookAt(orbit.target);
      }
      orbit.update();
      return;
    }
    if (erasing && tool === "eraser" && e.buttons & 1) { eraseAt(e); return; }
    if (phase < 1) return;
    if (tool === "pushpull") { ppUpdate(e); return; }
    if (tool === "move") { moveUpdate(e); return; }
    if (tool === "line" && plane) {
      var pf = planePoint(e, plane);
      if (!pf) return;
      curPt = pf;
      drawPreview();
      return;
    }
    if (tool === "line" || tool === "tape") {
      var p = groundPoint(e, startPt.y);
      var hit = pickFace(e);
      if (hit && Math.abs(hit.point.y - startPt.y) < 30) p = hit.point.clone();
      if (!p) return;
      curPt = inferAxis(startPt, p);
      curPt.set(snapVal(curPt.x), snapVal(curPt.y), snapVal(curPt.z));
      drawPreview();
      return;
    }
    if ((tool === "rect" || tool === "rotRect" || tool === "circle" || tool === "polygon" || tool === "arc") && plane) {
      var pp2 = planePoint(e, plane);
      if (!pp2) return;
      curPt = pp2;
      if (tool === "circle" || tool === "polygon") curPt = inferAxis(startPt, pp2);
      drawPreview();
    }
  }
  function onPointerUp(e) {
    if (typeof orbit !== "undefined" && orbit &&
        ["select", "orbit", "pan", "rotate", "scale"].indexOf(tool) >= 0) orbit.enabled = true;
    if (selDown && e.button === 0) {
      var sd = selDown; selDown = null;
      if (tool === "select" && selFilter !== "body" &&
          Math.hypot(e.clientX - sd.x, e.clientY - sd.y) < 5) {
        e.preventDefault(); e.stopPropagation();
        subSelectAt(e);
        return;
      }
    }
    if (viewDrag) { viewDrag = null; return; }
    if (erasing) { erasing = false; history(); return; }
    if (e.button !== 0 || !dragStart) return;
    var moved = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
    dragStart = null;
    /* ドラッグで決める使い方にも対応（クリック→クリックはそのまま） */
    if (moved > 8 && phase === 1) {
      if (tool === "rect" && plane && curPt) {
        var uv = uvOf(plane, curPt);
        if (Math.abs(uv.u) > 0.01 && Math.abs(uv.v) > 0.01) finishRect(snapVal(uv.u), snapVal(uv.v));
      } else if (tool === "circle" && startPt && curPt && startPt.distanceTo(curPt) > 0.01) {
        finishCircle(snapVal(startPt.distanceTo(curPt)));
      } else if (tool === "polygon" && startPt && curPt && startPt.distanceTo(curPt) > 0.01) {
        finishPolygon(snapVal(startPt.distanceTo(curPt)));
      } else if (tool === "arc" && startPt && curPt && startPt.distanceTo(curPt) > 0.01) {
        finishArc(snapVal(startPt.distanceTo(curPt)));
      } else if (tool === "line" && startPt && curPt && startPt.distanceTo(curPt) > 0.01) {
        finishLine(curPt);
      } else if (tool === "tape" && startPt && curPt && startPt.distanceTo(curPt) > 0.01) {
        tapeFinish(curPt);
      } else if (tool === "pushpull" && pp && Math.abs(pp.dist) > 0.01) {
        ppConfirm();
      } else if (tool === "move" && mv && mv.delta.length() > 0.01) {
        moveConfirm();
      }
    }
  }

  /* ---------- キーボード ---------- */
  function inputFocused() {
    var ae = document.activeElement;
    return ae && (ae.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].indexOf(ae.tagName) >= 0);
  }
  function modalOpen() {
    var mb = $("modal-backdrop");
    if (mb && !mb.classList.contains("hidden")) return true;
    var sk = document.querySelector(".i128-back:not(.sketch-dock)");
    if (sk && getComputedStyle(sk).display !== "none" && sk.querySelector("#sk-cv")) return "sketch";
    return false;
  }
  function onKeyDown(e) {
    if (inputFocused()) return;
    var key = (e.key || "").toLowerCase();
    var modal = modalOpen();
    if (modal === "sketch") {
      var map = { " ": "select", l: "line", r: "rect", c: "circle" };
      if (map[key] && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var btn = document.querySelector("#sk-tools [data-tool='" + map[key] + "']");
        if (btn) { e.preventDefault(); e.stopPropagation(); btn.click(); }
      }
      return;
    }
    if (modal) return;
    if (window.__extra132 && window.__extra132.mode && window.__extra132.mode() === "walk" &&
        ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(key) >= 0) return;
    if (e.key === "Control" && tool === "move" && phase === 1 && mv) {
      toggleMoveCopy();
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      if (key === "g") { e.preventDefault(); e.stopPropagation(); makeGroup(); }
      return;
    }
    if (e.altKey) return;
    /* ズーム（ホイール回転の代替） */
    if ((key === "+" || key === "=" || (key === "-" && !measureContext())) && !e.ctrlKey && !e.metaKey) {
      e.preventDefault(); e.stopPropagation();
      var off = activeCamera.position.clone().sub(orbit.target);
      off.multiplyScalar(key === "-" ? 1.18 : 0.85);
      activeCamera.position.copy(orbit.target).add(off);
      orbit.update();
      return;
    }
    /* 数値入力の開始（測定ボックスへ） */
    if (/^[0-9]$/.test(key) || ((key === "." || key === "," || key === "-" || key === "x" || key === "/") && measureContext())) {
      if (measureContext() && measureInput) {
        e.preventDefault(); e.stopPropagation();
        measureInput.focus();
        measureInput.value = key;
        return;
      }
    }
    if (e.key === "Escape") {
      if (phase === 1 || tool !== "select") {
        e.preventDefault(); e.stopPropagation();
        cancelPhase(true);
        startTool("select");
      }
      return;
    }
    if (["arrowright", "arrowup", "arrowleft", "arrowdown"].indexOf(key) >= 0 && phase === 1) {
      e.preventDefault(); e.stopPropagation();
      axisLock = { arrowright: "x", arrowup: "y", arrowleft: "z", arrowdown: null }[key];
      toast(axisLock ? AXIS[axisLock].label + "に固定しました（↓で解除）" : "軸固定を解除しました");
      return;
    }
    /* キー割り当て（設定タブ・3モード共通） */
    var kact = window.__okKeys ? window.__okKeys.actionOf(e) : null;
    var handled = true;
    if (kact === "select") startTool("select");
    else if (kact === "line") startTool("line");
    else if (kact === "rect") startTool("rect");
    else if (kact === "circle") startTool("circle");
    else if (kact === "polygon") {
      var pgb = document.querySelector("[data-tool='polygon']") ||
        [].filter.call(document.querySelectorAll("button"), function (b) {
          return /多角形$/.test(b.textContent.trim());
        })[0];
      if (pgb) pgb.click(); else handled = false;
    }
    else if (kact === "pushpull") startTool("pushpull");
    else if (kact === "move") startTool("move");
    else if (kact === "rotate") startTool("rotate");
    else if (kact === "eraser") startTool("eraser");
    else if (kact === "measure") startTool("tape");
    else if (kact === "paint") startTool("paint");
    else if (kact === "fit") { var fb = $("btn-fit"); if (fb) fb.click(); }
    else if (kact) handled = false; /* 削除・元に戻す・やり直しは本体に任せる */
    else if (!window.__okKeys && (e.key === " " || e.code === "Space")) startTool("select");
    else if (!window.__okKeys && key === "l") startTool("line");
    else if (!window.__okKeys && key === "r") startTool("rect");
    else if (!window.__okKeys && key === "c") startTool("circle");
    else if (key === "a") startTool("arc");
    else if (key === "p" && e.shiftKey) {
      var pb = $("btn-pushpull");
      if (pb) pb.click();
      guide("面スケッチ引っ張り：線を描きたい面をクリックしてください");
    }
    else if (!window.__okKeys && key === "p") startTool("pushpull");
    else if (!window.__okKeys && key === "m") startTool("move");
    else if (!window.__okKeys && key === "e") startTool("eraser");
    else if (!window.__okKeys && key === "q") startTool("rotate");
    else if (!window.__okKeys && key === "b") startTool("paint");
    else if (key === "t" && e.shiftKey) clearGuides();
    else if (!window.__okKeys && key === "t") startTool("tape");
    else if (key === "o") startTool("orbit");
    else if (key === "h") startTool("pan");
    else if (key === "g" && e.shiftKey) makeGroup();
    else if (key === "g") makeComponent();
    else if (key === "s") startTool("scale");
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }

  /* ---------- 小パネル（使い方ナビ・シーン・木取り・整理） ---------- */
  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function openPanel(title, html, bindFn) {
    var cont = $("viewport-container");
    if (!cont) return null;
    closePanel();
    panelEl = document.createElement("div");
    panelEl.id = "basic-panel";
    panelEl.style.cssText = "position:absolute;top:54px;right:12px;z-index:100065;width:min(430px,94%);" +
      "max-height:calc(100% - 130px);overflow:auto;background:rgba(13,20,40,.98);color:#e8eeff;" +
      "border:1px solid #46579f;border-radius:14px;padding:14px 16px;font-size:13px;" +
      "box-shadow:0 12px 36px rgba(0,0,0,.55)";
    panelEl.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px'>" +
      "<b style='font-size:15px'>" + escHtml(title) + "</b>" +
      "<button type='button' id='basic-panel-close' style='padding:4px 12px;border-radius:999px;" +
      "border:1px solid #46579f;background:transparent;color:#cbd5e1;cursor:pointer'>閉じる</button></div>" +
      "<div id='basic-panel-body' style='margin-top:10px;line-height:1.65'>" + html + "</div>";
    cont.appendChild(panelEl);
    panelEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    panelEl.querySelector("#basic-panel-close").addEventListener("click", closePanel);
    if (bindFn) bindFn(panelEl.querySelector("#basic-panel-body"));
    return panelEl;
  }
  function closePanel() {
    if (typeof clearLoftPreview === 'function') clearLoftPreview();
    if (panelEl) panelEl.remove();
    panelEl = null;
    stopScenePlay();
  }
  function panelBtn(label, act) {
    return "<button type='button' data-panel-act='" + act + "' style='padding:5px 12px;" +
      "border-radius:999px;border:1px solid #46579f;background:#1e2a52;color:#fff;" +
      "cursor:pointer;font-size:12px;margin:2px 2px 2px 0'>" + escHtml(label) + "</button>";
  }
  function clickAdd(name) {
    var b = document.querySelector('[data-add="' + name + '"]');
    if (b) { closePanel(); b.click(); }
    else toast("その形のボタンが見つかりませんでした", true);
  }
  function clickId2(id) {
    var b = $(id);
    if (b) { closePanel(); b.click(); }
    else toast("ボタンが見つかりませんでした", true);
  }
  function naviPanel() {
    var rows = [
      ["箱・多角柱を作る", "長方形／多角形を描いて、プッシュ／プルで高さを付けます。面フィルターで側面を選ぶと、その面に円などを描いて伸ばせます。", panelBtn("長方形", "rect") + panelBtn("多角形", "polygon") + panelBtn("プッシュ／プル", "pushpull") + panelBtn("面を選ぶ", "facefilter")],
      ["円錐・球・パイプ", "基本の形を置いて、右側の道具の設定で寸法を変えられます。", panelBtn("円錐", "cone") + panelBtn("球", "sphere") + panelBtn("パイプ", "pipe") + panelBtn("円柱", "cylinder")],
      ["斜めの長方形", "回転長方形は開始点→長さの方向→幅の3点で決めます。数値は「長さ,幅」でも確定できます。", panelBtn("回転長方形", "rotrect")],
      ["線・円・円弧", "画面に直接描けます。描いた直後に数値とEnterで寸法を直せます。", panelBtn("線", "line") + panelBtn("円", "circle") + panelBtn("円弧", "arc")],
      ["移動・コピー", "移動中にCtrlでコピー、置いた後に x数字 で等間隔コピー、/数字 で等分できます。", panelBtn("移動", "move") + panelBtn("回転コピー", "rotcopy") + panelBtn("直列コピー", "lincopy")],
      ["反転", "元の立体を残す反転コピーと、残さない反転移動があります。", panelBtn("反転コピー", "mirrorcopy") + panelBtn("反転移動", "mirrormove")],
      ["経路に沿って伸ばす", "フォローミー（経路押し出し）は断面を経路に沿って移動させた形を作ります。", panelBtn("フォローミー", "sweep")],
      ["色・素材", "ペイントで色を塗り、素材で木・ガラスなどの質感と重さを付けます。自分の素材も登録できます。", panelBtn("ペイント", "paint") + panelBtn("マテリアル", "material") + panelBtn("マテリアル追加登録", "materialadd")],
      ["場面を切り替える", "シーンにカメラ位置と表示／非表示を保存し、順番に再生できます。", panelBtn("シーンとアニメーション", "scene")],
      ["部品・レイヤー", "部品にすると同じ部品の寸法が連動します。レイヤー／タグでまとめて表示を切り替えられます。", panelBtn("部品にする", "component") + panelBtn("レイヤー／タグ", "layer")],
      ["角を丸くする", "立体を選んでフィレット（角を丸く）や面取りを付けます。", panelBtn("フィレット", "fillet") + panelBtn("面取り", "chamfer")],
      ["円をなめらかに", "円や円柱などを選んで押すと、円周の分割が細かくなります。", panelBtn("円をなめらかにする", "smooth")],
      ["木取り・裁断", "立体の寸法を集計して、裁断リストとCSVを作ります。", panelBtn("木取り・裁断リスト", "cutlist")],
      ["ロフト（断面をつなぐ）", "四角形と円など、形の違う断面を順番につないで立体にします。ねじれ・ガイドレール・中心線・閉じたロフトも選べます。", [["ロフト", function () { loftPanel(); }]]],
      ["ブロック（箱）を描く", "長方形を描いてプッシュ／プルで高さを付けるか、直方体を置いて寸法を変えます。", panelBtn("長方形", "rect") + panelBtn("直方体", "box") + panelBtn("プッシュ／プル", "pushpull")],
      ["グループ化とコンポーネントの違い", "グループはまとめて動かすための束で、中身は個別です。コンポーネント（部品）は同じ部品同士で寸法が連動し、1つ直すと全部に反映されます。", panelBtn("グループ化", "group") + panelBtn("部品にする", "component")],
      ["図形を断面カット", "断面平面で中身を見たり、平面カットで立体を2つに分けたりできます。", panelBtn("断面平面", "section") + panelBtn("平面カット", "planecut")],
      ["角を丸くする（3つの方法）", "全体の角はフィレット、選んだ辺は辺フィレット、面の周りは面の辺フィレット、斜めに落とすなら面取りです。", panelBtn("フィレット", "fillet") + panelBtn("辺フィレット", "edgefillet") + panelBtn("面の辺フィレット", "facefillet") + panelBtn("面取り", "chamfer")],
      ["DIY活用", "木取り・裁断リストで板の寸法を集計し、素材と寸法線で材料の見積もりができます。", panelBtn("木取り・裁断リスト", "cutlist") + panelBtn("寸法", "dim") + panelBtn("マテリアル", "material")],
      ["使い方全般", "ヘルプに操作一覧、学習タブに自動デモと作り方レッスンがあります。", panelBtn("ヘルプ", "help")],
      ["軽くする", "非表示のまま残っている立体や補助線をまとめて消して、保存容量を減らします。", panelBtn("不要アイテム削除", "purge")]
    ];
    var html = rows.map(function (r) {
      return "<div style='padding:8px 0;border-bottom:1px solid #26335f'><b>" + escHtml(r[0]) +
        "</b><div style='color:#b9c6e8'>" + escHtml(r[1]) + "</div><div>" + r[2] + "</div></div>";
    }).join("");
    openPanel("使い方ナビ", html, function (body) {
      body.querySelectorAll("[data-panel-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var act = b.dataset.panelAct;
          if (act === "rect") { closePanel(); startTool("rect"); }
          else if (act === "polygon") { closePanel(); startTool("polygon"); }
          else if (act === "pushpull") { closePanel(); startTool("pushpull"); }
          else if (act === "facefilter") { closePanel(); setSelFilter("face"); }
          else if (act === "cone" || act === "sphere" || act === "pipe" || act === "cylinder") clickAdd(act);
          else if (act === "rotrect") { closePanel(); startTool("rotRect"); }
          else if (act === "line" || act === "circle" || act === "arc" || act === "move" || act === "paint") { closePanel(); startTool(act); }
          else if (act === "rotcopy") patternPreset("circular");
          else if (act === "lincopy") patternPreset("linear");
          else if (act === "mirrorcopy") mirrorPreset(true);
          else if (act === "mirrormove") mirrorPreset(false);
          else if (act === "sweep") clickAdd("sweep");
          else if (act === "material") clickId2("btn128-material");
          else if (act === "materialadd") materialRegisterPanel();
          else if (act === "scene") scenePanel();
          else if (act === "component") clickId2("btn132-component");
          else if (act === "layer") { closePanel(); if (window.__organize) window.__organize.open(); }
          else if (act === "fillet") clickId2("btn-fillet");
          else if (act === "chamfer") clickId2("btn-chamfer");
          else if (act === "smooth") smoothCircle();
          else if (act === "cutlist") cutListPanel();
          else if (act === "purge") purgePanel();
          else if (act === "box") clickAdd("box");
          else if (act === "group") clickId2("btn128-group");
          else if (act === "section") clickId2("btn-section");
          else if (act === "planecut") clickId2("btn-planecut");
          else if (act === "edgefillet") clickId2("btn128-edge");
          else if (act === "facefillet") clickId2("btn132-face-fillet");
          else if (act === "dim") clickId2("btn128-dim");
          else if (act === "help") clickId2("btn-help");
        });
      });
    });
  }

  /* 回転コピー／直列コピー／反転コピー／反転移動（既存の配列・ミラーを名前で開く） */
  function patternPreset(type) {
    if (!selectedIds.length) { toast("コピーする立体を1つ選んでください", true); return; }
    closePanel();
    var b = $("btn-pattern");
    if (!b) return;
    b.click();
    var sel = $("arr-type");
    if (sel) sel.value = type;
    var title = $("modal-title");
    if (title) title.textContent = type === "circular" ? "回転コピー（円形配列）" : "直列コピー（直線配列）";
  }
  function mirrorPreset(keep) {
    if (!selectedIds.length) { toast("反転する立体を1つ選んでください", true); return; }
    closePanel();
    var b = $("btn-mirror");
    if (!b) return;
    b.click();
    var chk = $("mirror-keep");
    if (chk) chk.checked = !!keep;
    var setTitle = function () {
      var title = $("modal-title");
      if (title) title.textContent = keep ? "反転コピー（ミラー）" : "反転移動（ミラー）";
    };
    setTitle();
    setTimeout(setTitle, 60);
    setTimeout(setTitle, 250);
    setTimeout(setTitle, 700);
  }

  /* エンティティ情報（右側の道具の設定）の表示／再表示 */
  function entityInfoToggle() {
    window.__okEntityInfo = !window.__okEntityInfo;
    var rp = $("right-panel");
    if (rp) {
      rp.classList.toggle("ok-panel-off", !window.__okEntityInfo && !selectedIds.length);
      ["inspector-empty", "inspector-content"].forEach(function (id) {
        var el = $(id);
        if (el) el.classList.toggle("ok-force-hide", !window.__okEntityInfo && !selectedIds.length);
      });
    }
    window.dispatchEvent(new Event("resize"));
    toast(window.__okEntityInfo
      ? "エンティティ情報を表示しました（立体を選ぶと寸法・素材が出ます）"
      : "エンティティ情報を隠しました（もう一度押すと再表示します）");
    return !!window.__okEntityInfo;
  }

  /* 円をなめらかにする（円周の分割を細かくする） */
  function smoothCircle() {
    var node = selectedIds.length ? nodeById(selectedIds[0]) : null;
    if (!node) { toast("なめらかにする円・円柱・球などを選んでください", true); return false; }
    var meta = metaOf(node);
    history();
    if (meta && (meta.kind === "circle" || meta.kind === "polygon")) {
      var cur = Math.round(meta.segments) || 48;
      var next = Math.min(256, cur * 2);
      if (next === cur) { toast("これ以上は細かくできません（" + cur + "分割）", true); return false; }
      meta.segments = next;
      applyBasicGeometry(node, meta);
      history(); refreshUI();
      toast("円をなめらかにしました（" + cur + " → " + next + "分割）");
      return true;
    }
    var keys = ["segments", "radialSegments", "widthSegments", "tubularSegments", "curveSegments"];
    var done = [];
    keys.forEach(function (k) {
      if (node.params && typeof node.params[k] === "number" && node.params[k] > 0) {
        var v = Math.min(256, Math.round(node.params[k]) * 2);
        if (v !== node.params[k]) { node.params[k] = v; done.push(k + "=" + v); }
      }
    });
    if (done.length && typeof rebuildNodeGeometry === "function") {
      rebuildNodeGeometry(node);
      history(); refreshUI();
      toast("円をなめらかにしました（" + done.join("、") + "）");
      return true;
    }
    toast("この立体は円周の分割を変えられません。円・円柱・球・パイプなどでお試しください", true);
    return false;
  }

  /* ---------- シーンとアニメーション（カメラ＋レイヤー表示） ---------- */
  var SCENE_KEY = "oekaki3d-scenes-v1";
  var scenePlay = null;
  function loadScenes() {
    try {
      var v = JSON.parse(localStorage.getItem(SCENE_KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (_) { return []; }
  }
  function saveScenes(list) {
    try { localStorage.setItem(SCENE_KEY, JSON.stringify(list)); } catch (_) {}
  }
  function captureScene(name) {
    var vis = {};
    bodies().forEach(function (n) { vis[n.id] = n.visible !== false; });
    /* 非表示の立体も含めて記録する */
    (typeof getTopLevelBodies === "function" ? getTopLevelBodies() : []).forEach(function (n) {
      vis[n.id] = n.visible !== false;
    });
    return {
      name: name,
      cam: activeCamera.position.toArray(),
      target: orbit.target.toArray(),
      vis: vis
    };
  }
  function applyScene(sc) {
    if (!sc) return;
    (typeof getTopLevelBodies === "function" ? getTopLevelBodies() : []).forEach(function (n) {
      if (sc.vis && Object.prototype.hasOwnProperty.call(sc.vis, n.id)) {
        n.visible = !!sc.vis[n.id];
        n.mesh.visible = n.visible;
      }
    });
    activeCamera.position.fromArray(sc.cam);
    orbit.target.fromArray(sc.target);
    orbit.update();
    refreshUI();
  }
  function stopScenePlay() {
    if (scenePlay) { cancelAnimationFrame(scenePlay.raf); scenePlay = null; }
  }
  function playScenes() {
    var list = loadScenes();
    if (list.length < 2) { toast("シーンを2つ以上保存すると再生できます", true); return false; }
    stopScenePlay();
    var segMs = 1600, start = performance.now();
    applyScene(list[0]);
    var fromCam = activeCamera.position.clone(), fromTgt = orbit.target.clone();
    function frame(now) {
      var t = Math.max(0, (now - start) / segMs);
      var idx = Math.floor(t);
      if (idx >= list.length - 1) {
        applyScene(list[list.length - 1]);
        scenePlay = null;
        toast("シーン再生が終わりました");
        return;
      }
      var f = t - idx;
      var e = f * f * (3 - 2 * f);
      var a = list[idx], b = list[idx + 1];
      if (f < 0.02) {
        /* レイヤー／表示はシーンの頭で切り替える */
        (typeof getTopLevelBodies === "function" ? getTopLevelBodies() : []).forEach(function (n) {
          if (a.vis && Object.prototype.hasOwnProperty.call(a.vis, n.id)) {
            n.visible = !!a.vis[n.id]; n.mesh.visible = n.visible;
          }
        });
      }
      activeCamera.position.set(
        a.cam[0] + (b.cam[0] - a.cam[0]) * e,
        a.cam[1] + (b.cam[1] - a.cam[1]) * e,
        a.cam[2] + (b.cam[2] - a.cam[2]) * e);
      orbit.target.set(
        a.target[0] + (b.target[0] - a.target[0]) * e,
        a.target[1] + (b.target[1] - a.target[1]) * e,
        a.target[2] + (b.target[2] - a.target[2]) * e);
      orbit.update();
      scenePlay = { raf: requestAnimationFrame(frame) };
    }
    scenePlay = { raf: requestAnimationFrame(frame) };
    toast("シーンを順番に再生します（カメラ移動＋レイヤー表示の切替）");
    return true;
  }
  function scenePanel() {
    var list = loadScenes();
    var html = "<div style='color:#b9c6e8'>今のカメラ位置と、立体／レイヤーの表示・非表示を" +
      "シーンとして保存します。再生するとカメラが滑らかに移動し、表示も切り替わります。</div>" +
      "<div style='margin:8px 0'><input id='scene-name' type='text' placeholder='シーン名（例 全体・正面）' " +
      "style='width:62%;padding:6px 8px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'> " +
      panelBtn("現在の状態を保存", "save") + "</div>" +
      "<div>" + panelBtn("▶ アニメーション再生", "play") + panelBtn("停止", "stop") + "</div>" +
      (list.length ? list.map(function (sc, i) {
        return "<div style='display:flex;justify-content:space-between;align-items:center;" +
          "padding:6px 0;border-bottom:1px solid #26335f'><span>" + (i + 1) + ". " +
          escHtml(sc.name) + "</span><span>" + panelBtn("表示", "apply" + i) +
          panelBtn("削除", "del" + i) + "</span></div>";
      }).join("") : "<div style='color:#94a3b8'>保存したシーンはまだありません。</div>");
    openPanel("シーンとアニメーション", html, function (body) {
      body.querySelectorAll("[data-panel-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var act = b.dataset.panelAct;
          var cur = loadScenes();
          if (act === "save") {
            var inp = body.querySelector("#scene-name");
            var name = (inp.value || "").trim() || ("シーン" + (cur.length + 1));
            cur.push(captureScene(name));
            saveScenes(cur);
            toast("シーン「" + name + "」を保存しました（カメラ＋表示状態）");
            scenePanel();
          } else if (act === "play") playScenes();
          else if (act === "stop") { stopScenePlay(); toast("再生を止めました"); }
          else if (act.indexOf("apply") === 0) {
            var sc = cur[parseInt(act.slice(5), 10)];
            applyScene(sc);
            toast("シーン「" + (sc ? sc.name : "") + "」を表示しました");
          } else if (act.indexOf("del") === 0) {
            cur.splice(parseInt(act.slice(3), 10), 1);
            saveScenes(cur);
            scenePanel();
          }
        });
      });
    });
  }

  /* ---------- 木取り・裁断リスト ---------- */
  function cutListRows() {
    var map = {}, order = [];
    (typeof getTopLevelBodies === "function" ? getTopLevelBodies() : []).forEach(function (n) {
      try {
        var box = new Box3().setFromObject(n.mesh);
        var size = box.getSize(new Vector3());
        var dims = [size.x, size.y, size.z].map(function (v) { return Math.round(v * 10) / 10; });
        var mat = n.materialKey || "";
        var key = n.name + "|" + dims.join("x") + "|" + mat;
        if (!map[key]) {
          map[key] = { name: n.name, dims: dims, mat: mat, qty: 0,
            vol: dims[0] * dims[1] * dims[2] / 1000 };
          order.push(key);
        }
        map[key].qty++;
      } catch (_) {}
    });
    return order.map(function (k) { return map[k]; });
  }
  function cutListPanel() {
    var rows = cutListRows();
    var totalVol = rows.reduce(function (a, r) { return a + r.vol * r.qty; }, 0);
    var html = "<div style='color:#b9c6e8'>立体の外形寸法（幅×高さ×奥行き mm）を集計します。" +
      "板材は厚さの寸法を見て裁断してください。</div>" +
      (rows.length
        ? "<table style='width:100%;border-collapse:collapse;margin-top:8px'>" +
          "<tr style='color:#93c5fd;text-align:left'><th>名前</th><th>寸法 mm</th><th>個数</th><th>素材</th></tr>" +
          rows.map(function (r) {
            return "<tr style='border-bottom:1px solid #26335f'><td>" + escHtml(r.name) +
              "</td><td>" + r.dims.join(" × ") + "</td><td>" + r.qty + "</td><td>" +
              escHtml(r.mat) + "</td></tr>";
          }).join("") + "</table>" +
          "<div style='margin-top:8px'>合計 " + rows.reduce(function (a, r) { return a + r.qty; }, 0) +
          " 個／外形体積の合計 約 " + totalVol.toFixed(1) + " cm³</div>" +
          "<div style='margin-top:8px'>" + panelBtn("CSVで保存", "csv") + "</div>"
        : "<div style='color:#94a3b8'>立体がありません。</div>");
    openPanel("木取り・裁断リスト", html, function (body) {
      var b = body.querySelector("[data-panel-act='csv']");
      if (b) b.addEventListener("click", function () {
        var csv = "名前,幅mm,高さmm,奥行きmm,個数,素材\n" + rows.map(function (r) {
          return [r.name, r.dims[0], r.dims[1], r.dims[2], r.qty, r.mat].join(",");
        }).join("\n");
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
        a.download = "cut-list.csv";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
        toast("裁断リストCSVを保存しました");
      });
    });
    return rows;
  }

  /* ---------- 不要アイテム削除（容量を軽くする） ---------- */
  function bodyDataSize(n) {
    var size = 0;
    try { size += JSON.stringify(n.params || {}).length; } catch (_) {}
    try {
      var pos = n.mesh.geometry.attributes.position;
      size += pos ? pos.count * 3 * 8 : 0;
      if (n.rawGeoData) size += JSON.stringify(n.rawGeoData).length;
    } catch (_) {}
    return size;
  }
  function purgeInfo() {
    var all = typeof getTopLevelBodies === "function" ? getTopLevelBodies() : [];
    var hidden = all.filter(function (n) { return n.visible === false; });
    return {
      total: all.length, hidden: hidden,
      totalSize: all.reduce(function (a, n) { return a + bodyDataSize(n); }, 0),
      hiddenSize: hidden.reduce(function (a, n) { return a + bodyDataSize(n); }, 0),
      guides: guides.length
    };
  }
  function purgeUnused() {
    var info = purgeInfo();
    if (!info.hidden.length && !info.guides) {
      toast("消せる不要アイテムはありませんでした");
      return info;
    }
    history();
    info.hidden.forEach(function (n) {
      if (typeof deleteNodeRecursive === "function") deleteNodeRecursive(n.id, true);
    });
    if (info.guides) clearGuides();
    history(); refreshUI();
    var after = purgeInfo();
    toast("不要アイテムを削除しました（非表示の立体 " + info.hidden.length +
      "件・補助線 " + info.guides + "本）。データ量の目安 " +
      Math.round(info.totalSize / 1024) + "KB → " + Math.round(after.totalSize / 1024) + "KB");
    return { before: info, after: after };
  }
  function purgePanel() {
    var info = purgeInfo();
    var html = "<div style='color:#b9c6e8'>非表示のまま残っている立体と補助線は、保存データに" +
      "残り続けます。まとめて消すと容量が軽くなります（表示中の立体は消えません）。</div>" +
      "<div style='margin:8px 0'>立体 " + info.total + "件（うち非表示 " + info.hidden.length +
      "件）／補助線 " + info.guides + "本<br>データ量の目安 約 " +
      Math.round(info.totalSize / 1024) + "KB（非表示分 約 " +
      Math.round(info.hiddenSize / 1024) + "KB）</div>" +
      (info.hidden.length
        ? "<div style='color:#fca5a5'>消える立体：" +
          info.hidden.map(function (n) { return escHtml(n.name); }).join("、") + "</div>"
        : "") +
      "<div style='margin-top:10px'>" + panelBtn("不要アイテムを削除する", "purge") + "</div>";
    openPanel("不要アイテム削除", html, function (body) {
      var b = body.querySelector("[data-panel-act='purge']");
      if (b) b.addEventListener("click", function () { purgeUnused(); purgePanel(); });
    });
    return info;
  }

  /* ---------- マテリアル追加登録 ---------- */
  function materialRegisterPanel() {
    var html = "<div style='color:#b9c6e8'>自分の素材を登録すると、素材の一覧と道具の設定に" +
      "出てくるようになります（このブラウザに保存されます）。</div>" +
      "<div style='display:grid;grid-template-columns:90px 1fr;gap:8px;align-items:center;margin-top:10px'>" +
      "<span>名前</span><input id='matreg-name' type='text' placeholder='例 わたしの木材' " +
      "style='padding:6px 8px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'>" +
      "<span>色</span><input id='matreg-color' type='color' value='#b5764f' style='width:56px;height:30px'>" +
      "<span>金属感</span><input id='matreg-metal' type='range' min='0' max='1' step='0.05' value='0'>" +
      "<span>粗さ</span><input id='matreg-rough' type='range' min='0' max='1' step='0.05' value='0.6'>" +
      "<span>透明度</span><input id='matreg-opacity' type='range' min='0.1' max='1' step='0.05' value='1'>" +
      "<span>密度 g/cm³</span><input id='matreg-density' type='number' min='0.01' step='0.01' value='0.7' " +
      "style='padding:6px 8px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'>" +
      "</div><div style='margin-top:10px'>" + panelBtn("マテリアルを登録する", "register") + "</div>" +
      "<div id='matreg-list' style='margin-top:8px;color:#b9c6e8'></div>";
    openPanel("マテリアル追加登録", html, function (body) {
      function renderList() {
        var list = window.__i128 && window.__i128.customMaterials
          ? window.__i128.customMaterials() : {};
        var names = Object.keys(list);
        body.querySelector("#matreg-list").textContent = names.length
          ? "登録済み：" + names.map(function (k) { return list[k].label; }).join("、")
          : "登録済みの自作マテリアルはまだありません。";
      }
      renderList();
      body.querySelector("[data-panel-act='register']").addEventListener("click", function () {
        var name = body.querySelector("#matreg-name").value.trim();
        if (!name) { toast("マテリアルの名前を入れてください", true); return; }
        if (!(window.__i128 && window.__i128.registerMaterial)) {
          toast("マテリアル登録の準備ができていません", true); return;
        }
        var key = window.__i128.registerMaterial({
          label: name,
          color: body.querySelector("#matreg-color").value,
          metalness: parseFloat(body.querySelector("#matreg-metal").value) || 0,
          roughness: parseFloat(body.querySelector("#matreg-rough").value) || 0,
          opacity: parseFloat(body.querySelector("#matreg-opacity").value) || 1,
          density: parseFloat(body.querySelector("#matreg-density").value) || 1
        });
        toast("マテリアル「" + name + "」を登録しました。素材の一覧から選べます");
        renderList();
        return key;
      });
    });
  }

  /* ---------- ボタン・ヘルプ・説明の合わせ ---------- */
  function interceptClick(id, fn) {
    var el = $(id);
    if (!el) return;
    el.addEventListener("click", function (e) {
      if (e.shiftKey && id === "btn-pushpull") return;   /* 従来の面スケッチ引っ張り */
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      fn();
    }, true);
  }
  function updateTexts() {
    var titles = {
      "mode-select": "選択 (Space)。左ドラッグで回転、Ctrl+左ドラッグで範囲選択",
      "mode-translate": "移動ギズモ（Mはクリック移動。Ctrl併用でコピー）",
      "mode-rotate": "回転 (Q)",
      "mode-scale": "拡大縮小 (S)",
      "btn-measure": "計測モード (N)。メジャー（補助線）は T",
      "btn-pushpull": "プッシュ／プル (P)。面をクリックして引っ張る／押し込む（Shift+クリックで面スケッチ引っ張り）",
      "btn132-eraser": "消しゴム (E)。クリック／ドラッグで消す",
      "btn132-paint": "ペイント (B)。色を選んでクリックで塗る",
      "btn132-orbit": "回して見る (O)。左ドラッグ／Alt+左ドラッグで回転",
      "btn132-pan": "画面を動かす (H)。Shift+左ドラッグ／右ドラッグでも移動",
      "btn132-zoom": "拡大縮小：ホイール回転",
      "btn132-component": "部品にする（コンポーネント）(G)",
      "btn128-group": "グループ化 (Shift+G)",
      "btn132-inference": "推定表示：軸方向は赤（X）・緑（Y）・青（Z）"
    };
    Object.keys(titles).forEach(function (id) {
      var el = $(id);
      if (el) el.title = titles[id];
    });
    var hint = $("status-hint");
    if (hint) hint.title =
      "回転: 左ドラッグ／Alt+左ドラッグ（描画中も、ホイール押し込みでも可） | パン: Shift+左ドラッグ／右ドラッグ | ズーム: ホイール回転／+・-キー | 範囲選択: Ctrl+左ドラッグ | " +
      "Space選択 L線 R長方形 C円 A円弧 Pプッシュ/プル M移動 E消しゴム Q回転 Bペイント Tメジャー";
  }
  function patchHelp() {
    var body = $("modal-body");
    if (!body || body.dataset.basicOps) return;
    body.dataset.basicOps = "1";
    var html = body.innerHTML;
    var reps = [
      ["選択モードで空きから始めると範囲選択。立体の上から、または移動・回転・拡大縮小モードでは視点回転",
        "視点回転（空き・立体とも）。描画中はAlt+左ドラッグで回転、Shift+左ドラッグでパン"],
      ["選択モードで空きを左ドラッグ（左→右＝窓選択／右→左＝交差選択）。Alt+左ドラッグでも同じ",
        "Ctrl+左ドラッグ（左→右＝窓選択／右→左＝交差選択）。投げなわでも選択できます"],
      ["カーソルの先を中心に拡大・縮小（Ctrl+ホイールで大きく）",
        "カーソルの先を中心に拡大・縮小。+・-キーでもズームできます"],
      ["右ドラッグ\", \"画面移動（パン）。クロック操作ONのときはクロックメニュー", "右ドラッグ\", \"画面移動（パン）。クロック操作ONのときはクロックメニュー"],
      ["移動（M/G）・回転（R）・拡縮（S）", "移動（M）・回転（Q）・拡縮（S）"],
      ["引っ張り\", \"面をクリック→線を描く→マウスで引っ張って立体化（プッシュプル）",
        "プッシュ／プル（P）\", \"面をクリック→動かして引っ張る／押し込む。数値+Enterで距離確定。Shift+Pは面に線を描いて引っ張る従来機能"],
      ["Q\", \"選択", "Space\", \"選択"],
      ["M / G\", \"移動", "M\", \"移動（Ctrl併用でコピー、x数字+Enterで連続コピー、/数字で等分）"],
      ["R\", \"回転", "R\", \"長方形（回転はQ）"],
      ["N\", \"計測モード", "N\", \"計測モード。Tはメジャー（補助線）"]
    ];
    reps.forEach(function (r) { html = html.split(r[0]).join(r[1]); });
    // 表の行（キー・説明）を新しい作法に差し替える
    function rowRep(key, newKey, newDesc) {
      var esc = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var re = new RegExp(">" + esc + "</td>(<td[^>]*>)[^<]*</td>");
      html = html.replace(re, ">" + newKey + "</td>$1" + newDesc + "</td>");
    }
    rowRep("Alt+左ドラッグ（ホイール押し込みでも可）", "左ドラッグ／Alt+左ドラッグ",
      "オービット（視点回転、描画中もAlt併用で可。ホイール押し込みでも可）。Shift+左ドラッグ／右ドラッグで画面移動（パン）、ホイール回転／+・-キーでズーム、Ctrl+左ドラッグで範囲選択");
    rowRep("Ctrl/Shift+左ドラッグ", "Shift+左ドラッグ／右ドラッグ",
      "画面移動（パン）。描画中もShift併用でパンできます");
    rowRep("引っ張り", "プッシュ／プル（P）",
      "面をクリック→動かして引っ張る／押し込む。数値+Enterで距離確定。Shift+Pは面に線を描いて引っ張る従来機能");
    rowRep("Q", "Space", "選択（回転はQ）");
    rowRep("M / G", "M", "移動（Ctrl併用でコピー、x数字+Enterで連続コピー、/数字で等分）");
    rowRep("R", "R", "長方形（回転はQ）");
    rowRep("N", "N / T", "計測モード／メジャー（補助線）");
    var section = "<div class=\"font-semibold text-white\" style=\"margin:10px 0 4px\">基本操作</div>" +
      "<table>" +
      "<tr><td style=\"padding:2px 8px 2px 0;color:#e2e8f0;white-space:nowrap\">視点</td>" +
      "<td style=\"padding:2px 0;color:#94a3b8\">回転＝左ドラッグ／Alt+左ドラッグ（描画中も可、ホイール押し込みでも可）／パン＝Shift+左ドラッグ・右ドラッグ／ズーム＝ホイール回転・+・-キー／範囲選択＝Ctrl+左ドラッグ</td></tr>" +
      "<tr><td style=\"padding:2px 8px 2px 0;color:#e2e8f0;white-space:nowrap\">ツール</td>" +
      "<td style=\"padding:2px 0;color:#94a3b8\">Space選択 L線 R長方形 C円 A円弧 Pプッシュ／プル M移動 E消しゴム Q回転 Bペイント Tメジャー O回して見る H画面を動かす G部品にする Shift+Gグループ化</td></tr>" +
      "<tr><td style=\"padding:2px 8px 2px 0;color:#e2e8f0;white-space:nowrap\">数値入力</td>" +
      "<td style=\"padding:2px 0;color:#94a3b8\">ツールを動かした直後に右下の測定ボックスへ数値（例 5000,8000 や 3000）を打ってEnterでその寸法で確定。確定直後の打ち直しで寸法修正もできます</td></tr>" +
      "<tr><td style=\"padding:2px 8px 2px 0;color:#e2e8f0;white-space:nowrap\">軸推定</td>" +
      "<td style=\"padding:2px 0;color:#94a3b8\">軸方向に近づくと赤（X）・緑（Y）・青（Z）に吸着。矢印キー →赤 ↑緑 ←青 で軸固定、↓で解除</td></tr>" +
      "<tr><td style=\"padding:2px 8px 2px 0;color:#e2e8f0;white-space:nowrap\">箱の作り方</td>" +
      "<td style=\"padding:2px 0;color:#94a3b8\">Rで長方形をドラッグ→Pで面をドラッグして高さ→左ドラッグで回して確認→Bでペイント</td></tr>" +
      "</table>";
    body.innerHTML = section + html;
  }
  function init() {
    buildUI();
    setupView();
    updateTexts();
    var cont = $("viewport-container");
    if (cont) {
      cont.addEventListener("pointerdown", onPointerDown, true);
      cont.addEventListener("pointermove", onPointerMove, true);
      window.addEventListener("pointerup", onPointerUp, true);
    }
    window.addEventListener("keydown", onKeyDown, true);
    interceptClick("btn-pushpull", function () { startTool("pushpull"); });
    interceptClick("btn132-eraser", function () { startTool("eraser"); });
    interceptClick("btn132-paint", function () { startTool("paint"); });
    interceptClick("btn132-orbit", function () { startTool("orbit"); });
    interceptClick("btn132-pan", function () { startTool("pan"); });
    interceptClick("btn132-zoom", function () { toast("ズーム：ホイールを回すと拡大縮小します"); });
    /* 選択なしで無言になるボタンに理由を表示する */
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button");
      if (!b || !b.id) return;
      var noSel = typeof selectedIds === "undefined" || !selectedIds.length;
      if (b.id === "btn-delete" && noSel) {
        toast("削除する立体を選んでください", true);
      } else if (b.id === "btn-reset-transform" && noSel) {
        toast("リセットする立体を選んでください", true);
      } else if (["sim-crash-btn", "sim-rear-btn", "jcap-full-btn", "jcap-offset-btn",
                  "jcap-side-btn", "jcap-rear-btn", "jcap-ped-btn"].indexOf(b.id) >= 0) {
        var vis = bodies().filter(function (n) { return n.visible; });
        if (!vis.length) toast("衝突試験の対象になる立体がありません。先に立体を作ってください", true);
        else toast("衝突試験を開始します（結果は右パネルに表示されます）");
      } else if (b.id === "fem-btn-run" &&
                 (typeof selectedIds === "undefined" || selectedIds.length !== 1)) {
        toast("解析する立体を1つ選んでください", true);
      }
    }, true);
    var helpBtn = $("btn-help");
    if (helpBtn) helpBtn.addEventListener("click", function () { setTimeout(patchHelp, 0); });
    setMeasure("測定", "");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  /* ---------- 図形のそばの寸法ラベル（クリックで数値入力） ---------- */
  var dimLabelsEl = null, dimLabelDefs = [], dimLabelTimer = null;
  function ensureDimLabels() {
    if (dimLabelsEl) return dimLabelsEl;
    var cont = $("viewport-container");
    if (!cont) return null;
    dimLabelsEl = document.createElement("div");
    dimLabelsEl.id = "basic-dim-labels";
    dimLabelsEl.style.cssText = "position:absolute;inset:0;z-index:63;pointer-events:none;overflow:hidden";
    cont.appendChild(dimLabelsEl);
    dimLabelTimer = setInterval(positionDimLabels, 250);
    return dimLabelsEl;
  }
  function projectToViewport(p) {
    if (typeof activeCamera === "undefined" || typeof renderer === "undefined") return null;
    var cont = $("viewport-container");
    if (!cont) return null;
    var cr = cont.getBoundingClientRect();
    var rr2 = renderer.domElement.getBoundingClientRect();
    var v = p.clone().project(activeCamera);
    if (v.z > 1) return null;
    return {
      x: rr2.left - cr.left + (v.x * 0.5 + 0.5) * rr2.width,
      y: rr2.top - cr.top + (-v.y * 0.5 + 0.5) * rr2.height
    };
  }
  function positionDimLabels() {
    if (!dimLabelsEl || !dimLabelDefs.length) return;
    dimLabelDefs.forEach(function (d) {
      if (!d.el || d.editing) return;
      var s = projectToViewport(d.anchor);
      if (!s) { d.el.style.display = "none"; return; }
      d.el.style.display = "";
      d.el.style.left = s.x + "px";
      d.el.style.top = s.y + "px";
    });
  }
  function setDimLabels(defs) {
    var el = ensureDimLabels();
    if (!el) return;
    /* 入力中は描き直さない（プレビュー更新で入力が消えないように） */
    if (dimLabelDefs.some(function (d) { return d.editing; })) return;
    dimLabelDefs = defs || [];
    el.innerHTML = "";
    dimLabelDefs.forEach(function (d) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "basic-dim-label";
      b.dataset.dimKey = d.key;
      b.title = "クリックして" + d.label + "を入力";
      b.textContent = d.label + " " + fmt(d.value) + " mm";
      b.style.cssText = "position:absolute;transform:translate(-50%,-130%);pointer-events:auto;" +
        "background:#fff;color:#0b2a4a;border:1.5px solid #0284c7;border-radius:7px;" +
        "padding:2px 9px;font-size:13px;font-weight:800;white-space:nowrap;cursor:pointer;" +
        "box-shadow:0 3px 12px rgba(0,0,0,.45)";
      b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        editDimLabel(d, b);
      });
      d.el = b;
      el.appendChild(b);
    });
    positionDimLabels();
  }
  function editDimLabel(d, b) {
    d.editing = true;
    var inp = document.createElement("input");
    inp.type = "number";
    inp.step = "any";
    inp.value = fmt(Math.abs(d.value));
    inp.setAttribute("aria-label", d.label);
    inp.style.cssText = "width:84px;font-size:14px;font-weight:800;text-align:right;" +
      "border:0;outline:0;background:#e0f2fe;color:#0b2a4a;border-radius:5px;padding:1px 4px";
    b.textContent = d.label + " ";
    b.appendChild(inp);
    var unit = document.createElement("span");
    unit.textContent = " mm";
    b.appendChild(unit);
    inp.focus();
    inp.select();
    var done = false;
    function finish(commit) {
      if (done) return;
      done = true;
      var v = parseFloat(inp.value);
      d.editing = false;
      if (commit && isFinite(v) && v !== 0 && typeof d.apply === "function") {
        d.apply(v);
      } else {
        drawPreview();
        if (pp) ppPreview();
      }
    }
    inp.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    inp.addEventListener("click", function (e) { e.stopPropagation(); });
    inp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); finish(true); }
      else if (e.key === "Escape") { e.preventDefault(); finish(false); }
    });
    inp.addEventListener("blur", function () { finish(true); });
  }
  function clearDimLabels() {
    dimLabelDefs = [];
    if (dimLabelsEl) dimLabelsEl.innerHTML = "";
  }

  /* ---------- 計測（体積・表面積・重心） ---------- */
  function measureBody(node) {
    if (!node || !node.mesh || !node.mesh.geometry) return null;
    node.mesh.updateMatrixWorld(true);
    var geo = node.mesh.geometry.clone().applyMatrix4(node.mesh.matrixWorld);
    var pos = geo.attributes.position, idx = geo.index;
    var vol = 0, area = 0;
    var cen = V3(0, 0, 0);
    var min = V3(Infinity, Infinity, Infinity), max = V3(-Infinity, -Infinity, -Infinity);
    function tri(a, b, c) {
      var A = V3(pos.getX(a), pos.getY(a), pos.getZ(a));
      var B = V3(pos.getX(b), pos.getY(b), pos.getZ(b));
      var C = V3(pos.getX(c), pos.getY(c), pos.getZ(c));
      [A, B, C].forEach(function (p) { min.min(p); max.max(p); });
      var cross = new Vector3().crossVectors(
        B.clone().sub(A), C.clone().sub(A));
      area += cross.length() / 2;
      var tet = A.dot(new Vector3().crossVectors(B, C)) / 6;
      vol += tet;
      cen.add(A.clone().add(B).add(C).multiplyScalar(tet / 4));
    }
    if (idx) {
      for (var i = 0; i < idx.count; i += 3) tri(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
    } else {
      for (var j = 0; j < pos.count; j += 3) tri(j, j + 1, j + 2);
    }
    geo.dispose();
    var centroid = Math.abs(vol) > 1e-9
      ? cen.divideScalar(vol)
      : min.clone().add(max).divideScalar(2);
    return {
      name: node.name, volume: Math.abs(vol), area: area,
      centroid: centroid, min: min, max: max,
      size: max.clone().sub(min)
    };
  }
  function measurePanel() {
    var nodes = selectedIds.map(nodeById).filter(Boolean);
    if (!nodes.length) nodes = bodies();
    if (!nodes.length) { toast("立体がありません", true); return; }
    var rows = nodes.map(measureBody).filter(Boolean);
    var totalVol = rows.reduce(function (s, r) { return s + r.volume; }, 0);
    var totalArea = rows.reduce(function (s, r) { return s + r.area; }, 0);
    var cen = V3(0, 0, 0);
    rows.forEach(function (r) { cen.add(r.centroid.clone().multiplyScalar(r.volume)); });
    if (totalVol > 0) cen.divideScalar(totalVol);
    function n2(v) { return v.toLocaleString("ja-JP", { maximumFractionDigits: 1 }); }
    var html = "<div style='color:#b9c6e8'>" +
      (selectedIds.length ? "選んでいる立体" : "すべての立体") + " " + rows.length + "件の計測です。" +
      "平らな面だけの立体は体積0になります。</div>" +
      "<table style='width:100%;border-collapse:collapse;margin-top:8px;font-size:12.5px'>" +
      "<tr style='color:#93c5fd;text-align:left'><th>名前</th><th>体積 mm³</th>" +
      "<th>表面積 mm²</th><th>重心 (x, y, z) mm</th><th>外形 mm</th></tr>" +
      rows.map(function (r) {
        return "<tr style='border-top:1px solid #26335f'><td>" + r.name + "</td><td>" +
          n2(r.volume) + "</td><td>" + n2(r.area) + "</td><td>(" +
          fmt(r.centroid.x) + ", " + fmt(r.centroid.y) + ", " + fmt(r.centroid.z) +
          ")</td><td>" + fmt(r.size.x) + " × " + fmt(r.size.y) + " × " + fmt(r.size.z) +
          "</td></tr>";
      }).join("") + "</table>" +
      "<div style='margin-top:10px;font-size:14px'><b>合計</b>　体積 " + n2(totalVol) +
      " mm³（" + n2(totalVol / 1000) + " cm³）／表面積 " + n2(totalArea) + " mm²／重心 (" +
      fmt(cen.x) + ", " + fmt(cen.y) + ", " + fmt(cen.z) + ") mm</div>";
    openPanel("計測（体積・表面積・重心）", html, function () {});
    return { rows: rows, totalVol: totalVol, totalArea: totalArea, centroid: cen };
  }

  /* ---------- ロフト（複数断面・レール・中心線・ねじれ・閉じたロフト） ---------- */
  var loftState = null, loftPreview = null;
  function defaultLoftState() {
    return {
      profiles: [
        { kind: "rect", size: 60, size2: 40, y: 0, x: 0, z: 0, rot: 0 },
        { kind: "circle", size: 25, size2: 25, y: 55, x: 0, z: 0, rot: 0 }
      ],
      railMode: "none", railBulge: 12, railMirror: false,
      railPoints: null, centerPoints: null,
      twist: 0, closed: false, continuity: "smooth",
      weight: 1, endAngle: 0, op: "new"
    };
  }
  function loftProfileRing(p) {
    if (p.kind === "custom3d" && p.points && p.points.length >= 3) {
      return p.points.map(function (q) { return V3(q[0], q[1], q[2]); });
    }
    var pts = [], i, a;
    var s1 = Math.max(1, Number(p.size) || 20), s2 = Math.max(1, Number(p.size2) || s1);
    if (p.kind === "rect") {
      pts = [[-s1 / 2, -s2 / 2], [s1 / 2, -s2 / 2], [s1 / 2, s2 / 2], [-s1 / 2, s2 / 2]];
    } else if (p.kind === "polygon") {
      var n = Math.max(3, Math.min(12, Math.round(s2) || 6));
      for (i = 0; i < n; i++) { a = i / n * Math.PI * 2; pts.push([Math.cos(a) * s1, Math.sin(a) * s1]); }
    } else if (p.kind === "ellipse") {
      for (i = 0; i < 48; i++) { a = i / 48 * Math.PI * 2; pts.push([Math.cos(a) * s1, Math.sin(a) * s2]); }
    } else {
      for (i = 0; i < 48; i++) { a = i / 48 * Math.PI * 2; pts.push([Math.cos(a) * s1, Math.sin(a) * s1]); }
    }
    var rot = (Number(p.rot) || 0) * Math.PI / 180;
    var c = Math.cos(rot), sn = Math.sin(rot);
    return pts.map(function (q) {
      return V3((Number(p.x) || 0) + q[0] * c - q[1] * sn,
        Number(p.y) || 0,
        (Number(p.z) || 0) + q[0] * sn + q[1] * c);
    });
  }
  function resampleRing(pts, N) {
    var cum = [0], i;
    for (i = 0; i < pts.length; i++) {
      cum.push(cum[i] + pts[i].distanceTo(pts[(i + 1) % pts.length]));
    }
    var total = cum[pts.length] || 1, out = [], seg = 0;
    for (i = 0; i < N; i++) {
      var d = total * i / N;
      while (seg < pts.length - 1 && cum[seg + 1] < d) seg++;
      var len = (cum[seg + 1] - cum[seg]) || 1;
      var t = (d - cum[seg]) / len;
      out.push(pts[seg].clone().lerp(pts[(seg + 1) % pts.length], t));
    }
    return out;
  }
  function ringCentroid(pts) {
    var c = V3(0, 0, 0);
    pts.forEach(function (p) { c.add(p); });
    return c.divideScalar(Math.max(1, pts.length));
  }
  function ringNormal(pts) {
    var n = V3(0, 0, 0);
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      n.x += (a.y - b.y) * (a.z + b.z);
      n.y += (a.z - b.z) * (a.x + b.x);
      n.z += (a.x - b.x) * (a.y + b.y);
    }
    return n.lengthSq() > 0 ? n.normalize() : V3(0, 1, 0);
  }
  function alignRing(pts, axis, refDir) {
    var c = ringCentroid(pts);
    var n = ringNormal(pts);
    var ring = pts.slice();
    if (n.dot(axis) < 0) ring.reverse();
    /* 開始点を +X 方向に最も近い点へそろえ、ねじれの暴れを減らす */
    var ref = refDir ? refDir.clone() : V3(1, 0, 0);
    if (!refDir && Math.abs(axis.x) > 0.9) ref = V3(0, 0, 1);
    ref = ref.clone().addScaledVector(axis, -ref.dot(axis)).normalize();
    var best = 0, bestScore = -1e9;
    ring.forEach(function (p, i) {
      var d = p.clone().sub(c);
      var score = d.lengthSq() > 0 ? d.normalize().dot(ref) : -1;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    return ring.slice(best).concat(ring.slice(0, best));
  }
  function polylinePointAt(pts, u) {
    if (!pts || !pts.length) return null;
    if (pts.length === 1) return pts[0].clone();
    var cum = [0], i;
    for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    var total = cum[cum.length - 1] || 1, d = Math.max(0, Math.min(1, u)) * total;
    for (i = 1; i < pts.length; i++) {
      if (d <= cum[i] || i === pts.length - 1) {
        var len = (cum[i] - cum[i - 1]) || 1;
        return pts[i - 1].clone().lerp(pts[i], (d - cum[i - 1]) / len);
      }
    }
    return pts[pts.length - 1].clone();
  }
  function buildLoftGeometry(st) {
    var N = 72;
    var rawRings = st.profiles.map(loftProfileRing);
    if (rawRings.length < 2) return null;
    var cents = rawRings.map(ringCentroid);
    var axis = cents[cents.length - 1].clone().sub(cents[0]);
    if (axis.lengthSq() < 0.001) axis = V3(0, 1, 0);
    axis.normalize();
    var loopCenter = ringCentroid(cents);
    var rings = rawRings.map(function (r, ri) {
      if (st.closed) {
        var next = cents[(ri + 1) % cents.length];
        var prev = cents[(ri - 1 + cents.length) % cents.length];
        var tangent = next.clone().sub(prev);
        if (tangent.lengthSq() < 0.001) tangent = axis.clone();
        tangent.normalize();
        var outward = cents[ri].clone().sub(loopCenter);
        if (outward.lengthSq() < 0.001) outward = V3(1, 0, 0);
        return alignRing(resampleRing(r, N), tangent, outward.normalize());
      }
      return alignRing(resampleRing(r, N), axis);
    });
    var P = rings.length;
    var segCount = st.closed ? P : P - 1;
    var perSeg = 14;
    var totalRings = segCount * perSeg + (st.closed ? 0 : 1);
    /* レール（プリセット／選択した線／ミラー） */
    var rails = [];
    if (st.railMode === "rail" || st.railMode === "rails") {
      if (st.railPoints && st.railPoints.length >= 2) {
        rails.push(st.railPoints.map(function (q) { return V3(q[0], q[1], q[2]); }));
      } else {
        var mkRail = function (sign) {
          return cents.map(function (c, i) {
            var u = P > 1 ? i / (P - 1) : 0;
            var r = 0;
            rings[i].forEach(function (p) { r = Math.max(r, Math.abs(p.x - c.x)); });
            return V3(c.x + sign * (r + (Number(st.railBulge) || 0) * Math.sin(Math.PI * u)),
              c.y, c.z);
          });
        };
        rails.push(mkRail(1));
        if (st.railMode === "rails" || st.railMirror) rails.push(mkRail(-1));
      }
      if (st.railMirror && st.railPoints) {
        rails.push(rails[0].map(function (p) { return V3(-p.x, p.y, p.z); }));
      }
    }
    var centerPts = (st.railMode === "center" && st.centerPoints && st.centerPoints.length >= 2)
      ? st.centerPoints.map(function (q) { return V3(q[0], q[1], q[2]); }) : null;
    function profilePointAt(seg, t, i) {
      var idx = function (k) {
        if (st.closed) return ((k % P) + P) % P;
        return Math.max(0, Math.min(P - 1, k));
      };
      var p1 = rings[idx(seg)][i], p2 = rings[idx(seg + 1)][i];
      if (st.continuity === "linear" || P < 3) return p1.clone().lerp(p2, t);
      /* 滑らか／曲率：前後の断面を使った曲線補間（重みで接線の強さを調整） */
      var p0 = rings[idx(seg - 1)][i], p3 = rings[idx(seg + 2)][i];
      var w = st.continuity === "curvature"
        ? Math.max(0.1, Math.min(3, Number(st.weight) || 1))
        : 1;
      var m1 = p2.clone().sub(p0).multiplyScalar(0.5 * w);
      var m2 = p3.clone().sub(p1).multiplyScalar(0.5 * w);
      var t2 = t * t, t3 = t2 * t;
      return p1.clone().multiplyScalar(2 * t3 - 3 * t2 + 1)
        .addScaledVector(m1, t3 - 2 * t2 + t)
        .addScaledVector(p2, -2 * t3 + 3 * t2)
        .addScaledVector(m2, t3 - t2);
    }
    var positions = [], indices = [];
    for (var j = 0; j < totalRings; j++) {
      var seg = Math.min(segCount - 1, Math.floor(j / perSeg));
      var t = (j - seg * perSeg) / perSeg;
      if (!st.closed && j === totalRings - 1) { seg = segCount - 1; t = 1; }
      var uGlobal = totalRings > 1 ? j / (totalRings - (st.closed ? 0 : 1)) : 0;
      if (st.closed) uGlobal = j / totalRings;
      var ring = [];
      for (var i = 0; i < N; i++) ring.push(profilePointAt(seg, t, i));
      var cen = ringCentroid(ring);
      /* 中心線に沿わせる */
      if (centerPts) {
        var target = polylinePointAt(centerPts, uGlobal);
        var delta = target.sub(cen);
        ring = ring.map(function (p) { return p.add(delta); });
        cen = ringCentroid(ring);
      }
      /* ガイドレールで側面を引く */
      rails.forEach(function (rail) {
        var rp = polylinePointAt(rail, uGlobal);
        var dir = rp.clone().sub(cen);
        if (dir.lengthSq() < 0.001) return;
        dir.normalize();
        ring = ring.map(function (p) {
          var d = p.clone().sub(cen);
          var dl = d.length() || 1;
          var cos = d.clone().divideScalar(dl).dot(dir);
          if (cos <= 0) return p;
          var wgt = Math.pow(cos, 2);
          var surface = cen.clone().addScaledVector(dir, dl);
          return p.add(rp.clone().sub(surface).multiplyScalar(wgt));
        });
        cen = ringCentroid(ring);
      });
      /* ねじれ＋端部角度（近似） */
      var twistDeg = (Number(st.twist) || 0) * uGlobal;
      var endDeg = 0;
      if (st.endAngle) {
        if (uGlobal < 0.3) endDeg += Number(st.endAngle) * (1 - uGlobal / 0.3);
        if (uGlobal > 0.7) endDeg += Number(st.endAngle) * (1 - (1 - uGlobal) / 0.3);
      }
      var totalDeg = twistDeg + endDeg;
      if (totalDeg) {
        var q = new Quaternion().setFromAxisAngle(axis, totalDeg * Math.PI / 180);
        ring = ring.map(function (p) {
          return p.sub(cen).applyQuaternion(q).add(cen);
        });
      }
      ring.forEach(function (p) { positions.push(p.x, p.y, p.z); });
    }
    var ringTotal = totalRings;
    var segRings = st.closed ? ringTotal : ringTotal - 1;
    for (var jj = 0; jj < segRings; jj++) {
      var j2 = (jj + 1) % ringTotal;
      for (var ii = 0; ii < N; ii++) {
        var i2 = (ii + 1) % N;
        var A = jj * N + ii, B = jj * N + i2, C = j2 * N + i2, D = j2 * N + ii;
        indices.push(A, C, B, A, D, C);
      }
    }
    if (!st.closed) {
      var first = [], last = [];
      for (var k = 0; k < N; k++) {
        first.push(V3(positions[k * 3], positions[k * 3 + 1], positions[k * 3 + 2]));
        var li = (ringTotal - 1) * N + k;
        last.push(V3(positions[li * 3], positions[li * 3 + 1], positions[li * 3 + 2]));
      }
      var bc = ringCentroid(first), tc = ringCentroid(last);
      var bcIdx = positions.length / 3;
      positions.push(bc.x, bc.y, bc.z);
      var tcIdx = positions.length / 3;
      positions.push(tc.x, tc.y, tc.z);
      var topStart = (ringTotal - 1) * N;
      for (var m = 0; m < N; m++) {
        var m2 = (m + 1) % N;
        indices.push(bcIdx, m, m2);
        indices.push(tcIdx, topStart + m2, topStart + m);
      }
    }
    var geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    var uvs = [];
    for (var uvI = 0; uvI < positions.length / 3; uvI++) {
      uvs.push((uvI % N) / N, Math.floor(uvI / N) / Math.max(1, ringTotal - 1));
    }
    geo.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  function clearLoftPreview() {
    if (loftPreview && typeof scene !== "undefined") {
      scene.remove(loftPreview);
      loftPreview.geometry.dispose();
      loftPreview.material.dispose();
    }
    loftPreview = null;
  }
  function showLoftPreview() {
    clearLoftPreview();
    var geo = buildLoftGeometry(loftState);
    if (!geo) { toast("プロファイルが2つ以上必要です", true); return false; }
    loftPreview = new Mesh(geo, new MeshStandardMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.45, side: DoubleSide, depthWrite: false
    }));
    loftPreview.name = "loft-preview";
    loftPreview.renderOrder = 997;
    scene.add(loftPreview);
    return true;
  }
  function curvePointsOf(node) {
    if (!node || !node.params || !node.params.curvePoints) return null;
    var pts = String(node.params.curvePoints).split(";").map(function (s) {
      var v = s.split(",").map(parseFloat);
      return v.length === 3 && v.every(isFinite) ? v : null;
    }).filter(Boolean);
    return pts.length >= 2 ? pts : null;
  }
  function chainSelect() {
    var curves = bodies().filter(function (n) { return curvePointsOf(n); });
    if (!curves.length) { toast("線（曲線）がありません。線ツールで描いてからお試しください", true); return []; }
    var start = curves.find(function (n) { return selectedIds.indexOf(n.id) >= 0; }) || curves[0];
    var chosen = [start], queue = [start];
    function ends(n) {
      var pts = curvePointsOf(n);
      return [V3(pts[0][0], pts[0][1], pts[0][2]),
        V3(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[pts.length - 1][2])];
    }
    while (queue.length) {
      var cur = queue.pop(), ce = ends(cur);
      curves.forEach(function (n) {
        if (chosen.indexOf(n) >= 0) return;
        var ne = ends(n);
        var connected = ce.some(function (a) {
          return ne.some(function (b) { return a.distanceTo(b) < 3; });
        });
        if (connected) { chosen.push(n); queue.push(n); }
      });
    }
    selectNodes(chosen.map(function (n) { return n.id; }));
    toast("チェーン選択：つながった線 " + chosen.length + "本を選びました");
    return chosen;
  }
  function loftPanel() {
    if (!loftState) loftState = defaultLoftState();
    var st = loftState;
    var kindOpts = [["rect", "四角形"], ["circle", "円"], ["ellipse", "楕円"],
      ["polygon", "多角形"], ["custom3d", "選択した面"]];
    function numInput(id, val, w) {
      return "<input id='" + id + "' type='number' step='1' value='" + val +
        "' style='width:" + (w || 52) + "px;padding:4px 6px;border-radius:7px;" +
        "border:1px solid #46579f;background:#0b1020;color:#fff'>";
    }
    var rows = st.profiles.map(function (p, i) {
      return "<div style='border:1px solid #26335f;border-radius:10px;padding:8px;margin:6px 0'>" +
        "<b>断面" + (i + 1) + "</b> <select data-loft-kind='" + i + "' style='padding:4px;border-radius:7px;" +
        "background:#0b1020;color:#fff;border:1px solid #46579f'>" +
        kindOpts.map(function (o) {
          return "<option value='" + o[0] + "'" + (p.kind === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
        }).join("") + "</select> " +
        panelBtn("削除", "del" + i) + "<br>" +
        "大きさ " + numInput("loft-size" + i, p.size) + " × " + numInput("loft-size2" + i, p.size2) +
        " 高さY " + numInput("loft-y" + i, p.y) + "<br>" +
        "横X " + numInput("loft-x" + i, p.x) + " 奥Z " + numInput("loft-z" + i, p.z) +
        " 回転° " + numInput("loft-rot" + i, p.rot) + "</div>";
    }).join("");
    var html = "<div style='color:#b9c6e8'>断面（プロファイル）を順番につないで立体にします。" +
      "四角形→円のように形が違っても、大きさ・向き・高さが違ってもつなげます。" +
      "面フィルターで選んだ面や、平らな図形も断面に追加できます。</div>" + rows +
      "<div>" + panelBtn("＋断面を追加", "add") + panelBtn("選択した面を断面に追加", "addface") +
      panelBtn("プレビュー", "preview") + "</div>" +
      "<div style='margin-top:10px'><b>ガイド／中心線</b><br>" +
      "<select id='loft-railmode' style='padding:5px;border-radius:7px;background:#0b1020;color:#fff;border:1px solid #46579f'>" +
      [["none", "なし"], ["rail", "ガイドレール1本"], ["rails", "ガイドレール2本（両側）"],
       ["center", "中心線に沿わせる"]].map(function (o) {
        return "<option value='" + o[0] + "'" + (st.railMode === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select> 膨らみ " + numInput("loft-bulge", st.railBulge) + " mm<br>" +
      "<label><input id='loft-mirror' type='checkbox'" + (st.railMirror ? " checked" : "") +
      "> ミラーコピーしたガイドレールも使う</label><br>" +
      panelBtn("選択した線をレールにする", "setrail") +
      panelBtn("選択した線を中心線にする", "setcenter") +
      panelBtn("チェーン選択", "chain") + "</div>" +
      "<div style='margin-top:10px'><b>ねじれ・連続性</b><br>" +
      "ねじり角度 " + numInput("loft-twist", st.twist, 64) + " ° " +
      "<label><input id='loft-closed' type='checkbox'" + (st.closed ? " checked" : "") +
      "> 閉じたロフト（最後と最初をつなぐ）</label><br>" +
      "連続性 <select id='loft-cont' style='padding:5px;border-radius:7px;background:#0b1020;color:#fff;border:1px solid #46579f'>" +
      [["linear", "直線"], ["smooth", "滑らか（方向）"], ["curvature", "曲率（重み付き）"]].map(function (o) {
        return "<option value='" + o[0] + "'" + (st.continuity === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select> 重み " + numInput("loft-weight", st.weight, 52) +
      " 端部角度 " + numInput("loft-endangle", st.endAngle, 52) + " °</div>" +
      "<div style='margin-top:10px'><b>操作</b> " +
      "<select id='loft-op' style='padding:5px;border-radius:7px;background:#0b1020;color:#fff;border:1px solid #46579f'>" +
      [["new", "新規"], ["union", "和（合体）"], ["subtract", "差（切り取り）"],
       ["intersect", "積（交差）"]].map(function (o) {
        return "<option value='" + o[0] + "'" + (st.op === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select>" +
      "<div style='color:#94a3b8'>和・差・積は、作成時に選んでいる立体が対象です（先に対象を選んでください）。</div></div>" +
      "<div style='margin-top:12px'>" + panelBtn("ロフトを作成", "create") +
      panelBtn("ボトル形状の例", "bottle") + panelBtn("従来のロフト立体を追加", "legacy") + "</div>" +
      "<div style='color:#94a3b8;margin-top:6px'>ボトルは作成後にシェルで薄肉化し、" +
      "らせん（ねじ）を先端に重ねると口のねじらしくなります。</div>" +
      "<div>" + panelBtn("シェル", "shell") + panelBtn("らせん（ねじ）", "helix") + "</div>";
    openPanel("ロフト", html, function (body) {
      function readState() {
        st.profiles.forEach(function (p, i) {
          var kind = body.querySelector("[data-loft-kind='" + i + "']");
          if (kind && p.kind !== "custom3d") p.kind = kind.value;
          [["size", "loft-size"], ["size2", "loft-size2"], ["y", "loft-y"],
           ["x", "loft-x"], ["z", "loft-z"], ["rot", "loft-rot"]].forEach(function (pair) {
            var el = body.querySelector("#" + pair[1] + i);
            if (el) p[pair[0]] = parseFloat(el.value) || 0;
          });
        });
        st.railMode = body.querySelector("#loft-railmode").value;
        st.railBulge = parseFloat(body.querySelector("#loft-bulge").value) || 0;
        st.railMirror = body.querySelector("#loft-mirror").checked;
        st.twist = parseFloat(body.querySelector("#loft-twist").value) || 0;
        st.closed = body.querySelector("#loft-closed").checked;
        st.continuity = body.querySelector("#loft-cont").value;
        st.weight = parseFloat(body.querySelector("#loft-weight").value) || 1;
        st.endAngle = parseFloat(body.querySelector("#loft-endangle").value) || 0;
        st.op = body.querySelector("#loft-op").value;
        return st;
      }
      body.querySelectorAll("[data-panel-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var act = b.dataset.panelAct;
          readState();
          if (act === "add") {
            var last = st.profiles[st.profiles.length - 1];
            st.profiles.push({ kind: "circle", size: 20, size2: 20,
              y: (last ? last.y : 0) + 40, x: 0, z: 0, rot: 0 });
            loftPanel(); showLoftPreview();
          } else if (act.indexOf("del") === 0) {
            if (st.profiles.length <= 2) { toast("断面は2つ以上必要です", true); return; }
            st.profiles.splice(parseInt(act.slice(3), 10), 1);
            loftPanel(); showLoftPreview();
          } else if (act === "addface") {
            var added = addSelectedFaceAsProfile();
            if (added) { loftPanel(); showLoftPreview(); }
          } else if (act === "preview") {
            if (showLoftPreview()) toast("ロフトのプレビューを表示しています");
          } else if (act === "setrail" || act === "setcenter") {
            var node = selectedIds.length ? nodeById(selectedIds[0]) : null;
            var pts = curvePointsOf(node);
            if (!pts) { toast("線（曲線）を1つ選んでください", true); return; }
            if (act === "setrail") { st.railPoints = pts; st.railMode = "rail"; }
            else { st.centerPoints = pts; st.railMode = "center"; }
            loftPanel(); showLoftPreview();
            toast(act === "setrail" ? "選択した線をガイドレールにしました"
              : "選択した線を中心線にしました");
          } else if (act === "chain") {
            chainSelect();
          } else if (act === "bottle") {
            st.profiles = [
              { kind: "circle", size: 34, size2: 34, y: 0, x: 0, z: 0, rot: 0 },
              { kind: "circle", size: 38, size2: 38, y: 45, x: 0, z: 0, rot: 0 },
              { kind: "circle", size: 30, size2: 30, y: 95, x: 0, z: 0, rot: 0 },
              { kind: "circle", size: 13, size2: 13, y: 130, x: 0, z: 0, rot: 0 },
              { kind: "circle", size: 13, size2: 13, y: 155, x: 0, z: 0, rot: 0 }
            ];
            st.railMode = "rails"; st.railBulge = 6; st.railMirror = true;
            st.twist = 0; st.closed = false; st.continuity = "curvature"; st.weight = 1;
            loftPanel(); showLoftPreview();
            toast("ボトル形状の断面とガイドレールを用意しました。「ロフトを作成」を押してください");
          } else if (act === "legacy") {
            clearLoftPreview(); closePanel(); clickAdd("loft");
          } else if (act === "shell") {
            var selNode = selectedIds.length ? nodeById(selectedIds[0]) : null;
            if (selNode && selNode.params && selNode.params.loft) {
              if (shellLoft(selNode, 2)) closePanel();
            } else clickId2("btn-shell");
          } else if (act === "helix") {
            clickAdd("helix");
          } else if (act === "create") {
            createLoft();
          }
        });
      });
      showLoftPreview();
    });
  }
  function addSelectedFaceAsProfile() {
    var st = loftState;
    if (selSub && selSub.kind === "face" && selSub.outline) {
      st.profiles.push({ kind: "custom3d", size: 0, size2: 0, y: 0, x: 0, z: 0, rot: 0,
        points: selSub.outline.map(function (p) { return p.toArray(); }) });
      toast("選択した面を断面" + st.profiles.length + "として追加しました");
      return true;
    }
    var flat = selectedIds.map(nodeById).filter(function (n) {
      var m = metaOf(n);
      return m && Math.abs(m.height || 0) < 0.01;
    });
    if (flat.length) {
      flat.forEach(function (n) {
        var m = metaOf(n), pl = metaPlane(m);
        var shape = shapeForMeta(m);
        var pts2 = shape.getPoints(48);
        st.profiles.push({ kind: "custom3d", size: 0, size2: 0, y: 0, x: 0, z: 0, rot: 0,
          points: pts2.map(function (q) {
            return pl.origin.clone().addScaledVector(pl.U, q.x)
              .addScaledVector(pl.V, q.y).toArray();
          }) });
      });
      toast("平らな図形 " + flat.length + "件を断面に追加しました");
      return true;
    }
    toast("面フィルターで面を選ぶか、平らな図形（長方形・円など）を選んでください", true);
    return false;
  }
  function shellLoft(node, wall) {
    wall = Math.max(0.5, Number(wall) || 2);
    if (!node || !node.params || !node.params.loft) return null;
    var st = JSON.parse(JSON.stringify(node.params.loft));
    if (st.closed) { toast("閉じたロフトはシェルにできません", true); return null; }
    var outer = buildLoftGeometry(st);
    var innerSt = JSON.parse(JSON.stringify(st));
    innerSt.profiles = innerSt.profiles.map(function (p, i) {
      var q = Object.assign({}, p);
      if (q.kind !== "custom3d") {
        q.size = Math.max(1, (q.size || 10) - wall);
        q.size2 = Math.max(1, (q.size2 || q.size) - wall);
      }
      if (i === 0) q.y = (q.y || 0) + wall;
      return q;
    });
    innerSt.railBulge = Math.max(0, (innerSt.railBulge || 0) - wall / 2);
    var inner = buildLoftGeometry(innerSt);
    if (!outer || !inner) return null;
    var N = 72;
    function stripCaps(geo, keepBottom) {
      var idx = Array.from(geo.index.array);
      var capCount = N * 2 * 3;
      var body = idx.slice(0, idx.length - capCount);
      var caps = idx.slice(idx.length - capCount);
      var bottom = caps.slice(0, N * 3);
      return keepBottom ? body.concat(bottom) : body;
    }
    var oPos = Array.from(outer.attributes.position.array);
    var iPos = Array.from(inner.attributes.position.array);
    var oIdx = stripCaps(outer, true);
    var iIdxRaw = stripCaps(inner, true);
    var offset = oPos.length / 3;
    var iIdx = [];
    for (var t = 0; t < iIdxRaw.length; t += 3) {
      iIdx.push(iIdxRaw[t] + offset, iIdxRaw[t + 2] + offset, iIdxRaw[t + 1] + offset);
    }
    /* 上端の縁（外側の最上リングと内側の最上リングをつなぐ） */
    var oRingStart = (Math.floor(oPos.length / 3 / N) - 1) * N;
    var iRingStart = offset + (Math.floor(iPos.length / 3 / N) - 1) * N;
    var rim = [];
    for (var i = 0; i < N; i++) {
      var i2 = (i + 1) % N;
      rim.push(oRingStart + i, iRingStart + i, iRingStart + i2);
      rim.push(oRingStart + i, iRingStart + i2, oRingStart + i2);
    }
    var positions = oPos.concat(iPos);
    var geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    var uvs = [];
    for (var u = 0; u < positions.length / 3; u++) uvs.push((u % N) / N, 0);
    geo.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    geo.setIndex(oIdx.concat(iIdx, rim));
    geo.computeVertexNormals();
    history();
    var created = createCadNode({
      name: node.name + "_シェル_" + wall + "mm", type: "imported", geometry: geo,
      params: { loft: st, shellWall: wall },
      rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null,
      position: [0, 0, 0], customColor: "#7dd3fc", skipHistory: true
    });
    if (typeof deleteNodeRecursive === "function") deleteNodeRecursive(node.id, true);
    selectNodes([created.id]);
    history(); refreshUI();
    toast(wall + "mm の薄肉シェルにしました（上端が開いています）");
    return created;
  }
  function createLoft() {
    var st = loftState;
    var geo = buildLoftGeometry(st);
    if (!geo) { toast("プロファイルが2つ以上必要です", true); return null; }
    var target = (st.op !== "new" && selectedIds.length) ? nodeById(selectedIds[0]) : null;
    if (st.op !== "new" && !target) {
      toast("和・差・積の対象になる立体を先に選んでください", true);
      return null;
    }
    clearLoftPreview();
    history();
    var node = createCadNode({
      name: "ロフト", type: "imported", geometry: geo,
      params: { loft: JSON.parse(JSON.stringify({
        profiles: st.profiles.map(function (p) {
          return { kind: p.kind, size: p.size, size2: p.size2, y: p.y, x: p.x, z: p.z, rot: p.rot };
        }),
        railMode: st.railMode, twist: st.twist, closed: st.closed,
        continuity: st.continuity, weight: st.weight, endAngle: st.endAngle, op: st.op
      })) },
      rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null,
      position: [0, 0, 0], customColor: "#7dd3fc", skipHistory: true
    });
    history(); refreshUI();
    if (target && st.op !== "new") {
      selectNodes([target.id, node.id]);
      var btnId = { union: "btn-csg-union", subtract: "btn-csg-subtract",
        intersect: "btn-csg-intersect" }[st.op];
      var b = $(btnId);
      if (b) b.click();
      toast("ロフトを作成し、対象の立体と" +
        ({ union: "和（合体）", subtract: "差（切り取り）", intersect: "積（交差）" }[st.op]) +
        "しました");
    } else {
      selectNodes([node.id]);
      toast("ロフトを作成しました（断面" + st.profiles.length + "件" +
        (st.twist ? "・ねじれ" + st.twist + "°" : "") +
        (st.closed ? "・閉じたロフト" : "") + "）");
    }
    closePanel();
    return node;
  }

  window.__basicOps = {
    start: startTool,
    tool: function () { return tool; },
    phase: function () { return phase; },
    lastOp: function () { return lastOp; },
    guides: function () { return guides.slice(); },
    clearGuides: clearGuides,
    applyMeasure: applyMeasure,
    snapStep: snapStep, snapVal: snapVal,
    mouseCfg: mouseCfg, mouseHint: mouseHint, applyMouseCfg: applyMouseCfg,
    setPolygonSides: function (n) { polySides = Math.max(3, Math.min(64, Math.round(n) || 6)); if (polySidesEl) polySidesEl.value = polySides; return polySides; },
    polygonSides: function () { return polySides; },
    setPaintColor: setPaintColor,
    paintColor: function () { return paintColor; },
    setSelFilter: setSelFilter,
    faceOffset: faceOffset, facePushPull: facePushPull,
    selFilter: function () { return selFilter; },
    selSub: function () { return selSub; },
    clearSubSelection: clearSubSelection,
    navi: naviPanel, scenePanel: scenePanel, playScenes: playScenes,
    loadScenes: loadScenes, captureScene: captureScene, applyScene: applyScene,
    cutList: cutListPanel, cutListRows: cutListRows,
    purgePanel: purgePanel, purgeUnused: purgeUnused, purgeInfo: purgeInfo,
    materialRegisterPanel: materialRegisterPanel,
    entityInfoToggle: entityInfoToggle, smoothCircle: smoothCircle,
    patternPreset: patternPreset, mirrorPreset: mirrorPreset, loftPanel: loftPanel,
    buildLoftGeometry: buildLoftGeometry, createLoft: createLoft,
    chainSelect: chainSelect, shellLoft: shellLoft, measurePanel: measurePanel,
    measureBody: measureBody, setDimLabels: setDimLabels, loftState: function () { return loftState; },
    setLoftState: function (v) { loftState = v; }, closePanel: closePanel
  };
})();
