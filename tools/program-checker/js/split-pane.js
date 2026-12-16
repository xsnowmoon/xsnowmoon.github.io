/* 上下区分けスプリッター（VS Code風）
   エディタ（上）と下の表示エリアの境界をドラッグして高さを自由に変更できる。
   実行結果コンソールの下にも境界があり、こちらも高さを変更できる。
   高さは localStorage に保存され、次回も同じ高さで開く。ダブルクリックで既定に戻る。 */
(function () {
  'use strict';
  var KEY_EDITOR = 'gengo_split_editor_h';
  var KEY_CONSOLE = 'gengo_split_console_h';

  function makeSplitter(label) {
    var bar = document.createElement('div');
    bar.className = 'split-bar';
    bar.title = label + '（ドラッグで高さ変更／ダブルクリックで既定に戻す）';
    bar.setAttribute('role', 'separator');
    bar.setAttribute('aria-orientation', 'horizontal');
    bar.setAttribute('aria-label', label);
    var grip = document.createElement('span');
    grip.className = 'split-grip';
    grip.textContent = '⠿ ' + label + ' ⠿';
    bar.appendChild(grip);
    return bar;
  }

  function drag(bar, onMove, onEnd) {
    bar.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { bar.setPointerCapture(e.pointerId); } catch (err) {}
      bar.classList.add('dragging');
      var startY = e.clientY;
      function move(ev) { onMove(ev.clientY - startY); }
      function up() {
        bar.classList.remove('dragging');
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
        bar.removeEventListener('pointercancel', up);
        if (onEnd) onEnd();
      }
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });
  }

  var editorBar = null;
  var consoleBar = null;

  /* --- エディタ（上）の高さ --- */
  var wrap = document.querySelector('.editor-wrap');
  var editor = document.getElementById('editor');
  if (wrap && editor) {
    var bar = makeSplitter('上下の区分け');
    editorBar = bar;
    wrap.parentNode.insertBefore(bar, wrap.nextSibling);
    var startH = 340;
    function setEditorHeight(h) {
      h = Math.max(140, Math.min(h, Math.floor(window.innerHeight * 0.9)));
      var px = h + 'px';
      wrap.style.height = px;
      var area = document.querySelector('.code-area');
      if (area) area.style.height = px;
      var gutter = document.getElementById('gutter');
      if (gutter) gutter.style.height = px;
      editor.style.height = px;
      return h;
    }
    function syncRows(h) {
      /* 既存の「行数」設定と矛盾しないよう、行数表示も合わせる */
      try {
        var lh = parseFloat(getComputedStyle(editor).lineHeight) || 22.4;
        var rows = Math.max(3, Math.round((h - 24) / lh));
        if (typeof editorRowsMode !== 'undefined') editorRowsMode = String(rows);
        var sel = document.getElementById('editorRows');
        if (sel) sel.value = String(rows);
      } catch (e) {}
    }
    drag(bar, function (dy) { setEditorHeight(startH + dy); }, function () {
      var h = wrap.getBoundingClientRect().height;
      syncRows(h);
      try { localStorage.setItem(KEY_EDITOR, String(Math.round(h))); } catch (e) {}
    });
    bar.addEventListener('pointerdown', function () {
      startH = wrap.getBoundingClientRect().height;
    }, true);
    bar.addEventListener('dblclick', function () {
      try { localStorage.removeItem(KEY_EDITOR); } catch (e) {}
      syncRows(setEditorHeight(340));
      if (typeof renderEditor === 'function') renderEditor();
    });
    /* 保存済みの高さを復元 */
    try {
      var saved = parseInt(localStorage.getItem(KEY_EDITOR) || '', 10);
      if (saved >= 140) {
        setTimeout(function () { syncRows(setEditorHeight(saved)); }, 60);
      }
    } catch (e) {}
  }

  /* --- 実行結果コンソール（下）の高さ --- */
  var consoleBox = document.getElementById('console');
  if (consoleBox) {
    var cbar = makeSplitter('実行結果の高さ');
    consoleBar = cbar;
    consoleBox.parentNode.insertBefore(cbar, consoleBox.nextSibling);
    var cStartH = 160;
    function setConsoleHeight(h) {
      h = Math.max(70, Math.min(h, Math.floor(window.innerHeight * 0.9)));
      consoleBox.style.height = h + 'px';
      consoleBox.style.maxHeight = 'none';
      return h;
    }
    drag(cbar, function (dy) { setConsoleHeight(cStartH + dy); }, function () {
      try {
        localStorage.setItem(KEY_CONSOLE,
          String(Math.round(consoleBox.getBoundingClientRect().height)));
      } catch (e) {}
    });
    cbar.addEventListener('pointerdown', function () {
      cStartH = consoleBox.getBoundingClientRect().height;
    }, true);
    cbar.addEventListener('dblclick', function () {
      try { localStorage.removeItem(KEY_CONSOLE); } catch (e) {}
      consoleBox.style.height = '';
      consoleBox.style.maxHeight = '';
    });
    try {
      var csaved = parseInt(localStorage.getItem(KEY_CONSOLE) || '', 10);
      if (csaved >= 70) setConsoleHeight(csaved);
    } catch (e) {}
  }

  /* モードに合わせて区分けバーの表示をそろえる。
     テキスト／バイナリではコードエディタも実行結果も出ないので両方隠す。
     Web／Kotlin では実行結果コンソールが出ないので、そのバーだけ隠す */
  function syncSplitBars() {
    var m = window.__gengoMode || 'python';
    var isFile = (m === 'text' || m === 'binary');
    if (editorBar) editorBar.style.display = isFile ? 'none' : '';
    if (consoleBar) consoleBar.style.display = (m === 'python' || m === 'c') ? '' : 'none';
  }
  if (typeof gengoApplyModeUI === 'function') {
    var prevApplyModeUI = gengoApplyModeUI;
    gengoApplyModeUI = function () { prevApplyModeUI(); syncSplitBars(); };
  }
  syncSplitBars();
})();
