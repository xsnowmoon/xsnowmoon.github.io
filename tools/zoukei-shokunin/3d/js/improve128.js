/* 造形職人 Ver.20261230.1.28 改善（3D側）
   スケッチ拡張・穴あけ・構築平面・分割・辺加工・アセンブリ合わせ・
   干渉チェック・寸法線・STEP書き出し・部品表・図枠編集・圧縮保存・
   作品一覧・自動保存の強化・ボディ一覧・素材追加・抑制 など */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast(msg, err) {
    if (typeof showToast === "function") { try { showToast(msg, !!err); return; } catch (e) {} }
    alert(msg);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : (d || 0); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r2(v) { return Math.round(v * 100) / 100; }

  /* ---------- 共通ダイアログ ---------- */
  var dlgCssDone = false;
  function dlgCss() {
    if (dlgCssDone) return; dlgCssDone = true;
    var st = document.createElement("style");
    st.textContent =
      ".i128-back{position:fixed;inset:0;z-index:100050;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}" +
      ".i128-box{background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;padding:16px 18px;width:min(680px,94vw);max-height:90vh;overflow:auto;font-size:13px;line-height:1.7;box-shadow:0 18px 50px rgba(0,0,0,.6)}" +
      ".i128-box h3{margin:0 0 10px;font-size:16px;color:#fbbf24}" +
      ".i128-box label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:5px 0}" +
      ".i128-box input,.i128-box select,.i128-box textarea{background:#0b1122;color:#e8eeff;border:1px solid #46579f;border-radius:6px;padding:4px 7px;font-size:13px}" +
      ".i128-box input[type=number]{width:110px;text-align:right}.i128-box input[type=text]{width:220px}" +
      ".i128-btns{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}" +
      ".i128-btns button,.i128-box button.i128-act{padding:7px 16px;border-radius:999px;border:1px solid #46579f;background:#1d2c56;color:#fff;cursor:pointer;font-size:13px}" +
      ".i128-btns button.i128-ok{background:#2563eb;border-color:#60a5fa;font-weight:700}" +
      ".i128-box table{border-collapse:collapse;width:100%;font-size:12px}.i128-box th,.i128-box td{border:1px solid #33437c;padding:4px 6px;text-align:left}" +
      ".i128-note{color:#9fb2dd;font-size:12px}.i128-red{color:#f87171}.i128-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}" +
      ".i128-row button{padding:5px 11px;border-radius:8px;border:1px solid #46579f;background:#16224a;color:#e8eeff;cursor:pointer;font-size:12px}" +
      ".i128-row button.on{background:#2563eb;color:#fff}" +
      "#i128-progress{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:100060;background:rgba(10,17,47,.96);color:#eaf0ff;border:1px solid #46579f;border-radius:12px;padding:12px 18px;min-width:300px;box-shadow:0 10px 30px rgba(0,0,0,.55)}" +
      "#i128-progress .bar{height:10px;background:#1d2c56;border-radius:6px;overflow:hidden;margin:8px 0}" +
      "#i128-progress .bar>div{height:100%;background:#38bdf8;width:0%}";
    document.head.appendChild(st);
  }
  /* fields: [{key,label,type:'number'|'text'|'select'|'check',value,options:[[v,l]],step,min}] */
  function dialog(title, fields, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      dlgCss();
      var back = document.createElement("div"); back.className = "i128-back";
      var html = '<div class="i128-box"><h3>' + esc(title) + "</h3>";
      if (opts.note) html += '<div class="i128-note">' + opts.note + "</div>";
      if (opts.bodyHtml) html += opts.bodyHtml;
      (fields || []).forEach(function (f) {
        if (f.type === "select") {
          html += "<label>" + esc(f.label) + '<select data-k="' + f.key + '">' +
            f.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(f.value) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select></label>";
        } else if (f.type === "check") {
          html += "<label>" + esc(f.label) + '<input type="checkbox" data-k="' + f.key + '"' + (f.value ? " checked" : "") + "></label>";
        } else if (f.type === "textarea") {
          html += "<label>" + esc(f.label) + '<textarea data-k="' + f.key + '" rows="2" style="width:260px">' + esc(f.value || "") + "</textarea></label>";
        } else {
          html += "<label>" + esc(f.label) + '<input type="' + (f.type || "number") + '" data-k="' + f.key + '" value="' + esc(f.value == null ? "" : f.value) + '"' +
            (f.step ? ' step="' + f.step + '"' : "") + (f.min != null ? ' min="' + f.min + '"' : "") + "></label>";
        }
      });
      html += '<div class="i128-btns"><button type="button" class="i128-cancel">キャンセル</button>' +
        '<button type="button" class="i128-ok">' + esc(opts.okLabel || "実行") + "</button></div></div>";
      back.innerHTML = html;
      document.body.appendChild(back);
      function close(v) { back.remove(); resolve(v); }
      back.querySelector(".i128-cancel").addEventListener("click", function () { close(null); });
      back.addEventListener("click", function (e) { if (e.target === back) close(null); });
      back.querySelector(".i128-ok").addEventListener("click", function () {
        var out = {};
        (fields || []).forEach(function (f) {
          var el = back.querySelector('[data-k="' + f.key + '"]');
          if (!el) return;
          out[f.key] = f.type === "check" ? el.checked : (f.type === "number" ? num(el.value, f.value || 0) : el.value);
        });
        if (opts.onOk) { var r = opts.onOk(out, back); if (r === false) return; }
        close(out);
      });
      if (opts.onOpen) opts.onOpen(back);
      var first = back.querySelector("input,select,textarea");
      if (first) first.focus();
    });
  }
  function infoDialog(title, bodyHtml) {
    return dialog(title, [], { bodyHtml: bodyHtml, okLabel: "閉じる" });
  }

  /* ---------- 処理中表示とキャンセル（28） ---------- */
  var progressState = null;
  function runChunked(label, total, stepFn) {
    return new Promise(function (resolve) {
      dlgCss();
      var box = document.createElement("div"); box.id = "i128-progress";
      box.innerHTML = "<div><b>" + esc(label) + '</b> <span class="pct">0%</span></div><div class="bar"><div></div></div>' +
        '<button type="button" style="padding:5px 14px;border-radius:999px;border:1px solid #46579f;background:#1d2c56;color:#fff;cursor:pointer">キャンセル（Esc）</button>';
      document.body.appendChild(box);
      var bar = box.querySelector(".bar>div"), pct = box.querySelector(".pct");
      var i = 0, cancelled = false;
      progressState = { cancel: function () { cancelled = true; } };
      box.querySelector("button").addEventListener("click", function () { cancelled = true; });
      function onKey(e) { if (e.key === "Escape") cancelled = true; }
      document.addEventListener("keydown", onKey);
      function tick() {
        var t0 = performance.now();
        while (i < total && performance.now() - t0 < 24) { stepFn(i); i++; }
        var p = total ? Math.round(i / total * 100) : 100;
        bar.style.width = p + "%"; pct.textContent = p + "%（" + i + " / " + total + "）";
        if (cancelled || i >= total) {
          document.removeEventListener("keydown", onKey);
          box.remove(); progressState = null;
          resolve(!cancelled);
          return;
        }
        setTimeout(tick, 0);
      }
      tick();
    });
  }

  /* ---------- ジオメトリ共通 ---------- */
  function topBodies() { return nodes.filter(function (n) { return !n.parentId; }); }
  function selBodies() {
    return selectedIds.map(function (id) { return findNodeById(id); }).filter(Boolean);
  }
  function worldGeo(node) {
    node.mesh.updateMatrixWorld(true);
    var g = node.mesh.geometry.clone();
    g.applyMatrix4(node.mesh.matrixWorld);
    return g;
  }
  function geoVolume(geo) {
    var g = geo.index ? geo.toNonIndexed() : geo;
    var p = g.attributes.position, vol = 0;
    var a = new Vector3(), b = new Vector3(), c = new Vector3(), x = new Vector3();
    for (var i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      vol += a.dot(x.crossVectors(b, c)) / 6;
    }
    return Math.abs(vol);
  }
  function nodeBBox(node) {
    node.mesh.updateMatrixWorld(true);
    return new Box3().setFromObject(node.mesh);
  }
  function csgGeo(geoA, geoB, op) {
    var ba = new Brush(geoA); ba.updateMatrixWorld();
    var bb = new Brush(geoB); bb.updateMatrixWorld();
    var res = csgEvaluator.evaluate(ba, bb, op);
    var g = res.geometry; g.computeVertexNormals();
    return g;
  }
  function replaceWithWorldGeo(node, geo, suffix) {
    var name = node.name + (suffix || "");
    var matKey = node.materialKey, col = "#" + node.mesh.material.color.getHexString();
    var metal = node.mesh.material.metalness, rough = node.mesh.material.roughness, op = node.mesh.material.opacity;
    var grp = node.group || "";
    deleteNodeRecursive(node.id, true);
    var created = createCadNode({
      name: name, type: "imported", geometry: geo, rawGeoData: extractRawGeoData(geo),
      position: [0, 0, 0], materialKey: matKey, customColor: col, metalness: metal,
      roughness: rough, opacity: op, group: grp, skipHistory: true
    });
    applyMaterialTexture(created);
    return created;
  }
  function finishOp(created, msg) {
    if (created) selectNodes(Array.isArray(created) ? created.map(function (n) { return n.id; }) : [created.id]);
    saveHistorySnapshot();
    updateOutlinerUI(); updateStats();
    if (msg) toast(msg);
  }

  /* ---------- 素材追加（26） ---------- */
  var WOOD_KEYS = { softwood128: "針葉樹", hardwood128: "広葉樹" };
  function addMaterials() {
    var defs = {
      softwood128: { label: "針葉樹（木目）", color: "#d9b380", metalness: 0, roughness: 0.75, opacity: 1, density: 0.45 },
      hardwood128: { label: "広葉樹（木目）", color: "#9a6a42", metalness: 0, roughness: 0.65, opacity: 1, density: 0.7 },
      glass128: { label: "ガラス", color: "#cfe8f5", metalness: 0.1, roughness: 0.05, opacity: 0.25, density: 2.5 },
      porcelain128: { label: "磁器", color: "#f4f6f8", metalness: 0.05, roughness: 0.18, opacity: 1, density: 2.4 },
      ceramic128: { label: "陶器", color: "#b5764f", metalness: 0, roughness: 0.55, opacity: 1, density: 2.1 },
      rubber128: { label: "ゴム", color: "#23262b", metalness: 0, roughness: 0.95, opacity: 1, density: 1.15 },
      transplastic128: { label: "半透明プラスチック", color: "#a8d8ea", metalness: 0.05, roughness: 0.35, opacity: 0.55, density: 1.1 }
    };
    Object.keys(defs).forEach(function (k) { if (!MATERIALS[k]) MATERIALS[k] = defs[k]; });
    var sel = $("mat-preset");
    if (sel) Object.keys(defs).forEach(function (k) {
      if (!sel.querySelector('option[value="' + k + '"]')) {
        var o = document.createElement("option"); o.value = k;
        o.textContent = defs[k].label + " (" + defs[k].density.toFixed(2) + " g/cm³)";
        sel.appendChild(o);
      }
    });
  }
  /* 自作マテリアルの追加登録（ブラウザに保存し、素材一覧へ出す） */
  var CUSTOM_MAT_KEY = "oekaki3d-custom-materials-v1";
  function customMaterials() {
    try {
      var v = JSON.parse(localStorage.getItem(CUSTOM_MAT_KEY) || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) { return {}; }
  }
  function applyCustomMaterials() {
    var defs = customMaterials();
    Object.keys(defs).forEach(function (k) { MATERIALS[k] = defs[k]; });
    var sel = $("mat-preset");
    if (sel) Object.keys(defs).forEach(function (k) {
      if (!sel.querySelector('option[value="' + k + '"]')) {
        var o = document.createElement("option"); o.value = k;
        o.textContent = defs[k].label + " (" + Number(defs[k].density || 1).toFixed(2) + " g/cm³)";
        sel.appendChild(o);
      }
    });
    return defs;
  }
  function registerMaterial(def) {
    var key = "custom" + Date.now().toString(36);
    var clean = {
      label: String(def.label || "自作マテリアル"),
      color: /^#[0-9a-fA-F]{6}$/.test(def.color || "") ? def.color : "#b5764f",
      metalness: Math.max(0, Math.min(1, Number(def.metalness) || 0)),
      roughness: Math.max(0, Math.min(1, Number(def.roughness) || 0)),
      opacity: Math.max(0.05, Math.min(1, Number(def.opacity) || 1)),
      density: Math.max(0.01, Number(def.density) || 1)
    };
    var all = customMaterials();
    all[key] = clean;
    try { localStorage.setItem(CUSTOM_MAT_KEY, JSON.stringify(all)); } catch (e) {}
    applyCustomMaterials();
    return key;
  }
  var woodTexCache = {};
  function woodTexture(key, dir) {
    var ck = key + "|" + dir;
    if (woodTexCache[ck]) return woodTexCache[ck];
    var cv = document.createElement("canvas"); cv.width = 512; cv.height = 512;
    var g = cv.getContext("2d");
    var base = key === "softwood128" ? [217, 179, 128] : [154, 106, 66];
    var dark = key === "softwood128" ? [176, 132, 82] : [112, 72, 40];
    g.fillStyle = "rgb(" + base.join(",") + ")"; g.fillRect(0, 0, 512, 512);
    var seed = key === "softwood128" ? 7 : 13;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 90; i++) {
      var y = rnd() * 512, amp = 2 + rnd() * 7, per = 90 + rnd() * 220, ph = rnd() * 6.28;
      var t = 0.25 + rnd() * 0.55;
      g.strokeStyle = "rgba(" + dark.join(",") + "," + t.toFixed(2) + ")";
      g.lineWidth = 0.8 + rnd() * 2.6;
      g.beginPath();
      for (var x = 0; x <= 512; x += 8) {
        var yy = y + Math.sin(x / per * 6.28 + ph) * amp;
        if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
      }
      g.stroke();
    }
    for (var k = 0; k < 5; k++) {
      var kx = 60 + rnd() * 390, ky = 60 + rnd() * 390;
      for (var rr = 14; rr > 2; rr -= 3) {
        g.strokeStyle = "rgba(" + dark.join(",") + ",0.55)"; g.lineWidth = 1.6;
        g.beginPath(); g.ellipse(kx, ky, rr * 1.7, rr, 0.2, 0, 6.29); g.stroke();
      }
    }
    var tex = new Texture(cv); tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.colorSpace = SRGBColorSpace;
    tex.center.set(0.5, 0.5);
    tex.rotation = dir === "vertical" ? Math.PI / 2 : (dir === "diagonal" ? Math.PI / 4 : 0);
    tex.repeat.set(1.6, 1.6);
    woodTexCache[ck] = tex;
    return tex;
  }
  var woodDirStore = {};
  try { woodDirStore = JSON.parse(localStorage.getItem("oekaki128_wooddir") || "{}"); } catch (e) { woodDirStore = {}; }
  function applyMaterialTexture(node) {
    if (!node || !node.mesh) return;
    var dir = woodDirStore[node.id] || "horizontal";
    if (WOOD_KEYS[node.materialKey]) {
      node.mesh.material.map = woodTexture(node.materialKey, dir);
      node.mesh.material.color.set("#ffffff");
    } else if (node.mesh.material.map && woodDirStore[node.id]) {
      node.mesh.material.map = null;
    }
    node.mesh.material.needsUpdate = true;
  }
  function reapplyAllTextures() { nodes.forEach(applyMaterialTexture); }
  async function materialDialog() {
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (!sel.length) { toast("素材を付けるボディを選択してください", true); return; }
    var opts = Object.keys(MATERIALS).map(function (k) { return [k, MATERIALS[k].label]; });
    var v = await dialog("素材を選ぶ", [
      { key: "mat", label: "素材", type: "select", value: sel[0].materialKey, options: opts },
      { key: "dir", label: "木目の方向（木材のみ）", type: "select", value: "horizontal",
        options: [["horizontal", "横方向"], ["vertical", "縦方向"], ["diagonal", "斜め45°"]] }
    ], { note: "針葉樹・広葉樹は木目テクスチャ付きです。ガラス・半透明プラスチックは透けます。" });
    if (!v) return;
    var preset = MATERIALS[v.mat];
    sel.forEach(function (n) {
      n.materialKey = v.mat;
      woodDirStore[n.id] = v.dir;
      try { localStorage.setItem("oekaki128_wooddir", JSON.stringify(woodDirStore)); } catch (e) {}
      n.mesh.material.color.set(preset.color);
      n.mesh.material.metalness = preset.metalness;
      n.mesh.material.roughness = preset.roughness;
      n.mesh.material.opacity = preset.opacity;
      n.mesh.material.transparent = preset.opacity < 1;
      applyMaterialTexture(n);
    });
    finishOp(sel, "素材「" + preset.label + "」を適用しました");
    updateInspectorUI();
  }

  /* ---------- スケッチ拡張スタジオ（1〜6, 18） ---------- */
  var SK = { entities: [], constraints: [], tool: "line", pending: null, selId: null, range: 60, cx: 0, cy: 0, angleSnap: true, snapKind: "", hover: null, seq: 1 };
  function skOutline(e) {
    var pts = [], i, a;
    if (e.kind === "line" || e.kind === "construction") return [e.p1, e.p2];
    if (e.kind === "rect") return [
      { x: e.cx - e.w / 2, y: e.cy - e.h / 2 }, { x: e.cx + e.w / 2, y: e.cy - e.h / 2 },
      { x: e.cx + e.w / 2, y: e.cy + e.h / 2 }, { x: e.cx - e.w / 2, y: e.cy + e.h / 2 }];
    if (e.kind === "circle" || e.kind === "ellipse") {
      var rx = e.kind === "circle" ? e.r : e.rx, ry = e.kind === "circle" ? e.r : e.ry;
      for (i = 0; i < 48; i++) { a = i / 48 * Math.PI * 2; pts.push({ x: e.cx + Math.cos(a) * rx, y: e.cy + Math.sin(a) * ry }); }
      return pts;
    }
    if (e.kind === "arc") {
      var sweep = e.a2 - e.a1; while (sweep <= 0) sweep += Math.PI * 2;
      var n = Math.max(8, Math.round(sweep / (Math.PI * 2) * 48));
      for (i = 0; i <= n; i++) { a = e.a1 + sweep * i / n; pts.push({ x: e.cx + Math.cos(a) * e.r, y: e.cy + Math.sin(a) * e.r }); }
      return pts;
    }
    if (e.kind === "slot") {
      var dx = e.p2.x - e.p1.x, dy = e.p2.y - e.p1.y, L = Math.hypot(dx, dy) || 1;
      var ux = dx / L, uy = dy / L, nx = -uy, ny = ux, r = e.r;
      for (i = 0; i <= 12; i++) { a = i / 12 * Math.PI; pts.push({ x: e.p2.x + (nx * Math.cos(a) + ux * Math.sin(a)) * r, y: e.p2.y + (ny * Math.cos(a) + uy * Math.sin(a)) * r }); }
      for (i = 0; i <= 12; i++) { a = i / 12 * Math.PI; pts.push({ x: e.p1.x + (-nx * Math.cos(a) - ux * Math.sin(a)) * r, y: e.p1.y + (-ny * Math.cos(a) - uy * Math.sin(a)) * r }); }
      return pts;
    }
    if (e.kind === "polyline") return e.pts.map(function (p) { return { x: p.x, y: p.y }; });
    return pts;
  }
  function skClosed(e) { return ["rect", "circle", "ellipse", "slot", "polyline"].indexOf(e.kind) >= 0; }
  function fitSketch(entities) {
    var list = entities || SK.entities;
    var minX = 1e18, minY = 1e18, maxX = -1e18, maxY = -1e18, found = false;
    list.forEach(function (e) { skOutline(e).forEach(function (pt) {
      if (!isFinite(pt.x) || !isFinite(pt.y)) return;
      found = true;
      minX = Math.min(minX, pt.x); maxX = Math.max(maxX, pt.x);
      minY = Math.min(minY, pt.y); maxY = Math.max(maxY, pt.y);
    }); });
    if (!found) return null;
    SK.cx = (minX + maxX) / 2; SK.cy = (minY + maxY) / 2;
    SK.range = Math.max(60, Math.max(maxX - minX, maxY - minY) / 2 * 1.15);
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY,
      width: maxX - minX, height: maxY - minY, cx: SK.cx, cy: SK.cy, range: SK.range };
  }
  function skSnap(p, from) {
    var best = null;
    function consider(x, y, kind, prio) {
      var d = Math.hypot(x - p.x, y - p.y);
      if (d <= 3.2 && (!best || prio < best.prio || (prio === best.prio && d < best.d))) best = { x: x, y: y, kind: kind, prio: prio, d: d };
    }
    SK.entities.forEach(function (e) {
      var o = skOutline(e);
      o.forEach(function (q, i) {
        consider(q.x, q.y, "端点", 0);
        var q2 = o[(i + 1) % o.length];
        if (skClosed(e) || i + 1 < o.length) consider((q.x + q2.x) / 2, (q.y + q2.y) / 2, "中点", 2);
      });
      if (e.cx != null) consider(e.cx, e.cy, "中心", 3);
      /* 辺上 */
      for (var i = 0; i + 1 < o.length; i++) {
        var a = o[i], b = o[i + 1], vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy;
        if (!L2) continue;
        var t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / L2, 0, 1);
        consider(a.x + vx * t, a.y + vy * t, "辺上", 4);
      }
      /* 交点 */
      SK.entities.forEach(function (e2) {
        if (e2 === e) return;
        var o2 = skOutline(e2);
        for (var i = 0; i + 1 < o.length; i++) for (var j = 0; j + 1 < o2.length; j++) {
          var ip = segIntersect(o[i], o[i + 1], o2[j], o2[j + 1]);
          if (ip) consider(ip.x, ip.y, "交点", 1);
        }
      });
    });
    if (best) { SK.snapKind = best.kind; return { x: r2(best.x), y: r2(best.y) }; }
    if (from && SK.angleSnap) {
      var dx = p.x - from.x, dy = p.y - from.y, ang = Math.atan2(dy, dx), len = Math.hypot(dx, dy);
      var steps = [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180];
      var deg = Math.abs(ang * 180 / Math.PI);
      for (var s = 0; s < steps.length; s++) {
        if (Math.abs(deg - steps[s]) <= 4) {
          var snapped = steps[s] * Math.PI / 180 * (ang < 0 ? -1 : 1);
          SK.snapKind = "角度 " + steps[s] + "°";
          return { x: r2(from.x + Math.cos(snapped) * len), y: r2(from.y + Math.sin(snapped) * len) };
        }
      }
    }
    var chk = $("chk-grid-snap"), sel = $("sel-snap-step");
    if (chk && !chk.checked) { SK.snapKind = "なし"; return { x: r2(p.x), y: r2(p.y) }; }
    var step = sel ? parseFloat(sel.value) : 1;
    if (!(step > 0)) step = 1;
    SK.snapKind = "グリッド";
    return { x: Math.round(Math.round(p.x / step) * step * 10000) / 10000,
             y: Math.round(Math.round(p.y / step) * step * 10000) / 10000 };
  }
  function segIntersect(a, b, c, d) {
    var r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
    var den = r.x * s.y - r.y * s.x;
    if (Math.abs(den) < 1e-12) return null;
    var t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den;
    var u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return { x: a.x + r.x * t, y: a.y + r.y * t, t: t, u: u };
  }
  function skEntityPoints(e) {
    /* 拘束ソルバが動かす代表点 */
    if (e.kind === "line" || e.kind === "construction" || e.kind === "slot") return [e.p1, e.p2];
    if (e.kind === "polyline") return e.pts;
    if (e.kind === "rect") return [{ x: e.cx - e.w / 2, y: e.cy - e.h / 2, rect: 0 }, { x: e.cx + e.w / 2, y: e.cy + e.h / 2, rect: 1 }];
    return [{ x: e.cx, y: e.cy, center: true }];
  }
  function skApplyPoint(e, idx, p) {
    if (e.kind === "line" || e.kind === "construction" || e.kind === "slot") { if (idx === 0) e.p1 = p; else e.p2 = p; }
    else if (e.kind === "polyline") e.pts[idx] = p;
    else if (e.kind === "rect") {
      var o = skEntityPoints(e)[1 - idx];
      e.cx = (p.x + o.x) / 2; e.cy = (p.y + o.y) / 2;
      e.w = Math.max(0.5, Math.abs(p.x - o.x)); e.h = Math.max(0.5, Math.abs(p.y - o.y));
    } else { e.cx = p.x; e.cy = p.y; }
  }
  function skSolve() {
    /* 簡易反復ソルバ: 拘束を順に射影して繰り返す */
    for (var iter = 0; iter < 60; iter++) {
      var maxErr = 0;
      SK.constraints.forEach(function (c) {
        var e1 = SK.entities.find(function (e) { return e.id === c.e1; });
        var e2 = c.e2 ? SK.entities.find(function (e) { return e.id === c.e2; }) : null;
        if (!e1) return;
        var p1s = skEntityPoints(e1);
        function move(e, idx, tx, ty, w) {
          var cur = skEntityPoints(e)[idx];
          var nx = cur.x + (tx - cur.x) * w, ny = cur.y + (ty - cur.y) * w;
          maxErr = Math.max(maxErr, Math.abs(tx - cur.x), Math.abs(ty - cur.y));
          skApplyPoint(e, idx, { x: nx, y: ny });
        }
        if (c.kind === "horizontal" && p1s.length >= 2) {
          var my = (p1s[0].y + p1s[1].y) / 2; move(e1, 0, p1s[0].x, my, 0.7); move(e1, 1, skEntityPoints(e1)[1].x, my, 0.7);
        } else if (c.kind === "vertical" && p1s.length >= 2) {
          var mx = (p1s[0].x + p1s[1].x) / 2; move(e1, 0, mx, p1s[0].y, 0.7); move(e1, 1, mx, skEntityPoints(e1)[1].y, 0.7);
        } else if (c.kind === "fixed") {
          move(e1, c.i1 || 0, c.x, c.y, 1);
        } else if (e2) {
          var p2s = skEntityPoints(e2);
          if (c.kind === "coincident") {
            var a = p1s[c.i1 || 0], b = p2s[c.i2 || 0];
            var gx = (a.x + b.x) / 2, gy = (a.y + b.y) / 2;
            move(e1, c.i1 || 0, gx, gy, 0.7); move(e2, c.i2 || 0, gx, gy, 0.7);
          } else if (c.kind === "distance") {
            var a2 = p1s[c.i1 || 0], b2 = p2s[c.i2 || 0];
            var dx = b2.x - a2.x, dy = b2.y - a2.y, L = Math.hypot(dx, dy) || 1;
            var diff = (L - c.value) / 2, ux = dx / L, uy = dy / L;
            move(e1, c.i1 || 0, a2.x + ux * diff, a2.y + uy * diff, 0.7);
            var b3 = skEntityPoints(e2)[c.i2 || 0];
            move(e2, c.i2 || 0, b3.x - ux * diff, b3.y - uy * diff, 0.7);
          } else if ((c.kind === "parallel" || c.kind === "perpendicular") && p1s.length >= 2 && p2s.length >= 2) {
            var ang1 = Math.atan2(p1s[1].y - p1s[0].y, p1s[1].x - p1s[0].x);
            var target = c.kind === "parallel" ? ang1 : ang1 + Math.PI / 2;
            var c2 = { x: (p2s[0].x + p2s[1].x) / 2, y: (p2s[0].y + p2s[1].y) / 2 };
            var half = Math.hypot(p2s[1].x - p2s[0].x, p2s[1].y - p2s[0].y) / 2;
            var cur = Math.atan2(p2s[1].y - p2s[0].y, p2s[1].x - p2s[0].x);
            var delta = target - cur;
            while (delta > Math.PI / 2) delta -= Math.PI;
            while (delta < -Math.PI / 2) delta += Math.PI;
            var na = cur + delta * 0.7;
            move(e2, 0, c2.x - Math.cos(na) * half, c2.y - Math.sin(na) * half, 1);
            move(e2, 1, c2.x + Math.cos(na) * half, c2.y + Math.sin(na) * half, 1);
          }
        }
      });
      if (maxErr < 0.001) break;
    }
  }
  function skOffsetOutline(pts, dist) {
    /* 閉輪郭のオフセット（各辺を法線方向へずらし交点でつなぐ） */
    var n = pts.length, area = 0, i;
    for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; area += a.x * b.y - b.x * a.y; }
    var sgn = area >= 0 ? 1 : -1;
    var lines = [];
    for (i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n];
      var vx = q.x - p.x, vy = q.y - p.y, L = Math.hypot(vx, vy) || 1;
      var nx = vy / L * sgn, ny = -vx / L * sgn;
      lines.push({ x: p.x + nx * dist, y: p.y + ny * dist, dx: vx / L, dy: vy / L });
    }
    var out = [];
    for (i = 0; i < n; i++) {
      var l1 = lines[(i + n - 1) % n], l2 = lines[i];
      var den = l1.dx * l2.dy - l1.dy * l2.dx;
      if (Math.abs(den) < 1e-9) { out.push({ x: l2.x, y: l2.y }); continue; }
      var t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / den;
      out.push({ x: r2(l1.x + l1.dx * t), y: r2(l1.y + l1.dy * t) });
    }
    return out;
  }
  function skCloneEntity(e, dx, dy, mirrorX) {
    var c = JSON.parse(JSON.stringify(e));
    c.id = "sk" + (SK.seq++);
    function tr(p) { return { x: r2((mirrorX ? -p.x : p.x) + dx), y: r2(p.y + dy) }; }
    if (c.p1) { c.p1 = tr(c.p1); c.p2 = tr(c.p2); }
    if (c.pts) c.pts = c.pts.map(tr);
    if (c.cx != null) { var q = tr({ x: c.cx, y: c.cy }); c.cx = q.x; c.cy = q.y; }
    if (mirrorX && c.kind === "arc") { var a1 = Math.PI - c.a2, a2 = Math.PI - c.a1; c.a1 = a1; c.a2 = a2; }
    return c;
  }
  function sketchStudio() {
    dlgCss();
    var existing = document.querySelector(".i128-back.sketch-dock");
    if (existing) { existing.style.display = ""; return; }
    if (!SK.entities.length && typeof sketchPoints !== "undefined" && sketchPoints.length >= 2) {
      SK.entities.push({ id: "sk" + (SK.seq++), kind: "polyline", pts: sketchPoints.map(function (p) { return { x: p.x, y: p.y }; }) });
    }
    var back = document.createElement("div"); back.className = "i128-back sketch-dock";
    /* 画面を覆わない左ドックパネル（3D画面はそのまま操作できる） */
    back.style.cssText = "position:fixed;left:0;top:0;bottom:0;z-index:90000;width:min(470px,94vw);" +
      "background:transparent;display:block;pointer-events:none";
    back.innerHTML = '<div class="i128-box" style="width:100%;height:100%;max-height:100%;border-radius:0;' +
      'pointer-events:auto;box-sizing:border-box"><h3>スケッチ拡張（左パネル）</h3>' +
      '<div class="i128-note">図形は3D画面に直接描けます。ここは拘束・トリム・寸法編集用です。</div>' +
      '<div class="i128-row" id="sk-tools"></div>' +
      '<div style="display:flex;gap:12px;flex-wrap:wrap"><canvas id="sk-cv" width="520" height="520" style="background:#0b0d11;border:1px solid #33437c;border-radius:10px;width:100%;height:auto"></canvas>' +
      '<div style="flex:1;min-width:240px">' +
      '<div id="sk-status" class="i128-note">図形を選ぶか、ツールで2点クリックして作図します</div>' +
      '<div id="sk-dims"></div>' +
      '<div class="i128-row"><button data-act="trim">トリム</button><button data-act="extend">延長</button><button data-act="offset">オフセット</button>' +
      '<button data-act="mirror">ミラー複製</button><button data-act="pattern">パターン複製</button><button data-act="del">図形削除</button><button data-act="clear">全消去</button></div>' +
      '<div class="i128-row"><button data-act="constraint">拘束を追加</button><button data-act="constraints">拘束一覧</button>' +
      '<label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" id="sk-anglesnap" checked>角度吸着</label></div>' +
      '<div class="i128-row"><button data-act="svg">SVG下書き出力</button><button data-act="dxf-in">DXF取り込み</button><button data-act="to-main">本体スケッチへ送る</button></div>' +
      '<hr style="border-color:#33437c"><div class="i128-note">押し出し（閉じた図形が対象）</div>' +
      '<label>方式<select id="sk-ex-mode"><option value="normal">通常</option><option value="symmetric">対称（両側へ半分ずつ）</option>' +
      '<option value="twoside">両側（距離1＋距離2）</option><option value="offset">開始オフセット</option>' +
      '<option value="toplane">指定平面まで</option><option value="through">全貫通切り取り（選択ボディ）</option></select></label>' +
      '<label>距離1 (mm)<input type="number" id="sk-ex-d1" value="15"></label>' +
      '<label>距離2／オフセット (mm)<input type="number" id="sk-ex-d2" value="10"></label>' +
      '<label>平面<select id="sk-ex-plane"><option value="">（構築平面なし）</option></select></label>' +
      '<div class="i128-row"><button data-act="extrude" style="background:#2563eb;color:#fff;font-weight:700">押し出し実行</button>' +
      '<button data-act="revolve">回転体にする</button></div>' +
      "</div></div>" +
      '<div class="i128-btns"><button type="button" class="i128-fold">折りたたむ</button>' +
      '<button type="button" class="i128-ok">閉じる</button></div></div>';
    document.body.appendChild(back);
    var cv = back.querySelector("#sk-cv"), ctx = cv.getContext("2d");
    var tools = [["select", "選択"], ["line", "線"], ["rect", "四角"], ["circle", "円"], ["ellipse", "楕円"],
      ["arc", "円弧"], ["slot", "長穴"], ["polyline", "折れ線"], ["construction", "補助線"]];
    var toolsEl = back.querySelector("#sk-tools");
    tools.forEach(function (t) {
      var b = document.createElement("button"); b.textContent = t[1]; b.dataset.tool = t[0];
      if (SK.tool === t[0]) b.className = "on";
      b.addEventListener("click", function () {
        SK.tool = t[0]; SK.pending = null;
        toolsEl.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x.dataset.tool === t[0]); });
        status(t[1] + "：キャンバスをクリックして作図します"); draw();
      });
      toolsEl.appendChild(b);
    });
    var planeSel = back.querySelector("#sk-ex-plane");
    constructionPlanes.forEach(function (p, i) {
      var o = document.createElement("option"); o.value = i; o.textContent = p.name; planeSel.appendChild(o);
    });
    function status(m) { back.querySelector("#sk-status").textContent = m; }
    function toPx(p) { var s = cv.width / (SK.range * 2);
      return [(p.x - SK.cx + SK.range) * s, (SK.range - (p.y - SK.cy)) * s]; }
    function draw() {
      var s = cv.width / (SK.range * 2);
      ctx.clearRect(0, 0, cv.width, cv.height);
      var gridMm = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
        .find(function (v) { return v * s >= 24; }) || 10000;
      var gx0 = Math.floor((SK.cx - SK.range) / gridMm) * gridMm;
      var gy0 = Math.floor((SK.cy - SK.range) / gridMm) * gridMm;
      for (var gx = gx0; gx <= SK.cx + SK.range; gx += gridMm) {
        ctx.strokeStyle = gx === 0 ? "#3b82f6" : "#1d2436"; ctx.lineWidth = 1;
        var a = toPx({ x: gx, y: SK.cy - SK.range }), b = toPx({ x: gx, y: SK.cy + SK.range });
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      for (var gy = gy0; gy <= SK.cy + SK.range; gy += gridMm) {
        ctx.strokeStyle = gy === 0 ? "#3b82f6" : "#1d2436"; ctx.lineWidth = 1;
        var c = toPx({ x: SK.cx - SK.range, y: gy }), d = toPx({ x: SK.cx + SK.range, y: gy });
        ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
      }
      SK.entities.forEach(function (e) {
        var o = skOutline(e);
        ctx.beginPath();
        o.forEach(function (p, idx) { var q = toPx(p); if (idx === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); });
        if (skClosed(e)) { ctx.closePath(); ctx.fillStyle = e.id === SK.selId ? "rgba(56,189,248,.30)" : "rgba(245,158,11,.18)"; ctx.fill(); }
        ctx.strokeStyle = e.kind === "construction" ? "#64748b" :
          (e.id === SK.selId ? "#38bdf8" : (e.layerColor || "#f59e0b"));
        ctx.setLineDash(e.kind === "construction" ? [6, 5] : []);
        ctx.lineWidth = e.id === SK.selId ? 3 : 2; ctx.stroke(); ctx.setLineDash([]);
        o.forEach(function (p) { var q = toPx(p); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(q[0], q[1], 3, 0, 6.29); ctx.fill(); });
      });
      if (SK.pending && SK.hover) {
        var a2 = toPx(SK.pending), b2 = toPx(SK.hover);
        ctx.strokeStyle = "#22d3ee"; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#22d3ee"; ctx.font = "bold 13px sans-serif";
        ctx.fillText(SK.snapKind + " (" + SK.hover.x + ", " + SK.hover.y + ")", Math.min(b2[0] + 10, cv.width - 170), Math.max(16, b2[1] - 10));
      }
      renderDims();
    }
    function selEntity() { return SK.entities.find(function (e) { return e.id === SK.selId; }); }
    function renderDims() {
      var box = back.querySelector("#sk-dims"), e = selEntity();
      if (!e) { box.innerHTML = '<div class="i128-note">図形未選択（寸法編集は図形を選んでから）</div>'; return; }
      var fields = [];
      if (e.kind === "rect") fields = [["cx", "中心X"], ["cy", "中心Y"], ["w", "幅"], ["h", "高さ"]];
      else if (e.kind === "circle" || e.kind === "arc") fields = [["cx", "中心X"], ["cy", "中心Y"], ["r", "半径"]];
      else if (e.kind === "ellipse") fields = [["cx", "中心X"], ["cy", "中心Y"], ["rx", "半径X"], ["ry", "半径Y"]];
      else if (e.kind === "slot") fields = [["r", "半径"]];
      else if (e.kind === "line" || e.kind === "construction") fields = [];
      var html = '<div class="i128-note">選択中: ' + esc({line:'線',rect:'四角',circle:'円',ellipse:'楕円',arc:'円弧',slot:'長穴',polyline:'折れ線',construction:'補助線'}[e.kind] || e.kind) +
        (e.layer ? '（レイヤー: ' + esc(e.layer) + '）' : '') + "（寸法を変えると形が追従します）</div>";
      fields.forEach(function (f) {
        html += "<label>" + f[1] + ' (mm)<input type="number" step="0.5" data-dim="' + f[0] + '" value="' + r2(e[f[0]]) + '"></label>';
      });
      if (e.kind === "line" || e.kind === "construction") {
        var L = Math.hypot(e.p2.x - e.p1.x, e.p2.y - e.p1.y);
        html += '<label>長さ (mm)<input type="number" step="0.5" data-dim="length" value="' + r2(L) + '"></label>';
      }
      box.innerHTML = html;
      box.querySelectorAll("[data-dim]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var k = inp.dataset.dim, v = num(inp.value, 0);
          if (k === "length") {
            var dx = e.p2.x - e.p1.x, dy = e.p2.y - e.p1.y, L2 = Math.hypot(dx, dy) || 1;
            e.p2 = { x: r2(e.p1.x + dx / L2 * v), y: r2(e.p1.y + dy / L2 * v) };
          } else e[k] = v;
          skSolve(); draw();
        });
      });
    }
    function evPoint(ev) {
      var rect = cv.getBoundingClientRect();
      return {
        x: (ev.clientX - rect.left) / rect.width * SK.range * 2 - SK.range + SK.cx,
        y: SK.range - (ev.clientY - rect.top) / rect.height * SK.range * 2 + SK.cy
      };
    }
    cv.addEventListener("mousemove", function (ev) {
      SK.angleSnap = back.querySelector("#sk-anglesnap").checked;
      SK.hover = skSnap(evPoint(ev), SK.pending);
      if (SK.pending) draw();
      status("スナップ: " + SK.snapKind + "　座標 (" + SK.hover.x + ", " + SK.hover.y + ") mm");
    });
    cv.addEventListener("click", function (ev) {
      SK.angleSnap = back.querySelector("#sk-anglesnap").checked;
      var raw = evPoint(ev);
      if (SK.tool === "select") {
        var bestE = null, bestD = 1e9;
        SK.entities.forEach(function (e) {
          skOutline(e).forEach(function (p) {
            var d = Math.hypot(p.x - raw.x, p.y - raw.y);
            if (d < bestD) { bestD = d; bestE = e; }
          });
        });
        SK.selId = bestE && bestD < Math.max(8, SK.range / 40) ? bestE.id : null;
        status(SK.selId ? "図形を選択しました" : "選択を解除しました");
        draw(); return;
      }
      var p = skSnap(raw, SK.pending);
      if (!SK.pending) { SK.pending = p; draw(); return; }
      var a = SK.pending; SK.pending = null;
      var e = null;
      if (SK.tool === "line" || SK.tool === "construction") e = { kind: SK.tool, p1: a, p2: p };
      else if (SK.tool === "rect") e = { kind: "rect", cx: (a.x + p.x) / 2, cy: (a.y + p.y) / 2, w: Math.abs(p.x - a.x), h: Math.abs(p.y - a.y) };
      else if (SK.tool === "circle") e = { kind: "circle", cx: a.x, cy: a.y, r: Math.hypot(p.x - a.x, p.y - a.y) };
      else if (SK.tool === "ellipse") e = { kind: "ellipse", cx: a.x, cy: a.y, rx: Math.abs(p.x - a.x), ry: Math.abs(p.y - a.y) };
      else if (SK.tool === "arc") e = { kind: "arc", cx: a.x, cy: a.y, r: Math.hypot(p.x - a.x, p.y - a.y), a1: Math.atan2(p.y - a.y, p.x - a.x), a2: Math.atan2(p.y - a.y, p.x - a.x) + Math.PI / 2 };
      else if (SK.tool === "slot") e = { kind: "slot", p1: a, p2: p, r: 6 };
      else if (SK.tool === "polyline") e = { kind: "polyline", pts: [a, p, { x: p.x, y: a.y }] };
      if (e) {
        e.id = "sk" + (SK.seq++);
        SK.entities.push(e); SK.selId = e.id;
        status(({line:"線",rect:"四角",circle:"円",ellipse:"楕円",arc:"円弧",slot:"長穴",polyline:"折れ線",construction:"補助線"}[e.kind] || e.kind) + " を作図しました");
      }
      skSolve(); draw();
    });
    back.querySelectorAll("[data-act]").forEach(function (btn) {
      btn.addEventListener("click", function () { skAction(btn.dataset.act, back, draw, status); });
    });
    back.querySelector(".i128-ok").addEventListener("click", function () { back.remove(); });
    back.querySelector(".i128-fold").addEventListener("click", function () {
      var box = back.querySelector(".i128-box");
      var folded = back.classList.toggle("folded");
      Array.prototype.forEach.call(box.children, function (ch) {
        if (ch.tagName !== "H3" && !ch.classList.contains("i128-btns")) ch.style.display = folded ? "none" : "";
      });
      back.style.width = folded ? "190px" : "min(470px,94vw)";
      this.textContent = folded ? "開く" : "折りたたむ";
    });
    draw();
  }
  async function skAction(act, back, draw, status) {
    var e = SK.entities.find(function (x) { return x.id === SK.selId; });
    if (act === "clear") { SK.entities = []; SK.constraints = []; SK.selId = null; draw(); return; }
    if (act === "del") {
      if (!e) { toast("削除する図形を選択してください", true); return; }
      SK.entities = SK.entities.filter(function (x) { return x !== e; });
      SK.constraints = SK.constraints.filter(function (c) { return c.e1 !== e.id && c.e2 !== e.id; });
      SK.selId = null; draw(); return;
    }
    if (act === "to-main") {
      var closed = SK.entities.filter(skClosed);
      if (!closed.length) { toast("閉じた図形がありません", true); return; }
      sketchPoints = skOutline(closed[0]).map(function (p) { return { x: r2(p.x), y: r2(p.y) }; });
      if (typeof drawSketchCanvas === "function") drawSketchCanvas();
      toast("本体スケッチへ送りました（押し出し・回転体・ロフトに使えます）");
      return;
    }
    if (act === "svg") { exportSketchSVG(); return; }
    if (act === "dxf-in") { importSketchDXF(function () { draw(); }); return; }
    if (act === "extrude") { skExtrude(back); return; }
    if (act === "revolve") {
      var cl = SK.entities.filter(skClosed);
      if (!cl.length) { toast("閉じた図形がありません", true); return; }
      sketchPoints = skOutline(cl[0]).map(function (p) { return { x: r2(p.x), y: r2(p.y) }; });
      var b = $("btn-sketch-revolve"); if (b) b.click();
      return;
    }
    if (act === "constraints") {
      if (!SK.constraints.length) { infoDialog("拘束一覧", '<div class="i128-note">拘束はまだありません</div>'); return; }
      var html = "<table><tr><th>#</th><th>種類</th><th>対象</th><th></th></tr>" +
        SK.constraints.map(function (c, i) {
          return "<tr><td>" + (i + 1) + "</td><td>" + esc(c.kind) + "</td><td>" + esc(c.e1) + (c.e2 ? " ↔ " + esc(c.e2) : "") +
            (c.value != null ? " " + c.value + "mm" : "") + '</td><td><button data-delc="' + i + '">削除</button></td></tr>';
        }).join("") + "</table>";
      dialog("拘束一覧", [], { bodyHtml: html, okLabel: "閉じる", onOpen: function (bk) {
        bk.querySelectorAll("[data-delc]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            SK.constraints.splice(parseInt(btn.dataset.delc, 10), 1);
            bk.remove(); draw(); skAction("constraints", back, draw, status);
          });
        });
      } });
      return;
    }
    if (!e && ["trim", "extend", "offset", "mirror", "pattern", "constraint"].indexOf(act) >= 0) {
      toast("先に図形を選択してください", true); return;
    }
    if (act === "trim" || act === "extend") {
      if (e.kind !== "line" && e.kind !== "construction") { toast("トリム／延長は線を選択してください", true); return; }
      var hits = [];
      SK.entities.forEach(function (o) {
        if (o === e) return;
        var oo = skOutline(o);
        for (var i = 0; i + 1 < oo.length; i++) {
          var ip = segIntersect(e.p1, e.p2, oo[i], oo[i + 1]);
          if (ip) hits.push(ip);
        }
      });
      if (act === "trim") {
        if (!hits.length) { toast("交わる図形がありません", true); return; }
        hits.sort(function (x, y) { return x.t - y.t; });
        var mid = hits[Math.floor(hits.length / 2)];
        if (mid.t < 0.5) e.p1 = { x: r2(mid.x), y: r2(mid.y) }; else e.p2 = { x: r2(mid.x), y: r2(mid.y) };
        toast("交点までトリムしました");
      } else {
        var v = await dialog("延長", [{ key: "len", label: "延長量 (mm)", type: "number", value: 10 },
          { key: "side", label: "伸ばす端", type: "select", value: "p2", options: [["p2", "終点側"], ["p1", "始点側"]] }]);
        if (!v) return;
        var dx = e.p2.x - e.p1.x, dy = e.p2.y - e.p1.y, L = Math.hypot(dx, dy) || 1;
        if (v.side === "p2") e.p2 = { x: r2(e.p2.x + dx / L * v.len), y: r2(e.p2.y + dy / L * v.len) };
        else e.p1 = { x: r2(e.p1.x - dx / L * v.len), y: r2(e.p1.y - dy / L * v.len) };
        toast("線を延長しました");
      }
      skSolve(); draw(); return;
    }
    if (act === "offset") {
      if (!skClosed(e)) { toast("オフセットは閉じた図形を選択してください", true); return; }
      var v2 = await dialog("輪郭オフセット", [{ key: "dist", label: "距離 (mm、正=外側)", type: "number", value: 3 }]);
      if (!v2) return;
      var pts = skOffsetOutline(skOutline(e), v2.dist);
      var ne = { id: "sk" + (SK.seq++), kind: "polyline", pts: pts };
      SK.entities.push(ne); SK.selId = ne.id; draw();
      toast("オフセット輪郭を作りました");
      return;
    }
    if (act === "mirror") {
      var c = skCloneEntity(e, 0, 0, true);
      SK.entities.push(c); SK.selId = c.id; draw();
      toast("Y軸ミラーで複製しました");
      return;
    }
    if (act === "pattern") {
      var v3 = await dialog("パターン複製", [
        { key: "kind", label: "種類", type: "select", value: "rect", options: [["rect", "矩形（格子）"], ["polar", "円形（中心まわり）"]] },
        { key: "nx", label: "X方向の個数／円形の個数", type: "number", value: 3 },
        { key: "ny", label: "Y方向の個数", type: "number", value: 2 },
        { key: "pitch", label: "間隔 (mm)／円形の半径", type: "number", value: 30 }
      ]);
      if (!v3) return;
      var made = 0;
      if (v3.kind === "rect") {
        for (var ix = 0; ix < v3.nx; ix++) for (var iy = 0; iy < v3.ny; iy++) {
          if (!ix && !iy) continue;
          SK.entities.push(skCloneEntity(e, ix * v3.pitch, iy * v3.pitch, false)); made++;
        }
      } else {
        var o = skOutline(e), cx = 0, cy = 0;
        o.forEach(function (p) { cx += p.x; cy += p.y; }); cx /= o.length; cy /= o.length;
        for (var k = 1; k < v3.nx; k++) {
          var ang = k / v3.nx * Math.PI * 2;
          var cc = skCloneEntity(e, 0, 0, false);
          var rot = function (p) {
            var dx2 = p.x - cx, dy2 = p.y - cy;
            return { x: r2(cx + dx2 * Math.cos(ang) - dy2 * Math.sin(ang)), y: r2(cy + dx2 * Math.sin(ang) + dy2 * Math.cos(ang)) };
          };
          if (cc.p1) { cc.p1 = rot(cc.p1); cc.p2 = rot(cc.p2); }
          if (cc.pts) cc.pts = cc.pts.map(rot);
          if (cc.cx != null) { var q = rot({ x: cc.cx, y: cc.cy }); cc.cx = q.x; cc.cy = q.y; }
          SK.entities.push(cc); made++;
        }
      }
      draw(); toast("パターン複製で " + made + " 個増やしました");
      return;
    }
    if (act === "constraint") {
      var others = SK.entities.filter(function (x) { return x !== e; });
      var v4 = await dialog("拘束を追加", [
        { key: "kind", label: "種類", type: "select", value: "horizontal",
          options: [["horizontal", "水平"], ["vertical", "垂直"], ["parallel", "平行（相手図形と）"],
            ["perpendicular", "直交（相手図形と）"], ["fixed", "固定（現在位置）"],
            ["coincident", "一致（相手の始点と）"], ["distance", "距離（相手の始点まで）"]] },
        { key: "other", label: "相手図形", type: "select", value: others.length ? others[0].id : "",
          options: others.length ? others.map(function (o) { return [o.id, o.kind + " (" + o.id + ")"]; }) : [["", "（なし）"]] },
        { key: "value", label: "距離 (mm)", type: "number", value: 30 }
      ]);
      if (!v4) return;
      var cst = { kind: v4.kind, e1: e.id, i1: 0, i2: 0 };
      if (["parallel", "perpendicular", "coincident", "distance"].indexOf(v4.kind) >= 0) {
        if (!v4.other) { toast("相手図形がありません", true); return; }
        cst.e2 = v4.other;
      }
      if (v4.kind === "distance") cst.value = v4.value;
      if (v4.kind === "fixed") { var p0 = skEntityPoints(e)[0]; cst.x = p0.x; cst.y = p0.y; }
      SK.constraints.push(cst);
      skSolve(); draw();
      toast("拘束「" + v4.kind + "」を追加して解きました");
      return;
    }
  }
  function skExtrude(back) {
    var closed = SK.entities.filter(skClosed);
    if (!closed.length) { toast("閉じた図形がありません", true); return; }
    var mode = back.querySelector("#sk-ex-mode").value;
    var d1 = num(back.querySelector("#sk-ex-d1").value, 15);
    var d2 = num(back.querySelector("#sk-ex-d2").value, 10);
    var planeIdx = back.querySelector("#sk-ex-plane").value;
    var plane = planeIdx === "" ? null : constructionPlanes[parseInt(planeIdx, 10)];
    var created = [];
    try {
      closed.forEach(function (e) {
        var pts = skOutline(e);
        var shape = new Shape();
        pts.forEach(function (p, i) { if (i === 0) shape.moveTo(p.x, p.y); else shape.lineTo(p.x, p.y); });
        shape.closePath();
        var depth = d1, z0 = 0;
        if (mode === "symmetric") { depth = d1; z0 = -d1 / 2; }
        else if (mode === "twoside") { depth = d1 + d2; z0 = -d2; }
        else if (mode === "offset") { depth = d1; z0 = d2; }
        else if (mode === "through") { depth = 2000; z0 = -1000; }
        var geo = new ExtrudeGeometry(shape, { depth: Math.max(0.1, depth), bevelEnabled: false, curveSegments: 24 });
        geo.translate(0, 0, z0);
        if (plane) {
          var m = planeMatrix(plane);
          if (mode === "toplane") {
            /* 指定平面までの距離で深さを決める（スケッチ面=構築平面とみなす） */
          }
          geo.applyMatrix4(m);
        } else {
          geo.rotateX(-Math.PI / 2); /* スケッチXY→上面（Y上） */
          if (mode === "toplane") toast("構築平面を選んでください", true);
        }
        geo.computeVertexNormals();
        if (mode === "through") {
          var targets = selBodies().filter(function (n) { return !n.parentId; });
          if (!targets.length) { toast("全貫通切り取りは、対象ボディを選択してから実行してください", true); return; }
          targets.forEach(function (t) {
            var res = csgGeo(worldGeo(t), geo.clone(), SUBTRACTION);
            created.push(replaceWithWorldGeo(t, res, "_貫通切り取り"));
          });
        } else {
          var node = createCadNode({
            name: "スケッチ押し出し_" + e.kind, type: "imported", geometry: geo,
            rawGeoData: extractRawGeoData(geo), position: [0, 0, 0],
            materialKey: "anodized_blue", skipHistory: true
          });
          created.push(node);
        }
      });
      if (created.length) finishOp(created, "押し出し（" + mode + "）で " + created.length + " ボディ作りました");
    } catch (err) {
      console.error(err); toast("押し出しに失敗しました: " + err.message, true);
    }
  }
  function exportSketchSVG() {
    var ents = SK.entities.length ? SK.entities : (sketchPoints.length >= 2 ?
      [{ kind: "polyline", pts: sketchPoints }] : []);
    if (!ents.length) { toast("スケッチが空です", true); return; }
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    ents.forEach(function (e) { skOutline(e).forEach(function (p) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }); });
    var w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
    var paths = ents.map(function (e) {
      var o = skOutline(e);
      var d = o.map(function (p, i) { return (i === 0 ? "M" : "L") + r2(p.x - minX) + "," + r2(maxY - p.y); }).join(" ") + (skClosed(e) ? " Z" : "");
      return '<path d="' + d + '" fill="none" stroke="' + (e.kind === "construction" ? "#888" : "#000") +
        '" stroke-width="0.3"' + (e.kind === "construction" ? ' stroke-dasharray="2,2"' : "") + "/>";
    }).join("\n");
    var svg = '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + r2(w) +
      'mm" height="' + r2(h) + 'mm" viewBox="0 0 ' + r2(w) + " " + r2(h) + '">\n' + paths + "\n</svg>\n";
    downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "sketch-draft.svg");
    toast("SVG下書きを実寸（" + r2(w) + "×" + r2(h) + "mm）で出力しました");
  }
  function parseSketchDXF(text) {
    var lines = String(text).split(/\r?\n/), pairs = [], i;
    for (i = 0; i + 1 < lines.length; i += 2)
      pairs.push([lines[i].trim(), lines[i + 1].trim()]);
    var hasEntities = pairs.some(function (pr, j) {
      return pr[0] === "0" && pr[1] === "SECTION" && pairs[j + 1] &&
        pairs[j + 1][0] === "2" && pairs[j + 1][1] === "ENTITIES";
    });
    var section = hasEntities ? null : "ENTITIES", pendingSection = false;
    var ents = [], cur = null;
    function flush() { if (cur) { ents.push(cur); cur = null; } }
    pairs.forEach(function (pr) {
      var code = pr[0], val = pr[1];
      if (code === "0") {
        flush();
        if (val === "SECTION") pendingSection = true;
        else if (val === "ENDSEC") section = null;
        else if (section === "ENTITIES") {
          if (val === "LINE") cur = { kind: "line", p1: {}, p2: {} };
          else if (val === "CIRCLE") cur = { kind: "circle", cx: 0, cy: 0, r: 0 };
          else if (val === "ARC") cur = { kind: "arc", cx: 0, cy: 0, r: 0, a1: 0, a2: Math.PI / 2 };
          else if (val === "LWPOLYLINE") cur = { kind: "polyline", pts: [], _x: null };
        }
      } else if (pendingSection && code === "2") {
        section = val; pendingSection = false;
      } else if (cur) {
        var n = parseFloat(val);
        if (code === "8") cur.layer = val;
        else if (cur.kind === "line") {
          if (code === "10") cur.p1.x = n; else if (code === "20") cur.p1.y = n;
          else if (code === "11") cur.p2.x = n; else if (code === "21") cur.p2.y = n;
        } else if (cur.kind === "circle" || cur.kind === "arc") {
          if (code === "10") cur.cx = n; else if (code === "20") cur.cy = n;
          else if (code === "40") cur.r = n;
          else if (code === "50") cur.a1 = n * Math.PI / 180;
          else if (code === "51") cur.a2 = n * Math.PI / 180;
        } else if (cur.kind === "polyline") {
          if (code === "10") cur._x = n;
          else if (code === "20" && cur._x != null) {
            cur.pts.push({ x: cur._x, y: n }); cur._x = null;
          }
        }
      }
    });
    flush();
    return ents.filter(function (e) {
      if (e.kind === "line")
        return [e.p1.x, e.p1.y, e.p2.x, e.p2.y].every(isFinite);
      if (e.kind === "circle" || e.kind === "arc")
        return [e.cx, e.cy, e.r].every(isFinite) && e.r > 0;
      return e.kind !== "polyline" || e.pts.length >= 2;
    });
  }
  function shiftSketchEntity(e, dx, dy) {
    if (e.p1) { e.p1 = { x: e.p1.x + dx, y: e.p1.y + dy };
      e.p2 = { x: e.p2.x + dx, y: e.p2.y + dy }; }
    if (e.pts) e.pts = e.pts.map(function (pt) { return { x: pt.x + dx, y: pt.y + dy }; });
    if (e.cx != null) { e.cx += dx; e.cy += dy; }
    return e;
  }
  function importSketchDXF(done) {
    var inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".dxf";
    inp.addEventListener("change", function () {
      var f = inp.files[0]; if (!f) return;
      f.text().then(function (text) {
        var ents = parseSketchDXF(text);
        ents.forEach(function (e) { e.id = "sk" + (SK.seq++); SK.entities.push(e); });
        fitSketch();
        toast("DXFから " + ents.length + " 図形を取り込みました（全体表示）");
        if (done) done();
      });
    });
    inp.click();
  }
  /* 本体の「インポート」から: 原点寄せしてスケッチ拡張へ入れ、全体表示で開く */
  function importDxfText(text) {
    var ents = parseSketchDXF(text);
    if (!ents.length) return 0;
    var bounds = fitSketch(ents);
    var dx = bounds ? -bounds.cx : 0, dy = bounds ? -bounds.cy : 0;
    ents.forEach(function (e) {
      shiftSketchEntity(e, dx, dy);
      e.id = "sk" + (SK.seq++);
    });
    SK.entities = ents; SK.constraints = []; SK.selId = null; SK.pending = null;
    fitSketch();
    if (typeof sketchPoints !== "undefined") {
      var pts = [];
      ents.forEach(function (e) {
        if (e.kind === "line") pts.push({ x: e.p1.x, y: e.p1.y }, { x: e.p2.x, y: e.p2.y });
        else skOutline(e).forEach(function (pt) { pts.push({ x: pt.x, y: pt.y }); });
      });
      sketchPoints = pts;
      if (typeof sketchRange !== "undefined")
        sketchRange = Math.max(50, SK.range);
      if (typeof drawSketchCanvas === "function") drawSketchCanvas();
    }
    if (typeof switchLeftTab === "function") switchLeftTab("sketch");
    sketchStudio();
    toast("DXFの図形 " + ents.length +
      " 件をスケッチ拡張に取り込みました（中心を原点へ寄せて全体表示）");
    return ents.length;
  }

  /* ---------- 構築平面（8） ---------- */
  var constructionPlanes = [];
  var planeGroup = null;
  try { constructionPlanes = JSON.parse(localStorage.getItem("oekaki128_planes") || "[]"); } catch (e) { constructionPlanes = []; }
  function savePlanes() { try { localStorage.setItem("oekaki128_planes", JSON.stringify(constructionPlanes)); } catch (e) {} }
  function planeBasis(p) {
    var n = new Vector3(p.normal[0], p.normal[1], p.normal[2]).normalize();
    var ref = Math.abs(n.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
    var u = new Vector3().crossVectors(ref, n).normalize();
    var v = new Vector3().crossVectors(n, u).normalize();
    return { n: n, u: u, v: v, o: new Vector3(p.origin[0], p.origin[1], p.origin[2]) };
  }
  function planeMatrix(p) {
    var b = planeBasis(p);
    var m = new Matrix4();
    m.makeBasis(b.u, b.v, b.n);
    m.setPosition(b.o);
    return m;
  }
  function drawPlanes() {
    if (planeGroup) { scene.remove(planeGroup); planeGroup = null; }
    planeGroup = new Group();
    constructionPlanes.forEach(function (p) {
      if (p.visible === false) return;
      var b = planeBasis(p);
      var geo = new PlaneGeometry(160, 160);
      var mesh = new Mesh(geo, new MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: DoubleSide, depthWrite: false }));
      mesh.position.copy(b.o);
      mesh.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(b.u, b.v, b.n));
      planeGroup.add(mesh);
      var edge = new LineSegments(new EdgesGeometry(geo), new LineBasicMaterial({ color: 0x38bdf8 }));
      edge.position.copy(mesh.position); edge.quaternion.copy(mesh.quaternion);
      planeGroup.add(edge);
    });
    scene.add(planeGroup);
  }
  async function constructionPlaneDialog() {
    var listHtml = constructionPlanes.length ?
      "<table><tr><th>名前</th><th>原点</th><th>法線</th><th>表示</th><th></th></tr>" +
      constructionPlanes.map(function (p, i) {
        return "<tr><td>" + esc(p.name) + "</td><td>" + p.origin.map(r2).join(", ") + "</td><td>" +
          p.normal.map(r2).join(", ") + '</td><td><input type="checkbox" data-pvis="' + i + '"' + (p.visible === false ? "" : " checked") +
          '></td><td><button data-pdel="' + i + '">削除</button></td></tr>';
      }).join("") + "</table>" : '<div class="i128-note">構築平面はまだありません</div>';
    var v = await dialog("構築平面", [
      { key: "kind", label: "作り方", type: "select", value: "xy",
        options: [["xy", "XY平面（Zオフセット）"], ["xz", "XZ平面（Yオフセット）"], ["yz", "YZ平面（Xオフセット）"],
          ["face", "選択ボディの上面から"], ["points", "3点定義"]] },
      { key: "offset", label: "オフセット (mm)", type: "number", value: 20 },
      { key: "name", label: "名前", type: "text", value: "平面" + (constructionPlanes.length + 1) },
      { key: "pts", label: "3点（x,y,z を ; 区切り）", type: "text", value: "0,0,0; 50,0,0; 0,0,50" }
    ], { bodyHtml: listHtml, okLabel: "追加", note: "構築平面はスケッチ押し出し・分割・ミラーの基準に使えます。",
      onOpen: function (back) {
        back.querySelectorAll("[data-pvis]").forEach(function (cb) {
          cb.addEventListener("change", function () {
            constructionPlanes[parseInt(cb.dataset.pvis, 10)].visible = cb.checked;
            savePlanes(); drawPlanes();
          });
        });
        back.querySelectorAll("[data-pdel]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            constructionPlanes.splice(parseInt(btn.dataset.pdel, 10), 1);
            savePlanes(); drawPlanes(); back.remove(); constructionPlaneDialog();
          });
        });
      } });
    if (!v) return;
    var p = { name: v.name || "平面", visible: true, origin: [0, 0, 0], normal: [0, 1, 0] };
    if (v.kind === "xy") { p.origin = [0, 0, v.offset]; p.normal = [0, 0, 1]; }
    else if (v.kind === "xz") { p.origin = [0, v.offset, 0]; p.normal = [0, 1, 0]; }
    else if (v.kind === "yz") { p.origin = [v.offset, 0, 0]; p.normal = [1, 0, 0]; }
    else if (v.kind === "face") {
      var sel = selBodies().filter(function (n) { return !n.parentId; });
      if (!sel.length) { toast("ボディを選択してください", true); return; }
      var bb = nodeBBox(sel[0]);
      p.origin = [(bb.min.x + bb.max.x) / 2, bb.max.y + v.offset, (bb.min.z + bb.max.z) / 2];
      p.normal = [0, 1, 0];
    } else if (v.kind === "points") {
      var ps = v.pts.split(";").map(function (s) { return s.split(",").map(function (x) { return num(x, 0); }); });
      if (ps.length < 3 || ps.some(function (q) { return q.length < 3; })) { toast("3点の形式が違います", true); return; }
      var a = new Vector3(ps[0][0], ps[0][1], ps[0][2]);
      var b2 = new Vector3(ps[1][0], ps[1][1], ps[1][2]);
      var c2 = new Vector3(ps[2][0], ps[2][1], ps[2][2]);
      var n = new Vector3().crossVectors(b2.clone().sub(a), c2.clone().sub(a));
      if (n.length() < 1e-9) { toast("3点が一直線です", true); return; }
      n.normalize();
      p.origin = [a.x, a.y, a.z]; p.normal = [n.x, n.y, n.z];
    }
    constructionPlanes.push(p); savePlanes(); drawPlanes();
    toast("構築平面「" + p.name + "」を追加しました");
  }

  /* ---------- 穴あけ（7） ---------- */
  var TAP_DRILL = { M3: 2.5, M4: 3.3, M5: 4.2, M6: 5.0, M8: 6.8, M10: 8.5, M12: 10.2 };
  async function holeDialog() {
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (sel.length !== 1) { toast("穴をあけるボディを1つ選択してください", true); return; }
    var node = sel[0], bb = nodeBBox(node);
    var cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    var v = await dialog("穴あけ", [
      { key: "kind", label: "種類", type: "select", value: "through",
        options: [["through", "通し穴"], ["blind", "止まり穴"], ["counterbore", "ざぐり（座ぐり）"],
          ["countersink", "皿もみ"], ["tap", "ねじ下穴（径は自動表）"]] },
      { key: "dia", label: "穴径 (mm)", type: "number", value: 6 },
      { key: "thread", label: "ねじ（下穴用）", type: "select", value: "M6",
        options: Object.keys(TAP_DRILL).map(function (k) { return [k, k + " → 下穴 φ" + TAP_DRILL[k]]; }) },
      { key: "depth", label: "深さ (mm、止まり穴)", type: "number", value: 10 },
      { key: "cbDia", label: "ざぐり径／皿径 (mm)", type: "number", value: 11 },
      { key: "cbDepth", label: "ざぐり深さ (mm)", type: "number", value: 4 },
      { key: "axis", label: "方向", type: "select", value: "y",
        options: [["y", "上から（Y方向）"], ["x", "横から（X方向）"], ["z", "手前から（Z方向）"]] },
      { key: "pos", label: "位置（中心からのずれ x,z を ; 区切りで複数）", type: "text", value: "0,0" }
    ], { note: "対象: " + esc(node.name) + "　上面中心 (" + r2(cx) + ", " + r2(bb.max.y) + ", " + r2(cz) + ")" });
    if (!v) return;
    var dia = v.kind === "tap" ? TAP_DRILL[v.thread] : v.dia;
    var positions = v.pos.split(";").map(function (s) {
      var q = s.split(","); return [num(q[0], 0), num(q[1], 0)];
    });
    var size = bb.getSize(new Vector3());
    var span = Math.max(size.x, size.y, size.z) + 100;
    var tools = null;
    var center = bb.getCenter(new Vector3());
    positions.forEach(function (pos) {
      var parts = [];
      if (v.kind === "through") {
        parts.push({ geo: new CylinderGeometry(dia / 2, dia / 2, span, 40), mode: "center" });
      } else {
        var mainLen = (v.kind === "blind" || v.kind === "tap") ? v.depth : span;
        parts.push({ geo: new CylinderGeometry(dia / 2, dia / 2, mainLen, 40), mode: "entry", len: mainLen });
        if (v.kind === "counterbore") {
          parts.push({ geo: new CylinderGeometry(v.cbDia / 2, v.cbDia / 2, v.cbDepth, 40), mode: "entry", len: v.cbDepth });
        } else if (v.kind === "countersink") {
          var coneH = Math.max(0.5, (v.cbDia - dia) / 2);
          /* 円柱の上端が入口側: 入口が広く奥が細い円錐 */
          parts.push({ geo: new CylinderGeometry(v.cbDia / 2, dia / 2, coneH, 40), mode: "entry", len: coneH });
        }
      }
      parts.forEach(function (part) {
        var g = part.geo;
        if (v.axis === "y") {
          var cy = part.mode === "center" ? center.y : bb.max.y - part.len / 2;
          g.translate(cx + pos[0], cy, cz + pos[1]);
        } else if (v.axis === "x") {
          g.rotateZ(Math.PI / 2); /* +Y が -X を向く: 上端が入口(最大X)側 */
          var cxx = part.mode === "center" ? center.x : bb.max.x - part.len / 2;
          g.translate(cxx, center.y + pos[1], cz + pos[0]);
        } else {
          g.rotateX(Math.PI / 2); /* +Y が +Z を向く: 上端が入口(最大Z)側 */
          var czz = part.mode === "center" ? center.z : bb.max.z - part.len / 2;
          g.translate(cx + pos[0], center.y + pos[1], czz);
        }
        tools = tools ? csgGeo(tools, g, ADDITION) : g;
      });
    });
    try {
      var res = csgGeo(worldGeo(node), tools, SUBTRACTION);
      var created = replaceWithWorldGeo(node, res, "_穴あけ");
      finishOp(created, "φ" + dia + " の穴を " + positions.length + " 個あけました");
    } catch (err) { console.error(err); toast("穴あけに失敗しました: " + err.message, true); }
  }

  /* ---------- ボディ分割（9） ---------- */
  async function splitDialog() {
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (sel.length !== 1) { toast("分割するボディを1つ選択してください", true); return; }
    var planeOpts = [["xz0", "XZ平面（Y=オフセット）"], ["xy0", "XY平面（Z=オフセット）"], ["yz0", "YZ平面（X=オフセット）"]]
      .concat(constructionPlanes.map(function (p, i) { return ["cp" + i, "構築平面: " + p.name]; }));
    var v = await dialog("ボディ分割", [
      { key: "plane", label: "分割平面", type: "select", value: "xz0", options: planeOpts },
      { key: "offset", label: "オフセット (mm)", type: "number", value: 0 }
    ]);
    if (!v) return;
    var node = sel[0];
    var p;
    if (v.plane === "xz0") p = { origin: [0, v.offset, 0], normal: [0, 1, 0] };
    else if (v.plane === "xy0") p = { origin: [0, 0, v.offset], normal: [0, 0, 1] };
    else if (v.plane === "yz0") p = { origin: [v.offset, 0, 0], normal: [1, 0, 0] };
    else p = constructionPlanes[parseInt(v.plane.slice(2), 10)];
    var b = planeBasis(p);
    var bb = nodeBBox(node), size = bb.getSize(new Vector3());
    var span = Math.max(size.x, size.y, size.z) * 3 + 200;
    function half(sign) {
      var g = new BoxGeometry(span, span, span);
      var m = new Matrix4().makeBasis(b.u, b.v, b.n);
      g.applyMatrix4(m);
      var center = b.o.clone().add(b.n.clone().multiplyScalar(sign * span / 2));
      g.translate(center.x, center.y, center.z);
      return g;
    }
    try {
      var wg = worldGeo(node);
      var gA = csgGeo(wg.clone(), half(1), INTERSECTION);
      var gB = csgGeo(wg.clone(), half(-1), INTERSECTION);
      var vA = geoVolume(gA), vB = geoVolume(gB);
      if (vA < 1 || vB < 1) { toast("分割平面がボディを横切っていません", true); return; }
      var name = node.name, matKey = node.materialKey;
      var col = "#" + node.mesh.material.color.getHexString();
      deleteNodeRecursive(node.id, true);
      var nA = createCadNode({ name: name + "_分割A", type: "imported", geometry: gA, rawGeoData: extractRawGeoData(gA),
        position: [0, 0, 0], materialKey: matKey, customColor: col, skipHistory: true });
      var nB = createCadNode({ name: name + "_分割B", type: "imported", geometry: gB, rawGeoData: extractRawGeoData(gB),
        position: [0, 0, 0], materialKey: matKey, customColor: col, skipHistory: true });
      finishOp([nA, nB], "2つのボディに分割しました（体積 " + r2(vA / 1000) + " / " + r2(vB / 1000) + " cm³）");
    } catch (err) { console.error(err); toast("分割に失敗しました: " + err.message, true); }
  }

  /* ---------- シェル開口面指定（10） ---------- */
  async function shellOpenDialog() {
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (sel.length !== 1) { toast("シェル化するボディを1つ選択してください", true); return; }
    var v = await dialog("シェル（開口面指定）", [
      { key: "wall", label: "肉厚 (mm)", type: "number", value: 2 },
      { key: "dir", label: "開口方向", type: "select", value: "top",
        options: [["top", "上面を開く"], ["bottom", "下面を開く"], ["front", "手前面を開く"],
          ["back", "奥面を開く"], ["left", "左面を開く"], ["right", "右面を開く"], ["none", "開口なし（中空）"]] }
    ]);
    if (!v) return;
    var node = sel[0], bb = nodeBBox(node), size = bb.getSize(new Vector3());
    var center = bb.getCenter(new Vector3());
    var dirs = { top: [0, 1, 0], bottom: [0, -1, 0], front: [0, 0, 1], back: [0, 0, -1], left: [-1, 0, 0], right: [1, 0, 0], none: [0, 0, 0] };
    var d = dirs[v.dir];
    var inner = worldGeo(node);
    var sx = Math.max(0.01, (size.x - v.wall * 2) / size.x);
    var sy = Math.max(0.01, (size.y - v.wall * 2) / size.y);
    var sz = Math.max(0.01, (size.z - v.wall * 2) / size.z);
    var m = new Matrix4()
      .makeTranslation(center.x, center.y, center.z)
      .multiply(new Matrix4().makeScale(sx, sy, sz))
      .multiply(new Matrix4().makeTranslation(-center.x, -center.y, -center.z));
    inner.applyMatrix4(m);
    /* 開口方向へ肉厚分ずらして、その面を突き抜けさせる */
    inner.translate(d[0] * v.wall * 1.5, d[1] * v.wall * 1.5, d[2] * v.wall * 1.5);
    try {
      var res = csgGeo(worldGeo(node), inner, SUBTRACTION);
      var created = replaceWithWorldGeo(node, res, "_シェル");
      finishOp(created, "肉厚" + v.wall + "mmでシェル化しました（開口: " + v.dir + "）");
    } catch (err) { console.error(err); toast("シェル化に失敗しました: " + err.message, true); }
  }

  /* ---------- 辺選択フィレット／面取り（11） ---------- */
  function boxEdges(w, h, d) {
    var x = w / 2, y = h / 2, z = d / 2, edges = [];
    [[-x, -z], [x, -z], [x, z], [-x, z]].forEach(function (c, i) {
      edges.push({ name: "縦辺" + (i + 1), axis: "y", at: [c[0], 0, c[1]], len: h, sx: Math.sign(c[0]), sz: Math.sign(c[1]) });
    });
    [[-y, -z], [y, -z], [y, z], [-y, z]].forEach(function (c, i) {
      edges.push({ name: "横辺X" + (i + 1), axis: "x", at: [0, c[0], c[1]], len: w, sy: Math.sign(c[0]), sz: Math.sign(c[1]) });
    });
    [[-x, -y], [x, -y], [x, y], [-x, y]].forEach(function (c, i) {
      edges.push({ name: "横辺Z" + (i + 1), axis: "z", at: [c[0], c[1], 0], len: d, sx: Math.sign(c[0]), sy: Math.sign(c[1]) });
    });
    return edges;
  }
  function edgeTool(edge, size, kind) {
    /* 辺に沿った工具ソリッド（ローカル座標、辺の角を削る） */
    var r = size, len = edge.len + 2;
    var g;
    if (kind === "fillet") {
      var strip = new BoxGeometry(r, len, r);
      var cyl = new CylinderGeometry(r, r, len + 2, 32);
      cyl.translate(-r / 2, 0, -r / 2);
      g = csgGeo(strip, cyl, SUBTRACTION);
      /* 工具の内側の角が円弧中心になるよう配置する前提で、原点=辺の位置 */
      g.translate(r / 2, 0, r / 2);
    } else {
      var shape = new Shape();
      shape.moveTo(0, 0); shape.lineTo(r, 0); shape.lineTo(0, r); shape.closePath();
      g = new ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
      g.translate(0, 0, -len / 2);
      g.rotateX(-Math.PI / 2); /* 押し出し方向をYへ、断面はXZ */
      g.applyMatrix4(new Matrix4().makeScale(1, 1, -1)); /* 断面を+X/+Z象限へそろえる */
    }
    /* 工具断面は +X/+Z 象限にある。辺の符号に合わせて反転 */
    var fx = edge.sx != null ? edge.sx : 1;
    var fz = edge.sz != null ? edge.sz : 1;
    if (edge.axis === "y") {
      g.applyMatrix4(new Matrix4().makeScale(-fx, 1, -fz)); /* 内側へ向ける */
      g.translate(edge.at[0], 0, edge.at[2]);
    } else if (edge.axis === "x") {
      g.rotateZ(Math.PI / 2); /* Y軸方向の工具をX軸方向へ */
      g.applyMatrix4(new Matrix4().makeScale(1, -edge.sy, -fz));
      g.translate(0, edge.at[1], edge.at[2]);
    } else {
      g.rotateX(Math.PI / 2);
      g.applyMatrix4(new Matrix4().makeScale(-fx, edge.sy, 1));
      g.translate(edge.at[0], edge.at[1], 0);
    }
    g.computeVertexNormals();
    return g;
  }
  async function edgeFilletDialog() {
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (sel.length !== 1) { toast("辺を加工するボディを1つ選択してください", true); return; }
    var node = sel[0];
    var isBox = node.type === "box";
    var isExtrude = node.type === "extrude" && node.rawGeoData && node.rawGeoData.points;
    if (!isBox && !isExtrude) {
      infoDialog("辺選択フィレット／面取り",
        '<div class="i128-note">辺の個別選択に対応しているのは「直方体」と「スケッチ押し出し」です。<br>' +
        "選択中のボディ（" + esc(node.name) + " / " + esc(node.type) + "）は対象外のため、加工できません（赤表示の対象）。<br>" +
        "全体への丸みは既存の「フィレット／面取り」ボタンを使ってください。</div>");
      return;
    }
    var edges, bad = [];
    if (isBox) {
      edges = boxEdges(node.params.width, node.params.height, node.params.depth);
    } else {
      var pts = node.rawGeoData.points, depth = node.params.depth || 15;
      edges = pts.map(function (p, i) {
        var prev = pts[(i + pts.length - 1) % pts.length], next = pts[(i + 1) % pts.length];
        var cross = (p.x - prev.x) * (next.y - p.y) - (p.y - prev.y) * (next.x - p.x);
        var area = 0;
        for (var k = 0; k < pts.length; k++) { var a = pts[k], b = pts[(k + 1) % pts.length]; area += a.x * b.y - b.x * a.y; }
        var convex = (area >= 0) === (cross >= 0);
        return { name: "縦辺" + (i + 1) + " (" + r2(p.x) + ", " + r2(p.y) + ")", axis: "y",
          at: [p.x, 0, p.y], len: depth, sx: 1, sz: 1, vertex: i, convex: convex };
      });
      bad = edges.filter(function (e) { return !e.convex; });
    }
    var listHtml = '<div class="i128-note">加工する辺にチェックを入れてください。' +
      (bad.length ? '<span class="i128-red">赤い辺は凹角のため加工不可です。</span>' : "") + "</div>" +
      edges.map(function (e, i) {
        var dis = e.convex === false;
        return '<label style="' + (dis ? "color:#f87171" : "") + '">' + esc(e.name) +
          '<input type="checkbox" data-edge="' + i + '"' + (dis ? " disabled" : "") + "></label>";
      }).join("");
    var v = await dialog("辺選択フィレット／面取り", [
      { key: "kind", label: "種類", type: "select", value: "fillet", options: [["fillet", "フィレット（丸み）"], ["chamfer", "面取り"]] },
      { key: "size", label: "半径／距離 (mm)", type: "number", value: 3 }
    ], { bodyHtml: listHtml, okLabel: "加工する",
      onOk: function (out, back) {
        out.edges = Array.prototype.map.call(back.querySelectorAll("[data-edge]:checked"), function (cb) { return parseInt(cb.dataset.edge, 10); });
        if (!out.edges.length) { toast("辺を1つ以上選んでください", true); return false; }
      } });
    if (!v) return;
    try {
      var result = worldGeo(node);
      node.mesh.updateMatrixWorld(true);
      v.edges.forEach(function (ei) {
        var tool;
        if (isBox) {
          tool = edgeTool(edges[ei], v.size, v.kind);
          tool.applyMatrix4(node.mesh.matrixWorld);
        } else {
          tool = extrudeVertexTool(node, edges[ei].vertex, v.size, v.kind);
        }
        result = csgGeo(result, tool, SUBTRACTION);
      });
      var created = replaceWithWorldGeo(node, result, v.kind === "fillet" ? "_辺フィレット" : "_辺面取り");
      finishOp(created, v.edges.length + " 本の辺を加工しました");
    } catch (err) { console.error(err); toast("辺加工に失敗しました: " + err.message, true); }
  }
  function extrudeVertexTool(node, vi, size, kind) {
    var pts = node.rawGeoData.points;
    var p = pts[vi], prev = pts[(vi + pts.length - 1) % pts.length], next = pts[(vi + 1) % pts.length];
    var depth = node.params.depth || 15;
    function unit(a, b) { var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; return { x: dx / L, y: dy / L }; }
    var u1 = unit(p, prev), u2 = unit(p, next);
    var a1 = { x: p.x + u1.x * size, y: p.y + u1.y * size };
    var a2 = { x: p.x + u2.x * size, y: p.y + u2.y * size };
    var shape = new Shape();
    shape.moveTo(p.x, p.y); shape.lineTo(a1.x, a1.y);
    if (kind === "fillet") {
      /* 円弧の中心は二等分線方向 */
      var bis = { x: u1.x + u2.x, y: u1.y + u2.y };
      var bl = Math.hypot(bis.x, bis.y) || 1; bis.x /= bl; bis.y /= bl;
      var cosHalf = Math.abs(bis.x * u1.x + bis.y * u1.y) || 0.5;
      var centerDist = size / Math.max(0.2, Math.sqrt(1 - cosHalf * cosHalf));
      var c = { x: p.x + bis.x * centerDist, y: p.y + bis.y * centerDist };
      var mid = { x: c.x - bis.x * size, y: c.y - bis.y * size };
      shape.quadraticCurveTo(mid.x, mid.y, a2.x, a2.y);
    } else {
      shape.lineTo(a2.x, a2.y);
    }
    shape.closePath();
    var geo = new ExtrudeGeometry(shape, { depth: depth + 4, bevelEnabled: false, curveSegments: 16 });
    if (node.params.plane === "xz") {
      geo.translate(0, 0, -2);
    } else {
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, -2, 0);
    }
    /* 本体ジオメトリは center() 済み。輪郭中心ぶんずらす */
    var bb = new Box3();
    pts.forEach(function (q) { bb.expandByPoint(new Vector3(q.x, q.y, 0)); });
    var cxy = bb.getCenter(new Vector3());
    if (node.params.plane === "xz") geo.translate(-cxy.x, -cxy.y, -(depth) / 2);
    else geo.translate(-cxy.x, -(depth) / 2 + 2, cxy.y);
    node.mesh.updateMatrixWorld(true);
    geo.applyMatrix4(node.mesh.matrixWorld);
    geo.computeVertexNormals();
    return geo;
  }

  /* ---------- 文字フォント選択と彫刻（12） ---------- */
  var FONT_STACKS = {
    gothic: '"Hiragino Kaku Gothic ProN","Yu Gothic",Meiryo,sans-serif',
    mincho: '"Hiragino Mincho ProN","Yu Mincho","MS PMincho",serif',
    rounded: '"Hiragino Maru Gothic ProN","Yu Gothic",Meiryo,sans-serif',
    mono: '"SF Mono",Consolas,"Courier New",monospace',
    serif: 'Georgia,"Times New Roman",serif'
  };
  function textGeometry128(text, size, thickness, fontKey) {
    var S = 10;
    var cv = document.createElement("canvas");
    var font = "700 " + Math.round(size * S) + "px " + (FONT_STACKS[fontKey] || FONT_STACKS.gothic);
    var g0 = cv.getContext("2d"); g0.font = font;
    cv.width = Math.min(4096, Math.max(8, Math.ceil(g0.measureText(text).width) + 16));
    cv.height = Math.ceil(size * S * 1.6) + 16;
    var g = cv.getContext("2d");
    g.font = font; g.fillStyle = "#ffffff"; g.textBaseline = "middle";
    g.fillText(text, 8, cv.height / 2);
    var img = g.getImageData(0, 0, cv.width, cv.height).data;
    var alpha = new Uint8Array(cv.width * cv.height);
    for (var i = 0; i < alpha.length; i++) alpha[i] = img[i * 4 + 3];
    var loops = nxTextLoopsClassify(nxTextTrace(alpha, cv.width, cv.height, 128))
      .filter(function (l) { return Math.abs(l.area) >= 3; });
    if (!loops.length) return null;
    var cx = cv.width / 2, cy = cv.height / 2;
    function toVec(pts) {
      return nxTextSimplify(pts, 1.0).map(function (p) { return new Vector2((p[0] - cx) / S, (cy - p[1]) / S); });
    }
    var outers = loops.filter(function (l) { return l.depth % 2 === 0; });
    var shapes = outers.map(function (o) {
      var sh = new Shape();
      sh.setFromPoints(toVec(o.pts));
      sh.closePath();
      return sh;
    });
    loops.filter(function (l) { return l.depth % 2 === 1; }).forEach(function (hole) {
      var best = -1, bestArea = Infinity;
      outers.forEach(function (o, idx) {
        if (nxTextPointInPoly(hole.pts[0][0], hole.pts[0][1], o.pts) && Math.abs(o.area) < bestArea) {
          bestArea = Math.abs(o.area); best = idx;
        }
      });
      if (best >= 0) {
        var path = new Path();
        path.setFromPoints(toVec(hole.pts));
        path.closePath();
        shapes[best].holes.push(path);
      }
    });
    var geo = new ExtrudeGeometry(shapes, { depth: thickness, bevelEnabled: false, curveSegments: 6 });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }
  async function textDialog() {
    var v = await dialog("文字（フォント選択・彫刻）", [
      { key: "text", label: "文字", type: "text", value: "造形" },
      { key: "font", label: "フォント", type: "select", value: "gothic",
        options: [["gothic", "ゴシック"], ["mincho", "明朝"], ["rounded", "丸ゴシック"], ["mono", "等幅"], ["serif", "セリフ（英字）"]] },
      { key: "size", label: "文字サイズ (mm)", type: "number", value: 20 },
      { key: "thickness", label: "厚み／彫り深さ (mm)", type: "number", value: 3 },
      { key: "mode", label: "方式", type: "select", value: "raised",
        options: [["raised", "浮き文字（新規ボディ）"], ["engrave", "彫刻（選択ボディ上面を切り取り）"]] }
    ], { note: "フォントは端末に入っている書体を使います。彫刻は対象ボディを選択してから。" });
    if (!v || !v.text) return;
    var geo = textGeometry128(v.text, v.size, v.thickness, v.font);
    if (!geo) { toast("文字の形を作れませんでした", true); return; }
    if (v.mode === "raised") {
      var node = createCadNode({ name: "文字_" + v.text, type: "imported", geometry: geo,
        rawGeoData: extractRawGeoData(geo), position: [0, v.thickness / 2, 0],
        materialKey: "brass", skipHistory: true });
      finishOp(node, "文字ボディを作りました");
    } else {
      var sel = selBodies().filter(function (n) { return !n.parentId; });
      if (sel.length !== 1) { toast("彫刻するボディを1つ選択してください", true); return; }
      var bb = nodeBBox(sel[0]);
      var cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
      geo.translate(cx, bb.max.y - v.thickness / 2 + 0.5, cz);
      try {
        var res = csgGeo(worldGeo(sel[0]), geo, SUBTRACTION);
        var created = replaceWithWorldGeo(sel[0], res, "_彫刻");
        finishOp(created, "文字を彫刻しました");
      } catch (err) { console.error(err); toast("彫刻に失敗しました: " + err.message, true); }
    }
  }

  /* ---------- 面合わせ・同軸・距離合わせ（13） ---------- */
  async function mateDialog() {
    var tops = topBodies();
    if (tops.length < 2) { toast("ボディが2つ以上必要です", true); return; }
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    var opts = tops.map(function (n) { return [n.id, n.name]; });
    var faceOpts = [["top", "上面"], ["bottom", "下面"], ["front", "手前面"], ["back", "奥面"], ["left", "左面"], ["right", "右面"]];
    var v = await dialog("合わせ（面・同軸・距離）", [
      { key: "kind", label: "種類", type: "select", value: "face",
        options: [["face", "面合わせ"], ["coaxial", "同軸合わせ"], ["distance", "距離指定合わせ"]] },
      { key: "fixed", label: "固定側ボディ", type: "select", value: sel[0] ? sel[0].id : tops[0].id, options: opts },
      { key: "moving", label: "動かすボディ", type: "select", value: sel[1] ? sel[1].id : tops[1].id, options: opts },
      { key: "faceFixed", label: "固定側の面", type: "select", value: "top", options: faceOpts },
      { key: "faceMoving", label: "動かす側の面", type: "select", value: "bottom", options: faceOpts },
      { key: "axis", label: "同軸の軸", type: "select", value: "y", options: [["y", "Y軸"], ["x", "X軸"], ["z", "Z軸"]] },
      { key: "offset", label: "オフセット／距離 (mm)", type: "number", value: 0 },
      { key: "angle", label: "面内角度 (度、面合わせ)", type: "number", value: 0 }
    ], { note: "面は各ボディの外形（バウンディングボックス）の面で合わせます。" });
    if (!v) return;
    var fixed = findNodeById(v.fixed), moving = findNodeById(v.moving);
    if (!fixed || !moving || fixed === moving) { toast("別の2ボディを選んでください", true); return; }
    var fb = nodeBBox(fixed), mb = nodeBBox(moving);
    var fc = fb.getCenter(new Vector3()), mc = mb.getCenter(new Vector3());
    var delta = new Vector3();
    if (v.kind === "face") {
      var faceVal = function (bb, face) {
        return { top: bb.max.y, bottom: bb.min.y, front: bb.max.z, back: bb.min.z, left: bb.min.x, right: bb.max.x }[face];
      };
      var axisOf = function (face) { return (face === "top" || face === "bottom") ? "y" : (face === "front" || face === "back") ? "z" : "x"; };
      var axF = axisOf(v.faceFixed), axM = axisOf(v.faceMoving);
      if (axF !== axM) { toast("同じ方向の面同士を選んでください（例: 上面と下面）", true); return; }
      delta[axF] = faceVal(fb, v.faceFixed) - faceVal(mb, v.faceMoving) + v.offset;
      ["x", "y", "z"].forEach(function (a) { if (a !== axF) delta[a] = fc[a] - mc[a]; });
      if (v.angle) {
        var rotAxis = axF === "y" ? new Vector3(0, 1, 0) : axF === "z" ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
        moving.mesh.rotateOnWorldAxis(rotAxis, v.angle * Math.PI / 180);
        moving.mesh.updateMatrixWorld(true);
        mb = nodeBBox(moving); mc = mb.getCenter(new Vector3());
        delta.set(0, 0, 0);
        delta[axF] = faceVal(fb, v.faceFixed) - faceVal(mb, v.faceMoving) + v.offset;
        ["x", "y", "z"].forEach(function (a) { if (a !== axF) delta[a] = fc[a] - mc[a]; });
      }
    } else if (v.kind === "coaxial") {
      ["x", "y", "z"].forEach(function (a) { if (a !== v.axis) delta[a] = fc[a] - mc[a]; });
    } else {
      var dir = mc.clone().sub(fc);
      if (dir.length() < 1e-6) dir.set(1, 0, 0);
      dir.normalize();
      var target = fc.clone().add(dir.multiplyScalar(v.offset));
      delta.copy(target).sub(mc);
    }
    moving.mesh.position.add(delta);
    moving.mesh.updateMatrixWorld(true);
    if (moving.parentId) rebuildParentChain(moving.parentId);
    finishOp(moving, "合わせを実行しました");
  }

  /* ---------- 干渉チェック（14, 28） ---------- */
  function triList(node) {
    var g = worldGeo(node);
    var ng = g.index ? g.toNonIndexed() : g;
    var p = ng.attributes.position, tris = [];
    for (var i = 0; i < p.count; i += 3) {
      tris.push([
        new Vector3().fromBufferAttribute(p, i),
        new Vector3().fromBufferAttribute(p, i + 1),
        new Vector3().fromBufferAttribute(p, i + 2)
      ]);
    }
    return tris;
  }
  function segTriHit(p0, p1, tri) {
    var e1 = tri[1].clone().sub(tri[0]), e2 = tri[2].clone().sub(tri[0]);
    var d = p1.clone().sub(p0);
    var pv = new Vector3().crossVectors(d, e2);
    var det = e1.dot(pv);
    if (Math.abs(det) < 1e-12) return false;
    var inv = 1 / det;
    var tv = p0.clone().sub(tri[0]);
    var u = tv.dot(pv) * inv;
    if (u < -1e-9 || u > 1 + 1e-9) return false;
    var qv = new Vector3().crossVectors(tv, e1);
    var vv = d.dot(qv) * inv;
    if (vv < -1e-9 || u + vv > 1 + 1e-9) return false;
    var t = e2.dot(qv) * inv;
    return t > 1e-9 && t < 1 - 1e-9;
  }
  function trisIntersect(a, b) {
    for (var i = 0; i < 3; i++) {
      if (segTriHit(a[i], a[(i + 1) % 3], b)) return true;
      if (segTriHit(b[i], b[(i + 1) % 3], a)) return true;
    }
    return false;
  }
  var highlightBackup = [];
  function clearHighlight() {
    highlightBackup.forEach(function (h) {
      if (h.node.mesh && h.node.mesh.material.emissive) h.node.mesh.material.emissive.setHex(h.hex);
    });
    highlightBackup = [];
  }
  function highlightNodes(list) {
    clearHighlight();
    list.forEach(function (n) {
      if (n.mesh.material.emissive) {
        highlightBackup.push({ node: n, hex: n.mesh.material.emissive.getHex() });
        n.mesh.material.emissive.setHex(0x7f1d1d);
      }
    });
  }
  async function interferenceCheck() {
    var tops = topBodies().filter(function (n) { return n.visible !== false; });
    if (tops.length < 2) { toast("ボディが2つ以上必要です", true); return; }
    var pairs = [];
    for (var i = 0; i < tops.length; i++) for (var j = i + 1; j < tops.length; j++) pairs.push([tops[i], tops[j]]);
    var boxes = tops.map(function (n) { return nodeBBox(n); });
    var triCache = {};
    var hits = [];
    var done = await runChunked("干渉チェック中", pairs.length, function (idx) {
      var a = pairs[idx][0], b = pairs[idx][1];
      var ia = tops.indexOf(a), ib = tops.indexOf(b);
      if (!boxes[ia].intersectsBox(boxes[ib])) return;
      if (!triCache[a.id]) triCache[a.id] = triList(a);
      if (!triCache[b.id]) triCache[b.id] = triList(b);
      var ta = triCache[a.id], tb = triCache[b.id], found = false;
      for (var x = 0; x < ta.length && !found; x++) {
        for (var y = 0; y < tb.length; y++) {
          if (trisIntersect(ta[x], tb[y])) { found = true; break; }
        }
      }
      /* 完全に内包されている場合も干渉とする */
      if (!found) {
        var ca = boxes[ia].getCenter(new Vector3());
        if (boxes[ib].containsPoint(ca)) found = true;
      }
      if (found) hits.push([a, b]);
    });
    if (!done) { toast("干渉チェックをキャンセルしました"); return; }
    if (!hits.length) {
      clearHighlight();
      infoDialog("干渉チェック", '<div>干渉しているボディの組はありませんでした（' + pairs.length + " 組を判定）。</div>");
      return;
    }
    var involved = [];
    hits.forEach(function (h) { if (involved.indexOf(h[0]) < 0) involved.push(h[0]); if (involved.indexOf(h[1]) < 0) involved.push(h[1]); });
    highlightNodes(involved);
    infoDialog("干渉チェック",
      '<div class="i128-red"><b>' + hits.length + " 組が干渉しています</b>（該当ボディを赤く光らせました）</div>" +
      "<table><tr><th>ボディA</th><th>ボディB</th></tr>" +
      hits.map(function (h) { return "<tr><td>" + esc(h[0].name) + "</td><td>" + esc(h[1].name) + "</td></tr>"; }).join("") + "</table>");
  }

  /* ---------- 移動時衝突判定（15） ---------- */
  var collisionOn = false, lastGoodPos = null, collisionWarnAt = 0;
  function bboxCollides(node) {
    var bb = nodeBBox(node);
    return topBodies().some(function (o) {
      return o !== node && o.visible !== false && bb.intersectsBox(nodeBBox(o));
    });
  }
  function setupCollision() {
    if (typeof transformControls === "undefined" || !transformControls) return;
    transformControls.addEventListener("objectChange", function () {
      if (!collisionOn) return;
      var obj = transformControls.object;
      if (!obj) return;
      var node = nodes.find(function (n) { return n.mesh === obj; });
      if (!node || node.parentId) return;
      if (bboxCollides(node)) {
        if (lastGoodPos && lastGoodPos.id === node.id) {
          node.mesh.position.copy(lastGoodPos.pos);
        }
        var now = Date.now();
        if (now - collisionWarnAt > 1500) {
          collisionWarnAt = now;
          toast("衝突するため、その位置へは移動できません", true);
        }
      } else {
        lastGoodPos = { id: node.id, pos: node.mesh.position.clone() };
      }
    });
  }
  function toggleCollision() {
    collisionOn = !collisionOn;
    lastGoodPos = null;
    toast("移動時衝突判定を" + (collisionOn ? "ONにしました（干渉する位置では止まります）" : "OFFにしました"));
    return collisionOn;
  }

  /* ---------- 寸法線表示（16） ---------- */
  var dimGroup = null, dimDetail = false;
  function textSprite(text) {
    var cv = document.createElement("canvas"); cv.width = 256; cv.height = 64;
    var g = cv.getContext("2d");
    g.fillStyle = "rgba(8,12,28,0.85)"; g.fillRect(0, 0, 256, 64);
    g.fillStyle = "#fde68a"; g.font = "bold 30px sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, 128, 34);
    var tex = new Texture(cv); tex.needsUpdate = true;
    var sp = new Mesh(new PlaneGeometry(36, 9),
      new MeshBasicMaterial({ map: tex, depthTest: false, transparent: true, side: DoubleSide }));
    sp.onBeforeRender = function (renderer2, scene2, camera2) { sp.quaternion.copy(camera2.quaternion); };
    return sp;
  }
  function dimLine(a, b, label) {
    var geo = new BufferGeometry().setFromPoints([a, b]);
    var line = new Line(geo, new LineBasicMaterial({ color: 0xfbbf24, depthTest: false }));
    dimGroup.add(line);
    [a, b].forEach(function (p) {
      var tick = new Mesh(new SphereGeometry(0.9, 10, 8), new MeshBasicMaterial({ color: 0xfbbf24, depthTest: false }));
      tick.position.copy(p); dimGroup.add(tick);
    });
    var sp = textSprite(label);
    sp.position.copy(a.clone().add(b).multiplyScalar(0.5)).add(new Vector3(0, 5, 0));
    dimGroup.add(sp);
  }
  function toggleDimensions(detail) {
    if (dimGroup && !detail) {
      scene.remove(dimGroup); dimGroup = null; dimDetail = false;
      toast("寸法線を消しました");
      return;
    }
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (!sel.length) { toast("寸法を表示するボディを選択してください", true); return; }
    if (dimGroup) scene.remove(dimGroup);
    dimGroup = new Group();
    dimDetail = !!detail;
    sel.forEach(function (node) {
      var bb = nodeBBox(node), s = bb.getSize(new Vector3());
      var y = bb.max.y + 8, z = bb.max.z + 8;
      dimLine(new Vector3(bb.min.x, y, z), new Vector3(bb.max.x, y, z), "X " + r2(s.x));
      dimLine(new Vector3(bb.max.x + 8, bb.min.y, z), new Vector3(bb.max.x + 8, bb.max.y, z), "Y " + r2(s.y));
      dimLine(new Vector3(bb.max.x + 8, y, bb.min.z), new Vector3(bb.max.x + 8, y, bb.max.z), "Z " + r2(s.z));
      if (dimDetail) {
        /* 穴の詳細: CSGの切り取り子（円柱）から径・位置・中心間隔 */
        var holes = [];
        (function walk(n) {
          (n.childIds || []).forEach(function (cid) {
            var c = findNodeById(cid);
            if (!c) return;
            if (n.csgOp === "subtract" && c === findNodeById(n.childIds[1]) &&
                (c.type === "cylinder" || c.type === "pipe")) {
              var cb = nodeBBox(c), cs = cb.getSize(new Vector3());
              holes.push({ dia: Math.min(cs.x, cs.z), center: cb.getCenter(new Vector3()) });
            }
            walk(c);
          });
        })(node);
        holes.forEach(function (h, i) {
          var sp = textSprite("φ" + r2(h.dia) + " (" + r2(h.center.x) + "," + r2(h.center.z) + ")");
          sp.position.set(h.center.x, bb.max.y + 16 + i * 8, h.center.z);
          dimGroup.add(sp);
        });
        for (var i = 0; i + 1 < holes.length; i++) {
          dimLine(new Vector3(holes[i].center.x, bb.max.y + 12, holes[i].center.z),
            new Vector3(holes[i + 1].center.x, bb.max.y + 12, holes[i + 1].center.z),
            "中心間 " + r2(holes[i].center.distanceTo(holes[i + 1].center)));
        }
        if (!holes.length) {
          var sp2 = textSprite("詳細: 穴なし");
          sp2.position.set((bb.min.x + bb.max.x) / 2, bb.max.y + 16, (bb.min.z + bb.max.z) / 2);
          dimGroup.add(sp2);
        }
      }
    });
    scene.add(dimGroup);
    toast("寸法線を表示しました" + (dimDetail ? "（詳細寸法つき）" : ""));
  }

  /* ---------- STEP書き出し AP214（17） ---------- */
  function stepNumber(v) {
    var s = v.toFixed(6);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, ".0");
    if (s === "-0.0") s = "0.0";
    return s;
  }
  function buildSTEP(bodies) {
    var lines = [], id = 0;
    function ent(text) { id++; lines.push("#" + id + "=" + text + ";"); return id; }
    function f(v) { return stepNumber(v); }
    var appCtx = ent("APPLICATION_CONTEXT('mechanical design')");
    ent("APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#" + appCtx + ")");
    var prodCtx = ent("PRODUCT_CONTEXT('',#" + appCtx + ",'mechanical')");
    var unitLen = ent("LENGTH_UNIT()");
    var namedUnit = ent("NAMED_UNIT(#" + unitLen + ")");
    var siUnit = ent("SI_UNIT(.MILLI.,.METRE.)");
    var convUnit = ent("CONVERSION_BASED_UNIT('MILLIMETRE','MM',#" + namedUnit + ",#" + siUnit + ")");
    var angleUnit = ent("PLANE_ANGLE_UNIT()");
    var angleNamed = ent("NAMED_UNIT(#" + angleUnit + ")");
    var angleSi = ent("SI_UNIT($,.RADIAN.)");
    var solidAngle = ent("SOLID_ANGLE_UNIT()");
    var solidNamed = ent("NAMED_UNIT(#" + solidAngle + ")");
    var solidSi = ent("SI_UNIT($,.STERADIAN.)");
    var unc = ent("UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(0.01),#" + convUnit + ",'DISTANCE_ACCURACY_VALUE','Maximum Tolerance')");
    var globalUnit = ent("GLOBAL_UNIT_ASSIGNED_CONTEXT((#" + convUnit + ",#" + angleSi + ",#" + solidSi + "),(#" + unc + "),'GLOBAL')");
    var repCtx = ent("REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY')");
    var globalCtx = ent("GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#" + unc + "),(#" + convUnit + ",#" + angleSi + ",#" + solidSi + "),'GLOBAL')");
    var origin = ent("CARTESIAN_POINT('Origin',(0.0,0.0,0.0))");
    var zDir = ent("DIRECTION('Z',(0.0,0.0,1.0))");
    var xDir = ent("DIRECTION('X',(1.0,0.0,0.0))");
    var axis = ent("AXIS2_PLACEMENT_3D('Global Axis',#" + origin + ",#" + zDir + ",#" + xDir + ")");
    bodies.forEach(function (node, bi) {
      var g = worldGeo(node);
      var ng = g.index ? g.toNonIndexed() : g;
      var p = ng.attributes.position;
      var faceIds = [];
      var pointCache = {};
      function pointId(x, y, z) {
        var key = x.toFixed(4) + "," + y.toFixed(4) + "," + z.toFixed(4);
        if (pointCache[key]) return pointCache[key];
        var pid = ent("CARTESIAN_POINT('',(" + f(x) + "," + f(y) + "," + f(z) + "))");
        pointCache[key] = pid;
        return pid;
      }
      for (var i = 0; i < p.count; i += 3) {
        var a = new Vector3().fromBufferAttribute(p, i);
        var b = new Vector3().fromBufferAttribute(p, i + 1);
        var c = new Vector3().fromBufferAttribute(p, i + 2);
        var n = new Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (n.length() < 1e-12) continue;
        n.normalize();
        var loop = ent("POLY_LOOP('',(#" + pointId(a.x, a.y, a.z) + ",#" + pointId(b.x, b.y, b.z) + ",#" + pointId(c.x, c.y, c.z) + "))");
        var bound = ent("FACE_OUTER_BOUND('',#" + loop + ",.T.)");
        var loc = ent("CARTESIAN_POINT('',(" + f(a.x) + "," + f(a.y) + "," + f(a.z) + "))");
        var nDir = ent("DIRECTION('',(" + f(n.x) + "," + f(n.y) + "," + f(n.z) + "))");
        var ref = Math.abs(n.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
        var u = new Vector3().crossVectors(ref, n).normalize();
        var uDir = ent("DIRECTION('',(" + f(u.x) + "," + f(u.y) + "," + f(u.z) + "))");
        var placement = ent("AXIS2_PLACEMENT_3D('',#" + loc + ",#" + nDir + ",#" + uDir + ")");
        var plane = ent("PLANE('',#" + placement + ")");
        faceIds.push(ent("ADVANCED_FACE('',(#" + bound + "),#" + plane + ",.T.)"));
      }
      var shell = ent("CLOSED_SHELL('',(" + faceIds.map(function (x) { return "#" + x; }).join(",") + "))");
      var solid = ent("MANIFOLD_SOLID_BREP('" + String(node.name).replace(/'/g, "") + "',#" + shell + ")");
      var rep = ent("ADVANCED_BREP_SHAPE_REPRESENTATION('',(#" + axis + ",#" + solid + "),#" + globalCtx + ")");
      var product = ent("PRODUCT('" + String(node.name).replace(/'/g, "") + "','','',(#" + prodCtx + "))");
      var formation = ent("PRODUCT_FORMATION_WITH_SPECIFIED_SOURCE('','',#" + product + ",.MADE.)");
      var shapeDef = ent("PRODUCT_DEFINITION('design','',#" + formation + ",#" + appCtx + ")");
      var shapeProp = ent("PROPERTY_DEFINITION('shape','',#" + shapeDef + ")");
      ent("SHAPE_DEFINITION_REPRESENTATION(#" + shapeProp + ",#" + rep + ")");
    });
    var now = new Date().toISOString().replace(/\..*$/, "");
    var header = [
      "ISO-10303-21;",
      "HEADER;",
      "FILE_DESCRIPTION(('STEP AP214'),'2;1');",
      "FILE_NAME('oekaki-cad.step','" + now + "',(''),(''),'Oekaki CAD','Snow Moon','');",
      "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 }'));",
      "ENDSEC;",
      "DATA;"
    ];
    return header.concat(lines).concat(["ENDSEC;", "END-ISO-10303-21;", ""]).join("\n");
  }
  function validateSTEP(text) {
    var errors = [];
    if (text.indexOf("ISO-10303-21;") !== 0) errors.push("先頭が ISO-10303-21; でない");
    if (!/FILE_SCHEMA\(\('AUTOMOTIVE_DESIGN/.test(text)) errors.push("FILE_SCHEMA(AP214) がない");
    if (text.indexOf("END-ISO-10303-21;") < 0) errors.push("末尾 END-ISO-10303-21; がない");
    var defined = {}, refs = [];
    text.split("\n").forEach(function (line) {
      var m = line.match(/^#(\d+)=/);
      if (m) defined[m[1]] = true;
      var rest = m ? line.slice(m[0].length) : line;
      var rm;
      var re = /#(\d+)/g;
      while ((rm = re.exec(rest))) refs.push(rm[1]);
    });
    var missing = refs.filter(function (r) { return !defined[r]; });
    if (missing.length) errors.push("未定義エンティティ参照: " + missing.slice(0, 5).join(","));
    var solids = (text.match(/MANIFOLD_SOLID_BREP/g) || []).length;
    var faces = (text.match(/ADVANCED_FACE/g) || []).length;
    return { ok: errors.length === 0, errors: errors, solids: solids, faces: faces,
      entities: Object.keys(defined).length };
  }
  function exportSTEP() {
    var bodies = topBodies().filter(function (n) { return n.visible !== false; });
    if (!bodies.length) { toast("書き出すボディがありません", true); return; }
    var text = buildSTEP(bodies);
    var check = validateSTEP(text);
    downloadBlob(new Blob([text], { type: "application/step" }), "oekaki-cad.step");
    if (check.ok) toast("STEP(AP214)を出力しました: ソリッド" + check.solids + "個・面" + check.faces + "枚・構文検証OK");
    else toast("STEP構文検証で問題: " + check.errors.join(" / "), true);
    return check;
  }

  /* ---------- 部品表BOM（19） ---------- */
  function bomRows() {
    var map = {};
    topBodies().forEach(function (n) {
      var vol = geoVolume(worldGeo(n)) / 1000;
      var density = (MATERIALS[n.materialKey] || {}).density || 1;
      var key = n.name + "|" + n.materialKey;
      if (!map[key]) map[key] = { name: n.name, count: 0, volume: 0, mass: 0, material: (MATERIALS[n.materialKey] || {}).label || n.materialKey };
      map[key].count++;
      map[key].volume += vol;
      map[key].mass += vol * density;
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  function bomDialog() {
    var rows = bomRows();
    if (!rows.length) { toast("ボディがありません", true); return; }
    var totalV = 0, totalM = 0;
    var html = "<table><tr><th>名前</th><th>個数</th><th>体積(cm³)</th><th>質量(g)</th><th>素材</th></tr>" +
      rows.map(function (r) {
        totalV += r.volume; totalM += r.mass;
        return "<tr><td>" + esc(r.name) + "</td><td>" + r.count + "</td><td>" + r2(r.volume) +
          "</td><td>" + r2(r.mass) + "</td><td>" + esc(r.material) + "</td></tr>";
      }).join("") +
      "<tr><td><b>合計</b></td><td></td><td><b>" + r2(totalV) + "</b></td><td><b>" + r2(totalM) + "</b></td><td></td></tr></table>" +
      '<div class="i128-row"><button id="bom-csv">CSV出力</button><button id="bom-print">図面印刷に添付して印刷</button></div>';
    dialog("部品表（BOM）", [], { bodyHtml: html, okLabel: "閉じる", onOpen: function (back) {
      back.querySelector("#bom-csv").addEventListener("click", function () {
        var csv = "名前,個数,体積(cm3),質量(g),素材\n" + rows.map(function (r) {
          return [r.name, r.count, r2(r.volume), r2(r.mass), r.material].join(",");
        }).join("\n") + "\n";
        downloadBlob(new Blob(["\ufeff" + csv], { type: "text/csv" }), "bom.csv");
        toast("部品表CSVを出力しました");
      });
      back.querySelector("#bom-print").addEventListener("click", function () {
        printWithBom(rows);
      });
    } });
  }
  function printWithBom(rows) {
    var area = $("print-area");
    if (!area) { toast("印刷エリアが見つかりません", true); return; }
    var svg = "";
    try { svg = buildPrintDrawingSVG("A4", "landscape", 1, {}); } catch (e) { svg = ""; }
    var table = '<h2 style="font-family:sans-serif">部品表（BOM）</h2>' +
      '<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;font-family:sans-serif;font-size:12px">' +
      "<tr><th>名前</th><th>個数</th><th>体積(cm³)</th><th>質量(g)</th><th>素材</th></tr>" +
      rows.map(function (r) {
        return "<tr><td>" + esc(r.name) + "</td><td>" + r.count + "</td><td>" + r2(r.volume) +
          "</td><td>" + r2(r.mass) + "</td><td>" + esc(r.material) + "</td></tr>";
      }).join("") + "</table>";
    area.innerHTML = svg + table;
    var style = $("print-page-style");
    if (style) style.textContent = "@page { size: A4 landscape; margin: 8mm; }";
    document.body.classList.add("printing128");
    setTimeout(function () { window.print(); }, 50);
  }

  /* ---------- 図枠・表題欄編集（20） ---------- */
  function titleBlockData() {
    try { return JSON.parse(localStorage.getItem("oekaki128_titleblock") || "{}"); } catch (e) { return {}; }
  }
  async function titleBlockDialog() {
    var cur = titleBlockData();
    var v = await dialog("図枠・表題欄の編集", [
      { key: "drawingNo", label: "図番", type: "text", value: cur.drawingNo || "" },
      { key: "revision", label: "改訂", type: "text", value: cur.revision || "" },
      { key: "date", label: "日付", type: "text", value: cur.date || new Date().toISOString().slice(0, 10) },
      { key: "author", label: "作成者", type: "text", value: cur.author || "" },
      { key: "notes", label: "備考", type: "textarea", value: cur.notes || "" }
    ], { note: "入力内容は図面印刷（既存の図面ボタン）の表題欄に反映されます。", okLabel: "保存" });
    if (!v) return;
    try { localStorage.setItem("oekaki128_titleblock", JSON.stringify(v)); } catch (e) {}
    toast("表題欄を保存しました。図面印刷に反映されます");
  }
  function wrapPrintDrawing() {
    if (typeof printDrawing !== "function" || printDrawing.__i128) return;
    var orig = printDrawing;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      var tb = titleBlockData();
      var area = $("print-area");
      if (area && (tb.drawingNo || tb.revision || tb.date || tb.author || tb.notes)) {
        var div = document.createElement("div");
        div.style.cssText = "font-family:sans-serif;font-size:12px;border:1px solid #000;padding:6px 10px;margin-top:6px";
        div.innerHTML = "<b>図番:</b> " + esc(tb.drawingNo || "-") + "　<b>改訂:</b> " + esc(tb.revision || "-") +
          "　<b>日付:</b> " + esc(tb.date || "-") + "　<b>作成者:</b> " + esc(tb.author || "-") +
          (tb.notes ? "<br><b>備考:</b> " + esc(tb.notes) : "");
        area.appendChild(div);
      }
      return r;
    };
    wrapped.__i128 = true;
    printDrawing = wrapped;
  }

  /* ---------- gzip圧縮保存／読み込み（21） ---------- */
  function projectData() {
    return { version: "2.0", app: "SELENE 3D CAD", title: document.title, nodes: serializeScene() };
  }
  async function gzipSave() {
    var json = JSON.stringify(projectData());
    if (typeof CompressionStream === "undefined") {
      downloadBlob(new Blob([json], { type: "application/json" }), "SELENE_3D_Project.json");
      toast("このブラウザは圧縮に未対応のため、通常JSONで保存しました");
      return;
    }
    var stream = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
    var blob = await new Response(stream).blob();
    downloadBlob(blob, "SELENE_3D_Project.json.gz");
    toast("圧縮保存しました（" + Math.round(json.length / 1024) + "KB → " + Math.round(blob.size / 1024) + "KB）");
  }
  async function loadProjectFile(file) {
    var text;
    if (/\.gz$/i.test(file.name)) {
      if (typeof DecompressionStream === "undefined") { toast("このブラウザは圧縮読み込みに未対応です", true); return; }
      var stream = file.stream().pipeThrough(new DecompressionStream("gzip"));
      text = await new Response(stream).text();
    } else {
      text = await file.text();
    }
    var data = JSON.parse(text);
    if (data && data.format === "oekaki-cad-common") {
      if (window.__commonJson3d) window.__commonJson3d.importData(data);
      return;
    }
    var list = data.nodes || data;
    if (!Array.isArray(list)) { toast("プロジェクト形式ではありません", true); return; }
    restoreSceneFromData(list);
    saveHistorySnapshot();
    toast("プロジェクトを読み込みました（" + list.length + " ノード）");
  }
  function gzipLoad() {
    var inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".json,.gz";
    inp.addEventListener("change", function () {
      if (inp.files[0]) loadProjectFile(inp.files[0]).catch(function (e) { toast("読み込み失敗: " + e.message, true); });
    });
    inp.click();
  }

  /* ---------- IndexedDB 共通 ---------- */
  function idbOpen() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open("oekaki-cad-128", 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains("works")) db.createObjectStore("works", { keyPath: "id" });
        if (!db.objectStoreNames.contains("autosave")) db.createObjectStore("autosave", { keyPath: "slot" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbTx(store, mode, fn) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, mode);
        var req = fn(tx.objectStore(store));
        tx.oncomplete = function () { resolve(req && req.result); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }
  function checksum(text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return h.toString(16);
  }

  /* ---------- 作品一覧（22） ---------- */
  function thumbnail() {
    try {
      renderer.render(scene, activeCamera);
      var src = renderer.domElement;
      var cv = document.createElement("canvas"); cv.width = 240; cv.height = 160;
      cv.getContext("2d").drawImage(src, 0, 0, 240, 160);
      return cv.toDataURL("image/jpeg", 0.7);
    } catch (e) { return ""; }
  }
  async function worksDialog() {
    var works = [];
    try { works = await idbTx("works", "readonly", function (s) { return s.getAll(); }) || []; }
    catch (e) { toast("作品一覧を開けませんでした: " + e.message, true); return; }
    works.sort(function (a, b) { return b.updated - a.updated; });
    var html = '<div class="i128-row"><button id="work-save">現在の作品を一覧へ保存</button></div>' +
      (works.length ? works.map(function (w) {
        return '<div style="display:flex;gap:10px;align-items:center;margin:8px 0;border:1px solid #33437c;border-radius:10px;padding:8px">' +
          (w.thumb ? '<img src="' + w.thumb + '" width="120" height="80" style="border-radius:6px">' : '<div style="width:120px;height:80px;background:#1d2c56;border-radius:6px"></div>') +
          "<div style='flex:1'><b>" + esc(w.name) + "</b><br><span class='i128-note'>" +
          new Date(w.updated).toLocaleString() + " / " + w.data.nodes.length + " ノード</span></div>" +
          '<button data-work-open="' + w.id + '">開く</button><button data-work-del="' + w.id + '">削除</button></div>';
      }).join("") : '<div class="i128-note">保存された作品はまだありません</div>');
    dialog("作品一覧", [], { bodyHtml: html, okLabel: "閉じる", onOpen: function (back) {
      back.querySelector("#work-save").addEventListener("click", async function () {
        var name = prompt("作品名", "作品" + (works.length + 1));
        if (!name) return;
        var rec = { id: "w" + Date.now(), name: name, thumb: thumbnail(), data: projectData(), updated: Date.now() };
        await idbTx("works", "readwrite", function (s) { return s.put(rec); });
        toast("作品「" + name + "」を保存しました");
        back.remove(); worksDialog();
      });
      back.querySelectorAll("[data-work-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var w = works.find(function (x) { return x.id === btn.dataset.workOpen; });
          if (w) { restoreSceneFromData(w.data.nodes); saveHistorySnapshot(); toast("作品「" + w.name + "」を開きました"); }
          back.remove();
        });
      });
      back.querySelectorAll("[data-work-del]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          await idbTx("works", "readwrite", function (s) { return s.delete(btn.dataset.workDel); });
          back.remove(); worksDialog();
        });
      });
    } });
  }

  /* ---------- 自動保存 IndexedDB化（23） ---------- */
  var tabId = "tab" + Math.random().toString(36).slice(2);
  var autosaveConflict = false, autosaveRev = 0;
  function setupAutosaveIDB() {
    /* 別タブ競合検出: heartbeat */
    try {
      var beat = JSON.parse(localStorage.getItem("oekaki128_heartbeat") || "null");
      if (beat && beat.id !== tabId && Date.now() - beat.at < 4000) {
        autosaveConflict = true;
        toast("別のタブで開かれています。自動保存の競合を避けるため、このタブでは自動保存しません", true);
      }
      setInterval(function () {
        try { localStorage.setItem("oekaki128_heartbeat", JSON.stringify({ id: tabId, at: Date.now() })); } catch (e) {}
      }, 2000);
      localStorage.setItem("oekaki128_heartbeat", JSON.stringify({ id: tabId, at: Date.now() }));
    } catch (e) {}
    if (typeof BroadcastChannel !== "undefined") {
      var bc = new BroadcastChannel("oekaki128-autosave");
      bc.onmessage = function (ev) {
        if (ev.data && ev.data.tabId !== tabId && ev.data.rev > autosaveRev) {
          autosaveConflict = true;
          toast("別のタブで編集されています。自動保存を止めました（上書き防止）", true);
        }
      };
      setupAutosaveIDB.bc = bc;
    }
    /* 移行＋復元: IndexedDBに無ければ localStorage 自動保存を取り込む */
    idbTx("autosave", "readonly", function (s) { return s.get("latest"); }).then(function (rec) {
      if (rec && rec.data && rec.checksum === checksum(JSON.stringify(rec.data))) {
        autosaveRev = rec.rev || 0;
        if (!/[?&]reset=1/.test(location.search)) {
          restoreSceneFromData(rec.data.nodes);
          toast("自動保存（IndexedDB）から復元しました");
        }
      } else {
        try {
          var old = localStorage.getItem("selene_3d_autosave_v1");
          if (old) {
            var data = JSON.parse(old);
            writeAutosaveIDB(data);
          }
        } catch (e) {}
      }
    }).catch(function () {});
    /* 既存の自動保存（localStorage）も残しつつ、IndexedDBへ世代保存する */
    var origSave = saveHistorySnapshot;
    saveHistorySnapshot = function () {
      var r = origSave.apply(this, arguments);
      if (!autosaveConflict) {
        clearTimeout(setupAutosaveIDB.timer);
        setupAutosaveIDB.timer = setTimeout(function () { writeAutosaveIDB(projectData()); }, 900);
      }
      return r;
    };
  }
  function writeAutosaveIDB(data) {
    autosaveRev++;
    var rec = { slot: "latest", data: data, rev: autosaveRev, at: Date.now(),
      checksum: checksum(JSON.stringify(data)) };
    idbTx("autosave", "readonly", function (s) { return s.get("latest"); }).then(function (prev) {
      var puts = [idbTx("autosave", "readwrite", function (s) { return s.put(rec); })];
      if (prev) {
        prev.slot = "prev";
        puts.push(idbTx("autosave", "readwrite", function (s) { return s.put(prev); }));
      }
      return Promise.all(puts);
    }).then(function () {
      if (setupAutosaveIDB.bc) setupAutosaveIDB.bc.postMessage({ tabId: tabId, rev: autosaveRev });
      var el = $("status-autosave");
      if (el) el.textContent = "自動保存済み " + new Date().toLocaleTimeString();
    }).catch(function () {});
  }

  /* ---------- ボディ一覧パネル（24） ---------- */
  function bodyListDialog() {
    var tops = topBodies();
    var html = tops.length ? "<table><tr><th>表示</th><th>名前</th><th>色</th><th>グループ</th><th>素材</th><th></th></tr>" +
      tops.map(function (n) {
        return "<tr><td><input type='checkbox' data-bl-vis='" + n.id + "'" + (n.visible === false ? "" : " checked") + "></td>" +
          "<td><input type='text' data-bl-name='" + n.id + "' value='" + esc(n.name) + "' style='width:150px'></td>" +
          "<td><input type='color' data-bl-color='" + n.id + "' value='#" + n.mesh.material.color.getHexString() + "'></td>" +
          "<td><input type='text' data-bl-group='" + n.id + "' value='" + esc(n.group || "") + "' style='width:90px'></td>" +
          "<td>" + esc((MATERIALS[n.materialKey] || {}).label || n.materialKey) + "</td>" +
          "<td><button data-bl-sel='" + n.id + "'>選択</button></td></tr>";
      }).join("") + "</table>" : '<div class="i128-note">ボディがありません</div>';
    dialog("ボディ一覧", [], { bodyHtml: html, okLabel: "閉じる", onOpen: function (back) {
      back.querySelectorAll("[data-bl-vis]").forEach(function (cb) {
        cb.addEventListener("change", function () {
          var n = findNodeById(cb.dataset.blVis);
          if (n) { n.visible = cb.checked; n.mesh.visible = cb.checked && !n.parentId; }
        });
      });
      back.querySelectorAll("[data-bl-name]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var n = findNodeById(inp.dataset.blName);
          if (n) { n.name = inp.value; updateOutlinerUI(); saveHistorySnapshot(); }
        });
      });
      back.querySelectorAll("[data-bl-color]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var n = findNodeById(inp.dataset.blColor);
          if (n) { n.mesh.material.color.set(inp.value); n.mesh.material.map = null; n.mesh.material.needsUpdate = true; saveHistorySnapshot(); }
        });
      });
      back.querySelectorAll("[data-bl-group]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var n = findNodeById(inp.dataset.blGroup);
          if (n) { n.group = inp.value; updateOutlinerUI(); saveHistorySnapshot(); }
        });
      });
      back.querySelectorAll("[data-bl-sel]").forEach(function (btn) {
        btn.addEventListener("click", function () { selectNodes([btn.dataset.blSel]); });
      });
    } });
  }

  /* ---------- コピー／切り取り／貼り付け・グループ化（25） ---------- */
  var clipboard128 = null;
  function collectSubtreeData(node) {
    var all = serializeScene();
    var byId = {};
    all.forEach(function (d) { byId[d.id] = d; });
    var out = [];
    (function walk(id) {
      var d = byId[id];
      if (!d) return;
      out.push(JSON.parse(JSON.stringify(d)));
      (d.childIds || []).forEach(walk);
    })(node.id);
    return out;
  }
  function copyBodies(cut) {
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (!sel.length) { toast("コピーするボディを選択してください", true); return; }
    clipboard128 = sel.map(collectSubtreeData);
    if (cut) {
      sel.forEach(function (n) { deleteNodeRecursive(n.id, true); });
      finishOp(null, sel.length + " ボディを切り取りました");
    } else {
      toast(sel.length + " ボディをコピーしました");
    }
  }
  function pasteBodies() {
    if (!clipboard128 || !clipboard128.length) { toast("貼り付けるものがありません", true); return; }
    var created = [];
    clipboard128.forEach(function (subtree) {
      var idMap = {};
      subtree.forEach(function (d) { idMap[d.id] = "n" + (++idCounter); });
      var data = subtree.map(function (d) {
        var c = JSON.parse(JSON.stringify(d));
        c.id = idMap[d.id];
        c.parentId = d.parentId && idMap[d.parentId] ? idMap[d.parentId] : null;
        c.childIds = (d.childIds || []).map(function (cid) { return idMap[cid]; }).filter(Boolean);
        if (!c.parentId) {
          c.position = [c.position[0] + 15, c.position[1], c.position[2] + 15];
          c.name = c.name + "_コピー";
        }
        return c;
      });
      var before = nodes.length;
      restoreAppend(data);
      created = created.concat(nodes.slice(before).filter(function (n) { return !n.parentId; }));
    });
    finishOp(created, created.length + " ボディを貼り付けました");
  }
  function restoreAppend(dataList) {
    /* restoreSceneFromData は全消去するため、追記用に同じ手順を部分実行する */
    var created = {};
    dataList.filter(function (d) { return d.type !== "csg"; }).forEach(function (d) {
      created[d.id] = createCadNode({
        id: d.id, name: d.name, type: d.type, params: d.params, rawGeoData: d.rawGeoData,
        position: d.position, rotation: d.rotation, scale: d.scale, materialKey: d.materialKey,
        customColor: d.customColor, metalness: d.metalness, roughness: d.roughness, opacity: d.opacity,
        visible: d.visible, locked: d.locked, group: d.group, parentId: d.parentId,
        unfoldInfo: d.unfoldInfo, skipHistory: true
      });
    });
    dataList.filter(function (d) { return d.type === "csg"; }).forEach(function (d) {
      created[d.id] = createCadNode({
        id: d.id, name: d.name, type: "csg", params: d.params || {},
        position: d.position, rotation: d.rotation, scale: d.scale, materialKey: d.materialKey,
        customColor: d.customColor, visible: d.visible, locked: d.locked, group: d.group,
        parentId: d.parentId, csgOp: d.csgOp, childIds: d.childIds, skipHistory: true
      });
    });
    dataList.filter(function (d) { return d.type === "csg"; }).forEach(function (d) {
      var node = created[d.id];
      if (node) { evaluateCSGNode(node); node.mesh.visible = !node.parentId && node.visible !== false; }
    });
    reapplyAllTextures();
  }
  async function groupDialog() {
    var sel = selBodies().filter(function (n) { return !n.parentId; });
    if (!sel.length) { toast("グループ化するボディを選択してください", true); return; }
    var v = await dialog("グループ化", [
      { key: "name", label: "グループ名", type: "text", value: "グループ1" }
    ]);
    if (!v) return;
    sel.forEach(function (n) { n.group = v.name; });
    finishOp(sel, sel.length + " ボディを「" + v.name + "」にまとめました");
    updateOutlinerUI();
  }

  /* ---------- フィーチャー抑制／再開（27） ---------- */
  var suppressedIds = {};
  try { suppressedIds = JSON.parse(localStorage.getItem("oekaki128_suppressed") || "{}"); } catch (e) { suppressedIds = {}; }
  function saveSuppressed() { try { localStorage.setItem("oekaki128_suppressed", JSON.stringify(suppressedIds)); } catch (e) {} }
  function evaluateWithSuppression(csgNode) {
    var children = (csgNode.childIds || []).map(function (cid) { return findNodeById(cid); }).filter(Boolean);
    if (children.length < 2) return null;
    function geoOf(n) {
      if (suppressedIds[n.id]) return null;
      if (n.type === "csg") return evaluateWithSuppression(n);
      return worldGeo(n);
    }
    var gA = geoOf(children[0]), gB = geoOf(children[1]);
    var op = csgNode.csgOp || "subtract";
    if (!gA && !gB) return null;
    if (op === "union") {
      if (!gA) return gB;
      if (!gB) return gA;
      return csgGeo(gA, gB, ADDITION);
    }
    if (op === "intersect") {
      if (!gA || !gB) return null;
      return csgGeo(gA, gB, INTERSECTION);
    }
    /* subtract */
    if (!gA) return null;
    if (!gB) return gA;
    return csgGeo(gA, gB, SUBTRACTION);
  }
  function refreshSuppression() {
    topBodies().forEach(function (n) {
      if (suppressedIds[n.id]) { n.mesh.visible = false; return; }
      if (n.type === "csg") {
        var geo = evaluateWithSuppression(n);
        if (geo) {
          n.mesh.geometry.dispose();
          n.mesh.geometry = geo;
          n.mesh.position.set(0, 0, 0); n.mesh.rotation.set(0, 0, 0); n.mesh.scale.set(1, 1, 1);
          n.mesh.visible = n.visible !== false;
          if (n.edges) { n.mesh.remove(n.edges); n.edges = new LineSegments(new EdgesGeometry(geo, 24), new LineBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.35 })); n.mesh.add(n.edges); }
        } else {
          n.mesh.visible = false;
        }
      } else {
        n.mesh.visible = n.visible !== false;
      }
    });
    updateStats();
  }
  function suppressDialog() {
    var list = nodes.slice();
    var html = '<div class="i128-note">チェックを外すと、その部品（フィーチャー）を一時的に無効化して再評価します。</div>' +
      "<table><tr><th>有効</th><th>名前</th><th>種類</th></tr>" +
      list.map(function (n) {
        return "<tr><td><input type='checkbox' data-sup='" + n.id + "'" + (suppressedIds[n.id] ? "" : " checked") + "></td>" +
          "<td>" + esc(n.name) + (n.parentId ? "（子部品）" : "") + "</td><td>" + esc(n.type) + "</td></tr>";
      }).join("") + "</table>";
    dialog("フィーチャー抑制／再開", [], { bodyHtml: html, okLabel: "閉じる", onOpen: function (back) {
      back.querySelectorAll("[data-sup]").forEach(function (cb) {
        cb.addEventListener("change", function () {
          if (cb.checked) delete suppressedIds[cb.dataset.sup];
          else suppressedIds[cb.dataset.sup] = true;
          saveSuppressed();
          refreshSuppression();
          saveHistorySnapshot();
          toast(cb.checked ? "フィーチャーを再開しました" : "フィーチャーを抑制しました");
        });
      });
    } });
  }

  /* ---------- 初期化・ボタン配線 ---------- */
  function bind(id, fn) {
    var el = $(id);
    if (el) el.addEventListener("click", function () {
      Promise.resolve().then(fn).catch(function (err) {
        console.error(err); toast("エラー: " + err.message, true);
      });
    });
  }
  function init() {
    addMaterials();
    applyCustomMaterials();
    reapplyAllTextures();
    drawPlanes();
    setupCollision();
    wrapPrintDrawing();
    bind("btn128-sketch", sketchStudio);
    bind("btn128-hole", holeDialog);
    bind("btn128-plane", constructionPlaneDialog);
    bind("btn128-split", splitDialog);
    bind("btn128-shell", shellOpenDialog);
    bind("btn128-edge", edgeFilletDialog);
    bind("btn128-text", textDialog);
    bind("btn128-mate", mateDialog);
    bind("btn128-interference", interferenceCheck);
    bind("btn128-collision", function () {
      var on = toggleCollision();
      var b = $("btn128-collision");
      if (b) b.classList.toggle("on", on);
    });
    bind("btn128-dim", function () { toggleDimensions(false); });
    bind("btn128-dim-detail", function () { toggleDimensions(true); });
    bind("btn128-step", exportSTEP);
    bind("btn128-bom", bomDialog);
    bind("btn128-titleblock", titleBlockDialog);
    bind("btn128-gzip-save", gzipSave);
    bind("btn128-gzip-load", gzipLoad);
    bind("btn128-works", worksDialog);
    bind("btn128-bodylist", bodyListDialog);
    bind("btn128-copy", function () { copyBodies(false); });
    bind("btn128-cut", function () { copyBodies(true); });
    bind("btn128-paste", pasteBodies);
    bind("btn128-group", groupDialog);
    bind("btn128-material", materialDialog);
    bind("btn128-suppress", suppressDialog);
    /* 既存の取り込み口でも .gz を読めるようにする */
    var fi = $("file-input");
    if (fi) {
      fi.setAttribute("accept", (fi.getAttribute("accept") || "") + ",.gz");
      fi.addEventListener("change", function (ev) {
        var f = fi.files && fi.files[0];
        if (f && /\.gz$/i.test(f.name)) {
          ev.stopImmediatePropagation();
          loadProjectFile(f).catch(function (e) { toast("読み込み失敗: " + e.message, true); });
          fi.value = "";
        }
      }, true);
    }
    /* 復元・Undo後にも木目と抑制を反映する */
    var origRestore = restoreSceneFromData;
    restoreSceneFromData = function () {
      var r = origRestore.apply(this, arguments);
      reapplyAllTextures();
      refreshSuppression();
      return r;
    };
    setupAutosaveIDB();
    refreshSuppression();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 動作確認用（画面には出ない） */
  window.__i128 = {
    sketchStudio: sketchStudio, holeDialog: holeDialog, constructionPlaneDialog: constructionPlaneDialog,
    splitDialog: splitDialog, shellOpenDialog: shellOpenDialog, edgeFilletDialog: edgeFilletDialog,
    textDialog: textDialog, mateDialog: mateDialog, interferenceCheck: interferenceCheck,
    toggleCollision: toggleCollision, toggleDimensions: toggleDimensions, exportSTEP: exportSTEP,
    buildSTEP: buildSTEP, validateSTEP: validateSTEP, bomRows: bomRows, bomDialog: bomDialog,
    titleBlockDialog: titleBlockDialog, gzipSave: gzipSave, loadProjectFile: loadProjectFile,
    worksDialog: worksDialog, bodyListDialog: bodyListDialog, copyBodies: copyBodies,
    pasteBodies: pasteBodies, groupDialog: groupDialog, materialDialog: materialDialog,
    suppressDialog: suppressDialog, SK: SK, skSolve: skSolve, skOutline: skOutline,
    constructionPlanes: function () { return constructionPlanes; },
    runChunked: runChunked, geoVolume: geoVolume, worldGeo: worldGeo,
    suppressedIds: function () { return suppressedIds; }, refreshSuppression: refreshSuppression,
    exportSketchSVG: exportSketchSVG, importSketchDXF: importSketchDXF,
    parseSketchDXF: parseSketchDXF, importDxfText: importDxfText, fitSketch: fitSketch,
    registerMaterial: registerMaterial, customMaterials: customMaterials
  };
})();
