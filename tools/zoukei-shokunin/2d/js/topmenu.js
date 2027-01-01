/* ============================================================
   SELENE 2D CAD 2.20/2.21 メニューの整理
   ・上部バー：同じ仲間のボタンを親ボタンに畳む（ドロップダウン）
   ・左ツールバー：作図・編集などの道具を親ボタンに畳む
     （フライウィンドウが右へ開く。今の道具は親のアイコンになる）
   ・クロック操作の解説文：クロック操作が ON のときだけ画面の一番下に出す
   中のボタンは元の要素をそのまま移動するだけなので、
   既存のクリック処理・状態表示は一切変わらない。
   ============================================================ */
(function () {
  "use strict";

  /* 開いているパネルを全部閉じるための共有レジストリ */
  var closers = [];
  function closeOthers(self) {
    closers.forEach(function (fn) { if (fn !== self) fn(); });
  }
  document.addEventListener("pointerdown", function (ev) {
    if (ev.target.closest(".dd2-panel") || ev.target.closest(".dd2-parent") ||
        ev.target.closest(".pal-panel") || ev.target.closest(".pal-parent")) return;
    closers.forEach(function (fn) { fn(); });
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closers.forEach(function (fn) { fn(); });
  });

  function makePanel(cls) {
    var panel = document.createElement("div");
    panel.className = cls;
    document.body.appendChild(panel);
    return panel;
  }
  function placePanel(panel, parent, side) {
    var r = parent.getBoundingClientRect();
    panel.classList.add("open");
    var pw = panel.offsetWidth || 190, ph = panel.offsetHeight || 200;
    if (side === "right") {
      panel.style.left = Math.min(r.right + 4, window.innerWidth - pw - 6) + "px";
      panel.style.top = Math.max(4, Math.min(r.top, window.innerHeight - ph - 6)) + "px";
    } else {
      panel.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pw - 8)) + "px";
      panel.style.top = (r.bottom + 4) + "px";
    }
  }

  /* ---------- 上部バーのドロップダウン ---------- */
  var TOP_GROUPS = [
    { label: "ファイル", items: ["btnNew", "btnOpenMulti", "btnSaveJson", "btnSaveExchangeJson", "btnOpenCommonJson"] },
    { label: "書き出し", items: ["btnPrintDialog", "btnExportDxf", "btnExportSvg", "btnExportPng"] },
    { label: "道具", items: ["btnImageTrace", "btnSample", "btnLibrary"] },
    { label: "表示", items: ["btnZoomExtents", "btnResetOrigin"] }
  ];
  function initTop() {
    TOP_GROUPS.forEach(function (g) {
      var els = [];
      g.items.forEach(function (id) { var el = document.getElementById(id); if (el) els.push(el); });
      if (!els.length) return;
      var parent = document.createElement("button");
      parent.type = "button";
      parent.className = "btn dd2-parent";
      parent.innerHTML = g.label + '<span class="dd2-caret">&#9660;</span>';
      els[0].parentNode.insertBefore(parent, els[0]);
      var panel = makePanel("dd2-panel");
      els.forEach(function (el) { panel.appendChild(el); });
      var close = function () { panel.classList.remove("open"); };
      closers.push(close);
      parent.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (panel.classList.contains("open")) { close(); return; }
        closeOthers(close);
        placePanel(panel, parent, "down");
      });
      panel.addEventListener("click", function (ev) {
        if (ev.target.closest(".btn")) setTimeout(close, 30);
      });
      panel.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
    });
  }

  /* ---------- 左ツールバーのフライウィンドウ ---------- */
  var PAL_GROUPS = [
    { label: "作図", tools: ["line", "polyline", "rect", "polygon", "circle", "arc", "ellipse", "spline", "centerline", "xline", "point", "hatch"] },
    { label: "編集", tools: ["move", "copy", "rotate", "mirror", "offset", "corner", "trim", "fillet", "chamfer", "scale", "array", "break", "divide"] },
    { label: "寸法・文字", tools: ["dim", "dimr", "dimd", "leader", "text"] },
    { label: "計測", tools: ["measure", "area"] }
  ];
  function shortName(btn) {
    var t = btn.getAttribute("title") || "";
    t = t.split(" (")[0].split(" - ")[0].split(" / ")[0];
    return t || btn.getAttribute("data-tool") || "";
  }
  function initPalette() {
    var bar = document.getElementById("toolbar");
    if (!bar) return;
    PAL_GROUPS.forEach(function (g) {
      var els = [];
      g.tools.forEach(function (name) {
        var el = bar.querySelector('[data-tool="' + name + '"]');
        if (el) els.push(el);
      });
      if (!els.length) return;
      var parent = document.createElement("button");
      parent.type = "button";
      parent.className = "tool-btn pal-parent";
      parent.title = g.label;
      var iconSpan = document.createElement("span");
      iconSpan.className = "pal-icon";
      iconSpan.innerHTML = els[0].querySelector("svg") ? els[0].querySelector("svg").outerHTML : "";
      parent.appendChild(iconSpan);
      var caret = document.createElement("span");
      caret.className = "pal-caret";
      caret.textContent = "▸";
      parent.appendChild(caret);
      els[0].parentNode.insertBefore(parent, els[0]);
      var panel = makePanel("pal-panel");
      els.forEach(function (el) {
        var lab = document.createElement("span");
        lab.className = "pal-label";
        lab.textContent = shortName(el);
        el.appendChild(lab);
        panel.appendChild(el);
      });
      var close = function () { panel.classList.remove("open"); };
      closers.push(close);
      /* 今使っている道具を親のアイコンにし、青ドットも付ける */
      var sync = function () {
        var act = els.find(function (el) { return el.classList.contains("active"); });
        parent.classList.toggle("has-active", !!act);
        if (act) {
          var svg = act.querySelector("svg");
          if (svg) iconSpan.innerHTML = svg.outerHTML;
        }
      };
      var mo = new MutationObserver(sync);
      els.forEach(function (el) { mo.observe(el, { attributes: true, attributeFilter: ["class"] }); });
      sync();
      parent.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (panel.classList.contains("open")) { close(); return; }
        closeOthers(close);
        placePanel(panel, parent, "right");
      });
      panel.addEventListener("click", function (ev) {
        if (ev.target.closest(".tool-btn")) setTimeout(function () { close(); sync(); }, 30);
      });
      panel.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
    });
    /* 仕切り線は役目を終えたので隠す */
    bar.querySelectorAll(".tool-sep").forEach(function (sep) { sep.style.display = "none"; });
  }

  /* ---------- クロック操作の解説文：廃止（ちらつくため） ---------- */
  function initJwHelp() {
    var hud = document.querySelector(".hud-help");
    if (hud) hud.style.display = "none";
  }

  /* ---------- ？ヘルプ：右上の端に常設 ----------
     中身は既存のガイド（マウス・キーのショートカット集）を開く。
     元の「ガイド」ボタンは隠して、こちらに一本化する。 */
  function initHelpButton() {
    var orig = document.getElementById("btnHelpDialog");
    var topbar = document.querySelector(".topbar");
    if (!orig || !topbar) return;
    orig.style.display = "none";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn";
    btn.textContent = "？ヘルプ";
    btn.title = "マウス操作・キーボードショートカット・その他の説明";
    btn.style.cssText = "margin-left:auto;font-weight:700;";
    btn.addEventListener("click", function () { orig.click(); });
    topbar.appendChild(btn);
  }

  function init() { initTop(); initPalette(); initJwHelp(); initHelpButton(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
