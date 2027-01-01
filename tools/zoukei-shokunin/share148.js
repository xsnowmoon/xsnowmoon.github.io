/* 造形職人 Ver.20270101.1.48
   ファイル共有（共有棚）：ボタンは全画面共通で一番上のメニュー
   （設定とヘルプの間。入口は上のタブの並び、スマホでは上のバー）
   に置く。左下には置かない。：2D・3D・3D B-Rep・VecRas の間で、
   図形・立体・画像をファイルのダウンロード／アップロードなしで渡し合う。
   棚はブラウザ内（localStorage）に保存され、同じブラウザの各画面で共通。
   大きすぎるものは正直に断る（ダウンロードして渡す方法も案内する）。 */
(function () {
  "use strict";
  var KEY = "zoukei_share_shelf_v1";
  var MAX_ENCODED = 3800000; /* localStorage の上限に配慮した1件の目安 */
  var mode = /\/2d\//.test(location.pathname) ? "2d"
    : /\/3d\//.test(location.pathname) ? "3d"
    : /\/brep\//.test(location.pathname) ? "brep"
    : /\/vecras\//.test(location.pathname) ? "vecras" : "entrance";
  var MODE_LABEL = { "2d": "2D CAD", "3d": "3D CAD", brep: "3D B-Rep CAD", vecras: "VecRas", entrance: "入口" };
  var LINKS = {
    "2d": ["2D CAD", mode === "entrance" ? "2d/zoukei-2d.html" : "../2d/zoukei-2d.html"],
    "3d": ["3D CAD", mode === "entrance" ? "3d/zoukei-3d.html" : "../3d/zoukei-3d.html"],
    brep: ["3D B-Rep CAD", mode === "entrance" ? "brep/zoukei-brep.html" : "../brep/zoukei-brep.html"],
    vecras: ["VecRas", mode === "entrance" ? "vecras/index.html" : "../vecras/index.html"]
  };
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg, ms) {
    var el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:100010;" +
      "background:rgba(10,17,71,.97);color:#eaf0ff;padding:11px 16px;border-radius:10px;font-size:14px;" +
      "box-shadow:0 4px 16px rgba(0,0,0,.5);max-width:92vw;text-align:center;line-height:1.6";
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, ms || 5200);
  }
  function extOf(name) {
    var m = String(name || "").toLowerCase().match(/\.([^.]+)$/);
    return m ? m[1] : "";
  }
  function fmtSize(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  }
  function stamp() {
    var d = new Date(), p = function (v) { return (v < 10 ? "0" : "") + v; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  /* ---------- 棚の読み書き ---------- */
  function loadShelf() {
    try {
      var raw = localStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveShelf(list) {
    localStorage.setItem(KEY, JSON.stringify(list));
  }
  function addToShelf(item) {
    if (item.data.length > MAX_ENCODED) {
      throw new Error("大きすぎて棚に入りません（" + fmtSize(item.size) +
        "）。棚の上限は1件およそ2.8MBまでです。ダウンロードで渡してください。");
    }
    var list = loadShelf();
    list.unshift(item);
    try {
      saveShelf(list);
    } catch (e) {
      throw new Error("ブラウザの保存容量がいっぱいで棚に入りませんでした。" +
        "古いものを削除するか、ダウンロードで渡してください。");
    }
    updateBadge();
    return item;
  }
  function makeItem(name, mime, enc, data, size) {
    return {
      id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: name, from: MODE_LABEL[mode], at: Date.now(),
      mime: mime || "application/octet-stream", ext: extOf(name),
      enc: enc, data: data, size: size
    };
  }
  function putText(name, mime, text) {
    var item = makeItem(name, mime, "text", text, new Blob([text]).size);
    addToShelf(item);
    toast("📦 共有棚に置きました: " + name + "（" + fmtSize(item.size) + "）");
    renderList();
    return item;
  }
  function putDataUrl(name, dataUrl) {
    var comma = dataUrl.indexOf(",");
    var mime = (dataUrl.slice(5, comma).split(";")[0]) || "image/png";
    var b64 = dataUrl.slice(comma + 1);
    var item = makeItem(name, mime, "b64", b64, Math.round(b64.length * 3 / 4));
    addToShelf(item);
    toast("📦 共有棚に置きました: " + name + "（" + fmtSize(item.size) + "）");
    renderList();
    return item;
  }
  function itemToFile(item) {
    if (item.enc === "b64") {
      var bin = atob(item.data), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new File([bytes], item.name, { type: item.mime });
    }
    return new File([item.data], item.name, { type: item.mime });
  }
  function itemText(item) {
    if (item.enc === "text") return item.data;
    var bin = atob(item.data), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------- 画像を棚サイズに収める ---------- */
  function canvasToShelf(canvas, base) {
    var maxDim = 1600, w = canvas.width, h = canvas.height;
    var scale = Math.min(1, maxDim / Math.max(w, h));
    var c = canvas;
    if (scale < 1) {
      c = document.createElement("canvas");
      c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height);
    }
    var url = c.toDataURL("image/png");
    if (url.length > MAX_ENCODED) {
      url = c.toDataURL("image/jpeg", 0.85);
      putDataUrl(base + ".jpg", url);
    } else {
      putDataUrl(base + ".png", url);
    }
  }

  /* ---------- 各画面から棚へ置く ---------- */
  function producers() {
    var list = [];
    if (mode === "2d") {
      list.push({ label: "輪郭JSONを置く（→3D／B-Rep／VecRas）", fn: function () {
        var s = window.CADState;
        if (!s || !window.CADIO) throw new Error("2D本体の準備ができていません");
        var targets = (s.selectedIds && s.selectedIds.size > 0)
          ? s.entities.filter(function (e) { return s.selectedIds.has(e.id); }) : s.entities;
        var res = window.CADIO.buildSeleneExchange(targets);
        if (!res || !res.data.outlines.length)
          throw new Error("送れる輪郭がありません（閉じた形を描いてください）");
        putText("2d-outline-" + stamp() + ".json", "application/json", JSON.stringify(res.data));
      }});
      list.push({ label: "SVGを置く（→VecRas／3D／2D）", fn: function () {
        var svg = window.CADIO.exportSvg(true);
        if (!svg) throw new Error("SVGを作れませんでした");
        putText("2d-drawing-" + stamp() + ".svg", "image/svg+xml", svg);
      }});
      list.push({ label: "PNG画像を置く（→VecRas）", fn: function () {
        var c = $("cadCanvas");
        if (!c) throw new Error("キャンバスが見つかりません");
        canvasToShelf(c, "2d-image-" + stamp());
      }});
    } else if (mode === "3d") {
      list.push({ label: "OBJ立体を置く（→B-Rep／3D）", fn: function () {
        var roots = window.getTopLevelBodies().filter(function (b) { return b.visible; });
        if (!roots.length) throw new Error("立体がありません");
        var group = new window.Group();
        roots.forEach(function (b) {
          var c = b.mesh.clone(); c.children = []; group.add(c);
        });
        var text = new window.OBJExporter().parse(group);
        putText("3d-model-" + stamp() + ".obj", "text/plain", text);
      }});
      list.push({ label: "プロジェクトJSONを置く（→3D）", fn: function () {
        var json = JSON.stringify({ version: "2.0", app: "SELENE 3D CAD", nodes: window.serializeScene() });
        putText("3d-project-" + stamp() + ".json", "application/json", json);
      }});
      list.push({ label: "PNG画像を置く（→VecRas）", fn: function () {
        try { window.renderer.render(window.scene, window.activeCamera); } catch (e) {}
        canvasToShelf(window.renderer.domElement, "3d-image-" + stamp());
      }});
    } else if (mode === "brep") {
      list.push({ label: "OBJ立体を置く（→3D／B-Rep）", fn: function () {
        var api = window.__brepTest;
        if (!api) throw new Error("B-Rep本体の準備ができていません");
        var proj = api.getProject(), results = api.results(), out = [], offset = 0;
        (proj.bodies || []).forEach(function (body) {
          if (body.visible === false) return;
          var r = results[body.id];
          if (!r || !r.ok || !r.mesh) return;
          var v = r.mesh.vertices, idx = r.mesh.indices;
          out.push("o " + String(body.name || "body").replace(/\s+/g, "_"));
          for (var i = 0; i < v.length; i += 3)
            out.push("v " + v[i] + " " + v[i + 1] + " " + v[i + 2]);
          for (var j = 0; j < idx.length; j += 3)
            out.push("f " + (idx[j] + 1 + offset) + " " + (idx[j + 1] + 1 + offset) + " " + (idx[j + 2] + 1 + offset));
          offset += v.length / 3;
        });
        if (!offset) throw new Error("書き出す立体がありません（計算が終わってから置いてください）");
        putText("brep-model-" + stamp() + ".obj", "text/plain", out.join("\n") + "\n");
      }});
      list.push({ label: "プロジェクトJSONを置く（→B-Rep）", fn: function () {
        var api = window.__brepTest;
        if (!api) throw new Error("B-Rep本体の準備ができていません");
        putText("brep-project-" + stamp() + ".json", "application/json", JSON.stringify(api.getProject()));
      }});
      list.push({ label: "PNG画像を置く（→VecRas）", fn: function () {
        var canvases = Array.prototype.slice.call(document.querySelectorAll("#viewport canvas, canvas"));
        canvases.sort(function (a, b) { return b.width * b.height - a.width * a.height; });
        if (!canvases.length) throw new Error("キャンバスが見つかりません");
        canvasToShelf(canvases[0], "brep-image-" + stamp());
      }});
    } else if (mode === "vecras") {
      list.push({ label: "PNG画像を置く（→2Dでベクター化／VecRas）", fn: function () {
        return window.__vecrasShare.composite().then(function (c) { canvasToShelf(c, "vecras-image-" + stamp()); });
      }});
      list.push({ label: "SVGを置く（→2D／3D／VecRas）", fn: function () {
        var d = window.__vecrasShare.stateData(), parts = [];
        if (d.bgColor) parts.push('<rect width="' + d.width + '" height="' + d.height + '" fill="' + d.bgColor + '"/>');
        d.layers.filter(function (o) { return o.visible; }).forEach(function (o) {
          if (o.type === "raster")
            parts.push('<image href="' + o.data + '" width="' + (o.ew || d.width) + '" height="' + (o.eh || d.height) +
              '" opacity="' + o.opacity + '" transform="translate(' + (o.x || 0) + " " + (o.y || 0) +
              ") rotate(" + (o.rot || 0) + ") scale(" + (o.sx || 1) + " " + (o.sy || 1) + ')"/>');
          else parts.push('<g opacity="' + o.opacity + '">' + o.data + "</g>");
        });
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + d.width + '" height="' + d.height +
          '" viewBox="0 0 ' + d.width + " " + d.height + '">' + parts.join("") + "</svg>";
        putText("vecras-" + stamp() + ".svg", "image/svg+xml", svg);
      }});
      list.push({ label: "プロジェクトJSONを置く（→VecRas）", fn: function () {
        putText("vecras-project-" + stamp() + ".json", "application/json", JSON.stringify(window.__vecrasShare.stateData()));
      }});
    }
    return list;
  }

  /* ---------- 棚から取り込む ---------- */
  function outlineToDxf(data) {
    var lines = ["0", "SECTION", "2", "ENTITIES"];
    (data.outlines || []).forEach(function (o) {
      var pts = (o.points || []).filter(function (p) {
        return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]);
      });
      if (pts.length < 2) return;
      lines.push("0", "LWPOLYLINE", "8", "0", "90", String(pts.length),
        "70", o.closed ? "1" : "0");
      pts.forEach(function (p) { lines.push("10", String(p[0]), "20", String(p[1])); });
    });
    lines.push("0", "ENDSEC", "0", "EOF");
    return lines.join("\n") + "\n";
  }
  function outlineToSvg(data) {
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, paths = [];
    (data.outlines || []).forEach(function (o) {
      var pts = (o.points || []).filter(function (p) {
        return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]);
      });
      if (pts.length < 2) return;
      pts.forEach(function (p) {
        minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
        minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
      });
      paths.push('<path d="M' + pts.map(function (p) { return p[0] + " " + (-p[1]); }).join(" L") +
        (o.closed ? " Z" : "") + '" fill="none" stroke="#111111" stroke-width="1"/>');
    });
    if (!paths.length) throw new Error("輪郭がありません");
    var pad = 10, w = Math.max(10, maxX - minX + pad * 2), h = Math.max(10, maxY - minY + pad * 2);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h +
      '" viewBox="' + (minX - pad) + " " + (-maxY - pad) + " " + w + " " + h + '">' + paths.join("") + "</svg>";
  }
  /* JSONは拡張子が同じでも中身が別物なので、どの画面用かを見分ける。
     画面に合わないJSONには「取り込む」ボタンを出さない（他画面の
     プロジェクトJSONを取り込むとレイヤーやキャンバスが壊れるため）。
     他AIの share146.js 修正案を参考に、1.47で読めた受け渡し用JSON
     （輪郭・共通・交換・GeoJSON・2D図形→VecRas）やDXF/EPSは落とさない。 */
  var jsonKindCache = {};
  function jsonKind(item) {
    var key = item.id + ":" + item.size + ":" + item.at;
    if (jsonKindCache[key]) return jsonKindCache[key];
    var kind = "unknown";
    try {
      var d = JSON.parse(itemText(item));
      if (!d || typeof d !== "object") kind = "unknown";
      else if (d.format === "selene-exchange" && Array.isArray(d.outlines)) kind = "outline";
      else if (d.format === "oekaki-cad-common") kind = "common";
      else if (d.format === "snowmoon-cad-exchange" && Array.isArray(d.entities)) kind = "exchange";
      else if (Array.isArray(d.bodies)) kind = "brep";
      else if (Array.isArray(d.nodes)) kind = "3d";
      else if (isFinite(d.width) && d.width > 0 && isFinite(d.height) && d.height > 0 &&
               Array.isArray(d.layers) &&
               (d.format === "gazoshokunin" || /VecRas/.test(String(d.app || "")) ||
                d.layers.every(function (l) { return l && (l.type === "raster" || l.type === "vector"); })))
        kind = "vecras";
      else if (d.type === "FeatureCollection" || d.type === "Feature" || d.geometry || d.coordinates)
        kind = "geojson";
      else if (/SELENE 2D/.test(String(d.app || "")) ||
               (Array.isArray(d.layers) && Array.isArray(d.entities)) ||
               (Array.isArray(d.sheets) && d.sheets.some(function (s) { return s && Array.isArray(s.entities); })))
        kind = "2d";
      else if (Array.isArray(d.entities)) kind = "entities";
    } catch (e) { kind = "broken"; }
    jsonKindCache[key] = kind;
    return kind;
  }
  var JSON_KIND_LABEL = { "2d": "2D用", "3d": "3D用", brep: "B-Rep用", vecras: "VecRas用",
    outline: "輪郭", common: "共通", exchange: "交換", geojson: "GeoJSON",
    entities: "図形", unknown: "不明な形式の", broken: "壊れた" };
  function jsonFits(item) {
    var k = jsonKind(item);
    if (mode === "2d") return ["2d", "outline", "common", "exchange", "geojson", "entities"].indexOf(k) >= 0;
    if (mode === "3d") return ["3d", "outline", "common", "exchange"].indexOf(k) >= 0;
    if (mode === "brep") return ["brep", "outline", "common"].indexOf(k) >= 0;
    if (mode === "vecras") return ["vecras", "outline", "common", "exchange", "geojson", "entities", "2d"].indexOf(k) >= 0;
    return false;
  }
  function canImport(item) {
    var ext = item.ext;
    if (mode === "entrance") return false;
    if (["json", "gzs", "geojson", "zbrep"].indexOf(ext) >= 0) return jsonFits(item);
    if (mode === "vecras")
      return ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg", "dxf", "eps"].indexOf(ext) >= 0;
    if (mode === "2d")
      return ["json", "svg", "dxf", "pdf", "jww", "jwc", "sfc", "p21", "geojson", "xml", "gml",
        "step", "stp", "iges", "igs", "png", "jpg", "jpeg", "webp", "gif", "bmp"].indexOf(ext) >= 0;
    if (mode === "3d")
      return ["stl", "obj", "dxf", "json", "3mf", "jww", "step", "stp", "svg", "gml", "xml",
        "dae", "kmz", "glb", "3ds", "ply", "sfc", "p21", "iges", "igs"].indexOf(ext) >= 0;
    if (mode === "brep")
      return ["stl", "obj", "ply", "3mf", "glb", "dae", "step", "stp", "dxf", "sfc", "p21",
        "iges", "igs", "json", "zbrep"].indexOf(ext) >= 0;
    return false;
  }
  function importItem(item) {
    var file = itemToFile(item), ext = item.ext;
    if (["json", "gzs", "geojson", "zbrep"].indexOf(ext) >= 0 && !jsonFits(item))
      throw new Error("このJSONはこの画面用ではありません（" +
        (JSON_KIND_LABEL[jsonKind(item)] || "") + "JSONです）");
    if (mode === "vecras") {
      if (["png", "jpg", "jpeg", "webp", "gif", "bmp"].indexOf(ext) >= 0) {
        window.__vecrasShare.addImageFile(file, false);
        toast("取り込みました: " + item.name);
        return;
      }
      if (ext === "svg") { window.__vecrasShare.importSvgText(itemText(item), item.name); return; }
      if (["dxf", "eps", "json", "gzs", "geojson"].indexOf(ext) >= 0) {
        return window.__vecrasShare.importAnyFile(file);
      }
      throw new Error("この形式はVecRasでは取り込めません");
    }
    if (mode === "2d" && ["png", "jpg", "jpeg", "webp", "gif", "bmp"].indexOf(ext) >= 0) {
      window.CADIO.importImageTrace(file, function (fname, count) {
        toast(count > 0 ? "画像をベクター化して取り込みました: " + fname
          : "取り込める図形がありませんでした");
      });
      return;
    }
    if (mode === "brep" && ext === "json") {
      var parsed = null;
      try { parsed = JSON.parse(itemText(item)); } catch (e) {}
      if (parsed && parsed.format === "selene-exchange") {
        var dxfFile = new File([outlineToDxf(parsed)],
          item.name.replace(/\.json$/i, "") + ".dxf", { type: "application/dxf" });
        return window.__okImport141.handleFile(dxfFile);
      }
    }
    if (window.__okImport141 && window.__okImport141.handleFile)
      return window.__okImport141.handleFile(file);
    throw new Error("取り込み口の準備ができていません。少し待ってからもう一度押してください");
  }

  /* ---------- 画面（ボタン＋棚モーダル） ---------- */
  var modal = null;
  function updateBadge() {
    var n = loadShelf().length;
    var label = "📦 共有" + (n ? "（" + n + "）" : "");
    document.querySelectorAll(".zoukei-share-btn").forEach(function (b) {
      if (b.textContent !== label) b.textContent = label;
    });
    document.querySelectorAll(".zoukei-share-mobile").forEach(function (b) {
      var t = "📦" + (n ? n : "");
      if (b.textContent !== t) b.textContent = t;
      b.setAttribute("aria-label", "共有" + (n ? "（棚に" + n + "件）" : ""));
      b.title = "共有" + (n ? "（棚に" + n + "件）" : "");
    });
  }
  function renderList() {
    if (!modal) return;
    var box = modal.querySelector("#zoukei-share-list");
    var list = loadShelf();
    if (!list.length) {
      box.innerHTML = "<div style='color:#93a3c8;padding:10px 2px'>棚は空です。" +
        "上のボタンで今の画面を置くか、ファイルを棚に追加してください。</div>";
      return;
    }
    box.innerHTML = "";
    list.forEach(function (item) {
      var row = document.createElement("div");
      row.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" +
        "border:1px solid #2a3570;border-radius:10px;padding:8px 10px;margin:6px 0;background:#0a1147";
      var d = new Date(item.at);
      var info = document.createElement("div");
      info.style.cssText = "flex:1 1 180px;min-width:0";
      info.innerHTML = "<div style='font-weight:700;word-break:break-all'>" + esc(item.name) + "</div>" +
        "<div style='color:#93a3c8;font-size:12px'>" + esc(item.from) + "から ・ " + fmtSize(item.size) +
        " ・ " + (d.getMonth() + 1) + "/" + d.getDate() + " " +
        ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + "</div>";
      row.appendChild(info);
      function mkBtn(label, fn, primary) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = label;
        b.style.cssText = "padding:8px 14px;border-radius:999px;cursor:pointer;font-size:14px;" +
          (primary
            ? "border:1px solid #258bc5;background:#164d72;color:#eaf6ff"
            : "border:1px solid #46579f;background:#101830;color:#eaf0ff");
        b.addEventListener("click", fn);
        row.appendChild(b);
        return b;
      }
      if (canImport(item)) {
        mkBtn("取り込む", function () {
          Promise.resolve()
            .then(function () { return importItem(item); })
            .then(function () { closeModal(); })
            .catch(function (e) { toast("取り込めませんでした: " + (e && e.message ? e.message : e)); });
        }, true);
      } else if (mode !== "entrance") {
        var note = document.createElement("span");
        note.textContent = ["json", "gzs", "geojson", "zbrep"].indexOf(item.ext) >= 0
          ? "この画面では取り込めません（" + (JSON_KIND_LABEL[jsonKind(item)] || "") + "JSON）"
          : "この画面では取り込めません";
        note.style.cssText = "color:#93a3c8;font-size:12px";
        row.appendChild(note);
      }
      mkBtn("ダウンロード", function () {
        var f = itemToFile(item), url = URL.createObjectURL(f);
        var a = document.createElement("a");
        a.href = url; a.download = item.name; a.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      });
      mkBtn("削除", function () {
        if (!window.confirm("棚から削除しますか？\n" + item.name)) return;
        saveShelf(loadShelf().filter(function (x) { return x.id !== item.id; }));
        updateBadge(); renderList();
      });
      box.appendChild(row);
    });
  }
  function closeModal() {
    if (modal) { modal.remove(); modal = null; }
  }
  function openModal() {
    closeModal();
    modal = document.createElement("div");
    modal.id = "zoukei-share-modal";
    modal.style.cssText = "position:fixed;inset:0;z-index:100009;background:rgba(0,0,0,.6);" +
      "display:flex;align-items:center;justify-content:center;padding:12px";
    var links = Object.keys(LINKS).map(function (k) {
      var cur = k === mode;
      return '<a href="' + LINKS[k][1] + '" style="color:' + (cur ? "#ffd98a" : "#a8c4ff") +
        ';text-decoration:none;border:1px solid #2a3570;border-radius:8px;padding:5px 10px">' +
        LINKS[k][0] + (cur ? "（今ここ）" : "") + "</a>";
    }).join(" ");
    modal.innerHTML =
      '<div style="background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;' +
      'padding:18px;max-width:640px;width:100%;max-height:88vh;overflow:auto;font-size:15px;line-height:1.7">' +
      '<div style="font-size:18px;font-weight:700">📦 ファイル共有（共有棚）</div>' +
      '<div style="color:#b9c4de;font-size:13px;margin:4px 0 10px">' +
      "今の画面を棚に置いて、別の画面で「取り込む」と渡せます。ファイルの保存・読み込みは不要です。" +
      "棚はこのブラウザの中だけに残ります（1件およそ2.8MBまで）。</div>" +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">' + links + "</div>" +
      '<div id="zoukei-share-put" style="display:flex;gap:8px;flex-wrap:wrap"></div>' +
      '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<button type="button" id="zoukei-share-addfile" style="padding:8px 14px;border-radius:999px;' +
      'border:1px solid #46579f;background:#101830;color:#eaf0ff;cursor:pointer;font-size:14px">' +
      "ファイルを棚に追加</button>" +
      '<input type="file" id="zoukei-share-file" style="display:none">' +
      '<span style="color:#93a3c8;font-size:12px">DXF・STL・OBJ・STEP・SVG・PNGなど</span></div>' +
      '<div style="font-weight:700;margin-top:14px">棚の中身</div>' +
      '<div id="zoukei-share-list"></div>' +
      '<button type="button" id="zoukei-share-close" style="margin-top:14px;padding:8px 22px;' +
      'border-radius:999px;border:1px solid #46579f;background:#1d2c56;color:#fff;cursor:pointer">閉じる</button>' +
      "</div>";
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    modal.querySelector("#zoukei-share-close").addEventListener("click", closeModal);
    var putBox = modal.querySelector("#zoukei-share-put");
    producers().forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = p.label;
      b.style.cssText = "padding:9px 14px;border-radius:999px;border:1px solid #258bc5;" +
        "background:#164d72;color:#eaf6ff;cursor:pointer;font-size:14px";
      b.addEventListener("click", function () {
        Promise.resolve().then(p.fn).catch(function (e) {
          toast("棚に置けませんでした: " + (e && e.message ? e.message : e));
        });
      });
      putBox.appendChild(b);
    });
    if (!producers().length) {
      putBox.innerHTML = "<span style='color:#93a3c8;font-size:13px'>" +
        "入口では置けません。各画面で置いて、別の画面で取り込んでください。</span>";
    }
    var fileInput = modal.querySelector("#zoukei-share-file");
    modal.querySelector("#zoukei-share-addfile").addEventListener("click", function () {
      fileInput.click();
    });
    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      fileInput.value = "";
      if (!f) return;
      f.arrayBuffer().then(function (buf) {
        var bytes = new Uint8Array(buf), bin = "";
        for (var i = 0; i < bytes.length; i += 32768)
          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
        var item = makeItem(f.name, f.type, "b64", btoa(bin), f.size);
        addToShelf(item);
        toast("📦 共有棚に置きました: " + f.name + "（" + fmtSize(f.size) + "）");
        renderList();
      }).catch(function (e) {
        toast("棚に置けませんでした: " + (e && e.message ? e.message : e));
      });
    });
    renderList();
  }
  /* ---------- 共有ボタンの置き場所（全画面共通・一番上のメニュー） ----------
     2D・3D：上部タブの「設定」と「ヘルプ」の間
     VecRas：上部メニューの「設定 ▾」と「ヘルプ」の間
     B-Rep：上部タブの「設定」（theme.jsが追加）と「ヘルプ」の間
     入口：上のタブ（2D CAD〜VecRas）の並び
     スマホ（上部タブが隠れる画面）：上のバーの中
     タブは後から作られたり作り直されたりするので、置き場所が
     ずれたら置き直す。左下には置かない。 */
  var shareBtn = null;
  function makeShareBtn() {
    var b = document.createElement("button");
    b.type = "button"; b.id = "zoukei-share-btn";
    b.className = "zoukei-share-btn";
    b.title = "2D・3D・3D B-Rep・VecRas の間で図形・立体・画像を渡し合う共有棚";
    b.addEventListener("click", openModal);
    return b;
  }
  function tabByLabel(tabs, label) {
    var bs = tabs.querySelectorAll("button.ok-tab");
    for (var i = 0; i < bs.length; i++)
      if (bs[i].textContent.trim() === label) return bs[i];
    return null;
  }
  function placeShare() {
    if (!shareBtn) shareBtn = makeShareBtn();
    var settings = $("menuSettings"), help = $("menuHelp");
    if (settings && help && help.parentNode) {
      /* VecRas：設定 ▾ ・ 共有 ・ ヘルプ */
      if (shareBtn.className !== "zoukei-share-btn") shareBtn.className = "zoukei-share-btn";
      if (shareBtn.hasAttribute("style")) shareBtn.removeAttribute("style");
      if (shareBtn.nextSibling !== help || shareBtn.parentNode !== help.parentNode)
        help.parentNode.insertBefore(shareBtn, help);
    } else {
      var tabs = document.querySelector(".ok-tabs");
      var helpTab = tabs ? (tabs.querySelector('[data-tab="help"]') || tabByLabel(tabs, "ヘルプ")) : null;
      if (helpTab) {
        /* 2D・3D・B-Rep：設定 ・ 共有 ・ ヘルプ */
        if (shareBtn.className.indexOf("ok-tab") < 0)
          shareBtn.className = "ok-tab zoukei-share-btn";
        shareBtn.setAttribute("data-tab", "share");
        if (shareBtn.hasAttribute("style")) shareBtn.removeAttribute("style");
        if (shareBtn.nextSibling !== helpTab || shareBtn.parentNode !== tabs)
          tabs.insertBefore(shareBtn, helpTab);
      } else if (mode === "entrance") {
        var st = document.querySelector(".studioTabs");
        if (st && shareBtn.parentNode !== st) {
          shareBtn.className = "zoukei-share-btn";
          shareBtn.style.cssText = "color:#c4d1e0;border:1px solid #2c3c50;background:#111925;" +
            "border-radius:6px;padding:7px 14px;font-size:15px;font-weight:600;cursor:pointer;font:inherit";
          st.appendChild(shareBtn);
        }
      }
    }
    /* スマホの上のバー（上部タブが隠れる画面でも押せるように） */
    var mob = document.querySelector(".mobile-actions, #mobile-actions, #ok141-mobile-actions");
    if (mob && !mob.querySelector(".zoukei-share-mobile")) {
      var mb = document.createElement("button");
      mb.type = "button";
      mb.className = "mobile-icon-btn zoukei-share-mobile";
      mb.title = "共有";
      mb.setAttribute("aria-label", "共有");
      mb.addEventListener("click", openModal);
      mob.appendChild(mb);
    }
    updateBadge();
  }
  var placeQueued = false;
  function queuePlace() {
    if (placeQueued) return;
    placeQueued = true;
    var run = function () { placeQueued = false; placeShare(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    else setTimeout(run, 50);
  }
  function init() {
    /* 3D・B-Repはタブ数が多く、そのままだと「設定・共有・ヘルプ」が
       右端の▲ボタンに隠れて見えない。タブの余白を少し詰めて
       1280px幅でも全部見えるようにする。 */
    if (!document.getElementById("zoukei-share-tabcss")) {
      var st = document.createElement("style");
      st.id = "zoukei-share-tabcss";
      st.textContent = "@media (min-width:769px){" +
        ".ok-tabs button.ok-tab{padding:9px 5px!important;font-size:13px!important}" +
        ".ok-tabs .ok-top-fold{padding:5px 7px!important;font-size:12px!important}}";
      document.head.appendChild(st);
    }
    placeShare();
    window.addEventListener("load", queuePlace);
    window.addEventListener("storage", function (e) {
      if (e.key === KEY) { updateBadge(); renderList(); }
    });
    if (window.MutationObserver && document.body) {
      new MutationObserver(queuePlace).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__zoukeiShare = {
    open: openModal, list: loadShelf, mode: mode,
    putText: putText, importItem: importItem, jsonKind: jsonKind, canImport: canImport
  };
})();
