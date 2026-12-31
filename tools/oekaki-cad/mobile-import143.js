/* 造形職人 Ver.20261231.1.43
   スマホ画面（上4アイコン＋下全画面＋デモ）と、形式を正直に示すインポート。
   読める形式だけを取り込み、読めない形式は理由と変換先を表示する。 */
(function () {
  "use strict";
  var mode = /\/2d\//.test(location.pathname) ? "2d"
    : /\/brep\//.test(location.pathname) ? "brep" : "3d";
  function $(id) { return document.getElementById(id); }
  function extOf(name) {
    var m = String(name || "").toLowerCase().match(/\.([^.]+)$/);
    return m ? m[1] : "";
  }
  function baseName(name) { return String(name || "import").replace(/\.[^.]+$/, ""); }
  function toast(msg, ms) {
    var el = document.createElement("div");
    el.className = "ok141-toast";
    el.textContent = msg;
    el.style.cssText = "position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:100005;" +
      "background:rgba(10,17,71,.96);color:#eaf0ff;padding:11px 16px;border-radius:10px;font-size:14px;" +
      "box-shadow:0 4px 16px rgba(0,0,0,.5);max-width:92vw;text-align:center;line-height:1.6";
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, ms || 5200);
  }

  /* ---------- スマホ画面 ---------- */
  function mobileCss() {
    if ($("ok141-mobile-css")) return;
    var st = document.createElement("style");
    st.id = "ok141-mobile-css";
    st.textContent =
      "#ok141-mobile-bar{display:none}" +
      "@media (max-width:768px){" +
      /* 上はフォルダ・DEMO・ごみ箱・ホームだけ */
      "#mBtn3d,#mobile-btn-2d,.mobile-tools{display:none!important}" +
      ".mobile-actions,#mobile-actions{display:flex!important;gap:8px!important;width:100%!important}" +
      ".mobile-actions>* ,#mobile-actions>*{flex:1 1 0!important;min-width:0!important}" +
      "#flow-start-panel,#welcome-card,#pick-filter,#basic-measure-2d{display:none!important}" +
      ".ok-collapse-btn{display:none!important}" +
      /* 全画面は一番下 */
      "#btnFullscreen{display:flex!important;position:fixed!important;right:12px!important;bottom:12px!important;" +
      "z-index:99999!important;min-height:44px!important;align-items:center!important;justify-content:center!important}" +
      /* B-Repも同じスマホ画面 */
      "body.ok141-brep #okHeader,body.ok141-brep #right-panel,body.ok141-brep #cmdbar," +
      "body.ok141-brep #statusbar,body.ok141-brep #warnbar,body.ok141-brep #direct133-bar," +
      "body.ok141-brep #dim133-bar,body.ok141-brep #face133-bar,body.ok141-brep #vc135-wrap," +
      "body.ok141-brep #beginner-bar{display:none!important}" +
      "body.ok141-brep{display:flex!important;flex-direction:column!important;height:100dvh!important;overflow:hidden!important}" +
      "body.ok141-brep #main{flex:1 1 auto!important;min-height:0!important;display:flex!important}" +
      "body.ok141-brep #viewport{flex:1 1 auto!important;min-width:0!important;min-height:0!important}" +
      "#ok141-mobile-bar{display:flex!important;flex-direction:column!important;gap:5px!important;flex:0 0 auto!important;" +
      "background:#0b1226!important;color:#fff!important;border-bottom:1px solid #2b3a63!important;padding:6px 10px 8px!important;z-index:30!important}" +
      "#ok141-mobile-title{font-size:12px!important;font-weight:700!important;text-align:center!important}" +
      "#ok141-mobile-actions{display:flex!important;gap:8px!important;width:100%!important}" +
      "#ok141-mobile-actions>*{flex:1 1 0!important;min-width:0!important;height:46px!important;display:flex!important;" +
      "align-items:center!important;justify-content:center!important;background:#101830!important;border:1px solid #33477a!important;" +
      "border-radius:6px!important;color:#eaf0ff!important;text-decoration:none!important;cursor:pointer!important;font-size:22px!important}" +
      "#ok141-mobile-demo{background:#2563eb!important;border-color:#2563eb!important;color:#fff!important;" +
      "font-size:15px!important;font-weight:700!important;letter-spacing:1px!important}" +
      "}";
    document.head.appendChild(st);
  }
  /* デモは静止画像ではなくデモ再生（歯車・軸・フライホイール回転＋カメラ自動回転）。
     起動時もDEMOボタンも、読み込んだらそのまま再生する。 */
  function brepDemo() {
    var api = window.__brepTest;
    if (!api) return;
    try {
      if (api.setViewStyle) api.setViewStyle("shading");
      var p = api.loadSampleProject && api.loadSampleProject();
      if (p && p.then) p.then(function () {
        setTimeout(function () {
          try {
            api.setViewStyle("shading"); api.fitView();
            if (api.toggleSampleAnim) api.toggleSampleAnim();
          } catch (e) {}
          window.dispatchEvent(new Event("resize"));
        }, 250);
      });
    } catch (e) { toast("デモを表示できませんでした: " + e.message); }
  }
  function brepDemoPlayIfSample() {
    var api = window.__brepTest;
    if (!api) return;
    try {
      var proj = api.getProject && api.getProject();
      var isSample = proj && (proj.bodies || []).some(function (b) { return b.sampleSpin; });
      api.setViewStyle("shading"); api.fitView();
      if (isSample && api.toggleSampleAnim) api.toggleSampleAnim();
    } catch (e) {}
  }
  function brepClear() {
    var api = window.__brepTest;
    if (!api) return;
    if (!window.confirm("画面内のデータをクリアしますか？")) return;
    try {
      var p = api.getProject();
      p.bodies = []; p.sketches = []; p.planes = [];
      api.setProject(p); api.rebuild();
      toast("クリアしました");
    } catch (e) { toast("クリアできませんでした: " + e.message); }
  }
  function setupBrepMobile() {
    if (mode !== "brep") return;
    document.body.classList.add("ok141-brep");
    if (!$("ok141-mobile-bar")) {
      var bar = document.createElement("div");
      bar.id = "ok141-mobile-bar";
      bar.innerHTML = "<div id='ok141-mobile-title'>🎨造形職人 3D B-Rep CAD</div>" +
        "<div id='ok141-mobile-actions'>" +
        "<button type='button' id='ok141-mobile-open' title='ファイルを開く' aria-label='ファイルを開く'>📁</button>" +
        "<button type='button' id='ok141-mobile-demo' title='デモ再生（アニメーション）'>DEMO</button>" +
        "<button type='button' id='ok141-mobile-clear' title='データをクリア' aria-label='データをクリア'>🗑️</button>" +
        "<a id='ok141-mobile-home' href='https://xsnowmoon.github.io/' title='ホーム' aria-label='ホーム'>🏠</a>" +
        "</div>";
      document.body.insertBefore(bar, document.body.firstChild);
      $("ok141-mobile-open").addEventListener("click", function () { openImport(); });
      $("ok141-mobile-demo").addEventListener("click", brepDemo);
      $("ok141-mobile-clear").addEventListener("click", brepClear);
    }
    if (!$("btnFullscreen")) {
      var fs = document.createElement("button");
      fs.type = "button"; fs.id = "btnFullscreen"; fs.textContent = "⛶ 全画面";
      fs.title = "全画面表示の切り替え";
      fs.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:99999;padding:8px 14px;border-radius:999px;" +
        "border:1px solid #46579f;background:rgba(10,17,71,.92);color:#eaf0ff;font-size:14px;cursor:pointer";
      fs.addEventListener("click", function () {
        var cur = document.fullscreenElement || document.webkitFullscreenElement;
        try {
          if (cur) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
          else {
            var rq = document.documentElement.requestFullscreen ||
              document.documentElement.webkitRequestFullscreen;
            if (!rq) { alert("このブラウザは全画面表示に対応していません。"); return; }
            var p = rq.call(document.documentElement);
            if (p && p.catch) p.catch(function () { alert("全画面表示にできませんでした。"); });
          }
        } catch (e) { alert("全画面表示にできませんでした。"); }
      });
      document.body.appendChild(fs);
    }
    /* スマホ起動時はデモ再生（アニメーション、シェーディング） */
    if (window.matchMedia && window.matchMedia("(max-width:768px)").matches &&
        !window.__ok141BrepDemoDone) {
      window.__ok141BrepDemoDone = true;
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        var api = window.__brepTest;
        if (api && api.state && api.state().kernelReady) {
          clearInterval(iv);
          if (!api.state().bodyCount) brepDemo();
          else brepDemoPlayIfSample();
          window.dispatchEvent(new Event("resize"));
        } else if (tries > 80) clearInterval(iv);
      }, 400);
    }
  }

  /* ---------- 形式一覧（正直表示） ---------- */
  var NATIVE = {
    dwg: "DWGは非公開の独自バイナリ形式のため直接は読めません。DXFで保存し直してください。",
    sldprt: "SolidWorks部品（.sldprt）は独自形式のため直接は読めません。STEP／STL／IGESで書き出してください。",
    sldasm: "SolidWorksアセンブリ（.sldasm）は独自形式のため直接は読めません。STEP／STLで書き出してください。",
    catpart: "CATIA部品（.CATPart）は独自形式のため直接は読めません。STEP／IGES／STLで書き出してください。",
    catproduct: "CATIA製品（.CATProduct）は独自形式のため直接は読めません。STEP／STLで書き出してください。",
    model: "CATIA V1〜V4（.model）は独自形式のため直接は読めません。STEP／IGESで書き出してください。",
    ipt: "Inventor部品（.ipt）は独自形式のため直接は読めません。STEP／STLで書き出してください。",
    iam: "Inventorアセンブリ（.iam）は独自形式のため直接は読めません。STEP／STLで書き出してください。",
    f3d: "Fusion（.f3d）は独自形式のため直接は読めません。STEP／STL／OBJで書き出してください。",
    prt: "NX／Creo部品（.prt）は独自形式のため直接は読めません。STEP／IGES／STLで書き出してください。",
    asm: "Creoアセンブリ（.asm）は独自形式のため直接は読めません。STEP／STLで書き出してください。",
    "3dm": "Rhinoceros（.3dm）は直接は読めません。STEP／IGES／OBJ／STLで書き出してください。",
    jt: "JTは直接は読めません。STEP／STLで書き出してください。",
    pdf: "3D PDF内の3D形状（PRC/U3D）は直接は読めません。STEP／STLで書き出してください。"
  };
  var READABLE_2D = ["DXF", "JWW / JWC", "SXF（SFC / P21）※線・円弧中心",
    "SVG", "PDF（図面）", "JSON / 共通JSON", "GeoJSON / XML / GML",
    "STEP / STP（線）", "IGES / IGS（線・円弧・曲線）"];
  var READABLE_3D = ["OBJ", "STL", "GLB", "DAE", "PLY（ASCII／バイナリ）",
    "3MF", "3DS", "KMZ", "STEP / STP", "IGES / IGS（曲面・線）",
    "DXF（3DFACE／スケッチ）", "JWW", "SXF（SFC / P21）※スケッチ線",
    "SVG", "JSON / 共通JSON", "GML / XML"];
  var READABLE_BREP = ["OBJ", "STL", "GLB", "DAE", "PLY（ASCII／バイナリ）",
    "3MF", "STEP / STP", "IGES / IGS（曲面メッシュ・線）",
    "DXF（スケッチ）", "SXF（SFC / P21）※スケッチ線",
    "JSON / 共通JSON / ZBRep"];
  var UNREADABLE = ["DWG", "SolidWorks .sldprt/.sldasm",
    "CATIA .CATPart/.CATProduct/.model", "Inventor .ipt/.iam", "Fusion .f3d",
    "NX/Creo .prt/.asm", "Rhinoceros .3dm", "Parasolid .x_b（バイナリ）",
    "JT", "3D PDF"];
  var ACCEPT = ".dwg,.dxf,.jww,.jwc,.sfc,.p21,.obj,.stl,.glb,.gltf,.dae,.ply," +
    ".sldprt,.sldasm,.catpart,.catproduct,.model,.ipt,.iam,.f3d,.prt,.asm,.3dm," +
    ".iges,.igs,.step,.stp,.x_t,.x_b,.jt,.3mf,.pdf,.svg,.json,.geojson,.xml,.gml,.kmz,.3ds,.zbrep";

  function readableList() {
    return mode === "2d" ? READABLE_2D : mode === "brep" ? READABLE_BREP : READABLE_3D;
  }
  function chips(list, ok) {
    return list.map(function (s) {
      return "<span style='display:inline-block;margin:2px;padding:3px 8px;border-radius:999px;font-size:12px;" +
        (ok ? "background:#12351f;color:#a7f3c7;border:1px solid #22c55e"
            : "background:#3a1620;color:#fecdd3;border:1px solid #f43f5e") + "'>" +
        (ok ? "○ " : "× ") + s + "</span>";
    }).join("");
  }
  var modal = null, statusEl = null;
  function setStatus(msg) { if (statusEl) statusEl.textContent = msg; }
  function openImport() {
    if (modal) { modal.style.display = "flex"; return; }
    modal = document.createElement("div");
    modal.id = "ok141-import-modal";
    modal.style.cssText = "position:fixed;inset:0;z-index:100004;background:rgba(0,0,0,.58);" +
      "display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box";
    var title = mode === "2d" ? "インポート（2D）" : mode === "brep" ? "インポート（3D B-Rep）" : "インポート（3D）";
    modal.innerHTML =
      "<div style='width:min(720px,96vw);max-height:92dvh;overflow:auto;background:#101830;color:#e8eeff;" +
      "border:1px solid #4da3ff;border-radius:14px;padding:18px;box-sizing:border-box'>" +
      "<div style='display:flex;align-items:center;gap:10px'><b style='font-size:18px'>📥 " + title + "</b>" +
      "<button type='button' id='ok141-import-close' style='margin-left:auto;padding:7px 14px;border-radius:999px;" +
      "border:1px solid #46579f;background:#182240;color:#fff;cursor:pointer'>閉じる</button></div>" +
      "<p style='line-height:1.7;color:#bcd0ff'>読める形式だけを取り込みます。読めない形式を選んだ場合は、理由と変換先を表示します（無言で終わりません）。</p>" +
      "<div><b>○ 読める形式</b><div style='margin:6px 0 12px'>" + chips(readableList(), true) + "</div></div>" +
      "<div><b>× 直接読めない形式</b><div style='margin:6px 0 12px'>" + chips(UNREADABLE, false) + "</div></div>" +
      "<p style='line-height:1.7;color:#bcd0ff'>Parasolid .x_t（テキスト）は、読める形状が含まれる場合だけ取り込みます。" +
      "独自形式のファイル内にOBJ/STL/STEP/IGESが同梱されている場合も、それを取り込みます。</p>" +
      "<button type='button' id='ok141-import-pick' style='display:block;width:100%;padding:14px;border-radius:10px;" +
      "border:1px solid #22c55e;background:#15803d;color:#fff;font-size:16px;font-weight:700;cursor:pointer'>ファイルを選ぶ</button>" +
      "<div id='ok141-import-status' style='margin-top:12px;line-height:1.7;color:#fde68a;white-space:pre-wrap'></div>" +
      "<input type='file' id='ok141-import-file' accept='" + ACCEPT + "' style='display:none'>" +
      "</div>";
    document.body.appendChild(modal);
    statusEl = $("ok141-import-status");
    $("ok141-import-close").addEventListener("click", function () { modal.style.display = "none"; });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.style.display = "none"; });
    var input = $("ok141-import-file");
    $("ok141-import-pick").addEventListener("click", function () { input.value = ""; input.click(); });
    input.addEventListener("change", function () {
      var f = input.files && input.files[0];
      if (f) handleFile(f);
    });
  }
  function closeModalSoon() {
    setTimeout(function () { if (modal) modal.style.display = "none"; }, 900);
  }
  function fail(msg) {
    setStatus(msg);
    toast(msg, 8000);
  }
  function delegate(file, inputId) {
    var input = $(inputId);
    if (!input) return false;
    try {
      var dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      setStatus("取り込みを開始しました: " + file.name);
      closeModalSoon();
      return true;
    } catch (e) { return false; }
  }
  function delegateText(name, text, inputId) {
    return delegate(new File([text], name, { type: "text/plain" }), inputId);
  }

  /* ---------- ZIP（3MF／同梱形状） ---------- */
  async function unzipEntries(buffer) {
    var bytes = new Uint8Array(buffer), dv = new DataView(buffer);
    var eocd = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 70000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("ZIP形式ではありません");
    var count = dv.getUint16(eocd + 10, true);
    var pos = dv.getUint32(eocd + 16, true);
    var entries = [];
    for (var n = 0; n < count && pos + 46 <= bytes.length; n++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) break;
      var method = dv.getUint16(pos + 10, true);
      var compSize = dv.getUint32(pos + 20, true);
      var nameLen = dv.getUint16(pos + 28, true);
      var extraLen = dv.getUint16(pos + 30, true);
      var commentLen = dv.getUint16(pos + 32, true);
      var local = dv.getUint32(pos + 42, true);
      var name = new TextDecoder().decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      entries.push({ name: name, method: method, compSize: compSize, local: local });
      pos += 46 + nameLen + extraLen + commentLen;
    }
    async function read(entry) {
      var p = entry.local;
      if (dv.getUint32(p, true) !== 0x04034b50) throw new Error("ZIPの内部が壊れています");
      var nl = dv.getUint16(p + 26, true), xl = dv.getUint16(p + 28, true);
      var start = p + 30 + nl + xl;
      var comp = bytes.subarray(start, start + entry.compSize);
      if (entry.method === 0) return comp.slice().buffer;
      if (entry.method === 8) {
        if (!window.DecompressionStream) throw new Error("このブラウザはZIP展開に対応していません");
        var stream = new Blob([comp]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        return await new Response(stream).arrayBuffer();
      }
      throw new Error("ZIP圧縮方式 " + entry.method + " には未対応です");
    }
    return { entries: entries, read: read };
  }
  async function parse3mf(buffer) {
    var zip = await unzipEntries(buffer);
    var modelEntry = zip.entries.filter(function (e) { return /\.model$/i.test(e.name); })[0] ||
      zip.entries.filter(function (e) { return /\.xml$/i.test(e.name); })[0];
    if (!modelEntry) throw new Error("3MFの中にモデルXMLが見つかりません");
    var xml = new TextDecoder().decode(await zip.read(modelEntry));
    var doc = new DOMParser().parseFromString(xml, "application/xml");
    var objects = {};
    doc.querySelectorAll("object").forEach(function (obj) {
      var id = obj.getAttribute("id");
      var verts = [], tris = [], comps = [];
      obj.querySelectorAll("mesh > vertices > vertex").forEach(function (v) {
        verts.push([parseFloat(v.getAttribute("x")), parseFloat(v.getAttribute("y")),
          parseFloat(v.getAttribute("z"))]);
      });
      obj.querySelectorAll("mesh > triangles > triangle").forEach(function (t) {
        tris.push([parseInt(t.getAttribute("v1"), 10), parseInt(t.getAttribute("v2"), 10),
          parseInt(t.getAttribute("v3"), 10)]);
      });
      obj.querySelectorAll("components > component").forEach(function (c) {
        comps.push({ id: c.getAttribute("objectid"), transform: c.getAttribute("transform") });
      });
      objects[id] = { verts: verts, tris: tris, comps: comps };
    });
    var unit = (doc.documentElement.getAttribute("unit") || "millimeter").toLowerCase();
    var scale = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4,
      foot: 304.8, meter: 1000 }[unit] || 1;
    var outV = [], outI = [];
    function parseTr(tr) {
      if (!tr) return null;
      var a = tr.trim().split(/\s+/).map(Number);
      return a.length >= 12 && a.every(isFinite) ? a.slice(0, 12) : null;
    }
    /* 親の移動・回転の上に子の移動・回転を重ねる（上書きしない） */
    function composeTr(parent, child) {
      if (!parent) return child;
      if (!child) return parent;
      var out = new Array(12);
      for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) {
        var sum = 0;
        for (var k = 0; k < 3; k++) sum += parent[k * 3 + i] * child[j * 3 + k];
        out[j * 3 + i] = sum;
      }
      for (var i2 = 0; i2 < 3; i2++) {
        var t = parent[9 + i2];
        for (var k2 = 0; k2 < 3; k2++) t += parent[k2 * 3 + i2] * child[9 + k2];
        out[9 + i2] = t;
      }
      return out;
    }
    function xform(p, a) {
      if (!a) return p;
      return [a[0] * p[0] + a[3] * p[1] + a[6] * p[2] + a[9],
              a[1] * p[0] + a[4] * p[1] + a[7] * p[2] + a[10],
              a[2] * p[0] + a[5] * p[1] + a[8] * p[2] + a[11]];
    }
    function addObject(id, tr, depth) {
      var o = objects[id];
      if (!o || depth > 20) return;
      if (o.verts.length && o.tris.length) {
        var off = outV.length / 3;
        o.verts.forEach(function (p) {
          var q = xform(p, tr);
          outV.push(q[0] * scale, q[1] * scale, q[2] * scale);
        });
        o.tris.forEach(function (t) { outI.push(t[0] + off, t[1] + off, t[2] + off); });
      }
      o.comps.forEach(function (c) { addObject(c.id, composeTr(tr, parseTr(c.transform)), depth + 1); });
    }
    var items = doc.querySelectorAll("build > item");
    if (items.length) items.forEach(function (it) {
      addObject(it.getAttribute("objectid"), parseTr(it.getAttribute("transform")), 0);
    });
    else Object.keys(objects).forEach(function (id) { addObject(id, null, 0); });
    if (!outI.length) throw new Error("3MFから三角形が読み取れませんでした");
    return { vertices: outV, indices: outI };
  }

  /* ---------- PLY ---------- */
  function parsePly(buffer) {
    var bytes = new Uint8Array(buffer);
    var headEnd = -1, header = "";
    for (var i = 0; i < Math.min(bytes.length, 65536); i++) {
      if (bytes[i] === 10) {
        var line = new TextDecoder().decode(bytes.subarray(Math.max(0, i - 200), i));
        if (/(^|\n)end_header\s*$/.test(line)) { headEnd = i + 1; break; }
      }
    }
    if (headEnd < 0) throw new Error("PLYヘッダが見つかりません");
    header = new TextDecoder().decode(bytes.subarray(0, headEnd));
    if (!/^ply\s*$/m.test(header)) throw new Error("PLYファイルではありません");
    var format = (/format\s+(\S+)/.exec(header) || [])[1] || "ascii";
    var elements = [], cur = null;
    header.split(/\r?\n/).forEach(function (line) {
      var p = line.trim().split(/\s+/);
      if (p[0] === "element") { cur = { name: p[1], count: parseInt(p[2], 10), props: [] }; elements.push(cur); }
      else if (p[0] === "property" && cur) {
        if (p[1] === "list") cur.props.push({ list: true, countType: p[2], itemType: p[3], name: p[4] });
        else cur.props.push({ list: false, type: p[1], name: p[2] });
      }
    });
    var vEl = elements.filter(function (e) { return e.name === "vertex"; })[0];
    var fEl = elements.filter(function (e) { return e.name === "face"; })[0];
    if (!vEl) throw new Error("PLYに頂点がありません");
    var verts = [], indices = [];
    function pushFace(face) {
      for (var k = 1; k + 1 < face.length; k++) indices.push(face[0], face[k], face[k + 1]);
    }
    if (format === "ascii") {
      var toks = new TextDecoder().decode(bytes.subarray(headEnd)).trim().split(/\s+/);
      var pos = 0;
      elements.forEach(function (el) {
        for (var r = 0; r < el.count; r++) {
          var row = {};
          el.props.forEach(function (pr) {
            if (pr.list) {
              var c = parseInt(toks[pos++], 10), arr = [];
              for (var j = 0; j < c; j++) arr.push(parseFloat(toks[pos++]));
              row[pr.name] = arr;
            } else row[pr.name] = parseFloat(toks[pos++]);
          });
          if (el === vEl) verts.push(row.x || 0, row.y || 0, row.z || 0);
          if (el === fEl) {
            var face = row.vertex_indices || row.vertex_index || [];
            pushFace(face.map(function (x) { return Math.round(x); }));
          }
        }
      });
    } else {
      var little = format !== "binary_big_endian";
      var dv = new DataView(buffer), pos2 = headEnd;
      var sizes = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2,
        ushort: 2, uint16: 2, int: 4, int32: 4, uint: 4, uint32: 4,
        float: 4, float32: 4, double: 8, float64: 8 };
      function readNum(type) {
        var v;
        switch (type) {
          case "char": case "int8": v = dv.getInt8(pos2); break;
          case "uchar": case "uint8": v = dv.getUint8(pos2); break;
          case "short": case "int16": v = dv.getInt16(pos2, little); break;
          case "ushort": case "uint16": v = dv.getUint16(pos2, little); break;
          case "int": case "int32": v = dv.getInt32(pos2, little); break;
          case "uint": case "uint32": v = dv.getUint32(pos2, little); break;
          case "float": case "float32": v = dv.getFloat32(pos2, little); break;
          case "double": case "float64": v = dv.getFloat64(pos2, little); break;
          default: throw new Error("PLYの型 " + type + " には未対応です");
        }
        pos2 += sizes[type] || 4;
        return v;
      }
      elements.forEach(function (el) {
        for (var r = 0; r < el.count; r++) {
          var row = {};
          el.props.forEach(function (pr) {
            if (pr.list) {
              var c = readNum(pr.countType), arr = [];
              for (var j = 0; j < c; j++) arr.push(readNum(pr.itemType));
              row[pr.name] = arr;
            } else row[pr.name] = readNum(pr.type);
          });
          if (el === vEl) verts.push(row.x || 0, row.y || 0, row.z || 0);
          if (el === fEl) pushFace((row.vertex_indices || row.vertex_index || []).map(Math.round));
        }
      });
    }
    if (!indices.length) throw new Error("PLYから面が読み取れませんでした（点群だけのPLYは立体化できません）");
    return { vertices: verts, indices: indices };
  }

  /* ---------- SXF（SFC/P21）線 ----------
     SFC: line_feature('レイヤ','色','線種','線幅','x1','y1','x2','y2') 等の
          フィーチャ形式（polyline/circle/arc_feature も線分化して読む）
     P21: AP202形式。LINE(' ',#始点,#VECTOR) を TRIMMED_CURVE で切り取る。
          POLYLINE / CIRCLE も読む。 */
  function parseSxfLines(text) {
    var lines = [], m;
    function num(x) { return parseFloat(String(x).replace(/'/g, "")); }
    function arcSegs(cx, cy, r, a0deg, a1deg) {
      var a0 = a0deg * Math.PI / 180, a1 = a1deg * Math.PI / 180;
      while (a1 <= a0) a1 += Math.PI * 2;
      var n = Math.max(4, Math.min(72, Math.ceil((a1 - a0) / (Math.PI / 36))));
      var prev = null;
      for (var i = 0; i <= n; i++) {
        var a = a0 + (a1 - a0) * i / n;
        var p = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        if (prev) lines.push([prev, p]);
        prev = p;
      }
    }
    /* --- SFC フィーチャ形式 --- */
    var reFeat = /(line|polyline|circle|arc)_feature\s*\(([^)]*)\)/gi;
    while ((m = reFeat.exec(text))) {
      var kind = m[1].toLowerCase();
      var args = m[2].split(",").map(function (x) { return x.trim().replace(/^'|'$/g, ""); });
      if (kind === "line" && args.length >= 8) {
        var p1 = [num(args[4]), num(args[5])], p2 = [num(args[6]), num(args[7])];
        if (p1.concat(p2).every(isFinite)) lines.push([p1, p2]);
      } else if (kind === "circle" && args.length >= 7) {
        arcSegs(num(args[4]), num(args[5]), num(args[6]), 0, 360);
      } else if (kind === "arc" && args.length >= 10) {
        arcSegs(num(args[4]), num(args[5]), num(args[6]), num(args[8]), num(args[9]));
      }
    }
    /* polyline_feature は座標リストが括弧入りなので別に読む:
       polyline_feature('レイヤ','色','線種','線幅','点数','(x1,x2,…)','(y1,y2,…)') */
    var rePoly = /polyline_feature\s*\((?:'[^']*'\s*,\s*){5}'\(([^)]*)\)'\s*,\s*'\(([^)]*)\)'\)/gi;
    while ((m = rePoly.exec(text))) {
      var xs = m[1].split(",").map(num), ys = m[2].split(",").map(num);
      for (var i2 = 0; i2 + 1 < Math.min(xs.length, ys.length); i2++) {
        if ([xs[i2], ys[i2], xs[i2 + 1], ys[i2 + 1]].every(isFinite))
          lines.push([[xs[i2], ys[i2]], [xs[i2 + 1], ys[i2 + 1]]]);
      }
    }
    if (lines.length) return lines;
    /* --- P21（AP202）形式 --- */
    var ents = {};
    var reEnt = /#(\d+)\s*=\s*([A-Z_0-9]+)\s*\(/g;
    while ((m = reEnt.exec(text))) {
      var start = reEnt.lastIndex, depth = 1, i3 = start, inStr = false;
      while (i3 < text.length && depth > 0) {
        var ch = text[i3];
        if (ch === "'") inStr = !inStr;
        else if (!inStr && ch === "(") depth++;
        else if (!inStr && ch === ")") depth--;
        i3++;
      }
      ents[m[1]] = { type: m[2], args: text.slice(start, i3 - 1) };
    }
    function splitArgs(str) {
      var out = [], cur = "", depth = 0, inStr = false;
      for (var i = 0; i < str.length; i++) {
        var ch = str[i];
        if (ch === "'") inStr = !inStr;
        if (!inStr && ch === "(") depth++;
        if (!inStr && ch === ")") depth--;
        if (ch === "," && depth === 0 && !inStr) { out.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
      if (cur.trim() !== "") out.push(cur.trim());
      return out;
    }
    function refId(x) { var mm = /#(\d+)/.exec(x || ""); return mm ? mm[1] : null; }
    function coordsOf(id) {
      var e = ents[id];
      if (!e) return null;
      var mm = /\(\s*([+-]?[\d.]+(?:[eE][+-]?\d+)?)\s*,\s*([+-]?[\d.]+(?:[eE][+-]?\d+)?)/.exec(e.args);
      return mm ? [parseFloat(mm[1]), parseFloat(mm[2])] : null;
    }
    var usedLine = {};
    Object.keys(ents).forEach(function (id) {
      var e = ents[id], a = splitArgs(e.args);
      if (e.type === "TRIMMED_CURVE" && a.length >= 4) {
        var basis = ents[refId(a[1])];
        var trim1 = coordsOf(refId(a[2])), trim2 = coordsOf(refId(a[3]));
        if (basis && basis.type === "LINE" && trim1 && trim2) {
          lines.push([trim1, trim2]);
          usedLine[refId(a[1])] = true;
        } else if (basis && basis.type === "CIRCLE" && trim1 && trim2) {
          var ba = splitArgs(basis.args);
          var place = ents[refId(ba[1])];
          var center = place ? coordsOf(refId(splitArgs(place.args)[1])) : null;
          var r = num(ba[2]);
          if (center && isFinite(r)) {
            arcSegs(center[0], center[1], r,
              Math.atan2(trim1[1] - center[1], trim1[0] - center[0]) * 180 / Math.PI,
              Math.atan2(trim2[1] - center[1], trim2[0] - center[0]) * 180 / Math.PI);
          }
        }
      } else if (e.type === "POLYLINE" && a.length >= 2) {
        var ids = (a[1].match(/#(\d+)/g) || []).map(function (x) { return x.slice(1); });
        for (var i = 0; i + 1 < ids.length; i++) {
          var q1 = coordsOf(ids[i]), q2 = coordsOf(ids[i + 1]);
          if (q1 && q2) lines.push([q1, q2]);
        }
      }
    });
    /* TRIMMED_CURVE の無い LINE は、始点＋方向×大きさで線分にする */
    Object.keys(ents).forEach(function (id) {
      var e = ents[id];
      if (e.type !== "LINE" || usedLine[id]) return;
      var a = splitArgs(e.args);
      var pnt = coordsOf(refId(a[1]));
      var vec = ents[refId(a[2])];
      if (!pnt || !vec || vec.type !== "VECTOR") return;
      var va = splitArgs(vec.args);
      var dir = coordsOf(refId(va[1])), mag = num(va[2]);
      if (!dir || !isFinite(mag)) return;
      var dl = Math.hypot(dir[0], dir[1]);
      if (!dl) return;
      /* SXFでは DIRECTION に終点−始点そのものが入り大きさ1のことが多い。
         大きさが1で方向が単位ベクトルでない場合は方向をそのまま使う */
      var ex = (mag === 1 && Math.abs(dl - 1) > 1e-6) ? dir[0] : dir[0] / dl * mag;
      var ey = (mag === 1 && Math.abs(dl - 1) > 1e-6) ? dir[1] : dir[1] / dl * mag;
      lines.push([pnt, [pnt[0] + ex, pnt[1] + ey]]);
    });
    return lines;
  }
  function linesToDxf(lines) {
    var s = "0\nSECTION\n2\nENTITIES\n";
    lines.forEach(function (l) {
      s += "0\nLINE\n8\n0\n10\n" + l[0][0] + "\n20\n" + l[0][1] + "\n30\n0\n11\n" +
        l[1][0] + "\n21\n" + l[1][1] + "\n31\n0\n";
    });
    return s + "0\nENDSEC\n0\nEOF\n";
  }

  /* ---------- IGES ---------- */
  function parseIges(text) {
    var dir = {}, params = {};
    text.split(/\r?\n/).forEach(function (line) {
      if (line.length < 73) return;
      var sec = line.charAt(72);
      var body = line.slice(0, 72);
      if (sec === "D") {
        var seq = parseInt(line.slice(73), 10);
        if (!dir[seq]) dir[seq] = "";
        dir[seq] += body;
      } else if (sec === "P") {
        var de = parseInt(body.slice(64, 72), 10);
        if (!params[de]) params[de] = "";
        params[de] += body.slice(0, 64);
      }
    });
    var entities = {};
    Object.keys(dir).forEach(function (seq) {
      var d = dir[seq];
      if (d.length < 16) return;
      var type = parseInt(d.slice(0, 8), 10);
      var raw = (params[seq] || "").replace(/;.*$/, "");
      var vals = raw.split(",").map(function (x) {
        x = x.trim();
        if (/^-?\d+$/.test(x)) return parseInt(x, 10);
        var f = parseFloat(x.replace(/[Dd]/, "E"));
        return isFinite(f) ? f : x;
      });
      entities[seq] = { type: type, vals: vals };
    });
    var lines = [], verts = [], indices = [];
    function addTri(a, b, c) {
      var off = verts.length / 3;
      [a, b, c].forEach(function (p) { verts.push(p[0], p[1], p[2] || 0); });
      indices.push(off, off + 1, off + 2);
    }
    function bsplinePoint(deg, knots, weights, ctrl, u) {
      var n = ctrl.length - 1;
      var span = deg;
      while (span < n && u > knots[span + 1]) span++;
      if (u >= knots[n + 1]) span = n;
      var N = [];
      for (var i = 0; i <= n; i++) N[i] = (i === span) ? 1 : 0;
      for (var k = 1; k <= deg; k++) {
        var next = [];
        for (var j = 0; j <= n; j++) {
          var a = 0, b = 0;
          var d1 = knots[j + k] - knots[j];
          var d2 = knots[j + k + 1] - knots[j + 1];
          if (d1 > 0) a = (u - knots[j]) / d1 * (N[j] || 0);
          if (d2 > 0) b = (knots[j + k + 1] - u) / d2 * (N[j + 1] || 0);
          next[j] = a + b;
        }
        N = next;
      }
      var p = [0, 0, 0], wsum = 0;
      for (var q = 0; q <= n; q++) {
        var w = N[q] * (weights[q] || 1);
        wsum += w;
        p[0] += w * ctrl[q][0]; p[1] += w * ctrl[q][1]; p[2] += w * (ctrl[q][2] || 0);
      }
      if (wsum) { p[0] /= wsum; p[1] /= wsum; p[2] /= wsum; }
      return p;
    }
    function bsplineBasis(deg, knots, n, u) {
      var span = deg;
      while (span < n && u > knots[span + 1]) span++;
      if (u >= knots[n + 1]) span = n;
      var N = [];
      for (var i = 0; i <= n; i++) N[i] = (i === span) ? 1 : 0;
      for (var k = 1; k <= deg; k++) {
        var next = [];
        for (var j = 0; j <= n; j++) {
          var a = 0, b = 0;
          var d1 = knots[j + k] - knots[j];
          var d2 = knots[j + k + 1] - knots[j + 1];
          if (d1 > 0) a = (u - knots[j]) / d1 * (N[j] || 0);
          if (d2 > 0) b = (knots[j + k + 1] - u) / d2 * (N[j + 1] || 0);
          next[j] = a + b;
        }
        N = next;
      }
      return N;
    }
    Object.keys(entities).forEach(function (seq) {
      var e = entities[seq], v = e.vals;
      try {
        if (e.type === 110 && v.length >= 7) {
          lines.push([[v[1], v[2], v[3]], [v[4], v[5], v[6]]]);
        } else if (e.type === 116 && v.length >= 4) {
          lines.push([[v[1], v[2], v[3]], [v[1], v[2], v[3]]]);
        } else if (e.type === 100 && v.length >= 8) {
          var z = v[1], cx = v[2], cy = v[3];
          var a0 = Math.atan2(v[5] - cy, v[4] - cx);
          var a1 = Math.atan2(v[7] - cy, v[6] - cx);
          var r = Math.hypot(v[4] - cx, v[5] - cy);
          if (a1 <= a0) a1 += Math.PI * 2;
          var prev = null;
          for (var i = 0; i <= 36; i++) {
            var a = a0 + (a1 - a0) * i / 36;
            var p = [cx + r * Math.cos(a), cy + r * Math.sin(a), z];
            if (prev) lines.push([prev, p]);
            prev = p;
          }
        } else if (e.type === 106 && v.length >= 4) {
          /* IP=1: 106,1,N,ZT,X1,Y1,…（ZTの次から座標）
             IP=2: 106,2,N,X1,Y1,Z1,…  IP=3: 106,3,N,X1,Y1,Z1,I1,J1,K1,… */
          var ip = v[1], count = v[2], pts = [], idx = 3;
          if (ip === 1) {
            var zt = v[3]; idx = 4;
            for (var j = 0; j < count; j++) { pts.push([v[idx], v[idx + 1], zt]); idx += 2; }
          } else if (ip === 3) {
            for (var k3 = 0; k3 < count; k3++) { pts.push([v[idx], v[idx + 1], v[idx + 2]]); idx += 6; }
          } else {
            for (var k2 = 0; k2 < count; k2++) { pts.push([v[idx], v[idx + 1], v[idx + 2]]); idx += 3; }
          }
          pts = pts.filter(function (pp) { return pp.every(isFinite); });
          for (var q = 0; q + 1 < pts.length; q++) lines.push([pts[q], pts[q + 1]]);
        } else if (e.type === 126 && v.length >= 8) {
          var K = v[1], M = v[2], N2 = K - M + 1;
          var knots = v.slice(7, 7 + N2 + 2 * M + 1);
          var w0 = 7 + knots.length;
          var weights = v.slice(w0, w0 + K + 1);
          var c0 = w0 + K + 1, ctrl = [];
          for (var c = 0; c <= K; c++) ctrl.push([v[c0 + c * 3], v[c0 + c * 3 + 1], v[c0 + c * 3 + 2]]);
          var u0 = v[c0 + (K + 1) * 3], u1 = v[c0 + (K + 1) * 3 + 1];
          if (!isFinite(u0)) u0 = knots[M];
          if (!isFinite(u1)) u1 = knots[knots.length - M - 1];
          var prev2 = null;
          for (var s = 0; s <= 48; s++) {
            var pp = bsplinePoint(M, knots, weights, ctrl, u0 + (u1 - u0) * s / 48);
            if (prev2) lines.push([prev2, pp]);
            prev2 = pp;
          }
        } else if (e.type === 128 && v.length >= 12) {
          var K1 = v[1], K2 = v[2], M1 = v[3], M2 = v[4];
          var N1 = K1 - M1 + 1, N2b = K2 - M2 + 1;
          var kuLen = N1 + 2 * M1 + 1, kvLen = N2b + 2 * M2 + 1;
          var ku = v.slice(10, 10 + kuLen);
          var kv = v.slice(10 + kuLen, 10 + kuLen + kvLen);
          var ww0 = 10 + kuLen + kvLen;
          var wts = v.slice(ww0, ww0 + (K1 + 1) * (K2 + 1));
          var cc0 = ww0 + (K1 + 1) * (K2 + 1);
          /* 制御点・重みは第1添字が最も速く変わる順
             W(0,0),W(1,0),…,W(K1,0),W(0,1),… */
          var grid = [], wgrid = [];
          for (var a2 = 0; a2 <= K1; a2++) {
            grid[a2] = []; wgrid[a2] = [];
            for (var b2 = 0; b2 <= K2; b2++) {
              var o = cc0 + ((b2 * (K1 + 1)) + a2) * 3;
              grid[a2][b2] = [v[o], v[o + 1], v[o + 2]];
              wgrid[a2][b2] = wts[b2 * (K1 + 1) + a2] || 1;
            }
          }
          var U0 = v[cc0 + (K1 + 1) * (K2 + 1) * 3], U1 = v[cc0 + (K1 + 1) * (K2 + 1) * 3 + 1];
          var V0 = v[cc0 + (K1 + 1) * (K2 + 1) * 3 + 2], V1 = v[cc0 + (K1 + 1) * (K2 + 1) * 3 + 3];
          if (!isFinite(U0)) U0 = ku[M1];
          if (!isFinite(U1)) U1 = ku[ku.length - M1 - 1];
          if (!isFinite(V0)) V0 = kv[M2];
          if (!isFinite(V1)) V1 = kv[kv.length - M2 - 1];
          function surfPoint(u, vv) {
            var bu = bsplineBasis(M1, ku, K1, u), bv = bsplineBasis(M2, kv, K2, vv);
            var p = [0, 0, 0], wsum = 0;
            for (var i2 = 0; i2 <= K1; i2++) for (var j2 = 0; j2 <= K2; j2++) {
              var w = bu[i2] * bv[j2] * wgrid[i2][j2];
              if (!w) continue;
              wsum += w;
              p[0] += w * grid[i2][j2][0];
              p[1] += w * grid[i2][j2][1];
              p[2] += w * (grid[i2][j2][2] || 0);
            }
            if (wsum) { p[0] /= wsum; p[1] /= wsum; p[2] /= wsum; }
            return p;
          }
          var SEG = 14, pts2 = [];
          for (var iu = 0; iu <= SEG; iu++) {
            pts2[iu] = [];
            for (var iv2 = 0; iv2 <= SEG; iv2++)
              pts2[iu][iv2] = surfPoint(U0 + (U1 - U0) * iu / SEG, V0 + (V1 - V0) * iv2 / SEG);
          }
          for (var x = 0; x < SEG; x++) for (var y = 0; y < SEG; y++) {
            addTri(pts2[x][y], pts2[x + 1][y], pts2[x + 1][y + 1]);
            addTri(pts2[x][y], pts2[x + 1][y + 1], pts2[x][y + 1]);
          }
        }
      } catch (err) { /* 読めない要素は飛ばし、全体で判定する */ }
    });
    return { lines: lines, vertices: verts, indices: indices,
      entityCount: Object.keys(entities).length };
  }
  function meshToObj(mesh, name) {
    var s = "# " + name + "\n";
    for (var i = 0; i < mesh.vertices.length; i += 3)
      s += "v " + mesh.vertices[i] + " " + mesh.vertices[i + 1] + " " + mesh.vertices[i + 2] + "\n";
    for (var j = 0; j < mesh.indices.length; j += 3)
      s += "f " + (mesh.indices[j] + 1) + " " + (mesh.indices[j + 1] + 1) + " " +
        (mesh.indices[j + 2] + 1) + "\n";
    return s;
  }
  function addBrepMesh(file, mesh) {
    var api = window.__brepTest;
    if (!api || !api.addMeshBody) throw new Error("B-Rep本体の準備ができていません");
    api.addMeshBody(baseName(file.name), mesh.vertices, mesh.indices);
    try { api.fitView(); } catch (e) {}
    setStatus("取り込みました: " + file.name + "（三角形 " + (mesh.indices.length / 3) + " 枚）");
    closeModalSoon();
  }
  function addBrepLines(file, lines) {
    var api = window.__brepTest;
    if (!api || !api.saveSketchEntities) throw new Error("B-Rep本体の準備ができていません");
    var ents = lines.filter(function (l) {
      return Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) > 1e-9;
    }).map(function (l) {
      return { kind: "line", p1: [l[0][0], l[0][1]], p2: [l[1][0], l[1][1]] };
    });
    if (!ents.length) throw new Error("スケッチ線が読み取れませんでした");
    api.saveSketchEntities(baseName(file.name), ents, "XY", 0);
    setStatus("スケッチとして取り込みました: " + file.name + "（線 " + ents.length + " 本）");
    closeModalSoon();
  }
  function parseDxfSketch(text) {
    var raw = text.split(/\r?\n/), pairs = [];
    for (var i = 0; i + 1 < raw.length; i += 2) pairs.push([raw[i].trim(), raw[i + 1].trim()]);
    var ents = [], cur = null, section = null, expecting = false;
    function flush() {
      if (!cur) return;
      var d = cur.data, num = function (k) { return parseFloat(d[k]); };
      if (cur.type === "LINE" && isFinite(num("10")))
        ents.push({ kind: "line", p1: [num("10"), num("20")], p2: [num("11"), num("21")] });
      else if (cur.type === "CIRCLE" && isFinite(num("40")))
        ents.push({ kind: "circle", center: [num("10"), num("20")], r: num("40") });
      else if (cur.type === "ARC" && isFinite(num("40"))) {
        var a1 = num("50") * Math.PI / 180, a2 = num("51") * Math.PI / 180;
        if (a2 <= a1) a2 += Math.PI * 2;
        ents.push({ kind: "arc", center: [num("10"), num("20")], r: num("40"), a1: a1, a2: a2 });
      } else if (cur.type === "LWPOLYLINE" && cur.pts.length > 1) {
        for (var j = 0; j + 1 < cur.pts.length; j++)
          ents.push({ kind: "line", p1: cur.pts[j], p2: cur.pts[j + 1] });
        if (cur.closed && cur.pts.length > 2)
          ents.push({ kind: "line", p1: cur.pts[cur.pts.length - 1], p2: cur.pts[0] });
      }
      cur = null;
    }
    pairs.forEach(function (pr) {
      var code = pr[0], val = pr[1];
      if (code === "0") {
        flush();
        if (val === "SECTION") expecting = true;
        else if (val === "ENDSEC") section = null;
        else if ((section === "ENTITIES" || !section) &&
                 ["LINE", "CIRCLE", "ARC", "LWPOLYLINE"].indexOf(val) >= 0)
          cur = { type: val, data: {}, pts: [], closed: false, lastX: null };
      } else if (expecting && code === "2") { section = val; expecting = false; }
      else if (cur) {
        if (cur.type === "LWPOLYLINE" && code === "10") cur.lastX = parseFloat(val);
        else if (cur.type === "LWPOLYLINE" && code === "20" && cur.lastX != null) {
          cur.pts.push([cur.lastX, parseFloat(val)]); cur.lastX = null;
        } else if (cur.type === "LWPOLYLINE" && code === "70")
          cur.closed = (parseInt(val, 10) & 1) === 1;
        else if (!(code in cur.data)) cur.data[code] = val;
      }
    });
    flush();
    return ents;
  }
  async function tryEmbedded(file) {
    var buffer = await file.arrayBuffer();
    var bytes = new Uint8Array(buffer);
    if (!(bytes[0] === 0x50 && bytes[1] === 0x4b)) return false;
    var zip = await unzipEntries(buffer);
    var cand = zip.entries.filter(function (e) {
      return /\.(stl|obj|step|stp|iges|igs|ply|glb|dae|dxf)$/i.test(e.name);
    })[0];
    if (!cand) return false;
    var data = await zip.read(cand);
    var inner = new File([data], cand.name.split("/").pop());
    setStatus("同梱されていた " + cand.name + " を取り込みます");
    await handleFile(inner, true);
    return true;
  }

  async function handleFile(file, embedded) {
    var ext = extOf(file.name);
    setStatus("読み込み中: " + file.name);
    try {
      if (NATIVE[ext] && !(ext === "pdf" && mode === "2d")) {
        if (!embedded && await tryEmbedded(file)) return;
        fail(NATIVE[ext]);
        return;
      }
      if (ext === "x_b") {
        fail("Parasolid .x_b（バイナリ）は直接は読めません。.x_t（テキスト）かSTEPで書き出してください。");
        return;
      }
      if (mode === "2d") {
        if (["dxf", "jww", "jwc", "sfc", "p21", "svg", "pdf", "json", "geojson",
             "xml", "gml", "step", "stp"].indexOf(ext) >= 0) {
          if (!delegate(file, "fileInput")) fail("2D本体の読み込み口が見つかりませんでした。");
          return;
        }
        if (ext === "iges" || ext === "igs") {
          var ig2 = parseIges(await file.text());
          if (!ig2.lines.length) { fail("IGESから線・円弧・曲線が読み取れませんでした。"); return; }
          delegateText(baseName(file.name) + ".dxf", linesToDxf(ig2.lines), "fileInput");
          return;
        }
        fail("." + ext + " は2Dでは直接読めません。DXF／JWW／SXF（SFC・P21）／SVG／PDFで書き出してください。");
        return;
      }
      if (mode === "3d") {
        if (["stl", "obj", "dxf", "json", "3mf", "jww", "step", "stp", "svg",
             "gml", "xml", "dae", "kmz", "glb", "3ds"].indexOf(ext) >= 0) {
          if (!delegate(file, "file-input")) fail("3D本体の読み込み口が見つかりませんでした。");
          return;
        }
        if (ext === "ply") {
          var meshPly = parsePly(await file.arrayBuffer());
          delegateText(baseName(file.name) + ".obj", meshToObj(meshPly, file.name), "file-input");
          return;
        }
        if (ext === "sfc" || ext === "p21") {
          var sxfLines = parseSxfLines(await file.text());
          if (!sxfLines.length) { fail("SXFから線が読み取れませんでした。"); return; }
          delegateText(baseName(file.name) + ".dxf", linesToDxf(sxfLines), "file-input");
          return;
        }
        if (ext === "iges" || ext === "igs") {
          var ig3 = parseIges(await file.text());
          if (ig3.indices.length) {
            delegateText(baseName(file.name) + ".obj",
              meshToObj({ vertices: ig3.vertices, indices: ig3.indices }, file.name), "file-input");
          } else if (ig3.lines.length) {
            delegateText(baseName(file.name) + ".dxf", linesToDxf(ig3.lines), "file-input");
          } else fail("IGESから曲面・線が読み取れませんでした。");
          return;
        }
        if (ext === "x_t") {
          var xt = await file.text();
          var igx = parseIges(xt);
          if (igx.indices.length || igx.lines.length) {
            if (igx.indices.length)
              delegateText(baseName(file.name) + ".obj",
                meshToObj({ vertices: igx.vertices, indices: igx.indices }, file.name), "file-input");
            else delegateText(baseName(file.name) + ".dxf", linesToDxf(igx.lines), "file-input");
          } else fail("Parasolid .x_t から読める形状が見つかりませんでした。STEPで書き出してください。");
          return;
        }
        fail("." + ext + " は直接読めません。STEP／IGES／STL／OBJ／GLBで書き出してください。");
        return;
      }
      /* B-Rep */
      var api = window.__brepTest;
      if (!api) { fail("B-Rep本体の準備ができていません。少し待ってからもう一度選んでください。"); return; }
      if (ext === "stl" && api.parseSTL) {
        var stl = api.parseSTL(new Uint8Array(await file.arrayBuffer()));
        addBrepMesh(file, stl); return;
      }
      if (ext === "obj" && api.parseOBJ) {
        var objs = api.parseOBJ(await file.text());
        if (!objs.length) { fail("OBJから面が読み取れませんでした。"); return; }
        objs.forEach(function (o, i) {
          api.addMeshBody(objs.length > 1 ? baseName(file.name) + " / " + (o.name || i + 1)
            : baseName(file.name), o.vertices, o.indices);
        });
        try { api.fitView(); } catch (e) {}
        setStatus("取り込みました: " + file.name);
        closeModalSoon(); return;
      }
      if (ext === "ply") { addBrepMesh(file, parsePly(await file.arrayBuffer())); return; }
      if (ext === "3mf") { addBrepMesh(file, await parse3mf(await file.arrayBuffer())); return; }
      if (ext === "glb" || ext === "dae") {
        /* 既存のGLB/DAE取込へ渡すため、同形式のまま本体ボタンを使う代わりに
           ここで最小解析する（GLBはPOSITION＋indices、DAEはfloat_array＋p） */
        if (ext === "dae") {
          var daeText = await file.text();
          var fa = daeText.match(/<float_array[^>]*>([^<]+)</);
          var pp = daeText.match(/<p>([^<]+)</);
          if (!fa || !pp) { fail("DAEの形状が見つかりませんでした。"); return; }
          var dv2 = fa[1].trim().split(/\s+/).map(Number);
          var dp = pp[1].trim().split(/\s+/).map(Number);
          var stride = Math.max(1, Math.round(dp.length / (dv2.length / 3))) || 1;
          var di = [];
          for (var di2 = 0; di2 + 2 * stride < dp.length + 1 && di2 + 2 < dp.length; di2 += stride * 3)
            di.push(dp[di2], dp[di2 + stride], dp[di2 + stride * 2]);
          addBrepMesh(file, { vertices: dv2, indices: di });
          return;
        }
        var buf = await file.arrayBuffer();
        var dv3 = new DataView(buf);
        if (dv3.getUint32(0, true) !== 0x46546c67) { fail("GLB形式ではありません。"); return; }
        var jsonLen = dv3.getUint32(12, true);
        var gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
        var binOff = 20 + jsonLen + 8;
        function accData(ai) {
          var acc = gltf.accessors[ai], bv = gltf.bufferViews[acc.bufferView];
          var off = binOff + (bv.byteOffset || 0) + (acc.byteOffset || 0);
          var Ctor = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array,
            5121: Uint8Array }[acc.componentType];
          var ncomp = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
          return Array.from(new Ctor(buf, off, acc.count * ncomp));
        }
        var added = 0;
        (gltf.meshes || []).forEach(function (mesh) {
          (mesh.primitives || []).forEach(function (prim) {
            if (!prim.attributes || prim.attributes.POSITION == null) return;
            var pos = accData(prim.attributes.POSITION);
            var idx = prim.indices != null ? accData(prim.indices)
              : pos.map(function (_, i) { return i / 3; }).filter(Number.isInteger);
            var verts = [];
            for (var vi = 0; vi < pos.length; vi += 3)
              verts.push(pos[vi] * 1000, -pos[vi + 2] * 1000, pos[vi + 1] * 1000);
            api.addMeshBody(mesh.name || baseName(file.name), verts, idx);
            added++;
          });
        });
        if (!added) { fail("GLBに形状が見つかりませんでした。"); return; }
        try { api.fitView(); } catch (e) {}
        setStatus("取り込みました: " + file.name);
        closeModalSoon(); return;
      }
      if (ext === "step" || ext === "stp") {
        var stepText = await file.text();
        var proj = api.getProject();
        var id = "b141_" + Date.now().toString(36);
        proj.bodies.push({
          id: id, name: baseName(file.name), alpha: 1, visible: true, group: "",
          color: "#5b8def",
          features: [{ id: "f141_" + Date.now().toString(36), type: "import",
            stepText: stepText, name: "STEP取り込み" }]
        });
        api.setProject(proj);
        api.rebuild();
        setStatus("STEP取り込みを開始しました: " + file.name);
        closeModalSoon(); return;
      }
      if (ext === "dxf") {
        var ents = parseDxfSketch(await file.text());
        if (!ents.length) { fail("DXFから図形が読み取れませんでした。"); return; }
        api.saveSketchEntities(baseName(file.name), ents, "XY", 0);
        setStatus("スケッチとして取り込みました: " + file.name + "（" + ents.length + " 要素）");
        closeModalSoon(); return;
      }
      if (ext === "sfc" || ext === "p21") {
        addBrepLines(file, parseSxfLines(await file.text())); return;
      }
      if (ext === "iges" || ext === "igs") {
        var igb = parseIges(await file.text());
        if (igb.indices.length) addBrepMesh(file, { vertices: igb.vertices, indices: igb.indices });
        else if (igb.lines.length) addBrepLines(file, igb.lines);
        else fail("IGESから曲面・線が読み取れませんでした。");
        return;
      }
      if (ext === "x_t") {
        var igxt = parseIges(await file.text());
        if (igxt.indices.length) addBrepMesh(file, { vertices: igxt.vertices, indices: igxt.indices });
        else if (igxt.lines.length) addBrepLines(file, igxt.lines);
        else fail("Parasolid .x_t から読める形状が見つかりませんでした。STEPで書き出してください。");
        return;
      }
      if (["json", "zbrep"].indexOf(ext) >= 0) {
        var data = JSON.parse(await file.text());
        if (data && data.format === "oekaki-cad-common" && api.importCommonData) {
          api.importCommonData(data, file.name);
        } else if (data && Array.isArray(data.bodies)) {
          api.setProject(data); api.rebuild();
        } else { fail("JSONの形式が分かりませんでした。"); return; }
        setStatus("取り込みました: " + file.name);
        closeModalSoon(); return;
      }
      fail("." + ext + " はB-Repでは直接読めません。STEP／IGES／STL／OBJ／GLBで書き出してください。");
    } catch (e) {
      fail("読み込みに失敗しました: " + (e && e.message ? e.message : e));
    }
  }

  /* ---------- インポートボタン設置 ---------- */
  function injectBrepImport() {
    if (mode !== "brep") return;
    var items = document.querySelectorAll(".ok-ribbon .ok-item");
    var newItem = null, openItem = null;
    items.forEach(function (it) {
      var lb = it.querySelector(".ok-lb");
      var t = lb ? lb.textContent.trim() : "";
      if (t === "新規" && !newItem) newItem = it;
      if (t === "開く" && !openItem) openItem = it;
    });
    if (!newItem || !openItem || newItem.parentNode !== openItem.parentNode) return;
    if ($("ok141-import-item")) return;
    var b = openItem.cloneNode(true);
    b.id = "ok141-import-item";
    b.removeAttribute("data-ok-unified");
    var bl = b.querySelector(".ok-lb");
    if (bl) bl.textContent = "インポート";
    b.title = "OBJ/STL/GLB/DAE/PLY/STEP/IGES/3MF/DXF/SXF等をインポート（読めない形式は理由を表示）";
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation(); openImport();
    }, true);
    openItem.parentNode.insertBefore(b, openItem);
  }
  function setupImportButtons() {
    if (mode === "3d") {
      var btn = $("btn-import");
      if (btn && !btn.dataset.ok141) {
        btn.dataset.ok141 = "1";
        btn.title = "OBJ/STL/GLB/DAE/PLY/STEP/IGES/3MF/DXF/JWW/SXF等をインポート（読めない形式は理由を表示）";
        btn.addEventListener("click", function (e) {
          e.preventDefault(); e.stopPropagation(); openImport();
        }, true);
      }
      var fi = $("file-input");
      if (fi) fi.setAttribute("accept", ACCEPT);
      var mi = $("mobile-file-input");
      if (mi) mi.setAttribute("accept", ACCEPT);
    }
    if (mode === "2d") {
      var fi2 = $("fileInput");
      if (fi2) fi2.setAttribute("accept", ACCEPT);
    }
    injectBrepImport();
  }

  window.__okImport141 = {
    open: openImport,
    handleFile: handleFile,
    parsePly: parsePly,
    parse3mf: parse3mf,
    parseIges: parseIges,
    parseSxfLines: parseSxfLines,
    readable: readableList(),
    unreadable: UNREADABLE.slice()
  };
  function init() {
    mobileCss();
    setupBrepMobile();
    setupImportButtons();
    setInterval(function () { setupBrepMobile(); setupImportButtons(); }, 900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
