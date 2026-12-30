/* 基本操作（2D側）
   Space選択 L線 R長方形 C円 M移動 E消しゴム Q回転 Gブロック化
   Shift+ドラッグ／右ドラッグ＝画面移動、ホイール＝拡大縮小（本体側）。
   右下の測定ボックス：作図中に数値を打ってEnterで寸法確定。
   軸推定：水平＝赤軸（X）、垂直＝緑軸（Y）の表示。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function S() { return window.CADState; }
  function R() { return window.CADRuntime; }
  function api() { return window.__cad2d || {}; }
  function toast(m) { if (api().showToast) api().showToast(m); }
  var eraser = false;
  var measureEl = null, measureLabel = null, measureInput = null, badgeEl = null;
  function fmt(v) { return String(Math.round(v * 100) / 100); }

  function buildUI() {
    var wrap = $("canvasWrap");
    if (!wrap) return;
    if (getComputedStyle(wrap).position === "static") wrap.style.position = "relative";
    measureEl = document.createElement("div");
    measureEl.id = "basic-measure-2d";
    measureEl.style.cssText = "position:absolute;right:14px;bottom:14px;z-index:60;display:flex;gap:8px;" +
      "align-items:center;background:rgba(11,16,32,.96);color:#e8eeff;border:1px solid #46579f;" +
      "border-radius:10px;padding:7px 10px;font-size:13px;box-shadow:0 8px 28px rgba(0,0,0,.5)";
    measureEl.innerHTML = "<span id='basic-measure-2d-label' style='color:#93c5fd;font-weight:700'>測定</span>" +
      "<input id='basic-measure-2d-input' type='text' autocomplete='off' spellcheck='false' " +
      "style='width:150px;padding:6px 8px;border-radius:7px;border:1px solid #46579f;background:#0b1020;" +
      "color:#fff;font-size:15px;text-align:right' placeholder='数値 + Enter'>" +
      "<span style='color:#94a3b8'>mm</span>";
    wrap.appendChild(measureEl);
    measureLabel = measureEl.querySelector("#basic-measure-2d-label");
    measureInput = measureEl.querySelector("#basic-measure-2d-input");
    measureInput.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); applyMeasure(measureInput.value); }
      else if (e.key === "Escape") { e.preventDefault(); measureInput.blur(); }
    });
    measureInput.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    badgeEl = document.createElement("div");
    badgeEl.id = "basic-axis-badge-2d";
    badgeEl.style.cssText = "position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:60;" +
      "background:rgba(16,24,48,.95);color:#e8eeff;border:1px solid #46579f;border-radius:999px;" +
      "padding:6px 18px;font-size:13px;font-weight:700;pointer-events:none;display:none";
    wrap.appendChild(badgeEl);
    setInterval(updateLive, 200);
  }
  function draftInfo() {
    var s = S(), r = R();
    if (!s || !r || !r.draftPoints || !r.draftPoints.length) return null;
    var a = r.draftPoints[r.draftPoints.length - 1];
    var cur = { x: r.pointer.snapWx, y: r.pointer.snapWy };
    return { tool: s.tool, a: a, cur: cur, dx: cur.x - a.x, dy: cur.y - a.y };
  }
  function updateLive() {
    if (!measureEl) return;
    var d = draftInfo();
    var label = "測定", value = "", badge = "", badgeColor = "";
    if (eraser) { label = "消しゴム"; badge = "消しゴム：消す図形をクリック（Escで終了）"; }
    else if (d) {
      if (d.tool === "rect") {
        label = "長方形";
        value = fmt(Math.abs(d.dx)) + "," + fmt(Math.abs(d.dy));
      } else if (d.tool === "circle") {
        label = "半径";
        value = fmt(Math.hypot(d.dx, d.dy));
      } else if (["line", "polyline", "move", "copy", "measure"].indexOf(d.tool) >= 0) {
        label = "長さ";
        value = fmt(Math.hypot(d.dx, d.dy));
      }
      if (Math.abs(d.dy) < 0.01 && Math.abs(d.dx) > 0.01) {
        badge = "● 赤軸（X）水平"; badgeColor = "#ef4444";
      } else if (Math.abs(d.dx) < 0.01 && Math.abs(d.dy) > 0.01) {
        badge = "● 緑軸（Y）垂直"; badgeColor = "#22c55e";
      }
    }
    measureLabel.textContent = label;
    if (value && document.activeElement !== measureInput) measureInput.value = value;
    if (badge) {
      badgeEl.textContent = badge;
      badgeEl.style.color = badgeColor || "#e8eeff";
      badgeEl.style.display = "";
    } else {
      badgeEl.style.display = "none";
    }
  }
  function sendCommand(text) {
    var cmd = $("cmdInput");
    if (!cmd) return false;
    cmd.value = text;
    cmd.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    return true;
  }
  function applyMeasure(text) {
    text = String(text || "").trim();
    if (!text) return;
    var d = draftInfo();
    if (d && d.tool === "rect") {
      var nums = text.split(/[,xX×\s]+/).filter(function (s) { return s !== ""; })
        .map(function (s) { return parseFloat(s); });
      if (nums.length >= 2 && nums.every(isFinite)) {
        var sx = d.dx < 0 ? -1 : 1, sy = d.dy < 0 ? -1 : 1;
        sendCommand("@" + (sx * Math.abs(nums[0])) + "," + (sy * Math.abs(nums[1])));
        toast("長方形を " + fmt(Math.abs(nums[0])) + " × " + fmt(Math.abs(nums[1])) + " mm で確定しました");
      } else if (nums.length === 1 && isFinite(nums[0])) {
        sendCommand("@" + Math.abs(nums[0]) + "," + Math.abs(nums[0]));
      } else {
        toast("例：5000,8000 のように入れてください");
        return;
      }
    } else if (/^-?\d+(\.\d+)?$/.test(text)) {
      sendCommand(text);
    } else if (/^@-?[\d.]+,-?[\d.]+$/.test(text) || /^-?[\d.]+,-?[\d.]+$/.test(text)) {
      sendCommand(text);
    } else {
      toast("数値を入れてください（例 3000 / 5000,8000）");
      return;
    }
    measureInput.blur();
  }
  function setTool(name) {
    eraser = false;
    if (api().setTool) api().setTool(name);
  }
  function startEraser() {
    eraser = true;
    if (api().setTool) api().setTool("select");
    toast("消しゴム：消す図形をクリックしてください（Escで終了）");
    updateLive();
  }
  function eraseAt(e) {
    var canvas = $("cadCanvas");
    if (!canvas || e.target !== canvas) return;
    var rect = canvas.getBoundingClientRect();
    var s = S();
    var wx = (e.clientX - rect.left - s.view.panX) / s.view.scale;
    var wy = (s.view.panY - (e.clientY - rect.top)) / s.view.scale;
    var tol = 8 / s.view.scale;
    var hit = null;
    var geom = window.CADGeom || window.CADGeometry;
    if (geom && geom.hitTestEntity) {
      hit = s.entities.slice().reverse().find(function (ent) {
        var layer = s.layers.find(function (l) { return l.id === ent.layerId; });
        return (!layer || (layer.visible && !layer.locked && !layer.frozen)) &&
          geom.hitTestEntity(ent, wx, wy, tol);
      });
    }
    if (!hit) { toast("消す図形をクリックしてください（Escで終了）"); return; }
    if (window.saveHistory) window.saveHistory();
    s.entities = s.entities.filter(function (ent) { return ent.id !== hit.id; });
    var sheet = window.__activeSheetObj && window.__activeSheetObj();
    if (sheet) sheet.entities = s.entities;
    s.selectedIds.delete(hit.id);
    if (api().updatePropPanel) api().updatePropPanel();
    if (api().drawNow) api().drawNow();
    toast("図形を消しました（Ctrl+Zで戻せます）");
  }
  function inputFocused() {
    var ae = document.activeElement;
    return ae && (ae.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].indexOf(ae.tagName) >= 0);
  }
  function onKeyDown(e) {
    if (inputFocused()) return;
    var key = (e.key || "").toLowerCase();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var s = S();
    if (/^[0-9]$/.test(key) && draftInfo() && measureInput) {
      e.preventDefault(); e.stopPropagation();
      measureInput.focus();
      measureInput.value = key;
      return;
    }
    var handled = true;
    if (e.key === " " || e.code === "Space") setTool("select");
    else if (key === "l") setTool("line");
    else if (key === "r") setTool("rect");
    else if (key === "c" && s && (s.tool === "polyline" || s.tool === "spline") &&
        R() && R().draftPoints.length >= 3) handled = false;   /* 閉じる操作は本体側 */
    else if (key === "c") setTool("circle");
    else if (key === "m") { eraser = false; if (api().startTransformTool) api().startTransformTool("move"); }
    else if (key === "e") startEraser();
    else if (key === "q") {
      eraser = false;
      if (s && s.selectedIds.size && api().startTransformTool) api().startTransformTool("rotate");
      else toast("回転する図形を選んでから Q を押してください");
    }
    else if (key === "g") sendCommand("BLOCK");
    else if (e.key === "Escape" && eraser) { eraser = false; setTool("select"); updateLive(); }
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }
  function updateTexts() {
    var titles = {
      pan: "画面移動 / パン (Shift+ドラッグ / 右ドラッグ)",
      rotate: "回転 (Q / RO)",
      rect: "長方形 (R)",
      line: "線 (L)",
      circle: "円 (C)",
      move: "移動 (M)",
      select: "選択 (Space)"
    };
    Object.keys(titles).forEach(function (tool) {
      document.querySelectorAll('[data-tool="' + tool + '"]').forEach(function (el) {
        el.title = titles[tool];
      });
    });
  }
  function init() {
    buildUI();
    updateTexts();
    window.addEventListener("keydown", onKeyDown, true);
    var wrap = $("canvasWrap");
    if (wrap) wrap.addEventListener("pointerdown", function (e) {
      if (!eraser || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      eraseAt(e);
    }, true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__basicOps2d = {
    eraser: function () { return eraser; },
    startEraser: startEraser,
    applyMeasure: applyMeasure
  };
})();
