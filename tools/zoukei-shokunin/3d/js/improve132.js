/* 作法統一（3D側）
   2Dと3Dで共通の操作にそろえる。既存の操作は残し、共通操作を追加する。
   - Ctrl+左ドラッグで範囲選択、空き・立体とも左ドラッグで回転
   - Ctrl+A 全選択 / Ctrl+C・X・V・D コピー・切り取り・貼り付け・複製
   - Ctrl+S 保存 / Ctrl+Z・Ctrl+Y・Ctrl+Shift+Z 戻す・やり直し
   - M 移動 / Q 回転 / N 計測 / Space 選択 / S 拡大縮小（R長方形・Pプッシュ/プル等は basic-ops.js）
   - 左ドラッグ／Alt+左ドラッグ＝オービット（描画中もAlt併用で可）、Shift+左ドラッグ／右ドラッグ＝パン
     （クロック操作ON時はクロックメニュー優先）、ホイール回転／+・-キー＝ズーム、Ctrl+左ドラッグ＝範囲選択
   - 自動保存を1系統に整理（ブラウザ内保存とIndexedDBへ同じ世代を書く） */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast(msg, err) {
    if (typeof showToast === "function") showToast(msg, err);
  }
  function isInputFocus() {
    var ae = document.activeElement;
    if (!ae) return false;
    if (ae.isContentEditable) return true;
    return ["INPUT", "TEXTAREA", "SELECT"].indexOf(ae.tagName) >= 0;
  }
  /* 本体の自動保存（後で1系統に差し替えるため、元の関数を控えておく） */
  var origScheduleAutosave = (typeof scheduleAutosave === "function") ? scheduleAutosave : null;
  var origSaveHistory = (typeof saveHistorySnapshot === "function") ? saveHistorySnapshot : null;

  /* ---------- 視点操作の統一（Alt+左=回転、Shift+左/右=パン） ---------- */
  try {
    if (typeof orbit !== "undefined" && orbit && orbit.mouseButtons) {
      orbit.mouseButtons.MIDDLE = 0; /* ROTATE（Shift併用でパン）。basic-ops.jsでも同じにそろえる */
    }
  } catch (_) {}

  /* ---------- 共通ショートカット ---------- */
  function visibleTopBodies() {
    return getTopLevelBodies().filter(function (n) { return n.visible && n.mesh.visible; });
  }
  function selectAllBodies() {
    var ids = visibleTopBodies().map(function (n) { return n.id; });
    selectNodes(ids);
    toast("全選択しました（" + ids.length + " 件）");
  }
  function duplicateNow() {
    if (!selectedIds.length) { toast("複製する立体が選択されていません", true); return; }
    if (window.__i128 && window.__i128.copyBodies && window.__i128.pasteBodies) {
      window.__i128.copyBodies(false);
      window.__i128.pasteBodies();
    }
  }
  function anyModalOpen() {
    var els = document.querySelectorAll(
      ".modal-backdrop, .i128-dialog-back, #i128-progress, .nx-modal-back, [role='dialog']");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.classList && el.classList.contains("hidden")) continue;
      var st = window.getComputedStyle(el);
      if (st.display !== "none" && st.visibility !== "hidden") return true;
    }
    return false;
  }
  function onKeyDown(e) {
    if (isInputFocus()) return;   // 入力欄では通常動作を妨げない
    var key = (e.key || "").toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === "a") {
        e.preventDefault(); e.stopPropagation();
        selectAllBodies();
      } else if (key === "c") {
        e.preventDefault(); e.stopPropagation();
        if (window.__i128) window.__i128.copyBodies(false);
      } else if (key === "x") {
        e.preventDefault(); e.stopPropagation();
        if (window.__i128) window.__i128.copyBodies(true);
      } else if (key === "v") {
        e.preventDefault(); e.stopPropagation();
        if (window.__i128) window.__i128.pasteBodies();
      } else if (key === "d") {
        e.preventDefault(); e.stopPropagation();
        duplicateNow();
      } else if (key === "s") {
        e.preventDefault(); e.stopPropagation();
        var b = $("btn-save-json");
        if (b) b.click();
      } else if (key === "z" && e.shiftKey) {
        e.preventDefault(); e.stopPropagation();
        if (typeof redo === "function") redo();
      } else if (key === "z") {
        e.preventDefault(); e.stopPropagation();
        if (typeof undo === "function") undo();
      } else if (key === "y") {
        e.preventDefault(); e.stopPropagation();
        if (typeof redo === "function") redo();
      } else if (["q", "g", "r", "s", "f", "m", "n"].indexOf(key) >= 0) {
        // Ctrl+単キーでモード切替が発動しないようにする（ブラウザ動作は止めない）
        e.stopPropagation();
      }
      return;
    }
    if (e.altKey) {
      if (["q", "g", "r", "s", "f", "m", "n"].indexOf(key) >= 0) e.stopPropagation();
      return;
    }
    if (key === "m") {
      /* M＝移動（計測はNへ移した） */
      e.preventDefault(); e.stopPropagation();
      setTransformMode("translate");
    } else if (key === "n") {
      e.preventDefault(); e.stopPropagation();
      var mb = $("btn-measure");
      if (mb) mb.click();
    } else if (key === "escape") {
      /* Esc＝解除。各種モードの取消は本体側の処理もそのまま動かす */
      if (anyModalOpen()) return;
      if (typeof isMeasureMode !== "undefined" && isMeasureMode) {
        var mb2 = $("btn-measure");
        if (mb2) mb2.click();
      }
      if (selectedIds.length) selectNodes([]);
    }
    /* Q選択 / G移動 / R回転 / S拡大縮小 / F全体表示 / Delete削除は本体側 */
  }
  window.addEventListener("keydown", onKeyDown, true);

  /* ---------- Ctrl+左ドラッグで範囲選択（選択モード時） ----------
     空き・立体とも左ドラッグは視点回転。Alt+左ドラッグも回転（描画中も）。 */
  var userInteracted = false;
  window.addEventListener("pointerdown", function () { userInteracted = true; }, true);
  window.addEventListener("keydown", function () { userInteracted = true; }, true);

  function armedModeActive() {
    function on(v) { return !!(v && (v.armed || v.active || v.on || v.placing || v.dragging)); }
    try {
      if (typeof isMeasureMode !== "undefined" && isMeasureMode) return true;
      if (typeof nxSnap !== "undefined" && on(nxSnap)) return true;
      if (typeof nxGuides !== "undefined" && on(nxGuides)) return true;
      if (typeof nxTex !== "undefined" && on(nxTex)) return true;
      if (typeof nxFA !== "undefined" && on(nxFA)) return true;
      if (typeof nxPP !== "undefined" && on(nxPP)) return true;
      if (typeof nxCut !== "undefined" && on(nxCut)) return true;
      if (typeof facePlace !== "undefined" && on(facePlace)) return true;
      if (typeof nxViewCenter !== "undefined" && on(nxViewCenter)) return true;
      if (typeof nxPlaceSpec !== "undefined" && on(nxPlaceSpec)) return true;
      if (typeof nxMesh !== "undefined" && on(nxMesh)) return true;
      if (typeof nxDemo !== "undefined" && nxDemo && nxDemo.playing) return true;
      if (typeof nxSplit !== "undefined" && nxSplit && nxSplit.on) return true;
    } catch (_) {}
    return false;
  }
  function selectModeActive() {
    var b = $("mode-select");
    return !!(b && b.classList.contains("active"));
  }
  function onCanvasPointerDown(e) {
    if (e.button !== 0) return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    var mc = window.__basicOps && window.__basicOps.mouseCfg ? window.__basicOps.mouseCfg() : null;
    if (mc && mc.ctrlLeft !== "select") return;
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    if (typeof renderer === "undefined" || e.target !== renderer.domElement) return;
    if (!selectModeActive()) return;
    if (armedModeActive()) return;
    if (typeof transformControls !== "undefined" && transformControls &&
        (transformControls.dragging || transformControls.axis)) return;
    if (typeof nxBoxSel !== "undefined" && nxBoxSel.active) return;
    if (typeof nxBoxSelStart === "function") nxBoxSelStart(e);
  }
  if (typeof container !== "undefined" && container) {
    container.addEventListener("pointerdown", onCanvasPointerDown, true);
  }
  /* 空きの単クリックは選択解除（範囲選択の小さいドラッグとして処理する） */
  window.addEventListener("pointerup", function (e) {
    if (e.button !== 0) return;
    if (typeof nxBoxSel === "undefined" || !nxBoxSel.active) return;
    var dx = Math.abs(e.clientX - nxBoxSel.startX);
    var dy = Math.abs(e.clientY - nxBoxSel.startY);
    if (dx < 4 && dy < 4 && !e.ctrlKey && !e.metaKey) {
      setTimeout(function () { selectNodes([]); }, 0);
    }
  }, true);

  /* ---------- ヒント・ボタン説明の更新 ---------- */
  var HINT = "回転: 左ドラッグ／Alt+左ドラッグ（描画中も、ホイール押し込みでも可） | パン: Shift+左ドラッグ／右ドラッグ | ズーム: ホイール回転／+・-キー | 範囲選択: Ctrl+左ドラッグ | Space選択 L線 R長方形 C円 Pプッシュ/プル M移動 E消しゴム";
  function updateTexts() {
    var hint = $("status-hint");
    if (hint) hint.textContent = HINT;
    var titles = {
      "mode-select": "選択 (Space)。左ドラッグで回転、Ctrl+左ドラッグで範囲選択",
      "mode-translate": "移動ギズモ（Mはクリック移動。Ctrl併用でコピー）",
      "mode-rotate": "回転 (Q)",
      "mode-scale": "拡大縮小 (S)",
      "btn-measure": "計測モード (N)。メジャー（補助線）は T",
      "btn-duplicate": "複製（個数・間隔を指定。Ctrl+Dはその場で1つ複製）",
      "btn-save-json": "保存（プロジェクトJSON）(Ctrl+S)",
      "btn128-copy": "コピー (Ctrl+C)",
      "btn128-cut": "切り取り (Ctrl+X)",
      "btn128-paste": "貼り付け (Ctrl+V)",
      "btn-undo": "元に戻す (Ctrl+Z)",
      "btn-redo": "やり直し (Ctrl+Y / Ctrl+Shift+Z)",
      "btn-delete": "削除 (Delete)"
    };
    Object.keys(titles).forEach(function (id) {
      var el = $(id);
      if (el) el.title = titles[id];
    });
  }

  /* ---------- 自動保存を1系統に整理 ----------
     本体（ブラウザ内保存）と拡張（IndexedDB）の2系統が並行して書くと、
     起動時に古い方が新しい方を上書きすることがある。書き込みをここに
     一本化し、両方へ同じ世代（最新＋前世代）を書く。既存データの形は
     そのまま読めるようにする。 */
  var LS_KEY = "selene_3d_autosave_v1";
  var LS_PREV = "selene_3d_autosave_v1_prev";
  var IDB_NAME = "oekaki-cad-128";
  var rev = 0;
  var autosaveTimer = null;
  var autosavePending = false;
  var autosaveStopped = false;
  /* 起動直後は、復元判定が終わるまで自動保存を止める
     （デモ表示で保存済みデータを上書きしないため） */
  var autosaveHold = true;
  setTimeout(function () {
    if (autosaveHold) { autosaveHold = false; scheduleUnifiedAutosave(); }
  }, 20000);
  var tabId = Math.random().toString(36).slice(2);
  var bc = null;
  try { bc = new BroadcastChannel("oekaki132-autosave"); } catch (_) { bc = null; }

  function checksum(text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return h.toString(16);
  }
  function projectData() {
    var titleEl = $("project-title");
    return {
      version: "2.0",
      app: "SELENE 3D CAD",
      title: titleEl ? titleEl.textContent : document.title,
      nodes: serializeScene()
    };
  }
  function validData(data) {
    return !!(data && Array.isArray(data.nodes));
  }
  function readLocal(key) {
    var raw = null;
    try { raw = localStorage.getItem(key); } catch (_) {}
    if (!raw) return { exists: false, valid: false, data: null, at: 0, rev: 0, sum: null };
    try {
      var obj = JSON.parse(raw);
      if (!validData(obj)) return { exists: true, valid: false, data: null, at: 0, rev: 0, sum: null };
      var data = { version: obj.version, app: obj.app, title: obj.title, nodes: obj.nodes };
      var sum = checksum(JSON.stringify(data));
      if (obj.checksum !== undefined && obj.checksum !== sum) {
        return { exists: true, valid: false, data: null, at: 0, rev: 0, sum: null };
      }
      return {
        exists: true, valid: true, data: data,
        at: obj.savedAt || obj.at || 0, rev: obj.rev || 0, sum: sum, raw: raw
      };
    } catch (_) {
      return { exists: true, valid: false, data: null, at: 0, rev: 0, sum: null };
    }
  }
  function openIdb() {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains("works")) {
            db.createObjectStore("works", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("autosave")) {
            db.createObjectStore("autosave", { keyPath: "slot" });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (_) { resolve(null); }
    });
  }
  function idbGet(db, slot) {
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction("autosave", "readonly");
        var req = tx.objectStore("autosave").get(slot);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { resolve(null); };
      } catch (_) { resolve(null); }
    });
  }
  function idbPut(db, record) {
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction("autosave", "readwrite");
        tx.objectStore("autosave").put(record);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      } catch (_) { resolve(false); }
    });
  }
  function normalizeIdbRecord(rec) {
    if (!rec || !validData(rec.data)) {
      return { exists: !!rec, valid: false, data: null, at: 0, rev: 0, sum: null };
    }
    var sum = checksum(JSON.stringify(rec.data));
    if (rec.checksum !== undefined && rec.checksum !== sum) {
      return { exists: true, valid: false, data: null, at: 0, rev: 0, sum: null };
    }
    return {
      exists: true, valid: true, data: rec.data,
      at: rec.at || 0, rev: rec.rev || 0, sum: sum, record: rec
    };
  }
  function heartbeat() {
    try {
      localStorage.setItem("oekaki132_heartbeat",
        JSON.stringify({ tab: tabId, at: Date.now() }));
    } catch (_) {}
    if (bc) { try { bc.postMessage({ tab: tabId, at: Date.now() }); } catch (_) {} }
  }
  function otherTabActive() {
    try {
      var hb = JSON.parse(localStorage.getItem("oekaki132_heartbeat") || "null");
      return !!(hb && hb.tab !== tabId && Date.now() - hb.at < 4000);
    } catch (_) { return false; }
  }
  if (bc) {
    bc.onmessage = function (ev) {
      var d = ev && ev.data;
      if (d && d.tab && d.tab !== tabId && !autosaveStopped) {
        autosaveStopped = true;
        toast("別のタブでも編集中のため、このタブの自動保存を止めました", true);
      }
    };
  }
  function writeAutosaveNow() {
    if (autosaveHold) return Promise.resolve(false);
    if (autosaveStopped) return Promise.resolve(false);
    if (otherTabActive()) {
      autosaveStopped = true;
      toast("別のタブでも編集中のため、このタブの自動保存を止めました", true);
      return Promise.resolve(false);
    }
    var data;
    try { data = projectData(); } catch (_) { return Promise.resolve(false); }
    var sum = checksum(JSON.stringify(data));
    var cur = readLocal(LS_KEY);
    if (cur.valid && cur.sum === sum) { autosavePending = false; return Promise.resolve(true); }
    rev++;
    var at = Date.now();
    /* ブラウザ内保存（最新＋前世代） */
    try {
      if (cur.valid) {
        try { localStorage.setItem(LS_PREV, cur.raw); } catch (_) {}
      }
      var out = Object.assign({}, data, { savedAt: at, rev: rev, checksum: sum });
      localStorage.setItem(LS_KEY, JSON.stringify(out));
    } catch (_) { /* 容量不足でもIndexedDB側は試す */ }
    autosavePending = false;
    var st = $("status-autosave");
    if (st) st.textContent = "自動保存 " + new Date(at).toLocaleTimeString("ja-JP");
    heartbeat();
    /* IndexedDB（最新＋前世代）へ同じ世代を書く */
    return openIdb().then(function (db) {
      if (!db) return false;
      return idbGet(db, "latest").then(function (rec) {
        var curIdb = normalizeIdbRecord(rec);
        var chain = Promise.resolve(true);
        if (curIdb.valid && curIdb.sum !== sum) {
          var prevRec = Object.assign({}, rec, { slot: "prev" });
          chain = idbPut(db, prevRec);
        }
        return chain.then(function () {
          return idbPut(db, {
            slot: "latest", data: data, rev: rev, at: at, checksum: sum
          });
        });
      }).then(function (ok) {
        try { db.close(); } catch (_) {}
        return ok;
      });
    });
  }
  function scheduleUnifiedAutosave() {
    autosavePending = true;
    if (autosaveHold) return;
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(function () {
      autosaveTimer = null;
      writeAutosaveNow();
    }, 800);
  }
  window.addEventListener("beforeunload", function () {
    if (autosavePending) writeAutosaveNow();
  });

  /* 起動時：両系統のうち新しい方（壊れていたら前世代）を最終決定する */
  function sceneSignature() {
    try { return checksum(JSON.stringify(serializeScene())); } catch (_) { return ""; }
  }
  function reconcileAutosave() {
    function release() {
      autosaveHold = false;
      scheduleUnifiedAutosave();
    }
    if (/[?&]reset=1/.test(location.search)) { release(); return Promise.resolve(false); }
    return openIdb().then(function (db) {
      var idbLatestP = db ? idbGet(db, "latest") : Promise.resolve(null);
      var idbPrevP = db ? idbGet(db, "prev") : Promise.resolve(null);
      return Promise.all([idbLatestP, idbPrevP]).then(function (recs) {
        if (db) { try { db.close(); } catch (_) {} }
        var candidates = [
          readLocal(LS_KEY),
          normalizeIdbRecord(recs[0])
        ].filter(function (c) { return c.valid; });
        var prevCandidates = [
          readLocal(LS_PREV),
          normalizeIdbRecord(recs[1])
        ].filter(function (c) { return c.valid; });
        var pool = candidates.length ? candidates : prevCandidates;
        if (!pool.length) { release(); return false; }
        pool.sort(function (a, b) {
          return (b.at - a.at) || (b.rev - a.rev);
        });
        var best = pool[0];
        rev = Math.max(rev, best.rev || 0);
        if (userInteracted) { release(); return false; }   // 操作を始めたら上書きしない
        var bestSum = checksum(JSON.stringify(best.data.nodes));
        if (bestSum === sceneSignature()) { release(); return false; }   // 既に同じ内容
        if (!candidates.length) {
          var ok = false;
          try {
            ok = window.confirm(
              "最新の自動保存データが壊れているようです。\n1つ前の自動保存から復元しますか？");
          } catch (_) { ok = false; }
          if (!ok) { release(); return false; }
        }
        restoreSceneFromData(best.data.nodes);
        var titleEl = $("project-title");
        if (titleEl && best.data.title) titleEl.textContent = best.data.title;
        if (typeof updateOutlinerUI === "function") updateOutlinerUI();
        if (typeof updateInspectorUI === "function") updateInspectorUI();
        toast("自動保存から復元しました");
        release();
        return true;
      });
    }).catch(function () { release(); return false; });
  }

  function init132() {
    updateTexts();
    /* 本体の自動保存予約を止め、履歴保存のたびに一本化した自動保存を予約する。
       拡張側の旧・自動保存も、この差し替えで使われなくなる。 */
    try { scheduleAutosave = function () {}; } catch (_) {}
    if (origSaveHistory) {
      try {
        saveHistorySnapshot = function () {
          var r = origSaveHistory.apply(this, arguments);
          scheduleUnifiedAutosave();
          return r;
        };
      } catch (_) {}
    }
    /* 元に戻す／やり直し後も自動保存を現在の状態に合わせる */
    ["undo", "redo"].forEach(function (name) {
      try {
        var orig = window[name];
        if (typeof orig === "function" && !orig.__132wrapped) {
          var wrapped = function () {
            var r = orig.apply(this, arguments);
            scheduleUnifiedAutosave();
            return r;
          };
          wrapped.__132wrapped = true;
          window[name] = wrapped;
        }
      } catch (_) {}
    });
    /* 本体・拡張の起動時復元が終わった頃に、新しい方へそろえる */
    if (document.readyState === "complete") {
      setTimeout(reconcileAutosave, 300);
    } else {
      window.addEventListener("load", function () {
        setTimeout(reconcileAutosave, 300);
      });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init132);
  } else {
    init132();
  }

  /* 動作確認用（画面には出ない） */
  window.__i132_3d = {
    writeAutosaveNow: writeAutosaveNow,
    reconcileAutosave: reconcileAutosave,
    readLocal: readLocal,
    selectAllBodies: selectAllBodies,
    duplicateNow: duplicateNow,
    armedModeActive: armedModeActive,
    hint: HINT
  };
})();

