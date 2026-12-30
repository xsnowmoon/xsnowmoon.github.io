/* 寸法引出（2Dと同じ見た目・操作）
   任意の2点（角から角）・辺の長さ・面の寸法・直径/半径・角度を、
   緑の引出線＋矢印＋寸法文字で引けます。 */
(function () {
  "use strict";
  var mode = null, pts = [], list = [], cv = null, bar = null, circleKind = "diameter";
  try { list = JSON.parse(localStorage.getItem("oekaki-dim133-3d") || "[]"); } catch (e) { list = []; }
  function save() {
    try { localStorage.setItem("oekaki-dim133-3d", JSON.stringify(list)); } catch (e) {}
  }
  function vp() { return document.getElementById("viewport-container"); }
  function toast(m) {
    var t = document.querySelector("[id*=toast], .toast");
    if (t) { t.textContent = m; t.style.display = "block";
      clearTimeout(toast._t); toast._t = setTimeout(function () { t.style.display = "none"; }, 4200); }
  }
  function project(p) {
    var v = vp(); if (!v || typeof activeCamera === "undefined") return null;
    var r = v.getBoundingClientRect();
    try {
      var vec = new Vector3(p[0], p[1], p[2]).project(activeCamera);
      if (vec.z > 1) return null;
      return [(vec.x + 1) / 2 * r.width, (1 - vec.y) / 2 * r.height];
    } catch (e) { return null; }
  }
  function candidates() {
    var verts = [], segs = [], faces = [], circles = [];
    if (typeof scene === "undefined") return { verts: verts, segs: segs, faces: faces, circles: circles };
    scene.traverse(function (obj) {
      if (!obj.isMesh || !obj.geometry || !obj.visible) return;
      if (/guide|preview|helper|grid/i.test(obj.name || "")) return;
      var pos = obj.geometry.attributes && obj.geometry.attributes.position;
      if (!pos) return;
      obj.updateWorldMatrix(true, false);
      var seen = {}, local = [];
      for (var i = 0; i < pos.count; i++) {
        var v = new Vector3().fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        var key = [v.x, v.y, v.z].map(function (x) { return Math.round(x * 100) / 100; }).join(",");
        if (!seen[key]) { seen[key] = 1; local.push([v.x, v.y, v.z]); }
      }
      verts = verts.concat(local);
      /* 辺: 頂点ペアのうち短いものを辺候補に（直方体・円柱の輪郭） */
      for (var a = 0; a < local.length; a++)
        for (var b = a + 1; b < local.length; b++) {
          var d = dist3(local[a], local[b]);
          if (d > 0.01 && d < 400) segs.push([local[a], local[b]]);
        }
      /* 面・円: バウンディングボックスから推定 */
      var bb = new Box3().setFromObject(obj);
      var size = bb.getSize(new Vector3()), center = bb.getCenter(new Vector3());
      faces.push({ center: [center.x, center.y, center.z],
        size: [size.x, size.y, size.z],
        min: [bb.min.x, bb.min.y, bb.min.z], max: [bb.max.x, bb.max.y, bb.max.z] });
      var dims = [size.x, size.y, size.z].sort(function (x, y) { return x - y; });
      if (Math.abs(dims[1] - dims[2]) < 0.5 && dims[1] > 1) {
        /* 2方向が等しい＝円柱・球の直径候補 */
        var r = dims[2] / 2;
        var axis = size.x === dims[0] ? 0 : size.y === dims[0] ? 1 : 2;
        var point = [center.x, center.y, center.z];
        point[(axis + 1) % 3] += r;
        circles.push({ center: [center.x, center.y, center.z], point: point, r: r });
      }
    });
    return { verts: verts, segs: segs, faces: faces, circles: circles };
  }
  function dist3(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function btn(text, fn, primary) {
    var b = document.createElement("button");
    b.textContent = text;
    b.style.cssText = "border:1px solid var(--ok-border,#33477a);border-radius:8px;padding:5px 14px;" +
      "cursor:pointer;font-size:13px;background:" + (primary ? "var(--ok-accent,#1d4e89)" : "var(--ok-input,#182240)") +
      ";color:" + (primary ? "#fff" : "var(--ok-text,#cfdcff)");
    b.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
    b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    return b;
  }
  function buildUI() {
    var v = vp();
    if (!v || cv) return;
    cv = document.createElement("canvas");
    cv.id = "dim133-canvas";
    cv.style.cssText = "position:absolute;inset:0;z-index:45;pointer-events:none";
    v.appendChild(cv);
    bar = document.createElement("div");
    bar.id = "dim133-bar";
    bar.style.cssText = "position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:49;" +
      "display:none;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:96%;" +
      "background:var(--ok-panel,rgba(16,24,48,.97));color:var(--ok-text,#e8eeff);" +
      "border:1px solid #37d67a;border-radius:12px;padding:8px 14px;font-size:13px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.45)";
    v.appendChild(bar);
    setInterval(draw, 400);
  }
  function refreshBar() {
    if (!bar) return;
    bar.innerHTML = "";
    if (!mode && !list.length) { bar.style.display = "none"; return; }
    bar.style.display = "flex";
    var guides = {
      dist: "寸法引出（2点間）：" + (pts.length === 0 ? "1点目（角など）をクリック" :
        pts.length === 1 ? "2点目（角など）をクリック" : "引出線の置き場所をクリックして確定"),
      edge: "寸法引出（辺の長さ）：辺をクリック",
      face: "寸法引出（面の寸法）：立体をクリック",
      circle: "寸法引出（" + (circleKind === "diameter" ? "直径 Φ" : "半径 R") + "）：円・円柱をクリック",
      angle: "寸法引出（角度）：" + (["1点目をクリック", "頂点をクリック", "3点目をクリック"][pts.length] || ""),
    };
    var title = document.createElement("b");
    title.textContent = mode ? guides[mode] : "寸法引出：" + list.length + "件";
    bar.appendChild(title);
    [["dist", "2点間"], ["edge", "辺の長さ"], ["face", "面の寸法"],
     ["circle", "直径・半径"], ["angle", "角度"]].forEach(function (pair) {
      bar.appendChild(btn(pair[1], function () {
        mode = pair[0]; pts = []; refreshBar();
      }, mode === pair[0]));
    });
    if (mode === "circle")
      bar.appendChild(btn(circleKind === "diameter" ? "半径Rに切替" : "直径Φに切替", function () {
        circleKind = circleKind === "diameter" ? "radius" : "diameter"; refreshBar();
      }));
    if (list.length)
      bar.appendChild(btn("寸法を全部消す", function () {
        list = []; save(); refreshBar(); draw();
      }));
    bar.appendChild(btn("やめる (Esc)", function () {
      mode = null; pts = []; refreshBar(); draw();
    }));
  }
  function start() {
    buildUI();
    if (!mode) mode = "dist";
    pts = []; refreshBar(); draw();
    toast("寸法引出：角から角など任意の2点をクリックしてください");
  }
  function pick(e, segFirst) {
    var v = vp(), rect = v.getBoundingClientRect();
    var mx = e.clientX - rect.left, my = e.clientY - rect.top;
    var cand = candidates(), best = null, bestD = 26;
    cand.verts.forEach(function (p) {
      var s = project(p);
      if (!s) return;
      var d = Math.hypot(s[0] - mx, s[1] - my);
      if (d < bestD) { bestD = d; best = { p: p, kind: "頂点" }; }
    });
    if (best && !segFirst) return best;
    bestD = 18;
    cand.segs.forEach(function (sg) {
      var a = project(sg[0]), b = project(sg[1]);
      if (!a || !b) return;
      var vx = b[0] - a[0], vy = b[1] - a[1];
      var t = Math.max(0, Math.min(1,
        ((mx - a[0]) * vx + (my - a[1]) * vy) / (vx * vx + vy * vy || 1)));
      var d = Math.hypot(a[0] + vx * t - mx, a[1] + vy * t - my);
      if (d < bestD) {
        bestD = d;
        best = { p: [0, 1, 2].map(function (i) { return sg[0][i] + (sg[1][i] - sg[0][i]) * t; }),
                 kind: "辺上", seg: sg };
      }
    });
    return best;
  }
  function onDown(e) {
    if (!mode || e.button !== 0) return;
    if (e.altKey || e.shiftKey || e.ctrlKey) return;
    var v = vp();
    if (!v || !v.contains(e.target) || e.target.closest("button,input,select,label,#dim133-bar"))
      return;
    e.preventDefault(); e.stopPropagation();
    var rect = v.getBoundingClientRect();
    var cand = candidates();
    if (mode === "dist") {
      if (pts.length < 2) {
        var pk = pick(e);
        if (!pk) return;
        pts.push(pk.p);
        toast("寸法引出：" + pts.length + "点目（" + pk.kind + "）");
      } else {
        list.push({ type: "dist", p1: pts[0], p2: pts[1],
          value: dist3(pts[0], pts[1]),
          place: [e.clientX - rect.left, e.clientY - rect.top] });
        pts = []; save();
        toast("寸法 " + list[list.length - 1].value.toFixed(2) + " mm を引きました");
      }
    } else if (mode === "edge") {
      var pk2 = pick(e, true);
      if (!pk2 || !pk2.seg) { toast("辺の近くをクリックしてください"); return; }
      list.push({ type: "dist", p1: pk2.seg[0], p2: pk2.seg[1],
        value: dist3(pk2.seg[0], pk2.seg[1]), place: null });
      save(); toast("辺の長さ " + list[list.length - 1].value.toFixed(2) + " mm");
    } else if (mode === "circle") {
      var mx = e.clientX - rect.left, my = e.clientY - rect.top, bc = null, bd = 1e9;
      cand.circles.forEach(function (c) {
        [c.center, c.point].forEach(function (p) {
          var s = project(p);
          if (!s) return;
          var d = Math.hypot(s[0] - mx, s[1] - my);
          if (d < bd) { bd = d; bc = c; }
        });
      });
      if (!bc) { toast("円・円柱の近くをクリックしてください"); return; }
      list.push({ type: "circle", center: bc.center, point: bc.point, r: bc.r,
        kind: circleKind, value: circleKind === "diameter" ? bc.r * 2 : bc.r });
      save(); toast((circleKind === "diameter" ? "Φ" : "R") +
        list[list.length - 1].value.toFixed(2) + " mm");
    } else if (mode === "face") {
      var mx2 = e.clientX - rect.left, my2 = e.clientY - rect.top, bf = null, bfd = 1e9;
      cand.faces.forEach(function (f) {
        var s = project(f.center);
        if (!s) return;
        var d = Math.hypot(s[0] - mx2, s[1] - my2);
        if (d < bfd) { bfd = d; bf = f; }
      });
      if (!bf) { toast("立体をクリックしてください"); return; }
      var sz = bf.size.slice().sort(function (a, b) { return b - a; });
      list.push({ type: "dist",
        p1: [bf.min[0], bf.min[1], bf.max[2]], p2: [bf.max[0], bf.min[1], bf.max[2]],
        value: bf.size[0], place: null,
        label: sz[0].toFixed(2) + " × " + sz[1].toFixed(2) + " mm" });
      save(); toast("面の寸法 " + sz[0].toFixed(2) + " × " + sz[1].toFixed(2) + " mm");
    } else if (mode === "angle") {
      var pk3 = pick(e);
      if (!pk3) return;
      pts.push(pk3.p);
      if (pts.length === 3) {
        var a = pts[0], o = pts[1], b = pts[2];
        var va = [a[0] - o[0], a[1] - o[1], a[2] - o[2]];
        var vb = [b[0] - o[0], b[1] - o[1], b[2] - o[2]];
        var cos = (va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]) /
          ((Math.hypot(va[0], va[1], va[2]) || 1) * (Math.hypot(vb[0], vb[1], vb[2]) || 1));
        var deg = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
        list.push({ type: "angle", p1: a, o: o, p2: b, value: deg });
        pts = []; save(); toast("角度 " + deg.toFixed(2) + "°");
      }
    }
    refreshBar(); draw();
  }
  function arrow(ctx, x, y, ang) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 11 * Math.cos(ang - 0.32), y - 11 * Math.sin(ang - 0.32));
    ctx.lineTo(x - 11 * Math.cos(ang + 0.32), y - 11 * Math.sin(ang + 0.32));
    ctx.closePath(); ctx.fill();
  }
  function draw() {
    if (!cv) return;
    var v = vp(), rect = v.getBoundingClientRect();
    if (cv.width !== Math.round(rect.width) || cv.height !== Math.round(rect.height)) {
      cv.width = Math.round(rect.width); cv.height = Math.round(rect.height);
    }
    var ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = "#37d67a"; ctx.fillStyle = "#37d67a"; ctx.lineWidth = 1.6;
    ctx.font = "600 15px sans-serif";
    list.forEach(function (d) {
      if (d.type === "dist") {
        var a = project(d.p1), b = project(d.p2);
        if (!a || !b) return;
        var vx = b[0] - a[0], vy = b[1] - a[1];
        var len = Math.hypot(vx, vy) || 1;
        var nx = -vy / len, ny = vx / len, off = 38;
        if (d.place) {
          var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
          off = (d.place[0] - mx) * nx + (d.place[1] - my) * ny;
          if (Math.abs(off) < 14) off = off < 0 ? -14 : 14;
        }
        var a2 = [a[0] + nx * off, a[1] + ny * off];
        var b2 = [b[0] + nx * off, b[1] + ny * off];
        ctx.beginPath();
        ctx.moveTo(a[0] + nx * Math.sign(off) * 4, a[1] + ny * Math.sign(off) * 4);
        ctx.lineTo(a2[0] + nx * Math.sign(off) * 8, a2[1] + ny * Math.sign(off) * 8);
        ctx.moveTo(b[0] + nx * Math.sign(off) * 4, b[1] + ny * Math.sign(off) * 4);
        ctx.lineTo(b2[0] + nx * Math.sign(off) * 8, b2[1] + ny * Math.sign(off) * 8);
        ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]);
        ctx.stroke();
        arrow(ctx, a2[0], a2[1], Math.atan2(a2[1] - b2[1], a2[0] - b2[0]));
        arrow(ctx, b2[0], b2[1], Math.atan2(b2[1] - a2[1], b2[0] - a2[0]));
        var text = d.label || (d.value.toFixed(2) + " mm");
        ctx.fillText(text, (a2[0] + b2[0]) / 2 - ctx.measureText(text).width / 2,
          (a2[1] + b2[1]) / 2 - 6);
      } else if (d.type === "circle") {
        var c = project(d.center), p = project(d.point);
        if (!c || !p) return;
        var ex = p[0] + (p[0] - c[0]) * 0.45, ey = p[1] + (p[1] - c[1]) * 0.45;
        ctx.beginPath();
        if (d.kind === "diameter") {
          ctx.moveTo(c[0] - (p[0] - c[0]), c[1] - (p[1] - c[1])); ctx.lineTo(p[0], p[1]);
        } else { ctx.moveTo(c[0], c[1]); ctx.lineTo(p[0], p[1]); }
        ctx.lineTo(ex, ey); ctx.lineTo(ex + 34, ey);
        ctx.stroke();
        arrow(ctx, p[0], p[1], Math.atan2(p[1] - c[1], p[0] - c[0]));
        ctx.fillText((d.kind === "diameter" ? "Φ" : "R") + d.value.toFixed(2) + " mm",
          ex + 38, ey + 5);
      } else if (d.type === "angle") {
        var o = project(d.o), a3 = project(d.p1), b3 = project(d.p2);
        if (!o || !a3 || !b3) return;
        ctx.beginPath();
        ctx.moveTo(o[0], o[1]); ctx.lineTo(a3[0], a3[1]);
        ctx.moveTo(o[0], o[1]); ctx.lineTo(b3[0], b3[1]);
        ctx.stroke();
        var r = 44;
        var a1 = Math.atan2(a3[1] - o[1], a3[0] - o[0]);
        var a2 = Math.atan2(b3[1] - o[1], b3[0] - o[0]);
        ctx.beginPath(); ctx.arc(o[0], o[1], r, a1, a2, false); ctx.stroke();
        var mid = (a1 + a2) / 2;
        ctx.fillText(d.value.toFixed(2) + "°",
          o[0] + Math.cos(mid) * (r + 12) - 18, o[1] + Math.sin(mid) * (r + 12));
      }
    });
    ctx.fillStyle = "#ffe9a8";
    pts.forEach(function (p) {
      var s = project(p);
      if (s) { ctx.beginPath(); ctx.arc(s[0], s[1], 5, 0, 7); ctx.fill(); }
    });
  }
  function injectButton() {
    if (document.getElementById("dim133-btn")) return;
    var anchor = document.getElementById("btn128-dim");
    if (!anchor) return;
    var b = document.createElement("button");
    b.id = "dim133-btn";
    b.className = anchor.className;
    b.title = "角から角など任意の2点・辺・面・直径/半径・角度の寸法引出";
    b.innerHTML = "<span>寸法引出</span>";
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation(); start();
    }, true);
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
  }
  function init() {
    buildUI(); refreshBar();
    injectButton();
    setInterval(injectButton, 1500);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mode) {
        mode = null; pts = []; refreshBar(); draw();
      }
    }, true);
    window.__dim133 = {
      start: start,
      setMode: function (m) { mode = m; pts = []; refreshBar(); },
      dims: function () { return JSON.parse(JSON.stringify(list)); },
      clear: function () { list = []; save(); refreshBar(); draw(); },
      project: function (p) {
        var r = vp().getBoundingClientRect(), s = project(p);
        return s ? [r.left + s[0], r.top + s[1]] : null;
      },
      candidates: function () {
        var c = candidates();
        return { verts: c.verts, faces: c.faces, circles: c.circles };
      },
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
