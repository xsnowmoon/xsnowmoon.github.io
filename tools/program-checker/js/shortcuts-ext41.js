/* 言語職人 Ver.20261218-41 キーボードショートカット追加分
   一般的なコードエディタと、その拡張でよく使われるキーのうち、
   既存の js/shortcuts.js に無かったものを補う。完全オリジナル実装。
   既存キーとは重ならないものだけをここで受け取る（折りたたみなど、
   既存が「未対応」と案内していたものは、ここで先に受け取って実装する）。
   チャット系・音声入力・対話実行・外部サービス・外部プロセスが要るものは
   入れていない（一覧に理由を明記）。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function mode() { return window.__gengoMode || 'python'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function editorEl() {
    var m = mode();
    if (m === 'binary') return null;
    if (m === 'text') return $('txtEditor');
    return $('editor');
  }
  function clickId(id) { var b = $(id); if (b) { b.click(); return true; } return false; }
  function toast(msg) {
    var t = $('scToast');
    if (!t) { t = document.createElement('div'); t.id = 'scToast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show';
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.className = ''; }, 3400);
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function lineRange(ed, pos) {
    var v = ed.value;
    var s = v.lastIndexOf('\n', pos - 1) + 1;
    var e = v.indexOf('\n', pos); if (e < 0) e = v.length;
    return { s: s, e: e };
  }
  function curLineNo(ed) { return ed.value.slice(0, ed.selectionStart).split('\n').length; }
  function goLine(ed, n) {
    var lines = ed.value.split('\n');
    n = Math.max(1, Math.min(lines.length, n));
    var pos = 0;
    for (var i = 0; i < n - 1; i++) pos += lines[i].length + 1;
    ed.focus(); ed.setSelectionRange(pos, pos + lines[n - 1].length);
    var lh = parseFloat(getComputedStyle(ed).lineHeight) || 22;
    ed.scrollTop = Math.max(0, (n - 1) * lh - ed.clientHeight / 3);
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
    var isW = function (ch) { return !!ch && (/[A-Za-z0-9_$]/.test(ch) || ch.charCodeAt(0) > 127); };
    if (!isW(v[s]) && isW(v[s - 1])) { s--; e--; }
    if (!isW(v[s])) return null;
    while (s > 0 && isW(v[s - 1])) s--;
    while (e < v.length && isW(v[e])) e++;
    return { word: v.slice(s, e), s: s, e: e };
  }
  function modal(id, title) {
    var m = $(id);
    if (!m) {
      m = document.createElement('div'); m.id = id; m.className = 'sc-modal';
      m.innerHTML = '<div class="sc-card"><div class="sc-head"><span></span>' +
        '<button type="button" class="sc-x" aria-label="閉じる">✖</button></div><div class="sc-body"></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target === m || e.target.className === 'sc-x') m.style.display = 'none'; });
    }
    m.style.display = 'flex';
    m.querySelector('.sc-head span').textContent = title;
    return m.querySelector('.sc-body');
  }
  function closeModal(id) { var m = $(id); if (m) m.style.display = 'none'; }
  function listModal(id, title, items, onPick, emptyMsg) {
    var body = modal(id, title);
    body.innerHTML = '<div class="sc-list">' + (items.length ? items.map(function (it, i) {
      return '<div class="sc-item" data-i="' + i + '"><span>' + esc(it.label) + '</span>' +
        (it.key ? '<span class="sc-key">' + esc(it.key) + '</span>' : '') + '</div>';
    }).join('') : '<div class="sc-item"><span>' + esc(emptyMsg || '見つかりません') + '</span></div>') + '</div>';
    body.querySelectorAll('.sc-item[data-i]').forEach(function (el) {
      el.onclick = function () { closeModal(id); onPick(items[+el.getAttribute('data-i')]); };
    });
  }

  /* ================= ブックマーク ================= */
  var BM_KEY = 'gengo41_bookmarks';
  function bookmarks() { var all = lsGet(BM_KEY, {}); return all[mode()] || []; }
  function saveBookmarks(list) { var all = lsGet(BM_KEY, {}); all[mode()] = list; lsSet(BM_KEY, all); drawBookmarkMarks(); }
  function toggleBookmark() {
    var ed = editorEl(); if (!ed) { toast('ブックマークはエディタ画面で使えます（バイナリモードでは使えません）'); return; }
    var line = curLineNo(ed), list = bookmarks(), i = list.indexOf(line);
    if (i >= 0) { list.splice(i, 1); toast(line + '行目のブックマークを外しました'); }
    else { list.push(line); list.sort(function (a, b) { return a - b; }); toast(line + '行目にブックマークを付けました（Ctrl+Alt+J／Lで移動）'); }
    saveBookmarks(list);
  }
  function jumpBookmark(dir) {
    var ed = editorEl(); if (!ed) { toast('ブックマークはエディタ画面で使えます'); return; }
    var list = bookmarks();
    if (!list.length) { toast('ブックマークがありません（Ctrl+Alt+Kで付けられます）'); return; }
    var cur = curLineNo(ed), target = null, i;
    if (dir > 0) { for (i = 0; i < list.length; i++) if (list[i] > cur) { target = list[i]; break; } if (target == null) target = list[0]; }
    else { for (i = list.length - 1; i >= 0; i--) if (list[i] < cur) { target = list[i]; break; } if (target == null) target = list[list.length - 1]; }
    goLine(ed, target); toast('ブックマーク ' + target + '行目へ移動しました');
  }
  function bookmarkList() {
    var ed = editorEl(); if (!ed) { toast('ブックマークはエディタ画面で使えます'); return; }
    var lines = ed.value.split('\n');
    listModal('sc41Bm', 'ブックマーク一覧（' + mode() + '）',
      bookmarks().map(function (n) { return { label: (lines[n - 1] || '').trim() || '（空行）', key: n + '行目', line: n }; }),
      function (it) { goLine(ed, it.line); },
      'ブックマークがありません（Ctrl+Alt+Kで付けられます）');
  }
  function clearBookmarks() {
    if (!bookmarks().length) { toast('ブックマークがありません'); return; }
    saveBookmarks([]); toast('ブックマークをすべて外しました');
  }
  function selectBookmarkLines() {
    var ed = editorEl(); if (!ed) return;
    var list = bookmarks();
    if (!list.length) { toast('ブックマークがありません（Ctrl+Alt+Kで付けられます）'); return; }
    goLine(ed, list[0]);
    toast('ブックマークは ' + list.length + 'か所です（' + list.join('・') + '行目）。Ctrl+Alt+Jで順に移動できます');
  }
  var bmLayer = null;
  function drawBookmarkMarks() {
    var ed = editorEl();
    if (!bmLayer) { bmLayer = document.createElement('div'); bmLayer.id = 'sc41BmLayer'; document.body.appendChild(bmLayer); }
    bmLayer.innerHTML = '';
    if (!ed || ed.offsetParent === null) return;
    var rect = ed.getBoundingClientRect();
    var lh = parseFloat(getComputedStyle(ed).lineHeight) || 22;
    var padT = parseFloat(getComputedStyle(ed).paddingTop) || 12;
    bookmarks().forEach(function (n) {
      var y = rect.top + padT + (n - 1) * lh - ed.scrollTop;
      if (y < rect.top || y > rect.bottom - 10) return;
      var d = document.createElement('div');
      d.className = 'sc41-bm';
      d.textContent = '🔖';
      d.style.left = (rect.left + 2) + 'px';
      d.style.top = y + 'px';
      bmLayer.appendChild(d);
    });
  }

  /* ================= 折りたたみ =================
     テキスト枠の仕組み上、行を隠すには置き換え表示にするしかないため、
     折りたたんだ行は「⋯（n行を折りたたみ中）」の1行に置き換え、
     元の全文を控え（メモリ＋localStorage）に残す。展開で元に戻る。
     折りたたみ中は実行・チェック・保存・モード切替を止めて理由を表示し、
     置き換え表示のまま保存・実行される事故を防ぐ。 */
  var FOLD_MARK = '⋯（';
  var foldStack = []; /* {before: 全文, after: 置き換え後の全文, mode} */
  function isFolded() { return foldStack.length > 0; }
  function foldGuard(action) {
    if (!isFolded()) return false;
    toast(action + 'の前に、折りたたみを展開してください（Ctrl+Shift+] または Ctrl+K Ctrl+J）');
    return true;
  }
  function indentOf(line) { var m = line.match(/^[ \t]*/); return m ? m[0].replace(/\t/g, '    ').length : 0; }
  /* 現在行を頭とする折りたたみ範囲（頭の次の行〜最後の行、0始まり） */
  function foldRangeAt(lines, idx) {
    var head = lines[idx];
    if (!head.trim()) return null;
    /* 波括弧ブロック */
    if (/\{\s*$/.test(head) || head.indexOf('{') >= 0) {
      var depth = 0, started = false;
      for (var i = idx; i < lines.length; i++) {
        for (var j = 0; j < lines[i].length; j++) {
          if (lines[i][j] === '{') { depth++; started = true; }
          else if (lines[i][j] === '}') depth--;
        }
        if (started && depth <= 0) {
          if (i > idx + 1) return { from: idx + 1, to: i - 1 };
          return null;
        }
      }
    }
    /* 字下げブロック */
    var base = indentOf(head), last = -1;
    for (var k = idx + 1; k < lines.length; k++) {
      if (!lines[k].trim()) continue;
      if (indentOf(lines[k]) > base) last = k;
      else break;
    }
    if (last > idx) return { from: idx + 1, to: last };
    return null;
  }
  function applyFold(ed, ranges, label) {
    /* ranges: [{from,to}] 0始まり、重なりなし前提。後ろから置き換える */
    if (!ranges.length) { toast('折りたためるまとまりが見つかりません（関数や条件の頭の行にカーソルを置いてください）'); return; }
    var before = ed.value;
    var lines = before.split('\n');
    ranges.sort(function (a, b) { return b.from - a.from; });
    ranges.forEach(function (r) {
      var indent = lines[r.from - 1] ? lines[r.from - 1].match(/^[ \t]*/)[0] : '';
      var n = r.to - r.from + 1;
      lines.splice(r.from, n, indent + '    ' + FOLD_MARK + n + '行を折りたたみ中：Ctrl+Shift+]で展開）');
    });
    var after = lines.join('\n');
    foldStack.push({ before: before, after: after, mode: mode() });
    lsSet('gengo41_fold_backup', { before: before, mode: mode() });
    replaceRange(ed, 0, before.length, after, ed.selectionStart, ed.selectionStart);
    toast(label + '（展開は Ctrl+Shift+]、全部展開は Ctrl+K Ctrl+J。折りたたみ中は実行・保存できません）');
  }
  function foldCurrent() {
    var ed = editorEl(); if (!ed) { toast('折りたたみはエディタ画面で使えます'); return; }
    var lines = ed.value.split('\n'), idx = curLineNo(ed) - 1;
    var r = foldRangeAt(lines, idx);
    if (!r) {
      /* 頭が上にある場合はさかのぼって探す */
      for (var i = idx - 1; i >= 0 && !r; i--) {
        var cand = foldRangeAt(lines, i);
        if (cand && idx >= cand.from && idx <= cand.to) r = cand;
      }
    }
    if (!r) { toast('折りたためるまとまりが見つかりません（関数や条件の頭の行にカーソルを置いてください）'); return; }
    applyFold(ed, [r], (r.to - r.from + 1) + '行を折りたたみました');
  }
  function unfoldOne() {
    var ed = editorEl(); if (!ed) return;
    if (!foldStack.length) { toast('折りたたみはありません'); return; }
    var top = foldStack[foldStack.length - 1];
    if (ed.value !== top.after) {
      toast('折りたたみ中に編集されているため、自動では戻せません。控えはコマンドパレットの「折りたたみの控えを復元」から戻せます');
      return;
    }
    foldStack.pop();
    replaceRange(ed, 0, ed.value.length, top.before, Math.min(ed.selectionStart, top.before.length), Math.min(ed.selectionStart, top.before.length));
    if (!foldStack.length) { try { localStorage.removeItem('gengo41_fold_backup'); } catch (e) {} }
    toast('折りたたみを展開しました');
  }
  function unfoldAll() {
    var ed = editorEl(); if (!ed) return;
    if (!foldStack.length) { toast('折りたたみはありません'); return; }
    var top = foldStack[foldStack.length - 1];
    if (ed.value !== top.after) {
      toast('折りたたみ中に編集されているため、自動では戻せません。控えはコマンドパレットの「折りたたみの控えを復元」から戻せます');
      return;
    }
    var first = foldStack[0];
    foldStack = [];
    replaceRange(ed, 0, ed.value.length, first.before, Math.min(ed.selectionStart, first.before.length), Math.min(ed.selectionStart, first.before.length));
    try { localStorage.removeItem('gengo41_fold_backup'); } catch (e) {}
    toast('折りたたみをすべて展開しました');
  }
  function foldAll(level) {
    var ed = editorEl(); if (!ed) { toast('折りたたみはエディタ画面で使えます'); return; }
    var lines = ed.value.split('\n'), ranges = [], i = 0;
    while (i < lines.length) {
      var r = foldRangeAt(lines, i);
      if (r && (level == null || Math.floor(indentOf(lines[i]) / 4) + 1 === level)) {
        ranges.push(r); i = r.to + 1;
      } else i++;
    }
    applyFold(ed, ranges, ranges.length + 'か所を折りたたみました');
  }
  function foldComments() {
    var ed = editorEl(); if (!ed) return;
    var lines = ed.value.split('\n'), ranges = [], i = 0;
    var isComment = function (l) { return /^\s*(#|\/\/|--|<!--|\/\*|\*)/.test(l); };
    while (i < lines.length) {
      if (isComment(lines[i])) {
        var j = i;
        while (j + 1 < lines.length && isComment(lines[j + 1])) j++;
        if (j > i + 1) ranges.push({ from: i + 1, to: j });
        i = j + 1;
      } else i++;
    }
    applyFold(ed, ranges, 'コメント ' + ranges.length + 'か所を折りたたみました');
  }
  function restoreFoldBackup() {
    var ed = editorEl(); if (!ed) return;
    var bk = lsGet('gengo41_fold_backup', null);
    if (!bk || !bk.before) { toast('折りたたみの控えがありません'); return; }
    if (!window.confirm('折りたたむ前の全文に戻しますか？（今の内容は置き換わります）')) return;
    foldStack = [];
    replaceRange(ed, 0, ed.value.length, bk.before, 0, 0);
    try { localStorage.removeItem('gengo41_fold_backup'); } catch (e) {}
    toast('折りたたむ前の全文に戻しました');
  }

  /* ================= スナップショット履歴・差分 ================= */
  var SNAP_KEY = 'gengo41_snapshots';
  function snapshots() { var all = lsGet(SNAP_KEY, {}); return all[mode()] || []; }
  function saveSnapshot() {
    var ed = editorEl(); if (!ed) { toast('スナップショットはエディタ画面で使えます'); return; }
    if (foldGuard('スナップショット保存')) return;
    var all = lsGet(SNAP_KEY, {}), list = all[mode()] || [];
    var d = new Date();
    var stamp = d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    list.unshift({ at: stamp, code: ed.value });
    if (list.length > 20) list.length = 20;
    all[mode()] = list; lsSet(SNAP_KEY, all);
    toast('スナップショットを保存しました（' + stamp + '、履歴 ' + list.length + '件。F7で変更箇所へ移動できます）');
  }
  function diffLines(oldCode, newCode) {
    /* 行単位の単純差分（共通の前後を除いた中身を比べる） */
    var a = oldCode.split('\n'), b = newCode.split('\n');
    var start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    var ea = a.length - 1, eb = b.length - 1;
    while (ea >= start && eb >= start && a[ea] === b[eb]) { ea--; eb--; }
    var out = [];
    for (var i = start; i <= ea; i++) out.push({ kind: '-', line: i + 1, text: a[i] });
    for (var j = start; j <= eb; j++) out.push({ kind: '+', line: j + 1, text: b[j] });
    return { start: start + 1, rows: out };
  }
  function showDiff() {
    var ed = editorEl(); if (!ed) return;
    var list = snapshots();
    if (!list.length) { toast('スナップショットがありません（コマンドパレットの「スナップショットを保存」で記録できます）'); return; }
    var d = diffLines(list[0].code, ed.value);
    var body = modal('sc41Diff', 'スナップショット（' + list[0].at + '）との差分');
    if (!d.rows.length) { body.innerHTML = '<p class="sc-note">スナップショットと同じ内容です（変更はありません）。</p>'; return; }
    body.innerHTML = '<p class="sc-note">－ はスナップショット側、＋ は今の内容です。行を押すとその行へ移動します。</p><div class="sc-list">' +
      d.rows.slice(0, 200).map(function (r, i) {
        return '<div class="sc-item" data-i="' + i + '"><span>' + r.kind + ' ' + esc(r.text) + '</span><span class="sc-key">' + r.line + '行目</span></div>';
      }).join('') + '</div>';
    body.querySelectorAll('.sc-item[data-i]').forEach(function (el) {
      el.onclick = function () { closeModal('sc41Diff'); goLine(ed, d.rows[+el.getAttribute('data-i')].line); };
    });
  }
  function goChanged(dir) {
    var ed = editorEl(); if (!ed) return;
    var list = snapshots();
    if (!list.length) { toast('スナップショットがありません（コマンドパレットの「スナップショットを保存」で記録すると、変更箇所へ移動できます）'); return; }
    var d = diffLines(list[0].code, ed.value);
    var plus = d.rows.filter(function (r) { return r.kind === '+'; }).map(function (r) { return r.line; });
    if (!plus.length) { toast('スナップショットとの変更はありません'); return; }
    var cur = curLineNo(ed), target = null, i;
    if (dir > 0) { for (i = 0; i < plus.length; i++) if (plus[i] > cur) { target = plus[i]; break; } if (target == null) target = plus[0]; }
    else { for (i = plus.length - 1; i >= 0; i--) if (plus[i] < cur) { target = plus[i]; break; } if (target == null) target = plus[plus.length - 1]; }
    goLine(ed, target);
    toast('変更箇所 ' + target + '行目へ移動しました（スナップショット ' + list[0].at + ' との差）');
  }
  function lineHistory() {
    var ed = editorEl(); if (!ed) return;
    var list = snapshots();
    if (!list.length) { toast('スナップショットがありません（コマンドパレットの「スナップショットを保存」で記録できます）'); return; }
    var line = curLineNo(ed), text = ed.value.split('\n')[line - 1] || '';
    var same = list.filter(function (s) { return (s.code.split('\n')[line - 1] || '') === text; }).length;
    toast(line + '行目「' + text.trim().slice(0, 40) + '」は、履歴 ' + list.length + '件中 ' + same + '件で同じ内容です（最新の記録 ' + list[0].at + '）');
  }
  function snapshotList() {
    var ed = editorEl(); if (!ed) return;
    var list = snapshots();
    listModal('sc41Snap', 'スナップショット履歴（' + mode() + '、押すと復元）',
      list.map(function (s) { return { label: s.at + '　' + s.code.split('\n').length + '行', key: '復元', snap: s }; }),
      function (it) {
        if (foldGuard('復元')) return;
        if (!window.confirm(it.snap.at + ' のスナップショットに戻しますか？（今の内容は置き換わります）')) return;
        replaceRange(ed, 0, ed.value.length, it.snap.code, 0, 0);
        toast(it.snap.at + ' のスナップショットに戻しました');
      },
      'スナップショットがありません（コマンドパレットの「スナップショットを保存」で記録できます）');
  }

  /* ================= 整形・行操作（拡張相当） ================= */
  function sortImports() {
    var ed = editorEl(); if (!ed) return;
    if (foldGuard('並べ替え')) return;
    var lines = ed.value.split('\n');
    var isImport = function (l) {
      return /^\s*(import\s|from\s+\S+\s+import\s|#include\s|using\s|use\s)/.test(l);
    };
    var changed = 0, i = 0, out = [];
    while (i < lines.length) {
      if (isImport(lines[i])) {
        var j = i, block = [];
        while (j < lines.length && isImport(lines[j])) { block.push(lines[j]); j++; }
        var uniq = [];
        block.forEach(function (l) { if (uniq.indexOf(l) < 0) uniq.push(l); });
        var sorted = uniq.slice().sort(function (a, b) { return a.trim() < b.trim() ? -1 : 1; });
        if (sorted.join('\n') !== block.join('\n')) changed++;
        out = out.concat(sorted);
        i = j;
      } else { out.push(lines[i]); i++; }
    }
    if (!changed) { toast('並べ替えるインポート行が見つかりません（すでに並んでいるか、インポート行がありません）'); return; }
    var pos = ed.selectionStart;
    replaceRange(ed, 0, ed.value.length, out.join('\n'), Math.min(pos, out.join('\n').length), Math.min(pos, out.join('\n').length));
    toast('インポート行を並べ替え、重複を取り除きました');
  }
  function selectedLines(ed) {
    var s = ed.selectionStart, e = ed.selectionEnd;
    if (e <= s) return null;
    var ls = ed.value.lastIndexOf('\n', s - 1) + 1;
    var le = ed.value.indexOf('\n', Math.max(s, e - 1)); if (le < 0) le = ed.value.length;
    return { s: ls, e: le, text: ed.value.slice(ls, le) };
  }
  function transformLines(kind) {
    var ed = editorEl(); if (!ed) return;
    if (foldGuard('行の変換')) return;
    var sel = selectedLines(ed);
    if (!sel) { toast('先に変換したい行を選択してください'); return; }
    var lines = sel.text.split('\n'), out;
    if (kind === 'sortAsc') out = lines.slice().sort();
    else if (kind === 'sortDesc') out = lines.slice().sort().reverse();
    else if (kind === 'unique') { out = []; lines.forEach(function (l) { if (out.indexOf(l) < 0) out.push(l); }); }
    else if (kind === 'noEmpty') out = lines.filter(function (l) { return l.trim() !== ''; });
    else if (kind === 'upper') out = lines.map(function (l) { return l.toUpperCase(); });
    else if (kind === 'lower') out = lines.map(function (l) { return l.toLowerCase(); });
    else if (kind === 'title') out = lines.map(function (l) { return l.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }); });
    else if (kind === 'join') out = [lines.map(function (l) { return l.trim(); }).join(' ')];
    else return;
    var text = out.join('\n');
    replaceRange(ed, sel.s, sel.e, text, sel.s, sel.s + text.length);
    toast('選択した ' + lines.length + '行を変換しました');
  }
  function formatSelection() {
    var ed = editorEl(); if (!ed) return;
    if (foldGuard('整形')) return;
    var sel = selectedLines(ed);
    if (!sel) {
      if (!clickId('btnFormat') && !clickId('btnWebFormat')) toast('整形ボタンが見つかりません');
      else toast('選択が無いため全体を整形しました');
      return;
    }
    var out = sel.text.split('\n').map(function (l) {
      return l.replace(/\t/g, '    ').replace(/[ \t]+$/, '');
    }).join('\n').replace(/\n{3,}/g, '\n\n');
    replaceRange(ed, sel.s, sel.e, out, sel.s, sel.s + out.length);
    toast('選択範囲を整形しました（行末の空白とタブをそろえました）');
  }
  var formatOnSave = lsGet('gengo41_format_on_save', false);
  function toggleFormatOnSave() {
    formatOnSave = !formatOnSave;
    lsSet('gengo41_format_on_save', formatOnSave);
    toast(formatOnSave ? '保存時（Ctrl+S）に整形するようにしました' : '保存時の整形を止めました');
  }
  function fixAll() {
    if (foldGuard('自動修正')) return;
    if (clickId('btnFix') || clickId('btnCFix') || clickId('btnWebFix') || clickId('btnKtFix') || clickId('btnJavaFix') || clickId('btnJsFix')) {
      toast('自動修正を適用しました');
    } else toast('このモードでは自動修正ボタンが見つかりません（先にチェックしてください）');
  }

  /* ================= TODO・スニペット・省略記法 ================= */
  function todoList() {
    var ed = editorEl(); if (!ed) return;
    var lines = ed.value.split('\n'), items = [];
    lines.forEach(function (l, i) {
      if (/\b(TODO|FIXME|XXX|HACK|NOTE)\b/.test(l)) items.push({ label: l.trim(), key: (i + 1) + '行目', line: i + 1 });
    });
    listModal('sc41Todo', 'やることメモ（TODO・FIXME）一覧', items,
      function (it) { goLine(ed, it.line); },
      'TODO・FIXME のメモが見つかりません（コメントに TODO と書くとここに出ます）');
  }
  var SNIPPETS = {
    python: [['繰り返し for', 'for ___ in range(10):\n    print(___)'], ['条件 if', 'if ___:\n    pass'], ['関数 def', 'def ___():\n    return ___'], ['クラス class', 'class ___:\n    def __init__(self):\n        pass'], ['例外 try', 'try:\n    ___\nexcept Exception as e:\n    print(e)'], ['メイン処理', 'def main():\n    ___\n\nif __name__ == "__main__":\n    main()']],
    c: [['繰り返し for', 'for (int i = 0; i < ___; i++) {\n    \n}'], ['条件 if', 'if (___) {\n    \n}'], ['関数', 'int ___() {\n    return 0;\n}'], ['メイン処理', '#include <stdio.h>\n\nint main(void) {\n    ___\n    return 0;\n}']],
    web: [['HTMLの骨組み', '<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>___</title>\n</head>\n<body>\n___\n</body>\n</html>'], ['ボタン', '<button type="button">___</button>'], ['リンク', '<a href="___">リンク</a>']],
    javascript: [['繰り返し for', 'for (let i = 0; i < ___; i++) {\n  \n}'], ['条件 if', 'if (___) {\n  \n}'], ['関数', 'function ___() {\n  return ___;\n}'], ['例外 try', 'try {\n  ___\n} catch (e) {\n  console.log(e);\n}']],
    java: [['繰り返し for', 'for (int i = 0; i < ___; i++) {\n    \n}'], ['条件 if', 'if (___) {\n    \n}'], ['メソッド', 'static int ___() {\n    return 0;\n}'], ['メイン処理', 'public class Main {\n    public static void main(String[] args) {\n        ___\n    }\n}']],
    kotlin: [['繰り返し for', 'for (i in 0 until ___) {\n    \n}'], ['条件 if', 'if (___) {\n    \n}'], ['関数 fun', 'fun ___(): Int {\n    return 0\n}'], ['メイン処理', 'fun main() {\n    ___\n}']],
    sql: [['取得 SELECT', 'SELECT ___ FROM 表名 WHERE 条件;'], ['追加 INSERT', 'INSERT INTO 表名 (列名) VALUES (___);'], ['更新 UPDATE', 'UPDATE 表名 SET 列名 = ___ WHERE 条件;'], ['削除 DELETE', 'DELETE FROM 表名 WHERE 条件;']],
    css: [['配置 flex', '.___ {\n  display: flex;\n  gap: 8px;\n}'], ['余白と枠', '.___ {\n  margin: 0;\n  padding: 8px;\n  border: 1px solid #ccc;\n}']],
    text: [['見出し', '# ___\n'], ['箇条書き', '- ___\n- \n- '], ['日付メモ', '___\n']]
  };
  function snippetList() {
    var ed = editorEl(); if (!ed) { toast('スニペットはエディタ画面で使えます'); return; }
    if (foldGuard('スニペット挿入')) return;
    var list = SNIPPETS[mode()] || SNIPPETS.text;
    listModal('sc41Snip', 'スニペット（定型文）を入れる',
      list.map(function (s) { return { label: s[0], key: s[1].split('\n')[0], code: s[1] }; }),
      function (it) {
        var pos = ed.selectionStart;
        replaceRange(ed, pos, ed.selectionEnd, it.code, pos, pos);
        var ph = it.code.indexOf('___');
        if (ph >= 0) ed.setSelectionRange(pos + ph, pos + ph + 3);
        toast('スニペット「' + it.label + '」を入れました（___ を書き換えてください）');
      });
  }
  function expandAbbreviation() {
    var ed = editorEl(); if (!ed) return;
    if (mode() !== 'web' && mode() !== 'css') { toast('省略記法の展開は Web／CSS モードで使えます'); return; }
    if (foldGuard('展開')) return;
    var pos = ed.selectionStart;
    var before = ed.value.slice(0, pos);
    var m = before.match(/([A-Za-z][\w.#*+>{}\-]*)$/);
    if (!m) { toast('展開できる省略記法がカーソルの前にありません（例：div.box>span*2）'); return; }
    var abbr = m[1];
    function parseOne(s) {
      var text = '';
      var tm = s.match(/\{([^}]*)\}/);
      if (tm) { text = tm[1]; s = s.replace(tm[0], ''); }
      var count = 1;
      var cm = s.match(/\*(\d+)$/);
      if (cm) { count = Math.min(50, parseInt(cm[1], 10)); s = s.replace(cm[0], ''); }
      var id = '', classes = [];
      s = s.replace(/#([\w-]+)/g, function (_, v) { id = v; return ''; });
      s = s.replace(/\.([\w-]+)/g, function (_, v) { classes.push(v); return ''; });
      var tag = s || 'div';
      var attrs = (id ? ' id="' + id + '"' : '') + (classes.length ? ' class="' + classes.join(' ') + '"' : '');
      return { tag: tag, attrs: attrs, text: text, count: count };
    }
    function build(parts, idx) {
      if (idx >= parts.length) return '';
      var p = parseOne(parts[idx]);
      var inner = p.text + build(parts, idx + 1);
      var one = '<' + p.tag + p.attrs + '>' + inner + '</' + p.tag + '>';
      var out = '';
      for (var i = 0; i < p.count; i++) out += one;
      return out;
    }
    var html = abbr.split('+').map(function (seg) { return build(seg.split('>'), 0); }).join('\n');
    replaceRange(ed, pos - abbr.length, pos, html, pos - abbr.length, pos - abbr.length + html.length);
    toast('省略記法「' + abbr + '」を展開しました');
  }

  /* ================= 表示・移動・実行 ================= */
  function runCurrent() {
    if (foldGuard('実行')) return;
    var m = mode();
    var id = m === 'c' ? 'btnCRun' : m === 'web' ? 'btnWebRunJs' : m === 'kotlin' ? 'btnKtRun' : 'btnRun';
    if (!clickId(id) && !clickId('btnRun')) toast('このモードでは実行ボタンが見つかりません（テキスト／バイナリは実行できません）');
  }
  function stopRun() {
    if (!clickId('btnStopRun')) toast('停止ボタンが見つかりません（実行中だけ出ます）');
  }
  function restartRun() {
    if (foldGuard('再実行')) return;
    var stopped = clickId('btnStopRun');
    toast(stopped ? '止めてから実行し直します' : '実行し直します');
    setTimeout(runCurrent, stopped ? 350 : 0);
  }
  function buildCheck() {
    if (foldGuard('チェック')) return;
    if (clickId('btnCheck') || clickId('btnCCheck') || clickId('btnWebCheck') || clickId('btnKtCheck') || clickId('btnJavaCheck') || clickId('btnJsCheck') || clickId('btnSqlCheck') || clickId('btnCssCheck')) {
      toast('チェックを実行しました（結果は下の問題欄に出ます）');
    } else toast('このモードではチェックボタンが見つかりません');
  }
  var panelHidden = false;
  function togglePanel() {
    var c = $('console'), iss = $('issues');
    if (!c && !iss) { toast('下部パネル（実行結果・問題）が見つかりません'); return; }
    panelHidden = !panelHidden;
    if (c) c.style.display = panelHidden ? 'none' : '';
    if (iss) iss.style.display = panelHidden ? 'none' : '';
    toast(panelHidden ? '下部パネル（実行結果・問題）を隠しました（Ctrl+Jで戻ります）' : '下部パネル（実行結果・問題）を表示しました');
    if (!panelHidden && c) c.scrollIntoView({ behavior: 'smooth' });
  }
  function toggleSidePanel() {
    if (window.__toolExt && window.__toolExt.togglePanel) window.__toolExt.togglePanel();
    else if (!clickId('btnTools')) toast('便利機能パネルが見つかりません');
  }
  var THEME_KEY = 'gengo41_theme';
  var LIGHT_VARS = { '--bg': '#f5f5f5', '--surface': '#ffffff', '--surface2': '#ececec', '--header-bg': '#e8e8e8', '--text': '#1f1f1f', '--text-sub': '#5f5f5f', '--border': '#c4c4c4', '--border-strong': '#9a9a9a', '--btn-bg': '#e9e9e9', '--accent': '#4f4f4f', '--console-bg': '#f0f0f0' };
  var DARK_VARS = { '--bg': '#1e1e1e', '--surface': '#252526', '--surface2': '#2d2d30', '--header-bg': '#2d2d30', '--text': '#e8e8e8', '--text-sub': '#a8a8a8', '--border': '#4c4c4c', '--border-strong': '#6e6e6e', '--btn-bg': '#3a3a3c', '--accent': '#c8c8c8', '--console-bg': '#252526' };
  function applyTheme(name) {
    var root = document.documentElement;
    [LIGHT_VARS, DARK_VARS].forEach(function (vars) {
      Object.keys(vars).forEach(function (k) { root.style.removeProperty(k); });
    });
    var vars = name === 'light' ? LIGHT_VARS : name === 'dark' ? DARK_VARS : null;
    if (vars) Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });
    root.style.colorScheme = name === 'auto' ? '' : name;
  }
  function cycleTheme() {
    var cur = lsGet(THEME_KEY, 'auto');
    var next = cur === 'auto' ? 'light' : cur === 'light' ? 'dark' : 'auto';
    lsSet(THEME_KEY, next);
    applyTheme(next);
    toast('配色を「' + (next === 'auto' ? '自動（端末の設定に合わせる）' : next === 'light' ? 'ライト' : 'ダーク') + '」にしました');
  }
  function resetFontSize() {
    var slider = $('fontSizeRange');
    if (!slider) { toast('文字サイズの設定が見つかりません'); return; }
    slider.value = '14';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    toast('文字サイズを標準（14）に戻しました');
  }
  function focusCycle(dir) {
    var cands = ['editor', 'txtEditor', 'btnCheck', 'btnRun', 'btnSettings', 'btnManual', 'console', 'issues']
      .map($).filter(function (el) { return el && el.offsetParent !== null; });
    if (!cands.length) { toast('移動できる部分が見つかりません'); return; }
    var idx = cands.indexOf(document.activeElement);
    var next = cands[(idx + dir + cands.length) % cands.length] || cands[0];
    if (next.tabIndex < 0 && next.tagName !== 'TEXTAREA' && next.tagName !== 'BUTTON') next.tabIndex = -1;
    next.focus();
    if (next.scrollIntoView) next.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast('「' + (next.id === 'editor' || next.id === 'txtEditor' ? 'エディタ' : next.textContent.trim().slice(0, 20) || next.id) + '」へ移動しました');
  }
  function quickView() {
    var views = [
      { label: 'エディタ', key: 'Ctrl+1', fn: function () { var e = editorEl(); if (e) e.focus(); } },
      { label: 'ブロック画面', key: 'Ctrl+2', fn: function () { clickId('btnBlockView') || toast('ブロック画面への切替ボタンが見つかりません'); } },
      { label: '実行結果・問題', key: 'Ctrl+J', fn: togglePanel },
      { label: 'フローチャート', key: 'Ctrl+Shift+G', fn: function () { clickId('btnFlowchart') || toast('フローチャートは表示メニューから開けます'); } },
      { label: '便利機能パネル', key: 'Ctrl+Shift+X', fn: toggleSidePanel },
      { label: 'サンプル', key: 'Ctrl+Shift+E', fn: function () { clickId('btnSample') || toast('サンプルは機能メニューから開けます'); } },
      { label: '設定', key: 'Ctrl+,', fn: function () { clickId('btnSettings'); } },
      { label: 'マニュアル', key: '', fn: function () { clickId('btnManual'); } },
      { label: 'ショートカット一覧', key: 'Ctrl+K Ctrl+S', fn: function () { if (window.gengoShortcuts) window.gengoShortcuts.list(); } },
      { label: 'コマンドパレット', key: 'Ctrl+Shift+P', fn: function () { if (window.gengoShortcuts) window.gengoShortcuts.palette(); } }
    ];
    listModal('sc41View', 'ビューを開く', views, function (it) { it.fn(); });
  }
  function breadcrumb() {
    var ed = editorEl(); if (!ed) return;
    var lines = ed.value.split('\n'), cur = curLineNo(ed), name = '（関数の外）';
    for (var i = 0; i < cur; i++) {
      var m = lines[i].match(/^\s*(?:async\s+)?(?:def|class|function|fun)\s+([A-Za-z_$][\w$]*)/) ||
        lines[i].match(/^\s*(?:public|private|protected|static|\s)*[A-Za-z_][\w<>[\]]*\s+([A-Za-z_]\w*)\s*\([^)]*\)\s*\{/);
      if (m) name = m[1];
    }
    toast('今の場所：' + mode() + ' ＞ ' + name + ' ＞ ' + cur + '行目（記号一覧は Ctrl+Shift+O）');
  }
  function pinTab() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('#tabs .ftab, #fileTabs .ftab'));
    var cur = tabs.filter(function (t) { return t.classList.contains('active'); })[0] || tabs[0];
    if (!cur) { toast('タブが見つかりません'); return; }
    var pinned = cur.getAttribute('data-sc41-pin') === '1';
    cur.setAttribute('data-sc41-pin', pinned ? '' : '1');
    cur.style.outline = pinned ? '' : '2px solid #e65100';
    var name = cur.textContent.replace(/[✎×📌]/g, '').trim();
    if (!pinned && cur.textContent.indexOf('📌') < 0) cur.insertBefore(document.createTextNode('📌'), cur.firstChild);
    if (pinned) cur.childNodes.forEach(function (n) { if (n.nodeType === 3 && n.textContent === '📌') n.remove(); });
    toast(pinned ? 'タブ「' + name + '」のピン留めを外しました' : 'タブ「' + name + '」をピン留めしました（目印の表示です）');
  }
  function closeSavedTabs() {
    toast('このツールは自動保存のため、保存済みタブをまとめて閉じる操作はありません（タブの×で1つずつ閉じられます）');
  }
  function previewOpen() {
    if (!clickId('btnWebPreviewOpen') && !clickId('btnWebPreview')) {
      toast('プレビューは Web モードで開けます（他のモードではマニュアルを開きます）');
      clickId('btnManual');
    }
  }
  function previewClose() {
    var p = $('webPreview') || $('previewFrame') || document.querySelector('.web-preview');
    if (p && getComputedStyle(p).display !== 'none') { p.style.display = 'none'; toast('プレビューを閉じました'); }
    else toast('開いているプレビューが見つかりません（別タブのプレビューはそのタブを閉じてください）');
  }
  function wrapSelection(before, after, label) {
    var ed = editorEl(); if (!ed) return;
    var s = ed.selectionStart, e = ed.selectionEnd;
    if (e <= s) { toast(label + '：先に文字を選択してください'); return; }
    var text = ed.value.slice(s, e);
    replaceRange(ed, s, e, before + text + after, s + before.length, s + before.length + text.length);
    toast(label + 'にしました');
  }

  /* ================= 単語削除・列選択 ================= */
  function deleteWord(ed, dir) {
    var pos = ed.selectionStart;
    if (ed.selectionEnd !== pos) { replaceRange(ed, pos, ed.selectionEnd, '', pos, pos); return; }
    var v = ed.value, i = pos;
    if (dir < 0) {
      while (i > 0 && /\s/.test(v[i - 1]) && v[i - 1] !== '\n') i--;
      while (i > 0 && !/\s/.test(v[i - 1])) i--;
      if (i === pos && pos > 0) i = pos - 1;
      replaceRange(ed, i, pos, '', i, i);
    } else {
      while (i < v.length && /\s/.test(v[i]) && v[i] !== '\n') i++;
      while (i < v.length && !/\s/.test(v[i])) i++;
      if (i === pos && pos < v.length) i = pos + 1;
      replaceRange(ed, pos, i, '', pos, pos);
    }
  }
  function columnSelect(ed, dir) {
    /* 列選択の代わりに、同じ列にカーソルを足す（既存の矩形選択と同じ形） */
    var pos = ed.selectionStart;
    var cur = lineRange(ed, pos), col = pos - cur.s;
    var targetStart = dir < 0 ? (cur.s === 0 ? null : lineRange(ed, cur.s - 1).s) : (cur.e >= ed.value.length ? null : cur.e + 1);
    if (targetStart == null) { toast(dir < 0 ? '上の行がありません' : '下の行がありません'); return; }
    var target = lineRange(ed, targetStart);
    var newPos = Math.min(target.s + col, target.e);
    ed.focus(); ed.setSelectionRange(newPos, newPos);
    toast('列選択：カーソルを' + (dir < 0 ? '上' : '下') + 'の行の同じ列へ移しました（複数カーソルは Ctrl+Alt+↑／↓）');
  }
  function replaceAllFromBar() {
    var btn = $('scRepAll');
    if (btn && $('scFindBar') && $('scFindBar').style.display !== 'none') { btn.click(); return; }
    toast('先に Ctrl+H で置換バーを開いてください（全部置換は Ctrl+Alt+Enter）');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', ctrlKey: true, bubbles: true, cancelable: true }));
  }
  function goDefinitionClick(ed, pos) {
    var w = wordAt(ed, pos);
    if (!w) return;
    var lines = ed.value.split('\n');
    var escName = w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var pats = [
      new RegExp('^\\s*(?:async\\s+)?def\\s+' + escName + '\\b'),
      new RegExp('^\\s*class\\s+' + escName + '\\b'),
      new RegExp('^\\s*(?:async\\s+)?function\\s+' + escName + '\\b'),
      new RegExp('^\\s*fun\\s+(?:[\\w.]+\\.)?' + escName + '\\b'),
      new RegExp('^\\s*(?:const|let|var)\\s+' + escName + '\\b'),
      new RegExp('^\\s*' + escName + '\\s*=[^=]')
    ];
    for (var i = 0; i < lines.length; i++) {
      for (var j = 0; j < pats.length; j++) {
        if (pats[j].test(lines[i]) && i + 1 !== curLineNo(ed)) {
          goLine(ed, i + 1);
          toast(w.word + ' の定義（' + (i + 1) + '行目）へ移動しました');
          return;
        }
      }
    }
    toast(w.word + ' の定義はこのコードの中に見つかりません（標準の命令かもしれません）');
  }

  /* ================= キー処理 =================
     既存キーと重ならないものだけを受け取る。Ctrl+K の2段押しは、
     既存が使っていない組み合わせだけをここで処理する。 */
  var chord = null, chordTimer = null;
  function setChord(name, hint) {
    chord = name;
    clearTimeout(chordTimer);
    chordTimer = setTimeout(function () { chord = null; }, 2500);
    if (hint) toast(hint);
  }
  function inInput(e) {
    var t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' ||
      (t.tagName === 'TEXTAREA' && t.id !== 'editor' && t.id !== 'txtEditor' && t.id !== 'txtEditor2'));
  }
  function isEditorTarget(e) {
    return e.target && (e.target.id === 'editor' || e.target.id === 'txtEditor' || e.target.id === 'txtEditor2');
  }

  window.addEventListener('keydown', function (e) {
    var ctrl = e.ctrlKey || e.metaKey;
    var key = e.key;
    var lower = key && key.length === 1 ? key.toLowerCase() : key;
    function done() { e.preventDefault(); e.stopPropagation(); }
    var ed = editorEl();

    /* 2段押しの2つ目 */
    if (chord === 'k') {
      var handledK = true;
      if (ctrl && lower === 't') cycleTheme();
      else if (ctrl && lower === 'f') formatSelection();
      else if (ctrl && lower === 'l') { if (isFolded()) unfoldOne(); else foldCurrent(); }
      else if (ctrl && (key === '/' || e.code === 'Slash')) foldComments();
      else if (ctrl && /^[0-9]$/.test(key)) { if (key === '0') foldAll(null); else foldAll(parseInt(key, 10)); }
      else if (ctrl && lower === 'j') unfoldAll();
      else if (ctrl && (key === '[' || e.code === 'BracketLeft')) foldAll(null);
      else if (ctrl && (key === ']' || e.code === 'BracketRight')) unfoldOne();
      else if (ctrl && lower === 'h') { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'H', shiftKey: true, altKey: true, bubbles: true, cancelable: true })); }
      else if (ctrl && (key === 'ArrowUp' || key === 'ArrowDown')) focusCycle(key === 'ArrowUp' ? -1 : 1);
      else if (!ctrl && key === 'Enter' && e.shiftKey) pinTab();
      else if (!ctrl && lower === 'u') closeSavedTabs();
      else handledK = false;
      chord = null; clearTimeout(chordTimer);
      if (handledK) { done(); return; }
      /* 既存の Ctrl+K 組み合わせはそのまま通す（このキーを単独キーとして
         ここで処理し直さない。例：Ctrl+K Ctrl+Q の2つ目を Ctrl+Q と誤認しない） */
      return;
    } else if (chord === 'g') {
      chord = null; clearTimeout(chordTimer);
      if (lower === 'b') { done(); lineHistory(); return; }
      if (lower === 'd') { done(); showDiff(); return; }
      if (lower === 's') { done(); saveSnapshot(); return; }
      if (lower === 'l') { done(); snapshotList(); return; }
    } else if (chord === 'l') {
      chord = null; clearTimeout(chordTimer);
      if (e.altKey && lower === 'o') { done(); previewOpen(); return; }
      if (e.altKey && lower === 'c') { done(); previewClose(); return; }
    } else if (chord === 'semi') {
      chord = null; clearTimeout(chordTimer);
      if (lower === 'r' || lower === 'a') { done(); buildCheck(); return; }
      if (lower === 'd') { done(); clickId('btnDebug') || toast('デバッグ（ステップ実行）ボタンが見つかりません'); return; }
    }

    if (ctrl && lower === 'k' && !e.shiftKey && !e.altKey) { setChord('k'); return; }
    if (e.altKey && !ctrl && lower === 'g' && !e.shiftKey) { done(); setChord('g', 'Alt+G … B=現在行の履歴、D=差分、S=スナップショット保存、L=履歴一覧'); return; }
    if (e.altKey && !ctrl && lower === 'l' && !e.shiftKey) { setChord('l'); return; }
    if (ctrl && (key === ';' || e.code === 'Semicolon')) { done(); setChord('semi', 'Ctrl+; … R=チェック実行、A=全部チェック、D=デバッグ'); return; }

    if (inInput(e) && !ctrl) return;

    /* 保存時整形（既存の Ctrl+S 処理はそのまま通す） */
    if (ctrl && lower === 's' && !e.shiftKey && formatOnSave && ed && !isFolded()) {
      if (!clickId('btnFormat')) clickId('btnWebFormat');
    }
    /* 折りたたみ中は実行・保存キーを止める */
    if (isFolded() && ((key === 'F5') || (ctrl && lower === 's'))) {
      done(); foldGuard(key === 'F5' ? '実行' : '保存'); return;
    }

    /* 全般・表示・移動 */
    if (ctrl && lower === 'q' && !e.shiftKey && !e.altKey) { done(); quickView(); return; }
    if (ctrl && lower === 'j' && !e.shiftKey && !e.altKey) { done(); togglePanel(); return; }
    if (ctrl && e.altKey && lower === 'b') { done(); toggleSidePanel(); return; }
    if (ctrl && key === '0' && !e.shiftKey && !e.altKey) { done(); resetFontSize(); return; }
    if (ctrl && /^[4-9]$/.test(key)) { done(); toast('枠は3つまでです（Ctrl+1=エディタ、Ctrl+2=ブロック画面、Ctrl+3=実行結果）'); return; }
    if (key === 'F6' && !ctrl && !e.altKey) {
      done();
      var dbg = $('dbgNext');
      if (dbg && dbg.offsetParent !== null) { toast('デバッグ中です（次へは F10、停止は Shift+F5）'); }
      else focusCycle(e.shiftKey ? -1 : 1);
      return;
    }
    if (key === 'F7' && !ctrl && !e.altKey) { done(); goChanged(e.shiftKey ? -1 : 1); return; }
    if (ctrl && e.shiftKey && !e.altKey && (key === '.' || key === '>' || e.code === 'Period')) { done(); breadcrumb(); return; }
    if (ctrl && e.shiftKey && !e.altKey && (key === 'PageUp' || key === 'PageDown')) {
      done();
      var tabs = Array.prototype.slice.call(document.querySelectorAll('#tabs .ftab, #fileTabs .ftab'));
      if (tabs.length < 2) { toast('タブが1つだけのため移動できません'); return; }
      var idx = 0;
      tabs.forEach(function (t, i) { if (t.classList.contains('active')) idx = i; });
      var ni = (idx + (key === 'PageDown' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[ni].click();
      toast('タブを切り替えました（タブの並び替えはドラッグでできます）');
      return;
    }

    /* 実行・デバッグ（拡張相当を含む） */
    if (ctrl && !e.altKey && key === 'F5') { done(); runCurrent(); return; }
    if (ctrl && e.shiftKey && !e.altKey && key === 'F5') { done(); restartRun(); return; }
    if (ctrl && e.altKey && lower === 'n') { done(); runCurrent(); return; }
    if (ctrl && e.altKey && lower === 'm') { done(); stopRun(); return; }
    if (ctrl && e.shiftKey && !e.altKey && lower === 'b') { done(); buildCheck(); return; }

    /* ブックマーク（拡張相当） */
    if (ctrl && e.altKey && lower === 'k') { done(); toggleBookmark(); return; }
    if (ctrl && e.altKey && lower === 'j') { done(); jumpBookmark(1); return; }
    if (ctrl && e.altKey && lower === 'l') { done(); jumpBookmark(-1); return; }
    if (ctrl && e.altKey && lower === 'a') { done(); selectBookmarkLines(); return; }

    /* スニペット・省略記法（拡張相当） */
    if (ctrl && e.altKey && lower === 's') { done(); snippetList(); return; }
    if (ctrl && e.altKey && lower === 'e') { done(); expandAbbreviation(); return; }
    if (ctrl && e.altKey && lower === 't') { done(); todoList(); return; }

    /* 全部置換（検索バー内でも効く） */
    if (ctrl && e.altKey && key === 'Enter') { done(); replaceAllFromBar(); return; }

    /* 整形・リファクター */
    if (e.shiftKey && e.altKey && lower === 'o') { done(); sortImports(); return; }

    if (!isEditorTarget(e) || !ed) return;

    /* エディタ内 */
    if (ctrl && key === 'Backspace') { done(); deleteWord(ed, -1); return; }
    if (ctrl && key === 'Delete') { done(); deleteWord(ed, 1); return; }
    if (ctrl && e.shiftKey && e.altKey && (key === 'ArrowUp' || key === 'ArrowDown')) { done(); columnSelect(ed, key === 'ArrowUp' ? -1 : 1); return; }
    if (ctrl && e.shiftKey && (key === '[' || key === '{' || e.code === 'BracketLeft')) { done(); foldCurrent(); return; }
    if (ctrl && e.shiftKey && (key === ']' || key === '}' || e.code === 'BracketRight')) { done(); unfoldOne(); return; }
    if (ctrl && lower === 'i' && !e.shiftKey && !e.altKey) {
      done();
      if (mode() === 'text') wrapSelection('*', '*', '斜体');
      else { ed.dispatchEvent(new Event('input', { bubbles: true })); toast('入力補助：文字を打つと候補が出ます（↑↓で選んでTab／Enterで確定）'); }
      return;
    }
  }, true);

  /* Ctrl+クリックで定義へ／Ctrl+ホイールで文字サイズ */
  document.addEventListener('click', function (e) {
    if (!isEditorTarget(e) || !(e.ctrlKey || e.metaKey)) return;
    var ed = e.target;
    setTimeout(function () { goDefinitionClick(ed, ed.selectionStart); }, 0);
  }, true);
  document.addEventListener('wheel', function (e) {
    if (!isEditorTarget(e) || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    var slider = $('fontSizeRange');
    if (!slider) return;
    var v = Math.max(10, Math.min(28, parseInt(slider.value, 10) + (e.deltaY < 0 ? 1 : -1)));
    slider.value = String(v);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
  }, { passive: false, capture: true });

  /* 折りたたみ中は実行・チェック・保存・モード切替ボタンを止める */
  document.addEventListener('click', function (e) {
    if (!isFolded()) return;
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    var id = b.id || '';
    if (/^(btnRun|btnCRun|btnWebRunJs|btnKtRun|btnCheck|btnCCheck|btnSave|btnCSave|btnWebSave|btnKtSave|btnTxtSave|modeBtn|btnBlockView|btnEditorView)/.test(id)) {
      e.preventDefault(); e.stopPropagation();
      foldGuard('その操作');
    }
  }, true);

  /* ブックマーク印の追随・テーマ復元・折りたたみ控えの復旧案内 */
  window.addEventListener('scroll', function () { drawBookmarkMarks(); }, true);
  window.addEventListener('resize', drawBookmarkMarks);
  document.addEventListener('input', function (e) { if (isEditorTarget(e)) drawBookmarkMarks(); });
  document.addEventListener('click', function () { setTimeout(drawBookmarkMarks, 300); });
  applyTheme(lsGet(THEME_KEY, 'auto'));
  setTimeout(function () {
    drawBookmarkMarks();
    var bk = lsGet('gengo41_fold_backup', null);
    var ed = editorEl();
    if (bk && ed && ed.value.indexOf(FOLD_MARK) >= 0 && !foldStack.length) {
      toast('折りたたみ中の表示が残っています。コマンドパレットの「折りたたみの控えを復元」で元の全文に戻せます');
    }
  }, 800);

  /* ブロック画面からの共通キー（コマンドパレット・一覧・設定） */
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type !== 'gengo41-key') return;
    if (d.action === 'palette' && window.gengoShortcuts) window.gengoShortcuts.palette();
    else if (d.action === 'list' && window.gengoShortcuts) window.gengoShortcuts.list();
    else if (d.action === 'settings') clickId('btnSettings');
  });

  window.gengoShortcutsExt = {
    toggleBookmark: toggleBookmark, jumpBookmark: jumpBookmark, bookmarkList: bookmarkList,
    clearBookmarks: clearBookmarks, selectBookmarkLines: selectBookmarkLines,
    foldCurrent: foldCurrent, unfoldOne: unfoldOne, unfoldAll: unfoldAll,
    foldAll: function () { foldAll(null); }, foldComments: foldComments, restoreFoldBackup: restoreFoldBackup,
    saveSnapshot: saveSnapshot, showDiff: showDiff, snapshotList: snapshotList,
    goChanged: goChanged, lineHistory: lineHistory,
    sortImports: sortImports, formatSelection: formatSelection,
    toggleFormatOnSave: toggleFormatOnSave, fixAll: fixAll,
    transformLines: transformLines, todoList: todoList, snippetList: snippetList,
    expandAbbreviation: expandAbbreviation, runCurrent: runCurrent, stopRun: stopRun,
    restartRun: restartRun, buildCheck: buildCheck, togglePanel: togglePanel,
    toggleSidePanel: toggleSidePanel, cycleTheme: cycleTheme, resetFontSize: resetFontSize,
    quickView: quickView, breadcrumb: breadcrumb, pinTab: pinTab,
    previewOpen: previewOpen, previewClose: previewClose,
    wrapBold: function () { wrapSelection('**', '**', '太字'); },
    wrapCode: function () { wrapSelection('`', '`', 'コード'); },
    isFolded: isFolded
  };
})();
