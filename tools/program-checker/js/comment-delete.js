

function gengoCollapseBlankLines(entries) {
  var out = [], run = 0;
  for (var i = 0; i < entries.length; i++) {
    var e = entries[i];
    if (e.text === '' && !e.prot) {
      run++;
      if (run <= 2) out.push('');
    } else {
      run = 0;
      out.push(e.text);
    }
  }
  return out.join('\n');
}

function gengoStripCommentsScan(code, lang) {
  var lines = String(code).split('\n');
  var st = { block: false, tri: null, tpl: false };
  var entries = [];
  var nComments = 0, removedLines = 0;
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    
    if (lang === 'python' && i <= 1) {
      if ((i === 0 && /^\s*#!/.test(line)) || /^\s*#.*coding[:=]/.test(line)) {
        entries.push({ text: line.replace(/\s+$/, ''), prot: false });
        continue;
      }
    }
    var inBlockBefore = st.block;
    var sc = gengoScanLine(line, st, lang);
    if (sc.inert) { entries.push({ text: line, prot: true }); continue; } 
    var kept = '', hadCom = false, afterCom = false;
    for (var s = 0; s < sc.segs.length; s++) {
      var seg = sc.segs[s];
      if (seg.t === 'com') {
        hadCom = true; afterCom = true;
        
        if (!(s === 0 && inBlockBefore)) nComments++;
        continue;
      }
      var piece = seg.s;
      
      if (afterCom && /[ \t]$/.test(kept) && /^[ \t]/.test(piece)) piece = piece.slice(1);
      if (piece) { kept += piece; afterCom = false; }
    }
    
    var endsInStr = !!(st.tri || st.tpl);
    if (!endsInStr) kept = kept.replace(/\s+$/, '');
    if (kept === '') {
      if (hadCom) { removedLines++; continue; } 
      entries.push({ text: '', prot: false });
      continue;
    }
    entries.push({ text: kept, prot: false });
  }
  return { text: gengoCollapseBlankLines(entries), comments: nComments, lines: removedLines };
}

function gengoFindJsComments(code) {
  var comments = [], prot = [];
  var n = code.length, i = 0;
  var lastWord = '', curWord = '', prevSig = '';
  function isRegexStart() {
    if (!prevSig) return true;
    if ('(,=:[!&|?{};+-*%~^<>'.indexOf(prevSig) >= 0) return true;
    return /^(return|typeof|case|delete|void|in|of|instanceof|new|yield|await|else|do)$/.test(lastWord);
  }
  var stack = []; 
  var state = 'code';
  var start = -1, strCh = '';
  while (i < n) {
    var c = code.charAt(i), c2 = code.substr(i, 2);
    if (state === 'code') {
      if (c2 === '//') { start = i; i += 2; state = 'line'; continue; }
      if (c2 === '/*') { start = i; i += 2; state = 'block'; continue; }
      if (c === "'" || c === '"') { start = i; strCh = c; i++; state = 'str'; continue; }
      if (c === '`') { start = i; i++; state = 'tpl'; continue; }
      if (c === '/' && isRegexStart()) { start = i; i++; state = 'regex'; continue; }
      if (c === '{') {
        if (stack.length && stack[stack.length - 1].t === 'brace') stack[stack.length - 1].depth++;
        prevSig = c; if (curWord) { lastWord = curWord; curWord = ''; }
        i++; continue;
      }
      if (c === '}') {
        var top = stack[stack.length - 1];
        if (top && top.t === 'brace') {
          top.depth--;
          if (top.depth === 0) { stack.pop(); start = i + 1; i++; state = 'tpl'; continue; }
        }
        prevSig = c; if (curWord) { lastWord = curWord; curWord = ''; }
        i++; continue;
      }
      if (/[A-Za-z0-9_$]/.test(c)) { curWord += c; prevSig = c; }
      else if (/\s/.test(c)) { if (curWord) { lastWord = curWord; curWord = ''; } }
      else { if (curWord) { lastWord = curWord; curWord = ''; } prevSig = c; }
      i++; continue;
    }
    if (state === 'line') {
      if (c === '\n') { comments.push([start, i]); state = 'code'; i++; continue; }
      i++; continue;
    }
    if (state === 'block') {
      if (c2 === '*/') { comments.push([start, i + 2]); i += 2; state = 'code'; continue; }
      i++; continue;
    }
    if (state === 'str') {
      if (c === '\\') { i += 2; continue; }
      if (c === strCh) { prot.push([start, i + 1]); i++; state = 'code'; prevSig = '"'; continue; }
      if (c === '\n') { prot.push([start, i]); state = 'code'; i++; continue; }
      i++; continue;
    }
    if (state === 'tpl') {
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { prot.push([start, i + 1]); i++; state = 'code'; prevSig = '"'; continue; }
      if (c2 === '${') { prot.push([start, i]); stack.push({ t: 'brace', depth: 1 }); i += 2; state = 'code'; prevSig = ''; lastWord = ''; curWord = ''; continue; }
      i++; continue;
    }
    if (state === 'regex') {
      if (c === '\\') { i += 2; continue; }
      if (c === '\n') { prot.push([start, i]); state = 'code'; i++; continue; }
      if (c === '[') { i++; state = 'regexClass'; continue; }
      if (c === '/') {
        i++;
        while (i < n && /[a-z]/i.test(code.charAt(i))) i++;
        prot.push([start, i]); state = 'code'; prevSig = '"'; continue;
      }
      i++; continue;
    }
    if (state === 'regexClass') {
      if (c === '\\') { i += 2; continue; }
      if (c === '\n') { prot.push([start, i]); state = 'code'; i++; continue; }
      if (c === ']') { i++; state = 'regex'; continue; }
      i++; continue;
    }
  }
  if (state === 'line' || state === 'block') comments.push([start, n]);
  else if (state !== 'code') prot.push([start, n]);
  return { comments: comments, prot: prot };
}

