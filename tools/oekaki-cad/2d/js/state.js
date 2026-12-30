window.CADState = {
  entities: [],
  blocks: {},
  layers: [
    { id: '0', name: '0 (外形線)', color: '#ffffff', visible: true, locked: false, frozen: false, lineWidth: 0.35 },
    { id: 'center', name: '中心線', color: '#ef4444', visible: true, locked: false, frozen: false, lineWidth: 0.18 },
    { id: 'dim', name: '寸法・注記', color: '#10b981', visible: true, locked: false, frozen: false, lineWidth: 0.18 },
    { id: 'hidden', name: '隠れ線・補助', color: '#38bdf8', visible: true, locked: false, frozen: false, lineWidth: 0.13 },
    { id: 'hatch', name: 'ハッチング・塗潰', color: '#f59e0b', visible: true, locked: false, frozen: false, lineWidth: 0.13 }
  ],
  activeLayerId: '0',
  selectedIds: new Set(),
  tool: 'select',
  view: { panX: 0, panY: 0, scale: 2.0 },
  settings: {
    jwMode: true,
    grid: true,
    gridSnap: true,
    osnap: true,
    osnapTypes: {
      endpoint: true,
      midpoint: true,
      center: true,
      intersection: true
    },
    ortho: false,
    gridStep: 10,
    defaultLineWidth: 0.25,
    defaultArrowStyle: 'arrow',
    dimTextHeight: 5,
    dimArrowLen: 3,
    multiSelectLock: false,
    autoSave: true
  },
  history: [],
  redoStack: []
};

/* === 2.19 シート機能：作図シート／図面枠シート ===
   CADState.entities は「今開いているシート」の図形配列を指す。
   シートを切り替えるときは entities の参照ごと差し替える。 */
window.CADState.sheets = [{ id: 'sheet_main', name: '\u30B7\u30FC\u30C81', kind: 'model', entities: window.CADState.entities }];
window.CADState.activeSheetId = 'sheet_main';
/* 2.40：表示倍率と表示位置（パン）はシートごとに持つ。
   __syncSheet() は図形と一緒に、今の表示も開いているシートへ
   保存する。切り替え先のシートに保存済みの表示があれば
   __applySheetView() で戻す。保存が無いシートは初期表示
   （__defaultSheetView）から始めるので、片方のシートで
   拡大しても、ほかのシートには効かなくなった。 */
window.__defaultSheetView = function () {
  return { panX: 0, panY: 0, scale: 2.0 };
};
window.__applySheetView = function (sh) {
  if (!sh || !sh.view) return false;
  var v = window.CADState.view;
  if (Number.isFinite(sh.view.scale) && sh.view.scale > 0) v.scale = sh.view.scale;
  if (Number.isFinite(sh.view.panX)) v.panX = sh.view.panX;
  if (Number.isFinite(sh.view.panY)) v.panY = sh.view.panY;
  return true;
};
window.__syncSheet = function () {
  var sh = (window.CADState.sheets || []).find(function (x) { return x.id === window.CADState.activeSheetId; });
  if (sh) {
    sh.entities = window.CADState.entities;
    var v = window.CADState.view;
    if (v) sh.view = { panX: v.panX, panY: v.panY, scale: v.scale };
  }
};

window.CADRuntime = {
  pointer: { sx: 0, sy: 0, wx: 0, wy: 0, snapWx: 0, snapWy: 0, snapType: null },
  mouseDownPos: null,
  isPanning: false,
  spacePressed: false,
  panStart: { x: 0, y: 0 },
  draftPoints: [],
  boxSelect: null,
  activeGrip: null,
  isDraggingSelection: false,
  dragStartWorld: null,
  dragOrigEntities: null,
  pendingTextPt: null,
  rightDownScreen: null,
  clockMenu: { active: false, origin: { x: 0, y: 0 }, hoveredSector: -1 },
  bothDrag: { active: false, start: { x: 0, y: 0 }, last: { x: 0, y: 0 }, totalDx: 0, totalDy: 0 },
  offsetDist: 10,
  filletRadius: 5,
  chamferDist: 5,
  arrayPolar: null,
  polygonSides: 6,
  divideCount: 4,
  hatchPattern: 'diag45',
  hatchSpacing: 4,
  leaderText: '4-Φ12',
  xlineMode: 'through',
  xlineAngle: 45,
  pendingBlock: null,
  pendingBlockAngle: 0,
  pendingBlockScale: 1
};

window.uid = () => 'ent_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);

// アクティブシートのオブジェクトを返す
window.__activeSheetObj = function () {
  return (window.CADState.sheets || []).find(function (x) { return x.id === window.CADState.activeSheetId; }) || null;
};

// ---- 履歴（シートごとに分離。エントリには図形＋レイヤー＋ブロックを含める） ----
// アクティブシートの履歴スタックを返す（無ければ作る）
window.__histStacks = function () {
  const sh = window.__activeSheetObj();
  if (!sh) return null;
  if (!Array.isArray(sh._hist)) sh._hist = [];
  if (!Array.isArray(sh._redo)) sh._redo = [];
  return { hist: sh._hist, redo: sh._redo };
};

