/* 直接描画（3D画面上で描く）・グリッドスナップ・回転操作
   長方形／円／多角形／線をスケッチ画面（枠）を出さずに3D画面の平面上で直接描き、
   そのままプルアップ（引っ張って離す）で立体化します。 */
(function () {
  "use strict";
  var tool = null;          /* rect / circle / polygon / line / rotrect */
  var rotPts = [];          /* 回転長方形のクリック点（最大3点） */
  var planeName = "XY";
  var phase = "idle";       /* idle / drawing / pull */
  var start = null, cur = null, shape = null;
  var pullH = 30, pullDrag = null;
  var snapOn = true, snapStep = 1, polyN = 6;
  var bar = null, cv = null, label = null, fields = {}, chips = null;

  function $(id) { return document.getElementById(id); }
  function snap(v) { return snapOn ? Math.round(v / snapStep) * snapStep : Math.round(v * 100) / 100; }
  function fmt(v) { return (Math.round(v * 1000) / 1000).toFixed(3).replace(/\.?0+$/, ""); }
  function toast(m) {
    var t = $("toast");
    if (t) { t.textContent = m; t.style.display = "block";
      clearTimeout(toast._t); toast._t = setTimeout(function () { t.style.display = "none"; }, 4200); }
  }
  /* 平面の基底（スケッチ座標 u,v → 3D） */
  function basis() {
    if (faceBasis) return faceBasis;
    if (planeName === "XZ") return { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0] };
    if (planeName === "YZ") return { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], n: [1, 0, 0] };
    return { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] };
  }
  function to3(p, h) {
    var b = basis(), k = h || 0;
    return [b.o[0] + b.u[0] * p[0] + b.v[0] * p[1] + b.n[0] * k,
            b.o[1] + b.u[1] * p[0] + b.v[1] * p[1] + b.n[1] * k,
            b.o[2] + b.u[2] * p[0] + b.v[2] * p[1] + b.n[2] * k];
  }
  /* カメラ（qrc）から画面→平面座標、3D→画面座標 */
  function cam() {
    try { return window.__brepTest.qrc(); } catch (e) { return null; }
  }
  function viewBasis(c) {
    var pos = c.camPos, tgt = c.target;
    var f = [tgt[0] - pos[0], tgt[1] - pos[1], tgt[2] - pos[2]];
    var fl = Math.hypot(f[0], f[1], f[2]) || 1; f = f.map(function (x) { return x / fl; });
    var up = Math.abs(f[2]) > 0.98 ? [0, 1, 0] : [0, 0, 1];
    var r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    var rl = Math.hypot(r[0], r[1], r[2]) || 1; r = r.map(function (x) { return x / rl; });
    var u2 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { pos: pos, f: f, r: r, u: u2, tan: Math.tan((c.fov || 45) * Math.PI / 360) };
  }
  function screenToPlane(e) {
    var vp = $("viewport"), rect = vp.getBoundingClientRect(), c = cam();
    if (!c) return null;
    var vb = viewBasis(c), aspect = rect.width / rect.height;
    var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    var ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    var dir = [0, 1, 2].map(function (i) {
      return vb.f[i] + vb.r[i] * nx * vb.tan * aspect + vb.u[i] * ny * vb.tan;
    });
    var b = basis();
    var denom = dir[0] * b.n[0] + dir[1] * b.n[1] + dir[2] * b.n[2];
    if (Math.abs(denom) < 1e-9) return null;
    var t = ((b.o[0] - vb.pos[0]) * b.n[0] + (b.o[1] - vb.pos[1]) * b.n[1] +
             (b.o[2] - vb.pos[2]) * b.n[2]) / denom;
    if (t <= 0) return null;
    var p = [vb.pos[0] + dir[0] * t, vb.pos[1] + dir[1] * t, vb.pos[2] + dir[2] * t];
    var d = [p[0] - b.o[0], p[1] - b.o[1], p[2] - b.o[2]];
    var uu = snap(d[0] * b.u[0] + d[1] * b.u[1] + d[2] * b.u[2]);
    var vv = snap(d[0] * b.v[0] + d[1] * b.v[1] + d[2] * b.v[2]);
    if (Math.abs(uu) > 5000 || Math.abs(vv) > 5000) return null;
    return [uu, vv];
  }
  function project(p3) {
    var vp = $("viewport"), rect = vp.getBoundingClientRect(), c = cam();
    if (!c) return null;
    var vb = viewBasis(c), aspect = rect.width / rect.height;
    var d = [p3[0] - vb.pos[0], p3[1] - vb.pos[1], p3[2] - vb.pos[2]];
    var z = d[0] * vb.f[0] + d[1] * vb.f[1] + d[2] * vb.f[2];
    if (z <= 0.1) return null;
    var x = (d[0] * vb.r[0] + d[1] * vb.r[1] + d[2] * vb.r[2]) / (z * vb.tan * aspect);
    var y = (d[0] * vb.u[0] + d[1] * vb.u[1] + d[2] * vb.u[2]) / (z * vb.tan);
    return [(x + 1) / 2 * rect.width, (1 - y) / 2 * rect.height];
  }

  /* ---------- 図形の輪郭点（スケッチ座標） ---------- */
  function outline(sh) {
    var pts = [], i, a;
    if (!sh) return pts;
    if (sh.kind === "rect") {
      pts = [[sh.x, sh.y], [sh.x + sh.w, sh.y], [sh.x + sh.w, sh.y + sh.h], [sh.x, sh.y + sh.h]];
    } else if (sh.kind === "circle") {
      for (i = 0; i < 64; i++) { a = i / 64 * Math.PI * 2;
        pts.push([sh.center[0] + sh.r * Math.cos(a), sh.center[1] + sh.r * Math.sin(a)]); }
    } else if (sh.kind === "polygon") {
      for (i = 0; i < sh.n; i++) { a = Math.PI / 2 + i * 2 * Math.PI / sh.n;
        pts.push([sh.center[0] + sh.r * Math.cos(a), sh.center[1] + sh.r * Math.sin(a)]); }
    } else if (sh.kind === "line") pts = [sh.p1, sh.p2];
    else if (sh.kind === "rotrect") pts = sh.pts;
    return pts;
  }
  function rotRectShape(p1, p2, p3) {
    var dx = p2[0] - p1[0], dy = p2[1] - p1[1];
    var len = Math.hypot(dx, dy);
    if (len < 0.01) return null;
    var ux = dx / len, uy = dy / len, vx = -uy, vy = ux;
    var w = (p3[0] - p1[0]) * vx + (p3[1] - p1[1]) * vy;
    return { kind: "rotrect",
      pts: [p1.slice(), p2.slice(),
            [p2[0] + vx * w, p2[1] + vy * w], [p1[0] + vx * w, p1[1] + vy * w]],
      length: snap(len), width: snap(Math.abs(w)),
      angle: Math.atan2(dy, dx) * 180 / Math.PI };
  }
  function shapeFromDrag() {
    if (tool === "rotrect") {
      if (rotPts.length === 1 && cur)
        return { kind: "line", p1: rotPts[0].slice(), p2: cur.slice() };
      if (rotPts.length === 2 && cur) return rotRectShape(rotPts[0], rotPts[1], cur);
      return shape;
    }
    if (!start || !cur) return null;
    if (tool === "rect") {
      var x = Math.min(start[0], cur[0]), y = Math.min(start[1], cur[1]);
      return { kind: "rect", x: x, y: y,
               w: Math.abs(cur[0] - start[0]), h: Math.abs(cur[1] - start[1]) };
    }
    if (tool === "circle")
      return { kind: "circle", center: start.slice(),
               r: snap(Math.hypot(cur[0] - start[0], cur[1] - start[1])) };
    if (tool === "polygon")
      return { kind: "polygon", center: start.slice(), n: polyN,
               r: snap(Math.hypot(cur[0] - start[0], cur[1] - start[1])) };
    if (tool === "line") return { kind: "line", p1: start.slice(), p2: cur.slice() };
    return null;
  }
  function dimText(sh) {
    if (!sh) return "";
    if (sh.kind === "rect") return "幅 " + fmt(sh.w) + " × 奥行き " + fmt(sh.h) + " mm";
    if (sh.kind === "circle") return "半径 " + fmt(sh.r) + " mm（直径 " + fmt(sh.r * 2) + "）";
    if (sh.kind === "polygon") return sh.n + "角形　半径 " + fmt(sh.r) + " mm";
    if (sh.kind === "line")
      return "長さ " + fmt(Math.hypot(sh.p2[0] - sh.p1[0], sh.p2[1] - sh.p1[1])) + " mm";
    if (sh.kind === "rotrect")
      return "長さ " + fmt(sh.length) + " × 幅 " + fmt(sh.width) + " mm（角度 " +
        fmt(sh.angle) + "°）";
    return "";
  }

  /* ---------- 画面部品 ---------- */
  function buildUI() {
    var vp = $("viewport");
    if (!vp || bar) return;
    cv = document.createElement("canvas");
    cv.id = "direct133-canvas";
    cv.style.cssText = "position:absolute;inset:0;z-index:44;pointer-events:none";
    vp.appendChild(cv);
    label = document.createElement("div");
    label.id = "direct133-label";
    label.style.cssText = "position:absolute;z-index:47;display:none;pointer-events:none;" +
      "background:rgba(16,24,48,.95);color:#ffe9a8;border:1px solid #ffc94d;border-radius:8px;" +
      "padding:4px 12px;font-size:14px;font-weight:700;white-space:nowrap";
    vp.appendChild(label);
    chips = document.createElement("div");
    chips.id = "direct133-chips";
    chips.style.cssText = "position:absolute;inset:0;z-index:48;pointer-events:none";
    vp.appendChild(chips);
    bar = document.createElement("div");
    bar.id = "direct133-bar";
    bar.style.cssText = "position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:48;" +
      "display:none;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:96%;" +
      "background:var(--ok-panel,rgba(16,24,48,.97));color:var(--ok-text,#e8eeff);" +
      "border:1px solid var(--ok-accent,#4da3ff);border-radius:12px;padding:8px 14px;font-size:13px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.45)";
    vp.appendChild(bar);
  }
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
  function numField(name, val, w) {
    var wrap = document.createElement("label");
    wrap.style.cssText = "display:inline-flex;gap:4px;align-items:center";
    wrap.appendChild(document.createTextNode(name));
    var inp = document.createElement("input");
    inp.type = "number"; inp.step = "any"; inp.value = val;
    inp.style.cssText = "width:" + (w || 76) + "px;padding:4px 6px;border-radius:6px;" +
      "border:1px solid var(--ok-border,#33477a);background:var(--ok-input,#0e1734);" +
      "color:var(--ok-text,#e8eeff);font-size:13px;text-align:right";
    inp.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    wrap.appendChild(inp);
    fields[name] = inp;
    return wrap;
  }
  function refreshBar() {
    if (!bar) return;
    fields = {};
    bar.innerHTML = "";
    if (!tool) { bar.style.display = "none"; return; }
    bar.style.display = "flex";
    var names = { rect: "長方形", circle: "円", polygon: "多角形", line: "線", rotrect: "回転長方形" };
    var title = document.createElement("b");
    title.textContent = phase === "pull"
      ? "⬆ 引っ張って離すと確定（高さ " + fmt(pullH) + " mm）"
      : tool === "rotrect"
        ? "回転長方形：①開始点 ②長さの方向と長さ ③幅 の順にクリック（" + planeName + "平面）"
        : names[tool] + "：画面をドラッグして描く（" + planeName + "平面）";
    bar.appendChild(title);
    if (phase !== "pull") {
      ["XY", "XZ", "YZ"].forEach(function (pn) {
        bar.appendChild(btn(pn + "平面", function () { planeName = pn; refreshBar(); draw(); },
          planeName === pn));
      });
      var snapLab = document.createElement("label");
      snapLab.style.cssText = "display:inline-flex;gap:4px;align-items:center";
      var chk = document.createElement("input");
      chk.type = "checkbox"; chk.checked = snapOn; chk.id = "direct133-snap";
      chk.addEventListener("change", function () { snapOn = chk.checked; });
      chk.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      snapLab.append(chk, document.createTextNode("グリッド吸着"));
      bar.appendChild(snapLab);
      var sel = document.createElement("select");
      sel.id = "direct133-step";
      [0.5, 1, 5, 10].forEach(function (v) {
        var o = document.createElement("option");
        o.value = v; o.textContent = v + " mm"; if (v === snapStep) o.selected = true;
        sel.appendChild(o);
      });
      sel.style.cssText = "padding:4px;border-radius:6px;border:1px solid var(--ok-border,#33477a);" +
        "background:var(--ok-input,#0e1734);color:var(--ok-text,#e8eeff)";
      sel.addEventListener("change", function () { snapStep = parseFloat(sel.value) || 1; });
      sel.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      bar.appendChild(sel);
      if (tool === "polygon") {
        var nf = numField("辺数", polyN, 56);
        fields["辺数"].min = 3; fields["辺数"].max = 9999;
        fields["辺数"].addEventListener("change", function () {
          polyN = Math.max(3, Math.min(9999, Math.round(parseFloat(this.value) || 6)));
          this.value = polyN; draw();
        });
        bar.appendChild(nf);
      }
      if (tool === "rotrect") {
        var lw = document.createElement("label");
        lw.style.cssText = "display:inline-flex;gap:4px;align-items:center";
        lw.appendChild(document.createTextNode("長さ,幅"));
        var lwi = document.createElement("input");
        lwi.id = "direct133-rotrect-size"; lwi.placeholder = "例 60,40";
        lwi.style.cssText = "width:96px;padding:4px 6px;border-radius:6px;" +
          "border:1px solid var(--ok-border,#33477a);background:var(--ok-input,#0e1734);" +
          "color:var(--ok-text,#e8eeff);font-size:13px;text-align:right";
        lwi.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
        lwi.addEventListener("keydown", function (e) {
          e.stopPropagation();
          if (e.key === "Enter") { e.preventDefault(); applyRotNumeric(this.value); }
        });
        lw.appendChild(lwi);
        bar.appendChild(lw);
      }
      if (shape) {
        if (shape.kind === "rect") {
          bar.appendChild(numField("幅", fmt(shape.w)));
          bar.appendChild(numField("奥行き", fmt(shape.h)));
        } else if (shape.kind === "circle" || shape.kind === "polygon") {
          bar.appendChild(numField("半径", fmt(shape.r)));
        }
      }
    } else {
      var hf = numField("高さ", fmt(pullH));
      fields["高さ"].id = "direct133-height";
      fields["高さ"].addEventListener("input", function () {
        var v = parseFloat(this.value);
        if (isFinite(v) && v !== 0) { pullH = v; draw(); }
      });
      fields["高さ"].addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") { e.preventDefault(); confirmPull(); }
        if (e.key === "Escape") cancelAll();
      });
      bar.appendChild(hf);
      bar.appendChild(document.createTextNode("mm"));
      bar.appendChild(btn("この高さで確定", confirmPull, true));
      bar.appendChild(btn("スケッチだけ保存", function () { saveSketchOnly(); }));
    }
    bar.appendChild(btn("やめる (Esc)", cancelAll));
  }

  /* ---------- 図形のそばの寸法チップ（クリックで数値入力） ---------- */
  function chipDefs(sh) {
    var defs = [];
    if (!sh) return defs;
    if (sh.kind === "rect") {
      defs.push({ key: "w", text: "幅 " + fmt(sh.w) + " mm", val: sh.w,
        at: [sh.x + sh.w / 2, sh.y], dx: 0, dy: 16 });
      defs.push({ key: "h", text: "奥行き " + fmt(sh.h) + " mm", val: sh.h,
        at: [sh.x + sh.w, sh.y + sh.h / 2], dx: 14, dy: 0 });
    } else if (sh.kind === "circle" || sh.kind === "polygon") {
      defs.push({ key: "r", text: "半径 " + fmt(sh.r) + " mm", val: sh.r,
        at: [sh.center[0] + sh.r * 0.72, sh.center[1] + sh.r * 0.72], dx: 10, dy: -10 });
      if (sh.kind === "circle")
        defs.push({ key: "d", text: "直径 " + fmt(sh.r * 2) + " mm", val: sh.r * 2,
          at: [sh.center[0] - sh.r * 0.72, sh.center[1] - sh.r * 0.72], dx: -10, dy: 14 });
    } else if (sh.kind === "line") {
      var len = Math.hypot(sh.p2[0] - sh.p1[0], sh.p2[1] - sh.p1[1]);
      defs.push({ key: "len", text: "長さ " + fmt(len) + " mm", val: len,
        at: [(sh.p1[0] + sh.p2[0]) / 2, (sh.p1[1] + sh.p2[1]) / 2], dx: 0, dy: -18 });
    } else if (sh.kind === "rotrect") {
      defs.push({ key: "length", text: "長さ " + fmt(sh.length) + " mm", val: sh.length,
        at: [(sh.pts[0][0] + sh.pts[1][0]) / 2, (sh.pts[0][1] + sh.pts[1][1]) / 2], dx: 0, dy: 16 });
      defs.push({ key: "width", text: "幅 " + fmt(sh.width) + " mm", val: sh.width,
        at: [(sh.pts[1][0] + sh.pts[2][0]) / 2, (sh.pts[1][1] + sh.pts[2][1]) / 2], dx: 14, dy: 0 });
    }
    if (phase === "pull" && sh.kind !== "line") {
      var c = outline(sh).reduce(function (a, p) { return [a[0] + p[0], a[1] + p[1]]; }, [0, 0]);
      var n = outline(sh).length || 1;
      defs.push({ key: "pullH", text: "高さ " + fmt(pullH) + " mm", val: pullH,
        at: [c[0] / n, c[1] / n], h: pullH, dx: 16, dy: -16 });
    }
    return defs;
  }
  function applyChip(key, v) {
    if (!isFinite(v) || v === 0) return;
    v = Math.abs(v);
    if (key === "pullH") { pullH = snap(v); if (fields["高さ"]) fields["高さ"].value = fmt(pullH); }
    else if (!shape) return;
    else if (shape.kind === "rect") {
      if (key === "w") shape.w = snap(v);
      if (key === "h") shape.h = snap(v);
      if (fields["幅"]) fields["幅"].value = fmt(shape.w);
      if (fields["奥行き"]) fields["奥行き"].value = fmt(shape.h);
    } else if (shape.kind === "circle" || shape.kind === "polygon") {
      shape.r = snap(key === "d" ? v / 2 : v);
      if (fields["半径"]) fields["半径"].value = fmt(shape.r);
    } else if (shape.kind === "rotrect") {
      var p1 = shape.pts[0], p2 = shape.pts[1], p4 = shape.pts[3];
      var dx = p2[0] - p1[0], dy = p2[1] - p1[1], d = Math.hypot(dx, dy) || 1;
      var ux = dx / d, uy = dy / d, vx = -uy, vy = ux;
      var len = key === "length" ? snap(v) : shape.length;
      var wid = key === "width" ? snap(v) : shape.width;
      var sgn = ((p4[0] - p1[0]) * vx + (p4[1] - p1[1]) * vy) < 0 ? -1 : 1;
      shape = rotRectShape(p1, [p1[0] + ux * len, p1[1] + uy * len],
        [p1[0] + vx * wid * sgn, p1[1] + vy * wid * sgn]);
    } else if (shape.kind === "line" && key === "len") {
      var lx = shape.p2[0] - shape.p1[0], ly = shape.p2[1] - shape.p1[1];
      var ld = Math.hypot(lx, ly) || 1;
      shape.p2 = [snap(shape.p1[0] + lx / ld * v), snap(shape.p1[1] + ly / ld * v)];
    }
    refreshBar(); draw();
  }
  function drawChips(sh) {
    if (!chips) return;
    if (chips.querySelector("input")) return; /* 入力中は作り直さない */
    chips.innerHTML = "";
    chipDefs(sh).forEach(function (def) {
      var sp = project(to3(def.at, def.h || 0));
      if (!sp) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "direct133-chip";
      b.dataset.key = def.key;
      b.textContent = def.text;
      b.title = "クリックして数値を入力できます";
      b.style.cssText = "position:absolute;pointer-events:auto;cursor:pointer;" +
        "background:rgba(16,24,48,.95);color:#ffe9a8;border:1px solid #ffc94d;" +
        "border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;white-space:nowrap;" +
        "transform:translate(-50%,-50%)";
      b.style.left = (sp[0] + def.dx) + "px";
      b.style.top = (sp[1] + def.dy) + "px";
      b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (phase !== "pull" && !(shape && shape.kind === "line")) {
          toast("図形を描き終えてから、数字をクリックして変更できます");
          return;
        }
        var inp = document.createElement("input");
        inp.type = "number"; inp.step = "any"; inp.value = fmt(def.val);
        inp.className = "direct133-chip-input";
        inp.style.cssText = b.style.cssText + ";width:90px;color:#111;background:#fff";
        inp.style.left = b.style.left; inp.style.top = b.style.top;
        inp.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
        inp.addEventListener("keydown", function (ev) {
          ev.stopPropagation();
          if (ev.key === "Enter") { var v = parseFloat(inp.value); inp.remove(); applyChip(def.key, v); }
          if (ev.key === "Escape") { inp.remove(); draw(); }
        });
        inp.addEventListener("blur", function () {
          if (inp.isConnected) { var v = parseFloat(inp.value); inp.remove(); applyChip(def.key, v); }
        });
        b.replaceWith(inp);
        inp.focus(); inp.select();
      });
      chips.appendChild(b);
    });
  }

  function draw() {
    if (!cv) return;
    var vp = $("viewport"), rect = vp.getBoundingClientRect();
    if (cv.width !== Math.round(rect.width) || cv.height !== Math.round(rect.height)) {
      cv.width = Math.round(rect.width); cv.height = Math.round(rect.height);
    }
    var ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    var sh = phase === "pull" ? shape : shapeFromDrag();
    if (!sh) { label.style.display = "none"; if (chips) chips.innerHTML = ""; return; }
    var pts = outline(sh), closed = sh.kind !== "line";
    function path(h) {
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var s = project(to3(p, h));
        if (!s) return;
        if (i === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]);
      });
      if (closed) ctx.closePath();
    }
    ctx.lineWidth = 2.5; ctx.strokeStyle = "#ffc94d";
    ctx.fillStyle = "rgba(255,201,77,.20)";
    path(0); if (closed) ctx.fill(); ctx.stroke();
    if (phase === "pull" && closed) {
      ctx.strokeStyle = "#4da3ff"; ctx.fillStyle = "rgba(77,163,255,.22)";
      path(pullH); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(77,163,255,.75)"; ctx.lineWidth = 1.5;
      pts.forEach(function (p, i) {
        if (sh.kind === "circle" && i % 8) return;
        var a = project(to3(p, 0)), b = project(to3(p, pullH));
        if (a && b) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      });
    }
    var mid = pts.length ? pts[Math.floor(pts.length / 2)] : [0, 0];
    var sp = project(to3(mid, phase === "pull" ? pullH : 0));
    if (sp) {
      label.textContent = phase === "pull"
        ? dimText(sh) + "　高さ " + fmt(pullH) + " mm" : dimText(sh);
      label.style.display = "block";
      label.style.left = Math.min(rect.width - 220, sp[0] + 14) + "px";
      label.style.top = Math.max(6, sp[1] - 34) + "px";
    }
    drawChips(sh);
  }

  /* ---------- 確定処理 ---------- */
  function applyNumericShape() {
    if (!shape) return;
    if (shape.kind === "rect") {
      if (fields["幅"]) shape.w = Math.abs(parseFloat(fields["幅"].value)) || shape.w;
      if (fields["奥行き"]) shape.h = Math.abs(parseFloat(fields["奥行き"].value)) || shape.h;
    } else if (fields["半径"]) {
      shape.r = Math.abs(parseFloat(fields["半径"].value)) || shape.r;
    }
  }
  function applyRotNumeric(text) {
    var parts = String(text).split(/[,、\s]+/).map(parseFloat).filter(isFinite);
    if (parts.length < 2 || !rotPts.length) {
      toast("先に開始点をクリックし、「長さ,幅」（例 60,40）と入力してください");
      return;
    }
    var len = Math.abs(parts[0]), wid = Math.abs(parts[1]);
    var p1 = rotPts[0], ux, uy;
    if (rotPts.length >= 2) {
      var dx = rotPts[1][0] - p1[0], dy = rotPts[1][1] - p1[1];
      var d = Math.hypot(dx, dy) || 1; ux = dx / d; uy = dy / d;
    } else { ux = Math.cos(Math.PI / 6); uy = Math.sin(Math.PI / 6); }
    var p2 = [p1[0] + ux * len, p1[1] + uy * len];
    var p3 = [p1[0] - uy * wid, p1[1] + ux * wid];
    shape = rotRectShape(p1, p2, p3);
    rotPts = [];
    phase = "pull"; pullH = 30;
    refreshBar(); draw();
    toast("長さ " + fmt(len) + " × 幅 " + fmt(wid) + " mm。引っ張って離すと確定します");
  }
  function saveSketch() {
    applyNumericShape();
    var names = { rect: "長方形", circle: "円", polygon: "多角形", line: "線", rotrect: "回転長方形" };
    var entities = shape.kind === "rotrect"
      ? shape.pts.map(function (p, i) {
          return { kind: "line", p1: p.slice(),
                   p2: shape.pts[(i + 1) % 4].slice() };
        })
      : [JSON.parse(JSON.stringify(shape))];
    if (faceBasis) {
      var ent = entities[0];
      return { name: names[shape.kind] + "スケッチ（選択面）",
        sketch: { plane: { origin: faceBasis.o.slice(), normal: faceBasis.n.slice(),
                           xDir: faceBasis.u.slice() },
                  entities: entities },
        source: { planeValue: "FACE", offset: 0, entities: entities, constraints: [] } };
    }
    return window.__brepTest.saveSketchEntities(
      names[shape.kind] + "スケッチ", entities, planeName, 0);
  }
  function saveSketchOnly() {
    var sk = saveSketch();
    toast("スケッチ「" + sk.name + "」を保存しました（" + dimText(shape) + "）");
    cancelAll(true);
  }
  function confirmPull() {
    if (!shape || phase !== "pull") return;
    var h = snap(pullH);
    if (!h) h = snapStep || 1;
    var sk = saveSketch();
    var p = window.__brepTest.getProject();
    if (faceBasis && selFace) {
      var body = p.bodies.filter(function (b) { return b.id === selFace.bodyId; })[0];
      if (body) {
        body.features.push({ type: "sketchExtrude", name: "面からプルアップ",
          sketch: sk.sketch, sketchSource: sk.source, mode: "one", dist: h, op: "fuse",
          id: "f" + Date.now().toString(36) });
        window.__brepTest.setProject(p);
        window.__brepTest.rebuild();
        toast("選択した面から高さ " + fmt(h) + " mm 伸ばしました（" + dimText(shape) + "）");
        faceBasis = null; selFace = null; faceRefreshBar(); faceDraw();
        cancelAll(true);
        return;
      }
    }
    var id = "b" + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    p.bodies.push({
      id: id, name: "ボディ" + (p.bodies.length + 1), color: "#5b8def", alpha: 1,
      visible: true, group: "", layer: "layer-default",
      features: [{ type: "sketchExtrude", name: "プルアップ", sketch: sk.sketch,
        sketchSource: sk.source, mode: "one", dist: h, op: "new",
        id: "f" + Date.now().toString(36) }]
    });
    window.__brepTest.setProject(p);
    window.__brepTest.rebuild();
    toast("プルアップで高さ " + fmt(h) + " mm の立体になりました（" + dimText(shape) + "）");
    cancelAll(true);
  }
  function cancelAll(keepTool) {
    phase = "idle"; start = cur = shape = null; pullDrag = null; rotPts = [];
    if (!keepTool) tool = null;
    refreshBar(); draw();
  }
  function setTool(t) {
    tool = t; phase = "idle"; start = cur = shape = null; rotPts = [];
    buildUI(); refreshBar(); draw();
    var names = { rect: "長方形", circle: "円", polygon: "多角形", line: "線", rotrect: "回転長方形" };
    toast(t === "rotrect"
      ? "回転長方形：①開始点 ②長さの方向と長さ ③幅 の順にクリックしてください"
      : names[t] + "：3D画面をドラッグして描いてください（回転はAlt+ドラッグ）");
  }


  /* 選択なしで無言になるボタンに理由を表示 */
  document.addEventListener("click", function (e) {
    var it = e.target.closest(".ok-ribbon .ok-item, .ok-ribbon button");
    if (!it) return;
    var label = it.textContent.replace(/\s+/g, "");
    var needBody = ["面取り", "シェル", "分割", "ミラー", "矩形パターン",
      "円形パターン", "移動・回転"];
    var needAny = ["OBJ", "3MF", "PLY"];
    try {
      var st = window.__brepTest.state();
      if (needBody.some(function (n) { return label.indexOf(n) >= 0; }) &&
          !st.selectedBodyId)
        toast("先にボディを選んでください（画面の立体をクリック）");
      else if (needAny.some(function (n) { return label.indexOf(n) >= 0; }) &&
               !st.bodyCount)
        toast("書き出すボディがありません。先に立体を作ってください");
    } catch (err) {}
  }, true);

  /* ---------- 面選択（側面だけ色が変わる）＋選択面に直接描いてプルアップ ---------- */
  var selFace = null;      /* {bodyId, faceIndex, center, normal, point, area, type} */
  var faceBasis = null;    /* 選択面の平面で描くときの基底 */
  var faceCv = null, faceBar = null;
  function faceBuildUI() {
    var vp = $("viewport");
    if (!vp || faceCv) return;
    faceCv = document.createElement("canvas");
    faceCv.id = "face133-canvas";
    faceCv.style.cssText = "position:absolute;inset:0;z-index:43;pointer-events:none";
    vp.appendChild(faceCv);
    faceBar = document.createElement("div");
    faceBar.id = "face133-bar";
    faceBar.style.cssText = "position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:49;" +
      "display:none;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:96%;" +
      "background:var(--ok-panel,rgba(16,24,48,.97));color:var(--ok-text,#e8eeff);" +
      "border:1px solid #ff9f43;border-radius:12px;padding:8px 14px;font-size:13px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.45)";
    vp.appendChild(faceBar);
    setInterval(faceDraw, 400);
  }
  function faceRefreshBar() {
    if (!faceBar) return;
    faceBar.innerHTML = "";
    if (!selFace) { faceBar.style.display = "none"; return; }
    faceBar.style.display = "flex";
    var t = document.createElement("b");
    t.textContent = "面を選択中（面積 " + selFace.area.toFixed(1) + " mm²）この面に描く：";
    faceBar.appendChild(t);
    [["rect", "長方形"], ["circle", "円"], ["polygon", "多角形"], ["line", "線"]].forEach(function (pair) {
      faceBar.appendChild(btn(pair[1], function () { setToolOnFace(pair[0]); }));
    });
    var offLabel = document.createElement("span");
    offLabel.textContent = "面の大きさ：";
    offLabel.style.cssText = "color:#fbbf24;font-weight:700";
    faceBar.appendChild(offLabel);
    var offInp = document.createElement("input");
    offInp.id = "face133-offset-input";
    offInp.type = "number"; offInp.step = "1"; offInp.value = "5";
    offInp.title = "オフセット量 (mm)。プラスで大きく、マイナスで小さく";
    offInp.style.cssText = "width:70px;padding:5px 8px;border-radius:999px;" +
      "border:1px solid #46579f;background:#0b1020;color:#fff;font-size:13px;text-align:right";
    offInp.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    offInp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); faceOffset(parseFloat(offInp.value)); }
    });
    faceBar.appendChild(offInp);
    var offUnit = document.createElement("span");
    offUnit.textContent = "mm";
    faceBar.appendChild(offUnit);
    faceBar.appendChild(btn("オフセット", function () {
      faceOffset(parseFloat(offInp.value));
    }));
    var ppLabel = document.createElement("span");
    ppLabel.textContent = "高さ：";
    ppLabel.style.cssText = "color:#fbbf24;font-weight:700";
    faceBar.appendChild(ppLabel);
    var ppInp = document.createElement("input");
    ppInp.id = "face133-pushpull-input";
    ppInp.type = "number"; ppInp.step = "1"; ppInp.value = "5";
    ppInp.title = "プッシュ／プル量 (mm)。プラスで外へ伸ばし、マイナスで中へ押し込む";
    ppInp.style.cssText = offInp.style.cssText;
    ppInp.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    ppInp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); facePushPull(parseFloat(ppInp.value)); }
    });
    faceBar.appendChild(ppInp);
    var ppUnit = document.createElement("span");
    ppUnit.textContent = "mm";
    faceBar.appendChild(ppUnit);
    faceBar.appendChild(btn("プッシュ／プル", function () {
      facePushPull(parseFloat(ppInp.value));
    }));
    faceBar.appendChild(btn("選択を解除", function () {
      selFace = null; faceBasis = null; faceRefreshBar(); faceDraw();
    }));
  }
  function faceVertices() {
    if (!selFace) return [];
    try {
      var r = window.__brepTest.results()[selFace.bodyId];
      if (!r) return [];
      var mv = r.mesh.vertices, idx = r.mesh.indices, pts = [], seen = {};
      (r.mesh.faceGroups || []).forEach(function (g) {
        if (g.faceIndex !== selFace.faceIndex) return;
        for (var i = g.start; i < g.start + g.count; i++) {
          var vi = idx[i] * 3;
          var p = [mv[vi], mv[vi + 1], mv[vi + 2]];
          var key = p.map(function (v) { return Math.round(v * 100) / 100; }).join(",");
          if (!seen[key]) { seen[key] = 1; pts.push(p); }
        }
      });
      return pts;
    } catch (e) { return []; }
  }
  function faceDraw() {
    if (!faceCv) return;
    var vp = $("viewport"), rect = vp.getBoundingClientRect();
    if (faceCv.width !== Math.round(rect.width) || faceCv.height !== Math.round(rect.height)) {
      faceCv.width = Math.round(rect.width); faceCv.height = Math.round(rect.height);
    }
    var ctx = faceCv.getContext("2d");
    ctx.clearRect(0, 0, faceCv.width, faceCv.height);
    if (!selFace) return;
    var pts = faceVertices();
    if (pts.length < 3) return;
    /* 面の中心まわりに角度順に並べて塗る */
    var c = selFace.center, n = selFace.normal;
    var ax = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    var u = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    var ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(function (v) { return v / ul; });
    var v2 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    pts.sort(function (a, b) {
      function ang(p) {
        return Math.atan2((p[0] - c[0]) * v2[0] + (p[1] - c[1]) * v2[1] + (p[2] - c[2]) * v2[2],
                          (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1] + (p[2] - c[2]) * u[2]);
      }
      return ang(a) - ang(b);
    });
    ctx.beginPath();
    pts.forEach(function (p, i) {
      var s = project(p);
      if (!s) return;
      if (i === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(255,159,67,.55)";
    ctx.strokeStyle = "#ff9f43"; ctx.lineWidth = 2.5;
    ctx.fill(); ctx.stroke();
  }
  function pickFaceAt(e) {
    var vp = $("viewport"), rect = vp.getBoundingClientRect(), c = cam();
    if (!c) return null;
    var vb = viewBasis(c), aspect = rect.width / rect.height;
    var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    var ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    var dir = [0, 1, 2].map(function (i) {
      return vb.f[i] + vb.r[i] * nx * vb.tan * aspect + vb.u[i] * ny * vb.tan;
    });
    var best = null, bestT = 1e18;
    try {
      var res = window.__brepTest.results();
      for (var id in res) {
        var r = res[id];
        if (!r || !r.ok || !r.mesh) continue;
        var mv = r.mesh.vertices, idx = r.mesh.indices;
        var groupOf = {};
        (r.mesh.faceGroups || []).forEach(function (g) {
          for (var i = g.start; i < g.start + g.count; i += 3) groupOf[i] = g.faceIndex;
        });
        for (var t = 0; t + 2 < idx.length; t += 3) {
          var a = [mv[idx[t] * 3], mv[idx[t] * 3 + 1], mv[idx[t] * 3 + 2]];
          var b = [mv[idx[t + 1] * 3], mv[idx[t + 1] * 3 + 1], mv[idx[t + 1] * 3 + 2]];
          var cc = [mv[idx[t + 2] * 3], mv[idx[t + 2] * 3 + 1], mv[idx[t + 2] * 3 + 2]];
          var e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
          var e2 = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
          var pv = [dir[1] * e2[2] - dir[2] * e2[1], dir[2] * e2[0] - dir[0] * e2[2],
                    dir[0] * e2[1] - dir[1] * e2[0]];
          var det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2];
          if (Math.abs(det) < 1e-12) continue;
          var inv = 1 / det;
          var tv = [vb.pos[0] - a[0], vb.pos[1] - a[1], vb.pos[2] - a[2]];
          var uu = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) * inv;
          if (uu < 0 || uu > 1) continue;
          var qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2],
                    tv[0] * e1[1] - tv[1] * e1[0]];
          var vv = (dir[0] * qv[0] + dir[1] * qv[1] + dir[2] * qv[2]) * inv;
          if (vv < 0 || uu + vv > 1) continue;
          var tt = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) * inv;
          if (tt > 0 && tt < bestT) {
            bestT = tt;
            best = { bodyId: id, faceIndex: groupOf[t] };
          }
        }
        if (best && best.bodyId === id) {
          var f = (r.faces || []).filter(function (x) { return x.index === best.faceIndex; })[0];
          if (f) best.face = f;
        }
      }
    } catch (err) {}
    if (!best || !best.face) return null;
    return { bodyId: best.bodyId, faceIndex: best.faceIndex, center: best.face.center,
             normal: best.face.normal, point: best.face.point, area: best.face.area,
             type: best.face.type };
  }
  setInterval(function () {
    document.querySelectorAll(".modal, .dialog, [role=dialog]").forEach(function (m) {
      if (/面の操作/.test(m.textContent || "") && m.offsetParent !== null) {
        var close = [...m.querySelectorAll("button")].filter(function (b) {
          return b.textContent.trim() === "閉じる" || b.textContent.trim() === "×";
        })[0];
        if (close) close.click(); else m.style.display = "none";
      }
    });
  }, 300);
  function selectFaceAt(e) {
    var f = pickFaceAt(e);
    if (!f) return false;
    selFace = f;
    faceBuildUI(); faceRefreshBar(); faceDraw();
    toast("面を選択しました（面積 " + f.area.toFixed(1) + " mm²）。上のボタンでこの面に描けます");
    return true;
  }
  function setToolOnFace(t) {
    if (!selFace) return;
    var n = selFace.normal;
    var ax = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    var u = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    var ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(function (v) { return v / ul; });
    var v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    faceBasis = { o: selFace.center.slice(), u: u, v: v, n: n.slice() };
    if (faceBar) faceBar.style.display = "none";
    setTool(t);
    toast("選択した面に描きます（ドラッグ→引っ張って離すと面から伸びます）");
  }
  /* 輪郭（2D点列）を外側へ d mm 広げる（マイナスで内側へ縮める） */
  function offsetPolygon2d(pts, d) {
    var p = pts.slice(), area2 = 0, i, j, k, m;
    for (i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length];
      area2 += a[0] * b[1] - b[0] * a[1];
    }
    if (area2 < 0) p.reverse();
    var lines = [];
    for (j = 0; j < p.length; j++) {
      var a2 = p[j], b2 = p[(j + 1) % p.length];
      var dx = b2[0] - a2[0], dy = b2[1] - a2[1], len = Math.hypot(dx, dy);
      if (len < 1e-9) return null;
      var ox = dy / len, oy = -dx / len;
      lines.push({ ox: ox, oy: oy, c: ox * a2[0] + oy * a2[1] + d });
    }
    var out = [];
    for (k = 0; k < p.length; k++) {
      var l1 = lines[(k + p.length - 1) % p.length], l2 = lines[k];
      var det = l1.ox * l2.oy - l2.ox * l1.oy;
      if (Math.abs(det) < 1e-9) out.push([p[k][0] + l2.ox * d, p[k][1] + l2.oy * d]);
      else out.push([(l1.c * l2.oy - l2.c * l1.oy) / det,
                     (l2.c * l1.ox - l1.c * l2.ox) / det]);
    }
    var na2 = 0;
    for (m = 0; m < out.length; m++) {
      var a3 = out[m], b3 = out[(m + 1) % out.length];
      na2 += a3[0] * b3[1] - b3[0] * a3[1];
      if (Math.hypot(b3[0] - a3[0], b3[1] - a3[1]) < 0.05) return null;
    }
    if (na2 <= 1) return null;
    return out;
  }
  /* 再計算後に同じ向きの面を選び直す。再計算前の古い面を掴まないよう、
     面積か中心が変わるまで待つ */
  function reselectFace(keepBody, keepNormal, expectCenter, oldArea, oldCenter) {
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      try {
        var rr = window.__brepTest.results()[keepBody];
        if (rr && rr.ok && rr.faces) {
          var best = null, bestD = 1e18;
          rr.faces.forEach(function (f) {
            var dot = f.normal[0] * keepNormal[0] + f.normal[1] * keepNormal[1] +
              f.normal[2] * keepNormal[2];
            if (dot < 0.99) return;
            var dist = Math.hypot(f.center[0] - expectCenter[0],
              f.center[1] - expectCenter[1], f.center[2] - expectCenter[2]);
            if (dist < bestD) { bestD = dist; best = f; }
          });
          if (best) {
            var changed = Math.abs(best.area - oldArea) > 0.5 ||
              Math.hypot(best.center[0] - oldCenter[0], best.center[1] - oldCenter[1],
                best.center[2] - oldCenter[2]) > 0.5;
            if (changed || tries > 30) {
              selFace = { bodyId: keepBody, faceIndex: best.index, center: best.center,
                normal: best.normal, point: best.point, area: best.area, type: best.type };
              faceRefreshBar(); faceDraw();
              clearInterval(iv);
              return;
            }
          }
        }
      } catch (e) {}
      if (tries > 30) clearInterval(iv);
    }, 400);
  }
  /* 選択した面をプッシュ／プルして高さを変える（＋で外へ、−で中へ） */
  function facePushPull(d) {
    if (!selFace) {
      toast("先に面を選んでください（立体の面をクリック）");
      return false;
    }
    d = parseFloat(d);
    if (!isFinite(d) || d === 0) {
      toast("プッシュ／プル量を数値で入れてください（プラスで伸ばし、マイナスで押し込む）");
      return false;
    }
    var pts3 = faceVertices();
    if (pts3.length < 3) { toast("この面はプッシュ／プルできません"); return false; }
    var c = selFace.center, n = selFace.normal;
    var ax = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    var u = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    var ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(function (v) { return v / ul; });
    var v2 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    function to2(p) {
      return [(p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1] + (p[2] - c[2]) * u[2],
              (p[0] - c[0]) * v2[0] + (p[1] - c[1]) * v2[1] + (p[2] - c[2]) * v2[2]];
    }
    var pts = pts3.map(to2);
    pts.sort(function (a, b) { return Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]); });
    if (d < 0) {
      var depth = 1;
      try {
        var r = window.__brepTest.results()[selFace.bodyId];
        var mv = r.mesh.vertices;
        for (var i = 0; i + 2 < mv.length; i += 3) {
          var behind = -((mv[i] - c[0]) * n[0] + (mv[i + 1] - c[1]) * n[1] + (mv[i + 2] - c[2]) * n[2]);
          if (behind > depth) depth = behind;
        }
      } catch (e) {}
      if (-d > depth - 0.5) {
        toast("押し込みすぎです（立体の厚みを超えます）");
        return false;
      }
    }
    /* 外へ伸ばすときは法線を外向き（Y軸=v2なので符号そのまま）、
       中へ押し込むときは法線を内向き（Y軸=-v2なので符号反転） */
    var flip = d > 0 ? 1 : -1;
    var entities = pts.map(function (p, i) {
      var q = pts[(i + 1) % pts.length];
      return { kind: "line", p1: [p[0], flip * p[1]], p2: [q[0], flip * q[1]] };
    });
    var proj = window.__brepTest.getProject();
    var body = proj.bodies.filter(function (b) { return b.id === selFace.bodyId; })[0];
    if (!body) { toast("立体が見つかりません"); return false; }
    var sketch = { plane: { origin: c.slice(),
        normal: d > 0 ? n.slice() : [-n[0], -n[1], -n[2]], xDir: u.slice() },
      entities: entities };
    body.features.push({ type: "sketchExtrude", name: "面プッシュ／プル",
      sketch: sketch,
      sketchSource: { planeValue: "FACE", offset: 0, entities: entities, constraints: [] },
      mode: "one", dist: Math.abs(d), op: d > 0 ? "fuse" : "cut",
      id: "f" + Date.now().toString(36) });
    var keepBody = selFace.bodyId, keepNormal = n.slice(), keepCenter = c.slice(),
        oldArea = selFace.area;
    var expectCenter = [c[0] + n[0] * d, c[1] + n[1] * d, c[2] + n[2] * d];
    window.__brepTest.setProject(proj);
    window.__brepTest.rebuild();
    toast("プッシュ／プルしました（" + (d > 0 ? "+" : "") + fmt(d) + " mm）");
    reselectFace(keepBody, keepNormal, expectCenter, oldArea, keepCenter);
    return true;
  }
  /* 選択した面をオフセットして大きく／小さくする（＋で大きく、−で小さく） */
  function faceOffset(d) {
    if (!selFace) {
      toast("先に面を選んでください（立体の面をクリック）");
      return false;
    }
    d = parseFloat(d);
    if (!isFinite(d) || d === 0) {
      toast("オフセット量を数値で入れてください（プラスで大きく、マイナスで小さく）");
      return false;
    }
    var pts3 = faceVertices();
    if (pts3.length < 3) { toast("この面はオフセットできません"); return false; }
    var c = selFace.center, n = selFace.normal;
    var ax = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    var u = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    var ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(function (v) { return v / ul; });
    var v2 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    function to2(p) {
      return [(p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1] + (p[2] - c[2]) * u[2],
              (p[0] - c[0]) * v2[0] + (p[1] - c[1]) * v2[1] + (p[2] - c[2]) * v2[2]];
    }
    var pts = pts3.map(to2);
    pts.sort(function (a, b) { return Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]); });
    var off = offsetPolygon2d(pts, d);
    if (!off) {
      toast(d < 0 ? "小さくしすぎです（面が無くなります）" : "この面はオフセットできません");
      return false;
    }
    /* 面の裏側（立体の中）への深さ */
    var depth = 1;
    try {
      var r = window.__brepTest.results()[selFace.bodyId];
      var mv = r.mesh.vertices;
      for (var i = 0; i + 2 < mv.length; i += 3) {
        var behind = -((mv[i] - c[0]) * n[0] + (mv[i + 1] - c[1]) * n[1] + (mv[i + 2] - c[2]) * n[2]);
        if (behind > depth) depth = behind;
      }
    } catch (e) {}
    /* スケッチ平面は法線を内向きにし、輪郭を立体の中へ押し出す。
       平面のY軸は法線×X軸＝-v になるため、Y座標は符号を反転する */
    function loopEntities(list) {
      return list.map(function (p, i) {
        var q = list[(i + 1) % list.length];
        return { kind: "line", p1: [p[0], -p[1]], p2: [q[0], -q[1]] };
      });
    }
    var entities = d > 0 ? loopEntities(off)
      : loopEntities(pts).concat(loopEntities(off.slice().reverse()));
    var p = window.__brepTest.getProject();
    var body = p.bodies.filter(function (b) { return b.id === selFace.bodyId; })[0];
    if (!body) { toast("立体が見つかりません"); return false; }
    var sketch = { plane: { origin: c.slice(),
        normal: [-n[0], -n[1], -n[2]], xDir: u.slice() }, entities: entities };
    body.features.push({ type: "sketchExtrude", name: "面オフセット",
      sketch: sketch,
      sketchSource: { planeValue: "FACE", offset: 0, entities: entities, constraints: [] },
      mode: "one", dist: depth, op: d > 0 ? "fuse" : "cut",
      id: "f" + Date.now().toString(36) });
    var keepBody = selFace.bodyId, keepNormal = n.slice(), keepCenter = c.slice(),
        oldArea = selFace.area;
    window.__brepTest.setProject(p);
    window.__brepTest.rebuild();
    toast("面をオフセットしました（" + (d > 0 ? "+" : "") + fmt(d) + " mm）");
    reselectFace(keepBody, keepNormal, keepCenter, oldArea, keepCenter);
    return true;
  }

  /* ---------- ポインタ操作 ---------- */
  function mouseAssign() {
    if (window.__okMouse) return window.__okMouse.get();
    return { left: "draw", altLeft: "orbit", shiftLeft: "pan",
             ctrlLeft: "select", right: "pan", middle: "orbit" };
  }
  function actionFor(e) {
    var m = mouseAssign();
    if (e.button === 1) return m.middle;
    if (e.button === 2) return m.right;
    if (e.altKey) return m.altLeft;
    if (e.shiftKey) return m.shiftLeft;
    if (e.ctrlKey || e.metaKey) return m.ctrlLeft;
    return m.left;
  }
  function onDown(e) {
    if (e.button !== 0) return;
    if (isTouch(e) && touchPtrs.size > 1) return;   /* 2本目以降はズーム／パン用 */
    if (actionFor(e) !== "draw") return;      /* 割り当てが描画以外の組み合わせは描かない */
    var vp = $("viewport");
    if (!vp.contains(e.target) || e.target.closest("button,input,select,label,#direct133-bar"))
      return;
    if (!tool) {
      faceClick = { x: e.clientX, y: e.clientY };
      return;
    }
    if (phase === "pull") {
      pullDrag = { y: e.clientY, h: pullH };
      e.preventDefault(); e.stopPropagation();
      return;
    }
    var p = screenToPlane(e);
    if (!p) return;
    if (tool === "rotrect") {
      rotPts.push(p); cur = p; phase = "drawing";
      e.preventDefault(); e.stopPropagation();
      if (rotPts.length === 3) {
        shape = rotRectShape(rotPts[0], rotPts[1], rotPts[2]);
        rotPts = [];
        if (!shape || shape.length < 0.01 || shape.width < 0.01) {
          shape = null; phase = "idle"; refreshBar(); draw();
          toast("小さすぎます。3点で描き直してください");
          return;
        }
        phase = "pull"; pullH = 30;
        toast("⬆ 引っ張って離すと確定します（数字+Enterでも確定）");
      } else {
        toast(rotPts.length === 1
          ? "②長さの方向と長さを決めてクリック"
          : "③幅を決めてクリック（長さ,幅 の数値入力でも確定）");
      }
      refreshBar(); draw();
      return;
    }
    start = p; cur = p; phase = "drawing"; shape = null;
    e.preventDefault(); e.stopPropagation();
    draw();
  }
  function onMove(e) {
    if (isTouch(e) && firstTouchId != null && e.pointerId !== firstTouchId) return;
    if (phase === "pull" && pullDrag) {
      pullH = snap(pullDrag.h + (pullDrag.y - e.clientY) * 0.25);
      if (pullH === 0) pullH = snapOn ? snapStep : 0.25;
      if (fields["高さ"] && document.activeElement !== fields["高さ"])
        fields["高さ"].value = fmt(pullH);
      draw();
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (phase !== "drawing") return;
    var p = screenToPlane(e);
    if (p) { cur = p; draw(); }
    e.preventDefault(); e.stopPropagation();
  }
  var faceClick = null;
  function onUp(e) {
    if (isTouch(e) && firstTouchId != null && e.pointerId !== firstTouchId) return;
    if (!tool && faceClick && e.button === 0) {
      var moved0 = Math.hypot(e.clientX - faceClick.x, e.clientY - faceClick.y);
      faceClick = null;
      if (moved0 < 5) selectFaceAt(e);
    }
    if (phase === "pull" && pullDrag) {
      var moved = Math.abs(e.clientY - pullDrag.y);
      pullDrag = null;
      e.preventDefault(); e.stopPropagation();
      if (moved > 4) confirmPull();
      return;
    }
    if (phase !== "drawing") return;
    if (tool === "rotrect") { e.preventDefault(); e.stopPropagation(); return; }
    var p = screenToPlane(e);
    if (p) cur = p;
    shape = shapeFromDrag();
    phase = "idle"; start = cur = null;
    e.preventDefault(); e.stopPropagation();
    if (!shape || (shape.kind === "rect" && (shape.w < 0.01 || shape.h < 0.01)) ||
        ((shape.kind === "circle" || shape.kind === "polygon") && shape.r < 0.01) ||
        (shape.kind === "line" &&
          Math.hypot(shape.p2[0] - shape.p1[0], shape.p2[1] - shape.p1[1]) < 0.01)) {
      shape = null; refreshBar(); draw();
      toast("小さすぎます。ドラッグして描いてください");
      return;
    }
    if (shape.kind === "line") { saveSketchOnly(); return; }
    phase = "pull"; pullH = 30;
    refreshBar(); draw();
    toast("⬆ 引っ張って離すと確定します（数字+Enterでも確定）");
  }

  /* 回転・パン（ホイールボタンなしでも使える操作）
     Alt+左ドラッグ／空き左ドラッグ=回転（Ctrlは範囲選択・コピー移動と競合するため使わない）、Shift+左ドラッグ／右ドラッグ=パン */
  var orbitDrag = null, forwarding = false;
  /* 指操作（タッチ）はマウス用転送で横取りしない。
     1本指＝回転、2本指＝ピンチズーム／パン（OrbitControls本来の動き、3Dと同じ）。
     以前は転送したマウスイベントと実タッチが競合し、回転もズームもほぼ効かなかった。 */
  var touchPtrs = new Set(), firstTouchId = null;
  function isTouch(e) { return e.pointerType === "touch"; }
  function canvasEl() { return document.querySelector("#viewport canvas:not(#direct133-canvas)"); }
  function forwardView(type, e, button, ctrl) {
    var c = canvasEl();
    if (!c) return;
    forwarding = true;
    try {
      c.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, ctrlKey: !!ctrl,
        pointerId: e.pointerId != null ? e.pointerId : 987654, pointerType: "mouse",
        clientX: e.clientX, clientY: e.clientY, button: button,
        buttons: type === "pointerup" ? 0 : (button === 2 ? 2 : button === 1 ? 4 : 1)
      }));
    } catch (err) {}
    forwarding = false;
  }
  function orbitDown(e) {
    if (forwarding || isTouch(e)) return;
    var vp = $("viewport");
    if (!vp.contains(e.target) || e.target.closest("button,input,select,label,#direct133-bar"))
      return;
    var act = actionFor(e);
    /* 既定のままの組み合わせは本体の操作に任せる */
    if (e.button === 1 && act === "orbit") return;   /* ホイール押し込み回転（併用可） */
    if (e.button === 2 && act === "pan") return;     /* 右ドラッグ=パン */
    if (e.button === 0 && act === "select") return;  /* Ctrl+ドラッグ=範囲選択 */
    if (e.button === 2 && act === "menu") return;    /* 右クリック=メニュー */
    if (act === "draw") {
      /* 左ドラッグ（空き部分）でも回転。描画ツール中は描画を優先 */
      if (e.button !== 0 || tool) return;
      act = "orbit";
    }
    if (act === "none") { e.preventDefault(); e.stopPropagation(); return; }
    if (act === "menu") {
      e.preventDefault(); e.stopPropagation();
      var c = canvasEl();
      if (c) c.dispatchEvent(new MouseEvent("contextmenu",
        { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, button: 2 }));
      return;
    }
    orbitDrag = { x: e.clientX, y: e.clientY, active: false, action: act,
      button: act === "pan" ? 2 : act === "select" ? 0 : 1,
      ctrl: act === "select", pointerId: e.pointerId, lastY: e.clientY };
    if (e.button !== 0 || e.altKey || e.shiftKey || e.ctrlKey) {
      e.preventDefault(); e.stopPropagation();
    }
  }
  function orbitMove(e) {
    if (forwarding || isTouch(e) || !orbitDrag) return;
    if (!orbitDrag.active &&
        Math.hypot(e.clientX - orbitDrag.x, e.clientY - orbitDrag.y) > 6) {
      orbitDrag.active = true;
      if (orbitDrag.action !== "zoom")
        forwardView("pointerdown",
          { clientX: orbitDrag.x, clientY: orbitDrag.y, pointerId: orbitDrag.pointerId },
          orbitDrag.button, orbitDrag.ctrl);
    }
    if (!orbitDrag.active) return;
    if (orbitDrag.action === "zoom") {
      var dy = e.clientY - orbitDrag.lastY;
      orbitDrag.lastY = e.clientY;
      if (Math.abs(dy) > 2) zoomBy(dy < 0 ? 1.08 : 0.92);
    } else {
      forwardView("pointermove", e, orbitDrag.button, orbitDrag.ctrl);
    }
    e.preventDefault(); e.stopPropagation();
  }
  function orbitUp(e) {
    if (forwarding || isTouch(e)) return;
    if (orbitDrag && orbitDrag.active && orbitDrag.action !== "zoom")
      forwardView("pointerup", e, orbitDrag.button, orbitDrag.ctrl);
    orbitDrag = null;
  }
  function zoomBy(factor) {
    var c = canvasEl(), vp = $("viewport");
    if (!c || !vp) return;
    var r = vp.getBoundingClientRect();
    c.dispatchEvent(new WheelEvent("wheel", {
      bubbles: true, cancelable: true,
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
      deltaY: factor > 1 ? -240 : 240
    }));
  }


  /* ---------- 寸法引出（2Dと同じ見た目・操作） ----------
     任意の2点（角から角）・辺の長さ・面の寸法・直径/半径・角度を、
     緑の引出線＋矢印＋寸法文字で引けます。 */
  var dimMode = null;       /* dist / edge / face / circle / angle */
  var dimPts = [], dimPlace = null, dimList = [], dimCv = null, dimBar = null;
  var dimCircleKind = "diameter";
  try { dimList = JSON.parse(localStorage.getItem("oekaki-dim133-brep") || "[]"); } catch (e) { dimList = []; }
  function dimSave() {
    try { localStorage.setItem("oekaki-dim133-brep", JSON.stringify(dimList)); } catch (e) {}
  }
  function dimBuildUI() {
    var vp = $("viewport");
    if (!vp || dimCv) return;
    dimCv = document.createElement("canvas");
    dimCv.id = "dim133-canvas";
    dimCv.style.cssText = "position:absolute;inset:0;z-index:45;pointer-events:none";
    vp.appendChild(dimCv);
    dimBar = document.createElement("div");
    dimBar.id = "dim133-bar";
    dimBar.style.cssText = "position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:49;" +
      "display:none;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:96%;" +
      "background:var(--ok-panel,rgba(16,24,48,.97));color:var(--ok-text,#e8eeff);" +
      "border:1px solid #37d67a;border-radius:12px;padding:8px 14px;font-size:13px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.45)";
    vp.appendChild(dimBar);
    setInterval(dimDraw, 400);
  }
  function dimRefreshBar() {
    if (!dimBar) return;
    dimBar.innerHTML = "";
    if (!dimMode && !dimList.length) { dimBar.style.display = "none"; return; }
    dimBar.style.display = "flex";
    var guides = {
      dist: "寸法引出（2点間）：" + (dimPts.length === 0 ? "1点目（角など）をクリック" :
        dimPts.length === 1 ? "2点目（角など）をクリック" : "引出線の置き場所をクリックして確定"),
      edge: "寸法引出（辺の長さ）：辺をクリック",
      face: "寸法引出（面の寸法）：面をクリック",
      circle: "寸法引出（" + (dimCircleKind === "diameter" ? "直径 Φ" : "半径 R") + "）：円・円柱面をクリック",
      angle: "寸法引出（角度）：" + ["1点目をクリック", "頂点をクリック", "3点目をクリック"][dimPts.length] || "",
    };
    var title = document.createElement("b");
    title.textContent = dimMode ? guides[dimMode] : "寸法引出：" + dimList.length + "件";
    dimBar.appendChild(title);
    [["dist", "2点間"], ["edge", "辺の長さ"], ["face", "面の寸法"],
     ["circle", "直径・半径"], ["angle", "角度"]].forEach(function (pair) {
      dimBar.appendChild(btn(pair[1], function () {
        dimMode = pair[0]; dimPts = []; dimPlace = null; dimRefreshBar();
      }, dimMode === pair[0]));
    });
    if (dimMode === "circle")
      dimBar.appendChild(btn(dimCircleKind === "diameter" ? "半径Rに切替" : "直径Φに切替",
        function () {
          dimCircleKind = dimCircleKind === "diameter" ? "radius" : "diameter";
          dimRefreshBar();
        }));
    if (dimList.length)
      dimBar.appendChild(btn("寸法を全部消す", function () {
        dimList = []; dimSave(); dimRefreshBar(); dimDraw();
      }));
    dimBar.appendChild(btn("やめる (Esc)", function () {
      dimMode = null; dimPts = []; dimPlace = null; dimRefreshBar(); dimDraw();
    }));
  }
  function dimStart() {
    dimBuildUI();
    if (!dimMode) dimMode = "dist";
    dimPts = []; dimPlace = null;
    dimRefreshBar(); dimDraw();
    toast("寸法引出：角から角など任意の2点をクリックしてください");
  }
  /* 頂点・辺・面の候補（画面座標つき） */
  function dimCandidates() {
    var verts = [], segs = [], faces = [], circles = [];
    try {
      var res = window.__brepTest.results();
      for (var id in res) {
        var r = res[id];
        if (!r || !r.ok) continue;
        var seen = {};
        var mv = r.mesh && r.mesh.vertices;
        if (mv) for (var i = 0; i + 2 < mv.length; i += 3) {
          var p = [mv[i], mv[i + 1], mv[i + 2]];
          var key = p.map(function (v) { return Math.round(v * 100) / 100; }).join(",");
          if (!seen[key]) { seen[key] = 1; verts.push(p); }
        }
        var lines = r.edges && r.edges.lines;
        if (lines) for (var j = 0; j + 5 < lines.length; j += 6)
          segs.push([[lines[j], lines[j + 1], lines[j + 2]],
                     [lines[j + 3], lines[j + 4], lines[j + 5]]]);
        (r.faces || []).forEach(function (f) { faces.push(f); });
        (r.edgeList || []).forEach(function (ed) {
          if (ed.type === "CIRCLE")
            circles.push({ center: ed.center, point: ed.point, r: ed.length / (2 * Math.PI) });
        });
      }
    } catch (e) {}
    return { verts: verts, segs: segs, faces: faces, circles: circles };
  }
  function dimPick(e, segFirst) {
    var vp = $("viewport"), rect = vp.getBoundingClientRect();
    var mx = e.clientX - rect.left, my = e.clientY - rect.top;
    var cand = dimCandidates(), best = null, bestD = 26;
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
    if (best) return best;
    var pp = screenToPlane(e);
    if (pp) return { p: to3(pp, 0), kind: "平面" };
    return null;
  }
  function dist3(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function dimDown(e) {
    if (!dimMode || e.button !== 0) return;
    if (isTouch(e) && touchPtrs.size > 1) return;
    if (e.altKey || e.shiftKey || e.ctrlKey) return;
    var vp = $("viewport");
    if (!vp.contains(e.target) || e.target.closest("button,input,select,label,#dim133-bar,#direct133-bar"))
      return;
    e.preventDefault(); e.stopPropagation();
    var rect = vp.getBoundingClientRect();
    var cand = dimCandidates();
    if (dimMode === "dist") {
      if (dimPts.length < 2) {
        var pk = dimPick(e);
        if (!pk) return;
        dimPts.push(pk.p);
        toast("寸法引出：" + dimPts.length + "点目（" + pk.kind + "）");
      } else {
        dimPlace = [e.clientX - rect.left, e.clientY - rect.top];
        dimList.push({ type: "dist", p1: dimPts[0], p2: dimPts[1],
          value: dist3(dimPts[0], dimPts[1]), place: dimPlace });
        dimPts = []; dimPlace = null; dimSave();
        toast("寸法 " + dimList[dimList.length - 1].value.toFixed(2) + " mm を引きました");
      }
    } else if (dimMode === "edge") {
      var pk2 = dimPick(e, true);
      if (!pk2 || !pk2.seg) { toast("辺の近くをクリックしてください"); return; }
      dimList.push({ type: "dist", p1: pk2.seg[0], p2: pk2.seg[1],
        value: dist3(pk2.seg[0], pk2.seg[1]), place: null });
      dimSave();
      toast("辺の長さ " + dimList[dimList.length - 1].value.toFixed(2) + " mm");
    } else if (dimMode === "circle") {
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
      dimList.push({ type: "circle", center: bc.center, point: bc.point, r: bc.r,
        kind: dimCircleKind, value: dimCircleKind === "diameter" ? bc.r * 2 : bc.r });
      dimSave();
      toast((dimCircleKind === "diameter" ? "Φ" : "R") +
        dimList[dimList.length - 1].value.toFixed(2) + " mm");
    } else if (dimMode === "face") {
      var mx2 = e.clientX - rect.left, my2 = e.clientY - rect.top, bf = null, bfd = 1e9;
      cand.faces.forEach(function (f) {
        var s = project(f.center);
        if (!s) return;
        var d = Math.hypot(s[0] - mx2, s[1] - my2);
        if (d < bfd) { bfd = d; bf = f; }
      });
      if (!bf) { toast("面をクリックしてください"); return; }
      if (bf.type === "CYLINDRE" || bf.type === "CONE" || bf.type === "SPHERE") {
        var bc2 = null, bd2 = 1e9;
        cand.circles.forEach(function (c) {
          var d = dist3(c.center, bf.center);
          if (d < bd2) { bd2 = d; bc2 = c; }
        });
        if (bc2) {
          dimList.push({ type: "circle", center: bc2.center, point: bc2.point,
            r: bc2.r, kind: "diameter", value: bc2.r * 2 });
          dimSave(); toast("面の寸法 Φ" + (bc2.r * 2).toFixed(2) + " mm");
        }
      } else {
        /* 平面の面：面上の頂点の広がりから2方向の寸法 */
        var n = bf.normal;
        var ax = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
        var u = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2],
                 n[0] * ax[1] - n[1] * ax[0]];
        var ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(function (v) { return v / ul; });
        var v2 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2],
                  n[0] * u[1] - n[1] * u[0]];
        var onFace = cand.verts.filter(function (p) {
          return Math.abs((p[0] - bf.point[0]) * n[0] + (p[1] - bf.point[1]) * n[1] +
            (p[2] - bf.point[2]) * n[2]) < 0.01;
        });
        if (onFace.length < 2) { toast("面の寸法を測れませんでした"); return; }
        function ext(dir) {
          var vals = onFace.map(function (p) {
            return (p[0] - bf.center[0]) * dir[0] + (p[1] - bf.center[1]) * dir[1] +
              (p[2] - bf.center[2]) * dir[2];
          });
          return [Math.min.apply(null, vals), Math.max.apply(null, vals)];
        }
        var eu = ext(u), ev = ext(v2);
        var w = eu[1] - eu[0], h = ev[1] - ev[0];
        function pt(du, dv) {
          return [0, 1, 2].map(function (i) {
            return bf.center[i] + u[i] * du + v2[i] * dv;
          });
        }
        var big = Math.max(w, h), small = Math.min(w, h);
        dimList.push({ type: "dist", p1: pt(eu[0], ev[0]), p2: pt(eu[1], ev[0]),
          value: w, place: null, label: big.toFixed(2) + " × " + small.toFixed(2) + " mm" });
        dimSave();
        toast("面の寸法 " + big.toFixed(2) + " × " + small.toFixed(2) + " mm");
      }
    } else if (dimMode === "angle") {
      var pk3 = dimPick(e);
      if (!pk3) return;
      dimPts.push(pk3.p);
      if (dimPts.length === 3) {
        var a = dimPts[0], o = dimPts[1], b = dimPts[2];
        var va = [a[0] - o[0], a[1] - o[1], a[2] - o[2]];
        var vb = [b[0] - o[0], b[1] - o[1], b[2] - o[2]];
        var cos = (va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]) /
          ((Math.hypot(va[0], va[1], va[2]) || 1) * (Math.hypot(vb[0], vb[1], vb[2]) || 1));
        var deg = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
        dimList.push({ type: "angle", p1: a, o: o, p2: b, value: deg });
        dimPts = []; dimSave();
        toast("角度 " + deg.toFixed(2) + "°");
      }
    }
    dimRefreshBar(); dimDraw();
  }
  function dimArrow(ctx, x, y, ang) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 11 * Math.cos(ang - 0.32), y - 11 * Math.sin(ang - 0.32));
    ctx.lineTo(x - 11 * Math.cos(ang + 0.32), y - 11 * Math.sin(ang + 0.32));
    ctx.closePath(); ctx.fill();
  }
  function dimDraw() {
    if (!dimCv) return;
    var vp = $("viewport"), rect = vp.getBoundingClientRect();
    if (dimCv.width !== Math.round(rect.width) || dimCv.height !== Math.round(rect.height)) {
      dimCv.width = Math.round(rect.width); dimCv.height = Math.round(rect.height);
    }
    var ctx = dimCv.getContext("2d");
    ctx.clearRect(0, 0, dimCv.width, dimCv.height);
    ctx.strokeStyle = "#37d67a"; ctx.fillStyle = "#37d67a"; ctx.lineWidth = 1.6;
    ctx.font = "600 15px sans-serif";
    dimList.forEach(function (d) {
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
        dimArrow(ctx, a2[0], a2[1], Math.atan2(a2[1] - b2[1], a2[0] - b2[0]));
        dimArrow(ctx, b2[0], b2[1], Math.atan2(b2[1] - a2[1], b2[0] - a2[0]));
        var text = d.label || (d.value.toFixed(2) + " mm");
        ctx.fillText(text, (a2[0] + b2[0]) / 2 - ctx.measureText(text).width / 2,
          (a2[1] + b2[1]) / 2 - 6);
      } else if (d.type === "circle") {
        var c = project(d.center), p = project(d.point);
        if (!c || !p) return;
        var ex = p[0] + (p[0] - c[0]) * 0.45, ey = p[1] + (p[1] - c[1]) * 0.45;
        ctx.beginPath();
        if (d.kind === "diameter") {
          ctx.moveTo(c[0] - (p[0] - c[0]), c[1] - (p[1] - c[1]));
          ctx.lineTo(p[0], p[1]);
        } else { ctx.moveTo(c[0], c[1]); ctx.lineTo(p[0], p[1]); }
        ctx.lineTo(ex, ey); ctx.lineTo(ex + 34, ey);
        ctx.stroke();
        dimArrow(ctx, p[0], p[1], Math.atan2(p[1] - c[1], p[0] - c[0]));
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
    /* 選択中の点 */
    ctx.fillStyle = "#ffe9a8";
    dimPts.forEach(function (p) {
      var s = project(p);
      if (s) { ctx.beginPath(); ctx.arc(s[0], s[1], 5, 0, 7); ctx.fill(); }
    });
  }
  function dimInjectButton() {
    if (document.getElementById("dim133-btn")) return;
    var items = document.querySelectorAll(".ok-item");
    for (var i = 0; i < items.length; i++) {
      var lb = items[i].querySelector(".ok-lb");
      if (lb && lb.textContent.trim() === "寸法線") {
        var b = items[i].cloneNode(true);
        b.id = "dim133-btn";
        b.removeAttribute("data-ok-unified");
        b.querySelector(".ok-lb").textContent = "寸法引出";
        b.title = "角から角など任意の2点・辺・面・直径/半径・角度の寸法引出";
        b.addEventListener("click", function (e) {
          e.preventDefault(); e.stopPropagation(); dimStart();
        }, true);
        items[i].parentNode.insertBefore(b, items[i].nextSibling);
        return;
      }
    }
  }


  /* ---------- 使い方チェックリスト補完（円錐・不要アイテム削除・全て再表示） ---------- */
  function addCone() {
    var p = window.__brepTest.getProject();
    var id = "b" + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    p.bodies.push({ id: id, name: "円錐", color: "#5b8def", alpha: 1, visible: true,
      group: "", layer: "layer-default",
      features: [{ type: "primitive", kind: "cone", r1: 30, r2: 0, h: 50,
        id: "f" + Date.now().toString(36), name: "円錐", suppressed: false }] });
    window.__brepTest.setProject(p);
    window.__brepTest.rebuild();
    toast("円錐を追加しました（底面半径30mm・高さ50mm。履歴から寸法を変更できます）");
  }
  function purgeUnused() {
    var p = window.__brepTest.getProject();
    var before = JSON.stringify(p).length;
    var hidden = p.bodies.filter(function (b) { return b.visible === false; }).length;
    p.bodies = p.bodies.filter(function (b) { return b.visible !== false; });
    var usedSketch = {};
    p.bodies.forEach(function (b) {
      (b.features || []).forEach(function (f) {
        if (f.sketchSource && f.sketchSource.id) usedSketch[f.sketchSource.id] = 1;
        if (f.sketchId) usedSketch[f.sketchId] = 1;
      });
    });
    var skBefore = (p.sketches || []).length;
    if (p.sketches) p.sketches = p.sketches.filter(function (sk) { return usedSketch[sk.id]; });
    var skRemoved = skBefore - (p.sketches || []).length;
    window.__brepTest.setProject(p);
    window.__brepTest.rebuild();
    var after = JSON.stringify(window.__brepTest.getProject()).length;
    toast(hidden + skRemoved
      ? "不要アイテムを削除しました（非表示ボディ " + hidden + "・未使用スケッチ " +
        skRemoved + "、容量 " + before + "→" + after + " 文字）"
      : "消せる不要アイテムはありませんでした");
  }
  function showAllBodies() {
    var p = window.__brepTest.getProject();
    var n = 0;
    p.bodies.forEach(function (b) { if (b.visible === false) { b.visible = true; n++; } });
    window.__brepTest.setProject(p);
    window.__brepTest.rebuild();
    toast(n ? "非表示だった " + n + " 個を再表示しました" : "非表示のボディはありません");
  }
  function injectChecklistButtons() {
    function cloneItem(nearLabel, id, label, title, fn) {
      if (document.getElementById(id)) return true;
      var items = document.querySelectorAll(".ok-ribbon .ok-item");
      for (var i = 0; i < items.length; i++) {
        var lb = items[i].querySelector(".ok-lb");
        if (lb && lb.textContent.trim() === nearLabel) {
          var b = items[i].cloneNode(true);
          b.id = id;
          b.removeAttribute("data-ok-unified");
          b.querySelector(".ok-lb").textContent = label;
          b.title = title;
          b.addEventListener("click", function (e) {
            e.preventDefault(); e.stopPropagation(); fn();
          }, true);
          items[i].parentNode.insertBefore(b, items[i].nextSibling);
          return true;
        }
      }
      return false;
    }
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var a = cloneItem("円錐台", "cone133-btn", "円錐",
        "底面半径30mm・高さ50mmの円錐を追加（履歴から寸法変更可）", addCone);
      var b = cloneItem("使い方", "purge133-btn", "不要アイテム削除",
        "非表示ボディと未使用スケッチを消して容量を軽くする", purgeUnused);
      var c = cloneItem("表示/非表示", "showall133-btn", "全て再表示",
        "非表示のボディを全部再表示する", showAllBodies);
      var d2 = cloneItem("シェル", "faceoffset133-btn", "オフセット",
        "選んだ面を大きく／小さくする（先に面をクリックして選ぶ）", function () {
          if (!selFace) { toast("先に面を選んでください（立体の面をクリック）"); return; }
          var v = window.prompt("面のオフセット量 (mm)。プラスで大きく、マイナスで小さく", "5");
          if (v != null) faceOffset(parseFloat(v));
        });
      var e2 = cloneItem("STL", "htmlexport133-btn", "HTML（3Dビューワー）",
        "回転・拡大縮小・移動できる単体HTMLで書き出す（完全オフライン）", function () {
          if (!window.__okHtmlExport) return;
          var proj = window.__brepTest.getProject();
          var results = window.__brepTest.results();
          var bodies = [];
          (proj.bodies || []).forEach(function (body) {
            if (body.visible === false) return;
            var r = results[body.id];
            if (!r || !r.ok || !r.mesh) return;
            var mv = r.mesh.vertices, idx = r.mesh.indices, out = [];
            for (var i = 0; i < idx.length; i++) {
              var vi = idx[i] * 3;
              out.push(Math.round(mv[vi] * 100) / 100,
                Math.round(mv[vi + 1] * 100) / 100,
                Math.round(mv[vi + 2] * 100) / 100);
            }
            if (out.length) bodies.push({ name: body.name || "ボディ",
              color: body.color || "#5b8def", positions: out });
          });
          if (!bodies.length) { toast("書き出す立体がありません"); return; }
          window.__okHtmlExport.download3d("造形職人 3Dビューワー", bodies, "zokei-brep-viewer.html");
          toast("HTML（3Dビューワー）を書き出しました");
        });
      var f2 = cloneItem("STL", "animexport133-btn", "アニメーションHTML",
        "部品の動き（再生・繰り返し付き）を単体HTMLで書き出す", function () {
          if (window.__okAnimator) window.__okAnimator.toggle();
        });
      if ((a && b && c && d2 && e2 && f2) || tries > 30) clearInterval(iv);
    }, 600);
  }


  /* ---------- ロフト拡張（ガイド/中心線・ねじれ・閉じたロフト・連続性・演算） ---------- */
  function profilePoints(sk) {
    var pts = [];
    (sk.entities || []).forEach(function (e) {
      if (e.kind === "circle") {
        for (var i = 0; i < 48; i++) {
          var a = i / 48 * Math.PI * 2;
          pts.push([e.center[0] + e.r * Math.cos(a), e.center[1] + e.r * Math.sin(a)]);
        }
      } else if (e.kind === "line") {
        pts.push(e.p1.slice());
      } else if (e.kind === "rect") {
        pts.push([e.x, e.y], [e.x + e.w, e.y], [e.x + e.w, e.y + e.h], [e.x, e.y + e.h]);
      } else if (e.kind === "polygon") {
        for (var j = 0; j < e.n; j++) {
          var a2 = Math.PI / 2 + j * 2 * Math.PI / e.n;
          pts.push([e.center[0] + e.r * Math.cos(a2), e.center[1] + e.r * Math.sin(a2)]);
        }
      }
    });
    return pts;
  }
  function resample(pts, n) {
    if (pts.length < 2) return pts;
    var segs = [], total = 0, i;
    for (i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      var d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push(d); total += d;
    }
    var out = [], target = 0, acc = 0, si = 0;
    for (i = 0; i < n; i++) {
      target = total * i / n;
      while (si < segs.length - 1 && acc + segs[si] < target) { acc += segs[si]; si++; }
      var a2 = pts[si], b2 = pts[(si + 1) % pts.length];
      var f = segs[si] ? (target - acc) / segs[si] : 0;
      out.push([a2[0] + (b2[0] - a2[0]) * f, a2[1] + (b2[1] - a2[1]) * f]);
    }
    return out;
  }
  function sketchPlanePoint(sk, p) {
    var pl = sk.plane;
    var u = pl.xDir;
    var v = [pl.normal[1] * u[2] - pl.normal[2] * u[1],
             pl.normal[2] * u[0] - pl.normal[0] * u[2],
             pl.normal[0] * u[1] - pl.normal[1] * u[0]];
    return [pl.origin[0] + u[0] * p[0] + v[0] * p[1],
            pl.origin[1] + u[1] * p[0] + v[1] * p[1],
            pl.origin[2] + u[2] * p[0] + v[2] * p[1]];
  }
  function guidePoints(sk) {
    var pts = [];
    (sk.entities || []).forEach(function (e) {
      if (e.kind === "line") { if (!pts.length) pts.push(e.p1); pts.push(e.p2); }
      else if (e.kind === "circle") pts.push(e.center);
    });
    return pts.map(function (p) { return sketchPlanePoint(sk, p); });
  }
  function buildLoftSections(profiles, opts) {
    var N = 48, steps = Math.max(2, Math.min(24, opts.steps || 10));
    var sampled = profiles.map(function (sk) {
      var pts = resample(profilePoints(sk), N);
      var cx = 0, cy = 0;
      pts.forEach(function (p) { cx += p[0]; cy += p[1]; });
      cx /= pts.length; cy /= pts.length;
      var best = 0, bestA = 1e9;
      pts.forEach(function (p, i) {
        var a = Math.abs(Math.atan2(p[1] - cy, p[0] - cx));
        if (a < bestA) { bestA = a; best = i; }
      });
      return pts.slice(best).concat(pts.slice(0, best));
    });
    var centers = profiles.map(function (sk) {
      var pts = profilePoints(sk);
      var cx = 0, cy = 0;
      pts.forEach(function (p) { cx += p[0]; cy += p[1]; });
      return sketchPlanePoint(sk, [cx / pts.length, cy / pts.length]);
    });
    var guide = opts.guideSketch ? guidePoints(opts.guideSketch) : null;
    var sections = [];
    var totalSegs = profiles.length - 1 + (opts.closed ? 1 : 0);
    for (var s = 0; s <= totalSegs * steps; s++) {
      var gt = s / (totalSegs * steps);
      var seg = Math.min(totalSegs - 1, Math.floor(gt * totalSegs));
      var lt = gt * totalSegs - seg;
      var i0 = seg % profiles.length, i1 = (seg + 1) % profiles.length;
      var sk0 = profiles[i0], sk1 = profiles[i1];
      var twist = (opts.twist || 0) * gt * Math.PI / 180;
      var bulge = 1 + Math.sin(Math.PI * lt) * (opts.weight || 0) / 100;
      var dirScale = 1 + Math.sin(Math.PI * lt) * Math.tan((opts.angle || 0) * Math.PI / 180) * 0.2;
      var pts3 = [];
      for (var i = 0; i < N; i++) {
        var p0 = sketchPlanePoint(sk0, sampled[i0][i]);
        var p1 = sketchPlanePoint(sk1, sampled[i1][i]);
        var c0 = centers[i0], c1 = centers[i1];
        var c = [0, 1, 2].map(function (k) { return c0[k] + (c1[k] - c0[k]) * lt; });
        if (guide && guide.length > 1) {
          var gp = guide[Math.min(guide.length - 1, Math.round(gt * (guide.length - 1)))];
          if (opts.mode === "center") c = gp.slice();
          else c = [c[0] + (gp[0] - c[0]) * 0.5, c[1] + (gp[1] - c[1]) * 0.5,
                    c[2] + (gp[2] - c[2]) * 0.5];
        }
        var q = [0, 1, 2].map(function (k) { return p0[k] + (p1[k] - p0[k]) * lt; });
        var rel = [q[0] - c[0], q[1] - c[1], q[2] - c[2]];
        var axis = [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]];
        var al = Math.hypot(axis[0], axis[1], axis[2]) || 1;
        axis = axis.map(function (v) { return v / al; });
        var cos = Math.cos(twist), sin = Math.sin(twist);
        var cross = [axis[1] * rel[2] - axis[2] * rel[1],
                     axis[2] * rel[0] - axis[0] * rel[2],
                     axis[0] * rel[1] - axis[1] * rel[0]];
        var dot = axis[0] * rel[0] + axis[1] * rel[1] + axis[2] * rel[2];
        var rot = [0, 1, 2].map(function (k) {
          return rel[k] * cos + cross[k] * sin + axis[k] * dot * (1 - cos);
        });
        pts3.push([c[0] + rot[0] * bulge * dirScale,
                   c[1] + rot[1] * bulge * dirScale,
                   c[2] + rot[2] * bulge * dirScale]);
      }
      sections.push(pts3);
    }
    return sections;
  }
  function sectionsToSketches(sections) {
    return sections.map(function (pts) {
      /* 断面平面は最初の3点から決め、座標をその平面へ投影する */
      var o = pts[0];
      var u = [pts[12][0] - o[0], pts[12][1] - o[1], pts[12][2] - o[2]];
      var ul = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(function (v) { return v / ul; });
      var w = [pts[24][0] - o[0], pts[24][1] - o[1], pts[24][2] - o[2]];
      var n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      var nl = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(function (v) { return v / nl; });
      var v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      var local = pts.map(function (p) {
        var d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
        return [d[0] * u[0] + d[1] * u[1] + d[2] * u[2],
                d[0] * v[0] + d[1] * v[1] + d[2] * v[2]];
      });
      return { plane: { origin: o.slice(), normal: n, xDir: u },
        entities: local.map(function (p, i) {
          return { kind: "line", p1: p, p2: local[(i + 1) % local.length] };
        }) };
    });
  }
  var loftPanel = null;
  function openLoftPanel() {
    var p = window.__brepTest.getProject();
    var sketches = p.sketches || [];
    if (sketches.length < 2) {
      toast("ロフトにはスケッチが2つ以上必要です（平面とオフセットを変えて作成してください）");
      return;
    }
    if (loftPanel) loftPanel.remove();
    loftPanel = document.createElement("div");
    loftPanel.id = "loft133-panel";
    loftPanel.style.cssText = "position:absolute;top:70px;left:50%;transform:translateX(-50%);z-index:60;" +
      "width:min(520px,94vw);max-height:82vh;overflow:auto;background:var(--ok-panel,rgba(16,24,48,.98));" +
      "color:var(--ok-text,#e8eeff);border:1px solid var(--ok-accent,#4da3ff);border-radius:14px;" +
      "padding:16px 18px;font-size:13px;box-shadow:0 10px 36px rgba(0,0,0,.5)";
    var order = [];
    var html = "<div style='font-size:16px;font-weight:700'>ロフト</div>" +
      "<p style='color:var(--ok-muted,#9db4e8)'>断面スケッチを順番にチェックしてください（2つ以上）。" +
      "閉じたスケッチと平面の断面が使えます。断面は閉じた輪郭のスケッチを使ってください。</p>";
    sketches.forEach(function (sk, i) {
      html += "<label style='display:block;margin:4px 0'><input type='checkbox' data-loft-sk='" + i + "'> " +
        sk.name + "</label>";
    });
    html += "<div style='margin-top:10px'>ガイドの種類 " +
      "<select id='loft133-mode'><option value='none'>なし</option>" +
      "<option value='center'>中心線あり</option><option value='rail'>レール曲線あり</option></select> " +
      "ガイド線スケッチ <select id='loft133-guide'><option value=''>（なし）</option>" +
      sketches.map(function (sk, i) { return "<option value='" + i + "'>" + sk.name + "</option>"; }).join("") +
      "</select></div>" +
      "<div style='margin-top:8px;display:flex;gap:12px;flex-wrap:wrap'>" +
      "<label>ねじり角度 <input id='loft133-twist' type='number' value='0' style='width:70px'> °</label>" +
      "<label>連続性 方向角度 <input id='loft133-angle' type='number' value='0' style='width:60px'> °</label>" +
      "<label>重み <input id='loft133-weight' type='number' value='0' style='width:60px'> %</label>" +
      "<label><input id='loft133-closed' type='checkbox'> 閉じたロフト</label></div>" +
      "<div style='margin-top:8px'>操作 <select id='loft133-op'>" +
      "<option value='new'>新規</option><option value='fuse'>和（合体）</option>" +
      "<option value='cut'>差（切り取り）</option><option value='intersection'>積（共通部分）</option></select> " +
      "追加先 <select id='loft133-target'><option value=''>新規ボディ</option>" +
      (p.bodies || []).map(function (b) {
        return "<option value='" + b.id + "'>" + b.name + "</option>";
      }).join("") + "</select></div>" +
      "<div id='loft133-preview' style='margin-top:8px;color:var(--ok-muted,#9db4e8)'></div>" +
      "<div style='margin-top:12px;display:flex;gap:8px;justify-content:flex-end'>" +
      "<button id='loft133-cancel'>キャンセル</button>" +
      "<button id='loft133-run' style='background:var(--ok-accent,#1d4e89);color:#fff'>実行</button></div>";
    loftPanel.innerHTML = html;
    $("viewport").appendChild(loftPanel);
    loftPanel.querySelectorAll("input,select,button").forEach(function (el) {
      el.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    });
    loftPanel.querySelectorAll("[data-loft-sk]").forEach(function (c) {
      c.addEventListener("change", function () {
        var i = Number(c.dataset.loftSk);
        if (c.checked) order.push(i);
        else order = order.filter(function (x) { return x !== i; });
        updatePreview();
      });
    });
    function opts() {
      var g = loftPanel.querySelector("#loft133-guide").value;
      return {
        mode: loftPanel.querySelector("#loft133-mode").value,
        guideSketch: g === "" ? null : sketches[Number(g)].sketch,
        twist: parseFloat(loftPanel.querySelector("#loft133-twist").value) || 0,
        angle: parseFloat(loftPanel.querySelector("#loft133-angle").value) || 0,
        weight: parseFloat(loftPanel.querySelector("#loft133-weight").value) || 0,
        closed: loftPanel.querySelector("#loft133-closed").checked,
        steps: 8
      };
    }
    function updatePreview() {
      var el = loftPanel.querySelector("#loft133-preview");
      if (order.length < 2) { el.textContent = "断面を2つ以上選ぶとプレビューが出ます"; return; }
      var sections = buildLoftSections(order.map(function (i) { return sketches[i].sketch; }), opts());
      el.textContent = opts().closed
        ? "プレビュー: 断面 " + order.length + " 個を環状につなぐ閉じたロフトです"
        : "プレビュー: 断面 " + order.length + " 個を " + sections.length +
          " 段でつなぎます（ねじり " + opts().twist + "°）";
      drawLoftPreview(sections);
    }
    loftPanel.querySelectorAll("select,input").forEach(function (el) {
      el.addEventListener("change", updatePreview);
    });
    loftPanel.querySelector("#loft133-cancel").addEventListener("click", function () {
      loftPanel.remove(); loftPanel = null; drawLoftPreview(null);
    });
    loftPanel.querySelector("#loft133-run").addEventListener("click", function () {
      if (order.length < 2) { toast("断面スケッチを2つ以上選んでください"); return; }
      var o = opts();
      var profiles = order.map(function (i) { return sketches[i].sketch; });
      var plain = !o.twist && !o.angle && !o.weight && !o.closed &&
                  o.mode === "none" && !o.guideSketch;
      var op = loftPanel.querySelector("#loft133-op").value;
      var target = loftPanel.querySelector("#loft133-target").value;
      var proj = window.__brepTest.getProject();
      var feats;
      if (o.closed) {
        /* 閉じたロフトは断面どうしの区間ロフトを環状につないで合体する */
        feats = profiles.map(function (sk, i) {
          return { type: "loft",
            sketches: [sk, profiles[(i + 1) % profiles.length]],
            op: i === 0 ? op : "fuse",
            id: "f" + Date.now().toString(36) + i, name: "閉じたロフト",
            suppressed: false };
        });
      } else {
        var loftSketches = plain ? profiles
          : sectionsToSketches(buildLoftSections(profiles, o));
        feats = [{ type: "loft", sketches: loftSketches, op: op,
          id: "f" + Date.now().toString(36), name: "ロフト", suppressed: false }];
      }
      if (target) {
        var body = proj.bodies.filter(function (b) { return b.id === target; })[0];
        if (body) feats.forEach(function (f) { body.features.push(f); });
      } else {
        proj.bodies.push({ id: "b" + Date.now().toString(36), name: "ロフト",
          color: "#5b8def", alpha: 1, visible: true, group: "", layer: "layer-default",
          features: feats });
      }
      window.__brepTest.setProject(proj);
      window.__brepTest.rebuild();
      toast("ロフトを実行しました（断面 " + order.length + " 個・ねじり " + o.twist + "°）");
      loftPanel.remove(); loftPanel = null; drawLoftPreview(null);
    });
    updatePreview();
  }
  var loftCv = null;
  function drawLoftPreview(sections) {
    var vp = $("viewport");
    if (!loftCv) {
      loftCv = document.createElement("canvas");
      loftCv.id = "loft133-canvas";
      loftCv.style.cssText = "position:absolute;inset:0;z-index:43;pointer-events:none";
      vp.appendChild(loftCv);
    }
    var rect = vp.getBoundingClientRect();
    loftCv.width = Math.round(rect.width); loftCv.height = Math.round(rect.height);
    var ctx = loftCv.getContext("2d");
    ctx.clearRect(0, 0, loftCv.width, loftCv.height);
    if (!sections) return;
    ctx.strokeStyle = "rgba(255,201,77,.85)"; ctx.lineWidth = 1.6;
    sections.forEach(function (pts, si) {
      if (si % 2) return;
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var s = project(p);
        if (!s) return;
        if (i === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]);
      });
      ctx.closePath(); ctx.stroke();
    });
  }

  /* ---------- ボタン差し替え（スケッチ枠を開かない） ---------- */
  var TOOLMAP = [
    [/長方形$/, "rect"], [/円$/, "circle"],
    [/多角形$/, "polygon"], [/線$/, "line"]
  ];
  function intercept(e) {
    var b = e.target.closest("button");
    if (!b || b.closest("#direct133-bar")) return;
    var t = b.textContent.trim();
    if (t === "ロフト") {
      e.preventDefault(); e.stopImmediatePropagation();
      openLoftPanel();
      return;
    }
    if (/回転長方形$/.test(t)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (selFace) setToolOnFace("rotrect"); else { faceBasis = null; setTool("rotrect"); }
      return;
    }
    for (var i = 0; i < TOOLMAP.length; i++) {
      if (TOOLMAP[i][0].test(t) && t.length <= 6 && !/寸法|中心|補助|曲線/.test(t)) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (selFace) setToolOnFace(TOOLMAP[i][1]); else { faceBasis = null; setTool(TOOLMAP[i][1]); }
        return;
      }
    }
    if (/描く（面を選ぶ）|面を選んでスケッチ|面スケッチ|スケッチを開始/.test(t)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (selFace) setToolOnFace("rect");
      else { toast("先に立体の面をクリックして選択してください"); setTool("rect"); }
    }
  }
  function hintText() {
    var m = mouseAssign();
    var names = { left: "左ドラッグ", altLeft: "Alt+ドラッグ", shiftLeft: "Shift+ドラッグ",
      ctrlLeft: "Ctrl+ドラッグ", right: "右ドラッグ", middle: "ホイール押し込みドラッグ" };
    function combos(act) {
      var r = [];
      for (var k in names) if (m[k] === act) r.push(names[k]);
      return r.join("・") || "（未割り当て）";
    }
    var keys = window.__okKeys ? window.__okKeys.get() : {};
    return "回転: " + combos("orbit") + "・空きドラッグ ／ パン: " + combos("pan") +
      " ／ ズーム: ホイール回転・＋−キー" +
      (m.left === "zoom" || m.altLeft === "zoom" || m.shiftLeft === "zoom" ||
       m.ctrlLeft === "zoom" || m.right === "zoom" || m.middle === "zoom"
        ? "・" + combos("zoom") : "") +
      " ／ 範囲選択: " + combos("select") + " ／ Shift+クリック=複数選択 ／ 右クリック=メニュー" +
      " ／ 長方形" + (keys.rect || "R") + "・円" + (keys.circle || "C") + "・線" + (keys.line || "L") +
      "・多角形" + (keys.polygon || "N") + "・プッシュ/プル" + (keys.pushpull || "P") +
      "・移動" + (keys.move || "M") + "（割り当ては設定タブ）";
  }
  function hintNote() {
    var h = $("op-hint"), t = hintText();
    if (h && h.textContent !== t) h.textContent = t;
  }
  function startPanel(force) {
    if (document.getElementById("flow-start-panel")) return;
    if (!force) {
      try { if (localStorage.getItem("oekaki-start-guide-v1") === "hide") return; } catch (e) {}
    }
    var d = document.createElement("div");
    d.id = "flow-start-panel";
    d.style.cssText = "position:fixed;left:14px;bottom:52px;z-index:9000;width:300px;" +
      "background:rgba(16,24,48,.96);color:#e8eeff;border:1px solid #46579f;border-radius:14px;" +
      "padding:16px 18px;font-size:14px;line-height:1.8;box-shadow:0 8px 28px rgba(0,0,0,.5)";
    d.innerHTML = "<b>はじめ方（3D画面に直接描けます）</b>" +
      "<div>1. 長方形（R）を選び、開始点から終了点へドラッグ</div>" +
      "<div>2. 引っ張って離すと立体に。面をクリックすると面だけ選べます</div>" +
      "<div>3. 面のバーでオフセット・プッシュ／プル、寸法は数値入力</div>" +
      "<div style='margin-top:10px;font-size:12px;color:#aebadd'>" +
      "自動保存はブラウザ内に残り、「自動保存履歴」から戻せます。" +
      "「保存」はファイルとして書き出すもので、別の端末へ渡すときに使います。</div>" +
      "<button type='button' id='flow-start-close' style='margin-top:8px;padding:4px 14px;" +
      "border-radius:999px;border:1px solid #46579f;background:transparent;color:#cbd5e1;cursor:pointer'>閉じる</button>";
    document.body.appendChild(d);
    d.querySelector("#flow-start-close").addEventListener("click", function () { d.remove(); });
    var guideLabel = document.createElement("label");
    guideLabel.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:8px;" +
      "font-size:12.5px;color:#cbd5e1;cursor:pointer";
    var guideChk = document.createElement("input");
    guideChk.type = "checkbox"; guideChk.id = "flow-start-hide";
    guideChk.addEventListener("change", function () {
      try { localStorage.setItem("oekaki-start-guide-v1", guideChk.checked ? "hide" : "show"); } catch (e) {}
    });
    guideLabel.appendChild(guideChk);
    guideLabel.appendChild(document.createTextNode("次回から表示しない"));
    d.appendChild(guideLabel);
  }
  window.__showStartGuide = function () { startPanel(true); };
  function init() {
    buildUI();
    startPanel();
    document.addEventListener("click", intercept, true);
    document.addEventListener("pointerdown", function (e) {
      if (isTouch(e)) { if (!touchPtrs.size) firstTouchId = e.pointerId; touchPtrs.add(e.pointerId); }
      dimDown(e); onDown(e); orbitDown(e);
    }, true);
    document.addEventListener("pointermove", function (e) { onMove(e); orbitMove(e); }, true);
    document.addEventListener("pointerup", function (e) {
      onUp(e); orbitUp(e);
      if (isTouch(e)) { touchPtrs.delete(e.pointerId); if (!touchPtrs.size) firstTouchId = null; }
    }, true);
    document.addEventListener("pointercancel", function (e) {
      if (isTouch(e)) { touchPtrs.delete(e.pointerId); if (!touchPtrs.size) firstTouchId = null; }
    }, true);
    window.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase();
      if (e.key === "Escape" && dimMode) { dimMode = null; dimPts = []; dimRefreshBar(); dimDraw(); return; }
      if (e.key === "Escape" && tool) { cancelAll(); return; }
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var k = e.key.toLowerCase();
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (k === "+" || k === "=") { zoomBy(1.2); return; }
        if (k === "-") { zoomBy(0.8); return; }
      }
      var act = window.__okKeys ? window.__okKeys.actionOf(e) : null;
      if (!act && window.__okKeys) {
        /* 初期値のキーなのに割り当てが外れている場合は、本体の旧キー処理も止める */
        var combo = window.__okKeys.comboOf(e);
        var defaults = ["Space", "L", "R", "C", "N", "P", "M", "Q", "E", "T", "B", "0"];
        if (defaults.indexOf(combo) >= 0) { e.preventDefault(); e.stopPropagation(); }
        return;
      }
      if (!act) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        act = { r: "rect", c: "circle", l: "line" }[k] || null;
        if (!act) return;
      }
      function clickLabel(re) {
        var bs = document.querySelectorAll("button");
        for (var i = 0; i < bs.length; i++)
          if (re.test(bs[i].textContent.trim()) && bs[i].offsetParent !== null) {
            bs[i].click(); return true;
          }
        return false;
      }
      if (act === "rect" || act === "circle" || act === "line" || act === "polygon")
        setTool(act);
      else if (act === "select") { cancelAll(); clickLabel(/^🖱?選択$|^選択$/); }
      else if (act === "pushpull") clickLabel(/プッシュ\/プル/);
      else if (act === "move") clickLabel(/移動・回転|^✥?移動$/);
      else if (act === "rotate") clickLabel(/移動・回転|^⟳?回転$/);
      else if (act === "measure") clickLabel(/メジャー/);
      else if (act === "paint") clickLabel(/マテリアル/);
      else if (act === "fit") clickLabel(/全体表示/);
      /* 削除・元に戻す・やり直しは本体のキー処理に任せる */
    }, true);
    setInterval(hintNote, 1500);
    (function injectRotRect() {
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        var vp = $("viewport");
        if (vp && !document.getElementById("rotrect133-btn")) {
          var bs = vp.querySelectorAll("button");
          for (var i = 0; i < bs.length; i++) {
            if (bs[i].textContent.trim().replace(/^[^\p{L}\p{N}]+/u, "").trim() === "長方形") {
              var nb = bs[i].cloneNode(true);
              nb.id = "rotrect133-btn";
              nb.removeAttribute("data-ok-unified");
              nb.innerHTML = "回転長方形";
              nb.title = "開始点→長さの方向と長さ→幅 の3点で描く長方形";
              bs[i].parentNode.insertBefore(nb, bs[i].nextSibling);
              break;
            }
          }
        }
        if (document.getElementById("rotrect133-btn") || tries > 20) clearInterval(iv);
      }, 500);
    })();
    dimBuildUI(); dimRefreshBar();
    dimInjectButton();
    setInterval(dimInjectButton, 1200);
    injectChecklistButtons();
    window.addEventListener("ok-mouse-change", hintNote);
    window.addEventListener("ok-keys-change", hintNote);
    window.__direct133 = {
      setTool: setTool,
      state: function () {
        return { tool: tool, phase: phase, plane: planeName, snapOn: snapOn,
          snapStep: snapStep, polyN: polyN, shape: shape, pullH: pullH };
      },
      setSnap: function (on, step) { snapOn = !!on; if (step) snapStep = step; refreshBar(); },
      setPlane: function (p) { planeName = p; refreshBar(); draw(); },
      dims: function () { return JSON.parse(JSON.stringify(dimList)); },
      dimStart: dimStart,
      selFace: function () { return selFace; },
      faceOffset: faceOffset, facePushPull: facePushPull,
      pickFaceAt: function (x, y) { return pickFaceAt({ clientX: x, clientY: y }); },
      dimModeSet: function (m) { dimMode = m; dimPts = []; dimRefreshBar(); },
      project: function (p) {
        var vp = $("viewport"), r = vp.getBoundingClientRect(), s = project(p);
        return s ? [r.left + s[0], r.top + s[1]] : null;
      }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* 自動保存の履歴一覧・復元（世代を追えるようにする） */
(function () {
  "use strict";
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open("zbrep-db", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("kv"); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function getAll() {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var store = d.transaction("kv").objectStore("kv");
        var keysReq = store.getAllKeys(), valsReq = store.getAll();
        valsReq.onsuccess = function () {
          var out = [];
          keysReq.result.forEach(function (k, i) {
            if (/^autosave-(hist-\d+|\d)$/.test(k) && valsReq.result[i])
              out.push(Object.assign({ key: k }, valsReq.result[i]));
          });
          /* 同じseqの重複（通常世代と履歴世代）を除く */
          var seen = {}, uniq = [];
          out.sort(function (a, b) { return b.seq - a.seq ||
            (b.key.indexOf("hist") >= 0) - (a.key.indexOf("hist") >= 0); }).forEach(function (e) {
            if (!seen[e.seq]) { seen[e.seq] = 1; uniq.push(e); }
          });
          res(uniq);
        };
        valsReq.onerror = function () { rej(valsReq.error); };
      });
    });
  }
  function restore(entry) {
    try {
      var proj = JSON.parse(entry.json);
      window.__brepTest.setProject(proj);
      window.__brepTest.rebuild();
      return true;
    } catch (e) { return false; }
  }
  function openDialog() {
    var old = document.getElementById("autosave-hist-dialog");
    if (old) old.remove();
    var box = document.createElement("div");
    box.id = "autosave-hist-dialog";
    box.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);" +
      "z-index:100080;width:min(560px,94vw);max-height:86vh;overflow-y:auto;" +
      "background:var(--ok-panel,#101830);color:var(--ok-text,#e8eeff);" +
      "border:1px solid var(--ok-accent,#4da3ff);border-radius:14px;padding:16px;" +
      "box-shadow:0 10px 36px rgba(0,0,0,.5);font-size:13px";
    box.innerHTML = "<div style='font-size:16px;font-weight:700;margin-bottom:6px'>自動保存の履歴</div>" +
      "<div style='color:var(--ok-muted,#8498c4);font-size:11.5px;margin-bottom:10px'>" +
      "作業は自動で保存され、直近20世代まで残ります。復元するとその時点の作業に戻ります。</div>" +
      "<div id='autosave-hist-list'>読み込み中…</div>";
    var close = document.createElement("button");
    close.textContent = "閉じる";
    close.style.cssText = "display:block;width:100%;margin-top:12px;padding:9px;cursor:pointer;" +
      "border-radius:8px;border:1px solid var(--ok-border,#2b3a63);" +
      "background:var(--ok-accent,#4da3ff);color:#fff;font-weight:700";
    close.onclick = function () { box.remove(); };
    box.appendChild(close);
    document.body.appendChild(box);
    getAll().then(function (list) {
      var el = document.getElementById("autosave-hist-list");
      if (!el) return;
      if (!list.length) { el.textContent = "自動保存はまだありません。"; return; }
      el.innerHTML = "";
      list.forEach(function (e) {
        var row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;gap:10px;padding:7px 0;" +
          "border-bottom:1px solid var(--ok-border,#2b3a63)";
        var when = new Date(e.at).toLocaleString("ja-JP");
        var info = document.createElement("div");
        info.style.flex = "1";
        info.textContent = when + "　" + (e.name || "無題") +
          (e.bodies != null ? "（ボディ " + e.bodies + " 個）" : "") +
          "　世代 " + e.seq;
        var btn = document.createElement("button");
        btn.textContent = "復元";
        btn.style.cssText = "padding:5px 14px;cursor:pointer;border-radius:7px;" +
          "border:1px solid var(--ok-border,#35508c);background:var(--ok-panel,#182240);" +
          "color:var(--ok-text,#cfdcff)";
        btn.onclick = function () {
          if (restore(e)) box.remove();
          else alert("復元できませんでした。");
        };
        row.append(info, btn);
        el.appendChild(row);
      });
    }).catch(function () {
      var el = document.getElementById("autosave-hist-list");
      if (el) el.textContent = "自動保存を読み込めませんでした。";
    });
  }
  function inject() {
    var ribbon = document.querySelector(".ok-ribbon");
    if (!ribbon || document.getElementById("btn-autosave-hist")) return;
    var grp = document.createElement("div");
    grp.className = "ok-grp";
    var items = document.createElement("div"); items.className = "ok-items";
    var btn = document.createElement("button");
    btn.id = "btn-autosave-hist"; btn.className = "ok-item"; btn.type = "button";
    btn.title = "自動保存の履歴一覧・復元";
    btn.innerHTML = "<span class='ok-ic'>🕘</span><span class='ok-lb'>自動保存履歴</span>";
    btn.onclick = openDialog;
    items.appendChild(btn);
    var name = document.createElement("div");
    name.className = "ok-gname"; name.textContent = "自動保存";
    grp.append(items, name);
    ribbon.appendChild(grp);
  }
  new MutationObserver(function () { inject(); })
    .observe(document.body, { childList: true, subtree: true });
  inject();
  window.__brepAutosaveHist = { list: getAll, open: openDialog, restore: restore };
})();
