/* 作法統一（2D側）
   2Dと3Dで共通の操作にそろえる。既存の操作は残し、共通操作を追加する。
   - Ctrl+A 全選択 / Ctrl+C・X・V・D コピー・切り取り・貼り付け・複製
   - Ctrl+S 保存 / Ctrl+Z・Ctrl+Y・Ctrl+Shift+Z 戻す・やり直し
   - R 長方形 / M 移動 / Q 回転 / Space 選択 / S 拡大縮小（basic-ops.jsと共通）
   - 自動保存の起動時復元（2世代持ち。最新が壊れていたら前世代から）
   範囲選択（空きを左ドラッグ）、右ドラッグ＝画面移動（クロック操作OFF時）、
   Shift+ドラッグ／右ドラッグ＝画面移動、ホイール＝拡大縮小、Delete削除、Esc解除は本体側。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function S() { return window.CADState; }
  function api() { return window.__cad2d || {}; }
  function toast(msg) {
    if (api().showToast) { api().showToast(msg); return; }
    var el = $("toastBanner");
    if (el) { el.textContent = msg; el.style.display = "block"; }
  }
  function log(msg) {
    if (api().logCmd) api().logCmd(msg);
    else toast(msg);
  }
  function redraw() {
    if (api().drawNow) api().drawNow();
    else {
      var c = $("cadCanvas");
      if (c && window.CADRenderer) window.CADRenderer.render(c, c.getContext("2d"));
    }
  }
  function refresh() {
    if (api().updatePropPanel) api().updatePropPanel();
    if (window.__updateUndoRedoButtons) window.__updateUndoRedoButtons();
    redraw();
  }
  function isInputFocus() {
    var ae = document.activeElement;
    if (!ae) return false;
    if (ae.isContentEditable) return true;
    return ["INPUT", "TEXTAREA", "SELECT"].indexOf(ae.tagName) >= 0;
  }

  /* ---------- クリップボード（コピー／切り取り／貼り付け／複製） ---------- */
  var clip = null;      // {entities:[...], blocks:{...}}
  var pasteCount = 0;
  function selectedEntities() {
    return S().entities.filter(function (e) { return S().selectedIds.has(e.id); });
  }
  function layerOf(ent) {
    return S().layers.find(function (l) { return l.id === ent.layerId; });
  }
  function copySelection(cut) {
    var sel = selectedEntities();
    if (cut) {
      sel = sel.filter(function (e) {
        var l = layerOf(e);
        return !(l && (l.locked || l.frozen));
      });
    }
    if (!sel.length) {
      toast(cut ? "切り取る図形が選択されていません" : "コピーする図形が選択されていません");
      return false;
    }
    var blocks = {};
    sel.forEach(function (e) {
      if (e.type === "blockref" && S().blocks && S().blocks[e.name]) {
        blocks[e.name] = JSON.parse(JSON.stringify(S().blocks[e.name]));
      }
    });
    clip = { entities: JSON.parse(JSON.stringify(sel)), blocks: blocks };
    pasteCount = 0;
    if (cut) {
      var ids = {};
      sel.forEach(function (e) { ids[e.id] = true; });
      window.saveHistory();
      S().entities = S().entities.filter(function (e) { return !ids[e.id]; });
      S().selectedIds.clear();
      if (window.__syncSheet) window.__syncSheet();
      refresh();
      log(sel.length + " 件を切り取りました（Ctrl+Vで貼り付け）");
    } else {
      log(sel.length + " 件をコピーしました（Ctrl+Vで貼り付け）");
    }
    return true;
  }
  var TRANSFORMED = {
    viewport: 1, xline: 1, line: 1, dim: 1, rect: 1, circle: 1, arc: 1,
    blockref: 1, ellipse: 1, polyline: 1, leader: 1, hatch: 1, spline: 1,
    text: 1, point: 1, table: 1
  };
  function pasteClipboard() {
    if (!clip || !clip.entities.length) {
      toast("貼り付けるものがありません（先にCtrl+Cでコピーしてください）");
      return false;
    }
    pasteCount++;
    var dx = 10 * pasteCount, dy = -10 * pasteCount;
    window.saveHistory();
    if (!S().blocks) S().blocks = {};
    Object.keys(clip.blocks || {}).forEach(function (name) {
      if (!S().blocks[name]) S().blocks[name] = JSON.parse(JSON.stringify(clip.blocks[name]));
    });
    var added = clip.entities.map(function (e) {
      var moved = window.CADGeom.transformEntity(e, function (x, y) {
        return { x: x + dx, y: y + dy };
      });
      if (!TRANSFORMED[e.type] && typeof moved.x === "number" && typeof moved.y === "number") {
        moved.x += dx; moved.y += dy;
      }
      moved.id = window.uid();
      return moved;
    });
    S().entities.push.apply(S().entities, added);
    S().selectedIds.clear();
    added.forEach(function (e) { S().selectedIds.add(e.id); });
    if (window.__syncSheet) window.__syncSheet();
    refresh();
    log(added.length + " 件を貼り付けました");
    return true;
  }
  function duplicateSelection() {
    if (!S().selectedIds.size) {
      toast("複製する図形が選択されていません");
      return false;
    }
    if (!copySelection(false)) return false;
    return pasteClipboard();
  }

  /* ---------- 共通ショートカット ---------- */
  function onKeyDown(e) {
    if (isInputFocus()) return;   // 入力欄では通常動作を妨げない
    var key = (e.key || "").toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === "a") {
        e.preventDefault(); e.stopPropagation();
        if (api().selectAllEntities) api().selectAllEntities();
        log("全選択しました（" + S().selectedIds.size + " 件）");
      } else if (key === "c") {
        e.preventDefault(); e.stopPropagation();
        copySelection(false);
      } else if (key === "x") {
        e.preventDefault(); e.stopPropagation();
        copySelection(true);
      } else if (key === "v") {
        e.preventDefault(); e.stopPropagation();
        pasteClipboard();
      } else if (key === "d") {
        e.preventDefault(); e.stopPropagation();
        duplicateSelection();
      } else if (key === "s") {
        e.preventDefault(); e.stopPropagation();
        window.__132AutosaveHold = false;
        if (window.__persistAutosave) window.__persistAutosave();
        var b = $("btnSaveJson");
        if (b) b.click();
        log("保存しました（JSON）");
      } else if (key === "z" && e.shiftKey) {
        e.preventDefault(); e.stopPropagation();
        if (api().redo) api().redo();
      } else if (key === "z") {
        e.preventDefault(); e.stopPropagation();
        if (api().undo) api().undo();
      } else if (key === "y") {
        e.preventDefault(); e.stopPropagation();
        if (api().redo) api().redo();
      } else if (["q", "g", "r", "m", "s", "f", "n", "l", "p", "c", "a", "d", "t", "o", "e"].indexOf(key) >= 0) {
        // Ctrl+単キーで作図ツールが発動しないようにする（ブラウザ動作は止めない）
        e.stopPropagation();
      }
      return;
    }
    if (e.altKey) return;
    if (key === "r") {
      // R＝長方形（回転はQ）
      e.preventDefault(); e.stopPropagation();
      if (api().setTool) api().setTool("rect");
    } else if (key === "q") {
      e.preventDefault(); e.stopPropagation();
      if (api().startTransformTool) api().startTransformTool("rotate");
    } else if (key === "s") {
      e.preventDefault(); e.stopPropagation();
      if (api().startTransformTool) api().startTransformTool("scale");
    }
    // M＝移動、Delete＝削除、Esc＝解除は本体側の既存処理
  }
  window.addEventListener("keydown", onKeyDown, true);

  /* ---------- 自動保存：操作のあとにも書き込む ----------
     saveHistory は変更の直前に呼ばれることが多いので、少し遅らせて
     変更後の状態も自動保存する。 */
  var persistTimer = null;
  function schedulePersist() {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(function () {
      persistTimer = null;
      if (window.__persistAutosave) window.__persistAutosave();
    }, 600);
  }
  if (typeof window.saveHistory === "function" && !window.saveHistory.__132wrapped) {
    var origSaveHistory = window.saveHistory;
    var wrapped = function () {
      var r = origSaveHistory.apply(this, arguments);
      schedulePersist();
      return r;
    };
    wrapped.__132wrapped = true;
    window.saveHistory = wrapped;
  }

  /* ---------- 自動保存：起動時復元（2世代持ち） ---------- */
  function readAutosave(key) {
    var raw = null;
    try { raw = localStorage.getItem(key); } catch (_) {}
    if (!raw) return { exists: false, valid: false, data: null };
    try {
      var data = JSON.parse(raw);
      var valid = window.__isValidAutosave2d
        ? window.__isValidAutosave2d(data)
        : !!(data && (Array.isArray(data.entities) || Array.isArray(data.sheets)));
      return { exists: true, valid: valid, data: valid ? data : null };
    } catch (_) {
      return { exists: true, valid: false, data: null };
    }
  }
  function countEntities(data) {
    var n = Array.isArray(data.entities) ? data.entities.length : 0;
    (data.sheets || []).forEach(function (sh) {
      if (sh.id !== data.activeSheetId && Array.isArray(sh.entities)) n += sh.entities.length;
    });
    return n;
  }
  function applyAutosave(data) {
    var s = S();
    if (Array.isArray(data.layers) && data.layers.length) s.layers = data.layers;
    s.blocks = data.blocks || {};
    if (data.settings) {
      var osnap = Object.assign({}, s.settings.osnapTypes, data.settings.osnapTypes || {});
      Object.assign(s.settings, data.settings);
      s.settings.osnapTypes = osnap;
      s.settings.autoSave = true;
    }
    if (Array.isArray(data.sheets) && data.sheets.length) {
      s.sheets = data.sheets.map(function (sh) {
        return window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh;
      });
      var act = s.sheets.find(function (x) { return x.id === data.activeSheetId; }) || s.sheets[0];
      s.activeSheetId = act.id;
      // 自動保存では開いているシートの図形はトップレベルの entities に入っている
      act.entities = Array.isArray(data.entities) ? data.entities : (act.entities || []);
      s.entities = act.entities;
      if (window.__applySheetView) window.__applySheetView(act);
    } else {
      s.entities = Array.isArray(data.entities) ? data.entities : [];
      s.sheets = [{ id: "sheet_main", name: "シート1", kind: "model", entities: s.entities }];
      s.activeSheetId = "sheet_main";
    }
    if (!s.layers.some(function (l) { return l.id === s.activeLayerId; })) {
      s.activeLayerId = s.layers.length ? s.layers[0].id : "0";
    }
    s.selectedIds.clear();
    if (window.__clearHistory) window.__clearHistory();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    if (api().renderLayers) api().renderLayers();
    syncSettingToggles();
    refresh();
  }
  function syncSettingToggles() {
    var st = S().settings;
    var map = [
      ["togJwMode", "jw-on", st.jwMode],
      ["togGrid", "on", st.grid],
      ["togSnapGrid", "snap-on", st.gridSnap],
      ["togOrthoBtn", "on", st.ortho]
    ];
    map.forEach(function (m) {
      var el = $(m[0]);
      if (el) el.classList.toggle(m[1], !!m[2]);
    });
    var osnapMap = [
      ["snapEndpoint", "endpoint"], ["snapMidpoint", "midpoint"],
      ["snapCenter", "center"], ["snapIntersection", "intersection"]
    ];
    osnapMap.forEach(function (m) {
      var el = $(m[0]);
      if (el && st.osnapTypes) el.classList.toggle("snap-on", !!st.osnapTypes[m[1]]);
    });
  }
  function releaseHoldOnInteraction() {
    // 復元しない／自動保存が無い場合も、操作を始めたら自動保存を再開する
    function release() {
      window.__132AutosaveHold = false;
      window.removeEventListener("pointerdown", release, true);
      window.removeEventListener("keydown", release, true);
    }
    window.addEventListener("pointerdown", release, true);
    window.addEventListener("keydown", release, true);
  }
  function initAutosaveRestore() {
    // 3Dから送られた輪郭の取り込みがあるときは、そちらを優先する
    if (/[?&]from3d=1/.test(location.search) || /[?&]reset=1/.test(location.search)) {
      if (/[?&]reset=1/.test(location.search)) {
        try {
          localStorage.removeItem(window.__AUTOSAVE_KEY_2D);
          localStorage.removeItem(window.__AUTOSAVE_PREV_KEY_2D);
        } catch (_) {}
      }
      releaseHoldOnInteraction();
      return;
    }
    var latest = readAutosave(window.__AUTOSAVE_KEY_2D);
    var prev = readAutosave(window.__AUTOSAVE_PREV_KEY_2D);
    var candidate = null, fromPrev = false, latestBroken = false;
    if (latest.valid) candidate = latest.data;
    else if (prev.valid) {
      candidate = prev.data;
      fromPrev = true;
      latestBroken = latest.exists;
    }
    if (!candidate) {
      releaseHoldOnInteraction();
      return;
    }
    var when = candidate.savedAt
      ? new Date(candidate.savedAt).toLocaleString("ja-JP")
      : "日時不明";
    var msg = (latestBroken
      ? "最新の自動保存データが壊れているようです。\n1つ前の自動保存から復元しますか？\n"
      : "前回の自動保存を復元しますか？\n") +
      "（" + when + "／図形 " + countEntities(candidate) + " 件" +
      (fromPrev && !latestBroken ? "／前世代" : "") + "）\n" +
      "キャンセル＝サンプル図面で開始します（自動保存は次回も残ります）";
    var ok = false;
    try { ok = window.confirm(msg); } catch (_) { ok = false; }
    if (ok) {
      window.__132AutosaveHold = false;
      applyAutosave(candidate);
      schedulePersist();
      log("自動保存から復元しました（図形 " + countEntities(candidate) + " 件）");
    } else {
      releaseHoldOnInteraction();
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAutosaveRestore);
  } else {
    initAutosaveRestore();
  }

  /* 動作確認用（画面には出ない） */
  window.__i132_2d = {
    copySelection: copySelection,
    pasteClipboard: pasteClipboard,
    duplicateSelection: duplicateSelection,
    applyAutosave: applyAutosave,
    readAutosave: readAutosave,
    clipboardSize: function () { return clip ? clip.entities.length : 0; }
  };
})();