// 現在の状態を履歴エントリ（JSON文字列）として切り取る
window.__takeEntry = function () {
  if (window.__syncSheet) window.__syncSheet();
  return JSON.stringify({
    e: window.CADState.entities,
    l: window.CADState.layers,
    b: window.CADState.blocks || {},
    al: window.CADState.activeLayerId
  });
};

// シートを保存用に複製する（履歴スタックは保存対象に含めない）
window.__stripSheetForSave = function (sh) {
  if (!sh) return sh;
  const c = Object.assign({}, sh);
  delete c._hist;
  delete c._redo;
  return c;
};

// ---- 自動保存（2世代持ち） ----
// 最新は selene_2d_complete_v2、前世代は同キー + "_prev"。
// 起動直後はサンプル図面の読み込みで前回の自動保存を上書きしないよう、
// 復元するかどうか決まるまで書き込みを止める（improve132.js が解除する。
// 解除されなかった場合の保険として20秒で自動解除）。
window.__AUTOSAVE_KEY_2D = 'selene_2d_complete_v2';
window.__AUTOSAVE_PREV_KEY_2D = 'selene_2d_complete_v2_prev';
window.__132AutosaveHold = true;
setTimeout(function () { window.__132AutosaveHold = false; }, 20000);
window.__autosaveChecksum2d = function (text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(16);
};
// 自動保存データとして読める形かどうか（壊れていたら false）
window.__isValidAutosave2d = function (data) {
  if (!data || typeof data !== 'object') return false;
  if (!Array.isArray(data.entities) && !Array.isArray(data.sheets)) return false;
  if (data.layers !== undefined && !Array.isArray(data.layers)) return false;
  if (data.checksum !== undefined) {
    const copy = Object.assign({}, data);
    delete copy.checksum;
    if (window.__autosaveChecksum2d(JSON.stringify(copy)) !== data.checksum) return false;
  }
  return true;
};
// 世代を回して自動保存を書き込む。同じ内容なら何もしない。
// 今の最新が壊れているときは、前世代を壊れたデータで上書きしない。
window.__writeAutosave2d = function (data) {
  if (window.__132AutosaveHold) return false;
  try {
    const out = Object.assign({}, data, { savedAt: Date.now() });
    out.checksum = window.__autosaveChecksum2d(JSON.stringify(out));
    const snap = JSON.stringify(out);
    // 図面が大きすぎる場合は自動保存を省く（保存処理で固まるのを防ぐ。
    // 大きな図面は「保存（JSON）」でファイルへ書き出してください）
    if (snap.length > 4000000) return false;
    const prevRaw = localStorage.getItem(window.__AUTOSAVE_KEY_2D);
    if (prevRaw === snap) return true;
    if (prevRaw) {
      let prevOk = false;
      try { prevOk = window.__isValidAutosave2d(JSON.parse(prevRaw)); } catch (_) { prevOk = false; }
      // 中身（savedAt/checksum以外）が同じなら世代を回さない
      let sameBody = false;
      if (prevOk) {
        try {
          const p = JSON.parse(prevRaw);
          delete p.savedAt; delete p.checksum;
          const n = Object.assign({}, out);
          delete n.savedAt; delete n.checksum;
          sameBody = JSON.stringify(p) === JSON.stringify(n);
        } catch (_) {}
      }
      if (sameBody) return true;
      if (prevOk) {
        try { localStorage.setItem(window.__AUTOSAVE_PREV_KEY_2D, prevRaw); } catch (_) {}
      }
    }
    localStorage.setItem(window.__AUTOSAVE_KEY_2D, snap);
    return true;
  } catch (_) { return false; }
};

// 自動保存だけを行う（履歴には積まない）
window.__persistAutosave = function () {
  if (window.__syncSheet) window.__syncSheet();
  if (window.CADState.settings.autoSave) {
    const snapSheets = (window.CADState.sheets || []).map(function (sh) {
      const base = window.__stripSheetForSave(sh);
      return sh.id === window.CADState.activeSheetId
        ? Object.assign(base, { entities: [] })
        : base;
    });
    window.__writeAutosave2d({
      layers: window.CADState.layers,
      entities: window.CADState.entities,
      blocks: window.CADState.blocks || {},
      settings: window.CADState.settings,
      sheets: snapSheets,
      activeSheetId: window.CADState.activeSheetId
    });
  }
};

// 全シートの履歴を消去する（新規作成・全消去用）
window.__clearHistory = function () {
  (window.CADState.sheets || []).forEach(function (sh) { sh._hist = []; sh._redo = []; });
  window.CADState.history = [];
  window.CADState.redoStack = [];
};

window.saveHistory = function () {
  const st = window.__histStacks();
  if (st) {
    st.hist.push(window.__takeEntry());
    if (st.hist.length > 120) st.hist.shift();
    st.redo.length = 0;
  }
  window.__persistAutosave();
};
