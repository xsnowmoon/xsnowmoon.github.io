/* 言語職人 Ver.20261218-32 メニュー項目の追加
   一般的なコードエディタのメニュー（ファイル／編集／選択／表示／移動／ヘルプ）
   のうち、このツールで取り込める機能を上部メニューへ入れる。
   項目はすべて実際に使える画面・機能へつなげる（無反応にしない）。
   外部のソフト名・由来表記は入れていない。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function mode() { return window.__gengoMode || 'python'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function editorEl() {
    var m = mode();
    if (m === 'text') return $('txtEditor');
    if (m === 'binary') return null;
    return $('editor');
  }
  function toast(msg) {
    var t = $('scToast');
    if (!t) { t = document.createElement('div'); t.id = 'scToast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show';
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.className = ''; }, 3200);
  }
  function clickId(id) { var b = $(id); if (b) { b.click(); return true; } return false; }
  var origCloseMenus = (typeof window.gengoCloseMenus === 'function')
    ? window.gengoCloseMenus : null;
  function closeOurs() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.mb-menu.mvg-top.open'), function (w) {
        w.classList.remove('open');
        var b = w.querySelector('.mb-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    closeSubs(document);
  }
  function closeMenus() {
    if (origCloseMenus) origCloseMenus();
    closeOurs();
  }
  /* 既存メニュー側の「閉じる」でも、追加メニューが残らないようにする */
  window.gengoCloseMenus = closeMenus;
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.mb-menu')) closeOurs();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeOurs();
  });

  /* 既存ショートカット処理へキー操作を渡す（同じ動作を二重に作らない） */
  function sendKey(key, opts) {
    opts = opts || {};
    var ed = editorEl();
    var target = ed || document.body;
    if (ed && opts.focus !== false) ed.focus();
    var ev = new KeyboardEvent('keydown', {
      key: key, ctrlKey: !!opts.ctrl, shiftKey: !!opts.shift,
      altKey: !!opts.alt, metaKey: false, bubbles: true, cancelable: true
    });
    target.dispatchEvent(ev);
  }
  function scrollToId(id, label) {
    var e = $(id);
    if (e && getComputedStyle(e).display !== 'none') {
      e.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return true;
    }
    if (label) toast(label);
    return false;
  }
  /* 機能パネルを開く（すでに開いていれば閉じない） */
  function openPanel(text) {
    var heads = Array.prototype.slice.call(document.querySelectorAll('.panel-head'));
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      if (getComputedStyle(h).display === 'none') continue;
      if (h.textContent.trim() === text) {
        if (h.getAttribute('aria-expanded') !== 'true') h.click();
        return true;
      }
    }
    return false;
  }
  function openToolsSection(keyword) {
    var modal = $('toolModal');
    if (!modal || getComputedStyle(modal).display === 'none') {
      if (window.__toolExt) window.__toolExt.togglePanel();
      else clickId('btnTools');
    }
    setTimeout(function () {
      var hs = document.querySelectorAll('#toolModal h3');
      for (var i = 0; i < hs.length; i++) {
        if (hs[i].textContent.indexOf(keyword) >= 0) {
          hs[i].scrollIntoView({ block: 'start' });
          return;
        }
      }
    }, 80);
  }

  /* ---------- メニュー項目の部品 ---------- */
  function item(label, key, fn, opts) {
    opts = opts || {};
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mvg-item';
    if (opts.id) b.id = opts.id;
    if (opts.title) b.title = opts.title;
    var left = document.createElement('span');
    left.textContent = label;
    if (opts.note) {
      var n = document.createElement('span');
      n.className = 'mvg-note';
      n.textContent = '（' + opts.note + '）';
      left.appendChild(n);
    }
    b.appendChild(left);
    if (key) {
      var k = document.createElement('span');
      k.className = 'mvg-key';
      k.textContent = key;
      b.appendChild(k);
    }
    b.addEventListener('click', function () {
      closeMenus();
      setTimeout(fn, 30);
    });
    if (opts.refresh) b._mvgRefresh = opts.refresh;
    return b;
  }
  function sep() {
    var s = document.createElement('div');
    s.className = 'mb-sep';
    return s;
  }
  function head(text) {
    var h = document.createElement('div');
    h.className = 'mvg-head';
    h.textContent = text;
    return h;
  }
  /* 入れ子メニュー（外観／エディターレイアウト／切り替えなど） */
  function subMenu(label, build) {
    var wrap = document.createElement('div');
    wrap.className = 'mvg-sub-wrap';
    var btn = item(label, '›', function () {});
    /* item() のクリックでメニューが閉じないよう、ここで止める */
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      var was = wrap.classList.contains('open');
      closeSubs(wrap.parentNode);
      if (!was) { wrap.classList.add('open'); flipCheck(wrap); }
    }, true);
    btn.addEventListener('mouseenter', function () {
      closeSubs(wrap.parentNode);
      wrap.classList.add('open');
      flipCheck(wrap);
    });
    var sub = document.createElement('div');
    sub.className = 'mvg-sub';
    sub.setAttribute('role', 'menu');
    sub.setAttribute('aria-label', label);
    build(sub);
    wrap.appendChild(btn);
    wrap.appendChild(sub);
    return wrap;
  }
  function closeSubs(scope) {
    var root = scope || document;
    Array.prototype.forEach.call(root.querySelectorAll('.mvg-sub-wrap.open'), function (w) {
      w.classList.remove('open');
    });
  }
  function flipCheck(wrap) {
    /* 入れ子メニューは、親メニューのスクロール枠に切られないよう
       画面固定位置で出す（右に入らなければ左側へ） */
    var sub = wrap.querySelector('.mvg-sub');
    if (!sub) return;
    var r = wrap.getBoundingClientRect();
    sub.style.visibility = 'hidden';
    sub.style.left = '0px';
    sub.style.top = '0px';
    var w = sub.offsetWidth || 290;
    var h = sub.offsetHeight || 200;
    var left = r.right + 2;
    if (left + w > window.innerWidth - 6) left = Math.max(6, r.left - w - 2);
    var top = Math.min(r.top, Math.max(6, window.innerHeight - h - 6));
    sub.style.left = left + 'px';
    sub.style.top = top + 'px';
    sub.style.visibility = '';
  }
  function addAll(parent, nodes) {
    nodes.forEach(function (n) { if (n) parent.appendChild(n); });
  }
  /* 既存メニューの先頭へ入れる（従来の項目は区切り線の下に残す） */
  function prepend(menu, nodes) {
    var drop = menu.drop;
    var frag = document.createDocumentFragment();
    addAll(frag, nodes);
    frag.appendChild(sep());
    drop.insertBefore(frag, drop.firstChild);
  }
  function findMenu(label) {
    var wraps = document.querySelectorAll('.mb-menu');
    for (var i = 0; i < wraps.length; i++) {
      var btn = wraps[i].querySelector('.mb-btn');
      if (btn && btn.textContent.trim() === label) {
        return { wrap: wraps[i], btn: btn, drop: wraps[i].querySelector('.mb-drop') };
      }
    }
    return null;
  }

  /* ---------- 元に戻す／やり直し（必須） ---------- */
  function undoBtn() {
    var m = mode();
    if (m === 'text') return $('btnTxtUndo');
    if (m === 'binary') return $('btnBinRevert');
    return $('btnUndo');
  }
  function redoBtn() {
    var m = mode();
    if (m === 'text') return $('btnTxtRedo');
    if (m === 'binary') return null;
    return $('btnRedo');
  }
  function doUndo() {
    if (mode() === 'binary') {
      toast('バイナリは「開いたときの状態に戻す」だけです（1つずつ戻す仕組みはありません）');
    }
    var b = undoBtn();
    /* 打ち込んだ直後は履歴にまだ入っていないことがあるので、
       現在の内容を履歴へ入れてから戻す（無反応にしない） */
    var ed0 = editorEl();
    if (ed0 && mode() !== 'text' && mode() !== 'binary' &&
        typeof window.pushHistory === 'function') {
      try { window.pushHistory(ed0.value); } catch (e) {}
      b = undoBtn();
    }
    if (b && !b.disabled) b.click();
    else toast('元に戻せる編集がありません');
    var ed = editorEl(); if (ed) ed.focus();
  }
  function doRedo() {
    var b = redoBtn();
    if (b && !b.disabled) b.click();
    else toast(mode() === 'binary'
      ? 'バイナリには「やり直し」がありません'
      : 'やり直せる編集がありません');
    var ed = editorEl(); if (ed) ed.focus();
  }

  /* ---------- 最後の編集場所／変更箇所 ---------- */
  var lastEdit = null;      /* {mode, pos, line} */
  var changedLines = {};    /* mode -> {line:true} */
  var histSnapTimer = null;
  function caretLine(ed) {
    return ed.value.slice(0, ed.selectionStart).split('\n').length;
  }
  document.addEventListener('input', function (e) {
    var ed = editorEl();
    if (!ed || e.target !== ed) return;
    var line = caretLine(ed);
    lastEdit = { mode: mode(), pos: ed.selectionStart, line: line };
    if (!changedLines[mode()]) changedLines[mode()] = {};
    changedLines[mode()][line] = true;
    /* 入力の履歴も記録する（少し待ってからまとめて1件）。
       これがないと、打ち込んだだけでは「元に戻す」が無効のままになる */
    if (mode() !== 'text' && mode() !== 'binary' &&
        typeof window.pushHistory === 'function') {
      clearTimeout(histSnapTimer);
      var snapshot = ed.value;
      histSnapTimer = setTimeout(function () {
        try { window.pushHistory(snapshot); } catch (e) {}
      }, 700);
    }
  }, true);
  function goLine(ed, n) {
    var lines = ed.value.split('\n');
    n = Math.max(1, Math.min(lines.length, n));
    var pos = 0;
    for (var i = 0; i < n - 1; i++) pos += lines[i].length + 1;
    ed.focus();
    ed.setSelectionRange(pos, pos + lines[n - 1].length);
    var lh = parseFloat(getComputedStyle(ed).lineHeight) || 22;
    ed.scrollTop = Math.max(0, (n - 1) * lh - ed.clientHeight / 3);
  }
  function goLastEdit() {
    var ed = editorEl();
    if (!ed) { toast('このモードでは使えません'); return; }
    if (!lastEdit || lastEdit.mode !== mode()) {
      toast('まだ編集した場所の記録がありません');
      return;
    }
    goLine(ed, lastEdit.line);
    toast('最後に編集した場所（' + lastEdit.line + '行目）へ移動しました');
  }
  function goChanged(dir) {
    var ed = editorEl();
    if (!ed) { toast('このモードでは使えません'); return; }
    var set = changedLines[mode()] || {};
    var lines = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    if (!lines.length) { toast('変更した行の記録がありません（編集すると記録されます）'); return; }
    var cur = caretLine(ed);
    var target = null, i;
    if (dir > 0) {
      for (i = 0; i < lines.length; i++) if (lines[i] > cur) { target = lines[i]; break; }
      if (target == null) target = lines[0];
    } else {
      for (i = lines.length - 1; i >= 0; i--) if (lines[i] < cur) { target = lines[i]; break; }
      if (target == null) target = lines[lines.length - 1];
    }
    goLine(ed, target);
    toast('変更した行（' + target + '行目）へ移動しました');
  }

  /* ---------- 宣言へ移動／型定義へ移動／実装箇所に移動 ---------- */
  function wordAtCaret(ed) {
    var v = ed.value, s = ed.selectionStart, e = s;
    var isW = function (ch) { return ch && /[A-Za-z0-9_$]/.test(ch); };
    if (!isW(v[s]) && isW(v[s - 1])) { s--; e--; }
    if (!isW(v[s])) return null;
    while (s > 0 && isW(v[s - 1])) s--;
    while (e < v.length && isW(v[e])) e++;
    return v.slice(s, e);
  }
  function findLine(ed, patterns, skipLine) {
    var lines = ed.value.split('\n');
    for (var i = 0; i < lines.length; i++) {
      if (skipLine && i + 1 === skipLine) continue;
      for (var j = 0; j < patterns.length; j++) {
        if (patterns[j].test(lines[i])) return i + 1;
      }
    }
    return 0;
  }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function goDeclaration() {
    var ed = editorEl();
    if (!ed) { toast('このモードでは使えません'); return; }
    var w = wordAtCaret(ed);
    if (!w) { toast('宣言へ移動：名前の上にカーソルを置いてください'); return; }
    var W = escRe(w);
    var line = findLine(ed, [
      new RegExp('^\\s*(?:let|var|const|val|final|static|public|private|protected)?\\s*(?:[A-Za-z_][\\w<>\\[\\]]*\\s+)?' + W + '\\s*(?::[^=]+)?=(?!=)'),
      new RegExp('^\\s*for\\s+\\(?\\s*(?:let|var|const)?\\s*' + W + '\\b'),
      new RegExp('^\\s*(?:import|from)\\b.*\\b' + W + '\\b'),
      new RegExp('\\bdef\\s+\\w+\\s*\\([^)]*\\b' + W + '\\b'),
      new RegExp('\\bfunction\\s+\\w+\\s*\\([^)]*\\b' + W + '\\b')
    ]);
    if (line) { goLine(ed, line); toast(w + ' の宣言（' + line + '行目）へ移動しました'); }
    else toast(w + ' の宣言はこのコードの中に見つかりません');
  }
  function goTypeDefinition() {
    var ed = editorEl();
    if (!ed) { toast('このモードでは使えません'); return; }
    var w = wordAtCaret(ed);
    if (!w) { toast('型定義へ移動：名前の上にカーソルを置いてください'); return; }
    var W = escRe(w);
    var line = findLine(ed, [
      new RegExp('^\\s*class\\s+' + W + '\\b'),
      new RegExp('^\\s*(?:interface|struct|enum|trait|type)\\s+' + W + '\\b'),
      new RegExp('^\\s*(?:public|private|protected|final|abstract|\\s)*class\\s+' + W + '\\b')
    ]);
    if (!line) {
      /* 変数名なら、型注釈から型名を探す */
      var lines = ed.value.split('\n'), typeName = null;
      for (var i = 0; i < lines.length && !typeName; i++) {
        var m = lines[i].match(new RegExp('\\b' + W + '\\s*:\\s*([A-Za-z_]\\w*)'));
        if (m) typeName = m[1];
      }
      if (typeName) {
        line = findLine(ed, [new RegExp('^\\s*class\\s+' + escRe(typeName) + '\\b')]);
        if (line) { goLine(ed, line); toast(w + ' の型 ' + typeName + ' の定義（' + line + '行目）へ移動しました'); return; }
      }
    }
    if (line) { goLine(ed, line); toast(w + ' の型定義（' + line + '行目）へ移動しました'); }
    else toast(w + ' の型定義はこのコードの中に見つかりません（組み込みの型かもしれません）');
  }
  function goImplementation() {
    var ed = editorEl();
    if (!ed) { toast('このモードでは使えません'); return; }
    var w = wordAtCaret(ed);
    if (!w) { toast('実装箇所に移動：名前の上にカーソルを置いてください'); return; }
    var W = escRe(w);
    var cur = caretLine(ed);
    var line = findLine(ed, [
      new RegExp('^\\s*class\\s+\\w+\\s*\\([^)]*\\b' + W + '\\b'),
      new RegExp('\\b(?:extends|implements)\\b[^\\n{]*\\b' + W + '\\b'),
      new RegExp('^\\s*(?:override\\s+)?(?:fun|def)\\s+' + W + '\\s*\\(')
    ], cur);
    if (line) { goLine(ed, line); toast(w + ' の実装・継承箇所（' + line + '行目）へ移動しました'); }
    else toast(w + ' を実装・継承している箇所はこのコードの中に見つかりません');
  }

  /* ---------- 案内表示 ---------- */
  function notAvailable(name, reason, altFn, altLabel) {
    toast(name + '：' + reason + (altLabel ? ' 代わりに' + altLabel + 'を開きます' : ''));
    if (altFn) setTimeout(altFn, 60);
  }
  function showDebugConsole() {
    var m = mode();
    var panel = m === 'c' ? $('cDebugPanel') : $('debugPanel');
    if (panel && getComputedStyle(panel).display !== 'none') {
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    openPanel('▶ 実行') || openPanel('▶ プレビューと実行');
    toast('デバッグコンソールは、デバッグ（ステップ実行）を始めると表示されます');
  }
  function showOutput() {
    var m = mode();
    if (m === 'text' || m === 'binary') {
      toast('出力欄はコードのモード（Pythonなど）にあります。このモードには出力欄がありません');
      return;
    }
    if (m === 'web' && scrollToId('webRunOutput')) return;
    if (scrollToId('console')) return;
    toast('出力欄が見つかりません');
  }
  function showProblems() {
    openPanel('✔ チェックと編集');
    setTimeout(function () {
      if (!scrollToId('issues')) toast('問題（チェック結果）は「チェックと編集」パネルに出ます');
    }, 80);
  }
  function showBrowserPreview() {
    if (mode() === 'web' && clickId('btnWebPreviewOpen')) return;
    toast('ブラウザープレビューはWebモードで使えます（Webモードに切り替えてください）');
  }
  function startDebug() {
    var m = mode();
    if (m === 'text' || m === 'binary') {
      toast('このモードではデバッグできません（コードのモードに切り替えてください）');
      return;
    }
    if (m === 'python' && clickId('btnDebug')) return;
    if (m === 'c' && clickId('btnCDebug')) return;
    openPanel('▶ 実行') || openPanel('▶ プレビューと実行');
    toast('この言語のステップ実行はありません。「実行」パネルから実行できます');
  }
  function toggleWrap() {
    /* 今のモードの折り返しボタンだけを押す（別モードの隠れたボタンを押さない） */
    var m = mode();
    if (m === 'binary') { toast('バイナリ表示では折り返しの切替がありません'); return; }
    var pref = m === 'c' ? 'btnCWrap' : m === 'web' ? 'btnWebWrap'
      : m === 'kotlin' ? 'btnKtWrap' : m === 'text' ? 'btnTxtWrap' : 'btnWrap';
    if (clickId(pref)) return;
    toast('このモードでは折り返しの切替がありません');
  }
  function zoomFont(dir) { sendKey(dir > 0 ? '=' : '-', { ctrl: true }); }
  function toggleBlock() {
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].textContent.indexOf('🧩 ブロック') >= 0) { btns[i].click(); return; }
    }
    toast('ブロック画面への切替ボタンが見つかりません');
  }
  function showEditor() {
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].textContent.indexOf('⌨ エディタ') >= 0) { btns[i].click(); return; }
    }
    var ed = editorEl(); if (ed) ed.focus();
  }

  /* ビューを開く：一覧から画面・パネルを選ぶ */
  function openViewList() {
    var views = [
      ['📚 サンプル', function () { if (!openPanel('📚 サンプル')) toast('サンプルはこのモードでは開けません'); }],
      ['✔ チェックと編集', function () { openPanel('✔ チェックと編集'); }],
      ['▶ 実行／プレビュー', function () { openPanel('▶ 実行') || openPanel('▶ プレビューと実行'); }],
      ['🤖 プログラム自動作成', function () { if (!openPanel('🤖 プログラム自動作成')) toast('このモードでは開けません'); }],
      ['🌐 APIカタログ', function () { if (!openPanel('🌐 APIカタログ')) toast('このモードでは開けません'); }],
      ['🧩 ブロック画面', toggleBlock],
      ['📈 フローチャート', function () { if (!clickId('btnFlowchart')) toast('フローチャートはこのモードでは開けません'); }],
      ['😀 絵文字', function () { clickId('btnEmoji'); }],
      ['📚 学習ノート', function () { clickId('btnLearn'); }],
      ['🧰 便利機能', function () { if (window.__toolExt) window.__toolExt.togglePanel(); else clickId('btnTools'); }],
      ['⚙ 設定', function () { clickId('btnSettings'); }],
      ['📖 マニュアル', function () { clickId('btnManual'); }]
    ];
    var m = $('mvgViewModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'mvgViewModal';
      m.className = 'sc-modal';
      m.innerHTML = '<div class="sc-card"><div class="sc-head"><span>ビューを開く</span>' +
        '<button type="button" class="sc-x" aria-label="閉じる">✖</button></div>' +
        '<div class="sc-body"><div class="sc-list"></div></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.className === 'sc-x') m.style.display = 'none';
      });
    }
    var list = m.querySelector('.sc-list');
    list.innerHTML = '';
    views.forEach(function (v) {
      var d = document.createElement('div');
      d.className = 'sc-item';
      d.innerHTML = '<span>' + esc(v[0]) + '</span>';
      d.addEventListener('click', function () {
        m.style.display = 'none';
        setTimeout(v[1], 30);
      });
      list.appendChild(d);
    });
    m.style.display = 'flex';
  }

  /* ---------- ファイル ---------- */
  var mFile = findMenu('ファイル');
  if (mFile) {
    prepend(mFile, [
      item('新規タブ', 'Ctrl+N', function () {
        var m = mode();
        var ok = (m === 'text' || m === 'binary')
          ? clickId('btnFileTabAdd') : clickId('btnTabAdd');
        if (!ok) toast('新しいタブを作れませんでした');
      }),
      item('ファイルを開く…', 'Ctrl+O', function () {
        var m = mode();
        var id = m === 'c' ? 'btnCOpen' : m === 'web' ? 'btnWebOpen'
          : m === 'kotlin' ? 'btnKtOpen' : m === 'text' ? 'btnTxtOpen'
          : m === 'binary' ? 'btnBinOpen' : 'btnOpen';
        if (!clickId(id)) toast('このモードではファイルを開くボタンがありません');
      }),
      item('保存', 'Ctrl+S', function () {
        var m = mode();
        var id = m === 'c' ? 'btnCSave' : m === 'web' ? 'btnWebSave'
          : m === 'kotlin' ? 'btnKtSave' : m === 'text' ? 'btnTxtSave'
          : m === 'binary' ? 'btnBinSave' : 'btnSave';
        if (!clickId(id)) toast('自動保存されています');
      }),
      item('名前を付けて保存…', 'Ctrl+Shift+S', function () {
        var m = mode();
        if (m === 'web' && clickId('btnWebSaveHtml')) return;
        var id = m === 'c' ? 'btnCSave' : m === 'kotlin' ? 'btnKtSave'
          : m === 'text' ? 'btnTxtSave' : m === 'binary' ? 'btnBinSave' : 'btnSave';
        if (!clickId(id)) toast('保存ボタンから名前を付けて保存できます');
      }),
      sep(),
      item('タブを閉じる', 'Ctrl+F4', function () { sendKey('F4', { ctrl: true }); }),
      item('閉じたタブを開き直す', 'Ctrl+Shift+T', function () { sendKey('t', { ctrl: true, shift: true }); })
    ]);
  }

  /* ---------- 編集（元に戻す／やり直し必須） ---------- */
  var mEdit = findMenu('編集');
  if (mEdit) {
    var undoItem = item('元に戻す', 'Ctrl+Z', doUndo, {
      id: 'mvgUndo',
      title: '直前の編集を取り消します',
      refresh: function (b) {
        var src = undoBtn();
        b.disabled = !src || !!src.disabled;
      }
    });
    var redoItem = item('やり直し', 'Ctrl+Y', doRedo, {
      id: 'mvgRedo',
      title: '元に戻した編集をやり直します',
      refresh: function (b) {
        var src = redoBtn();
        b.disabled = !src || !!src.disabled;
      }
    });
    prepend(mEdit, [
      undoItem,
      redoItem,
      sep(),
      item('切り取り', 'Ctrl+X', function () {
        var ed = editorEl(); if (!ed) { toast('このモードでは使えません'); return; }
        ed.focus();
        if (!document.execCommand('cut')) toast('切り取りできませんでした（Ctrl+Xを使ってください）');
      }),
      item('コピー', 'Ctrl+C', function () {
        var ed = editorEl(); if (!ed) { toast('このモードでは使えません'); return; }
        ed.focus();
        if (!document.execCommand('copy')) toast('コピーできませんでした（Ctrl+Cを使ってください）');
      }),
      item('貼り付け', 'Ctrl+V', function () {
        var ed = editorEl(); if (!ed) { toast('このモードでは使えません'); return; }
        ed.focus();
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (text) {
            if (!document.execCommand('insertText', false, text)) {
              ed.value = ed.value.slice(0, ed.selectionStart) + text + ed.value.slice(ed.selectionEnd);
              ed.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }).catch(function () {
            toast('ブラウザの許可が必要です。Ctrl+Vで貼り付けてください');
          });
        } else {
          toast('Ctrl+Vで貼り付けてください（ブラウザが直接の貼り付けを許可していません）');
        }
      }),
      sep(),
      item('検索', 'Ctrl+F', function () { sendKey('f', { ctrl: true }); }),
      item('置換', 'Ctrl+H', function () { sendKey('h', { ctrl: true }); }),
      item('行コメントの切替', 'Ctrl+/', function () { sendKey('/', { ctrl: true }); })
    ]);
    /* メニューを開くたびに、元に戻す／やり直しの可否を合わせる */
    mEdit.btn.addEventListener('click', function () {
      [undoItem, redoItem].forEach(function (b) { if (b._mvgRefresh) b._mvgRefresh(b); });
    });
    mEdit.btn.addEventListener('mouseenter', function () {
      [undoItem, redoItem].forEach(function (b) { if (b._mvgRefresh) b._mvgRefresh(b); });
    });
  }

  /* ---------- 選択（新しいメニュー） ---------- */
  var mView0 = findMenu('表示');
  if (mView0) {
    var wrap = document.createElement('div');
    wrap.className = 'mb-menu mvg-top';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mb-btn';
    btn.textContent = '選択';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    var drop = document.createElement('div');
    drop.className = 'mb-drop';
    drop.setAttribute('role', 'menu');
    drop.setAttribute('aria-label', '選択');
    wrap.appendChild(btn);
    wrap.appendChild(drop);
    mView0.wrap.parentNode.insertBefore(wrap, mView0.wrap);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var was = wrap.classList.contains('open');
      closeMenus();
      if (!was) {
        wrap.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        drop.style.marginLeft = '';
        if (window.innerWidth > 899) {
          var r = drop.getBoundingClientRect();
          var over = r.right - (window.innerWidth - 6);
          if (over > 0) drop.style.marginLeft = (-over) + 'px';
        }
      } else {
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    btn.addEventListener('mouseenter', function () {
      var anyOpen = document.querySelector('.mb-menu.open');
      if (anyOpen && anyOpen !== wrap) btn.click();
    });
    addAll(drop, [
      item('すべて選択', 'Ctrl+A', function () {
        var ed = editorEl(); if (!ed) { toast('このモードでは使えません'); return; }
        ed.focus(); ed.select();
      }),
      item('現在の行を選択', 'Ctrl+L', function () { sendKey('l', { ctrl: true }); }),
      item('選択を広げる', 'Shift+Alt+→', function () { sendKey('ArrowRight', { shift: true, alt: true }); }),
      item('選択を狭める', 'Shift+Alt+←', function () { sendKey('ArrowLeft', { shift: true, alt: true }); }),
      sep(),
      item('次の同じ単語も選択', 'Ctrl+D', function () { sendKey('d', { ctrl: true }); }),
      item('同じ単語をすべて選択', 'Ctrl+Shift+L', function () { sendKey('l', { ctrl: true, shift: true }); }),
      sep(),
      item('上にカーソルを追加', 'Ctrl+Alt+↑', function () { sendKey('ArrowUp', { ctrl: true, alt: true }); }),
      item('下にカーソルを追加', 'Ctrl+Alt+↓', function () { sendKey('ArrowDown', { ctrl: true, alt: true }); }),
      item('選択した各行の末尾にカーソル', 'Shift+Alt+I', function () { sendKey('i', { shift: true, alt: true }); })
    ]);
  }

  /* ---------- 表示 ---------- */
  var mView = findMenu('表示');
  if (mView) {
    prepend(mView, [
      item('コマンドパレット…', 'Ctrl+Shift+P', function () {
        if (window.gengoShortcuts) window.gengoShortcuts.palette();
        else sendKey('p', { ctrl: true, shift: true });
      }),
      item('ビューを開く…', '', openViewList),
      subMenu('外観', function (sub) {
        addAll(sub, [
          item('文字を大きく', 'Ctrl+=', function () { zoomFont(1); }),
          item('文字を小さく', 'Ctrl+-', function () { zoomFont(-1); }),
          item('エディターの背景色・文字色…', '', function () { clickId('btnSettings'); },
            { title: '設定画面で背景色と色分けを変えられます。配色はOSの明るい／暗い設定に従います' }),
          item('全画面', 'F11', function () { sendKey('F11', {}); }),
          item('集中モード（メニューを隠す）', 'Ctrl+K Z', function () {
            sendKey('k', { ctrl: true });
            setTimeout(function () { sendKey('z', {}); }, 60);
          })
        ]);
      }),
      subMenu('エディターレイアウト', function (sub) {
        addAll(sub, [
          item('エディタ画面', '', showEditor),
          item('ブロック画面', '', toggleBlock),
          item('フローチャートを横に表示', '', function () {
            if (!clickId('btnFlowchart')) toast('フローチャートはこのモードでは開けません');
          }),
          item('テキストの上下分割', '', function () {
            if (mode() === 'text') clickId('btnTxtSplit');
            else toast('上下分割はテキストモードで使えます');
          }),
          item('メニューの表示切替', 'Ctrl+B', function () { sendKey('b', { ctrl: true }); })
        ]);
      }),
      sep(),
      item('エクスプローラー', 'Ctrl+Shift+E', function () {
        if (!openPanel('📚 サンプル')) toast('サンプル一覧はこのモードでは開けません');
      }, { note: 'サンプル一覧', title: 'ファイル一覧の代わりに、サンプル一覧を開きます' }),
      item('検索', 'Ctrl+Shift+F', function () { sendKey('f', { ctrl: true, shift: true }); }),
      item('フローチャート', 'Ctrl+Shift+G', function () {
        if (!clickId('btnFlowchart')) toast('フローチャートはこのモードでは開けません');
      }),
      item('実行（デバッグ）', 'Ctrl+Shift+D', startDebug),
      item('テスト', '', function () { openToolsSection('テストケース'); },
        { note: 'テストケース自動判定' }),
      item('便利機能', 'Ctrl+Shift+X', function () {
        if (window.__toolExt) window.__toolExt.togglePanel();
        else clickId('btnTools');
      }),
      sep(),
      item('学習ノート・傾向分析', 'Ctrl+Alt+I', function () { clickId('btnLearn'); }),
      item('ブラウザー', 'Ctrl+Alt+/', showBrowserPreview, { note: 'Webプレビュー' }),
      sep(),
      item('問題', 'Ctrl+Shift+M', showProblems),
      item('出力', 'Ctrl+Shift+U', showOutput),
      item('デバッグコンソール', 'Ctrl+Shift+Y', showDebugConsole),
      item('実行結果', 'Ctrl+@', showOutput),
      sep(),
      item('右端での折り返し', 'Alt+Z', toggleWrap)
    ]);
  }

  /* ---------- 移動 ---------- */
  var mGo = findMenu('移動');
  if (mGo) {
    prepend(mGo, [
      item('戻る', 'Alt+←', function () { sendKey('ArrowLeft', { alt: true }); }),
      item('進む', 'Alt+→', function () { sendKey('ArrowRight', { alt: true }); }),
      item('最後の編集場所', 'Ctrl+K Ctrl+Q', goLastEdit),
      sep(),
      subMenu('エディターの切り替え', function (sub) {
        addAll(sub, [
          item('次のタブ', 'Alt+PgDn', function () { switchTab(1); }),
          item('前のタブ', 'Alt+PgUp', function () { switchTab(-1); }),
          item('タブ（ファイル）を選んで開く…', 'Ctrl+P', function () { sendKey('p', { ctrl: true }); })
        ]);
      }),
      subMenu('グループの切り替え', function (sub) {
        addAll(sub, [
          item('エディタへ', 'Ctrl+1', function () { showEditor(); var ed = editorEl(); if (ed) ed.focus(); }),
          item('ブロック画面へ', 'Ctrl+2', toggleBlock),
          item('出力へ', 'Ctrl+3', showOutput),
          item('フローチャートへ', '', function () {
            if (!clickId('btnFlowchart')) toast('フローチャートはこのモードでは開けません');
          })
        ]);
      }),
      sep(),
      item('ファイルに移動…', 'Ctrl+P', function () { sendKey('p', { ctrl: true }); }),
      item('ワークスペース内のシンボルへ移動…', 'Ctrl+T', function () { sendKey('t', { ctrl: true }); },
        { note: '一部対応', title: '今開いているコードの中の関数・クラス一覧です（全タブ横断ではありません）' }),
      sep(),
      item('エディター内のシンボルへ移動…', 'Ctrl+Shift+O', function () { sendKey('o', { ctrl: true, shift: true }); }),
      item('定義に移動', 'F12', function () { sendKey('F12', {}); }),
      item('宣言へ移動', '', goDeclaration),
      item('型定義へ移動', '', goTypeDefinition),
      item('実装箇所に移動', 'Ctrl+F12', goImplementation),
      item('参照へ移動', 'Shift+F12', function () { sendKey('F12', { shift: true }); }),
      sep(),
      item('行／列に移動…', 'Ctrl+G', function () { sendKey('g', { ctrl: true }); }),
      item('ブラケットに移動', 'Ctrl+Shift+\\', function () { sendKey('\\', { ctrl: true, shift: true }); }),
      sep(),
      item('次の問題箇所', 'F8', function () { sendKey('F8', {}); }),
      item('前の問題箇所', 'Shift+F8', function () { sendKey('F8', { shift: true }); }),
      item('次の変更箇所', 'Alt+F3', function () { goChanged(1); }),
      item('前の変更箇所', 'Shift+Alt+F3', function () { goChanged(-1); })
    ]);
  }
  function switchTab(dir) {
    var tabs = Array.prototype.slice.call(
      document.querySelectorAll('#tabs .ftab, #fileTabs .ftab'));
    tabs = tabs.filter(function (t) { return getComputedStyle(t).display !== 'none'; });
    if (!tabs.length) { toast('タブがありません'); return; }
    var idx = 0;
    tabs.forEach(function (t, i) { if (t.classList.contains('active')) idx = i; });
    tabs[(idx + dir + tabs.length) % tabs.length].click();
  }

  /* ---------- ヘルプ ---------- */
  var mHelp = findMenu('ヘルプ');
  if (mHelp) {
    mHelp.drop.appendChild(sep());
    addAll(mHelp.drop, [
      item('コマンドパレット…', 'Ctrl+Shift+P', function () {
        if (window.gengoShortcuts) window.gengoShortcuts.palette();
      }),
      item('キーボードショートカット一覧', 'Ctrl+K Ctrl+S', function () {
        if (window.gengoShortcuts) window.gengoShortcuts.list();
      }),
      item('設定', 'Ctrl+,', function () { clickId('btnSettings'); })
    ]);
  }

  /* ---------- メニュー構成をまとめる ----------
     並び：ファイル／編集／選択／表示／移動／機能／実行／実行結果／ヘルプ。
     フローチャートの上部ボタンは表示メニューの「フローチャート」へ移した。
     「チェックと編集」「実行」の上部ボタンは、消さずに「実行」メニューの
     中へ移す（機能漏れなし）。 */
  function makeTopMenu(label) {
    var wrap = document.createElement('div');
    wrap.className = 'mb-menu mvg-top';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mb-btn';
    btn.textContent = label;
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    var drop = document.createElement('div');
    drop.className = 'mb-drop';
    drop.setAttribute('role', 'menu');
    drop.setAttribute('aria-label', label);
    wrap.appendChild(btn);
    wrap.appendChild(drop);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var was = wrap.classList.contains('open');
      closeMenus();
      if (!was) {
        wrap.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        drop.style.marginLeft = '';
        if (window.innerWidth > 899) {
          var r = drop.getBoundingClientRect();
          var over = r.right - (window.innerWidth - 6);
          if (over > 0) drop.style.marginLeft = (-over) + 'px';
        }
      } else {
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    btn.addEventListener('mouseenter', function () {
      var anyOpen = document.querySelector('.mb-menu.open');
      if (anyOpen && anyOpen !== wrap) btn.click();
    });
    return { wrap: wrap, btn: btn, drop: drop };
  }
  function runGuard(fn) {
    return function () {
      if (mode() === 'text' || mode() === 'binary') {
        toast('このモードでは実行できません（コードのモードに切り替えてください）');
        return;
      }
      fn();
    };
  }
  var menusWrap = document.querySelector('.mb-menus');
  if (menusWrap) {
    var mRun = makeTopMenu('実行');
    /* 従来の上部ボタンをそのまま「実行」メニューの中へ移す */
    ['btnTopCheckEdit', 'btnTopRun'].forEach(function (id) {
      var b = $(id);
      if (b) {
        b.className = 'mvg-item';
        b.title = id === 'btnTopCheckEdit'
          ? '「チェックと編集」パネルを開きます'
          : '「実行」パネルを開きます';
        mRun.drop.appendChild(b);
      }
    });
    addAll(mRun.drop, [
      sep(),
      item('実行する', 'F5', runGuard(function () { sendKey('F5', {}); })),
      item('デバッグ開始（ステップ実行）', 'Ctrl+Shift+D', runGuard(startDebug)),
      item('ステップ実行（次へ）', 'F10', runGuard(function () {
        var b = $('dbgNext');
        if (b && getComputedStyle(b).display !== 'none' && b.offsetParent !== null) b.click();
        else toast('ステップ実行中だけ使えます（先に「デバッグ開始」を押してください）');
      })),
      item('停止', 'Shift+F5', runGuard(function () { sendKey('F5', { shift: true }); })),
      item('ブレークポイント切替', 'F9', runGuard(function () { sendKey('F9', {}); })),
      sep(),
      item('自動訂正（クイックフィックス）', 'Ctrl+.', function () { sendKey('.', { ctrl: true }); }),
      item('整形する', 'Shift+Alt+F', function () { sendKey('f', { shift: true, alt: true }); }),
      item('テスト（テストケース自動判定）', '', function () { openToolsSection('テストケース'); })
    ]);

    var mTerm = makeTopMenu('実行結果');
    addAll(mTerm.drop, [
      item('出力', 'Ctrl+Shift+U', showOutput),
      item('デバッグコンソール', 'Ctrl+Shift+Y', showDebugConsole),
      item('問題', 'Ctrl+Shift+M', showProblems),
      sep(),
      item('実行結果', 'Ctrl+@', showOutput)
    ]);

    menusWrap.appendChild(mRun.wrap);
    menusWrap.appendChild(mTerm.wrap);

    /* 並びをそろえる（未知の要素は末尾に残す） */
    var order = ['ファイル', '編集', '選択', '表示', '移動', '機能',
      '実行', '実行結果', 'ヘルプ'];
    /* フローチャートの上部ボタンは表示しない（表示メニューから開く。
       ボタン自体は残すので、開閉の仕組みはそのまま使える） */
    var fcBtn = $('btnFlowchart');
    if (fcBtn) fcBtn.style.display = 'none';
    function topLabel(el) {
      var b = el.classList && el.classList.contains('mb-btn') ? el
        : el.querySelector ? el.querySelector('.mb-btn') : null;
      var t = b ? b.textContent.trim() : '';
      if (t.indexOf('機能') === 0) return '機能';
      return t;
    }
    var children = Array.prototype.slice.call(menusWrap.children);
    children.sort(function (a, b) {
      var ia = order.indexOf(topLabel(a));
      var ib = order.indexOf(topLabel(b));
      if (ia < 0) ia = order.length;
      if (ib < 0) ib = order.length;
      return ia - ib;
    });
    children.forEach(function (el) { menusWrap.appendChild(el); });
    /* 別のメニューへマウスを移したら、追加メニューは閉じる
       （2つのメニューが重なって開いたままにならないように） */
    Array.prototype.forEach.call(
      menusWrap.querySelectorAll('.mb-btn'), function (b) {
        b.addEventListener('mouseenter', function () {
          var wrap = b.closest('.mb-menu');
          if (!wrap || !wrap.classList.contains('mvg-top')) closeOurs();
        });
      });
  }

  /* ---------- メニュー項目のキー操作（新規分） ----------
     既存のキー処理より先に受け取るため、window の捕捉段階で処理する */
  var chordK = false, chordTimer = null;
  window.addEventListener('keydown', function (e) {
    var ctrl = e.ctrlKey || e.metaKey;
    var lower = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
    function done() { e.preventDefault(); e.stopPropagation(); }

    if (chordK) {
      chordK = false;
      clearTimeout(chordTimer);
      if (ctrl && lower === 'q') { done(); goLastEdit(); return; }
    }
    if (ctrl && lower === 'k' && !e.shiftKey && !e.altKey) {
      chordK = true;
      chordTimer = setTimeout(function () { chordK = false; }, 2500);
      return; /* 既存処理（案内表示など）はそのまま通す */
    }
    if (ctrl && e.key === 'F12') { done(); goImplementation(); return; }
    if (e.altKey && e.key === 'F3') { done(); goChanged(e.shiftKey ? -1 : 1); return; }
    if (ctrl && e.altKey && lower === 'i') {
      done();
      clickId('btnLearn');
      return;
    }
    if (ctrl && e.altKey && e.key === '/') { done(); showBrowserPreview(); return; }
    if (ctrl && e.shiftKey && lower === 'y') { done(); showDebugConsole(); return; }
    if (ctrl && e.key === '@') {
      done();
      showOutput();
    }
  }, true);

  window.gengoMenuViewGo = { undo: doUndo, redo: doRedo, lastEdit: goLastEdit };
})();
