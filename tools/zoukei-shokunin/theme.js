/* 画面テーマ設定（2D / 3D / 3D B-Rep / 入口 共通）
   ダーク（現在の色）／ライト切り替えと、各色の個別設定。
   設定は localStorage に保存され、次回も引き継がれます。 */
(function () {
  "use strict";
  var KEY = "oekaki-theme-v1";
  var FIELDS = [
    ["bg", "背景色"],
    ["panel", "パネル色"],
    ["panel2", "リボン・ダイアログ色"],
    ["text", "文字色"],
    ["muted", "補助文字色"],
    ["accent", "アクセント色"],
    ["border", "枠線色"],
    ["grid", "表示背景色（3D画面）"],
    ["select", "選択・強調色"],
    ["input", "ボタン・入力枠色"],
  ];
  var PRESETS = {
    dark: { bg: "#0c1226", panel: "#101830", panel2: "#141f42", text: "#e8eeff",
      muted: "#8498c4", accent: "#4da3ff", border: "#2b3a63", grid: "#0c0e13",
      select: "#ffc94d", input: "#182240" },
    light: { bg: "#f0f0f0", panel: "#ffffff", panel2: "#f0f0f0", text: "#000000",
      muted: "#595959", accent: "#0067c0", border: "#d0d0d0", grid: "#ffffff",
      select: "#c55a11", input: "#ffffff" },
  };
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (v && (v.mode === "dark" || v.mode === "light"))
        return { mode: v.mode, colors: v.colors || {} };
    } catch (e) {}
    return { mode: "dark", colors: {} };
  }
  function save(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }
  var state = load();
  function effective() {
    var base = Object.assign({}, PRESETS[state.mode]);
    for (var k in state.colors) if (state.colors[k]) base[k] = state.colors[k];
    return base;
  }
  function isCustom() {
    return Object.keys(state.colors).some(function (k) { return state.colors[k]; });
  }

  var OVERRIDE_CSS = [
    "body{background:var(--ok-bg)!important;color:var(--ok-text)!important}",
    "#okHeader,.ok-tabs,#right-panel,#statusbar,aside,.topbar,header{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    ".ok-ribbon,.modal,#busy .box,.dd-panel,.dd2-panel,.pal-panel{background:var(--ok-panel2)!important;color:var(--ok-text)!important}",
    ".ok-item,.ok-item .ok-lb,.ok-tabs button.ok-tab,.feat-row,.body-head .nm,.modal-head,.ok-panel-title{color:var(--ok-text)!important}",
    ".ok-gname,.ok-credit,.ok-logo .ok-dim,.ok-proj,.empty-note,.body-info,.feat-row .ft,.body-head .grp{color:var(--ok-muted)!important}",
    ".ok-credit a{color:var(--ok-accent)!important}",
    ".ok-tabs button.ok-tab.on{background:var(--ok-panel2)!important;color:var(--ok-text)!important;border-bottom-color:var(--ok-accent)!important}",
    ".ok-ribbon,.ok-tabs,#right-panel,#statusbar,.ok-grp,.body-card,.feat-list{border-color:var(--ok-border)!important}",
    ".ok-panel-title{background:var(--ok-panel2)!important}",
    "button,.btn,.chip-btn,.st-btn{background:var(--ok-input)!important;color:var(--ok-text)!important;border-color:var(--ok-border)!important}",
    ".ok-item,.ok-tabs button.ok-tab{background:transparent!important}",
    ".ok-tabs button.ok-tab.on{background:var(--ok-panel2)!important}",
    ".ok-item:hover,.feat-row:hover,.body-card.sel,.feat-row.sel,.ok-item.on{background:var(--ok-panel2)!important}",
    ".tool-btn{background:var(--ok-input)!important;color:var(--ok-text)!important}",
    ".tool-btn.active,.mobile-tool-btn.on{background:var(--ok-accent)!important;color:#fff!important}",
    "input,select,textarea{background:var(--ok-input)!important;color:var(--ok-text)!important;border-color:var(--ok-border)!important}",
    "input[type=color]{background:transparent!important}",
    "#viewport{background:var(--ok-grid)!important}",
    "#brep-hint,#sketch-guide-131,#pickbar{background:var(--ok-panel)!important;color:var(--ok-text)!important;border-color:var(--ok-accent)!important}",
    "div[style*='z-index: 1200'],div[style*='z-index:1200']{background:var(--ok-panel2)!important;color:var(--ok-text)!important;border-color:var(--ok-accent)!important}",
    ".card,.manbox{background:var(--ok-panel)!important;border-color:var(--ok-border)!important;color:var(--ok-text)!important}",
    "a.big,h1{color:var(--ok-text)!important}",
    ".intro,.note,.foot,a.big .sub{color:var(--ok-muted)!important}",
    ".catch,.man .mt,.manbox .mt{color:var(--ok-select)!important}",
    ".man a,.manbox a{background:var(--ok-input)!important;color:var(--ok-accent)!important;border-color:var(--ok-border)!important}",
    "#starsky{display:none!important}",
    ".sk-tools,.sk-side{color:var(--ok-text)!important}",
    ".sk-tools button{background:var(--ok-input)!important;color:var(--ok-text)!important;border-color:var(--ok-border)!important}",
    "#sketch-canvas{background:var(--ok-grid)!important}",
    "#viewport,#viewport-container,.i128-back,#sk-cv,#canvasWrap,#cadCanvas{background:var(--ok-grid)!important}",
    "canvas{background-color:transparent}",
    ".sk-side div,.sk-side label,.sk-tools label,.sk-side h4,.modal-body label{color:var(--ok-muted)!important}",
    "#brep-hint{left:238px!important;max-width:calc(100% - 260px)}",
    "#sheetTabs,#nx2-myparts-box{background:transparent!important;color:var(--ok-text)!important}",
    ".ok-item .ok-ic.fmt{color:var(--ok-accent)!important}",
    ".ok-logo,.ok-logo a,.panel-header,.panel-section,.prop-row label,.sidebar-right,.sidebar-right label{color:var(--ok-text)!important}",
    ".ok-item .ok-lb,.tool-btn .ok-tlabel,.tool-btn span{color:var(--ok-text)!important}",
    "#nx2-nest-panel,#nx2-measure-panel,.nx2-panel,[id$='-panel']{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    "#nx2-nest-panel *,#nx2-measure-panel *{color:var(--ok-text)!important}",
    "#cmdbar,#cmdInput,.cmd-bar,.statusbar,#statusbar{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    "#cmdInput{color:var(--ok-text)!important}",
    ".ctx-menu,.context-menu,.dd-panel,.dd2-panel{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    ".ctx-item,.context-menu *{color:var(--ok-text)!important}",
    "div[style*='rgba(16,22,40'],div[style*='rgba(17,24,39'],div[style*='rgba(16,24,48']{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    "#beginner-bar{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    "#beginner-bar button{color:var(--ok-text)!important}",
    "#op-hint,#brep-hint{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    ".modal-body,.modal-body *{color:var(--ok-text)}",
    "select option{background:var(--ok-panel);color:var(--ok-text)}",
    "#right-panel *,aside *{color:var(--ok-text)}",
    "#right-panel input,#right-panel select{color:var(--ok-text)!important}",
    "div[style*='background:rgba(10,16,36'],div[style*='background: rgba(10, 16, 36']{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    "#flow-start-panel{background:var(--ok-panel)!important;color:var(--ok-text)!important}",
    "#flow-start-panel div{color:var(--ok-muted)!important}",
    "#flow-start-panel b{color:var(--ok-text)!important}",
    "a{color:var(--ok-accent)}",
    ".ok-logo .ok-on,.ok-logo .ok-on2d{color:var(--ok-accent)!important}",
  ].join("\n");

  var styleEl = null;
  function apply() {
    var colors = effective();
    var root = document.documentElement;
    root.setAttribute("data-ok-theme", state.mode);
    for (var k in colors) root.style.setProperty("--ok-" + k, colors[k]);
    /* 2D側の既存CSS変数にも反映 */
    root.style.setProperty("--bg-dark", colors.bg);
    root.style.setProperty("--bg-panel", colors.panel);
    root.style.setProperty("--bg-header", colors.panel);
    root.style.setProperty("--bg-hover", colors.panel2);
    root.style.setProperty("--border", colors.border);
    root.style.setProperty("--text-main", colors.text);
    root.style.setProperty("--text-muted", colors.muted);
    root.style.setProperty("--accent", colors.accent);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "ok-theme-override";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = (state.mode === "light" || isCustom()) ? OVERRIDE_CSS : "";
    window.dispatchEvent(new CustomEvent("ok-theme-change",
      { detail: { mode: state.mode, colors: colors } }));
  }
  window.__okTheme = {
    get: function () { return { mode: state.mode, colors: effective() }; },
    setMode: function (m) { state.mode = m; save(state); apply(); },
    setColor: function (k, v) { state.colors[k] = v; save(state); apply(); },
    reset: function () { state = { mode: "dark", colors: {} }; save(state); apply(); },
  };


  /* ---------- マウスボタン割り当て（3モード共通） ---------- */
  var MOUSE_KEY = "oekaki-mouse-v1";
  var MOUSE_DEFAULT = { left: "draw", altLeft: "orbit", shiftLeft: "pan",
    ctrlLeft: "select", right: "pan", middle: "orbit" };
  var MOUSE_FIELDS = [
    ["left", "左ボタン"], ["altLeft", "Alt＋左ドラッグ"],
    ["shiftLeft", "Shift＋左ドラッグ"], ["ctrlLeft", "Ctrl＋左ドラッグ"],
    ["right", "右ボタン"], ["middle", "中ボタン（ホイール押し込み）"],
  ];
  var MOUSE_ACTIONS = [
    ["draw", "描画・選択（通常）"], ["orbit", "回転"], ["pan", "平行移動"],
    ["zoom", "ズーム"], ["select", "範囲選択"], ["menu", "メニュー"], ["none", "使わない"],
  ];
  function loadMouse() {
    var m = Object.assign({}, MOUSE_DEFAULT);
    try {
      var v = JSON.parse(localStorage.getItem(MOUSE_KEY) || "null");
      if (v) for (var k in MOUSE_DEFAULT) if (v[k]) m[k] = v[k];
    } catch (e) {}
    return m;
  }
  var mouseState = loadMouse();
  window.__okMouse = {
    get: function () { return Object.assign({}, mouseState); },
    set: function (k, v) {
      mouseState[k] = v;
      try { localStorage.setItem(MOUSE_KEY, JSON.stringify(mouseState)); } catch (e) {}
      window.dispatchEvent(new CustomEvent("ok-mouse-change",
        { detail: Object.assign({}, mouseState) }));
    },
    reset: function () {
      mouseState = Object.assign({}, MOUSE_DEFAULT);
      try { localStorage.setItem(MOUSE_KEY, JSON.stringify(mouseState)); } catch (e) {}
      window.dispatchEvent(new CustomEvent("ok-mouse-change",
        { detail: Object.assign({}, mouseState) }));
    },
    defaults: function () { return Object.assign({}, MOUSE_DEFAULT); },
  };

  /* ---------- キー割り当て（3モード共通） ---------- */
  var KEYS_KEY = "oekaki-keys-v1";
  var KEY_FIELDS = [
    ["select", "選択", "Space"], ["line", "線", "L"], ["rect", "長方形", "R"],
    ["circle", "円", "C"], ["polygon", "多角形", "N"], ["pushpull", "プッシュ／プル", "P"],
    ["move", "移動", "M"], ["rotate", "回転", "Q"], ["eraser", "消しゴム", "E"],
    ["measure", "メジャー", "T"], ["paint", "ペイント", "B"], ["fit", "全体表示", "0"],
    ["delete", "削除", "Delete"], ["undo", "元に戻す", "Ctrl+Z"], ["redo", "やり直し", "Ctrl+Y"],
  ];
  var KEY_RESERVED = { "Ctrl+C": "コピー", "Ctrl+X": "切り取り", "Ctrl+V": "貼り付け",
    "Ctrl+A": "全選択", "Ctrl+S": "保存", "Ctrl+D": "複製", "Escape": "キャンセル" };
  function loadKeys() {
    var m = {};
    KEY_FIELDS.forEach(function (f) { m[f[0]] = f[2]; });
    try {
      var v = JSON.parse(localStorage.getItem(KEYS_KEY) || "null");
      if (v) for (var k in m) if (v[k]) m[k] = v[k];
    } catch (e) {}
    return m;
  }
  var keysState = loadKeys();
  function saveKeys() {
    try { localStorage.setItem(KEYS_KEY, JSON.stringify(keysState)); } catch (e) {}
    window.dispatchEvent(new CustomEvent("ok-keys-change",
      { detail: Object.assign({}, keysState) }));
  }
  window.__okKeys = {
    get: function () { return Object.assign({}, keysState); },
    /* 競合したら理由文字列、OKなら null */
    conflict: function (action, combo) {
      if (KEY_RESERVED[combo]) return "「" + combo + "」は" + KEY_RESERVED[combo] + "で使用中です";
      for (var k in keysState)
        if (k !== action && keysState[k] === combo) {
          var f = KEY_FIELDS.filter(function (x) { return x[0] === k; })[0];
          return "「" + combo + "」は「" + (f ? f[1] : k) + "」で使用中です";
        }
      return null;
    },
    set: function (action, combo) {
      var c = window.__okKeys.conflict(action, combo);
      if (c) return c;
      keysState[action] = combo; saveKeys(); return null;
    },
    reset: function () {
      keysState = {}; KEY_FIELDS.forEach(function (f) { keysState[f[0]] = f[2]; });
      saveKeys();
    },
    comboOf: function (e) {
      var k = e.key;
      if (k === " ") k = "Space";
      else if (k.length === 1) k = k.toUpperCase();
      var parts = [];
      if (e.ctrlKey || e.metaKey) parts.push("Ctrl");
      if (e.altKey) parts.push("Alt");
      if (e.shiftKey && k.length > 1) parts.push("Shift");
      parts.push(k);
      return parts.join("+");
    },
    actionOf: function (e) {
      var combo = window.__okKeys.comboOf(e);
      for (var k in keysState) if (keysState[k] === combo) return k;
      return null;
    },
  };

  /* ---------- アイコン統一（同じ機能は同じアイコン・同じ名前） ---------- */
  var ICON_MAP = {
    "新規": ["📄", "新規"], "開く": ["📂", "開く"], "読込(マルチ)": ["📂", "開く"],
    "保存": ["💾", "保存"], "保存(JSON)": ["💾", "保存"],
    "共通JSONで保存": ["🔀", "共通JSONで保存"], "共通JSONを開く": ["🔀", "共通JSONを開く"],
    "作品一覧": ["🗂", "作品一覧"], "元に戻す": ["↩", "元に戻す"], "戻す": ["↩", "元に戻す"],
    "やり直し": ["↪", "やり直し"], "やり直す": ["↪", "やり直し"],
    "削除": ["🗑", "削除"], "印刷 / PDF": ["🖨", "印刷 / PDF"], "図面印刷": ["🖨", "図面印刷"],
    "全体表示": ["🔭", "全体表示"], "グリッド": ["▦", "グリッド"],
    "ワイヤー": ["🕸", "ワイヤーフレーム"], "ワイヤーフレーム": ["🕸", "ワイヤーフレーム"],
    "半透明": ["👻", "半透明"], "透過表示": ["👻", "半透明"],
    "寸法線": ["📏", "寸法線"], "寸法表示": ["📏", "寸法線"],
    "線": ["／", "線"], "長方形": ["▭", "長方形"], "四角": ["▭", "長方形"],
    "矩形": ["▭", "長方形"], "円": ["○", "円"], "多角形": ["⬠", "多角形"],
    "正多角形": ["⬠", "多角形"], "円弧": ["◠", "円弧"], "折れ線": ["✎", "折れ線"],
    "選択": ["🖱", "選択"], "スケッチ": ["✏️", "スケッチ"],
    "押し出し": ["⬆", "押し出し"], "回転体": ["🔄", "回転体"],
    "プッシュ／プル": ["⬆", "プッシュ／プル"], "プッシュ/プル": ["⬆", "プッシュ／プル"],
    "移動": ["✥", "移動"], "回転": ["⟳", "回転"],
    "メジャー": ["📐", "メジャー"], "メジャー（計測）": ["📐", "メジャー"],
    "メジャー（補助線）": ["📐", "メジャー"],
    "マテリアル": ["🎨", "マテリアル"], "マテリアル（素材・色）": ["🎨", "マテリアル"],
    "マテリアル（色・素材）": ["🎨", "マテリアル"],
    "全画面": ["⛶", "全画面"], "設定": ["⚙", "設定"],
    "正面": ["⬜", "正面"], "上面": ["⬛", "上面"], "側面": ["◧", "側面"],
    "等角": ["🧊", "等角"], "断面表示": ["🪚", "断面表示"], "断面": ["🪚", "断面表示"],
    "分解表示": ["💥", "分解表示"], "分解": ["💥", "分解表示"],
    "平行投影": ["📐", "平行投影"], "ホーム視点": ["🏠", "ホーム視点"],
    "シェーディング": ["🎨", "シェーディング"],
    "直方体": ["📦", "直方体"], "円柱": ["🥫", "円柱"], "球": ["⚽", "球"],
    "インポート": ["📥", "インポート"], "背景画像": ["🖼", "背景画像"],
    "軸表示": ["🧭", "軸表示"], "レイヤー追加": ["➕", "レイヤー追加"],
  };
  /* 統一アイコン: 同じ線の太さ・大きさ・色味の線画SVG（絵文字の寄せ集めにしない） */
  var SVG_PATHS = {
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    save: '<path d="M5 3h12l4 4v14H5z"/><path d="M8 3v5h8V3"/><rect x="8" y="14" width="8" height="7"/>',
    swap: '<path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    undo: '<path d="M8 5 4 9l4 4"/><path d="M4 9h9a7 7 0 0 1 0 14h-3"/>',
    redo: '<path d="m16 5 4 4-4 4"/><path d="M20 9h-9a7 7 0 0 0 0 14h3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
    print: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="8"/><path d="M7 13h10v8H7z"/>',
    fit: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6M11 8v6"/>',
    grid: '<rect x="4" y="4" width="16" height="16"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
    wire: '<path d="M12 3 21 8v8l-9 5-9-5V8z"/><path d="M12 3v18M3 8l9 5 9-5M3 16l9-5 9 5"/>',
    ghost: '<path d="M5 21V11a7 7 0 0 1 14 0v10l-2.3-2-2.4 2-2.3-2-2.3 2-2.4-2z"/><circle cx="9.5" cy="11" r=".8"/><circle cx="14.5" cy="11" r=".8"/>',
    ruler: '<rect x="3" y="9" width="18" height="6"/><path d="M7 9v3M11 9v3M15 9v3"/>',
    line: '<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>',
    rect: '<rect x="4" y="6" width="16" height="12"/>',
    circle: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1"/>',
    polygon: '<path d="M12 3l8 6-3 10H7L4 9z"/>',
    arc: '<path d="M4 18a10 10 0 0 1 16 0"/><circle cx="4" cy="18" r="1.4"/><circle cx="20" cy="18" r="1.4"/>',
    polyline: '<path d="M4 18 9 8l4 6 3-4 4 6"/><circle cx="4" cy="18" r="1.4"/><circle cx="20" cy="16" r="1.4"/>',
    cursor: '<path d="M6 3l7 17 2.5-7L22 10z"/>',
    pencil: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="m14.5 6.5 3 3"/>',
    extrude: '<path d="M12 3v10M7 8l5-5 5 5"/><path d="M5 15v6h14v-6"/>',
    revolve: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v5h-5"/>',
    move: '<path d="M12 3v18M3 12h18M12 3 9 6m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3"/>',
    rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v5h-5"/>',
    measure: '<path d="M4 20 20 4"/><path d="M7 17l2 2M11 13l2 2M15 9l2 2"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="15.5" cy="10" r="1.2"/><path d="M12 21c4 0 3-4 6-4"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    front: '<rect x="5" y="5" width="14" height="14"/>',
    top: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    side: '<path d="M5 5h9v14H5z"/><path d="M14 5l5 3v11h-5"/>',
    iso: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12 20 7.5M12 12 4 7.5M12 12v9"/>',
    section: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M5 8h14M5 16h14"/>',
    explode: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
    parallel: '<path d="M7 4v16M17 4v16M7 8h10M7 16h10"/>',
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/>',
    shade: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
    box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12 20 7.5M12 12 4 7.5M12 12v9"/>',
    cylinder: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>',
    sphere: '<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="8" ry="3.2"/><path d="M12 4v16"/>',
    import: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
    image: '<rect x="4" y="5" width="16" height="14"/><circle cx="9" cy="10" r="1.6"/><path d="m5 18 5-5 3 3 3-3 3 3"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    camera: '<rect x="3" y="8" width="18" height="12"/><circle cx="12" cy="14" r="3.5"/><path d="M8 8l1.5-3h5L16 8"/>',
    text: '<path d="M5 5h14M12 5v14"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    group: '<rect x="4" y="4" width="10" height="10"/><rect x="10" y="10" width="10" height="10"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    book: '<path d="M5 4h13v16H5z"/><path d="M5 4v16M9 8h5"/>',
    play: '<path d="M7 4.5v15l13-7.5z"/>',
    cut: '<circle cx="7" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><path d="M9.5 9.5 20 19M9.5 14.5 20 5"/>',
    hole: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
    plane: '<path d="M4 18 10 6h10l-6 12z"/>',
    mirror: '<path d="M12 3v18"/><path d="M8 8 4 12l4 4zM16 8l4 4-4 4z"/>',
    scale: '<path d="M5 19 19 5M19 5h-6M19 5v6M5 19h6M5 19v-6"/>',
    eraser: '<path d="m7 20-3.5-3.5L14 6l4 4L10.5 17.5z"/><path d="M7 20h13"/>',
    paint: '<path d="M5 4h9v6H5z"/><path d="M14 7h4v5h-7v3"/><rect x="10" y="15" width="2.5" height="6"/>',
    dim: '<path d="M4 7v10M20 7v10M4 12h16"/><path d="m7 9-3 3 3 3M17 9l3 3-3 3"/>',
    angle: '<path d="M5 20h15M5 20 17 6"/><path d="M13 20a8 8 0 0 0-2.5-5.5"/>',
    magnet: '<path d="M7 4v8a5 5 0 0 0 10 0V4"/><path d="M7 4h4v5H7zM13 4h4v5h-4z"/>',
    cube4: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.5 2.5 0 1 1 12 12.5V14"/><circle cx="12" cy="17" r=".8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".8"/>',
  };
  var LABEL_ICON = {
    "新規": "file", "開く": "folder", "読込(マルチ)": "folder", "保存": "save",
    "保存(JSON)": "save", "共通JSONで保存": "save", "共通JSONを開く": "folder",
    "作品一覧": "list", "元に戻す": "undo", "戻す": "undo", "やり直し": "redo",
    "やり直す": "redo", "削除": "trash", "印刷 / PDF": "print", "図面印刷": "print",
    "全体表示": "fit", "グリッド": "grid", "ワイヤー": "wire", "ワイヤーフレーム": "wire",
    "半透明": "ghost", "透過表示": "ghost", "寸法線": "dim", "寸法表示": "dim",
    "寸法引出": "dim", "線": "line", "長方形": "rect", "四角": "rect", "矩形": "rect",
    "円": "circle", "多角形": "polygon", "正多角形": "polygon", "円弧": "arc",
    "折れ線": "polyline", "選択": "cursor", "スケッチ": "pencil",
    "押し出し": "extrude", "回転体": "revolve", "プッシュ／プル": "extrude",
    "プッシュ/プル": "extrude", "移動": "move", "回転": "rotate",
    "メジャー": "measure", "メジャー（計測）": "measure", "メジャー（補助線）": "measure",
    "マテリアル": "palette", "マテリアル（素材・色）": "palette",
    "マテリアル（色・素材）": "palette", "全画面": "fullscreen", "設定": "gear",
    "正面": "front", "上面": "top", "側面": "side", "等角": "iso",
    "断面表示": "section", "断面": "section", "分解表示": "explode", "分解": "explode",
    "平行投影": "parallel", "ホーム視点": "home", "シェーディング": "shade",
    "直方体": "box", "円柱": "cylinder", "球": "sphere", "インポート": "import",
    "背景画像": "image", "軸表示": "compass", "レイヤー追加": "plus",
    "表示／非表示": "eye", "クロック": "clock", "シーンを保存": "camera",
    "テキスト": "text", "レイヤー／タグ": "layers", "グループ": "group",
    "グループ化": "group", "干渉チェック": "check", "ボディ検索": "search",
    "学習デモ": "play", "穴あけ": "hole", "構築平面": "plane", "ミラー": "mirror",
    "尺度（拡大縮小）": "scale", "消しゴム": "eraser", "ペイント": "paint",
    "4画面表示": "cube4", "4画面": "cube4", "1画面": "front",
    "スナップ間隔": "magnet", "角度スナップ": "angle", "ヘルプ": "help",
    "バージョン情報": "info", "自己診断": "check", "操作ガイド": "book",
    "名前付きビュー": "eye", "計測": "ruler", "距離計測": "ruler",
    "計測（体積）": "box", "フォローミー": "polyline",
    "フォローミー（経路押し出し）": "polyline", "コンポーネント化": "group",
    "スタイル切替": "shade", "断面平面": "section", "圧縮保存": "save",
    "圧縮読込": "folder", "スケッチ拡張": "pencil", "面スケッチ": "pencil",
    "ブーリアン": "group", "円錐台": "cylinder", "トーラス": "circle",
    "結合": "plus", "切り取り": "cut", "交差": "group", "線を分割": "cut",
    "最近のファイル": "clock", "図面比較": "swap", "描く（面を選ぶ）": "pencil",
    "尺度（拡大縮小）": "scale", "スタイル切替": "shade", "シーン（視点保存）": "camera",
  };

  /* アイコン色分け（機能の種類ごと） */
  var ICON_COLORS = {
    file:"#f59e0b", folder:"#f59e0b", save:"#f59e0b", swap:"#f59e0b", list:"#f59e0b",
    print:"#f59e0b", import:"#f59e0b", clock:"#f59e0b",
    line:"#3b82f6", rect:"#3b82f6", circle:"#3b82f6", polygon:"#3b82f6", arc:"#3b82f6",
    polyline:"#3b82f6", pencil:"#3b82f6", cursor:"#3b82f6", text:"#3b82f6",
    extrude:"#8b5cf6", revolve:"#8b5cf6", box:"#8b5cf6", cylinder:"#8b5cf6",
    sphere:"#8b5cf6", hole:"#8b5cf6", plane:"#8b5cf6", group:"#8b5cf6",
    move:"#10b981", rotate:"#10b981", scale:"#10b981", mirror:"#10b981",
    measure:"#06b6d4", ruler:"#06b6d4", dim:"#06b6d4", angle:"#06b6d4", magnet:"#06b6d4",
    eye:"#ec4899", shade:"#ec4899", wire:"#ec4899", ghost:"#ec4899", palette:"#ec4899",
    paint:"#ec4899", image:"#ec4899", camera:"#ec4899", section:"#ec4899",
    explode:"#ec4899", grid:"#ec4899", layers:"#ec4899", compass:"#ec4899",
    trash:"#f43f5e", eraser:"#f43f5e", cut:"#f43f5e",
    check:"#22c55e", play:"#22c55e", home:"#22c55e", fit:"#22c55e",
    gear:"#94a3b8", help:"#94a3b8", info:"#94a3b8", book:"#94a3b8",
    undo:"#60a5fa", redo:"#60a5fa", plus:"#22c55e", search:"#06b6d4",
    front:"#64748b", top:"#64748b", side:"#64748b", iso:"#64748b",
    parallel:"#64748b", cube4:"#64748b", fullscreen:"#94a3b8"
  };
  function iconColor(name){ return ICON_COLORS[name] || "#3b82f6"; }
  function svgIcon(name) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + (SVG_PATHS[name] || SVG_PATHS.box) + "</svg>";
  }
  var iconStyle = null;
  function unifyIcons() {
    if (!iconStyle) {
      iconStyle = document.createElement("style");
      iconStyle.id = "ok-icon-unify";
      iconStyle.textContent =
        ".ok-ribbon .ok-item,.ok-ribbon .tool-btn{height:56px!important;min-height:56px!important;" +
        "display:inline-flex!important;flex-direction:column!important;align-items:center!important;" +
        "justify-content:center!important;gap:2px!important;padding:4px 8px!important;box-sizing:border-box!important}" +
        ".ok-item .ok-ic,.ok-unified-ic{font-size:19px!important;width:26px!important;height:26px!important;" +
        "line-height:26px!important;text-align:center!important;display:inline-flex!important;" +
        "align-items:center!important;justify-content:center!important}" +
        ".ok-item .ok-lb,.ok-unified-lb{font-size:11px!important;line-height:1.25!important;white-space:nowrap}" +
        ".ok-ribbon .tool-btn svg{width:22px!important;height:22px!important}" +
        ".ok-ribbon .btn{height:56px!important;min-height:56px!important;display:inline-flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:2px!important;box-sizing:border-box!important}" +
        "#ok-fullscreen-btn{width:auto!important;height:30px!important;padding:4px 12px!important;border:1px solid var(--ok-border,#33477a)!important;border-radius:8px!important;font-size:12.5px!important;line-height:1!important;white-space:nowrap!important}" +
        ".ok-qat button{font-size:16px!important;width:32px!important;height:30px!important;" +
        "line-height:1!important;text-align:center!important}";
      document.head.appendChild(iconStyle);
    }
    /* 上部クイックボタンも同じ線画アイコンに */
    document.querySelectorAll(".ok-qat button").forEach(function (b) {
      if (b.id === "ok-fullscreen-btn") {
        if (!document.fullscreenElement && b.textContent !== "全画面") b.textContent = "全画面";
        return;
      }
      if (b.dataset.okUnified) return;
      var t = (b.title || "").replace(/\s*\(.*\)$/, "").trim();
      var iconName = LABEL_ICON[t];
      if (!iconName) return;
      b.innerHTML = svgIcon(iconName);
      b.style.color = iconColor(iconName);
      b.dataset.okUnified = "1";
    });
    /* 「畳む」と「リボンを隠す」は同じ働きなので名前を統一 */
    document.querySelectorAll("button").forEach(function (b) {
      var t = b.textContent.trim();
      if (t === "リボンを隠す" || t === "▲ 畳む") b.textContent = "▲ribbon";
      else if (t === "リボンを表示" || t === "▼ 開く") b.textContent = "▼ribbon";
    });
    document.querySelectorAll(".ok-item").forEach(function (b) {
      if (b.dataset.okUnified) return;
      var lb = b.querySelector(".ok-lb"), ic = b.querySelector(".ok-ic");
      if (!lb || !ic) return;
      var label = lb.textContent.trim();
      var m = ICON_MAP[label];
      if (m) label = m[1];
      var iconName = LABEL_ICON[label] || LABEL_ICON[lb.textContent.trim()];
      if (!iconName) {
        if (/歯車|スプロケット/.test(label)) iconName = "gear";
        else if (/ボルト|ナット|ねじ|ワッシャ|キー|リング|ベアリング|プーリー|フランジ/.test(label)) iconName = "circle";
        else if (/ばね|らせん|コイル/.test(label)) iconName = "revolve";
        else if (/文字|テキスト/.test(label)) iconName = "text";
        else if (/家|ビル|橋|塔|階段|壁|床|屋根|ドア|窓|柱|フェンス|キッチン|浴槽|トイレ|洗面|テレビ|植物|椅子|テーブル|棚|ベッド|ソファ/.test(label)) iconName = "home";
        else if (/パイプ|管/.test(label)) iconName = "cylinder";
        else if (/球|楕円/.test(label)) iconName = "sphere";
        else if (/角錐|円錐/.test(label)) iconName = "polygon";
        else if (/保存|書出|出力/.test(label)) iconName = "save";
        else if (/取込|読込|開く/.test(label)) iconName = "import";
        else if (/削除|消す/.test(label)) iconName = "trash";
        else if (/表示|ビュー|視点/.test(label)) iconName = "eye";
        else if (/計測|距離|面積|体積|角度/.test(label)) iconName = "ruler";
        else if (/色|素材|マテリアル|スタイル/.test(label)) iconName = "palette";
        else if (/図面|シート|型紙|裁断|部品表/.test(label)) iconName = "file";
        else if (/デモ|再生|学習|サンプル/.test(label)) iconName = "play";
        else if (/部品|コンポーネント|グループ|ブロック/.test(label)) iconName = "group";
        else iconName = "box";
      }
      ic.innerHTML = svgIcon(iconName);
      ic.style.color = iconColor(iconName);
      lb.textContent = label;
      b.dataset.okUnified = "1";
    });
    /* 同じ動作は同じ名前に（四角→長方形、戻す→元に戻す、透過表示→半透明 等） */
    document.querySelectorAll(".ok-ribbon button, .ok-tabs button").forEach(function (b) {
      var walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        var t = node.textContent.trim();
        var m = ICON_MAP[t];
        if (m && m[1] !== t) node.textContent = node.textContent.replace(t, m[1]);
      }
      if (b.title === "ワイヤー") b.title = "ワイヤーフレーム";
    });
    /* リボンの文字だけボタンにも同じ線画アイコンを付けて高さをそろえる */
    document.querySelectorAll(".ok-ribbon .btn, .ok-ribbon .tool-btn").forEach(function (b) {
      if (b.dataset.okUnified) return;
      if (b.querySelector("svg")) { b.dataset.okUnified = "1"; return; }
      var label = b.textContent.trim().replace(/^[^\p{L}\p{N}]+/u, "").trim();
      var m = ICON_MAP[label];
      if (m) label = m[1];
      var iconName = LABEL_ICON[label] || "box";
      b.innerHTML = "<span class='ok-unified-ic' style='color:" + iconColor(iconName) + "'>" + svgIcon(iconName) +
        "</span><span class='ok-unified-lb'>" + label + "</span>";
      b.dataset.okUnified = "1";
    });
    /* 左パレット等のボタンも同じ線画アイコンに */
    document.querySelectorAll("button").forEach(function (b) {
      if (b.dataset.okUnified || b.querySelector("svg")) return;
      if (b.id === "ok-fullscreen-btn" || b.closest("header, #okHeader, .ok-titlebar, .ok-qat, .ok-ribbon, .ok-tabs, #tabs, #ok-settings-panel, .modal, #dim133-bar, #direct133-bar, #face133-bar")) return;
      var label = b.textContent.trim().replace(/^[^\p{L}\p{N}]+/u, "").trim();
      var m = ICON_MAP[label];
      if (m) label = m[1];
      var iconName = LABEL_ICON[label];
      if (!iconName) return;
      b.innerHTML = "<span class='ok-unified-ic' style='width:20px;height:20px;vertical-align:-4px;color:" + iconColor(iconName) + "'>" +
        svgIcon(iconName) + "</span> " + label;
      b.dataset.okUnified = "1";
    });
  }


  /* ---------- 左右メニューを畳む／右上3ボタン ----------
     側面の三角ボタンは他レイヤーの上に表へ出るため廃止。
     右上の「▲ribbon」「▲左menu」「▲右menu」で開閉する。 */
  function panelCollapse() {
    if (document.getElementById("ok-panel-style")) return;
    var st = document.createElement("style");
    st.id = "ok-panel-style";
    st.textContent =
      ".ok-ribbon{overflow:visible!important;flex-wrap:wrap!important}" +
      ".ok-ribbon .ok-group{flex-wrap:wrap!important}" +
      ".ok-collapse-btn{display:none!important}" +
      ".ok-collapsed{display:none!important}" +
      "#beginner-bar.ok-collapsed{display:none!important}" +
      "#nx2-nest-panel{right:288px!important;top:173px!important}" +
      ".ok-ribbon .ok-item,.ok-ribbon .tool-btn{min-width:50px!important;padding:4px 3px!important}" +
      ".ok-top-fold{margin-left:4px!important;padding:5px 9px!important;border-radius:8px!important;" +
      "border:1px solid var(--ok-border,#33477a)!important;background:var(--ok-panel,#101830)!important;" +
      "color:var(--ok-text,#e8eeff)!important;cursor:pointer!important;font-size:12px!important;white-space:nowrap!important}" +
      "#okFold{margin-left:auto!important}" +
      ".ok-tabs,#tabs{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;overflow-x:auto!important;scrollbar-width:none}" +
      ".ok-tabs>*,#tabs>*{flex:0 0 auto!important}" +
      "#okFold{position:sticky!important;right:176px!important;z-index:6!important;flex:0 0 auto!important}" +
      "#ok-left-menu-btn{position:sticky!important;right:90px!important;z-index:6!important;flex:0 0 auto!important}" +
      "#ok-right-menu-btn{position:sticky!important;right:4px!important;z-index:6!important;flex:0 0 auto!important}" +
      ".ok-pd-panel{position:absolute;top:100%;left:0;z-index:95;display:none;flex-wrap:wrap;" +
      "width:580px;max-width:92vw;padding:8px;border-radius:10px;gap:2px;" +
      "background:var(--ok-panel,#101830);border:1px solid var(--ok-border,#33477a);" +
      "box-shadow:0 12px 32px rgba(0,0,0,.45)}" +
      ".ok-pd-panel.ok-pd-open{display:flex!important}" +
      ".ok-pd-btn{height:56px;min-width:52px;border-radius:8px;cursor:pointer;" +
      "border:1px dashed var(--ok-border,#33477a);background:transparent;" +
      "color:var(--ok-text,#e8eeff);font-size:11px;line-height:1.3}" +
      "#beginner-bar{display:grid!important;grid-template-columns:1fr 1fr;gap:2px;" +
      "width:252px!important;max-height:none!important;overflow:visible!important}" +
      "#beginner-bar>button{height:28px!important;min-height:28px!important;font-size:11px!important;" +
      "padding:2px 4px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#beginner-bar>:not(button){grid-column:1/-1}" +
      "#right-panel h3,.sidebar-right h3{cursor:pointer}";
    document.head.appendChild(st);
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem("oekaki-panels-v1") || "{}"); } catch (e) {}
    function save() {
      try { localStorage.setItem("oekaki-panels-v1", JSON.stringify(saved)); } catch (e) {}
    }
    function findPanels() {
      /* 左右は「元々どちら側のパネルか」ではなく、実際に画面のどちらに
         表示されているかで決める。3Dはツリーパネルが右側へ移動するため、
         固定判定だと「▲左menu」で一番右のメニューが畳まれてしまう。
         両方とも右側にある場合は、左にある方を左menu・右にある方を右menuとする。 */
      var panels = [], seen = new Set();
      function add(el, key, hint) {
        if (!el || seen.has(el)) return;
        seen.add(el); panels.push({ el: el, side: hint, key: key, hint: hint, cx: null });
      }
      var right = document.getElementById("right-panel") ||
        document.querySelector(".sidebar-right");
      if (right) add(right, "right", "right");
      add(document.getElementById("toolbar"), "left", "left");
      add(document.querySelector("aside.ok-moved-aside"), "left", "right");
      add(document.getElementById("beginner-bar"), "left", "left");
      document.querySelectorAll("aside").forEach(function (a) {
        if (a === right) return;
        add(a, a.classList.contains("ok-moved-aside") ? "left" : "right2",
          a.classList.contains("ok-moved-aside") ? "right" : "left");
      });
      function measureCx(p) {
        var r = p.el.getBoundingClientRect();
        if (r.width > 20) {
          p.cx = r.x + r.width / 2;
          p.el.dataset.okCx = String(Math.round(p.cx));
        } else if (p.el.dataset.okCx) {
          p.cx = parseFloat(p.el.dataset.okCx);
        } else {
          /* 非表示で測れない時は、右パネルがツリーより左にある並びを既定にする */
          p.cx = p.hint === "left" ? 0
            : p.key === "right" ? window.innerWidth / 2 + 100
            : window.innerWidth - 10;
        }
        return p.cx;
      }
      panels.forEach(measureCx);
      /* 左側に何も無い画面（B-Rep）では、ビューポート内の左パレットを左menuとする */
      if (!panels.some(function (p) { return p.cx < window.innerWidth / 2; })) {
        var bs = document.querySelectorAll("#viewport button");
        for (var i = 0; i < bs.length; i++) {
          if (bs[i].textContent.trim().replace(/^[^\p{L}\p{N}]+/u, "").trim() === "長方形") {
            var pal = bs[i].parentElement;
            while (pal && pal.children.length < 5) pal = pal.parentElement;
            if (pal && pal.id !== "viewport") { add(pal, "left", "left"); measureCx(panels[panels.length - 1]); }
            break;
          }
        }
      }
      var mid = window.innerWidth / 2;
      var hasLeft = panels.some(function (p) { return p.cx < mid; });
      var hasRight = panels.some(function (p) { return p.cx >= mid; });
      if (panels.length >= 2 && hasLeft && hasRight) {
        panels.forEach(function (p) { p.side = p.cx < mid ? "left" : "right"; });
      } else if (panels.length >= 2) {
        var sorted = panels.slice().sort(function (a, b) { return a.cx - b.cx; });
        sorted.forEach(function (p, i) {
          p.side = i === 0 ? "left" : "right";
        });
        /* 同じ位置に重なっているものは同じ側にそろえる */
        sorted.forEach(function (p) {
          if (Math.abs(p.cx - sorted[0].cx) < 4) p.side = "left";
        });
      } else if (panels.length === 1) {
        panels[0].side = panels[0].cx < mid ? "left" : "right";
      }
      panels.forEach(function (p) { p.el.dataset.okSide = p.side; });
      return panels;
    }
    function sidePanels(side) {
      return findPanels().filter(function (p) { return p.side === side; });
    }
    function syncTopButtons() {
      var ribbon = document.querySelector(".ok-ribbon, #ribbon");
      var fold = document.getElementById("okFold");
      if (fold) {
        fold.classList.add("ok-top-fold");
        fold.textContent = ribbon && ribbon.classList.contains("ok-hidden")
          ? "▼ribbon" : "▲ribbon";
        fold.title = "リボンを畳む／開く";
      }
      [["left", "ok-left-menu-btn", "▲左menu", "左メニューを畳む／開く"],
       ["right", "ok-right-menu-btn", "▲右menu", "右メニューを畳む／開く"]]
      .forEach(function (d) {
        var b = document.getElementById(d[1]);
        if (!b) return;
        var ps = sidePanels(d[0]);
        var collapsed = ps.length > 0 && ps.every(function (p) {
          return p.el.classList.contains("ok-collapsed");
        });
        b.textContent = (collapsed ? "▼" : "▲") + d[2].slice(1);
        b.title = d[3];
      });
    }
    function ensureTopButtons() {
      document.querySelectorAll(".ok-collapse-btn").forEach(function (b) { b.remove(); });
      var fold = document.getElementById("okFold");
      if (!fold || !fold.parentNode) return;
      fold.classList.add("ok-top-fold");
      var anchor = fold;
      [["left", "ok-left-menu-btn", "▲左menu"],
       ["right", "ok-right-menu-btn", "▲右menu"]].forEach(function (d) {
        var b = document.getElementById(d[1]);
        if (!b) {
          b = document.createElement("button");
          b.type = "button";
          b.id = d[1];
          b.className = "ok-top-fold";
          b.textContent = d[2];
          b.addEventListener("click", function () {
            var ps = sidePanels(d[0]);
            if (!ps.length) return;
            var collapsed = !ps.every(function (p) {
              return p.el.classList.contains("ok-collapsed");
            });
            ps.forEach(function (p) {
              p.el.classList.toggle("ok-collapsed", collapsed);
              saved[p.key] = collapsed;
            });
            save(); syncTopButtons();
            window.dispatchEvent(new Event("resize"));
          });
        }
        if (b.parentNode !== fold.parentNode || b.previousSibling !== anchor)
          anchor.parentNode.insertBefore(b, anchor.nextSibling);
        anchor = b;
      });
      /* 保存済みの開閉状態を反映（側面ボタンは作らない） */
      findPanels().forEach(function (p) {
        if (saved[p.key] && !p.el.dataset.okCollapseApplied) {
          p.el.classList.add("ok-collapsed");
        }
        p.el.dataset.okCollapseApplied = "1";
      });
      syncTopButtons();
    }
    ensureTopButtons();
    setInterval(ensureTopButtons, 250);
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("#okFold"))
        setTimeout(syncTopButtons, 30);
    }, true);
    /* リボンのグループは必要なものだけ開く（グループ名クリックで畳む） */
    document.addEventListener("click", function (e) {
      var lab = e.target.closest(".ok-group-label, .ok-ribbon .group-label");
      if (!lab) return;
      var grp = lab.closest(".ok-group") || lab.parentElement;
      if (!grp) return;
      grp.querySelectorAll(".ok-item,.btn,.tool-btn").forEach(function (it) {
        it.classList.toggle("ok-collapsed");
      });
      window.dispatchEvent(new Event("resize"));
    }, true);
    /* リボンはプルダウンでスクロールなしに（多いグループは「▼その他」に畳む） */
    function ribbonPulldown() {
      var rib = document.querySelector(".ok-ribbon");
      if (!rib) return;
      var containers = Array.prototype.slice.call(rib.querySelectorAll(".ok-grp"));
      if (!containers.length) {
        var on = rib.querySelector(".ok-tabpanel.on") || rib;
        var inners = on.querySelectorAll(".ok-items,.ok-grp");
        containers = inners.length ? Array.prototype.slice.call(inners) : [on];
      }
      containers.forEach(function (grp) {
        if (grp.dataset.okPd) return;
        var holder = grp.querySelector(".ok-items") || grp;
        var items = Array.prototype.filter.call(holder.children, function (el) {
          return el.matches && el.matches("button,.ok-item,.btn,.tool-btn");
        });
        var cap = containers.length > 3 ? 6 : containers.length > 1 ? 10 : 16;
        if (items.length <= cap + 2) return;
        grp.dataset.okPd = "1";
        if (getComputedStyle(grp).position === "static") grp.style.position = "relative";
        var panel = document.createElement("div");
        panel.className = "ok-pd-panel";
        items.slice(cap).forEach(function (it) { panel.appendChild(it); });
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ok-pd-btn";
        btn.textContent = "▼ その他 " + (items.length - cap);
        btn.title = "残りのメニューを開く／閉じる";
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = panel.classList.toggle("ok-pd-open");
          btn.textContent = (open ? "▲ 閉じる " : "▼ その他 ") + (items.length - cap);
          if (open) {
            var r = btn.getBoundingClientRect();
            panel.style.left = Math.max(0, Math.min(r.left - grp.getBoundingClientRect().left,
              window.innerWidth - 600)) + "px";
          }
        });
        holder.appendChild(btn);
        grp.appendChild(panel);
      });
    }
    ribbonPulldown();
    setInterval(ribbonPulldown, 900);
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".ok-pd-panel,.ok-pd-btn"))
        document.querySelectorAll(".ok-pd-panel.ok-pd-open").forEach(function (pn) {
          pn.classList.remove("ok-pd-open");
        });
    });
    /* 右パネルは見出しクリックで必要な部分だけ開く */
    document.addEventListener("click", function (e) {
      var h = e.target.closest("#right-panel h3, .sidebar-right h3");
      if (!h) return;
      var el = h.nextElementSibling;
      while (el && el.tagName !== "H3") {
        el.classList.toggle("ok-collapsed");
        el = el.nextElementSibling;
      }
      window.dispatchEvent(new Event("resize"));
    });
  }

  /* ---------- 設定パネル・全画面ボタン ---------- */
  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }
  var BTN_CSS = "border:1px solid var(--ok-border,#2b3a63);background:var(--ok-panel,#101830);" +
    "color:var(--ok-text,#e8eeff);border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer;white-space:nowrap;" +
    "box-shadow:0 4px 14px rgba(0,0,0,.35)";
  function toggleFullscreen() {
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement || null;
    try {
      if (fsEl) {
        var ex = document.exitFullscreen || document.webkitExitFullscreen;
        if (ex) ex.call(document);
      } else {
        var target = document.documentElement;
        var rq = target.requestFullscreen || target.webkitRequestFullscreen;
        if (!rq) { alert("このブラウザは全画面に対応していません"); return; }
        var p = rq.call(target);
        if (p && p.catch) p.catch(function () { alert("全画面表示にできませんでした。"); });
      }
    } catch (e) { alert("全画面表示にできませんでした。"); }
  }
  /* 「はじめ方」案内の表示／非表示（全モード共通） */
  var START_GUIDE_KEY = "oekaki-start-guide-v1";
  window.__okStartGuide = {
    hidden: function () {
      try { return localStorage.getItem(START_GUIDE_KEY) === "hide"; } catch (e) { return false; }
    },
    setHidden: function (v) {
      try { localStorage.setItem(START_GUIDE_KEY, v ? "hide" : "show"); } catch (e) {}
    }
  };
  /* ---------- HTML書き出し（単体ビューワー付き・完全オフライン） ---------- */
  function escHtml(t) {
    return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function downloadHtml(html, filename) {
    var blob = new Blob([html], { type: "text/html;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function viewerHead(title) {
    return "<!DOCTYPE html>\n<html lang=\"ja\"><head><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
      "<title>" + escHtml(title) + "</title><style>" +
      "html,body{margin:0;height:100%;overflow:hidden;background:#0c0e13;color:#e8eeff;" +
      "font-family:sans-serif;-webkit-user-select:none;user-select:none}" +
      "#cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}" +
      "#bar{position:absolute;left:10px;top:10px;display:flex;gap:6px;flex-wrap:wrap;z-index:3}" +
      "#bar button{padding:7px 13px;border-radius:999px;border:1px solid #46579f;" +
      "background:rgba(16,24,48,.92);color:#fff;font-size:13px;cursor:pointer}" +
      "#title{position:absolute;left:12px;bottom:10px;font-size:14px;font-weight:700;z-index:3;" +
      "text-shadow:0 1px 4px #000}" +
      "#hint{position:absolute;right:12px;bottom:10px;font-size:11.5px;color:#aebadd;z-index:3;" +
      "text-shadow:0 1px 4px #000;text-align:right}" +
      "#snow{position:absolute;right:12px;top:10px;font-size:11px;z-index:3}" +
      "#snow a{color:#93c5fd;text-decoration:none}" +
      "</style></head><body>";
  }
  function viewerFoot(title, hint) {
    return "<div id=\"title\">" + escHtml(title) + "</div>" +
      "<div id=\"hint\">" + escHtml(hint) + "</div>" +
      "<div id=\"snow\"><a href=\"https://xsnowmoon.github.io/\" target=\"_blank\" rel=\"noopener\">Snow Moon</a></div>";
  }
  var FS_JS = "function toggleFs(){var e=document.fullscreenElement||document.webkitFullscreenElement;" +
    "if(e){(document.exitFullscreen||document.webkitExitFullscreen).call(document);}" +
    "else{var t=document.documentElement,r=t.requestFullscreen||t.webkitRequestFullscreen;" +
    "if(!r){alert('このブラウザは全画面に対応していません');return;}r.call(t);}}";
  function html3d(title, bodies, animData) {
    var data = JSON.stringify(bodies).replace(/</g, "\\u003c");
    var animJson = JSON.stringify(animData || null).replace(/</g, "\\u003c");
    var js = [
      "var DATA=" + data + ";",
      "var ANIM=" + animJson + ";",
      FS_JS,
      "var cv=document.getElementById('cv'),gl=cv.getContext('webgl');",
      "if(!gl){document.body.innerHTML='<p style=\"padding:20px\">このブラウザは3D表示（WebGL）に対応していません。</p>';throw new Error('no webgl');}",
      "var vs='attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute vec3 d;uniform mat4 m;uniform mat4 nm;uniform mat4 mm;uniform float uFactor;varying vec3 vc;varying vec3 vn;varying vec3 vWorld;void main(){vec4 wp=mm*vec4(p+d*uFactor,1.0);vWorld=wp.xyz;gl_Position=m*wp;vc=c;vn=normalize((nm*mm*vec4(n,0.0)).xyz);}';",
      "var fs='precision mediump float;varying vec3 vc;varying vec3 vn;varying vec3 vWorld;uniform vec4 uClip;uniform float uClipOn;void main(){if(uClipOn>0.5&&dot(vWorld,uClip.xyz)+uClip.w<0.0)discard;vec3 L=normalize(vec3(0.5,0.8,0.6));float d=max(dot(normalize(vn),L),0.0);float d2=max(dot(normalize(vn),normalize(vec3(-0.6,-0.3,-0.5))),0.0)*0.25;gl_FragColor=vec4(vc*(0.32+0.68*d+d2),1.0);}';",
      "function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;}",
      "var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);gl.useProgram(pr);",
      "var pos=[],nor=[],col=[],dsp=[],mn=[1e18,1e18,1e18],mx=[-1e18,-1e18,-1e18];",
      "function hexRgb(h){h=String(h||'#5b8def').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];var n=parseInt(h,16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];}",
      "var segs=[];",
      "DATA.forEach(function(b){var rgb=hexRgb(b.color),a=b.positions,start=pos.length/3;",
      "for(var i=0;i+8<a.length;i+=9){var p=[[a[i],a[i+1],a[i+2]],[a[i+3],a[i+4],a[i+5]],[a[i+6],a[i+7],a[i+8]]];",
      "var vc3=b.colors?[[b.colors[i],b.colors[i+1],b.colors[i+2]],[b.colors[i+3],b.colors[i+4],b.colors[i+5]],[b.colors[i+6],b.colors[i+7],b.colors[i+8]]]:[rgb,rgb,rgb];",
      "var vd3=b.disp?[[b.disp[i],b.disp[i+1],b.disp[i+2]],[b.disp[i+3],b.disp[i+4],b.disp[i+5]],[b.disp[i+6],b.disp[i+7],b.disp[i+8]]]:[[0,0,0],[0,0,0],[0,0,0]];",
      "var u=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]],v=[p[2][0]-p[0][0],p[2][1]-p[0][1],p[2][2]-p[0][2]];",
      "var n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];",
      "p.forEach(function(q,qi){pos.push(q[0],q[1],q[2]);nor.push(n[0],n[1],n[2]);col.push(vc3[qi][0],vc3[qi][1],vc3[qi][2]);dsp.push(vd3[qi][0],vd3[qi][1],vd3[qi][2]);",
      "for(var k=0;k<3;k++){if(q[k]<mn[k])mn[k]=q[k];if(q[k]>mx[k])mx[k]=q[k];}});}",
      "segs.push({id:b.id,center:b.center||[0,0,0],start:start,count:pos.length/3-start});});",
      "var center=[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2];",
      "var radius=Math.max(1,Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2);",
      "function buf(data){var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b;}",
      "var bp=buf(pos),bn=buf(nor),bc=buf(col),bd=buf(dsp),count=pos.length/3;",
      "var yaw=-0.7,pitch=0.55,dist=radius*3.2,pan=[0,0],wire=false;",
      "var animTime=0,animPlaying=false,animLoop=!!(ANIM&&ANIM.loop),animSpeed=(ANIM&&ANIM.speed)||1,animDur=(ANIM&&ANIM.duration)||0,animLast=0;",
      "function poseAt(id,t){if(!ANIM||!ANIM.tracks[id]||!ANIM.tracks[id].keys.length)return{pos:[0,0,0],rot:[0,0,0]};",
      "var keys=ANIM.tracks[id].keys;if(t<=keys[0].t)return keys[0];",
      "if(t>=keys[keys.length-1].t)return keys[keys.length-1];",
      "for(var i=0;i+1<keys.length;i++){if(t>=keys[i].t&&t<=keys[i+1].t){",
      "var f=(t-keys[i].t)/Math.max(0.0001,keys[i+1].t-keys[i].t);",
      "function mix(a,b){return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];}",
      "return{pos:mix(keys[i].pos,keys[i+1].pos),rot:mix(keys[i].rot,keys[i+1].rot)};}}",
      "return keys[keys.length-1];}",
      "function modelMat(c,pose){var r=pose.rot.map(function(d){return d*Math.PI/180;});",
      "var cx=Math.cos(r[0]),sx=Math.sin(r[0]),cy=Math.cos(r[1]),sy=Math.sin(r[1]),cz=Math.cos(r[2]),sz=Math.sin(r[2]);",
      "var R=[[cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx],[sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx],[-sy,cy*sx,cy*cx]];",
      "var rc=[0,1,2].map(function(i){return R[i][0]*c[0]+R[i][1]*c[1]+R[i][2]*c[2];});",
      "var tr=[0,1,2].map(function(i){return pose.pos[i]+c[i]-rc[i];});",
      "return new Float32Array([R[0][0],R[1][0],R[2][0],0,R[0][1],R[1][1],R[2][1],0,R[0][2],R[1][2],R[2][2],0,tr[0],tr[1],tr[2],1]);}",
      "function easeOut(t){t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3);}",
      "function seismicF(t){if(!(t>0)||t>=4)return 0;var env=Math.exp(-t/1.4)*(1-Math.exp(-t/0.15));var fade=t>3.5?(4-t)/0.5:1;return Math.sin(t*Math.PI*2/0.9)*env*fade;}",
      "function factorAt(t){if(!ANIM||ANIM.kind!=='fem')return 0;var sc=ANIM.scale||0;return ANIM.femKind==='seismic'?sc*seismicF(t):sc*easeOut(animDur?t/animDur:1);}",
      "function clipAt(t){if(!ANIM||ANIM.kind!=='ct')return null;var mn2=ANIM.min,mx2=ANIM.max,range=Math.max(0.001,mx2-mn2);var ph=animDur?((t%animDur)+animDur)%animDur/animDur:0;var v=ph<0.5?mn2+range*ph*2:mx2-range*(ph-0.5)*2;var n=ANIM.normal||[0,-1,0];return{normal:n,constant:ANIM.invert?-v:v,value:v};}",
      "function animTick(ts){if(!animPlaying)return;if(!animLast)animLast=ts;",
      "animTime+=(ts-animLast)/1000*animSpeed;animLast=ts;",
      "if(animTime>=animDur){if(animLoop)animTime=animTime%animDur;",
      "else{animTime=animDur;animPlaying=false;}}",
      "var sl=document.getElementById('a-time');if(sl)sl.value=String(animTime);",
      "var lb=document.getElementById('a-tlabel');",
      "if(lb)lb.textContent=animTime.toFixed(2)+' / '+animDur.toFixed(1)+' 秒';",
      "draw();if(animPlaying)requestAnimationFrame(animTick);}",
      "function fit(){yaw=-0.7;pitch=0.55;dist=radius*3.2;pan=[0,0];draw();}",
      "function view(v){if(v==='front'){yaw=0;pitch=0;}else if(v==='top'){yaw=0;pitch=1.52;}else if(v==='right'){yaw=1.57;pitch=0;}draw();}",
      "function matMul(a,b){var o=new Float32Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}",
      "function draw(){var w=cv.clientWidth,h=cv.clientHeight,dpr=window.devicePixelRatio||1;",
      "if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}",
      "gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0.047,0.055,0.075,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);",
      "var asp=w/h,f=1/Math.tan(0.39),near=Math.max(0.01,dist/100),far=dist+radius*10;",
      "var proj=new Float32Array([f/asp,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);",
      "var cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);",
      "var eye=[center[0]+dist*cp*sy,center[1]+dist*sp,center[2]+dist*cp*cy];",
      "var fw=[center[0]-eye[0],center[1]-eye[1],center[2]-eye[2]],fl=Math.hypot(fw[0],fw[1],fw[2]);fw=[fw[0]/fl,fw[1]/fl,fw[2]/fl];",
      "var rt=[-fw[2],0,fw[0]];",
      "var rl=Math.hypot(rt[0],rt[1],rt[2])||1;rt=[rt[0]/rl,rt[1]/rl,rt[2]/rl];",
      "var up=[rt[1]*fw[2]-rt[2]*fw[1],rt[2]*fw[0]-rt[0]*fw[2],rt[0]*fw[1]-rt[1]*fw[0]];",
      "var viewM=new Float32Array([rt[0],up[0],-fw[0],0,rt[1],up[1],-fw[1],0,rt[2],up[2],-fw[2],0,",
      "-(rt[0]*eye[0]+rt[1]*eye[1]+rt[2]*eye[2])+pan[0],-(up[0]*eye[0]+up[1]*eye[1]+up[2]*eye[2])+pan[1],(fw[0]*eye[0]+fw[1]*eye[1]+fw[2]*eye[2]),1]);",
      "gl.uniformMatrix4fv(gl.getUniformLocation(pr,'m'),false,matMul(proj,viewM));",
      "gl.uniformMatrix4fv(gl.getUniformLocation(pr,'nm'),false,viewM);",
      "function attr(name,b){var loc=gl.getAttribLocation(pr,name);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);}",
      "attr('p',bp);attr('n',bn);attr('c',bc);attr('d',bd);",
      "gl.uniform1f(gl.getUniformLocation(pr,'uFactor'),factorAt(animTime));",
      "var clip=clipAt(animTime);",
      "gl.uniform1f(gl.getUniformLocation(pr,'uClipOn'),clip?1:0);",
      "if(clip)gl.uniform4f(gl.getUniformLocation(pr,'uClip'),clip.normal[0],clip.normal[1],clip.normal[2],clip.constant);",
      "var mmLoc=gl.getUniformLocation(pr,'mm');",
      "segs.forEach(function(sg){var pose=poseAt(sg.id,animTime);",
      "gl.uniformMatrix4fv(mmLoc,false,modelMat(sg.center,pose));",
      "gl.drawArrays(wire?gl.LINES:gl.TRIANGLES,sg.start,sg.count);});}",
      "var drag=null,pointers={};",
      "cv.addEventListener('pointerdown',function(e){cv.setPointerCapture(e.pointerId);pointers[e.pointerId]=[e.clientX,e.clientY];",
      "drag={x:e.clientX,y:e.clientY,pan:(e.button===2||e.shiftKey)};});",
      "cv.addEventListener('pointermove',function(e){if(!drag)return;var prev=pointers[e.pointerId];pointers[e.pointerId]=[e.clientX,e.clientY];",
      "var ids=Object.keys(pointers);",
      "if(ids.length===2){var a=pointers[ids[0]],b=pointers[ids[1]];",
      "if(drag.pinch){var d=Math.hypot(a[0]-b[0],a[1]-b[1]);dist=Math.max(radius*0.3,Math.min(radius*20,dist*drag.pinch/Math.max(1,d)));}",
      "drag.pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);draw();return;}",
      "if(!prev)return;var dx=e.clientX-prev[0],dy=e.clientY-prev[1];",
      "if(drag.pan){pan[0]+=dx*dist/600;pan[1]-=dy*dist/600;}",
      "else{yaw-=dx*0.008;pitch=Math.max(-1.52,Math.min(1.52,pitch+dy*0.008));}draw();});",
      "function upEv(e){delete pointers[e.pointerId];if(!Object.keys(pointers).length)drag=null;}",
      "cv.addEventListener('pointerup',upEv);cv.addEventListener('pointercancel',upEv);",
      "cv.addEventListener('contextmenu',function(e){e.preventDefault();});",
      "cv.addEventListener('wheel',function(e){e.preventDefault();dist=Math.max(radius*0.3,Math.min(radius*20,dist*(e.deltaY>0?1.12:0.89)));draw();},{passive:false});",
      "window.addEventListener('resize',draw);",
      "document.getElementById('b-fit').onclick=fit;",
      "document.getElementById('b-front').onclick=function(){view('front');};",
      "document.getElementById('b-top').onclick=function(){view('top');};",
      "document.getElementById('b-right').onclick=function(){view('right');};",
      "document.getElementById('b-wire').onclick=function(){wire=!wire;draw();};",
      "document.getElementById('b-fs').onclick=toggleFs;",
      "if(ANIM){var ap=document.getElementById('a-play');",
      "function syncPlayBtn(){ap.textContent=animPlaying?'⏸ 一時停止':'▶ 再生';}",
      "ap.onclick=function(){if(animPlaying){animPlaying=false;syncPlayBtn();return;}if(animTime>=animDur)animTime=0;animPlaying=true;animLast=0;syncPlayBtn();requestAnimationFrame(animTick);};",
      "document.getElementById('a-stop').onclick=function(){animPlaying=false;animTime=0;syncPlayBtn();draw();};",
      "var al=document.getElementById('a-loop');",
      "al.textContent='🔁 繰り返し：'+(animLoop?'ON':'OFF');",
      "al.onclick=function(){animLoop=!animLoop;al.textContent='🔁 繰り返し：'+(animLoop?'ON':'OFF');};",
      "document.getElementById('a-speed').onchange=function(){animSpeed=parseFloat(this.value)||1;};",
      "document.getElementById('a-time').oninput=function(){animPlaying=false;animTime=parseFloat(this.value)||0;draw();};}",
      "window.__viewer={draw:draw,state:function(){var cl=clipAt(animTime);return{yaw:yaw,pitch:pitch,dist:dist,pan:pan.slice(),count:count,animTime:animTime,animPlaying:animPlaying,animLoop:animLoop,factor:factorAt(animTime),clipValue:cl?cl.value:null,kind:ANIM?ANIM.kind||'parts':null};}};",
      "draw();",
      "if(ANIM&&animDur>0){animPlaying=true;animLast=0;if(typeof syncPlayBtn==='function')syncPlayBtn();requestAnimationFrame(animTick);}"
    ].join("\n");
    var legendBar = (animData && animData.legend)
      ? "<div style=\"position:absolute;right:12px;top:52px;z-index:3;width:170px;color:#e8eeff;" +
        "font-size:11px;text-shadow:0 1px 4px #000\"><div>" + escHtml(animData.legend.title || "") +
        "</div><div style=\"height:10px;border-radius:3px;background:linear-gradient(90deg," +
        "rgb(38,89,255),rgb(0,217,255),rgb(26,230,89),rgb(255,230,26),rgb(255,38,26))\"></div>" +
        "<div style=\"display:flex;justify-content:space-between\"><span>" +
        escHtml(animData.legend.min || "") + "</span><span>" +
        escHtml(animData.legend.max || "") + "</span></div></div>"
      : "";
    var animBar = animData
      ? "<div id=\"abar\" style=\"position:absolute;left:10px;bottom:44px;z-index:3;" +
        "display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:94vw\">" +
        "<button id=\"a-play\">▶ 再生</button><button id=\"a-stop\">■ 停止</button>" +
        "<button id=\"a-loop\">🔁 繰り返し</button>" +
        "<input type=\"range\" id=\"a-time\" min=\"0\" max=\"" + animData.duration +
        "\" step=\"0.01\" value=\"0\" style=\"width:180px\">" +
        "<span id=\"a-tlabel\" style=\"color:#e8eeff;font-size:12px\">0.00 / " +
        Number(animData.duration).toFixed(1) + " 秒</span>" +
        "<select id=\"a-speed\"><option value=\"0.25\">0.25倍</option>" +
        "<option value=\"0.5\">0.5倍</option><option value=\"1\"" +
        (animData.speed === 1 ? " selected" : "") + ">1倍</option>" +
        "<option value=\"2\">2倍</option><option value=\"4\">4倍</option></select></div>"
      : "";
    return viewerHead(title) +
      "<canvas id=\"cv\"></canvas>" +
      "<div id=\"bar\"><button id=\"b-fit\">全体表示</button><button id=\"b-front\">正面</button>" +
      "<button id=\"b-top\">上</button><button id=\"b-right\">右</button>" +
      "<button id=\"b-wire\">ワイヤーフレーム</button><button id=\"b-fs\">全画面</button></div>" +
      animBar + legendBar +
      viewerFoot(title, "ドラッグ：回転 ／ ホイール・ピンチ：拡大縮小 ／ 右ドラッグ・Shift+ドラッグ：移動") +
      "<script>" + js + "<\/script></body></html>";
  }
  function html2d(title, svg) {
    var js = [
      FS_JS,
      "var wrap=document.getElementById('wrap'),svg=wrap.querySelector('svg');",
      "svg.removeAttribute('style');svg.setAttribute('width','100%');svg.setAttribute('height','100%');",
      "var vb=svg.viewBox.baseVal,home={x:vb.x,y:vb.y,w:vb.width,h:vb.height};",
      "var cur={x:home.x,y:home.y,w:home.w,h:home.h};",
      "function apply(){svg.setAttribute('viewBox',cur.x+' '+cur.y+' '+cur.w+' '+cur.h);}",
      "function fit(){cur={x:home.x,y:home.y,w:home.w,h:home.h};apply();}",
      "function zoomAt(f,cx,cy){var r=wrap.getBoundingClientRect();",
      "var px=cur.x+(cx-r.left)/r.width*cur.w,py=cur.y+(cy-r.top)/r.height*cur.h;",
      "cur.w*=f;cur.h*=f;cur.x=px-(cx-r.left)/r.width*cur.w;cur.y=py-(cy-r.top)/r.height*cur.h;apply();}",
      "var drag=null,pointers={};",
      "wrap.addEventListener('pointerdown',function(e){wrap.setPointerCapture(e.pointerId);pointers[e.pointerId]=[e.clientX,e.clientY];drag={x:e.clientX,y:e.clientY};});",
      "wrap.addEventListener('pointermove',function(e){if(!drag)return;var prev=pointers[e.pointerId];pointers[e.pointerId]=[e.clientX,e.clientY];",
      "var ids=Object.keys(pointers),r=wrap.getBoundingClientRect();",
      "if(ids.length===2){var a=pointers[ids[0]],b=pointers[ids[1]],d=Math.hypot(a[0]-b[0],a[1]-b[1]);",
      "if(drag.pinch)zoomAt(drag.pinch/Math.max(1,d),(a[0]+b[0])/2,(a[1]+b[1])/2);drag.pinch=d;return;}",
      "if(!prev)return;cur.x-=(e.clientX-prev[0])/r.width*cur.w;cur.y-=(e.clientY-prev[1])/r.height*cur.h;apply();});",
      "function upEv(e){delete pointers[e.pointerId];if(!Object.keys(pointers).length)drag=null;}",
      "wrap.addEventListener('pointerup',upEv);wrap.addEventListener('pointercancel',upEv);",
      "wrap.addEventListener('wheel',function(e){e.preventDefault();zoomAt(e.deltaY>0?1.15:0.87,e.clientX,e.clientY);},{passive:false});",
      "document.getElementById('b-fit').onclick=fit;",
      "document.getElementById('b-in').onclick=function(){var r=wrap.getBoundingClientRect();zoomAt(0.7,r.left+r.width/2,r.top+r.height/2);};",
      "document.getElementById('b-out').onclick=function(){var r=wrap.getBoundingClientRect();zoomAt(1.4,r.left+r.width/2,r.top+r.height/2);};",
      "document.getElementById('b-fs').onclick=toggleFs;",
      "window.__viewer={fit:fit,state:function(){return{x:cur.x,y:cur.y,w:cur.w,h:cur.h};}};",
      "apply();"
    ].join("\n");
    return viewerHead(title) +
      "<div id=\"wrap\" style=\"position:absolute;inset:0;touch-action:none;cursor:grab\">" + svg + "</div>" +
      "<div id=\"bar\"><button id=\"b-fit\">全体表示</button><button id=\"b-in\">拡大</button>" +
      "<button id=\"b-out\">縮小</button><button id=\"b-fs\">全画面</button></div>" +
      viewerFoot(title, "ドラッグ：移動 ／ ホイール・ピンチ：拡大縮小") +
      "<script>" + js + "<\/script></body></html>";
  }
  window.__okHtmlExport = {
    download3d: function (title, bodies, filename) {
      downloadHtml(html3d(title, bodies), filename || "zokei-3d-viewer.html");
    },
    download2d: function (title, svg, filename) {
      downloadHtml(html2d(title, svg), filename || "zokei-2d-viewer.html");
    },
    downloadAnim: function (title, bodies, animData, filename) {
      downloadHtml(html3d(title, bodies, animData), filename || "zokei-animation.html");
    },
    build3d: html3d, build2d: html2d
  };
  /* ---------- アニメーション（3D / 3D B-Rep） ---------- */
  var anim = { duration: 4, tracks: {}, playing: false, loop: false, speed: 1,
    time: 0, raf: 0, lastTs: 0, lastApply: 0, base: {} };
  function animMode() {
    if (/\/brep\//.test(location.pathname)) return "brep";
    if (/\/3d\//.test(location.pathname)) return "3d";
    return "";
  }
  function animBodies() {
    if (animMode() === "3d" && typeof getTopLevelBodies === "function")
      return getTopLevelBodies().filter(function (n) { return n.visible !== false; })
        .map(function (n) { return { id: n.id, name: n.name }; });
    if (animMode() === "brep" && window.__brepTest)
      return window.__brepTest.getProject().bodies
        .filter(function (b) { return !b.hidden; })
        .map(function (b) { return { id: b.id, name: b.name }; });
    return [];
  }
  function animCenter(id) {
    if (anim.base[id] && anim.base[id].center) return anim.base[id].center;
    var mn = [1e18, 1e18, 1e18], mx = [-1e18, -1e18, -1e18], found = false;
    function eat(x, y, z) {
      found = true;
      var q = [x, y, z];
      for (var k = 0; k < 3; k++) {
        if (q[k] < mn[k]) mn[k] = q[k];
        if (q[k] > mx[k]) mx[k] = q[k];
      }
    }
    if (animMode() === "3d" && typeof getTopLevelBodies === "function") {
      var node = getTopLevelBodies().find(function (n) { return n.id === id; });
      if (node && node.mesh) {
        node.mesh.updateWorldMatrix(true, true);
        var v = new Vector3();
        node.mesh.traverse(function (obj) {
          if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes.position) return;
          if (obj.userData && obj.userData.femOverlay) return;
          var pos = obj.geometry.attributes.position;
          for (var i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            eat(v.x, v.y, v.z);
          }
        });
      }
    } else if (animMode() === "brep" && window.__brepTest) {
      var r = window.__brepTest.results()[id];
      if (r && r.mesh && r.mesh.vertices) {
        var a = r.mesh.vertices;
        for (var j = 0; j + 2 < a.length; j += 3) eat(a[j], a[j + 1], a[j + 2]);
      }
    }
    if (!found) return [0, 0, 0];
    return [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  }
  function animPoseAt(id, t) {
    var tr = anim.tracks[id];
    if (!tr || !tr.keys.length) return { pos: [0, 0, 0], rot: [0, 0, 0] };
    var keys = tr.keys;
    if (t <= keys[0].t) return keys[0];
    if (t >= keys[keys.length - 1].t) return keys[keys.length - 1];
    for (var i = 0; i + 1 < keys.length; i++) {
      if (t >= keys[i].t && t <= keys[i + 1].t) {
        var f = (t - keys[i].t) / Math.max(0.0001, keys[i + 1].t - keys[i].t);
        function mix(a, b) {
          return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f,
            a[2] + (b[2] - a[2]) * f];
        }
        return { pos: mix(keys[i].pos, keys[i + 1].pos),
          rot: mix(keys[i].rot, keys[i + 1].rot) };
      }
    }
    return keys[keys.length - 1];
  }
  function animRotMatrix(rotDeg) {
    var r = rotDeg.map(function (d) { return d * Math.PI / 180; });
    var cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]),
      sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
    /* R = Rz * Ry * Rx */
    return [
      [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
      [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
      [-sy, cy * sx, cy * cx]
    ];
  }
  function animApply(t, force) {
    anim.time = t;
    var now = performance.now();
    if (animMode() === "brep" && !force && now - anim.lastApply < 120) return;
    if (animMode() === "brep" && !force) {
      var busy = document.getElementById("busy");
      if (busy && busy.offsetParent !== null &&
          getComputedStyle(busy).display !== "none") return;
    }
    anim.lastApply = now;
    Object.keys(anim.tracks).forEach(function (id) {
      var pose = animPoseAt(id, t);
      if (!anim.base[id]) anim.base[id] = { center: animCenter(id) };
      var c = anim.base[id].center, R = animRotMatrix(pose.rot);
      var rc = [0, 1, 2].map(function (i) {
        return R[i][0] * c[0] + R[i][1] * c[1] + R[i][2] * c[2];
      });
      var trans = [0, 1, 2].map(function (i) { return pose.pos[i] + c[i] - rc[i]; });
      if (animMode() === "3d" && typeof getTopLevelBodies === "function") {
        var node = getTopLevelBodies().find(function (n) { return n.id === id; });
        if (!node || !node.mesh) return;
        if (!anim.base[id].matrix) {
          node.mesh.updateWorldMatrix(true, false);
          anim.base[id].matrix = node.mesh.matrixWorld.clone();
          anim.base[id].parentInv = node.mesh.parent
            ? new Matrix4().copy(node.mesh.parent.matrixWorld).invert()
            : new Matrix4();
        }
        var m = new Matrix4().set(
          R[0][0], R[0][1], R[0][2], trans[0],
          R[1][0], R[1][1], R[1][2], trans[1],
          R[2][0], R[2][1], R[2][2], trans[2],
          0, 0, 0, 1);
        var world = m.multiply(anim.base[id].matrix);
        var local = new Matrix4().multiplyMatrices(anim.base[id].parentInv, world);
        local.decompose(node.mesh.position, node.mesh.quaternion, node.mesh.scale);
      } else if (animMode() === "brep" && window.__brepTest) {
        var pr = window.__brepTest.getProject();
        var body = pr.bodies.find(function (b) { return b.id === id; });
        if (!body) return;
        var feat = body.features.find(function (f) { return f.id === "anim-" + id; });
        if (!feat) {
          feat = { id: "anim-" + id, type: "transform", name: "アニメーション",
            suppressed: false, translate: [0, 0, 0], rotate: [0, 0, 0] };
          body.features.push(feat);
        }
        feat.translate = trans;
        feat.rotate = pose.rot.slice();
        window.__brepTest.setProject(pr);
      }
    });
    if (animMode() === "brep" && window.__brepTest &&
        Object.keys(anim.tracks).length) window.__brepTest.rebuild();
    var slider = document.getElementById("ok-anim-time");
    var label = document.getElementById("ok-anim-tlabel");
    if (slider) slider.value = String(t);
    if (label) label.textContent = t.toFixed(2) + " / " + anim.duration.toFixed(1) + " 秒";
  }
  function animReset() {
    animStop();
    if (animMode() === "3d" && typeof getTopLevelBodies === "function") {
      Object.keys(anim.base).forEach(function (id) {
        var node = getTopLevelBodies().find(function (n) { return n.id === id; });
        if (node && node.mesh && anim.base[id].matrix) {
          var local = new Matrix4().multiplyMatrices(
            anim.base[id].parentInv, anim.base[id].matrix);
          local.decompose(node.mesh.position, node.mesh.quaternion, node.mesh.scale);
        }
      });
    }
    if (animMode() === "brep" && window.__brepTest) {
      var pr = window.__brepTest.getProject(), changed = false;
      pr.bodies.forEach(function (b) {
        var n = b.features.length;
        b.features = b.features.filter(function (f) { return f.id !== "anim-" + b.id; });
        if (b.features.length !== n) changed = true;
      });
      if (changed) { window.__brepTest.setProject(pr); window.__brepTest.rebuild(); }
    }
    anim.base = {};
    anim.time = 0;
    var slider = document.getElementById("ok-anim-time");
    if (slider) slider.value = "0";
    var label = document.getElementById("ok-anim-tlabel");
    if (label) label.textContent = "0.00 / " + anim.duration.toFixed(1) + " 秒";
  }
  function animTick(ts) {
    if (!anim.playing) return;
    if (!anim.lastTs) anim.lastTs = ts;
    var dt = (ts - anim.lastTs) / 1000 * anim.speed;
    anim.lastTs = ts;
    var t = anim.time + dt;
    if (t >= anim.duration) {
      if (anim.loop) t = t % anim.duration;
      else { animApply(anim.duration, true); animStop(); return; }
    }
    animApply(t);
    anim.raf = requestAnimationFrame(animTick);
  }
  function animPlay() {
    if (!Object.keys(anim.tracks).length) { animStatus("先に部品の動きを記録してください"); return; }
    if (anim.time >= anim.duration) anim.time = 0;
    anim.playing = true; anim.lastTs = 0;
    anim.raf = requestAnimationFrame(animTick);
    animStatus("再生中" + (anim.loop ? "（繰り返し）" : ""));
  }
  function animStop() {
    anim.playing = false;
    if (anim.raf) cancelAnimationFrame(anim.raf);
    anim.raf = 0;
  }
  function animStatus(msg) {
    var st = document.getElementById("ok-anim-status");
    if (st) st.textContent = msg;
  }
  function animCollectBodies() {
    var out = [];
    if (animMode() === "3d" && typeof getTopLevelBodies === "function") {
      getTopLevelBodies().forEach(function (node) {
        if (node.visible === false || !node.mesh) return;
        node.mesh.updateWorldMatrix(true, true);
        var base = anim.base[node.id] && anim.base[node.id].matrix;
        /* 記録前の姿勢に戻して書き出す（グループ部品は子メッシュ全部） */
        var savedLocal = null;
        if (base) {
          savedLocal = { p: node.mesh.position.clone(),
            q: node.mesh.quaternion.clone(), s: node.mesh.scale.clone() };
          var local0 = new Matrix4().multiplyMatrices(
            anim.base[node.id].parentInv, base);
          local0.decompose(node.mesh.position, node.mesh.quaternion, node.mesh.scale);
          node.mesh.updateWorldMatrix(true, true);
        }
        var arr = [], v = new Vector3(), col = "#5b8def";
        node.mesh.traverse(function (obj) {
          if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes.position) return;
          if (obj.userData && obj.userData.femOverlay) return;
          if (obj.visible === false) return;
          var geo = obj.geometry.index
            ? obj.geometry.toNonIndexed() : obj.geometry;
          var pos = geo.attributes.position;
          for (var i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            arr.push(Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100,
              Math.round(v.z * 100) / 100);
          }
          var m0 = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (m0 && m0.color) col = "#" + m0.color.getHexString();
        });
        if (savedLocal) {
          node.mesh.position.copy(savedLocal.p);
          node.mesh.quaternion.copy(savedLocal.q);
          node.mesh.scale.copy(savedLocal.s);
          node.mesh.updateWorldMatrix(true, true);
        }
        if (arr.length)
          out.push({ id: node.id, name: node.name, color: col, positions: arr,
            center: animCenter(node.id) });
      });
    } else if (animMode() === "brep" && window.__brepTest) {
      var pr = window.__brepTest.getProject(), res = window.__brepTest.results();
      pr.bodies.forEach(function (body) {
        if (body.hidden) return;
        var r = res[body.id];
        if (!r || !r.mesh || !r.mesh.vertices) return;
        var idx = r.mesh.indices || [], verts = r.mesh.vertices, arr = [];
        for (var i = 0; i < idx.length; i++) {
          var vi = idx[i] * 3;
          arr.push(Math.round(verts[vi] * 100) / 100,
            Math.round(verts[vi + 1] * 100) / 100,
            Math.round(verts[vi + 2] * 100) / 100);
        }
        out.push({ id: body.id, name: body.name,
          color: body.color || "#5b8def", positions: arr,
          center: animCenter(body.id) });
      });
    }
    return out;
  }
  function animExportHtml() {
    try {
      if (!Object.keys(anim.tracks).length) {
        animOpen();
        animStatus("先に部品の動きを記録してください（開始位置・終了位置を記録）");
        return false;
      }
      var bodies = animCollectBodies();
      if (!bodies.length) {
        animOpen();
        animStatus("書き出す立体がありません（表示中の部品を確認してください）");
        return false;
      }
      window.__okHtmlExport.downloadAnim("造形職人 アニメーション", bodies,
        { kind: "parts", duration: anim.duration, loop: anim.loop,
          speed: anim.speed, tracks: anim.tracks }, "zokei-animation.html");
      animStatus("アニメーションHTMLを書き出しました（ダウンロードを確認してください）");
      return true;
    } catch (e) {
      animOpen();
      animStatus("書き出しに失敗しました：" + (e && e.message ? e.message : e));
      return false;
    }
  }
  function animPanelVisible() {
    var d = document.getElementById("ok-anim-panel");
    return !!(d && d.style.display !== "none" &&
      getComputedStyle(d).display !== "none");
  }
  function animClose() {
    animStop();
    var d = document.getElementById("ok-anim-panel");
    if (d) d.style.display = "none";
  }
  function animToggle() {
    if (animPanelVisible()) { animClose(); return false; }
    animOpen();
    return true;
  }
  function animRefreshPanel() {
    var sel = document.getElementById("ok-anim-body");
    if (!sel) return;
    var cur = sel.value;
    sel.innerHTML = "";
    animBodies().forEach(function (b) {
      var o = document.createElement("option");
      o.value = b.id; o.textContent = b.name;
      sel.appendChild(o);
    });
    if (cur) sel.value = cur;
    var list = document.getElementById("ok-anim-list");
    if (list) {
      var rows = [];
      Object.keys(anim.tracks).forEach(function (id) {
        anim.tracks[id].keys.forEach(function (k) {
          rows.push(anim.tracks[id].name + " " + k.t.toFixed(1) + "秒 移動(" +
            k.pos.join(",") + ") 回転(" + k.rot.join(",") + ")");
        });
      });
      list.textContent = rows.length ? rows.join("\n") : "まだ動きが記録されていません";
    }
  }
  function animRecordKey(t) {
    var sel = document.getElementById("ok-anim-body");
    if (!sel || !sel.value) { animStatus("部品がありません"); return; }
    function num(id) {
      var e = document.getElementById(id);
      return e ? (parseFloat(e.value) || 0) : 0;
    }
    var id = sel.value;
    var name = sel.options[sel.selectedIndex].textContent;
    if (!anim.tracks[id]) anim.tracks[id] = { name: name, keys: [] };
    anim.tracks[id].name = name;
    anim.tracks[id].keys = anim.tracks[id].keys.filter(function (k) {
      return Math.abs(k.t - t) > 0.001;
    });
    anim.tracks[id].keys.push({ t: t,
      pos: [num("ok-anim-px"), num("ok-anim-py"), num("ok-anim-pz")],
      rot: [num("ok-anim-rx"), num("ok-anim-ry"), num("ok-anim-rz")] });
    anim.tracks[id].keys.sort(function (a, b) { return a.t - b.t; });
    animRefreshPanel();
    animStatus(name + " の " + t.toFixed(1) + " 秒の位置を記録しました");
    animApply(t, true);
  }
  function animOpen() {
    if (!animMode()) return;
    var old = document.getElementById("ok-anim-panel");
    if (old) { old.style.display = ""; animRefreshPanel(); return; }
    var d = document.createElement("div");
    d.id = "ok-anim-panel";
    d.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:100001;" +
      "width:min(430px,94vw);max-height:88vh;overflow:auto;padding:12px 14px;" +
      "background:var(--ok-panel,#101830);color:var(--ok-text,#e8eeff);" +
      "border:1px solid var(--ok-accent,#4da3ff);border-radius:12px;" +
      "box-shadow:0 10px 34px rgba(0,0,0,.5);font-size:13px;line-height:1.6";
    function inp(id, val, w) {
      return "<input type='number' id='" + id + "' value='" + val +
        "' step='any' style='width:" + (w || 58) + "px'>";
    }
    d.innerHTML =
      "<style>#ok-anim-panel button{background:#1d2b52!important;color:#ffffff!important;" +
      "border:1.5px solid #6ea8ff!important;border-radius:8px!important;padding:7px 12px!important;" +
      "font-size:13px!important;font-weight:700!important;cursor:pointer!important;line-height:1.3!important}" +
      "#ok-anim-panel button:hover{background:#2a3f74!important}" +
      "#ok-anim-panel input,#ok-anim-panel select{background:#0e1734!important;color:#ffffff!important;" +
      "border:1.5px solid #6ea8ff!important;border-radius:6px!important;padding:5px 6px!important;font-size:13px!important}" +
      "#ok-anim-panel #ok-anim-html{background:#16a34a!important;border-color:#4ade80!important;" +
      "font-size:15px!important;padding:10px 18px!important}" +
      "#ok-anim-panel #ok-anim-close,#ok-anim-panel #ok-anim-x{background:#7f1d1d!important;" +
      "border-color:#f87171!important}</style>" +
      "<div style='display:flex;align-items:center;gap:8px'>" +
      "<b style='font-size:16px;flex:1'>アニメーション（部品を動かす）</b>" +
      "<button type='button' id='ok-anim-x' title='閉じる'>✕ 閉じる</button></div>" +
      "<div>部品ごとに、開始位置・終了位置（移動mm・回転度）を記録すると、" +
      "間をなめらかに動かして再生します。記録したら下の緑の" +
      "「HTMLで書き出す」を押してください。メニューをもう一度押すと閉じます。</div>" +
      "<div style='margin:6px 0'>部品 <select id='ok-anim-body' style='max-width:240px'></select> " +
      "<button type='button' id='ok-anim-refresh'>部品を更新</button></div>" +
      "<div>移動 X" + inp("ok-anim-px", 0) + " Y" + inp("ok-anim-py", 0) +
      " Z" + inp("ok-anim-pz", 0) + " mm</div>" +
      "<div>回転 X" + inp("ok-anim-rx", 0) + " Y" + inp("ok-anim-ry", 0) +
      " Z" + inp("ok-anim-rz", 0) + " 度</div>" +
      "<div style='margin:6px 0'><button type='button' id='ok-anim-start'>開始位置を記録</button> " +
      "<button type='button' id='ok-anim-end'>終了位置を記録</button> " +
      "<button type='button' id='ok-anim-key'>この時刻に記録</button></div>" +
      "<div>全体の長さ " + inp("ok-anim-dur", anim.duration, 52) + " 秒　速度 " +
      "<select id='ok-anim-speed'><option value='0.25'>0.25倍</option>" +
      "<option value='0.5'>0.5倍</option><option value='1' selected>1倍</option>" +
      "<option value='2'>2倍</option><option value='4'>4倍</option></select></div>" +
      "<div style='margin:6px 0'><input type='range' id='ok-anim-time' min='0' " +
      "max='" + anim.duration + "' step='0.01' value='0' style='width:70%'> " +
      "<span id='ok-anim-tlabel'>0.00 / " + anim.duration.toFixed(1) + " 秒</span></div>" +
      "<div style='display:flex;gap:6px;flex-wrap:wrap'>" +
      "<button type='button' id='ok-anim-play'>▶ 再生</button>" +
      "<button type='button' id='ok-anim-stop'>■ 停止</button>" +
      "<button type='button' id='ok-anim-loop'>🔁 繰り返し：OFF</button>" +
      "<button type='button' id='ok-anim-reset'>最初に戻す</button>" +
      "<button type='button' id='ok-anim-html'>HTMLで書き出す</button>" +
      "<button type='button' id='ok-anim-save'>動きを保存</button>" +
      "<button type='button' id='ok-anim-load'>動きを読込</button>" +
      "<button type='button' id='ok-anim-clear'>動きを消去</button>" +
      "<button type='button' id='ok-anim-close'>閉じる</button></div>" +
      "<div id='ok-anim-status' style='margin:8px 0;font-weight:700;background:#0e1734;" +
      "border:1px solid #6ea8ff;border-radius:8px;padding:7px 10px;min-height:20px'></div>" +
      "<pre id='ok-anim-list' style='white-space:pre-wrap;margin:0;font-size:12px'></pre>" +
      "<input type='file' id='ok-anim-file' accept='.json' style='display:none'>";
    document.body.appendChild(d);
    function q(id) { return d.querySelector("#" + id); }
    q("ok-anim-refresh").addEventListener("click", animRefreshPanel);
    q("ok-anim-start").addEventListener("click", function () { animRecordKey(0); });
    q("ok-anim-end").addEventListener("click", function () {
      animRecordKey(anim.duration);
    });
    q("ok-anim-key").addEventListener("click", function () {
      animRecordKey(parseFloat(q("ok-anim-time").value) || 0);
    });
    q("ok-anim-dur").addEventListener("change", function () {
      anim.duration = Math.max(0.1, parseFloat(this.value) || 4);
      q("ok-anim-time").max = String(anim.duration);
      animApply(Math.min(anim.time, anim.duration), true);
    });
    q("ok-anim-speed").addEventListener("change", function () {
      anim.speed = parseFloat(this.value) || 1;
    });
    q("ok-anim-time").addEventListener("input", function () {
      animStop();
      animApply(parseFloat(this.value) || 0, true);
    });
    q("ok-anim-play").addEventListener("click", animPlay);
    q("ok-anim-stop").addEventListener("click", function () {
      animStop(); animStatus("停止しました");
    });
    q("ok-anim-loop").addEventListener("click", function () {
      anim.loop = !anim.loop;
      this.textContent = "🔁 繰り返し：" + (anim.loop ? "ON" : "OFF");
      animStatus("繰り返し" + (anim.loop ? "ON" : "OFF"));
    });
    q("ok-anim-reset").addEventListener("click", function () {
      animReset(); animStatus("最初の位置に戻しました");
    });
    q("ok-anim-html").addEventListener("click", animExportHtml);
    q("ok-anim-clear").addEventListener("click", function () {
      animReset(); anim.tracks = {}; animRefreshPanel();
      animStatus("動きを消去しました");
    });
    q("ok-anim-close").addEventListener("click", animClose);
    q("ok-anim-x").addEventListener("click", animClose);
    q("ok-anim-save").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify({ app: "zokei-animation", version: 1,
        duration: anim.duration, loop: anim.loop, speed: anim.speed,
        tracks: anim.tracks }, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "zokei-animation.json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
    var file = q("ok-anim-file");
    q("ok-anim-load").addEventListener("click", function () { file.click(); });
    file.addEventListener("change", function () {
      if (!file.files.length) return;
      file.files[0].text().then(function (txt) {
        var data = JSON.parse(txt);
        anim.duration = data.duration || 4;
        anim.loop = !!data.loop;
        anim.speed = data.speed || 1;
        anim.tracks = data.tracks || {};
        q("ok-anim-dur").value = String(anim.duration);
        q("ok-anim-time").max = String(anim.duration);
        q("ok-anim-loop").textContent =
          "🔁 繰り返し：" + (anim.loop ? "ON" : "OFF");
        anim.base = {};
        animRefreshPanel();
        animApply(0, true);
        animStatus("動きを読み込みました");
      }).catch(function () { animStatus("読み込めませんでした"); });
    });
    animRefreshPanel();
  }
  window.__okAnimator = {
    open: animOpen, close: animClose, toggle: animToggle,
    panelVisible: animPanelVisible,
    play: animPlay, stop: animStop, reset: animReset,
    apply: animApply, exportHtml: animExportHtml,
    collectBodies: animCollectBodies,
    state: function () {
      return { duration: anim.duration, loop: anim.loop, speed: anim.speed,
        time: anim.time, playing: anim.playing,
        tracks: JSON.parse(JSON.stringify(anim.tracks)) };
    },
    setTracks: function (duration, tracks) {
      anim.duration = duration; anim.tracks = tracks; anim.base = {};
      animRefreshPanel();
    }
  };
  var panel = null;
  function openSettings(anchor) {
    if (panel) { panel.remove(); panel = null; return; }
    var br = anchor ? anchor.getBoundingClientRect() : { left: 8, bottom: 60 };
    var cols = window.innerWidth > 1050 ? 3 : 2;
    panel = el("div",
      "position:fixed;left:50%;transform:translateX(-50%);" +
      "top:8px;z-index:100001;width:min(1120px,97vw);column-count:" + cols + ";column-gap:28px;" +
      "max-height:calc(100vh - 16px);overflow-y:auto;background:var(--ok-panel,#101830);color:var(--ok-text,#e8eeff);" +
      "border:1px solid var(--ok-accent,#4da3ff);border-radius:14px;padding:14px 16px;" +
      "box-shadow:0 10px 36px rgba(0,0,0,.5);font-size:13px;line-height:1.6");
    panel.id = "ok-settings-panel";
    function reopen() { var a = anchor; panel.remove(); panel = null; openSettings(a); }
    function section(t) {
      var h = el("div", "font-size:14px;font-weight:700;margin:14px 0 6px;" +
        "border-bottom:1px solid var(--ok-border,#2b3a63);padding-bottom:4px;break-after:avoid", t);
      panel.appendChild(h); return h;
    }
    panel.appendChild(el("div", "font-size:16px;font-weight:700;column-span:all", "⚙ 設定"));
    panel.appendChild(el("div", "color:var(--ok-muted,#8498c4);font-size:11.5px",
      "設定は保存され、2D・3D・3D B-Rep・入口で共通に効きます。"));

    /* 画面（テーマ・各色） */
    section("画面（テーマ・各色）");
    var modeRow = el("div", "display:flex;gap:8px;margin-bottom:8px");
    [["dark", "🌙 ダーク（現在の色）"], ["light", "☀ ライト（明るい色）"]].forEach(function (pair) {
      var b = el("button", BTN_CSS + ";flex:1", pair[1]);
      b.dataset.mode = pair[0];
      if (state.mode === pair[0]) {
        b.style.background = "var(--ok-accent,#4da3ff)"; b.style.color = "#fff"; b.style.fontWeight = "700";
      }
      b.onclick = function () { window.__okTheme.setMode(pair[0]); reopen(); };
      modeRow.appendChild(b);
    });
    panel.appendChild(modeRow);
    var colors = effective();
    FIELDS.forEach(function (f) {
      var row = el("div",
        "display:flex;align-items:center;gap:10px;padding:3px 0;border-bottom:1px solid var(--ok-border,#2b3a63)");
      var inp = document.createElement("input");
      inp.type = "color"; inp.value = colors[f[0]]; inp.dataset.colorKey = f[0];
      inp.style.cssText = "width:52px;height:28px;border:none;background:none;cursor:pointer;padding:0";
      var val = el("span", "font-family:monospace;font-size:11px;color:var(--ok-muted,#8498c4)", colors[f[0]]);
      inp.oninput = function () { window.__okTheme.setColor(f[0], inp.value); val.textContent = inp.value; };
      row.append(el("label", "flex:1", f[1]), val, inp);
      panel.appendChild(row);
    });
    var themeReset = el("button", BTN_CSS + ";margin-top:8px", "画面の色を初期値に戻す");
    themeReset.id = "ok-theme-reset";
    themeReset.onclick = function () { window.__okTheme.reset(); reopen(); };
    panel.appendChild(themeReset);

    /* マウスボタン割り当て */
    section("マウスボタン割り当て");
    panel.appendChild(el("div", "color:var(--ok-muted,#8498c4);font-size:11.5px;margin-bottom:4px",
      "初期設定はトラックボール（ホイール押し込みなし）で全部操作できます。"));
    MOUSE_FIELDS.forEach(function (f) {
      var row = el("div",
        "display:flex;align-items:center;gap:10px;padding:3px 0;border-bottom:1px solid var(--ok-border,#2b3a63)");
      var sel = document.createElement("select");
      sel.dataset.mouseKey = f[0];
      sel.style.cssText = "padding:4px;border-radius:6px;border:1px solid var(--ok-border,#33477a);" +
        "background:var(--ok-input,#0e1734);color:var(--ok-text,#e8eeff);font-size:12.5px";
      MOUSE_ACTIONS.forEach(function (a) {
        var o = document.createElement("option");
        o.value = a[0]; o.textContent = a[1];
        if (mouseState[f[0]] === a[0]) o.selected = true;
        sel.appendChild(o);
      });
      sel.onchange = function () { window.__okMouse.set(f[0], sel.value); };
      row.append(el("label", "flex:1", f[1]), sel);
      panel.appendChild(row);
    });
    var mouseReset = el("button", BTN_CSS + ";margin-top:8px", "マウス割り当てを初期値に戻す");
    mouseReset.id = "ok-mouse-reset";
    mouseReset.onclick = function () { window.__okMouse.reset(); reopen(); };
    panel.appendChild(mouseReset);

    /* キー割り当て */
    section("キー割り当て");
    var warn = el("div", "color:#ff7b7b;font-size:12px;min-height:18px", "");
    warn.id = "ok-keys-warn";
    panel.appendChild(warn);
    panel.appendChild(el("div", "color:var(--ok-muted,#8498c4);font-size:11.5px;margin-bottom:4px",
      "変更したいキーのボタンを押してから、新しいキーを押してください。競合する場合は警告が出て変更されません。"));
    KEY_FIELDS.forEach(function (f) {
      var row = el("div",
        "display:flex;align-items:center;gap:10px;padding:3px 0;border-bottom:1px solid var(--ok-border,#2b3a63)");
      var kb = el("button", BTN_CSS + ";min-width:96px;font-family:monospace", keysState[f[0]]);
      kb.dataset.keyAction = f[0];
      kb.onclick = function () {
        kb.textContent = "キーを押して…";
        warn.textContent = "";
        function capture(e) {
          e.preventDefault(); e.stopPropagation();
          if (["Control", "Alt", "Shift", "Meta"].indexOf(e.key) >= 0) return;
          document.removeEventListener("keydown", capture, true);
          var combo = window.__okKeys.comboOf(e);
          var err = window.__okKeys.set(f[0], combo);
          if (err) { warn.textContent = "⚠ " + err; kb.textContent = keysState[f[0]]; }
          else kb.textContent = combo;
        }
        document.addEventListener("keydown", capture, true);
      };
      row.append(el("label", "flex:1", f[1]), kb);
      panel.appendChild(row);
    });
    var keysReset = el("button", BTN_CSS + ";margin-top:8px", "キー割り当てを初期値に戻す");
    keysReset.id = "ok-keys-reset";
    keysReset.onclick = function () { window.__okKeys.reset(); reopen(); };
    panel.appendChild(keysReset);

    /* 案内 */
    section("案内");
    var guideRow = el("label",
      "display:flex;align-items:center;gap:8px;padding:3px 0;cursor:pointer");
    var guideChk = document.createElement("input");
    guideChk.type = "checkbox"; guideChk.id = "ok-start-guide-hide";
    guideChk.checked = window.__okStartGuide.hidden();
    guideChk.onchange = function () { window.__okStartGuide.setHidden(guideChk.checked); };
    guideRow.append(guideChk,
      el("span", "", "「はじめ方」の案内を次回から表示しない"));
    panel.appendChild(guideRow);
    var guideShow = el("button", BTN_CSS + ";margin-top:8px", "「はじめ方」の案内を今すぐ表示");
    guideShow.id = "ok-start-guide-show";
    guideShow.onclick = function () {
      window.__okStartGuide.setHidden(false);
      guideChk.checked = false;
      panel.remove(); panel = null;
      if (typeof window.__showStartGuide === "function") window.__showStartGuide();
    };
    panel.appendChild(guideShow);

    var close = el("button", BTN_CSS + ";display:block;width:100%;margin-top:14px;column-span:all;position:sticky;bottom:0;" +
      "padding:10px;font-size:14px;font-weight:700;background:var(--ok-accent,#4da3ff);color:#fff;z-index:2", "閉じる");
    close.onclick = function () { panel.remove(); panel = null; };
    panel.appendChild(close);
    document.body.appendChild(panel);
  }
  window.__okSettings = { open: function () { openSettings(null); } };

  /* 2Dの下メニュー（コマンドバー・スナップバー）も他と同じ考え方で色分け */
  function colorize2dBottom() {
    if (!/\/2d\//.test(location.pathname)) return;
    var CAT = {
      XL: "#ec4899", H: "#ec4899", V: "#ec4899", CL: "#ec4899",
      DIM: "#06b6d4", LD: "#06b6d4", RD: "#06b6d4", DD: "#06b6d4", AREA: "#06b6d4",
      HATCH: "#8b5cf6", BLOCK: "#8b5cf6", INSERT: "#8b5cf6", XP: "#8b5cf6",
      CN: "#f59e0b", F: "#f59e0b", CH: "#f59e0b",
      TR: "#f43f5e", BR: "#f43f5e",
      SC: "#10b981", AR: "#10b981", O: "#10b981"
    };
    document.querySelectorAll("#cmdQuickBar .chip-btn").forEach(function (b) {
      var c = CAT[b.dataset.cmd] ||
        (b.id === "btnClearXlines" ? "#f43f5e" :
         (b.id === "btnRecentFiles" || b.id === "btnCompare") ? "#f59e0b" : null);
      if (!c) return;
      b.style.setProperty("color", c, "important");
      b.style.setProperty("border-color", c, "important");
      b.style.setProperty("border-left", "4px solid " + c, "important");
      b.style.setProperty("font-weight", "700", "important");
    });
    var ST = { togJwMode: "#22c55e", togGrid: "#ec4899", togSnapGrid: "#06b6d4",
      togOrthoBtn: "#3b82f6", snapEndpoint: "#06b6d4", snapMidpoint: "#06b6d4",
      snapCenter: "#06b6d4", snapIntersection: "#06b6d4" };
    Object.keys(ST).forEach(function (id) {
      var b = document.getElementById(id);
      if (!b) return;
      b.style.setProperty("color", ST[id], "important");
      b.style.setProperty("border-color", ST[id], "important");
      b.style.setProperty("border-left", "4px solid " + ST[id], "important");
      b.style.setProperty("font-weight", "700", "important");
    });
  }
  function buildUI() {
    if (!document.getElementById("ok-ribbon-height-css")) {
      var st = document.createElement("style");
      st.id = "ok-ribbon-height-css";
      st.textContent =
        ".ok-ribbon button,[class*=ribbon] button{height:56px;min-height:56px;box-sizing:border-box}" +
        ".ok-ribbon .chip-btn,.ok-ribbon .view-style-btn{display:inline-flex;align-items:center;justify-content:center}";
      document.head.appendChild(st);
    }
    colorize2dBottom();
    if (document.getElementById("ok-fullscreen-btn")) return;
    /* 全画面ボタンは一番上のやり直しボタンの横（入口は右上） */
    var fsBtn = el("button", BTN_CSS, "全画面");
    fsBtn.id = "ok-fullscreen-btn";
    fsBtn.title = "全画面表示の切り替え";
    fsBtn.onclick = toggleFullscreen;
    document.addEventListener("fullscreenchange", function () {
      fsBtn.textContent = document.fullscreenElement ? "全画面解除" : "全画面";
      window.dispatchEvent(new Event("resize"));
    });
    document.addEventListener("webkitfullscreenchange", function () {
      fsBtn.textContent = document.webkitFullscreenElement ? "全画面解除" : "全画面";
      window.dispatchEvent(new Event("resize"));
    });
    var redo = document.getElementById("qat-redo") ||
      document.getElementById("btnRedo") || document.getElementById("btn-redo");
    var isEntrance = !redo && !document.querySelector(".ok-tabs, #tabs");
    if (redo && redo.parentNode) {
      fsBtn.style.marginLeft = "6px";
      redo.parentNode.insertBefore(fsBtn, redo.nextSibling);
      setTimeout(function () {
        var r = fsBtn.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return;
        var topRedo = null;
        document.querySelectorAll("button").forEach(function (b) {
          var br = b.getBoundingClientRect();
          if (!topRedo && br.y < 60 && br.width > 0 &&
              ((b.title || "").indexOf("やり直") >= 0 || b.textContent.indexOf("やり直") >= 0))
            topRedo = b;
        });
        if (topRedo && topRedo.parentNode)
          topRedo.parentNode.insertBefore(fsBtn, topRedo.nextSibling);
      }, 900);
    } else if (isEntrance) {
      var bar = document.querySelector(".ok-titlebar, header, .topbar");
      var setBtnE = el("button", BTN_CSS, "⚙ 設定");
      setBtnE.id = "ok-settings-btn";
      setBtnE.onclick = function () { openSettings(setBtnE); };
      if (bar) {
        setBtnE.style.marginLeft = "auto"; fsBtn.style.marginLeft = "6px";
        bar.append(setBtnE, fsBtn);
      } else {
        var wrapE = el("div", "position:fixed;right:10px;top:10px;z-index:100000;display:flex;gap:6px");
        wrapE.append(setBtnE, fsBtn);
        document.body.appendChild(wrapE);
      }
    }

    /* 設定は設定メニューの中（設定タブ）に入れる */

    /* デモボタン（設定の左。設定・共有・ヘルプの並びを崩さない）／skpボタン（ホームの開くと保存の間） */
    function runDemo() {
      var ids = ["mBtnDemo", "mobile-btn-demo", "btn-demo-reset", "btnNx2Demo"];
      for (var i = 0; i < ids.length; i++) {
        var b = document.getElementById(ids[i]);
        if (b) { b.click(); return; }
      }
      /* B-Rep等: 学習タブのサンプル作品を開く */
      var tabs = document.querySelectorAll(".ok-tabs button, #tabs button");
      for (var j = 0; j < tabs.length; j++)
        if (tabs[j].textContent.trim() === "学習") { tabs[j].click(); break; }
      setTimeout(function () {
        var items = document.querySelectorAll(".ok-ribbon .ok-item, .ok-ribbon button");
        for (var k = 0; k < items.length; k++) {
          var lb = items[k].querySelector(".ok-lb");
          var t = lb ? lb.textContent.trim() : items[k].textContent.trim();
          if (t === "サンプル作品" || t === "学習デモ" || t === "デモ一覧・再生") { items[k].click(); return; }
        }
      }, 250);
    }
    function openSkp() {
      if (document.getElementById("ok-skp-modal")) return;
      var wrap = el("div", "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.55);" +
        "display:flex;align-items:center;justify-content:center");
      wrap.id = "ok-skp-modal";
      var box = el("div", "width:min(760px,96vw);height:min(760px,94vh);display:flex;flex-direction:column;" +
        "background:var(--ok-panel,#101830);border:1px solid var(--ok-accent,#4da3ff);border-radius:14px;overflow:hidden");
      var head = el("div", "display:flex;align-items:center;gap:10px;padding:10px 14px;" +
        "color:var(--ok-text,#e8eeff);font-weight:700", "skpファイル変換");
      var close = el("button", BTN_CSS + ";margin-left:auto", "閉じる");
      close.onclick = function () { wrap.remove(); };
      head.appendChild(close);
      var frame = document.createElement("iframe");
      frame.src = "../skp-converter.html";
      frame.title = "skpファイル変換";
      frame.style.cssText = "flex:1;width:100%;border:none;background:#fff";
      box.append(head, frame);
      wrap.appendChild(box);
      wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.remove(); });
      document.body.appendChild(wrap);
    }
    function injectDemoSkp() {
      var tabsBar = null, helpTab = null, settingsTab = null;
      document.querySelectorAll(".ok-tabs button, #tabs button").forEach(function (b) {
        if (b.textContent.trim() === "ヘルプ") { helpTab = b; tabsBar = b.parentNode; }
        if (b.textContent.trim() === "設定") settingsTab = b;
      });
      /* 並びは …デモ・設定・共有・ヘルプ（共有は設定とヘルプの間） */
      var shareTab = document.getElementById("zoukei-share-btn");
      var demoAnchor = settingsTab || shareTab || helpTab;
      var existingDemo = document.getElementById("ok-demo-tab");
      if (existingDemo && demoAnchor && existingDemo.nextSibling !== demoAnchor)
        tabsBar.insertBefore(existingDemo, demoAnchor);
      if (helpTab && tabsBar && !existingDemo) {
        var dt = el("button", "", "デモ");
        dt.id = "ok-demo-tab";
        dt.className = helpTab.className;
        dt.title = "新規作成でデモモデルを表示";
        dt.onclick = function (e) { e.preventDefault(); e.stopPropagation(); runDemo(); };
        tabsBar.insertBefore(dt, demoAnchor || helpTab);
      }
      /* skp: 3D・B-Repのホーム、開くと保存の間 */
      if (/\/(3d|brep)\//.test(location.pathname) &&
          !document.getElementById("ok-skp-item")) {
        var items = document.querySelectorAll(".ok-ribbon .ok-item");
        var openItem = null, saveItem = null;
        items.forEach(function (it) {
          var lb = it.querySelector(".ok-lb");
          var t = lb ? lb.textContent.trim() : "";
          if (t === "開く" && !openItem) openItem = it;
          if (t === "保存" && !saveItem) saveItem = it;
        });
        if (!openItem) {
          var imp = document.getElementById("btn-import");
          var sv = document.getElementById("btn-save-json");
          if (imp && sv && imp.parentNode === sv.parentNode &&
              imp.closest(".ok-ribbon") && imp.getBoundingClientRect().width > 0) {
            openItem = imp; saveItem = sv;
          }
        }
        if (openItem && saveItem && openItem.parentNode === saveItem.parentNode) {
          var sk = el("button", "", "");
          sk.id = "ok-skp-item";
          sk.className = openItem.className;
          sk.innerHTML = "<span class='ok-ic' style='color:#f59e0b'>" + svgIcon("swap") +
            "</span><span class='ok-lb'>skp</span>";
          if (openItem.classList.contains("tool-btn")) sk.className = "tool-btn ok-item";
          sk.title = "skpファイルを変換して保存（OBJ/STL/GLB/DAE/PLY）";
          sk.onclick = function (e) { e.preventDefault(); e.stopPropagation(); openSkp(); };
          openItem.parentNode.insertBefore(sk, saveItem);
        }
      }
    }
    function injectRecorderItem() {
      if (!/\/(3d|brep)\//.test(location.pathname)) return;
      if (document.getElementById("ok-rec-item")) return;
      var items = document.querySelectorAll(".ok-ribbon .ok-item, #btn-demo-reset");
      for (var i = 0; i < items.length; i++) {
        var lb = items[i].querySelector(".ok-lb");
        var t = lb ? lb.textContent.trim() : "";
        if ((t === "学習デモ" || t === "サンプル作品" || t === "デモ一覧・再生" ||
            items[i].id === "btn-demo-reset") &&
            (items[i].closest(".ok-tabpanel") || /\/brep\//.test(location.pathname))) {
          var b = items[i].cloneNode(true);
          b.id = "ok-rec-item";
          b.removeAttribute("data-ok-unified");
          var bl = b.querySelector(".ok-lb");
          if (bl) bl.textContent = "アニメーション";
          else { b.textContent = "🎬 アニメーション"; b.classList.add("ok-item"); }
          b.title = "部品ごとに移動・回転の動きを付けて再生する";
          b.addEventListener("click", function (e) {
            e.preventDefault(); e.stopPropagation();
            if (window.__okAnimator) window.__okAnimator.toggle();
          }, true);
          items[i].parentNode.insertBefore(b, items[i].nextSibling);
          return;
        }
      }
    }
    function injectSettingsEntry() {
      injectDemoSkp();
      injectRecorderItem();
      unifyIcons();
      var tabs = document.querySelectorAll(".ok-tabs button, #tabs button");
      var hasSettingsTab = false, helpTab = null, tabsBar = null;
      tabs.forEach(function (b) {
        if (b.textContent.trim() === "設定") { hasSettingsTab = true; tabsBar = b.parentNode; }
        if (b.textContent.trim() === "ヘルプ") { helpTab = b; tabsBar = b.parentNode; }
      });
      if (hasSettingsTab) {
        /* 設定タブのリボンに「⚙ 設定」項目を追加（設定タブ表示中だけ見せる） */
        var ribbon = document.querySelector(".ok-ribbon, #ribbon");
        if (ribbon && !document.getElementById("ok-settings-item")) {
          var grp = el("div", "display:none;flex-direction:column;align-items:center;" +
            "padding:4px 8px;border-left:1px solid var(--ok-border,#2b3a63)");
          grp.id = "ok-settings-group";
          var item = el("button", "background:transparent;border:none;cursor:pointer;" +
            "color:var(--ok-text,#e8eeff);display:flex;flex-direction:column;align-items:center;gap:1px;padding:2px 6px");
          item.id = "ok-settings-item";
          item.className = "ok-item";
          item.innerHTML = "<span class='ok-ic'>⚙</span><span class='ok-lb'>設定</span>";
          item.title = "画面・マウスボタン・キーの割り当て設定";
          item.onclick = function () { openSettings(item); };
          grp.appendChild(item);
          grp.appendChild(el("div", "font-size:10px;color:var(--ok-muted,#8498c4);margin-top:2px", "共通設定"));
          ribbon.appendChild(grp);
        }
        var grp2 = document.getElementById("ok-settings-group");
        if (grp2) {
          var active = document.querySelector(".ok-tabs button.on, #tabs button.on, .ok-tabs button.active, #tabs button.active");
          grp2.style.display = (settingsMode ||
            (active && active.textContent.trim() === "設定")) ? "flex" : "none";
        }
      } else if (helpTab && tabsBar && !document.getElementById("ok-settings-tab")) {
        /* 設定タブが無いモードは、共有（無ければヘルプ）の前に「設定」タブを追加 */
        var st = el("button", "", "設定");
        st.id = "ok-settings-tab";
        st.className = helpTab.className;
        st.title = "画面・マウスボタン・キーの割り当て設定";
        st.onclick = function (e) { e.preventDefault(); e.stopPropagation(); openSettings(st); };
        /* 設定・共有・ヘルプの順にする（共有があればその左へ） */
        tabsBar.insertBefore(st, document.getElementById("zoukei-share-btn") || helpTab);
      }
    }
    var settingsMode = false;
    function applySettingsRibbon() {
      var ribbon = document.querySelector(".ok-ribbon, #ribbon");
      if (!ribbon) return;
      ribbon.querySelectorAll(".ok-grp").forEach(function (g) {
        g.style.display = settingsMode ? "none" : "";
      });
      var grp = document.getElementById("ok-settings-group");
      if (grp && settingsMode) grp.style.display = "flex";
    }
    document.addEventListener("click", function (e) {
      var tab = e.target.closest(".ok-tabs button, #tabs button");
      if (!tab) return;
      if (tab.id === "ok-settings-tab" || tab.textContent.trim() === "設定") {
        settingsMode = true;
        document.querySelectorAll(".ok-tabs button, #tabs button").forEach(function (b) {
          b.classList.toggle("on", b === tab);
        });
      } else {
        settingsMode = false;
        var panel = document.getElementById("ok-settings-panel");
        if (panel) panel.style.display = "none";
      }
      setTimeout(function () { injectSettingsEntry(); applySettingsRibbon(); }, 80);
    }, true);
    injectSettingsEntry();
    var tries = 0;
    var iv = setInterval(function () {
      injectSettingsEntry();
      if (++tries > 20) clearInterval(iv);
    }, 500);
    document.addEventListener("click", function () {
      setTimeout(injectSettingsEntry, 60);
    }, true);
    /* リボンが作り直されてもアイコン統一を保つ */
    var moTimer = null;
    new MutationObserver(function () {
      clearTimeout(moTimer);
      moTimer = setTimeout(unifyIcons, 120);
    }).observe(document.body, { childList: true, subtree: true });
  }
  /* 2D: 変更されたキー割り当てをツールボタンに効かせる（初期値のキーは本体の操作のまま） */
  if (/\/2d\//.test(location.pathname)) {
    document.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var act = window.__okKeys.actionOf(e);
      if (!act) return;
      var def = KEY_FIELDS.filter(function (f) { return f[0] === act; })[0];
      if (def && keysState[act] === def[2] && act !== "polygon") return;
      var labels = { select: /^選択$/, line: /^線$/, rect: /^(長方形|四角|矩形)$/,
        circle: /^円$/, polygon: /^(多角形|正多角形)$/, measure: /^寸法線$/,
        fit: /^全体表示$/, "delete": /^削除$/, undo: /^元に戻す$/, redo: /^やり直し$/ };
      var re = labels[act];
      if (!re) return;
      var bs = document.querySelectorAll("button");
      for (var i = 0; i < bs.length; i++) {
        var lb = bs[i].querySelector(".ok-lb");
        var t = lb ? lb.textContent.trim() : bs[i].textContent.trim();
        if (re.test(t)) { e.preventDefault(); bs[i].click(); return; }
      }
    }, true);
  }
  apply();
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () { buildUI(); panelCollapse(); });
  else { buildUI(); panelCollapse(); }
})();
