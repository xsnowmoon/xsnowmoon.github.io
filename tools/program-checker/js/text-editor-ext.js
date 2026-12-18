/* 言語職人 テキストモードの編集支援
   このツール用に独自に実装した編集機能：検索・置換（正規表現／大小区別／単語単位／
   前検索／一致行の一覧）、行操作、文字変換、ブックマーク、折り返し、読み取り専用、
   上下分割、見出しの一覧、ファイル比較、複数ファイルの横断検索、四角形の範囲選択、
   ショートカットキー。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var ta = $('txtEditor');
  if (!ta) return;
  var info = $('txtFindInfo');
  var listBox = $('txtFindList');

  function setInfo(msg) { if (info) info.textContent = msg; }
  function commit(v) {
    if (typeof gengoTxtHistCommit === 'function') gengoTxtHistCommit(v);
  }
  function afterEdit(msg) {
    if (typeof gengoTxtUpdateStats === 'function') gengoTxtUpdateStats();
    if (typeof gengoTxtSaveState === 'function') gengoTxtSaveState();
    commit(ta.value);
    syncSplit();
    updateCursor();
    if (msg) setInfo(msg);
  }
  function applyText(newText, selStart, selEnd, msg) {
    commit(ta.value);
    ta.value = newText;
    ta.focus();
    if (selStart != null) ta.setSelectionRange(selStart, selEnd == null ? selStart : selEnd);
    afterEdit(msg);
  }

  /* ---------- カーソル位置・選択・バイト数 ---------- */
  function updateCursor() {
    var el = $('txtCursorInfo');
    if (!el) return;
    var pos = ta.selectionStart || 0;
    var before = ta.value.slice(0, pos);
    var line = before.split('\n').length;
    var col = pos - before.lastIndexOf('\n');
    var selLen = Math.abs((ta.selectionEnd || 0) - pos);
    var bytes = '';
    if (window.GengoTextCodec && typeof gengoTxtEncodeForSave === 'function') {
      try { bytes = '／保存時 ' + gengoTxtEncodeForSave(ta.value).bytes.length + ' バイト'; } catch (e) {}
    }
    el.textContent = line + ' 行 ' + col + ' 列' + (selLen ? '／選択 ' + selLen + ' 文字' : '') + bytes;
  }
  ['keyup', 'click', 'input', 'select'].forEach(function (ev) {
    ta.addEventListener(ev, updateCursor);
  });

  /* ---------- 検索・置換 ---------- */
  function buildRegex() {
    var word = $('txtFind').value;
    if (!word) return null;
    var src = $('txtFindRegex').checked
      ? word
      : word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if ($('txtFindWord').checked) src = '\\b(?:' + src + ')\\b';
    var flags = 'g' + ($('txtFindCase').checked ? '' : 'i');
    try { return new RegExp(src, flags); }
    catch (e) { setInfo('正規表現の書き方が正しくありません：' + e.message); return null; }
  }
  function rememberFind() {
    var word = $('txtFind').value;
    if (!word) return;
    try {
      var hist = JSON.parse(localStorage.getItem('pychecker_txtfind') || '[]');
      hist = [word].concat(hist.filter(function (h) { return h !== word; })).slice(0, 20);
      localStorage.setItem('pychecker_txtfind', JSON.stringify(hist));
      renderFindHistory(hist);
    } catch (e) {}
  }
  function renderFindHistory(hist) {
    var dl = $('txtFindHistory');
    if (!dl) return;
    dl.innerHTML = '';
    (hist || []).forEach(function (h) {
      var o = document.createElement('option');
      o.value = h;
      dl.appendChild(o);
    });
  }
  try { renderFindHistory(JSON.parse(localStorage.getItem('pychecker_txtfind') || '[]')); } catch (e) {}

  function findAllMatches() {
    var re = buildRegex();
    if (!re) return [];
    var out = [], m, guard = 0;
    while ((m = re.exec(ta.value)) !== null && guard++ < 100000) {
      out.push({ index: m.index, text: m[0] });
      if (m[0].length === 0) re.lastIndex++;
    }
    return out;
  }
  function gotoMatch(match, total, nth) {
    ta.focus();
    ta.setSelectionRange(match.index, match.index + match.text.length);
    var line = ta.value.slice(0, match.index).split('\n').length;
    setInfo(total + ' 件中 ' + nth + ' 件目（' + line + ' 行目）');
    updateCursor();
  }
  function findNext(dir) {
    var word = $('txtFind').value;
    if (!word) { setInfo('検索する文字を入れてください。'); return; }
    rememberFind();
    var matches = findAllMatches();
    if (!matches.length) { setInfo('「' + word + '」は見つかりませんでした。'); return; }
    var pos = dir > 0 ? (ta.selectionEnd || 0) : (ta.selectionStart || 0);
    var i, target = null, nth = 0;
    if (dir > 0) {
      for (i = 0; i < matches.length; i++) {
        if (matches[i].index >= pos) { target = matches[i]; nth = i + 1; break; }
      }
      if (!target) { target = matches[0]; nth = 1; }
    } else {
      for (i = matches.length - 1; i >= 0; i--) {
        if (matches[i].index < pos) { target = matches[i]; nth = i + 1; break; }
      }
      if (!target) { target = matches[matches.length - 1]; nth = matches.length; }
    }
    gotoMatch(target, matches.length, nth);
  }
  /* 既存の検索・置換ボタンを拡張版に差し替える（キャプチャで先に処理） */
  function intercept(id, fn) {
    var btn = $(id);
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      fn();
    }, true);
  }
  intercept('btnTxtFind', function () { findNext(1); });
  intercept('btnTxtFindPrev', function () { findNext(-1); });
  intercept('btnTxtReplace', function () {
    var word = $('txtFind').value;
    if (!word) { setInfo('検索する文字を入れてください。'); return; }
    rememberFind();
    var re = buildRegex();
    if (!re) return;
    var repl = $('txtReplace').value;
    var count = (ta.value.match(re) || []).length;
    if (!count) { setInfo('「' + word + '」は見つかりませんでした。'); return; }
    var useRegex = $('txtFindRegex').checked;
    var whole = ta.value;
    var newText = whole.replace(re, function () {
      if (!useRegex) return repl;
      var args = Array.prototype.slice.call(arguments);
      var groups = args.slice(1, -2);
      var offset = args[args.length - 2];
      return repl.replace(/\$(\$|&|`|'|\d{1,2})/g, function (all, g) {
        if (g === '$') return '$';
        if (g === '&') return args[0];
        if (g === '`') return whole.slice(0, offset);
        if (g === "'") return whole.slice(offset + args[0].length);
        var v = groups[parseInt(g, 10) - 1];
        return v == null ? '' : v;
      });
    });
    applyText(newText, ta.selectionStart, ta.selectionStart, count + ' 件を置換しました。');
  });
  intercept('btnTxtReplaceOne', function () {
    var re = buildRegex();
    if (!re) { setInfo('検索する文字を入れてください。'); return; }
    rememberFind();
    var sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    re.lastIndex = 0;
    var m = re.exec(sel);
    if (!m || m.index !== 0 || m[0].length !== sel.length) { findNext(1); return; }
    var repl = $('txtReplace').value;
    if ($('txtFindRegex').checked) {
      repl = repl.replace(/\$(\$|&|\d{1,2})/g, function (all, g) {
        if (g === '$') return '$';
        if (g === '&') return m[0];
        var v = m[parseInt(g, 10)];
        return v == null ? '' : v;
      });
    }
    var start = ta.selectionStart;
    applyText(ta.value.slice(0, start) + repl + ta.value.slice(ta.selectionEnd),
      start, start + repl.length, '1 件を置換しました。');
  });
  $('txtFind').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      findNext(e.shiftKey ? -1 : 1);
    }
  }, true);

  function showList(title, rows) {
    listBox.style.display = '';
    listBox.innerHTML = '';
    var head = document.createElement('div');
    head.style.fontWeight = '700';
    head.textContent = title + '（クリックでその行へ移動）';
    var close = document.createElement('button');
    close.textContent = '✖ 閉じる';
    close.style.marginLeft = '8px';
    close.addEventListener('click', function () { listBox.style.display = 'none'; });
    head.appendChild(close);
    listBox.appendChild(head);
    rows.slice(0, 500).forEach(function (r) {
      var div = document.createElement('div');
      div.style.cursor = 'pointer';
      div.style.whiteSpace = 'pre-wrap';
      div.style.wordBreak = 'break-all';
      div.textContent = r.label;
      div.addEventListener('click', r.onClick);
      listBox.appendChild(div);
    });
    if (rows.length > 500) {
      var more = document.createElement('div');
      more.textContent = '…ほか ' + (rows.length - 500) + ' 件（表示は500件まで）';
      listBox.appendChild(more);
    }
  }
  function jumpToLine(lineNo) {
    var lines = ta.value.split('\n');
    lineNo = Math.max(1, Math.min(lineNo, lines.length));
    var pos = 0;
    for (var i = 0; i < lineNo - 1; i++) pos += lines[i].length + 1;
    ta.focus();
    ta.setSelectionRange(pos, pos + lines[lineNo - 1].length);
    updateCursor();
  }
  intercept('btnTxtFindAll', function () {
    var word = $('txtFind').value;
    if (!word) { setInfo('検索する文字を入れてください。'); return; }
    rememberFind();
    var matches = findAllMatches();
    if (!matches.length) { setInfo('「' + word + '」は見つかりませんでした。'); return; }
    var lines = ta.value.split('\n');
    var rows = matches.map(function (m, i) {
      var lineNo = ta.value.slice(0, m.index).split('\n').length;
      return {
        label: (i + 1) + '. ' + lineNo + '行目: ' + lines[lineNo - 1],
        onClick: function () { gotoMatch(m, matches.length, i + 1); }
      };
    });
    showList('「' + word + '」の一致 ' + matches.length + ' 件', rows);
    setInfo(matches.length + ' 件見つかりました。');
  });

  /* ---------- 行操作・文字変換 ---------- */
  function targetRange() {
    var s = ta.selectionStart || 0, e = ta.selectionEnd || 0;
    if (s === e) return { start: 0, end: ta.value.length, whole: true };
    return { start: s, end: e, whole: false };
  }
  function transformLines(fn, msg) {
    var r = targetRange();
    var text = ta.value.slice(r.start, r.end);
    var trailing = text.endsWith('\n');
    var lines = text.split('\n');
    if (trailing) lines.pop();
    var out = fn(lines.slice());
    var newPart = out.join('\n') + (trailing && out.length ? '\n' : '');
    applyText(ta.value.slice(0, r.start) + newPart + ta.value.slice(r.end),
      r.start, r.start + newPart.length, msg);
  }
  function transformText(fn, msg) {
    var r = targetRange();
    var newPart = fn(ta.value.slice(r.start, r.end));
    applyText(ta.value.slice(0, r.start) + newPart + ta.value.slice(r.end),
      r.start, r.start + newPart.length, msg);
  }
  var HALF_KANA = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝｧｨｩｪｫｯｬｭｮ｡｢｣､･ｰﾞﾟ';
  var FULL_KANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンァィゥェォッャュョ。「」、・ー゛゜';
  function toHalf(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i), ch = s[i];
      if (c === 0x3000) out += ' ';
      else if (c >= 0xFF01 && c <= 0xFF5E) out += String.fromCharCode(c - 0xFEE0);
      else {
        var idx = FULL_KANA.indexOf(ch);
        /* 濁点付き（ガ等）は半角2文字に分解 */
        var voiced = 'ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポヴ';
        var base = 'カキクケコサシスセソタチツテトハヒフヘホハヒフヘホウ';
        var vi = voiced.indexOf(ch);
        if (vi >= 0) {
          var b = HALF_KANA[FULL_KANA.indexOf(base[vi])];
          out += b + (vi >= 20 && vi < 25 ? 'ﾟ' : 'ﾞ');
        } else if (idx >= 0) out += HALF_KANA[idx];
        else out += ch;
      }
    }
    return out;
  }
  function toFull(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i), ch = s[i];
      if (ch === ' ') { out += '　'; continue; }
      if (c >= 0x21 && c <= 0x7E) { out += String.fromCharCode(c + 0xFEE0); continue; }
      var idx = HALF_KANA.indexOf(ch);
      if (idx >= 0) {
        var full = FULL_KANA[idx];
        var next = s[i + 1];
        if (next === 'ﾞ' || next === 'ﾟ') {
          var voicedMap = { 'カ':'ガ','キ':'ギ','ク':'グ','ケ':'ゲ','コ':'ゴ','サ':'ザ','シ':'ジ','ス':'ズ','セ':'ゼ','ソ':'ゾ','タ':'ダ','チ':'ヂ','ツ':'ヅ','テ':'デ','ト':'ド','ハ': next === 'ﾟ' ? 'パ' : 'バ','ヒ': next === 'ﾟ' ? 'ピ' : 'ビ','フ': next === 'ﾟ' ? 'プ' : 'ブ','ヘ': next === 'ﾟ' ? 'ペ' : 'ベ','ホ': next === 'ﾟ' ? 'ポ' : 'ボ','ウ':'ヴ' };
          if (voicedMap[full]) { out += voicedMap[full]; i++; continue; }
        }
        out += full;
        continue;
      }
      out += ch;
    }
    return out;
  }
  function cursorLineRange() {
    var pos = ta.selectionStart || 0;
    var start = ta.value.lastIndexOf('\n', pos - 1) + 1;
    var end = ta.value.indexOf('\n', pos);
    if (end < 0) end = ta.value.length;
    return { start: start, end: end, pos: pos };
  }
  function insertAtCursor(text, msg) {
    var s = ta.selectionStart || 0, e = ta.selectionEnd || 0;
    applyText(ta.value.slice(0, s) + text + ta.value.slice(e), s + text.length, s + text.length, msg);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var tools = {
    sortAsc: function () { transformLines(function (l) { return l.sort(function (a, b) { return a.localeCompare(b, 'ja'); }); }, '昇順に並べ替えました。'); },
    sortDesc: function () { transformLines(function (l) { return l.sort(function (a, b) { return b.localeCompare(a, 'ja'); }); }, '降順に並べ替えました。'); },
    dedupe: function () {
      transformLines(function (l) {
        var seen = {}, out = [];
        l.forEach(function (x) { if (!(x in seen)) { seen[x] = 1; out.push(x); } });
        return out;
      }, '重複行を削除しました。');
    },
    dedupeConsec: function () {
      transformLines(function (l) { return l.filter(function (x, i) { return i === 0 || x !== l[i - 1]; }); }, '連続する重複行を削除しました。');
    },
    removeEmpty: function () { transformLines(function (l) { return l.filter(function (x) { return x.trim() !== ''; }); }, '空行を削除しました。'); },
    trimEnd: function () { transformLines(function (l) { return l.map(function (x) { return x.replace(/[ \t]+$/, ''); }); }, '行末の空白を削除しました。'); },
    trimStart: function () { transformLines(function (l) { return l.map(function (x) { return x.replace(/^[ \t]+/, ''); }); }, '行頭の空白を削除しました。'); },
    reverseLines: function () { transformLines(function (l) { return l.reverse(); }, '行の順番を逆にしました。'); },
    numberLines: function () {
      transformLines(function (l) {
        var w = String(l.length).length;
        return l.map(function (x, i) { return String(i + 1).padStart(w, ' ') + ': ' + x; });
      }, '行番号を付けました。');
    },
    removeNumberLines: function () {
      transformLines(function (l) { return l.map(function (x) { return x.replace(/^\s*\d+\s*[:：.)]\s?/, ''); }); }, '行頭の行番号を取り除きました。');
    },
    upper: function () { transformText(function (s) { return s.toUpperCase(); }, '大文字にしました。'); },
    lower: function () { transformText(function (s) { return s.toLowerCase(); }, '小文字にしました。'); },
    title: function () {
      transformText(function (s) {
        return s.replace(/[A-Za-z]+/g, function (w) { return w[0].toUpperCase() + w.slice(1).toLowerCase(); });
      }, '単語の先頭を大文字にしました。');
    },
    toHalf: function () { transformText(toHalf, '全角→半角に変換しました。'); },
    toFull: function () { transformText(toFull, '半角→全角に変換しました。'); },
    hiraToKata: function () {
      transformText(function (s) {
        return s.replace(/[\u3041-\u3096]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) + 0x60); });
      }, 'ひらがな→カタカナに変換しました。');
    },
    kataToHira: function () {
      transformText(function (s) {
        return s.replace(/[\u30A1-\u30F6]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0x60); });
      }, 'カタカナ→ひらがなに変換しました。');
    },
    tabToSpace: function () { transformText(function (s) { return s.replace(/\t/g, '    '); }, 'タブを空白4個にしました。'); },
    spaceToTab: function () {
      transformLines(function (l) {
        return l.map(function (x) { return x.replace(/^( {4})+/, function (m) { return '\t'.repeat(m.length / 4); }); });
      }, '行頭の空白4個をタブにしました。');
    },
    dupLine: function () {
      var r = cursorLineRange();
      var line = ta.value.slice(r.start, r.end);
      applyText(ta.value.slice(0, r.end) + '\n' + line + ta.value.slice(r.end),
        r.pos + line.length + 1, r.pos + line.length + 1, '行を複製しました。');
    },
    delLine: function () {
      var r = cursorLineRange();
      var end = r.end < ta.value.length ? r.end + 1 : r.end;
      var start = (r.end >= ta.value.length && r.start > 0) ? r.start - 1 : r.start;
      applyText(ta.value.slice(0, start) + ta.value.slice(end), start, start, '行を削除しました。');
    },
    moveLineUp: function () { moveLine(-1); },
    moveLineDown: function () { moveLine(1); },
    insertDate: function () {
      var d = new Date();
      insertAtCursor(d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()), '日付を挿入しました。');
    },
    insertTime: function () {
      var d = new Date();
      insertAtCursor(pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()), '時刻を挿入しました。');
    },
    insertDateTime: function () {
      var d = new Date();
      insertAtCursor(d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' +
        pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()), '日時を挿入しました。');
    },
    insertFileName: function () {
      insertAtCursor((typeof gengoTxtName !== 'undefined' && gengoTxtName) || '（無題）', 'ファイル名を挿入しました。');
    },
    headings: function () {
      var lines = ta.value.split('\n'), rows = [];
      lines.forEach(function (line, i) {
        if (/^(#{1,6}\s|■|□|◆|【|第[0-9０-９一二三四五六七八九十]+[章節部編]|[0-9０-９]+[.、]\s)/.test(line.trim())) {
          rows.push({
            label: (i + 1) + '行目: ' + line.trim(),
            onClick: (function (n) { return function () { jumpToLine(n); }; })(i + 1)
          });
        }
      });
      if (!rows.length) { setInfo('見出しらしい行（#、■、第○章、1. など）が見つかりませんでした。'); return; }
      showList('見出しの一覧 ' + rows.length + ' 件', rows);
    },
    compare: function () { $('txtCompareInput').click(); },
    searchFiles: function () { $('txtMultiSearchInput').click(); },
    print: function () {
      var area = $('printArea');
      if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area); }
      var d = new Date();
      var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
      area.innerHTML = '<h1>' + esc((typeof gengoTxtName !== 'undefined' && gengoTxtName) || 'テキスト') + '</h1>' +
        '<p>印刷日：' + d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + '</p>' +
        '<pre>' + esc(ta.value) + '</pre><p>Snow Moon</p>';
      window.print();
    }
  };
  function moveLine(dir) {
    var lines = ta.value.split('\n');
    var pos = ta.selectionStart || 0;
    var lineNo = ta.value.slice(0, pos).split('\n').length - 1;
    var other = lineNo + dir;
    if (other < 0 || other >= lines.length) { setInfo('これ以上移動できません。'); return; }
    var tmp = lines[lineNo]; lines[lineNo] = lines[other]; lines[other] = tmp;
    var col = pos - (ta.value.lastIndexOf('\n', pos - 1) + 1);
    var newText = lines.join('\n');
    var newPos = 0;
    for (var i = 0; i < other; i++) newPos += lines[i].length + 1;
    applyText(newText, newPos + Math.min(col, lines[other].length),
      newPos + Math.min(col, lines[other].length), '行を移動しました。');
  }
  $('btnTxtToolRun').addEventListener('click', function () {
    var v = $('txtToolSelect').value;
    if (!v || !tools[v]) { setInfo('操作を選んでください。'); return; }
    tools[v]();
  });

  /* 比較（行単位の差分） */
  $('txtCompareInput').addEventListener('change', function () {
    var file = this.files && this.files[0];
    this.value = '';
    if (!file) return;
    file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      var enc = window.GengoTextCodec ? GengoTextCodec.detect(bytes) : 'utf8';
      var other = (window.GengoTextCodec ? GengoTextCodec.decode(bytes, enc) : '')
        .replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      var a = ta.value.split('\n'), b = other.split('\n');
      var rows = [], max = Math.max(a.length, b.length), diff = 0;
      for (var i = 0; i < max; i++) {
        if (a[i] !== b[i]) {
          diff++;
          rows.push({
            label: (i + 1) + '行目　現在: ' + (a[i] == null ? '（なし）' : a[i]) +
              '　／　相手: ' + (b[i] == null ? '（なし）' : b[i]),
            onClick: (function (n) { return function () { jumpToLine(n); }; })(Math.min(i + 1, a.length))
          });
        }
      }
      if (!diff) { setInfo('「' + file.name + '」と行単位で同じ内容でした。'); return; }
      showList('「' + file.name + '」との差分 ' + diff + ' 行', rows);
      setInfo('差分は ' + diff + ' 行です。');
    });
  });

  /* 複数ファイルの横断検索 */
  $('txtMultiSearchInput').addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    this.value = '';
    var word = $('txtFind').value;
    if (!word) { setInfo('検索欄に探す文字を入れてから、複数ファイル検索を実行してください。'); return; }
    if (!files.length) return;
    rememberFind();
    var re = buildRegex();
    if (!re) return;
    var rows = [], done = 0;
    files.forEach(function (file) {
      file.arrayBuffer().then(function (buf) {
        var bytes = new Uint8Array(buf);
        var enc = window.GengoTextCodec ? GengoTextCodec.detect(bytes) : 'utf8';
        var text = (window.GengoTextCodec ? GengoTextCodec.decode(bytes, enc) : '')
          .replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        text.split('\n').forEach(function (line, i) {
          re.lastIndex = 0;
          if (re.test(line)) {
            rows.push({
              label: file.name + ' ' + (i + 1) + '行目: ' + line,
              onClick: function () {
                if (typeof gengoTxtLoadBytes === 'function' &&
                    gengoTxtLoadBytes(file.name, bytes, enc)) jumpToLine(i + 1);
              }
            });
          }
        });
      }).catch(function () {}).then(function () {
        done++;
        if (done === files.length) {
          if (!rows.length) setInfo('複数ファイル検索：' + files.length + ' ファイル中、一致はありませんでした。');
          else {
            showList('複数ファイル検索「' + word + '」' + rows.length + ' 件（' + files.length + ' ファイル）', rows);
            setInfo('複数ファイル検索で ' + rows.length + ' 件見つかりました。');
          }
        }
      });
    });
  });

  /* ---------- ブックマーク ---------- */
  var bookmarks = {};
  try { bookmarks = JSON.parse(localStorage.getItem('pychecker_txtbookmarks') || '{}'); } catch (e) {}
  function bookmarkKey() {
    return (typeof gengoTxtName !== 'undefined' && gengoTxtName) || '（無題）';
  }
  function bookmarkLines() { return (bookmarks[bookmarkKey()] || []).slice().sort(function (a, b) { return a - b; }); }
  function saveBookmarks() {
    try { localStorage.setItem('pychecker_txtbookmarks', JSON.stringify(bookmarks)); } catch (e) {}
    renderBookmarkGutter();
  }
  function renderBookmarkGutter() {
    var g = $('txtGutter');
    if (!g) return;
    var set = {};
    bookmarkLines().forEach(function (n) { set[n] = 1; });
    Array.prototype.forEach.call(g.children, function (span, i) {
      span.textContent = (set[i + 1] ? '🔖' : '') + (i + 1);
    });
  }
  function toggleBookmark() {
    var line = ta.value.slice(0, ta.selectionStart || 0).split('\n').length;
    var arr = bookmarks[bookmarkKey()] || [];
    var idx = arr.indexOf(line);
    if (idx >= 0) { arr.splice(idx, 1); setInfo(line + ' 行目のブックマークを外しました。'); }
    else { arr.push(line); setInfo(line + ' 行目にブックマークを付けました。'); }
    bookmarks[bookmarkKey()] = arr;
    saveBookmarks();
  }
  function nextBookmark() {
    var arr = bookmarkLines();
    if (!arr.length) { setInfo('ブックマークがありません。「🔖 ブックマーク」で付けられます。'); return; }
    var cur = ta.value.slice(0, ta.selectionStart || 0).split('\n').length;
    var target = arr.filter(function (n) { return n > cur; })[0] || arr[0];
    jumpToLine(target);
    setInfo('ブックマーク ' + target + ' 行目へ移動しました（全 ' + arr.length + ' 件）。');
  }
  $('btnTxtBookmark').addEventListener('click', toggleBookmark);
  $('btnTxtBookmarkNext').addEventListener('click', nextBookmark);
  $('btnTxtBookmarkClear').addEventListener('click', function () {
    bookmarks[bookmarkKey()] = [];
    saveBookmarks();
    setInfo('ブックマークをすべて外しました。');
  });
  var gutterObserver = new MutationObserver(function () { renderBookmarkGutter(); });
  if ($('txtGutter')) gutterObserver.observe($('txtGutter'), { childList: true });

  /* ---------- 折り返し・読み取り専用・分割 ---------- */
  var wrapOn = false;
  try { wrapOn = localStorage.getItem('pychecker_txtwrap') === '1'; } catch (e) {}
  function applyWrap() {
    ta.wrap = wrapOn ? 'soft' : 'off';
    ta.style.whiteSpace = wrapOn ? 'pre-wrap' : 'pre';
    var ta2 = $('txtEditor2');
    if (ta2) { ta2.wrap = ta.wrap; ta2.style.whiteSpace = ta.style.whiteSpace; }
    $('btnTxtWrap').textContent = '↩ 折り返し：' + (wrapOn ? 'ON' : 'OFF');
  }
  $('btnTxtWrap').addEventListener('click', function () {
    wrapOn = !wrapOn;
    try { localStorage.setItem('pychecker_txtwrap', wrapOn ? '1' : '0'); } catch (e) {}
    applyWrap();
  });
  applyWrap();

  $('btnTxtReadonly').addEventListener('click', function () {
    ta.readOnly = !ta.readOnly;
    this.textContent = '🔒 読み取り専用：' + (ta.readOnly ? 'ON' : 'OFF');
    setInfo(ta.readOnly ? '読み取り専用にしました（編集できません）。' : '読み取り専用を解除しました。');
  });

  var splitOn = false, syncing = false;
  function syncSplit() {
    var ta2 = $('txtEditor2');
    if (!splitOn || !ta2 || syncing) return;
    syncing = true;
    if (ta2.value !== ta.value) ta2.value = ta.value;
    syncing = false;
  }
  $('btnTxtSplit').addEventListener('click', function () {
    splitOn = !splitOn;
    $('txtSplitWrap').style.display = splitOn ? '' : 'none';
    this.textContent = '🪟 上下分割：' + (splitOn ? 'ON' : 'OFF');
    if (typeof window.__gengoSyncWorkspace === 'function') window.__gengoSyncWorkspace();
    syncSplit();
  });
  $('txtEditor2').addEventListener('input', function () {
    if (syncing) return;
    syncing = true;
    ta.value = this.value;
    syncing = false;
    if (typeof gengoTxtUpdateStats === 'function') gengoTxtUpdateStats();
    if (typeof gengoTxtSaveState === 'function') gengoTxtSaveState();
  });
  ta.addEventListener('input', syncSplit);

  /* ---------- Tab字下げ・ショートカット ---------- */
  ta.addEventListener('keydown', function (e) {
    var mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Tab') {
      e.preventDefault();
      var s = ta.selectionStart, en = ta.selectionEnd;
      var lineStart = ta.value.lastIndexOf('\n', s - 1) + 1;
      if (e.shiftKey) {
        var seg = ta.value.slice(lineStart, en);
        var out = seg.replace(/^(\t| {1,4})/gm, '');
        applyText(ta.value.slice(0, lineStart) + out + ta.value.slice(en),
          lineStart, lineStart + out.length);
      } else if (s !== en && ta.value.slice(s, en).indexOf('\n') >= 0) {
        var seg2 = ta.value.slice(lineStart, en);
        var out2 = seg2.replace(/^/gm, '    ');
        applyText(ta.value.slice(0, lineStart) + out2 + ta.value.slice(en),
          lineStart, lineStart + out2.length);
      } else {
        insertAtCursor('    ');
      }
      return;
    }
    if (e.key === 'F2') { e.preventDefault(); if (mod) toggleBookmark(); else nextBookmark(); return; }
    if (e.key === 'F3') { e.preventDefault(); findNext(e.shiftKey ? -1 : 1); return; }
    if (!mod && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      moveLine(e.key === 'ArrowUp' ? -1 : 1);
      return;
    }
    if (!mod) return;
    var k = e.key.toLowerCase();
    if (k === 's') { e.preventDefault(); $('btnTxtSave').click(); }
    else if (k === 'f') { e.preventDefault(); $('txtFind').focus(); $('txtFind').select(); }
    else if (k === 'h') { e.preventDefault(); $('txtReplace').focus(); $('txtReplace').select(); }
    else if (k === 'g') { e.preventDefault(); $('txtJumpInput').focus(); $('txtJumpInput').select(); }
    else if (k === 'd') { e.preventDefault(); tools.dupLine(); }
    else if (k === 'z' && !e.shiftKey) { e.preventDefault(); if (typeof gengoTxtHistUndo === 'function') gengoTxtHistUndo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); if (typeof gengoTxtHistRedo === 'function') gengoTxtHistRedo(); }
    else if (k === 'k' && e.shiftKey) { e.preventDefault(); tools.delLine(); }
  });

  /* ---------- 四角形の範囲選択（Alt+ドラッグ） ---------- */
  var rect = null, rectBox = null;
  function charMetrics() {
    var cs = getComputedStyle(ta);
    var canvas = charMetrics._c || (charMetrics._c = document.createElement('canvas'));
    var ctx = canvas.getContext('2d');
    ctx.font = cs.fontSize + ' ' + cs.fontFamily;
    var w = ctx.measureText('M').width || 8;
    var lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
    return { w: w, lh: lh, padL: parseFloat(cs.paddingLeft) || 0, padT: parseFloat(cs.paddingTop) || 0 };
  }
  function posToLineCol(e) {
    var r = ta.getBoundingClientRect();
    var m = charMetrics();
    var x = e.clientX - r.left - m.padL + ta.scrollLeft;
    var y = e.clientY - r.top - m.padT + ta.scrollTop;
    return {
      line: Math.max(0, Math.floor(y / m.lh)),
      col: Math.max(0, Math.round(x / m.w)),
      m: m, r: r
    };
  }
  function rectText() {
    if (!rect) return '';
    var lines = ta.value.split('\n');
    var out = [];
    for (var i = rect.l1; i <= rect.l2 && i < lines.length; i++) {
      out.push(lines[i].slice(rect.c1, rect.c2));
    }
    return out.join('\n');
  }
  ta.addEventListener('mousedown', function (e) {
    if (!e.altKey) { rect = null; if (rectBox) rectBox.style.display = 'none'; return; }
    e.preventDefault();
    var start = posToLineCol(e);
    rect = { l1: start.line, l2: start.line, c1: start.col, c2: start.col };
    if (!rectBox) {
      rectBox = document.createElement('div');
      rectBox.style.cssText = 'position:fixed;border:2px solid #1565c0;background:rgba(21,101,192,.15);pointer-events:none;z-index:9999;display:none';
      document.body.appendChild(rectBox);
    }
    function onMove(ev) {
      var cur = posToLineCol(ev);
      rect.l1 = Math.min(start.line, cur.line); rect.l2 = Math.max(start.line, cur.line);
      rect.c1 = Math.min(start.col, cur.col); rect.c2 = Math.max(start.col, cur.col);
      var m = cur.m, r = cur.r;
      rectBox.style.display = '';
      rectBox.style.left = (r.left + m.padL + rect.c1 * m.w - ta.scrollLeft) + 'px';
      rectBox.style.top = (r.top + m.padT + rect.l1 * m.lh - ta.scrollTop) + 'px';
      rectBox.style.width = ((rect.c2 - rect.c1) * m.w) + 'px';
      rectBox.style.height = ((rect.l2 - rect.l1 + 1) * m.lh) + 'px';
      setInfo('四角形の範囲選択：' + (rect.l2 - rect.l1 + 1) + ' 行 × ' + (rect.c2 - rect.c1) + ' 桁（Ctrl+C＝コピー、Delete＝削除、Ctrl+V＝四角形のまま貼り付け）');
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      ta.focus();
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
  document.addEventListener('keydown', function (e) {
    if (!rect || document.activeElement !== ta) return;
    var mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      var text = rectText();
      if (navigator.clipboard) navigator.clipboard.writeText(text);
      setInfo('四角形の範囲をコピーしました（' + text.split('\n').length + ' 行）。');
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      var lines = ta.value.split('\n');
      for (var i = rect.l1; i <= rect.l2 && i < lines.length; i++) {
        lines[i] = lines[i].slice(0, rect.c1) + lines[i].slice(rect.c2);
      }
      rect = null;
      if (rectBox) rectBox.style.display = 'none';
      applyText(lines.join('\n'), ta.selectionStart, ta.selectionStart, '四角形の範囲を削除しました。');
    } else if (mod && e.key.toLowerCase() === 'v' && navigator.clipboard && navigator.clipboard.readText) {
      e.preventDefault();
      navigator.clipboard.readText().then(function (text) {
        var pasteLines = text.replace(/\r\n/g, '\n').split('\n');
        var lines = ta.value.split('\n');
        var base = rect ? rect.l1 : ta.value.slice(0, ta.selectionStart).split('\n').length - 1;
        var col = rect ? rect.c1 : 0;
        pasteLines.forEach(function (pl, i) {
          var li = base + i;
          while (lines.length <= li) lines.push('');
          var line = lines[li];
          while (line.length < col) line += ' ';
          lines[li] = line.slice(0, col) + pl + line.slice(col);
        });
        applyText(lines.join('\n'), ta.selectionStart, ta.selectionStart, '四角形のまま貼り付けしました。');
      }).catch(function () { setInfo('クリップボードを読めませんでした（ブラウザの許可が必要です）。'); });
    }
  }, true);

  updateCursor();
  renderBookmarkGutter();
})();
