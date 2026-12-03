/* ============================================================
   SELENE 2D CAD 2.20 上部メニューのドロップダウン化
   3D CAD 2.18 と同じ考え方：同じ仲間のボタンを1つの親ボタンに
   畳み、上部バーを1列に収める。中のボタンは元の要素をそのまま
   移動するだけなので、既存の処理は一切変わらない。
   ============================================================ */
(function () {
  "use strict";
  var GROUPS = [
    { label: "ファイル", items: ["btnNew", "btnOpenMulti", "btnSaveJson", "btnSaveExchangeJson"] },
    { label: "書き出し", items: ["btnPrintDialog", "btnExportDxf", "btnExportSvg", "btnExportPng"] },
    { label: "道具", items: ["btnImageTrace", "btnSample", "btnHelpDialog"] },
    { label: "表示", items: ["btnZoomExtents", "btnResetOrigin"] }
  ];
  var openPanel = null, openParent = null;
  function closeAll() {
    if (openPanel) openPanel.classList.remove("open");
    openPanel = null; openParent = null;
  }
  function init() {
    GROUPS.forEach(function (g) {
      var els = [];
      g.items.forEach(function (id) { var el = document.getElementById(id); if (el) els.push(el); });
      if (!els.length) return;
      var parent = document.createElement("button");
      parent.type = "button";
      parent.className = "btn dd2-parent";
      parent.innerHTML = g.label + '<span class="dd2-caret">&#9660;</span>';
      els[0].parentNode.insertBefore(parent, els[0]);
      var panel = document.createElement("div");
      panel.className = "dd2-panel";
      document.body.appendChild(panel);
      els.forEach(function (el) { panel.appendChild(el); });
      parent.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (openPanel === panel) { closeAll(); return; }
        closeAll();
        panel.classList.add("open");
        var r = parent.getBoundingClientRect();
        var pw = panel.offsetWidth || 190;
        panel.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pw - 8)) + "px";
        panel.style.top = (r.bottom + 4) + "px";
        openPanel = panel; openParent = parent;
      });
      panel.addEventListener("click", function (ev) {
        if (ev.target.closest(".btn")) setTimeout(closeAll, 30);
      });
      panel.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
    });
    document.addEventListener("pointerdown", function (ev) {
      if (!openPanel) return;
      if (ev.target.closest(".dd2-panel") || ev.target.closest(".dd2-parent")) return;
      closeAll();
    });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeAll(); });
    window.addEventListener("resize", closeAll);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
