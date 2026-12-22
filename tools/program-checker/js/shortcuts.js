/* 言語職人 Ver.20261218-24 キーボードショートカット
   一般的なコードエディタのショートカットを、ブラウザでできる範囲で実装したもの。
   ブラウザやOSが先に受け取るキー（Ctrl+W、Ctrl+Tab、Ctrl+N など）は、
   ページ側では止められない場合がある。その旨は一覧（Ctrl+K Ctrl+S）に明記する。 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function mode() { return window.__gengoMode || 'python'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function editorEl() {
    var m = mode();
    if (m === 'text') return $('txtEditor');
    return $('editor');
  }
  function clickId(id) { var b = $(id); if (b) { b.click(); return true; } return false; }
  function toast(msg) {
    var t = $('scToast');
    if (!t) { t = document.createElement('div'); t.id = 'scToast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show';
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.className = ''; }, 2600);
  }

  /* ---------- テキスト編集の基本操作 ---------- */
  function lineRange(ed, pos) {
    var v = ed.value;
    var s = v.lastIndexOf('\n', pos - 1) + 1;
    var e = v.indexOf('\n', pos); if (e < 0) e = v.length;
    return { s: s, e: e };
  }
  function selLines(ed) {
    var a = lineRange(ed, ed.selectionStart);
    var b = lineRange(ed, Math.max(ed.selectionStart, ed.selectionEnd - (ed.selectionEnd > ed.selectionStart ? 1 : 0)));
    return { s: a.s, e: b.e };
  }
  function replaceRange(ed, s, e, text, selS, selE) {
    ed.focus();
    ed.setSelectionRange(s, e);
    var ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (err) {}
    if (!ok) {
      ed.value = ed.value.slice(0, s) + text + ed.value.slice(e);
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (selS != null) ed.setSelectionRange(selS, selE == null ? selS : selE);
  }
  function wordAt(ed, pos) {
    var v = ed.value, s = pos, e = pos;
    var isW = function (ch) { return ch && /[A-Za-z0-9_$]/.test(ch) || (ch && ch.charCodeAt(0) > 127); };
    if (!isW(v[s]) && isW(v[s - 1])) { s--; e--; }
    if (!isW(v[s])) return null;
    while (s > 0 && isW(v[s - 1])) s--;
    while (e < v.length && isW(v[e])) e++;
    return { word: v.slice(s, e), s: s, e: e };
  }
  function commentMark() {
    var m = mode();
    if (m === 'python') return '#';
    if (m === 'sql') return '--';
    if (m === 'css') return null;
    return '//';
  }
  function toggleComment(ed, force) {
    var mark = commentMark();
    var r = selLines(ed);
    var lines = ed.value.slice(r.s, r.e).split('\n');
    var out;
    if (!mark) { /* CSS / Web の style などはブロックコメント */
      var text = ed.value.slice(r.s, r.e);
      var wrapped = /^\s*\/\*/.test(text) && /\*\/\s*$/.test(text);
      out = (wrapped && force !== 'add') ? text.replace(/^(\s*)\/\*\s?/, '$1').replace(/\s?\*\/(\s*)$/, '$1')
                                         : '/* ' + text + ' */';
      replaceRange(ed, r.s, r.e, out, r.s, r.s + out.length);
      return;
    }
    var allCommented = lines.every(function (l) { return !l.trim() || l.trim().indexOf(mark) === 0; });
    var remove = force === 'remove' || (force !== 'add' && allCommented);
    out = lines.map(function (l) {
      if (!l.trim()) return l;
      if (remove) return l.replace(new RegExp('^(\\s*)' + mark.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + ' ?'), '$1');
      var indent = l.match(/^\s*/)[0];
      return indent + mark + ' ' + l.slice(indent.length);
    }).join('\n');
    replaceRange(ed, r.s, r.e, out, r.s, r.s + out.length);
  }
  function moveLine(ed, dir, copy) {
    var r = selLines(ed);
    var v = ed.value;
    var text = v.slice(r.s, r.e);
    if (copy) {
      var ins = text + '\n';
      var at = dir > 0 ? r.e + 1 : r.s;
      if (dir > 0 && r.e >= v.length) { replaceRange(ed, r.e, r.e, '\n' + text, r.e + 1, r.e + 1 + text.length); return; }
      replaceRange(ed, at, at, ins, at, at + text.length);
      return;
    }
    if (dir < 0) {
      if (r.s === 0) return;
      var prev = lineRange(ed, r.s - 1);
      var prevText = v.slice(prev.s, prev.e);
      replaceRange(ed, prev.s, r.e, text + '\n' + prevText, prev.s, prev.s + text.length);
    } else {
      if (r.e >= v.length) return;
      var next = lineRange(ed, r.e + 1);
      var nextText = v.slice(next.s, next.e);
      replaceRange(ed, r.s, next.e, nextText + '\n' + text, r.s + nextText.length + 1, r.s + nextText.length + 1 + text.length);
    }
  }
  function indentLines(ed, dir) {
    var r = selLines(ed);
    var lines = ed.value.slice(r.s, r.e).split('\n');
    var out = lines.map(function (l) {
      if (dir > 0) return '    ' + l;
      return l.replace(/^( {1,4}|\t)/, '');
    }).join('\n');
    replaceRange(ed, r.s, r.e, out, r.s, r.s + out.length);
  }
  function jumpBracket(ed) {
    var v = ed.value, pos = ed.selectionStart;
    var pairs = { '(': ')', '[': ']', '{': '}', ')': '(', ']': '[', '}': '{' };
    var ch = v[pos], at = pos;
    if (!pairs[ch]) { ch = v[pos - 1]; at = pos - 1; }
    if (!pairs[ch]) { toast('対応する括弧が見つかりません'); return; }
    var open = '([{'.indexOf(ch) >= 0;
    var depth = 0, i = at;
    while (i >= 0 && i < v.length) {
      if (v[i] === ch) depth++;
      else if (v[i] === pairs[ch]) { depth--; if (depth === 0) { ed.setSelectionRange(i, i + 1); scrollToPos(ed, i); return; } }
      i += open ? 1 : -1;
    }
    toast('対応する括弧が見つかりません');
  }
  function scrollToPos(ed, pos) {
    var before = ed.value.slice(0, pos);
    var line = before.split('\n').length - 1;
    var cs = getComputedStyle(ed);
    var lh = parseFloat(cs.lineHeight) || 22;
    ed.scrollTop = Math.max(0, line * lh - ed.clientHeight / 3);
  }
  function goLine(ed, n) {
    var lines = ed.value.split('\n');
    n = Math.max(1, Math.min(lines.length, n));
    var pos = 0;
    for (var i = 0; i < n - 1; i++) pos += lines[i].length + 1;
    ed.focus(); ed.setSelectionRange(pos, pos + lines[n - 1].length);
    scrollToPos(ed, pos);
  }

  /* ---------- 複数カーソル（Alt+クリック等） ---------- */
  var multiCarets = []; /* 追加カーソルの位置（主カーソルは selection） */
  var caretLayer = null;
  function drawCarets(ed) {
    if (!caretLayer) { caretLayer = document.createElement('div'); caretLayer.id = 'scCarets'; document.body.appendChild(caretLayer); }
    caretLayer.innerHTML = '';
    if (!multiCarets.length || !ed) return;
    var rect = ed.getBoundingClientRect(), cs = getComputedStyle(ed);
    var padL = parseFloat(cs.paddingLeft) || 12, padT = parseFloat(cs.paddingTop) || 12;
    var lh = parseFloat(cs.lineHeight) || 22, fs = parseFloat(cs.fontSize) || 14;
    var ctx = document.createElement('canvas').getContext('2d');
    ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var lines = ed.value.split('\n');
    multiCarets.forEach(function (pos) {
      var before = ed.value.slice(0, pos).split('\n');
      var li = before.length - 1, colText = before[li].replace(/\t/g, '    ');
      var x = rect.left + padL + ctx.measureText(colText).width - ed.scrollLeft;
      var y = rect.top + padT + li * lh - ed.scrollTop;
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
      var bar = document.createElement('div');
      bar.className = 'sc-caret';
      bar.style.left = x + 'px'; bar.style.top = y + 'px'; bar.style.height = fs + 'px';
      caretLayer.appendChild(bar);
    });
    void lines;
  }
  function clearMulti(ed) { multiCarets = []; drawCarets(ed); }
  function multiInsert(ed, text) {
    /* 主カーソル＋追加カーソルの全位置に同じ文字を入れる（後ろから処理） */
    var positions = multiCarets.concat([ed.selectionStart]).sort(function (a, b) { return b - a; });
    var v = ed.value;
    var selS = ed.selectionStart, selE = ed.selectionEnd;
    positions.forEach(function (p) {
      var del = (p === selS && selE > selS) ? selE - selS : 0;
      v = v.slice(0, p) + text + v.slice(p + del);
    });
    var shift = function (p) {
      var add = 0;
      positions.forEach(function (q) { if (q < p || (q === p && q !== selS)) add += text.length; });
      return p + add;
    };
    var newMain = selS + text.length + positions.filter(function (q) { return q < selS; }).length * text.length;
    multiCarets = multiCarets.map(function (p) { return shift(p) + (p >= selS ? text.length : 0) - (p === selS ? text.length : 0); });
    ed.value = v;
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    ed.focus(); ed.setSelectionRange(newMain, newMain);
    drawCarets(ed);
  }
  function multiBackspace(ed) {
    var positions = multiCarets.concat([ed.selectionStart]).sort(function (a, b) { return b - a; });
    var v = ed.value, main = ed.selectionStart;
    positions.forEach(function (p) { if (p > 0) v = v.slice(0, p - 1) + v.slice(p); });
    multiCarets = multiCarets.map(function (p) {
      return p - positions.filter(function (q) { return q <= p && q > 0; }).length;
    });
    var newMain = main - positions.filter(function (q) { return q <= main && q > 0; }).length;
    ed.value = v;
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    ed.focus(); ed.setSelectionRange(Math.max(0, newMain), Math.max(0, newMain));
    drawCarets(ed);
  }

  /* ---------- 検索・置換バー ---------- */
  var findState = { caseSensitive: false, regex: false, wholeWord: false, last: '' };
  function findBar(replace) {
    var bar = $('scFindBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'scFindBar';
      bar.innerHTML =
        '<input id="scFindQ" type="text" placeholder="検索" aria-label="検索する文字">' +
        '<span id="scFindCount"></span>' +
        '<button type="button" id="scFindPrev" title="前を検索 (Shift+F3)">↑</button>' +
        '<button type="button" id="scFindNext" title="次を検索 (F3)">↓</button>' +
        '<button type="button" id="scFindCase" title="大文字小文字を区別 (Alt+C)">Aa</button>' +
        '<button type="button" id="scFindWord" title="単語単位 (Alt+W)">単語</button>' +
        '<button type="button" id="scFindRe" title="正規表現 (Alt+R)">.*</button>' +
        '<input id="scRepQ" type="text" placeholder="置換後の文字" aria-label="置換後の文字" style="display:none">' +
        '<button type="button" id="scRepOne" style="display:none">置換</button>' +
        '<button type="button" id="scRepAll" style="display:none">全部置換</button>' +
        '<button type="button" id="scFindClose" title="閉じる (Esc)">✖</button>';
      document.body.appendChild(bar);
      $('scFindNext').onclick = function () { findNext(1); };
      $('scFindPrev').onclick = function () { findNext(-1); };
      $('scFindClose').onclick = closeFind;
      $('scFindCase').onclick = function () { findState.caseSensitive = !findState.caseSensitive; syncFindBtns(); updateFindCount(); };
      $('scFindWord').onclick = function () { findState.wholeWord = !findState.wholeWord; syncFindBtns(); updateFindCount(); };
      $('scFindRe').onclick = function () { findState.regex = !findState.regex; syncFindBtns(); updateFindCount(); };
      $('scFindQ').addEventListener('input', updateFindCount);
      $('scFindQ').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); findNext(e.shiftKey ? -1 : 1); }
        if (e.key === 'Escape') closeFind();
      });
      $('scRepOne').onclick = replaceOne;
      $('scRepAll').onclick = replaceAll;
    }
    bar.style.display = 'flex';
    var showRep = !!replace;
    ['scRepQ', 'scRepOne', 'scRepAll'].forEach(function (id) { $(id).style.display = showRep ? '' : 'none'; });
    var ed = editorEl();
    var sel = ed && ed.selectionEnd > ed.selectionStart ? ed.value.slice(ed.selectionStart, ed.selectionEnd) : '';
    if (sel && sel.indexOf('\n') < 0) $('scFindQ').value = sel;
    syncFindBtns(); updateFindCount();
    $('scFindQ').focus(); $('scFindQ').select();
  }
  function syncFindBtns() {
    if (!$('scFindCase')) return;
    $('scFindCase').classList.toggle('on', findState.caseSensitive);
    $('scFindWord').classList.toggle('on', findState.wholeWord);
    $('scFindRe').classList.toggle('on', findState.regex);
  }
  function closeFind() { var b = $('scFindBar'); if (b) b.style.display = 'none'; var ed = editorEl(); if (ed) ed.focus(); }
  function findMatches() {
    var ed = editorEl(); if (!ed) return [];
    var q = $('scFindQ') ? $('scFindQ').value : findState.last;
    if (!q) return [];
    findState.last = q;
    var out = [], m;
    try {
      var pat = findState.regex ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (findState.wholeWord) pat = '\\b' + pat + '\\b';
      var re = new RegExp(pat, 'g' + (findState.caseSensitive ? '' : 'i'));
      while ((m = re.exec(ed.value)) !== null) {
        out.push({ s: m.index, e: m.index + m[0].length });
        if (m[0].length === 0) re.lastIndex++;
        if (out.length > 5000) break;
      }
    } catch (e) { return []; }
    return out;
  }
  function updateFindCount() {
    var c = $('scFindCount'); if (!c) return;
    var ms = findMatches();
    c.textContent = $('scFindQ').value ? (ms.length ? ms.length + ' 件' : '見つかりません') : '';
  }
  function findNext(dir) {
    var ed = editorEl(); if (!ed) return;
    if (!$('scFindBar') || $('scFindBar').style.display === 'none') { findBar(false); return; }
    var ms = findMatches(); if (!ms.length) { toast('見つかりません'); return; }
    var pos = dir > 0 ? ed.selectionEnd : ed.selectionStart;
    var target = null, i;
    if (dir > 0) { for (i = 0; i < ms.length; i++) if (ms[i].s >= pos) { target = ms[i]; break; } if (!target) target = ms[0]; }
    else { for (i = ms.length - 1; i >= 0; i--) if (ms[i].e <= pos) { target = ms[i]; break; } if (!target) target = ms[ms.length - 1]; }
    ed.focus(); ed.setSelectionRange(target.s, target.e); scrollToPos(ed, target.s);
    updateFindCount();
  }
  function replaceOne() {
    var ed = editorEl(); var ms = findMatches(); if (!ms.length) return;
    var cur = ms.filter(function (m) { return m.s === ed.selectionStart && m.e === ed.selectionEnd; })[0];
    if (!cur) { findNext(1); return; }
    replaceRange(ed, cur.s, cur.e, $('scRepQ').value, cur.s, cur.s + $('scRepQ').value.length);
    updateFindCount(); findNext(1);
  }
  function replaceAll() {
    var ed = editorEl(); var ms = findMatches(); if (!ms.length) { toast('見つかりません'); return; }
    var rep = $('scRepQ').value, v = ed.value;
    for (var i = ms.length - 1; i >= 0; i--) v = v.slice(0, ms[i].s) + rep + v.slice(ms[i].e);
    replaceRange(ed, 0, ed.value.length, v, 0, 0);
    toast(ms.length + ' 件を置換しました'); updateFindCount();
  }

  /* ---------- コマンドパレット／一覧／記号一覧 ---------- */
  function modal(id, title) {
    var m = $(id);
    if (!m) {
      m = document.createElement('div'); m.id = id; m.className = 'sc-modal';
      m.innerHTML = '<div class="sc-card"><div class="sc-head"><span>' + esc(title) + '</span>' +
        '<button type="button" class="sc-x" aria-label="閉じる">✖</button></div><div class="sc-body"></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target === m || e.target.className === 'sc-x') m.style.display = 'none'; });
    }
    m.style.display = 'flex';
    return m.querySelector('.sc-body');
  }
  function closeModals() {
    document.querySelectorAll('.sc-modal').forEach(function (m) { m.style.display = 'none'; });
  }

  var COMMANDS = [
    ['チェックする', 'Ctrl+Shift+K（便利機能側）', function () { clickId('btnCheck') || clickId('btnCCheck'); }],
    ['実行する', 'F5', function () { runCurrent(); }],
    ['自動訂正（クイックフィックス）', 'Ctrl+.', function () { clickId('btnFix') || clickId('btnCFix') || clickId('btnWebFix') || clickId('btnKtFix') || clickId('btnJavaFix') || clickId('btnJsFix'); }],
    ['整形する', 'Shift+Alt+F', function () { formatCurrent(); }],
    ['検索', 'Ctrl+F', function () { findBar(false); }],
    ['置換', 'Ctrl+H', function () { findBar(true); }],
    ['行へ移動', 'Ctrl+G', function () { gotoLinePrompt(); }],
    ['定義へ移動', 'F12', function () { goDefinition(); }],
    ['参照を表示', 'Shift+F12', function () { showReferences(); }],
    ['名前の変更', 'F2', function () { renameSymbol(); }],
    ['ホバーヒントを表示', 'Ctrl+K Ctrl+I', function () { hoverAtCaret(); }],
    ['設定を開く', 'Ctrl+,', function () { clickId('btnSettings'); }],
    ['ショートカット一覧', 'Ctrl+K Ctrl+S', function () { showShortcutList(); }],
    ['タブ（ファイル）を開く', 'Ctrl+P', function () { quickOpen(); }],
    ['記号一覧', 'Ctrl+T / Ctrl+Shift+O', function () { showSymbols(); }],
    ['問題（チェック結果）へ', 'Ctrl+Shift+M', function () { var i = $('issues'); if (i) i.scrollIntoView({ behavior: 'smooth' }); }],
    ['出力へ', 'Ctrl+Shift+U / Ctrl+`', function () { var c = $('console'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }],
    ['全画面', 'F11', function () { toggleFullscreen(); }],
    ['集中モード（メニューを隠す）', 'Ctrl+K Z', function () { toggleZen(); }],
    ['折り返し切替', 'Alt+Z', function () { clickId('btnWrap') || clickId('btnCWrap') || clickId('btnWebWrap') || clickId('btnKtWrap') || clickId('btnTxtWrap'); }],
    ['行コメント切替', 'Ctrl+/', function () { var ed = editorEl(); if (ed) toggleComment(ed); }],
    ['行末の空白を削除', 'Ctrl+K Ctrl+X', function () { trimTrailing(); }],
    ['言語モードを変更', 'Ctrl+K M', function () { changeLanguage(); }],
    ['フローチャート', '', function () { clickId('btnFlowchart') || toast('フローチャートは表示メニューから開けます'); }],
    ['マニュアル', '', function () { clickId('btnManual'); }],
    ['便利機能パネル', 'Ctrl+Shift+T（便利機能側）', function () { if (window.__toolExt) window.__toolExt.togglePanel(); }]
  ];
  function commandPalette() {
    var body = modal('scPalette', 'コマンド');
    body.innerHTML = '<input id="scPalQ" type="text" placeholder="コマンド名で絞り込み" aria-label="コマンド名で絞り込み">' +
      '<div id="scPalList" class="sc-list"></div>';
    var q = $('scPalQ'), list = $('scPalList'), sel = 0;
    function render() {
      var kw = q.value.trim().toLowerCase();
      var items = COMMANDS.filter(function (c) { return !kw || c[0].toLowerCase().indexOf(kw) >= 0; });
      sel = Math.min(sel, Math.max(0, items.length - 1));
      list.innerHTML = items.map(function (c, i) {
        return '<div class="sc-item' + (i === sel ? ' sel' : '') + '" data-i="' + i + '"><span>' + esc(c[0]) + '</span><span class="sc-key">' + esc(c[1]) + '</span></div>';
      }).join('') || '<div class="sc-item">該当なし</div>';
      list.querySelectorAll('.sc-item[data-i]').forEach(function (el) {
        el.onclick = function () { run(items[+el.getAttribute('data-i')]); };
      });
      q._items = items;
    }
    function run(c) { closeModals(); if (c) setTimeout(c[2], 30); }
    q.addEventListener('input', function () { sel = 0; render(); });
    q.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel++; render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(q._items[sel]); }
      else if (e.key === 'Escape') closeModals();
    });
    render(); q.focus();
  }

  var SHORTCUT_ROWS = [
    ['全般', 'Ctrl+Shift+P / F1', 'コマンドパレット', '対応'],
    ['全般', 'Ctrl+P', 'タブ（ファイル）を開く', '対応'],
    ['全般', 'Ctrl+Shift+N', '新しいウィンドウ', 'ブラウザが先に受け取るため不可（Ctrl+K O で新しいタブに開く）'],
    ['全般', 'Ctrl+Shift+W', 'ウィンドウを閉じる', 'ブラウザが先に受け取るため不可'],
    ['全般', 'Ctrl+,', '設定', '対応'],
    ['全般', 'Ctrl+K Ctrl+S', 'ショートカット一覧', '対応'],
    ['基本編集', 'Ctrl+X / Ctrl+C（選択なし）', '行を切り取り／コピー', '対応'],
    ['基本編集', 'Alt+↑ / ↓', '行を上／下へ移動', '対応'],
    ['基本編集', 'Shift+Alt+↓ / ↑', '行を下／上へコピー', '対応'],
    ['基本編集', 'Ctrl+Shift+K', '行を削除', '対応（エディタ内）'],
    ['基本編集', 'Ctrl+Enter / Ctrl+Shift+Enter', '下／上に行を挿入', '対応'],
    ['基本編集', 'Ctrl+Shift+\\', '対応する括弧へ移動', '対応'],
    ['基本編集', 'Ctrl+] / Ctrl+[', '字下げを増やす／減らす', '対応'],
    ['基本編集', 'Home / End、Ctrl+Home / End', '行頭／行末、ファイル先頭／末尾', '対応（ブラウザ標準）'],
    ['基本編集', 'Ctrl+↑ / ↓', '1行スクロール', '対応'],
    ['基本編集', 'Alt+PgUp / PgDn', '1ページスクロール', '対応'],
    ['基本編集', 'Ctrl+Shift+[ / ]、Ctrl+K Ctrl+[ / ] / 0 / J', '折りたたみ／展開', 'テキスト枠の仕組み上、未対応'],
    ['基本編集', 'Ctrl+K Ctrl+C / Ctrl+K Ctrl+U', '行コメント追加／削除', '対応'],
    ['基本編集', 'Ctrl+/', '行コメント切替', '対応'],
    ['基本編集', 'Shift+Alt+A', 'ブロックコメント切替', '対応'],
    ['基本編集', 'Alt+Z', '折り返し切替', '対応'],
    ['基本編集', 'Ctrl+M', 'Tabキーでフォーカス移動に切替', '対応'],
    ['検索と置換', 'Ctrl+F / Ctrl+H', '検索／置換', '対応'],
    ['検索と置換', 'F3 / Shift+F3', '次／前を検索', '対応'],
    ['検索と置換', 'Alt+Enter', '検索に合う所をすべて選択', '一部対応（複数カーソルとして選択）'],
    ['検索と置換', 'Ctrl+D', '次の同じ単語も選択', '一部対応（複数カーソル）'],
    ['検索と置換', 'Ctrl+K Ctrl+D', '最後の選択を次へ移す', '一部対応'],
    ['検索と置換', 'Alt+C / Alt+R / Alt+W', '大文字区別／正規表現／単語単位', '対応（検索バー内）'],
    ['複数カーソルと選択', 'Alt+クリック', 'カーソルを追加', '対応（入力・削除が全カーソルに効く）'],
    ['複数カーソルと選択', 'Ctrl+Alt+↑ / ↓', '上／下にカーソルを追加', '対応'],
    ['複数カーソルと選択', 'Ctrl+U', '最後のカーソル操作を取り消す', '一部対応（追加カーソルを1つ戻す）'],
    ['複数カーソルと選択', 'Shift+Alt+I', '選択した各行の末尾にカーソル', '対応'],
    ['複数カーソルと選択', 'Ctrl+L', '現在の行を選択', '対応'],
    ['複数カーソルと選択', 'Ctrl+Shift+L / Ctrl+F2', '同じ単語をすべて選択', '一部対応（複数カーソル）'],
    ['複数カーソルと選択', 'Shift+Alt+→ / ←', '選択を広げる／狭める', '対応'],
    ['複数カーソルと選択', 'Shift+Alt+ドラッグ、Ctrl+Shift+Alt+矢印', '矩形（列）選択', '一部対応（各行にカーソルを置く形）'],
    ['言語編集', 'Ctrl+Space / Ctrl+I', '入力補助を出す', '対応'],
    ['言語編集', 'Ctrl+Shift+Space', '引数のヒント', '対応（ホバーヒント）'],
    ['言語編集', 'Shift+Alt+F', '整形', '対応'],
    ['言語編集', 'Ctrl+K Ctrl+F', '選択範囲を整形', '一部対応（全体を整形）'],
    ['言語編集', 'F12', '定義へ移動', '対応'],
    ['言語編集', 'Alt+F12', '定義をのぞく', '対応（ホバーヒント）'],
    ['言語編集', 'Ctrl+K F12', '定義を横に開く', '一部対応（定義へ移動）'],
    ['言語編集', 'Ctrl+.', 'クイックフィックス（自動訂正）', '対応'],
    ['言語編集', 'Shift+F12', '参照を表示', '対応'],
    ['言語編集', 'F2', '名前の変更', '対応'],
    ['言語編集', 'Ctrl+K Ctrl+I', 'ホバーヒントを表示', '対応'],
    ['言語編集', 'Ctrl+K Ctrl+X', '行末の空白を削除', '対応'],
    ['言語編集', 'Ctrl+K M', '言語モードを変更', '対応'],
    ['移動', 'Ctrl+T', '記号一覧', '対応'],
    ['移動', 'Ctrl+G', '行へ移動', '対応'],
    ['移動', 'Ctrl+Shift+O', 'このファイルの記号へ', '対応'],
    ['移動', 'Ctrl+Shift+M', '問題（チェック結果）へ', '対応'],
    ['移動', 'F8 / Shift+F8', '次／前のエラー・警告へ', '対応'],
    ['移動', 'Alt+← / →', '戻る／進む（カーソル位置）', '対応'],
    ['エディタ管理', 'Ctrl+F4 / Ctrl+W', 'タブを閉じる', '一部対応（Ctrl+Wはブラウザが先に受け取る場合あり）'],
    ['エディタ管理', 'Ctrl+K F', 'フローチャートを開く／閉じる', '対応'],
    ['エディタ管理', 'Ctrl+\\', 'エディタを分割', '一部対応（テキストは分割表示、他はフローチャート）'],
    ['エディタ管理', 'Ctrl+1 / 2 / 3', '1／2／3番目の枠へ', '対応（エディタ／ブロック／出力）'],
    ['エディタ管理', 'Ctrl+K Ctrl+← / →', '前／次の枠へ', '一部対応'],
    ['エディタ管理', 'Ctrl+Shift+PgUp / PgDn', 'タブを左／右へ移動', '一部対応'],
    ['エディタ管理', 'Ctrl+K ← / →', '枠を移動', '一部対応（タブ移動）'],
    ['ファイル管理', 'Ctrl+N', '新しいファイル（タブ）', '一部対応（ブラウザが先に受け取る場合あり）'],
    ['ファイル管理', 'Ctrl+O', 'ファイルを開く', '対応'],
    ['ファイル管理', 'Ctrl+S', '保存', '対応'],
    ['ファイル管理', 'Ctrl+Shift+S', '名前を付けて保存', '対応'],
    ['ファイル管理', 'Ctrl+K S', 'すべて保存', '対応（自動保存の確認）'],
    ['ファイル管理', 'Ctrl+K Ctrl+W', 'すべて閉じる', '一部対応'],
    ['ファイル管理', 'Ctrl+Shift+T', '閉じたタブを開き直す', '一部対応（便利機能パネルと重なる場合はそちら）'],
    ['ファイル管理', 'Ctrl+K Enter', 'プレビューを開く', '一部対応（Webプレビュー／マニュアル）'],
    ['ファイル管理', 'Ctrl+Tab / Ctrl+Shift+Tab', '次／前のタブ', 'ブラウザが先に受け取るため不可（Alt+PgDn等で代用可）'],
    ['ファイル管理', 'Ctrl+K P', 'ファイルのパスをコピー', '一部対応（タブ名をコピー）'],
    ['ファイル管理', 'Ctrl+K R', 'エクスプローラーで表示', 'ブラウザでは不可'],
    ['ファイル管理', 'Ctrl+K O', '新しいウィンドウで開く', '対応（新しいタブ）'],
    ['表示', 'F11', '全画面', '対応'],
    ['表示', 'Shift+Alt+0', 'レイアウト切替（エディタ／ブロック）', '対応'],
    ['表示', 'Ctrl+= / Ctrl+-', '文字を大きく／小さく', '対応'],
    ['表示', 'Ctrl+B', 'サイドバー表示切替', '一部対応（メニュー表示切替）'],
    ['表示', 'Ctrl+Shift+E', 'エクスプローラー（サンプル）', '一部対応'],
    ['表示', 'Ctrl+Shift+F', '検索', '対応（検索バー）'],
    ['表示', 'Ctrl+Shift+G', 'フローチャート', '対応'],
    ['表示', 'Ctrl+Shift+D', 'デバッグ', '対応'],
    ['表示', 'Ctrl+Shift+X', '便利機能', '対応'],
    ['表示', 'Ctrl+Shift+H', 'ファイル内検索・置換', '対応（置換バー）'],
    ['表示', 'Ctrl+Shift+J', '検索の詳細切替', '一部対応（検索バー）'],
    ['表示', 'Ctrl+Shift+U', '出力', '対応'],
    ['表示', 'Ctrl+Shift+V / Ctrl+K V', 'プレビュー', '一部対応（Webプレビュー／マニュアル）'],
    ['表示', 'Ctrl+K Z', '集中モード（Esc Escで解除）', '対応'],
    ['デバッグ', 'F9', 'ブレークポイント切替', '対応'],
    ['デバッグ', 'F5', '実行／続ける', '対応'],
    ['デバッグ', 'Shift+F5', '停止', '一部対応（強制停止ボタン）'],
    ['デバッグ', 'F11 / Shift+F11', 'ステップイン／アウト', '一部対応（次へ／前へ）'],
    ['デバッグ', 'F10', 'ステップオーバー', '一部対応（次へ）'],
    ['実行結果', 'Ctrl+`', '実行結果（出力）表示', '対応'],
    ['実行結果', 'Ctrl+Shift+`', '実行結果へ移動', '対応'],
    ['実行結果', 'Ctrl+C / Ctrl+V', 'コピー／貼り付け', '対応（ブラウザ標準）'],
    ['実行結果', 'Ctrl+↑ / ↓、Shift+PgUp / PgDn、Ctrl+Home / End', 'スクロール', '対応（エディタ内）']
  ];
  function showShortcutList() {
    var body = modal('scList', 'キーボードショートカット一覧');
    var html = '<p class="sc-note">ブラウザやOSが先に受け取るキー（Ctrl+W、Ctrl+Tab、Ctrl+N など）は、ページ側では止められない場合があります。その場合は「不可／一部対応」と書いています。</p>' +
      '<input id="scListQ" type="text" placeholder="キーや操作名で絞り込み" aria-label="ショートカットの絞り込み"><div id="scListBody"></div>';
    body.innerHTML = html;
    function render() {
      var kw = $('scListQ').value.trim().toLowerCase();
      var rows = SHORTCUT_ROWS.filter(function (r) { return !kw || r.join(' ').toLowerCase().indexOf(kw) >= 0; });
      $('scListBody').innerHTML = '<table class="sc-table"><tr><th>分類</th><th>キー</th><th>操作</th><th>状態</th></tr>' +
        rows.map(function (r) {
          return '<tr><td>' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b></td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>';
        }).join('') + '</table>';
    }
    $('scListQ').addEventListener('input', render);
    render(); $('scListQ').focus();
  }

  function symbols() {
    var ed = editorEl(); if (!ed) return [];
    var out = [], lines = ed.value.split('\n');
    var pats = [
      /^\s*def\s+([A-Za-z_]\w*)/, /^\s*class\s+([A-Za-z_]\w*)/,
      /^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/,
      /^\s*fun\s+(?:[\w.]+\.)?([A-Za-z_]\w*)/,
      /^\s*(?:public|private|protected|static|final|\s)*[A-Za-z_][\w<>\[\]]*\s+([A-Za-z_]\w*)\s*\([^)]*\)\s*\{/,
      /^\s*(?:int|double|float|char|void|long|bool|size_t)\s+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{/,
      /^CREATE\s+(?:TABLE|VIEW|FUNCTION|PROCEDURE)\s+(?:IF\s+NOT\s+EXISTS\s+)?["'`]?([A-Za-z_]\w*)/i,
      /^([.#][A-Za-z_-][\w-]*)\s*[,{]/
    ];
    lines.forEach(function (line, i) {
      for (var j = 0; j < pats.length; j++) {
        var m = line.match(pats[j]);
        if (m) { out.push({ name: m[1], line: i + 1, text: line.trim() }); break; }
      }
    });
    return out;
  }
  function showSymbols() {
    var body = modal('scSymbols', '記号一覧（関数・クラスなど）');
    var syms = symbols();
    body.innerHTML = '<input id="scSymQ" type="text" placeholder="名前で絞り込み" aria-label="記号名で絞り込み"><div id="scSymList" class="sc-list"></div>';
    function render() {
      var kw = $('scSymQ').value.trim().toLowerCase();
      var items = syms.filter(function (s) { return !kw || s.name.toLowerCase().indexOf(kw) >= 0; });
      $('scSymList').innerHTML = items.map(function (s, i) {
        return '<div class="sc-item" data-i="' + i + '"><span>' + esc(s.name) + '　<span class="sc-key">' + esc(s.text) + '</span></span><span class="sc-key">' + s.line + '行目</span></div>';
      }).join('') || '<div class="sc-item">関数やクラスが見つかりません</div>';
      $('scSymList').querySelectorAll('.sc-item[data-i]').forEach(function (el) {
        el.onclick = function () { closeModals(); goLine(editorEl(), items[+el.getAttribute('data-i')].line); };
      });
    }
    $('scSymQ').addEventListener('input', render);
    render(); $('scSymQ').focus();
  }
  function quickOpen() {
    var body = modal('scQuick', 'タブ（ファイル）を開く');
    var tabs = Array.prototype.slice.call(document.querySelectorAll('#tabs .ftab, #fileTabs .ftab'));
    body.innerHTML = '<input id="scQuickQ" type="text" placeholder="タブ名で絞り込み" aria-label="タブ名で絞り込み"><div id="scQuickList" class="sc-list"></div>';
    function render() {
      var kw = $('scQuickQ').value.trim().toLowerCase();
      var items = tabs.filter(function (t) { return !kw || t.textContent.toLowerCase().indexOf(kw) >= 0; });
      $('scQuickList').innerHTML = items.map(function (t, i) {
        return '<div class="sc-item" data-i="' + i + '"><span>' + esc(t.textContent.replace(/[✎×]/g, '').trim()) + '</span></div>';
      }).join('') || '<div class="sc-item">タブが見つかりません</div>';
      $('scQuickList').querySelectorAll('.sc-item[data-i]').forEach(function (el) {
        el.onclick = function () { closeModals(); items[+el.getAttribute('data-i')].click(); };
      });
    }
    $('scQuickQ').addEventListener('input', render);
    render(); $('scQuickQ').focus();
  }
  function gotoLinePrompt() {
    var ed = editorEl(); if (!ed) return;
    var total = ed.value.split('\n').length;
    var cur = ed.value.slice(0, ed.selectionStart).split('\n').length;
    var ans = window.prompt('何行目へ移動しますか？（1〜' + total + '、今は' + cur + '行目）', String(cur));
    if (ans != null && /^\d+$/.test(ans.trim())) goLine(ed, parseInt(ans, 10));
  }
  function goDefinition() {
    var ed = editorEl(); if (!ed) return;
    var w = wordAt(ed, ed.selectionStart);
    if (!w) { toast('定義へ移動：名前の上にカーソルを置いてください'); return; }
    var syms = symbols().filter(function (s) { return s.name === w.word; });
    if (syms.length) { goLine(ed, syms[0].line); toast(w.word + ' の定義（' + syms[0].line + '行目）へ移動しました'); }
    else toast(w.word + ' の定義はこのコードの中に見つかりません（標準の命令かもしれません）');
  }
  function showReferences() {
    var ed = editorEl(); if (!ed) return;
    var w = wordAt(ed, ed.selectionStart);
    if (!w) { toast('参照を表示：名前の上にカーソルを置いてください'); return; }
    var re = new RegExp('\\b' + w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
    var lines = ed.value.split('\n'), hits = [];
    lines.forEach(function (line, i) { if (re.test(line)) hits.push({ line: i + 1, text: line.trim() }); re.lastIndex = 0; });
    var body = modal('scRefs', '「' + w.word + '」の参照（' + hits.length + 'か所）');
    body.innerHTML = '<div class="sc-list">' + hits.map(function (h, i) {
      return '<div class="sc-item" data-i="' + i + '"><span>' + esc(h.text) + '</span><span class="sc-key">' + h.line + '行目</span></div>';
    }).join('') + '</div>';
    body.querySelectorAll('.sc-item[data-i]').forEach(function (el) {
      el.onclick = function () { closeModals(); goLine(ed, hits[+el.getAttribute('data-i')].line); };
    });
  }
  function renameSymbol() {
    var ed = editorEl(); if (!ed) return;
    var w = wordAt(ed, ed.selectionStart);
    if (!w) { toast('名前の変更：名前の上にカーソルを置いてください'); return; }
    var ans = window.prompt('「' + w.word + '」の新しい名前（このコードの中の同じ名前を全部変えます）', w.word);
    if (!ans || ans === w.word) return;
    if (!/^[A-Za-z_$][\w$]*$/.test(ans)) { toast('名前として使えない文字が含まれています'); return; }
    var re = new RegExp('\\b' + w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
    var count = (ed.value.match(re) || []).length;
    replaceRange(ed, 0, ed.value.length, ed.value.replace(re, ans), w.s, w.s + ans.length);
    toast(count + 'か所を「' + ans + '」に変えました');
  }
  function trimTrailing() {
    var ed = editorEl(); if (!ed) return;
    var pos = ed.selectionStart;
    replaceRange(ed, 0, ed.value.length, ed.value.replace(/[ \t]+$/gm, ''), pos, pos);
    toast('行末の空白を削除しました');
  }
  function hoverAtCaret() {
    if (typeof window.gengoHoverAtCaret === 'function') window.gengoHoverAtCaret();
    else toast('ホバーヒントは、名前の上にマウスカーソルを合わせると出ます');
  }
  function formatCurrent() {
    if (window.__toolExt && window.__toolExt.extraFormat) { /* 整形はボタン経由が確実 */ }
    if (!clickId('btnFormat') && !clickId('btnWebFormat')) toast('整形ボタンが見つかりません');
  }
  function runCurrent() {
    var m = mode();
    var id = m === 'c' ? 'btnCRun' : m === 'web' ? 'btnWebRunJs' : m === 'kotlin' ? 'btnKtRun' : 'btnRun';
    if (!clickId(id)) clickId('btnRun');
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) {
      var pr = document.documentElement.requestFullscreen();
      if (pr && pr.catch) pr.catch(function () { toast('全画面にできませんでした（ブラウザが許可しませんでした）'); });
    }
  }
  var zen = false;
  function toggleZen() {
    zen = !zen;
    document.body.classList.toggle('sc-zen', zen);
    toast(zen ? '集中モード：メニューを隠しました（Escを2回で解除）' : '集中モードを解除しました');
  }
  function changeLanguage() {
    var modes = [['python', 'modeBtnPy', 'Python'], ['c', 'modeBtnC', 'C言語'], ['web', 'modeBtnWeb', 'Web'],
      ['kotlin', 'modeBtnKt', 'Kotlin'], ['java', 'modeBtnJava', 'Java'], ['javascript', 'modeBtnJs', 'JavaScript'],
      ['sql', 'modeBtnSql', 'SQL'], ['css', 'modeBtnCss', 'CSS'], ['text', 'modeBtnTxt', 'テキスト'], ['binary', 'modeBtnBin', 'バイナリ']];
    var body = modal('scLang', '言語モードを変更');
    body.innerHTML = '<div class="sc-list">' + modes.map(function (m, i) {
      return '<div class="sc-item" data-i="' + i + '"><span>' + m[2] + (mode() === m[0] ? '（今のモード）' : '') + '</span></div>';
    }).join('') + '</div>';
    body.querySelectorAll('.sc-item[data-i]').forEach(function (el) {
      el.onclick = function () { closeModals(); clickId(modes[+el.getAttribute('data-i')][1]); };
    });
  }

  /* ---------- カーソル位置の履歴（Alt+← / →） ---------- */
  var history = [], histIdx = -1, histTimer = null;
  function pushHistory(ed) {
    if (!ed) return;
    var pos = ed.selectionStart;
    if (history[histIdx] === pos) return;
    history = history.slice(0, histIdx + 1);
    history.push(pos); if (history.length > 100) history.shift();
    histIdx = history.length - 1;
  }
  function goHistory(ed, dir) {
    if (!history.length) { toast('戻る場所がありません'); return; }
    histIdx = Math.max(0, Math.min(history.length - 1, histIdx + dir));
    var pos = Math.min(history[histIdx], ed.value.length);
    ed.focus(); ed.setSelectionRange(pos, pos); scrollToPos(ed, pos);
  }

  /* ---------- エラー行へ（F8） ---------- */
  function errorLines() {
    var out = [];
    document.querySelectorAll('#gutter .gerr, #gutter .gwarn').forEach(function (el) {
      var n = parseInt(el.textContent, 10); if (n) out.push(n);
    });
    if (!out.length) {
      var issues = $('issues');
      if (issues) {
        var re = /(\d+)\s*行目/g, m;
        while ((m = re.exec(issues.textContent)) !== null) out.push(parseInt(m[1], 10));
      }
    }
    return Array.from(new Set(out)).sort(function (a, b) { return a - b; });
  }
  function goError(dir) {
    var ed = editorEl(); if (!ed) return;
    var lines = errorLines();
    if (!lines.length) { toast('エラー・警告の行が見つかりません（先にチェックしてください）'); return; }
    var cur = ed.value.slice(0, ed.selectionStart).split('\n').length;
    var target = dir > 0 ? lines.filter(function (n) { return n > cur; })[0] || lines[0]
                         : lines.filter(function (n) { return n < cur; }).pop() || lines[lines.length - 1];
    goLine(ed, target);
    toast(target + '行目のエラー・警告へ移動しました');
  }

  /* ---------- タブ操作 ---------- */
  function tabEls() { return Array.prototype.slice.call(document.querySelectorAll('#tabs .ftab, #fileTabs .ftab')); }
  function activeTabIdx(tabs) {
    for (var i = 0; i < tabs.length; i++) if (tabs[i].classList.contains('active')) return i;
    return 0;
  }
  var closedTabs = [];
  function closeCurrentTab() {
    var tabs = tabEls(); if (!tabs.length) return;
    var cur = tabs[activeTabIdx(tabs)];
    var ed = editorEl();
    closedTabs.push({ name: cur.textContent.replace(/[✎×]/g, '').trim(), code: ed ? ed.value : '' });
    var btn = cur.querySelector('.ftab-close, button');
    if (btn) btn.click(); else toast('このタブは閉じられません');
  }
  function reopenClosed() {
    var last = closedTabs.pop();
    if (!last) { toast('閉じたタブの記録がありません'); return; }
    if (typeof window.addTab === 'function') { window.addTab(last.name, last.code); return; }
    if (!clickId('btnTabAdd')) { toast('新しいタブを作れませんでした'); return; }
    setTimeout(function () {
      var ed = editorEl();
      if (ed) { ed.value = last.code; ed.dispatchEvent(new Event('input', { bubbles: true })); }
    }, 100);
  }

  /* ---------- 選択の拡大／縮小 ---------- */
  var expandStack = [];
  function expandSelection(ed, dir) {
    if (dir < 0) {
      var prev = expandStack.pop();
      if (prev) ed.setSelectionRange(prev[0], prev[1]);
      return;
    }
    var s = ed.selectionStart, e = ed.selectionEnd;
    expandStack.push([s, e]);
    if (s === e) {
      var w = wordAt(ed, s);
      if (w) { ed.setSelectionRange(w.s, w.e); return; }
    }
    var r = lineRange(ed, s);
    if (s > r.s || e < r.e) { ed.setSelectionRange(r.s, r.e); return; }
    ed.setSelectionRange(0, ed.value.length);
  }
  function selectAllOccurrences(ed) {
    var w = wordAt(ed, ed.selectionStart);
    if (!w) return;
    var re = new RegExp('\\b' + w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
    var ms = [], m;
    while ((m = re.exec(ed.value)) !== null) ms.push(m.index);
    if (!ms.length) return;
    multiCarets = ms.slice(1).map(function (p) { return p + w.word.length; });
    ed.setSelectionRange(ms[0], ms[0] + w.word.length);
    drawCarets(ed);
    toast('「' + w.word + '」を ' + ms.length + 'か所選択しました（入力すると全部に反映されます）');
  }
  function addNextOccurrence(ed, moveOnly) {
    var s = ed.selectionStart, e = ed.selectionEnd;
    var text = e > s ? ed.value.slice(s, e) : (wordAt(ed, s) || {}).word;
    if (!text) return;
    var idx = ed.value.indexOf(text, e);
    if (idx < 0) idx = ed.value.indexOf(text, 0);
    if (idx < 0) return;
    if (moveOnly) { ed.setSelectionRange(idx, idx + text.length); scrollToPos(ed, idx); return; }
    multiCarets.push(idx + text.length);
    drawCarets(ed);
    toast('次の「' + text + '」も選択しました（合計 ' + (multiCarets.length + 1) + 'か所）');
  }

  /* ---------- 本体：キー処理 ---------- */
  var chordK = false, chordTimer = null, tabFocusMode = false, lastEsc = 0;
  function isEditorTarget(e) {
    return e.target && (e.target.id === 'editor' || e.target.id === 'txtEditor' || e.target.id === 'txtEditor2');
  }
  function inInput(e) {
    var t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || (t.tagName === 'TEXTAREA' && !isEditorTarget(e)));
  }

  document.addEventListener('keydown', function (e) {
    var ed = editorEl();
    var key = e.key;
    var ctrl = e.ctrlKey || e.metaKey;
    var lower = key.length === 1 ? key.toLowerCase() : key;

    /* 複数カーソルでの入力 */
    if (multiCarets.length && isEditorTarget(e) && !ctrl && !e.altKey) {
      if (key.length === 1 || key === 'Enter' || key === 'Tab') {
        e.preventDefault();
        multiInsert(ed, key === 'Enter' ? '\n' : key === 'Tab' ? '    ' : key);
        return;
      }
      if (key === 'Backspace') { e.preventDefault(); multiBackspace(ed); return; }
      if (key === 'Escape') { clearMulti(ed); return; }
    }

    if (key === 'Escape') {
      var now = Date.now();
      closeModals(); closeFind();
      if (zen && now - lastEsc < 600) toggleZen();
      lastEsc = now;
      if (multiCarets.length) clearMulti(ed);
      return;
    }

    /* Ctrl+K の2段押し */
    if (chordK) {
      chordK = false; clearTimeout(chordTimer);
      var handled = true;
      if (ctrl && lower === 's') showShortcutList();
      else if (ctrl && lower === 'c') { if (ed) toggleComment(ed, 'add'); }
      else if (ctrl && lower === 'u') { if (ed) toggleComment(ed, 'remove'); }
      else if (ctrl && lower === 'x') trimTrailing();
      else if (ctrl && lower === 'i') hoverAtCaret();
      else if (ctrl && lower === 'd') { if (ed) addNextOccurrence(ed, true); }
      else if (ctrl && lower === 'w') { tabEls().slice().forEach(function () { closeCurrentTab(); }); }
      else if (ctrl && (key === '[' || key === ']')) toast('折りたたみはテキスト枠の仕組み上、未対応です');
      else if (ctrl && key === '0') toast('折りたたみはテキスト枠の仕組み上、未対応です');
      else if (ctrl && lower === 'j') toast('折りたたみはテキスト枠の仕組み上、未対応です');
      else if (lower === 's' && !ctrl) { toast('自動保存されています（すべて保存）'); }
      else if (lower === 'f' && !ctrl) { if (!clickId('btnFlowchart')) toast('フローチャートはこのモードでは開けません'); }
      else if (lower === 'v' && !ctrl) { if (!clickId('btnWebPreviewOpen')) clickId('btnManual'); }
      else if (lower === 'z' && !ctrl) toggleZen();
      else if (lower === 'm' && !ctrl) changeLanguage();
      else if (lower === 'p' && !ctrl) {
        var tabs = tabEls(); var name = tabs.length ? tabs[activeTabIdx(tabs)].textContent.replace(/[✎×]/g, '').trim() : '';
        if (navigator.clipboard) navigator.clipboard.writeText(name);
        toast('タブ名「' + name + '」をコピーしました（ブラウザでは本当のファイルパスは取れません）');
      }
      else if (lower === 'r' && !ctrl) toast('ブラウザではファイルの場所を表示できません');
      else if (lower === 'o' && !ctrl) window.open(location.href, '_blank');
      else if (key === 'Enter') { if (!clickId('btnWebPreviewOpen')) clickId('btnManual'); }
      else if (key === 'ArrowLeft' || key === 'ArrowRight') toast('枠の移動は一部対応です（タブはドラッグで並べ替えできます）');
      else handled = false;
      if (handled) { e.preventDefault(); e.stopPropagation(); return; }
    }
    if (ctrl && lower === 'k' && !e.shiftKey && !e.altKey) {
      chordK = true;
      toast('Ctrl+K … 次のキーを押してください（S=一覧、C=コメント追加、U=コメント削除、X=行末空白削除、I=ヒント、Z=集中、M=言語）');
      chordTimer = setTimeout(function () { chordK = false; }, 2500);
      e.preventDefault(); e.stopPropagation();
      return;
    }

    if (inInput(e) && !ctrl) return;

    function done() { e.preventDefault(); e.stopPropagation(); }

    /* 全般 */
    if ((ctrl && e.shiftKey && lower === 'p') || key === 'F1') { done(); commandPalette(); return; }
    if (ctrl && !e.shiftKey && lower === 'p') { done(); quickOpen(); return; }
    if (ctrl && key === ',') { done(); clickId('btnSettings'); return; }
    if (ctrl && lower === 'g') { done(); gotoLinePrompt(); return; }
    if (ctrl && lower === 't' && !e.shiftKey) { done(); showSymbols(); return; }
    if (ctrl && e.shiftKey && lower === 'o') { done(); showSymbols(); return; }
    if (ctrl && e.shiftKey && lower === 'm') { done(); var iss = $('issues'); if (iss) iss.scrollIntoView({ behavior: 'smooth' }); return; }
    if (ctrl && e.shiftKey && lower === 'u') { done(); var con = $('console'); if (con) con.scrollIntoView({ behavior: 'smooth' }); return; }
    if (ctrl && key === '`') { done(); var con2 = $('console'); if (con2) con2.scrollIntoView({ behavior: 'smooth' }); if (e.shiftKey) toast('実行結果を表示しました'); return; }
    if (ctrl && e.shiftKey && lower === 'e') { done(); if (!clickId('btnSample')) toast('サンプルは機能メニューから開けます'); return; }
    if (ctrl && e.shiftKey && lower === 'g') { done(); clickId('btnFlowchart'); return; }
    if (ctrl && e.shiftKey && lower === 'd') { done(); clickId('btnDebug') || clickId('btnCDebug'); return; }
    if (ctrl && e.shiftKey && lower === 'x') { done(); if (window.__toolExt) window.__toolExt.togglePanel(); return; }
    if (ctrl && e.shiftKey && lower === 'h') { done(); findBar(true); return; }
    if (ctrl && e.shiftKey && lower === 'j') { done(); findBar(false); return; }
    if (ctrl && e.shiftKey && lower === 'v') { done(); if (!clickId('btnWebPreviewOpen')) clickId('btnManual'); return; }
    if (ctrl && e.shiftKey && lower === 'f') { done(); findBar(false); return; }
    if (ctrl && lower === 'b') { done(); document.body.classList.toggle('sc-hide-menu'); return; }
    if (ctrl && (key === '=' || key === '+')) { done(); zoomFont(1); return; }
    if (ctrl && key === '-') { done(); zoomFont(-1); return; }
    if (key === 'F11' && !e.shiftKey) { done(); toggleFullscreen(); return; }
    if (e.shiftKey && e.altKey && key === '0') { done(); toggleBlockView(); return; }
    if (ctrl && ['1', '2', '3'].indexOf(key) >= 0) {
      done();
      if (key === '1' && ed) ed.focus();
      else if (key === '2') toggleBlockView();
      else { var c3 = $('console'); if (c3) c3.scrollIntoView({ behavior: 'smooth' }); }
      return;
    }
    if (ctrl && key === '\\') {
      done();
      if (mode() === 'text') clickId('btnTxtSplit');
      else if (!clickId('btnFlowchart')) toast('分割表示はテキストモードで使えます。他のモードではフローチャートが横に出ます');
      return;
    }

    /* ファイル */
    if (ctrl && lower === 'n' && !e.shiftKey) { done(); if (!clickId('btnTabAdd')) clickId('btnTxtNew'); return; }
    if (ctrl && lower === 'o') { done(); clickId('btnOpen') || clickId('btnCOpen') || clickId('btnWebOpen') || clickId('btnKtOpen') || clickId('btnTxtOpen'); return; }
    if (ctrl && lower === 's' && !e.shiftKey) { done(); clickId('btnSave') || clickId('btnCSave') || clickId('btnWebSave') || clickId('btnKtSave') || clickId('btnTxtSave') || toast('自動保存されています'); return; }
    if (ctrl && e.shiftKey && lower === 's') { done(); clickId('btnSave') || clickId('btnWebSaveHtml') || toast('保存ボタンから名前を付けて保存できます'); return; }
    if (key === 'F4' && ctrl) { done(); closeCurrentTab(); return; }
    if (ctrl && e.shiftKey && lower === 't') { done(); reopenClosed(); return; }
    if (e.altKey && (key === 'PageDown' || key === 'PageUp')) {
      /* Alt+PgDn/PgUp はタブ移動の代用としても使う（エディタ外） */
      if (!isEditorTarget(e)) {
        done();
        var tabs2 = tabEls(); if (tabs2.length) {
          var ni = (activeTabIdx(tabs2) + (key === 'PageDown' ? 1 : -1) + tabs2.length) % tabs2.length;
          tabs2[ni].click();
        }
        return;
      }
    }

    /* デバッグ・実行 */
    if (key === 'F5' && !e.shiftKey) { done(); runCurrent(); return; }
    if (key === 'F5' && e.shiftKey) { done(); if (!clickId('btnStopRun')) toast('停止ボタンが見つかりません（実行中だけ出ます）'); return; }
    if (key === 'F9') { done(); toggleBreakpoint(ed); return; }
    if (key === 'F10') { done(); clickId('dbgNext') || toast('デバッグ中だけ使えます'); return; }
    if (key === 'F11' && e.shiftKey) { done(); clickId('dbgPrev') || toast('デバッグ中だけ使えます'); return; }
    if (key === 'F12' && !e.shiftKey && !e.altKey) { done(); goDefinition(); return; }
    if (key === 'F12' && e.altKey) { done(); hoverAtCaret(); return; }
    if (key === 'F12' && e.shiftKey) { done(); showReferences(); return; }
    if (key === 'F2' && !ctrl) { done(); renameSymbol(); return; }
    if (key === 'F2' && ctrl) { done(); if (ed) selectAllOccurrences(ed); return; }
    if (key === 'F8') { done(); goError(e.shiftKey ? -1 : 1); return; }
    if (key === 'F3') { done(); findNext(e.shiftKey ? -1 : 1); return; }

    if (!isEditorTarget(e) || !ed) return;

    /* エディタ内 */
    if (ctrl && lower === 'f') { done(); findBar(false); return; }
    if (ctrl && lower === 'h') { done(); findBar(true); return; }
    if (ctrl && lower === 'd') { done(); addNextOccurrence(ed, false); return; }
    if (ctrl && lower === 'l') { done(); var lr = lineRange(ed, ed.selectionStart); ed.setSelectionRange(lr.s, lr.e); return; }
    if (ctrl && e.shiftKey && lower === 'l') { done(); selectAllOccurrences(ed); return; }
    if (ctrl && key === ' ') { done(); triggerSuggest(ed); return; }
    if (ctrl && e.shiftKey && key === ' ') { done(); hoverAtCaret(); return; }
    if (ctrl && key === '.') { done(); clickId('btnFix') || clickId('btnCFix') || clickId('btnWebFix') || clickId('btnKtFix'); return; }
    if (ctrl && key === '/') { done(); toggleComment(ed); return; }
    if (e.shiftKey && e.altKey && lower === 'a') { done(); blockComment(ed); return; }
    if (e.shiftKey && e.altKey && lower === 'f') { done(); formatCurrent(); return; }
    if (e.shiftKey && e.altKey && lower === 'i') { done(); caretsAtLineEnds(ed); return; }
    if (e.altKey && lower === 'z') { done(); clickId('btnWrap') || clickId('btnCWrap') || clickId('btnWebWrap') || clickId('btnKtWrap') || clickId('btnTxtWrap'); return; }
    if (ctrl && lower === 'm') { done(); tabFocusMode = !tabFocusMode; toast(tabFocusMode ? 'Tabキーで次の部品へ移動します（もう一度Ctrl+Mで戻ります）' : 'Tabキーで字下げします'); return; }
    if (key === 'Tab' && tabFocusMode) return; /* ブラウザ標準のフォーカス移動 */
    if (e.altKey && key === 'Enter') { done(); selectAllOccurrences(ed); return; }
    if (e.altKey && (key === 'ArrowLeft' || key === 'ArrowRight')) { done(); goHistory(ed, key === 'ArrowLeft' ? -1 : 1); return; }
    if (e.altKey && (key === 'ArrowUp' || key === 'ArrowDown') && !e.shiftKey && !ctrl) { done(); moveLine(ed, key === 'ArrowUp' ? -1 : 1, false); return; }
    if (e.altKey && e.shiftKey && (key === 'ArrowUp' || key === 'ArrowDown')) { done(); moveLine(ed, key === 'ArrowUp' ? -1 : 1, true); return; }
    if (e.altKey && e.shiftKey && (key === 'ArrowRight' || key === 'ArrowLeft')) { done(); expandSelection(ed, key === 'ArrowRight' ? 1 : -1); return; }
    if (ctrl && e.altKey && (key === 'ArrowUp' || key === 'ArrowDown')) { done(); addCaretAboveBelow(ed, key === 'ArrowUp' ? -1 : 1); return; }
    if (ctrl && e.shiftKey && (key === 'ArrowUp' || key === 'ArrowDown') && e.altKey) { done(); addCaretAboveBelow(ed, key === 'ArrowUp' ? -1 : 1); return; }
    if (ctrl && lower === 'u') { done(); multiCarets.pop(); drawCarets(ed); return; }
    if (ctrl && e.shiftKey && lower === 'k') { done(); var r = selLines(ed); replaceRange(ed, r.s, Math.min(ed.value.length, r.e + 1), '', r.s, r.s); return; }
    if (ctrl && key === 'Enter' && !e.shiftKey) {
      done(); var lr2 = lineRange(ed, ed.selectionStart);
      var indent = ed.value.slice(lr2.s, lr2.e).match(/^\s*/)[0];
      replaceRange(ed, lr2.e, lr2.e, '\n' + indent, lr2.e + 1 + indent.length, lr2.e + 1 + indent.length);
      return;
    }
    if (ctrl && e.shiftKey && key === 'Enter') {
      done(); var lr3 = lineRange(ed, ed.selectionStart);
      var indent3 = ed.value.slice(lr3.s, lr3.e).match(/^\s*/)[0];
      replaceRange(ed, lr3.s, lr3.s, indent3 + '\n', lr3.s + indent3.length, lr3.s + indent3.length);
      return;
    }
    if (ctrl && e.shiftKey && key === '\\') { done(); jumpBracket(ed); return; }
    if (ctrl && key === ']') { done(); indentLines(ed, 1); return; }
    if (ctrl && key === '[' && !e.shiftKey) { done(); indentLines(ed, -1); return; }
    if (ctrl && e.shiftKey && (key === '[' || key === ']')) { done(); toast('折りたたみはテキスト枠の仕組み上、未対応です'); return; }
    if (ctrl && (key === 'ArrowUp' || key === 'ArrowDown') && !e.altKey) {
      done(); ed.scrollTop += (key === 'ArrowDown' ? 1 : -1) * 22; return;
    }
    if (e.altKey && (key === 'PageUp' || key === 'PageDown')) {
      done(); ed.scrollTop += (key === 'PageDown' ? 1 : -1) * ed.clientHeight * 0.9; return;
    }
    if ((ctrl && lower === 'x') || (ctrl && lower === 'c')) {
      if (ed.selectionStart === ed.selectionEnd) {
        done();
        var lr4 = lineRange(ed, ed.selectionStart);
        var text = ed.value.slice(lr4.s, lr4.e) + '\n';
        if (navigator.clipboard) navigator.clipboard.writeText(text);
        if (lower === 'x') replaceRange(ed, lr4.s, Math.min(ed.value.length, lr4.e + 1), '', lr4.s, lr4.s);
        toast(lower === 'x' ? '行を切り取りました' : '行をコピーしました');
      }
      return;
    }
  }, true);

  function zoomFont(dir) {
    var slider = $('fontSizeRange');
    if (slider) {
      slider.value = String(Math.max(10, Math.min(28, parseInt(slider.value, 10) + dir)));
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  function toggleBlockView() {
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      if (/ブロック/.test(btns[i].textContent) && btns[i].offsetParent) { btns[i].click(); return; }
    }
    toast('ブロック画面への切替ボタンが見つかりません');
  }
  function blockComment(ed) {
    var m = mode();
    var s = ed.selectionStart, e = ed.selectionEnd;
    var text = ed.value.slice(s, e);
    var open, close;
    if (m === 'python') { open = '"""'; close = '"""'; }
    else if (m === 'web' && text.indexOf('<') >= 0) { open = '<!-- '; close = ' -->'; }
    else if (m === 'sql') { open = '/* '; close = ' */'; }
    else { open = '/* '; close = ' */'; }
    if (text.indexOf(open.trim()) === 0 && text.lastIndexOf(close.trim()) === text.length - close.trim().length) {
      var inner = text.slice(open.length, text.length - close.length);
      replaceRange(ed, s, e, inner, s, s + inner.length);
    } else {
      replaceRange(ed, s, e, open + text + close, s, s + open.length + text.length + close.length);
    }
  }
  function triggerSuggest(ed) {
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    toast('入力補助：文字を打つと候補が出ます（↑↓で選んでTab／Enterで確定）');
  }
  function caretsAtLineEnds(ed) {
    var r = selLines(ed);
    var lines = ed.value.slice(r.s, r.e).split('\n');
    var pos = r.s;
    multiCarets = [];
    lines.forEach(function (line, i) {
      if (i > 0) multiCarets.push(pos + line.length);
      pos += line.length + 1;
    });
    var first = lineRange(ed, r.s);
    ed.setSelectionRange(first.e, first.e);
    drawCarets(ed);
    toast(lines.length + '行の末尾にカーソルを置きました');
  }
  function addCaretAboveBelow(ed, dir) {
    var v = ed.value, pos = ed.selectionStart;
    var cur = lineRange(ed, pos);
    var col = pos - cur.s;
    var targetLineStart;
    if (dir < 0) { if (cur.s === 0) return; targetLineStart = lineRange(ed, cur.s - 1).s; }
    else { if (cur.e >= v.length) return; targetLineStart = cur.e + 1; }
    var target = lineRange(ed, targetLineStart);
    var newPos = Math.min(target.s + col, target.e);
    if (multiCarets.indexOf(newPos) < 0) multiCarets.push(newPos);
    drawCarets(ed);
    toast('カーソルを追加しました（合計 ' + (multiCarets.length + 1) + 'か所、Escで解除）');
  }
  function toggleBreakpoint(ed) {
    if (!ed) return;
    var line = ed.value.slice(0, ed.selectionStart).split('\n').length;
    var spans = document.querySelectorAll('#gutter span');
    var el = spans[line - 1];
    if (el) { el.click(); toast(line + '行目のブレークポイントを切り替えました'); }
    else toast('ブレークポイントは行番号をクリックしても付けられます');
  }

  /* Alt+クリックでカーソル追加、矩形選択（Shift+Alt+ドラッグ） */
  document.addEventListener('mousedown', function (e) {
    if (!isEditorTarget(e)) return;
    var ed = e.target;
    if (e.altKey && !e.shiftKey) {
      e.preventDefault();
      setTimeout(function () {
        var pos = ed.selectionStart;
        if (multiCarets.indexOf(pos) < 0) multiCarets.push(pos);
        drawCarets(ed);
        toast('カーソルを追加しました（合計 ' + (multiCarets.length + 1) + 'か所、Escで解除）');
      }, 0);
    } else if (e.altKey && e.shiftKey) {
      var startPos = null;
      var onUp = function () {
        document.removeEventListener('mouseup', onUp);
        var a = Math.min(startPos == null ? ed.selectionStart : startPos, ed.selectionStart);
        var b = Math.max(startPos == null ? ed.selectionEnd : startPos, ed.selectionEnd);
        var lines = ed.value.split('\n');
        var aLine = ed.value.slice(0, a).split('\n').length - 1;
        var bLine = ed.value.slice(0, b).split('\n').length - 1;
        var aCol = a - (ed.value.lastIndexOf('\n', a - 1) + 1);
        multiCarets = [];
        var pos = 0;
        lines.forEach(function (line, i) {
          if (i > aLine && i <= bLine) multiCarets.push(pos + Math.min(aCol, line.length));
          pos += line.length + 1;
        });
        drawCarets(ed);
        toast('矩形選択の代わりに、各行にカーソルを置きました（' + (multiCarets.length + 1) + 'か所）');
      };
      setTimeout(function () { startPos = ed.selectionStart; }, 0);
      document.addEventListener('mouseup', onUp);
    } else if (!e.altKey && multiCarets.length) {
      clearMulti(ed);
    }
  }, true);

  document.addEventListener('selectionchange', function () {
    var ed = editorEl();
    if (document.activeElement === ed) {
      clearTimeout(histTimer);
      histTimer = setTimeout(function () { pushHistory(ed); }, 800);
    }
  });
  window.addEventListener('scroll', function () { drawCarets(editorEl()); }, true);
  window.gengoShortcuts = { list: showShortcutList, palette: commandPalette };
})();
