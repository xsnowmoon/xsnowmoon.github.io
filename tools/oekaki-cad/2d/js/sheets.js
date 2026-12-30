/* ============================================================
   SELENE 2D CAD 2.19 シート機能（オートキャド式）
   ・作図シート：今まで通りに線や寸法を描くシート。複数作れる。
   ・図面枠シート：用紙の枠と表題欄が付いた印刷用のシート。
     「取り込み枠」で作図シートの図を倍率つきで取り込める。
     取り込んだ図は元のシートと連動し、直せば自動で変わる。
   CADState.entities は常に「今開いているシート」の配列を指す。
   切り替え時は __syncSheet() で現在の配列を旧シートへ戻してから
   新しいシートの配列に差し替える（state.js 参照）。
   ============================================================ */
(function () {
  "use strict";
  var S = function () { return window.CADState; };
  var R = function () { return window.CADRuntime; };
  var canvas = null, ctx = null, barEl = null, toastEl = null;

  function redraw() {
    if (canvas && ctx) window.CADRenderer.render(canvas, ctx);
  }
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.style.cssText = "position:fixed;left:50%;bottom:52px;transform:translateX(-50%);background:#1d2735;color:#e2e8f0;border:1px solid #3b82f6;border-radius:8px;padding:7px 14px;font-size:12.5px;z-index:400;pointer-events:none;opacity:0;transition:opacity .25s;";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = "1";
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.style.opacity = "0"; }, 2600);
  }
  function persist() {
    /* 自動保存スナップショット（state.js の saveHistory と同じ形式・同じキー） */
    try {
      var s = S();
      var snapSheets = (s.sheets || []).map(function (sh) {
        var base = window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh;
        return sh.id === s.activeSheetId ? Object.assign({}, base, { entities: [] }) : base;
      });
      var data = { layers: s.layers, entities: s.entities, blocks: s.blocks || {}, settings: s.settings, sheets: snapSheets, activeSheetId: s.activeSheetId };
      if (window.__writeAutosave2d) window.__writeAutosave2d(data);
      else {
        var snap = JSON.stringify(data);
        if (snap.length <= 4000000) localStorage.setItem("selene_2d_complete_v2", snap);
      }
    } catch (_) {}
  }
  function activeSheet() {
    return (S().sheets || []).find(function (x) { return x.id === S().activeSheetId; });
  }

  /* ---------- シート切り替え ---------- */
  /* 2.40：表示倍率と表示位置（パン）はシートごとに覚える。
     __syncSheet() が旧シートへ今の表示を保存し、切り替え先の
     シートに保存済みの表示があればそれに戻す。保存が無い
     シートは、図面枠シートなら用紙に合わせた表示、それ以外は
     初期表示から始める（片方で拡大しても他方に効かない）。 */
  function applySheetView(sh) {
    if (window.__applySheetView && window.__applySheetView(sh)) return;
    if (sh.kind === "frame" && sh.paper) {
      fitView(sh.paper);
    } else if (window.__defaultSheetView) {
      var dv = window.__defaultSheetView();
      S().view.panX = dv.panX; S().view.panY = dv.panY; S().view.scale = dv.scale;
    }
    if (window.__syncSheet) window.__syncSheet();
  }
  function switchSheet(id) {
    var s = S();
    if (id === s.activeSheetId) { refreshTabs(); return; }
    if (window.__syncSheet) window.__syncSheet();
    var sh = s.sheets.find(function (x) { return x.id === id; });
    if (!sh) return;
    s.activeSheetId = id;
    s.entities = sh.entities;
    s.selectedIds.clear();
    R().draftPoints = [];
    R().boxSelect = null;
    applySheetView(sh);
    persist();
    refreshTabs();
    // 履歴はシートごと：切り替え先シートの履歴でUndo/Redoボタンを更新する
    if (window.__updateUndoRedoButtons) window.__updateUndoRedoButtons();
    redraw();
  }
  window.__switchSheet = switchSheet;
  function fitView(paper) {
    if (!canvas) return;
    var cw = canvas.clientWidth || 900, ch = canvas.clientHeight || 600;
    var scale = Math.min(cw / paper.w, ch / paper.h) * 0.96;
    S().view.scale = scale;
    S().view.panX = (cw - paper.w * scale) / 2;
    S().view.panY = (ch + paper.h * scale) / 2;
  }

  /* ---------- 図面枠の生成 ---------- */
  var PAPERS = {
    "1": { label: "A4 横 (297x210)", w: 297, h: 210 },
    "2": { label: "A4 縦 (210x297)", w: 210, h: 297 },
    "3": { label: "A3 横 (420x297)", w: 420, h: 297 },
    "4": { label: "A3 縦 (297x420)", w: 297, h: 420 }
  };
  function frameEntities(name, paper) {
    var W = paper.w, H = paper.h, ents = [];
    function rect(x, y, w, h, lw) {
      ents.push({ id: window.uid(), type: "rect", layerId: "0", lineType: "continuous", lineWidth: lw || 0.25, x: x, y: y, w: w, h: h });
    }
    function line(x1, y1, x2, y2, layer) {
      ents.push({ id: window.uid(), type: "line", layerId: layer || "0", lineType: "continuous", lineWidth: 0.25, x1: x1, y1: y1, x2: x2, y2: y2 });
    }
    function text(x, y, h, str, layer) {
      ents.push({ id: window.uid(), type: "text", layerId: layer || "dim", x: x, y: y, height: h, text: str });
    }
    rect(0, 0, W, H, 0.18);            /* 用紙の外形 */
    rect(20, 10, W - 30, H - 20, 0.5);  /* 図面枠（左だけ綴じ代ぶん広い） */
    /* 表題欄：内枠の右下、幅170 x 高さ34 */
    var bx = (W - 10) - 170, by = 10;
    rect(bx, by, 170, 34, 0.35);
    line(bx, by + 17, bx + 170, by + 17);
    line(bx + 100, by + 17, bx + 100, by + 34);
    line(bx + 55, by, bx + 55, by + 17);
    line(bx + 110, by, bx + 110, by + 17);
    text(bx + 3, by + 27.5, 3.0, "図面名");
    text(bx + 3, by + 19.5, 4.5, name);
    text(bx + 103, by + 27.5, 3.0, "日付");
    var d = new Date();
    text(bx + 103, by + 19.5, 4.5, d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"));
    text(bx + 3, by + 10.5, 3.0, "縮尺");
    text(bx + 3, by + 2.5, 4.5, "フリー");
    text(bx + 58, by + 10.5, 3.0, "図番");
    text(bx + 58, by + 2.5, 4.5, "—");
    text(bx + 113, by + 10.5, 3.0, "作成者");
    text(bx + 113, by + 2.5, 4.5, "Snow Moon");
    return ents;
  }

  /* ---------- シートの追加・削除・名前変更 ---------- */
  function addSheet() {
    var s = S();
    var name = prompt("シートの名前", "シート" + (s.sheets.length + 1));
    if (name === null) return;
    name = name.trim() || ("シート" + (s.sheets.length + 1));
    var isModel = confirm("作図シートを作りますか？\n\nOK ＝ 作図シート\nキャンセル ＝ 図面枠シート（用紙の枠と表題欄つき）");
    var sh;
    if (!isModel) {
      var p = prompt("用紙を選んでください\n1 = A4 横 (297x210)\n2 = A4 縦 (210x297)\n3 = A3 横 (420x297)\n4 = A3 縦 (297x420)", "1");
      var paper = PAPERS[p] || PAPERS["1"];
      sh = { id: "sheet_" + Date.now().toString(36), name: name, kind: "frame", paper: { w: paper.w, h: paper.h }, entities: [] };
      sh.entities = frameEntities(name, paper);
    } else {
      sh = { id: "sheet_" + Date.now().toString(36), name: name, kind: "model", entities: [] };
    }
    if (window.__syncSheet) window.__syncSheet();
    s.sheets.push(sh);
    switchSheet(sh.id);
    toast("シート「" + name + "」を作りました");
  }
  function deleteSheet(id) {
    var s = S();
    if (s.sheets.length <= 1) { toast("最後の1枚は消せません"); return; }
    var sh = s.sheets.find(function (x) { return x.id === id; });
    if (!sh) return;
    if (!confirm("シート「" + sh.name + "」を消しますか？\n（中の図形も一緒に消えます）")) return;
    s.sheets = s.sheets.filter(function (x) { return x.id !== id; });
    if (s.activeSheetId === id) {
      s.activeSheetId = s.sheets[0].id;
      s.entities = s.sheets[0].entities;
      s.selectedIds.clear();
      applySheetView(s.sheets[0]);
    }
    persist();
    refreshTabs();
    redraw();
    toast("シートを消しました");
  }
  function renameSheet(id) {
    var sh = (S().sheets || []).find(function (x) { return x.id === id; });
    if (!sh) return;
    var name = prompt("シートの名前", sh.name);
    if (name === null) return;
    sh.name = name.trim() || sh.name;
    persist();
    refreshTabs();
    redraw();
  }

  /* ---------- タブバーの描画 ---------- */
  function refreshTabs() {
    if (!barEl) return;
    var s = S();
    barEl.innerHTML = "";
    (s.sheets || []).forEach(function (sh) {
      var tab = document.createElement("button");
      tab.type = "button";
      var active = sh.id === s.activeSheetId;
      tab.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:4px 10px;font-size:12px;border-radius:6px;cursor:pointer;white-space:nowrap;" +
        (active ? "background:#2563eb;color:#fff;border:1px solid #2563eb;" : "background:#1d232e;color:#cbd5e1;border:1px solid #2c3342;");
      var label = document.createElement("span");
      label.textContent = (sh.kind === "frame" ? "🖼 " : "📐 ") + sh.name;
      tab.appendChild(label);
      var del = document.createElement("span");
      del.textContent = "✕";
      del.title = "このシートを消す";
      del.style.cssText = "opacity:.75;font-size:10px;padding:0 2px;";
      del.addEventListener("click", function (ev) { ev.stopPropagation(); deleteSheet(sh.id); });
      tab.appendChild(del);
      tab.title = "クリックで切り替え／ダブルクリックで名前変更";
      tab.addEventListener("click", function () { switchSheet(sh.id); });
      tab.addEventListener("dblclick", function () { renameSheet(sh.id); });
      barEl.appendChild(tab);
    });
    var spacer = document.createElement("span");
    spacer.style.cssText = "flex:1;";
    barEl.appendChild(spacer);
    var vportBtn = document.createElement("button");
    vportBtn.type = "button";
    vportBtn.textContent = "取り込み枠";
    vportBtn.title = "図面枠シートに、作図シートの図を倍率つきで取り込みます";
    vportBtn.style.cssText = "padding:4px 10px;font-size:12px;border-radius:6px;cursor:pointer;background:#1d232e;color:#7dd3fc;border:1px solid #2c3342;white-space:nowrap;";
    vportBtn.addEventListener("click", armViewport);
    barEl.appendChild(vportBtn);
    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "複写";
    copyBtn.title = "選択中の図形、または範囲で囲んだ図形を覚えます（別シートへ貼れます）";
    copyBtn.style.cssText = vportBtn.style.cssText;
    copyBtn.addEventListener("click", armCopy);
    barEl.appendChild(copyBtn);
    var pasteBtn = document.createElement("button");
    pasteBtn.type = "button";
    pasteBtn.textContent = "貼り付け";
    pasteBtn.title = "複写した図形を、このシートへ貼ります";
    pasteBtn.style.cssText = vportBtn.style.cssText;
    pasteBtn.addEventListener("click", armPaste);
    barEl.appendChild(pasteBtn);
    var addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.textContent = "＋シート";
    addBtn.style.cssText = vportBtn.style.cssText;
    addBtn.addEventListener("click", addSheet);
    barEl.appendChild(addBtn);
  }
  window.__refreshSheetTabs = refreshTabs;

  /* ---------- シート間の複写・貼り付け ----------
     図形そのものを別シートへ写す（取り込み枠の連動とは別物）。
     部品図などを、本体の図と同じファイルにシートで保管できる。 */
  var sheetClip = null;   // {entities, cx, cy}
  var copyArm = null;     // {start}
  var pasteArm = false;
  function entBounds(e) {
    var b = window.CADGeom.getDrawingBounds([e]);
    return (b && isFinite(b.minX)) ? b : null;
  }
  function storeClip(ents) {
    if (!ents.length) { toast("図形がありませんでした"); return; }
    var b = window.CADGeom.getDrawingBounds(ents);
    sheetClip = {
      entities: JSON.parse(JSON.stringify(ents)),
      cx: (b.minX + b.maxX) / 2, cy: (b.minY + b.maxY) / 2
    };
    toast(ents.length + "個の図形を複写しました。貼るシートへ移って「貼り付け」を押してください");
  }
  function armCopy() {
    var s = S();
    var sel = s.entities.filter(function (e) { return s.selectedIds.has(e.id) && e.type !== "viewport"; });
    if (sel.length) { storeClip(sel); return; }
    copyArm = { start: null };
    toast("複写する範囲をドラッグで囲んでください（Escで中止）");
  }
  function armPaste() {
    if (!sheetClip) { toast("まず「複写」で図形を覚えてください"); return; }
    pasteArm = true;
    toast("貼る場所をクリックしてください（Escで中止）");
  }
  window.addEventListener("pointerdown", function (ev) {
    if (ev.target !== canvas) return;
    if (pasteArm) {
      ev.stopPropagation(); ev.preventDefault();
      var w = canvasWorld(ev);
      var dx = w.x - sheetClip.cx, dy = w.y - sheetClip.cy;
      var n = 0;
      sheetClip.entities.forEach(function (e) {
        var moved = window.CADGeom.transformEntity(e, function (x, y) { return { x: x + dx, y: y + dy }; });
        moved.id = window.uid();
        S().entities.push(moved);
        n++;
      });
      pasteArm = false;
      window.saveHistory();
      redraw();
      toast(n + "個の図形を貼り付けました");
    } else if (copyArm) {
      ev.stopPropagation(); ev.preventDefault();
      var w2 = canvasWorld(ev);
      copyArm.start = w2;
      R().boxSelect = { x1: w2.x, y1: w2.y, x2: w2.x, y2: w2.y };
      redraw();
    }
  }, true);
  window.addEventListener("pointermove", function (ev) {
    if (!copyArm || !copyArm.start) return;
    var w = canvasWorld(ev);
    if (R().boxSelect) { R().boxSelect.x2 = w.x; R().boxSelect.y2 = w.y; }
    redraw();
  }, true);
  window.addEventListener("pointerup", function (ev) {
    if (!copyArm || !copyArm.start) return;
    ev.stopPropagation();
    var w = canvasWorld(ev);
    var st = copyArm.start;
    copyArm = null;
    R().boxSelect = null;
    var minX = Math.min(st.x, w.x), maxX = Math.max(st.x, w.x);
    var minY = Math.min(st.y, w.y), maxY = Math.max(st.y, w.y);
    var picked = S().entities.filter(function (e) {
      if (e.type === "viewport") return false;
      var b = entBounds(e);
      return b && b.minX >= minX && b.maxX <= maxX && b.minY >= minY && b.maxY <= maxY;
    });
    storeClip(picked);
    redraw();
  }, true);
  window.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (copyArm) { copyArm = null; R().boxSelect = null; redraw(); }
      if (pasteArm) pasteArm = false;
    }
  });

  /* ---------- 取り込み枠（ビューポート） ---------- */
  function sourceBBox(ents) {
    var minX = 1e18, minY = 1e18, maxX = -1e18, maxY = -1e18, found = false;
    function eat(x, y) { if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y; found = true; }
    (ents || []).forEach(function (e) {
      if (e.type === "line" || e.type === "dim") { eat(e.x1, e.y1); eat(e.x2, e.y2); }
      else if (e.type === "rect") { eat(e.x, e.y); eat(e.x + e.w, e.y + e.h); }
      else if (e.type === "circle" || e.type === "arc") { eat(e.cx - e.r, e.cy - e.r); eat(e.cx + e.r, e.cy + e.r); }
      else if (e.type === "text") { eat(e.x, e.y); }
      else if (Array.isArray(e.points)) { e.points.forEach(function (p) { eat(p.x, p.y); }); }
      else if (typeof e.x === "number" && typeof e.y === "number") { eat(e.x, e.y); }
      else if (typeof e.cx === "number" && typeof e.cy === "number") { eat(e.cx, e.cy); }
    });
    if (!found) return null;
    return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  }
  /* 取り込みの流れ：図面枠シートで元シートを選ぶ → 元シートへ移って
     「取り込む範囲」をドラッグで囲む → 図面枠シートへ戻り、倍率を入れ、
     置く場所をクリックして置く（大きさは範囲x倍率で決まる）。 */
  var vpFlow = null;
  function armViewport() {
    var s = S();
    var act = activeSheet();
    if (!act || act.kind !== "frame") {
      alert("取り込み枠は図面枠シートで使います。\n先に図面枠シートへ切り替えてください。");
      return;
    }
    var models = s.sheets.filter(function (x) { return x.kind === "model"; });
    if (!models.length) { alert("取り込める作図シートがありません。"); return; }
    var list = models.map(function (m, i) { return (i + 1) + " : " + m.name; }).join("\n");
    var pick = prompt("どの作図シートを取り込みますか？\n" + list, "1");
    if (pick === null) return;
    var src = models[parseInt(pick, 10) - 1];
    if (!src) { alert("番号が違います"); return; }
    var srcEnts = (src.id === s.activeSheetId) ? s.entities : src.entities;
    if (!sourceBBox(srcEnts)) { alert("そのシートにはまだ図形がありません。"); return; }
    vpFlow = { stage: "range", frameId: act.id, sheetId: src.id, start: null, range: null, scale: 1 };
    switchSheet(src.id);
    toast("取り込む範囲をドラッグで囲んでください（Escで中止）");
  }
  function vpCancel() {
    if (!vpFlow) return;
    var fid = vpFlow.frameId;
    vpFlow = null;
    R().boxSelect = null;
    if (fid && S().activeSheetId !== fid) switchSheet(fid);
    redraw();
  }
  function canvasWorld(ev) {
    var rect = canvas.getBoundingClientRect();
    return window.CADGeom.screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
  }
  window.addEventListener("pointerdown", function (ev) {
    if (!vpFlow || ev.target !== canvas) return;
    ev.stopPropagation(); ev.preventDefault();
    var w = canvasWorld(ev);
    if (vpFlow.stage === "range") {
      vpFlow.start = w;
      R().boxSelect = { x1: w.x, y1: w.y, x2: w.x, y2: w.y };
      redraw();
    } else if (vpFlow.stage === "place") {
      var rg = vpFlow.range, sc = vpFlow.scale;
      var vw = rg.w * sc, vh = rg.h * sc;
      S().entities.push({
        id: window.uid(), type: "viewport", layerId: "0",
        sheetId: vpFlow.sheetId, cx: rg.cx, cy: rg.cy, scale: sc,
        x: w.x - vw / 2, y: w.y - vh / 2, w: vw, h: vh
      });
      vpFlow = null;
      window.saveHistory();
      redraw();
      toast("取り込み枠を置きました。元のシートを直せば、ここも変わります");
    }
  }, true);
  window.addEventListener("pointermove", function (ev) {
    if (!vpFlow || vpFlow.stage !== "range" || !vpFlow.start) return;
    var w = canvasWorld(ev);
    if (R().boxSelect) { R().boxSelect.x2 = w.x; R().boxSelect.y2 = w.y; }
    redraw();
  }, true);
  window.addEventListener("pointerup", function (ev) {
    if (!vpFlow || vpFlow.stage !== "range" || !vpFlow.start) return;
    ev.stopPropagation();
    var w = canvasWorld(ev);
    var st = vpFlow.start;
    vpFlow.start = null;
    R().boxSelect = null;
    var rw = Math.abs(w.x - st.x), rh = Math.abs(w.y - st.y);
    if (rw < 5 || rh < 5) { toast("範囲が小さすぎます。もう一度ドラッグしてください"); redraw(); return; }
    vpFlow.range = { x: Math.min(st.x, w.x), y: Math.min(st.y, w.y), w: rw, h: rh, cx: (st.x + w.x) / 2, cy: (st.y + w.y) / 2 };
    var fid = vpFlow.frameId;
    switchSheet(fid);
    var scStr = prompt("倍率を入れてください（1 = 等倍、0.5 = 1/2、2 = 2倍）", "1");
    if (scStr === null) { vpFlow = null; redraw(); return; }
    var sc = parseFloat(scStr);
    if (!(sc > 0)) { alert("倍率は0より大きい数で入れてください"); vpFlow = null; redraw(); return; }
    vpFlow.scale = sc;
    vpFlow.stage = "place";
    toast("置く場所をクリックしてください（Escで中止）");
    redraw();
  }, true);
  window.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && vpFlow) vpCancel();
  });

  /* ---------- 初期化 ---------- */
  function init() {
    canvas = document.getElementById("cadCanvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    var wrap = document.getElementById("canvasWrap");
    barEl = document.createElement("div");
    barEl.id = "sheetTabs";
    barEl.style.cssText = "display:flex;align-items:center;gap:4px;padding:4px 6px;background:#14171d;border-bottom:1px solid #2c3342;overflow-x:auto;flex:none;";
    if (wrap && wrap.parentNode) {
      /* キャンバスを縦並びの入れ物に包み、タブバーを「上」に置く。
         （workspace は横並びなので、直接入れると左の縦帯になってしまう） */
      var col = document.createElement("div");
      col.style.cssText = "flex:1;display:flex;flex-direction:column;min-width:0;min-height:0;";
      wrap.parentNode.insertBefore(col, wrap);
      col.appendChild(barEl);
      col.appendChild(wrap);
      /* バーでキャンバス領域が変わるので、大きさを再計算させる
         （これをしないと図面がずれて・変形して見える） */
      window.dispatchEvent(new Event("resize"));
      requestAnimationFrame(function () { window.dispatchEvent(new Event("resize")); });
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 300);
    }
    refreshTabs();
    redraw();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
