/* ============================================================
   造形職人 3D — 新レイアウトのアダプタ
   ・上：タイトル行（SELENE 2D CAD / 3D CAD 切替）＋タブ＋リボン
   ・リボンのボタンは既存のボタン要素をそのまま移動して使う
     （クリック処理・状態表示は元のまま）。重複する場所は代理ボタン。
   ・左パネル（ツリー／スケッチ）は右側へ移動。右パネルが
     「道具の設定・プロパティ」になる。
   ============================================================ */
(function () {
  "use strict";
  var VERSION = "Ver.20270101.1.48";

  function $(id) { return document.getElementById(id); }
  function addBtn(name) { return document.querySelector('[data-add="' + name + '"]'); }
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
  function clickId(id) { var b = $(id); if (b) b.click(); }
  function key(k) {
    return function () {
      var t = document.activeElement || document.body;
      t.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    };
  }
  function demoPanelBtn(text) {
    return function () {
      if (typeof window.nxDemoTogglePanel === "function") {
        var p = $("nx-demo-panel");
        if (p && p.classList.contains("hidden")) window.nxDemoTogglePanel();
      }
      if (text) setTimeout(function () {
        var p = $("nx-demo-panel");
        if (!p) return;
        var bs = p.querySelectorAll("button");
        for (var i = 0; i < bs.length; i++) { if (bs[i].textContent.indexOf(text) >= 0) { bs[i].click(); return; } }
      }, 120);
    };
  }
  function demoLesson(idx) {
    return function () {
      if (typeof window.nxDemoTogglePanel === "function") {
        var p = $("nx-demo-panel");
        if (p && p.classList.contains("hidden")) window.nxDemoTogglePanel();
      }
      setTimeout(function () {
        var sel = $("nx-demo-script");
        if (!sel) return;
        sel.value = idx;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }, 150);
    };
  }
  function toastUi(msg) { if (typeof showToast === "function") showToast(msg, true); }
  function analysis() {
    setTab("measure");
    if (typeof selectedIds !== "undefined" && selectedIds.length !== 1) {
      toastUi("解析する立体を1つ選んでください。サンプルは「計測・解析」タブのサンプルボタンから出せます");
      flash($("fem-panel") || $("right-panel"));
      return;
    }
    clickId("fem-btn-run");
  }
  function openFemPanel() {
    setTab("measure");
    setTimeout(function () {
      var fp = $("fem-panel");
      if (fp) { fp.scrollIntoView({ block: "start", behavior: "smooth" }); flash(fp); }
    }, 150);
  }
  function loadFemSample(kind) {
    openFemPanel();
    setTimeout(function () {
      var sel = $("fem-sample");
      if (sel) sel.value = kind;
      clickId("fem-btn-sample");
      toastUi("解析サンプルを読み込みました。右パネルで固定・荷重を決めて「解析実行」を押してください");
    }, 300);
  }
  function focusFem(id) {
    openFemPanel();
    setTimeout(function () {
      var el = $(id);
      if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.focus(); flash(el); }
    }, 300);
  }
  function analysisRun(btnId, label) {
    return function () {
      setTab("measure");
      var b = $(btnId);
      if (!b) { toastUi(label + "の実行ボタンが見つかりません"); return; }
      b.click();
    };
  }
  function analysisVehicle() {
    clickId("btn-analysis");
    setTimeout(function () {
      var w = document.getElementById("bld-veh-model") || document.getElementById("bld-veh-weight");
      if (!w) return;
      var el = w;
      for (var i = 0; i < 6 && el; i++) { if (el.querySelector && el.querySelector("#bld-btn-veh")) break; el = el.parentElement; }
      if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); flash(el); }
      w.focus(); if (w.select) w.select();
    }, 350);
  }

  function B(id, lb) { return { id: id, lb: lb }; }
  function A(name, lb) { return { add: name, lb: lb }; }
  function PB(id, lb, ic) { return { pid: id, lb: lb, ic: ic }; }
  function PA(name, lb, ic) { return { padd: name, lb: lb, ic: ic }; }
  function FN(fn, lb, ic) { return { fn: fn, lb: lb, ic: ic }; }
  function LK(href, lb, ic) { return { href: href, lb: lb, ic: ic }; }
  function DD(label, newLabel) { return { dd: label, lb: newLabel }; }
  function FD(fid, lb, ic) { return { folder: fid, lb: lb + " ▸", ic: ic }; }
  function RAW(el) { return { raw: el }; }
  function SEL(id, lb) { return { sel: id, lb: lb }; }

  var FOLDERS = {
    "f-other": { title: "その他の形", groups: [{ name: "その他の形", items: [
      PA("frustum", "角錐台", "🏛"), PA("ellipsoid", "楕円球", "🥚"), PA("planesurf", "平面", "▭"),
      PA("point", "点", "📍"), PA("helix", "らせん", "🌀"), PA("text", "文字", "🔤")
    ] }] },
    "f-sketchhelp": { title: "スケッチの助け", groups: [{ name: "スケッチの助け", items: [
      PB("btn-sketch-to-loft-top", "ロフト上面に", "⬆"), PB("btn-sketch-to-loft-bottom", "ロフト下面に", "⬇"),
      PB("btn-sketch-to-loft-mid", "ロフト中間に", "↕"), PB("btn-sketch-to-loft-rail", "ガイド曲線に", "〰"),
      PB("btn-pointgrid", "点グリッド", "▦")
    ] }] }
  };

  var TABS = [
    { key: "home", label: "ホーム", groups: [
      { name: "ファイル", items: [B("btn-new"), B("btn-import"), B("btn-save-json"), B("btn-common-json-save"), B("btn-common-json-open"), B("btn128-gzip-save"), B("btn128-gzip-load"), B("btn128-works"), B("btn-print-drawing")] },
      { name: "はじめの立体", items: [A("box"), A("cylinder"), A("sphere"), B("btn-open-sketch")] },
      { name: "やり直し", items: [B("btn-undo"), B("btn-redo"), B("btn-delete")] },
      { name: "取り込む", items: [B("btn-bg-image")] },
      { name: "表示切替", items: [
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="shaded"]'); if (b) b.click(); }, "シェーディング", "🎨"),
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="wireframe"]'); if (b) b.click(); }, "ワイヤーフレーム", "🕸"),
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="xray"]'); if (b) b.click(); }, "半透明", "👻"),
        FN(function () {
          if (typeof gridMajor !== "undefined") {
            gridMajor.visible = !gridMajor.visible;
            if (typeof showToast === "function") showToast(gridMajor.visible ? "グリッドを表示しました" : "グリッドを消しました");
          }
        }, "グリッド", "▦"),
        FN(function () {
          var axes = null;
          if (typeof scene !== "undefined") scene.traverse(function (o) { if (o.type === "AxesHelper") axes = o; });
          if (axes) {
            axes.visible = !axes.visible;
            if (typeof showToast === "function") showToast(axes.visible ? "軸を表示しました" : "軸を消しました");
          }
        }, "軸表示", "🧭"),
        PB("btn128-dim", "寸法表示", "📏"),
        PB("btn-measure", "計測", "📐")
      ] }
    ] },
    { key: "beginner", label: "基本操作", groups: [
      { name: "選ぶ", items: [
        FN(function () { window.__basicOps.setSelFilter("body"); }, "ボディ選択", "📦"),
        FN(function () { window.__basicOps.setSelFilter("face"); }, "面を選択", "▭"),
        FN(function () { window.__basicOps.setSelFilter("edge"); }, "辺を選択", "／"),
        FN(function () { window.__basicOps.setSelFilter("vertex"); }, "頂点を選択", "・")
      ] },
      { name: "描く", items: [
        FN(function () { window.__basicOps.start("select"); }, "選択", "🖱"),
        FN(function () { window.__basicOps.start("line"); }, "線", "／"),
        FN(function () { window.__basicOps.start("rect"); }, "長方形", "▭"),
        FN(function () { window.__basicOps.start("rotRect"); }, "回転長方形", "▭"),
        FN(function () { window.__basicOps.start("circle"); }, "円", "○"),
        FN(function () { window.__basicOps.start("polygon"); }, "多角形", "⬠"),
        FN(function () { window.__basicOps.start("arc"); }, "円弧", "◠"),
        FN(function () { window.__basicOps.start("line"); }, "折れ線", "✎"),
        B("btn132-eraser")
      ] },
      { name: "形にする", items: [
        FN(function () { window.__basicOps.start("pushpull"); }, "プッシュ／プル", "⬆"),
        PA("sweep", "フォローミー（経路押し出し）", "🪜"),
          FN(function () { if (window.__basicOps) window.__basicOps.loftPanel(); }, "ロフト", "🌀"),
        B("btn132-offset"),
        FN(function () { window.__basicOps.start("move"); }, "移動", "✥"),
        FN(function () { window.__basicOps.start("rotate"); }, "回転", "⟳"),
        FN(function () { window.__basicOps.start("scale"); }, "尺度（拡大縮小）", "⤢"),
        FN(function () { window.__basicOps.start("tape"); }, "メジャー（補助線）", "📐"),
        PB("btn-guide", "ガイドライン", "┆"),
        PB("btn128-dim", "寸法", "📏"),
        PB("btn128-text", "テキスト", "🔤"),
        PB("btn128-plane", "軸・作図面", "🧭")
      ] },
      { name: "見る", items: [
        B("btn132-orbit"), B("btn132-pan"), B("btn132-zoom"),
        PB("btn-fit", "全体表示", "🔍"),
        FN(function () { window.__viewCube132.go("front"); }, "正面から", "⬜"),
        FN(function () { window.__viewCube132.go("top"); }, "上から", "⬆"),
        FN(function () { window.__viewCube132.go("right"); }, "右から", "▶"),
        PB("btn-cam-proj", "平行／透視", "👁"),
        B("btn132-inference")
      ] },
      { name: "まとめる", items: [
        PB("btn128-group", "グループ", "🗂"),
        B("btn132-component"),
        FN(function () { flash(document.querySelector("#layer-panel") || document.body); }, "レイヤー／タグ", "🏷"),
        B("btn132-hide"), B("btn132-lock")
      ] },
      { name: "もっと道具", items: [
        B("btn132-lasso"), B("btn132-paint"), B("btn132-protractor"), B("btn132-comment"),
        B("btn132-search"), B("btn132-array"), B("btn132-fov"), B("btn132-walk"),
        B("btn132-mono"), B("btn132-view-back"), B("btn132-view-fwd"),
        FN(function () { window.__basicFlow.start("sector"); }, "扇形", "◔"),
        FN(function () { window.__basicOps.start("rotRect"); }, "回転長方形", "▭"),
        FN(function () { window.__basicOps.smoothCircle(); }, "円をなめらかにする", "○")
      ] },
      { name: "整理・表示", items: [
        FN(function () { window.__basicOps.navi(); }, "使い方ナビ", "🧭"),
        FN(function () { window.__organize.open(); }, "スタイル・フォグ・タグ・レポート", "🗂"),
        FN(function () { window.__basicOps.cutList(); }, "木取り・裁断リスト", "🪚"),
        FN(function () { window.__basicOps.purgePanel(); }, "不要アイテム削除", "🧹"),
        FN(function () { window.__basicOps.entityInfoToggle(); }, "エンティティ情報", "ℹ️"),
        FN(function () { window.__basicOps.measurePanel(); }, "体積・表面積・重心", "🧮")
      ] },
      { name: "地形", items: [
        B("btn132-terrain"), B("btn132-terrain-smooth"), B("btn132-terrain-stamp"), B("btn132-terrain-detail")
      ] },
      { name: "色・見え方・場面", items: [
        PB("btn128-material", "マテリアル（色・素材）", "🎨"),
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="wireframe"]'); if (b) b.click(); }, "スタイル：線だけ", "🕸"),
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="shaded"]'); if (b) b.click(); }, "スタイル：色付き", "🎨"),
        FN(function () { window.__basicOps.materialRegisterPanel(); }, "マテリアル追加登録", "🎨"),
        FN(function () { window.__basicOps.scenePanel(); }, "シーンとアニメーション", "🎬"),
        PB("btn-view-save", "シーンを保存", "🎬"),
        PB("btn-section", "断面平面", "✂")
      ] }
    ] },
    { key: "view", label: "表示", groups: [
      { name: "見る", items: [B("btn-fit"), B("btn-home-view"), PB("btnFullscreen", "全画面", "⛶")] },
      { name: "見る方向", items: [
        FN(function () { var b = document.querySelector('.std-view-btn[data-view="front"]'); if (b) b.click(); }, "正面", "⬜"),
        FN(function () { var b = document.querySelector('.std-view-btn[data-view="right"]'); if (b) b.click(); }, "右側面", "▶"),
        FN(function () { var b = document.querySelector('.std-view-btn[data-view="left"]'); if (b) b.click(); }, "左側面", "◀"),
        FN(function () { var b = document.querySelector('.std-view-btn[data-view="top"]'); if (b) b.click(); }, "上面", "⬆"),
        FN(function () { var b = document.querySelector('.std-view-btn[data-view="bottom"]'); if (b) b.click(); }, "下面", "⬇"),
        FN(function () { var b = document.querySelector('.std-view-btn[data-view="back"]'); if (b) b.click(); }, "背面", "⬛"),
        FN(function () { var b = document.querySelector('.std-view-btn[data-view="iso"]'); if (b) b.click(); }, "ISO", "🔷")
      ] },
      { name: "選んだ物へ", items: [B("btn-fit-selected"), B("btn-view-center")] },
      { name: "見え方", items: [
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="shaded"]'); if (b) b.click(); }, "シェーディング", "🎨"),
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="shaded-edges"]'); if (b) b.click(); }, "シェーディング＋エッジ", "🎨"),
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="wireframe"]'); if (b) b.click(); }, "ワイヤーフレーム", "🕸"),
        FN(function () { var b = document.querySelector('.view-style-btn[data-style="xray"]'); if (b) b.click(); }, "半透明", "👻"),
        B("btn-explode"), B("btn-split-1"), B("btn-split-4"), B("btn-view-save"), B("btn-cam-proj")
      ] },
      { name: "吸着", items: [FN(function () { setTab("settings"); setTimeout(function () { flash($("sel-snap-step")); }, 60); }, "スナップ間隔", "🧲"), FN(function () { setTab("settings"); setTimeout(function () { flash($("sel-angle-step")); }, 60); }, "角度スナップ", "📐")] }
    ] },
    { key: "modelS", label: "モデリング（ソリッド）", groups: [
      { name: "立体・基本の形", items: [PA("box", "直方体", "📦"), PA("cylinder", "円柱", "🥫"), PA("sphere", "球", "⚽"), A("cone"), A("pyramid"), A("torus"), A("pipe")] },
      { name: "立体を作る", items: [PB("btn-open-sketch", "スケッチ", "✏️"), B("btn-pushpull"), PB("btn-sketch-extrude", "押し出し", "⬆"), PB("btn-sketch-revolve", "回転体", "🔄"), FN(function () { if (window.__basicOps) window.__basicOps.loftPanel(); }, "ロフト", "🌀"), PA("sweep", "フォローミー（経路押し出し）", "🪜")] },
      { name: "組み合わせる", items: [B("btn-csg-union"), B("btn-csg-subtract", "差（切り取り）"), B("btn-csg-intersect"), B("btn-barasu-csg")] },
      { name: "形を整える", items: [DD("加工", "形を整える")] },
      { name: "スケッチの助け", items: [B("btn-guide"), FD("f-sketchhelp", "スケッチの助け", "🎨")] },
      { name: "写真から作る", items: [PB("btn-bg-image", "背景画像", "🖼"), B("btn-trace-image")] },
      { name: "スケッチ・加工", items: [B("btn128-sketch"), B("btn128-hole"), B("btn128-plane"), B("btn128-split"), B("btn132-split-line"), B("btn132-face-fillet"), B("btn128-shell"), B("btn128-edge"), B("btn128-text")] },
      { name: "マイ部品", items: [RAW("nx3-myparts-group")] }
    ] },
    { key: "modelF", label: "モデリング（サーフェス）", groups: [
      { name: "面を作る", items: [A("loftsurf"), A("ruledsurf"), B("btn-surface"), A("curve")] },
      { name: "網目を直す", items: [B("btn-mesh-edit"), B("btn-point-edit"), B("btn-split-curve"), B("btn-extract-points")] },
      { name: "模様", items: [B("btn-face-tex"), FN(function () { clickId("btn-face-tex"); setTimeout(function () { clickId("nx-tex-clear"); }, 150); }, "模様を外す", "🧹")] }
    ] },
    { key: "catalog", label: "カタログ", groups: [
      { name: "その他の形", items: [FD("f-other", "その他の形", "🔷")] },
      { name: "機械の部品", items: [DD("機械部品", "機械の部品"), PA("gear", "歯車", "⚙")] },
      { name: "暮らしのもの", items: [DD("日用品", "暮らしのもの")] },
      { name: "食べ物と食器", items: [DD("基本モデル", "食べ物と食器")] },
      { name: "建物", items: [DD("家具・建物", "建物")] },
      { name: "建物の部分", items: [DD("建築・室内", "建物の部分")] }
    ] },
    { key: "edit", label: "修正", groups: [
      { name: "やり直し", items: [PB("btn-undo", "元に戻す", "↩"), PB("btn-redo", "やり直し", "↪"), PB("btn-delete", "削除", "🗑")] },
      { name: "動かす", items: [B("mode-select"), B("mode-translate"), B("mode-rotate"), B("mode-scale"), B("btn-snap-move"), B("btn-rot-panel"), B("btn-align"), B("btn-face-place"), B("btn-place-spec")] },
      { name: "写す・並べる", items: [B("btn-duplicate"), B("btn-pattern"), B("btn-mirror"),
        FN(function () { window.__basicOps.patternPreset("circular"); }, "回転コピー", "⟳"),
        FN(function () { window.__basicOps.patternPreset("linear"); }, "直列コピー", "➡"),
        FN(function () { window.__basicOps.mirrorPreset(true); }, "反転コピー", "🪞"),
        FN(function () { window.__basicOps.mirrorPreset(false); }, "反転移動", "🪞")] },
      { name: "作った順", items: [FN(function () { clickId("tab-tree-btn"); flash(document.querySelector("#panel-tree")); }, "フィーチャーツリー", "🌳"), B("btn-history"), B("btn128-suppress")] },
      { name: "合わせ・検証", items: [B("btn128-mate"), B("btn128-interference"), B("btn128-collision"), B("btn128-dim"), B("btn128-dim-detail")] },
      { name: "管理", items: [B("btn128-bodylist"), B("btn128-copy"), B("btn128-cut"), B("btn128-paste"), B("btn128-group"), B("btn128-material")] }
    ] },
    { key: "apparel", label: "アパレル", groups: [
      { name: "体の土台", items: [A("torso")] },
      { name: "立体パーツ", items: [A("cloak"), A("cape"), A("hood"), A("flareskirt"), A("collar"), A("ribbon")] },
      { name: "型紙にする", items: [B("btn-unfold"), B("btn-barasu-face"), B("btn-barasu-group"), B("btn-barasu-shell"), B("btn-sheetmetal")] }
    ] },
    { key: "measure", label: "計測・解析", groups: [
      { name: "測る", items: [B("btn-measure"), FN(function () { if (window.__basicOps) window.__basicOps.measurePanel(); }, "体積・表面積・重心", "🧮"), B("btn-analysis"), B("btn-section")] },
      { name: "材料", items: [FN(analysis, "材料を選ぶ", "🧪")] },
      { name: "強度解析（CAE）", items: [
        FN(function () { openFemPanel(); }, "解析パネルを開く", "🧪"),
        FN(function () { loadFemSample("cantilever"); }, "サンプル：長細い棒（片持ち梁）", "📏"),
        FN(function () { loadFemSample("lbracket"); }, "サンプル：Lブラケット", "📐"),
        FN(function () { loadFemSample("plateHole"); }, "サンプル：穴あきプレート", "▭"),
        FN(function () { loadFemSample("steppedShaft"); }, "サンプル：段付き丸棒", "⭕"),
        FN(function () { openFemPanel(); clickId("fem-btn-demo"); }, "デモ解析を実行", "▶"),
        FN(analysis, "選んだ立体を解析", "▶"),
        FN(function () { focusFem("fem-fix"); }, "固定する面", "📌"),
        FN(function () { focusFem("fem-loadface"); }, "力をかける面", "⬇"),
        FN(function () { focusFem("fem-force"); }, "力の大きさ", "💪"),
        FN(function () { openFemPanel(); clickId("fem-btn-stress"); }, "応力マップ", "🗺"),
        FN(function () { openFemPanel(); clickId("fem-btn-deform"); }, "変形表示", "📈")
      ] },
      { name: "建物・橋のテスト", items: [DD("モデル住宅", "モデル住宅"), FN(analysisRun("bld-btn-eq", "地震解析"), "地震で解析", "🌏"), FN(analysisRun("bld-btn-wind", "風解析"), "風で解析", "🌬"), FN(analysisRun("bld-btn-snow", "積雪解析"), "積雪で解析", "❄"), FN(analysisRun("bld-btn-veh", "車両荷重解析"), "車両荷重で解析", "🚗"), FN(analysisVehicle, "分析車両", "🚙"), FN(analysis, "耐震テスト", "🏢"), FN(analysis, "橋テスト", "🌉")] },
      { name: "動きで見る", items: [FN(analysis, "アニメ再生", "🎬"), FN(function () { if (window.__okAnalysisAnim) window.__okAnalysisAnim.fem(); }, "解析アニメHTML", "🎬"), FN(analysis, "CTスイープ再生", "🔄"), FN(function () { if (window.__okAnalysisAnim) window.__okAnalysisAnim.ct(); }, "CTスイープHTML", "🎬")] }
    ] },
    { key: "export", label: "書き出し", groups: [
      { name: "印刷", items: [PB("btn-print-drawing", "図面印刷", "🖨")] },
      { name: "ファイルで出す", items: [B("btn-export-stl"), B("btn-export-obj"), B("btn-export-3mf"), B("btn-export-ply"),
        FN(function () {
          if (!window.__okHtmlExport) return;
          var bodies = [];
          (typeof getTopLevelBodies === "function" ? getTopLevelBodies() : []).forEach(function (node) {
            if (!node.mesh || node.visible === false || node.mesh.visible === false) return;
            node.mesh.updateMatrixWorld(true);
            var geo = node.mesh.geometry, pos = geo.attributes.position, idx = geo.index;
            var out = [], v = new Vector3();
            function push(i) {
              v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(node.mesh.matrixWorld);
              out.push(Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100);
            }
            if (idx) { for (var i = 0; i < idx.count; i++) push(idx.getX(i)); }
            else { for (var j = 0; j < pos.count; j++) push(j); }
            var col = node.mesh.material && node.mesh.material.color
              ? "#" + node.mesh.material.color.getHexString() : "#5b8def";
            if (out.length) bodies.push({ name: node.name || "ボディ", color: col, positions: out });
          });
          if (!bodies.length) { alert("書き出す立体がありません"); return; }
          window.__okHtmlExport.download3d("造形職人 3Dビューワー", bodies, "zokei-3d-viewer.html");
        }, "HTML（3Dビューワー）", "🌐"),
        FN(function () {
          if (window.__okAnimator) window.__okAnimator.toggle();
        }, "アニメーションHTML", "🎬")] },
      { name: "図面にする", items: [B("btn-export-svg"), B("btn-drawing-dxf")] },
      { name: "2Dとやり取り", items: [B("btnSendTo2d"), B("btn-export-2d"), B("btn-export-xjson"), PB("btn-common-json-save", "共通JSONで保存", "💾"), PB("btn-common-json-open", "共通JSONを開く", "📂")] },
      { name: "CAD連携・図面", items: [B("btn128-step"), B("btn128-bom"), B("btn128-titleblock")] }
    ] },
    { key: "learn", label: "学習", groups: [
      { name: "自動デモ", items: [B("btn-demo-reset"), FN(demoPanelBtn("ここから自分で作る"), "ここから自分で作る", "✋")] },
      { name: "作り方レッスン", items: [FN(demoLesson("2"), "ギアをゼロから", "⚙"), FN(demoLesson("3"), "ばねをゼロから", "🌀"), FN(demoLesson("1"), "スプーンを作る", "🥄"), FN(demoLesson("7"), "フランジを作る", "⭕"), FN(demoLesson("8"), "ブラケットを作る", "🔧"), FN(demoLesson("4"), "ボルトを作る", "🔩"), FN(demoLesson("5"), "ワイングラスを作る", "🍷"), FN(demoLesson("6"), "段付き軸を作る", "📏")] },
      { name: "お手本", items: [FN(demoPanelBtn("ギアボックス"), "ギアボックス", "⚙")] }
    ] },
    { key: "settings", label: "設定", groups: [
      { name: "マス目・吸着", items: [SEL("sel-snap-step", "スナップ間隔"), SEL("sel-angle-step", "角度スナップ"), SEL("chk-jw-mode", "クロック操作")] },
      { name: "材料の初期値", items: [FN(function () { if (window.__basicOps) window.__basicOps.materialRegisterPanel(); else toastUi("材料パネルを開けませんでした"); }, "材料", "🧪")] }
    ] },
    { key: "help", label: "ヘルプ", groups: [
      { name: "助け", items: [
        B("btn-help"),
        PB("btnSelfCheck", "自己診断", "🩺"), LK("../zoukei-shokunin-manual-shokyu.html", "マニュアル初級編", "📖"),
        LK("../zoukei-shokunin-manual-ouyou.html", "マニュアル応用編", "📚"),
        FN(function () { window.alert("🎨造形職人 Snow Moon Studio　3D CAD\nSnow Moon " + VERSION + "\n2Dも3Dも3D B-Repも、これひとつ。"); }, "バージョン情報", "ℹ️"),
        LK("https://xsnowmoon.github.io/", "ホームページ", "🏠")
      ] }
    ] }
  ];

  var curTab = "home";
  var ribbonEl = null;

  function findDD(label) {
    var parents = document.querySelectorAll(".dd-parent");
    for (var i = 0; i < parents.length; i++) {
      var sp = parents[i].querySelector("span");
      if (sp && sp.textContent === label) return parents[i].closest(".ribbon-dd") || parents[i];
    }
    return null;
  }

  function makeItem(it) {
    if (it.raw) { var rel = typeof it.raw === "string" ? $(it.raw) : it.raw; return rel || null; }
    if (it.dd) {
      var holder = findDD(it.dd);
      if (!holder) return null;
      if (it.lb) { var sp = holder.querySelector(".dd-parent span"); if (sp) sp.textContent = it.lb; }
      return holder;
    }
    if (it.sel) {
      var sel = $(it.sel);
      if (!sel) return null;
      var wrap0 = sel.closest("div");
      var w = document.createElement("div");
      w.className = "ok-selwrap";
      var l = document.createElement("span"); l.textContent = it.lb;
      w.appendChild(l);
      w.appendChild(wrap0 || sel);
      return w;
    }
    if (it.id || it.add) {
      var el = it.id ? $(it.id) : addBtn(it.add);
      if (!el) return null;
      if (it.lb) { var s2 = el.querySelector("span"); if (s2) s2.textContent = it.lb; }
      return el;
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
    if (it.pid) btn.addEventListener("click", function () { clickId(it.pid); });
    else if (it.padd) btn.addEventListener("click", function () { var t = addBtn(it.padd); if (t) t.click(); });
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
  /* スクロールなしで済むよう、多いグループはプルダウンに畳む */
  var openDropdown = null;
  function closeDropdown() {
    if (openDropdown) { openDropdown.remove(); openDropdown = null; }
  }
  document.addEventListener("pointerdown", function (e) {
    if (openDropdown && !openDropdown.contains(e.target) &&
        !(e.target.closest && e.target.closest(".ok-more-btn"))) closeDropdown();
  }, true);
  function makeDropdown(label, nodes) {
    var wrap = document.createElement("div");
    wrap.className = "ok-more-wrap";
    wrap.style.cssText = "position:relative;display:inline-flex";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ok-item ok-more-btn";
    btn.innerHTML = "<span class='ok-ic'>▾</span><span class='ok-lb'>" + label + "</span>";
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (openDropdown && openDropdown._owner === btn) { closeDropdown(); return; }
      closeDropdown();
      var panel = document.createElement("div");
      panel.className = "ok-dropdown-panel";
      panel._owner = btn;
      panel.style.cssText = "position:fixed;z-index:100070;display:flex;flex-wrap:wrap;gap:4px;" +
        "max-width:min(560px,94vw);padding:8px;border-radius:12px;" +
        "background:rgba(13,20,40,.98);border:1px solid #46579f;box-shadow:0 14px 40px rgba(0,0,0,.55)";
      nodes.forEach(function (n) { panel.appendChild(n); });
      document.body.appendChild(panel);
      var r = btn.getBoundingClientRect();
      panel.style.left = Math.max(6, Math.min(r.left, window.innerWidth - panel.offsetWidth - 6)) + "px";
      panel.style.top = (r.bottom + 4) + "px";
      panel.addEventListener("click", function () { setTimeout(closeDropdown, 30); });
      openDropdown = panel;
    });
    wrap.appendChild(btn);
    return wrap;
  }
  function renderInto(container, groups) {
    groups.forEach(function (g) {
      var grp = document.createElement("div");
      grp.className = "ok-grp";
      var items = document.createElement("div");
      items.className = "ok-items";
      var nodes = [];
      g.items.forEach(function (it) { var n = makeItem(it); if (n) nodes.push(n); });
      var LIMIT = g.name === "描く" ? 9 : g.name === "形にする" ? 7 : 5;
      if (nodes.length > LIMIT + 1) {
        nodes.slice(0, LIMIT).forEach(function (n) { items.appendChild(n); });
        items.appendChild(makeDropdown("もっと", nodes.slice(LIMIT)));
      } else {
        nodes.forEach(function (n) { items.appendChild(n); });
      }
      var nm = document.createElement("div");
      nm.className = "ok-gname";
      nm.textContent = g.name;
      grp.appendChild(items); grp.appendChild(nm);
      container.appendChild(grp);
    });
    flipUndoIcons(container);
  }
  /* リボンが2段を超えたら、後ろのグループを「その他」プルダウンへ畳む */
  function fitRibbon() {
    var panel = document.querySelector(".ok-tabpanel.on");
    if (!panel) return;
    var guard = 0;
    var ribbon = panel.closest(".ok-ribbon") || panel.parentElement;
    var avail = ribbon ? ribbon.clientWidth : window.innerWidth;
    while ((panel.scrollWidth > avail + 4 || panel.offsetHeight > 235) && guard++ < 16) {
      var grps = panel.querySelectorAll(":scope > .ok-grp:not(.ok-overflow-grp)");
      if (grps.length <= 2) break;
      var last = grps[grps.length - 1];
      var overflow = panel.querySelector(":scope > .ok-overflow-grp");
      if (!overflow) {
        overflow = document.createElement("div");
        overflow.className = "ok-grp ok-overflow-grp";
        var items = document.createElement("div");
        items.className = "ok-items";
        overflow._nodes = [];
        overflow._btn = makeDropdown("その他", overflow._nodes);
        items.appendChild(overflow._btn);
        var nm = document.createElement("div");
        nm.className = "ok-gname";
        nm.textContent = "その他";
        overflow.appendChild(items); overflow.appendChild(nm);
        panel.appendChild(overflow);
      }
      var label = last.querySelector(".ok-gname");
      var head = document.createElement("div");
      head.textContent = label ? label.textContent : "";
      head.style.cssText = "width:100%;color:#93c5fd;font-size:12px;font-weight:700;padding:4px 2px 0";
      overflow._nodes.unshift(head);
      var lastItems = last.querySelectorAll(".ok-items > *");
      var moved = [];
      lastItems.forEach(function (n) { moved.push(n); });
      moved.reverse().forEach(function (n) { overflow._nodes.splice(1, 0, n); });
      last.remove();
    }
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
    closeDropdown();
    requestAnimationFrame(fitRibbon);
    updatePanelVisibility();
  }

  /* ---- 右パネル（インスペクター＆CAE）は「その作業の時だけ表示」 ----
     ・立体を選んでいる時 … インスペクター部分を表示
     ・「計測・解析」タブを開いている時 … CAE（FEM／建築／簡易シミュレーション）を表示
     ・どちらでもない時 … 枠ごと隠して作業スペースを広げる */
  var panelVis = { rp: null, title: null, head: null, fem: null, bld: null, frameShown: null };
  function updatePanelVisibility() {
    var rp = panelVis.rp;
    if (!rp) return;
    var hasSel;
    if (typeof window.selectedIds !== "undefined" && Array.isArray(window.selectedIds)) {
      hasSel = window.selectedIds.length > 0;
    } else {
      var badge = $("sel-type-badge");
      hasSel = !!badge && badge.textContent.trim() !== "" && badge.textContent.trim() !== "なし";
    }
    var cae = (curTab === "measure");
    var entityInfo = !!window.__okEntityInfo;
    [panelVis.head, $("inspector-empty"), $("inspector-content")].forEach(function (el) {
      if (el) el.classList.toggle("ok-force-hide", !hasSel && !entityInfo);
    });
    [panelVis.fem, panelVis.bld, $("sim-panel")].forEach(function (el) {
      if (el) el.classList.toggle("ok-force-hide", !cae);
    });
    var show = hasSel || cae || entityInfo;
    rp.classList.toggle("ok-panel-off", !show);
    if (panelVis.title) panelVis.title.textContent = hasSel ? "選んだ立体の設定（名前・位置・大きさ・材質）" : "強度解析の設定（固定・荷重・実行）";
    if (panelVis.frameShown !== show) {
      panelVis.frameShown = show;
      /* 枠の表示・非表示でビューポート幅が変わるので、描画サイズを合わせ直す */
      try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    }
  }

  function injectNoScrollCss() {
    if ($("ok3d-noscroll-css")) return;
    var st = document.createElement("style");
    st.id = "ok3d-noscroll-css";
    st.textContent =
      ".ok-tabs{flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none}" +
      ".ok-ribbon{overflow:visible!important}" +
      ".ok-tabpanel{flex-wrap:wrap!important;max-width:100%}" +
      ".ok-tabpanel.on{display:flex!important}" +
      ".ok-items{flex-wrap:wrap!important}" +
      "#statusbar{flex-wrap:wrap!important;overflow:visible!important;height:auto!important}" +
      ".ok-fold-head{cursor:pointer;user-select:none}" +
      ".ok-fold-head::after{content:' ▾';color:#93c5fd}" +
      ".ok-fold-head.ok-folded::after{content:' ▸'}";
    document.head.appendChild(st);
  }
  /* 右パネルの見出しをクリックで畳めるようにする（スクロールを減らす） */
  function makePanelFoldable(root) {
    if (!root) return;
    var heads = root.querySelectorAll("h2,h3,h4,.panel-heading,.section-title");
    heads.forEach(function (h) {
      if (h.dataset.okFold) return;
      h.dataset.okFold = "1";
      h.classList.add("ok-fold-head");
      h.title = "クリックで畳む／開く";
      h.addEventListener("click", function () {
        var folded = h.classList.toggle("ok-folded");
        var el = h.nextElementSibling;
        while (el && !/^(H2|H3|H4)$/.test(el.tagName) &&
               !el.classList.contains("panel-heading")) {
          el.style.display = folded ? "none" : "";
          el = el.nextElementSibling;
        }
      });
    });
  }
  function build() {
    injectNoScrollCss();
    var oldHeader = document.querySelector("body > header");
    if (!oldHeader || $("okHeader")) return;
    var header = document.createElement("div");
    header.id = "okHeader";
    header.innerHTML =
      '<div class="ok-titlebar">' +
        '<div class="ok-logo">🎨造形職人 Snow Moon Studio　<a class="ok-dim" href="../2d/zoukei-2d.html" title="2D CADへ">2D CAD</a> / <span class="ok-dim ok-on3d">3D CAD</span> / <a class="ok-dim" href="../brep/zoukei-brep.html" title="3D B-Rep CADへ">3D B-Rep CAD</a> / <a class="ok-dim" href="../vecras/index.html" title="VecRasへ">VecRas</a></div>' +
        '<span class="ok-proj" id="okProjSlot"></span>' +
        '<div class="ok-qat">' +
          '<button type="button" data-qat="btn-new" title="新規">📄</button>' +
          '<button type="button" data-qat="btn-import" title="開く">📂</button>' +
          '<button type="button" data-qat="btn-save-json" title="保存 (Ctrl+S)">💾</button>' +
          '<button type="button" data-qat="btn-undo" title="元に戻す (Ctrl+Z)"><span class="ok-flipy">↩</span></button>' +
          '<button type="button" data-qat="btn-redo" title="やり直し (Ctrl+Y / Ctrl+Shift+Z)"><span class="ok-flipy">↪</span></button>' +
        '</div>' +
        '<div class="ok-credit"><a href="https://xsnowmoon.github.io/" target="_blank" rel="noopener">Snow Moon</a> ' + VERSION + '</div>' +
      '</div>' +
      '<div class="ok-tabs"></div>' +
      '<div class="ok-ribbon" id="okRibbon"></div>';
    oldHeader.parentNode.insertBefore(header, oldHeader);
    ribbonEl = $("okRibbon");

    var proj = $("project-title");
    if (proj) $("okProjSlot").appendChild(proj);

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
      b.addEventListener("click", function () { clickId(b.getAttribute("data-qat")); });
    });

    buildPanels();
    setTab("home");

    /* ---- 左パネル（ツリー／スケッチ）を右側へ移動 ---- */
    var tree = $("panel-tree");
    var aside = tree ? tree.closest("aside") : null;
    var rightPanel = $("right-panel");
    if (aside && rightPanel && aside.parentNode) {
      aside.classList.add("ok-moved-aside");
      aside.parentNode.appendChild(aside);
    }
    /* ---- 右パネル＝道具の設定・プロパティ ---- */
    if (rightPanel) {
      var title = document.createElement("div");
      title.className = "ok-panel-title";
      title.textContent = "道具の設定（選んだ立体）";
      rightPanel.insertBefore(title, rightPanel.firstChild);
      /* インスペクター＆CAEの表示ルール（その作業の時だけ表示）を有効化 */
      panelVis.rp = rightPanel;
      panelVis.title = title;
      var badge = $("sel-type-badge");
      panelVis.head = badge ? badge.parentElement : null;
      panelVis.fem = $("fem-panel");
      panelVis.bld = $("bld-panel");
      makePanelFoldable(rightPanel);
      updatePanelVisibility();
      setInterval(updatePanelVisibility, 250);
    }
  }

  /* デモ車両セレクト（app.jsが学習デモボタンの後ろに差し込む）を、リボン内のボタンの隣へ移す */
  function placeDemoSelect() {
    var sel = document.getElementById("demo-select");
    var btn = document.getElementById("btn-demo-reset");
    if (!sel || !btn || !btn.parentElement) return false;
    if (!btn.closest(".ok-items")) return false;
    if (sel.parentElement === btn.parentElement && sel.previousElementSibling === btn) return true;
    btn.parentElement.insertBefore(sel, btn.nextSibling);
    sel.classList.add("ok-demo-select");
    return true;
  }
  var dsTries = 0;
  var dsTimer = setInterval(function () {
    dsTries++;
    if (placeDemoSelect() || dsTries > 40) clearInterval(dsTimer);
  }, 500);

  window.addEventListener("resize", function () { requestAnimationFrame(fitRibbon); });
  if (document.readyState === "complete") build();
  else window.addEventListener("load", build);
})();