/* 共通JSON（2D・3D・3D B-Rep共通形式 oekaki-cad-common v1）2D側
   座標はmm。スケッチはXY平面、立体はZが上方向として扱う。
   sourceDataに2D本来の保存データを保持し、2Dで開けば完全復元する。
   他モードのファイルは sketches を図形に、bodies を上面投影
   （外形の矩形＋名前）に変換して配置し、落ちる情報を一覧で知らせる。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function S() { return window.CADState; }
  function num(v, d) { var n = Number(v); return Number.isFinite(n) ? n : (d || 0); }
  function r6(n) { var v = Math.round(num(n) * 1e6) / 1e6; return Object.is(v, -0) ? 0 : v; }
  function pt(p) { return [r6(p[0]), r6(p[1])]; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function showReport(title, summary, losses) {
    var old = $("common-json-report");
    if (old) old.remove();
    var back = document.createElement("div");
    back.id = "common-json-report";
    back.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center";
    var lossHtml = losses && losses.length
      ? "<div style='margin-top:10px'><b>変換で落ちる・変わる情報</b><ul style='margin:6px 0 0 18px;padding:0'>" +
        losses.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul></div>"
      : "<div style='margin-top:10px'>変換で落ちる情報はありません。</div>";
    back.innerHTML = "<div style='background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;padding:20px 22px;max-width:min(640px,92vw);max-height:86vh;overflow:auto;font-size:14px;line-height:1.8'>" +
      "<b>" + esc(title) + "</b><div>" + esc(summary) + "</div>" + lossHtml +
      "<button type='button' id='common-json-report-close' style='margin-top:14px;padding:8px 22px;border-radius:999px;border:1px solid #46579f;background:#1d2c56;color:#fff;cursor:pointer'>閉じる</button></div>";
    document.body.appendChild(back);
    back.querySelector("#common-json-report-close").addEventListener("click", function () { back.remove(); });
    back.addEventListener("click", function (e) { if (e.target === back) back.remove(); });
  }
  function download(text, filename) {
    var url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }

  /* ---------- 2D図形 → 共通スケッチ図形 ---------- */
  function entityToCommon(ent, losses) {
    function E(type, points, radius, closed) {
      var layer = S().layers.find(function (l) { return l.id === ent.layerId; });
      return { type: type, points: points.map(pt), radius: r6(radius || 0), closed: !!closed,
        layer: layer ? layer.name : "" };
    }
    switch (ent.type) {
      case "line":
        return [E("line", [[ent.x1, ent.y1], [ent.x2, ent.y2]], 0, false)];
      case "rect":
        return [E("rect", [[ent.x, ent.y], [ent.x + ent.w, ent.y + ent.h]], 0, true)];
      case "circle":
        return [E("circle", [[ent.cx, ent.cy]], Math.abs(ent.r), true)];
      case "arc": {
        var a1 = ent.startAngle || 0, a2 = ent.endAngle || 0;
        return [E("arc", [
          [ent.cx, ent.cy],
          [ent.cx + ent.r * Math.cos(a1), ent.cy + ent.r * Math.sin(a1)],
          [ent.cx + ent.r * Math.cos(a2), ent.cy + ent.r * Math.sin(a2)]
        ], Math.abs(ent.r), false)];
      }
      case "ellipse": {
        losses.ellipse = (losses.ellipse || 0) + 1;
        var pts = window.CADGeom.getEllipsePoints(ent, 64).map(function (p) { return [p.x, p.y]; });
        return [E("polyline", pts, 0, true)];
      }
      case "polyline":
      case "polygon":
        if (!ent.points || ent.points.length < 2) return [];
        return [E(ent.type === "polygon" ? "polygon" : "polyline",
          ent.points.map(function (p) { return [p.x, p.y]; }), 0,
          ent.type === "polygon" ? true : ent.closed)];
      case "spline": {
        if (!ent.points || ent.points.length < 2) return [];
        losses.spline = (losses.spline || 0) + 1;
        var sp = window.CADGeom.getSplinePoints(ent).map(function (p) { return [p.x, p.y]; });
        return [E("polyline", sp, 0, ent.closed)];
      }
      case "hatch": {
        losses.hatch = (losses.hatch || 0) + 1;
        if (ent.shape === "circle") return [E("circle", [[ent.cx, ent.cy]], Math.abs(ent.r), true)];
        if (ent.points && ent.points.length >= 2) {
          return [E("polyline", ent.points.map(function (p) { return [p.x, p.y]; }), 0, true)];
        }
        return [];
      }
      case "blockref": {
        losses.blockref = (losses.blockref || 0) + 1;
        var out = [];
        window.CADGeom.explodeBlockRef(ent).forEach(function (e2) {
          out.push.apply(out, entityToCommon(e2, losses));
        });
        return out;
      }
      default:
        losses["skip:" + ent.type] = (losses["skip:" + ent.type] || 0) + 1;
        return [];
    }
  }
  var TYPE_LABEL = {
    text: "文字", dim: "寸法", leader: "引出線", table: "表", point: "点",
    xline: "無限補助線", viewport: "ビューポート", underlay: "下絵"
  };
  function lossLines(losses, forSave) {
    var lines = [];
    Object.keys(losses).forEach(function (k) {
      var n = losses[k];
      if (k === "ellipse") lines.push("楕円 " + n + " 件は折れ線（64分割）として変換されます");
      else if (k === "spline") lines.push("スプライン " + n + " 件は補間した折れ線として変換されます");
      else if (k === "hatch") lines.push("ハッチング " + n + " 件は境界の輪郭だけになり、模様・間隔は落ちます");
      else if (k === "blockref") lines.push("ブロック参照 " + n + " 件は実図形に分解され、ブロックのまとまりは落ちます");
      else if (k.indexOf("skip:") === 0) {
        var t = k.slice(5);
        lines.push((TYPE_LABEL[t] || t) + " " + n + " 件は共通スケッチに無いため" +
          (forSave ? "他モードでは表示されません（2Dで開けば元データから復元されます）" : "取り込まれません"));
      } else lines.push(k + " " + n + " 件");
    });
    return lines;
  }
  function buildCommon() {
    var s = S();
    if (window.__syncSheet) window.__syncSheet();
    var losses = {};
    var sheets = (s.sheets && s.sheets.length) ? s.sheets : [{ name: "シート1", entities: s.entities }];
    var sketches = sheets.map(function (sh) {
      var ents = [];
      (sh.entities || []).forEach(function (ent) {
        ents.push.apply(ents, entityToCommon(ent, losses));
      });
      return { name: sh.name || "スケッチ", plane: { kind: "XY", offset: 0 }, entities: ents };
    });
    var payload = {
      version: "2.1",
      app: "SELENE 2D CAD Offline",
      layers: JSON.parse(JSON.stringify(s.layers)),
      entities: JSON.parse(JSON.stringify(s.entities)),
      blocks: JSON.parse(JSON.stringify(s.blocks || {})),
      sheets: JSON.parse(JSON.stringify(sheets.map(function (sh) {
        return window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh;
      }))),
      activeSheetId: s.activeSheetId || null
    };
    var active = sheets.find(function (sh) { return sh.id === s.activeSheetId; }) || sheets[0];
    var data = {
      format: "oekaki-cad-common",
      version: 1,
      savedFrom: "2d",
      name: (active && active.name) || "2D図面",
      sketches: sketches,
      bodies: [],
      layers: (s.layers || []).map(function (l) {
        return { name: l.name, visible: l.visible !== false && !l.frozen,
          locked: !!l.locked, color: l.color || "#ffffff" };
      }),
      sourceData: { mode: "2d", payload: payload }
    };
    return { data: data, losses: lossLines(losses, true) };
  }
  function saveCommon() {
    var built = buildCommon();
    var count = built.data.sketches.reduce(function (a, sk) { return a + sk.entities.length; }, 0);
    download(JSON.stringify(built.data, null, 2), "oekaki-common-2d.json");
    showReport("共通JSONで保存しました",
      "スケッチ " + built.data.sketches.length + " 件・図形 " + count + " 件を保存しました。2Dで開けば元データから完全復元されます。",
      built.losses);
    return built.data;
  }

  /* ---------- 共通スケッチ図形 → 2D図形 ---------- */
  function commonPoints(e) {
    var pts = [];
    (Array.isArray(e.points) ? e.points : []).forEach(function (p) {
      if (Array.isArray(p) && p.length >= 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]))) {
        pts.push({ x: Number(p[0]), y: Number(p[1]) });
      } else if (p && typeof p === "object" && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
        pts.push({ x: Number(p.x), y: Number(p.y) });
      }
    });
    return pts;
  }
  function slotOutline(p1, p2, r) {
    var dx = p2.x - p1.x, dy = p2.y - p1.y, L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L, nx = -uy, ny = ux, pts = [], i, a;
    for (i = 0; i <= 16; i++) {
      a = i / 16 * Math.PI;
      pts.push({ x: p2.x + (nx * Math.cos(a) + ux * Math.sin(a)) * r, y: p2.y + (ny * Math.cos(a) + uy * Math.sin(a)) * r });
    }
    for (i = 0; i <= 16; i++) {
      a = i / 16 * Math.PI;
      pts.push({ x: p1.x + (-nx * Math.cos(a) - ux * Math.sin(a)) * r, y: p1.y + (-ny * Math.cos(a) - uy * Math.sin(a)) * r });
    }
    return pts;
  }
  function commonToEntities(data, losses) {
    var out = [];
    var layerId = ensureLayer("共通JSON", "#7dd3fc");
    (Array.isArray(data.sketches) ? data.sketches : []).forEach(function (sk) {
      if (sk.plane && ((sk.plane.kind && sk.plane.kind !== "XY") || num(sk.plane.offset) !== 0)) {
        losses.push("スケッチ「" + (sk.name || "") + "」の平面（" + (sk.plane.kind || "XY") +
          "、オフセット " + num(sk.plane.offset) + "mm）は2DではXY平面に置かれ、高さ・向きは落ちます");
      }
      (Array.isArray(sk.entities) ? sk.entities : []).forEach(function (e) {
        var pts = commonPoints(e || {});
        var radius = Math.abs(num(e && e.radius));
        function add(ent) {
          ent.id = window.uid();
          ent.layerId = e.layer ? ensureLayer(e.layer, layerColorOf(data, e.layer)) : layerId;
          ent.lineType = "continuous"; out.push(ent);
        }
        switch (e && e.type) {
          case "line":
            if (pts.length >= 2) add({ type: "line", x1: pts[0].x, y1: pts[0].y, x2: pts[1].x, y2: pts[1].y });
            else losses.push("点が足りない線を1件取り込めませんでした");
            break;
          case "rect": {
            if (pts.length >= 4) {
              var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
              add({ type: "rect", x: Math.min.apply(null, xs), y: Math.min.apply(null, ys),
                w: Math.max.apply(null, xs) - Math.min.apply(null, xs),
                h: Math.max.apply(null, ys) - Math.min.apply(null, ys) });
            } else if (pts.length === 2) {
              add({ type: "rect", x: Math.min(pts[0].x, pts[1].x), y: Math.min(pts[0].y, pts[1].y),
                w: Math.abs(pts[1].x - pts[0].x), h: Math.abs(pts[1].y - pts[0].y) });
            } else losses.push("点が足りない四角を1件取り込めませんでした");
            break;
          }
          case "circle":
            if (pts.length >= 1 && radius > 0) add({ type: "circle", cx: pts[0].x, cy: pts[0].y, r: radius });
            else losses.push("中心または半径が無い円を1件取り込めませんでした");
            break;
          case "arc": {
            if (pts.length >= 3) {
              var c = pts[0];
              var rr = radius > 0 ? radius : Math.hypot(pts[1].x - c.x, pts[1].y - c.y);
              add({ type: "arc", cx: c.x, cy: c.y, r: rr,
                startAngle: Math.atan2(pts[1].y - c.y, pts[1].x - c.x),
                endAngle: Math.atan2(pts[2].y - c.y, pts[2].x - c.x) });
            } else if (pts.length === 2 && radius > 0) {
              /* 始点・終点だけの場合は、2点を結ぶ弦から中心を推定する */
              var mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
              var dx = pts[1].x - pts[0].x, dy = pts[1].y - pts[0].y;
              var half = Math.hypot(dx, dy) / 2;
              var hgt = Math.sqrt(Math.max(0, radius * radius - half * half));
              var ux = half ? dx / (half * 2) : 1, uy = half ? dy / (half * 2) : 0;
              var cx = mx - uy * hgt, cy = my + ux * hgt;
              add({ type: "arc", cx: cx, cy: cy, r: radius,
                startAngle: Math.atan2(pts[0].y - cy, pts[0].x - cx),
                endAngle: Math.atan2(pts[1].y - cy, pts[1].x - cx) });
              losses.push("円弧1件は始点・終点・半径から中心を推定しました（膨らむ向きが逆の場合は描き直してください）");
            } else losses.push("点または半径が足りない円弧を1件取り込めませんでした");
            break;
          }
          case "slot":
            if (pts.length >= 2 && radius > 0) {
              add({ type: "polyline", points: slotOutline(pts[0], pts[1], radius), closed: true });
              losses.push("長穴（スロット）1件は輪郭の折れ線として配置されます");
            } else losses.push("点または半径が足りない長穴を1件取り込めませんでした");
            break;
          case "polygon":
            if (pts.length >= 3) add({ type: "polyline", points: pts, closed: true });
            else losses.push("点が足りない多角形を1件取り込めませんでした");
            break;
          case "polyline":
            if (pts.length >= 2) add({ type: "polyline", points: pts, closed: !!e.closed });
            else losses.push("点が足りない折れ線を1件取り込めませんでした");
            break;
          default:
            losses.push("対応していないスケッチ図形「" + ((e && e.type) || "?") + "」を1件取り込めませんでした");
        }
      });
    });
    return out;
  }
  function layerColorOf(data, name) {
    var l = (Array.isArray(data.layers) ? data.layers : []).find(function (x) { return x.name === name; });
    return (l && l.color) || "#7dd3fc";
  }
  function ensureLayer(name, color, visible, locked) {
    var s = S();
    var found = s.layers.find(function (l) { return l.name === name; });
    if (found) {
      if (color) found.color = color;
      if (visible != null) found.visible = visible;
      if (locked != null) found.locked = locked;
      return found.id;
    }
    var id = "layer_common_" + Date.now().toString(36) + "_" + s.layers.length;
    s.layers.push({ id: id, name: name, color: color || "#7dd3fc",
      visible: visible !== false, locked: !!locked, frozen: false, lineWidth: 0.25 });
    return id;
  }
  function registerLayers(data) {
    (Array.isArray(data.layers) ? data.layers : []).forEach(function (l) {
      if (l && l.name) ensureLayer(l.name, l.color, l.visible !== false, !!l.locked);
    });
  }
  function bodyBBox(body) {
    if (body && Array.isArray(body.bbox) && body.bbox.length >= 2 &&
        Array.isArray(body.bbox[0]) && Array.isArray(body.bbox[1])) {
      return {
        min: [num(body.bbox[0][0]), num(body.bbox[0][1]), num(body.bbox[0][2])],
        max: [num(body.bbox[1][0]), num(body.bbox[1][1]), num(body.bbox[1][2])]
      };
    }
    if (body && body.mesh && Array.isArray(body.mesh.positions) && body.mesh.positions.length >= 3) {
      var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (var i = 0; i + 2 < body.mesh.positions.length; i += 3) {
        for (var k = 0; k < 3; k++) {
          var v = num(body.mesh.positions[i + k]);
          if (v < min[k]) min[k] = v;
          if (v > max[k]) max[k] = v;
        }
      }
      if (Number.isFinite(min[0])) return { min: min, max: max };
    }
    if (body && body.primitive && Array.isArray(body.primitive.position)) {
      var p = body.primitive.position, prm = body.primitive.params || {};
      var sx = num(prm.width != null ? prm.width : prm.w, 0) || num(prm.radius != null ? prm.radius : prm.r) * 2;
      var sy = num(prm.depth != null ? prm.depth : prm.d, 0) || num(prm.radius != null ? prm.radius : prm.r) * 2;
      var sz = num(prm.height != null ? prm.height : prm.h, 0) || num(prm.radius != null ? prm.radius : prm.r) * 2;
      return {
        min: [num(p[0]) - sx / 2, num(p[1]) - sy / 2, num(p[2]) - sz / 2],
        max: [num(p[0]) + sx / 2, num(p[1]) + sy / 2, num(p[2]) + sz / 2]
      };
    }
    return null;
  }
  function bodiesToProjection(data, losses) {
    var out = [];
    var layerId = ensureLayer("立体の投影（共通JSON）", "#f59e0b");
    (Array.isArray(data.bodies) ? data.bodies : []).forEach(function (body) {
      var bodyLayerId = (body && (body.layer || body.group))
        ? ensureLayer(body.layer || body.group, layerColorOf(data, body.layer || body.group))
        : layerId;
      var bb = bodyBBox(body || {});
      var name = (body && body.name) || "立体";
      if (!bb) {
        losses.push("立体「" + name + "」は外形寸法が分からないため投影できませんでした");
        return;
      }
      var w = bb.max[0] - bb.min[0], d = bb.max[1] - bb.min[1], h = bb.max[2] - bb.min[2];
      out.push({
        id: window.uid(), type: "rect", layerId: bodyLayerId, lineType: "continuous",
        x: bb.min[0], y: bb.min[1], w: w, h: d
      });
      var label = name + "（高さ " + r6(h) + "mm）";
      out.push({
        id: window.uid(), type: "text", layerId: bodyLayerId,
        x: bb.min[0], y: bb.max[1] + Math.max(2, d * 0.04),
        height: Math.max(3, Math.min(10, Math.max(w, d) * 0.08 || 5)), text: label
      });
      losses.push("立体「" + name + "」は上面投影の矩形（" + r6(w) + "×" + r6(d) +
        "mm）と名前だけになります。高さ " + r6(h) + "mm・立体の形" +
        (body.volume ? "・体積 " + r6(body.volume) + "mm³" : "") +
        (body.material ? "・素材「" + body.material + "」" : "") +
        (body.color ? "・色 " + body.color : "") + " は2D図形には残りません");
    });
    return out;
  }
  function fitView(entities) {
    if (!entities.length || !window.CADGeom) return;
    var b = window.CADGeom.getDrawingBounds(entities);
    var c = $("cadCanvas");
    var w = (c && c.clientWidth) || 800, h = (c && c.clientHeight) || 600;
    var bw = Math.max(1, b.maxX - b.minX), bh = Math.max(1, b.maxY - b.minY);
    var scale = Math.min(w / bw, h / bh) * 0.85;
    scale = Math.max(0.01, Math.min(50, scale));
    S().view.scale = scale;
    S().view.panX = w / 2 - (b.minX + b.maxX) / 2 * scale;
    S().view.panY = h / 2 + (b.minY + b.maxY) / 2 * scale;
  }
  function refreshAll() {
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    if (window.__cad2d) {
      if (window.__cad2d.renderLayers) window.__cad2d.renderLayers();
      if (window.__cad2d.updatePropPanel) window.__cad2d.updatePropPanel();
      if (window.__cad2d.drawNow) window.__cad2d.drawNow();
    }
    if (window.__updateUndoRedoButtons) window.__updateUndoRedoButtons();
  }
  function snapshotPrevFull() {
    if (window.__syncSheet) window.__syncSheet();
    return JSON.stringify({
      full: {
        sheets: (S().sheets || []).map(function (sh) {
          return window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh;
        }),
        activeSheetId: S().activeSheetId,
        layers: S().layers,
        blocks: S().blocks || {},
        al: S().activeLayerId,
        e: S().entities
      }
    });
  }
  function pushUndo(prevFull) {
    var stacks = window.__histStacks ? window.__histStacks() : null;
    if (stacks) {
      stacks.hist.push(prevFull);
      if (stacks.hist.length > 120) stacks.hist.shift();
      stacks.redo.length = 0;
    }
  }
  function restoreOwnPayload(payload) {
    var s = S();
    if (Array.isArray(payload.layers) && payload.layers.length) s.layers = payload.layers;
    s.blocks = payload.blocks || {};
    if (Array.isArray(payload.sheets) && payload.sheets.length) {
      s.sheets = payload.sheets.map(function (sh) {
        return window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh;
      });
      var act = s.sheets.find(function (x) { return x.id === payload.activeSheetId; }) || s.sheets[0];
      s.activeSheetId = act.id;
      s.entities = act.entities || payload.entities || [];
      act.entities = s.entities;
      if (window.__applySheetView) window.__applySheetView(act);
    } else {
      s.entities = Array.isArray(payload.entities) ? payload.entities : [];
      s.sheets = [{ id: "sheet_main", name: "シート1", kind: "model", entities: s.entities }];
      s.activeSheetId = "sheet_main";
    }
    if (!s.layers.some(function (l) { return l.id === s.activeLayerId; })) {
      s.activeLayerId = s.layers.length ? s.layers[0].id : "0";
    }
    s.selectedIds.clear();
  }
  function importCommon(data) {
    if (!data || data.format !== "oekaki-cad-common") {
      showReport("共通JSONを開けませんでした", "共通JSON形式（oekaki-cad-common）ではありません。", []);
      return false;
    }
    var prevFull = snapshotPrevFull();
    window.__132AutosaveHold = false;
    var losses = [];
    var summary = "";
    if (data.sourceData && data.sourceData.mode === "2d" && data.sourceData.payload) {
      restoreOwnPayload(data.sourceData.payload);
      summary = "2Dで保存された共通JSONを、元データから完全復元しました（図形 " +
        S().entities.length + " 件）。";
    } else {
      registerLayers(data);
      var sketchEnts = commonToEntities(data, losses);
      var projEnts = bodiesToProjection(data, losses);
      var all = sketchEnts.concat(projEnts);
      var s = S();
      s.entities = all;
      s.sheets = [{ id: "sheet_main", name: data.name || "共通JSON", kind: "model", entities: all }];
      s.activeSheetId = "sheet_main";
      s.selectedIds.clear();
      all.forEach(function (e) { s.selectedIds.add(e.id); });
      fitView(all);
      summary = (data.savedFrom === "3d" ? "3D" : data.savedFrom === "brep" ? "3D B-Rep" : "他モード") +
        "の共通JSONを開きました。スケッチ図形 " + sketchEnts.length + " 件" +
        (projEnts.length ? "、立体の投影 " + (projEnts.length / 2) + " 件" : "") +
        "を配置しました（現在の図面と置き換え。Ctrl+Zで戻せます）。";
      if (!all.length) losses.push("配置できる図形がありませんでした");
    }
    pushUndo(prevFull);
    if (window.__syncSheet) window.__syncSheet();
    if (window.__persistAutosave) window.__persistAutosave();
    refreshAll();
    showReport("共通JSONを開きました", summary, losses);
    return true;
  }
  function openFile(file) {
    if (!file) return;
    file.text().then(function (text) {
      var data;
      try { data = JSON.parse(text); }
      catch (e) {
        showReport("共通JSONを開けませんでした", "JSONとして読めませんでした: " + e.message, []);
        return;
      }
      importCommon(data);
    }).catch(function (e) {
      showReport("共通JSONを開けませんでした", String(e && e.message || e), []);
    });
  }
  function initCommon() {
    var saveBtn = $("btnSaveExchangeJson");
    if (saveBtn) {
      /* 旧・交換JSON保存の導線を、統一した共通JSON保存に置き換える。
         本体側の旧ハンドラより先に捕捉して止める。 */
      saveBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        saveCommon();
      }, true);
    }
    var openBtn = $("btnOpenCommonJson");
    var input = $("commonJsonInput");
    if (openBtn && input) {
      openBtn.addEventListener("click", function () { input.click(); });
      input.addEventListener("change", function () {
        if (input.files && input.files[0]) openFile(input.files[0]);
        input.value = "";
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initCommon);
  else initCommon();

  window.__commonJson2d = {
    build: buildCommon,
    save: saveCommon,
    importData: importCommon,
    openFile: openFile,
    showReport: showReport
  };
})();