function gengoFindCssComments(css) {
  var comments = [], prot = [];
  var n = css.length, i = 0;
  while (i < n) {
    var c = css.charAt(i);
    if (c === '/' && css.charAt(i + 1) === '*') {
      var end = css.indexOf('*/', i + 2);
      var stop = end < 0 ? n : end + 2;
      comments.push([i, stop]);
      i = stop; continue;
    }
    if (c === '"' || c === "'") {
      var j = i + 1;
      while (j < n && css.charAt(j) !== c && css.charAt(j) !== '\n') { if (css.charAt(j) === '\\') j++; j++; }
      var stop2 = (j < n && css.charAt(j) === c) ? j + 1 : j;
      prot.push([i, stop2]);
      i = stop2; continue;
    }
    i++;
  }
  return { comments: comments, prot: prot };
}

function gengoFindHtmlComments(code) {
  var comments = [], prot = [];
  var n = code.length, i = 0;
  var OPEN = '<' + '!--', CLOSE = '--' + '>';
  var lower = code.toLowerCase();
  function addOffset(found, off) {
    found.comments.forEach(function (r) { comments.push([r[0] + off, r[1] + off]); });
    found.prot.forEach(function (r) { prot.push([r[0] + off, r[1] + off]); });
  }
  while (i < n) {
    if (code.startsWith(OPEN, i)) {
      var cEnd = code.indexOf(CLOSE, i + 4);
      var stop = cEnd < 0 ? n : cEnd + 3;
      comments.push([i, stop]);
      i = stop; continue;
    }
    if (code.charAt(i) === '<') {
      var m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(code.slice(i, i + 64));
      if (m) {
        
        var j = i + m[0].length, quote = null;
        while (j < n) {
          var cj = code.charAt(j);
          if (quote) { if (cj === quote) quote = null; }
          else if (cj === '"' || cj === "'") quote = cj;
          else if (cj === '>') break;
          j++;
        }
        var tagEnd = j < n ? j + 1 : n;
        var name = m[2].toLowerCase();
        var isClose = m[1] === '/';
        var selfClose = /\/\s*>$/.test(code.slice(i, tagEnd));
        if (!isClose && !selfClose && (name === 'script' || name === 'style' || name === 'pre' || name === 'textarea')) {
          var closeIdx = lower.indexOf('</' + name, tagEnd);
          var contentEnd = closeIdx < 0 ? n : closeIdx;
          var content = code.slice(tagEnd, contentEnd);
          if (name === 'script') addOffset(gengoFindJsComments(content), tagEnd);
          else if (name === 'style') addOffset(gengoFindCssComments(content), tagEnd);
          else if (contentEnd > tagEnd) prot.push([tagEnd, contentEnd]);
          i = contentEnd; continue;
        }
        i = tagEnd; continue;
      }
      if (code.startsWith('<!', i) || code.startsWith('<?', i)) {
        var dEnd = code.indexOf('>', i + 2);
        i = dEnd < 0 ? n : dEnd + 1; continue;
      }
      i++; continue;
    }
    i++;
  }
  return { comments: comments, prot: prot };
}