/* 共通JSON（2D・3D・3D B-Rep共通形式 oekaki-cad-common v1）3D側
   座標はmm。共通形式はZが上方向、スケッチはXY平面として扱う。
   3D画面内はYが上方向のため、保存・読込で軸を変換する
   （共通 [x,y,z] ⇔ 3D内 [x,z,-y]）。
   sourceDataに3D本来の保存データを保持し、3Dで開けば完全復元する。
   他モードのファイルは bodies を立体に、sketches をスケッチに変換し、
   落ちる情報を一覧で知らせる。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function num(v, d) { var n = Number(v); return Number.isFinite(n) ? n : (d || 0); }
  function r6(n) { var v = Math.round(num(n) * 1e6) / 1e6; return Object.is(v, -0) ? 0 : v; }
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
    if (typeof downloadBlob === "function") {
      downloadBlob(new Blob([text], { type: "application/json" }), filename);
      return;
    }
    var url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }
  /* 軸変換: 3D内（Y上）⇔ 共通（Z上） */
  function toCommon(p) { return [r6(p[0]), r6(-p[2]), r6(p[1])]; }
  function toNative(p) { return [num(p[0]), num(p[2]), -num(p[1])]; }
  function rotationConvert(rotDeg, toCommonFlag) {
    try {
      var C = new Matrix4().makeRotationX(Math.PI / 2);
      var Ct = C.clone().transpose();
      var R = new Matrix4().makeRotationFromEuler(new Euler(
        num(rotDeg[0]) * Math.PI / 180,
        num(rotDeg[1]) * Math.PI / 180,
        num(rotDeg[2]) * Math.PI / 180, "XYZ"));
      var out = toCommonFlag
        ? C.clone().multiply(R).multiply(Ct)
        : Ct.clone().multiply(R).multiply(C);
      var e = new Euler().setFromRotationMatrix(out, "XYZ");
      return [r6(e.x * 180 / Math.PI), r6(e.y * 180 / Math.PI), r6(e.z * 180 / Math.PI)];
    } catch (_) {
      return [r6(rotDeg[0]), r6(rotDeg[1]), r6(rotDeg[2])];
    }
  }
  function meshVolume(positions, indices) {
    var vol = 0;
    for (var i = 0; i + 2 < indices.length; i += 3) {
      var a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
      var ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
      var bx = positions[b], by = positions[b + 1], bz = positions[b + 2];
      var cx = positions[c], cy = positions[c + 1], cz = positions[c + 2];
      vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
    }
    return Math.abs(vol);
  }
  function worldMeshCommon(node) {
    var geo;
    if (window.__i128 && window.__i128.worldGeo) geo = window.__i128.worldGeo(node);
    else {
      node.mesh.updateMatrixWorld(true);
      geo = node.mesh.geometry.clone();
      geo.applyMatrix4(node.mesh.matrixWorld);
    }
    var posAttr = geo.attributes.position;
    var positions = [];
    for (var i = 0; i < posAttr.count; i++) {
      var c = toCommon([posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)]);
      positions.push(c[0], c[1], c[2]);
    }
    var indices;
    if (geo.index) indices = Array.from(geo.index.array);
    else {
      indices = [];
      for (var j = 0; j < posAttr.count; j++) indices.push(j);
    }
    if (geo.dispose) geo.dispose();
    return { positions: positions, indices: indices };
  }
  function bboxOfPositions(positions) {
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (var i = 0; i + 2 < positions.length; i += 3) {
      for (var k = 0; k < 3; k++) {
        var v = positions[i + k];
        if (v < min[k]) min[k] = v;
        if (v > max[k]) max[k] = v;
      }
    }
    if (!Number.isFinite(min[0])) return [[0, 0, 0], [0, 0, 0]];
    return [min.map(r6), max.map(r6)];
  }
  function primitiveOf(node, losses) {
    var p = node.params || {};
    var scale = node.mesh.scale;
    if (Math.abs(scale.x - 1) > 1e-6 || Math.abs(scale.y - 1) > 1e-6 || Math.abs(scale.z - 1) > 1e-6) {
      losses.push("立体「" + node.name + "」は拡大縮小が掛かっているため、基本形ではなくメッシュとして保存されます");
      return null;
    }
    var params = null;
    if (node.type === "box") {
      if ((p.chamfer || 0) > 0.01 ||
          (p.topWidth != null && Math.abs(p.topWidth - p.width) > 0.001) ||
          (p.topDepth != null && Math.abs(p.topDepth - p.depth) > 0.001)) {
        losses.push("立体「" + node.name + "」は面取り・上面寸法違いがあるため、基本形ではなくメッシュとして保存されます");
        return null;
      }
      params = { width: r6(p.width), depth: r6(p.depth), height: r6(p.height) };
    } else if (node.type === "cylinder") {
      if (Math.abs(num(p.radiusTop) - num(p.radiusBottom)) > 1e-9) {
        return {
          kind: "cone",
          params: { r1: r6(p.radiusBottom), r2: r6(p.radiusTop),
            height: r6(p.height), segments: Math.round(num(p.segments, 36)) },
          position: toCommon(node.mesh.position.toArray()),
          rotation: rotationConvert([
            node.mesh.rotation.x * 180 / Math.PI,
            node.mesh.rotation.y * 180 / Math.PI,
            node.mesh.rotation.z * 180 / Math.PI
          ], true)
        };
      }
      params = {
        radius: r6(p.radiusBottom), radiusTop: r6(p.radiusTop),
        radiusBottom: r6(p.radiusBottom), height: r6(p.height),
        segments: Math.round(num(p.segments, 36))
      };
    } else if (node.type === "sphere") {
      params = { radius: r6(p.radius), segments: Math.round(num(p.segments, 32)) };
    } else if (node.type === "cone") {
      params = { radius: r6(p.radius), height: r6(p.height), segments: Math.round(num(p.segments, 36)) };
    } else if (node.type === "torus") {
      params = {
        radius: r6(p.radius), majorRadius: r6(p.radius),
        tube: r6(p.tube), minorRadius: r6(p.tube),
        segments: Math.round(num(p.segments, 36))
      };
    } else {
      return null;
    }
    return {
      kind: node.type,
      params: params,
      position: toCommon(node.mesh.position.toArray()),
      rotation: rotationConvert([
        node.mesh.rotation.x * 180 / Math.PI,
        node.mesh.rotation.y * 180 / Math.PI,
        node.mesh.rotation.z * 180 / Math.PI
      ], true)
    };
  }
  function bodyToCommon(node, losses) {
    var preset = (typeof MATERIALS !== "undefined" && MATERIALS[node.materialKey]) || {};
    var mesh = worldMeshCommon(node);
    var prim = primitiveOf(node, losses);
    if (!prim && ["box", "cylinder", "sphere", "cone", "torus"].indexOf(node.type) < 0) {
      losses.push("立体「" + node.name + "」（" + node.type + "）は基本形ではないため、メッシュとして保存されます（他モードでは寸法を変える編集はできません）");
    }
    if (!node.visible || !node.mesh.visible) {
      losses.push("立体「" + node.name + "」は非表示ですが、共通形式に表示・非表示が無いため他モードでは表示されます");
    }
    if (node.locked) {
      losses.push("立体「" + node.name + "」のロック状態は共通形式に無いため落ちます");
    }
    return {
      name: node.name,
      color: "#" + node.mesh.material.color.getHexString(),
      group: node.group || "",
      layer: node.group || "",
      material: preset.label || node.materialKey || "",
      density: num(preset.density, 0),
      primitive: prim,
      mesh: prim ? null : mesh,
      volume: r6(meshVolume(mesh.positions, mesh.indices)),
      bbox: bboxOfPositions(mesh.positions)
    };
  }
  function sketchToCommon(losses) {
    var entities = [];
    function E(type, points, radius, closed, layer) {
      var out = {
        type: type,
        points: points.map(function (p) { return [r6(p[0]), r6(p[1])]; }),
        radius: r6(radius || 0), closed: !!closed
      };
      if (layer) out.layer = layer;
      return out;
    }
    var SK = window.__i128 && window.__i128.SK;
    if (SK && SK.entities && SK.entities.length) {
      SK.entities.forEach(function (e) {
        if (e.kind === "line" || e.kind === "construction") {
          if (e.kind === "construction") losses.push("補助線1件は通常の線として保存されます");
          entities.push(E("line", [[e.p1.x, e.p1.y], [e.p2.x, e.p2.y]], 0, false, e.layer));
        } else if (e.kind === "rect") {
          entities.push(E("rect", [[e.cx - e.w / 2, e.cy - e.h / 2], [e.cx + e.w / 2, e.cy + e.h / 2]], 0, true, e.layer));
        } else if (e.kind === "circle") {
          entities.push(E("circle", [[e.cx, e.cy]], e.r, true, e.layer));
        } else if (e.kind === "arc") {
          entities.push(E("arc", [
            [e.cx, e.cy],
            [e.cx + e.r * Math.cos(e.a1), e.cy + e.r * Math.sin(e.a1)],
            [e.cx + e.r * Math.cos(e.a2), e.cy + e.r * Math.sin(e.a2)]
          ], e.r, false, e.layer));
        } else if (e.kind === "slot") {
          entities.push(E("slot", [[e.p1.x, e.p1.y], [e.p2.x, e.p2.y]], e.r, true, e.layer));
        } else if (e.kind === "ellipse") {
          losses.push("楕円1件は折れ線（64分割）として保存されます");
          var pts = [];
          for (var i = 0; i < 64; i++) {
            var a = i / 64 * Math.PI * 2;
            pts.push([e.cx + Math.cos(a) * e.rx, e.cy + Math.sin(a) * e.ry]);
          }
          entities.push(E("polyline", pts, 0, true, e.layer));
        } else if (e.kind === "polyline") {
          entities.push(E("polyline", e.pts.map(function (p) { return [p.x, p.y]; }), 0, true, e.layer));
        } else {
          losses.push("スケッチ図形「" + e.kind + "」1件は共通形式に無いため保存されません");
        }
      });
      if (SK.constraints && SK.constraints.length) {
        losses.push("スケッチの拘束 " + SK.constraints.length + " 件は共通形式に無いため落ちます（3Dで開けば元データから復元されます）");
      }
    } else if (typeof sketchPoints !== "undefined" && sketchPoints.length >= 2) {
      entities.push(E("polyline", sketchPoints.map(function (p) { return [p.x, p.y]; }), 0, true));
    }
    if (!entities.length) return [];
    return [{ name: "スケッチ", plane: { kind: "XY", offset: 0 }, entities: entities }];
  }
  function buildCommon() {
    var losses = [];
    var titleEl = $("project-title");
    var name = titleEl && titleEl.textContent.trim() ? titleEl.textContent.trim() : "3D作品";
    var bodies = getTopLevelBodies().map(function (n) { return bodyToCommon(n, losses); });
    var sketches = sketchToCommon(losses);
    var SK = window.__i128 && window.__i128.SK;
    var payload = {
      version: "2.0",
      app: "SELENE 3D CAD",
      title: name,
      nodes: serializeScene(),
      sketch: {
        entities: SK ? JSON.parse(JSON.stringify(SK.entities || [])) : [],
        constraints: SK ? JSON.parse(JSON.stringify(SK.constraints || [])) : [],
        points: (typeof sketchPoints !== "undefined")
          ? sketchPoints.map(function (p) { return { x: p.x, y: p.y }; }) : []
      },
      constructionPlanes: (window.__i128 && window.__i128.constructionPlanes)
        ? JSON.parse(JSON.stringify(window.__i128.constructionPlanes())) : [],
      layers: (typeof nxGroups !== "undefined")
        ? JSON.parse(JSON.stringify(nxGroups)) : [],
      suppressedIds: (window.__i128 && window.__i128.suppressedIds)
        ? JSON.parse(JSON.stringify(window.__i128.suppressedIds())) : {}
    };
    return {
      data: {
        format: "oekaki-cad-common",
        version: 1,
        savedFrom: "3d",
        name: name,
        sketches: sketches,
        bodies: bodies,
        layers: (function () {
          var list = (typeof nxGroups !== "undefined" ? nxGroups : []).map(function (g) {
            return { name: g.name, visible: g.visible !== false,
              locked: !!g.locked, color: g.color || "#3b82f6" };
          });
          bodies.forEach(function (b) {
            if (b.layer && !list.some(function (l) { return l.name === b.layer; })) {
              list.push({ name: b.layer, visible: true, locked: false, color: b.color || "#3b82f6" });
            }
          });
          return list;
        })(),
        sourceData: { mode: "3d", payload: payload }
      },
      losses: losses
    };
  }
  function saveCommon() {
    var built = buildCommon();
    download(JSON.stringify(built.data, null, 2), "oekaki-common-3d.json");
    showReport("共通JSONで保存しました",
      "立体 " + built.data.bodies.length + " 件・スケッチ " + built.data.sketches.length +
      " 件を保存しました。3Dで開けば元データから完全復元されます。",
      built.losses);
    return built.data;
  }

  /* ---------- 共通形式 → 3D ---------- */
  function paramOf(params, keys, d) {
    for (var i = 0; i < keys.length; i++) {
      if (params && params[keys[i]] != null && Number.isFinite(Number(params[keys[i]]))) {
        return Number(params[keys[i]]);
      }
    }
    return d;
  }
  var MATERIAL_ALIASES = [
    ["aluminum", ["aluminum", "アルミ", "6061"]],
    ["steel", ["steel", "stainless", "ステンレス", "鉄", "304"]],
    ["brass", ["brass", "真鍮", "黄銅"]],
    ["titanium", ["titanium", "チタン"]],
    ["anodized_blue", ["anodized", "アルマイト"]],
    ["pla", ["pla"]],
    ["abs", ["abs"]],
    ["acrylic", ["acrylic", "アクリル"]],
    ["softwood128", ["針葉樹", "softwood"]],
    ["hardwood128", ["広葉樹", "hardwood"]],
    ["glass128", ["ガラス", "glass"]],
    ["porcelain128", ["磁器", "porcelain"]],
    ["ceramic128", ["陶器", "ceramic"]],
    ["rubber128", ["ゴム", "rubber"]],
    ["transplastic128", ["半透明", "transplastic"]]
  ];
  function matchMaterial(name) {
    if (!name || typeof MATERIALS === "undefined") return null;
    if (MATERIALS[name]) return name;
    var keys = Object.keys(MATERIALS);
    for (var i = 0; i < keys.length; i++) {
      if (MATERIALS[keys[i]].label === name) return keys[i];
    }
    var low = String(name).toLowerCase();
    for (var j = 0; j < MATERIAL_ALIASES.length; j++) {
      var key = MATERIAL_ALIASES[j][0], words = MATERIAL_ALIASES[j][1];
      if (!MATERIALS[key]) continue;
      for (var k = 0; k < words.length; k++) {
        if (low.indexOf(words[k].toLowerCase()) >= 0) return key;
      }
    }
    return null;
  }
  var importLayers = {};
  function ensureGroup(name, color, visible, locked) {
    if (!name) return;
    try {
      if (typeof nxGroups === "undefined") return;
      var found = nxGroups.find(function (g) { return g.name === name; });
      if (found) {
        if (color) found.color = color;
        if (visible != null) found.visible = visible;
        if (locked != null) found.locked = locked;
      } else {
        nxGroups.push({ name: name, color: color || "#3b82f6",
          visible: visible !== false, locked: !!locked });
      }
      if (typeof nxSaveGroups === "function") nxSaveGroups();
      if (typeof nxRenderLayerPanel === "function") nxRenderLayerPanel();
    } catch (_) {}
  }
  function registerImportLayers(data) {
    importLayers = {};
    (Array.isArray(data.layers) ? data.layers : []).forEach(function (l) {
      if (l && l.name) {
        importLayers[l.name] = l;
        ensureGroup(l.name, l.color, l.visible !== false, !!l.locked);
      }
    });
  }
  function bodyLayerName(body) { return (body && (body.layer || body.group)) || ""; }
  var importContext = { version: 1, mode: "" };
  function createFromPrimitive(body, losses) {
    var prim = body.primitive;
    var p = prim.params || {};
    var size = Array.isArray(p.size) ? p.size : [];
    var type = prim.kind;
    var params = null;
    if (type === "box") {
      var w = paramOf(p, ["width", "w", "x"], num(size[0]));
      var d = paramOf(p, ["depth", "d", "y"], num(size[1]));
      var h = paramOf(p, ["height", "h", "z"], num(size[2]));
      if (!(w > 0 && d > 0 && h > 0)) return null;
      params = { width: w, height: h, depth: d, topWidth: w, topDepth: d, chamfer: 0 };
    } else if (type === "cylinder") {
      var r = paramOf(p, ["radius", "r"], 0);
      var rt = paramOf(p, ["radiusTop", "topRadius"], r);
      var rb = paramOf(p, ["radiusBottom", "bottomRadius"], r);
      var ch = paramOf(p, ["height", "h", "length"], 0);
      if (!(rt > 0 && rb > 0 && ch > 0)) return null;
      params = { radiusTop: rt, radiusBottom: rb, height: ch, segments: Math.round(paramOf(p, ["segments"], 36)) };
    } else if (type === "sphere") {
      var sr = paramOf(p, ["radius", "r"], paramOf(p, ["diameter"], 0) / 2);
      if (!(sr > 0)) return null;
      params = { radius: sr, segments: Math.round(paramOf(p, ["segments"], 32)) };
    } else if (type === "cone") {
      var r1 = paramOf(p, ["r1", "radiusBottom"], paramOf(p, ["radius", "r"], 0));
      var r2 = paramOf(p, ["r2", "radiusTop"],
        (p.radius != null || p.r != null) ? 0 : -1);
      var coh = paramOf(p, ["height", "h", "length"], 0);
      if (!(coh > 0 && r1 >= 0 && r2 >= 0 && (r1 > 0 || r2 > 0))) return null;
      if (r2 === 0 && r1 > 0) {
        params = { radius: r1, height: coh, segments: Math.round(paramOf(p, ["segments"], 36)) };
      } else {
        // 円錐台は上下半径の違う円柱として作る（消失させない）
        type = "cylinder";
        params = { radiusTop: r2, radiusBottom: r1, height: coh,
          segments: Math.round(paramOf(p, ["segments"], 36)) };
        losses.push("立体「" + (body.name || "") + "」は円錐台（底面半径 " + r1 +
          " / 上面半径 " + r2 + "）として読み込みました");
      }
    } else if (type === "torus") {
      var tr = paramOf(p, ["majorRadius", "radius", "R"], 0);
      var tube = paramOf(p, ["minorRadius", "tube", "r"], 0);
      if (!(tr > 0 && tube > 0)) return null;
      params = { radius: tr, tube: tube, segments: Math.round(paramOf(p, ["segments"], 36)) };
    } else {
      losses.push("立体「" + (body.name || "") + "」の基本形「" + type + "」には対応していないため、メッシュがあればそちらで読み込みます");
      return null;
    }
    var matKey = matchMaterial(body.material);
    if (body.material && !matKey) {
      losses.push("立体「" + (body.name || "") + "」の素材「" + body.material + "」はこの画面に無いため、色だけを引き継ぎます");
    }
    if (matKey && body.density && Math.abs(num(body.density) - num(MATERIALS[matKey].density)) > 0.01) {
      losses.push("立体「" + (body.name || "") + "」の密度 " + body.density + " は素材「" +
        MATERIALS[matKey].label + "」の密度 " + MATERIALS[matKey].density + " に置き換わります");
    }
    ensureGroup(bodyLayerName(body), body.color);
    var commonPos = Array.isArray(prim.position) ? prim.position.slice() : [0, 0, 0];
    // 共通positionは中心。旧形式（B-Rep由来 version 1）の円柱・円錐台だけ
    // 底面原点で書かれているため、軸方向へ h/2 寄せて中心に直す。
    if ((prim.kind === "cylinder" || prim.kind === "cone") &&
        importContext.mode === "brep" && !(Number(importContext.version) >= 2)) {
      var hh = paramOf(p, ["height", "h", "length"], 0);
      var rotDeg = Array.isArray(prim.rotation) ? prim.rotation : [0, 0, 0];
      try {
        var axisVec = new Vector3(0, 0, hh / 2).applyEuler(new Euler(
          num(rotDeg[0]) * Math.PI / 180, num(rotDeg[1]) * Math.PI / 180,
          num(rotDeg[2]) * Math.PI / 180, "XYZ"));
        commonPos = [num(commonPos[0]) + axisVec.x,
          num(commonPos[1]) + axisVec.y, num(commonPos[2]) + axisVec.z];
      } catch (_) { commonPos[2] = num(commonPos[2]) + hh / 2; }
    }
    return createCadNode({
      name: body.name || type,
      type: type,
      params: params,
      position: toNative(commonPos),
      rotation: rotationConvert(Array.isArray(prim.rotation) ? prim.rotation : [0, 0, 0], false),
      materialKey: matKey || "aluminum",
      customColor: /^#[0-9a-fA-F]{6}$/.test(body.color || "") ? body.color : null,
      group: bodyLayerName(body),
      skipHistory: true
    });
  }
  function createFromMesh(body, losses) {
    var mesh = body.mesh;
    if (!mesh || !Array.isArray(mesh.positions) || mesh.positions.length < 9 ||
        mesh.positions.length % 3 !== 0) return null;
    var positions = [];
    for (var i = 0; i + 2 < mesh.positions.length; i += 3) {
      var n = toNative([mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]]);
      positions.push(n[0], n[1], n[2]);
    }
    var count = positions.length / 3;
    var indices = Array.isArray(mesh.indices) && mesh.indices.length >= 3
      ? mesh.indices.map(function (v) { return Math.round(num(v)); })
      : null;
    if (!indices) {
      if (count % 3 !== 0) return null;
      indices = [];
      for (var j = 0; j < count; j++) indices.push(j);
    }
    if (indices.some(function (v) { return v < 0 || v >= count; })) {
      losses.push("立体「" + (body.name || "") + "」のメッシュの頂点番号が範囲外のため読み込めませんでした");
      return null;
    }
    var geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    var matKey = matchMaterial(body.material);
    if (body.material && !matKey) {
      losses.push("立体「" + (body.name || "") + "」の素材「" + body.material + "」はこの画面に無いため、色だけを引き継ぎます");
    }
    ensureGroup(bodyLayerName(body), body.color);
    var node = createCadNode({
      name: body.name || "メッシュ立体",
      type: "imported",
      geometry: geo,
      rawGeoData: (typeof extractRawGeoData === "function")
        ? extractRawGeoData(geo)
        : { position: positions, normal: null, index: indices },
      position: [0, 0, 0],
      materialKey: matKey || "aluminum",
      customColor: /^#[0-9a-fA-F]{6}$/.test(body.color || "") ? body.color : null,
      group: bodyLayerName(body),
      skipHistory: true
    });
    losses.push("立体「" + (body.name || "") + "」はメッシュ立体として読み込まれます（寸法を変える編集はできません）");
    return node;
  }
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
  function importSketches(data, losses) {
    var SK = window.__i128 && window.__i128.SK;
    if (!SK) return 0;
    var entities = [];
    var seq = SK.seq || 1;
    (Array.isArray(data.sketches) ? data.sketches : []).forEach(function (sk) {
      if (sk.plane && ((sk.plane.kind && sk.plane.kind !== "XY") || num(sk.plane.offset) !== 0)) {
        losses.push("スケッチ「" + (sk.name || "") + "」の平面（" + (sk.plane.kind || "XY") +
          "、オフセット " + num(sk.plane.offset) + "mm）はXY平面のスケッチとして読み込まれ、高さ・向きは落ちます");
      }
      (Array.isArray(sk.entities) ? sk.entities : []).forEach(function (e) {
        var pts = commonPoints(e || {});
        var radius = Math.abs(num(e && e.radius));
        var ent = null;
        if (e.type === "line" && pts.length >= 2) ent = { kind: "line", p1: pts[0], p2: pts[1] };
        else if (e.type === "rect" && pts.length >= 2) {
          var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
          ent = {
            kind: "rect",
            cx: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2,
            cy: (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2,
            w: Math.max.apply(null, xs) - Math.min.apply(null, xs),
            h: Math.max.apply(null, ys) - Math.min.apply(null, ys)
          };
        } else if (e.type === "circle" && pts.length >= 1 && radius > 0) {
          ent = { kind: "circle", cx: pts[0].x, cy: pts[0].y, r: radius };
        } else if (e.type === "arc" && pts.length >= 3) {
          ent = {
            kind: "arc", cx: pts[0].x, cy: pts[0].y,
            r: radius > 0 ? radius : Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
            a1: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x),
            a2: Math.atan2(pts[2].y - pts[0].y, pts[2].x - pts[0].x)
          };
        } else if (e.type === "slot" && pts.length >= 2 && radius > 0) {
          ent = { kind: "slot", p1: pts[0], p2: pts[1], r: radius };
        } else if ((e.type === "polygon" || e.type === "polyline") && pts.length >= 2) {
          ent = { kind: "polyline", pts: pts };
        } else {
          losses.push("スケッチ図形「" + ((e && e.type) || "?") + "」1件を取り込めませんでした");
        }
        if (ent) {
          ent.id = "sk" + (seq++);
          if (e.layer) {
            ent.layer = e.layer;
            var lay = importLayers[e.layer];
            if (lay && lay.color) ent.layerColor = lay.color;
            ensureGroup(e.layer, lay && lay.color,
              lay ? lay.visible !== false : null, lay ? !!lay.locked : null);
          }
          entities.push(ent);
        }
      });
    });
    SK.entities = entities;
    SK.constraints = [];
    if (window.__i128.fitSketch) window.__i128.fitSketch();
    SK.selId = entities.length ? entities[0].id : null;
    SK.seq = seq;
    /* 本体スケッチ（押し出し・回転体の元）へ、最初の閉じた図形を送る */
    try {
      var closed = entities.filter(function (e) {
        return ["rect", "circle", "slot", "polyline"].indexOf(e.kind) >= 0;
      });
      if (closed.length && window.__i128.skOutline) {
        sketchPoints = window.__i128.skOutline(closed[0]).map(function (p) {
          return { x: r6(p.x), y: r6(p.y) };
        });
      } else if (entities.length && window.__i128.skOutline) {
        sketchPoints = window.__i128.skOutline(entities[0]).map(function (p) {
          return { x: r6(p.x), y: r6(p.y) };
        });
      } else {
        sketchPoints = [];
      }
      if (typeof drawSketchCanvas === "function") drawSketchCanvas();
    } catch (_) {}
    return entities.length;
  }
  function restoreOwnPayload(payload, data, losses) {
    registerImportLayers({ layers: payload.layers || data.layers || [] });
    restoreSceneFromData(Array.isArray(payload.nodes) ? payload.nodes : []);
    var titleEl = $("project-title");
    if (titleEl) titleEl.textContent = payload.title || data.name || titleEl.textContent;
    var SK = window.__i128 && window.__i128.SK;
    if (SK && payload.sketch) {
      SK.entities = JSON.parse(JSON.stringify(payload.sketch.entities || []));
      SK.constraints = JSON.parse(JSON.stringify(payload.sketch.constraints || []));
      SK.selId = SK.entities.length ? SK.entities[0].id : null;
      sketchPoints = (payload.sketch.points || []).map(function (p) { return { x: p.x, y: p.y }; });
      if (typeof drawSketchCanvas === "function") drawSketchCanvas();
    } else if (Array.isArray(data.sketches) && data.sketches.length) {
      importSketches(data, losses);
    }
    try {
      if (window.__i128 && window.__i128.constructionPlanes && Array.isArray(payload.constructionPlanes)) {
        var planes = window.__i128.constructionPlanes();
        planes.splice.apply(planes, [0, planes.length].concat(
          JSON.parse(JSON.stringify(payload.constructionPlanes))));
        localStorage.setItem("oekaki128_planes", JSON.stringify(planes));
      }
      if (window.__i128 && window.__i128.suppressedIds && payload.suppressedIds) {
        var sup = window.__i128.suppressedIds();
        Object.keys(sup).forEach(function (k) { delete sup[k]; });
        Object.keys(payload.suppressedIds).forEach(function (k) { sup[k] = payload.suppressedIds[k]; });
        localStorage.setItem("oekaki128_suppressed", JSON.stringify(sup));
        if (window.__i128.refreshSuppression) window.__i128.refreshSuppression();
      }
    } catch (_) {}
  }
  function importCommon(data) {
    if (!data || data.format !== "oekaki-cad-common") {
      showReport("共通JSONを開けませんでした", "共通JSON形式（oekaki-cad-common）ではありません。", []);
      return false;
    }
    var losses = [];
    var summary = "";
    saveHistorySnapshot();
    if (data.sourceData && data.sourceData.mode === "3d" && data.sourceData.payload) {
      restoreOwnPayload(data.sourceData.payload, data, losses);
      summary = "3Dで保存された共通JSONを、元データから完全復元しました（立体 " +
        getTopLevelBodies().length + " 件）。";
    } else {
      importContext = { version: data.version,
        mode: (data.sourceData && data.sourceData.mode) || data.savedFrom || "" };
      registerImportLayers(data);
      restoreSceneFromData([]);
      var created = [];
      (Array.isArray(data.bodies) ? data.bodies : []).forEach(function (body) {
        var node = null;
        if (body && body.primitive) node = createFromPrimitive(body, losses);
        if (!node && body && body.mesh) node = createFromMesh(body, losses);
        if (!node) {
          losses.push("立体「" + ((body && body.name) || "") + "」を読み込めませんでした");
        } else created.push(node);
      });
      var sketchCount = importSketches(data, losses);
      var titleEl = $("project-title");
      if (titleEl && data.name) titleEl.textContent = data.name;
      if (typeof nxApplyGroupStates === "function") nxApplyGroupStates();
      if (typeof nxRenderLayerPanel === "function") nxRenderLayerPanel();
      if (created.length) selectNodes(created.map(function (n) { return n.id; }));
      if (created.length && typeof fitAllToView === "function") fitAllToView();
      if (!created.length && sketchCount && typeof switchLeftTab === "function") {
        switchLeftTab("sketch");
      }
      summary = (data.savedFrom === "2d" ? "2D" : data.savedFrom === "brep" ? "3D B-Rep" : "他モード") +
        "の共通JSONを開きました。立体 " + created.length + " 件・スケッチ図形 " + sketchCount +
        " 件を読み込みました（現在のシーンと置き換え。Ctrl+Zで戻せます）。" +
        (sketchCount ? "スケッチは「スケッチ拡張」と本体スケッチに入っています。" : "");
    }
    saveHistorySnapshot();
    if (typeof updateOutlinerUI === "function") updateOutlinerUI();
    if (typeof updateInspectorUI === "function") updateInspectorUI();
    if (typeof updateStats === "function") updateStats();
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
    var saveBtn = $("btn-common-json-save");
    if (saveBtn) saveBtn.addEventListener("click", saveCommon);
    var openBtn = $("btn-common-json-open");
    var input = $("common-json-input");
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

  window.__commonJson3d = {
    build: buildCommon,
    save: saveCommon,
    importData: importCommon,
    openFile: openFile,
    showReport: showReport
  };
})();

