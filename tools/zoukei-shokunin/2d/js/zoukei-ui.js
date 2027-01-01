/* ============================================================
   造形職人 2D — 新レイアウトのアダプタ
   ・上：タイトル行（SELENE 2D CAD / 3D CAD 切替）＋タブ＋リボン
   ・リボンのボタンは、既存のボタン要素をそのまま移動して使う
     （クリック処理・状態表示は元のまま一切変わらない）
   ・2回目以降に出てくる同じボタンは「代理ボタン」で元のボタンを押す
   ・右パネル：道具の設定／レイヤー／プロパティ／シート／マイ部品
   ============================================================ */
(function () {
  "use strict";
  var VERSION = "Ver.20270101.1.47";

  function $(id) { return document.getElementById(id); }
  function toolBtn(name) { return document.querySelector('.tool-btn[data-tool="' + name + '"]'); }
  function visible(el) {
    if (!el) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }
  function flash(el) {
    if (!el) return;
    try { el.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
    el.classList.add("ok-flash");
    setTimeout(function () { el.classList.remove("ok-flash"); }, 1600);
  }
  /* パネルが閉じていたら開けてから、中のボタンを押す */
  function openThen(openerId, panelId, targetId, delay) {
    var panel = $(panelId);
    if (panel && !visible(panel)) {
      var op = $(openerId);
      if (op) op.click();
    }
    setTimeout(function () { var t = $(targetId); if (t) t.click(); }, delay || 90);
  }
  function openPanelOnly(openerId, panelId) {
    var panel = $(panelId);
    if (panel && !visible(panel)) { var op = $(openerId); if (op) op.click(); }
  }

  /* ---------- アイテム定義 ----------
     {id} = 既存ボタンを移動 / {tool} = 道具ボタンを移動
     {pid}/{ptool} = 代理ボタン（元のボタンを押す）
     {fn} = 専用処理 / {href} = リンク / {folder} = 畳みフォルダ */
  function B(id, lb, ic) { return { id: id, lb: lb, ic: ic }; }
  function T(tool, lb, ic) { return { tool: tool, lb: lb, ic: ic }; }
  function PB(id, lb, ic) { return { pid: id, lb: lb, ic: ic }; }
  function PT(tool, lb, ic) { return { ptool: tool, lb: lb, ic: ic }; }
  function FN(fn, lb, ic) { return { fn: fn, lb: lb, ic: ic }; }
  function LK(href, lb, ic) { return { href: href, lb: lb, ic: ic }; }
  function FD(fid, lb, ic) { return { folder: fid, lb: lb + " ▸", ic: ic }; }

  function panelClick(openerId, panelId, targetId) {
    return function () { openThen(openerId, panelId, targetId); };
  }
  function panelOpen(openerId, panelId) {
    return function () { openPanelOnly(openerId, panelId); };
  }
  function flashId(id) { return function () { flash($(id)); }; }
  function flashSel(sel) { return function () { flash(document.querySelector(sel)); }; }

  var FOLDERS = {
    "f-lib2d": {
      title: "部品ライブラリ",
      groups: [{ name: "種類から選ぶ", items: [
        FN(panelOpen("btnLibrary", "nx2-lib-panel"), "ねじ・ボルト", "🔩"),
        FN(panelOpen("btnLibrary", "nx2-lib-panel"), "歯車・機械", "⚙"),
        FN(panelOpen("btnLibrary", "nx2-lib-panel"), "フランジ・継手", "⭕"),
        FN(panelOpen("btnLibrary", "nx2-lib-panel"), "電気の記号", "⚡"),
        FN(panelOpen("btnLibrary", "nx2-lib-panel"), "配管", "🚰"),
        FN(panelOpen("btnLibrary", "nx2-lib-panel"), "型紙の部品", "👕"),
        FN(panelOpen("btnLibrary", "nx2-lib-panel"), "建物の記号", "🏠")
      ] }]
    }
  };

  var TABS = [
    { key: "home", label: "ホーム", groups: [
      { name: "ファイル", items: [B("btnNew", "新規", "📄"), FN(function () { if (window.__okImport141) window.__okImport141.open(); }, "インポート", "📥"), FN(function () { if (window.__okVector141) window.__okVector141.open(); }, "ベクター変換", "🪄"), B("btnOpenMulti", "開く", "📂"), B("btnSaveJson", "保存", "💾"), B("btnSaveExchangeJson", "共通JSONで保存", "💾"), B("btnOpenCommonJson", "共通JSONを開く", "📂"), B("btnPrintDialog", "印刷", "🖨")] },
      { name: "はじめの道具", items: [T("line", "線", "✏️"), T("rect", "四角", "⬜"), T("circle", "円", "⭕"), T("dim", "寸法", "📏")] },
      { name: "やり直し", items: [B("btnUndo", "元に戻す", "↩"), B("btnRedo", "やり直し", "↪"), B("btnDeleteSelectedTool", "削除", "🗑")] },
      { name: "線の分割", items: [B("btn132-split-line", "線を分割", "✂")] },
      { name: "開いた図面", items: [B("btnRecentFiles", "最近のファイル", "🕘"), B("btnCompare", "図面比較", "🔍")] }
    ] },
    { key: "view", label: "表示", groups: [
      { name: "見る", items: [B("btnZoomExtents", "全体表示", "🔍"), B("btnResetOrigin", "原点へ", "🏠"), PB("btnFullscreen", "全画面", "⛶")] },
      { name: "画面の動き", items: [T("pan", "パン", "✋")] },
      { name: "マス目と吸着", items: [B("togGrid", "グリッド", "▦"), B("togSnapGrid", "グリッドスナップ", "🧲"), B("snapEndpoint", "端点", "□"), B("snapMidpoint", "中点", "△"), B("snapCenter", "中心", "○"), B("snapIntersection", "交点", "✕"), B("togOrthoBtn", "直角モード", "⊥"), B("togJwMode", "クロック操作", "⏱")] },
      { name: "レイヤー", items: [PB("btnAddLayer", "レイヤー追加", "➕")] },
      { name: "シート", items: [FN(flashSel("#sheetTabs"), "シート切替", "🗂"), FN(function () {
        var bar = $("sheetTabs");
        if (bar) { var bs = bar.querySelectorAll("button"); for (var i = 0; i < bs.length; i++) { if (bs[i].textContent.indexOf("＋シート") >= 0) { bs[i].click(); return; } } }
        flash(bar);
      }, "シート追加", "📄")] }
    ] },
    { key: "draw", label: "作図", groups: [
      { name: "線と形", items: [T("select", "選択", "👆"), PT("line", "線", "✏️"), T("polyline", "連続線", "〰"), PT("rect", "四角", "⬜"), T("polygon", "多角形", "🔷"), PT("circle", "円", "⭕"), T("arc", "円弧", "🌙"), T("ellipse", "楕円", "🥚"), T("spline", "なめらか曲線", "🎢")] },
      { name: "補助の線", items: [T("centerline", "中心線", "➕"), T("xline", "補助線", "📏"), B("btnClearXlines", "補助線全消去", "🧹")] },
      { name: "塗る", items: [T("hatch", "塗りつぶし", "🎨")] },
      { name: "文字と表", items: [T("text", "文字", "🔤"), T("point", "点を置く", "📍"), T("table", "表を作る", "📊")] },
      { name: "部品を使う", items: [FD("f-lib2d", "部品を使う", "🧩"), FN(flashId("nx2-myparts-box"), "マイ部品", "⭐")] },
      { name: "写真から作る", items: [B("btnImageTrace", "画像トレース", "🖼")] }
    ] },
    { key: "edit", label: "修正", groups: [
      { name: "やり直し", items: [PB("btnUndo", "元に戻す", "↩"), PB("btnRedo", "やり直し", "↪"), PB("btnDeleteSelectedTool", "削除", "🗑")] },
      { name: "動かす・変える", items: [T("move", "移動", "↔"), T("snapmove", "ピッタリ移動", "🎯"), T("copy", "複写", "📋"), T("rotate", "回転", "🔄"), T("mirror", "反転", "🪞"), T("scale", "拡大縮小", "🔍"), T("array", "配列複写", "▦")] },
      { name: "線を整える", items: [T("offset", "オフセット", "⇶"), T("corner", "コーナー処理", "📐"), T("trim", "トリム", "✂"), T("break", "切断", "✄"), T("divide", "等分割", "➗"), T("fillet", "角を丸く", "◠"), T("chamfer", "角を斜めに", "◢")] },
      { name: "選び方", items: [B("btnMultiSelectMode", "連続選択", "👆")] }
    ] },
    { key: "pattern", label: "型紙・裁断", groups: [
      { name: "型紙の印", items: [
        B("btnPattern", "型紙", "👕"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-seam-btn"), "縫い代", "↔"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-stitch-btn"), "縫い線", "┆"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-notch-btn"), "ノッチ", "🔻"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-dart-btn"), "ダーツ", "🎯"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-point-btn"), "点を置く", "📍"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-grain-btn"), "布目線", "🧵"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-fold-btn"), "「わ」", "🔖"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-label-btn"), "名前を置く", "🏷")
      ] },
      { name: "サイズ違いを作る", items: [FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-grade-btn"), "グレーディング", "📐")] },
      { name: "生地に並べる", items: [
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-fab-place-btn"), "生地を置く", "🧺"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-fab-pack-btn"), "パーツを並べる", "🧩"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-fab-rot-btn"), "90°回転", "🔄"),
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-fab-yosun-btn"), "用尺を計算", "📏")
      ] },
      { name: "型紙の自動配置", items: [
        B("btnNesting", "ネスティング", "🧺"),
        FN(panelClick("btnNesting", "nx2-nest-panel", "nx2-nest-detect"), "パーツを取り込む", "📥"),
        FN(panelClick("btnNesting", "nx2-nest-panel", "nx2-nest-run"), "自動で配置", "🧩"),
        FN(panelOpen("btnNesting", "nx2-nest-panel"), "材料を選ぶ", "🧶")
      ] },
      { name: "印刷とカッター", items: [
        FN(panelClick("btnPattern", "nx2-pattern-panel", "nx2-tile-btn"), "実寸分割印刷", "🖨"),
        FN(panelClick("btnNesting", "nx2-nest-panel", "nx2-nest-svg"), "レーザー用SVG", "🔆"),
        FN(panelClick("btnNesting", "nx2-nest-panel", "nx2-nest-dxf"), "レーザー用DXF", "🔆")
      ] }
    ] },
    { key: "measure", label: "計測", groups: [
      { name: "測る", items: [T("measure", "距離・角度", "📏"), T("area", "面積・周長", "⬔")] },
      { name: "寸法を入れる", items: [PT("dim", "寸法線", "📐"), T("dimr", "半径寸法", "◔"), T("dimd", "直径寸法", "⭕"), T("leader", "引出線・注記", "↗")] },
      { name: "道具を置く", items: [
        B("btnMeasure", "計測図形", "🧭"),
        FN(panelClick("btnMeasure", "nx2-measure-panel", "nx2-ms-ruler-arm"), "定規（手で置く）", "📏"),
        FN(panelClick("btnMeasure", "nx2-measure-panel", "nx2-ms-ruler-auto"), "定規（図の横）", "📏"),
        FN(panelClick("btnMeasure", "nx2-measure-panel", "nx2-ms-prot-arm"), "分度器（手で置く）", "🧭"),
        FN(panelClick("btnMeasure", "nx2-measure-panel", "nx2-ms-prot-auto"), "分度器（図の横）", "🧭")
      ] }
    ] },
    { key: "export", label: "書き出し", groups: [
      { name: "印刷", items: [PB("btnPrintDialog", "印刷 / PDF", "🖨"), B("btnExportPng", "PNG", "🖼")] },
      { name: "ファイルで出す", items: [FN(function () { var b = $("btnExportDxf"); if (b) b.click(); }, "DXF", "DXF"), FN(function () { var b = $("btnExportSvg"); if (b) b.click(); }, "SVG", "SVG"),
        FN(function () {
          if (!window.__okHtmlExport || !window.CADIO) return;
          var svg = window.CADIO.exportSvg(true);
          window.__okHtmlExport.download2d("造形職人 2Dビューワー", svg, "zokei-2d-viewer.html");
        }, "HTML（平面ビューワー）", "🌐")] },
      { name: "3Dとやり取り", items: [B("btnSendTo3d", "3Dへ送る", "🚀"), B("btnSaveSeleneExchange", "3Dへ書出", "🔁"), PB("btnSaveExchangeJson", "共通JSONで保存", "💾"), PB("btnOpenCommonJson", "共通JSONを開く", "📂")] }
    ] },
    { key: "learn", label: "学習", groups: [
      { name: "自動デモ", items: [B("btnNx2Demo", "学習デモ", "🎬"), FN(panelClick("btnNx2Demo", "nx2-demo-panel", "nx2-demo-takeover"), "ここから自分で作る", "✋")] },
      { name: "手取り足取り", items: [
        B("btnNx2Guide", "ガイド", "🧭"),
        FN(panelClick("btnNx2Guide", "nx2-guide-panel", "nx2-guide-start"), "最初から", "⏮"),
        FN(panelClick("btnNx2Guide", "nx2-guide-panel", "nx2-guide-play"), "自動再生", "▶"),
        FN(function () { openPanelOnly("btnNx2Guide", "nx2-guide-panel"); setTimeout(function () { var t = $("nx2-guide-box-image"); if (t) t.click(); var g = $("nx2-guide-gen"); if (g) g.click(); }, 120); }, "下書き生成（写真）", "🖼"),
        FN(function () { openPanelOnly("btnNx2Guide", "nx2-guide-panel"); setTimeout(function () { var t = $("nx2-guide-box-cad"); if (t) t.click(); var g = $("nx2-guide-gen"); if (g) g.click(); }, 120); }, "下書き生成（図面）", "📐"),
        FN(panelOpen("btnNx2Guide", "nx2-guide-panel"), "範囲を入れる", "⬚"),
        FN(panelClick("btnNx2Guide", "nx2-guide-panel", "nx2-guide-del"), "下書きを消す", "🧹")
      ] },
      { name: "サンプル", items: [B("btnSample", "サンプル図面", "📚"), FN(panelOpen("btnSample", "nx2-sample-menu"), "洋服パターン集", "👕"), FN(panelOpen("btnSample", "nx2-sample-menu"), "コスプレパターン集", "🎭")] }
    ] },
    { key: "settings", label: "設定", groups: [
      { name: "マス目・吸着", items: [FN(flashId("gridStepSelect"), "グリッド間隔", "▦")] },
      { name: "作図の初期値", items: [FN(flashId("defaultLineWidth"), "既定の線幅", "✒"), FN(flashId("dimTextHeight"), "寸法の文字高さ", "🔤"), FN(flashId("dimArrowLen"), "寸法の矢印長さ", "➶"), FN(flashId("defaultArrowStyle"), "引出線の先端", "↗")] }
    ] },
    { key: "help", label: "ヘルプ", groups: [
      { name: "助け", items: [
        FN(function () { var b = $("btnHelpDialog"); if (b) b.click(); }, "操作ガイド", "📖"),
        PB("btnSelfCheck", "自己診断", "🩺"), LK("../zoukei-shokunin-manual-shokyu.html", "マニュアル初級編", "📖"),
        LK("../zoukei-shokunin-manual-ouyou.html", "マニュアル応用編", "📚"),
        FN(function () { window.alert("🎨造形職人 Snow Moon Studio　2D CAD\nSnow Moon " + VERSION + "\n2Dも3Dも3D B-Repも、これひとつ。"); }, "バージョン情報", "ℹ️"),
        LK("https://xsnowmoon.github.io/", "ホームページ", "🏠")
      ] }
    ] }
  ];

  /* btnExportDxf / btnExportSvg は書き出しタブで実物を置くため、上のFN代理ではなく実物を使う */
  // （FN代理でも動作は同じ。実物は下の build で不足する場合の保険として残す）

  var curTab = "home";
  var ribbonEl = null;

  function makeItem(it) {
    var wrap;
    if (it.id || it.tool) {
      var el = it.id ? $(it.id) : toolBtn(it.tool);
      if (!el) return null;
      wrap = document.createElement("div");
      wrap.className = "ok-itemslot";
      wrap.style.display = "contents";
      if (it.tool) {
        var lab = document.createElement("span");
        lab.className = "ok-tlabel";
        lab.textContent = it.lb;
        el.appendChild(lab);
      }
      wrap.appendChild(el);
      return wrap;
    }
    var btn = document.createElement(it.href ? "a" : "button");
    if (it.href) { btn.href = it.href; btn.target = "_blank"; btn.rel = "noopener"; }
    else btn.type = "button";
    btn.className = "ok-item";
    var ic = document.createElement("span");
    ic.className = "ok-ic" + (it.fmt ? " fmt" : "");
    ic.textContent = it.ic || "";
    var lb = document.createElement("span");
    lb.className = "ok-lb";
    lb.textContent = it.lb || "";
    btn.appendChild(ic); btn.appendChild(lb);
    if (it.pid) btn.addEventListener("click", function () { var t = $(it.pid); if (t) t.click(); });
    else if (it.ptool) btn.addEventListener("click", function () { var t = toolBtn(it.ptool); if (t) t.click(); });
    else if (it.fn) btn.addEventListener("click", it.fn);
    else if (it.folder) btn.addEventListener("click", function () { openFolder(it.folder); });
    return btn;
  }

  function flipUndoIcons(root) {
    (root || document).querySelectorAll(".ok-item").forEach(function (b) {
      var lb = b.querySelector(".ok-lb");
      if (lb && (lb.textContent === "元に戻す" || lb.textContent === "やり直し")) {
        var ic = b.querySelector(".ok-ic");
        if (ic) ic.classList.add("ok-flipy");
      }
    });
  }

  var panels = {};
  var folderPanel = null;
  function renderInto(container, groups) {
    groups.forEach(function (g) {
      var grp = document.createElement("div");
      grp.className = "ok-grp";
      var items = document.createElement("div");
      items.className = "ok-items";
      g.items.forEach(function (it) { var n = makeItem(it); if (n) items.appendChild(n); });
      var nm = document.createElement("div");
      nm.className = "ok-gname";
      nm.textContent = g.name;
      grp.appendChild(items); grp.appendChild(nm);
      container.appendChild(grp);
    });
    flipUndoIcons(container);
  }
  function showPanel(p) {
    Object.keys(panels).forEach(function (k) { panels[k].classList.toggle("on", panels[k] === p); });
    if (folderPanel) folderPanel.classList.toggle("on", folderPanel === p);
  }
  function buildPanels() {
    TABS.forEach(function (t) {
      var p = document.createElement("div");
      p.className = "ok-tabpanel";
      renderInto(p, t.groups);
      ribbonEl.appendChild(p);
      panels[t.key] = p;
    });
    folderPanel = document.createElement("div");
    folderPanel.className = "ok-tabpanel";
    ribbonEl.appendChild(folderPanel);
  }
  function openFolder(fid) {
    var f = FOLDERS[fid];
    if (!f) return;
    folderPanel.innerHTML = "";
    var groups = [{ name: "もどる", items: [FN(function () { setTab(curTab); }, "もどる", "⬅")] }].concat(f.groups);
    renderInto(folderPanel, groups);
    showPanel(folderPanel);
  }
  function setTab(key) {
    curTab = key;
    document.querySelectorAll(".ok-tab").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-tab") === key);
    });
    showPanel(panels[key]);
  }

  function build() {
    var topbar = document.querySelector(".topbar");
    if (!topbar || $("okHeader")) return;
    var header = document.createElement("div");
    header.id = "okHeader";
    header.innerHTML =
      '<div class="ok-titlebar">' +
        '<div class="ok-logo">🎨造形職人 Snow Moon Studio　<span class="ok-dim ok-on2d">2D CAD</span> / <a class="ok-dim" href="../3d/zoukei-3d.html" title="3D CADへ">3D CAD</a> / <a class="ok-dim" href="../brep/zoukei-brep.html" title="3D B-Rep CADへ">3D B-Rep CAD</a> / <a class="ok-dim" href="../vecras/index.html" title="VecRasへ">VecRas</a></div>' +
        '<div class="ok-qat">' +
          '<button type="button" data-qat="btnNew" title="新規">📄</button>' +
          '<button type="button" data-qat="btnOpenMulti" title="開く">📂</button>' +
          '<button type="button" data-qat="btnSaveJson" title="保存 (Ctrl+S)">💾</button>' +
          '<button type="button" data-qat="btnUndo" title="元に戻す (Ctrl+Z)"><span class="ok-flipy">↩</span></button>' +
          '<button type="button" data-qat="btnRedo" title="やり直し (Ctrl+Y / Ctrl+Shift+Z)"><span class="ok-flipy">↪</span></button>' +
        '</div>' +
        '<div class="ok-credit"><a href="https://xsnowmoon.github.io/" target="_blank" rel="noopener">Snow Moon</a> ' + VERSION + '</div>' +
      '</div>' +
      '<div class="ok-tabs"></div>' +
      '<div class="ok-ribbon" id="okRibbon"></div>';
    topbar.parentNode.insertBefore(header, topbar);
    ribbonEl = $("okRibbon");

    var tabsEl = header.querySelector(".ok-tabs");
    TABS.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ok-tab" + (t.key === curTab ? " on" : "");
      b.setAttribute("data-tab", t.key);
      b.textContent = t.label;
      b.addEventListener("click", function () { setTab(t.key); });
      tabsEl.appendChild(b);
    });
    var fold = document.createElement("button");
    fold.type = "button";
    fold.id = "okFold";
    fold.textContent = "▲ribbon";
    fold.addEventListener("click", function () {
      var folded = ribbonEl.classList.toggle("ok-hidden");
      fold.textContent = folded ? "▼ribbon" : "▲ribbon";
    });
    tabsEl.appendChild(fold);

    header.querySelectorAll("[data-qat]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = $(b.getAttribute("data-qat"));
        if (t) t.click();
      });
    });

    /* 書き出しタブの DXF / SVG は実物ボタンを優先して差し替える */
    var expTab = null;
    TABS.forEach(function (t) { if (t.key === "export") expTab = t; });
    if (expTab) {
      expTab.groups[1].items = [B("btnExportDxf", "DXF", "DXF"), B("btnExportSvg", "SVG", "SVG"),
        FN(function () {
          if (!window.__okHtmlExport || !window.CADIO) return;
          var svg = window.CADIO.exportSvg(true);
          window.__okHtmlExport.download2d("造形職人 2Dビューワー", svg, "zokei-2d-viewer.html");
        }, "HTML（平面ビューワー）", "🌐")];
      expTab.groups[1].items.forEach(function (it) { it.fmt = true; });
    }

    buildPanels();
    setTab("home");

    /* ---- 右パネル：見出し変更と、シート／マイ部品の移設 ---- */
    var sidebar = document.querySelector(".sidebar-right");
    if (sidebar) {
      var firstHead = sidebar.querySelector(".panel-section .panel-header span");
      if (firstHead) firstHead.textContent = "道具の設定";
      var mkPanel = function (title) {
        var sec = document.createElement("div");
        sec.className = "panel-section";
        sec.innerHTML = '<div class="panel-header"><span>' + title + '</span></div><div class="panel-body ok-side-body"></div>';
        sidebar.appendChild(sec);
        return sec.querySelector(".panel-body");
      };
      var sheetBody = mkPanel("シート");
      var tabs = $("sheetTabs");
      if (tabs) sheetBody.appendChild(tabs);
      var myBody = mkPanel("マイ部品");
      var mp = $("nx2-myparts-box");
      if (mp) myBody.appendChild(mp);
    }
  }

  if (document.readyState === "complete") build();
  else window.addEventListener("load", build);
})();