/* 右クリックでブラウザメニューを出さず、ソフト側操作を優先する
   （入力欄だけは貼り付け等のために通常どおり） */
(function () {
  "use strict";
  document.addEventListener("contextmenu", function (e) {
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" ||
        t.tagName === "SELECT" || t.isContentEditable)) return;
    e.preventDefault();
  }, true);
})();

/* 線の分割: 選択した線・連続線・円弧・円・曲線を、
   均等分割／mm間隔／始点からmm／比率で分割する。
   分割点には点マーカーが入り（スナップ対象）、各線分は個別に編集できる。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function r6(n) { return Math.round(Number(n) * 1e6) / 1e6; }
  function fractions(mode, value, length) {
    var out = [];
    if (mode === "equal") {
      var n = Math.max(2, Math.min(200, Math.round(value)));
      for (var i = 1; i < n; i++) out.push(i / n);
    } else if (mode === "interval") {
      if (!(value > 0)) return null;
      for (var d = value; d < length - 1e-9; d += value) out.push(d / length);
    } else if (mode === "distance") {
      if (!(value > 0 && value < length)) return null;
      out.push(value / length);
    } else if (mode === "ratio") {
      String(value).split(/[,\s]+/).forEach(function (s) {
        var v = Number(s);
        if (v > 0 && v < 100) out.push(v / 100);
      });
      out.sort(function (a, b) { return a - b; });
      if (!out.length) return null;
    }
    return out;
  }
  function polylineLength(pts, closed) {
    var L = 0, n = closed ? pts.length : pts.length - 1;
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      L += Math.hypot(b.x - a.x, b.y - a.y);
    }
    return L;
  }
  function splitPolyline(pts, closed, fracs) {
    var L = polylineLength(pts, closed);
    var cuts = fracs.map(function (f) { return f * L; });
    var segments = [], markers = [], current = [{ x: pts[0].x, y: pts[0].y }];
    var travelled = 0, ci = 0;
    var n = closed ? pts.length : pts.length - 1;
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      var segLen = Math.hypot(b.x - a.x, b.y - a.y);
      while (ci < cuts.length && cuts[ci] <= travelled + segLen + 1e-9) {
        var t = segLen ? (cuts[ci] - travelled) / segLen : 0;
        var p = { x: r6(a.x + (b.x - a.x) * t), y: r6(a.y + (b.y - a.y) * t) };
        current.push(p);
        segments.push(current);
        markers.push(p);
        current = [{ x: p.x, y: p.y }];
        ci++;
      }
      current.push({ x: b.x, y: b.y });
      travelled += segLen;
    }
    if (current.length >= 2) segments.push(current);
    return { segments: segments, markers: markers, length: L };
  }
  function splitEntity(ent, mode, value) {
    var clone = function (o) {
      var c = JSON.parse(JSON.stringify(ent));
      Object.keys(o).forEach(function (k) { c[k] = o[k]; });
      c.id = window.uid();
      return c;
    };
    if (ent.type === "line") {
      var L = Math.hypot(ent.x2 - ent.x1, ent.y2 - ent.y1);
      var fr = fractions(mode, value, L);
      if (!fr || !fr.length) return null;
      var pts = [{ x: ent.x1, y: ent.y1 }].concat(fr.map(function (f) {
        return { x: r6(ent.x1 + (ent.x2 - ent.x1) * f), y: r6(ent.y1 + (ent.y2 - ent.y1) * f) };
      })).concat([{ x: ent.x2, y: ent.y2 }]);
      var segs = [];
      for (var i = 0; i + 1 < pts.length; i++) {
        segs.push(clone({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y }));
      }
      return { segments: segs, markers: pts.slice(1, -1), length: L };
    }
    if (ent.type === "polyline" || ent.type === "polygon" || ent.type === "spline") {
      var srcPts = ent.type === "spline"
        ? window.CADGeom.getSplinePoints(ent)
        : ent.points;
      if (!srcPts || srcPts.length < 2) return null;
      var closed = ent.type === "polygon" ? true : !!ent.closed;
      var L2 = polylineLength(srcPts, closed);
      var fr2 = fractions(mode, value, L2);
      if (!fr2 || !fr2.length) return null;
      var res = splitPolyline(srcPts, closed, fr2);
      return {
        segments: res.segments.map(function (pts2) {
          return clone({ type: "polyline", points: pts2, closed: false });
        }),
        markers: res.markers, length: L2,
        note: ent.type === "spline" ? "曲線は分割後に折れ線として編集できます" : ""
      };
    }
    if (ent.type === "arc" || ent.type === "circle") {
      var r = Math.abs(ent.r);
      var a1 = ent.type === "circle" ? 0 : (ent.startAngle || 0);
      var sweep = ent.type === "circle" ? Math.PI * 2
        : ((ent.endAngle || 0) - a1) % (Math.PI * 2);
      if (sweep <= 0) sweep += Math.PI * 2;
      var L3 = r * sweep;
      var fr3 = fractions(mode, value, L3);
      if (!fr3 || !fr3.length) return null;
      var angles = [a1].concat(fr3.map(function (f) { return a1 + sweep * f; }))
        .concat([a1 + sweep]);
      var asegs = [];
      for (var j = 0; j + 1 < angles.length; j++) {
        asegs.push(clone({ type: "arc", cx: ent.cx, cy: ent.cy, r: ent.r,
          startAngle: angles[j], endAngle: angles[j + 1] }));
      }
      return {
        segments: asegs,
        markers: angles.slice(1, -1).map(function (a) {
          return { x: r6(ent.cx + r * Math.cos(a)), y: r6(ent.cy + r * Math.sin(a)) };
        }),
        length: L3
      };
    }
    return null;
  }
  function doSplit(mode, value) {
    var s = window.CADState;
    var targets = s.entities.filter(function (e) {
      return s.selectedIds.has(e.id) &&
        ["line", "polyline", "polygon", "arc", "circle", "spline"].indexOf(e.type) >= 0;
    });
    if (!targets.length) {
      if (window.__cad2d) window.__cad2d.showToast("分割する線・連続線・円弧・円・曲線を選択してください", true);
      return null;
    }
    var results = targets.map(function (e) { return { ent: e, res: splitEntity(e, mode, value) }; });
    if (results.some(function (x) { return !x.res; })) {
      if (window.__cad2d) window.__cad2d.showToast("その指定では分割できません（長さの範囲内の値を入れてください）", true);
      return null;
    }
    window.saveHistory();
    var removeIds = {};
    targets.forEach(function (e) { removeIds[e.id] = true; });
    s.entities = s.entities.filter(function (e) { return !removeIds[e.id]; });
    var newIds = [], allMarkers = [];
    results.forEach(function (x) {
      x.res.segments.forEach(function (seg) { s.entities.push(seg); newIds.push(seg.id); });
      x.res.markers.forEach(function (p) {
        var marker = { id: window.uid(), type: "point", layerId: "dim", x: p.x, y: p.y };
        s.entities.push(marker);
        newIds.push(marker.id);
        allMarkers.push(p);
      });
    });
    s.selectedIds.clear();
    newIds.forEach(function (id) { s.selectedIds.add(id); });
    if (window.__syncSheet) window.__syncSheet();
    if (window.__persistAutosave) window.__persistAutosave();
    if (window.__cad2d) {
      window.__cad2d.drawNow();
      window.__cad2d.updatePropPanel();
      window.__cad2d.showToast("線を分割しました（分割点 " + allMarkers.length + " 個：" +
        allMarkers.map(function (p) { return "(" + p.x + ", " + p.y + ")"; }).join(" ") + "）");
    }
    return { markers: allMarkers, segments: results.reduce(function (a, x) { return a + x.res.segments.length; }, 0) };
  }
  function splitDialog() {
    var old = $("split-line-dialog");
    if (old) old.remove();
    var back = document.createElement("div");
    back.id = "split-line-dialog";
    back.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center";
    back.innerHTML = "<div style='background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;padding:20px 22px;max-width:min(480px,92vw);font-size:14px;line-height:1.9'>" +
      "<b>線を分割</b><div>選択した線・連続線・円弧・円・曲線を分割します。分割点には点マーカーが入ります。</div>" +
      "<label>分割の仕方 <select id='split-mode'>" +
      "<option value='equal'>均等に何分割か</option>" +
      "<option value='interval'>〇mmごとに分割</option>" +
      "<option value='distance'>始点から〇mmの位置で分割</option>" +
      "<option value='ratio'>比率指定（％、カンマ区切りで複数可）</option></select></label>" +
      "<label>数値 <input id='split-value' type='text' value='4' style='width:110px'></label>" +
      "<div style='margin-top:12px;display:flex;gap:8px'>" +
      "<button type='button' id='split-apply'>分割する</button>" +
      "<button type='button' id='split-cancel'>キャンセル</button></div></div>";
    back.querySelectorAll("button").forEach(function (b) {
      b.style.cssText = "padding:8px 18px;border-radius:999px;border:1px solid #46579f;background:#1d2c56;color:#fff;cursor:pointer";
    });
    document.body.appendChild(back);
    back.querySelector("#split-cancel").addEventListener("click", function () { back.remove(); });
    back.addEventListener("click", function (e) { if (e.target === back) back.remove(); });
    back.querySelector("#split-apply").addEventListener("click", function () {
      var mode = back.querySelector("#split-mode").value;
      var raw = back.querySelector("#split-value").value;
      var value = mode === "ratio" ? raw : Number(raw);
      if (doSplit(mode, value)) back.remove();
    });
  }
  function initSplit() {
    var b = $("btn132-split-line");
    if (b) b.addEventListener("click", splitDialog);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSplit);
  else initSplit();
  window.__splitLine2d = { dialog: splitDialog, split: doSplit };
})();

/* 起動直後の3ステップ案内と保存・自動保存の説明 */
(function () {
  "use strict";
  function init(force) {
    if (document.getElementById("flow-start-panel")) return;
    if (!force) {
      try { if (localStorage.getItem("oekaki-start-guide-v1") === "hide") return; } catch (e) {}
    }
    var d = document.createElement("div");
    d.id = "flow-start-panel";
    d.style.cssText = "position:fixed;left:14px;bottom:52px;z-index:9000;width:300px;" +
      "background:rgba(16,24,48,.96);color:#e8eeff;border:1px solid #46579f;border-radius:14px;" +
      "padding:16px 18px;font-size:14px;line-height:1.8;box-shadow:0 8px 28px rgba(0,0,0,.5)";
    d.innerHTML = "<b>はじめ方</b>" +
      "<div>1. 図形ツールを選んで描く</div>" +
      "<div>2. 寸法・文字を入れる</div>" +
      "<div>3. 保存・印刷する</div>" +
      "<button type='button' id='flow-start-btn' style='display:block;width:100%;margin-top:10px;" +
      "padding:12px;border-radius:999px;border:0;background:#2563eb;color:#fff;" +
      "font-size:16px;font-weight:700;cursor:pointer'>線を描き始める</button>" +
      "<div style='margin-top:10px;font-size:12px;color:#aebadd'>" +
      "自動保存はブラウザ内に2世代分が残り、次回起動時に復元するか確認が出ます。" +
      "「保存」はファイルとして書き出すもので、別の端末へ渡すときに使います。</div>" +
      "<button type='button' id='flow-start-close' style='margin-top:8px;padding:4px 14px;" +
      "border-radius:999px;border:1px solid #46579f;background:transparent;color:#cbd5e1;cursor:pointer'>閉じる</button>";
    document.body.appendChild(d);
    d.querySelector("#flow-start-btn").addEventListener("click", function () {
      d.remove();
      if (window.__cad2d) window.__cad2d.setTool("line");
    });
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
  window.__showStartGuide = function () { init(true); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();
})();