function gengoApplyStripRanges(text, found) {
  text = String(text);
  var comments = (found.comments || []).slice().sort(function (a, b) { return a[0] - b[0]; });
  var prot = (found.prot || []).slice().sort(function (a, b) { return a[0] - b[0]; });
  function hitRanges(ranges, ls, le) {
    var hit = [];
    for (var k = 0; k < ranges.length; k++) {
      if (ranges[k][1] <= ls) continue;
      if (ranges[k][0] >= le) break;
      hit.push(ranges[k]);
    }
    return hit;
  }
  function endInProt(ls, le) {
    for (var k = 0; k < prot.length; k++) {
      if (prot[k][0] < le && prot[k][1] > le) return true;
      if (prot[k][0] >= le) break;
    }
    return false;
  }
  var lines = text.split('\n');
  var entries = [], removedLines = 0, pos = 0;
  for (var li = 0; li < lines.length; li++) {
    var line = lines[li];
    var ls = pos, le = pos + line.length;
    pos = le + 1;
    var hit = hitRanges(comments, ls, le);
    if (!hit.length) {
      if (line.trim() === '') {
        entries.push({ text: '', prot: hitRanges(prot, ls, le).length > 0 });
      } else if (hitRanges(prot, ls, le).length > 0 || endInProt(ls, le)) {
        entries.push({ text: line, prot: true }); 
      } else {
        entries.push({ text: line.replace(/\s+$/, ''), prot: false });
      }
      continue;
    }
    
    var rem = '', cur = ls, lastCh = '';
    for (var h = 0; h < hit.length; h++) {
      var cs = Math.max(hit[h][0], ls), ce = Math.min(hit[h][1], le);
      if (cs > cur) {
        var chunk = text.slice(cur, cs);
        if (lastCh && /[ \t]/.test(lastCh) && /^[ \t]/.test(chunk)) chunk = chunk.slice(1);
        if (chunk) { rem += chunk; lastCh = chunk.charAt(chunk.length - 1); }
      }
      if (ce > cur) cur = ce;
    }
    if (cur < le) {
      var tail = text.slice(cur, le);
      if (lastCh && /[ \t]/.test(lastCh) && /^[ \t]/.test(tail)) tail = tail.slice(1);
      rem += tail;
    }
    if (rem.trim() === '') { removedLines++; continue; } 
    
    var firstIdx = ls + (line.match(/^\s*/) || [''])[0].length;
    for (var q = 0; q < hit.length; q++) {
      if (firstIdx >= hit[q][0] && firstIdx < hit[q][1]) { rem = rem.replace(/^\s+/, ''); break; }
    }
    if (!endInProt(ls, le)) rem = rem.replace(/\s+$/, '');
    entries.push({ text: rem, prot: false });
  }
  return { text: gengoCollapseBlankLines(entries), comments: comments.length, lines: removedLines };
}

function gengoStripCommentsWeb(code) {
  var kind = 'js';
  try { kind = gengoWebSplit(code).kind; } catch (e) {}
  var found;
  if (kind === 'css') found = gengoFindCssComments(code);
  else if (kind === 'html') found = gengoFindHtmlComments(code);
  else found = gengoFindJsComments(code);
  return gengoApplyStripRanges(code, found);
}

(function () {
  var btn = document.getElementById('btnStripComments');
  var clipInfo = document.getElementById('clipInfo');
  if (!btn) return;
  function mode() { return window.__gengoMode || 'python'; }
  function info(msg) { if (clipInfo) clipInfo.textContent = msg; }

  

  var TITLE_ON = '現在のタブのコメントをすべて削除したコピーを、「元のタブ名_Clean」という新しいタブとして開きます。元のタブはそのまま残ります（コード系4モード専用）';
  var TITLE_OFF = 'コメント削除は、プログラム系のモード（Python／C／Web／Kotlin）で使えます';
  function applyStripVis() {
    var off = (mode() === 'text' || mode() === 'binary');
    btn.disabled = off;
    btn.style.opacity = off ? '0.45' : '';
    btn.title = off ? TITLE_OFF : TITLE_ON;
  }
  if (typeof gengoApplyModeUI === 'function') {
    var prevApplyModeUI = gengoApplyModeUI;
    gengoApplyModeUI = function () { prevApplyModeUI(); applyStripVis(); };
  }

  btn.addEventListener('click', function () {
    var m = mode();
    if (m === 'text' || m === 'binary') { info('コメント削除は、プログラム系のモード（Python／C／Web／Kotlin）で使えます。'); return; }
    var editorEl = document.getElementById('editor');
    var before = editorEl ? editorEl.value : '';
    if (!before || !before.trim()) { info('コメントを削除するプログラムがありません。'); return; }
    var res;
    try {
      res = (m === 'web') ? gengoStripCommentsWeb(before) : gengoStripCommentsScan(before, m);
    } catch (e) {
      info('コメント削除でエラーが起きました（元のタブは変更していません）。');
      return;
    }
    if (!res || !res.comments) { info('コメントは見つかりませんでした。'); return; }
    if (typeof addTab !== 'function' || typeof fileTabs === 'undefined') { info('タブの準備ができていません。'); return; }
    
    var base = (fileTabs[activeTab] && fileTabs[activeTab].name) || 'program';
    var name = base + '_Clean';
    var k = 2;
    while (fileTabs.some(function (t) { return t.name === name; })) { name = base + '_Clean' + (k++); }
    addTab(name, res.text); 
    if (typeof runFullCheck === 'function') runFullCheck();
    info('🗑 コメントを ' + res.comments + ' 件削除した「' + name + '」タブを開きました（元のタブはそのままです）。');
  });
  applyStripVis();
})();
