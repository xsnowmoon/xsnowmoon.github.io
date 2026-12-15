(function () {
  'use strict';

  function scanPython(code) {
    var masked = code.split('');
    var comments = [];
    var strings = [];
    var i = 0, n = code.length, line = 1, lineStart = 0;
    function blank(a, b) {
      for (var k = a; k < b; k++) if (masked[k] !== '\n') masked[k] = ' ';
    }
    while (i < n) {
      var ch = code[i];
      if (ch === '\n') { line++; i++; lineStart = i; continue; }
      if (ch === '#') {
        var cs = i;
        while (i < n && code[i] !== '\n') i++;
        comments.push({ line: line, col: cs - lineStart + 1, start: cs, text: code.slice(cs, i) });
        blank(cs, i);
        continue;
      }
      var prefix = '';
      var pm = /^(r|b|f|rb|br|rf|fr)(?=['"])/i.exec(code.slice(i, i + 3));
      var qpos = i;
      if (pm && (i === 0 || !/[A-Za-z0-9_]/.test(code[i - 1]))) { prefix = pm[1].toLowerCase(); qpos = i + pm[1].length; }
      if (code[qpos] === '"' || code[qpos] === "'") {
        var q = code[qpos];
        var triple = code.substr(qpos, 3) === q + q + q;
        var raw = prefix.indexOf('r') >= 0;
        var sLine = line, sCol = i - lineStart + 1;
        var j = qpos + (triple ? 3 : 1);
        while (j < n) {
          if (!raw && code[j] === '\\') { j += 2; continue; }
          if (triple && code.substr(j, 3) === q + q + q) { j += 3; break; }
          if (!triple && code[j] === q) { j++; break; }
          if (!triple && code[j] === '\n') break;
          j++;
        }
        strings.push({ line: sLine, col: sCol, start: i, end: j, raw: raw, text: code.slice(i, j) });
        blank(i, j);
        for (var k = i; k < j; k++) if (code[k] === '\n') { line++; lineStart = k + 1; }
        i = j;
        continue;
      }
      i++;
    }
    return { masked: masked.join(''), comments: comments, strings: strings };
  }

  function checkPep8(code) {
    var issues = [];
    function add(line, col, c, msg) { issues.push({ line: line, col: col || 1, code: c, message: msg }); }
    var scan = scanPython(code);
    var lines = code.split('\n');
    var mlines = scan.masked.split('\n');
    var commentByLine = {};
    scan.comments.forEach(function (c) { commentByLine[c.line] = c; });
    var seenCode = false;
    var i, m, line, mline;

    for (i = 0; i < lines.length; i++) {
      line = lines[i]; mline = mlines[i];
      var ln = i + 1;
      if (line.replace(/\t/g, '    ').length > 79 && line.trim() !== '')
        add(ln, 80, 'E501', '行が長すぎます（' + line.replace(/\t/g, '    ').length + '文字 > 79文字）');
      if (/[ \t]+$/.test(line)) {
        if (line.trim() === '') add(ln, 1, 'W293', '空行に空白が含まれています');
        else add(ln, line.replace(/[ \t]+$/, '').length + 1, 'W291', '行末に空白があります');
      }
      var lead = /^[ \t]*/.exec(line)[0];
      if (line.trim() !== '') {
        if (lead.indexOf('\t') >= 0 && lead.indexOf(' ') >= 0)
          add(ln, 1, 'E101', 'インデントにタブとスペースが混在しています');
        else if (lead.indexOf(' ') >= 0 && lead.length % 4 !== 0)
          add(ln, 1, 'E111', 'インデントは4の倍数にしましょう（現在' + lead.length + 'スペース）');
      }
      var re, mm;
      re = /([(\[{]) /g;
      while ((mm = re.exec(mline))) add(ln, mm.index + 1, 'E201', '括弧「' + mm[1] + '」の内側に空白があります');
      re = / ([)\]}])/g;
      while ((mm = re.exec(mline))) add(ln, mm.index + 2, 'E202', '閉じ括弧「' + mm[1] + '」の内側に空白があります');
      re = /,([^ \t)\]}]|$)/g;
      while ((mm = re.exec(mline))) {
        if (mm[1] !== '') add(ln, mm.index + 1, 'E231', 'カンマの後ろに空白を入れましょう');
      }
      var depth = 0;
      for (var p = 0; p < mline.length; p++) {
        var c = mline[p];
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') depth = Math.max(0, depth - 1);
        else if (c === '=' && mline[p + 1] !== '=' && mline[p - 1] !== '=' &&
                 '<>!+-*/%&|^'.indexOf(mline[p - 1] || '') < 0 && depth > 0) {
          if (mline[p - 1] === ' ' || mline[p + 1] === ' ')
            add(ln, p + 1, 'E251', 'キーワード引数・デフォルト引数の「=」の前後に空白を入れません');
        }
      }
      checkOperators(mline, ln, add);
      var cmt = commentByLine[ln];
      if (cmt) {
        var before = line.slice(0, cmt.col - 1);
        if (before.trim() !== '') {
          var spaces = /[ \t]*$/.exec(before)[0].length;
          if (spaces < 2) add(ln, cmt.col, 'E261', 'インラインコメントの前は2スペース以上あけましょう');
        }
        var after = cmt.text.slice(1);
        if (after !== '' && after[0] !== ' ' && after[0] !== '\t' && after[0] !== '#' && after[0] !== '!' && !/^-{2,}/.test(after))
          add(ln, cmt.col, 'E262', 'コメントの「#」の後ろに空白を入れましょう');
      }
      if (/^\s*import\s+[^#]*,/.test(mline))
        add(ln, 1, 'E401', 'importは1行に1つずつ書きましょう');
      var isImport = /^\s*(import|from)\s+/.test(mline);
      if (isImport && seenCode && !/from\s+__future__/.test(mline))
        add(ln, 1, 'E402', 'importはファイルの先頭にまとめましょう');
      if (/from\s+[\w.]+\s+import\s+\*/.test(mline))
        add(ln, 1, 'F403', '「import *」は避け、名前を明示しましょう');
      if (!isImport && mline.trim() !== '' && !/^\s*(#|$)/.test(line)) seenCode = true;
      if (/(==|!=)\s*None\b/.test(mline) || /\bNone\s*(==|!=)/.test(mline))
        add(ln, 1, 'E711', 'Noneとの比較は「is None / is not None」を使いましょう');
      if (/(==|!=)\s*(True|False)\b/.test(mline) || /\b(True|False)\s*(==|!=)/.test(mline))
        add(ln, 1, 'E712', 'True/Falseとの比較は避け、条件そのものを使いましょう');
      if (/^\s*except\s*:/.test(mline))
        add(ln, 1, 'E722', '素の「except:」は避け、例外の種類を指定しましょう');
      if (/\btype\s*\([^)]*\)\s*(==|!=)/.test(mline))
        add(ln, 1, 'E721', '型の比較は「isinstance()」を使いましょう');
      if (/\blen\s*\([^)]*\)\s*(==|!=|>|>=)\s*0\b/.test(mline))
        add(ln, 1, 'SIM201', '空かどうかは「if not x:」のように書きましょう');
      var defm = /^(\s*)(async\s+)?def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/.exec(mline);
      if (defm) {
        if (!/^_*[a-z][a-z0-9_]*$/.test(defm[3]) && !/^__[a-z]+__$/.test(defm[3]))
          add(ln, defm[1].length + 5, 'N802', '関数名「' + defm[3] + '」は snake_case にしましょう');
        defm[4].split(',').forEach(function (param) {
          var pm2 = /^\s*\*{0,2}([A-Za-z_]\w*)\s*(?::[^=]*)?(=(.*))?$/.exec(param);
          if (!pm2) return;
          if (pm2[1] === 'l' || pm2[1] === 'I' || pm2[1] === 'O')
            add(ln, 1, 'N741', '引数名「' + pm2[1] + '」は数字と紛らわしいので避けましょう');
          else if (!/^_*[a-z][a-z0-9_]*$/.test(pm2[1]) && pm2[1] !== 'self' && pm2[1] !== 'cls')
            add(ln, 1, 'N803', '引数名「' + pm2[1] + '」は snake_case にしましょう');
          if (pm2[3] && /^\s*(\[\s*\]|\{\s*\}|set\s*\(\s*\)|list\s*\(\s*\)|dict\s*\(\s*\))/.test(pm2[3]))
            add(ln, 1, 'B006', 'ミュータブルなデフォルト引数は避け、Noneにして関数内で作りましょう');
        });
      }
      var clsm = /^(\s*)class\s+([A-Za-z_]\w*)/.exec(mline);
      if (clsm && !/^_?[A-Z][A-Za-z0-9]*$/.test(clsm[2]))
        add(ln, clsm[1].length + 7, 'N801', 'クラス名「' + clsm[2] + '」は PascalCase にしましょう');
      var varm = /^(\s*)([A-Za-z_]\w*)\s*(?::[^=\n]+)?=(?!=)/.exec(mline);
      if (varm && !defm) {
        var vname = varm[2];
        if (vname === 'l' || vname === 'I' || vname === 'O')
          add(ln, varm[1].length + 1, 'N741', '変数名「' + vname + '」は数字と紛らわしいので避けましょう');
        else if (!/^_*[a-z][a-z0-9_]*$/.test(vname) && !/^[A-Z][A-Z0-9_]*$/.test(vname))
          add(ln, varm[1].length + 1, 'N806', '変数名「' + vname + '」は snake_case（定数は UPPER_SNAKE）にしましょう');
      }
      var form = /^\s*for\s+([A-Za-z_]\w*)\s+in\b/.exec(mline);
      if (form && (form[1] === 'l' || form[1] === 'I' || form[1] === 'O'))
        add(ln, 1, 'N741', '変数名「' + form[1] + '」は数字と紛らわしいので避けましょう');
    }

    scan.strings.forEach(function (s) {
      if (s.raw) return;
      var body = s.text.replace(/^[A-Za-z]*('''|"""|'|")/, '').replace(/('''|"""|'|")$/, '');
      var re2 = /\\(.)/g, mm2;
      while ((mm2 = re2.exec(body))) {
        if ('\\\'"abfnrtv01234567\n'.indexOf(mm2[1]) < 0 && 'xNuU'.indexOf(mm2[1]) < 0) {
          add(s.line, s.col, 'W605', '不正なエスケープ「\\' + mm2[1] + '」があります（raw文字列 r"..." も検討）');
          break;
        }
      }
    });

    for (i = 0; i < lines.length; i++) {
      if (!/^(async\s+)?(def|class)\s/.test(mlines[i])) continue;
      var start = i;
      while (start > 0 && /^@/.test(mlines[start - 1].trim())) start--;
      var blanksBefore = 0, j = start - 1;
      while (j >= 0 && lines[j].trim() === '') { blanksBefore++; j--; }
      if (j >= 0 && blanksBefore < 2)
        add(i + 1, 1, 'E302', 'トップレベルの関数・クラス定義の前は空行を2行あけましょう');
      var end = i;
      for (var k = i + 1; k < lines.length; k++) {
        if (lines[k].trim() === '') continue;
        if (/^[ \t]/.test(lines[k])) { end = k; continue; }
        break;
      }
      var next = end + 1, blanksAfter = 0;
      while (next < lines.length && lines[next].trim() === '') { blanksAfter++; next++; }
      if (next < lines.length && blanksAfter < 2)
        add(next + 1, 1, 'E305', '関数・クラス定義の後は空行を2行あけましょう');
    }

    issues.sort(function (a, b) { return a.line - b.line || a.col - b.col; });
    return issues;
  }

  function checkOperators(mline, ln, add) {
    var re = /(==|!=|<=|>=|\+=|-=|\*=|\/=|%=|\/\/=|\*\*=|<<=|>>=|&=|\|=|\^=|\/\/|\*\*|<<|>>|[-+*\/%<>=&|^])/g;
    var mm, depth = 0, last = 0;
    var depths = [];
    for (var p = 0; p < mline.length; p++) {
      depths[p] = depth;
      if ('([{'.indexOf(mline[p]) >= 0) depth++;
      else if (')]}'.indexOf(mline[p]) >= 0) depth = Math.max(0, depth - 1);
    }
    while ((mm = re.exec(mline))) {
      var op = mm[1], pos = mm.index;
      if (op === '=' && depths[pos] > 0) continue;
      if (op === '*' && (mline[pos - 1] === '(' || mline[pos - 1] === ',')) continue;
      var prev = mline.slice(0, pos).replace(/\s+$/, '');
      var nextCh = mline[pos + op.length] || '';
      if (prev === '' || /[(\[{\,:\=<>+\-*\/%&|^~]$/.test(prev)) continue;
      if (/\b(return|yield|assert|not|and|or|in|is|if|elif|while)$/.test(prev)) continue;
      if (nextCh === '' || nextCh === '=') continue;
      var noBefore = !/\s$/.test(mline.slice(0, pos));
      var noAfter = !/^\s/.test(mline.slice(pos + op.length));
      if (noBefore || noAfter) {
        if (op.length === 1 && '+-'.indexOf(op) >= 0 && depths[pos] > 0 && /[\[\(,]$/.test(prev)) continue;
        add(ln, pos + 1, 'E225', '演算子「' + op + '」の前後に空白を入れましょう');
      }
      last = pos;
    }
    return last;
  }

  function fixPep8(code) {
    var count = 0;
    var scan = scanPython(code);
    var lines = code.split('\n');
    var mlines = scan.masked.split('\n');
    var commentByLine = {};
    scan.comments.forEach(function (c) { commentByLine[c.line] = c; });
    lines = lines.map(function (line, idx) {
      var orig = line;
      line = line.replace(/[ \t]+$/, '');
      var mline = mlines[idx] || '';
      var commaFix = [];
      var re = /,([^ \t)\]}])/g, mm;
      while ((mm = re.exec(mline))) commaFix.push(mm.index);
      for (var k = commaFix.length - 1; k >= 0; k--) {
        if (line[commaFix[k]] === ',') line = line.slice(0, commaFix[k] + 1) + ' ' + line.slice(commaFix[k] + 1);
      }
      line = line.replace(/^[ \t]+/, function (ws) {
        return ws.replace(/\t/g, '    ');
      });
      var cmt = commentByLine[idx + 1];
      if (cmt) {
        var hashPos = line.indexOf('#', Math.max(0, cmt.col - 1 - 8));
        if (hashPos >= 0) {
          var before = line.slice(0, hashPos);
          if (before.trim() !== '' && /[ \t]*$/.exec(before)[0].length < 2)
            line = before.replace(/[ \t]*$/, '  ') + line.slice(hashPos);
          hashPos = line.indexOf('#');
          var after = line.slice(hashPos + 1);
          if (after !== '' && after[0] !== ' ' && after[0] !== '\t' && after[0] !== '#' && after[0] !== '!')
            line = line.slice(0, hashPos + 1) + ' ' + after;
        }
      }
      if (line !== orig) count++;
      return line;
    });
    var text = lines.join('\n');
    var collapsed = text.replace(/\n{4,}/g, '\n\n\n');
    if (collapsed !== text) { count++; text = collapsed; }
    var trimmed = text.replace(/\n*$/, '') + '\n';
    if (trimmed !== text) { count++; text = trimmed; }
    return { text: text, count: count };
  }

  var api = { checkPep8: checkPep8, fixPep8: fixPep8, scanPython: scanPython };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.GengoVsc = api;

  var editor = document.getElementById('editor');
  var backdrop = document.getElementById('backdrop');
  if (!editor || !backdrop) return;

  var settings = { rainbow: true, indent: true, pep8: true };
  try {
    ['rainbow', 'indent', 'pep8'].forEach(function (k) {
      var v = localStorage.getItem('gengo_vsc_' + k);
      if (v !== null) settings[k] = v === '1';
    });
  } catch (e) {}
  function saveSetting(k) {
    try { localStorage.setItem('gengo_vsc_' + k, settings[k] ? '1' : '0'); } catch (e) {}
  }
  function mode() { return window.__gengoMode || 'python'; }
  function unit() { return mode() === 'web' ? 2 : 4; }
  function unitStr() { return new Array(unit() + 1).join(' '); }

  function applyRainbow() {
    if (!settings.rainbow) return;
    var m = mode();
    if (m !== 'python' && m !== 'c' && m !== 'web' && m !== 'kotlin') return;
    var u = unit();
    var srcLines = editor.value.split('\n');
    var kids = backdrop.children;
    for (var i = 0; i < srcLines.length && i < kids.length; i++) {
      var ws = /^[ \t]*/.exec(srcLines[i])[0];
      if (!ws) continue;
      var bands = [];
      var col = 0, pos = 0;
      while (pos < ws.length) {
        if (ws[pos] === '\t') {
          bands.push({ start: pos, end: pos + 1, cls: 'ir-c' + (Math.floor(col / u) % 4) });
          col += u - (col % u); pos++;
        } else {
          var groupEnd = Math.min(ws.length, pos + (u - (col % u)));
          while (groupEnd < ws.length && ws[groupEnd] === ' ' && groupEnd - pos < u - (col % u)) groupEnd++;
          bands.push({ start: pos, end: groupEnd, cls: 'ir-c' + (Math.floor(col / u) % 4) });
          col += groupEnd - pos; pos = groupEnd;
        }
      }
      if (col % u !== 0 && bands.length) {
        var lastBand = bands[bands.length - 1];
        if (ws[lastBand.end - 1] === ' ') lastBand.cls = 'ir-err';
      }
      paintBands(kids[i], bands);
    }
  }
  function paintBands(lineEl, bands) {
    var walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [], node;
    while ((node = walker.nextNode())) nodes.push(node);
    var consumed = 0;
    var total = bands.length ? bands[bands.length - 1].end : 0;
    for (var ni = 0; ni < nodes.length && consumed < total; ni++) {
      var textNode = nodes[ni];
      var text = textNode.nodeValue;
      var take = Math.min(text.length, total - consumed);
      if (take <= 0) continue;
      var frag = document.createDocumentFragment();
      var p = 0;
      bands.forEach(function (b) {
        var s = Math.max(b.start, consumed), e = Math.min(b.end, consumed + take);
        if (e <= s) return;
        if (s - consumed > p) frag.appendChild(document.createTextNode(text.slice(p, s - consumed)));
        var span = document.createElement('span');
        span.className = 'ir-band ' + b.cls;
        span.textContent = text.slice(s - consumed, e - consumed);
        frag.appendChild(span);
        p = e - consumed;
      });
      if (p < text.length) frag.appendChild(document.createTextNode(text.slice(p)));
      textNode.parentNode.replaceChild(frag, textNode);
      consumed += take;
    }
  }

  if (typeof renderEditor === 'function') {
    var baseRender = renderEditor;
    renderEditor = function () {
      var r = baseRender.apply(this, arguments);
      try { applyRainbow(); } catch (e) {}
      return r;
    };
  }

  function completionOpen() {
    var el = document.getElementById('completionList');
    return !!(el && el.style.display !== 'none' && el.children.length > 0);
  }
  function afterEdit() {
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    if (typeof renderEditor === 'function') renderEditor();
    updateStatus();
    schedulePep8();
  }
  function insertText(text, selStart, selEnd) {
    var start = editor.selectionStart, end = editor.selectionEnd;
    editor.focus();
    var ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) {}
    if (!ok) {
      editor.setRangeText(text, start, end, 'end');
    }
    if (selStart != null) editor.setSelectionRange(selStart, selEnd != null ? selEnd : selStart);
    afterEdit();
  }
  function lineStartOf(pos) { return editor.value.lastIndexOf('\n', pos - 1) + 1; }
  function currentLine(pos) {
    var s = lineStartOf(pos);
    var e = editor.value.indexOf('\n', pos);
    if (e < 0) e = editor.value.length;
    return { start: s, end: e, text: editor.value.slice(s, e) };
  }
  function stripForIndent(text, m) {
    if (m === 'python') return scanPython(text).masked;
    return text.replace(/\/\*[\s\S]*?\*\//g, function (s) { return s.replace(/[^\n]/g, ' '); })
      .replace(/\/\/[^\n]*/g, '').replace(/"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/g, '""');
  }
  var VOID_TAGS = { br: 1, hr: 1, img: 1, input: 1, meta: 1, link: 1, area: 1, base: 1, col: 1, embed: 1, source: 1, track: 1, wbr: 1 };

  function handleEnter() {
    var pos = editor.selectionStart;
    var line = currentLine(pos);
    var before = editor.value.slice(line.start, pos);
    var after = editor.value.slice(pos, line.end);
    var indent = /^[ \t]*/.exec(before)[0];
    var m = mode();
    var code = stripForIndent(before, m).replace(/\s+$/, '');
    var extra = '';
    var lastCh = code.slice(-1);
    if (m === 'python') {
      if (lastCh === ':' || '([{'.indexOf(lastCh) >= 0) extra = unitStr();
    } else {
      if (lastCh === '{' || lastCh === '(' || lastCh === '[') extra = unitStr();
      else if (m === 'web') {
        var tag = /<([A-Za-z][\w-]*)(?:\s[^>]*)?>$/.exec(code);
        if (tag && !VOID_TAGS[tag[1].toLowerCase()] && !/\/>$/.test(code)) extra = unitStr();
      }
    }
    var afterTrim = after.replace(/^\s+/, '');
    if ((m === 'c' || m === 'web' || m === 'kotlin') && lastCh === '{' && afterTrim[0] === '}') {
      var ins = '\n' + indent + unitStr() + '\n' + indent;
      insertText(ins, pos + 1 + indent.length + unit());
      return;
    }
    if (m === 'web' && extra && /^<\//.test(afterTrim)) {
      var ins2 = '\n' + indent + unitStr() + '\n' + indent;
      insertText(ins2, pos + 1 + indent.length + unit());
      return;
    }
    insertText('\n' + indent + extra);
  }

  function indentSelection(outdent) {
    var start = editor.selectionStart, end = editor.selectionEnd;
    var ls = lineStartOf(start);
    var blockEnd = end;
    if (end > start && editor.value[end - 1] === '\n') blockEnd = end - 1;
    var le = editor.value.indexOf('\n', blockEnd);
    if (le < 0) le = editor.value.length;
    var block = editor.value.slice(ls, le);
    var u = unitStr();
    var changed = 0;
    var newBlock = block.split('\n').map(function (l) {
      if (outdent) {
        if (l.indexOf(u) === 0) { changed++; return l.slice(u.length); }
        var sp = /^ {1,3}/.exec(l);
        if (sp) { changed++; return l.slice(sp[0].length); }
        if (l[0] === '\t') { changed++; return l.slice(1); }
        return l;
      }
      changed++;
      return u + l;
    }).join('\n');
    if (!changed) return;
    editor.focus();
    editor.setRangeText(newBlock, ls, le, 'preserve');
    var delta = newBlock.length - block.length;
    editor.setSelectionRange(
      Math.max(ls, start + (outdent ? -Math.min(unit(), start - ls) : unit())),
      Math.max(ls, end + delta));
    afterEdit();
  }

  var PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
  var CLOSERS = { ')': '(', ']': '[', '}': '{' };

  editor.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var pos = editor.selectionStart, end = editor.selectionEnd;
    if (ev.key === 'Tab') {
      ev.preventDefault(); ev.stopPropagation();
      if (!settings.indent || completionOpen()) {
        if (completionOpen()) return;
        insertText(unitStr());
        return;
      }
      if (ev.shiftKey) indentSelection(true);
      else if (end > pos && editor.value.slice(pos, end).indexOf('\n') >= 0) indentSelection(false);
      else if (lineStartOf(pos) < pos && editor.value.slice(lineStartOf(pos), pos).trim() === '' && end === pos)
        insertText(unitStr());
      else insertText(unitStr());
      return;
    }
    if (!settings.indent) return;
    if (ev.key === 'Enter') {
      if (completionOpen()) return;
      ev.preventDefault(); ev.stopPropagation();
      handleEnter();
      return;
    }
    if (ev.key === 'Backspace' && pos === end) {
      var ls = lineStartOf(pos);
      var beforeCursor = editor.value.slice(ls, pos);
      if (beforeCursor.length > 0 && /^[ ]+$/.test(beforeCursor)) {
        ev.preventDefault(); ev.stopPropagation();
        var u = unit();
        var remove = beforeCursor.length % u === 0 ? u : beforeCursor.length % u;
        editor.setRangeText('', pos - remove, pos, 'end');
        afterEdit();
      }
      return;
    }
    if (ev.key.length === 1 && PAIRS[ev.key]) {
      var isQuote = ev.key === '"' || ev.key === "'";
      var nextCh = editor.value[pos] || '';
      if (isQuote && nextCh === ev.key) {
        ev.preventDefault(); ev.stopPropagation();
        editor.setSelectionRange(pos + 1, pos + 1);
        updateStatus();
        return;
      }
      if (isQuote && ev.key === "'" && /[A-Za-z0-9]/.test(editor.value[pos - 1] || '')) return;
      if (mode() === 'text' || mode() === 'binary') return;
      ev.preventDefault(); ev.stopPropagation();
      if (end > pos) {
        var selected = editor.value.slice(pos, end);
        insertText(ev.key + selected + PAIRS[ev.key], pos + 1, end + 1);
      } else {
        insertText(ev.key + PAIRS[ev.key], pos + 1);
      }
      return;
    }
    if (ev.key.length === 1 && CLOSERS[ev.key] && pos === end && editor.value[pos] === ev.key) {
      ev.preventDefault(); ev.stopPropagation();
      editor.setSelectionRange(pos + 1, pos + 1);
      updateStatus();
    }
  }, true);

  editor.addEventListener('input', function () {
    updateStatus();
    schedulePep8();
    if (!settings.indent || mode() !== 'python') return;
    var pos = editor.selectionStart;
    if (pos !== editor.selectionEnd) return;
    var line = currentLine(pos);
    var m = /^([ ]+)(elif|else|except|finally)$/.exec(editor.value.slice(line.start, pos));
    if (!m) return;
    var indentLen = m[1].length;
    if (indentLen < unit()) return;
    var prevEnd = line.start - 1;
    var prevText = '';
    while (prevEnd > 0) {
      var ps = editor.value.lastIndexOf('\n', prevEnd - 1) + 1;
      prevText = editor.value.slice(ps, prevEnd);
      if (prevText.trim() !== '') break;
      prevEnd = ps - 1;
    }
    var prevIndent = /^[ ]*/.exec(prevText)[0].length;
    if (indentLen >= prevIndent) {
      editor.setRangeText('', line.start, line.start + unit(), 'preserve');
      editor.setSelectionRange(pos - unit(), pos - unit());
      if (typeof renderEditor === 'function') renderEditor();
      updateStatus();
    }
  });

  var lastIssues = [];
  var pep8Timer = null;
  function schedulePep8() {
    if (!settings.pep8 || mode() !== 'python') return;
    clearTimeout(pep8Timer);
    pep8Timer = setTimeout(function () { runPep8(false); }, 600);
  }
  function runPep8(showList) {
    var panel = document.getElementById('pep8Panel');
    var list = document.getElementById('pep8List');
    var summary = document.getElementById('pep8Summary');
    if (mode() !== 'python') {
      lastIssues = [];
      if (summary) summary.textContent = 'PEP 8検査はPythonモードで使えます';
      if (showList && panel) panel.style.display = '';
      if (showList && list) list.innerHTML = '<div class="pep8-empty">Pythonモードに切り替えてください</div>';
      return lastIssues;
    }
    lastIssues = checkPep8(editor.value);
    if (summary) summary.textContent = lastIssues.length === 0
      ? 'PEP 8: 問題なし ✓'
      : 'PEP 8: ' + lastIssues.length + '件';
    if (showList && panel && list) {
      panel.style.display = '';
      if (lastIssues.length === 0) {
        list.innerHTML = '<div class="pep8-empty">PEP 8 / 暗黙ルールの問題は見つかりませんでした ✓</div>';
      } else {
        list.innerHTML = '';
        lastIssues.forEach(function (issue) {
          var item = document.createElement('div');
          item.className = 'pep8-item';
          var badge = document.createElement('span');
          badge.className = 'pep8-code';
          badge.textContent = issue.code;
          var loc = document.createElement('span');
          loc.className = 'pep8-loc';
          loc.textContent = issue.line + '行目';
          var msg = document.createElement('span');
          msg.className = 'pep8-msg';
          msg.textContent = issue.message;
          item.appendChild(badge); item.appendChild(loc); item.appendChild(msg);
          item.addEventListener('click', function () { jumpToLine(issue.line, issue.col); });
          list.appendChild(item);
        });
      }
    }
    return lastIssues;
  }
  function jumpToLine(lineNo, col) {
    var lines = editor.value.split('\n');
    var offset = 0;
    for (var i = 0; i < lineNo - 1 && i < lines.length; i++) offset += lines[i].length + 1;
    offset += Math.max(0, (col || 1) - 1);
    editor.focus();
    editor.setSelectionRange(offset, offset);
    var lh = parseFloat(getComputedStyle(editor).lineHeight) || 20;
    editor.scrollTop = Math.max(0, (lineNo - 4) * lh);
    if (typeof syncScroll === 'function') syncScroll();
    updateStatus();
  }
  function runFix() {
    if (mode() !== 'python') { runPep8(true); return; }
    var result = fixPep8(editor.value);
    if (result.text !== editor.value) {
      var pos = editor.selectionStart;
      editor.value = result.text;
      editor.setSelectionRange(Math.min(pos, result.text.length), Math.min(pos, result.text.length));
      afterEdit();
    }
    var issues = runPep8(true);
    var summary = document.getElementById('pep8Summary');
    if (summary) summary.textContent = '自動修正: ' + result.count + '箇所 / 残り ' + issues.length + '件';
  }
  api.runPep8 = runPep8;
  api.jumpToLine = jumpToLine;

  var MODE_LABEL = { python: 'Python', c: 'C言語', web: 'Web', kotlin: 'Kotlin', text: 'テキスト', binary: 'バイナリ' };
  function updateStatus() {
    var el = document.getElementById('vscStatus');
    if (!el) return;
    var pos = editor.selectionStart || 0;
    var before = editor.value.slice(0, pos);
    var lineNo = before.split('\n').length;
    var colNo = pos - before.lastIndexOf('\n');
    var indentLabel = 'スペース' + unit();
    var sample = editor.value.split('\n').filter(function (l) { return /^[ \t]+\S/.test(l); })[0];
    if (sample && sample[0] === '\t') indentLabel = 'タブ';
    el.textContent = (MODE_LABEL[mode()] || mode()) + ' | ' + lineNo + '行 ' + colNo + '列 | インデント: ' + indentLabel;
  }
  api.updateStatus = updateStatus;
  ['keyup', 'click', 'focus'].forEach(function (t) {
    editor.addEventListener(t, updateStatus);
  });
  document.addEventListener('selectionchange', function () {
    if (document.activeElement === editor) updateStatus();
  });

  function bindToggle(id, key, onChange) {
    var el = document.getElementById(id);
    if (!el) return;
    el.checked = settings[key];
    el.addEventListener('change', function () {
      settings[key] = el.checked;
      saveSetting(key);
      if (onChange) onChange();
    });
  }
  bindToggle('vscRainbowToggle', 'rainbow', function () {
    if (typeof renderEditor === 'function') renderEditor();
  });
  bindToggle('vscIndentToggle', 'indent', null);
  bindToggle('vscPep8Toggle', 'pep8', function () { if (settings.pep8) schedulePep8(); });
  var btnCheck = document.getElementById('btnPep8Check');
  if (btnCheck) btnCheck.addEventListener('click', function () { runPep8(true); });
  var btnFix = document.getElementById('btnPep8Fix');
  if (btnFix) btnFix.addEventListener('click', runFix);

  if (typeof renderEditor === 'function') renderEditor();
  updateStatus();
  schedulePep8();
})();