/* スケッチの流れ統一: 面を選ぶ → 描く（寸法がその場に出て編集できる）
   → 次の操作（引き上げ／穴あけ切断／面取り／フィレット／回転／ロフト）。
   各段階で「次に何をするか」を画面に出す。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function r2(n) { return Math.round(Number(n) * 100) / 100; }
  var chosen = { kind: "top", label: "上面", planeIndex: null };
  var bypass = false;
  var facePick = false;
  var marker = null;

  function planes() {
    return (window.__i128 && window.__i128.constructionPlanes)
      ? window.__i128.constructionPlanes() : [];
  }
  function ensurePlane(name, origin, normal) {
    var list = planes();
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.name === name &&
          p.origin.every(function (v, k) { return Math.abs(v - origin[k]) < 0.001; }) &&
          p.normal.every(function (v, k) { return Math.abs(v - normal[k]) < 0.001; })) return i;
    }
    list.push({ name: name, visible: true, origin: origin.slice(), normal: normal.slice() });
    try { localStorage.setItem("oekaki128_planes", JSON.stringify(list)); } catch (_) {}
    return list.length - 1;
  }
  function showMarker(origin, normal) {
    try {
      if (marker) { scene.remove(marker); marker = null; }
      var n = new Vector3(normal[0], normal[1], normal[2]).normalize();
      var ref = Math.abs(n.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
      var u = new Vector3().crossVectors(ref, n).normalize();
      var v = new Vector3().crossVectors(n, u).normalize();
      var geo = new PlaneGeometry(120, 120);
      marker = new Mesh(geo, new MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.16,
        side: DoubleSide, depthWrite: false
      }));
      marker.position.set(origin[0], origin[1], origin[2]);
      marker.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(u, v, n));
      scene.add(marker);
    } catch (_) {}
  }
  function setChosen(kind, label, planeIndex, origin, normal) {
    chosen = { kind: kind, label: label, planeIndex: planeIndex };
    var sel = $("sketch-plane");
    if (sel) sel.value = kind === "top" ? "xy" : "xz";
    if (typeof sketchPlane !== "undefined") sketchPlane = kind === "top" ? "xy" : "xz";
    if (origin && normal) showMarker(origin, normal);
    else if (marker) { scene.remove(marker); marker = null; }
  }
  function openStudio() { openDockedSketch(); }
  function guidanceBanner(text) {
    var old = $("sketch-flow-guide");
    if (old) old.remove();
    if (!text) return;
    var d = document.createElement("div");
    d.id = "sketch-flow-guide";
    d.style.cssText = "position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:100001;" +
      "background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:999px;" +
      "padding:8px 20px;font-size:14px;box-shadow:0 4px 18px rgba(0,0,0,.45)";
    d.textContent = text;
    document.body.appendChild(d);
  }
  function startFacePick() {
    facePick = true;
    guidanceBanner("スケッチ面を選択：描きたいボディの面をクリックしてください（Escで中止）");
    if (typeof showToast === "function") showToast("描きたいボディの面をクリックしてください");
  }
  /* 図形は3D画面に直接描く。スケッチ拡張（拘束・トリム等）は
     左側にドッキングするパネルで開き、画面を覆うモーダルにはしない。 */
  function openDockedSketch() {
    var b = $("btn128-sketch");
    if (b) b.click();
  }
  document.addEventListener("DOMContentLoaded", function () {
    var ob = $("btn-open-sketch");
    if (ob) ob.title = "スケッチ（右パネルのスケッチタブ。図形は3D画面に直接描けます）";
    var eb = $("btn128-sketch");
    if (eb) eb.title = "スケッチ拡張（拘束・トリム等を左パネルで開きます）";
  });

  /* ---------- スケッチ画面の寸法表示・次の操作 ---------- */
  function entityBBox(e) {
    var pts = window.__i128.skOutline(e);
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    return {
      minX: Math.min.apply(null, xs), maxX: Math.max.apply(null, xs),
      minY: Math.min.apply(null, ys), maxY: Math.max.apply(null, ys)
    };
  }
  function applyDim(e, axis, value) {
    if (!(value > 0)) return;
    var bb = entityBBox(e);
    var cur = axis === "w" ? bb.maxX - bb.minX : bb.maxY - bb.minY;
    if (!(cur > 0)) return;
    if (e.kind === "rect") { if (axis === "w") e.w = value; else e.h = value; return; }
    if (e.kind === "circle" || e.kind === "arc") { e.r = value / 2; return; }
    if (e.kind === "ellipse") { if (axis === "w") e.rx = value / 2; else e.ry = value / 2; return; }
    var cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2;
    var s = value / cur;
    function tr(p) {
      return axis === "w"
        ? { x: r2(cx + (p.x - cx) * s), y: p.y }
        : { x: p.x, y: r2(cy + (p.y - cy) * s) };
    }
    if (e.p1) { e.p1 = tr(e.p1); e.p2 = tr(e.p2); }
    if (e.pts) e.pts = e.pts.map(tr);
    if (e.kind === "slot") e.r = r2(e.r * s);
  }
  function enhanceStudio(back) {
    if (back.dataset.flow132) return;
    var cv = back.querySelector("#sk-cv");
    if (!cv) return;
    back.dataset.flow132 = "1";
    var SK = window.__i128.SK;

    /* 案内バー（面＋次にすること） */
    var guide = document.createElement("div");
    guide.className = "i128-note";
    guide.id = "sketch-flow-next";
    guide.style.cssText = "background:#16224a;border:1px solid #46579f;border-radius:10px;padding:8px 12px;margin:6px 0";
    var h3 = back.querySelector("h3");
    if (h3) h3.after(guide); else back.querySelector(".i128-box").prepend(guide);

    /* 次の操作ボタン列 */
    var nextRow = document.createElement("div");
    nextRow.className = "i128-row";
    nextRow.id = "sketch-next-ops";
    nextRow.innerHTML = "<span class='i128-note'>次の操作：</span>" +
      ["extrude:引き上げ（押し出し）", "cut:穴あけ切断", "chamfer:面取り",
       "fillet:フィレット", "revolve:回転", "loft:ロフト", "split:線を分割"].map(function (s) {
        var p = s.split(":");
        return "<button type='button' data-next='" + p[0] + "'>" + p[1] + "</button>";
      }).join("");
    guide.after(nextRow);

    /* 寸法チップ用オーバーレイ */
    var wrap = document.createElement("div");
    wrap.style.cssText = "position:relative;display:inline-block;max-width:92vw";
    cv.parentNode.insertBefore(wrap, cv);
    wrap.appendChild(cv);
    var overlay = document.createElement("div");
    overlay.id = "sketch-dim-overlay";
    overlay.style.cssText = "position:absolute;inset:0;pointer-events:none";
    wrap.appendChild(overlay);

    /* 選んだ面を押し出し平面へ反映 */
    function syncPlane() {
      var sel = back.querySelector("#sk-ex-plane");
      if (!sel) return;
      if (chosen.planeIndex == null) { sel.value = ""; return; }
      if (!sel.querySelector("option[value='" + chosen.planeIndex + "']")) {
        var p = planes()[chosen.planeIndex];
        var o = document.createElement("option");
        o.value = chosen.planeIndex;
        o.textContent = p ? p.name : "スケッチ面";
        sel.appendChild(o);
      }
      sel.value = String(chosen.planeIndex);
    }
    syncPlane();

    function redrawStudio() {
      /* 内部の再描画を、選択クリックの形で起こす（道具は戻す） */
      var tool = SK.tool;
      var e = SK.entities.find(function (x) { return x.id === SK.selId; }) ||
        SK.entities[SK.entities.length - 1];
      if (!e) return;
      var bb = entityBBox(e);
      var range = SK.range || 60;
      var rect = cv.getBoundingClientRect();
      var cx = rect.left + ((bb.minX + bb.maxX) / 2 + range) / (range * 2) * rect.width;
      var cy = rect.top + (range - (bb.minY + bb.maxY) / 2) / (range * 2) * rect.height;
      SK.tool = "select";
      cv.dispatchEvent(new MouseEvent("click", { clientX: cx, clientY: cy, bubbles: true }));
      SK.tool = tool;
      back.querySelectorAll("#sk-tools button").forEach(function (b) {
        b.classList.toggle("on", b.dataset.tool === tool);
      });
    }
    function chip(axis, label, value, leftPct, topPct) {
      var b = document.createElement("button");
      b.type = "button";
      b.dataset.dimAxis = axis;
      b.textContent = label + " " + r2(value) + " mm";
      b.title = "クリックで寸法を編集";
      b.style.cssText = "position:absolute;left:" + leftPct + "%;top:" + topPct + "%;" +
        "transform:translate(-50%,-50%);pointer-events:auto;cursor:pointer;" +
        "background:#fff;color:#123;border:1px solid #38bdf8;border-radius:6px;" +
        "padding:2px 8px;font-size:12px;font-weight:700;white-space:nowrap";
      b.addEventListener("click", function () {
        var e = SK.entities.find(function (x) { return x.id === SK.selId; }) ||
          SK.entities[SK.entities.length - 1];
        if (!e) return;
        var inp = document.createElement("input");
        inp.type = "number"; inp.step = "0.5"; inp.value = r2(value);
        inp.style.cssText = b.style.cssText + ";width:90px";
        inp.dataset.dimInput = axis;
        b.replaceWith(inp);
        inp.focus(); inp.select();
        var done = false;
        function commit() {
          if (done) return; done = true;
          applyDim(e, axis, Number(inp.value));
          redrawStudio();
          update();
        }
        inp.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter") commit();
          if (ev.key === "Escape") { done = true; update(); }
          ev.stopPropagation();
        });
        inp.addEventListener("blur", commit);
      });
      return b;
    }
    var lastGuide = "", lastChipSig = "";
    function update() {
      if (!document.body.contains(back)) return;
      var closed = SK.entities.filter(function (e) {
        return ["rect", "circle", "ellipse", "slot", "polyline"].indexOf(e.kind) >= 0;
      });
      var next;
      if (SK.pending) next = "次：2点目をクリックして図形を決めてください";
      else if (!SK.entities.length) next = "次：図形ツール（四角・円など）を選んで、キャンバスを2点クリックして描いてください";
      else if (!closed.length) next = "次：閉じた図形（四角・円・長穴など）を描くと、引き上げや穴あけ切断ができます";
      else next = "次：寸法の数字をクリックして直すか、「次の操作」から引き上げ・穴あけ切断・回転・ロフトを選んでください";
      var guideText = "スケッチ面：" + chosen.label + "　｜　" + next;
      if (closed.length && guide.style.color === "rgb(252, 165, 165)") {
        guide.style.color = ""; guide.style.borderColor = ""; lastGuide = "";
      }
      if (guideText !== lastGuide && guide.style.color !== "rgb(252, 165, 165)" && !guide.dataset.suggest) {
        guide.textContent = guideText; lastGuide = guideText;
      }
      if (SK.pending && SK.hover) {
        var pw = Math.abs(SK.hover.x - SK.pending.x), ph = Math.abs(SK.hover.y - SK.pending.y);
        var psig = "pending:" + r2(pw) + "x" + r2(ph);
        if (psig !== lastChipSig) {
          lastChipSig = psig;
          overlay.innerHTML = "";
          var range0 = SK.range || 60;
          var mx = (SK.pending.x + SK.hover.x) / 2, my = Math.max(SK.pending.y, SK.hover.y);
          overlay.appendChild(chip("w", "幅", pw,
            (mx + range0) / (range0 * 2) * 100,
            Math.max(4, (range0 - my) / (range0 * 2) * 100 - 4)));
          overlay.appendChild(chip("h", "縦", ph,
            Math.min(94, (Math.max(SK.pending.x, SK.hover.x) + range0) / (range0 * 2) * 100 + 7),
            (range0 - (SK.pending.y + SK.hover.y) / 2) / (range0 * 2) * 100));
        }
        return;
      }
      var e = SK.entities.find(function (x) { return x.id === SK.selId; }) ||
        SK.entities[SK.entities.length - 1];
      if (!e) {
        if (lastChipSig !== "none") { overlay.innerHTML = ""; lastChipSig = "none"; }
        return;
      }
      var bb = entityBBox(e);
      var sig = e.id + ":" + [bb.minX, bb.minY, bb.maxX, bb.maxY].map(r2).join(",");
      if (sig === lastChipSig) return;
      lastChipSig = sig;
      overlay.innerHTML = "";
      var range = SK.range || 60;
      function px(x) { return (x + range) / (range * 2) * 100; }
      function py(y) { return (range - y) / (range * 2) * 100; }
      overlay.appendChild(chip("w", "幅", bb.maxX - bb.minX,
        px((bb.minX + bb.maxX) / 2), Math.max(4, py(bb.maxY) - 4)));
      overlay.appendChild(chip("h", "縦", bb.maxY - bb.minY,
        Math.min(94, px(bb.maxX) + 7), py((bb.minY + bb.maxY) / 2)));
    }
    /* ドラッグでも図形を確定できる（押して引いて離す） */
    var dragStart = null, suppressClick = false;
    cv.addEventListener("mousedown", function (ev) {
      if (SK.tool === "select" || SK.pending) return;
      dragStart = { x: ev.clientX, y: ev.clientY };
      suppressClick = true;
      cv.dispatchEvent(new MouseEvent("click", { clientX: ev.clientX, clientY: ev.clientY, bubbles: true }));
    }, true);
    cv.addEventListener("mouseup", function (ev) {
      if (!dragStart) return;
      var moved = Math.hypot(ev.clientX - dragStart.x, ev.clientY - dragStart.y);
      dragStart = null;
      if (moved > 6 && SK.pending) {
        cv.dispatchEvent(new MouseEvent("click", { clientX: ev.clientX, clientY: ev.clientY, bubbles: true }));
      }
      setTimeout(function () { suppressClick = false; }, 80);
    }, true);
    cv.addEventListener("click", function (ev) {
      if (suppressClick && ev.isTrusted) {
        suppressClick = false;
        ev.stopImmediatePropagation(); ev.preventDefault();
      }
    }, true);
    /* 押し出しは選んだ方式の欄だけ出す */
    var modeSel0 = back.querySelector("#sk-ex-mode");
    function syncExtrudeFields() {
      var mode = modeSel0 ? modeSel0.value : "normal";
      var d2 = back.querySelector("#sk-ex-d2");
      var plane = back.querySelector("#sk-ex-plane");
      if (d2 && d2.parentElement) d2.parentElement.style.display =
        (mode === "twoside" || mode === "offset") ? "" : "none";
      if (plane && plane.parentElement) plane.parentElement.style.display =
        (mode === "toplane") ? "" : "none";
    }
    if (modeSel0) modeSel0.addEventListener("change", syncExtrudeFields);
    syncExtrudeFields();
    var timer = setInterval(function () {
      if (!document.body.contains(back)) { clearInterval(timer); return; }
      update();
    }, 300);
    update();

    nextRow.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-next]");
      if (!btn) return;
      var act = btn.dataset.next;
      var closed = SK.entities.filter(function (e) {
        return ["rect", "circle", "ellipse", "slot", "polyline"].indexOf(e.kind) >= 0;
      });
      function showError(msg) {
        guide.textContent = "⚠ " + msg;
        guide.style.color = "#fca5a5";
        guide.style.borderColor = "#ef4444";
        lastGuide = guide.textContent;
        if (typeof showToast === "function") showToast(msg, true);
      }
      function needClosed() {
        if (closed.length) return true;
        showError("まだ加工できません：閉じた図形がありません。四角・円・長穴などを描いてから、もう一度押してください。");
        return false;
      }
      if (act === "extrude") {
        if (!needClosed()) return;
        syncPlane();
        var modeSel = back.querySelector("#sk-ex-mode");
        if (modeSel && modeSel.value === "through") modeSel.value = "normal";
        back.querySelector("[data-act='extrude']").click();
        guide.style.color = ""; guide.style.borderColor = "";
        guide.dataset.suggest = "1";
        guide.textContent = "立体ができました。次は、面を選んで円を描くと穴あけ切断ができます。角を丸くしたいときはフィレットも選べます。";
        lastGuide = guide.textContent;
      } else if (act === "cut") {
        if (!needClosed()) return;
        var sel = (typeof selectedIds !== "undefined" ? selectedIds : [])
          .map(function (id) { return findNodeById(id); })
          .filter(function (n) { return n && !n.parentId; });
        if (!sel.length) {
          showError("穴あけ切断できません：切るボディが選択されていません。スケッチを閉じてボディを選び、もう一度開いてから実行してください。");
          return;
        }
        syncPlane();
        back.querySelector("#sk-ex-mode").value = "through";
        back.querySelector("[data-act='extrude']").click();
      } else if (act === "revolve") {
        if (!needClosed()) return;
        back.querySelector("[data-act='revolve']").click();
      } else if (act === "loft") {
        if (!needClosed()) return;
        back.querySelector("[data-act='to-main']").click();
        back.remove();
        if (typeof switchLeftTab === "function") switchLeftTab("sketch");
        guidanceBanner("ロフト：スケッチを送りました。次に「スケッチをロフト下面に／上面に」で断面を決めてください");
        setTimeout(function () { guidanceBanner(""); }, 6000);
      } else if (act === "split") {
        if (window.__splitLine3d) window.__splitLine3d.dialog();
      } else if (act === "chamfer" || act === "fillet") {
        var target = act === "chamfer" ? $("btn-chamfer") : $("btn-fillet");
        var hasBody = (typeof selectedIds !== "undefined" ? selectedIds : []).length > 0;
        if (!hasBody && closed.length) {
          syncPlane();
          back.querySelector("[data-act='extrude']").click();
        }
        setTimeout(function () {
          back.remove();
          if (target) target.click();
          guidanceBanner((act === "chamfer" ? "面取り" : "フィレット") +
            "：大きさを入れて適用してください");
          setTimeout(function () { guidanceBanner(""); }, 6000);
        }, hasBody ? 0 : 500);
      }
    });
  }
  var observer = new MutationObserver(function () {
    document.querySelectorAll(".i128-back").forEach(function (back) {
      if (back.querySelector("#sk-cv")) enhanceStudio(back);
    });
  });
  document.addEventListener("DOMContentLoaded", function () {
    observer.observe(document.body, { childList: true });
  });

  window.__sketchFlow132 = {
    chooser: openDockedSketch,
    openDocked: openDockedSketch,
    chosen: function () { return chosen; },
    facePick: function () { return false; }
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

/* 線の分割: スケッチの線・連続線・円弧・円と、曲線ボディを
   均等分割／mm間隔／始点からmm／比率で分割する。
   分割点にはマーカーが入り、各線分は個別に選択・編集できる。 */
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
  function toast2(msg, err) {
    if (typeof showToast === "function") showToast(msg, !!err);
  }
  /* --- スケッチ図形の分割 --- */
  function splitSketchEntity(SK, e, mode, value) {
    var id = function () { return "sk" + (SK.seq++); };
    if (e.kind === "line" || e.kind === "construction") {
      var L = Math.hypot(e.p2.x - e.p1.x, e.p2.y - e.p1.y);
      var fr = fractions(mode, value, L);
      if (!fr || !fr.length) return null;
      var pts = [e.p1].concat(fr.map(function (f) {
        return { x: r6(e.p1.x + (e.p2.x - e.p1.x) * f), y: r6(e.p1.y + (e.p2.y - e.p1.y) * f) };
      })).concat([e.p2]);
      var segs = [];
      for (var i = 0; i + 1 < pts.length; i++) {
        segs.push({ id: id(), kind: e.kind, p1: pts[i], p2: pts[i + 1] });
      }
      return { segments: segs, markers: pts.slice(1, -1) };
    }
    if (e.kind === "polyline") {
      var pts2 = e.pts;
      var L2 = 0;
      for (var j = 0; j + 1 < pts2.length; j++) L2 += Math.hypot(pts2[j + 1].x - pts2[j].x, pts2[j + 1].y - pts2[j].y);
      /* 閉じた折れ線として扱う既存仕様に合わせ、最後→最初も長さに含める */
      L2 += Math.hypot(pts2[0].x - pts2[pts2.length - 1].x, pts2[0].y - pts2[pts2.length - 1].y);
      var fr2 = fractions(mode, value, L2);
      if (!fr2 || !fr2.length) return null;
      var cuts = fr2.map(function (f) { return f * L2; });
      var segments = [], markers = [], current = [{ x: pts2[0].x, y: pts2[0].y }];
      var travelled = 0, ci = 0;
      for (var k = 0; k < pts2.length; k++) {
        var a = pts2[k], b = pts2[(k + 1) % pts2.length];
        var segLen = Math.hypot(b.x - a.x, b.y - a.y);
        while (ci < cuts.length && cuts[ci] <= travelled + segLen + 1e-9) {
          var t = segLen ? (cuts[ci] - travelled) / segLen : 0;
          var p = { x: r6(a.x + (b.x - a.x) * t), y: r6(a.y + (b.y - a.y) * t) };
          current.push(p);
          segments.push({ id: id(), kind: "polyline", pts: current });
          markers.push(p);
          current = [{ x: p.x, y: p.y }];
          ci++;
        }
        current.push({ x: b.x, y: b.y });
        travelled += segLen;
      }
      if (current.length >= 2) segments.push({ id: id(), kind: "polyline", pts: current });
      return { segments: segments, markers: markers };
    }
    if (e.kind === "arc" || e.kind === "circle") {
      var a1 = e.kind === "circle" ? 0 : e.a1;
      var sweep = e.kind === "circle" ? Math.PI * 2 : (e.a2 - e.a1) % (Math.PI * 2);
      if (sweep <= 0) sweep += Math.PI * 2;
      var L3 = e.r * sweep;
      var fr3 = fractions(mode, value, L3);
      if (!fr3 || !fr3.length) return null;
      var angles = [a1].concat(fr3.map(function (f) { return a1 + sweep * f; })).concat([a1 + sweep]);
      var asegs = [];
      for (var m = 0; m + 1 < angles.length; m++) {
        asegs.push({ id: id(), kind: "arc", cx: e.cx, cy: e.cy, r: e.r,
          a1: angles[m], a2: angles[m + 1] });
      }
      return {
        segments: asegs,
        markers: angles.slice(1, -1).map(function (a) {
          return { x: r6(e.cx + e.r * Math.cos(a)), y: r6(e.cy + e.r * Math.sin(a)) };
        })
      };
    }
    return null;
  }
  function splitInStudio(mode, value) {
    var SK = window.__i128 && window.__i128.SK;
    if (!SK) return null;
    var e = SK.entities.find(function (x) { return x.id === SK.selId; });
    if (!e) { toast2("分割する線・連続線・円弧・円を選択してください", true); return null; }
    var res = splitSketchEntity(SK, e, mode, value);
    if (!res) { toast2("その指定では分割できません（長さの範囲内の値を入れてください）", true); return null; }
    SK.entities = SK.entities.filter(function (x) { return x !== e; });
    res.segments.forEach(function (s) { SK.entities.push(s); });
    /* 分割点マーカー（補助線の十字。端点はスナップ対象になる） */
    res.markers.forEach(function (p) {
      SK.entities.push({ id: "sk" + (SK.seq++), kind: "construction",
        p1: { x: r6(p.x - 2), y: p.y }, p2: { x: r6(p.x + 2), y: p.y } });
      SK.entities.push({ id: "sk" + (SK.seq++), kind: "construction",
        p1: { x: p.x, y: r6(p.y - 2) }, p2: { x: p.x, y: r6(p.y + 2) } });
    });
    SK.selId = res.segments.length ? res.segments[0].id : null;
    toast2("線を分割しました（分割点 " + res.markers.length + " 個：" +
      res.markers.map(function (p) { return "(" + p.x + ", " + p.y + ")"; }).join(" ") + "）");
    return res;
  }
  /* --- 曲線ボディの分割 --- */
  function splitCurveBody(mode, value) {
    var sel = (typeof selectedIds !== "undefined" ? selectedIds : [])
      .map(function (id) { return findNodeById(id); })
      .filter(function (n) { return n && !n.parentId && n.type === "curve"; });
    if (sel.length !== 1) {
      toast2("分割する曲線ボディを1つ選択してください（スケッチの線はスケッチ画面で分割できます）", true);
      return null;
    }
    var node = sel[0];
    var P = (typeof parseSweepPath === "function") ? parseSweepPath(node.params.curvePoints) : null;
    if (!P || P.length < 2) { toast2("曲線の点列を読めませんでした", true); return null; }
    var curve = new CatmullRomCurve3(P, false, "centripetal");
    var L = curve.getLength();
    var fr = fractions(mode, value, L);
    if (!fr || !fr.length) { toast2("その指定では分割できません（長さの範囲内の値を入れてください）", true); return null; }
    var bounds = [0].concat(fr).concat([1]);
    saveHistorySnapshot();
    var created = [];
    for (var i = 0; i + 1 < bounds.length; i++) {
      var pts = [];
      for (var k = 0; k <= 8; k++) {
        var u = bounds[i] + (bounds[i + 1] - bounds[i]) * k / 8;
        pts.push(curve.getPointAt(u));
      }
      var params = JSON.parse(JSON.stringify(node.params));
      params.curvePoints = pts.map(function (v) {
        return r6(v.x) + "," + r6(v.y) + "," + r6(v.z);
      }).join(";");
      created.push(createCadNode({
        name: node.name + "_分割" + (i + 1), type: "curve", params: params,
        position: node.mesh.position.toArray(),
        rotation: [node.mesh.rotation.x * 180 / Math.PI,
          node.mesh.rotation.y * 180 / Math.PI, node.mesh.rotation.z * 180 / Math.PI],
        materialKey: node.materialKey,
        customColor: "#" + node.mesh.material.color.getHexString(),
        group: node.group || "", skipHistory: true
      }));
    }
    var markers = fr.map(function (f) {
      var p = curve.getPointAt(f);
      var world = p.clone().applyMatrix4(node.mesh.matrixWorld);
      created.push(createCadNode({
        name: "分割点", type: "sphere",
        params: { radius: 1.5, segments: 16 },
        position: [r6(world.x), r6(world.y), r6(world.z)],
        materialKey: "anodized_blue", group: node.group || "", skipHistory: true
      }));
      return { x: r6(world.x), y: r6(world.y), z: r6(world.z) };
    });
    if (typeof deleteNodeRecursive === "function") deleteNodeRecursive(node.id, true);
    saveHistorySnapshot();
    if (typeof updateOutlinerUI === "function") updateOutlinerUI();
    if (typeof updateStats === "function") updateStats();
    toast2("曲線を分割しました（分割点 " + markers.length + " 個：" +
      markers.map(function (p) { return "(" + p.x + ", " + p.y + ", " + p.z + ")"; }).join(" ") + "）");
    return { markers: markers, segments: bounds.length - 1 };
  }
  function doSplit(mode, value) {
    var studio = document.querySelector(".i128-back #sk-cv");
    return studio ? splitInStudio(mode, value) : splitCurveBody(mode, value);
  }
  function splitDialog() {
    var old = $("split-line-dialog");
    if (old) old.remove();
    var back = document.createElement("div");
    back.id = "split-line-dialog";
    back.style.cssText = "position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center";
    back.innerHTML = "<div style='background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;padding:20px 22px;max-width:min(480px,92vw);font-size:14px;line-height:1.9'>" +
      "<b>線を分割</b><div>選択したスケッチの線・連続線・円弧・円、または曲線ボディを分割します。分割点にはマーカーが入ります。</div>" +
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
  window.__splitLine3d = { dialog: splitDialog, split: doSplit };
})();

/* 起動直後の3ステップ案内・状況ごとの案内・作図面/選択/フィルタ常時表示・
   面の辺まとめてフィレット・保存と自動保存の説明 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast2(m, e) { if (typeof showToast === "function") showToast(m, !!e); }

  function startPanel(force) {
    if ($("flow-start-panel")) return;
    if (!force) {
      try { if (localStorage.getItem("oekaki-start-guide-v1") === "hide") return; } catch (e) {}
    }
    var d = document.createElement("div");
    d.id = "flow-start-panel";
    d.style.cssText = "position:fixed;left:14px;bottom:52px;z-index:9000;width:300px;" +
      "background:rgba(16,24,48,.96);color:#e8eeff;border:1px solid #46579f;border-radius:14px;" +
      "padding:16px 18px;font-size:14px;line-height:1.8;box-shadow:0 8px 28px rgba(0,0,0,.5)";
    d.innerHTML = "<b>はじめ方（3D画面に直接描けます）</b>" +
      "<div>1. 長方形（R）を選び、開始点から終了点へドラッグ</div>" +
      "<div>2. プッシュ／プル（P）で面を引っ張って離すと立体に</div>" +
      "<div>3. 回転は左ドラッグ／Alt+左ドラッグ、寸法は右下で数値入力</div>" +
      "<button type='button' id='flow-start-btn' style='display:block;width:100%;margin-top:10px;" +
      "padding:12px;border-radius:999px;border:0;background:#2563eb;color:#fff;" +
      "font-size:16px;font-weight:700;cursor:pointer'>スケッチを開始</button>" +
      "<div style='margin-top:10px;font-size:12px;color:#aebadd'>" +
      "自動保存はブラウザ内に2世代分が残り、次回起動時に復元されます。" +
      "「保存」はファイルとして書き出すもので、別の端末へ渡すときに使います。</div>" +
      "<button type='button' id='flow-start-close' style='margin-top:8px;padding:4px 14px;" +
      "border-radius:999px;border:1px solid #46579f;background:transparent;color:#cbd5e1;cursor:pointer'>閉じる</button>";
    document.body.appendChild(d);
    d.querySelector("#flow-start-btn").addEventListener("click", function () {
      d.remove();
      if (window.__basicOps) window.__basicOps.start("rect");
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
  window.__showStartGuide = function () { startPanel(true); };

  var faceFilletArmed = false;
  function faceFillet() {
    faceFilletArmed = true;
    toast2("フィレットを付ける面をクリックしてください（その面の4辺がまとめて対象になります）");
    var guide = $("sketch-flow-guide");
    if (!guide) {
      guide = document.createElement("div");
      guide.id = "sketch-flow-guide";
      guide.style.cssText = "position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:100001;" +
        "background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:999px;padding:8px 20px;font-size:14px";
      document.body.appendChild(guide);
    }
    guide.textContent = "面の辺まとめてフィレット：直方体の面をクリックしてください（Escで中止）";
  }
  var FACE_EDGES = {
    "y+": [5, 6, 10, 11], "y-": [4, 7, 8, 9],
    "z+": [2, 3, 6, 7], "z-": [0, 1, 4, 5],
    "x+": [1, 2, 9, 10], "x-": [0, 3, 8, 11]
  };
  function initFlow() {
    startPanel();
    var hint = $("status-hint");
    if (hint && !hint.dataset.flow132) {
      hint.dataset.flow132 = "1";
      hint.title = hint.textContent;
    }
    var state = document.createElement("span");
    state.id = "flow-state";
    state.style.cssText = "color:#93c5fd;white-space:nowrap;margin-right:10px";
    if (hint && hint.parentNode) hint.parentNode.insertBefore(state, hint);
    var auto = $("status-autosave");
    if (auto) auto.title = "自動保存はブラウザ内に2世代分が残ります。「保存」はファイルとして書き出します。";
    setInterval(function () {
      var mode = ["select", "translate", "rotate", "scale"].find(function (m) {
        var b = $("mode-" + m);
        return b && b.classList.contains("active");
      }) || "select";
      var selCount = (typeof selectedIds !== "undefined") ? selectedIds.length : 0;
      var chosen = window.__sketchFlow132 ? window.__sketchFlow132.chosen() : null;
      var filter = mode === "select" ? "ボディ" : "ギズモ";
      if (typeof isMeasureMode !== "undefined" && isMeasureMode) filter = "計測点";
      state.textContent = "作図面：" + (chosen ? chosen.label : "上面") +
        "｜選択：" + selCount + "件｜フィルタ：" + filter;
      if (!hint) return;
      var text;
      if (window.__sketchFlow132 && window.__sketchFlow132.facePick()) {
        text = "図形は3D画面に直接描けます（R長方形 C円 L線）";
      } else if (faceFilletArmed) {
        text = "フィレットを付ける面をクリックしてください（Escで中止）";
      } else if (typeof isMeasureMode !== "undefined" && isMeasureMode) {
        text = "計測中：2点をクリックすると距離が出ます（Escで終了）";
      } else if (mode === "translate") text = "移動中：矢印ギズモをドラッグ｜Alt+左ドラッグで視点回転";
      else if (mode === "rotate") text = "回転中：円ギズモをドラッグ（Q）｜Alt+左ドラッグで視点回転";
      else if (mode === "scale") text = "拡大縮小中：ギズモをドラッグ（S）｜Alt+左ドラッグで視点回転";
      else if (selCount > 0) {
        text = selCount + "件を選択中：M移動・Q回転・Ctrl+D複製・Delete削除｜" + (window.__basicOps && window.__basicOps.mouseHint ? window.__basicOps.mouseHint() : HINT);
      } else {
        text = window.__basicOps && window.__basicOps.mouseHint ? window.__basicOps.mouseHint() : HINT;
      }
      if (hint.textContent !== text) hint.textContent = text;
    }, 400);

    var cont = $("viewport-container");
    if (cont) {
      cont.addEventListener("pointerdown", function (e) {
        if (!faceFilletArmed || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        try {
          var rect = renderer.domElement.getBoundingClientRect();
          var nd = new Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1);
          raycaster.setFromCamera(nd, activeCamera);
          var meshes = getTopLevelBodies()
            .filter(function (n) { return n.visible && n.mesh.visible; })
            .map(function (n) { return n.mesh; });
          var hits = raycaster.intersectObjects(meshes, false);
          if (!hits.length || !hits[0].face) {
            toast2("ボディの面をクリックしてください", true);
            return;
          }
          var owner = getTopLevelBodies().find(function (n) { return n.mesh === hits[0].object; });
          faceFilletArmed = false;
          var guide = $("sketch-flow-guide");
          if (guide) guide.remove();
          if (!owner || owner.type !== "box") {
            toast2("面の辺まとめてフィレットは直方体が対象です。辺ごとの加工は「辺フィレット」を使ってください", true);
            return;
          }
          var local = hits[0].face.normal.clone();
          var ax = ["x", "y", "z"].reduce(function (best, k) {
            return Math.abs(local[k]) > Math.abs(local[best]) ? k : best;
          }, "x");
          var key = ax + (local[ax] >= 0 ? "+" : "-");
          selectNodes([owner.id]);
          var edgeBtn = $("btn128-edge");
          if (edgeBtn) edgeBtn.click();
          setTimeout(function () {
            var boxes = document.querySelectorAll(".i128-back [data-edge]");
            var wanted = FACE_EDGES[key] || [];
            boxes.forEach(function (cb) {
              cb.checked = wanted.indexOf(parseInt(cb.dataset.edge, 10)) >= 0;
            });
            toast2("面の4辺を選びました。半径を入れて「加工する」を押してください");
          }, 450);
        } catch (err) {
          faceFilletArmed = false;
          toast2("面の選択に失敗しました: " + err.message, true);
        }
      }, true);
    }
    document.addEventListener("keydown", function (e) {
      if (faceFilletArmed && e.key === "Escape") {
        faceFilletArmed = false;
        var guide = $("sketch-flow-guide");
        if (guide) guide.remove();
      }
    });
    var fb = $("btn132-face-fillet");
    if (fb) fb.addEventListener("click", faceFillet);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initFlow);
  else initFlow();
  window.__flow132 = { startPanel: startPanel, faceFillet: faceFillet };
})();

/* ビューキューブで視点を切り替えても、注視点・距離・選択・描いた図形を保つ */
(function () {
  "use strict";
  var DIRS = {
    top: [0, 1, 0.0001], bottom: [0, -1, 0.0001],
    front: [0, 0, 1], back: [0, 0, -1],
    left: [-1, 0, 0], right: [1, 0, 0]
  };
  function goFace(key) {
    var d = DIRS[key];
    if (!d || typeof activeCamera === "undefined" || typeof orbit === "undefined") return false;
    var dist = activeCamera.position.distanceTo(orbit.target) || 135;
    var dir = new Vector3(d[0], d[1], d[2]).normalize();
    activeCamera.position.copy(orbit.target).addScaledVector(dir, dist);
    orbit.update();
    var cv = document.getElementById("nx-viewcube");
    if (cv) cv.dataset.lastView = key;
    return true;
  }
  function init() {
    if (typeof window.setStandardView === "function" && !window.setStandardView.__flow132) {
      var orig = window.setStandardView;
      var wrapped = function (view) {
        if (DIRS[view] && goFace(view)) return;
        return orig(view);
      };
      wrapped.__flow132 = true;
      window.setStandardView = wrapped;
      try { setStandardView = wrapped; } catch (e) {}
    }
    if (typeof window.nxSetBottomView === "function") {
      window.nxSetBottomView = function () { goFace("bottom"); };
      try { nxSetBottomView = window.nxSetBottomView; } catch (e) {}
    }
    if (typeof window.nxViewCubeGo === "function") {
      var origGo = window.nxViewCubeGo;
      window.nxViewCubeGo = function (key) {
        if (DIRS[key]) { goFace(key); return; }
        return origGo(key);
      };
      try { nxViewCubeGo = window.nxViewCubeGo; } catch (e) {}
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__viewCube132 = { go: goFace };
})();

/* 基本操作の道具：消しゴム・オフセット・コンポーネント・推定表示など */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast2(m, e) { if (typeof showToast === "function") showToast(m, !!e); }
  var pendingTool = null;
  var eraserArmed = false;
  var inferenceOn = true;

  function openSketchTool(tool) {
    /* 通常の図形はスケッチ画面を開かず、3D画面へ直接描く */
    var direct = { line: "line", polyline: "line", rect: "rect", circle: "circle",
      polygon: "polygon", arc: "arc" };
    if (direct[tool] && window.__basicOps) { window.__basicOps.start(direct[tool]); return; }
    pendingTool = tool;
    var b = $("btn128-sketch");
    if (b) b.click();   /* 楕円・長穴・補助線・選択は左ドックパネル */
  }
  function applyPendingTool() {
    if (!pendingTool) return;
    var btn = document.querySelector("#sk-tools [data-tool='" + pendingTool + "']");
    if (btn) { btn.click(); pendingTool = null; }
  }
  function eraser() {
    eraserArmed = true;
    toast2("消しゴム：消したいボディをクリックしてください（Escで中止、Ctrl+Zで戻せます）");
  }
  function offsetSketch() {
    /* 面を選んでいるときは、その面を大きく／小さくする */
    var sub = window.__basicOps && window.__basicOps.selSub && window.__basicOps.selSub();
    if (sub && sub.kind === "face" && window.__basicOps.faceOffset) {
      var fv = window.prompt("面のオフセット量 (mm)。プラスで大きく、マイナスで小さく", "5");
      if (fv == null) return;
      window.__basicOps.faceOffset(parseFloat(fv));
      return;
    }
    var SK = window.__i128 && window.__i128.SK;
    if (!SK || !document.querySelector(".i128-back.sketch-dock #sk-cv")) {
      openSketchTool("select");
      toast2("オフセットは、先に面を選ぶ（基本操作タブ「面を選択」→面をクリック）か、スケッチ図形を選んでから使います", true);
      return;
    }
    var e = SK.entities.find(function (x) { return x.id === SK.selId; }) ||
      SK.entities[SK.entities.length - 1];
    if (!e) { toast2("オフセットする図形を先に描いてください", true); return; }
    var v = window.prompt("オフセット量 (mm)。プラスで大きく、マイナスで小さく", "5");
    if (v == null) return;
    var d = parseFloat(v);
    if (!isFinite(d) || d === 0) { toast2("数値を入れてください", true); return; }
    if (e.kind === "rect") { e.w = Math.max(1, e.w + d * 2); e.h = Math.max(1, e.h + d * 2); }
    else if (e.kind === "circle" || e.kind === "arc") e.r = Math.max(0.5, e.r + d);
    else if (e.kind === "ellipse") { e.rx = Math.max(0.5, e.rx + d); e.ry = Math.max(0.5, e.ry + d); }
    else if (e.kind === "slot") e.r = Math.max(0.5, e.r + d);
    else {
      var pts = window.__i128.skOutline(e);
      if (!pts.length) { toast2("この図形はオフセットできません", true); return; }
      var cx = pts.reduce(function (a, p) { return a + p.x; }, 0) / pts.length;
      var cy = pts.reduce(function (a, p) { return a + p.y; }, 0) / pts.length;
      var bb = pts.reduce(function (a, p) {
        return [Math.min(a[0], p.x), Math.max(a[1], p.x), Math.min(a[2], p.y), Math.max(a[3], p.y)];
      }, [1e9, -1e9, 1e9, -1e9]);
      var sx = Math.max(0.05, (bb[1] - bb[0] + d * 2) / Math.max(1, bb[1] - bb[0]));
      var sy = Math.max(0.05, (bb[3] - bb[2] + d * 2) / Math.max(1, bb[3] - bb[2]));
      function sc(p) { p.x = cx + (p.x - cx) * sx; p.y = cy + (p.y - cy) * sy; }
      if (e.p1) { sc(e.p1); sc(e.p2); }
      if (e.pts) e.pts.forEach(sc);
    }
    var cv = document.querySelector(".i128-back.sketch-dock #sk-cv");
    if (cv) cv.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    toast2("オフセットしました（" + d + "mm）");
  }

  var compSeq = 1;
  var compSig = {};
  function makeComponent() {
    var sel = (typeof selectedIds !== "undefined" ? selectedIds : [])
      .map(function (id) { return findNodeById(id); }).filter(Boolean);
    if (sel.length !== 1) { toast2("部品にしたいボディを1つ選んでください", true); return; }
    var src = sel[0];
    if (!src.componentId) src.componentId = "comp" + (compSeq++);
    saveHistorySnapshot();
    var copy = createCadNode({
      name: src.name + "（部品）", type: src.type,
      params: JSON.parse(JSON.stringify(src.params || {})),
      position: [src.mesh.position.x + 40, src.mesh.position.y, src.mesh.position.z],
      rotation: [src.mesh.rotation.x * 180 / Math.PI, src.mesh.rotation.y * 180 / Math.PI, src.mesh.rotation.z * 180 / Math.PI],
      materialKey: src.materialKey,
      customColor: "#" + src.mesh.material.color.getHexString(),
      group: src.group || "", skipHistory: true
    });
    if (copy) {
      copy.componentId = src.componentId;
      copy.mesh.scale.copy(src.mesh.scale);
      selectNodes([copy.id]);
      saveHistorySnapshot();
      toast2("部品（コンポーネント）を作りました。1つの寸法・色を変えると同じ部品全部に反映されます");
    }
  }
  function syncComponents() {
    if (typeof getTopLevelBodies !== "function") return;
    var groups = {};
    getTopLevelBodies().forEach(function (n) {
      if (n.componentId) (groups[n.componentId] = groups[n.componentId] || []).push(n);
    });
    Object.keys(groups).forEach(function (cid) {
      var list = groups[cid];
      if (list.length < 2) return;
      var sigs = list.map(function (n) {
        return JSON.stringify(n.params || {}) + "|" + n.materialKey + "|" +
          n.mesh.material.color.getHexString() + "|" + n.mesh.scale.toArray().join(",");
      });
      var changed = -1;
      sigs.forEach(function (s, i) {
        if (compSig[cid + ":" + list[i].id] && compSig[cid + ":" + list[i].id] !== s) changed = i;
      });
      if (changed >= 0) {
        var src = list[changed];
        list.forEach(function (n, i) {
          if (i === changed) return;
          n.params = JSON.parse(JSON.stringify(src.params || {}));
          n.materialKey = src.materialKey;
          n.mesh.scale.copy(src.mesh.scale);
          if (typeof rebuildNodeGeometry === "function") rebuildNodeGeometry(n);
          if (src.mesh.material.color) n.mesh.material.color.copy(src.mesh.material.color);
        });
        toast2("部品の変更を同じ部品全部に反映しました");
      }
      list.forEach(function (n, i) {
        compSig[cid + ":" + n.id] = JSON.stringify(n.params || {}) + "|" + n.materialKey + "|" +
          n.mesh.material.color.getHexString() + "|" + n.mesh.scale.toArray().join(",");
      });
    });
  }
  function toggleSelected(prop, label) {
    var sel = (typeof selectedIds !== "undefined" ? selectedIds : [])
      .map(function (id) { return findNodeById(id); }).filter(Boolean);
    if (!sel.length) { toast2("先にボディを選んでください", true); return; }
    saveHistorySnapshot();
    sel.forEach(function (n) {
      n[prop] = !n[prop];
      if (prop === "visible") n.mesh.visible = n.visible;
    });
    if (typeof updateOutlinerUI === "function") updateOutlinerUI();
    saveHistorySnapshot();
    toast2(label + "を切り替えました");
  }
  function init() {
    var bind = function (id, fn) { var b = $(id); if (b) b.addEventListener("click", fn); };
    bind("btn132-eraser", eraser);
    bind("btn132-offset", offsetSketch);
    bind("btn132-component", makeComponent);
    bind("btn132-hide", function () { toggleSelected("visible", "表示／非表示"); });
    bind("btn132-lock", function () { toggleSelected("locked", "ロック"); });
    bind("btn132-inference", function () {
      inferenceOn = !inferenceOn;
      toast2(inferenceOn ? "推定（スナップの色付き表示）を出します" : "推定表示を消しました");
    });
    bind("btn132-orbit", function () {
      if (typeof setTransformMode === "function") setTransformMode("select");
      toast2("オービット：左ドラッグ／Alt+左ドラッグで視点が回ります");
    });
    bind("btn132-pan", function () { toast2("パン：Shift+左ドラッグ／右ドラッグで画面が動きます"); });
    bind("btn132-zoom", function () { toast2("ズーム：ホイール回転／+・-キーで拡大縮小、全体表示はFキーです"); });
    new MutationObserver(function () { applyPendingTool(); })
      .observe(document.body, { childList: true, subtree: false });
    var cont = $("viewport-container");
    if (cont) cont.addEventListener("pointerdown", function (e) {
      if (!eraserArmed || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      var picked = typeof nxPickNodeAt === "function" ? nxPickNodeAt(e.clientX, e.clientY) : null;
      var id = picked && typeof picked === "object" ? picked.id : picked;
      if (id) {
        saveHistorySnapshot();
        deleteNodeRecursive(id, true);
        if (typeof updateOutlinerUI === "function") updateOutlinerUI();
        saveHistorySnapshot();
        toast2("消しました（Ctrl+Zで戻せます）");
      } else toast2("ボディをクリックしてください（Escで中止）", true);
    }, true);
    document.addEventListener("keydown", function (e) {
      if (eraserArmed && e.key === "Escape") { eraserArmed = false; toast2("消しゴムをやめました"); }
    });
    setInterval(syncComponents, 900);
    /* 推定バッジ：スケッチ画面で吸着の種類を色付きで出す */
    setInterval(function () {
      var cv = document.querySelector(".i128-back.sketch-dock #sk-cv");
      var badge = $("sketch-inference-badge");
      if (!cv || !inferenceOn) { if (badge) badge.remove(); return; }
      var SK = window.__i128 && window.__i128.SK;
      if (!SK || !SK.hover) { if (badge) badge.style.display = "none"; return; }
      if (!badge) {
        badge = document.createElement("div");
        badge.id = "sketch-inference-badge";
        badge.style.cssText = "position:absolute;left:10px;top:10px;z-index:5;padding:3px 12px;" +
          "border-radius:999px;font-size:13px;font-weight:700;color:#0b1020;pointer-events:none";
        cv.parentElement.style.position = "relative";
        cv.parentElement.appendChild(badge);
      }
      var kind = SK.snapKind || "グリッド";
      var label = kind;
      if (/角度 0|角度 180/.test(kind)) label = "水平（平行）";
      else if (/角度 90/.test(kind)) label = "垂直";
      else if (/角度/.test(kind)) label = "軸方向 " + kind;
      var colors = { "端点": "#4ade80", "中点": "#38bdf8", "中心": "#f472b6",
        "交点": "#facc15", "辺上": "#a78bfa", "グリッド": "#cbd5e1" };
      badge.textContent = "推定：" + label;
      badge.style.background = colors[kind] || "#fdba74";
      badge.style.display = "";
    }, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__beginner132 = { openSketchTool: openSketchTool, eraser: eraser,
    offset: offsetSketch, component: makeComponent };
})();

/* 基本の流れ：図形アイコン→開始点→終了点→プルアップ→引っ張って離して確定 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast2(m, e) { if (typeof showToast === "function") showToast(m, !!e); }
  var st = null; /* {kind, phase:'start'|'end'|'pull-ready'|'pulling', a, b, height, preview, ui} */

  function guide(text) {
    var g = $("basic-flow-guide");
    if (!g) {
      g = document.createElement("div");
      g.id = "basic-flow-guide";
      g.style.cssText = "position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:100070;" +
        "background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:999px;" +
        "padding:9px 22px;font-size:15px;font-weight:700;box-shadow:0 6px 22px rgba(0,0,0,.45)";
      document.body.appendChild(g);
    }
    g.textContent = text;
    g.style.display = text ? "" : "none";
  }
  function cleanup() {
    if (st && st.preview && typeof scene !== "undefined") scene.remove(st.preview);
    var ui = $("basic-flow-ui");
    if (ui) ui.remove();
    guide("");
    st = null;
  }
  function shapeOf(kind, a, b) {
    var s = new Shape();
    if (kind === "rect") {
      var x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
      var y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
      s.moveTo(x1, y1); s.lineTo(x2, y1); s.lineTo(x2, y2); s.lineTo(x1, y2); s.closePath();
      return { shape: s, w: x2 - x1, h: y2 - y1 };
    }
    var r = Math.hypot(b.x - a.x, b.y - a.y);
    if (kind === "sector") {
      var a0 = Math.atan2(b.y - a.y, b.x - a.x);
      s.moveTo(a.x, a.y);
      s.absarc(a.x, a.y, r, a0, a0 + Math.PI / 2, false);
      s.lineTo(a.x, a.y);
      return { shape: s, w: r * 2, h: r * 2, r: r };
    }
    if (kind === "circle") {
      s.absarc(a.x, a.y, r, 0, Math.PI * 2, false);
      return { shape: s, w: r * 2, h: r * 2, r: r };
    }
    var n = (st && st.sides) || 6;
    for (var i = 0; i < n; i++) {
      var ang = Math.PI / 2 + i * Math.PI * 2 / n;
      var px = a.x + Math.cos(ang) * r, py = a.y + Math.sin(ang) * r;
      if (i === 0) s.moveTo(px, py); else s.lineTo(px, py);
    }
    s.closePath();
    return { shape: s, w: r * 2, h: r * 2, r: r };
  }
  function buildPreview(height) {
    if (!st || !st.a || !st.b) return;
    if (st.preview) scene.remove(st.preview);
    var info = shapeOf(st.kind, st.a, st.b);
    st.info = info;
    var geo;
    if (Math.abs(height) < 0.01) {
      geo = new ShapeGeometry(info.shape);
    } else {
      geo = new ExtrudeGeometry(info.shape, { depth: Math.abs(height), bevelEnabled: false, curveSegments: 48 });
    }
    geo.rotateX(-Math.PI / 2);
    if (height < 0) geo.translate(0, height, 0);
    var mat = new MeshStandardMaterial({
      color: 0x3b82f6, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false
    });
    st.preview = new Mesh(geo, mat);
    st.preview.name = "basic-flow-preview";
    scene.add(st.preview);
    var dim = $("basic-flow-dim");
    if (dim) dim.textContent = "幅 " + info.w + " × 縦 " + info.h + " × 高さ " + height + " mm";
    var inp = $("basic-flow-height");
    if (inp && document.activeElement !== inp) inp.value = height;
    var setVal = function (id, v) {
      var el = $(id);
      if (el && document.activeElement !== el) el.value = Math.round(v * 100) / 100;
    };
    setVal("basic-flow-w", info.w);
    setVal("basic-flow-d", info.h);
    if (info.r != null) { setVal("basic-flow-r", info.r); setVal("basic-flow-dia", info.r * 2); }
  }
  function showPullUI() {
    var oldUi = $("basic-flow-ui");
    if (oldUi) oldUi.remove();
    var ui = document.createElement("div");
    ui.id = "basic-flow-ui";
    ui.style.cssText = "position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:100070;" +
      "display:flex;gap:10px;align-items:center;background:rgba(16,24,48,.96);color:#e8eeff;" +
      "border:1px solid #46579f;border-radius:999px;padding:10px 16px;font-size:14px;" +
      "box-shadow:0 8px 28px rgba(0,0,0,.5)";
    var extra = "";
    if (st.kind === "rect") {
      extra = "<label>幅 <input id='basic-flow-w' type='number' step='1' style='width:56px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>" +
        "<label>奥行き <input id='basic-flow-d' type='number' step='1' style='width:56px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>";
    } else if (st.kind === "circle") {
      extra = "<label>半径 <input id='basic-flow-r' type='number' step='1' style='width:56px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>" +
        "<label>直径 <input id='basic-flow-dia' type='number' step='1' style='width:56px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>";
    } else if (st.kind === "sector") {
      extra = "<label>半径 <input id='basic-flow-r' type='number' step='1' style='width:56px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>";
    } else if (st.kind === "polygon") {
      extra = "<label>角数 <input id='basic-flow-sides' type='number' min='3' max='24' step='1' value='" + st.sides + "' style='width:52px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>" +
        "<label>半径 <input id='basic-flow-r' type='number' step='1' style='width:56px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>";
    }
    ui.innerHTML = "<span id='basic-flow-dim'></span>" + extra +
      "<button type='button' id='basic-flow-pull' style='padding:10px 22px;border-radius:999px;border:0;" +
      "background:#2563eb;color:#fff;font-size:15px;font-weight:700;cursor:pointer'>⬆ プルアップ</button>" +
      "<label>高さ <input id='basic-flow-height' type='number' value='20' step='1' " +
      "style='width:64px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'> mm</label>" +
      "<button type='button' id='basic-flow-ok' style='padding:8px 16px;border-radius:999px;border:0;" +
      "background:#16a34a;color:#fff;font-weight:700;cursor:pointer'>確定</button>" +
      "<button type='button' id='basic-flow-cancel' style='padding:8px 14px;border-radius:999px;" +
      "border:1px solid #46579f;background:transparent;color:#cbd5e1;cursor:pointer'>やめる</button>";
    document.body.appendChild(ui);
    ui.querySelector("#basic-flow-pull").addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (!st) return;
      st.phase = "pulling";
      st.pullStartY = e.clientY;
      st.pullStartH = st.height;
      guide("引っ張りたい方向へドラッグして、指を離すと確定します");
    });
    ui.querySelector("#basic-flow-height").addEventListener("input", function (e) {
      if (!st) return;
      var v = e.target.value;
      var grad = String(v).match(/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/);
      if (grad && st.info) {
        st.height = Math.round(st.info.w * parseFloat(grad[1]) / parseFloat(grad[2]));
      } else {
        st.height = parseFloat(v) || 0;
      }
      buildPreview(st.height);
    });
    ui.querySelector("#basic-flow-height").addEventListener("keydown", function (e) {
      if (e.key === "Enter") confirm();
    });
    var onNum = function (id, fn) {
      var el = ui.querySelector("#" + id);
      if (el) el.addEventListener("input", function () {
        var v = parseFloat(el.value);
        if (isFinite(v) && v > 0) { fn(v); buildPreview(st.height); }
      });
    };
    var wEl = ui.querySelector("#basic-flow-w");
    if (wEl) wEl.addEventListener("change", function () {
      var pair = String(wEl.value).match(/^(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)$/);
      if (pair && st) {
        st.b.x = st.a.x + (st.b.x >= st.a.x ? 1 : -1) * parseFloat(pair[1]);
        st.b.y = st.a.y + (st.b.y >= st.a.y ? 1 : -1) * parseFloat(pair[2]);
        buildPreview(st.height);
      }
    });
    onNum("basic-flow-w", function (v) {
      st.b.x = st.a.x + (st.b.x >= st.a.x ? v : -v);
    });
    onNum("basic-flow-d", function (v) {
      st.b.y = st.a.y + (st.b.y >= st.a.y ? v : -v);
    });
    onNum("basic-flow-r", function (v) {
      var dx = st.b.x - st.a.x, dy = st.b.y - st.a.y;
      var L = Math.hypot(dx, dy) || 1;
      st.b = { x: st.a.x + dx / L * v, y: st.a.y + dy / L * v };
    });
    onNum("basic-flow-dia", function (v) {
      var dx = st.b.x - st.a.x, dy = st.b.y - st.a.y;
      var L = Math.hypot(dx, dy) || 1;
      st.b = { x: st.a.x + dx / L * v / 2, y: st.a.y + dy / L * v / 2 };
    });
    onNum("basic-flow-sides", function (v) {
      st.sides = Math.max(3, Math.min(24, Math.round(v)));
    });
    ui.querySelector("#basic-flow-ok").addEventListener("click", confirm);
    ui.querySelector("#basic-flow-cancel").addEventListener("click", cleanup);
  }
  function confirm() {
    if (!st || !st.a || !st.b) return;
    var height = st.height;
    if (Math.abs(height) < 0.5) { toast2("高さが0です。プルアップで引っ張ってください", true); return; }
    var info = shapeOf(st.kind, st.a, st.b);
    var geo = new ExtrudeGeometry(info.shape, { depth: Math.abs(height), bevelEnabled: false, curveSegments: 48 });
    geo.rotateX(-Math.PI / 2);
    if (height < 0) geo.translate(0, height, 0);
    geo.computeVertexNormals();
    saveHistorySnapshot();
    var names = { rect: "長方形の箱", circle: "円柱", polygon: "多角柱", sector: "扇形の立体" };
    var node = createCadNode({
      name: names[st.kind] || "立体", type: "imported", geometry: geo,
      rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null,
      position: [0, 0, 0], skipHistory: true
    });
    var kind = st.kind;
    cleanup();
    if (node) {
      selectNodes([node.id]);
      saveHistorySnapshot();
      if (typeof updateOutlinerUI === "function") updateOutlinerUI();
      guide("できました。次は面を選んで円を描くと穴あけ、角はフィレットができます");
      setTimeout(function () { guide(""); }, 6000);
      toast2(names[kind] + "を作りました（高さ " + Math.round(height) + "mm）");
    }
  }
  function snapFlow(v) {
    var chk = $("chk-grid-snap"), sel = $("sel-snap-step");
    if (chk && !chk.checked) return Math.round(v * 100) / 100;
    var step = sel ? parseFloat(sel.value) : 1;
    if (!(step > 0)) return Math.round(v * 100) / 100;
    return Math.round(Math.round(v / step) * step * 10000) / 10000;
  }
  function groundPoint(e) {
    var rect = renderer.domElement.getBoundingClientRect();
    var nd = new Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(nd, activeCamera);
    var plane = new Plane(new Vector3(0, 1, 0), 0);
    var hit = new Vector3();
    if (!raycaster.ray.intersectPlane(plane, hit)) return null;
    return { x: snapFlow(hit.x), y: snapFlow(-hit.z) };
  }
  function start(kind) {
    if (window.__basicOps && window.__basicOps.tool() !== "select") window.__basicOps.start("select");
    cleanup();
    st = { kind: kind, phase: "start", a: null, b: null, height: 20, preview: null, sides: 6 };
    var names = { rect: "長方形", circle: "円", polygon: "多角形", sector: "扇形" };
    guide(names[kind] + (kind === "polygon" ? "（" + st.sides + "角形）" : "") +
      "：開始点をクリックしてください（Escで中止）");
    if (kind === "polygon") {
      var bar = document.createElement("div");
      bar.id = "basic-flow-ui";
      bar.style.cssText = "position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:100070;" +
        "display:flex;gap:8px;align-items:center;background:rgba(16,24,48,.96);color:#e8eeff;" +
        "border:1px solid #46579f;border-radius:999px;padding:8px 16px;font-size:14px";
      bar.innerHTML = "<label>角数 <input id='basic-flow-sides-pre' type='number' min='3' max='24' step='1' value='6' " +
        "style='width:52px;padding:6px;border-radius:8px;border:1px solid #46579f;background:#0b1020;color:#fff'></label>" +
        "<span>変えたい時だけ数字を入れてください</span>";
      document.body.appendChild(bar);
      bar.querySelector("#basic-flow-sides-pre").addEventListener("input", function (e) {
        var v = parseInt(e.target.value, 10);
        if (v >= 3 && v <= 24 && st) {
          st.sides = v;
          guide("多角形（" + v + "角形）：開始点をクリックしてください（Escで中止）");
          if (st.a && st.b) buildPreview(st.phase === "pull-ready" ? st.height : 0);
        }
      });
    }
    var panel = $("flow-start-panel");
    if (panel) panel.remove();
  }
  function init() {
    var cont = $("viewport-container");
    if (!cont) return;
    cont.addEventListener("pointerdown", function (e) {
      if (!st || e.button !== 0) return;
      var mc2 = window.__basicOps && window.__basicOps.mouseCfg ? window.__basicOps.mouseCfg() : null;
      var act2 = !mc2 ? "draw" : (e.ctrlKey || e.metaKey) ? mc2.ctrlLeft
        : e.altKey ? mc2.altLeft : e.shiftKey ? mc2.shiftLeft : mc2.left;
      if (act2 !== "draw") return;   /* 回転・パン等は視点操作側に任せる */
      if (st.phase !== "start" && st.phase !== "end") return;
      e.preventDefault(); e.stopPropagation();
      var p = groundPoint(e);
      if (!p) return;
      if (st.phase === "start") {
        st.a = p; st.b = p; st.phase = "end";
        buildPreview(0);
        guide("終了点をクリックしてください（ドラッグでも決められます）");
      } else {
        st.b = p; st.phase = "pull-ready";
        buildPreview(st.height);
        showPullUI();
        buildPreview(st.height);
        guide("「プルアップ」を押して、引っ張りたい方向へドラッグしてください");
      }
    }, true);
    cont.addEventListener("pointermove", function (e) {
      if (!st || (e.buttons & 6)) return;
      if (st.phase === "end") {
        var p = groundPoint(e);
        if (p) { st.b = p; buildPreview(0); }
      }
    }, true);
    document.addEventListener("pointermove", function (e) {
      if (!st || st.phase !== "pulling") return;
      st.height = snapFlow(st.pullStartH + (st.pullStartY - e.clientY) * 0.5);
      buildPreview(st.height);
    });
    document.addEventListener("pointerup", function () {
      if (!st || st.phase !== "pulling") return;
      st.phase = "pull-ready";
      confirm();
    });
    document.addEventListener("keydown", function (e) {
      if (st && e.key === "Escape") cleanup();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__basicFlow = { start: start, state: function () { return st; }, confirm: confirm };
})();

/* 追加道具：投げなわ・ペイント・分度器・コメント・検索・地形・視野・ウォーク等 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast2(m, e) { if (typeof showToast === "function") showToast(m, !!e); }
  var mode = null; /* lasso|paint|protractor|walk */
  var lassoPts = [];
  var protPts = [];
  var paintColor = "#f59e0b";
  var viewHistory = [], viewFuture = [];

  function pickBody(e) {
    var n = typeof nxPickNodeAt === "function" ? nxPickNodeAt(e.clientX, e.clientY) : null;
    return n && typeof n === "object" ? n : (n ? findNodeById(n) : null);
  }
  function ground(e) {
    var rect = renderer.domElement.getBoundingClientRect();
    var nd = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(nd, activeCamera);
    var hit = new Vector3();
    return raycaster.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), hit) ? hit : null;
  }
  function pointInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function terrain() {
    saveHistorySnapshot();
    var size = 200, seg = 24, positions = [], indices = [];
    for (var j = 0; j <= seg; j++) for (var i = 0; i <= seg; i++) {
      var x = -size / 2 + size * i / seg, z = -size / 2 + size * j / seg;
      var y = Math.sin(i * 0.55) * Math.cos(j * 0.45) * 9 + Math.sin((i + j) * 0.3) * 4;
      positions.push(x, y, z);
    }
    for (var j2 = 0; j2 < seg; j2++) for (var i2 = 0; i2 < seg; i2++) {
      var a = j2 * (seg + 1) + i2, b = a + 1, c = a + seg + 1, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
    var geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    var node = createCadNode({
      name: "地形", type: "imported", geometry: geo,
      rawGeoData: typeof extractRawGeoData === "function" ? extractRawGeoData(geo) : null,
      position: [0, 0, 0], customColor: "#84cc16", skipHistory: true
    });
    if (node) { node.isTerrain = true; selectNodes([node.id]); }
    saveHistorySnapshot();
    toast2("地形を作りました。「地形をなめらかに」「地形に平らな場所」で整えられます");
  }
  function terrainEdit(kind) {
    var sel = (typeof selectedIds !== "undefined" ? selectedIds : [])
      .map(function (id) { return findNodeById(id); }).filter(Boolean);
    var node = sel.find(function (n) { return n.isTerrain; }) || sel[0];
    if (!node || !node.mesh.geometry.attributes.position) {
      toast2("先に地形を作って選んでください", true); return;
    }
    saveHistorySnapshot();
    var pos = node.mesh.geometry.attributes.position;
    if (kind === "smooth") {
      var ys = [];
      for (var i = 0; i < pos.count; i++) ys.push(pos.getY(i) * 0.55);
      ys.forEach(function (y, i) { pos.setY(i, y); });
    } else if (kind === "stamp") {
      for (var k = 0; k < pos.count; k++) {
        if (Math.hypot(pos.getX(k), pos.getZ(k)) < 35) pos.setY(k, 2);
      }
    } else if (kind === "detail") {
      for (var m = 0; m < pos.count; m++) {
        pos.setY(m, pos.getY(m) + Math.sin(pos.getX(m) * 0.4) * Math.cos(pos.getZ(m) * 0.4) * 1.5);
      }
    }
    pos.needsUpdate = true;
    node.mesh.geometry.computeVertexNormals();
    saveHistorySnapshot();
    toast2(kind === "smooth" ? "地形をなめらかにしました" :
      kind === "stamp" ? "中央に平らな場所を作りました" : "地形に細かな起伏を足しました");
  }
  function searchBody() {
    var q = window.prompt("探すボディの名前（部分一致）", "");
    if (!q) return;
    var hit = getTopLevelBodies().find(function (n) { return n.name.indexOf(q) >= 0; });
    if (hit) { selectNodes([hit.id]); toast2("「" + hit.name + "」を選びました"); }
    else toast2("見つかりませんでした", true);
  }
  function comment() {
    var sel = (typeof selectedIds !== "undefined" ? selectedIds : [])
      .map(function (id) { return findNodeById(id); }).filter(Boolean);
    if (!sel.length) { toast2("コメントを付けるボディを選んでください", true); return; }
    var v = window.prompt("コメント", sel[0].comment || "");
    if (v == null) return;
    sel[0].comment = v;
    toast2("「" + sel[0].name + "」にコメントを付けました：" + v);
  }
  function arrayCopy() {
    var sel = (typeof selectedIds !== "undefined" ? selectedIds : [])
      .map(function (id) { return findNodeById(id); }).filter(Boolean);
    if (sel.length !== 1) { toast2("並べるボディを1つ選んでください", true); return; }
    var v = window.prompt("コピー配列：個数（例 5x で等間隔に5個、/5 で間を5等分）", "5x");
    if (!v) return;
    var src = sel[0];
    var divide = v.trim().charAt(0) === "/";
    var count = Math.max(2, Math.min(50, parseInt(v.replace(/[^0-9]/g, ""), 10) || 2));
    saveHistorySnapshot();
    for (var i = 1; i < count; i++) {
      var step = divide ? 80 / count : 40;
      createCadNode({
        name: src.name + " " + (i + 1), type: src.type,
        params: JSON.parse(JSON.stringify(src.params || {})),
        position: [src.mesh.position.x + step * i, src.mesh.position.y, src.mesh.position.z],
        materialKey: src.materialKey,
        customColor: "#" + src.mesh.material.color.getHexString(),
        group: src.group || "", skipHistory: true
      });
    }
    saveHistorySnapshot();
    if (typeof updateOutlinerUI === "function") updateOutlinerUI();
    toast2(count + "個に並べました");
  }
  function setMode(m, msg) {
    mode = m;
    lassoPts = []; protPts = [];
    toast2(msg);
  }
  function init() {
    var bind = function (id, fn) { var b = $(id); if (b) b.addEventListener("click", fn); };
    bind("btn132-lasso", function () { setMode("lasso", "投げなわ選択：囲みたい範囲をドラッグしてください"); });
    bind("btn132-paint", function () {
      var v = window.prompt("塗る色（例 #ff8800）", paintColor);
      if (v) paintColor = v;
      setMode("paint", "ペイント：塗りたいボディをクリックしてください");
    });
    bind("btn132-protractor", function () { setMode("protractor", "分度器：頂点→1つ目の点→2つ目の点の順にクリック"); });
    bind("btn132-comment", comment);
    bind("btn132-search", searchBody);
    bind("btn132-terrain", terrain);
    bind("btn132-terrain-smooth", function () { terrainEdit("smooth"); });
    bind("btn132-terrain-stamp", function () { terrainEdit("stamp"); });
    bind("btn132-terrain-detail", function () { terrainEdit("detail"); });
    bind("btn132-array", arrayCopy);
    bind("btn132-fov", function () {
      var v = window.prompt("視野角 FOV（20〜90）", String(Math.round(perspCamera.fov)));
      var f = parseFloat(v);
      if (f >= 20 && f <= 90) {
        perspCamera.fov = f;
        perspCamera.updateProjectionMatrix();
        toast2("視野角を" + f + "°にしました");
      }
    });
    bind("btn132-walk", function () {
      setMode(mode === "walk" ? null : "walk",
        mode === "walk" ? "ウォークをやめました" : "ウォーク：矢印キー／WASDで歩けます（もう一度押すと終了）");
    });
    bind("btn132-mono", function () {
      getTopLevelBodies().forEach(function (n) {
        if (n.mesh.material.color) n.mesh.material.color.set("#9ca3af");
      });
      toast2("モノクロ表示にしました（色はマテリアルで戻せます）");
    });
    function viewSnap() {
      return { pos: activeCamera.position.clone(), tgt: orbit.target.clone() };
    }
    function sameView(a, b) {
      return a && b && a.pos.distanceTo(b.pos) < 1 && a.tgt.distanceTo(b.tgt) < 1;
    }
    bind("btn132-view-back", function () {
      var cur = viewSnap();
      while (viewHistory.length && sameView(viewHistory[viewHistory.length - 1], cur)) {
        viewHistory.pop();
      }
      if (!viewHistory.length) { toast2("戻る視点がありません", true); return; }
      viewFuture.push(cur);
      var v = viewHistory.pop();
      activeCamera.position.copy(v.pos); orbit.target.copy(v.tgt); orbit.update();
      toast2("視点を戻しました");
    });
    bind("btn132-view-fwd", function () {
      var cur = viewSnap();
      while (viewFuture.length && sameView(viewFuture[viewFuture.length - 1], cur)) {
        viewFuture.pop();
      }
      if (!viewFuture.length) { toast2("進む視点がありません", true); return; }
      viewHistory.push(cur);
      var v = viewFuture.pop();
      activeCamera.position.copy(v.pos); orbit.target.copy(v.tgt); orbit.update();
      toast2("視点を進めました");
    });
    setInterval(function () {
      if (typeof activeCamera === "undefined") return;
      var cur = viewSnap();
      var last = viewHistory[viewHistory.length - 1];
      if (!last || last.pos.distanceTo(cur.pos) > 5 || last.tgt.distanceTo(cur.tgt) > 5) {
        viewHistory.push(cur);
        if (viewHistory.length > 30) viewHistory.shift();
      }
    }, 1000);

    var cont = $("viewport-container");
    if (cont) {
      cont.addEventListener("pointerdown", function (e) {
        if (!mode || e.button !== 0) return;
        if (mode === "lasso") {
          e.preventDefault(); e.stopPropagation();
          lassoPts = [[e.clientX, e.clientY]];
        } else if (mode === "paint") {
          e.preventDefault(); e.stopPropagation();
          var n = pickBody(e);
          if (n) {
            saveHistorySnapshot();
            if (n.mesh.material.color) n.mesh.material.color.set(paintColor);
            n.customColor = paintColor;
            saveHistorySnapshot();
            toast2("「" + n.name + "」を塗りました");
          }
        } else if (mode === "protractor") {
          e.preventDefault(); e.stopPropagation();
          var g = ground(e);
          if (!g) return;
          protPts.push(g);
          if (protPts.length === 3) {
            var v1 = protPts[1].clone().sub(protPts[0]);
            var v2 = protPts[2].clone().sub(protPts[0]);
            var ang = v1.angleTo(v2) * 180 / Math.PI;
            toast2("角度は " + ang.toFixed(1) + "° です");
            protPts = [];
          } else toast2("分度器：" + (protPts.length + 1) + "点目をクリック");
        }
      }, true);
      cont.addEventListener("pointermove", function (e) {
        if (mode === "lasso" && lassoPts.length) lassoPts.push([e.clientX, e.clientY]);
      }, true);
      cont.addEventListener("pointerup", function (e) {
        if (mode !== "lasso" || lassoPts.length < 3) return;
        var rect = renderer.domElement.getBoundingClientRect();
        var ids = getTopLevelBodies().filter(function (n) {
          var v = n.mesh.position.clone().project(activeCamera);
          var x = rect.left + (v.x + 1) / 2 * rect.width;
          var y = rect.top + (1 - v.y) / 2 * rect.height;
          return pointInPoly(x, y, lassoPts);
        }).map(function (n) { return n.id; });
        selectNodes(ids);
        toast2(ids.length + "件を投げなわで選びました");
        lassoPts = [];
      }, true);
      cont.addEventListener("dblclick", function (e) {
        var g = ground(e);
        if (g) {
          var delta = g.clone().sub(orbit.target);
          activeCamera.position.add(delta);
          orbit.target.copy(g);
          orbit.update();
          toast2("ここを視点の中心にしました");
        }
      });
    }
    document.addEventListener("keydown", function (e) {
      var t = document.activeElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.key === "Escape") { mode = null; return; }
      if (mode === "walk") {
        var step = 8;
        var fwd = orbit.target.clone().sub(activeCamera.position); fwd.y = 0; fwd.normalize();
        var right = new Vector3(-fwd.z, 0, fwd.x);
        var move = null;
        if (e.key === "ArrowUp" || e.key === "w") move = fwd.multiplyScalar(step);
        else if (e.key === "ArrowDown" || e.key === "s") move = fwd.multiplyScalar(-step);
        else if (e.key === "ArrowRight" || e.key === "d") move = right.multiplyScalar(step);
        else if (e.key === "ArrowLeft" || e.key === "a") move = right.multiplyScalar(-step);
        if (move) {
          e.preventDefault();
          activeCamera.position.add(move);
          orbit.target.add(move);
          orbit.update();
          return;
        }
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key.toLowerCase();
      if (e.key === " ") { e.preventDefault(); setTransformMode("select"); }
      else if (k === "b") { var b = $("btn132-paint"); if (b) b.click(); }
      else if (k === "e") { var er = $("btn132-eraser"); if (er) er.click(); }
      else if (k === "l" && window.__basicOps) window.__basicOps.start("line");
      else if (k === "c" && window.__basicOps) window.__basicOps.start("circle");
      else if (k === "a" && window.__basicOps) window.__basicOps.start("arc");
      else if (k === "p" && window.__basicOps) window.__basicOps.start("pushpull");
      else if (k === "t") { var m = $("btn-measure"); if (m) m.click(); }
      else if (k === "o") { var o = $("btn132-orbit"); if (o) o.click(); }
      else if (k === "h") { var h = $("btn132-pan"); if (h) h.click(); }
      else if (k === "z" && e.shiftKey) { /* Shift+Z はやり直し側に任せる */ }
      else if (k === "s" && e.shiftKey) searchBody();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__extra132 = { terrain: terrain, search: searchBody, mode: function () { return mode; } };
})();
